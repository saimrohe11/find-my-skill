"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { POPULAR_COMPARISONS, SKILL_TRACKS } from "@/data/skills";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { SkillComparatorWorkspace } from "@/components/SkillComparatorWorkspace";

function CompareToolInner() {
  const sp = useSearchParams();
  const aParam = sp.get("a") || "data-science-ai";
  const bParam = sp.get("b") || "cyber-security";

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="plum"
        bgImage="/images/compare-arena-bg.webp"
        bgAlt="Twin illuminated glass skyline towers split in cobalt blue and sunset amber"
        eyebrow="Tool 07 · Head-to-Head Arena"
        titlePre="Skill vs. Skill"
        titleAccent="Comparator"
        description="Compare any 2 Indian tracks across 12 hiring metrics, 5-year salary race curves, and overlay your own Skill DNA to see which fits better."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Comparator" },
        ]}
        stats={[
          { label: "Tracks Compared", value: SKILL_TRACKS.length },
          { label: "Dimensions", value: 12 },
          { label: "Preset Pairs", value: POPULAR_COMPARISONS.length },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <SkillComparatorWorkspace key={`${aParam}-${bParam}`} initialSlugA={aParam} initialSlugB={bParam} />
      </div>

      <RecommendedToolsRail currentHref="/tools/compare" />
    </div>
  );
}

export default function CompareToolPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Loading Comparator...</div>}>
      <CompareToolInner />
    </Suspense>
  );
}
