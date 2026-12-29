"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Lock, RotateCcw, XCircle } from "lucide-react";
import { SANDBOX_TRACKS } from "@/data/sandboxes";
import { SKILL_MAP } from "@/data/skills";
import { saveSkillSignal } from "@/lib/sessionStore";
import { useAccessGate } from "@/context/AccessGateContext";
import { fireBrandConfetti } from "@/lib/confetti";
import { playTickClick, playWarmChime } from "@/lib/microAudio";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { ClaimBadgeBanner } from "@/components/ClaimBadgeBanner";

export default function SandboxPage() {
  const reduced = useReducedMotion();
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [selectedSlug, setSelectedSlug] = useState(SANDBOX_TRACKS[0].skillSlug);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showGradeByTrack, setShowGradeByTrack] = useState<Record<string, boolean>>({});

  // Interactive QA Mini-Checkout Widget state
  const [couponInput, setCouponInput] = useState("SAVE10");
  const [clickCount, setClickCount] = useState(0);
  const [qaBugsFound, setQaBugsFound] = useState<string[]>([]);

  const track = SANDBOX_TRACKS.find((t) => t.skillSlug === selectedSlug) ?? SANDBOX_TRACKS[0];
  const answeredCount = track.challenges.filter((c) => Boolean(answers[c.id])).length;
  const correctCount = track.challenges.filter((c) => {
    const picked = answers[c.id];
    return c.options.find((o) => o.id === picked)?.isCorrect;
  }).length;
  const isDone = answeredCount === track.challenges.length;
  const aptitudePct = isDone ? Math.round((correctCount / track.challenges.length) * 100) : 0;
  const resultsVisible = unlocked && Boolean(showGradeByTrack[track.skillSlug]);

  const handleSelectOption = (challengeId: string, optionId: string) => {
    playTickClick();
    const next = { ...answers, [challengeId]: optionId };
    setAnswers(next);

    const doneNow = track.challenges.filter((c) => Boolean(next[c.id])).length === track.challenges.length;
    if (doneNow) {
      const hits = track.challenges.filter((c) => c.options.find((o) => o.id === next[c.id])?.isCorrect).length;
      const pct = Math.round((hits / track.challenges.length) * 100);
      saveSkillSignal({ sandboxScore: pct, sandboxTrack: track.skillSlug });
    }
  };

  const handleCheckScore = () => {
    saveSkillSignal({ sandboxScore: aptitudePct, sandboxTrack: track.skillSlug });
    if (unlocked) {
      setShowGradeByTrack((p) => ({ ...p, [track.skillSlug]: true }));
      recordToolActivity({ toolId: "sandbox", sandboxScores: { [track.skillSlug]: aptitudePct } });
      if (aptitudePct >= 70) {
        fireBrandConfetti("sandbox");
        playWarmChime();
      }
      return;
    }

    openGateModal({
      sourceTool: "sandbox",
      heading: "Check Your Practical Score & Mistake Breakdown",
      subheading: `Fill once to grade your ${track.badgeLabel} sandbox attempt and unlock all 15 tools free.`,
      ctaLabel: "Unlock Practical Score Free",
      contextPayload: { sandboxScore: aptitudePct, top3Skills: [track.title] },
      onSuccess: () => {
        setShowGradeByTrack((p) => ({ ...p, [track.skillSlug]: true }));
        recordToolActivity({ toolId: "sandbox", sandboxScores: { [track.skillSlug]: aptitudePct } });
        if (aptitudePct >= 70) {
          fireBrandConfetti("sandbox");
          playWarmChime();
        }
      },
    });
  };

  const testCouponBug = () => {
    const val = Number(couponInput);
    if (!Number.isNaN(val) && val < 0 && !qaBugsFound.includes("neg-coupon")) {
      setQaBugsFound((p) => [...p, "neg-coupon"]);
    }
  };

  const testDoubleClickBug = () => {
    const nextClicks = clickCount + 1;
    setClickCount(nextClicks);
    if (nextClicks >= 2 && !qaBugsFound.includes("double-order")) {
      setQaBugsFound((p) => [...p, "double-order"]);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="cyber"
        bgImage="/images/sandbox-lab-bg.webp"
        bgAlt="Sleek dark testing and security terminal desk"
        eyebrow="Tool 04 · Hands-On Practical Check"
        titlePre="5-Minute Live"
        titleAccent="Skill Sandboxes"
        description="Work through any real Indian engineering, cyber, ads, or QA scenario freely, then reveal your practical aptitude score and technical feedback."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Live Sandboxes" },
        ]}
        stats={[
          { label: "Sandbox Tracks", value: SANDBOX_TRACKS.length },
          { label: "Time", raw: "~5 Mins" },
        ]}
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-7">

        {/* 5 Track Pills with Gliding layoutId Pill */}
        <div className="flex flex-wrap gap-2">
          {SANDBOX_TRACKS.map((t) => {
            const active = t.skillSlug === track.skillSlug;
            return (
              <button
                key={t.skillSlug}
                type="button"
                onClick={() => setSelectedSlug(t.skillSlug)}
                className={`relative tap-target rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? "border-transparent text-white"
                    : "border-gray-200 bg-[#FFFFFF] text-[#1A1D21] hover:border-[#1446C8]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sandbox-track-pill"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#1446C8] -z-10"
                  />
                )}
                {t.title.replace(" Live Sandbox", "")}
              </button>
            );
          })}
        </div>

        {/* Interactive QA Checkout Simulator */}
        {track.skillSlug === "software-testing-qa" && (
          <div className="rounded-2xl border border-gray-200 bg-[#FFFFFF] p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase text-[#B45309]">
                  Interactive Checkout Bug Simulator
                </p>
                <h2 className="text-xl font-bold text-[#1A1D21]">
                  Test `-40` in coupon or double-tap Pay Order
                </h2>
              </div>
              <span className="tabular-mono text-xs font-bold text-[#15803D]">
                Bugs Caught: {qaBugsFound.length}/2
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-gray-200 bg-[#FAF8F5] p-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1A1D21]">Coupon Discount % Field:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="h-11 flex-1 rounded-xl border border-gray-200 bg-white px-3 font-mono text-xs text-[#1A1D21]"
                  />
                  <button
                    type="button"
                    onClick={testCouponBug}
                    className="h-11 rounded-xl bg-[#1A1D21] px-4 text-xs font-semibold text-white hover:bg-[#1446C8]"
                  >
                    Apply
                  </button>
                </div>
                {qaBugsFound.includes("neg-coupon") && (
                  <p className="text-xs font-semibold text-[#15803D]">
                    Caught Bug #1: Negative discount accepted without floor validation.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#1A1D21]">Slow 3G Submit Test (Double-tap quickly):</p>
                <button
                  type="button"
                  onClick={testDoubleClickBug}
                  className="tap-target w-full rounded-xl bg-[#1446C8] text-xs font-semibold text-white hover:bg-[#0F37A3]"
                >
                  Pay &amp; Place Order (Clicks: {clickCount})
                </button>
                {qaBugsFound.includes("double-order") && (
                  <p className="text-xs font-semibold text-[#15803D]">
                    Caught Bug #2: Duplicate order fired because button lacked disabled state.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="fruitful-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase font-bold text-[#EA580C]">
              {track.badgeLabel} · ~{track.estimatedMinutes} Mins
            </p>
            <h2 className="text-2xl font-extrabold text-[#0F172A]">
              {track.title}
            </h2>
            <p className="text-xs text-[#475569]">{track.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="tabular-mono text-xs font-bold text-[#1446C8]">
              {answeredCount}/{track.challenges.length} Selected
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const next = { ...answers };
                  for (const c of track.challenges) delete next[c.id];
                  setAnswers(next);
                  setShowGradeByTrack((p) => ({ ...p, [track.skillSlug]: false }));
                }}
                className="tap-target inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 text-xs font-semibold text-[#1A1D21] hover:border-[#1446C8]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="space-y-5">
          {track.challenges.map((ch) => {
            const pickedId = answers[ch.id];
            const pickedOpt = ch.options.find((o) => o.id === pickedId);

            return (
              <div key={ch.id} className="fruitful-card rounded-2xl p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A]">{ch.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#475569]">{ch.scenario}</p>
                </div>

                <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0B1120] p-4 font-mono text-xs leading-relaxed text-[#F8FAFC] shadow-inner">
                  {ch.artifactCodeOrData}
                </pre>

                <p className="text-sm font-bold text-[#1A1D21]">{ch.question}</p>

                <div className="space-y-2.5">
                  {ch.options.map((opt) => {
                    const isPicked = pickedId === opt.id;
                    let cls = "border-gray-200 bg-[#FFFFFF] hover:border-[#1446C8]";
                    if (resultsVisible) {
                      if (opt.isCorrect) cls = "border-[#15803D] bg-[#F0FDF4]";
                      else if (isPicked && !opt.isCorrect) cls = "border-[#DC2626] bg-[#FEF2F2]";
                    } else if (isPicked) {
                      cls = "border-[#1446C8] bg-[#EFF6FF]";
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => !resultsVisible && handleSelectOption(ch.id, opt.id)}
                        className={`tap-target w-full rounded-xl border p-4 text-left text-xs sm:text-sm transition-colors duration-150 flex items-start gap-3 ${cls}`}
                      >
                        <span className="mt-0.5 shrink-0">
                          {resultsVisible && opt.isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                          ) : resultsVisible && isPicked && !opt.isCorrect ? (
                            <XCircle className="h-4 w-4 text-[#DC2626]" />
                          ) : (
                            <span
                              className={`block h-3.5 w-3.5 rounded-full border mt-0.5 ${
                                isPicked ? "border-[#1446C8] bg-[#1446C8]" : "border-gray-300"
                              }`}
                            />
                          )}
                        </span>
                        <span className="text-[#1A1D21] font-medium">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {resultsVisible && pickedOpt && (
                  <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-4 text-xs leading-relaxed text-[#4B5563]">
                    <strong className="text-[#1A1D21]">
                      {pickedOpt.isCorrect ? "Verified: " : "Correction: "}
                    </strong>
                    {pickedOpt.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Gated Grade Trigger */}
        {!resultsVisible ? (
          <div className="rounded-2xl border border-gray-200 bg-[#FFFFFF] p-6 text-center shadow-sm space-y-3">
            <p className="text-sm text-[#4B5563]">
              {isDone
                ? `All ${track.challenges.length} challenge answers recorded. Click below to reveal your practical score.`
                : `Select an option for all ${track.challenges.length} challenges (${answeredCount}/${track.challenges.length} completed) to calculate your score.`}
            </p>
            <button
              type="button"
              disabled={!isDone}
              onClick={handleCheckScore}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150 disabled:opacity-50"
            >
              {!unlocked && <Lock className="h-4 w-4" />}
              <span>Check My Practical Score &amp; Mistake Breakdown</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#15803D] bg-[#FFFFFF] p-7 text-center shadow-sm space-y-4">
              <p className="font-mono text-xs font-bold uppercase text-[#15803D]">
                Practical Aptitude Badge Recorded
              </p>
              <h3 className="text-3xl font-extrabold text-[#1A1D21]">
                Sandbox Score: {aptitudePct}% ({correctCount}/{track.challenges.length})
              </h3>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <Link
                  href="/tools/skill-tree"
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0F37A3]"
                >
                  Open {track.badgeLabel} Skill Tree <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/results"
                  className="tap-target inline-flex items-center rounded-xl border border-gray-200 bg-[#FAF8F5] px-5 py-3 text-sm font-semibold text-[#1A1D21] hover:border-[#1446C8]"
                >
                  View Spider Graph Dashboard
                </Link>
              </div>
            </div>
            <ClaimBadgeBanner
              trackSlug={track.skillSlug}
              trackTitle={track.title}
              archetype="Practical Builder"
              skillIQ={Math.min(295, Math.max(140, 150 + aptitudePct))}
              percentile={Math.min(97, Math.max(50, aptitudePct))}
              sandboxScore={aptitudePct}
              axes={
                SKILL_MAP[track.skillSlug]?.vector || {
                  analytical: 75,
                  creative: 68,
                  systems: 72,
                  communication: 70,
                  execution: 80,
                  aiAdaptability: 76,
                }
              }
            />
          </div>
        )}
      </div>

      <RecommendedToolsRail currentHref="/tools/sandbox" />
    </div>
  );
}
