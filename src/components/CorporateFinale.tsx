"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ParallaxStage, ScrollReveal, ScrollScaleBanner } from "./motion/ScrollPrimitives";

const EMPLOYER_BADGES = [
  "Google",
  "Amazon",
  "Microsoft",
  "Zepto",
  "Jio",
  "Flipkart",
  "Reliance",
  "Accenture",
  "Cisco",
  "Razorpay",
];

export function CorporateFinale() {
  return (
    <ScrollScaleBanner className="bg-[#0B1120] fms-dark-seam">
      <section className="relative min-h-[540px] w-full overflow-hidden bg-[#0B1120] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-20 text-center">
        <ParallaxStage offset={20} className="absolute inset-0 pointer-events-none">
          <Image
            src="/images/corporate-skyline-night.webp"
            alt="Illuminated modern Indian corporate technology skyline at night"
            fill
            loading="eager"
            sizes="100vw"
            className="object-cover scale-105"
          />
        </ParallaxStage>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(11,17,32,0.52) 0%, rgba(11,17,32,0.45) 50%, rgba(11,17,32,0.85) 100%)",
          }}
        />

        <ScrollReveal className="relative z-10 mx-auto max-w-4xl flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {EMPLOYER_BADGES.map((brand) => (
              <span
                key={brand}
                className="rounded-md border border-white/20 bg-[#0F172A]/75 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-white/90 backdrop-blur-sm"
              >
                {brand}
              </span>
            ))}
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight drop-shadow-lg">
            Bridge the gap between
            <br />
            your degree &amp; career
          </h2>
          <p className="mt-4 max-w-xl text-sm sm:text-base font-medium text-slate-200">
            Map your Spider Graph DNA, audit your resume gaps, and download a clear 6-month roadmap tailored to 2026–27 Indian hiring teams.
          </p>

          <Link
            href="/test"
            className="tap-target mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm sm:text-base font-bold text-[#1446C8] shadow-xl hover:bg-slate-50 transition-colors duration-150"
          >
            <span>Find My Skill Stack →</span>
          </Link>
        </ScrollReveal>
      </section>
    </ScrollScaleBanner>
  );
}
