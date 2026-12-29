"use client";

import React, { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download } from "lucide-react";
import { AssessmentResult } from "@/types/skill";
import { SkillSpiderGraph } from "./SkillSpiderGraph";
import { BrandLogo } from "./BrandLogo";

export function SkillDnaCardExport({ result }: { result: AssessmentResult }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [posterFinish, setPosterFinish] = useState<"paper" | "ink">("ink");
  const topMatch = result.topMatches[0];

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: posterFinish === "paper" ? "#FAF8F5" : "#0F172A",
      });
      const link = document.createElement("a");
      link.download = `findmyskill-${result.archetype.id}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  const isInk = posterFinish === "ink";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#1A1D21]">9:16 Shareable Skill DNA Card</h3>
          <p className="text-xs text-[#6B7280]">Clean consumer-grade PNG for Instagram Stories &amp; WhatsApp Status.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 bg-[#FAF8F5] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPosterFinish("ink")}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors duration-150 ${
                posterFinish === "ink" ? "bg-[#0F172A] text-white" : "text-[#6B7280]"
              }`}
            >
              Obsidian Slate
            </button>
            <button
              type="button"
              onClick={() => setPosterFinish("paper")}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors duration-150 ${
                posterFinish === "paper" ? "bg-white text-[#1A1D21] border border-gray-200" : "text-[#6B7280]"
              }`}
            >
              Warm Cream
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="tap-target inline-flex items-center gap-2 rounded-lg bg-[#1446C8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{downloading ? "Exporting PNG..." : "Download 9:16 PNG"}</span>
          </button>
        </div>
      </div>

      {/* Capture Canvas */}
      <div className="flex justify-center">
        <div
          ref={cardRef}
          className={`w-full max-w-[360px] rounded-2xl border p-6 ${
            isInk
              ? "border-slate-800 bg-[#0F172A] text-white"
              : "border-gray-200 bg-[#FAF8F5] text-[#1A1D21]"
          }`}
          style={{ aspectRatio: "9 / 16" }}
        >
          <div className="flex h-full flex-col justify-between">
            <div>
              <div
                className={`flex items-center justify-between border-b pb-3 ${
                  isInk ? "border-white/15" : "border-slate-200"
                }`}
              >
                <BrandLogo variant={isInk ? "dark" : "light"} size="sm" />
                <span
                  className={`tabular-mono text-[11px] font-medium ${
                    isInk ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  IQ {result.skillIQScore}/300 · Top {Math.max(1, 100 - result.skillIQPercentile + 1)}%
                </span>
              </div>

              <div className="mt-4">
                <p
                  className={`font-mono text-[10px] uppercase tracking-widest ${
                    isInk ? "text-[#F59E0B]" : "text-[#B45309]"
                  }`}
                >
                  2026–27 Skill DNA Profile
                </p>
                <h4 className="mt-1 text-2xl font-extrabold tracking-tight leading-tight">
                  {result.archetype.name}
                </h4>
                <p
                  className={`mt-1.5 text-xs leading-relaxed ${
                    isInk ? "text-slate-300" : "text-[#4B5563]"
                  }`}
                >
                  {result.archetype.tagline}
                </p>
              </div>
            </div>

            <div className="my-1">
              <SkillSpiderGraph
                userVector={result.userVector}
                targetVector={topMatch.track.vector}
                userLabel="My Profile"
                targetLabel={topMatch.track.shortTitle}
                size={235}
                variant={isInk ? "dark-stage" : "light"}
                hideInspector
              />
            </div>

            <div className="space-y-3">
              <div
                className={`grid grid-cols-2 divide-x rounded-xl border ${
                  isInk
                    ? "divide-white/15 border-white/15 bg-white/5"
                    : "divide-gray-200 border-gray-200 bg-white"
                }`}
              >
                <div className="p-2.5">
                  <p className={`text-[10px] uppercase font-mono ${isInk ? "text-slate-400" : "text-[#6B7280]"}`}>
                    Top Track
                  </p>
                  <p className="mt-0.5 text-xs font-bold truncate">{topMatch.track.shortTitle}</p>
                  <p className={`tabular-mono text-base font-bold ${isInk ? "text-[#22D3EE]" : "text-[#1446C8]"}`}>
                    {topMatch.matchPercentage}% Fit
                  </p>
                </div>
                <div className="p-2.5">
                  <p className={`text-[10px] uppercase font-mono ${isInk ? "text-slate-400" : "text-[#6B7280]"}`}>
                    AI Safety
                  </p>
                  <p className="mt-0.5 text-xs font-bold">
                    {topMatch.track.aiSafetyScore >= 60 ? "AI Resilient" : "Pivot Ready"}
                  </p>
                  <p className={`tabular-mono text-base font-bold ${isInk ? "text-[#34D399]" : "text-[#15803D]"}`}>
                    {topMatch.track.aiSafetyScore}% Safe
                  </p>
                </div>
              </div>

              <div
                className={`flex items-center justify-between border-t pt-2.5 text-[10px] font-mono ${
                  isInk ? "border-white/15 text-slate-400" : "border-gray-200 text-[#6B7280]"
                }`}
              >
                <span>{result.intake.educationStatus}</span>
                <span>findmyskills</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
