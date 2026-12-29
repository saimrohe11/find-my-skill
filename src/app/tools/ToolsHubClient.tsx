"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FadeImage } from "@/components/FadeImage";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { StaggerGrid, StaggerItem, ScrollReveal } from "@/components/motion/ScrollPrimitives";

const ALL_15_TOOLS = [
  { num: "01.", img: "/images/tools/tool-01.webp", href: "/tools/ask-fms", title: "Ask FMS (Gemini AI)", cat: "Co-Pilot", desc: "Clear answers on Indian coding vs non-coding tech tracks, B.Com pivots, and certifications." },
  { num: "02.", img: "/images/tools/tool-03.webp", href: "/tools/skill-tree", title: "Node Skill Tree", cat: "Roadmap", desc: "Interactive SVG dependency trees with live mastery tracking." },
  { num: "03.", img: "/images/tools/tool-04.webp", href: "/tools/skill-stacker", title: "Skill Stacker & Salary Multiplier", cat: "Compensation", desc: "Toggle 124 atomic skills ON/OFF to model unlocked roles and Indian LPA ranges." },
  { num: "04.", img: "/images/tools/tool-11.webp", href: "/tools/sandbox", title: "5-Min Live Skill Sandboxes", cat: "Hands-On", desc: "Test Cyber SQLi, Data drop-offs, Full-Stack race bugs, Meta Ads CRO, and QA checkout traps." },
  { num: "05.", img: "/images/tools/tool-05.webp", href: "/tools/resume-xray", title: "Resume & JD Skill Gap X-Ray (+ Brutal Mode)", cat: "ATS Match", desc: "Upload PDF/DOCX/TXT resume for Professional ATS Spider Graph or 6-Second Brutal Recruiter Roast." },
  { num: "06.", img: "/images/tools/tool-06.webp", href: "/tools/ai-risk-meter", title: "AI Replacement Risk Meter", cat: "Future-Proof", desc: "Check 0–100% automation risk, skill half-life years, and AI-proof upgrade stacks." },
  { num: "07.", img: "/images/tools/tool-07.webp", href: "/tools/compare", title: "Skill vs. Skill Comparator", cat: "Matrix", desc: "3-layer Dual Spider Graph overlay and spec ledger across all 34 skill tracks + AI Verdict." },
  { num: "08.", img: "/images/tools/tool-08.webp", href: "/tools/degree-rescue", title: "Degree-to-Skill Rescue Finder", cat: "Degrees", desc: "11 Indian degrees mapped to 4–9 month practical pivots with coding filters." },
  { num: "09.", img: "/images/tools/tool-09.webp", href: "/tools/salary-roi", title: "India Salary, Cost & ROI Simulator", cat: "Payback ROI", desc: "Compare Mumbai MMR, Pune, Bengaluru, NCR, and Remote payback vs ₹4L–₹20L degrees + Parent Brief." },
  { num: "10.", img: "/images/tools/tool-10.webp", href: "/tools/adjacent-skills", title: "Adjacent / Transferable Skill Finder", cat: "Overlap", desc: "Tick current skills to surface tracks where you are already 40–75% halfway." },
  { num: "11.", img: "/images/tools/tool-02.webp", href: "/tools/projects-interview", title: "Portfolio Blueprints & 160 Interview Drills", cat: "Interview", desc: "Architecture blueprints, resume bullets, and self-scored interview flash-drills." },
  { num: "12.", img: "/images/tools/tool-12.webp", href: "/tools/planner", title: "Study Pace Planner & 1:1 Audit", cat: "Execution", desc: "Compute job-ready target date from daily study hours, savings, and book a free 1:1 call." },
  { num: "13.", img: "/images/tools/tool-voice-interview.webp", href: "/tools/voice-interview", title: "AI Voice Mock Interviewer (3 Mins)", cat: "Voice AI", desc: "Browser voice recognition or quick-type mock round with filler detector & stronger model answers." },
  { num: "14.", img: "/images/tools/tool-profile-grader.webp", href: "/tools/profile-grader", title: "GitHub & LinkedIn Profile Grader", cat: "Profile Audit", desc: "Catch forked/copied repos, score recruiter keyword density & generate 1-click headline/bullet rewrites." },
  { num: "15.", img: "/images/tools/tool-verify-badge.webp", href: "/verify", title: "Verified Skill IQ Digital Badge", cat: "Credential", desc: "Public verification URL + Spider Graph seal + 1-click Add to LinkedIn Certifications & 1080px PNG." },
];

export default function ToolsHubPage() {
  const [query, setQuery] = useState("");

  const filtered = ALL_15_TOOLS.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.desc.toLowerCase().includes(query.toLowerCase()) ||
      t.cat.toLowerCase().includes(query.toLowerCase()) ||
      t.num.includes(query)
  );

  return (
    <div className="min-h-screen fms-paper-texture">
      <PageCinematicHero
        theme="mango"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Modern engineering and design workbench backdrop"
        eyebrow="15 Free Skill Tools"
        titlePre="Practical Indian"
        titleAccent="Skill Intelligence Suite"
        description="Built around real 2026–27 Indian hiring benchmarks. Submit our free pass once to unlock every tool and PDF download across the platform."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "15 Free Tools" }]}
        stats={[
          { label: "Free Tools", value: 15 },
          { label: "Skill Tracks", value: 34 },
          { label: "Zero Paywalls", value: 100, suffix: "%" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <ScrollReveal>
          <div className="fruitful-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full max-w-md">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter tools (e.g. skill tree, resume, sandbox, ai)..."
                aria-label="Filter tools"
                className="tap-target w-full rounded-xl border border-slate-200 bg-[#FAF8F4] px-4 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0A36B6] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="rounded-full bg-[#FFF4ED] border border-orange-200 px-3 py-1 font-bold text-[#C2410C]">
                {filtered.length} Tools Ready
              </span>
              <span className="rounded-full bg-[#ECFDF5] border border-emerald-200 px-3 py-1 font-bold text-[#059669]">
                Fill Once → Unlock All
              </span>
            </div>
          </div>
        </ScrollReveal>

        <StaggerGrid className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <StaggerItem key={tool.num}>
              <Link
                href={tool.href}
                className="group fruitful-card flex h-full flex-col overflow-hidden rounded-2xl hover:border-[#0A36B6]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0F172A]">
                  <FadeImage
                    src={tool.img}
                    alt={tool.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#EA580C] shadow-xs">
                    {tool.num}
                  </span>
                  <span className="absolute top-3 right-3 rounded-md bg-[#0F172A]/85 border border-white/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white backdrop-blur-xs">
                    {tool.cat}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h2 className="text-xl font-bold text-[#0F172A] group-hover:text-[#0A36B6] transition-colors duration-150 line-clamp-1">
                      {tool.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569] line-clamp-2">{tool.desc}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-[#0A36B6] group-hover:underline">
                    Open tool →
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </div>
  );
}
