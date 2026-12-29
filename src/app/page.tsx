import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { SKILL_TRACKS, POPULAR_COMPARISONS } from "@/data/skills";
import { DEGREES } from "@/data/degrees";
import { HeroSection } from "@/components/HeroSection";
import { FadeImage } from "@/components/FadeImage";
import { TrustMarqueeRibbon } from "@/components/TrustMarqueeRibbon";
import { HomeSkillTrackCatalog } from "@/components/HomeSkillTrackCatalog";
import { PerforatedSkillPass } from "@/components/PerforatedSkillPass";
import { HomeCompareSpotlight } from "@/components/HomeCompareSpotlight";
import { HomeScrollShowcase } from "@/components/HomeScrollShowcase";
import { IndiaHiringMap } from "@/components/IndiaHiringMap";
import { DomainIsometricGrid } from "@/components/DomainIsometricGrid";
import { CorporateFinale } from "@/components/CorporateFinale";
import { ScrollReveal, StaggerGrid, StaggerItem } from "@/components/motion/ScrollPrimitives";

const TOOLS_DIRECTORY = [
  {
    num: "01",
    title: "Ask FMS (Gemini AI)",
    desc: "Direct grounded answers on coding vs non-coding Indian tech roles & salaries.",
    cta: "Start a chat",
    href: "/tools/ask-fms",
    badge: "AI Co-Pilot",
    img: "/images/tools/tool-01.webp",
    tint: "border-orange-200/80 bg-[#FFF4ED] text-[#C2410C]",
    dot: "bg-[#EA580C]",
  },
  {
    num: "02",
    title: "Skill IQ Scan",
    desc: "Map 6 Spider Graph axes and unlock your top 5 career tracks in 3 minutes.",
    cta: "Take free scan",
    href: "/test",
    badge: "Spider Overlay",
    img: "/images/tools/tool-02.webp",
    tint: "border-blue-200/80 bg-[#EFF6FF] text-[#1446C8]",
    dot: "bg-[#1446C8]",
  },
  {
    num: "03",
    title: "Node Skill Tree",
    desc: "Interactive SVG dependency trees with Mastery % progress tracking.",
    cta: "Open skill tree",
    href: "/tools/skill-tree",
    badge: "Interactive Tree",
    img: "/images/tools/tool-03.webp",
    tint: "border-emerald-200/80 bg-[#ECFDF5] text-[#059669]",
    dot: "bg-[#059669]",
  },
  {
    num: "04",
    title: "Skill Stacker",
    desc: "Toggle 124 atomic skills like SQL, Python & Power BI to preview live LPA jumps.",
    cta: "Stack skills",
    href: "/tools/skill-stacker",
    badge: "Salary Lift",
    img: "/images/tools/tool-04.webp",
    tint: "border-orange-200/80 bg-[#FFF4ED] text-[#C2410C]",
    dot: "bg-[#EA580C]",
  },
  {
    num: "05",
    title: "Resume & JD X-Ray",
    desc: "Upload PDF/DOCX resume for instant Spider Graph & 34-track ATS comparison.",
    cta: "Scan resume",
    href: "/tools/resume-xray",
    badge: "ATS X-Ray",
    img: "/images/tools/tool-05.webp",
    tint: "border-blue-200/80 bg-[#EFF6FF] text-[#1446C8]",
    dot: "bg-[#1446C8]",
  },
  {
    num: "06",
    title: "AI Risk Meter",
    desc: "Check 2026–27 automation risk & Skill Half-Life for your degree or role.",
    cta: "Check risk",
    href: "/tools/ai-risk-meter",
    badge: "Half-Life Gauge",
    img: "/images/tools/tool-06.webp",
    tint: "border-rose-200/80 bg-[#FFF1F2] text-[#E11D48]",
    dot: "bg-[#E11D48]",
  },
  {
    num: "07",
    title: "Skill Comparator",
    desc: "Side-by-side 3-layer Spider Graph across 34 Indian tracks & live AI verdict.",
    cta: "Compare now",
    href: "/tools/compare",
    badge: "Dual Radar",
    img: "/images/tools/tool-07.webp",
    tint: "border-violet-200/80 bg-[#F5F3FF] text-[#7C3AED]",
    dot: "bg-[#7C3AED]",
  },
  {
    num: "08",
    title: "Degree Rescue Finder",
    desc: "Curated 6-month job pivots after 12th, B.Com, BA, BBA, BCA, B.Sc IT & B.Tech.",
    cta: "Find pivot",
    href: "/tools/degree-rescue",
    badge: "11 Degrees",
    img: "/images/tools/tool-08.webp",
    tint: "border-orange-200/80 bg-[#FFF4ED] text-[#C2410C]",
    dot: "bg-[#EA580C]",
  },
  {
    num: "09",
    title: "Salary & ROI Simulator",
    desc: "City-wise 0 to 5-year earnings vs traditional 2-year degree cost payback.",
    cta: "Calculate ROI",
    href: "/tools/salary-roi",
    badge: "5 City Tiers",
    img: "/images/tools/tool-09.webp",
    tint: "border-emerald-200/80 bg-[#ECFDF5] text-[#059669]",
    dot: "bg-[#059669]",
  },
  {
    num: "10",
    title: "Adjacent Skill Finder",
    desc: "See what roles you are already 40–75% ready for with current skills.",
    cta: "Check overlap",
    href: "/tools/adjacent-skills",
    badge: "Overlap Engine",
    img: "/images/tools/tool-10.webp",
    tint: "border-blue-200/80 bg-[#EFF6FF] text-[#1446C8]",
    dot: "bg-[#1446C8]",
  },
  {
    num: "11",
    title: "Live Sandboxes & Drills",
    desc: "Hands-on 5-min cyber/data/dev tasks + portfolio blueprints & 160+ Q&As.",
    cta: "Try sandbox",
    href: "/tools/sandbox",
    badge: "Hands-On Lab",
    img: "/images/tools/tool-11.webp",
    tint: "border-violet-200/80 bg-[#F5F3FF] text-[#7C3AED]",
    dot: "bg-[#7C3AED]",
  },
  {
    num: "12",
    title: "Pace Planner & 1:1 Audit",
    desc: "Compute job-ready target date from weekly hours & book a free 1:1 call.",
    cta: "Plan & Book",
    href: "/tools/planner",
    badge: "Free Audit",
    img: "/images/tools/tool-12.webp",
    tint: "border-rose-200/80 bg-[#FFF1F2] text-[#E11D48]",
    dot: "bg-[#E11D48]",
  },
  {
    num: "13",
    title: "AI Voice Mock Interviewer",
    desc: "3-minute browser speech round with filler counter, readiness score & model answers.",
    cta: "Start mock mic",
    href: "/tools/voice-interview",
    badge: "Voice Studio",
    img: "/images/tools/tool-voice-interview.webp",
    tint: "border-blue-200/80 bg-[#EFF6FF] text-[#1446C8]",
    dot: "bg-[#1446C8]",
  },
  {
    num: "14",
    title: "GitHub & LinkedIn Grader",
    desc: "Audit copied tutorial repos, README proof & recruiter keyword density + AI rewrites.",
    cta: "Grade profile",
    href: "/tools/profile-grader",
    badge: "Profile Audit",
    img: "/images/tools/tool-profile-grader.webp",
    tint: "border-emerald-200/80 bg-[#ECFDF5] text-[#059669]",
    dot: "bg-[#059669]",
  },
  {
    num: "15",
    title: "Verified Skill IQ Badge",
    desc: "Mint a public Skill DNA credential URL with 1-click Add to LinkedIn & 1080px PNG.",
    cta: "Verify / Claim",
    href: "/verify",
    badge: "LinkedIn Ready",
    img: "/images/tools/tool-verify-badge.webp",
    tint: "border-orange-200/80 bg-[#FFF4ED] text-[#C2410C]",
    dot: "bg-[#EA580C]",
  },
];

