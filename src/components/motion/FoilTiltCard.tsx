"use client";

import React, { useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

export interface FoilTiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

/**
 * Lightweight Apple-Card 3D pointer foil tilt with a subtle diagonal specular glint.
 * Automatically disables motion transforms for prefers-reduced-motion or coarse touch devices.
 */
export function FoilTiltCard({
  children,
  className = "",
  maxTiltDeg = 6,
}: FoilTiltCardProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * (maxTiltDeg * 2);
    const rx = -(py - 0.5) * (maxTiltDeg * 2);
    setTilt({
      rx: Number(rx.toFixed(2)),
      ry: Number(ry.toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      hovered: true,
    });
  };

  const reset = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  return (
    <div
      className={`relative ${className}`}
      style={{ perspective: "1000px" }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      ref={ref}
    >
      <div
        className="relative h-full w-full transition-transform duration-200 ease-out will-change-transform"
        style={
          reduced
            ? undefined
            : {
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transformStyle: "preserve-3d",
              }
        }
      >
        {children}

        {!reduced && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-10"
            style={{
              opacity: tilt.hovered ? 0.55 : 0,
              background: `radial-gradient(circle 280px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), rgba(255,255,255,0.04) 45%, transparent 72%)`,
              mixBlendMode: "screen",
            }}
          />
        )}
      </div>
    </div>
  );
}
