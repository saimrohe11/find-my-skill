"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export interface DiagnosticLoaderProps {
  steps: string[];
  title?: string;
  intervalMs?: number;
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

/**
 * Branded multi-step diagnostic loader replacing generic spinners across PDF parsing,
 * Gemini Ask FMS analysis, Skill Scan calculation, GitHub auditing, and A4 PDF export.
 */
export function DiagnosticLoader({
  steps,
  title,
  intervalMs = 700,
  variant = "light",
  compact = false,
  className = "",
}: DiagnosticLoaderProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setStepIdx(0));
    if (steps.length <= 1) return () => window.cancelAnimationFrame(raf);
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, intervalMs);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [steps, intervalMs]);

  const isDark = variant === "dark";

  if (compact) {
    return (
      <div
        className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
          isDark
            ? "border-white/15 bg-white/10 text-white"
            : "border-blue-200 bg-[#EFF6FF] text-[#0F172A]"
        } ${className}`}
        role="status"
        aria-live="polite"
      >
        <span className="fms-loader-float shrink-0 flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 shadow-xs">
          <BrandLogo variant="icon-only" size="sm" />
        </span>
        <div className="min-w-0 flex-1">
          {title && (
            <p className={`text-[11px] font-bold uppercase tracking-wider font-mono ${isDark ? "text-[#FB923C]" : "text-[#1446C8]"}`}>
              {title}
            </p>
          )}
          <p className={`text-xs font-semibold truncate ${isDark ? "text-slate-100" : "text-[#0F172A]"}`}>
            {steps[stepIdx] || "Processing..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-6 text-center space-y-4 ${
        isDark
          ? "border-white/15 bg-[#0F172A]/95 text-white shadow-2xl"
          : "border-slate-200 bg-white text-[#0F172A] shadow-lg"
      } ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/30 bg-gradient-to-br from-[#EFF6FF] to-[#FFF4ED] shadow-md fms-loader-float">
        <BrandLogo variant="icon-only" size="md" />
      </div>

      {title && <h3 className="text-base sm:text-lg font-extrabold tracking-tight">{title}</h3>}

      <div className="mx-auto max-w-sm space-y-2 text-left">
        {steps.map((step, i) => {
          const done = i < stepIdx;
          const active = i === stepIdx;
          return (
            <div
              key={step}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs transition-colors ${
                active
                  ? isDark
                    ? "bg-white/10 text-white font-bold"
                    : "bg-[#EFF6FF] text-[#1446C8] font-bold"
                  : done
                    ? isDark
                      ? "text-emerald-300"
                      : "text-[#059669]"
                    : isDark
                      ? "text-slate-400"
                      : "text-slate-400"
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    active ? "bg-[#F97316]" : isDark ? "bg-slate-600" : "bg-slate-300"
                  }`}
                />
              )}
              <span>{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
