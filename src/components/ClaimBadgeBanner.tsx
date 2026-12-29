"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import {
  buildLinkedInAddUrl,
  buildVerifyUrl,
  issueVerifiedBadgeCredential,
} from "@/lib/badgeService";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { fireBrandConfetti } from "@/lib/confetti";
import { playWarmChime } from "@/lib/microAudio";
import { useToast } from "./ToastProvider";
import { AxisVector, VerifiedBadgeCredential } from "@/types/skill";

export function ClaimBadgeBanner({
  trackSlug,
  trackTitle,
  archetype,
  skillIQ,
  percentile,
  sandboxScore,
  axes,
}: {
  trackSlug: string;
  trackTitle: string;
  archetype: string;
  skillIQ: number;
  percentile: number;
  sandboxScore?: number;
  axes: AxisVector;
}) {
  const { unlocked, pass, openGateModal, recordToolActivity } = useAccessGate();
  const { showToast } = useToast();
  const [claimed, setClaimed] = useState<VerifiedBadgeCredential | null>(null);
  const [claiming, setClaiming] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://findmyskill-in.web.app";

  const executeClaim = async (recipientName: string) => {
    setClaiming(true);
    try {
      const cred = await issueVerifiedBadgeCredential({
        name: recipientName,
        trackSlug,
        trackTitle,
        archetype,
        skillIQ,
        percentile,
        sandboxScore,
        axes,
      });
      const url = buildVerifyUrl(origin, cred);
      setClaimed(cred);
      void trackEvent("badge_claimed", `Verified Badge Issued: ${cred.badgeId} (${trackTitle})`, {
        toolId: "verify-badge",
        badgeId: cred.badgeId,
        trackSlug,
      });
      recordToolActivity({
        toolId: "verify-badge",
        badgeId: cred.badgeId,
        badgeUrl: url,
      });
      fireBrandConfetti("badge");
      playWarmChime();
      showToast({
        title: `Verified Badge ${cred.badgeId} Claimed`,
        description: "Click Add to LinkedIn Profile or open your public verification seal.",
        tone: "success",
      });
    } finally {
      setClaiming(false);
    }
  };

  const handleClaim = () => {
    if (unlocked) {
      void executeClaim(pass?.fullName || "Verified Learner");
      return;
    }
    openGateModal({
      sourceTool: "verify-badge",
      heading: "Claim Your Verified Skill IQ Digital Badge & LinkedIn Credential",
      subheading: "Submit once free to mint your public Credential ID (FMS-2026-...) and enable 1-click Add to LinkedIn.",
      ctaLabel: "Mint Verified Badge Free →",
      contextPayload: {
        spiderScores: axes,
        skillIQScore: skillIQ,
        skillIQPercentile: percentile,
        archetype,
        top3Skills: [trackTitle],
        sandboxScore,
      },
      onSuccess: (lead) => {
        void executeClaim(lead.fullName);
      },
    });
  };

  const verifyUrl = claimed ? buildVerifyUrl(origin, claimed) : "";
  const linkedInUrl = claimed ? buildLinkedInAddUrl(claimed, verifyUrl) : "";

  return (
    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-[#ECFDF5] via-[#FFFFFF] to-[#EFF6FF] p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-emerald-200 px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-[#059669]">
            <ShieldCheck className="h-3.5 w-3.5" /> Official Public Credential
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A]">
            {claimed ? `Badge Active: ${claimed.badgeId}` : "Claim Your Verified Skill IQ Digital Badge"}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            {claimed
              ? `Your Skill IQ (${claimed.skillIQ}/300 · ${claimed.percentile}th percentile) for ${claimed.trackTitle} now has a verifiable URL ready to add straight to LinkedIn Licenses & Certifications.`
              : `Mint a tamper-checked public verification URL displaying your 6-axis Spider Graph & ${trackTitle} Skill IQ (${percentile}th percentile) for LinkedIn & recruiters.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!claimed ? (
            <button
              type="button"
              disabled={claiming}
              onClick={handleClaim}
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm disabled:opacity-60"
            >
              {!unlocked && <Lock className="h-4 w-4" />}
              <Award className="h-4 w-4" />
              <span>{claiming ? "Issuing Badge..." : "Claim Verified Badge Free →"}</span>
            </button>
          ) : (
            <>
              <Link
                href={`/verify?id=${encodeURIComponent(claimed.badgeId)}&d=${encodeURIComponent(
                  verifyUrl.split("&d=")[1] || ""
                )}`}
                className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0A36B6] hover:bg-[#1446C8] px-4 py-2.5 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" /> View Public Badge
              </Link>
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  void trackEvent("linkedin_add_clicked", `Add to LinkedIn Clicked: ${claimed.badgeId}`, {
                    toolId: "verify-badge",
                    badgeId: claimed.badgeId,
                  });
                  recordToolActivity({ toolId: "verify-badge", linkedInAddClicked: true });
                }}
                className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] px-4 py-2.5 text-xs font-bold text-white"
              >
                <span>Add to LinkedIn</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
