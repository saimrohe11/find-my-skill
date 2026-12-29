"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Copy, Download, Mic, Scale, Sparkles, Users } from "lucide-react";
import { SkillSpiderGraph } from "@/components/SkillSpiderGraph";
import { TermHelp } from "@/components/TermHelp";
import { UniversalAccessGate } from "@/components/UniversalAccessGate";
import { SkillDnaCardExport } from "@/components/SkillDnaCardExport";
import { ClaimBadgeBanner } from "@/components/ClaimBadgeBanner";
import { ParentConvincerModal } from "@/components/ParentConvincerModal";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { useToast } from "@/components/ToastProvider";
import { FloatingSectionJump } from "@/components/motion/FloatingSectionJump";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { StickyScrollShowcase, StickyShowcaseStep } from "@/components/motion/ScrollPrimitives";
import {
  computeProjectedSixMonthVector,
  computeSkillIQAndPercentile,
  scoreSkillTrackMatch,
} from "@/lib/skillEngine";
import { AXIS_META, CITY_TIERS } from "@/data/skills";
import { loadAssessmentResult, saveAssessmentResult } from "@/lib/sessionStore";
import { buildAssessmentResultFromResume, loadParsedResumeSession } from "@/lib/resumeParser";
import { getPeerCheckAverage } from "@/lib/leadService";
import { downloadSkillBlueprintPdf } from "@/lib/pdfExport";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { AssessmentResult, AxisVector, CityTierKey } from "@/types/skill";

const SILHOUETTE_VECTOR: AxisVector = {
  analytical: 72,
  creative: 64,
  systems: 68,
  communication: 70,
  execution: 74,
  aiAdaptability: 69,
};

