"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { SKILL_TRACKS } from "@/data/skills";
import { AnimatedCounter, ParallaxStage, ScrollDrawPath, ScrollScaleBanner } from "./motion/ScrollPrimitives";

const MAP_HUBS = [
  { id: "delhi", name: "Delhi NCR", x: 185, y: 120, lineToX: 410, lineToY: 85 },
  { id: "ahmedabad", name: "Ahmedabad", x: 118, y: 205, lineToX: 12, lineToY: 165 },
  { id: "mumbai", name: "Mumbai / Kalyan", x: 128, y: 268, lineToX: 8, lineToY: 245 },
  { id: "pune", name: "Pune", x: 148, y: 286, lineToX: 10, lineToY: 315 },
  { id: "hyderabad", name: "Hyderabad", x: 198, y: 292, lineToX: 412, lineToY: 260 },
  { id: "bengaluru", name: "Bengaluru", x: 184, y: 346, lineToX: 16, lineToY: 375 },
  { id: "chennai", name: "Chennai", x: 222, y: 350, lineToX: 410, lineToY: 355 },
  { id: "kolkata", name: "Kolkata", x: 295, y: 215, lineToX: 412, lineToY: 190 },
];

const INDIA_DOTS: Array<[number, number]> = (() => {
  const bands: Array<[number, number, number]> = [
    [52, 168, 212], [68, 152, 224], [84, 146, 228], [100, 156, 232], [116, 150, 240],
    [132, 142, 260], [148, 130, 286], [164, 118, 336], [180, 102, 348], [196, 94, 342],
    [212, 92, 314], [228, 100, 304], [244, 118, 284], [260, 124, 272], [276, 132, 256],
    [292, 142, 242], [308, 148, 232], [324, 156, 228], [340, 162, 224], [356, 168, 218],
    [372, 174, 212], [388, 182, 204], [404, 190, 198],
  ];
  const pts: Array<[number, number]> = [];
  for (const [y, xStart, xEnd] of bands) {
    for (let x = xStart; x <= xEnd; x += 14) {
      pts.push([x, y]);
    }
  }
  return pts;
})();

