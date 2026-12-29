"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Compass, GraduationCap, Lock, Mail, MapPin, Phone, ShieldCheck, User, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { SKILL_TRACKS } from "@/data/skills";
import { useAuth } from "@/context/AuthContext";

const QUALIFICATION_OPTIONS = [
  "12th Student",
  "B.Com / BA / BBA",
  "B.Sc IT / BCA",
  "B.Tech / BE",
  "Graduate / Job Seeker",
  "Working Professional",
];

const CITIES = [
  "Mumbai",
  "Kalyan / Dombivli",
  "Thane",
  "Navi Mumbai",
  "Pune",
  "Bangalore",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Other",
];

const HIRING_BRANDS = ["Google", "Amazon", "Microsoft", "Flipkart", "TCS", "Razorpay"];

export function AuthModal({
  initialMode = "signup",
  onClose,
}: {
  initialMode?: "signup" | "login";
  onClose: () => void;
}) {
  const { signUpWithEmail, loginWithEmail, loginWithGoogle, completeSignedInProfile } = useAuth();
  const [mode, setMode] = useState<"signup" | "login" | "complete">(initialMode);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cityChoice, setCityChoice] = useState("Mumbai");
  const [customCity, setCustomCity] = useState("");
  const [targetTrack, setTargetTrack] = useState(SKILL_TRACKS[0].title);
  const [qualification, setQualification] = useState(QUALIFICATION_OPTIONS[1]);
  const [coreConsent, setCoreConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resolvedCity = cityChoice === "Other" ? customCity.trim() : cityChoice;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "complete") {
        const res = await completeSignedInProfile({
          fullName: fullName.trim() || email.split("@")[0] || "Learner",
          phone,
          city: resolvedCity,
          qualification,
          targetTrack,
          coreConsent,
          marketingConsent,
        });
        if (!res.ok) setError(res.error || "Please double-check your mobile number and city.");
        return;
      }

      if (mode === "signup") {
        const res = await signUpWithEmail({
          fullName,
          phone,
          email,
          password,
          city: resolvedCity,
          qualification,
          targetTrack,
          coreConsent,
          marketingConsent,
        });
        if (!res.ok) setError(res.error || "Please double-check your details.");
        return;
      }

      const res = await loginWithEmail(email, password);
      if (res.needsProfileCompletion) {
        setMode("complete");
        setError("One quick step: add your 10-digit mobile number & city to complete profile sync.");
      } else if (!res.ok) {
        setError(res.error || "Please double-check your login credentials.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const r = await loginWithGoogle({
        phone,
        city: resolvedCity,
        qualification,
        targetTrack,
        coreConsent,
        marketingConsent,
      });
      if (!r.ok && r.error) setError(r.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === "signup" ? "Create Free Account" : mode === "complete" ? "Complete Profile" : "Sign In"}
    >
      <div
        className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-[#FAF8F4] text-slate-600 hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="light" size="md" />
            <h2 className="mt-3 text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A]">
              {mode === "signup"
                ? "Create your free Find My Skills account"
                : mode === "complete"
                  ? "Add Mobile & City to Finish"
                  : "Welcome back — Log in"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              100% Free Forever · Unlocks all 15 tools, Resume Spider Graph &amp; 5-Page Blueprint PDF
            </p>
          </div>

          {mode !== "complete" && (
            <div className="mt-4 grid grid-cols-2 rounded-xl border border-slate-200 bg-[#FAF8F4] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("signup");
                }}
                className={`rounded-lg py-2 transition-colors ${
                  mode === "signup" ? "bg-white text-[#0A36B6] shadow-xs" : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("login");
                }}
                className={`rounded-lg py-2 transition-colors ${
                  mode === "login" ? "bg-white text-[#0A36B6] shadow-xs" : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Log In (Existing Member)
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
            {/* Mandatory Phone + City Box — ALWAYS visible above Google Sign-In & Sign Up */}
            <div className="rounded-xl border border-blue-200/80 bg-[#F8FAFF] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A36B6]">
                  {mode === "signup"
                    ? "Required Details (Email Sign Up & Google Login)"
                    : "Mandatory for Google Sign-In (Returning Email members can log in below)"}
                </p>
                <span className="text-[10px] font-semibold text-slate-500">Enter Mobile &amp; City first</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-phone" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Mobile Number (+91) *
                  </label>
                  <div className="flex h-11 overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#0A36B6]">
                    <span className="flex items-center gap-1 border-r border-slate-200 bg-[#FAF8F4] px-2.5 font-mono text-xs font-semibold text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> +91
                    </span>
                    <input
                      id="auth-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 font-mono text-sm text-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Your City *
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select
                      id="auth-city"
                      value={cityChoice}
                      onChange={(e) => setCityChoice(e.target.value)}
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {cityChoice === "Other" && (
                <div>
                  <label htmlFor="auth-custom-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Enter Your City Name *
                  </label>
                  <input
                    id="auth-custom-city"
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="e.g. Nagpur, Nashik, Ahmedabad..."
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {mode === "signup" && (
              <div>
                <label htmlFor="auth-fullname" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Riya Sharma"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {mode !== "complete" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-email" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Email ID *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {(mode === "signup" || mode === "complete") && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-qual" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Highest Qualification
                  </label>
                  <div className="relative">
                    <GraduationCap className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select
                      id="auth-qual"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                    >
                      {QUALIFICATION_OPTIONS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-track" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Skill Track of Interest
                  </label>
                  <div className="relative">
                    <Compass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select
                      id="auth-track"
                      value={targetTrack}
                      onChange={(e) => setTargetTrack(e.target.value)}
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                    >
                      {SKILL_TRACKS.map((t) => (
                        <option key={t.slug} value={t.title}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Explicit DPDP Consent */}
            <div className="rounded-lg border border-slate-200 bg-[#FAF8F4] p-3 space-y-2 text-[11px] text-slate-600">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={coreConsent}
                  onChange={(e) => setCoreConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0A36B6]"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/privacy" className="font-semibold text-[#0A36B6] underline">
                    Privacy Notice
                  </Link>{" "}
                  &amp; request free 1:1 skill roadmap guidance from verified advisors. *
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer text-slate-500">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0A36B6]"
                />
                <span>Optional: Send free job alerts &amp; Indian hiring salary updates on WhatsApp.</span>
              </label>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="tap-target flex-1 rounded-lg bg-[#0A36B6] hover:bg-[#1446C8] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60"
              >
                {submitting
                  ? "Authenticating..."
                  : mode === "complete"
                    ? "Save & Enter Platform ›"
                    : mode === "signup"
                      ? "Create Free Account ›"
                      : "Log In with Email ›"}
              </button>
              {mode !== "complete" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGoogleContinue()}
                  className="tap-target rounded-lg border border-slate-300 bg-[#FAF8F4] hover:bg-slate-100 px-4 py-3 text-xs font-bold text-[#0F172A] transition-colors disabled:opacity-60"
                >
                  Continue with Google
                </button>
              )}
            </div>

            <div className="pt-1">
              <div className="relative flex items-center justify-center my-2">
                <div className="inset-x-0 h-px w-full bg-slate-200" />
                <span className="absolute bg-white px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Skills &amp; tracks aligned with hiring at
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs font-extrabold tracking-tight text-slate-400">
                {HIRING_BRANDS.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </div>
            </div>
          </form>
        </div>

        {/* Signature Warm Champagne-Gold Footer Strip */}
        <div className="border-t border-amber-200/70 bg-gradient-to-r from-[#FDF6E7] via-[#FFF9EE] to-[#F7E9CF] px-5 py-3.5 flex flex-wrap items-center justify-center gap-4 sm:gap-7 text-xs font-bold text-[#78350F]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#B45309]" /> Verified 2026–27 LPA Data
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Award className="h-4 w-4 text-[#B45309]" /> Free 1:1 Skill Audit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#B45309]" /> Free 5-Page Blueprint PDF
          </span>
        </div>
      </div>
    </div>
  );
}
