"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AXIS_META } from "@/data/skills";
import { savePeerCheckScore } from "@/lib/leadService";
import { AxisVector } from "@/types/skill";
import { PageCinematicHero } from "@/components/PageCinematicHero";

function PeerInner() {
  const sp = useSearchParams();
  const sessionId = sp.get("id")?.trim() || "";
  const archName = sp.get("arch") || "Your Friend";

  const [raterName, setRaterName] = useState("");
  const [scores, setScores] = useState<AxisVector>({
    analytical: 74,
    creative: 68,
    systems: 64,
    communication: 78,
    execution: 74,
    aiAdaptability: 76,
  });
  const [submitted, setSubmitted] = useState(false);

  const encoded = typeof window !== "undefined" ? btoa(JSON.stringify(scores)) : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId) return;
    await savePeerCheckScore(sessionId, raterName, scores);
    setSubmitted(true);
  };

  if (!sessionId) {
    return (
      <div className="min-h-screen bg-[#FAF8F4]">
        <PageCinematicHero
          compact
          theme="plum"
          bgImage="/images/results-stage-bg.webp"
          bgAlt="Indian night skyline command vista"
          eyebrow="360° Peer Blind-Spot Rating"
          titlePre="Peer Check Link"
          titleAccent="Requires a Session ID"
          description="Ask your friend to copy their unique Peer Check link from their Find My Skills Results dashboard, or run your own free scan below."
        />
        <div className="mx-auto max-w-xl px-4 py-12 text-center">
          <div className="fruitful-card rounded-2xl p-8 space-y-4">
            <h2 className="text-xl font-extrabold text-[#0F172A]">Map Your Own Skill DNA Free</h2>
            <p className="text-sm text-[#475569]">
              Once you finish the 3-minute scan, you can generate your personal Peer Check URL to invite colleagues and friends.
            </p>
            <Link
              href="/test"
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#0A36B6] px-6 py-3 text-sm font-bold text-white hover:bg-[#1446C8]"
            >
              Take 3-Min Skill Scan <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="plum"
        bgImage="/images/results-stage-bg.webp"
        bgAlt="Indian night skyline command vista"
        eyebrow="360° Peer Blind-Spot Rating"
        titlePre={`Rate ${archName}'s`}
        titleAccent="Real-World Strengths"
        description="Your rating overlays an honest comparison polygon on their Skill DNA Spider Graph in 30 seconds."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Results", href: "/results" },
          { label: "Peer Check" },
        ]}
        stats={[
          { label: "Dimensions", value: AXIS_META.length },
          { label: "Time", raw: "~30 Secs" },
        ]}
      />

      <div className="px-4 sm:px-6 py-10">
        <div className="mx-auto max-w-xl fruitful-card rounded-2xl p-6 sm:p-8">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#EA580C] font-bold">
                  6-Axis Peer Sliders
                </p>
                <h2 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A]">
                  How Others Experience {archName}
                </h2>
              </div>

            <div>
              <label htmlFor="peer-name" className="block text-xs font-bold text-[#1A1D21] mb-1.5">
                Your Name / Nickname
              </label>
              <input
                id="peer-name"
                type="text"
                value={raterName}
                onChange={(e) => setRaterName(e.target.value)}
                placeholder="e.g. Aditya"
                className="tap-target w-full rounded-xl border border-gray-200 bg-[#FFFFFF] px-3.5 text-sm text-[#1A1D21] focus:border-[#1446C8] outline-none"
              />
            </div>

            <div className="space-y-3">
              {AXIS_META.map((axis) => (
                <div key={axis.key} className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-3.5">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#1A1D21]">{axis.label}</span>
                    <span className="tabular-mono font-bold text-[#B45309]">{scores[axis.key]}/100</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={98}
                    value={scores[axis.key]}
                    onChange={(e) => setScores((p) => ({ ...p, [axis.key]: Number(e.target.value) }))}
                    className="w-full accent-[#1446C8]"
                  />
                  <p className="mt-1 text-[11px] text-[#6B7280]">{axis.description}</p>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="tap-target w-full rounded-xl bg-[#1446C8] py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150"
            >
              Submit 360° Peer Rating
            </button>
          </form>
        ) : (
          <div className="text-center space-y-4 py-6">
            <h2 className="text-2xl font-extrabold text-[#1A1D21]">
              Peer Rating Recorded
            </h2>
            <p className="text-sm text-[#4B5563]">
              Thank you for contributing an external benchmark to their Spider Graph.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center pt-2">
              <Link
                href={`/results?peer=${encodeURIComponent(encoded)}`}
                className="tap-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1446C8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0F37A3]"
              >
                View Updated Spider Graph <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/test"
                className="tap-target inline-flex items-center justify-center rounded-xl border border-gray-200 bg-[#FAF8F5] px-5 py-3 text-sm font-semibold text-[#1A1D21] hover:border-[#1446C8]"
              >
                Take Free Skill IQ Scan
              </Link>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

export default function PeerCheckPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Loading Peer Check...</div>}>
      <PeerInner />
    </Suspense>
  );
}
