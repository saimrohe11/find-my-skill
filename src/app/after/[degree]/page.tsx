import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { DEGREES, getDegreeBySlug } from "@/data/degrees";
import { SeoGatedModule } from "@/components/SeoGatedModule";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollPrimitives";

export function generateStaticParams() {
  return DEGREES.map((d) => ({ degree: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ degree: string }> }): Promise<Metadata> {
  const { degree: slug } = await params;
  const deg = getDegreeBySlug(slug);
  if (!deg) return { title: "Degree Guide Not Found" };
  return buildPageMetadata({
    title: `Best Skills & High-Pay Jobs After ${deg.shortName} in India (2026–27)`,
    description: deg.typicalReality,
    path: `/after/${deg.slug}`,
    ogImage: "/images/degree-campus-bg.webp",
    keywords: [
      `skills after ${deg.shortName}`,
      `jobs after ${deg.shortName} India`,
      `IT jobs after ${deg.shortName}`,
      `${deg.shortName} career options salary India`,
      "Find My Skill",
    ],
  });
}

export default async function AfterDegreePage({ params }: { params: Promise<{ degree: string }> }) {
  const { degree: slug } = await params;
  const deg = getDegreeBySlug(slug);
  if (!deg) notFound();

  const siteUrl = SITE_URL;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Degree Rescue", item: `${siteUrl}/tools/degree-rescue` },
          { "@type": "ListItem", position: 3, name: `After ${deg.shortName}`, item: `${siteUrl}/after/${deg.slug}` },
        ],
      },
      ...(deg.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: deg.faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageCinematicHero
        theme="mango"
        bgImage="/images/degree-campus-bg.webp"
        bgAlt="Indian college campus transitioning toward modern glass tech skyline"
        eyebrow={`${deg.stream} · Qualification Pivot Dossier`}
        titlePre="Practical Skills After"
        titleAccent={deg.shortName}
        description={deg.typicalReality}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Degree Rescue", href: "/tools/degree-rescue" },
          { label: `After ${deg.shortName}` },
        ]}
        stats={[
          { label: "Base Degree Risk", value: deg.aiVulnerabilityScore, suffix: "%" },
          { label: "Safe Pivot Paths", value: deg.rescueTracks.length },
        ]}
        actions={
          <div className="flex flex-wrap gap-3">
            <Link
              href="/test"
              className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors shadow-md"
            >
              Match Best {deg.shortName} Pivot →
            </Link>
            <Link
              href="/tools/degree-rescue"
              className="tap-target inline-flex items-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 backdrop-blur-sm transition-colors"
            >
              All 11 Degrees →
            </Link>
          </div>
        }
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <SeoGatedModule
          sourceTool="seo-after-degree"
          toolActivityId={`after-degree:${deg.slug}`}
          defaultStatus={deg.shortName}
          heading={`Unlock Top 6-Month Pivots After ${deg.shortName}`}
          subheading="Fill once to inspect degree vulnerability score, realistic fresher INR salaries, coding filters, and common pitfalls."
          ctaLabel={`Unlock ${deg.shortName} Pivot Roadmap Free`}
          contextPayload={{
            aiRiskScore: deg.aiVulnerabilityScore,
            top3Skills: deg.rescueTracks.slice(0, 3).map((t) => t.skillSlug),
          }}
          previewLabels={["Degree AI Risk", "Pivot Duration", "Fresher LPA", "Safe Upgrades"]}
        >
          <StaggerGrid className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {deg.rescueTracks.map((tr) => (
              <StaggerItem key={tr.skillSlug}>
                <div className="fruitful-card rounded-2xl p-6 h-full flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="tabular-mono font-bold text-[#059669]">{tr.fresherLpa}</span>
                      <span className="rounded-md border border-slate-200 bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#475569]">
                        {tr.transitionMonths} · {tr.codingRequired}
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl font-bold capitalize text-[#0F172A]">
                      {tr.skillSlug.replace(/-/g, " ")}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#475569]">{tr.whyItWorks}</p>
                  </div>
                  <Link
                    href={`/skills/${tr.skillSlug}`}
                    className="mt-4 pt-3 border-t border-slate-200 text-xs font-bold text-[#1446C8] hover:underline"
                  >
                    Explore Full Skill Blueprint →
                  </Link>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-red-200 bg-[#FEF2F2] p-6">
              <h3 className="text-sm font-bold text-[#DC2626]">Mistakes to Avoid</h3>
              <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#1A1D21]">
                {deg.mistakesToAvoid.map((m) => (
                  <li key={m}>· {m}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-[#F0FDF4] p-6">
              <h3 className="text-sm font-bold text-[#15803D]">AI-Proof Capabilities to Build</h3>
              <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#1A1D21]">
                {deg.whatStaysHuman.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
            </div>
          </div>
        </SeoGatedModule>
      </div>

      <RecommendedToolsRail currentHref="/tools/degree-rescue" />
    </div>
  );
}
