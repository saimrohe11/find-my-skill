"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { SpiderGraph } from "./SpiderGraph";
import { SKILL_TRACKS } from "@/data/skills";
import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { evaluateAtomicSkillStack } from "@/lib/skillEngine";
import { AxisVector } from "@/types/skill";
import { RollingNumber } from "./motion/RollingNumber";
import { AnimatedCounter, StickyScrollShowcase, StickyShowcaseStep } from "./motion/ScrollPrimitives";

const EXAMPLE_BENCHMARK_PROFILE: AxisVector = {
  analytical: 74,
  creative: 62,
  systems: 58,
  communication: 76,
  execution: 66,
  aiAdaptability: 78,
};

const STAGE_TRACKS = SKILL_TRACKS.filter((s) =>
  ["data-science-ai", "cyber-security", "python-full-stack", "digital-marketing", "cloud-devops"].includes(s.slug)
);

const PREVIEW_STACK_SKILLS = ATOMIC_SKILLS.filter((s) =>
  ["excel-power-query", "sql-postgres", "power-bi-dax", "python-pandas", "rag-vector-dbs"].includes(s.id)
);

const STEPS: StickyShowcaseStep[] = [
  {
    id: "dna",
    badge: "STAGE 01 · SPIDER DIAGNOSTIC",
    titlePre: "Your Skill DNA.",
    titleAccent: "Mapped in 3 minutes.",
    summary: "Visualize your exact gap across 6 real job-market axes instead of vague personality labels.",
    bullets: [
      "6-axis interactive Spider Graph against live target role benchmarks",
      "Growth & salary projection across Today, Month 3 & Month 6",
      "100% free forever — zero ₹15,000 assessment paywalls",
    ],
    cta: (
      <Link
        href="/test"
        className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
      >
        Take 3-Min Skill Scan ↗
      </Link>
    ),
  },
  {
    id: "roi",
    badge: "STAGE 02 · COST VS TIME ROI",
    titlePre: "Focused skills.",
    titleAccent: "70% faster & cheaper.",
    summary: "Compare textbook master's degrees against deployed portfolio proof anchored in Mumbai & Bengaluru hiring bands.",
    bullets: [
      "Learn job-tested tools and ship apps, not 2 years of outdated theory",
      "₹3L–₹12L saved vs debt-heavy traditional master’s degrees",
      "Start earning real Indian salaries in 6 months instead of waiting 24",
    ],
    cta: (
      <Link
        href="/tools/salary-roi"
        className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
      >
        Calculate My Skill ROI →
      </Link>
    ),
  },
  {
    id: "multiplier",
    badge: "STAGE 03 · LIVE SKILL MULTIPLIER",
    titlePre: "Stack high-leverage skills.",
    titleAccent: "Watch LPA rise.",
    summary: "Toggle atomic skills like SQL, Power BI, Python & GenAI RAG live to see compensation bands multiply.",
    bullets: [
      "See how stacking SQL + BI immediately beats plain B.Com/BA baseline pay",
      "Compare realistic fresher to 5-year salary ceilings across India",
      "Switch cleanly into our full 84-skill interactive Skill Stacker",
    ],
    cta: (
      <Link
        href="/tools/skill-stacker"
        className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
      >
        Launch Full Skill Stacker →
      </Link>
    ),
  },
];

