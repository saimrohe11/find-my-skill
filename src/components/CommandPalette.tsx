"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { SKILL_TRACKS, POPULAR_COMPARISONS } from "@/data/skills";
import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { DEGREES } from "@/data/degrees";

interface SearchEntry {
  id: string;
  label: string;
  sublabel: string;
  group: "Tool" | "Skill Track" | "Atomic Skill" | "Degree" | "Comparison";
  href: string;
}

const TOOL_ITEMS: SearchEntry[] = [
  { id: "t1", label: "01. Ask FMS", sublabel: "Clear answers on Indian tech skills", group: "Tool", href: "/tools/ask-fms" },
  { id: "t2", label: "02. Skill IQ Scan", sublabel: "Find your top 5 tracks in 3 mins", group: "Tool", href: "/test" },
  { id: "t3", label: "03. Node Skill Tree", sublabel: "Interactive step-by-step skill map", group: "Tool", href: "/tools/skill-tree" },
  { id: "t4", label: "04. Skill Stacker", sublabel: "See how each new skill raises LPA", group: "Tool", href: "/tools/skill-stacker" },
  { id: "t5", label: "05. Live Skill Sandboxes", sublabel: "Test real coding, cyber & ad tasks", group: "Tool", href: "/tools/sandbox" },
  { id: "t6", label: "06. Resume & JD X-Ray", sublabel: "Spot missing ATS keywords", group: "Tool", href: "/tools/resume-xray" },
  { id: "t7", label: "07. AI Risk Meter", sublabel: "Check if your degree or skill is safe", group: "Tool", href: "/tools/ai-risk-meter" },
  { id: "t8", label: "08. Skill Comparator", sublabel: "Compare salaries, coding & effort", group: "Tool", href: "/tools/compare" },
  { id: "t9", label: "09. Degree Rescue Finder", sublabel: "Best 6-month pivot after B.Com/BA/IT", group: "Tool", href: "/tools/degree-rescue" },
  { id: "t10", label: "10. Salary & ROI Calculator", sublabel: "City-wise 0 to 5-year Indian LPA", group: "Tool", href: "/tools/salary-roi" },
  { id: "t11", label: "11. Adjacent Skill Finder", sublabel: "Turn current skills into new roles", group: "Tool", href: "/tools/adjacent-skills" },
  { id: "t12", label: "12. Study Planner & Audit", sublabel: "Schedule & 160 Interview Q&As", group: "Tool", href: "/tools/planner" },
  { id: "t13", label: "13. AI Voice Mock Interviewer", sublabel: "3-min browser mic mock round & filler counter", group: "Tool", href: "/tools/voice-interview" },
  { id: "t14", label: "14. GitHub & LinkedIn Grader", sublabel: "Originality check & recruiter AI rewrites", group: "Tool", href: "/tools/profile-grader" },
  { id: "t15", label: "15. Verified Skill IQ Badge", sublabel: "Mint credential URL & Add to LinkedIn", group: "Tool", href: "/verify" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const allEntries = useMemo<SearchEntry[]>(() => {
    return [
      ...TOOL_ITEMS,
      ...SKILL_TRACKS.map((s) => ({
        id: `sk-${s.slug}`,
        label: s.title,
        sublabel: `₹${s.salaryLpa.fresher[0]}-${s.salaryLpa.fresher[1]}L Fresher · ${s.aiSafetyScore}% AI-Safe`,
        group: "Skill Track" as const,
        href: `/skills/${s.slug}`,
      })),
      ...DEGREES.map((d) => ({
        id: `deg-${d.slug}`,
        label: `Skills After ${d.shortName}`,
        sublabel: `${d.stream} · ${d.aiVulnerabilityScore}% Base Risk`,
        group: "Degree" as const,
        href: `/after/${d.slug}`,
      })),
      ...POPULAR_COMPARISONS.map((c) => ({
        id: `cmp-${c.slug}`,
        label: c.headline,
        sublabel: c.verdict.slice(0, 72) + "...",
        group: "Comparison" as const,
        href: `/compare/${c.slug}`,
      })),
      ...ATOMIC_SKILLS.map((a) => ({
        id: `atom-${a.id}`,
        label: a.name,
        sublabel: `+₹${a.salaryLiftLpa}L lift · ${a.category} · ${a.learningHours} hrs`,
        group: "Atomic Skill" as const,
        href: `/tools/skill-stacker?skill=${a.id}`,
      })),
    ];
  }, []);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return allEntries.slice(0, 10);
    return allEntries
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.sublabel.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [allEntries, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B1120]/60 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Skill Intelligence Search"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-200 bg-white text-[#1A1D21] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-3.5">
          <Search className="h-4 w-4 text-[#6B7280] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search skills, atomic tools (SQL, Figma, Burp), 15 tools, degrees...'
            className="h-10 flex-1 bg-transparent text-sm text-[#1A1D21] outline-none placeholder:text-[#6B7280]"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-[#FAF8F5] text-[#4B5563] hover:text-[#1A1D21]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1">
          {results.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#6B7280]">
              No matching skills or tools found. Try &ldquo;SQL&rdquo;, &ldquo;B.Com&rdquo;, or &ldquo;Cyber&rdquo;.
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  router.push(item.href);
                }}
                className="tap-target w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left hover:bg-[#FAF8F5] transition-colors duration-150 group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-gray-200 bg-[#FAF8F5] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#B45309]">
                      {item.group}
                    </span>
                    <span className="truncate text-sm font-semibold text-[#1A1D21] group-hover:text-[#1446C8]">
                      {item.label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#6B7280]">{item.sublabel}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-[#6B7280] group-hover:text-[#1446C8] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
