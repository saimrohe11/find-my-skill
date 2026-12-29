"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Briefcase, Check, CheckCircle2, Code2, Copy, Lock, Search, Sparkles } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import {
  evaluateOnlinePresence,
  fetchGitHubProfileData,
  GitHubRepoSummary,
  GitHubUserSummary,
  ProfileAuditReport,
  SAMPLE_STUDENT_PROFILE,
} from "@/lib/profileGrader";
import { getProfileGraderRewritesWithGemini, ProfileGraderRewrites } from "@/lib/geminiService";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";

export default function ProfileGraderClient() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [githubInput, setGithubInput] = useState("");
  const [linkedInHeadline, setLinkedInHeadline] = useState("");
  const [linkedInAbout, setLinkedInAbout] = useState("");
  const [manualFallback, setManualFallback] = useState("");
  const [showManualMode, setShowManualMode] = useState(false);
  const [targetSlug, setTargetSlug] = useState(SKILL_TRACKS[0].slug);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<ProfileAuditReport | null>(null);
  const [rewrites, setRewrites] = useState<ProfileGraderRewrites | null>(null);
  const [auditRevealed, setAuditRevealed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const targetTrack = useMemo(
    () => SKILL_TRACKS.find((t) => t.slug === targetSlug) ?? SKILL_TRACKS[0],
    [targetSlug]
  );

  const runEvaluation = async (overrideSample = false) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      let user: GitHubUserSummary | undefined;
      let repos: GitHubRepoSummary[] = [];
      let handleUsed = githubInput.trim();

      if (overrideSample) {
        user = SAMPLE_STUDENT_PROFILE.user;
        repos = SAMPLE_STUDENT_PROFILE.repos;
        handleUsed = SAMPLE_STUDENT_PROFILE.user.login;
        setGithubInput(SAMPLE_STUDENT_PROFILE.user.login);
        setLinkedInHeadline(SAMPLE_STUDENT_PROFILE.linkedInHeadline);
        setLinkedInAbout(SAMPLE_STUDENT_PROFILE.linkedInAbout);
      } else if (handleUsed && !showManualMode) {
        const res = await fetchGitHubProfileData(handleUsed);
        if (res.rateLimited) {
          setShowManualMode(true);
          setErrorMsg("GitHub public rate limit hit for your IP — paste your repo names/descriptions in Manual Mode below to score immediately.");
          setLoading(false);
          return;
        }
        if (res.notFound) {
          setErrorMsg(`GitHub user "${handleUsed}" was not found. Double-check the handle or use Manual Mode / Sample Profile.`);
          setLoading(false);
          return;
        }
        if (res.ok) {
          user = res.user;
          repos = res.repos || [];
        }
      }

      if (!handleUsed && !linkedInHeadline.trim() && !linkedInAbout.trim() && !manualFallback.trim() && !overrideSample) {
        setErrorMsg("Enter a public GitHub username or paste your LinkedIn Headline/About to run an audit.");
        setLoading(false);
        return;
      }

      const headlineUse = overrideSample ? SAMPLE_STUDENT_PROFILE.linkedInHeadline : linkedInHeadline;
      const aboutUse = overrideSample ? SAMPLE_STUDENT_PROFILE.linkedInAbout : linkedInAbout;

      const audit = evaluateOnlinePresence({
        user,
        repos,
        manualNotesText: manualFallback,
        linkedInHeadline: headlineUse,
        linkedInAbout: aboutUse,
        targetTrack,
      });

      const ai = await getProfileGraderRewritesWithGemini({
        targetTrack,
        githubUsername: user?.login || handleUsed || undefined,
        topRepos: audit.topRepos,
        linkedInHeadline: headlineUse,
        linkedInAbout: aboutUse,
        score: audit.visibilityScore,
        copiedRepoPct: audit.copiedRepoPct,
      });

      setReport(audit);
      setRewrites(ai);

      void trackEvent(
        "profile_graded",
        `Profile Grade (${user?.login || "LinkedIn-only"} -> ${targetTrack.shortTitle}): ${audit.visibilityScore}/100`,
        {
          toolId: "profile-grader",
          score: audit.visibilityScore,
          copiedRepoFlag: audit.copiedRepoFlag,
          targetSlug: targetTrack.slug,
        }
      );

      if (unlocked) {
        setAuditRevealed(true);
        recordToolActivity({
          toolId: "profile-grader",
          githubUsername: user?.login || handleUsed || "linkedin-only",
          githubRepoCount: audit.totalRepoCount,
          profileVisibilityScore: audit.visibilityScore,
          copiedRepoFlag: audit.copiedRepoFlag,
          profileTargetTrack: targetTrack.title,
        });
      } else {
        setAuditRevealed(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUnlockAudit = () => {
    if (!report) return;
    openGateModal({
      sourceTool: "profile-grader",
      heading: "Unlock Your Recruiter Visibility Score & 1-Click LinkedIn Rewrites",
      subheading: "Submit once free to reveal all 5 technical signals, repo copy flags, and AI-rewritten headlines & project bullets.",
      ctaLabel: "Unlock Profile Audit Free",
      contextPayload: {
        top3Skills: [targetTrack.title],
        githubUsername: githubInput.trim() || "linkedin-only",
        githubRepoCount: report.totalRepoCount,
        profileVisibilityScore: report.visibilityScore,
        copiedRepoFlag: report.copiedRepoFlag,
        profileTargetTrack: targetTrack.title,
      },
      onSuccess: () => {
        setAuditRevealed(true);
        recordToolActivity({
          toolId: "profile-grader",
          githubUsername: githubInput.trim() || "linkedin-only",
          githubRepoCount: report.totalRepoCount,
          profileVisibilityScore: report.visibilityScore,
          copiedRepoFlag: report.copiedRepoFlag,
          profileTargetTrack: targetTrack.title,
        });
      },
    });
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mint"
        bgImage="/images/tools/tool-profile-grader.webp"
        bgAlt="GitHub and LinkedIn analytics dashboard visual backdrop"
        eyebrow="Tool 14 · Recruiter Visibility Audit"
        titlePre="Free GitHub &amp; LinkedIn"
        titleAccent="Profile Grader"
        description="Audit public GitHub originality (catching forked tutorial clones), README demo proof, and LinkedIn recruiter keyword density—plus 1-click headline & bullet rewrites."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "15 Free Tools", href: "/tools" },
          { label: "GitHub & LinkedIn Grader" },
        ]}
        stats={[
          { label: "Signals", value: 5 },
          { label: "Tracks", value: SKILL_TRACKS.length },
          { label: "Fixes", raw: "48-Hr Plan" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Inputs */}
          <div className="lg:col-span-5 fruitful-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0A36B6]">
                Unified Profile Audit
              </span>
              <button
                type="button"
                onClick={() => void runEvaluation(true)}
                disabled={loading}
                className="text-xs font-bold text-[#EA580C] hover:underline"
              >
                Try Sample Student Profile →
              </button>
            </div>

            <div>
              <label htmlFor="pg-track" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                Target Role Recruiters Search For
              </label>
              <select
                id="pg-track"
                value={targetSlug}
                onChange={(e) => setTargetSlug(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F172A]"
              >
                {SKILL_TRACKS.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pg-gh" className="flex items-center gap-1.5 text-xs font-bold text-[#1A1D21] mb-1.5">
                <Code2 className="h-4 w-4 text-[#0F172A]" /> Public GitHub Username (Optional)
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="pg-gh"
                  type="text"
                  value={githubInput}
                  onChange={(e) => setGithubInput(e.target.value)}
                  placeholder="e.g. torvalds or your-handle"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowManualMode((v) => !v)}
                className="mt-1.5 text-[11px] font-semibold text-slate-500 hover:text-[#0A36B6]"
              >
                {showManualMode ? "Hide manual project fallback" : "Or paste repo details manually"}
              </button>
            </div>

            {showManualMode && (
              <div>
                <label htmlFor="pg-manual" className="block text-xs font-bold text-[#1A1D21] mb-1">
                  Manual Project / Repo Details (Fallback)
                </label>
                <textarea
                  id="pg-manual"
                  rows={3}
                  value={manualFallback}
                  onChange={(e) => setManualFallback(e.target.value)}
                  placeholder="Paste repo titles, languages & URLs if GitHub API is rate-limited..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-[#0F172A]"
                />
              </div>
            )}

            <div>
              <label htmlFor="pg-li-head" className="flex items-center gap-1.5 text-xs font-bold text-[#1A1D21] mb-1.5">
                <Briefcase className="h-4 w-4 text-[#0A66C2]" /> LinkedIn Headline (Optional)
              </label>
              <input
                id="pg-li-head"
                type="text"
                value={linkedInHeadline}
                onChange={(e) => setLinkedInHeadline(e.target.value)}
                placeholder="e.g. B.Sc IT Graduate | Python, SQL & Power BI..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pg-li-about" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                LinkedIn About / Summary (Optional)
              </label>
              <textarea
                id="pg-li-about"
                rows={4}
                value={linkedInAbout}
                onChange={(e) => setLinkedInAbout(e.target.value)}
                placeholder="Paste your LinkedIn About section so we check keyword density for Indian recruiters..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-[#0F172A] focus:border-[#0A36B6] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void runEvaluation(false)}
              className="tap-target w-full rounded-xl bg-[#0A36B6] hover:bg-[#1446C8] py-3.5 text-sm font-bold text-white shadow-sm disabled:opacity-60"
            >
              {loading ? "Auditing Public Profile..." : "Grade My GitHub & LinkedIn →"}
            </button>
          </div>

          {/* Right Audit Stage */}
          <div className="lg:col-span-7 space-y-6">
            {loading ? (
              <DiagnosticLoader
                title={`Auditing Online Profile for ${targetTrack.shortTitle}...`}
                steps={[
                  "Inspecting public GitHub repos & original-vs-forked ratios...",
                  "Scoring LinkedIn headline & recruiter keyword density...",
                  "Generating 3 high-impact LinkedIn headlines & STAR bullets...",
                ]}
              />
            ) : !report ? (
              <div className="fruitful-card rounded-2xl p-8 text-center space-y-3">
                <h2 className="text-xl font-extrabold text-[#0F172A]">Ready for Your Recruiter Visibility Score</h2>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  Enter your public GitHub username, paste your LinkedIn Headline/About, or click &ldquo;Try Sample Student Profile&rdquo; to inspect how Indian hiring managers rank your online presence.
                </p>
              </div>
            ) : !unlocked && !auditRevealed ? (
              <div className="fruitful-card rounded-2xl p-8 text-center space-y-5">
                <div className="pointer-events-none select-none opacity-45 blur-sm space-y-3" aria-hidden="true">
                  <p className="text-4xl font-extrabold text-[#0F172A]">Visibility Score: •• / 100</p>
                  <p className="text-sm">5 Signals + Fork Ratio Check + LinkedIn Rewrites Ready</p>
                </div>
                <h2 className="text-2xl font-extrabold text-[#0F172A]">
                  Audit Complete — Reveal Your Score &amp; LinkedIn Rewrites
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Unlock free to see your 0–100 Recruiter Visibility Score, copied-repo flag, 3 custom LinkedIn headlines, and 48-hour fix checklist.
                </p>
                <button
                  type="button"
                  onClick={handleUnlockAudit}
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#0A36B6] hover:bg-[#1446C8] px-7 py-3.5 text-sm font-bold text-white shadow-md"
                >
                  <Lock className="h-4 w-4" />
                  <span>Unlock Profile Audit &amp; Rewrites Free →</span>
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 sm:p-7 text-white shadow-xl space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                        Recruiter Visibility Audit · {targetTrack.shortTitle}
                      </span>
                      <h2 className="text-2xl font-extrabold mt-1">
                        {report.visibilityScore >= 75
                          ? "Strong Shortlist Profile"
                          : report.visibilityScore >= 52
                            ? "Average — Missing Key Recruiter Signals"
                            : "Low Recruiter Discoverability — Immediate Fixes Needed"}
                      </h2>
                    </div>
                    <div className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-center">
                      <span className="block font-mono text-[10px] uppercase text-slate-300">Visibility Score</span>
                      <p className="tabular-mono text-3xl font-extrabold text-[#38BDF8]">
                        {report.visibilityScore}
                        <span className="text-sm text-slate-400">/100</span>
                      </p>
                    </div>
                  </div>

                  {report.copiedRepoFlag && (
                    <div className="rounded-xl border border-amber-400/50 bg-amber-500/20 p-4 flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-[#FCD34D] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs sm:text-sm font-extrabold text-[#FCD34D]">
                          ⚠️ {report.copiedRepoPct}% of your repos are forks/clones — recruiters ignore copied repos
                        </p>
                        <p className="text-xs text-amber-100 mt-0.5">
                          Pin at least 3 original case-study repositories with real README screenshots and live hosted URLs.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    {report.signals.map((sig) => (
                      <div key={sig.label} className="rounded-xl border border-white/15 bg-white/5 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-white">{sig.label}</span>
                          <span
                            className={`tabular-mono font-extrabold ${
                              sig.status === "strong"
                                ? "text-[#34D399]"
                                : sig.status === "moderate"
                                  ? "text-[#FBBF24]"
                                  : "text-[#FB7185]"
                            }`}
                          >
                            {sig.score}/100
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${sig.score}%`,
                              backgroundColor:
                                sig.status === "strong" ? "#34D399" : sig.status === "moderate" ? "#FBBF24" : "#FB7185",
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-300">{sig.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {rewrites && (
                  <div className="fruitful-card rounded-2xl p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-extrabold text-[#0F172A] flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[#EA580C]" /> 1-Click Recruiter Rewrites (
                        {rewrites.poweredBy === "gemini" ? "Gemini Live" : "FMS Optimizer"})
                      </h3>
                    </div>

                    {/* 3 LinkedIn Headlines */}
                    <div className="space-y-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#0A36B6]">
                        3 Recruiter-Magnet LinkedIn Headlines
                      </p>
                      {rewrites.linkedInHeadlines.map((hl, i) => (
                        <div
                          key={hl}
                          className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5 flex items-center justify-between gap-3"
                        >
                          <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">{hl}</p>
                          <button
                            type="button"
                            onClick={() => void copyText(`hl-${i}`, hl)}
                            className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:border-[#0A36B6]"
                          >
                            {copiedKey === `hl-${i}` ? (
                              <Check className="h-3.5 w-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* 3 Project Bullets */}
                    <div className="space-y-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#059669]">
                        3 Impact-Driven Project Bullets
                      </p>
                      {rewrites.projectBullets.map((pb, i) => (
                        <div
                          key={pb}
                          className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-3.5 flex items-center justify-between gap-3"
                        >
                          <p className="text-xs sm:text-sm text-[#0F172A]">{pb}</p>
                          <button
                            type="button"
                            onClick={() => void copyText(`pb-${i}`, pb)}
                            className="shrink-0 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A]"
                          >
                            {copiedKey === `pb-${i}` ? (
                              <Check className="h-3.5 w-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* 5-Point 48-Hour Checklist */}
                    <div className="space-y-2">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                        5-Point 48-Hour Profile Fix Checklist
                      </p>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                        {rewrites.fixChecklist.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/profile-grader" />
    </div>
  );
}
