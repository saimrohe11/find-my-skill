"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, Flame, ImageDown, Lock, Play, Sparkles } from "lucide-react";
import { toPng } from "html-to-image";
import { BrutalRecruiterRoast, getBrutalRecruiterRoastWithGemini } from "@/lib/geminiService";
import { BrandLogo } from "./BrandLogo";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { playStampThud } from "@/lib/microAudio";
import { useToast } from "./ToastProvider";
import { SkillTrackProfile } from "@/types/skill";

export function BrutalRecruiterSimulator({
  resumeText,
  targetTrack,
  atsScore,
  matchedSkills,
  missingSkills,
  onApplyLineFix,
}: {
  resumeText: string;
  targetTrack: SkillTrackProfile;
  atsScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  onApplyLineFix?: (newLine: string) => void;
}) {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const { showToast } = useToast();
  const [scanning, setScanning] = useState(false);
  const [countdown, setCountdown] = useState(6.0);
  const [roast, setRoast] = useState<BrutalRecruiterRoast | null>(null);
  const [appliedIdx, setAppliedIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const roastCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!scanning) return;
    const t = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 0.15) return 0;
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(t);
  }, [scanning]);

  const startSixSecondScan = async () => {
    if (resumeText.trim().length < 25) return;
    setScanning(true);
    setCountdown(6.0);
    setRoast(null);

    const roastPromise = getBrutalRecruiterRoastWithGemini({
      targetTitle: targetTrack.title,
      targetTools: targetTrack.coreTools,
      resumeText,
      atsScore,
      matchedSkills,
      missingSkills,
    });

    const minAnim = new Promise((r) => setTimeout(r, 2200));
    const [result] = await Promise.all([roastPromise, minAnim]);

    setCountdown(0);
    setScanning(false);
    setRoast(result);
    playStampThud();

    void trackEvent("brutal_roast_run", `6-Sec Brutal Scan (${targetTrack.shortTitle}): ${result.verdictStamp}`, {
      toolId: "brutal-recruiter-roast",
      verdict: result.verdictStamp,
      survivalSeconds: result.survivalSeconds,
      atsScore,
    });

    if (unlocked) {
      recordToolActivity({
        toolId: "brutal-recruiter-roast",
        brutalRoastRun: true,
        atsSurvivalVerdict: result.verdictStamp,
        topRejectionReason: result.topRejectionReason,
      });
    }
  };

  const handleUnlockRoast = () => {
    if (!roast) return;
    openGateModal({
      sourceTool: "brutal-recruiter-roast",
      heading: "Unlock Your Full Brutal Recruiter Roast & 1-Click Resume Fixes",
      subheading: "Submit once free to reveal exact before-and-after bullet rewrites and download your 9:16 Recruiter Roast Card.",
      ctaLabel: "Unlock Fixes & Roast Card Free",
      contextPayload: {
        top3Skills: [targetTrack.title],
        resumeMatchScore: atsScore,
        brutalRoastRun: true,
        atsSurvivalVerdict: roast.verdictStamp,
        topRejectionReason: roast.topRejectionReason,
      },
      onSuccess: () => {
        recordToolActivity({
          toolId: "brutal-recruiter-roast",
          brutalRoastRun: true,
          atsSurvivalVerdict: roast.verdictStamp,
          topRejectionReason: roast.topRejectionReason,
        });
      },
    });
  };

  const downloadRoastCard = async () => {
    if (!roastCardRef.current) return;
    setDownloadingCard(true);
    try {
      const dataUrl = await toPng(roastCardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `FindMySkills_Recruiter_Roast_${targetTrack.slug}.png`;
      a.click();
      void trackEvent("share_card_exported", `9:16 Brutal Roast Card Exported (${targetTrack.shortTitle})`, {
        toolId: "brutal-recruiter-roast",
      });
      showToast({
        title: "9:16 Recruiter Roast Card Saved",
        description: `${targetTrack.shortTitle} verdict PNG downloaded.`,
        tone: "amber",
      });
    } finally {
      setDownloadingCard(false);
    }
  };

  const activeFixationIdx = countdown > 4 ? 0 : countdown > 2 ? 1 : 2;
  const isRejected = roast?.verdictStamp.includes("AUTO-REJECTED");

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 text-white shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F97316]">
              <Flame className="h-3.5 w-3.5 text-[#E11D48]" /> 6-Second Recruiter Rejection Simulator
            </span>
            <h3 className="text-xl font-extrabold text-white mt-0.5">
              Brutal Recruiter Mode — {targetTrack.shortTitle}
            </h3>
          </div>

          <button
            type="button"
            disabled={scanning || resumeText.trim().length < 25}
            onClick={() => void startSixSecondScan()}
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] px-5 py-2.5 text-xs font-extrabold text-white shadow-md disabled:opacity-50 transition-colors"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{scanning ? `Scanning... ${countdown.toFixed(1)}s` : roast ? "Re-Run 6-Sec Scan" : "Simulate 6-Second Scan"}</span>
          </button>
        </div>

        {!scanning && !roast && (
          <div className="rounded-xl border border-white/15 bg-white/5 p-5 text-center space-y-2">
            <p className="text-sm font-semibold text-white">
              An Indian tech recruiter spends an average of 6.0 seconds before clicking Reject or Shortlist.
            </p>
            <p className="text-xs text-slate-300">
              Click &ldquo;Simulate 6-Second Scan&rdquo; above to watch exact recruiter eye-fixation points on your uploaded CV lines.
            </p>
          </div>
        )}

        {scanning && (
          <div className="relative overflow-hidden rounded-xl border border-rose-500/40 bg-black/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#F43F5E]">
                <Eye className="h-4 w-4 animate-pulse" /> Recruiter Eye-Tracking Active
              </span>
              <span className="tabular-mono text-2xl font-extrabold text-[#F97316]">{countdown.toFixed(1)}s</span>
            </div>
            <div className="space-y-2">
              {["0.8s Headline & Objective Check", "2.6s Skill Keyword Verification", "4.5s Project Proof & Numbers Check"].map(
                (label, idx) => (
                  <div
                    key={label}
                    className={`rounded-lg border px-3 py-2 text-xs font-mono transition-colors ${
                      activeFixationIdx === idx
                        ? "border-[#F43F5E] bg-rose-500/20 text-white"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {activeFixationIdx === idx ? ">>> SCANNING: " : "WAIT: "}
                    {label}
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {roast && (
          <div className="space-y-5">
            {/* Verdict Stamp Banner */}
            <div
              className={`rounded-xl border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${
                isRejected
                  ? "border-[#E11D48] bg-[#E11D48]/15"
                  : roast.verdictStamp.includes("BORDERLINE")
                    ? "border-[#F97316] bg-[#F97316]/15"
                    : "border-[#10B981] bg-[#10B981]/15"
              }`}
            >
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Simulated Recruiter Survival Time: {roast.survivalSeconds} Seconds
                </p>
                <p className="mt-1 font-mono text-lg sm:text-xl font-black tracking-wide text-white">
                  {roast.verdictStamp}
                </p>
              </div>
              <span className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white">
                {roast.poweredBy === "gemini" ? "Gemini Brutal Audit" : "FMS Recruiter Audit"}
              </span>
            </div>

            {!unlocked ? (
              <div className="rounded-xl border border-white/15 bg-white/5 p-6 text-center space-y-3">
                <p className="text-sm font-bold text-white">
                  3 Eye-Fixation Red Flags &amp; Exact Rewrites Ready
                </p>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Top Reason Flagged: &ldquo;{roast.topRejectionReason}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={handleUnlockRoast}
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] hover:bg-[#1D4ED8] px-6 py-3 text-xs font-bold text-white shadow-md"
                >
                  <Lock className="h-4 w-4" />
                  <span>Unlock Brutal Roast + 1-Click Line Fixes Free</span>
                </button>
              </div>
            ) : (
              <>
                {/* Flagged Resume Eye-Fixation Lines */}
                <div className="space-y-2.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FB923C]">
                    Exact Lines A Recruiter Locks Onto
                  </p>
                  {roast.flaggedLines.map((fl) => (
                    <div key={fl.label} className="rounded-xl border border-rose-400/30 bg-rose-950/35 p-3.5 space-y-1">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#FDA4AF]">{fl.label}</span>
                      <p className="text-xs font-semibold text-white">&ldquo;{fl.lineText}&rdquo;</p>
                      <p className="text-[11px] text-rose-200">{fl.whyRecruiterSkips}</p>
                    </div>
                  ))}
                </div>

                {/* 3 Brutal Observations */}
                <div className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> Honest Recruiter Commentary
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                    {roast.roastPoints.map((rp) => (
                      <li key={rp}>• {rp}</li>
                    ))}
                  </ul>
                </div>

                {/* 1-Click Before / After Line Fixes */}
                <div className="space-y-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                    1-Click &ldquo;Fix This Line&rdquo; Upgrades
                  </p>
                  {roast.beforeAfterFixes.map((fix, idx) => (
                    <div key={fix.label} className="rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#34D399]">{fix.label}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(fix.after);
                              setCopiedIdx(idx);
                              setTimeout(() => setCopiedIdx(null), 2000);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                          >
                            {copiedIdx === idx ? <><Check className="h-3 w-3 text-[#34D399]" /> Copied</> : <><Copy className="h-3 w-3" /> Copy Fix</>}
                          </button>
                          {onApplyLineFix && (
                            <button
                              type="button"
                              onClick={() => {
                                onApplyLineFix(fix.after);
                                setAppliedIdx(idx);
                                setTimeout(() => setAppliedIdx(null), 2500);
                              }}
                              className="rounded-md bg-[#10B981] hover:bg-[#059669] px-2.5 py-1 text-[11px] font-extrabold text-[#0B1120]"
                            >
                              {appliedIdx === idx ? "Applied to CV ✓" : "Fix This Line →"}
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-rose-300 line-through">Before: {fix.before}</p>
                      <p className="text-xs font-semibold text-white">After: {fix.after}</p>
                    </div>
                  ))}
                </div>

                {/* Export 9:16 Viral Roast Card */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <p className="text-xs text-slate-300">
                    Share your 9:16 Recruiter Survival Roast Card on WhatsApp Status / Stories:
                  </p>
                  <button
                    type="button"
                    disabled={downloadingCard}
                    onClick={() => void downloadRoastCard()}
                    className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <ImageDown className="h-4 w-4" />
                    <span>{downloadingCard ? "Rendering PNG..." : "Download 9:16 Roast Card (PNG)"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Hidden / Offscreen 9:16 Export Card (360x640 at 2x = 720x1280 Crisp Story Card) */}
      {roast && (
        <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
          <div
            ref={roastCardRef}
            className="w-[360px] h-[640px] bg-gradient-to-b from-[#0B1120] via-[#131B31] to-[#0B1120] p-7 text-white flex flex-col justify-between relative overflow-hidden"
          >
            <div className="h-1.5 w-full siri-gradient-bg absolute top-0 left-0 right-0" />
            <div className="flex items-center justify-between pt-2">
              <BrandLogo variant="dark" size="sm" />
              <span className="font-mono text-[10px] font-bold uppercase text-[#FB923C]">6-Sec Scan</span>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-white/15 bg-white/5 p-4 text-center">
                <p className="font-mono text-[10px] uppercase text-slate-300">Recruiter Survival Time</p>
                <p className="tabular-mono text-4xl font-black text-[#F97316] mt-1">{roast.survivalSeconds}s</p>
              </div>

              <div
                className={`rounded-xl border-2 p-4 text-center ${
                  isRejected ? "border-[#E11D48] bg-[#E11D48]/20" : "border-[#10B981] bg-[#10B981]/20"
                }`}
              >
                <p className="font-mono text-sm font-black tracking-wide text-white">{roast.verdictStamp}</p>
                <p className="mt-1 font-mono text-xs text-slate-200">
                  Target: {targetTrack.shortTitle} · ATS Match: {atsScore}%
                </p>
              </div>

              <div className="rounded-xl border border-white/15 bg-white/5 p-4 space-y-2">
                <p className="font-mono text-[10px] font-bold uppercase text-[#FDA4AF]">Top Brutal Takeaway</p>
                <p className="text-xs leading-relaxed text-slate-100">{roast.roastPoints[0]}</p>
              </div>
            </div>

            <div className="border-t border-white/15 pt-4 flex items-center justify-between text-[11px]">
              <span className="text-slate-300">Test your CV free in 6 seconds</span>
              <span className="font-mono font-bold text-[#38BDF8]">findmyskill-in.web.app</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