function ResultsInner() {
  const searchParams = useSearchParams();
  const { unlocked, hydrated, pass, grantPass, recordToolActivity } = useAccessGate();
  const { showToast } = useToast();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [selectedRankIndex, setSelectedRankIndex] = useState(0);
  const [growthMonth, setGrowthMonth] = useState<0 | 3 | 6>(0);
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [showPeerOverlay, setShowPeerOverlay] = useState(false);
  const [peerVector, setPeerVector] = useState<AxisVector | null>(null);
  const [peerCount, setPeerCount] = useState(0);
  const [copiedPeer, setCopiedPeer] = useState(false);
  const [selectedCity, setSelectedCity] = useState<CityTierKey>("mumbai-mmr");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [parentModalOpen, setParentModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const peerParam = searchParams.get("peer");
    const sourceParam = searchParams.get("source");

    Promise.resolve().then(() => {
      if (!active) return;
      const saved = loadAssessmentResult();
      const parsedResume = loadParsedResumeSession();
      const target =
        sourceParam === "resume" && parsedResume
          ? buildAssessmentResultFromResume(parsedResume)
          : saved ?? (parsedResume ? buildAssessmentResultFromResume(parsedResume) : null);

      if (!target) {
        setResult(null);
        return;
      }

      if (!saved || (sourceParam === "resume" && parsedResume)) {
        saveAssessmentResult(target);
      }
      setResult(target);

      if (peerParam) {
        try {
          const parsed = JSON.parse(atob(peerParam)) as AxisVector;
          setPeerVector(parsed);
          setPeerCount((c) => Math.max(1, c));
          setShowPeerOverlay(true);
        } catch {
          // ignore
        }
      }
      const stored = getPeerCheckAverage(target.sessionId);
      if (stored.average) {
        setPeerVector(stored.average);
        setPeerCount(stored.count);
      }
    });

    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    if (unlocked) {
      recordToolActivity({ toolId: "skill-iq-results" });
    }
  }, [unlocked, recordToolActivity]);

  const activeMatch = useMemo(() => {
    if (!result) return null;
    if (selectedRankIndex === 5) return result.hiddenGem;
    return result.topMatches[selectedRankIndex] ?? result.topMatches[0];
  }, [result, selectedRankIndex]);

  const displayedVector = useMemo(() => {
    if (!result || !activeMatch) return null;
    if (growthMonth === 0) return result.userVector;
    return computeProjectedSixMonthVector(result.userVector, activeMatch.track.vector, growthMonth);
  }, [result, activeMatch, growthMonth]);

  const simulatedMatch = useMemo(() => {
    if (!result || !activeMatch || !displayedVector) return 0;
    if (growthMonth === 0) return activeMatch.matchPercentage;
    return scoreSkillTrackMatch(displayedVector, activeMatch.track, result.riasecScores, result.intake).matchPercentage;
  }, [result, activeMatch, displayedVector, growthMonth]);

  const simulatedIQ = useMemo(() => {
    if (!result || !displayedVector) return { skillIQScore: 0, skillIQPercentile: 0 };
    if (growthMonth === 0) return { skillIQScore: result.skillIQScore, skillIQPercentile: result.skillIQPercentile };
    return computeSkillIQAndPercentile(displayedVector, result.mode);
  }, [result, displayedVector, growthMonth]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center text-sm text-[#475569]">
        Loading Skill DNA Dashboard...
      </div>
    );
  }

  if (!result || !activeMatch || !displayedVector) {
    return (
      <div className="min-h-screen bg-[#FAF8F4]">
        <PageCinematicHero
          compact
          theme="cobalt"
          bgImage="/images/results-stage-bg.webp"
          bgAlt="Starlit twilight Indian tech horizon"
          eyebrow="No Scan Data Yet"
          titlePre="Map Your Real"
          titleAccent="Skill DNA First"
          description="Take our 3-minute Adaptive Skill Scan or upload your PDF/DOCX resume so we can generate your personalized Spider Graph and 5-page dossier."
        />
        <div className="mx-auto max-w-2xl px-4 py-12 text-center">
          <div className="fruitful-card rounded-2xl p-8 space-y-5">
            <h2 className="text-2xl font-extrabold text-[#0F172A]">Ready to Build Your Real Profile?</h2>
            <p className="text-sm text-[#475569]">
              Every Spider Graph, Skill IQ percentile, and 5-Page Blueprint PDF is computed directly from your answers or your uploaded CV.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/test"
                className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#0A36B6] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#1446C8]"
              >
                Start 3-Min Skill Scan <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/tools/resume-xray"
                className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#0F172A] hover:border-[#0A36B6]"
              >
                Upload Resume (PDF/DOCX)
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const top1 = result.topMatches[0];
  const rank2 = result.topMatches[1] ?? top1;
  const aiSafetyPct = 100 - result.personalAiRiskScore;
  const cityMeta = CITY_TIERS.find((c) => c.key === selectedCity) ?? CITY_TIERS[0];
  const mult = activeMatch.track.cityMultipliers[selectedCity] ?? 1;

  // Input-First, Result-Gated: Never leak personal computed results or Top-5 ranks before form submission
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#FAF8F4]">
        <PageCinematicHero
          compact
          theme="cobalt"
          bgImage="/images/results-stage-bg.webp"
          bgAlt="Starlit twilight Indian tech horizon"
          eyebrow="6-Axis Skill Profile Computed"
          titlePre="Your Personal Skill DNA"
          titleAccent="Is Ready to Unlock"
          description="Fill the free access pass once below to unlock your 4-Mode Interactive Spider Graph, All-India Skill IQ Percentile, Top 5 Matches, 9:16 Share Card, and 5-Page Blueprint PDF."
          stats={[
            { label: "Skill IQ Score", raw: "••• / 300" },
            { label: "Rank #1 Match", raw: "••% Fit" },
            { label: "AI Safety", raw: "••%" },
          ]}
        />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="relative fruitful-card rounded-2xl p-6 sm:p-10">
            {/* Frosted Structural Curtain */}
            <div
              className="pointer-events-none select-none grid grid-cols-1 gap-8 lg:grid-cols-12 opacity-60"
              style={{ filter: "blur(8px)" }}
              aria-hidden="true"
            >
              <div className="lg:col-span-6 space-y-4">
                <div className="h-5 w-40 rounded bg-slate-200" />
                <div className="h-10 w-3/4 rounded bg-slate-200" />
                <SkillSpiderGraph
                  userVector={SILHOUETTE_VECTOR}
                  targetVector={SILHOUETTE_VECTOR}
                  userLabel="Your Skill DNA"
                  targetLabel="Target Benchmark"
                  masked={true}
                  hideInspector
                  size={300}
                />
              </div>
              <div className="lg:col-span-6 space-y-4 pt-6">
                <div className="rounded-xl border border-slate-200 p-4 flex justify-between">
                  <span className="font-semibold text-sm">Rank #1 Match · Masked</span>
                  <span className="tabular-mono font-bold">--%</span>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 flex justify-between">
                  <span className="font-semibold text-sm">Rank #2 Match · Masked</span>
                  <span className="tabular-mono font-bold">--%</span>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 flex justify-between">
                  <span className="font-semibold text-sm">Rank #3 Match · Masked</span>
                  <span className="tabular-mono font-bold">--%</span>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 flex justify-between">
                  <span className="font-semibold text-sm">Hidden Gem Track · Masked</span>
                  <span className="tabular-mono font-bold">--%</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 -mt-[420px] sm:-mt-[460px] mx-auto max-w-xl">
              <UniversalAccessGate
                variant="inline"
                sourceTool="skill-iq-results"
                defaultStatus={result.intake.educationStatus}
                heading="Your Skill DNA & Top 5 Tracks are ready."
                subheading="Enter your details once to unlock your interactive Spider Graph, Skill IQ percentile, all 15 tools, and A4 Roadmap PDF — 100% free."
                ctaLabel="Unlock Full Skill DNA & Blueprint Free"
                contextPayload={{
                  spiderScores: result.userVector,
                  skillIQScore: result.skillIQScore,
                  skillIQPercentile: result.skillIQPercentile,
                  archetype: result.archetype.name,
                  top3Skills: result.topMatches.slice(0, 3).map((m) => m.track.title),
                  matchPercent: top1.matchPercentage,
                  skillGaps: top1.topSkillGaps.map((g) => `${g.label} (${g.delta > 0 ? `-${g.delta} pts` : "ready"})`),
                  aiRiskScore: result.personalAiRiskScore,
                  codingComfort: result.intake.codingComfort,
                }}
                onSuccess={(lead) => {
                  grantPass(lead);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const peerUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/peer-check?id=${encodeURIComponent(result.sessionId)}&arch=${encodeURIComponent(result.archetype.name)}`
      : `/peer-check?id=${encodeURIComponent(result.sessionId)}`;

  const handleCopyPeer = async () => {
    try {
      await navigator.clipboard.writeText(peerUrl);
      setCopiedPeer(true);
      showToast({
        title: "360° Peer Check Link Copied",
        description: "Send to 2 friends or teammates on WhatsApp for blind-spot feedback.",
        tone: "cobalt",
      });
      setTimeout(() => setCopiedPeer(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadSkillBlueprintPdf({
        track: activeMatch.track,
        userName: pass?.fullName,
        city: pass?.city || cityMeta.shortLabel,
        assessment: result,
      });
      void trackEvent("pdf_downloaded", `5-Page PDF: ${activeMatch.track.shortTitle}`, {
        trackSlug: activeMatch.track.slug,
        toolId: "skill-iq-results",
      });
      showToast({
        title: "5-Page Blueprint PDF Downloaded",
        description: `${activeMatch.track.shortTitle} career dossier saved to your device.`,
        tone: "success",
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const baseFresherAvg = Number((((activeMatch.track.salaryLpa.fresher[0] + activeMatch.track.salaryLpa.fresher[1]) / 2) * mult).toFixed(1));
  const projectedFresherAvg = Number((baseFresherAvg * (growthMonth === 6 ? 1.48 : growthMonth === 3 ? 1.24 : 1)).toFixed(1));

  const walkthroughSteps: StickyShowcaseStep[] = [
    {
      id: "gaps",
      badge: "01 · AXIS DIAGNOSIS",
      titlePre: "Exact Skill Gaps vs.",
      titleAccent: activeMatch.track.shortTitle,
      summary: "Spot which of the 6 market axes already beat the fresher hiring threshold and where targeted practice adds fit points fastest.",
    },
    {
      id: "growth",
      badge: "02 · GROWTH SIMULATOR",
      titlePre: "Month 0 → Month 6",
      titleAccent: "Compensation Shift",
      summary: "Simulate how closing your top 2 skill gaps lifts your Match % and city-adjusted fresher LPA range.",
    },
    {
      id: "top5",
      badge: "03 · TOP 5 & HIDDEN GEM",
      titlePre: "5 Ranked Matches +",
      titleAccent: "Hidden Gem Pivot",
      summary: "Switch overlays across any top match or your non-obvious high-paying adjacent role.",
    },
    {
      id: "exports",
      badge: "04 · 360° & EXPORTS",
      titlePre: "Peer Check, 9:16 Poster &",
      titleAccent: "A4 PDF Blueprint",
      summary: "Download your branded Story card, share a WhatsApp Peer Check link, or grab your complete A4 execution roadmap.",
    },
  ];

  return (
    <div className="min-h-screen fms-paper-texture">
      <PageCinematicHero
        theme="cobalt"
        bgImage="/images/results-stage-bg.webp"
        bgAlt="Starry Indian tech horizon skyline"
        eyebrow={`Skill Archetype · ${result.archetype.badge}`}
        titlePre={result.archetype.name}
        titleAccent={`· ${top1.matchPercentage}% Top Match`}
        description={result.archetype.tagline}
        stats={[
          { label: "Skill IQ Score", value: simulatedIQ.skillIQScore, suffix: ` (${simulatedIQ.skillIQPercentile}th)` },
          { label: "Rank #1 Fit", value: top1.matchPercentage, suffix: "%" },
          { label: "AI Safety Index", value: aiSafetyPct, suffix: "%" },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="btn-cobalt-sheen tap-target inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs sm:text-sm font-bold text-[#1446C8] hover:bg-slate-100 shadow-lg transition-colors disabled:opacity-70"
            >
              <Download className="h-4 w-4" />
              <span>{downloadingPdf ? "Generating 5-Page PDF..." : "Download 5-Page Career Dossier PDF"}</span>
            </button>
            <button
              type="button"
              onClick={() => setParentModalOpen(true)}
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-lg transition-colors"
            >
              <Users className="h-4 w-4" /> Share With Parents (English / हिंदी / मराठी)
            </button>
            <Link
              href="/tools/voice-interview"
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-lg transition-colors"
            >
              <Mic className="h-4 w-4" /> Test Yourself in a 3-Min Voice Interview →
            </Link>
            <Link
              href={`/tools/compare?a=${top1.track.slug}&b=${rank2.track.slug}`}
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] border border-blue-400/40 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-[#1D4ED8] shadow-lg transition-colors"
            >
              <Scale className="h-4 w-4" /> Compare #1 vs #2 Match →
            </Link>
            <Link
              href="/test"
              className="tap-target inline-flex items-center rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-white/20"
            >
              Retake Scan
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {downloadingPdf && (
          <DiagnosticLoader
            compact
            title="Generating 5-Page A4 Career Dossier"
            steps={[
              "Rendering high-DPI 6-axis Spider Graph...",
              "Embedding #1 vs #2 hiring benchmark ledger...",
              "Compiling 6-month roadmap & interview prep PDF...",
            ]}
          />
        )}

        <div id="sec-badge" className="scroll-mt-24">
          <ClaimBadgeBanner
            trackSlug={activeMatch.track.slug}
            trackTitle={activeMatch.track.title}
            archetype={result.archetype.name}
            skillIQ={simulatedIQ.skillIQScore}
            percentile={simulatedIQ.skillIQPercentile}
            axes={result.userVector}
          />
        </div>

        {/* Flagship Sticky Left Command Stage + Right Scroll Diagnosis */}
        <div id="sec-spider" className="scroll-mt-24 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 lg:sticky lg:top-24 relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 sm:p-8 text-white shadow-2xl space-y-6">
            <div className="absolute top-0 inset-x-0 h-[3px] siri-gradient-bg" />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FB923C]">
                  4-Mode Interactive Spider Graph
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
                  You vs. {activeMatch.track.shortTitle}
                </h2>
              </div>
              <div className="rounded-xl border border-cyan-400/25 bg-white/10 px-4 py-2 text-right">
                <span className="block text-[10px] font-mono uppercase text-slate-300">Live Alignment</span>
                <p className="tabular-mono text-2xl font-extrabold text-[#22D3EE]">
                  <RollingNumber value={simulatedMatch} suffix="%" />
                </p>
              </div>
            </div>

            {/* Mode 2 Growth Slider with Projected LPA */}
            <div id="sec-growth" className="scroll-mt-24 rounded-xl border border-white/15 bg-white/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">Mode 2: 6-Month Growth &amp; Salary Shift</span>
                <span className="tabular-mono font-bold text-[#34D399]">
                  Est. Fresher Pay: ₹<RollingNumber value={baseFresherAvg} decimals={1} suffix="L" />{" "}
                  {growthMonth > 0 ? (
                    <>
                      → ₹<RollingNumber value={projectedFresherAvg} decimals={1} suffix="L" />
                    </>
                  ) : (
                    ""
                  )}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([0, 3, 6] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setGrowthMonth(m)}
                    className={`tap-target rounded-lg border text-xs font-semibold transition-colors duration-150 ${
                      growthMonth === m
                        ? "border-[#10B981] bg-[#10B981] text-[#0B1120]"
                        : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    {m === 0 ? "Today" : `Month ${m}`}
                  </button>
                ))}
              </div>
            </div>

            <SkillSpiderGraph
              userVector={result.userVector}
              targetVector={activeMatch.track.vector}
              projectedVector={growthMonth > 0 ? displayedVector : undefined}
              peerVector={showPeerOverlay && peerVector ? peerVector : undefined}
              userLabel="Your Current Profile"
              targetLabel={`${activeMatch.track.shortTitle} Target`}
              projectedLabel={`Month ${growthMonth} Projected`}
              peerLabel={`360° Peers (${peerCount})`}
              size={380}
              variant="dark-stage"
            />

            {/* Mode 3 Switcher */}
            <div id="sec-top5" className="scroll-mt-24 border-t border-white/10 pt-4">
              <span className="block text-xs font-semibold text-slate-200 mb-2.5">
                Mode 3: Compare Against Top 5 Matches &amp; Hidden Gem
              </span>
              <div className="flex flex-wrap gap-2">
                {result.topMatches.map((m, idx) => (
                  <button
                    key={m.track.slug}
                    type="button"
                    onClick={() => setSelectedRankIndex(idx)}
                    className={`tap-target rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                      selectedRankIndex === idx
                        ? "border-[#FB923C] bg-[#FB923C] text-[#0B1120]"
                        : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    #{idx + 1} {m.track.shortTitle} ({m.matchPercentage}%)
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedRankIndex(5)}
                  className={`tap-target rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                    selectedRankIndex === 5
                      ? "border-[#34D399] bg-[#34D399] text-[#0B1120]"
                      : "border-white/20 bg-white/5 text-[#6EE7B7] hover:bg-white/10"
                  }`}
                >
                  Hidden Gem: {result.hiddenGem.track.shortTitle} ({result.hiddenGem.matchPercentage}%)
                </button>
              </div>
            </div>

            {/* Mode 4 Peer Blind-Spot Overlay */}
            <div className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white">Mode 4: 360° Peer Blind-Spot Check</p>
                  <p className="text-[11px] text-slate-300">
                    Share via WhatsApp so peers rate how they experience your practical strengths.
                  </p>
                </div>
                {peerVector && (
                  <button
                    type="button"
                    onClick={() => setShowPeerOverlay((v) => !v)}
                    className={`tap-target rounded-lg border px-3 text-xs font-semibold ${
                      showPeerOverlay
                        ? "border-[#C084FC] bg-[#C084FC] text-[#0B1120]"
                        : "border-white/20 bg-white/10 text-white"
                    }`}
                  >
                    {showPeerOverlay ? "Peer Layer: ON" : "Peer Layer: OFF"}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyPeer}
                  className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {copiedPeer ? <><Check className="h-3.5 w-3.5 text-[#34D399]" /> Copied Link</> : <><Copy className="h-3.5 w-3.5" /> Copy Peer Check Link</>}
                </button>
                <Link
                  href={`/peer-check?id=${encodeURIComponent(result.sessionId)}&arch=${encodeURIComponent(result.archetype.name)}`}
                  className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Open Peer Form <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Personalized Why-Matched + Compare CTA + Axis Bars + Strengths */}
          <div className="lg:col-span-5 space-y-6">
            {/* Why You Matched Personalized Card */}
            <div className="fruitful-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                  <Sparkles className="h-3.5 w-3.5" /> Personalized Reasons
                </span>
                <span className="tabular-mono rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1446C8]">
                  {activeMatch.matchPercentage}% Fit
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-[#0F172A]">
                Why You Matched {activeMatch.track.shortTitle}
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-[#334155]">
                {(activeMatch.whyYouMatched && activeMatch.whyYouMatched.length > 0
                  ? activeMatch.whyYouMatched
                  : [
                      `Your strongest axis strengths align closely with ${activeMatch.track.shortTitle}.`,
                      `Supports ${activeMatch.track.codingLabel} within ${activeMatch.track.timeToFirstJobMonths[0]}–${activeMatch.track.timeToFirstJobMonths[1]} months.`,
                      `${activeMatch.track.aiSafetyScore}% AI resilience score across 2026–27 Indian hiring teams.`,
                    ]
                ).map((reason) => (
                  <li key={reason} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={`/tools/compare?a=${top1.track.slug}&b=${rank2.track.slug}`}
                className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] py-3 px-4 text-xs sm:text-sm font-bold text-white hover:bg-[#1D4ED8] transition-colors shadow-sm"
              >
                <Scale className="h-4 w-4" /> Compare My #1 vs #2 Match Side-by-Side →
              </Link>
            </div>

            <div className="fruitful-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-extrabold text-[#0F172A]">Axis Breakdown vs. Target</h3>
                <TermHelp term="Skill Half-Life" compact />
              </div>

              <div className="space-y-3">
                {AXIS_META.map((ax) => {
                  const u = displayedVector[ax.key];
                  const t = activeMatch.track.vector[ax.key];
                  const diff = u - t;
                  return (
                    <div key={ax.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0F172A]">
                          {ax.shortLabel}{" "}
                          <span className="font-normal text-slate-400">({ax.plainSub})</span>
                        </span>
                        <span className="tabular-mono">
                          <strong className="text-[#1446C8]">{u}</strong>
                          <span className="text-slate-400"> / {t} </span>
                          <span className={`font-bold ${diff < 0 ? "text-[#E11D48]" : "text-[#059669]"}`}>
                            ({diff < 0 ? diff : `+${diff}`})
                          </span>
                        </span>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${
                            diff >= 0 ? "bg-[#10B981]" : diff > -12 ? "bg-[#1446C8]" : "bg-[#E11D48]"
                          }`}
                          style={{ width: `${u}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-3.5">
                <p className="font-mono text-[10px] uppercase text-[#059669] font-bold">Core Advantage</p>
                <p className="mt-1 text-xs text-[#0F172A]">{result.archetype.superpower}</p>
              </div>
              <div className="rounded-xl border border-orange-200 bg-[#FFF4ED] p-3.5">
                <p className="font-mono text-[10px] uppercase text-[#C2410C] font-bold">Watch-Out Gap</p>
                <p className="mt-1 text-xs text-[#0F172A]">{result.archetype.blindSpot}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/tools/skill-tree"
                  className="tap-target rounded-xl border border-slate-200 bg-white flex items-center justify-center text-xs font-semibold text-[#1446C8] hover:border-[#1446C8]"
                >
                  Open Skill Tree →
                </Link>
                <Link
                  href="/tools/resume-xray"
                  className="tap-target rounded-xl border border-slate-200 bg-[#FAF8F4] flex items-center justify-center text-xs font-semibold text-[#0F172A] hover:border-[#1446C8]"
                >
                  Resume X-Ray →
                </Link>
              </div>
            </div>

            <div className="fruitful-card rounded-2xl p-6">
              <SkillDnaCardExport result={result} />
            </div>
          </div>
        </div>

        {/* Sticky Scroll Deep Walkthrough Section */}
        <div id="sec-exports" className="scroll-mt-24">
        <StickyScrollShowcase
          steps={walkthroughSteps}
          activeIndex={walkthroughStep}
          onSelectStep={setWalkthroughStep}
          stageLabel="Your Action Blueprint"
          visual={
            <div className="fruitful-card rounded-2xl p-6 sm:p-8 space-y-6">
              {walkthroughStep === 0 && (
                <>
                  <p className="font-mono text-xs font-bold uppercase text-[#C2410C]">Priority Skill Gaps</p>
                  <h3 className="text-2xl font-extrabold text-[#0F172A]">Closing Your Top 2 Gaps for {activeMatch.track.shortTitle}</h3>
                  <div className="space-y-3">
                    {activeMatch.topSkillGaps.map((g) => (
                      <div key={g.label} className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 flex items-center justify-between gap-4">
                        <span className="font-bold text-sm text-[#0F172A]">{g.label}</span>
                        <span className={`tabular-mono rounded-full px-3 py-1 text-xs font-bold ${g.delta > 0 ? "bg-[#FFF1F2] text-[#E11D48]" : "bg-[#ECFDF5] text-[#059669]"}`}>
                          {g.delta > 0 ? `${g.delta} pts to benchmark` : "Ready"}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {walkthroughStep === 1 && (
                <>
                  <p className="font-mono text-xs font-bold uppercase text-[#059669]">City-Adjusted Growth Horizon</p>
                  <h3 className="text-2xl font-extrabold text-[#0F172A]">{activeMatch.track.title} ({cityMeta.shortLabel})</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {CITY_TIERS.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setSelectedCity(c.key)}
                        className={`tap-target rounded-lg border px-3 text-xs font-semibold ${
                          selectedCity === c.key ? "border-[#1446C8] bg-[#1446C8] text-white" : "border-slate-200 bg-[#FAF8F4] text-slate-600"
                        }`}
                      >
                        {c.shortLabel}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-[#FAF8F4] p-4 border border-slate-200">
                      <p className="text-xs text-slate-500">Fresher</p>
                      <p className="tabular-mono mt-1 text-lg font-extrabold text-[#0F172A]">
                        ₹{(activeMatch.track.salaryLpa.fresher[0] * mult).toFixed(1)}–{(activeMatch.track.salaryLpa.fresher[1] * mult).toFixed(1)}L
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#EFF6FF] p-4 border border-blue-200">
                      <p className="text-xs text-[#1446C8] font-bold">Year 2–3</p>
                      <p className="tabular-mono mt-1 text-lg font-extrabold text-[#1446C8]">
                        ₹{(activeMatch.track.salaryLpa.twoYear[0] * mult).toFixed(1)}–{(activeMatch.track.salaryLpa.twoYear[1] * mult).toFixed(1)}L
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FFF4ED] p-4 border border-orange-200">
                      <p className="text-xs text-[#C2410C] font-bold">Year 5 Peak</p>
                      <p className="tabular-mono mt-1 text-lg font-extrabold text-[#C2410C]">
                        ₹{(activeMatch.track.salaryLpa.fiveYear[0] * mult).toFixed(1)}–{(activeMatch.track.salaryLpa.fiveYear[1] * mult).toFixed(1)}L
                      </p>
                    </div>
                  </div>
                </>
              )}
              {walkthroughStep === 2 && (
                <>
                  <p className="font-mono text-xs font-bold uppercase text-[#1446C8]">Top 5 &amp; Hidden Gem</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[...result.topMatches, result.hiddenGem].map((item, idx) => (
                      <div key={item.track.slug} className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 flex flex-col justify-between gap-2">
                        <div className="flex justify-between text-xs">
                          <span className="font-mono font-bold text-[#C2410C]">{item.isHiddenGem ? "Hidden Gem" : `#${idx + 1}`}</span>
                          <span className="tabular-mono font-bold text-[#1446C8]">{item.matchPercentage}% Fit</span>
                        </div>
                        <p className="font-bold text-sm text-[#0F172A]">{item.track.title}</p>
                        <Link href={`/skills/${item.track.slug}`} className="text-xs font-bold text-[#1446C8] hover:underline">
                          Open Blueprint →
                        </Link>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {walkthroughStep === 3 && (
                <div className="space-y-4">
                  <p className="font-mono text-xs font-bold uppercase text-[#059669]">Ready to Download</p>
                  <h3 className="text-2xl font-extrabold text-[#0F172A]">Export Your 5-Page Career Dossier PDF</h3>
                  <p className="text-sm text-[#475569]">Includes your embedded 2x Spider Graph, Top 5 Tracks &amp; #1 vs #2 matrix, 6-month weekly checklist, city salary chart, 3 portfolio projects &amp; top 8 interview questions.</p>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                    className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    <span>{downloadingPdf ? "Generating 5-Page PDF..." : "Download 5-Page Career Dossier PDF"}</span>
                  </button>
                </div>
              )}
            </div>
          }
        />
        </div>
      </div>

      <FloatingSectionJump
        sections={[
          { id: "sec-badge", label: "Claim Badge" },
          { id: "sec-spider", label: "Spider Graph" },
          { id: "sec-growth", label: "Growth Slider" },
          { id: "sec-top5", label: "Top 5 Tracks" },
          { id: "sec-exports", label: "Blueprint & PDF" },
        ]}
      />

      <RecommendedToolsRail currentHref="/test" />

      <ParentConvincerModal
        open={parentModalOpen}
        onClose={() => setParentModalOpen(false)}
        studentName={pass?.fullName || "Verified Student"}
        qualification={result.intake.educationStatus}
        city={pass?.city || cityMeta.shortLabel}
        track={activeMatch.track}
      />
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Loading Skill DNA Dashboard...</div>}>
      <ResultsInner />
    </Suspense>
  );
}
