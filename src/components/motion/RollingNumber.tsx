"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

export interface RollingNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Smoothly interpolates between previous and current numeric values on every prop update
 * using tabular-nums alignment to eliminate horizontal layout jitter.
 */
export function RollingNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  durationMs = 420,
  className = "",
}: RollingNumberProps) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      currentRef.current = value;
      return;
    }

    const from = currentRef.current;
    const to = value;
    if (Math.abs(from - to) < 0.0001) return;

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = from + (to - from) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (elapsed < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplay(to);
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [value, durationMs, reduced]);

  const effective = reduced ? value : display;
  const formatted = decimals > 0 ? effective.toFixed(decimals) : Math.round(effective).toString();

  return (
    <span className={`tabular-mono inline-block ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
