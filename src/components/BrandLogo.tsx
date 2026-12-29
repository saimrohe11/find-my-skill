"use client";

import React from "react";

export interface BrandLogoProps {
  /** "light" = white/cream page surface (charcoal text), "dark" = obsidian/navy backdrop (white text), "icon-only" = folded-ribbon arrow mark */
  variant?: "light" | "dark" | "icon-only";
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  className?: string;
}

const MARK_SIZES: Record<NonNullable<BrandLogoProps["size"]>, number> = {
  sm: 26,
  md: 32,
  lg: 42,
};

const TEXT_SIZES: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "text-lg",
  md: "text-[21px]",
  lg: "text-2xl",
};

export function BrandLogo({
  variant = "light",
  size = "md",
  animated = false,
  className = "",
}: BrandLogoProps) {
  const iconPx = MARK_SIZES[size];
  const isOnDark = variant === "dark";

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${animated ? "transition-transform duration-300 group-hover:scale-105" : ""}`}
      >
        {/* 1. Left rising slanted ribbon — Royal Cobalt Blue */}
        <polygon points="8,45 25,20 29.1,30.8 15,51" fill="#1446C8" />
        {/* 2. Center downward-crossing fold — Ruby Crimson */}
        <polygon points="25,20 32.5,20 41,36 34,44" fill="#DC2626" />
        {/* 3. Right rising slanted ribbon + sharp upward arrowhead — Sunlit Tangerine */}
        <polygon points="34,44 46,20 39,17 56,10 53,28 49,24 41,36" fill="#F97316" />
      </svg>

      {variant !== "icon-only" && (
        <span
          className={`${TEXT_SIZES[size]} font-extrabold tracking-[-0.03em] leading-none lowercase ${
            isOnDark ? "text-white" : "text-[#0F172A]"
          }`}
        >
          <span>find</span>
          <span className="text-[#F97316]">my</span>
          <span>skills</span>
        </span>
      )}
    </span>
  );
}