export function HomeScrollShowcase() {
  const [activeStage, setActiveStage] = useState(0);
  const [selectedSlug, setSelectedSlug] = useState(STAGE_TRACKS[0]?.slug || "data-science-ai");
  const [selectedStackIds, setSelectedStackIds] = useState<string[]>([
    "excel-power-query",
    "sql-postgres",
    "power-bi-dax",
  ]);

  const activeTrack = STAGE_TRACKS.find((t) => t.slug === selectedSlug) || STAGE_TRACKS[0];
  const sim = evaluateAtomicSkillStack(selectedStackIds);

  const benchmarkMatch = Math.round(
    100 -
      (Math.abs(EXAMPLE_BENCHMARK_PROFILE.analytical - activeTrack.vector.analytical) +
        Math.abs(EXAMPLE_BENCHMARK_PROFILE.systems - activeTrack.vector.systems) +
        Math.abs(EXAMPLE_BENCHMARK_PROFILE.execution - activeTrack.vector.execution)) /
        6
  );

  const toggleSkill = (id: string) => {
    setSelectedStackIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const visualStage = (
    <>
      {activeStage === 0 && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 sm:p-8 text-white shadow-2xl border border-slate-800 space-y-5">
          <div className="absolute top-0 inset-x-0 h-[2px] siri-gradient-bg" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FB923C]">
                Interactive Benchmark Preview
              </span>
              <h3 className="text-xl font-bold text-white mt-0.5">
                Benchmark Profile vs. {activeTrack.shortTitle}
              </h3>
            </div>
            <div className="rounded-xl border border-cyan-400/25 bg-white/10 px-3.5 py-2 text-right">
              <span className="block font-mono text-[10px] uppercase text-slate-300">Track Fit</span>
              <AnimatedCounter value={benchmarkMatch} suffix="%" className="text-lg font-extrabold text-[#22D3EE]" />
            </div>
          </div>

          <SpiderGraph
            userVector={EXAMPLE_BENCHMARK_PROFILE}
            targetVector={activeTrack.vector}
            userLabel="Graduate Profile Benchmark"
            targetLabel={activeTrack.shortTitle}
            size={310}
            variant="dark-stage"
          />

          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap gap-2">
              {STAGE_TRACKS.map((tr) => (
                <button
                  key={tr.slug}
                  type="button"
                  onClick={() => setSelectedSlug(tr.slug)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedSlug === tr.slug
                      ? "bg-[#FB923C] text-[#0B1120]"
                      : "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {tr.shortTitle}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300 pt-1">
              <span>
                Fresher LPA:{" "}
                <strong className="tabular-mono text-white">
                  ₹{activeTrack.salaryLpa.fresher[0]}–{activeTrack.salaryLpa.fresher[1]}L
                </strong>{" "}
                · AI Safe:{" "}
                <strong className="tabular-mono text-[#34D399]">{activeTrack.aiSafetyScore}%</strong>
              </span>
              <Link href="/test" className="font-bold text-[#FB923C] hover:underline inline-flex items-center gap-1">
                Get my real graph <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeStage === 1 && (
        <div
          className="relative rounded-2xl p-6 sm:p-8 text-white shadow-2xl overflow-hidden border border-orange-500/20"
          style={{
            background: "linear-gradient(135deg, #431407 0%, #7C2D12 45%, #161430 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FB923C]">
                Cost &amp; Time Breakdown (India 2026–27)
              </span>
              <h3 className="text-xl font-bold text-white mt-0.5">
                2-Yr Traditional Master&rsquo;s vs. 6-Mo Skill Stack
              </h3>
            </div>
            <span className="rounded-full bg-[#10B981]/20 border border-[#10B981]/40 px-3 py-1 font-mono text-xs font-bold text-[#6EE7B7]">
              Save ₹4.8L+
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
            <div className="md:col-span-7 flex justify-center">
              <svg
                viewBox="0 0 380 280"
                className="w-full max-w-[360px]"
                role="img"
                aria-label="3D Isometric comparison bar chart comparing 2-Year Master's degree cost against 6-Month Skill Stack"
              >
                <polygon points="30,235 190,185 350,235 190,275" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" />

                <motion.g
                  initial={{ y: 24, opacity: 0.4 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <polygon points="65,220 115,202 165,220 115,238" fill="#64748B" />
                  <polygon points="65,220 115,238 115,190 65,172" fill="#475569" />
                  <polygon points="115,238 165,220 165,172 115,190" fill="#334155" />

                  <polygon points="65,172 115,190 115,152 65,134" fill="#B45309" />
                  <polygon points="115,190 165,172 165,134 115,152" fill="#92400E" />

                  <polygon points="65,134 115,152 115,114 65,96" fill="#EA580C" />
                  <polygon points="115,152 165,134 165,96 115,114" fill="#C2410C" />

                  <polygon points="65,96 115,78 165,96 115,114" fill="#FBBF24" />
                  <polygon points="65,96 115,114 115,62 65,44" fill="#FB923C" />
                  <polygon points="115,114 165,96 165,44 115,62" fill="#EA580C" />
                  <polygon points="65,44 115,26 165,44 115,62" fill="#FDE68A" />
                </motion.g>

                <motion.g
                  initial={{ y: 18, opacity: 0.4 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                >
                  <polygon points="215,225 265,207 315,225 265,243" fill="#1D4ED8" />
                  <polygon points="215,225 265,243 265,175 215,157" fill="#2563EB" />
                  <polygon points="265,243 315,225 315,157 265,175" fill="#1E40AF" />
                  <polygon points="215,157 265,139 315,157 265,175" fill="#38BDF8" />
                </motion.g>

                <text x="115" y="16" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="700">
                  ₹6,00,000+ · 24 Mos
                </text>
                <text x="265" y="128" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700">
                  ~₹35K–90K · 6 Mos
                </text>
              </svg>
            </div>

            <div className="md:col-span-5 space-y-3 text-xs">
              <div className="rounded-xl border border-amber-400/30 bg-black/25 p-3.5">
                <p className="font-mono text-[10px] uppercase text-[#FCD34D]">Traditional 2-Yr Master&rsquo;s</p>
                <p className="tabular-mono text-base font-bold text-white mt-0.5">₹4L – ₹12L Fee + 24 Mos</p>
                <p className="text-slate-300 mt-1">Heavy theory syllabus, delayed income, generic resume projects.</p>
              </div>
              <div className="rounded-xl border border-blue-400/40 bg-[#1446C8]/40 p-3.5">
                <p className="font-mono text-[10px] uppercase text-[#93C5FD]">6-Month Skill Stack</p>
                <p className="tabular-mono text-base font-bold text-white mt-0.5">Start Earning in 4–6 Mos</p>
                <p className="text-slate-200 mt-1">3 deployed apps/dashboards + SQL &amp; ATS proof recruiters screen for.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeStage === 2 && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 sm:p-8 text-white shadow-2xl border border-slate-800 space-y-5">
          <div className="absolute top-0 inset-x-0 h-[2px] siri-gradient-bg" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#34D399]">
                Interactive Skill-to-Salary Preview
              </span>
              <h3 className="text-xl font-bold text-white mt-0.5">
                Toggle Skills to Preview Fresher Indian LPA
              </h3>
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-right">
              <span className="block font-mono text-[10px] uppercase text-emerald-200">Projected Entry</span>
              <span className="tabular-mono text-lg font-extrabold text-[#34D399]">
                ₹<RollingNumber value={sim.projectedFresherRange[0]} decimals={1} />–
                <RollingNumber value={sim.projectedFresherRange[1]} decimals={1} suffix="L" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PREVIEW_STACK_SKILLS.map((sk) => {
              const active = selectedStackIds.includes(sk.id);
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => toggleSkill(sk.id)}
                  className={`tap-target rounded-xl border p-3 text-left transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? "border-[#22D3EE] bg-cyan-400/15 text-white"
                      : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${
                        active ? "bg-[#22D3EE] text-[#0B1120]" : "border border-white/30"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate text-xs font-bold">{sk.name}</span>
                  </div>
                  <span className="tabular-mono text-[11px] font-bold text-[#34D399] shrink-0">
                    +₹{sk.salaryLiftLpa}L
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/15 bg-white/5 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <p className="text-slate-300">
                Closest Role Match: <strong className="text-white">{sim.topMatchedTrack.title}</strong>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Study Effort: ~{sim.totalHours} hrs · 2-Yr Band: ₹{sim.projectedTwoYearRange[0]}–{sim.projectedTwoYearRange[1]}L
              </p>
            </div>
            <Link
              href="/tools/skill-stacker"
              className="inline-flex items-center gap-1 font-bold text-[#FB923C] hover:underline"
            >
              Try all 84 skills <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </>
  );

  return (
    <section className="fms-paper-texture py-20 px-4 sm:px-6 lg:px-8 border-y border-slate-200/70">
      <div className="mx-auto max-w-7xl">
        <StickyScrollShowcase
          steps={STEPS}
          activeIndex={activeStage}
          onSelectStep={setActiveStage}
          visual={visualStage}
          stageLabel="Interactive 3-Stage Preview"
        />
      </div>
    </section>
  );
}
