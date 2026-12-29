"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, FileText, Flame, Lock, Mic, Sparkles, Upload, Users, XCircle } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { analyzeResumeAndJd } from "@/lib/resumeAnalyzer";
import {
  extractTextFromResumeFile,
  loadParsedResumeSession,
  ParsedResumeIntelligence,
  parseFullResumeIntelligence,
  saveParsedResumeSession,
} from "@/lib/resumeParser";
import { getResumeAiReview, GeminiStructuredResponse } from "@/lib/geminiService";
import { submitResumeLead } from "@/lib/leadService";
import { trackEvent } from "@/lib/analyticsTracker";
import { SpiderGraph } from "@/components/SpiderGraph";
import { BrutalRecruiterSimulator } from "@/components/BrutalRecruiterSimulator";
import { ParentConvincerModal } from "@/components/ParentConvincerModal";
import { saveSkillSignal } from "@/lib/sessionStore";
import { useAccessGate } from "@/context/AccessGateContext";
import { AxisVector } from "@/types/skill";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { TermHelp } from "@/components/TermHelp";

const MASKED_VECTOR: AxisVector = {
  analytical: 64,
  creative: 58,
  systems: 60,
  communication: 66,
  execution: 70,
  aiAdaptability: 62,
};

export default function ResumeXRayPage() {
  const reduced = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState("Upload your resume");
  const [targetSlug, setTargetSlug] = useState(SKILL_TRACKS[0].slug);
  const [jdText, setJdText] = useState("");
  const [parsingFile, setParsingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [aiReview, setAiReview] = useState<GeminiStructuredResponse | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [sessionParsed, setSessionParsed] = useState<ParsedResumeIntelligence | null>(null);
  const [xrayMode, setXrayMode] = useState<"professional" | "brutal">("professional");
  const [parentOpen, setParentOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "brutal") {
        setXrayMode("brutal");
      }
      const existing = loadParsedResumeSession();
      if (existing) {
        setResumeText(existing.rawText);
        setFileName(existing.fileName);
        setSessionParsed(existing);
        if (existing.rankedTracks[0]?.track.slug) {
          setTargetSlug(existing.rankedTracks[0].track.slug);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const fullIntel = useMemo(
    () => parseFullResumeIntelligence(resumeText, fileName, targetSlug),
    [resumeText, fileName, targetSlug]
  );
  const report = useMemo(() => analyzeResumeAndJd(resumeText, targetSlug, jdText), [resumeText, targetSlug, jdText]);
  const targetTrack = SKILL_TRACKS.find((t) => t.slug === targetSlug) ?? SKILL_TRACKS[0];

  const handleFileUpload = async (file: File) => {
    setFileError(null);
    setParsingFile(true);
    try {
      const txt = await extractTextFromResumeFile(file);
      if (!txt || txt.length < 25) {
        setFileError("Could not extract readable text from that file. Please try another PDF/DOCX or paste text directly.");
        return;
      }
      setResumeText(txt);
      setFileName(file.name);
      const parsed = parseFullResumeIntelligence(txt, file.name, targetSlug);
      setSessionParsed(parsed);
      saveParsedResumeSession(parsed);
      saveSkillSignal({ resumeMatchScore: parsed.atsMatchPercent });
      await submitResumeLead({
        fileName: parsed.fileName,
        candidateName: parsed.candidateName,
        email: parsed.email,
        phone: parsed.phone,
        educationStatus: parsed.educationStatus,
        city: parsed.city,
        experienceLevel: parsed.experienceLevel,
        projects: parsed.projects,
        detectedSkills: parsed.detectedSkills,
        missingSkills: parsed.missingCriticalSkills,
        atsScore: parsed.atsMatchPercent,
        summarySnippet: parsed.summarySnippet,
        spiderScores: parsed.resumeVector,
        topMatches: parsed.rankedTracks.slice(0, 3).map((m) => ({
          title: m.track.title,
          matchPercentage: m.matchPercentage,
        })),
        sourceTool: "resume-xray",
      });
      void trackEvent("resume_uploaded", `Resume X-Ray Upload: ${file.name} (${parsed.detectedSkills.length} skills)`, {
        fileName: file.name,
        skillsDetected: parsed.detectedSkills.length,
        atsScore: parsed.atsMatchPercent,
        toolId: "resume-xray",
      });
    } catch {
      setFileError("Failed to read file. Ensure it is a valid text-based .pdf, .docx, or .txt resume.");
    } finally {
      setParsingFile(false);
    }
  };

  const hasValidResumeInput = resumeText.trim().length >= 25;

  const runXRay = () => {
    if (!hasValidResumeInput) {
      setFileError("Please upload your PDF/DOCX/TXT resume or paste at least 25 characters of resume text first.");
      return;
    }
    setFileError(null);
    saveParsedResumeSession(fullIntel);
    saveSkillSignal({ resumeMatchScore: report.atsMatchPercent });
    void trackEvent("tool_used", `Resume X-Ray Scan against ${targetTrack.shortTitle} (${report.atsMatchPercent}% ATS)`, {
      targetSlug,
      atsScore: report.atsMatchPercent,
      toolId: "resume-xray",
    });

    if (unlocked) {
      recordToolActivity({ toolId: "resume-xray", resumeMatchScore: report.atsMatchPercent });
      return;
    }

    openGateModal({
      sourceTool: "resume-xray",
      heading: "Unlock Your Full Resume Spider Graph & ATS Fix List",
      subheading: "Submit once to view your green/red keyword breakdown, Spider Graph comparison, and AI bullet rewrites.",
      ctaLabel: "Run & Unlock ATS X-Ray Free",
      contextPayload: {
        spiderScores: report.resumeVector,
        top3Skills: [targetTrack.title],
        matchPercent: report.atsMatchPercent,
        skillGaps: report.missingCriticalSkills.map((s) => s.name),
        resumeMatchScore: report.atsMatchPercent,
      },
      onSuccess: () => {
        recordToolActivity({ toolId: "resume-xray", resumeMatchScore: report.atsMatchPercent });
      },
    });
  };

  const runGeminiReview = async () => {
    setLoadingAi(true);
    try {
      const review = await getResumeAiReview({
        targetTitle: targetTrack.title,
        atsScore: report.atsMatchPercent,
        detectedSkills: report.matchedSkills.map((s) => s.name),
        missingSkills: report.missingCriticalSkills.map((s) => s.name),
        resumeSnippet: resumeText,
        qualification: fullIntel.educationStatus,
      });
      setAiReview(review);
      void trackEvent("ask_fms_prompt", `Gemini Resume Review: ${targetTrack.shortTitle}`, {
        toolId: "resume-xray",
      });
    } finally {
      setLoadingAi(false);
    }
  };

  const visible = unlocked || Boolean(sessionParsed);

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="cobalt"
        bgImage="/images/sandbox-lab-bg.webp"
        bgAlt="Dark workstation terminal backdrop"
        eyebrow="Tool 05 · PDF/DOCX Resume-to-Spider Engine"
        titlePre="Resume & JD"
        titleAccent="Skill Gap X-Ray"
        description={`Upload a PDF, DOCX, or TXT resume to extract skills across 124 atomic benchmarks, build your live Spider Graph, and compare against ${SKILL_TRACKS.length} Indian career tracks.`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Resume & JD X-Ray" },
        ]}
        stats={[
          { label: "Skills Indexed", value: 124 },
          { label: "Target Roles", value: SKILL_TRACKS.length },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Inputs */}
          <div className="lg:col-span-6 fruitful-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            {/* File Upload Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className="cursor-pointer rounded-xl border-2 border-dashed border-[#0A36B6]/35 bg-[#EFF6FF]/60 p-4 text-center hover:border-[#0A36B6] hover:bg-[#EFF6FF] transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileUpload(f);
                }}
              />
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#0A36B6]">
                <Upload className="h-4 w-4" />
                <span>{parsingFile ? "Extracting PDF/DOCX text..." : `Upload Resume (.PDF / .DOCX / .TXT) · Active: ${fileName}`}</span>
              </div>
              {fileError && <p className="mt-1.5 text-xs font-semibold text-rose-700">{fileError}</p>}
            </div>

            {parsingFile && (
              <DiagnosticLoader
                compact
                title="Parsing Resume File"
                steps={[
                  "Extracting plain text & layout...",
                  "Scanning 124 Indian hiring keywords...",
                  "Updating Spider Graph & ATS fit...",
                ]}
              />
            )}

            <div>
              <label htmlFor="rx-role" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                1. Compare Against Skill Track ({SKILL_TRACKS.length} Indian Tracks)
              </label>
              <select
                id="rx-role"
                value={targetSlug}
                onChange={(e) => setTargetSlug(e.target.value)}
                className="tap-target w-full rounded-xl border border-gray-200 bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#1A1D21]"
              >
                {SKILL_TRACKS.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title} (₹{t.salaryLpa.fresher[0]}–{t.salaryLpa.fresher[1]}L Fresher)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rx-resume" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                2. Resume Content (Auto-Extracted or Paste) *
              </label>
              <textarea
                id="rx-resume"
                rows={6}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your skills, projects & experience here..."
                className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] p-3.5 font-mono text-xs leading-relaxed text-[#1A1D21] outline-none focus:border-[#0A36B6] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="rx-jd" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                3. Optional: Paste LinkedIn / Naukri Job Description
              </label>
              <textarea
                id="rx-jd"
                rows={3}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Optional: Paste target company JD..."
                className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] p-3.5 font-mono text-xs leading-relaxed text-[#1A1D21] outline-none focus:border-[#0A36B6] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={runXRay}
              className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A36B6] py-3.5 text-sm font-semibold text-white hover:bg-[#1446C8] transition-colors duration-150 shadow-sm"
            >
              {!visible && <Lock className="h-4 w-4" />}
              <span>Plot Resume Spider Graph &amp; Check ATS</span>
            </button>
          </div>

          {/* Right X-Ray Diagnostics */}
          <div className="lg:col-span-6 space-y-6">
            {/* Mode Switcher Bar: Gliding layoutId Toggle between Professional Mode vs Brutal Recruiter Mode */}
            <div className="relative grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => setXrayMode("professional")}
                className={`relative z-10 rounded-lg py-2.5 text-xs font-extrabold transition-colors ${
                  xrayMode === "professional" ? "text-white" : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                {xrayMode === "professional" && (
                  <motion.span
                    layoutId="xray-mode-pill"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#0A36B6] shadow-xs -z-10"
                  />
                )}
                Professional Mode
              </button>
              <button
                type="button"
                onClick={() => setXrayMode("brutal")}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-extrabold transition-colors ${
                  xrayMode === "brutal" ? "text-white" : "text-slate-600 hover:text-[#E11D48]"
                }`}
              >
                {xrayMode === "brutal" && (
                  <motion.span
                    layoutId="xray-mode-pill"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#E11D48] shadow-xs -z-10"
                  />
                )}
                <Flame className="h-3.5 w-3.5" />
                <span>Brutal Recruiter Mode 🔥</span>
              </button>
            </div>

            {xrayMode === "brutal" && (
              <BrutalRecruiterSimulator
                resumeText={resumeText}
                targetTrack={targetTrack}
                atsScore={report.atsMatchPercent}
                matchedSkills={report.matchedSkills.map((s) => s.name)}
                missingSkills={report.missingCriticalSkills.map((s) => s.name)}
                onApplyLineFix={(improvedLine) => {
                  const updated = `${resumeText.trim()}\n• ${improvedLine}`;
                  setResumeText(updated);
                  const nextIntel = parseFullResumeIntelligence(updated, fileName, targetSlug);
                  setSessionParsed(nextIntel);
                  saveParsedResumeSession(nextIntel);
                }}
              />
            )}

            {visible && hasValidResumeInput ? (
              <>
                <div className="fruitful-card rounded-2xl p-6 space-y-5">
                  {/* Auto-Extracted Profile Metadata */}
                  <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-[#C2410C] flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" /> Extracted Profile Signals
                      </p>
                      <p className="text-sm font-extrabold text-[#0F172A] mt-0.5">
                        {fullIntel.candidateName || "Candidate"} · {fullIntel.educationStatus} · {fullIntel.city}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {fullIntel.experienceLevel}
                        {fullIntel.phone ? ` · +91 ${fullIntel.phone}` : ""}
                        {fullIntel.email ? ` · ${fullIntel.email}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/results?source=resume"
                        onClick={() => saveParsedResumeSession(fullIntel)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0A36B6] px-3 py-2 text-xs font-bold text-white hover:bg-[#1446C8]"
                      >
                        <span>Full 5-Page Blueprint</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/tools/voice-interview"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-2 text-xs font-bold text-white hover:bg-[#047857]"
                      >
                        <Mic className="h-3.5 w-3.5" /> 3-Min Voice Interview
                      </Link>
                      <button
                        type="button"
                        onClick={() => setParentOpen(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F97316] px-3 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
                      >
                        <Users className="h-3.5 w-3.5" /> Share With Parents
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[#EA580C] font-bold">
                        ATS Match Report
                      </p>
                      <h2 className="text-2xl font-extrabold text-[#0F172A]">
                        {report.targetTitle}
                      </h2>
                    </div>
                    <div className="text-right">
                      <p className="tabular-mono text-3xl font-extrabold text-[#0A36B6]">
                        <RollingNumber value={report.atsMatchPercent} suffix="%" />
                      </p>
                      <p className="font-mono text-[10px] text-[#64748B]">
                        <TermHelp term="ATS Score" compact />
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-[#0B1120] to-[#131B31] p-4 border border-slate-800 flex justify-center">
                    <SpiderGraph
                      userVector={report.resumeVector}
                      targetVector={targetTrack.vector}
                      userLabel="Your Resume DNA"
                      targetLabel={`${targetTrack.shortTitle} Target`}
                      size={320}
                      variant="dark-stage"
                    />
                  </div>

                  {/* Top 3 Ranked Tracks From Resume + 1-Click Compare */}
                  <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#0F172A]">
                        Best-Fit Indian Tracks From This Resume (34 Evaluated)
                      </p>
                      <Link
                        href={`/tools/compare?a=${fullIntel.rankedTracks[0]?.track.slug}&b=${fullIntel.rankedTracks[1]?.track.slug}`}
                        className="text-xs font-bold text-[#0A36B6] hover:underline"
                      >
                        Compare Top 2 →
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {fullIntel.rankedTracks.slice(0, 3).map((m) => (
                        <button
                          key={m.track.slug}
                          type="button"
                          onClick={() => setTargetSlug(m.track.slug)}
                          className={`rounded-lg border p-2.5 text-left transition-colors ${
                            targetSlug === m.track.slug
                              ? "border-[#0A36B6] bg-white shadow-xs"
                              : "border-slate-200 bg-white/70 hover:border-[#0A36B6]"
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0F172A] truncate">{m.track.shortTitle}</p>
                          <p className="tabular-mono text-xs font-extrabold text-[#059669]">{m.matchPercentage}% Fit</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-4">
                      <p className="text-xs font-bold text-[#15803D] flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" /> Matched Skills ({report.matchedSkills.length})
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {report.matchedSkills.length > 0 ? (
                          report.matchedSkills.map((sk) => (
                            <span key={sk.id} className="rounded bg-white px-2 py-0.5 border border-[#86EFAC] text-[11px] font-semibold text-[#1A1D21]">
                              {sk.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#6B7280]">No technical keywords matched yet.</span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-4">
                      <p className="text-xs font-bold text-[#DC2626] flex items-center gap-1.5">
                        <XCircle className="h-4 w-4" /> Missing Critical ({report.missingCriticalSkills.length})
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {report.missingCriticalSkills.length > 0 ? (
                          report.missingCriticalSkills.map((sk) => (
                            <span key={sk.id} className="rounded bg-white px-2 py-0.5 border border-red-200 text-[11px] font-semibold text-[#1A1D21]">
                              {sk.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs font-semibold text-[#15803D]">All core keywords present.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Gemini Resume AI Deep Review */}
                <div className="fruitful-card rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs uppercase font-bold text-[#059669]">
                        ATS Fix Checklist &amp; Gemini Bullet Review
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void runGeminiReview()}
                      disabled={loadingAi}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E1B4B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#272361] disabled:opacity-60"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#F97316]" />
                      <span>{loadingAi ? "Analyzing Resume..." : "Get Gemini AI Bullet Rewrite"}</span>
                    </button>
                  </div>

                  <ul className="space-y-2 text-xs sm:text-sm text-[#1A1D21]">
                    {report.atsFixChecklist.map((fix) => (
                      <li key={fix} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                        <span>{fix}</span>
                      </li>
                    ))}
                  </ul>

                  {aiReview && (
                    <div className="rounded-xl border border-indigo-200 bg-[#EEF2FF] p-4 space-y-2">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#1E1B4B]">
                        Gemini AI Deep Review · {targetTrack.shortTitle}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-800">{aiReview.answer}</p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {aiReview.highlights.map((h) => (
                          <li key={h}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="fruitful-card rounded-2xl p-6 space-y-5 text-center">
                <p className="tabular-mono text-2xl font-extrabold text-[#0F172A]">
                  ATS Score: ██% · ██ Missing Keywords
                </p>
                <p className="text-xs text-[#475569]">
                  {hasValidResumeInput
                    ? <>Upload your PDF/DOCX or click &ldquo;Plot Resume Spider Graph &amp; Check ATS&rdquo; to unlock green matched terms, missing keywords, and live Spider Graph alignment for <strong>{targetTrack.title}</strong>.</>
                    : <>Upload your PDF/DOCX resume or paste your CV text on the left to compute your real ATS Match %, extracted skills, and Spider Graph against <strong>{targetTrack.title}</strong>.</>}
                </p>
                <div className="pointer-events-none select-none opacity-65" style={{ filter: "blur(6px)" }} aria-hidden="true">
                  <SpiderGraph userVector={MASKED_VECTOR} targetVector={MASKED_VECTOR} masked={true} size={280} />
                </div>
                <button
                  type="button"
                  onClick={runXRay}
                  className="tap-target w-full rounded-xl bg-[#0A36B6] py-3.5 text-sm font-semibold text-white hover:bg-[#1446C8] transition-colors duration-150"
                >
                  Plot Resume Spider Graph &amp; Check ATS
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/resume-xray" />

      <ParentConvincerModal
        open={parentOpen}
        onClose={() => setParentOpen(false)}
        studentName={fullIntel.candidateName || "Candidate"}
        qualification={fullIntel.educationStatus}
        city={fullIntel.city}
        track={targetTrack}
      />
    </div>
  );
}
