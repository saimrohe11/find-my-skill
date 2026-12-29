"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, GraduationCap, MapPin, Phone, User, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import {
  getStoredUtms,
  submitLead,
  validateIndianName,
  validateIndianPhone,
} from "@/lib/leadService";
import { loadAssessmentResult, loadSkillSignals } from "@/lib/sessionStore";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import { trackEvent } from "@/lib/analyticsTracker";
import { AxisVector, CodingComfort, LeadSubmissionPayload } from "@/types/skill";

const STATUS_OPTIONS = [
  "12th Student",
  "B.Com / BA / BBA",
  "B.Sc IT / BCA",
  "B.Tech / BE",
  "Graduate / Job Seeker",
  "Working Professional",
];

const CITY_OPTIONS = [
  "Mumbai",
  "Kalyan / Dombivli",
  "Thane",
  "Navi Mumbai",
  "Pune",
  "Bangalore",
  "Delhi NCR",
  "Other",
];

const MODAL_PINS = [
  { label: "Data & AI", pos: "bottom-24 left-5" },
  { label: "Cyber Security", pos: "bottom-24 right-5" },
  { label: "Full Stack", pos: "bottom-12 left-7" },
  { label: "Cloud & DevOps", pos: "bottom-12 right-6" },
  { label: "Digital Marketing", pos: "bottom-4 left-1/2 -translate-x-1/2" },
];

export interface UniversalAccessGateContextPayload {
  spiderScores?: AxisVector;
  skillIQScore?: number;
  skillIQPercentile?: number;
  archetype?: string;
  top3Skills?: string[];
  matchPercent?: number;
  skillGaps?: string[];
  sandboxScore?: number;
  resumeMatchScore?: number;
  aiRiskScore?: number;
  codingComfort?: CodingComfort;
  voiceInterviewScore?: number;
  voiceSubScores?: { clarity: number; pacing: number; fillerControl: number };
  fillerCount?: number;
  interviewTrack?: string;
  interviewStyle?: string;
  weakestQuestion?: string;
  weakestAnswer?: string;
  conversationTranscript?: string;
  parentReportGenerated?: boolean;
  parentReportLanguage?: "en" | "hi" | "mr";
  brutalRoastRun?: boolean;
  atsSurvivalVerdict?: string;
  topRejectionReason?: string;
  githubUsername?: string;
  githubRepoCount?: number;
  profileVisibilityScore?: number;
  copiedRepoFlag?: boolean;
  profileTargetTrack?: string;
  badgeId?: string;
  badgeUrl?: string;
  linkedInAddClicked?: boolean;
}

export interface UniversalAccessGateProps {
  variant?: "modal" | "inline";
  sourceTool: string;
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  defaultStatus?: string;
  showCallbackWindow?: boolean;
  contextPayload?: UniversalAccessGateContextPayload;
  onClose?: () => void;
  onSuccess?: (lead: LeadSubmissionPayload) => void;
}

