"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { AI_RISK_TARGETS } from "@/data/aiRiskTargets";
import { SKILL_MAP } from "@/data/skills";
import { saveSkillSignal } from "@/lib/sessionStore";
import { useAccessGate } from "@/context/AccessGateContext";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { TermHelp } from "@/components/TermHelp";

export default function AiRiskMeterPage() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [selectedId, setSelectedId] = useState(AI_RISK_TARGETS[0].id);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const target = AI_RISK_TARGETS.find((t) => t.id === selectedId) ?? AI_RISK_TARGETS[0];
  const visible = unlocked;

  const upA = SKILL_MAP[target.upgradeTrackSlugs[0]];
  const upB = SKILL_MAP[target.upgradeTrackSlugs[1]];
  const color = target.riskScore >= 75 ? "#DC2626" : target.riskScore >= 55 ? "#D97706" : "#15803D";
  const r = 78;
  const circ = Math.PI * r;
  const offset = circ - (target.riskScore / 100) * circ;

  const handleCheckRisk = () => {
    saveSkillSignal({ aiRiskScore: target.riskScore });
    if (unlocked) {
      setCheckedIds((p) => (p.includes(target.id) ? p : [...p, target.id]));
      recordToolActivity({
        toolId: "ai-risk-meter",
        aiRiskTarget: target.name,
        aiRiskScore: target.riskScore,
      });
      return;
    }

    openGateModal({
      sourceTool: "ai-risk-meter",
      heading: "Check Your AI Replacement Risk Score",
      subheading: `Fill once to reveal automation exposure, skill half-life, and AI-proof pivots for ${target.name}.`,
      ctaLabel: "Check My AI Risk Score Free",
      contextPayload: { aiRiskScore: target.riskScore },
      onSuccess: () => {
        setCheckedIds((p) => (p.includes(target.id) ? p : [...p, target.id]));
        recordToolActivity({
          toolId: "ai-risk-meter",
          aiRiskTarget: target.name,
          aiRiskScore: target.riskScore,
        });
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="berry"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Dark modern engineering workstation backdrop"
        eyebrow="Tool 06 · Automation Exposure"
        titlePre="AI Replacement Risk &"
        titleAccent="Half-Life Meter"
        description="Select your Indian degree or current role below, then check automation probability and safe AI-proof upgrades."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "AI Risk Meter" },
        ]}
        stats={[
          { label: "Roles Indexed", value: AI_RISK_TARGETS.length },
          { label: "Cycle", raw: "2026–27" },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-2">
            {AI_RISK_TARGETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`tap-target w-full flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors duration-150 ${
                  item.id === target.id
                    ? "border-[#1446C8] bg-[#EFF6FF]"
                    : "border-gray-200 bg-[#FFFFFF] hover:border-[#1446C8]"
                }`}
              >
                <div>
                  <span className="block text-sm font-bold text-[#1A1D21]">{item.name}</span>
                  <span className="font-mono text-[11px] text-[#6B7280]">{item.kind}</span>
                </div>
                <span className="tabular-mono text-xs font-bold text-[#1446C8]">
                  {unlocked && checkedIds.includes(item.id) ? `${item.riskScore}% Risk` : "Check →"}
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 fruitful-card rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            {visible ? (
              <>
                <div className="flex flex-col items-center text-center border-b border-slate-200 pb-6">
                  <span className="font-mono text-xs uppercase text-[#EA580C] font-bold">{target.kind}</span>
                  <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
                    {target.name}
                  </h2>

                  <div className="mt-5 relative flex flex-col items-center">
                    <svg width="210" height="122" viewBox="0 0 210 122">
                      <path d="M 27 104 A 78 78 0 0 1 183 104" fill="none" stroke="#E2E8F0" strokeWidth="16" strokeLinecap="round" />
                      <motion.path
                        d="M 27 104 A 78 78 0 0 1 183 104"
                        fill="none"
                        stroke={color}
                        strokeWidth="16"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: offset }}
                        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                    <div className="-mt-12 text-center">
                      <p className="tabular-mono text-4xl font-extrabold text-[#0F172A]">{target.riskScore}%</p>
                      <p className="font-mono text-xs font-bold uppercase" style={{ color }}>
                        {target.riskBand} AI Risk
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#1A1D21]">
                    <TermHelp term="Skill Half-Life" compact />: {target.skillHalfLifeYears} Years Before Tool Obsolescence
                  </p>

                  <p className="mt-4 text-sm text-[#4B5563] leading-relaxed">{target.verdict}</p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-4">
                    <p className="text-xs font-bold text-[#DC2626]">Tasks Automated Fastest</p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#1A1D21]">
                      {target.automatedTasks.map((t) => (
                        <li key={t}>· {t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-4">
                    <p className="text-xs font-bold text-[#15803D]">Human-Safe Capabilities</p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#1A1D21]">
                      {target.humanSafeTasks.map((t) => (
                        <li key={t} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D] shrink-0 mt-0.5" /> {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-xs font-bold uppercase text-[#6B7280]">
                    Recommended AI-Proof Pivot Tracks
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">{target.upgradeRationale}</p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[upA, upB].filter(Boolean).map((sk) => (
                      <Link
                        key={sk.slug}
                        href={`/skills/${sk.slug}`}
                        className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-4 hover:border-[#1446C8] transition-colors duration-150"
                      >
                        <div className="flex justify-between font-mono text-[10px] font-bold text-[#15803D]">
                          <span>{sk.aiSafetyScore}% AI-SAFE · {sk.skillHalfLifeYears}Y</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#1446C8]" />
                        </div>
                        <p className="mt-1 font-bold text-[#1446C8]">{sk.title}</p>
                        <p className="mt-0.5 tabular-mono text-xs text-[#4B5563]">
                          ₹{sk.salaryLpa.fresher[0]}–{sk.salaryLpa.fresher[1]} LPA
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-10 text-center space-y-5">
                <span className="font-mono text-xs uppercase text-[#B45309] font-bold">{target.kind} Selected</span>
                <h2 className="text-3xl font-extrabold text-[#1A1D21]">
                  {target.name}
                </h2>
                <p className="mx-auto max-w-md text-sm text-[#4B5563]">
                  Click below to calculate AI automation risk %, estimated skill half-life, and top 2 safe Indian career upgrades.
                </p>
                <div className="tabular-mono text-2xl font-extrabold text-[#1A1D21]">
                  AI Risk: ██% · Half-Life: █.█ Years
                </div>
                <button
                  type="button"
                  onClick={handleCheckRisk}
                  className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150 shadow-sm"
                >
                  {!unlocked && <Lock className="h-4 w-4" />}
                  <span>Check My AI Risk Score</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/ai-risk-meter" />
    </div>
  );
}
