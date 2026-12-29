"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { SkillCategory } from "@/types/skill";
import { StaggerGrid, StaggerItem } from "./motion/ScrollPrimitives";

const CATEGORIES: Array<"All" | SkillCategory> = [
  "All",
  "Data & AI",
  "Cyber & Cloud",
  "Software & Testing",
  "Growth & Design",
  "Finance & Business",
  "Core & Public",
];

export function SkillsDirectoryClient() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"All" | SkillCategory>("All");
  const [noCodeOnly, setNoCodeOnly] = useState(false);

  const filtered = SKILL_TRACKS.filter((s) => {
    const mCat = cat === "All" || s.category === cat;
    const mCode = !noCodeOnly || s.codingLevel !== "loves-coding";
    const mQ =
      !query.trim() ||
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.tagline.toLowerCase().includes(query.toLowerCase()) ||
      s.coreTools.some((t) => t.toLowerCase().includes(query.toLowerCase()));
    return mCat && mCode && mQ;
  });

  return (
    <div>
      <div className="fruitful-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks or tools (SQL, Figma, Python, Burp Suite)..."
              className="tap-target w-full rounded-xl border border-slate-200 bg-[#FAF8F4] pl-10 pr-4 text-sm text-[#0F172A] outline-none focus:border-[#1446C8] focus:bg-white"
            />
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#FAF8F4] px-4 py-3 text-xs font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={noCodeOnly}
              onChange={(e) => setNoCodeOnly(e.target.checked)}
              className="h-4 w-4 accent-[#1446C8]"
            />
            <span>No-Code / Low-Code Friendly Only</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`tap-target rounded-full border px-4 text-xs font-semibold transition-colors duration-150 ${
                cat === c
                  ? "border-[#EA580C] bg-[#FFF4ED] text-[#C2410C]"
                  : "border-slate-200 bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <StaggerItem key={s.slug}>
            <div className="fruitful-card rounded-2xl p-6 h-full flex flex-col justify-between hover:border-[#1446C8]">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#EA580C] font-semibold">
                  {s.category} · {s.codingLabel}
                </p>
                <h2 className="mt-2 text-xl font-bold text-[#0F172A]">
                  {s.title}
                </h2>
                <p className="mt-2 text-xs text-[#475569] leading-relaxed">{s.tagline}</p>
              </div>

              <div className="mt-5">
                <div className="grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-2.5 text-xs">
                  <div className="pr-2">
                    <span className="block text-[11px] text-[#64748B]">Fresher</span>
                    <span className="tabular-mono font-bold text-[#0F172A]">
                      ₹{s.salaryLpa.fresher[0]}–{s.salaryLpa.fresher[1]}L
                    </span>
                  </div>
                  <div className="px-2">
                    <span className="block text-[11px] text-[#64748B]">5-Yr Peak</span>
                    <span className="tabular-mono font-bold text-[#0F172A]">
                      ₹{s.salaryLpa.fiveYear[0]}–{s.salaryLpa.fiveYear[1]}L
                    </span>
                  </div>
                  <div className="pl-2">
                    <span className="block text-[11px] text-[#64748B]">AI Safe</span>
                    <span className="tabular-mono font-bold text-[#059669]">{s.aiSafetyScore}%</span>
                  </div>
                </div>

                <div className="mt-4">
                  <Link
                    href={`/skills/${s.slug}`}
                    className="text-xs font-bold text-[#1446C8] hover:underline"
                  >
                    Inspect roadmap &amp; gaps →
                  </Link>
                </div>
              </div>
            </div>
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  );
}
