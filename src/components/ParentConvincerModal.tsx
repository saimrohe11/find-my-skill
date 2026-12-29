"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Download, ImageDown, Lock, MessageSquare, ShieldCheck, Users, X } from "lucide-react";
import { toPng } from "html-to-image";
import { SkillTrackProfile } from "@/types/skill";
import { BrandLogo } from "./BrandLogo";
import { DiagnosticLoader } from "./DiagnosticLoader";
import { useToast } from "./ToastProvider";
import { buildParentWhatsappUrl, PARENT_I18N, ParentLanguage } from "@/lib/parentReportI18n";
import { useAccessGate } from "@/context/AccessGateContext";
import { trackEvent } from "@/lib/analyticsTracker";

const HIRING_COMPANIES = ["TCS", "Infosys", "Jio", "Accenture", "Flipkart", "HDFC / FinTech", "SaaS Startups"];

export interface ParentConvincerModalProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  qualification: string;
  city: string;
  track: SkillTrackProfile;
}

export function ParentConvincerModal({
  open,
  onClose,
  studentName,
  qualification,
  city,
  track,
}: ParentConvincerModalProps) {
  const reduced = useReducedMotion();
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const { showToast } = useToast();
  const [lang, setLang] = useState<ParentLanguage>("en");
  const [exporting, setExporting] = useState<"pdf" | "png" | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copy = PARENT_I18N[lang];
  const displayStudent = studentName.trim() || "Student Profile";
  const displayCity = city.trim() || "Mumbai / India";
  const displayQual = qualification.trim() || "Undergraduate / Fresher";

  const recordParentIntent = (chosenLang: ParentLanguage, channel: string) => {
    void trackEvent("parent_report_generated", `Parent Report (${chosenLang.toUpperCase()} · ${channel}): ${track.shortTitle}`, {
      toolId: "parent-convincer",
      language: chosenLang,
      channel,
      trackSlug: track.slug,
    });
    if (unlocked) {
      recordToolActivity({
        toolId: "parent-convincer",
        parentReportGenerated: true,
        parentReportLanguage: chosenLang,
      });
    }
  };

  const runWithGate = (actionFn: () => Promise<void> | void, channel: string) => {
    if (unlocked) {
      recordParentIntent(lang, channel);
      void actionFn();
      return;
    }
    openGateModal({
      sourceTool: "parent-convincer",
      heading: "Unlock Your 1-Page Parent Clarity PDF & WhatsApp Brief",
      subheading: "Submit once free to download crystal-clear English, Hindi, or Marathi Parent Briefs anytime.",
      ctaLabel: "Unlock Parent Report Free",
      contextPayload: {
        top3Skills: [track.title],
        parentReportGenerated: true,
        parentReportLanguage: lang,
      },
      onSuccess: () => {
        recordParentIntent(lang, channel);
        void actionFn();
      },
    });
  };

  const capturePngDataUrl = async (): Promise<string | null> => {
    if (!sheetRef.current) return null;
    try {
      return await toPng(sheetRef.current, {
        pixelRatio: 2,
        backgroundColor: "#FFFFFF",
        cacheBust: true,
      });
    } catch {
      return null;
    }
  };

  const handleDownloadPdf = async () => {
    setExporting("pdf");
    try {
      const dataUrl = await capturePngDataUrl();
      if (!dataUrl) return;
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
      doc.addImage(dataUrl, "PNG", 0, 0, 210, 297);
      doc.save(`FindMySkills_Parent_Brief_${lang.toUpperCase()}.pdf`);
      showToast({
        title: "Parent Clarity PDF Downloaded",
        description: `1-page ${PARENT_I18N[lang].tabLabel} family brief saved cleanly.`,
        tone: "success",
      });
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExporting("png");
    try {
      const dataUrl = await capturePngDataUrl();
      if (!dataUrl) return;
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `FindMySkills_Parent_Brief_${lang.toUpperCase()}.png`;
      a.click();
      showToast({
        title: "WhatsApp Image Saved",
        description: `Shareable ${PARENT_I18N[lang].tabLabel} image ready for family WhatsApp.`,
        tone: "success",
      });
    } finally {
      setExporting(null);
    }
  };

  const waHref = buildParentWhatsappUrl({
    lang,
    studentName: displayStudent,
    track,
    city: displayCity,
    shareOrigin: typeof window !== "undefined" ? window.location.origin : "https://findmyskill-in.web.app",
  });

  const maxSalary = Math.max(track.salaryLpa.fiveYear[1], 16);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share Career Clarity Report With Parents"
    >
      <div
        className="my-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-[#FAF8F4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Controls */}
        <div className="border-b border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4ED] text-[#EA580C] border border-orange-200">
              <Users className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0F172A]">
                Parent Convincer — 1-Page Executive Brief
              </h2>
              <p className="text-[11px] text-slate-500">
                Zero jargon · Instant English / हिंदी / मराठी switch with lossless Devanagari PDF export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(["en", "hi", "mr"] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`relative rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? "border-transparent text-white"
                      : "border-slate-200 bg-[#FAF8F4] text-[#0F172A] hover:border-[#1446C8]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="parent-lang-pill"
                      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#1446C8] -z-10"
                    />
                  )}
                  <span className="relative z-10">{PARENT_I18N[code].tabLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close parent report modal"
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-[#FAF8F4] text-slate-600 hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Action Strip */}
        <div className="bg-[#EEF2FF] border-b border-blue-200/70 px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-xs font-semibold text-[#0A36B6]">
            Preview ready below — share cleanly on family WhatsApp or print A4 for discussion.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => runWithGate(handleDownloadPdf, "pdf")}
              className="tap-target inline-flex items-center gap-1.5 rounded-lg bg-[#1446C8] hover:bg-[#0F37A3] px-3.5 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-60"
            >
              {!unlocked && <Lock className="h-3.5 w-3.5" />}
              <Download className="h-3.5 w-3.5" />
              <span>{exporting === "pdf" ? "Generating PDF..." : "Download 1-Page Parent PDF"}</span>
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => runWithGate(handleDownloadPng, "png")}
              className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0F172A]"
            >
              <ImageDown className="h-3.5 w-3.5 text-[#EA580C]" />
              <span>{exporting === "png" ? "Saving PNG..." : "Download WhatsApp Image (PNG)"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                runWithGate(() => {
                  window.open(waHref, "_blank", "noopener,noreferrer");
                  showToast({
                    title: "Parent Brief Ready for WhatsApp",
                    description: "Localized summary drafted cleanly for family chat.",
                    tone: "success",
                  });
                }, "whatsapp")
              }
              className="tap-target inline-flex items-center gap-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] px-3.5 py-2 text-xs font-bold text-white"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Send Summary on WhatsApp</span>
            </button>
          </div>
        </div>

        {exporting && (
          <div className="px-5 pt-3">
            <DiagnosticLoader
              compact
              title="Preparing Devanagari Export"
              steps={[
                "Rasterizing high-DPI A4 parent sheet...",
                "Embedding crisp Noto Sans glyphs...",
                "Packaging file for download...",
              ]}
            />
          </div>
        )}

        {/* Crisp 1-Page Printable A4 Preview Sheet (captured cleanly via html-to-image for Unicode accuracy) */}
        <div className="p-4 sm:p-6 overflow-x-auto flex justify-center">
          <div
            ref={sheetRef}
            className="font-devanagari w-[794px] shrink-0 bg-white border border-slate-200 shadow-lg rounded-xl overflow-hidden text-[#0F172A]"
          >
            {/* Official Dark Navy Top Header */}
            <div className="bg-[#0B1120] px-8 py-6 text-white flex items-center justify-between gap-4 border-b-4 border-[#F97316]">
              <div>
                <BrandLogo variant="dark" size="sm" />
                <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FB923C]">
                  {copy.headerBadge}
                </p>
                <h3 className="text-xl font-extrabold text-white mt-0.5">{copy.headerTitle}</h3>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-right shrink-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">{copy.p3SafeLabel}</p>
                <p className="tabular-mono text-2xl font-extrabold text-[#34D399]">{track.aiSafetyScore}%</p>
              </div>
            </div>

            <div className="p-8 space-y-6">
              {/* Student Snapshot Strip */}
              <div className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-[#FAF8F4] p-4">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">{copy.studentLabel}</p>
                  <p className="text-sm font-extrabold text-[#0F172A] mt-0.5">{displayStudent}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">{copy.qualificationLabel}</p>
                  <p className="text-sm font-extrabold text-[#0F172A] mt-0.5">{displayQual}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">{copy.cityLabel}</p>
                  <p className="text-sm font-extrabold text-[#1446C8] mt-0.5">{displayCity}</p>
                </div>
              </div>

              {/* Recommended Track Explanation */}
              <div className="rounded-xl border border-blue-200 bg-[#EFF6FF]/60 p-5 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1446C8]">
                  {copy.trackHeading}
                </p>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-xl font-extrabold text-[#0F172A]">{track.title}</h4>
                  <span className="rounded-full bg-white border border-blue-200 px-3 py-0.5 text-xs font-bold text-[#0A36B6]">
                    {track.codingLabel} · {track.timeToFirstJobMonths[0]}–{track.timeToFirstJobMonths[1]} Mos
                  </span>
                </div>
                <p className="text-[11px] font-bold text-[#C2410C] pt-1">{copy.whatJobMeansTitle}</p>
                <p className="text-xs leading-relaxed text-slate-700">{track.tagline}</p>
              </div>

              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1.5">
                {copy.sectionTitle}
              </p>

              {/* 1. Salary Progression Bars */}
              <div className="space-y-3">
                <h5 className="text-sm font-extrabold text-[#0F172A]">{copy.p1Title}</h5>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    {
                      label: copy.p1Fresher,
                      range: `₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA`,
                      w: Math.round((track.salaryLpa.fresher[1] / maxSalary) * 100),
                      color: "bg-[#1446C8]",
                    },
                    {
                      label: copy.p1TwoYr,
                      range: `₹${track.salaryLpa.twoYear[0]}–${track.salaryLpa.twoYear[1]} LPA`,
                      w: Math.round((track.salaryLpa.twoYear[1] / maxSalary) * 100),
                      color: "bg-[#F97316]",
                    },
                    {
                      label: copy.p1FiveYr,
                      range: `₹${track.salaryLpa.fiveYear[0]}–${track.salaryLpa.fiveYear[1]} LPA`,
                      w: Math.round((track.salaryLpa.fiveYear[1] / maxSalary) * 100),
                      color: "bg-[#059669]",
                    },
                  ].map((bar) => (
                    <div key={bar.label} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                      <p className="text-[11px] font-bold text-slate-600">{bar.label}</p>
                      <p className="tabular-mono text-base font-extrabold text-[#0F172A]">{bar.range}</p>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${Math.min(100, Math.max(18, bar.w))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">{copy.p1Sub}</p>
              </div>

              {/* 2. Smart ROI Comparison Table */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="text-sm font-extrabold text-[#0F172A]">{copy.p2Title}</h5>
                  <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-[#059669]">
                    {copy.p2Highlight}
                  </span>
                </div>
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-[#FAF8F4] border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">{copy.p2ColMetric}</th>
                      <th className="py-2.5 px-3 font-bold">{copy.p2ColTrad}</th>
                      <th className="py-2.5 px-3 font-bold text-[#1446C8]">{copy.p2ColSkill}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[copy.p2TimeRow, copy.p2CostRow, copy.p2ProofRow].map((r) => (
                      <tr key={r[0]}>
                        <td className="py-2.5 px-3 font-bold text-[#0F172A]">{r[0]}</td>
                        <td className="py-2.5 px-3 text-slate-500">{r[1]}</td>
                        <td className="py-2.5 px-3 font-bold text-[#059669]">{r[2]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 3. Job Security + Hiring Companies */}
              <div className="grid grid-cols-12 gap-4 items-stretch">
                <div className="col-span-7 rounded-xl border border-emerald-200 bg-[#ECFDF5] p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#059669]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>{copy.p3Title} ({track.aiSafetyScore}%)</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{copy.p3Reassure}</p>
                </div>
                <div className="col-span-5 rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-500">{copy.p3EmployersLabel}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {HIRING_COMPANIES.map((c) => (
                      <span key={c} className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-[#0F172A]">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Clear Calm Next Step */}
              <div className="rounded-xl border border-slate-200 bg-[#0B1120] p-4 text-white space-y-1">
                <p className="text-xs font-extrabold text-[#FB923C]">{copy.nextStepTitle}</p>
                <p className="text-xs leading-relaxed text-slate-200">
                  {copy.nextStepBody(track.timeToFirstJobMonths, track.shortTitle)}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[10px] text-slate-500">
                <span>{copy.footerNote}</span>
                <span className="font-mono font-bold text-[#0A36B6]">findmyskill-in.web.app</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
