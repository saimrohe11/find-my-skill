"use client";

import React, { useEffect, useState } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from "firebase/auth";
import { Lock } from "lucide-react";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase";
import { FMS_LIVE_CRM_CHANNEL, LiveCrmBroadcastMessage } from "@/lib/crmBroadcast";
import { fetchAllEventsForAdmin, fetchAllLeadsForAdmin } from "@/lib/leadService";
import { CrmActivityEvent, LeadSubmissionPayload } from "@/types/skill";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { AdminCrmWorkspace } from "@/components/AdminCrmWorkspace";
import { useToast } from "@/components/ToastProvider";

const COUNSELOR_ADMIN_EMAIL = "kordixglobal@gmail.com";

export default function AdminLeadsPage() {
  const { showToast } = useToast();
  const [authorized, setAuthorized] = useState(false);
  const [firebaseAdminSignedIn, setFirebaseAdminSignedIn] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [leads, setLeads] = useState<LeadSubmissionPayload[]>([]);
  const [events, setEvents] = useState<CrmActivityEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [liveAlert, setLiveAlert] = useState<string | null>(null);

  const firebaseEnabled = isFirebaseConfigured();

  const refreshAll = async () => {
    setLoading(true);
    const [list, evList] = await Promise.all([fetchAllLeadsForAdmin(), fetchAllEventsForAdmin()]);
    setLeads(list);
    setEvents(evList);
    setLoading(false);
  };

  useEffect(() => {
    const fb = getFirebaseServices();
    if (!fb) return;
    const unsub = onAuthStateChanged(fb.auth, (user) => {
      if (user && user.email?.toLowerCase() === COUNSELOR_ADMIN_EMAIL && user.emailVerified) {
        setFirebaseAdminSignedIn(true);
        setAuthorized(true);
      } else {
        setFirebaseAdminSignedIn(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    Promise.all([fetchAllLeadsForAdmin(), fetchAllEventsForAdmin()]).then(([list, evList]) => {
      if (!active) return;
      setLeads(list);
      setEvents(evList);
    });

    const upsertLead = (incoming: LeadSubmissionPayload) => {
      setLeads((prev) => {
        const key = incoming.id || incoming.phone;
        const without = prev.filter((item) => (item.id || item.phone) !== key);
        return [incoming, ...without];
      });
    };

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      ch = new BroadcastChannel(FMS_LIVE_CRM_CHANNEL);
      ch.onmessage = (ev: MessageEvent<LiveCrmBroadcastMessage>) => {
        const msg = ev.data;
        if (!msg) return;
        if (msg.kind === "lead_created" || msg.kind === "lead_enriched") {
          upsertLead(msg.lead);
          setLiveAlert(msg.summary);
          showToast({ title: msg.summary, tone: "success", durationMs: 4800 });
        } else if (msg.kind === "crm_event") {
          setEvents((prev) => [msg.event, ...prev.filter((x) => x.id !== msg.event.id)].slice(0, 300));
          if (msg.lead) upsertLead(msg.lead);
          setLiveAlert(msg.summary);
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === "fms_leads_v1" || e.key === "fms_crm_events_v1") {
        void Promise.all([fetchAllLeadsForAdmin(), fetchAllEventsForAdmin()]).then(([list, evList]) => {
          if (!active) return;
          setLeads(list);
          setEvents(evList);
        });
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      active = false;
      ch?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, [authorized, showToast]);

  const handleGoogleAdminLogin = async () => {
    setAuthError(null);
    const fb = getFirebaseServices();
    if (!fb) {
      setAuthError("Firebase is not configured in this environment.");
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account", login_hint: COUNSELOR_ADMIN_EMAIL });
      const cred = await signInWithPopup(fb.auth, provider);
      const signedEmail = (cred.user.email || "").toLowerCase();
      if (signedEmail !== COUNSELOR_ADMIN_EMAIL) {
        await signOut(fb.auth);
        setAuthError(`Access restricted: ${signedEmail || "this account"} is not authorized for Counselor CRM.`);
        return;
      }
      setFirebaseAdminSignedIn(true);
      setAuthorized(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Google counselor login failed.");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const fb = getFirebaseServices();
    if (fb && email && password) {
      try {
        const cred = await signInWithEmailAndPassword(fb.auth, email.trim(), password);
        const signedEmail = (cred.user.email || "").toLowerCase();
        if (signedEmail !== COUNSELOR_ADMIN_EMAIL) {
          await signOut(fb.auth);
          setAuthError(`Access restricted to authorized counselor email (${COUNSELOR_ADMIN_EMAIL}).`);
          return;
        }
        setFirebaseAdminSignedIn(true);
        setAuthorized(true);
        return;
      } catch {
        setAuthError("Invalid Firebase counselor credentials.");
        return;
      }
    }
    const expected = process.env.NEXT_PUBLIC_CRM_PASSCODE || process.env.NEXT_PUBLIC_ADMIN_PASSCODE;
    if (expected && passcode.trim() === expected) {
      setAuthorized(true);
    } else {
      setAuthError("Invalid counselor credentials or passcode.");
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#FAF8F4]">
        <PageCinematicHero
          compact
          theme="cobalt"
          bgImage="/images/tools-hub-bg.webp"
          bgAlt="Protected counselor command center backdrop"
          eyebrow="Protected Counselor Console · noindex"
          titlePre="Find My Skills"
          titleAccent="Lead & Clickstream CRM"
          description="Sign in with the verified counselor Firebase account to inspect live student leads, resume extractions, clickstream timelines, and Kanban stages across all devices."
        />
        <div className="flex items-center justify-center px-4 py-12">
          <form onSubmit={handleLogin} className="w-full max-w-md fruitful-card rounded-2xl p-7 space-y-5">
            <div className="flex items-center gap-2 text-[#64748B] font-mono text-xs font-bold uppercase">
              <Lock className="h-4 w-4" /> Protected Counselor Console (noindex)
            </div>
            <h2 className="text-2xl font-extrabold text-[#0F172A]">Sign In to Lead CRM</h2>

            {firebaseEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => void handleGoogleAdminLogin()}
                  className="tap-target w-full rounded-xl border border-slate-300 bg-[#FAF8F4] hover:bg-slate-100 py-3 text-xs font-bold text-[#0F172A] transition-colors"
                >
                  Continue with Counselor Google ({COUNSELOR_ADMIN_EMAIL})
                </button>

                <div className="relative flex items-center justify-center">
                  <div className="h-px w-full bg-slate-200" />
                  <span className="absolute bg-white px-2.5 text-[10px] font-bold uppercase text-slate-400">
                    Or Email &amp; Password
                  </span>
                </div>

                <div className="space-y-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Counselor Firebase Email"
                    className="tap-target w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-[#0F172A]"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="tap-target w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-[#0F172A]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="fms-admin-pass" className="block text-xs text-[#4B5563] mb-1.5">
                {firebaseEnabled ? "Local Browser Passcode Fallback (Local Session Only)" : "Counselor Passcode"}
              </label>
              <input
                id="fms-admin-pass"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter counselor passcode"
                className="tap-target w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-[#0F172A]"
              />
            </div>

            {authError && (
              <p className="rounded-xl bg-[#FEF2F2] border border-[#DC2626] px-3 py-2 text-xs text-[#DC2626]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="tap-target w-full rounded-xl bg-[#0A36B6] py-3 text-sm font-semibold text-white hover:bg-[#1446C8]"
            >
              Sign In to Lead Console
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      {firebaseEnabled && !firebaseAdminSignedIn && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs text-amber-900">
          Signed in via local passcode (showing this browser&apos;s session leads only).{" "}
          <button
            type="button"
            onClick={() => void handleGoogleAdminLogin()}
            className="font-bold underline text-[#0A36B6] hover:text-[#1446C8]"
          >
            Sign in with Counselor Google ({COUNSELOR_ADMIN_EMAIL})
          </button>{" "}
          to sync all student leads across devices from Firestore.
        </div>
      )}
      <AdminCrmWorkspace
        leads={leads}
        events={events}
        loading={loading}
        liveAlert={liveAlert}
        onLeadsChange={setLeads}
        onRefresh={() => void refreshAll()}
      />
    </>
  );
}
