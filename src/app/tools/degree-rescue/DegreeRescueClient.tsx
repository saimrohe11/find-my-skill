"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { DEGREES } from "@/data/degrees";
import { useAccessGate } from "@/context/AccessGateContext";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollPrimitives";

export default function DegreeRescuePage() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [selectedSlug, setSelectedSlug] = useState("bcom");
  const [noHeavyCode, setNoHeavyCode] = useState(false);

  const degree = DEGREES.find((d) => d.slug === selectedSlug) ?? DEGREES[0];
  const tracks = degree.rescueTracks.filter(
    (t) => !noHeavyCode || !t.codingRequired.toLowerCase().includes("full")
  );

  const handleReveal = () => {
    openGateModal({
      sourceTool: "degree-rescue",
      defaultStatus: degree.shortName,
      heading: `Unlock Your Pivot Plan After ${degree.shortName}`,
      subheading: "Fill once to view 6-month salary pivots, AI vulnerability breakdown, and safe upgrade roles.",
      ctaLabel: "Show My Pivot Plan Free",
      contextPayload: {
        aiRiskScore: degree.aiVulnerabilityScore,
        top3Skills: tracks.slice(0, 3).map((t) => t.skillSlug),
      },
      onSuccess: () => {
        recordToolActivity({ toolId: "degree-rescue", aiRiskTarget: degree.shortName });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mango"
        bgImage="/images/degree-campus-bg.webp"
        bgAlt="Indian university campus walkway toward corporate skyline"
        eyebrow="Tool 08 · Degree-to-Skill Bridge"
        titlePre="Degree-to-Skill"
        titleAccent="Rescue Finder"
        description={`Pick your qualification below across ${DEGREES.length} Indian degrees and filter for coding vs. non-coding 6-month transitions.`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Degree Rescue" },
        ]}
        stats={[
          { label: "Degrees Mapped", value: DEGREES.length },
          { label: "Transition Window", raw: "4–9 mos" },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-7">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {DEGREES.map((d) => (
              <button
                key={d.slug}
                type="button"
                onClick={() => setSelectedSlug(d.slug)}
                className={`tap-target rounded-full border px-4 text-xs font-semibold transition-colors duration-150 ${
                  d.slug === degree.slug
                    ? "border-[#1446C8] bg-[#1446C8] text-white"
                    : "border-gray-200 bg-[#FFFFFF] text-[#1A1D21] hover:border-[#1446C8]"
                }`}
              >
                {d.shortName}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-[#FFFFFF] px-4 py-3 text-xs font-semibold text-[#1A1D21] cursor-pointer shadow-xs">
            <input
              type="checkbox"
              checked={noHeavyCode}
              onChange={(e) => setNoHeavyCode(e.target.checked)}
              className="h-4 w-4 accent-[#1446C8]"
            />
            <span>No-Heavy-Code Filter</span>
          </label>
        </div>

        {!unlocked ? (
          <div className="fruitful-card rounded-2xl p-8 text-center space-y-5">
            <span className="font-mono text-xs uppercase font-bold text-[#EA580C]">{degree.stream}</span>
            <h2 className="text-3xl font-extrabold text-[#0F172A]">
              {degree.title}
            </h2>
            <p className="mx-auto max-w-xl text-sm text-[#475569] leading-relaxed">
              {degree.typicalReality}
            </p>
            <div className="tabular-mono text-sm font-bold text-[#1446C8]">
              {tracks.length} Verified Pivot Tracks Ready ({noHeavyCode ? "No-Heavy-Code Active" : "All Coding Levels"})
            </div>
            <button
              type="button"
              onClick={handleReveal}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
            >
              <Lock className="h-4 w-4" />
              <span>Show My Pivot Plan</span>
            </button>
          </div>
        ) : (
          <div className="fruitful-card rounded-2xl p-6 sm:p-8 space-y-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-6">
              <div className="max-w-3xl">
                <span className="font-mono text-xs font-bold uppercase text-[#B45309]">{degree.stream}</span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#1A1D21]">
                  {degree.title}
                </h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">{degree.typicalReality}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF8F5] px-4 py-3 text-center">
                <p className="font-mono text-[10px] font-bold uppercase text-[#6B7280]">Base Degree Risk</p>
                <p className="tabular-mono text-2xl font-extrabold text-[#B45309]">{degree.aiVulnerabilityScore}%</p>
              </div>
            </div>

            <StaggerGrid className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {tracks.map((tr) => (
                <StaggerItem key={tr.skillSlug}>
                  <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-5 h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="tabular-mono font-bold text-[#059669]">{tr.fresherLpa}</span>
                        <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#475569]">
                          {tr.transitionMonths} · {tr.codingRequired}
                        </span>
                      </div>
                      <h3 className="mt-2 text-xl font-bold capitalize text-[#0F172A]">
                        {tr.skillSlug.replace(/-/g, " ")}
                      </h3>
                      <p className="mt-1 text-xs text-[#475569]">{tr.whyItWorks}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between text-xs font-bold">
                      <Link href={`/skills/${tr.skillSlug}`} className="text-[#1446C8] hover:underline inline-flex items-center gap-1">
                        Full Track <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link href={`/after/${degree.slug}`} className="text-[#0F172A] underline hover:text-[#1446C8]">
                        {degree.shortName} Guide →
                      </Link>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-5">
                <p className="text-xs font-bold text-[#DC2626]">Mistakes to Avoid</p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#1A1D21]">
                  {degree.mistakesToAvoid.map((m) => (
                    <li key={m}>· {m}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-5">
                <p className="text-xs font-bold text-[#15803D]">Human-Safe Capabilities</p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#1A1D21]">
                  {degree.whatStaysHuman.map((s) => (
                    <li key={s} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D] shrink-0 mt-0.5" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      <RecommendedToolsRail currentHref="/tools/degree-rescue" />
    </div>
  );
}
