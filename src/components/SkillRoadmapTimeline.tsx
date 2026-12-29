"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CITY_TIERS } from "@/data/skills";
import { CityTierKey, SkillTrackProfile } from "@/types/skill";
import { StickyScrollShowcase, StickyShowcaseStep } from "./motion/ScrollPrimitives";

export function SkillRoadmapTimeline({ track }: { track: SkillTrackProfile }) {
  const [activeMonthIdx, setActiveMonthIdx] = useState(0);
  const [selectedCity, setSelectedCity] = useState<CityTierKey>("mumbai-mmr");

  const activeStep = track.sixMonthRoadmap[activeMonthIdx] ?? track.sixMonthRoadmap[0];
  const cityMeta = CITY_TIERS.find((c) => c.key === selectedCity) ?? CITY_TIERS[0];
  const mult = track.cityMultipliers[selectedCity] ?? 1;

  const steps: StickyShowcaseStep[] = track.sixMonthRoadmap.map((rm) => ({
    id: `m-${rm.month}`,
    badge: `MONTH 0${rm.month} · CORE MILESTONE`,
    titlePre: rm.focus,
    summary: rm.milestone,
    bullets: rm.tools.slice(0, 3).map((t) => `Master & build cleanly with ${t}`),
  }));

  const s0 = Number((((track.salaryLpa.fresher[0] + track.salaryLpa.fresher[1]) / 2) * mult).toFixed(1));
  const s2 = Number((((track.salaryLpa.twoYear[0] + track.salaryLpa.twoYear[1]) / 2) * mult).toFixed(1));
  const s5 = Number((((track.salaryLpa.fiveYear[0] + track.salaryLpa.fiveYear[1]) / 2) * mult).toFixed(1));
  const maxLpa = Math.max(s5, 32);

  return (
    <div className="space-y-10">
      <StickyScrollShowcase
        steps={steps}
        activeIndex={activeMonthIdx}
        onSelectStep={setActiveMonthIdx}
        stageLabel={`Month 0${activeStep?.month ?? 1} Deliverable & Stack`}
        visual={
          activeStep ? (
            <div className="fruitful-card rounded-2xl p-6 sm:p-7 space-y-5">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                  Month {activeStep.month} Focus
                </span>
                <h3 className="mt-1 text-2xl font-extrabold text-[#0F172A]">{activeStep.focus}</h3>
                <p className="mt-2 text-sm text-[#475569] leading-relaxed">{activeStep.milestone}</p>
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Core Tools in Month {activeStep.month}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeStep.tools.map((t) => (
                    <span
                      key={t}
                      className="rounded-lg border border-slate-200 bg-[#FAF8F4] px-2.5 py-1 font-mono text-xs font-semibold text-[#0F172A]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-4">
                <p className="font-mono text-[10px] font-bold uppercase text-[#059669]">
                  Hands-On Portfolio Build
                </p>
                <p className="mt-1 text-sm font-bold text-[#0F172A]">{activeStep.projectIdea}</p>
              </div>
            </div>
          ) : null
        }
      />

      {/* City-Specific Animated Salary Trajectory Bars */}
      <div className="fruitful-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1446C8]">
              Location-Adjusted Compensation
            </p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              Indian Salary Trajectory ({cityMeta.shortLabel})
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CITY_TIERS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setSelectedCity(c.key)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedCity === c.key
                    ? "border-[#1446C8] bg-[#1446C8] text-white"
                    : "border-slate-200 bg-[#FAF8F4] text-slate-600 hover:border-[#1446C8]"
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { label: "Year 0 (Fresher)", avg: s0, range: `₹${(track.salaryLpa.fresher[0] * mult).toFixed(1)}–${(track.salaryLpa.fresher[1] * mult).toFixed(1)} LPA`, bar: "bg-[#1446C8]" },
            { label: "Year 2–3 (Practitioner)", avg: s2, range: `₹${(track.salaryLpa.twoYear[0] * mult).toFixed(1)}–${(track.salaryLpa.twoYear[1] * mult).toFixed(1)} LPA`, bar: "bg-[#0F172A]" },
            { label: "Year 5 (Senior)", avg: s5, range: `₹${(track.salaryLpa.fiveYear[0] * mult).toFixed(1)}–${(track.salaryLpa.fiveYear[1] * mult).toFixed(1)} LPA`, bar: "bg-[#EA580C]" },
          ].map((b) => (
            <div key={b.label} className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-500">{b.label}</p>
              <p className="tabular-mono text-xl font-extrabold text-[#0F172A]">{b.range}</p>
              <div className="h-2.5 w-full rounded-full bg-white border border-slate-200 overflow-hidden">
                <div
                  className={`h-full ${b.bar} transition-[width] duration-300`}
                  style={{ width: `${Math.min(100, Math.round((b.avg / maxLpa) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <p className="text-xs text-[#475569]">
            Want to compare {track.shortTitle} directly against another track in {cityMeta.shortLabel}?
          </p>
          <Link
            href={`/tools/compare?a=${track.slug}&b=${track.slug === "data-science-ai" ? "cyber-security" : "data-science-ai"}`}
            className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Compare {track.shortTitle} Side-by-Side →
          </Link>
        </div>
      </div>
    </div>
  );
}
