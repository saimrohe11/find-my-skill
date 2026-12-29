"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, CheckCircle2, GraduationCap, MapPin, Phone, User, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useAccessGate } from "@/context/AccessGateContext";
import { useAuth } from "@/context/AuthContext";
import {
  getStoredUtms,
  submitLead,
  validateIndianName,
  validateIndianPhone,
} from "@/lib/leadService";
import { loadAssessmentResult, loadSkillSignals } from "@/lib/sessionStore";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import { trackEvent } from "@/lib/analyticsTracker";

const POPUP_FILLED_KEY = "fms_counseling_filled_v1";
const TRIGGER_DELAY_MS = 20000;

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
  "Other",
];

const EXCLUDED_PATHS = [
  "/admin-leads",
  "/privacy",
  "/privacy-withdraw",
  "/test",
  "/book-audit",
  "/results",
  "/tools/voice-interview",
];

export function ScrollCounselingPopup() {
  const pathname = usePathname();
  const { unlocked, hydrated, isGateOpen, grantPass } = useAccessGate();
  const { user, authModalMode } = useAuth();

  const [open, setOpen] = useState(false);
  const [closedThisVisit, setClosedThisVisit] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [cityChoice, setCityChoice] = useState("Mumbai");
  const [customCity, setCustomCity] = useState("");
  const [qualification, setQualification] = useState(QUALIFICATION_OPTIONS[1]);
  const [guidanceMode, setGuidanceMode] = useState<"Online Video Call" | "In-Person Counseling Nearby">(
    "Online Video Call"
  );
  const [callbackWindow, setCallbackWindow] = useState("Evening (5 PM - 8 PM)");
  const [coreConsent, setCoreConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visitStartRef = useRef<number | null>(null);
  const resolvedCity = cityChoice === "Other" ? customCity.trim() : cityChoice;

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    if (closedThisVisit || open || submitted) return;
    if (unlocked || user || isGateOpen || authModalMode) return;
    if (EXCLUDED_PATHS.some((p) => pathname.startsWith(p))) return;

    let alreadyFilled = false;
    try {
      alreadyFilled = localStorage.getItem(POPUP_FILLED_KEY) === "true";
    } catch {
      alreadyFilled = false;
    }
    if (alreadyFilled) return;

    if (visitStartRef.current === null) {
      visitStartRef.current = Date.now();
    }

    const elapsed = Date.now() - visitStartRef.current;
    const remaining = Math.max(0, TRIGGER_DELAY_MS - elapsed);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (isGateOpen || authModalMode || unlocked || user) return;
      try {
        if (localStorage.getItem(POPUP_FILLED_KEY) === "true") return;
      } catch {
        // ignore
      }
      setOpen(true);
      void trackEvent("page_view", "20s Visit Counseling Popup Displayed", {
        path: pathname,
        trigger: "visit-20s",
      });
    }, remaining);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [hydrated, closedThisVisit, open, submitted, unlocked, user, isGateOpen, authModalMode, pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setClosedThisVisit(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const dismissPopup = () => {
    setOpen(false);
    setClosedThisVisit(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nameChk = validateIndianName(fullName);
    if (!nameChk.valid) {
      setError(nameChk.error || "Please enter your full name.");
      return;
    }

    const phoneChk = validateIndianPhone(phone);
    if (!phoneChk.valid) {
      setError(phoneChk.error || "Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (resolvedCity.length < 2) {
      setError("Please select or enter your city.");
      return;
    }

    if (!coreConsent) {
      setError("Please tick the required consent box to book your free session.");
      return;
    }

    setSubmitting(true);
    try {
      const scan = loadAssessmentResult();
      const signals = loadSkillSignals();
      const resume = loadParsedResumeSession();
      const utms = getStoredUtms();

      const res = await submitLead({
        fullName: nameChk.cleaned,
        phone: phoneChk.cleaned,
        email: resume?.email,
        currentStatus: qualification,
        city: resolvedCity,
        guidanceMode,
        preferredCallbackWindow: callbackWindow,
        sourceTool: "scroll-20s-counseling-popup",
        spiderScores: resume?.resumeVector || scan?.userVector,
        skillIQScore: scan?.skillIQScore,
        skillIQPercentile: scan?.skillIQPercentile,
        archetype: scan?.archetype.name,
        top3Skills:
          resume?.rankedTracks.slice(0, 3).map((m) => m.track.title) ||
          scan?.topMatches.slice(0, 3).map((m) => m.track.title),
        matchPercent: resume?.rankedTracks[0]?.matchPercentage || scan?.topMatches[0]?.matchPercentage,
        skillGaps: scan?.topMatches[0]?.topSkillGaps.map((g) => `${g.label} (-${g.delta} pts)`) || resume?.missingCriticalSkills.slice(0, 2),
        resumeMatchScore: resume?.atsMatchPercent ?? signals.resumeMatchScore,
        sandboxScore: signals.sandboxScore,
        aiRiskScore: signals.aiRiskScore ?? scan?.personalAiRiskScore,
        codingComfort: scan?.intake.codingComfort,
        utmSource: utms.utmSource,
        utmMedium: utms.utmMedium,
        utmCampaign: utms.utmCampaign,
        consentVersion: "v1.0-2026",
        consentTimestamp: new Date().toISOString(),
        coreCallbackConsent: true,
        marketingConsent: false,
      });

      try {
        localStorage.setItem(POPUP_FILLED_KEY, "true");
      } catch {
        // ignore
      }
      grantPass(res.lead);
      setSubmitted(true);
      void trackEvent("callback_booked", `20s Visit Counseling Booked (${resolvedCity})`, {
        sourceTool: "visit-20s-counseling-popup",
        city: resolvedCity,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      onClick={dismissPopup}
      role="dialog"
      aria-modal="true"
      aria-label="Book Free 1:1 Career Counselling Session"
    >
      <div
        className="relative my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full siri-gradient-bg" />
        <button
          type="button"
          onClick={dismissPopup}
          aria-label="Close counselling popup"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-[#FAF8F4] text-slate-600 hover:text-[#0F172A]"
        >
          <X className="h-4 w-4" />
        </button>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4" noValidate>
            <div className="space-y-1.5 pr-8">
              <div className="flex items-center gap-2">
                <BrandLogo variant="light" size="sm" />
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#059669]">
                  100% Free Session
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A] pt-1">
                Book Your Free 1:1 Career Counselling Session
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Get clarity on Coding vs Non-Coding IT roles, Indian fresher salaries (₹4.5–12 LPA), and a custom 6-month roadmap.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="scp-name" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="scp-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Pranav Joshi"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="scp-phone" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Mobile Number (+91) *
                </label>
                <div className="flex h-11 overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#0A36B6]">
                  <span className="flex items-center gap-1 border-r border-slate-200 bg-[#FAF8F4] px-2.5 font-mono text-xs font-semibold text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> +91
                  </span>
                  <input
                    id="scp-phone"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="scp-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Your City *
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <select
                    id="scp-city"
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

              <div>
                <label htmlFor="scp-qual" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Qualification *
                </label>
                <div className="relative">
                  <GraduationCap className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <select
                    id="scp-qual"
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
            </div>

            {cityChoice === "Other" && (
              <div>
                <label htmlFor="scp-custom-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Enter Your City Name *
                </label>
                <input
                  id="scp-custom-city"
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder="e.g. Surat, Jaipur, Indore..."
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-bold text-slate-700 mb-1">Session Mode</span>
                <div className="grid grid-cols-2 gap-1.5 h-11">
                  {(["Online Video Call", "In-Person Counseling Nearby"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setGuidanceMode(m)}
                      className={`rounded-lg border px-2 text-xs font-semibold transition-colors ${
                        guidanceMode === m
                          ? "border-[#0A36B6] bg-[#EFF6FF] text-[#0A36B6]"
                          : "border-slate-200 bg-[#FAF8F4] text-slate-600"
                      }`}
                    >
                      {m === "Online Video Call" ? "Video Call" : "In-Person"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="scp-slot" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Preferred Slot
                </label>
                <div className="relative">
                  <CalendarClock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <select
                    id="scp-slot"
                    value={callbackWindow}
                    onChange={(e) => setCallbackWindow(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                  >
                    <option value="Morning (10 AM - 1 PM)">Morning (10 AM - 1 PM)</option>
                    <option value="Afternoon (2 PM - 5 PM)">Afternoon (2 PM - 5 PM)</option>
                    <option value="Evening (5 PM - 8 PM)">Evening (5 PM - 8 PM)</option>
                  </select>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-[#FAF8F4] p-3 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={coreConsent}
                onChange={(e) => setCoreConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0A36B6]"
              />
              <span>
                I request a free 1:1 career &amp; skill counselling call and agree to the{" "}
                <Link href="/privacy" className="font-semibold text-[#0A36B6] underline">
                  Privacy Notice
                </Link>
                . *
              </span>
            </label>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="tap-target w-full rounded-xl bg-[#0A36B6] hover:bg-[#1446C8] py-3.5 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60"
            >
              {submitting ? "Confirming Free Session..." : "Book Free Counselling & Unlock All 15 Tools →"}
            </button>
          </form>
        ) : (
          <div className="p-7 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#059669] border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-[#0F172A]">
              Free 1:1 Counselling Session Confirmed
            </h2>
            <p className="text-sm text-slate-600">
              Our senior advisor will connect during <strong>{callbackWindow}</strong> ({guidanceMode}). Your Free Pass is now active across all 15 tools.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/test"
                onClick={dismissPopup}
                className="tap-target rounded-xl bg-[#0A36B6] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1446C8]"
              >
                Take 3-Min Skill Scan →
              </Link>
              <button
                type="button"
                onClick={dismissPopup}
                className="tap-target rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A]"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
