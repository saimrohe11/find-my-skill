"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { AnimatedCounter, ParallaxStage, ScrollReveal } from "./motion/ScrollPrimitives";

export type CinematicTheme = "cobalt" | "mango" | "mint" | "berry" | "plum" | "cyber";

export interface HeroStatItem {
  label: string;
  value?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  raw?: string;
}

const THEME_CONFIG: Record<
  CinematicTheme,
  { glow: string; badgeBg: string; accentText: string; chipBorder: string }
> = {
  cobalt: {
    glow: "radial-gradient(circle at 75% 25%, rgba(37,99,235,0.34) 0%, rgba(6,182,212,0.12) 38%, rgba(11,17,32,0) 70%)",
    badgeBg: "border-cyan-400/35 bg-blue-500/15 text-cyan-200",
    accentText: "text-[#38BDF8]",
    chipBorder: "border-cyan-400/25",
  },
  mango: {
    glow: "radial-gradient(circle at 78% 22%, rgba(251,146,60,0.32) 0%, rgba(244,63,94,0.14) 38%, rgba(11,17,32,0) 70%)",
    badgeBg: "border-orange-300/35 bg-orange-500/15 text-amber-200",
    accentText: "text-[#FB923C]",
    chipBorder: "border-orange-300/25",
  },
  mint: {
    glow: "radial-gradient(circle at 74% 25%, rgba(16,185,129,0.28) 0%, rgba(37,99,235,0.16) 42%, rgba(11,17,32,0) 72%)",
    badgeBg: "border-emerald-300/35 bg-emerald-500/15 text-emerald-200",
    accentText: "text-[#34D399]",
    chipBorder: "border-emerald-300/25",
  },
  berry: {
    glow: "radial-gradient(circle at 76% 24%, rgba(244,63,94,0.30) 0%, rgba(124,58,237,0.18) 42%, rgba(11,17,32,0) 72%)",
    badgeBg: "border-rose-300/35 bg-rose-500/15 text-rose-200",
    accentText: "text-[#FB7185]",
    chipBorder: "border-rose-300/25",
  },
  plum: {
    glow: "radial-gradient(circle at 75% 24%, rgba(124,58,237,0.32) 0%, rgba(244,63,94,0.16) 40%, rgba(11,17,32,0) 70%)",
    badgeBg: "border-violet-300/35 bg-violet-500/15 text-violet-200",
    accentText: "text-[#C084FC]",
    chipBorder: "border-violet-300/25",
  },
  cyber: {
    glow: "radial-gradient(circle at 75% 26%, rgba(6,182,212,0.28) 0%, rgba(16,185,129,0.14) 40%, rgba(11,17,32,0) 70%)",
    badgeBg: "border-teal-300/35 bg-teal-500/15 text-teal-200",
    accentText: "text-[#22D3EE]",
    chipBorder: "border-teal-300/25",
  },
};

export function PageCinematicHero({
  theme = "mango",
  eyebrow,
  titlePre,
  titleAccent,
  description,
  bgImage,
  bgAlt = "Indian career intelligence showcase backdrop",
  breadcrumbs,
  stats,
  actions,
  compact = false,
}: {
  theme?: CinematicTheme;
  eyebrow: string;
  titlePre: string;
  titleAccent?: string;
  description: string;
  bgImage?: string;
  bgAlt?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  stats?: HeroStatItem[];
  actions?: React.ReactNode;
  compact?: boolean;
}) {
  const cfg = THEME_CONFIG[theme];

  return (
    <section
      className={`relative overflow-hidden bg-gradient-to-b from-[#0B1120] to-[#131B31] text-white ${
        compact ? "pt-24 pb-10 sm:pt-26 sm:pb-12" : "pt-24 pb-14 sm:pt-28 sm:pb-16"
      }`}
    >
      {/* Parallax Background Photography or Chromatic Atmospheric Layer */}
      {bgImage ? (
        <ParallaxStage offset={22} className="absolute inset-0 pointer-events-none">
          <Image
            src={bgImage}
            alt={bgAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-35"
          />
        </ParallaxStage>
      ) : null}

      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `${cfg.glow}, linear-gradient(180deg, rgba(11,17,32,0.55) 0%, rgba(19,27,49,0.94) 100%)`,
        }}
      />

      {/* Crisp Siri Chromatic Hairline Accent Along Bottom Edge */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-[3px] siri-gradient-bg opacity-85"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-300">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={`${b.label}-${i}`}>
                {i > 0 && <span className="text-slate-500">/</span>}
                {b.href ? (
                  <Link href={b.href} className="hover:text-white transition-colors">
                    {b.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-white">{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <ScrollReveal y={18} className="max-w-3xl space-y-3.5">
            <div className={`inline-flex items-center gap-2.5 rounded-full border px-3 py-1 backdrop-blur-sm ${cfg.badgeBg}`}>
              <BrandLogo variant="icon-only" size="sm" animated />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                {eyebrow}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
              {titlePre}{" "}
              {titleAccent && <span className={cfg.accentText}>{titleAccent}</span>}
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-slate-300 max-w-2xl">
              {description}
            </p>

            {actions && <div className="pt-2 flex flex-wrap items-center gap-3">{actions}</div>}
          </ScrollReveal>

          {stats && stats.length > 0 && (
            <ScrollReveal delay={0.1} y={18} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3 shrink-0">
              {stats.map((st) => (
                <div
                  key={st.label}
                  className={`rounded-2xl border ${cfg.chipBorder} bg-white/[0.06] px-4 py-3 backdrop-blur-md`}
                >
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                    {st.label}
                  </span>
                  <span className="tabular-mono mt-1 block text-lg sm:text-xl font-extrabold text-white">
                    {st.raw ? (
                      st.raw
                    ) : (
                      <AnimatedCounter
                        value={st.value ?? 0}
                        decimals={st.decimals ?? 0}
                        prefix={st.prefix ?? ""}
                        suffix={st.suffix ?? ""}
                      />
                    )}
                  </span>
                </div>
              ))}
            </ScrollReveal>
          )}
        </div>
      </div>
    </section>
  );
}
