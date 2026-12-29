"use client";

import React from "react";

const MARQUEE_ITEMS = [
  "100% FREE FOREVER",
  "BUILT FOR INDIA",
  "30+ SKILL TRACKS",
  "INSTANT RESUME SPIDER GRAPH",
  "ZERO COURSE PAYWALLS",
  "REAL 2026–27 LPA DATA",
  "NO SPAM CALLS",
  "LIVE GEMINI SKILL MENTOR",
];

export function TrustMarqueeRibbon() {
  return (
    <section
      aria-label="Platform highlights"
      className="relative w-full overflow-hidden border-y border-white/10 py-3.5 text-white select-none"
      style={{
        background: "linear-gradient(90deg, #0B3AE8 0%, #1E293B 50%, #9A3412 100%)",
      }}
    >
      <div className="fms-marquee-track flex w-max items-center gap-8 whitespace-nowrap font-mono text-[11px] sm:text-xs font-bold tracking-widest uppercase">
        {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
          <span key={`${item}-${idx}`} className="inline-flex items-center gap-8">
            <span className="text-white/95">{item}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
          </span>
        ))}
      </div>
    </section>
  );
}