export const metadata: Metadata = buildPageMetadata({
  title: "Find My Skill (Find My Skills) — Free Career & Skill DNA Platform India",
  description:
    "Looking for Find My Skill? Map your 6-axis Skill DNA in 3 minutes, upload any resume for an instant Spider Graph ATS X-Ray, compare 34+ high-paying Indian career tracks, and unlock all 15 tools 100% free.",
  path: "/",
  keywords: [
    "Find My Skill",
    "Find My Skills",
    "findmyskill",
    "find my career",
    "free career test India",
    "skill assessment India",
    "jobs after BCom BA BCA BSc IT 12th",
    "India fresher salary data",
    "resume skill gap analyzer India",
  ],
});

const HOME_FAQS = [
  {
    q: "What is Find My Skill (Find My Skills) and is it completely free?",
    a: "Find My Skill (Find My Skills) is an independent, 100% free Indian Skill Intelligence Platform for 12th students, B.Com, BA, BBA, BCA, B.Sc IT, B.Tech graduates, and job switchers. There are zero paid tiers, zero course paywalls, and all 15 tools plus 5-page roadmap PDFs are free.",
  },
  {
    q: "How does the 3-minute Skill DNA Scan and Spider Graph work?",
    a: "Our adaptive scan maps your real strengths across 6 hiring axes—Data & Logic, Product & Creative, Systems & Security, Growth & Influence, Building & Code, and AI Leverage—and compares your profile against 34+ Indian skill tracks.",
  },
  {
    q: "Which high-paying IT or digital careers work after B.Com, BA, BBA, or 12th without heavy coding?",
    a: "Non-coding and low-code tracks such as Business & Data Analytics, Digital Performance Marketing, UI/UX Product Design, Software QA & Automation, FinTech Analysis, and No-Code AI Automation offer strong fresher packages (₹4.0–9.5 LPA) across Mumbai, Kalyan/Thane, Pune, and Bengaluru.",
  },
  {
    q: "Can I upload my PDF or DOCX resume to compare against Indian job tracks?",
    a: "Yes. Drop any PDF, DOCX, or TXT resume directly in the Find My Skill hero engine or ATS X-Ray tool to detect 124+ atomic skills, see missing keywords, compute your Resume Spider Graph, and compare side-by-side against 34 career tracks.",
  },
  {
    q: "Does Find My Skill include city-wise Indian salary bands and AI replacement risk checks?",
    a: "Yes. Every skill track and our Salary & ROI Simulator model fresher, 2-year, and 5-year INR LPA ranges tailored for Mumbai/MMR (Kalyan, Thane, Navi Mumbai), Pune, Bengaluru, Delhi NCR, Hyderabad, and Remote India alongside AI automation risk half-life scores.",
  },
];

