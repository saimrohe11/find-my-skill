"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

/**
 * Razor-thin top scroll indicator tinted with the Siri iridescent palette.
 */
export function GlobalScrollProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  if (reduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] origin-left pointer-events-none no-print siri-gradient-bg"
      style={{ scaleX }}
    />
  );
}

/**
 * GPU-composited vertical parallax wrapper for backgrounds and showcase visuals.
 */
export function ParallaxStage({
  children,
  offset = 30,
  className = "",
}: {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-Math.round(offset * 0.7), offset]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.0, 1.08]);

  const hasPosition = /\b(absolute|fixed|sticky)\b/.test(className);

  return (
    <div ref={ref} className={hasPosition ? className : `relative ${className}`}>
      <motion.div
        style={reduced ? undefined : { y, scale }}
        className="h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Crisp spring-eased entrance animation on first viewport entry.
 */
export function ScrollReveal({
  children,
  delay = 0,
  y = 24,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, delay, ease: EASE_CURVE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Coordinates staggered entrance across grids of cards and metrics.
 */
export function StaggerGrid({
  children,
  className = "",
  staggerDelay = 0.05,
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.45, ease: EASE_CURVE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StickyShowcaseStep {
  id: string;
  badge?: string;
  titlePre: string;
  titleAccent?: string;
  summary: string;
  bullets?: string[];
  cta?: React.ReactNode;
}

/**
 * Reusable pinned split layout with vertical progress rail synced to left steps.
 */
export function StickyScrollShowcase({
  steps,
  activeIndex,
  onSelectStep,
  visual,
  stageLabel = "Interactive Live Stage",
  className = "",
}: {
  steps: StickyShowcaseStep[];
  activeIndex: number;
  onSelectStep: (idx: number) => void;
  visual: React.ReactNode;
  stageLabel?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const progressRatio = steps.length > 1 ? (activeIndex + 1) / steps.length : 1;

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start ${className}`}>
      <div className="lg:col-span-5 relative space-y-5">
        {/* Vertical rail connecting steps */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-9 top-9 bottom-9 w-0.5 bg-slate-200 rounded-full overflow-hidden"
        >
          <motion.div
            className="w-full h-full origin-top siri-gradient-bg"
            initial={false}
            animate={{ scaleY: progressRatio }}
            transition={reduced ? { duration: 0 } : { duration: 0.35, ease: EASE_CURVE }}
          />
        </div>

        {steps.map((st, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={st.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectStep(idx)}
              onMouseEnter={() => onSelectStep(idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectStep(idx);
                }
              }}
              className={`relative cursor-pointer rounded-2xl border p-6 transition-all duration-150 ${
                isActive
                  ? "border-[#FDBA74] bg-white shadow-[0_12px_32px_-12px_rgba(15,23,42,0.12)]"
                  : "border-transparent bg-white/65 hover:bg-white hover:border-slate-200"
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="mt-0.5 relative z-10 shrink-0">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors ${
                      isActive
                        ? "border-[#1446C8] bg-[#1446C8] text-white"
                        : idx < activeIndex
                          ? "border-[#EA580C] bg-[#FFF4ED] text-[#C2410C]"
                          : "border-slate-300 bg-white text-slate-500"
                    }`}
                  >
                    {idx + 1}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {st.badge && (
                    <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                      {st.badge}
                    </span>
                  )}
                  <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
                    {st.titlePre}{" "}
                    {st.titleAccent && <span className="text-[#C2410C]">{st.titleAccent}</span>}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{st.summary}</p>

                  {st.bullets && st.bullets.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {st.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-xs sm:text-sm text-[#334155]">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1446C8] shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {st.cta && <div className="pt-2">{st.cta}</div>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {stageLabel}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStep(idx)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeIndex === idx
                    ? "bg-[#1446C8] text-white"
                    : "bg-[#FAF8F4] text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                0{idx + 1}
              </button>
            ))}
          </div>
        </div>
        {visual}
      </div>
    </div>
  );
}

/**
 * SVG path animated smoothly via pathLength on scroll entry.
 */
export function ScrollDrawPath({
  d,
  stroke = "#2563EB",
  strokeWidth = 1.6,
  strokeDasharray,
  markerEnd,
}: {
  d: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  markerEnd?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.path
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={strokeDasharray}
      markerEnd={markerEnd}
      initial={reduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.35 }}
      whileInView={{ pathLength: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.85, ease: EASE_CURVE }}
    />
  );
}

/**
 * Smoothly increments numbers in place once the element enters view.
 */
export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [display, setDisplay] = useState(value);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (!inView || reduced || hasAnimated) return;
    let raf = 0;
    const duration = 680;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Number((value * eased).toFixed(decimals)));
      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setDisplay(value);
        setHasAnimated(true);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [inView, value, decimals, reduced, hasAnimated]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString();

  return (
    <span ref={ref} className={`tabular-mono ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Subtle cinema-frame scale + corner expansion as full-bleed bands enter focus.
 */
export function ScrollScaleBanner({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 0.35"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [0.965, 1]);
  const borderRadius = useTransform(scrollYProgress, [0, 1], [24, 0]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div
        style={{ scale, borderRadius }}
        className={`will-change-transform overflow-hidden ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
