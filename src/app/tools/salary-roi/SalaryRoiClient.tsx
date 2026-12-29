"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock, Users } from "lucide-react";
import { CITY_TIERS, SKILL_TRACKS } from "@/data/skills";
import { useAccessGate } from "@/context/AccessGateContext";
import { CityTierKey } from "@/types/skill";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { TermHelp } from "@/components/TermHelp";
import { ParentConvincerModal } from "@/components/ParentConvincerModal";

export default function SalaryRoiPage() {
  const { unlocked, pass, openGateModal, recordToolActivity } = useAccessGate();
  const [cityKey, setCityKey] = useState<CityTierKey>("mumbai-mmr");
  const [expYears, setExpYears] = useState<0 | 2 | 5>(0);
  const [trackSlug, setTrackSlug] = useState("data-science-ai");
  const [tradFeeLakh, setTradFeeLakh] = useState(10);
  const [parentOpen, setParentOpen] = useState(false);

  const city = CITY_TIERS.find((c) => c.key === cityKey) ?? CITY_TIERS[0];
  const track = SKILL_TRACKS.find((s) => s.slug === trackSlug) ?? SKILL_TRACKS[0];
  const mult = track.cityMultipliers[cityKey] ?? 1;

  const yr0 = Number((((track.salaryLpa.fresher[0] + track.salaryLpa.fresher[1]) / 2) * mult).toFixed(1));
  const yr2 = Number((((track.salaryLpa.twoYear[0] + track.salaryLpa.twoYear[1]) / 2) * mult).toFixed(1));
  const yr5 = Number((((track.salaryLpa.fiveYear[0] + track.salaryLpa.fiveYear[1]) / 2) * mult).toFixed(1));
  const selectedSalary = expYears === 0 ? yr0 : expYears === 2 ? yr2 : yr5;

  const skillAvgCost = Math.round((track.typicalTrackCostInr[0] + track.typicalTrackCostInr[1]) / 2);
  const skillPaybackMos = Math.max(1, Math.ceil(skillAvgCost / ((yr0 * 100000) / 12)));
  const tradPaybackMos = Math.ceil((tradFeeLakh * 100000 + yr0 * 100000 * 1.5) / ((yr2 * 100000) / 12));

  const handleCalculate = () => {
    openGateModal({
      sourceTool: "salary-roi",
      heading: `Unlock ${city.shortLabel} Salary & Payback ROI`,
      subheading: `Fill once to inspect exact Year 0, Year 2, Year 5 LPA figures and payback vs. a ₹${tradFeeLakh}L degree.`,
      ctaLabel: "Calculate My ROI Free",
      contextPayload: { top3Skills: [track.title] },
      onSuccess: () => {
        recordToolActivity({ toolId: "salary-roi" });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mint"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Modern workstation studio backdrop"
        eyebrow="Tool 09 · India Payback & Cost"
        titlePre="India Salary, Cost &"
        titleAccent="ROI Simulator"
        description="Configure your target skill track, Indian metro tier, and alternative degree fee to compare net payback periods."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Salary & ROI" },
        ]}
        stats={[
          { label: "City Tiers", value: CITY_TIERS.length },
          { label: "Horizon", raw: "0 → 5 Yrs" },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 fruitful-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            <div>
              <label htmlFor="sal-track" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                1. Skill Track
              </label>
              <select
                id="sal-track"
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
              <span className="block text-xs font-bold text-[#1A1D21] mb-1.5">2. City Tier</span>
              <div className="space-y-1.5">
                {CITY_TIERS.map((ct) => (
                  <button
                    key={ct.key}
                    type="button"
                    onClick={() => setCityKey(ct.key)}
                    className={`tap-target w-full flex justify-between items-center rounded-xl border px-3.5 text-xs font-semibold transition-colors duration-150 ${
                      cityKey === ct.key
                        ? "border-[#1446C8] bg-[#1446C8] text-white"
                        : "border-gray-200 bg-[#FFFFFF] text-[#1A1D21] hover:border-[#1446C8]"
                    }`}
                  >
                    <span>{ct.label}</span>
                    <span className="tabular-mono text-[11px] opacity-80">~₹{(ct.livingCostMonthlyInr / 1000).toFixed(1)}K/mo</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1A1D21] mb-1.5">3. Highlight Stage</span>
              <div className="grid grid-cols-3 gap-2">
                {([0, 2, 5] as const).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setExpYears(y)}
                    className={`tap-target rounded-xl border text-xs font-semibold ${
                      expYears === y ? "bg-[#C2410C] border-[#C2410C] text-white" : "border-gray-200 bg-[#FFFFFF] text-[#1A1D21]"
                    }`}
                  >
                    {y === 0 ? "Fresher" : `${y} Years`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-bold text-[#1A1D21]">4. Traditional Degree Fee</span>
                <span className="tabular-mono font-bold text-[#B45309]">₹{tradFeeLakh} Lakhs</span>
              </div>
              <input
                type="range"
                min={4}
                max={20}
                value={tradFeeLakh}
                onChange={(e) => setTradFeeLakh(Number(e.target.value))}
                className="w-full accent-[#1446C8]"
              />
            </div>
          </div>

          <div className="lg:col-span-7 fruitful-card rounded-2xl p-6 sm:p-8 space-y-6">
            {unlocked ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase font-bold text-[#B45309]">
                      {city.shortLabel} · Year {expYears} Estimate
                    </p>
                    <h2 className="text-2xl font-extrabold text-[#1A1D21]">
                      {track.title}
                    </h2>
                  </div>
                  <span className="tabular-mono rounded-xl border border-emerald-200 bg-[#F0FDF4] px-3.5 py-2 text-lg font-extrabold text-[#15803D]">
                    ₹{selectedSalary} <TermHelp term="LPA" compact /> Avg
                  </span>
                </div>

                <div className="space-y-4">
                  {[
                    { label: "Year 0–1 (Fresher)", val: yr0, cls: "bg-[#1446C8]" },
                    { label: "Year 2–3 (Mid-Level)", val: yr2, cls: "bg-[#1E293B]" },
                    { label: "Year 5 (Senior Peak)", val: yr5, cls: "bg-[#EA580C]" },
                  ].map((b) => (
                    <div key={b.label}>
                      <div className="flex justify-between text-xs mb-1 font-semibold">
                        <span className="text-[#4B5563]">{b.label}</span>
                        <span className="tabular-mono font-bold text-[#1A1D21]">₹{b.val} LPA</span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-[#FAF8F5] border border-gray-100 overflow-hidden">
                        <div className={`h-full ${b.cls}`} style={{ width: `${Math.min(100, Math.round((b.val / Math.max(yr5, 35)) * 100))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-gray-200 pt-5">
                  <div className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-4">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#15803D]">6-Month Skill Track</p>
                    <p className="tabular-mono mt-1 text-2xl font-extrabold text-[#1A1D21]">
                      ₹{(skillAvgCost / 1000).toFixed(0)}K Avg Cost
                    </p>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      Payback: <strong className="tabular-mono text-[#15803D]">~{skillPaybackMos} mos</strong>
                    </p>
                  </div>
                  <div className="rounded-xl border border-orange-200 bg-[#FFF7ED] p-4">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#B45309]">
                      ₹{tradFeeLakh}L 2-Yr Degree
                    </p>
                    <p className="tabular-mono mt-1 text-2xl font-extrabold text-[#1A1D21]">+18 Mos Delay</p>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      Payback: <strong className="tabular-mono text-[#B45309]">~{tradPaybackMos} mos</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setParentOpen(true)}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-5 text-xs font-bold text-white"
                  >
                    <Users className="h-4 w-4" /> Share With Parents (English / हिंदी / मराठी)
                  </button>
                  <Link href="/tools/planner" className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-5 text-xs font-semibold text-white hover:bg-[#0F37A3]">
                    Plan Daily Schedule &amp; Savings
                  </Link>
                  <Link href={`/skills/${track.slug}`} className="tap-target inline-flex items-center rounded-xl border border-gray-200 bg-[#FAF8F5] px-5 text-xs font-semibold text-[#1A1D21] hover:border-[#1446C8]">
                    Full Skill Roadmap →
                  </Link>
                </div>
              </>
            ) : (
              <div className="py-10 text-center space-y-5">
                <span className="font-mono text-xs uppercase font-bold text-[#B45309]">{city.shortLabel} · {track.shortTitle}</span>
                <h2 className="text-3xl font-extrabold text-[#1A1D21]">
                  ROI Comparison Configured
                </h2>
                <p className="mx-auto max-w-md text-sm text-[#4B5563]">
                  Click below to calculate city-adjusted LPA trajectories and break-even payback vs. a ₹{tradFeeLakh}L degree.
                </p>
                <div className="tabular-mono text-2xl font-extrabold text-[#1A1D21]">
                  Avg Pay: ₹██.█ LPA · Payback: █ mos
                </div>
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
                >
                  <Lock className="h-4 w-4" />
                  <span>Calculate My ROI</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/salary-roi" />

      <ParentConvincerModal
        open={parentOpen}
        onClose={() => setParentOpen(false)}
        studentName={pass?.fullName || "Candidate"}
        qualification={pass?.currentStatus || "Graduate / Fresher"}
        city={city.shortLabel}
        track={track}
      />
    </div>
  );
}
