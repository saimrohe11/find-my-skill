"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { findAdjacentTracks } from "@/lib/skillEngine";
import { useAccessGate } from "@/context/AccessGateContext";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollPrimitives";

export default function AdjacentSkillsPage() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [ownedIds, setOwnedIds] = useState<string[]>(["excel-power-query", "sql-postgres"]);

  const toggle = (id: string) => {
    setOwnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const matches = useMemo(() => findAdjacentTracks(ownedIds).slice(0, 8), [ownedIds]);

  const handleReveal = () => {
    openGateModal({
      sourceTool: "adjacent-skills",
      heading: "Find Your Highest-Overlap Adjacent Roles",
      subheading: `Fill once to see which high-paying tracks already share 40%–75% of your ${ownedIds.length} selected skills.`,
      ctaLabel: "Find Overlapping Roles Free",
      contextPayload: { top3Skills: matches.slice(0, 3).map((m) => m.track.title) },
      onSuccess: () => {
        recordToolActivity({ toolId: "adjacent-skills" });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="cobalt"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Modern command workstation backdrop"
        eyebrow="Tool 10 · Transferable Overlap"
        titlePre="Adjacent &"
        titleAccent="Transferable Skill Finder"
        description="Tick the practical skills you already know to identify adjacent Indian tracks where you do not start from zero."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Adjacent Skills" },
        ]}
        stats={[
          { label: "Selected", value: ownedIds.length },
          { label: "Tracks Mapped", value: 24 },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 fruitful-card rounded-2xl p-5 space-y-3 max-h-[680px] overflow-y-auto lg:sticky lg:top-24">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#B45309]">
              Tick Known Skills ({ownedIds.length} selected)
            </p>
            <div className="grid grid-cols-1 gap-2">
              {ATOMIC_SKILLS.slice(0, 36).map((sk) => {
                const active = ownedIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggle(sk.id)}
                    className={`tap-target rounded-xl border px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 transition-colors duration-150 ${
                      active ? "border-[#1446C8] bg-[#EFF6FF] text-[#1A1D21]" : "border-gray-200 bg-[#FAF8F5] text-[#4B5563] hover:border-[#1446C8]"
                    }`}
                  >
                    <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${active ? "bg-[#1446C8] text-white" : "border border-gray-300 bg-white"}`}>
                      {active && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{sk.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {unlocked ? (
              <>
                <h2 className="text-2xl font-extrabold text-[#0F172A]">
                  Closest Transferable Skill Tracks
                </h2>
                <StaggerGrid className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {matches.map(({ track, overlapPercent, ownedCoreSkills, missingCoreSkills }) => (
                    <StaggerItem key={track.slug}>
                      <div className="fruitful-card rounded-2xl p-5 h-full flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="tabular-mono text-xs font-bold text-[#15803D]">
                            {overlapPercent}% Overlap
                          </span>
                          <span className="tabular-mono text-xs font-semibold text-[#6B7280]">
                            ₹{track.salaryLpa.fresher[0]}–{track.salaryLpa.fresher[1]}L
                          </span>
                        </div>
                        <h3 className="mt-1 text-xl font-bold text-[#1A1D21]">{track.title}</h3>
                        <div className="mt-2 h-2 w-full rounded-full bg-[#FAF8F5] overflow-hidden">
                          <div className="h-full bg-[#15803D]" style={{ width: `${Math.max(8, overlapPercent)}%` }} />
                        </div>
                        {ownedCoreSkills.length > 0 && (
                          <p className="mt-2 text-[11px] text-[#15803D]">
                            <strong>Already Know:</strong> {ownedCoreSkills.slice(0, 3).join(", ")}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-[#4B5563]">
                          <strong>Add Next:</strong> {missingCoreSkills.slice(0, 3).join(", ")}
                        </p>
                      </div>
                      <Link
                        href={`/skills/${track.slug}`}
                        className="tap-target inline-flex items-center justify-center gap-1 rounded-xl bg-[#1446C8] text-white text-xs font-semibold hover:bg-[#0F37A3] transition-colors duration-150"
                      >
                        Bridge Remaining Skills <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              </>
            ) : (
              <div className="fruitful-card rounded-2xl p-8 text-center space-y-5">
                <h2 className="text-3xl font-extrabold text-[#1A1D21]">
                  {ownedIds.length} Skills Ready to Map
                </h2>
                <p className="mx-auto max-w-md text-sm text-[#4B5563]">
                  Click below to calculate exact role overlap percentages and the shortest bridge skills across 24 Indian career tracks.
                </p>
                <div className="tabular-mono text-2xl font-extrabold text-[#1A1D21]">
                  Top Match: ██% Halfway Already
                </div>
                <button
                  type="button"
                  onClick={handleReveal}
                  className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
                >
                  <Lock className="h-4 w-4" />
                  <span>Find Overlapping Roles</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/adjacent-skills" />
    </div>
  );
}
