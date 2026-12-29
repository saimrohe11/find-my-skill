"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Scale, ShieldCheck } from "lucide-react";
import { SKILL_MAP } from "@/data/skills";
import { SkillSpiderGraph } from "./SkillSpiderGraph";
import { ScrollReveal } from "./motion/ScrollPrimitives";

const SPOTLIGHT_BATTLES = [
  {
    id: "ds-vs-cyber",
    label: "Data Science vs Cyber Security",
    slugA: "data-science-ai",
    slugB: "cyber-security",
  },
  {
    id: "py-vs-java",
    label: "Python Full Stack vs Java Full Stack",
    slugA: "python-full-stack",
    slugB: "java-full-stack",
  },
  {
    id: "mkt-vs-ba",
    label: "Digital Marketing vs Business Analytics",
    slugA: "digital-marketing",
    slugB: "business-data-analytics",
  },
  {
    id: "cloud-vs-qa",
    label: "Cloud & DevOps vs QA Automation",
    slugA: "cloud-devops",
    slugB: "software-testing-qa",
  },
] as const;

export function HomeCompareSpotlight() {
  const reduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<(typeof SPOTLIGHT_BATTLES)[number]["id"]>("ds-vs-cyber");
  const battle = SPOTLIGHT_BATTLES.find((b) => b.id === selectedId) ?? SPOTLIGHT_BATTLES[0];
  const trackA = SKILL_MAP[battle.slugA];
  const trackB = SKILL_MAP[battle.slugB];

  if (!trackA || !trackB) return null;

  return (
    <section className="fms-paper-texture py-20 px-4 sm:px-6 lg:px-8 border-y border-slate-200/80">
      <div className="mx-auto max-w-7xl space-y-8">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                <Scale className="h-3.5 w-3.5" /> Interactive Skill Battle
              </span>
              <h2 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                Can&rsquo;t Decide Between Two Skills?{" "}
                <span className="text-[#C2410C]">Compare Side-by-Side.</span>
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#475569]">
                Pick a classic Indian student dilemma below to preview real 2026–27 fresher salaries, coding difficulty, AI safety &amp; DNA shape instantly.
              </p>
            </div>
            <Link
              href={`/tools/compare?a=${trackA.slug}&b=${trackB.slug}`}
              className="btn-cobalt-sheen tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors shadow-sm"
            >
              <span>Compare Full Breakdown →</span>
            </Link>
          </div>
        </ScrollReveal>

        {/* 4 Battle Pills with Gliding layoutId Pill */}
        <div className="flex flex-wrap gap-2.5">
          {SPOTLIGHT_BATTLES.map((b) => {
            const active = b.id === battle.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedId(b.id)}
                className={`relative tap-target rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors duration-150 ${
                  active
                    ? "border-transparent text-[#C2410C]"
                    : "border-slate-200 bg-white text-[#334155] hover:border-[#1446C8]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-battle-pill"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full border border-[#EA580C] bg-[#FFF4ED] shadow-xs -z-10"
                  />
                )}
                {b.label}
              </button>
            );
          })}
        </div>

        {/* Visual Split Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { track: trackA, tag: "Track A", tagCls: "bg-[#FFF4ED] text-[#C2410C] border-orange-200" },
              { track: trackB, tag: "Track B", tagCls: "bg-[#F5F3FF] text-[#7C3AED] border-violet-200" },
            ].map(({ track, tag, tagCls }) => (
              <div key={track.slug} className="fruitful-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${tagCls}`}>
                    {tag}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#059669]">
                    <ShieldCheck className="h-3.5 w-3.5" /> {track.aiSafetyScore}% AI-Safe
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-[#0F172A]">{track.shortTitle}</h3>
                  <p className="mt-1 text-xs text-[#475569] line-clamp-2">{track.tagline}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3">
                    <span className="block font-mono text-[10px] text-slate-500">Fresher LPA</span>
                    <span className="tabular-mono font-extrabold text-[#0F172A]">
                      ₹{track.salaryLpa.fresher[0]}–{track.salaryLpa.fresher[1]}L
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3">
                    <span className="block font-mono text-[10px] text-slate-500">Time to Job</span>
                    <span className="tabular-mono font-extrabold text-[#0F172A]">
                      {track.timeToFirstJobMonths[0]}–{track.timeToFirstJobMonths[1]} mos
                    </span>
                  </div>
                  <div className="col-span-2 rounded-xl border border-slate-200 bg-[#FAF8F4] p-3">
                    <span className="block font-mono text-[10px] text-slate-500">Coding Needed</span>
                    <span className="font-bold text-[#1446C8]">{track.codingLabel}</span>
                  </div>
                </div>
              </div>
            ))}

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-[#EFF6FF] p-4">
              <p className="text-xs sm:text-sm font-medium text-[#1E3A8A]">
                See 12 side-by-side hiring metrics, 5-year salary race &amp; overlay your own Skill DNA against both.
              </p>
              <Link
                href={`/tools/compare?a=${trackA.slug}&b=${trackB.slug}`}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1446C8] hover:underline shrink-0"
              >
                Open Full Comparator <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-5 text-white shadow-xl">
            <p className="text-center font-mono text-[10px] uppercase tracking-wider text-slate-300 mb-1">
              Dual Skill Shape Preview
            </p>
            <SkillSpiderGraph
              targetVector={trackA.vector}
              secondaryVector={trackB.vector}
              targetLabel={trackA.shortTitle}
              secondaryLabel={trackB.shortTitle}
              size={300}
              variant="dark-stage"
              hideInspector
            />
          </div>
        </div>
      </div>
    </section>
  );
}
