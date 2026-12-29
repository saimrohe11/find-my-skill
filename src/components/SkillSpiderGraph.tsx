"use client";

import React, { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AXIS_META } from "@/data/skills";
import { AxisKey, AxisVector } from "@/types/skill";

export interface SkillSpiderGraphProps {
  userVector?: AxisVector;
  targetVector?: AxisVector;
  projectedVector?: AxisVector;
  peerVector?: AxisVector;
  secondaryVector?: AxisVector;
  userLabel?: string;
  targetLabel?: string;
  projectedLabel?: string;
  peerLabel?: string;
  secondaryLabel?: string;
  size?: number;
  variant?: "editorial" | "poster-dark" | "light" | "dark-stage";
  masked?: boolean;
  hideInspector?: boolean;
  className?: string;
}

const AXES_ORDER: AxisKey[] = [
  "analytical",
  "creative",
  "systems",
  "communication",
  "execution",
  "aiAdaptability",
];

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildPolygonPath(vector: AxisVector, cx: number, cy: number, maxR: number): string {
  const pts = AXES_ORDER.map((axis, idx) => {
    const val = Math.max(8, Math.min(100, vector[axis] ?? 50));
    const r = (val / 100) * maxR;
    return polarToCartesian(cx, cy, r, idx * 60);
  });
  return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z";
}

