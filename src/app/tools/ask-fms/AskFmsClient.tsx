"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Send } from "lucide-react";
import { ASK_FMS_KB, QUICK_FMS_PROMPTS } from "@/data/askFmsKb";
import { useAccessGate } from "@/context/AccessGateContext";
import { askGeminiWithFmsPrompt, GeminiConversationTurn, GeminiStructuredResponse } from "@/lib/geminiService";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import { loadAssessmentResult } from "@/lib/sessionStore";
import { trackEvent } from "@/lib/analyticsTracker";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { ScrollReveal } from "@/components/motion/ScrollPrimitives";

export default function AskFmsPage() {
  const { unlocked, pass, openGateModal, recordToolActivity } = useAccessGate();
  const [input, setInput] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [history, setHistory] = useState<Array<{ query: string; response: GeminiStructuredResponse }>>([]);

  const ask = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    void trackEvent("ask_fms_prompt", `Ask FMS Page: ${clean.slice(0, 64)}`, {
      prompt: clean,
      toolId: "ask-fms",
    });

    const runQuery = async () => {
      setPreparing(true);
      try {
        const resume = loadParsedResumeSession();
        const scan = loadAssessmentResult();
        const convHistory: GeminiConversationTurn[] = history
          .slice(0, 3)
          .flatMap((h) => [
            { role: "user" as const, text: h.query },
            { role: "model" as const, text: h.response.answer },
          ]);

        const response = await askGeminiWithFmsPrompt({
          prompt: clean,
          history: convHistory,
          context: {
            currentRoute: "/tools/ask-fms",
            qualification: resume?.educationStatus || scan?.intake.educationStatus || pass?.currentStatus,
            city: resume?.city || pass?.city,
            spiderScores: resume?.resumeVector || scan?.userVector,
            detectedSkills: resume?.detectedSkills,
            topMatchedTracks:
              resume?.rankedTracks.slice(0, 3).map((m) => m.track.title) ||
              scan?.topMatches.slice(0, 3).map((m) => m.track.title),
            resumeSummarySnippet: resume?.summarySnippet,
          },
        });
        setHistory((prev) => [{ query: clean, response }, ...prev]);
        setInput("");
        recordToolActivity({ toolId: "ask-fms" });
      } finally {
        setPreparing(false);
      }
    };

    if (unlocked) {
      await runQuery();
      return;
    }

    openGateModal({
      sourceTool: "ask-fms",
      heading: "Unlock Your Gemini Ask FMS Answer",
      subheading: `Fill once to reveal your personalized AI answer for "${clean}" and unlock all 15 tools free forever.`,
      ctaLabel: "Unlock Answer Free Now",
      onSuccess: () => {
        void runQuery();
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mango"
        bgImage="/images/audit-mentor-bg.webp"
        bgAlt="Warm twilight career consultation lounge"
        eyebrow="Tool 01 · Live Gemini Skill Co-Pilot"
        titlePre="Ask FMS:"
        titleAccent="Straight Indian Skill Answers"
        description={`Grounded in 2026–27 hiring data across 34 Indian skill tracks (${ASK_FMS_KB.length} structured advisories + Gemini AI personalization to your resume & Spider Graph).`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Ask FMS" },
        ]}
        stats={[
          { label: "Skill Tracks", value: 34 },
          { label: "Access", raw: "100% Free" },
        ]}
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-7">
        <ScrollReveal>
          <div className="fruitful-card rounded-2xl p-5 sm:p-6 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask e.g. Best skills after B.Com without heavy coding?"
                className="tap-target flex-1 rounded-xl border border-slate-200 bg-[#FAF8F4] px-4 text-sm text-[#0F172A] outline-none focus:border-[#0A36B6] focus:bg-white"
              />
              <button
                type="submit"
                disabled={preparing}
                className="btn-cobalt-sheen tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A36B6] px-6 text-sm font-semibold text-white hover:bg-[#1446C8] transition-colors duration-150 disabled:opacity-60"
              >
                <Send className="h-4 w-4" /> <span>{preparing ? "Thinking..." : "Ask Gemini"}</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {QUICK_FMS_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setInput(q);
                    void ask(q);
                  }}
                  className="tap-target rounded-xl border border-slate-200 bg-[#FAF8F4] px-3 py-1.5 text-left text-xs font-semibold text-[#0F172A] hover:border-[#EA580C] hover:bg-[#FFF4ED] transition-colors duration-150"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {preparing && (
          <DiagnosticLoader
            title="Ask FMS · Gemini 3.5 Flash Live"
            steps={[
              "Reading 34 Indian hiring tracks & coding thresholds...",
              "Calibrating fresher-to-5yr LPA salary multipliers...",
              "Drafting actionable next steps...",
            ]}
          />
        )}

        {history.length === 0 && !preparing && (
          <div className="fruitful-card rounded-2xl p-6 text-sm text-[#475569]">
            Ask any question above or pick a quick chip. If you already uploaded a resume or completed your Skill Scan, Gemini automatically personalizes salaries and transition steps to your profile.
          </div>
        )}

        {history.length > 0 && (
          <div className="space-y-4">
            {history.map((item, idx) => (
              <div key={`${item.query}-${idx}`} className="fruitful-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs font-semibold text-[#C2410C]">Query: &ldquo;{item.query}&rdquo;</p>
                  <span className="rounded-full border border-orange-200 bg-[#FFF4ED] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                    {item.response.poweredBy === "gemini" ? "Gemini 3.5 Flash Live" : "FMS 34-Track Engine"}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
                  {item.response.headline}
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">{item.response.answer}</p>
                <ul className="space-y-2 rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 text-xs text-[#0F172A]">
                  {item.response.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                {item.response.threeStepPlan.length > 0 && (
                  <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#0A36B6]">Recommended 3-Step Move</p>
                    {item.response.threeStepPlan.map((step) => (
                      <p key={step} className="text-xs font-medium text-[#0F172A]">{step}</p>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {item.response.recommendedLinks.map((lnk) => (
                    <Link
                      key={lnk.href}
                      href={lnk.href}
                      className="tap-target inline-flex items-center gap-1 rounded-xl bg-[#0A36B6] px-4 text-xs font-semibold text-white hover:bg-[#1446C8]"
                    >
                      {lnk.label} <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <RecommendedToolsRail currentHref="/tools/ask-fms" />
    </div>
  );
}
