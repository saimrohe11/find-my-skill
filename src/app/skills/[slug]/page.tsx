import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";
import { CheckCircle2 } from "lucide-react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { getSkillTrackBySlug, SKILL_TRACKS } from "@/data/skills";
import { SpiderGraph } from "@/components/SpiderGraph";
import { SeoGatedModule } from "@/components/SeoGatedModule";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { SkillRoadmapTimeline } from "@/components/SkillRoadmapTimeline";
import { FloatingSectionJump } from "@/components/motion/FloatingSectionJump";
import { getTrackHeroTheme, getTrackPhoto } from "@/lib/trackMedia";

export function generateStaticParams() {
  return [...SKILL_TRACKS.map((s) => ({ slug: s.slug })), { slug: "data-science-and-ai" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const track = getSkillTrackBySlug(slug);
  if (!track) return { title: "Skill Track Not Found" };

  return buildPageMetadata({
    title: `${track.title} — India Salary (2026–27), AI Safety & 6-Month Blueprint`,
    description: `${track.tagline} Fresher Pay: ₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA | 5-Yr Peak: ₹${track.salaryLpa.fiveYear[0]}–${track.salaryLpa.fiveYear[1]} LPA | AI Safety: ${track.aiSafetyScore}%.`,
    path: `/skills/${track.slug}`,
    ogImage: getTrackPhoto(track),
    keywords: [
      track.title,
      `${track.shortTitle} salary India`,
      `${track.shortTitle} roadmap 2026`,
      `${track.shortTitle} skills required India`,
      "Find My Skill",
    ],
  });
}

export default async function SkillProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const track = getSkillTrackBySlug(slug);
  if (!track) notFound();

  const siteUrl = SITE_URL;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Skills", item: `${siteUrl}/skills` },
          { "@type": "ListItem", position: 3, name: track.title, item: `${siteUrl}/skills/${track.slug}` },
        ],
      },
      {
        "@type": "Occupation",
        name: track.title,
        description: track.tagline,
        occupationLocation: { "@type": "Country", name: "India" },
        skills: track.coreTools.join(", "),
        estimatedSalary: {
          "@type": "MonetaryAmountDistribution",
          name: "Fresher to 5-Year Indian CTC (INR)",
          currency: "INR",
          minValue: Math.round(track.salaryLpa.fresher[0] * 100000),
          maxValue: Math.round(track.salaryLpa.fiveYear[1] * 100000),
        },
      },
      ...(track.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: track.faqs.map((f) => ({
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
    <div className="min-h-screen fms-paper-texture">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageCinematicHero
        theme={getTrackHeroTheme(track)}
        bgImage={getTrackPhoto(track)}
        bgAlt={`${track.title} workspace showcase`}
        eyebrow={`${track.category} · ${track.codingLabel} · ${track.difficulty}`}
        titlePre={track.title}
        description={track.tagline}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Skills", href: "/skills" },
          { label: track.shortTitle },
        ]}
        stats={[
          { label: "Fresher Pay", raw: `₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]}L` },
          { label: "5-Yr Peak", raw: `₹${track.salaryLpa.fiveYear[0]}–${track.salaryLpa.fiveYear[1]}L` },
          { label: "AI Safety", value: track.aiSafetyScore, suffix: "%" },
          { label: "Half-Life", raw: `${track.skillHalfLifeYears} Yrs` },
        ]}
        actions={
          <div className="flex flex-wrap gap-3">
            <Link
              href="/test"
              className="tap-target inline-flex items-center rounded-xl bg-[#1446C8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors duration-150 shadow-md"
            >
              Measure Your Match % in 3 Mins →
            </Link>
            <Link
              href="/tools/skill-tree"
              className="tap-target inline-flex items-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 backdrop-blur-sm transition-colors duration-150"
            >
              Preview Dependency Tree
            </Link>
          </div>
        }
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* High-Value Interactive Modules Gated Once */}
        <SeoGatedModule
          sourceTool="seo-skill-profile"
          toolActivityId={`skill-profile:${track.slug}`}
          heading={`Unlock Full ${track.shortTitle} Salary Sheet & 6-Month Plan`}
          subheading="Fill once to reveal interactive Spider Graph benchmarks, Indian fresher-to-5-year compensation bands, Month 1–6 checklists, and fresher hiring traps."
          ctaLabel={`Unlock ${track.shortTitle} Blueprint Free`}
          contextPayload={{ top3Skills: [track.title], aiRiskScore: 100 - track.aiSafetyScore }}
          previewLabels={["Fresher India LPA", "5-Year Peak", "AI Safety Index", "Month 1–6 Roadmap"]}
        >
          <div id="skill-benchmark" className="scroll-mt-24 fruitful-card rounded-2xl p-6 sm:p-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5">
                  <p className="text-[10px] font-mono uppercase text-[#64748B]">Fresher India</p>
                  <p className="tabular-mono mt-1 text-base font-extrabold text-[#0F172A]">
                    ₹{track.salaryLpa.fresher[0]}–{track.salaryLpa.fresher[1]}L
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5">
                  <p className="text-[10px] font-mono uppercase text-[#64748B]">2-Yr Range</p>
                  <p className="tabular-mono mt-1 text-base font-extrabold text-[#0F172A]">
                    ₹{track.salaryLpa.twoYear[0]}–{track.salaryLpa.twoYear[1]}L
                  </p>
                </div>
                <div className="rounded-xl border border-orange-200 bg-[#FFF4ED] p-3.5">
                  <p className="text-[10px] font-mono uppercase text-[#C2410C] font-bold">5-Yr Peak</p>
                  <p className="tabular-mono mt-1 text-base font-extrabold text-[#C2410C]">
                    ₹{track.salaryLpa.fiveYear[0]}–{track.salaryLpa.fiveYear[1]}L
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-3.5">
                  <p className="text-[10px] font-mono uppercase text-[#059669] font-bold">AI Safety</p>
                  <p className="tabular-mono mt-1 text-base font-extrabold text-[#059669]">{track.aiSafetyScore}%</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4">
                  <p className="text-xs font-bold text-[#059669]">AI Resilience ({track.skillHalfLifeYears}y Half-Life)</p>
                  <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">{track.aiRiskSummary}</p>
                </div>
                <div className="rounded-xl border border-red-200 bg-[#FFF1F2] p-4">
                  <p className="text-xs font-bold text-[#E11D48]">Fresher Hiring Traps</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#0F172A]">
                    {track.entryBarriers.map((b) => (
                      <li key={b}>· {b}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-5 text-white shadow-xl flex justify-center">
              <SpiderGraph targetVector={track.vector} targetLabel={`${track.shortTitle} Benchmark`} size={320} variant="dark-stage" />
            </div>
          </div>

          <div id="skill-roadmap" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              Sticky Month 1 → Month {track.sixMonthRoadmap.length} Execution Roadmap &amp; Salary Curve
            </h2>
            <SkillRoadmapTimeline track={track} />
          </div>

          <div id="skill-life" className="scroll-mt-24 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-gray-200 bg-[#FFFFFF] p-6 shadow-sm space-y-3">
              <h2 className="text-2xl font-extrabold text-[#1A1D21]">
                Day-in-the-Life Schedule
              </h2>
              {track.dayInTheLife.schedule.map((s) => (
                <div key={s.time} className="flex gap-3 rounded-xl bg-[#FAF8F5] p-3 border border-gray-200">
                  <span className="tabular-mono text-xs font-bold text-[#1446C8] shrink-0">{s.time}</span>
                  <span className="text-xs sm:text-sm text-[#1A1D21]">{s.task}</span>
                </div>
              ))}
              <p className="text-xs text-[#4B5563]">
                <strong>Unfiltered Reality:</strong> {track.dayInTheLife.boringPart}
              </p>
            </div>
            <div className="lg:col-span-5 rounded-2xl border border-gray-200 bg-[#FFFFFF] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs font-bold uppercase text-[#15803D]">Indian Pivot Case Study</p>
                <h3 className="mt-2 text-xl font-bold text-[#1A1D21]">
                  {track.dayInTheLife.pivotCaseStudy.persona}
                </h3>
                <p className="mt-1.5 text-xs text-[#4B5563]">
                  <strong>Start:</strong> {track.dayInTheLife.pivotCaseStudy.startBackground}
                </p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  <strong>Duration:</strong> {track.dayInTheLife.pivotCaseStudy.duration}
                </p>
                <p className="mt-3 rounded-xl bg-[#F0FDF4] border border-emerald-200 p-3 text-xs font-semibold text-[#1A1D21]">
                  {track.dayInTheLife.pivotCaseStudy.outcome}
                </p>
              </div>
              <Link
                href="/book-audit"
                className="mt-5 tap-target inline-flex items-center justify-center rounded-xl bg-[#1446C8] py-3 text-xs font-semibold text-white hover:bg-[#0F37A3]"
              >
                Book Free 1:1 Skill Audit Call →
              </Link>
            </div>
          </div>

          {track.faqs.length > 0 && (
            <div id="skill-faqs" className="scroll-mt-24 rounded-2xl border border-gray-200 bg-[#FFFFFF] p-6 shadow-sm space-y-3">
              <h2 className="text-2xl font-extrabold text-[#1A1D21]">
                Key Track Questions &amp; Benchmarks
              </h2>
              {track.faqs.map((f) => (
                <div key={f.q} className="border-b border-gray-200 pb-3 last:border-b-0">
                  <h3 className="text-sm font-bold text-[#1A1D21] flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{f.q}</span>
                  </h3>
                  <p className="mt-1 pl-6 text-xs sm:text-sm text-[#4B5563]">{f.a}</p>
                </div>
              ))}
            </div>
          )}
        </SeoGatedModule>
      </div>

      <RecommendedToolsRail currentHref="/skills" />

      <FloatingSectionJump
        sections={[
          { id: "skill-benchmark", label: "Salary & Spider" },
          { id: "skill-roadmap", label: "6-Mo Roadmap" },
          { id: "skill-life", label: "Day in Life" },
          ...(track.faqs.length > 0 ? [{ id: "skill-faqs", label: "Track FAQs" }] : []),
        ]}
      />
    </div>
  );
}
