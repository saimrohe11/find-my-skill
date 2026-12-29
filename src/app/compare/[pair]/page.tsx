import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { POPULAR_COMPARISONS, SKILL_MAP } from "@/data/skills";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { SkillComparatorWorkspace } from "@/components/SkillComparatorWorkspace";

export function generateStaticParams() {
  return POPULAR_COMPARISONS.map((p) => ({ pair: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const item = POPULAR_COMPARISONS.find((p) => p.slug === pair);
  if (!item) return { title: "Comparison Not Found" };
  return buildPageMetadata({
    title: `${item.headline} — India Salary, Coding & AI Risk Comparison`,
    description: item.verdict,
    path: `/compare/${item.slug}`,
    ogImage: "/images/compare-arena-bg.webp",
    keywords: [item.headline, `${item.headline} salary India`, `${item.headline} which is better`, "Find My Skill"],
  });
}

export default async function ComparePairPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const item = POPULAR_COMPARISONS.find((p) => p.slug === pair);
  if (!item) notFound();

  const trackA = SKILL_MAP[item.skillASlug];
  const trackB = SKILL_MAP[item.skillBSlug];
  if (!trackA || !trackB) notFound();

  const siteUrl = SITE_URL;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Compare", item: `${siteUrl}/tools/compare` },
      { "@type": "ListItem", position: 3, name: item.headline, item: `${siteUrl}/compare/${item.slug}` },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageCinematicHero
        theme="plum"
        bgImage="/images/compare-arena-bg.webp"
        bgAlt={`${trackA.shortTitle} vs ${trackB.shortTitle} skyline arena`}
        eyebrow="Head-to-Head Indian Skill Comparison"
        titlePre={`${trackA.shortTitle} vs.`}
        titleAccent={trackB.shortTitle}
        description={item.verdict}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Compare", href: "/tools/compare" },
          { label: `${trackA.shortTitle} vs ${trackB.shortTitle}` },
        ]}
        stats={[
          { label: `${trackA.shortTitle} AI-Safe`, value: trackA.aiSafetyScore, suffix: "%" },
          { label: `${trackB.shortTitle} AI-Safe`, value: trackB.aiSafetyScore, suffix: "%" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <SkillComparatorWorkspace initialSlugA={trackA.slug} initialSlugB={trackB.slug} />
      </div>

      <RecommendedToolsRail currentHref="/tools/compare" />
    </div>
  );
}
