"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { useAccessGate } from "@/context/AccessGateContext";
import { askGeminiWithFmsPrompt, GeminiStructuredResponse } from "@/lib/geminiService";
import { analyzeResumeAndJd } from "@/lib/resumeAnalyzer";
import {
  extractTextFromResumeFile,
  ParsedResumeIntelligence,
  parseFullResumeIntelligence,
  saveParsedResumeSession,
} from "@/lib/resumeParser";
import { saveSkillSignal } from "@/lib/sessionStore";
import { submitResumeLead } from "@/lib/leadService";
import { trackEvent } from "@/lib/analyticsTracker";
import { BrandLogo } from "./BrandLogo";
import { DiagnosticLoader } from "./DiagnosticLoader";
import { ParallaxStage, ScrollReveal } from "./motion/ScrollPrimitives";

const HERO_TABS = [
  { id: "all", label: "ALL SKILLS", placeholder: "Try: High-paying IT skill after B.Com without heavy coding" },
  { id: "data", label: "DATA & AI", placeholder: "Try: Best projects & salary for Data Science & SQL in Mumbai" },
  { id: "cyber", label: "CYBER", placeholder: "Try: Can a non-IT grad enter Ethical Hacking & SOC?" },
  { id: "fullstack", label: "FULL STACK", placeholder: "Try: Python Full-Stack vs MERN Full-Stack for freshers" },
  { id: "marketing", label: "MARKETING", placeholder: "Try: Performance Marketing vs 2-Yr MBA salary ROI" },
  { id: "nocode", label: "NON-CODING", placeholder: "Try: IT jobs without heavy LeetCode coding" },
  { id: "bcom", label: "AFTER B.COM", placeholder: "Try: Best skills after B.Com for ₹6+ LPA" },
] as const;

const QUICK_CHIPS = [
  { label: "IT jobs without coding?", query: "High-paying IT skills without heavy coding?", isRoute: false },
  { label: "Best skill after B.Com", query: "Best skills after B.Com for ₹6+ LPA?", isRoute: false },
  { label: "Data Science vs Cyber?", query: "Data Science vs. Cyber Security in India 2027?", isRoute: false },
  { label: "Test my Skill DNA (3 min)", query: "/test", isRoute: true },
];

const CYCLING_PLACEHOLDERS = [
  'Try: "High-paying IT skill after B.Com without coding?"',
  'Try: "Data Science vs Cyber Security salary in Mumbai"',
  'Try: "How to switch from BPO to Cloud in 6 months?"',
  'Try: "Check my resume ATS score for Data Analyst"',
];

