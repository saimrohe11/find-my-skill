"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, AlertTriangle, Scale, Sparkles } from "lucide-react";
import { ScrollReveal, ScrollScaleBanner, StaggerGrid, StaggerItem } from "./motion/ScrollPrimitives";

const ALL_RECOMMENDED = [
  { href: "/tools/compare", num: "07", title: "Skill Comparator", desc: "Overlay two tracks side-by-side + 12 hiring metrics.", badge: "Compare" },
  { href: "/test", num: "02", title: "Adaptive Skill Scan", desc: "Plain-English scenarios & personalized 5-page PDF.", badge: "Core" },
  { href: "/tools/skill-tree", num: "03", title: "Node Skill Tree", desc: "Visual roadmap graph with mastery checks.", badge: "Roadmap" },
  { href: "/tools/skill-stacker", num: "04", title: "Skill Stacker", desc: "Toggle atomic skills & see LPA lift.", badge: "Salary" },
  { href: "/tools/sandbox", num: "05", title: "Live Sandboxes", desc: "Hands-on Cyber, Data, Dev, Ads & QA drills.", badge: "Practical" },
  { href: "/tools/resume-xray", num: "06", title: "Resume & JD X-Ray", desc: "Spot missing ATS keywords vs benchmark.", badge: "ATS Check" },
  { href: "/tools/ai-risk-meter", num: "08", title: "AI Risk Meter", desc: "Check 2026–27 automation & half-life.", badge: "Future-Proof" },
  { href: "/tools/salary-roi", num: "10", title: "Salary & ROI", desc: "City payback vs expensive 2-yr degrees.", badge: "India LPA" },
];

const RECRUITER_EVAL_STEPS = [
  {
    step: "01",
    title: "Proof Over Plain Certificates (30-Sec Screen)",
    desc: "Indian technical recruiters check deployed dashboards, live GitHub links, or case study Looms before reading course names.",
  },
  {
    step: "02",
    title: "Practical Fundamental Triage (First 15 Mins)",
    desc: "Real interviews ask one clean debugging, SQL join, funnel conversion, or domain-security question to verify hands-on depth.",
  },
  {
    step: "03",
    title: "Business Impact Translation (Final Offer)",
    desc: "Candidates who state 'Cut report time by 6 hrs/wk' or 'Caught 4 critical checkout bugs' win ₹1.5–3 LPA higher offers.",
  },
];

export function RecommendedToolsRail({
  currentHref,
  realityTitle = "India Market Reality & Mistakes to Avoid",
  mistakes = [
    "Collecting passive certificates without deploying 3 measurable real-world portfolio projects on GitHub or Loom.",
    "Ignoring core SQL / debugging fundamentals while jumping directly into hype buzzwords.",
    "Paying large upfront tuition without first verifying Indian fresher salary bands and coding fit.",
  ],
}: {
  currentHref: string;
  realityTitle?: string;
  mistakes?: string[];
}) {
  const nextTools = ALL_RECOMMENDED.filter((t) => t.href !== currentHref).slice(0, 4);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-14">
      {/* Scroll-Choreographed 3-Step Recruiter Evaluation Timeline */}
      <ScrollReveal>
        <div className="fruitful-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1446C8]">
                Behind The Hiring Screen
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                How Indian Recruiters Actually Evaluate This
              </h2>
            </div>
            <Link
              href="/tools/compare"
              className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF8F4] px-4 text-xs font-bold text-[#1446C8] hover:border-[#1446C8]"
            >
              <Scale className="h-3.5 w-3.5" /> Compare Tracks →
            </Link>
          </div>

          <div className="relative space-y-4 before:absolute before:left-5 before:top-6 before:bottom-6 before:w-0.5 before:bg-gradient-to-b before:from-[#1446C8] before:via-[#FB923C] before:to-[#10B981]">
            {RECRUITER_EVAL_STEPS.map((item) => (
              <div key={item.step} className="relative pl-14">
                <span className="absolute left-2 top-3.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0B1120] font-mono text-[10px] font-bold text-white ring-4 ring-white">
                  {item.step}
                </span>
                <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4">
                  <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#475569] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>

      {/* Market Reality Editorial Strip */}
      <ScrollReveal>
        <div className="rounded-2xl border border-orange-200/80 bg-[#FFF4ED] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-200/70 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EA580C] text-white">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A]">
                {realityTitle}
              </h2>
            </div>
            <Link href="/book-audit" className="text-xs font-bold text-[#1446C8] hover:underline">
              Verify with 1:1 Free Audit →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {mistakes.map((m, i) => (
              <div key={m} className="rounded-xl border border-orange-200/60 bg-white p-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                  Pitfall 0{i + 1}
                </span>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#334155]">{m}</p>
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>

      {/* Scroll-Scale CTA Banner Linking Directly to Compare & Scan */}
      <ScrollScaleBanner>
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-[#0B1120] via-[#131B31] to-[#1E293B] p-7 sm:p-10 text-white shadow-xl">
          <div className="absolute top-0 inset-x-0 h-[3px] siri-gradient-bg" />
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FB923C]">
                <Sparkles className="h-3.5 w-3.5" /> Still Weighing Your Options?
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Test Your Personalized Skill DNA or Compare Two Roles Head-to-Head
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Takes 3 minutes in plain English. Get your 5-page personalized PDF dossier and zero-jargon side-by-side salary breakdown.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/tools/compare"
                className="tap-target inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <Scale className="h-4 w-4" /> Compare Any 2 Skills
              </Link>
              <Link
                href="/test"
                className="btn-cobalt-sheen tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D4ED8] transition-colors shadow-lg"
              >
                Take 3-Min Skill Scan <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </ScrollScaleBanner>

      {/* Next Recommended Free Tools */}
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
            Next Recommended <span className="text-[#C2410C]">Free Tools</span>
          </h2>
          <Link href="/tools" className="text-xs sm:text-sm font-bold text-[#1446C8] hover:underline">
            View All 15 Tools →
          </Link>
        </div>

        <StaggerGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {nextTools.map((tool) => (
            <StaggerItem key={tool.href}>
              <Link
                href={tool.href}
                className="fruitful-card group flex h-full flex-col justify-between rounded-2xl p-5 hover:border-[#1446C8] transition-all duration-150"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="tabular-mono text-xs font-extrabold text-[#C2410C]">{tool.num}.</span>
                    <span className="rounded-md bg-[#FAF8F4] border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600">
                      {tool.badge}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-[#0F172A] group-hover:text-[#1446C8] line-clamp-1">
                    {tool.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] line-clamp-2">{tool.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#1446C8]">
                  Launch <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
