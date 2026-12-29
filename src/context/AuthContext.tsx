"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase";
import {
  getStoredUtms,
  loadAccessPass,
  submitLead,
  validateIndianName,
  validateIndianPhone,
} from "@/lib/leadService";
import { loadAssessmentResult, loadSkillSignals } from "@/lib/sessionStore";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { AuthModal } from "@/components/AuthModal";

export interface FmsAuthUser {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  qualification?: string;
  targetTrack?: string;
  provider: "firebase";
  createdAt: string;
}

export interface AuthSignUpInput {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  city: string;
  qualification: string;
  targetTrack: string;
  coreConsent: boolean;
  marketingConsent?: boolean;
}

export interface GoogleAuthInput {
  phone: string;
  city: string;
  qualification?: string;
  targetTrack?: string;
  coreConsent: boolean;
  marketingConsent?: boolean;
}

export interface CompleteProfileInput {
  fullName: string;
  phone: string;
  city: string;
  qualification: string;
  targetTrack: string;
  coreConsent: boolean;
  marketingConsent?: boolean;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  needsProfileCompletion?: boolean;
}

interface AuthContextValue {
  user: FmsAuthUser | null;
  authModalMode: "signup" | "login" | null;
  openAuthModal: (mode?: "signup" | "login") => void;
  closeAuthModal: () => void;
  signUpWithEmail: (input: AuthSignUpInput) => Promise<AuthResult>;
  loginWithEmail: (email: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: (input: GoogleAuthInput) => Promise<AuthResult>;
  completeSignedInProfile: (input: CompleteProfileInput) => Promise<AuthResult>;
  logoutUser: () => Promise<void>;
}

const LOCAL_USER_KEY = "fms_current_user_v1";

function mapFirebaseAuthError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : "";
  if (raw.includes("email-already-in-use")) {
    return "This email is already registered — switch to Log In below.";
  }
  if (raw.includes("invalid-credential") || raw.includes("wrong-password") || raw.includes("user-not-found")) {
    return "Incorrect email or password. Please check and try again.";
  }
  if (raw.includes("weak-password")) {
    return "Password must be at least 6 characters.";
  }
  if (raw.includes("invalid-email")) {
    return "Please enter a valid email address.";
  }
  if (raw.includes("popup-closed-by-user") || raw.includes("cancelled-popup-request")) {
    return "Google sign-in window was closed before completing login.";
  }
  if (raw.includes("popup-blocked")) {
    return "Your browser blocked the Google sign-in popup. Please allow popups and try again.";
  }
  if (raw.includes("unauthorized-domain")) {
    return "This domain is not authorized yet in Firebase Authentication settings.";
  }
  if (raw.includes("operation-not-allowed")) {
    return "This sign-in provider needs to be enabled in Firebase Console -> Authentication -> Sign-in method.";
  }
  if (raw.includes("network-request-failed")) {
    return "Network error while contacting Firebase Authentication. Please retry.";
  }
  return fallback;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authModalMode: null,
  openAuthModal: () => {},
  closeAuthModal: () => {},
  signUpWithEmail: async () => ({ ok: false }),
  loginWithEmail: async () => ({ ok: false }),
  loginWithGoogle: async () => ({ ok: false }),
  completeSignedInProfile: async () => ({ ok: false }),
  logoutUser: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { grantPass, resetPass } = useAccessGate();
  const [user, setUser] = useState<FmsAuthUser | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"signup" | "login" | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") return;
      try {
        const raw = localStorage.getItem(LOCAL_USER_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as FmsAuthUser;
          if (parsed?.provider === "firebase" && parsed.phone && validateIndianPhone(parsed.phone).valid) {
            setUser(parsed);
          } else {
            localStorage.removeItem(LOCAL_USER_KEY);
          }
        }
      } catch {
        // ignore
      }
    });

    const fb = getFirebaseServices();
    if (!fb) return () => { active = false; };

    const unsub = onAuthStateChanged(fb.auth, async (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        setUser(null);
        try {
          localStorage.removeItem(LOCAL_USER_KEY);
        } catch {
          // ignore
        }
        return;
      }

      let storedPhone = "";
      let storedCity = "";
      let storedQualification: string | undefined;
      let storedTargetTrack: string | undefined;

      try {
        const snap = await getDoc(doc(fb.db, "users", fbUser.uid));
        if (snap.exists()) {
          const data = snap.data() as Partial<FmsAuthUser>;
          if (data.phone && validateIndianPhone(data.phone).valid) storedPhone = data.phone;
          if (typeof data.city === "string" && data.city.trim()) storedCity = data.city.trim();
          storedQualification = data.qualification;
          storedTargetTrack = data.targetTrack;
        }
      } catch {
        // fallback to cached local user profile if offline
      }

      if (!storedPhone || !storedCity) {
        try {
          const rawLocal = localStorage.getItem(LOCAL_USER_KEY);
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal) as Partial<FmsAuthUser>;
            if (parsed.uid === fbUser.uid) {
              if (!storedPhone && parsed.phone && validateIndianPhone(parsed.phone).valid) {
                storedPhone = parsed.phone;
              }
              if (!storedCity && parsed.city) storedCity = parsed.city;
              storedQualification = storedQualification || parsed.qualification;
              storedTargetTrack = storedTargetTrack || parsed.targetTrack;
            }
          }
        } catch {
          // ignore
        }
      }

      if (!active) return;
      if (!storedPhone || !storedCity) {
        // Do not mark session complete until phone & city exist
        return;
      }

      const hydratedUser: FmsAuthUser = {
        uid: fbUser.uid,
        fullName: fbUser.displayName || fbUser.email?.split("@")[0] || "Learner",
        email: fbUser.email || "",
        phone: storedPhone,
        city: storedCity,
        qualification: storedQualification,
        targetTrack: storedTargetTrack,
        provider: "firebase",
        createdAt: new Date().toISOString(),
      };
      setUser(hydratedUser);
      try {
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(hydratedUser));
      } catch {
        // ignore
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const mergeUserToLeadAndPass = useCallback(
    async (
      profile: FmsAuthUser,
      sourceTool: "auth-signup" | "auth-google" | "auth-login" = "auth-signup",
      marketingConsent = false
    ) => {
      const scan = loadAssessmentResult();
      const signals = loadSkillSignals();
      const resume = loadParsedResumeSession();
      const utms = getStoredUtms();

      const phoneChk = validateIndianPhone(profile.phone);
      if (!phoneChk.valid) {
        throw new Error("A valid 10-digit Indian mobile number is required.");
      }

      const res = await submitLead({
        uid: profile.uid,
        fullName: profile.fullName,
        phone: phoneChk.cleaned,
        email: profile.email || undefined,
        currentStatus:
          profile.qualification || resume?.educationStatus || scan?.intake.educationStatus || "Graduate / Job Seeker",
        city: profile.city,
        guidanceMode: "Online Video Call",
        sourceTool,
        spiderScores: resume?.resumeVector || scan?.userVector,
        skillIQScore: scan?.skillIQScore,
        skillIQPercentile: scan?.skillIQPercentile,
        archetype: scan?.archetype.name,
        top3Skills: profile.targetTrack
          ? [profile.targetTrack, ...(scan?.topMatches.slice(0, 2).map((m) => m.track.title) || [])]
          : resume?.rankedTracks.slice(0, 3).map((m) => m.track.title) ||
            scan?.topMatches.slice(0, 3).map((m) => m.track.title),
        matchPercent: resume?.rankedTracks[0]?.matchPercentage || scan?.topMatches[0]?.matchPercentage,
        resumeMatchScore: resume?.atsMatchPercent ?? signals.resumeMatchScore,
        sandboxScore: signals.sandboxScore,
        aiRiskScore: signals.aiRiskScore ?? scan?.personalAiRiskScore,
        codingComfort: scan?.intake.codingComfort,
        resumeIntelligence: resume
          ? {
              fileName: resume.fileName,
              extractedName: resume.candidateName,
              extractedEmail: resume.email,
              extractedPhone: resume.phone,
              extractedDegree: resume.educationStatus,
              extractedCity: resume.city,
              experienceLevel: resume.experienceLevel,
              projectsFound: resume.projects,
              detectedSkills: resume.detectedSkills,
              missingSkills: resume.missingCriticalSkills,
              atsScore: resume.atsMatchPercent,
              summarySnippet: resume.summarySnippet,
            }
          : undefined,
        utmSource: utms.utmSource,
        utmMedium: utms.utmMedium,
        utmCampaign: utms.utmCampaign,
        consentVersion: "v1.0-2026",
        consentTimestamp: new Date().toISOString(),
        coreCallbackConsent: true,
        marketingConsent,
      });

      grantPass(res.lead);
      void trackEvent("auth_signup", `Firebase Account Active (${sourceTool}): ${profile.fullName}`, {
        email: profile.email,
        city: profile.city,
        phoneLast4: phoneChk.cleaned.slice(-4),
        sourceTool,
      });
    },
    [grantPass]
  );

  const openAuthModal = useCallback((mode: "signup" | "login" = "signup") => {
    setAuthModalMode(mode);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalMode(null);
  }, []);

  const signUpWithEmail = useCallback(
    async (input: AuthSignUpInput): Promise<AuthResult> => {
      const nameChk = validateIndianName(input.fullName);
      if (!nameChk.valid) return { ok: false, error: nameChk.error };

      const phoneChk = validateIndianPhone(input.phone);
      if (!phoneChk.valid) return { ok: false, error: phoneChk.error };

      const cleanCity = input.city.trim();
      if (cleanCity.length < 2) {
        return { ok: false, error: "Please select or enter your city." };
      }

      const cleanEmail = input.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (input.password.length < 6) {
        return { ok: false, error: "Password must be at least 6 characters." };
      }
      if (!input.coreConsent) {
        return { ok: false, error: "Please tick the required consent box to create your free account." };
      }

      const fb = getFirebaseServices();
      if (!fb) {
        return { ok: false, error: "Firebase Authentication is not configured in this environment." };
      }

      try {
        const cred = await createUserWithEmailAndPassword(fb.auth, cleanEmail, input.password);
        const uid = cred.user.uid;
        const now = new Date().toISOString();

        await updateProfile(cred.user, { displayName: nameChk.cleaned });

        const userDoc = {
          uid,
          fullName: nameChk.cleaned,
          phone: phoneChk.cleaned,
          email: cleanEmail,
          city: cleanCity,
          qualification: input.qualification,
          targetTrack: input.targetTrack,
          authProvider: "password",
          createdAt: now,
          updatedAt: now,
        };
        try {
          await setDoc(doc(fb.db, "users", uid), userDoc, { merge: true });
        } catch {
          // Proceed even if users collection rule differs temporarily; lead sync runs below
        }

        const profile: FmsAuthUser = {
          uid,
          fullName: nameChk.cleaned,
          email: cleanEmail,
          phone: phoneChk.cleaned,
          city: cleanCity,
          qualification: input.qualification,
          targetTrack: input.targetTrack,
          provider: "firebase",
          createdAt: now,
        };

        try {
          localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
        } catch {
          // ignore
        }

        setUser(profile);
        await mergeUserToLeadAndPass(profile, "auth-signup", Boolean(input.marketingConsent));
        setAuthModalMode(null);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err, "Unable to create account right now. Please try again.") };
      }
    },
    [mergeUserToLeadAndPass]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) return { ok: false, error: "Enter both email and password." };

      const fb = getFirebaseServices();
      if (!fb) {
        return { ok: false, error: "Firebase Authentication is not configured in this environment." };
      }

      try {
        const cred = await signInWithEmailAndPassword(fb.auth, cleanEmail, password);
        let phone = "";
        let city = "";
        let qualification: string | undefined;
        let targetTrack: string | undefined;
        let fullName = cred.user.displayName || cleanEmail.split("@")[0];

        try {
          const snap = await getDoc(doc(fb.db, "users", cred.user.uid));
          if (snap.exists()) {
            const d = snap.data() as Partial<FmsAuthUser>;
            fullName = d.fullName || fullName;
            if (d.phone && validateIndianPhone(d.phone).valid) phone = d.phone;
            if (d.city && d.city.trim().length >= 2) city = d.city.trim();
            qualification = d.qualification;
            targetTrack = d.targetTrack;
          }
        } catch {
          // ignore Firestore read error
        }

        if (!phone || !city) {
          return { ok: false, needsProfileCompletion: true };
        }

        const profile: FmsAuthUser = {
          uid: cred.user.uid,
          fullName,
          email: cleanEmail,
          phone,
          city,
          qualification,
          targetTrack,
          provider: "firebase",
          createdAt: new Date().toISOString(),
        };

        try {
          localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
        } catch {
          // ignore
        }

        setUser(profile);
        const currentPass = loadAccessPass();
        if (!currentPass || currentPass.phone !== phone) {
          await mergeUserToLeadAndPass(profile, "auth-login", false);
        }
        setAuthModalMode(null);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err, "Invalid email or password.") };
      }
    },
    [mergeUserToLeadAndPass]
  );

  const loginWithGoogle = useCallback(
    async (input: GoogleAuthInput): Promise<AuthResult> => {
      // Mandatory step BEFORE launching Google popup: valid Indian mobile number + city
      const phoneChk = validateIndianPhone(input.phone);
      if (!phoneChk.valid) {
        return {
          ok: false,
          error: "Enter your valid 10-digit Indian mobile number first before continuing with Google.",
        };
      }

      const cleanCity = (input.city || "").trim();
      if (cleanCity.length < 2) {
        return {
          ok: false,
          error: "Please select or enter your city first before continuing with Google.",
        };
      }

      if (!input.coreConsent) {
        return {
          ok: false,
          error: "Please tick the required consent box first to continue with Google.",
        };
      }

      const fb = getFirebaseServices();
      if (!fb) {
        return { ok: false, error: "Firebase Authentication is not configured in this environment." };
      }

      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        const cred = await signInWithPopup(fb.auth, provider);
        const uid = cred.user.uid;
        const fullName = cred.user.displayName || cred.user.email?.split("@")[0] || "Learner";
        const cleanEmail = (cred.user.email || "").toLowerCase();
        const now = new Date().toISOString();

        const userDoc = {
          uid,
          fullName,
          email: cleanEmail,
          phone: phoneChk.cleaned,
          city: cleanCity,
          qualification: input.qualification || "Graduate / Job Seeker",
          targetTrack: input.targetTrack || "Data Science & Applied AI",
          authProvider: "google",
          updatedAt: now,
          createdAt: now,
        };
        try {
          await setDoc(doc(fb.db, "users", uid), userDoc, { merge: true });
        } catch {
          // proceed to CRM lead submission
        }

        const profile: FmsAuthUser = {
          uid,
          fullName,
          email: cleanEmail,
          phone: phoneChk.cleaned,
          city: cleanCity,
          qualification: input.qualification,
          targetTrack: input.targetTrack,
          provider: "firebase",
          createdAt: now,
        };

        try {
          localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
        } catch {
          // ignore
        }

        setUser(profile);
        await mergeUserToLeadAndPass(profile, "auth-google", Boolean(input.marketingConsent));
        setAuthModalMode(null);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err, "Google sign-in failed. Please try again.") };
      }
    },
    [mergeUserToLeadAndPass]
  );

  const completeSignedInProfile = useCallback(
    async (input: CompleteProfileInput): Promise<AuthResult> => {
      const nameChk = validateIndianName(input.fullName);
      if (!nameChk.valid) return { ok: false, error: nameChk.error };

      const phoneChk = validateIndianPhone(input.phone);
      if (!phoneChk.valid) return { ok: false, error: phoneChk.error };

      const cleanCity = input.city.trim();
      if (cleanCity.length < 2) return { ok: false, error: "Please select or enter your city." };

      if (!input.coreConsent) {
        return { ok: false, error: "Please tick the required consent box to continue." };
      }

      const fb = getFirebaseServices();
      const currentFb = fb?.auth.currentUser;
      if (!fb || !currentFb) {
        return { ok: false, error: "Session expired. Please sign in again." };
      }

      const now = new Date().toISOString();
      try {
        await setDoc(
          doc(fb.db, "users", currentFb.uid),
          {
            uid: currentFb.uid,
            fullName: nameChk.cleaned,
            email: (currentFb.email || "").toLowerCase(),
            phone: phoneChk.cleaned,
            city: cleanCity,
            qualification: input.qualification,
            targetTrack: input.targetTrack,
            updatedAt: now,
          },
          { merge: true }
        );
      } catch {
        // continue to CRM lead sync
      }

      const profile: FmsAuthUser = {
        uid: currentFb.uid,
        fullName: nameChk.cleaned,
        email: (currentFb.email || "").toLowerCase(),
        phone: phoneChk.cleaned,
        city: cleanCity,
        qualification: input.qualification,
        targetTrack: input.targetTrack,
        provider: "firebase",
        createdAt: now,
      };
      try {
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
      } catch {
        // ignore
      }

      setUser(profile);
      await mergeUserToLeadAndPass(profile, "auth-login", Boolean(input.marketingConsent));
      setAuthModalMode(null);
      return { ok: true };
    },
    [mergeUserToLeadAndPass]
  );

  const logoutUser = useCallback(async () => {
    const fb = getFirebaseServices();
    if (fb) {
      try {
        await signOut(fb.auth);
      } catch {
        // ignore
      }
    }
    try {
      localStorage.removeItem(LOCAL_USER_KEY);
    } catch {
      // ignore
    }
    setUser(null);
    resetPass();
  }, [resetPass]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        signUpWithEmail,
        loginWithEmail,
        loginWithGoogle,
        completeSignedInProfile,
        logoutUser,
      }}
    >
      {children}
      {authModalMode && <AuthModal initialMode={authModalMode} onClose={closeAuthModal} />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
