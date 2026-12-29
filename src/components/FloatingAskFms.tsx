"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Send, X } from "lucide-react";
import { ASK_FMS_KB, QUICK_FMS_PROMPTS } from "@/data/askFmsKb";
import { useAccessGate } from "@/context/AccessGateContext";
import { askGeminiWithFmsPrompt, GeminiStructuredResponse } from "@/lib/geminiService";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import { loadAssessmentResult } from "@/lib/sessionStore";
import { trackEvent } from "@/lib/analyticsTracker";
import { DiagnosticLoader } from "./DiagnosticLoader";

const HINT_PROMPTS = [
  "Best skill after B.Com?",
  "Check my AI risk",
  "Compare Data vs Cyber",
];

function MinimalBotAvatar() {
  return (
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-xs">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="6.5" width="16" height="11.5" rx="5.75" fill="#1E1B4B" />
        <circle cx="9.5" cy="12" r="1.45" fill="#38BDF8" />
        <circle cx="14.5" cy="12" r="1.45" fill="#F97316" />
        <path d="M9.5 14.8C10.8 15.6 13.2 15.6 14.5 14.8" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="12" cy="4" r="1.4" fill="#F97316" />
      </svg>
    </span>
  );
}

export function FloatingAskFms() {
  const pathname = usePathname();
  const { unlocked, pass, openGateModal, recordToolActivity } = useAccessGate();
  const hideMobileFloating = pathname.startsWith("/results") || pathname.startsWith("/test") || pathname.startsWith("/book-audit");
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [activeAnswer, setActiveAnswer] = useState<{ query: string; data: GeminiStructuredResponse } | null>(null);
  const [hintIdx, setHintIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHintIdx((i) => (i + 1) % HINT_PROMPTS.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  if (pathname.startsWith("/admin-leads")) return null;

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q) return;
    setInput(q);
    void trackEvent("ask_fms_prompt", `Ask FMS: ${q.slice(0, 60)}`, { prompt: q, toolId: "ask-fms" });

    const runQuery = async () => {
      setPreparing(true);
      try {
        const resume = loadParsedResumeSession();
        const scan = loadAssessmentResult();
        const resp = await askGeminiWithFmsPrompt({
          prompt: q,
          context: {
            currentRoute: pathname,
            qualification: resume?.educationStatus || scan?.intake.educationStatus || pass?.currentStatus,
            city: resume?.city || pass?.city,
            spiderScores: resume?.resumeVector || scan?.userVector,
            detectedSkills: resume?.detectedSkills,
            topMatchedTracks: resume?.rankedTracks.slice(0, 3).map((m) => m.track.title) || scan?.topMatches.slice(0, 3).map((m) => m.track.title),
            resumeSummarySnippet: resume?.summarySnippet,
          },
        });
        setActiveAnswer({ query: q, data: resp });
        recordToolActivity({ toolId: "ask-fms" });
      } finally {
        setPreparing(false);
      }
    };

    if (unlocked) {
      await runQuery();
      return;
    }

    setOpen(false);
    openGateModal({
      sourceTool: "ask-fms",
      heading: "Unlock Your Gemini Ask FMS Answer",
      subheading: "Fill once to view your AI mentor answer and unlock all 15 tools free forever.",
      ctaLabel: "Unlock Free Access & View Answer",
      onSuccess: () => {
        setOpen(true);
        void runQuery();
      },
    });
  };

  return (
    <div
      className={`fixed bottom-20 right-4 z-40 md:bottom-6 md:right-6 no-print ${
        hideMobileFloating ? "hidden md:block" : ""
      }`}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#1E1B4B] pl-2.5 pr-4 py-2 text-xs sm:text-sm font-bold text-white shadow-2xl hover:bg-[#272361] transition-colors duration-150 border border-white/15"
          aria-label="Open Ask FMS"
        >
          <MinimalBotAvatar />
          <span>Ask FMS</span>
          <span className="hidden sm:inline border-l border-white/20 pl-2 text-[11px] font-normal text-[#F97316]">
            {HINT_PROMPTS[hintIdx]}
          </span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-4 text-[#0F172A] shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="rounded-full bg-[#1E1B4B] p-1">
                <MinimalBotAvatar />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0F172A]">Ask FMS Co-Pilot</p>
                <p className="text-[11px] text-slate-500">Gemini AI · 34 Indian Skill Tracks</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/tools/ask-fms"
                onClick={() => setOpen(false)}
                className="rounded-md border border-gray-200 bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-semibold text-[#1446C8] hover:border-[#1446C8]"
              >
                Full View
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-[#FAF8F5] text-gray-600 hover:text-[#0F172A]"
                aria-label="Close Ask FMS"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {QUICK_FMS_PROMPTS.slice(0, 4).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void ask(q)}
                className="rounded-md border border-gray-200 bg-[#FAF8F5] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#0F172A] hover:border-[#1446C8] hover:text-[#1446C8] transition-colors duration-150"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-[#FAF8F5] p-3.5 text-xs space-y-2">
            {preparing ? (
              <DiagnosticLoader
                compact
                title="Ask FMS Co-Pilot"
                steps={[
                  "Matching 34 Indian hiring tracks...",
                  "Checking 2026–27 salary & transition paths...",
                ]}
              />
            ) : activeAnswer && unlocked ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#1446C8]">{activeAnswer.data.headline}</p>
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#F97316] border border-orange-200">
                    {activeAnswer.data.poweredBy === "gemini" ? "Gemini Live" : "FMS 30-Track"}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-700">{activeAnswer.data.answer}</p>
                <ul className="space-y-1 text-slate-700">
                  {activeAnswer.data.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {activeAnswer.data.recommendedLinks.map((lnk) => (
                    <Link
                      key={lnk.href}
                      href={lnk.href}
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#1446C8] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F37A3]"
                    >
                      {lnk.label}
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <div className="space-y-1.5 text-slate-600">
                <p className="font-bold text-[#0F172A]">Ask any Indian skill or salary question.</p>
                <p>
                  Context-aware across all 34 Indian career tracks ({ASK_FMS_KB.length} verified guidance clusters + Gemini AI).
                </p>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about SQL, B.Com, Skill IQ..."
              className="h-11 flex-1 rounded-lg border border-gray-200 bg-white px-3 text-xs text-[#0F172A] outline-none focus:border-[#1446C8]"
            />
            <button
              type="submit"
              disabled={preparing}
              className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#1446C8] text-white hover:bg-[#0F37A3] transition-colors duration-150"
              aria-label="Ask FMS"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
