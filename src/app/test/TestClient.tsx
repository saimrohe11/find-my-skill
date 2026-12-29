"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, Volume2, VolumeX } from "lucide-react";
import { ASSESSMENT_QUESTIONS } from "@/data/questions";
import { AXIS_META } from "@/data/skills";
import {
  computeUserSkillVectors,
  DEEP_STEP_TARGET,
  evaluateSkillAssessment,
  pickNextAdaptiveQuestion,
  QUICK_STEP_TARGET,
} from "@/lib/skillEngine";
import { saveAssessmentResult } from "@/lib/sessionStore";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { BrandLogo } from "@/components/BrandLogo";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { SkillSpiderGraph } from "@/components/SkillSpiderGraph";
import { ScrollReveal } from "@/components/motion/ScrollPrimitives";
import { playTickClick, useMicroAudio } from "@/lib/microAudio";
import {
  AssessmentIntake,
  AudienceChipId,
  CodingComfort,
  PrimaryPriority,
  TimelineHorizon,
} from "@/types/skill";

const AUDIENCE_MAP: Record<AudienceChipId, { label: string; status: string; desc: string }> = {
  "12th": { label: "After 12th", status: "12th Student", desc: "Commerce, Science, or Arts" },
  "commerce-arts": { label: "B.Com / BA / BBA", status: "B.Com / BA / BBA", desc: "Or M.Com / non-tech grad" },
  "tech-grad": { label: "B.Sc IT / BCA / B.Tech", status: "B.Sc IT / BCA", desc: "Computer Science or IT grad" },
  switcher: { label: "Non-IT to IT Switch", status: "Working Professional", desc: "Switching from Ops/BPO/Sales" },
};

const PRIORITY_OPTIONS: Array<{ id: PrimaryPriority; title: string; desc: string }> = [
  { id: "fast-job-6m", title: "Fastest Job in 6 Months", desc: "Practical high-hiring track quickly" },
  { id: "high-ceiling-5y", title: "Highest 5-Yr Salary", desc: "Maximizing ₹15L–₹35L growth potential" },
  { id: "ai-proof-career", title: "Most AI-Proof Skill", desc: "Safe from automation over 5+ years" },
  { id: "creative-remote", title: "Creative / Remote Flex", desc: "Design, growth & flexible modern work" },
];

