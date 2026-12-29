"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, Lock, RotateCcw } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { INTERVIEW_BANK } from "@/data/interviewBank";
import { useAccessGate } from "@/context/AccessGateContext";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollPrimitives";

export default function ProjectsAndInterviewPage() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const tracksWithBank = SKILL_TRACKS.filter((t) =>
    INTERVIEW_BANK.some((q) => q.trackSlug === t.slug)
  );
  const [selectedSlug, setSelectedSlug] = useState(tracksWithBank[0]?.slug || "data-science-ai");
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [confidentIds, setConfidentIds] = useState<string[]>([]);

  const track = SKILL_TRACKS.find((t) => t.slug === selectedSlug) ?? SKILL_TRACKS[0];
  const questions = INTERVIEW_BANK.filter((q) => q.trackSlug === track.slug);
  const masteryPct =
    questions.length > 0
      ? Math.round((confidentIds.filter((id) => questions.some((q) => q.id === id)).length / questions.length) * 100)
      : 0;

  const handleRevealAll = () => {
    openGateModal({
      sourceTool: "projects-interview",
      heading: `Unlock ${track.shortTitle} Project Blueprints & Q&As`,
      subheading: `Fill once to inspect recruiter-ready project architectures, resume bullets, and ${questions.length} interview Q&As.`,
      ctaLabel: "Reveal Projects & Q&As Free",
      contextPayload: { top3Skills: [track.title] },
      onSuccess: () => {
        recordToolActivity({ toolId: "projects-interview" });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="plum"
        bgImage="/images/sandbox-lab-bg.webp"
        bgAlt="Sleek engineering and interview prep lab"
        eyebrow="Tool 11 · Projects & Mock Drills"
        titlePre="Portfolio Blueprints &"
        titleAccent={`${INTERVIEW_BANK.length} Interview Drills`}
        description="Select a track below to review deployed capstone specifications, resume bullets, and Indian technical round questions."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Projects & Interview Drills" },
        ]}
        stats={[
          { label: "Interview Drills", value: INTERVIEW_BANK.length },
          { label: "Self-Score", raw: unlocked ? `${masteryPct}% Ready` : "Unlock to Track" },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {tracksWithBank.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => setSelectedSlug(t.slug)}
                className={`tap-target rounded-full border px-4 text-xs font-semibold transition-colors duration-150 ${
                  t.slug === track.slug
                    ? "border-[#1446C8] bg-[#1446C8] text-white"
                    : "border-slate-200 bg-white text-[#0F172A] hover:border-[#1446C8]"
                }`}
              >
                {t.shortTitle}
              </button>
            ))}
          </div>
          {unlocked && (
            <div className="fruitful-card rounded-2xl px-4 py-2 text-right">
              <p className="font-mono text-[10px] font-bold uppercase text-[#64748B]">Self-Score</p>
              <p className="tabular-mono text-base font-extrabold text-[#059669]">{masteryPct}% Ready</p>
            </div>
          )}
        </div>

        {!unlocked ? (
          <div className="fruitful-card rounded-2xl p-8 text-center space-y-5">
            <h2 className="text-3xl font-extrabold text-[#0F172A]">
              {track.title}: {track.portfolioProjects.length} Projects &amp; {questions.length} Interview Drills
            </h2>
            <p className="mx-auto max-w-lg text-sm text-[#475569]">
              Click below to inspect complete architecture steps, impact bullets, and ideal fresher/mid-level interview answers.
            </p>
            <button
              type="button"
              onClick={handleRevealAll}
              className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
            >
              <Lock className="h-4 w-4" />
              <span>Reveal Projects &amp; Q&amp;As</span>
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-[#0F172A]">
                Recruiter-Grade Project Blueprints ({track.shortTitle})
              </h2>
              <StaggerGrid className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {track.portfolioProjects.map((proj) => (
                  <StaggerItem key={proj.title}>
                    <div className="fruitful-card rounded-2xl p-5 h-full space-y-3">
                    <h3 className="text-base font-bold text-[#1A1D21]">{proj.title}</h3>
                    <p className="text-xs text-[#4B5563]">{proj.impact}</p>
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-[#6B7280]">Architecture Steps</p>
                      <ul className="mt-1 space-y-1 text-xs text-[#1A1D21]">
                        {proj.architectureSteps.map((s) => (
                          <li key={s}>· {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-2.5 text-[11px] text-[#0F172A]">
                      <strong className="text-[#059669]">Resume Bullet:</strong> {proj.resumeBullets[0]}
                    </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-extrabold text-[#1A1D21]">
                  Interview Flash-Drills ({questions.length} Qs)
                </h2>
                {confidentIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfidentIds([]);
                      setRevealedIds([]);
                    }}
                    className="tap-target inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1A1D21]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Score
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {questions.map((q, idx) => {
                  const revealed = revealedIds.includes(q.id);
                  const confident = confidentIds.includes(q.id);
                  return (
                    <div key={q.id} className="rounded-2xl border border-gray-200 bg-[#FFFFFF] p-5 shadow-xs flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                          <span className="text-[#B45309]">Q{idx + 1} · {q.difficulty}</span>
                          <span className="text-[#6B7280]">{q.keyTakeaway}</span>
                        </div>
                        <h3 className="mt-2 text-sm sm:text-base font-bold text-[#1A1D21]">{q.question}</h3>
                        {revealed && (
                          <div className="mt-3 rounded-xl border border-gray-200 bg-[#FAF8F5] p-3 text-xs leading-relaxed text-[#4B5563]">
                            {q.idealAnswerOutline}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((p) => (p.includes(q.id) ? p.filter((x) => x !== q.id) : [...p, q.id]))
                          }
                          className="tap-target flex-1 rounded-xl border border-gray-200 bg-[#FFFFFF] text-xs font-semibold text-[#1A1D21] flex items-center justify-center gap-1 hover:border-[#1446C8]"
                        >
                          <Eye className="h-3.5 w-3.5" /> {revealed ? "Hide Answer" : "Reveal Answer"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfidentIds((p) => (p.includes(q.id) ? p.filter((x) => x !== q.id) : [...p, q.id]))
                          }
                          className={`tap-target flex-1 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 ${
                            confident ? "bg-[#15803D] text-white" : "bg-[#1446C8] text-white hover:bg-[#0F37A3]"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> {confident ? "Nailed It" : "Mark Ready"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      <RecommendedToolsRail currentHref="/tools/projects-interview" />
    </div>
  );
}
