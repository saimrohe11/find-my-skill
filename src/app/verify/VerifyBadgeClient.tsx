"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Copy, Download, ExternalLink, Search, ShieldCheck } from "lucide-react";
import { toPng } from "html-to-image";
import { BrandLogo } from "@/components/BrandLogo";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { FoilTiltCard } from "@/components/motion/FoilTiltCard";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { useToast } from "@/components/ToastProvider";
import { SpiderGraph } from "@/components/SpiderGraph";
import { SKILL_MAP, SKILL_TRACKS } from "@/data/skills";
import {
  buildLinkedInAddUrl,
  buildVerifyUrl,
  lookupVerifiedBadge,
} from "@/lib/badgeService";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { VerifiedBadgeCredential } from "@/types/skill";

function VerifyBadgeInner() {
  const sp = useSearchParams();
  const idParam = sp.get("id");
  const dParam = sp.get("d");
  const { recordToolActivity } = useAccessGate();
  const { showToast } = useToast();

  const [cred, setCred] = useState<VerifiedBadgeCredential | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [lookupInput, setLookupInput] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const squareBadgeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    lookupVerifiedBadge(idParam, dParam).then((found) => {
      if (!active) return;
      setCred(found);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [idParam, dParam]);

  const handleManualLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const clean = lookupInput.trim().toUpperCase();
    if (!clean) return;
    const hit = await lookupVerifiedBadge(clean, null);
    if (!hit) {
      setLookupError(`No verified credential found matching ID "${clean}". Check the exact verification link shared on LinkedIn.`);
      return;
    }
    setCred(hit);
  };

  const track = cred ? SKILL_MAP[cred.trackSlug] ?? SKILL_TRACKS[0] : SKILL_TRACKS[0];
  const origin = typeof window !== "undefined" ? window.location.origin : "https://findmyskill-in.web.app";
  const verifyUrl = cred ? buildVerifyUrl(origin, cred) : "";
  const linkedInUrl = cred ? buildLinkedInAddUrl(cred, verifyUrl) : "";

  const downloadSquareBadge = async () => {
    if (!squareBadgeRef.current || !cred) return;
    setDownloadingPng(true);
    try {
      const dataUrl = await toPng(squareBadgeRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `FindMySkills_Verified_Badge_${cred.badgeId}.png`;
      a.click();
      void trackEvent("share_card_exported", `1080x1080 Badge PNG Downloaded: ${cred.badgeId}`, {
        toolId: "verify-badge",
        badgeId: cred.badgeId,
      });
      showToast({
        title: "Badge PNG (1080×1080) Downloaded",
        description: `Credential ${cred.badgeId} saved and ready to share.`,
        tone: "success",
      });
    } finally {
      setDownloadingPng(false);
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen fms-paper-texture flex items-center justify-center px-4 pt-20">
        <div className="w-full max-w-md">
          <DiagnosticLoader
            title="Verifying Credential Registry"
            steps={[
              "Decoding signed FMS credential token...",
              "Cross-checking zero-PII ledger...",
              "Rendering verified 6-axis badge...",
            ]}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen fms-paper-texture pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {cred ? (
          <>
            {/* Authoritative Credly-Style Verification Certificate Card wrapped in Apple-Card 3D Foil Tilt */}
            <FoilTiltCard maxTiltDeg={4.5}>
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
              <div className="bg-gradient-to-br from-[#0B1120] via-[#131B31] to-[#0B1120] px-6 sm:px-10 py-7 text-white relative">
                <div className="absolute top-0 inset-x-0 h-1.5 siri-gradient-bg" />
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <BrandLogo variant="dark" size="md" />
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-4 py-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-[#34D399]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>VERIFIED CREDENTIAL</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-white/10 pt-5">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#FB923C] font-bold">
                      Issued To · {cred.archetype}
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-1">
                      {cred.name}
                    </h1>
                    <p className="text-sm sm:text-base text-slate-300 mt-1">
                      Verified Skill Track: <strong className="text-white">{cred.trackTitle}</strong>
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-left sm:text-right shrink-0">
                    <p className="font-mono text-[10px] uppercase text-slate-300">Credential ID</p>
                    <p className="tabular-mono text-sm sm:text-base font-extrabold text-[#38BDF8]">{cred.badgeId}</p>
                    <p className="font-mono text-[10px] text-slate-400 mt-0.5">
                      Issued: {cred.issuedAt.slice(0, 10)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Verified Mini Spider Graph */}
                <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0B1120] p-5 flex flex-col items-center">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] mb-2">
                    Verified 6-Axis Skill DNA vs Benchmark
                  </span>
                  <SpiderGraph
                    userVector={cred.axes}
                    targetVector={track.vector}
                    userLabel={cred.name}
                    targetLabel={track.shortTitle}
                    size={290}
                    variant="dark-stage"
                    hideInspector
                  />
                </div>

                {/* Metrics + Official Add to LinkedIn & Badge PNG Actions */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5">
                      <p className="font-mono text-[10px] uppercase text-slate-500">Skill IQ</p>
                      <p className="tabular-mono text-2xl font-extrabold text-[#0A36B6] mt-0.5">
                        <RollingNumber value={cred.skillIQ} />
                        <span className="text-xs font-normal text-slate-400">/300</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5">
                      <p className="font-mono text-[10px] uppercase text-slate-500">All-India Rank</p>
                      <p className="tabular-mono text-2xl font-extrabold text-[#059669] mt-0.5">
                        <RollingNumber value={cred.percentile} suffix="th" />
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3.5 col-span-2 sm:col-span-1">
                      <p className="font-mono text-[10px] uppercase text-slate-500">Sandbox Score</p>
                      <p className="tabular-mono text-2xl font-extrabold text-[#EA580C] mt-0.5">
                        {cred.sandboxScore !== undefined ? `${cred.sandboxScore}%` : "Evaluated"}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                    This digital credential confirms that <strong>{cred.name}</strong> completed a multi-axis Skill DNA evaluation for{" "}
                    <strong>{cred.trackTitle}</strong> against 2026–27 Indian hiring benchmarks on Find My Skills. Zero personal phone or email data is exposed on this public certificate.
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <a
                      href={linkedInUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        void trackEvent("linkedin_add_clicked", `Verify Page LinkedIn Click: ${cred.badgeId}`, {
                          toolId: "verify-badge",
                          badgeId: cred.badgeId,
                        });
                        recordToolActivity({ toolId: "verify-badge", linkedInAddClicked: true });
                      }}
                      className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#0A66C2] hover:bg-[#004182] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm"
                    >
                      <span>Add to LinkedIn Profile</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>

                    <button
                      type="button"
                      disabled={downloadingPng}
                      onClick={() => void downloadSquareBadge()}
                      className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 px-5 py-3 text-xs sm:text-sm font-bold text-white disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      <span>{downloadingPng ? "Rendering..." : "Badge PNG (1080×1080)"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(verifyUrl);
                        setCopiedUrl(true);
                        showToast({
                          title: "Verified Badge Link Copied",
                          description: "Ready to paste in WhatsApp, your resume, or LinkedIn.",
                          tone: "cobalt",
                        });
                        setTimeout(() => setCopiedUrl(false), 2000);
                      }}
                      className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-[#0F172A] hover:border-[#1446C8]"
                    >
                      {copiedUrl ? <><Check className="h-3.5 w-3.5 text-[#059669]" /> Copied URL</> : <><Copy className="h-3.5 w-3.5" /> Copy Verify Link</>}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            </FoilTiltCard>

            {/* Hidden Offscreen 1080x1080 Square Export Card (540x540 @ pixelRatio 2 = 1080x1080) */}
            <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
              <div
                ref={squareBadgeRef}
                className="w-[540px] h-[540px] bg-gradient-to-br from-[#0B1120] via-[#131B31] to-[#0B1120] p-8 text-white flex flex-col justify-between relative"
              >
                <div className="h-2 w-full siri-gradient-bg absolute top-0 left-0 right-0" />
                <div className="flex items-center justify-between pt-2">
                  <BrandLogo variant="dark" size="sm" />
                  <span className="rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 font-mono text-[10px] font-extrabold text-[#34D399]">
                    VERIFIED CREDENTIAL
                  </span>
                </div>

                <div className="text-center space-y-2.5 my-auto">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#FB923C]">
                    {cred.archetype}
                  </p>
                  <h2 className="text-3xl font-extrabold text-white">{cred.name}</h2>
                  <p className="text-base font-bold text-[#38BDF8]">{cred.trackTitle}</p>

                  <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto pt-3">
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3">
                      <span className="block font-mono text-[10px] text-slate-300">SKILL IQ SCORE</span>
                      <span className="tabular-mono text-2xl font-extrabold text-white">{cred.skillIQ}/300</span>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3">
                      <span className="block font-mono text-[10px] text-slate-300">PERCENTILE</span>
                      <span className="tabular-mono text-2xl font-extrabold text-[#34D399]">{cred.percentile}th</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/15 pt-4 flex items-center justify-between font-mono text-[11px] text-slate-300">
                  <span>ID: {cred.badgeId}</span>
                  <span className="text-[#38BDF8] font-bold">findmyskill-in.web.app/verify</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="fruitful-card rounded-2xl p-8 max-w-xl mx-auto text-center space-y-5">
            <BrandLogo variant="light" size="md" className="mx-auto justify-center" />
            <h1 className="text-2xl font-extrabold text-[#0F172A]">Verify a Skill IQ Digital Badge</h1>
            <p className="text-sm text-slate-600">
              Enter a Find My Skills Credential ID (e.g. <span className="font-mono font-bold">FMS-2026-XXXXXX</span>) or open the direct share link from a candidate&apos;s LinkedIn profile.
            </p>
            <form onSubmit={handleManualLookup} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Enter Credential ID (FMS-2026-...)"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 font-mono text-xs text-[#0F172A]"
                />
              </div>
              <button
                type="submit"
                className="tap-target rounded-xl bg-[#0A36B6] px-5 text-xs font-bold text-white hover:bg-[#1446C8]"
              >
                Verify ID
              </button>
            </form>
            {lookupError && <p className="text-xs font-semibold text-rose-600">{lookupError}</p>}
          </div>
        )}

        {/* Viral Zero-CAC Referral Billboard Footer CTA */}
        <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFF4ED] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
              100% Free Skill Credentialing
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0F172A] mt-0.5">
              Want to earn your own verified Skill IQ Badge &amp; Spider Graph?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Take the free 3-minute scan, test yourself in a sandbox, and attach your verified credential to LinkedIn.
            </p>
          </div>
          <Link
            href="/test"
            className="tap-target shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#1446C8] hover:bg-[#0F37A3] px-6 py-3.5 text-sm font-bold text-white shadow-sm"
          >
            <span>Take the free 3-minute scan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyBadgeClient() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Verifying Credential...</div>}>
      <VerifyBadgeInner />
    </Suspense>
  );
}
