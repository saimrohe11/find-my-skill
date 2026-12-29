"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Lock, RotateCcw } from "lucide-react";
import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { evaluateAtomicSkillStack } from "@/lib/skillEngine";
import { SpiderGraph } from "@/components/SpiderGraph";
import { useAccessGate } from "@/context/AccessGateContext";
import { AtomicSkill, AxisVector } from "@/types/skill";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { RollingNumber } from "@/components/motion/RollingNumber";

const CATEGORIES: Array<"All" | AtomicSkill["category"]> = [
  "All",
  "Data & BI",
  "AI & Automation",
  "Coding & Web",
  "Security & Cloud",
  "Growth & Design",
  "Finance & Ops",
];

const MASKED_VECTOR: AxisVector = {
  analytical: 68,
  creative: 56,
  systems: 62,
  communication: 64,
  execution: 70,
  aiAdaptability: 66,
};

function SkillStackerInner() {
  const sp = useSearchParams();
  const reduced = useReducedMotion();
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const initialSkill = sp.get("skill");

  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialSkill && ATOMIC_SKILLS.some((s) => s.id === initialSkill)
      ? [initialSkill, "sql-postgres"]
      : ["excel-power-query", "sql-postgres", "power-bi-dax"]
  );
  const [cat, setCat] = useState<"All" | AtomicSkill["category"]>("All");

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const sim = useMemo(() => evaluateAtomicSkillStack(selectedIds), [selectedIds]);
  const visibleSkills = ATOMIC_SKILLS.filter((s) => cat === "All" || s.category === cat);

  const handleReveal = () => {
    openGateModal({
      sourceTool: "skill-stacker",
      heading: "Reveal Your Salary Jump & Unlocked Roles",
      subheading: `Fill once to uncover the exact INR LPA range for your ${selectedIds.length}-skill stack across India.`,
      ctaLabel: "Reveal My Salary Jump Free",
      contextPayload: {
        spiderScores: sim.vector,
        top3Skills: [sim.topMatchedTrack.title],
      },
      onSuccess: () => {
        recordToolActivity({ toolId: "skill-stacker" });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mango"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Modern engineering and analytics hardware desk"
        eyebrow="Tool 03 · Compensation Simulator"
        titlePre="Atomic Skill Stacker &"
        titleAccent="Salary Multiplier"
        description={`Toggle any combination of ${ATOMIC_SKILLS.length} practical Indian skills ON/OFF freely, then reveal your matched roles and compensation multiplier.`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Skill Stacker" },
        ]}
        stats={[
          { label: "Atomic Skills", value: ATOMIC_SKILLS.length },
          { label: "Toggled", value: selectedIds.length },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left: Atomic Skills Toggle */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => {
                  const active = cat === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCat(c)}
                      className={`relative tap-target rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 ${
                        active
                          ? "border-transparent text-[#9A3412]"
                          : "border-gray-200 bg-[#FFFFFF] text-[#4B5563] hover:border-gray-300"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="stacker-cat-pill"
                          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full border border-[#C2410C] bg-[#FFF7ED] -z-10"
                        />
                      )}
                      {c}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="tap-target inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-[#FFFFFF] px-3 text-xs font-semibold text-[#1A1D21] hover:border-[#1446C8]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear ({selectedIds.length})
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {visibleSkills.map((sk) => {
                const active = selectedIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggle(sk.id)}
                    className={`tap-target rounded-xl border p-3.5 text-left transition-colors duration-150 flex items-start justify-between gap-2 shadow-xs ${
                      active
                        ? "border-[#1446C8] bg-[#EFF6FF]"
                        : "border-gray-200 bg-[#FFFFFF] hover:border-[#1446C8]"
                    }`}
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[#1A1D21] flex items-center gap-1.5">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${
                            active ? "bg-[#1446C8] text-white" : "border border-gray-300"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                        <span>{sk.name}</span>
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-[#6B7280]">
                        {sk.category} · {sk.learningHours}h · Demand {sk.demandScore}/100
                      </p>
                    </div>
                    <span className="tabular-mono text-xs font-bold text-[#15803D] shrink-0">
                      {unlocked ? `+₹${sk.salaryLiftLpa}L` : "+₹█.█L"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Output Panel */}
          <div className="lg:col-span-5 fruitful-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div>
                <span className="font-mono text-[10px] uppercase font-bold text-[#EA580C]">
                  {selectedIds.length} Skills Toggled
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  Compensation Output
                </h2>
              </div>
              <span className="tabular-mono rounded-lg border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#059669]">
                {unlocked ? `${sim.hiringDemandScore}/100 Demand` : "██/100"}
              </span>
            </div>

            {unlocked ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-3.5">
                    <p className="text-[10px] font-mono uppercase text-[#6B7280]">Projected Fresher</p>
                    <p className="tabular-mono mt-1 text-xl font-extrabold text-[#1A1D21]">
                      ₹<RollingNumber value={sim.projectedFresherRange[0]} decimals={1} />–
                      <RollingNumber value={sim.projectedFresherRange[1]} decimals={1} suffix=" LPA" />
                    </p>
                  </div>
                  <div className="rounded-xl border border-orange-200 bg-[#FFF7ED] p-3.5">
                    <p className="text-[10px] font-mono uppercase text-[#B45309] font-bold">2-Yr Horizon</p>
                    <p className="tabular-mono mt-1 text-xl font-extrabold text-[#B45309]">
                      ₹<RollingNumber value={sim.projectedTwoYearRange[0]} decimals={1} />–
                      <RollingNumber value={sim.projectedTwoYearRange[1]} decimals={1} suffix=" LPA" />
                    </p>
                  </div>
                </div>

                <SpiderGraph
                  userVector={sim.vector}
                  targetVector={sim.topMatchedTrack.vector}
                  userLabel="Your Skill Stack"
                  targetLabel={sim.topMatchedTrack.shortTitle}
                  size={300}
                />

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-2">
                    Unlocked Roles (~{sim.totalHours}h study)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {sim.unlockedRoles.length > 0 ? (
                      sim.unlockedRoles.map((role) => (
                        <span key={role} className="rounded-lg border border-gray-200 bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#1A1D21]">
                          {role}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#6B7280]">Toggle at least 1 skill to unlock roles.</span>
                    )}
                  </div>
                </div>

                <Link
                  href={`/skills/${sim.topMatchedTrack.slug}`}
                  className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] py-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
                >
                  <span>Closest Track: {sim.topMatchedTrack.shortTitle}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <div className="space-y-5">
                <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-4 space-y-2 text-center">
                  <p className="tabular-mono text-2xl font-extrabold text-[#1A1D21]">
                    ₹██.█ LPA · ██ Roles Unlocked
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    Your {selectedIds.length} selected skills are ready to evaluate against 2026 Indian salary bands.
                  </p>
                </div>

                <div className="pointer-events-none select-none opacity-65" style={{ filter: "blur(6px)" }} aria-hidden="true">
                  <SpiderGraph userVector={MASKED_VECTOR} targetVector={MASKED_VECTOR} masked={true} size={270} />
                </div>

                <button
                  type="button"
                  onClick={handleReveal}
                  className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150 shadow-sm"
                >
                  <Lock className="h-4 w-4" />
                  <span>Reveal My Salary Jump</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/skill-stacker" />
    </div>
  );
}

export default function SkillStackerPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Loading Skill Stacker...</div>}>
      <SkillStackerInner />
    </Suspense>
  );
}
