"use client";

import React, { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { useAccessGate } from "@/context/AccessGateContext";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";

export default function PlannerPage() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [trackSlug, setTrackSlug] = useState("data-science-ai");
  const [hoursPerDay, setHoursPerDay] = useState<1 | 2 | 3 | 4>(2);
  const [tradBudget, setTradBudget] = useState(800000);

  const track = SKILL_TRACKS.find((s) => s.slug === trackSlug) ?? SKILL_TRACKS[0];
  const baseHoursNeeded = Math.round(((track.timeToFirstJobMonths[0] + track.timeToFirstJobMonths[1]) / 2) * 55);
  const daysNeeded = Math.ceil(baseHoursNeeded / hoursPerDay);
  const monthsNeeded = Number((daysNeeded / 30).toFixed(1));

  const targetDateStr = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + daysNeeded);
    return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }, [daysNeeded]);

  const avgSkillCost = Math.round((track.typicalTrackCostInr[0] + track.typicalTrackCostInr[1]) / 2);
  const savings = Math.max(0, tradBudget - avgSkillCost);

  const handleBuildSchedule = () => {
    openGateModal({
      sourceTool: "study-planner",
      heading: "Build Your Weekly Schedule & Savings Sheet",
      subheading: `Fill once to compute your target job-ready date for ${track.title} at ${hoursPerDay} hrs/day.`,
      ctaLabel: "Build My Schedule Free",
      contextPayload: { top3Skills: [track.title] },
      onSuccess: () => {
        recordToolActivity({ toolId: "study-planner" });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mint"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Focused dark workspace backdrop"
        eyebrow="Tool 12 · Execution Pace"
        titlePre="Study Pace Planner &"
        titleAccent="Savings Ledger"
        description="Set your daily focused study hours and alternative diploma budget to build a realistic execution timeline."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Study Pace Planner" },
        ]}
        stats={[
          { label: "Weekly Commitment", raw: `${hoursPerDay * 7} hrs/wk` },
          { label: "Target Window", raw: `~${monthsNeeded} mos` },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-6 fruitful-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            <div>
              <label htmlFor="pl-track" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                1. Target Skill Track
              </label>
              <select
                id="pl-track"
                value={trackSlug}
                onChange={(e) => setTrackSlug(e.target.value)}
                className="tap-target w-full rounded-xl border border-gray-200 bg-[#FFFFFF] px-3 text-sm font-semibold text-[#1A1D21]"
              >
                {SKILL_TRACKS.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1A1D21] mb-1.5">2. Daily Focused Hours</span>
              <div className="grid grid-cols-4 gap-2">
                {([1, 2, 3, 4] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHoursPerDay(h)}
                    className={`tap-target rounded-xl border text-xs font-semibold ${
                      hoursPerDay === h
                        ? "bg-[#1446C8] border-[#1446C8] text-white"
                        : "border-gray-200 bg-[#FFFFFF] text-[#1A1D21]"
                    }`}
                  >
                    {h}h / day
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-bold text-[#1A1D21]">3. Alternative Traditional Fee</span>
                <span className="tabular-mono font-bold text-[#B45309]">₹{(tradBudget / 100000).toFixed(1)}L</span>
              </div>
              <input
                type="range"
                min={200000}
                max={2000000}
                step={50000}
                value={tradBudget}
                onChange={(e) => setTradBudget(Number(e.target.value))}
                className="w-full accent-[#1446C8]"
              />
            </div>

            {!unlocked && (
              <button
                type="button"
                onClick={handleBuildSchedule}
                className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
              >
                <Lock className="h-4 w-4" />
                <span>Build My Schedule</span>
              </button>
            )}
          </div>

          <div className="lg:col-span-6 fruitful-card rounded-2xl p-6 sm:p-8 space-y-5">
            {unlocked ? (
              <>
                <div className="border-b border-gray-200 pb-4">
                  <p className="font-mono text-xs uppercase text-[#15803D] font-bold">Target Schedule Computed</p>
                  <h2 className="mt-1 text-2xl font-extrabold text-[#1A1D21]">
                    {track.title} ({hoursPerDay * 7} hrs / week)
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-4">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#6B7280]">Job-Ready Date</p>
                    <p className="tabular-mono mt-1 text-xl font-extrabold text-[#1A1D21]">{targetDateStr}</p>
                    <p className="mt-1 font-mono text-[11px] text-[#4B5563]">
                      ~{monthsNeeded} months ({baseHoursNeeded}h)
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-4">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#15803D]">Estimated Savings</p>
                    <p className="tabular-mono mt-1 text-xl font-extrabold text-[#15803D]">₹{(savings / 100000).toFixed(2)}L</p>
                    <p className="mt-1 font-mono text-[11px] text-[#4B5563]">vs ₹{(tradBudget / 100000).toFixed(1)}L fee</p>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-4 text-xs leading-relaxed text-[#4B5563]">
                  Pace breakdown: Commit <strong>{hoursPerDay} hrs daily</strong> ({hoursPerDay * 7} hrs weekly) across Month 1–{Math.ceil(monthsNeeded)} milestones, alternating theory with deployed capstone commits.
                </div>
              </>
            ) : (
              <div className="py-10 text-center space-y-4">
                <h2 className="text-3xl font-extrabold text-[#1A1D21]">
                  Target Date &amp; Tuition Savings Ready
                </h2>
                <p className="text-sm text-[#4B5563]">
                  Job-Ready Date: <strong className="tabular-mono">██ ███ 2027</strong> · Savings: <strong className="tabular-mono">₹█.██L</strong>
                </p>
                <button
                  type="button"
                  onClick={handleBuildSchedule}
                  className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0F37A3]"
                >
                  <Lock className="h-4 w-4" />
                  <span>Build My Schedule</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/planner" />
    </div>
  );
}