export function UniversalAccessGate({
  variant = "inline",
  sourceTool,
  heading = "Unlock Your Skill DNA & Spider Graph",
  subheading = "Submit once to reveal your personalized benchmarks and unlock all 15 tools + A4 PDF.",
  ctaLabel = "Unlock Free Access & Book 1:1 Review",
  defaultStatus = "B.Com / BA / BBA",
  showCallbackWindow = false,
  contextPayload,
  onClose,
  onSuccess,
}: UniversalAccessGateProps) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentStatus, setCurrentStatus] = useState(
    STATUS_OPTIONS.includes(defaultStatus) ? defaultStatus : STATUS_OPTIONS[1]
  );
  const [city, setCity] = useState("Mumbai");
  const [locality, setLocality] = useState("");
  const [guidanceMode, setGuidanceMode] = useState<"Online Video Guidance" | "In-Person Counseling Nearby">(
    "Online Video Guidance"
  );
  const [callbackWindow, setCallbackWindow] = useState("Evening (5 PM - 8 PM)");
  const [coreConsent, setCoreConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const parsed = loadParsedResumeSession();
      if (!parsed) return;
      if (parsed.candidateName && !fullName) setFullName(parsed.candidateName);
      if (parsed.phone && !phone) setPhone(parsed.phone);
      if (parsed.educationStatus && STATUS_OPTIONS.includes(parsed.educationStatus)) {
        setCurrentStatus(parsed.educationStatus);
      }
      if (parsed.city && CITY_OPTIONS.includes(parsed.city)) {
        setCity(parsed.city);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (variant !== "modal") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nameCheck = validateIndianName(fullName);
    if (!nameCheck.valid) {
      setError(nameCheck.error || "Please enter your full name.");
      return;
    }

    const phoneCheck = validateIndianPhone(phone);
    if (!phoneCheck.valid) {
      setError(phoneCheck.error || "Please enter a valid 10-digit Indian mobile number to unlock your report.");
      return;
    }

    if (!coreConsent) {
      setError("Please tick the required consent checkbox above to unlock your free access.");
      return;
    }

    setSubmitting(true);
    try {
      const utms = getStoredUtms();
      const storedResult = loadAssessmentResult();
      const signals = loadSkillSignals();
      const parsedResume = loadParsedResumeSession();

      const res = await submitLead({
        fullName: nameCheck.cleaned,
        phone: phoneCheck.cleaned,
        email: parsedResume?.email,
        currentStatus,
        city,
        locality: locality.trim() || undefined,
        guidanceMode:
          guidanceMode === "Online Video Guidance" ? "Online Video Call" : "In-Person Counseling Nearby",
        preferredCallbackWindow: showCallbackWindow ? callbackWindow : undefined,
        sourceTool,
        spiderScores: contextPayload?.spiderScores ?? parsedResume?.resumeVector ?? storedResult?.userVector,
        skillIQScore: contextPayload?.skillIQScore ?? storedResult?.skillIQScore,
        skillIQPercentile: contextPayload?.skillIQPercentile ?? storedResult?.skillIQPercentile,
        archetype: contextPayload?.archetype ?? storedResult?.archetype.name,
        top3Skills:
          contextPayload?.top3Skills ??
          storedResult?.topMatches.slice(0, 3).map((m) => m.track.title) ??
          parsedResume?.rankedTracks.slice(0, 3).map((m) => m.track.title),
        matchPercent:
          contextPayload?.matchPercent ??
          storedResult?.topMatches[0]?.matchPercentage ??
          parsedResume?.rankedTracks[0]?.matchPercentage,
        skillGaps:
          contextPayload?.skillGaps ??
          storedResult?.topMatches[0]?.topSkillGaps.map((g) => `${g.label} (${g.delta} pts)`) ??
          parsedResume?.missingCriticalSkills.slice(0, 2),
        sandboxScore: contextPayload?.sandboxScore ?? signals.sandboxScore,
        resumeMatchScore: contextPayload?.resumeMatchScore ?? signals.resumeMatchScore ?? parsedResume?.atsMatchPercent,
        aiRiskScore: contextPayload?.aiRiskScore ?? signals.aiRiskScore ?? storedResult?.personalAiRiskScore,
        codingComfort: contextPayload?.codingComfort ?? storedResult?.intake.codingComfort,
        voiceInterviewScore: contextPayload?.voiceInterviewScore,
        voiceSubScores: contextPayload?.voiceSubScores,
        fillerCount: contextPayload?.fillerCount,
        interviewTrack: contextPayload?.interviewTrack,
        interviewStyle: contextPayload?.interviewStyle,
        weakestQuestion: contextPayload?.weakestQuestion,
        weakestAnswer: contextPayload?.weakestAnswer,
        conversationTranscript: contextPayload?.conversationTranscript,
        parentReportGenerated: contextPayload?.parentReportGenerated,
        parentReportLanguage: contextPayload?.parentReportLanguage,
        brutalRoastRun: contextPayload?.brutalRoastRun,
        atsSurvivalVerdict: contextPayload?.atsSurvivalVerdict,
        topRejectionReason: contextPayload?.topRejectionReason,
        githubUsername: contextPayload?.githubUsername,
        githubRepoCount: contextPayload?.githubRepoCount,
        profileVisibilityScore: contextPayload?.profileVisibilityScore,
        copiedRepoFlag: contextPayload?.copiedRepoFlag,
        profileTargetTrack: contextPayload?.profileTargetTrack,
        badgeId: contextPayload?.badgeId,
        badgeUrl: contextPayload?.badgeUrl,
        linkedInAddClicked: contextPayload?.linkedInAddClicked,
        resumeIntelligence: parsedResume
          ? {
              fileName: parsedResume.fileName,
              extractedName: parsedResume.candidateName,
              extractedEmail: parsedResume.email,
              extractedPhone: parsedResume.phone,
              extractedDegree: parsedResume.educationStatus,
              extractedCity: parsedResume.city,
              experienceLevel: parsedResume.experienceLevel,
              projectsFound: parsedResume.projects,
              detectedSkills: parsedResume.detectedSkills,
              missingSkills: parsedResume.missingCriticalSkills,
              atsScore: parsedResume.atsMatchPercent,
              summarySnippet: parsedResume.summarySnippet,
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

      void trackEvent("gate_submitted", `Gate Unlocked by ${nameCheck.cleaned} (${city})`, {
        sourceTool,
        city,
      });
      onSuccess?.(res.lead);
    } catch {
      setError("Submission encountered a network issue. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  const formBody = (
    <div className="bg-white p-6 md:p-8 text-[#1A1D21]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-full border border-[#FDBA74] bg-[#FFF4ED] px-3 py-1 text-xs font-semibold text-[#C2410C]">
            100% Free Access Pass · Fill Once, Unlock All 15 Tools
          </span>
          <h3 className="mt-3 text-xl md:text-2xl font-bold tracking-tight text-[#0F172A]">
            {heading}
          </h3>
          {subheading && <p className="mt-1 text-xs leading-relaxed text-slate-600">{subheading}</p>}
        </div>

        {variant === "modal" && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-[#FAF8F5] text-gray-600 hover:text-[#1A1D21] transition-colors"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
        {/* Full Name */}
        <div>
          <label htmlFor="fms-fullname" className="block text-xs font-semibold text-gray-700 mb-1">
            Full Name *
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              id="fms-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Kulkarni"
              className="h-11 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-3.5 text-sm text-[#1A1D21] placeholder:text-gray-400 focus:border-[#1446C8] focus:outline-none"
            />
          </div>
        </div>

        {/* 2-Column Row: Phone | Qualification */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="fms-phone" className="block text-xs font-semibold text-gray-700 mb-1">
              Phone No. (+91) *
            </label>
            <div className="flex h-11 overflow-hidden rounded-lg border border-gray-200 bg-white focus-within:border-[#1446C8]">
              <span className="flex items-center gap-1.5 border-r border-gray-200 bg-[#FAF8F5] px-2.5 font-mono text-xs font-semibold text-gray-600">
                <Phone className="h-3.5 w-3.5 text-gray-400" />
                +91
              </span>
              <input
                id="fms-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="98XXXXXXXX"
                className="w-full bg-transparent px-3 font-mono text-sm tabular-nums text-[#1A1D21] placeholder:text-gray-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fms-status" className="block text-xs font-semibold text-gray-700 mb-1">
              Current Qualification *
            </label>
            <div className="relative">
              <GraduationCap className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                id="fms-status"
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="h-11 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-[#1A1D21] focus:border-[#1446C8] focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 2-Column Row: City | Preferred Mode */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="fms-city" className="block text-xs font-semibold text-gray-700 mb-1">
              Your City *
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                id="fms-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-[#1A1D21] focus:border-[#1446C8] focus:outline-none"
              >
                {CITY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-gray-700 mb-1">Preferred Mode</span>
            <div className="grid grid-cols-2 gap-1.5 h-11">
              {(["Online Video Guidance", "In-Person Counseling Nearby"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setGuidanceMode(mode)}
                  className={`rounded-lg border px-2 text-xs font-semibold transition-colors ${
                    guidanceMode === mode
                      ? "border-[#1446C8] bg-[#EEF2FF] text-[#1446C8]"
                      : "border-gray-200 bg-[#FAF8F5] text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {mode === "Online Video Guidance" ? "Online Video" : "In-Person"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Optional Locality & Optional Callback Window */}
        <div className={`grid grid-cols-1 gap-3 ${showCallbackWindow ? "sm:grid-cols-2" : ""}`}>
          <div>
            <input
              id="fms-locality"
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Area / Locality (e.g. Kalyan)"
              aria-label="Area or Locality"
              className="h-10 w-full rounded-lg border border-gray-200 bg-[#FAF8F5] px-3 text-xs text-[#1A1D21] placeholder:text-gray-400 focus:border-[#1446C8] focus:bg-white focus:outline-none"
            />
          </div>
          {showCallbackWindow && (
            <div>
              <select
                id="fms-slot"
                aria-label="Preferred Callback Window"
                value={callbackWindow}
                onChange={(e) => setCallbackWindow(e.target.value)}
                className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-[#1A1D21]"
              >
                <option value="Morning (10 AM - 1 PM)">Morning (10 AM - 1 PM)</option>
                <option value="Afternoon (1 PM - 5 PM)">Afternoon (1 PM - 5 PM)</option>
                <option value="Evening (5 PM - 8 PM)">Evening (5 PM - 8 PM)</option>
              </select>
            </div>
          )}
        </div>

        {/* Compact Neutral DPDP Act 2023 Consent */}
        <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-3.5 space-y-2 text-[11.5px] leading-relaxed text-gray-600">
          <p>
            We use your name, mobile number, qualification, and city strictly to unlock your free Find My Skills reports/PDFs and arrange your optional 1:1 skill review with our verified counseling partner. Withdraw anytime via{" "}
            <Link href="/privacy" className="underline text-[#1446C8]">
              Privacy Notice
            </Link>{" "}
            or{" "}
            <Link href="/privacy-withdraw" className="underline text-[#B45309]">
              Delete My Data
            </Link>
            .
          </p>

          <label className="flex items-start gap-2 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={coreConsent}
              onChange={(e) => setCoreConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#1446C8]"
            />
            <span className="font-semibold text-[#1A1D21]">
              I agree to unlock my free Find My Skills access &amp; receive my roadmap/guidance on WhatsApp or Phone (18+ or with guardian consent). *
            </span>
          </label>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#1446C8]"
            />
            <span>Send me free Indian hiring alerts &amp; skill guides on WhatsApp. (Optional)</span>
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="tap-target w-full h-12 rounded-lg bg-[#1446C8] hover:bg-[#0F37A3] px-5 text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-colors duration-150 disabled:opacity-60"
        >
          <span>{submitting ? "Unlocking free pass..." : ctaLabel}</span>
          {!submitting && <ChevronRight className="h-4 w-4" />}
        </button>

        {/* Bottom Honest Proof Strip */}
        <div className="flex items-center justify-center gap-2.5 pt-1 text-xs text-gray-500">
          <span className="flex -space-x-1.5" aria-hidden="true">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#1446C8] text-[9px] font-bold text-white">
              DA
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#EA580C] text-[9px] font-bold text-white">
              CS
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#0F766E] text-[9px] font-bold text-white">
              FS
            </span>
          </span>
          <span>
            <strong className="text-[#1A1D21]">34+ skill tracks</strong> mapped with 2026–27 Indian hiring data
          </span>
        </div>
      </form>
    </div>
  );

  if (variant === "modal") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={heading}
      >
        <div
          className="my-auto w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 bg-white"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left Split-Screen Visual Panel */}
          <div className="relative md:col-span-5 min-h-[260px] md:min-h-full bg-[#0B1120] p-6 sm:p-7 flex flex-col justify-between text-white overflow-hidden">
            <Image
              src="/images/modal-left-visual.webp"
              alt="FindMySkill free career intelligence visualization"
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className="object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(11,17,32,0.82) 0%, rgba(11,17,32,0.35) 55%, rgba(11,17,32,0.85) 100%)",
              }}
            />

            <div className="relative z-10 space-y-5">
              <BrandLogo variant="dark" size="md" animated />
              <h2 className="text-2xl sm:text-[26px] font-bold leading-tight tracking-tight text-white">
                Invest in your skills.{" "}
                <span className="block">
                  Unlock all <span className="text-[#FB923C]">15 tools</span> &amp;
                </span>
                <span className="block">
                  your Skill DNA — <span className="text-[#FB923C]">Free.</span>
                </span>
              </h2>
            </div>

            {/* Floating White Skill Pins Over Visual (Desktop) */}
            <div className="relative z-10 hidden md:block h-44 mt-4">
              {MODAL_PINS.map((pin) => (
                <span
                  key={pin.label}
                  className={`absolute ${pin.pos} rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#1A1D21] shadow-md whitespace-nowrap`}
                >
                  {pin.label}
                </span>
              ))}
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="md:col-span-7">{formBody}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
      {formBody}
    </div>
  );
}
