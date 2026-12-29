"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { jsPDF } from "jspdf";
import {
  ArrowLeftRight,
  ArrowRight,
  Crown,
  Download,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  CITY_TIERS,
  POPULAR_COMPARISONS,
  SKILL_MAP,
  SKILL_TRACKS,
} from "@/data/skills";
import { SkillSpiderGraph } from "@/components/SkillSpiderGraph";
import { TermHelp } from "@/components/TermHelp";
import { useAccessGate } from "@/context/AccessGateContext";
import { loadAssessmentResult } from "@/lib/sessionStore";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import { getCompareAiVerdict, GeminiStructuredResponse } from "@/lib/geminiService";
import { trackEvent } from "@/lib/analyticsTracker";
import { renderSpiderGraphToDataURL } from "@/lib/spiderSnapshot";
import { AxisVector, CityTierKey, SkillTrackProfile } from "@/types/skill";
import { DiagnosticLoader } from "./DiagnosticLoader";
import { useToast } from "./ToastProvider";
import { FloatingSectionJump } from "./motion/FloatingSectionJump";
import { RollingNumber } from "./motion/RollingNumber";
import { ScrollReveal, StaggerGrid, StaggerItem } from "./motion/ScrollPrimitives";

const MASKED_VECTOR: AxisVector = {
  analytical: 65,
  creative: 60,
  systems: 62,
  communication: 66,
  execution: 70,
  aiAdaptability: 64,
};

function codingWeight(level: SkillTrackProfile["codingLevel"]): number {
  return level === "no-code" ? 1 : level === "low-code" ? 2 : 3;
}

function deriveExtraDimensions(t: SkillTrackProfile, cityMult: number) {
  const mathNeed =
    t.vector.analytical >= 88
      ? "Moderate-High (Stats & KPI ratios)"
      : t.vector.analytical >= 72
        ? "Practical Arithmetic & Metrics"
        : "Basic Everyday Percentages Only";

  const nonItFriendly =
    t.codingLevel === "no-code"
      ? "Yes — Highly Friendly (B.Com/BA/BBA)"
      : t.codingLevel === "low-code"
        ? "Yes — With Structured SQL/Tool Ramp"
        : "Tougher — Requires Dedicated Coding Habit";

  const remoteFlex =
    t.category === "Growth & Design" || t.category === "Software & Testing"
      ? "High (SaaS, Remote & Hybrid Common)"
      : t.slug === "cloud-devops" || t.category === "Data & AI"
        ? "Good Hybrid Across Metro Tech Parks"
        : "Mostly On-Site / Hybrid Enterprise Teams";

  const hiringCompanies =
    t.category === "Data & AI"
      ? "BFSI GCCs, Zepto, Flipkart, Razorpay, Deloitte"
      : t.category === "Cyber & Cloud"
        ? "TCS Cyber, Airtel, Cisco, Banking SOCs, CrowdStrike"
        : t.category === "Software & Testing"
          ? "Swiggy, Zomato, Atlassian, Startups & Global IT"
          : t.category === "Growth & Design"
            ? "D2C Brands, Nykaa, Agencies, Consumer SaaS"
            : "Consultancies, FinTech & Enterprise Leaders";

  const fLow = (t.salaryLpa.fresher[0] * cityMult).toFixed(1);
  const fHigh = (t.salaryLpa.fresher[1] * cityMult).toFixed(1);
  const sLow = (t.salaryLpa.fiveYear[0] * cityMult).toFixed(1);
  const sHigh = (t.salaryLpa.fiveYear[1] * cityMult).toFixed(1);

  return { mathNeed, nonItFriendly, remoteFlex, hiringCompanies, fLow, fHigh, sLow, sHigh };
}

