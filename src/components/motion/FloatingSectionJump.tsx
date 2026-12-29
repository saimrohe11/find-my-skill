"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface JumpSectionItem {
  id: string;
  label: string;
}

/**
 * Floating desktop bottom-center anchor navigation pill with IntersectionObserver scroll-spy
 * and gliding Framer Motion layoutId highlight. Hidden below md breakpoint to avoid mobile bar clutter.
 */
export function FloatingSectionJump({
  sections,
  className = "",
}: {
  sections: JumpSectionItem[];
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? "");

  useEffect(() => {
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -58% 0px", threshold: [0, 0.25, 0.6] }
    );

    const els: Element[] = [];
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el) {
        observer.observe(el);
        els.push(el);
      }
    }

    return () => {
      for (const el of els) observer.unobserve(el);
      observer.disconnect();
    };
  }, [sections]);

  if (sections.length < 2) return null;

  const currentActiveId = sections.some((s) => s.id === activeId) ? activeId : sections[0].id;

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveId(id);
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Section Quick Jump"
      className={`hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-30 items-center gap-0.5 rounded-full bg-[#0F172A]/92 text-white backdrop-blur-md border border-white/15 shadow-2xl px-2 py-1.5 no-print max-w-[calc(100vw-580px)] lg:max-w-[660px] overflow-x-auto ${className}`}
    >
      {sections.map((sec) => {
        const active = sec.id === currentActiveId;
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => jumpTo(sec.id)}
            className={`relative whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
              active ? "text-white" : "text-slate-300 hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId="fms-section-jump-pill"
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#1446C8] -z-10"
              />
            )}
            {sec.label}
          </button>
        );
      })}
    </nav>
  );
}