export default function HomePage() {
  const siteUrl = SITE_URL;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Find My Skills",
        alternateName: ["Find My Skill", "FindMySkill", "FindMySkills"],
        url: siteUrl,
        logo: `${siteUrl}/brand/logo-icon.svg`,
        description:
          "100% free Indian career and skill intelligence platform offering Resume Spider Graph diagnostics, Gemini Ask FMS, Skill IQ scans, live sandboxes, and 6-month roadmaps.",
        areaServed: "IN",
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Find My Skill",
        alternateName: ["Find My Skills", "FindMySkill", "FindMySkills", "findmyskill"],
        url: siteUrl,
        inLanguage: "en-IN",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/skills?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "SoftwareApplication",
        name: "Find My Skill Diagnostic Platform",
        alternateName: "Find My Skills",
        url: siteUrl,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: "en-IN",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
      },
      {
        "@type": "ItemList",
        name: "Top Indian Career & Skill Tracks on Find My Skill",
        itemListElement: SKILL_TRACKS.slice(0, 12).map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: t.title,
          url: `${siteUrl}/skills/${t.slug}`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: HOME_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Section 1: Dual-Power Golden-Hour Hero (Resume Upload + Gemini Ask FMS) */}
      <HeroSection />

      {/* Section 1B: Blue-to-Amber Trust Marquee Ribbon */}
      <TrustMarqueeRibbon />

      {/* Section 2: Photo-Topped Horizontal Skill Track Catalog */}
      <section className="bg-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <HomeSkillTrackCatalog />
        </div>
      </section>

      {/* Section 2B: Perforated Boarding-Pass Free Skill Pass Section */}
      <PerforatedSkillPass />

      {/* Spotlight: Interactive Side-by-Side Skill Battle Comparator */}
      <HomeCompareSpotlight />

      {/* Section 3: 3-Stage Editorial Sticky Showcase */}
      <HomeScrollShowcase />

      {/* Section 4: Full-Bleed Scroll-Driven India Hiring Hubs Map */}
      <IndiaHiringMap />

      {/* Section 5: 6 Fruitful Isometric 3D Skill Domain Cards */}
      <DomainIsometricGrid />

      {/* Section 6: All 15 Free Tools Hub (With Bespoke Visual Thumbnails) */}
      <section className="bg-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-10">
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                  Every free tool you need, <span className="text-[#C2410C]">in one place</span>
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#475569]">
                  Fill the quick access pass or upload your resume once to unlock all 15 tools, PDFs &amp; DNA exports permanently.
                </p>
              </div>
              <Link href="/tools" className="text-sm font-bold text-[#0A36B6] hover:underline">
                Open Full Directory →
              </Link>
            </div>
          </ScrollReveal>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TOOLS_DIRECTORY.map((tool) => (
              <StaggerItem key={tool.num}>
                <Link
                  href={tool.href}
                  className="fruitful-card group flex h-full flex-col overflow-hidden rounded-2xl hover:border-[#0A36B6] hover:-translate-y-0.5 transition-all duration-150"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0F172A]">
                    <FadeImage
                      src={tool.img}
                      alt={tool.title}
                      fill
                      loading="eager"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(15,23,42,0.15) 0%, rgba(15,23,42,0.45) 100%)",
                      }}
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#C2410C] shadow-xs">
                      <span className={`h-1.5 w-1.5 rounded-full ${tool.dot}`} aria-hidden="true" />
                      {tool.num}
                    </span>
                    <span
                      className={`absolute top-3 right-3 rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide shadow-xs ${tool.tint}`}
                    >
                      {tool.badge}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#0A36B6] transition-colors line-clamp-1">
                        {tool.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#475569] line-clamp-2">
                        {tool.desc}
                      </p>
                    </div>

                    <span className="mt-4 inline-flex items-center text-xs font-bold text-[#0A36B6] group-hover:underline">
                      {tool.cta} →
                    </span>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* Section 6B: Semantic Career Index & FAQs (Matches Structured FAQPage JSON-LD) */}
      <section className="fms-paper-texture border-t border-slate-200/80 py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                Find My Skill Knowledge Hub
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                Frequently Asked Questions about <span className="text-[#0A36B6]">Find My Skill</span>
              </h2>
              <p className="text-sm leading-relaxed text-[#475569]">
                Everything Indian students and parents ask before choosing Data Analytics, Cyber Security, Full-Stack Software, Cloud, UI/UX, or Non-Coding Tech tracks.
              </p>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                  Explore All {DEGREES.length} Degrees &amp; {POPULAR_COMPARISONS.length} Comparisons
                </p>
                <div className="flex flex-wrap gap-2">
                  {DEGREES.slice(0, 8).map((d) => (
                    <Link
                      key={d.slug}
                      href={`/after/${d.slug}`}
                      className="rounded-lg border border-slate-200 bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0A36B6] hover:text-[#0A36B6]"
                    >
                      After {d.shortName}
                    </Link>
                  ))}
                  {POPULAR_COMPARISONS.slice(0, 4).map((c) => (
                    <Link
                      key={c.slug}
                      href={`/compare/${c.slug}`}
                      className="rounded-lg border border-blue-100 bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#0A36B6] hover:bg-blue-100"
                    >
                      {c.headline}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {HOME_FAQS.map((item) => (
                <div key={item.q} className="fruitful-card rounded-2xl p-5 space-y-1.5">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#0F172A]">{item.q}</h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#475569]">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Full-Bleed Night Corporate Tech Skyline Finale */}
      <CorporateFinale />
    </div>
  );
}