export function HeroSection() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { unlocked, pass, openGateModal, recordToolActivity } = useAccessGate();

  // Ask FMS (Gemini) state
  const [activeTab, setActiveTab] = useState<(typeof HERO_TABS)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [phIdx, setPhIdx] = useState(0);
  const [phChars, setPhChars] = useState(CYCLING_PLACEHOLDERS[0].length);
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<GeminiStructuredResponse | null>(null);

  useEffect(() => {
    if (reduced || inputFocused || query.trim().length > 0) return;
    if (activeTab !== "all") return;
    const target = CYCLING_PLACEHOLDERS[phIdx];
    if (phChars < target.length) {
      const t = window.setTimeout(() => setPhChars((c) => c + 2), 34);
      return () => window.clearTimeout(t);
    }
    const nextPause = window.setTimeout(() => {
      const nextIdx = (phIdx + 1) % CYCLING_PLACEHOLDERS.length;
      setPhIdx(nextIdx);
      setPhChars(8);
    }, 2400);
    return () => window.clearTimeout(nextPause);
  }, [phIdx, phChars, inputFocused, query, activeTab, reduced]);

  // Resume Upload dropzone state
  const [dragActive, setDragActive] = useState(false);
  const [parsingResume, setParsingResume] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [parsedResume, setParsedResume] = useState<ParsedResumeIntelligence | null>(null);
  const [compareTargetSlug, setCompareTargetSlug] = useState<string>("business-data-analytics");

  const activeTabObj = HERO_TABS.find((t) => t.id === activeTab) || HERO_TABS[0];

  const handleParsedText = async (rawText: string, fileName: string) => {
    const intel = parseFullResumeIntelligence(rawText, fileName);
    setParsedResume(intel);
    const bestSlug = intel.rankedTracks[0]?.track.slug || "business-data-analytics";
    setCompareTargetSlug(bestSlug);
    saveParsedResumeSession(intel);
    saveSkillSignal({ resumeMatchScore: intel.atsMatchPercent });

    await submitResumeLead({
      fileName: intel.fileName,
      candidateName: intel.candidateName,
      email: intel.email,
      phone: intel.phone,
      educationStatus: intel.educationStatus,
      city: intel.city,
      experienceLevel: intel.experienceLevel,
      projects: intel.projects,
      detectedSkills: intel.detectedSkills,
      missingSkills: intel.missingCriticalSkills,
      atsScore: intel.atsMatchPercent,
      summarySnippet: intel.summarySnippet,
      spiderScores: intel.resumeVector,
      topMatches: intel.rankedTracks.slice(0, 3).map((m) => ({
        title: m.track.title,
        matchPercentage: m.matchPercentage,
      })),
      sourceTool: "resume-upload-hero",
    });

    void trackEvent("resume_uploaded", `Hero Upload: ${fileName} (${intel.detectedSkills.length} skills)`, {
      fileName,
      skillsDetected: intel.detectedSkills.length,
      atsScore: intel.atsMatchPercent,
      topMatch: intel.rankedTracks[0]?.track.shortTitle || "Analytics",
      toolId: "resume-upload-hero",
    });
  };

  const handleResumeFile = async (file: File) => {
    setResumeError(null);
    setParsingResume(true);
    try {
      const text = await extractTextFromResumeFile(file);
      if (!text || text.length < 25) {
        setResumeError("Could not extract readable text. Please try another text-based PDF, DOCX, or TXT resume.");
        return;
      }
      await handleParsedText(text, file.name);
    } catch {
      setResumeError("Unable to read that file. Please upload a text-based PDF, DOCX, or TXT resume.");
    } finally {
      setParsingResume(false);
    }
  };

  const liveComparison = parsedResume
    ? analyzeResumeAndJd(parsedResume.rawText, compareTargetSlug)
    : null;

  const triggerDiagnose = async (customQ?: string) => {
    const q = (customQ ?? query).trim() || activeTabObj.placeholder.replace(/^Try:\s*/i, "");
    setQuery(q);
    void trackEvent("ask_fms_prompt", `Hero Ask FMS: ${q.slice(0, 70)}`, {
      prompt: q,
      toolId: "hero-ask-fms",
    });

    const executeQuery = async () => {
      setAsking(true);
      try {
        const resp = await askGeminiWithFmsPrompt({
          prompt: q,
          context: {
            currentRoute: "/",
            qualification: parsedResume?.educationStatus || pass?.currentStatus,
            city: parsedResume?.city || pass?.city,
            spiderScores: parsedResume?.resumeVector,
            detectedSkills: parsedResume?.detectedSkills,
            topMatchedTracks: parsedResume?.rankedTracks.slice(0, 3).map((m) => m.track.title),
            resumeSummarySnippet: parsedResume?.summarySnippet,
          },
        });
        setAnswer(resp);
        recordToolActivity({ toolId: "hero-ask-fms" });
      } finally {
        setAsking(false);
      }
    };

    // Show immediate intelligent preview when unlocked OR directly for demo-frictionless Q&A; gate high-intent actions if locked
    if (unlocked || parsedResume) {
      await executeQuery();
      return;
    }

    // Also allow instant live preview inside hero if user asks right from the hero bar, then softly offer Free Pass CTA inside card, OR follow soft-gate cleanly:
    openGateModal({
      sourceTool: "hero-ask-fms",
      heading: "Unlock Your Tailored Gemini Answer",
      subheading:
        "Submit once to reveal your personalized Ask FMS breakdown, Resume Spider Graph & all 15 free career tools.",
      ctaLabel: "Unlock Answer & Free Pass",
      contextPayload: { top3Skills: [q] },
      onSuccess: () => {
        void executeQuery();
      },
    });
  };

  return (
    <section className="relative min-h-[92vh] w-full overflow-hidden bg-[#0B1120] pt-24 pb-14 flex items-center justify-center">
      <ParallaxStage offset={24} className="absolute inset-0 pointer-events-none">
        <Image
          src="/images/hero-tech-campus.webp"
          alt="Indian technology innovation district at golden sunset"
          fill
          priority
          sizes="100vw"
          className="object-cover scale-105"
        />
      </ParallaxStage>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 34%, rgba(249,115,22,0.16) 0%, rgba(20,70,200,0.15) 42%, rgba(11,17,32,0) 68%), linear-gradient(180deg, rgba(11,15,28,0.44) 0%, rgba(11,15,28,0.68) 54%, rgba(11,15,28,0.92) 100%)",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Centered Brand Headline */}
        <ScrollReveal y={14} className="text-center max-w-4xl mx-auto">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-md shadow-lg">
            <BrandLogo variant="icon-only" size="sm" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
              India&rsquo;s 100% Free Skill &amp; Resume Intelligence
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white drop-shadow-sm leading-[1.06]">
            Find My <span className="text-[#F97316]">Skills</span>
          </h1>
          <p className="mt-3 text-base sm:text-xl font-medium text-slate-200 max-w-2xl mx-auto">
            Upload your resume or ask anything — map your Skill DNA &amp; compare against 34+ high-paying Indian skill tracks.
          </p>
        </ScrollReveal>

        {/* Dual-Power Hero Grid: Left Resume Upload (5 cols) | Right Gemini Ask FMS (7 cols) */}
        <div className="mt-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL: Instant Upload Your Resume Dropzone */}
          <ScrollReveal delay={0.05} y={18} className="lg:col-span-5">
            <div className="rounded-2xl border border-white/20 bg-[#0F172A]/82 p-5 backdrop-blur-md shadow-2xl text-white">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F97316]">
                  <FileText className="h-3.5 w-3.5" /> Resume-to-Spider Engine
                </span>
                <span className="text-[11px] font-semibold text-slate-300">
                  Private Browser Parsing
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void handleResumeFile(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                aria-label="Upload your resume PDF, DOCX, or TXT"
                className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                  dragActive
                    ? "border-[#F97316] bg-[#F97316]/15"
                    : "border-white/25 bg-white/[0.04] hover:border-white/45 hover:bg-white/[0.08]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleResumeFile(f);
                  }}
                />
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#1446C8] text-white shadow-lg">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-white">
                  {parsingResume ? "Extracting Skills & Plotting Spider Graph..." : "Drop your Resume (.PDF, .DOCX, .TXT)"}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Extracts skills, ATS score &amp; projects client-side in 1 second
                </p>
                <span className="mt-3 inline-block rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-[10px] font-semibold text-emerald-300">
                  Extracts All Details · Auto Spider Graph · Compare 34+ Skills
                </span>
              </div>

              {parsingResume && (
                <div className="mt-3">
                  <DiagnosticLoader
                    compact
                    variant="dark"
                    title="Resume X-Ray"
                    steps={[
                      "Reading PDF / DOCX structure...",
                      "Matching 124+ Indian hiring skills...",
                      "Plotting 6-axis Skill DNA...",
                    ]}
                  />
                </div>
              )}

              {resumeError && (
                <p className="mt-2.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs text-rose-200">
                  {resumeError}
                </p>
              )}

              {/* Quick Resume X-Ray Inline Preview */}
              {parsedResume ? (
                <div className="mt-4 rounded-xl border border-white/15 bg-white p-4 text-[#0F172A] space-y-3 shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-[#059669] flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {parsedResume.detectedSkills.length} Skills Detected · {parsedResume.educationStatus}
                      </p>
                      <p className="text-sm font-extrabold text-[#0F172A] mt-0.5">
                        {parsedResume.candidateName || parsedResume.fileName}
                        {parsedResume.city ? ` · ${parsedResume.city}` : ""}
                      </p>
                    </div>
                    <span className="tabular-mono rounded-lg bg-[#EFF6FF] border border-blue-200 px-2.5 py-1 text-xs font-extrabold text-[#0A36B6]">
                      {liveComparison?.atsMatchPercent ?? parsedResume.atsMatchPercent}% Fit
                    </span>
                  </div>

                  <div>
                    <label htmlFor="hero-resume-compare" className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Compare Resume Against Any Track ({SKILL_TRACKS.length} Tracks):
                    </label>
                    <select
                      id="hero-resume-compare"
                      value={compareTargetSlug}
                      onChange={(e) => setCompareTargetSlug(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-[#FAF8F4] px-2.5 text-xs font-semibold text-[#0F172A]"
                    >
                      {SKILL_TRACKS.map((t) => (
                        <option key={t.slug} value={t.slug}>
                          {t.title} (₹{t.salaryLpa.fresher[0]}–{t.salaryLpa.fresher[1]}L)
                        </option>
                      ))}
                    </select>
                  </div>

                  {liveComparison && (
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {liveComparison.missingCriticalSkills.slice(0, 3).map((ms) => (
                        <span key={ms.id} className="rounded bg-rose-50 border border-rose-200 px-2 py-0.5 font-semibold text-rose-700">
                          Gap: {ms.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => router.push("/results?source=resume")}
                      className="btn-cobalt-sheen tap-target w-full rounded-lg bg-[#0A36B6] hover:bg-[#1446C8] px-3.5 py-2.5 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Spider Graph &amp; Compare</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      href="/tools/resume-xray?mode=brutal"
                      className="tap-target w-full rounded-lg bg-[#E11D48] hover:bg-[#BE123C] px-3.5 py-2.5 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>6-Sec Brutal Roast 🔥</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-[11px] leading-relaxed text-slate-300 text-center">
                  Free private analysis · Saves your profile to unlock your roadmap &amp; optional 1:1 skill audit
                </p>
              )}
            </div>
          </ScrollReveal>

          {/* RIGHT PANEL: Ask FMS Powered by Live Gemini API */}
          <ScrollReveal delay={0.1} y={18} className="lg:col-span-7">
            <div className="rounded-2xl border border-white/15 bg-black/25 p-5 sm:p-6 backdrop-blur-sm text-white">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                  <Sparkles className="h-3.5 w-3.5" /> Ask FMS · Live Gemini Skill Mentor
                </span>
                <span className="font-mono text-[10px] text-slate-300 hidden sm:inline">
                  Grounded on 34 Indian Skill Tracks
                </span>
              </div>

              <div className="flex items-center justify-between gap-1 overflow-x-auto rounded-t-xl border border-b-0 border-white/15 bg-[#111827]/90 px-3 sm:px-4 pt-2.5">
                {HERO_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative shrink-0 px-2 pb-2.5 text-[10px] sm:text-[11px] font-bold tracking-wide uppercase transition-colors duration-150 whitespace-nowrap ${
                        active ? "text-white" : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <motion.span
                          layoutId="hero-ask-tab-underline"
                          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#F97316]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void triggerDiagnose();
                }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-b-xl bg-white p-2 shadow-2xl"
              >
                <input
                  type="text"
                  value={query}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    activeTab === "all" && !inputFocused && !reduced
                      ? CYCLING_PLACEHOLDERS[phIdx].slice(0, phChars)
                      : activeTabObj.placeholder
                  }
                  aria-label="Ask Find My Skills anything about Indian job skills"
                  className="flex-1 bg-transparent px-3 py-2.5 text-sm sm:text-base text-[#0F172A] outline-none placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={asking}
                  className="btn-cobalt-sheen tap-target rounded-lg bg-[#0A36B6] px-7 py-3 text-sm font-bold text-white hover:bg-[#1446C8] transition-colors duration-150 shrink-0 shadow-xs disabled:opacity-60"
                >
                  {asking ? "Analyzing..." : "Ask"}
                </button>
              </form>

              {asking && (
                <div className="mt-3">
                  <DiagnosticLoader
                    compact
                    variant="dark"
                    title="Gemini Ask FMS"
                    steps={[
                      "Checking 34 Indian skill benchmarks...",
                      "Calibrating 2026–27 fresher LPA data...",
                      "Crafting actionable next steps...",
                    ]}
                  />
                </div>
              )}

              {/* Gemini AI Response Card */}
              {answer && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 text-left text-[#0F172A] shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                        ASK FMS · {answer.poweredBy === "gemini" ? "GEMINI LIVE RESPONSE" : "34-TRACK ENGINE"}
                      </span>
                      <h2 className="mt-1 text-base font-extrabold text-[#0F172A]">{answer.headline}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnswer(null)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
                      aria-label="Close answer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{answer.answer}</p>
                  <ul className="mt-3 space-y-1.5">
                    {answer.highlights.map((h) => (
                      <li key={h} className="text-xs font-medium text-[#0F172A] flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0A36B6] shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-3">
                    {answer.recommendedLinks.map((lnk) => (
                      <Link
                        key={lnk.href}
                        href={lnk.href}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0A36B6] hover:underline"
                      >
                        <span>{lnk.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick-Prompt Action Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {QUICK_CHIPS.map((chip) =>
                  chip.isRoute ? (
                    <Link
                      key={chip.label}
                      href={chip.query}
                      className="tap-target inline-flex items-center whitespace-nowrap rounded-lg border border-white/20 bg-[#111827]/75 px-3 py-2 text-xs font-medium text-white backdrop-blur-md hover:bg-[#111827] hover:border-white/40 transition-colors"
                    >
                      {chip.label}
                    </Link>
                  ) : (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => void triggerDiagnose(chip.query)}
                      className="tap-target inline-flex items-center whitespace-nowrap rounded-lg border border-white/20 bg-[#111827]/75 px-3 py-2 text-xs font-medium text-white backdrop-blur-md hover:bg-[#111827] hover:border-white/40 transition-colors"
                    >
                      {chip.label}
                    </button>
                  )
                )}

                <Link
                  href="/test"
                  className="tap-target inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#0A36B6] shadow-md hover:bg-slate-50 transition-colors shrink-0"
                >
                  <span>Start Free Skill Scan ›</span>
                </Link>
              </div>

              <p className="mt-4 text-xs text-slate-300">
                2026–27 Indian hiring benchmarks · 100% Free Forever · 15 Interactive Tools · Zero course paywalls
              </p>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
