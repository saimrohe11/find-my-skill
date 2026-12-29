"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Code2, Cpu, Heart, Layers, LineChart, Megaphone, Shield } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { SkillTrackProfile } from "@/types/skill";
import { FadeImage } from "./FadeImage";
import { AnimatedCounter, ScrollReveal } from "./motion/ScrollPrimitives";
import { getTrackPhoto } from "@/lib/trackMedia";

const FILTER_TABS = [
  "All Tracks",
  "AI, Data & Analytics",
  "Tech & Software",
  "Cyber Security",
  "Marketing & Digital",
  "Cloud & DevOps",
  "QA & Testing",
  "Non-Coding Tech",
] as const;

function matchesFilter(track: SkillTrackProfile, filter: (typeof FILTER_TABS)[number]): boolean {
  if (filter === "All Tracks") return true;
  if (filter === "AI, Data & Analytics") return track.category === "Data & AI";
  if (filter === "Tech & Software")
    return track.slug.includes("full-stack") || track.slug === "game-development" || track.slug === "embedded-systems-iot";
  if (filter === "Cyber Security") return track.slug === "cyber-security";
  if (filter === "Marketing & Digital") return track.category === "Growth & Design" && track.slug !== "ui-ux-design";
  if (filter === "Cloud & DevOps") return track.slug === "cloud-devops";
  if (filter === "QA & Testing") return track.slug === "software-testing-qa";
  if (filter === "Non-Coding Tech") return track.codingLevel === "no-code";
  return true;
}

function TrackIcon({ track }: { track: SkillTrackProfile }) {
  const cls = "h-5 w-5 text-[#1446C8]";
  if (track.slug === "cyber-security") return <Shield className="h-5 w-5 text-[#E11D48]" />;
  if (track.slug === "cloud-devops") return <Layers className="h-5 w-5 text-[#059669]" />;
  if (track.slug.includes("full-stack")) return <Code2 className="h-5 w-5 text-[#EA580C]" />;
  if (track.category === "Data & AI") return <Cpu className={cls} />;
  if (track.category === "Growth & Design") return <Megaphone className="h-5 w-5 text-[#7C3AED]" />;
  return <LineChart className={cls} />;
}

export function HomeSkillTrackCatalog() {
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<(typeof FILTER_TABS)[number]>("All Tracks");
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const railRef = useRef<HTMLDivElement>(null);

  const visible = SKILL_TRACKS.filter((t) => matchesFilter(t, filter)).slice(0, 8);

  const toggleSave = (slug: string) => {
    setSavedSlugs((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  };

  const scrollRail = (dir: -1 | 1) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      <ScrollReveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              Skill tracks built around <span className="text-[#C2410C]">your ambition</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#475569]">
              <AnimatedCounter value={34} suffix="+" className="font-bold text-[#0F172A]" /> Indian skill benchmarks showing realistic fresher LPA, AI-safety score &amp; time-to-job.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label="Scroll skill tracks left"
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F172A] hover:border-[#1446C8] hover:text-[#1446C8] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="Scroll skill tracks right"
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F172A] hover:border-[#1446C8] hover:text-[#1446C8] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <Link
              href="/skills"
              className="tap-target inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-bold text-[#1446C8] hover:underline"
            >
              View All 34 Tracks →
            </Link>
          </div>
        </div>
      </ScrollReveal>

      {/* Fruitful Category Filter Pills with Gliding layoutId Pill */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`relative tap-target shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                active
                  ? "border-transparent text-[#C2410C]"
                  : "border-slate-200 bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="home-track-filter-pill"
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full border border-[#FDBA74] bg-[#FFF4ED] -z-10"
                />
              )}
              {tab}
            </button>
          );
        })}
      </div>

      {/* Horizontal Photo-Topped Card Rail */}
      <div ref={railRef} className="flex gap-5 overflow-x-auto pb-4 snap-x scroll-smooth">
        {visible.map((sk) => {
          const saved = savedSlugs.includes(sk.slug);
          const photo = getTrackPhoto(sk);
          const topBadge =
            sk.codingLevel === "no-code"
              ? "ZERO HEAVY CODING"
              : sk.aiSafetyScore >= 90
                ? `HIGH DEMAND · ${sk.aiSafetyScore}% AI-SAFE`
                : `FASTEST ${sk.timeToFirstJobMonths[1]}-MO PIVOT`;

          return (
            <div
              key={sk.slug}
              className="fruitful-card min-w-[290px] max-w-[305px] shrink-0 snap-start rounded-2xl hover:-translate-y-0.5 hover:border-[#1446C8]/40 transition-all duration-150 overflow-hidden flex flex-col"
            >
              {/* Photo Header fading into white */}
              <div className="relative h-36 w-full overflow-hidden bg-[#0B1120]">
                <FadeImage
                  src={photo}
                  alt={sk.title}
                  fill
                  loading="eager"
                  sizes="310px"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(11,17,32,0.28) 0%, rgba(255,255,255,0.20) 65%, rgba(255,255,255,1) 100%)",
                  }}
                />
                <span className="absolute top-3 left-3 rounded-md bg-[#0B1120]/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                  {topBadge}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSave(sk.slug)}
                  aria-label={saved ? `Unsave ${sk.shortTitle}` : `Save ${sk.shortTitle}`}
                  className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-sm hover:scale-105 transition-transform"
                >
                  <Heart className={`h-4 w-4 ${saved ? "fill-[#E11D48] text-[#E11D48]" : ""}`} />
                </button>
              </div>

              {/* Overlapping Icon Tile */}
              <div className="px-5 -mt-6 relative z-10 flex items-end gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-100 bg-white shadow-md">
                  <TrackIcon track={sk} />
                </div>
                <span className="pb-1 text-xs font-semibold text-slate-500">{sk.category}</span>
              </div>

              {/* Body */}
              <div className="flex-1 p-5 pt-3 flex flex-col justify-between">
                <div>
                  <Link
                    href={`/skills/${sk.slug}`}
                    className="group inline-flex items-start justify-between gap-1.5 text-lg font-bold leading-snug text-[#1446C8] hover:underline"
                  >
                    <span>{sk.title}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 mt-1 opacity-75 group-hover:opacity-100" />
                  </Link>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] line-clamp-2">
                    {sk.coreTools.slice(0, 4).join(" · ")}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <span className="tabular-mono block text-sm font-bold text-[#0F172A]">
                      {sk.timeToFirstJobMonths[0]}–{sk.timeToFirstJobMonths[1]} mos
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">Time to Job</span>
                  </div>
                  <div>
                    <span className="tabular-mono block text-sm font-bold text-[#059669]">
                      ₹{sk.salaryLpa.fresher[0]}–{sk.salaryLpa.fresher[1]}L
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">Fresher LPA</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