export function SkillSpiderGraph({
  userVector,
  targetVector,
  projectedVector,
  peerVector,
  secondaryVector,
  userLabel = "Your Current Profile",
  targetLabel = "Target Role Benchmark",
  projectedLabel = "6-Month Projected",
  peerLabel = "360° Peers",
  secondaryLabel = "Track B",
  size = 360,
  variant = "editorial",
  masked = false,
  hideInspector = false,
  className = "",
}: SkillSpiderGraphProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reduced = useReducedMotion();
  const [hoveredAxis, setHoveredAxis] = useState<AxisKey | null>(null);
  const [lockedAxis, setLockedAxis] = useState<AxisKey | null>(null);

  const isDarkPoster = variant === "poster-dark" || variant === "dark-stage";
  const inspectedAxis = hoveredAxis ?? lockedAxis;

  const vbW = 480;
  const vbH = 400;
  const cx = vbW / 2;
  const cy = vbH / 2;
  const maxR = 104;
  const rings = [20, 40, 60, 80, 100];

  const userPath = userVector ? buildPolygonPath(userVector, cx, cy, maxR) : null;
  const targetPath = targetVector ? buildPolygonPath(targetVector, cx, cy, maxR) : null;
  const projectedPath = projectedVector ? buildPolygonPath(projectedVector, cx, cy, maxR) : null;
  const peerPath = peerVector ? buildPolygonPath(peerVector, cx, cy, maxR) : null;
  const secondaryPath = secondaryVector ? buildPolygonPath(secondaryVector, cx, cy, maxR) : null;

  const axisPoints = AXES_ORDER.map((axis, idx) => {
    const angle = idx * 60;
    const outer = polarToCartesian(cx, cy, maxR, angle);
    const labelPos = polarToCartesian(cx, cy, maxR + 30, angle);
    const meta = AXIS_META.find((m) => m.key === axis)!;
    return { axis, angle, outer, labelPos, meta };
  });

  const activeMeta = inspectedAxis ? AXIS_META.find((m) => m.key === inspectedAxis) : null;
  const uActiveVal = inspectedAxis && userVector ? Math.round(userVector[inspectedAxis]) : null;
  const tActiveVal = inspectedAxis && targetVector ? Math.round(targetVector[inspectedAxis]) : null;
  const activeDelta =
    uActiveVal !== null && tActiveVal !== null && !masked ? uActiveVal - tActiveVal : null;

  const ringStroke = isDarkPoster ? "rgba(255,255,255,0.14)" : "#E2E8F0";
  const labelFill = isDarkPoster ? "#F8FAFC" : "#0F172A";
  const subFill = isDarkPoster ? "#94A3B8" : "#64748B";
  const userStroke = isDarkPoster ? "#22D3EE" : "#1446C8";
  const targetStroke = isDarkPoster ? "#FB923C" : "#EA580C";
  const projectedStroke = "#10B981";
  const peerStroke = isDarkPoster ? "#A78BFA" : "#7C3AED";

  const animTransition = reduced
    ? { duration: 0 }
    : ({ type: "spring", stiffness: 180, damping: 24 } as const);

  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        style={{ maxWidth: size + 64, width: "100%", height: "auto" }}
        role="img"
        aria-label="6-Axis Skill DNA Spider Graph"
      >
        <defs>
          <linearGradient id={`uGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={userStroke} stopOpacity={isDarkPoster ? "0.28" : "0.20"} />
            <stop offset="100%" stopColor="#2563EB" stopOpacity={isDarkPoster ? "0.10" : "0.08"} />
          </linearGradient>
          <linearGradient id={`tGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={targetStroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#E11D48" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* 5 Concentric Hexagonal Web Rings */}
        {rings.map((pct) => {
          const r = (pct / 100) * maxR;
          const pts = AXES_ORDER.map((_, idx) => polarToCartesian(cx, cy, r, idx * 60));
          const polyD =
            pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z";
          return (
            <path
              key={pct}
              d={polyD}
              fill="none"
              stroke={ringStroke}
              strokeWidth={pct === 100 ? 1.25 : 0.9}
              strokeDasharray={pct === 60 ? "3 3" : undefined}
            />
          );
        })}

        {/* Radial Axis Spokes */}
        {axisPoints.map(({ axis, outer }) => (
          <line
            key={axis}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke={inspectedAxis === axis ? userStroke : ringStroke}
            strokeWidth={inspectedAxis === axis ? 1.5 : 1}
          />
        ))}

        {/* Scale Numeric Markers on Top Spoke */}
        {[40, 60, 80, 100].map((v) => (
          <text
            key={v}
            x={cx + 5}
            y={cy - (v / 100) * maxR + 9}
            fontSize="9"
            fill={subFill}
            fontFamily="var(--font-jetbrains), monospace"
          >
            {v}
          </text>
        ))}

        {/* Projected 6-Month Profile Overlay (Emerald) */}
        {projectedPath && (
          <motion.path
            initial={false}
            animate={{ d: projectedPath }}
            transition={animTransition}
            fill="rgba(16,185,129,0.13)"
            stroke={projectedStroke}
            strokeWidth={2.2}
          />
        )}

        {/* Track B Overlay (Comparator / Plum) */}
        {secondaryPath && (
          <motion.path
            initial={false}
            animate={{ d: secondaryPath }}
            transition={animTransition}
            fill={isDarkPoster ? "rgba(167,139,250,0.15)" : "rgba(124,58,237,0.11)"}
            stroke={peerStroke}
            strokeWidth={2}
          />
        )}

        {/* Target Role Benchmark Polygon */}
        {targetPath && (
          <motion.path
            initial={false}
            animate={{ d: targetPath }}
            transition={animTransition}
            fill={`url(#tGrad-${uid})`}
            stroke={targetStroke}
            strokeWidth={2.3}
            strokeDasharray={userPath ? "5 3" : undefined}
          />
        )}

        {/* 360 Peer Polygon */}
        {peerPath && (
          <motion.path
            initial={false}
            animate={{ d: peerPath }}
            transition={animTransition}
            fill={isDarkPoster ? "rgba(167,139,250,0.15)" : "rgba(124,58,237,0.12)"}
            stroke={peerStroke}
            strokeWidth={1.9}
          />
        )}

        {/* User Current Profile Polygon */}
        {userPath && (
          <motion.path
            initial={false}
            animate={{ d: userPath }}
            transition={animTransition}
            fill={`url(#uGrad-${uid})`}
            stroke={userStroke}
            strokeWidth={2.5}
          />
        )}

        {/* Automatic Gap Connectors where Target - User >= 12 */}
        {!masked &&
          userVector &&
          targetVector &&
          axisPoints.map(({ axis, angle }) => {
            const u = userVector[axis];
            const t = targetVector[axis];
            const gap = Math.round(t - u);
            if (gap < 12) return null;
            const pu = polarToCartesian(cx, cy, (u / 100) * maxR, angle);
            const pt = polarToCartesian(cx, cy, (t / 100) * maxR, angle);
            const isHovered = inspectedAxis === axis;
            return (
              <g key={`gap-${axis}`}>
                <line
                  x1={pu.x}
                  y1={pu.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#FB7185"
                  strokeWidth={isHovered ? 2.6 : 1.9}
                  strokeDasharray="3 2"
                />
                <circle cx={pt.x} cy={pt.y} r={isHovered ? 4 : 3} fill="#E11D48" />
                {isHovered && (
                  <g>
                    <rect
                      x={pt.x - 24}
                      y={pt.y - 20}
                      width="48"
                      height="15"
                      rx="4"
                      fill="#E11D48"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fontFamily="var(--font-jetbrains), monospace"
                      fill="#FFFFFF"
                    >
                      -{gap} gap
                    </text>
                  </g>
                )}
              </g>
            );
          })}

        {/* Interactive Vertex Nodes */}
        {AXES_ORDER.map((axis, idx) => {
          const val = userVector ? userVector[axis] : targetVector?.[axis];
          if (val === undefined) return null;
          const p = polarToCartesian(cx, cy, (Math.max(8, val) / 100) * maxR, idx * 60);
          const isInspected = inspectedAxis === axis;
          return (
            <g key={`dot-${axis}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isInspected ? 12 : 9}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredAxis(axis)}
                onMouseLeave={() => setHoveredAxis(null)}
                onClick={() => setLockedAxis((prev) => (prev === axis ? null : axis))}
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={isInspected ? 5.5 : 4.2}
                fill={userVector ? userStroke : targetStroke}
                stroke="#FFFFFF"
                strokeWidth={1.6}
                className="pointer-events-none"
              />
            </g>
          );
        })}

        {/* Dual-Line Plain-English Axis Labels */}
        {axisPoints.map(({ axis, labelPos, meta }) => {
          const uScore = userVector?.[axis];
          const tScore = targetVector?.[axis];
          const anchor = Math.abs(labelPos.x - cx) < 14 ? "middle" : labelPos.x > cx ? "start" : "end";
          const isInspected = inspectedAxis === axis;

          return (
            <g
              key={`label-${axis}`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredAxis(axis)}
              onMouseLeave={() => setHoveredAxis(null)}
              onClick={() => setLockedAxis((prev) => (prev === axis ? null : axis))}
            >
              <text
                x={labelPos.x}
                y={labelPos.y - 8}
                textAnchor={anchor}
                fontSize="11.5"
                fontWeight="700"
                fill={isInspected ? userStroke : labelFill}
              >
                {meta.shortLabel}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 4}
                textAnchor={anchor}
                fontSize="9"
                fill={subFill}
              >
                {meta.plainSub}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 17}
                textAnchor={anchor}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="var(--font-jetbrains), monospace"
                fill={isInspected ? targetStroke : userStroke}
              >
                {masked
                  ? "Locked"
                  : uScore !== undefined && tScore !== undefined
                    ? `${Math.round(uScore)} vs ${Math.round(tScore)}`
                    : tScore !== undefined
                      ? `${Math.round(tScore)}/100`
                      : uScore !== undefined
                        ? `${Math.round(uScore)}/100`
                        : ""}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Layer Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-medium">
        {userVector && (
          <span className={`inline-flex items-center gap-1.5 ${isDarkPoster ? "text-[#F8FAFC]" : "text-[#0F172A]"}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: userStroke }} />
            {userLabel}
          </span>
        )}
        {targetVector && (
          <span className={`inline-flex items-center gap-1.5 ${isDarkPoster ? "text-slate-200" : "text-[#475569]"}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: targetStroke }} />
            {targetLabel}
          </span>
        )}
        {projectedVector && (
          <span className={`inline-flex items-center gap-1.5 ${isDarkPoster ? "text-emerald-300" : "text-[#059669]"}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: projectedStroke }} />
            {projectedLabel}
          </span>
        )}
        {secondaryVector && (
          <span className={`inline-flex items-center gap-1.5 ${isDarkPoster ? "text-violet-200" : "text-[#7C3AED]"}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: peerStroke }} />
            {secondaryLabel}
          </span>
        )}
        {peerVector && (
          <span className={`inline-flex items-center gap-1.5 ${isDarkPoster ? "text-violet-200" : "text-[#7C3AED]"}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: peerStroke }} />
            {peerLabel}
          </span>
        )}
      </div>

      {/* Interactive Axis Inspector Panel */}
      {!hideInspector && (
        <div
          className={`mt-3.5 w-full rounded-xl border p-3.5 text-xs ${
            isDarkPoster
              ? "border-white/15 bg-white/[0.06] text-slate-200"
              : "border-slate-200 bg-[#FAF8F4] text-[#475569]"
          }`}
        >
          {activeMeta && !masked ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className={`font-bold text-sm ${isDarkPoster ? "text-white" : "text-[#0F172A]"}`}>
                    {activeMeta.shortLabel}
                  </span>
                  <span className="ml-2 font-mono text-[11px] opacity-80">
                    ({activeMeta.plainSub})
                  </span>
                </div>

                {activeDelta !== null ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                      activeDelta >= 0
                        ? "bg-[#ECFDF5] text-[#059669]"
                        : activeDelta > -12
                          ? "bg-[#EFF6FF] text-[#1446C8]"
                          : "bg-[#FFF1F2] text-[#E11D48]"
                    }`}
                  >
                    {activeDelta >= 0
                      ? `Strong Edge (+${activeDelta})`
                      : activeDelta > -12
                        ? `Close Match (${activeDelta})`
                        : `Priority Skill Gap (${activeDelta} pts)`}
                  </span>
                ) : uActiveVal !== null ? (
                  <span className="font-mono text-xs font-bold text-[#22D3EE]">
                    Your Score: {uActiveVal}/100
                  </span>
                ) : null}
              </div>

              {uActiveVal !== null && tActiveVal !== null && (
                <p className={`font-mono text-[11px] ${isDarkPoster ? "text-slate-300" : "text-slate-600"}`}>
                  Your Score: <strong className={isDarkPoster ? "text-white" : "text-[#0F172A]"}>{uActiveVal}/100</strong> vs Needed for{" "}
                  <strong>{targetLabel}</strong>: <strong className={isDarkPoster ? "text-[#FB923C]" : "text-[#C2410C]"}>{tActiveVal}/100</strong>
                </p>
              )}

              <p className={`leading-relaxed ${isDarkPoster ? "text-slate-300" : "text-[#475569]"}`}>
                <strong className={isDarkPoster ? "text-white" : "text-[#0F172A]"}>Plain-English Fix:</strong> {activeMeta.fixHint}
              </p>
            </div>
          ) : (
            <p className={`text-center text-[11px] ${isDarkPoster ? "text-slate-300" : "text-slate-500"}`}>
              {masked
                ? "Fill the free access form once to inspect interactive axis gaps & 6-month fixes."
                : "Click or hover any vertex above (e.g. Data & Logic) to inspect exact gap points & 5-week fix."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