export function SkillComparatorWorkspace({
  initialSlugA = "data-science-ai",
  initialSlugB = "cyber-security",
}: {
  initialSlugA?: string;
  initialSlugB?: string;
}) {
  const reduced = useReducedMotion();
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const { showToast } = useToast();
  const [slugA, setSlugA] = useState(SKILL_MAP[initialSlugA] ? initialSlugA : "data-science-ai");
  const [slugB, setSlugB] = useState(SKILL_MAP[initialSlugB] ? initialSlugB : "cyber-security");
  const [cityKey, setCityKey] = useState<CityTierKey>("mumbai-mmr");
  const [overlayMyDna, setOverlayMyDna] = useState(true);
  const [myVector, setMyVector] = useState<AxisVector | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [aiVerdictState, setAiVerdictState] = useState<{ pair: string; data: GeminiStructuredResponse } | null>(null);
  const [loadingVerdict, setLoadingVerdict] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const res = loadAssessmentResult();
      const resume = loadParsedResumeSession();
      if (res?.userVector) setMyVector(res.userVector);
      else if (resume?.resumeVector) setMyVector(resume.resumeVector);
    });
    return () => {
      active = false;
    };
  }, []);

  const trackA = SKILL_MAP[slugA] ?? SKILL_TRACKS[0];
  const trackB = SKILL_MAP[slugB] ?? SKILL_TRACKS[1];
  const activePairKey = `${trackA.slug}-vs-${trackB.slug}`;
  const aiVerdict = aiVerdictState?.pair === activePairKey ? aiVerdictState.data : null;

  useEffect(() => {
    void trackEvent("compare_viewed", `Compare: ${trackA.shortTitle} vs ${trackB.shortTitle}`, {
      pair: activePairKey,
      toolId: "compare",
    });
  }, [activePairKey, trackA.shortTitle, trackB.shortTitle]);
  const cityMeta = CITY_TIERS.find((c) => c.key === cityKey) ?? CITY_TIERS[0];

  const multA = trackA.cityMultipliers[cityKey] ?? 1;
  const multB = trackB.cityMultipliers[cityKey] ?? 1;
  const dimA = useMemo(() => deriveExtraDimensions(trackA, multA), [trackA, multA]);
  const dimB = useMemo(() => deriveExtraDimensions(trackB, multB), [trackB, multB]);

  const fresherAvgA = ((trackA.salaryLpa.fresher[0] + trackA.salaryLpa.fresher[1]) / 2) * multA;
  const fresherAvgB = ((trackB.salaryLpa.fresher[0] + trackB.salaryLpa.fresher[1]) / 2) * multB;
  const twoYrAvgA = ((trackA.salaryLpa.twoYear[0] + trackA.salaryLpa.twoYear[1]) / 2) * multA;
  const twoYrAvgB = ((trackB.salaryLpa.twoYear[0] + trackB.salaryLpa.twoYear[1]) / 2) * multB;
  const fiveYrAvgA = ((trackA.salaryLpa.fiveYear[0] + trackA.salaryLpa.fiveYear[1]) / 2) * multA;
  const fiveYrAvgB = ((trackB.salaryLpa.fiveYear[0] + trackB.salaryLpa.fiveYear[1]) / 2) * multB;

  const winnerBadges = useMemo(() => {
    const w = (aBetter: boolean, tie = false) =>
      tie ? "Tie · Evenly Matched" : aBetter ? trackA.shortTitle : trackB.shortTitle;

    const rampA = (trackA.timeToFirstJobMonths[0] + trackA.timeToFirstJobMonths[1]) / 2;
    const rampB = (trackB.timeToFirstJobMonths[0] + trackB.timeToFirstJobMonths[1]) / 2;

    return [
      {
        label: "Higher Fresher Salary",
        winner: w(fresherAvgA > fresherAvgB, Math.abs(fresherAvgA - fresherAvgB) < 0.2),
        sub: `₹${fresherAvgA.toFixed(1)}L vs ₹${fresherAvgB.toFixed(1)}L avg`,
      },
      {
        label: "Easier Entry (Less Code)",
        winner: w(codingWeight(trackA.codingLevel) < codingWeight(trackB.codingLevel), codingWeight(trackA.codingLevel) === codingWeight(trackB.codingLevel)),
        sub: `${trackA.codingLevel} vs ${trackB.codingLevel}`,
      },
      {
        label: "Faster Time-to-Job",
        winner: w(rampA < rampB, Math.abs(rampA - rampB) < 0.4),
        sub: `${rampA}m vs ${rampB}m avg`,
      },
      {
        label: "Higher 5-Yr Ceiling",
        winner: w(fiveYrAvgA > fiveYrAvgB, Math.abs(fiveYrAvgA - fiveYrAvgB) < 0.8),
        sub: `₹${dimA.sHigh}L vs ₹${dimB.sHigh}L top`,
      },
      {
        label: "Higher AI Safety",
        winner: w(trackA.aiSafetyScore > trackB.aiSafetyScore, trackA.aiSafetyScore === trackB.aiSafetyScore),
        sub: `${trackA.aiSafetyScore}% vs ${trackB.aiSafetyScore}% safe`,
      },
    ];
  }, [trackA, trackB, fresherAvgA, fresherAvgB, fiveYrAvgA, fiveYrAvgB, dimA.sHigh, dimB.sHigh]);

  const handleSwap = () => {
    setSlugA(slugB);
    setSlugB(slugA);
  };

  const handleCompare = () => {
    const pairKey = `${trackA.slug}-vs-${trackB.slug}`;
    if (unlocked) {
      recordToolActivity({ toolId: "compare", comparedPair: pairKey });
      return;
    }

    openGateModal({
      sourceTool: "compare",
      heading: `Compare ${trackA.shortTitle} vs. ${trackB.shortTitle}`,
      subheading:
        "Fill once to unlock the 3-layer Spider Graph overlay, 5-year salary race chart, 12 hiring metrics & decision verdict.",
      ctaLabel: "Unlock Full Comparison Free",
      contextPayload: { top3Skills: [trackA.title, trackB.title] },
      onSuccess: () => {
        recordToolActivity({ toolId: "compare", comparedPair: pairKey });
      },
    });
  };

  const handleDownloadComparisonPdf = async () => {
    setDownloadingPdf(true);
    try {
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      doc.setFillColor(11, 17, 32);
      doc.rect(0, 0, 210, 32, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(255, 255, 255);
      doc.text(`FindMySkill Comparison Summary (${cityMeta.shortLabel})`, 18, 13);
      doc.setFontSize(11);
      doc.setTextColor(251, 146, 60);
      doc.text(`${trackA.title}  VS  ${trackB.title}`, 18, 23);

      const radarImg = await renderSpiderGraphToDataURL({
        targetVector: trackA.vector,
        secondaryVector: trackB.vector,
        projectedVector: myVector && overlayMyDna ? myVector : undefined,
        targetLabel: trackA.shortTitle,
        secondaryLabel: trackB.shortTitle,
        projectedLabel: "Your Skill DNA",
      });
      if (radarImg) doc.addImage(radarImg, "PNG", 50, 38, 110, 92);

      let y = 138;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("Head-to-Head Scorecard", 18, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      for (const b of winnerBadges) {
        doc.text(`• ${b.label}: ${b.winner} (${b.sub})`, 20, y);
        y += 6;
      }
      y += 4;
      doc.setFont("helvetica", "bold");
      doc.text(`Choose ${trackA.shortTitle} if:`, 18, y);
      doc.setFont("helvetica", "normal");
      doc.text(doc.splitTextToSize(`You enjoy ${trackA.codingLabel.toLowerCase()} and want roles at ${dimA.hiringCompanies}.`, 170), 20, y + 5.5);
      y += 18;
      doc.setFont("helvetica", "bold");
      doc.text(`Choose ${trackB.shortTitle} if:`, 18, y);
      doc.setFont("helvetica", "normal");
      doc.text(doc.splitTextToSize(`You prefer ${trackB.codingLabel.toLowerCase()} and ${trackB.aiSafetyScore}% AI safety with roles at ${dimB.hiringCompanies}.`, 170), 20, y + 5.5);

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("Generated by Find My Skills · 100% Independent India Skill Intelligence", 18, 286);
      doc.save(`findmyskills-${trackA.slug}-vs-${trackB.slug}.pdf`);
      void trackEvent("pdf_downloaded", `Comparison PDF: ${trackA.shortTitle} vs ${trackB.shortTitle}`, {
        toolId: "compare",
      });
      showToast({
        title: "Comparison PDF Downloaded",
        description: `${trackA.shortTitle} vs ${trackB.shortTitle} summary saved cleanly.`,
        tone: "success",
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleAskVerdict = async () => {
    setLoadingVerdict(true);
    try {
      const resume = loadParsedResumeSession();
      const scan = loadAssessmentResult();
      const resp = await getCompareAiVerdict({
        trackA,
        trackB,
        cityLabel: cityMeta.label,
        context: {
          qualification: resume?.educationStatus || scan?.intake.educationStatus,
          city: cityMeta.shortLabel,
          spiderScores: myVector || undefined,
          detectedSkills: resume?.detectedSkills,
        },
      });
      setAiVerdictState({ pair: activePairKey, data: resp });
      void trackEvent("ask_fms_prompt", `Compare AI Verdict: ${trackA.shortTitle} vs ${trackB.shortTitle}`, {
        toolId: "compare",
      });
    } finally {
      setLoadingVerdict(false);
    }
  };

  const raceMax = Math.max(fiveYrAvgA, fiveYrAvgB, 34);

  return (
    <div className="space-y-8">
      {/* Trending Battle Presets with Gliding layoutId Pill */}
      <div id="cmp-setup" className="scroll-mt-24 flex flex-wrap gap-2">
        {POPULAR_COMPARISONS.slice(0, 6).map((p) => {
          const active = p.skillASlug === trackA.slug && p.skillBSlug === trackB.slug;
          return (
            <button
              key={p.slug}
              type="button"
              onClick={() => {
                setSlugA(p.skillASlug);
                setSlugB(p.skillBSlug);
                if (unlocked) recordToolActivity({ toolId: "compare", comparedPair: p.slug });
              }}
              className={`relative tap-target rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 ${
                active
                  ? "border-transparent text-[#C2410C]"
                  : "border-slate-200 bg-white text-[#0F172A] hover:border-[#1446C8]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="compare-preset-pill"
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full border border-[#EA580C] bg-[#FFF4ED] -z-10"
                />
              )}
              {SKILL_MAP[p.skillASlug]?.shortTitle} vs {SKILL_MAP[p.skillBSlug]?.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Dual Selector + Quick Swap + City Calibration */}
      <div className="fruitful-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-11 items-end">
          <div className="md:col-span-5">
            <label htmlFor="cmp-a" className="block font-mono text-[11px] font-bold uppercase text-[#C2410C] mb-1.5">
              Skill Track A (Amber / Mango)
            </label>
            <select
              id="cmp-a"
              value={slugA}
              onChange={(e) => setSlugA(e.target.value)}
              className="tap-target w-full rounded-xl border border-slate-200 bg-[#FAF8F4] px-3.5 text-sm font-semibold text-[#0F172A]"
            >
              {SKILL_TRACKS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap Track A and Track B"
              title="Swap Tracks"
              className="tap-target inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] hover:border-[#1446C8] hover:text-[#1446C8] transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-5">
            <label htmlFor="cmp-b" className="block font-mono text-[11px] font-bold uppercase text-[#7C3AED] mb-1.5">
              Skill Track B (Orchard Plum)
            </label>
            <select
              id="cmp-b"
              value={slugB}
              onChange={(e) => setSlugB(e.target.value)}
              className="tap-target w-full rounded-xl border border-slate-200 bg-[#FAF8F4] px-3.5 text-sm font-semibold text-[#0F172A]"
            >
              {SKILL_TRACKS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold uppercase text-slate-500 mr-1">
              City Salary Tier:
            </span>
            {CITY_TIERS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCityKey(c.key)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  cityKey === c.key
                    ? "border-[#1446C8] bg-[#1446C8] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-[#1446C8]"
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>

          {myVector && unlocked && (
            <button
              type="button"
              onClick={() => setOverlayMyDna((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                overlayMyDna
                  ? "border-[#10B981] bg-[#ECFDF5] text-[#059669]"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{overlayMyDna ? "My Skill DNA Overlay: ON" : "Overlay My Skill DNA"}</span>
            </button>
          )}
        </div>
      </div>

      {!unlocked ? (
        <div className="fruitful-card rounded-2xl p-8 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            {trackA.title} vs. {trackB.title}
          </h2>
          <p className="mx-auto max-w-lg text-sm text-[#475569]">
            Unlock our free pass once to view the 3-layer Spider Graph overlay, animated winner crowns, 5-year {cityMeta.shortLabel} salary race &amp; 12 hiring metrics side-by-side.
          </p>
          <div className="pointer-events-none select-none mx-auto max-w-xs opacity-60" style={{ filter: "blur(6px)" }} aria-hidden="true">
            <SkillSpiderGraph targetVector={MASKED_VECTOR} secondaryVector={MASKED_VECTOR} masked={true} hideInspector size={240} />
          </div>
          <button
            type="button"
            onClick={handleCompare}
            className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors duration-150"
          >
            <Lock className="h-4 w-4" />
            <span>Compare Side-by-Side Free</span>
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Sticky Track Battle Bar */}
          <div className="sticky top-16 z-20 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md px-5 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold">
              <span className="text-[#C2410C]">{trackA.shortTitle}</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">VS</span>
              <span className="text-[#7C3AED]">{trackB.shortTitle}</span>
              <span className="hidden sm:inline font-mono text-[11px] font-medium text-slate-500">
                · {cityMeta.shortLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleAskVerdict()}
                disabled={loadingVerdict}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E1B4B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#272361] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F97316]" />
                <span>{loadingVerdict ? "Analyzing..." : "Ask Gemini Verdict"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadComparisonPdf}
                disabled={downloadingPdf}
                className="btn-cobalt-sheen inline-flex items-center gap-1.5 rounded-lg bg-[#1446C8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloadingPdf ? "Building PDF..." : "Download Comparison PDF"}</span>
              </button>
            </div>
          </div>

          {loadingVerdict && (
            <DiagnosticLoader
              compact
              title="Gemini Comparison Verdict"
              steps={[
                `Benchmarking ${trackA.shortTitle} vs ${trackB.shortTitle}...`,
                `Calibrating ${cityMeta.shortLabel} 5-year salary trajectory...`,
                "Synthesizing personalized fit recommendation...",
              ]}
            />
          )}

          {aiVerdict && (
            <div className="fruitful-card rounded-2xl border-indigo-200 bg-[#EEF2FF]/70 p-5 sm:p-6 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-bold uppercase text-[#1E1B4B]">
                  Ask FMS Personalized Comparison Verdict · {cityMeta.shortLabel}
                </p>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#C2410C]">
                  {aiVerdict.poweredBy === "gemini" ? "Gemini Live" : "FMS 34-Track Engine"}
                </span>
              </div>
              <p className="text-sm text-[#0F172A] leading-relaxed">{aiVerdict.answer}</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 pt-1">
                {aiVerdict.highlights.map((h) => (
                  <li key={h} className="rounded-lg bg-white/90 border border-slate-200 px-3 py-1.5">• {h}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 5 Winner Crown Cards */}
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {winnerBadges.map((b) => (
              <StaggerItem key={b.label}>
                <div className="fruitful-card rounded-2xl p-4 h-full space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                    <Crown className="h-3.5 w-3.5 shrink-0" />
                    <span>{b.label}</span>
                  </div>
                  <p className="text-sm sm:text-base font-extrabold text-[#0F172A]">{b.winner}</p>
                  <p className="tabular-mono text-[11px] text-[#475569]">{b.sub}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>

          {/* Dual 3-Layer Spider + 5-Yr Salary Race Chart */}
          <div id="cmp-spider" className="scroll-mt-24 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 text-white shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  3-Layer DNA Overlay
                </h2>
                <span className="font-mono text-[10px] uppercase text-[#22D3EE]">
                  {myVector && overlayMyDna ? "Track A vs Track B + Your DNA" : "Track A vs Track B"}
                </span>
              </div>
              <SkillSpiderGraph
                targetVector={trackA.vector}
                secondaryVector={trackB.vector}
                projectedVector={myVector && overlayMyDna ? myVector : undefined}
                targetLabel={trackA.shortTitle}
                secondaryLabel={trackB.shortTitle}
                projectedLabel="Your Skill DNA (Emerald)"
                size={340}
                variant="dark-stage"
              />
            </div>

            <div id="cmp-salary" className="scroll-mt-24 lg:col-span-6 fruitful-card rounded-2xl p-6 space-y-5">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                  India Earnings Curve ({cityMeta.shortLabel})
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#0F172A]">
                  5-Year <TermHelp term="LPA" /> Compensation Race
                </h2>
              </div>

              <div className="space-y-4">
                {[
                  { stage: "Year 0–1 (Fresher)", aVal: fresherAvgA, bVal: fresherAvgB, aTxt: `₹${dimA.fLow}–${dimA.fHigh}L`, bTxt: `₹${dimB.fLow}–${dimB.fHigh}L`, aAvg: fresherAvgA, bAvg: fresherAvgB },
                  { stage: "Year 2–3 (Mid-Level)", aVal: twoYrAvgA, bVal: twoYrAvgB, aTxt: `₹${twoYrAvgA.toFixed(1)}L avg`, bTxt: `₹${twoYrAvgB.toFixed(1)}L avg`, aAvg: twoYrAvgA, bAvg: twoYrAvgB },
                  { stage: "Year 5 (Senior Ceiling)", aVal: fiveYrAvgA, bVal: fiveYrAvgB, aTxt: `₹${dimA.sLow}–${dimA.sHigh}L`, bTxt: `₹${dimB.sLow}–${dimB.sHigh}L`, aAvg: fiveYrAvgA, bAvg: fiveYrAvgB },
                ].map((row) => (
                  <div key={row.stage} className="space-y-2 rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[11px] font-bold text-[#0F172A]">{row.stage}</p>
                      <span className="tabular-mono text-[10px] font-semibold text-slate-500">
                        Avg ₹<RollingNumber value={row.aAvg} decimals={1} suffix="L" /> vs ₹
                        <RollingNumber value={row.bAvg} decimals={1} suffix="L" />
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#C2410C]">{trackA.shortTitle}</span>
                        <span className="tabular-mono font-bold text-[#0F172A]">{row.aTxt}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-white border border-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#EA580C] transition-[width] duration-300"
                          style={{ width: `${Math.min(100, Math.round((row.aVal / raceMax) * 100))}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#7C3AED]">{trackB.shortTitle}</span>
                        <span className="tabular-mono font-bold text-[#0F172A]">{row.bTxt}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-white border border-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#7C3AED] transition-[width] duration-300"
                          style={{ width: `${Math.min(100, Math.round((row.bVal / raceMax) * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 12-Dimension Comparison Ledger */}
          <ScrollReveal>
            <div id="cmp-matrix" className="scroll-mt-24 fruitful-card rounded-2xl p-6 overflow-x-auto">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] mb-4">
                12 Hiring Dimensions Compared Side-by-Side
              </h2>
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-slate-200">
                    <th className="pb-3 font-semibold text-slate-500 w-1/4">Dimension</th>
                    <th className="pb-3 font-bold text-[#C2410C] w-[37.5%]">{trackA.title}</th>
                    <th className="pb-3 font-bold text-[#7C3AED] w-[37.5%]">{trackB.title}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">1. Core Tools</td>
                    <td className="py-3 text-[#475569]">{trackA.coreTools.slice(0, 6).join(", ")}</td>
                    <td className="py-3 text-[#475569]">{trackB.coreTools.slice(0, 6).join(", ")}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">2. Coding Intensity</td>
                    <td className="py-3 font-medium text-[#0F172A]">{trackA.codingLabel}</td>
                    <td className="py-3 font-medium text-[#0F172A]">{trackB.codingLabel}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">3. Math Needed</td>
                    <td className="py-3 text-[#475569]">{dimA.mathNeed}</td>
                    <td className="py-3 text-[#475569]">{dimB.mathNeed}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">4. Non-IT Friendly?</td>
                    <td className="py-3 text-[#475569]">{dimA.nonItFriendly}</td>
                    <td className="py-3 text-[#475569]">{dimB.nonItFriendly}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">5. Hiring Demand Index</td>
                    <td className="py-3 tabular-mono font-bold text-[#1446C8]">{trackA.hiringDemandScore}/100</td>
                    <td className="py-3 tabular-mono font-bold text-[#1446C8]">{trackB.hiringDemandScore}/100</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">6. Remote Potential</td>
                    <td className="py-3 text-[#475569]">{dimA.remoteFlex}</td>
                    <td className="py-3 text-[#475569]">{dimB.remoteFlex}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">7. Portfolio Requirement</td>
                    <td className="py-3 text-[#475569]">
                      {trackA.portfolioProjects.length} Deployed {trackA.portfolioProjects.length === 1 ? "Project" : "Projects"}
                    </td>
                    <td className="py-3 text-[#475569]">
                      {trackB.portfolioProjects.length} Deployed {trackB.portfolioProjects.length === 1 ? "Project" : "Projects"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">8. Top Hiring Teams</td>
                    <td className="py-3 text-[#475569]">{dimA.hiringCompanies}</td>
                    <td className="py-3 text-[#475569]">{dimB.hiringCompanies}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">9. Difficulty Level</td>
                    <td className="py-3">{trackA.difficulty}</td>
                    <td className="py-3">{trackB.difficulty}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">10. Fresher Pay ({cityMeta.shortLabel})</td>
                    <td className="py-3 tabular-mono font-bold text-[#0F172A]">₹{dimA.fLow}–{dimA.fHigh} LPA</td>
                    <td className="py-3 tabular-mono font-bold text-[#0F172A]">₹{dimB.fLow}–{dimB.fHigh} LPA</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">11. AI Safety &amp; <TermHelp term="Skill Half-Life" compact /></td>
                    <td className="py-3 tabular-mono font-bold text-[#059669]">{trackA.aiSafetyScore}% ({trackA.skillHalfLifeYears}y)</td>
                    <td className="py-3 tabular-mono font-bold text-[#059669]">{trackB.aiSafetyScore}% ({trackB.skillHalfLifeYears}y)</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#0F172A]">12. Honest Hardest Part</td>
                    <td className="py-3 text-xs text-[#475569]">{trackA.dayInTheLife.boringPart}</td>
                    <td className="py-3 text-xs text-[#475569]">{trackB.dayInTheLife.boringPart}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </ScrollReveal>

          {/* Plain-English Decision Verdict Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[
              { track: trackA, dim: dimA, borderCls: "border-orange-200 bg-[#FFF4ED]", accentCls: "text-[#C2410C]" },
              { track: trackB, dim: dimB, borderCls: "border-violet-200 bg-[#F5F3FF]", accentCls: "text-[#7C3AED]" },
            ].map(({ track, dim, borderCls, accentCls }) => (
              <div key={track.slug} className={`rounded-2xl border p-6 space-y-4 ${borderCls}`}>
                <div>
                  <span className={`font-mono text-[10px] font-bold uppercase tracking-wider ${accentCls}`}>
                    Plain-English Verdict
                  </span>
                  <h3 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                    Choose {track.shortTitle} if you...
                  </h3>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#334155]">
                  <li>· Are comfortable with <strong>{track.codingLabel}</strong> and {dim.mathNeed.toLowerCase()}.</li>
                  <li>· Want {track.timeToFirstJobMonths[0]}–{track.timeToFirstJobMonths[1]} months ramp into {dim.hiringCompanies}.</li>
                  <li>· Value {track.aiSafetyScore}% AI safety and up to <strong>₹{dim.sHigh} LPA</strong> 5-year upside.</li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    href="/tools/skill-tree"
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#1446C8] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Open Skill Tree <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/skills/${track.slug}`}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-[#0F172A] hover:border-[#1446C8]"
                  >
                    Full Blueprint →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {unlocked && (
        <FloatingSectionJump
          sections={[
            { id: "cmp-setup", label: "Presets & Setup" },
            { id: "cmp-spider", label: "3-Layer Spider" },
            { id: "cmp-salary", label: "5-Yr Salary Race" },
            { id: "cmp-matrix", label: "12-Point Matrix" },
          ]}
        />
      )}
    </div>
  );
}
