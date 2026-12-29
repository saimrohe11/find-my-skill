import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { SkillsDirectoryClient } from "@/components/SkillsDirectoryClient";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { SKILL_TRACKS } from "@/data/skills";

export const metadata: Metadata = buildPageMetadata({
  title: "34 High-Demand Indian Skill Tracks (2026–27 Pay, AI Safety & Blueprints)",
  description:
    "Explore 34 high-growth skill tracks in India with realistic INR LPA bands, AI safety scores, skill half-life years, coding levels, and 6-month roadmaps on Find My Skill.",
  path: "/skills",
  keywords: [
    "high demand skills India 2026 2027",
    "top tech skills India salary LPA",
    "non coding IT careers India",
    "Find My Skill career tracks",
  ],
});

export default function SkillsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "34 Skill Tracks", item: `${SITE_URL}/skills` },
        ],
      },
      {
        "@type": "ItemList",
        name: "34 Indian Skill Tracks Directory",
        itemListElement: SKILL_TRACKS.map((t, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: t.title,
          url: `${SITE_URL}/skills/${t.slug}`,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageCinematicHero
        theme="cobalt"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Modern dark engineering command center"
        eyebrow="Complete 2026–27 Directory"
        titlePre="34 Indian Skill Tracks"
        titleAccent="Built Around Hiring Demand"
        description="Filter by coding comfort, domain, or tool stack to inspect fresher-to-5-year pay ranges, AI resilience, and 6-month execution blueprints."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "34 Skill Tracks" },
        ]}
        stats={[
          { label: "Tracks Mapped", value: SKILL_TRACKS.length },
          { label: "Cities", raw: "Pan-India" },
          { label: "Paywalls", value: 0 },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <SkillsDirectoryClient />
      </div>

      <RecommendedToolsRail currentHref="/skills" />
    </div>
  );
}
