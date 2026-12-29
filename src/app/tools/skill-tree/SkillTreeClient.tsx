"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Lock, ZoomIn, ZoomOut } from "lucide-react";
import { motion } from "framer-motion";
import { SKILL_TREES } from "@/data/skillTrees";
import { loadTreeProgress, NodeProgressState, saveTreeProgress } from "@/lib/sessionStore";
import { useAccessGate } from "@/context/AccessGateContext";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";

const STATE_META: Record<NodeProgressState, { label: string; badgeCls: string; nodeCls: string }> = {
  "not-started": {
    label: "Not Started",
    badgeCls: "bg-[#FAF8F5] text-[#4B5563] border border-gray-200",
    nodeCls: "border-gray-200 bg-[#FFFFFF]",
  },
  learning: {
    label: "Learning",
    badgeCls: "bg-[#FEF3C7] text-[#B45309] border border-[#FCD34D]",
    nodeCls: "border-[#B45309] bg-[#FFFBEB]",
  },
  mastered: {
    label: "Mastered",
    badgeCls: "bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]",
    nodeCls: "border-[#15803D] bg-[#F0FDF4]",
  },
};

export default function SkillTreePage() {
  const { unlocked, openGateModal, recordToolActivity } = useAccessGate();
  const [selectedSlug, setSelectedSlug] = useState(SKILL_TREES[0].trackSlug);
  const [progress, setProgress] = useState<Record<string, NodeProgressState>>({});
  const [activeNodeId, setActiveNodeId] = useState<string>(SKILL_TREES[0].nodes[0].id);
  const [compactGraph, setCompactGraph] = useState(false);
  const [edges, setEdges] = useState<
    Array<{ id: string; fromId: string; toId: string; d: string; x1: number; y1: number; x2: number; y2: number }>
  >([]);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setProgress(loadTreeProgress());
    });
    return () => {
      active = false;
    };
  }, []);

  const tree = SKILL_TREES.find((t) => t.trackSlug === selectedSlug) ?? SKILL_TREES[0];
  const activeNode = tree.nodes.find((n) => n.id === activeNodeId) ?? tree.nodes[0];

  useEffect(() => {
    const computeEdges = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cRect = canvas.getBoundingClientRect();
      const next: Array<{
        id: string;
        fromId: string;
        toId: string;
        d: string;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
      }> = [];

      for (const node of tree.nodes) {
        const toEl = nodeRefs.current[node.id];
        if (!toEl) continue;
        const toRect = toEl.getBoundingClientRect();

        for (const depId of node.dependsOn) {
          const fromEl = nodeRefs.current[depId];
          if (!fromEl) continue;
          const fromRect = fromEl.getBoundingClientRect();

          const sameRow =
            Math.abs(fromRect.top - toRect.top) <
            Math.min(fromRect.height, toRect.height) * 0.65;

          if (sameRow) {
            const fromLeftOfTo = fromRect.left < toRect.left;
            const x1 = (fromLeftOfTo ? fromRect.right : fromRect.left) - cRect.left;
            const y1 = fromRect.top + fromRect.height / 2 - cRect.top;
            const x2 = (fromLeftOfTo ? toRect.left : toRect.right) - cRect.left;
            const y2 = toRect.top + toRect.height / 2 - cRect.top;
            const midX = (x1 + x2) / 2;
            next.push({
              id: `${depId}->${node.id}`,
              fromId: depId,
              toId: node.id,
              d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
              x1,
              y1,
              x2,
              y2,
            });
          } else {
            const x1 = fromRect.left + fromRect.width / 2 - cRect.left;
            const y1 = fromRect.bottom - cRect.top;
            const x2 = toRect.left + toRect.width / 2 - cRect.left;
            const y2 = toRect.top - cRect.top;
            const midY = (y1 + y2) / 2;
            next.push({
              id: `${depId}->${node.id}`,
              fromId: depId,
              toId: node.id,
              d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
              x1,
              y1,
              x2,
              y2,
            });
          }
        }
      }

      setEdges(next);
    };

    const raf = window.requestAnimationFrame(computeEdges);
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => window.requestAnimationFrame(computeEdges))
        : null;
    if (ro && canvasRef.current) ro.observe(canvasRef.current);
    window.addEventListener("resize", computeEdges);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", computeEdges);
    };
  }, [tree, compactGraph, progress]);

  const masteredCount = tree.nodes.filter((n) => progress[n.id] === "mastered").length;
  const learningCount = tree.nodes.filter((n) => progress[n.id] === "learning").length;
  const readinessPct = Math.round(((masteredCount + learningCount * 0.4) / tree.nodes.length) * 100);
  const remainingHours = tree.nodes
    .filter((n) => progress[n.id] !== "mastered")
    .reduce((acc, n) => acc + n.hours, 0);

  const requireGateForAction = (cb: () => void, desc: string) => {
    if (unlocked) {
      cb();
      recordToolActivity({ toolId: "skill-tree" });
      return;
    }
    openGateModal({
      sourceTool: "skill-tree",
      heading: "Unlock Full Interactive Skill Trees",
      subheading: `${desc} Fill once to unlock all 8 SVG dependency trees, progress tracking, and 11 more tools free.`,
      ctaLabel: "Unlock All Skill Trees Free",
      onSuccess: () => {
        cb();
        recordToolActivity({ toolId: "skill-tree" });
      },
    });
  };

  const setNodeState = (nodeId: string, state: NodeProgressState) => {
    requireGateForAction(() => {
      const next = { ...progress, [nodeId]: state };
      setProgress(next);
      saveTreeProgress(next);
    }, "Track real skill mastery across Tiers 1–4.");
  };

  const tiers = [1, 2, 3, 4] as const;

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mint"
        bgImage="/images/sandbox-lab-bg.webp"
        bgAlt="Dark engineering desk with luminous cyber-teal glow"
        eyebrow="Tool 02 · Interactive Learning Graph"
        titlePre="Interactive Node"
        titleAccent="Skill Trees"
        description="Tier 1 foundation nodes preview free below. Unlock once to inspect core Tiers 2–4, toggle mastery states, and switch tracks."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: "Node Skill Tree" },
        ]}
        stats={[
          { label: "Skill Trees", value: SKILL_TREES.length },
          { label: "Readiness", raw: unlocked ? `${readinessPct}%` : "Preview" },
          { label: "Remaining", raw: unlocked ? `${remainingHours}h` : "--h" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="fruitful-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
              Active Blueprint Progress
            </p>
            <h2 className="text-xl font-extrabold text-[#0F172A]">{tree.title}</h2>
          </div>

          <div className="flex items-center gap-6">
            <div>
              <p className="font-mono text-[10px] uppercase text-[#64748B]">Readiness</p>
              <p className="tabular-mono text-xl font-extrabold text-[#059669]">
                {unlocked ? `${readinessPct}%` : "Preview"}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#64748B]">Remaining</p>
              <p className="tabular-mono text-xl font-extrabold text-[#0F172A]">
                {unlocked ? `${remainingHours}h` : "--h"}
              </p>
            </div>
          </div>
        </div>

        {/* Track Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {SKILL_TREES.map((t, idx) => (
            <button
              key={t.trackSlug}
              type="button"
              onClick={() => {
                if (idx === 0 || unlocked) {
                  setSelectedSlug(t.trackSlug);
                  setActiveNodeId(t.nodes[0].id);
                  if (unlocked) recordToolActivity({ toolId: "skill-tree" });
                } else {
                  requireGateForAction(() => {
                    setSelectedSlug(t.trackSlug);
                    setActiveNodeId(t.nodes[0].id);
                  }, `Open the ${t.title} dependency graph.`);
                }
              }}
              className={`tap-target rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 ${
                t.trackSlug === tree.trackSlug
                  ? "border-[#1446C8] bg-[#1446C8] text-white"
                  : "border-gray-200 bg-[#FFFFFF] text-[#1A1D21] hover:border-[#1446C8]"
              }`}
            >
              {!unlocked && idx > 0 && <Lock className="h-3 w-3 text-[#6B7280]" />}
              <span>{t.title.replace(" Dependency Tree", "")}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* SVG Dependency Graph */}
          <div className="lg:col-span-7 fruitful-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  {tree.title}
                </h2>
                <p className="text-xs text-[#64748B]">{tree.subtitle}</p>
              </div>
              <div className="inline-flex items-center rounded-xl border border-gray-200 bg-[#FAF8F5] p-0.5">
                <button
                  type="button"
                  onClick={() => setCompactGraph(true)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors duration-150 ${
                    compactGraph ? "bg-[#1446C8] text-white" : "text-[#4B5563] hover:text-[#1A1D21]"
                  }`}
                >
                  <ZoomOut className="h-3.5 w-3.5" /> 85%
                </button>
                <button
                  type="button"
                  onClick={() => setCompactGraph(false)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors duration-150 ${
                    !compactGraph ? "bg-[#1446C8] text-white" : "text-[#4B5563] hover:text-[#1A1D21]"
                  }`}
                >
                  <ZoomIn className="h-3.5 w-3.5" /> 100%
                </button>
              </div>
            </div>

            <div ref={canvasRef} className={`${compactGraph ? "space-y-4" : "space-y-7"} relative`}>
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full z-0 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <marker id="fms-arrow-default" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#CBD5E1" />
                  </marker>
                  <marker id="fms-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#B45309" />
                  </marker>
                  <marker id="fms-arrow-unlock" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#1446C8" />
                  </marker>
                  <marker id="fms-arrow-mastered" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#15803D" />
                  </marker>
                </defs>
                {edges.map((edge) => {
                  const isIncoming = edge.toId === activeNode.id;
                  const isOutgoing = edge.fromId === activeNode.id;
                  const fromMastered = unlocked && progress[edge.fromId] === "mastered";

                  const stroke = isIncoming
                    ? "#B45309"
                    : isOutgoing
                      ? "#1446C8"
                      : fromMastered
                        ? "#15803D"
                        : "#CBD5E1";

                  const markerId = isIncoming
                    ? "url(#fms-arrow-active)"
                    : isOutgoing
                      ? "url(#fms-arrow-unlock)"
                      : fromMastered
                        ? "url(#fms-arrow-mastered)"
                        : "url(#fms-arrow-default)";

                  return (
                    <g key={edge.id}>
                      <motion.path
                        d={edge.d}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={isIncoming || isOutgoing ? 2 : 1.3}
                        strokeDasharray={isIncoming || isOutgoing ? undefined : "4 4"}
                        markerEnd={markerId}
                        initial={{ pathLength: 0, opacity: 0.25 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      />
                      <circle cx={edge.x1} cy={edge.y1} r={2.5} fill={stroke} />
                    </g>
                  );
                })}
              </svg>

              {tiers.map((tierNum) => {
                const tierNodes = tree.nodes.filter((n) => n.tier === tierNum);
                if (!tierNodes.length) return null;
                const lockedTier = !unlocked && tierNum > 1;
                return (
                  <div key={tierNum} className="relative z-10">
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className="bg-white pr-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#6B7280]">
                        Tier {tierNum}{" "}
                        {tierNum === 1 ? "(Foundations Preview)" : tierNum === 4 ? "(Capstone)" : ""}
                      </span>
                      <div className="h-px flex-1 bg-gray-200" />
                    </div>

                    <div className={`grid grid-cols-1 sm:grid-cols-2 ${compactGraph ? "gap-2.5" : "gap-4"}`}>
                      {tierNodes.map((node) => {
                        const st = progress[node.id] || "not-started";
                        const meta = STATE_META[st];
                        const isSelected = activeNode.id === node.id;
                        return (
                          <button
                            key={node.id}
                            ref={(el) => {
                              nodeRefs.current[node.id] = el;
                            }}
                            type="button"
                            onClick={() => {
                              if (lockedTier) {
                                requireGateForAction(() => setActiveNodeId(node.id), `Inspect ${node.title} tools & checklists.`);
                              } else {
                                setActiveNodeId(node.id);
                              }
                            }}
                            className={`tap-target rounded-xl border ${
                              compactGraph ? "p-3" : "p-4"
                            } text-left transition-colors duration-150 ${meta.nodeCls} ${
                              isSelected ? "border-[#1446C8] ring-2 ring-[#1446C8]/25" : "hover:border-[#1446C8]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.badgeCls}`}>
                                {lockedTier ? "Locked" : meta.label}
                              </span>
                              <span className="tabular-mono text-[11px] text-[#6B7280] flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {node.hours}h
                              </span>
                            </div>
                            <p
                              className={`mt-2 text-sm font-bold text-[#1A1D21] ${
                                lockedTier ? "blur-[3px] select-none" : ""
                              }`}
                            >
                              {node.title}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {!unlocked && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      requireGateForAction(() => {}, "Reveal Tiers 2–4, checklists, and mastery tracking across all 8 tracks.")
                    }
                    className="tap-target w-full rounded-xl bg-[#1446C8] py-3.5 text-sm font-semibold text-white hover:bg-[#0F37A3] transition-colors duration-150 shadow-xs"
                  >
                    Unlock Full Skill Tree &amp; Checklists Free
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Node Inspector */}
          <div className="lg:col-span-5 fruitful-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                Tier {activeNode.tier} Node · ~{activeNode.hours} Study Hours
              </span>
              <h3 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                {activeNode.title}
              </h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">{activeNode.summary}</p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-2">
                Core Tools in Node
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeNode.tools.map((tool) => (
                  <span key={tool} className="rounded-lg border border-gray-200 bg-[#FAF8F5] px-2.5 py-1 font-mono text-xs text-[#1A1D21]">
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-2">
                Verification Checklist
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-[#1A1D21]">
                {activeNode.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-2">
                Mark Node Status
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["not-started", "learning", "mastered"] as const).map((st) => {
                  const active = (progress[activeNode.id] || "not-started") === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNodeState(activeNode.id, st)}
                      className={`tap-target rounded-xl border text-xs font-semibold transition-colors duration-150 ${
                        active
                          ? st === "mastered"
                            ? "border-[#15803D] bg-[#15803D] text-white"
                            : st === "learning"
                              ? "border-[#B45309] bg-[#B45309] text-white"
                              : "border-[#1446C8] bg-[#1446C8] text-white"
                          : "border-gray-200 bg-[#FFFFFF] text-[#4B5563] hover:border-[#1446C8]"
                      }`}
                    >
                      {STATE_META[st].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 flex flex-wrap gap-2">
              <Link
                href={`/skills/${tree.trackSlug}`}
                className="tap-target flex-1 rounded-xl bg-[#1446C8] text-white flex items-center justify-center gap-1.5 text-xs font-semibold hover:bg-[#0F37A3]"
              >
                Full Track Guide <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/tools/skill-stacker"
                className="tap-target flex-1 rounded-xl border border-gray-200 bg-[#FAF8F5] text-[#1A1D21] flex items-center justify-center text-xs font-semibold hover:border-[#1446C8]"
              >
                Salary Stacker
              </Link>
            </div>
          </div>
        </div>
      </div>

      <RecommendedToolsRail currentHref="/tools/skill-tree" />
    </div>
  );
}