export function IndiaHiringMap() {
  const leftCards = useMemo(() => SKILL_TRACKS.slice(0, 6), []);
  const rightCards = useMemo(() => SKILL_TRACKS.slice(6, 12), []);
  const [activeSlug, setActiveSlug] = useState<string>(SKILL_TRACKS[0]?.slug || "data-science-ai");

  const activeTrack = SKILL_TRACKS.find((s) => s.slug === activeSlug) || SKILL_TRACKS[0];

  const highlightedHubIds = useMemo(() => {
    if (activeTrack.slug === "cyber-security" || activeTrack.slug === "fintech-financial-analysis") {
      return ["mumbai", "bengaluru", "pune", "delhi"];
    }
    if (activeTrack.slug === "software-testing-qa" || activeTrack.slug === "embedded-systems-iot") {
      return ["pune", "bengaluru", "chennai", "hyderabad"];
    }
    return ["mumbai", "bengaluru", "pune", "hyderabad", "delhi"];
  }, [activeTrack.slug]);

  return (
    <ScrollScaleBanner className="bg-[#0B1120] fms-dark-seam">
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0B1120] to-[#131B31] py-20 px-4 sm:px-6 lg:px-8 text-white">
        <ParallaxStage offset={20} className="absolute inset-0 pointer-events-none">
          <Image
            src="/images/india-map-bg.webp"
            alt="Indian urban hiring skyline backdrop"
            fill
            loading="eager"
            sizes="100vw"
            className="object-cover opacity-35 scale-105"
          />
        </ParallaxStage>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(20,70,200,0.24) 0%, rgba(11,17,32,0.88) 72%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-7xl space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Skill stacks mapped to <span className="text-[#FB923C]">India&rsquo;s top hiring hubs</span>
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300">
              Hover or click any skill card to trace active hiring hubs &amp; city salary bands across India.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left 6 Floating Crisp White Cards */}
            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {leftCards.map((sk) => {
                const active = sk.slug === activeSlug;
                return (
                  <Link
                    key={sk.slug}
                    href={`/skills/${sk.slug}`}
                    onMouseEnter={() => setActiveSlug(sk.slug)}
                    onFocus={() => setActiveSlug(sk.slug)}
                    className={`block rounded-xl bg-white/95 p-3.5 text-[#0F172A] shadow-lg transition-all duration-150 ${
                      active ? "ring-2 ring-[#FB923C] translate-x-1" : "hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1446C8] truncate">{sk.shortTitle}</span>
                      <span className="tabular-mono text-[11px] font-bold text-[#059669] shrink-0">
                        ₹{sk.salaryLpa.fresher[0]}–{sk.salaryLpa.fresher[1]}L
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 truncate">
                      Mumbai · Bengaluru · {sk.coreTools.length} core skills
                    </p>
                  </Link>
                );
              })}
            </div>

            {/* Center Dotted India Silhouette SVG with Scroll-Drawn Connector Lines */}
            <div className="lg:col-span-6 relative flex flex-col items-center justify-center py-4">
              <div className="relative w-full max-w-[390px]">
                <svg viewBox="0 0 420 430" className="w-full h-auto" role="img" aria-label="Dotted map of Indian hiring hubs">
                  {INDIA_DOTS.map(([x, y], idx) => (
                    <circle key={idx} cx={x} cy={y} r="2.2" fill="rgba(255,255,255,0.28)" />
                  ))}

                  {MAP_HUBS.map((hub) => {
                    const isLit = highlightedHubIds.includes(hub.id);
                    return (
                      <g key={hub.id}>
                        {isLit && (
                          <ScrollDrawPath
                            d={`M ${hub.x} ${hub.y} Q ${(hub.x + hub.lineToX) / 2} ${hub.y - 18}, ${hub.lineToX} ${hub.lineToY}`}
                            stroke="rgba(251,146,60,0.45)"
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                          />
                        )}
                        {isLit && (
                          <circle
                            cx={hub.x}
                            cy={hub.y}
                            r="12"
                            fill="rgba(251,146,60,0.22)"
                            stroke="rgba(251,146,60,0.55)"
                            strokeWidth="1"
                          />
                        )}
                        <circle
                          cx={hub.x}
                          cy={hub.y}
                          r={isLit ? "5.2" : "3.5"}
                          fill={isLit ? "#FB923C" : "#94A3B8"}
                          stroke="#0B1120"
                          strokeWidth="1.5"
                        />
                        {isLit && (
                          <text x={hub.x + 8} y={hub.y + 3} fontSize="10" fontWeight="700" fill="#FFFFFF">
                            {hub.name}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Unobstructed Bottom Stat Bar */}
                <div className="mt-2 mx-auto max-w-xs rounded-2xl bg-[#0B1120]/85 px-5 py-3 text-center backdrop-blur-md border border-white/15 shadow-lg">
                  <div className="flex items-center justify-center gap-3">
                    <AnimatedCounter value={34} suffix="+" className="text-3xl sm:text-4xl font-extrabold text-white" />
                    <div className="text-left">
                      <span className="block text-xs sm:text-sm font-bold text-[#FB923C]">
                        high-demand skill tracks
                      </span>
                      <span className="block font-mono text-[10px] text-slate-300">
                        120+ verified skills · 5 Indian hubs
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 6 Floating Crisp White Cards */}
            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {rightCards.map((sk) => {
                const active = sk.slug === activeSlug;
                return (
                  <Link
                    key={sk.slug}
                    href={`/skills/${sk.slug}`}
                    onMouseEnter={() => setActiveSlug(sk.slug)}
                    onFocus={() => setActiveSlug(sk.slug)}
                    className={`block rounded-xl bg-white/95 p-3.5 text-[#0F172A] shadow-lg transition-all duration-150 ${
                      active ? "ring-2 ring-[#FB923C] -translate-x-1" : "hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1446C8] truncate">{sk.shortTitle}</span>
                      <span className="tabular-mono text-[11px] font-bold text-[#059669] shrink-0">
                        ₹{sk.salaryLpa.fresher[0]}–{sk.salaryLpa.fresher[1]}L
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 truncate">
                      Pune · Delhi NCR · {sk.coreTools.length} core skills
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </ScrollScaleBanner>
  );
}