function SkillTestInner() {
  const router = useRouter();
  const { enabled: audioEnabled, toggle: toggleAudio } = useMicroAudio();
  const searchParams = useSearchParams();
  const audParam = searchParams.get("audience") as AudienceChipId | null;
  const initialAud: AudienceChipId = audParam && AUDIENCE_MAP[audParam] ? audParam : "commerce-arts";

  const [step, setStep] = useState<"setup" | "questions" | "deep-upsell" | "synthesizing">(
    audParam ? "questions" : "setup"
  );
  const [mode, setMode] = useState<"quick" | "deep">("quick");
  const [intake, setIntake] = useState<AssessmentIntake>({
    audience: initialAud,
    educationStatus: AUDIENCE_MAP[initialAud].status,
    codingComfort: initialAud === "tech-grad" ? "low-code" : "no-code",
    timeline: "6-12-months",
    priority: "fast-job-6m",
  });

  // Initialize first adaptive scenario immediately
  const [questionHistory, setQuestionHistory] = useState<string[]>(() => {
    const first = pickNextAdaptiveQuestion(
      {
        audience: initialAud,
        educationStatus: AUDIENCE_MAP[initialAud].status,
        codingComfort: initialAud === "tech-grad" ? "low-code" : "no-code",
        timeline: "6-12-months",
        priority: "fast-job-6m",
      },
      {},
      [],
      "quick"
    );
    return first ? [first.id] : [];
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showWhy, setShowWhy] = useState(false);
  const [diagnosticMsg, setDiagnosticMsg] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  const totalTarget = mode === "deep" ? DEEP_STEP_TARGET : QUICK_STEP_TARGET;
  const currentQuestionId = questionHistory[currentIndex];
  const currentQuestion = ASSESSMENT_QUESTIONS.find((q) => q.id === currentQuestionId);
  const answeredCount = Object.keys(answers).length;

  const progressPct =
    step === "setup"
      ? 6
      : step === "deep-upsell" || step === "synthesizing"
        ? 100
        : Math.min(98, Math.round(((currentIndex + 1) / totalTarget) * 100));

  const liveSignals = useMemo(
    () => computeUserSkillVectors(answers, intake),
    [answers, intake]
  );

  const topLiveAxis = useMemo(() => {
    const sorted = [...AXIS_META].sort(
      (a, b) => liveSignals.userVector[b.key] - liveSignals.userVector[a.key]
    );
    return sorted[0];
  }, [liveSignals.userVector]);

  const finishAndGo = (finalMode: "quick" | "deep", finalAnswers: Record<string, string>) => {
    const result = evaluateSkillAssessment(finalAnswers, intake, finalMode);
    saveAssessmentResult(result);
    setStep("synthesizing");
    setTimeout(() => {
      router.push("/results");
    }, 1150);
  };

  const resetAdaptiveQueueFromSetup = (nextIntake: AssessmentIntake, nextMode: "quick" | "deep") => {
    const first = pickNextAdaptiveQuestion(nextIntake, {}, [], nextMode);
    setAnswers({});
    setQuestionHistory(first ? [first.id] : []);
    setCurrentIndex(0);
    setShowWhy(false);
  };

  const selectOption = (optionId: string) => {
    if (!currentQuestion) return;
    playTickClick();
    const updatedAnswers = { ...answers, [currentQuestion.id]: optionId };
    setAnswers(updatedAnswers);
    setDiagnosticMsg(currentQuestion.diagnosticFeedback);
    setPulseKey((k) => k + 1);
    setShowWhy(false);

    try {
      localStorage.setItem("fms_test_draft_v2", JSON.stringify({ answers: updatedAnswers, intake, mode }));
    } catch {
      // ignore
    }

    // If revisiting an earlier question in history, advance to the next recorded slot if present
    if (currentIndex + 1 < questionHistory.length) {
      setTimeout(() => setCurrentIndex((i) => i + 1), 150);
      return;
    }

    const nextQ = pickNextAdaptiveQuestion(intake, updatedAnswers, questionHistory, mode);
    if (nextQ) {
      setTimeout(() => {
        setQuestionHistory((prev) => (prev.includes(nextQ.id) ? prev : [...prev, nextQ.id]));
        setCurrentIndex((i) => i + 1);
      }, 160);
    } else if (mode === "quick") {
      setTimeout(() => setStep("deep-upsell"), 150);
    } else {
      finishAndGo("deep", updatedAnswers);
    }
  };

  const handleStartQuestions = () => {
    if (questionHistory.length === 0 || answeredCount === 0) {
      resetAdaptiveQueueFromSetup(intake, mode);
    }
    setStep("questions");
  };

  const handleUpgradeToDeep = () => {
    const nextMode = "deep" as const;
    setMode(nextMode);
    const nextQ = pickNextAdaptiveQuestion(intake, answers, questionHistory, nextMode);
    if (nextQ) {
      setQuestionHistory((prev) => [...prev, nextQ.id]);
      setCurrentIndex(questionHistory.length);
      setStep("questions");
    } else {
      finishAndGo("deep", answers);
    }
  };

  useEffect(() => {
    if (step !== "questions" || !currentQuestion) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 5 && currentQuestion.options[num - 1]) {
        e.preventDefault();
        selectOption(currentQuestion.options[num - 1].id);
      } else if (e.key === "Enter" && answers[currentQuestion.id]) {
        e.preventDefault();
        selectOption(answers[currentQuestion.id]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="cobalt"
        bgImage="/images/scan-studio-bg.webp"
        bgAlt="Focused modern Indian study desk at evening twilight"
        eyebrow="Adaptive Multi-Stage Skill Scan"
        titlePre="Map Your Skill DNA"
        titleAccent="In Plain English"
        description="Real Indian scenarios tailored to your degree & coding comfort. No technical jargon, plus a guilt-free 'Not sure yet' option whenever you want it."
        stats={[
          { label: "Quick Scan", value: QUICK_STEP_TARGET, suffix: " Scenarios" },
          { label: "Deep IQ", value: DEEP_STEP_TARGET, suffix: " Scenarios" },
          { label: "Skill Tracks", value: 24, suffix: " Ranked" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        {/* Progress Bar */}
        <ScrollReveal y={14} className="mb-6">
          <div className="fruitful-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogo variant="icon-only" size="sm" animated />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
                    {mode === "quick" ? "Adaptive Quick Skill Scan" : "Deep Skill IQ Calibration"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {step === "setup"
                      ? "Stage 1 · 15-sec Context Calibration"
                      : `${answeredCount} of ${totalTarget} scenarios answered · Keys 1–5 supported`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAudio}
                  aria-label={audioEnabled ? "Mute tactile SFX" : "Enable tactile SFX"}
                  title={audioEnabled ? "Tactile click sound ON" : "Enable soft click sound"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-[#FAF8F4] text-slate-600 hover:border-[#1446C8] hover:text-[#1446C8] transition-colors"
                >
                  {audioEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#1446C8]" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
                <span className="tabular-mono rounded-full bg-[#EFF6FF] border border-blue-200 px-3 py-1 text-xs font-extrabold text-[#1446C8]">
                  {progressPct}% Complete
                </span>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full siri-gradient-bg transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Studio Card */}
          <div className="lg:col-span-8">
            {step === "setup" && (
              <div className="fruitful-card rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                    Stage 1 · Context Calibration
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                    Tell Us Your Background So Questions Adapt to You
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    A B.Com student who dislikes coding won&rsquo;t get compiler questions—we adapt every scenario automatically.
                  </p>
                </div>

                {/* Mode Choice */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("quick");
                      resetAdaptiveQueueFromSetup(intake, "quick");
                    }}
                    className={`tap-target rounded-2xl border p-4 text-left transition-colors duration-150 ${
                      mode === "quick"
                        ? "border-[#1446C8] bg-[#EFF6FF]"
                        : "border-slate-200 bg-[#FAF8F4] hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#0F172A]">3-Min Quick Adaptive Scan</span>
                      <span className="font-mono text-[11px] font-bold text-[#1446C8]">{QUICK_STEP_TARGET} Cards</span>
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">Everyday scenarios tailored to your background &amp; coding preference.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode("deep");
                      resetAdaptiveQueueFromSetup(intake, "deep");
                    }}
                    className={`tap-target rounded-2xl border p-4 text-left transition-colors duration-150 ${
                      mode === "deep"
                        ? "border-[#059669] bg-[#ECFDF5]"
                        : "border-slate-200 bg-[#FAF8F4] hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#0F172A]">Deep Skill IQ Mode</span>
                      <span className="font-mono text-[11px] font-bold text-[#059669]">{DEEP_STEP_TARGET} Cards</span>
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">Adds 8 real-world judgment puzzles for 0–300 Skill IQ percentile.</p>
                  </button>
                </div>

                {/* 1. Education Background */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    1. Your Current Education / Stage
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {(Object.keys(AUDIENCE_MAP) as AudienceChipId[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          const next = { ...intake, audience: k, educationStatus: AUDIENCE_MAP[k].status };
                          setIntake(next);
                          resetAdaptiveQueueFromSetup(next, mode);
                        }}
                        className={`tap-target rounded-xl border p-3 text-left transition-colors duration-150 ${
                          intake.audience === k
                            ? "border-[#1446C8] bg-[#1446C8] text-white"
                            : "border-slate-200 bg-white text-[#0F172A] hover:border-[#1446C8]"
                        }`}
                      >
                        <p className="text-xs font-bold">{AUDIENCE_MAP[k].label}</p>
                        <p className={`mt-0.5 text-[11px] ${intake.audience === k ? "text-blue-100" : "text-slate-500"}`}>
                          {AUDIENCE_MAP[k].desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Coding Comfort */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    2. Honest Coding Preference
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {([
                      { id: "no-code", title: "Zero Coding / Keep It Low", desc: "Excel, BI, Design, Marketing, Ads, Ops" },
                      { id: "low-code", title: "Open to Basic Code / SQL", desc: "Data Analytics, Cyber, QA, Business BI" },
                      { id: "loves-coding", title: "Love Building With Code", desc: "Full-Stack Apps, ML/AI, Cloud DevOps" },
                    ] as Array<{ id: CodingComfort; title: string; desc: string }>).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          const next = { ...intake, codingComfort: c.id };
                          setIntake(next);
                          resetAdaptiveQueueFromSetup(next, mode);
                        }}
                        className={`tap-target rounded-xl border p-3 text-left transition-colors duration-150 ${
                          intake.codingComfort === c.id
                            ? "border-[#FDBA74] bg-[#FFF4ED]"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#0F172A]">{c.title}</p>
                        <p className="mt-1 text-[11px] text-[#475569]">{c.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Primary Goal + Timeline */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                  <div className="md:col-span-7">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      3. What Matters Most to You Right Now?
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PRIORITY_OPTIONS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setIntake((prev) => ({ ...prev, priority: p.id }))}
                          className={`tap-target rounded-xl border p-3 text-left transition-colors duration-150 ${
                            intake.priority === p.id
                              ? "border-[#1446C8] bg-[#EFF6FF]"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0F172A]">{p.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#475569]">{p.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-5">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      4. Job-Ready Target Timeline
                    </span>
                    <div className="grid grid-cols-1 gap-2">
                      {([
                        { id: "3-6-months", label: "3–6 Months (Fastest Pivot)" },
                        { id: "6-12-months", label: "6–12 Months (Solid Depth)" },
                        { id: "1-2-years", label: "1–2 Years (Deep Specialization)" },
                      ] as Array<{ id: TimelineHorizon; label: string }>).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setIntake((p) => ({ ...p, timeline: t.id }))}
                          className={`tap-target rounded-xl border px-3 text-left text-xs font-semibold transition-colors duration-150 ${
                            intake.timeline === t.id
                              ? "border-[#1446C8] bg-[#1446C8] text-white"
                              : "border-slate-200 bg-white text-[#475569] hover:border-[#1446C8]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartQuestions}
                  className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-6 py-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors duration-150 shadow-sm"
                >
                  <span>Begin Adaptive Question 1 of {totalTarget}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {step === "questions" && currentQuestion && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentQuestion.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="fruitful-card rounded-2xl p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#FDBA74] bg-[#FFF4ED] px-3 py-1 font-mono text-[11px] font-bold text-[#C2410C]">
                        Step {currentIndex + 1} / {totalTarget} · {currentQuestion.categoryTag}
                      </span>
                      {currentQuestion.whyWeAsk && (
                        <button
                          type="button"
                          onClick={() => setShowWhy((v) => !v)}
                          aria-expanded={showWhy}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#1446C8] hover:text-[#1446C8]"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>Why we ask this</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep("setup")}
                      className="text-xs font-semibold text-[#1446C8] hover:underline"
                    >
                      Edit Background ({AUDIENCE_MAP[intake.audience].label})
                    </button>
                  </div>

                  {showWhy && currentQuestion.whyWeAsk && (
                    <div className="mt-3 rounded-xl border border-blue-200 bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A8A]">
                      <strong>Why we ask:</strong> {currentQuestion.whyWeAsk}
                    </div>
                  )}

                  <h2 className="mt-5 text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-snug">
                    {currentQuestion.prompt}
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-500">{currentQuestion.contextHint}</p>

                  <div className="mt-6 space-y-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const selected = answers[currentQuestion.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => selectOption(opt.id)}
                          className={`tap-target w-full rounded-xl border p-4 text-left transition-colors duration-150 flex items-start gap-3.5 ${
                            selected
                              ? "border-[#1446C8] bg-[#EFF6FF]"
                              : opt.isNeutralSkip
                                ? "border-dashed border-slate-300 bg-[#FAF8F4]/80 hover:border-[#1446C8]"
                                : "border-slate-200 bg-white hover:border-[#1446C8] hover:bg-[#FAF8F4]"
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                              selected
                                ? "border-[#1446C8] bg-[#1446C8] text-white"
                                : "border-slate-200 bg-[#FAF8F4] text-slate-600"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <p className={`text-sm sm:text-base font-bold ${opt.isNeutralSkip ? "text-slate-700" : "text-[#0F172A]"}`}>
                              {opt.label}
                            </p>
                            {opt.sublabel && <p className="mt-0.5 text-xs text-[#475569]">{opt.sublabel}</p>}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentIndex === 0) setStep("setup");
                        else setCurrentIndex((i) => Math.max(0, i - 1));
                      }}
                      className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-[#0F172A] hover:border-[#1446C8]"
                    >
                      <ArrowLeft className="h-4 w-4" /> Previous
                    </button>

                    {answers[currentQuestion.id] && (
                      <button
                        type="button"
                        onClick={() => selectOption(answers[currentQuestion.id])}
                        className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#1446C8] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Next <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            )}

            {step === "deep-upsell" && (
              <div className="fruitful-card rounded-2xl p-6 sm:p-8 text-center space-y-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200 px-3 py-1 font-mono text-[11px] font-bold text-[#059669]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {QUICK_STEP_TARGET} Adaptive Scenarios Mapped
                </span>
                <h2 className="text-3xl font-extrabold tracking-tight text-[#0F172A]">
                  Your Skill DNA Is Ready to Reveal
                </h2>
                <p className="mx-auto max-w-lg text-sm text-[#475569]">
                  Generate your Personalized 6-Axis Spider Graph &amp; Top 5 Matches right now, or answer 8 quick situational puzzles for sharper Skill IQ calibration.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => finishAndGo("quick", answers)}
                    className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-6 py-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors duration-150 shadow-sm"
                  >
                    Reveal My Skill DNA &amp; Spider Graph <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleUpgradeToDeep}
                    className="tap-target inline-flex items-center justify-center rounded-xl border border-slate-200 bg-[#FAF8F4] px-6 py-4 text-sm font-semibold text-[#0F172A] hover:border-[#1446C8]"
                  >
                    +8 Deep IQ Judgment Cards
                  </button>
                </div>
              </div>
            )}

            {step === "synthesizing" && (
              <DiagnosticLoader
                title="Building Your 6-Axis Skill DNA..."
                steps={[
                  "Normalizing 6 market axes across your scenario choices...",
                  "Scoring 24+ Indian tracks against your coding comfort...",
                  "Checking 2026–27 fresher LPA bands & AI resilience...",
                ]}
              />
            )}
          </div>

          {/* Right Sticky Live Breathing Spider Radar Monitor */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#0B1120] to-[#131B31] p-5 text-white shadow-2xl border border-slate-800 space-y-4">
              <div className="absolute top-0 inset-x-0 h-[2px] siri-gradient-bg" />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <motion.div
                    key={pulseKey}
                    initial={{ scale: 1.15 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.35 }}
                  >
                    <BrandLogo variant="icon-only" size="sm" animated />
                  </motion.div>
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#22D3EE]">
                      Live Diagnostic Radar
                    </p>
                    <p className="text-xs font-bold text-white">Real-Time Skill Web</p>
                  </div>
                </div>
                <span className="tabular-mono rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#FB923C]">
                  {answeredCount} signals
                </span>
              </div>

              <div className="flex justify-center">
                <SkillSpiderGraph
                  userVector={liveSignals.userVector}
                  userLabel="Live Signal"
                  size={250}
                  variant="dark-stage"
                  hideInspector
                />
              </div>

              <div className="rounded-xl border border-white/15 bg-white/5 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#34D399]">
                    Live Clue
                  </p>
                  {answeredCount > 0 && topLiveAxis && (
                    <span className="font-mono text-[10px] font-bold text-[#22D3EE]">
                      Leading: {topLiveAxis.shortLabel} ({liveSignals.userVector[topLiveAxis.key]})
                    </span>
                  )}
                </div>
                <p className="text-slate-200 leading-relaxed">
                  {diagnosticMsg ||
                    `Strongest early tilt toward ${topLiveAxis?.shortLabel || "Data & Logic"}—pick a scenario option to watch the web morph live.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TestPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Loading Adaptive Skill IQ Scan...</div>}>
      <SkillTestInner />
    </Suspense>
  );
}
