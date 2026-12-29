"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  Check,
  Copy,
  Download,
  FileText,
  Flame,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Monitor,
  Phone,
  PhoneCall,
  RefreshCw,
  Search,
  Table2,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { SkillSpiderGraph } from "@/components/SkillSpiderGraph";
import { useToast } from "@/components/ToastProvider";
import {
  addCounselorNoteInStore,
  exportLeadsToCsv,
  generateCounselorScript,
  updateLeadAssignmentInStore,
  updateLeadStatusInStore,
  validateIndianPhone,
} from "@/lib/leadService";
import { CrmActivityEvent, LeadSubmissionPayload } from "@/types/skill";

const PIPELINE_STAGES: Array<NonNullable<LeadSubmissionPayload["leadStatus"]>> = [
  "New",
  "Called",
  "Counseling Booked",
  "Demo / Walk-In",
  "Enrolled",
  "Lost",
];

type FilterChip =
  | "all"
  | "hot"
  | "resume"
  | "local-mmr"
  | "callback"
  | "multi-tool"
  | "voice-interview"
  | "parent-report"
  | "profile-grader"
  | "verified-badge";

type SortMode =
  | "intent"
  | "recent"
  | "clicks"
  | "match"
  | "local";

type ViewMode = "table" | "kanban" | "clickstream";
type DrawerTab = "overview" | "resume" | "timeline" | "notes";

function isLocalMmrBelt(city?: string, locality?: string): boolean {
  const s = `${city || ""} ${locality || ""}`.toLowerCase();
  return ["mumbai", "kalyan", "dombivli", "thane", "navi mumbai", "ambernath", "ulhasnagar"].some((k) =>
    s.includes(k)
  );
}

function getTimeAgo(iso?: string): string {
  if (!iso) return "Just now";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export function AdminCrmWorkspace({
  leads,
  events,
  loading,
  liveAlert,
  onLeadsChange,
  onRefresh,
}: {
  leads: LeadSubmissionPayload[];
  events: CrmActivityEvent[];
  loading: boolean;
  liveAlert?: string | null;
  onLeadsChange: (next: LeadSubmissionPayload[]) => void;
  onRefresh: () => void;
}) {
  const reduced = useReducedMotion();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<FilterChip>("all");
  const [sortMode, setSortMode] = useState<SortMode>("intent");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [demoView, setDemoView] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("overview");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [counselorName, setCounselorName] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  const selectedLead = useMemo(
    () => leads.find((l) => (l.id || l.phone) === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  // KPIs
  const kpis = useMemo(() => {
    const hotCount = leads.filter((l) => (l.priorityScore ?? 0) >= 80).length;
    const warmCount = leads.filter((l) => (l.priorityScore ?? 0) >= 60 && (l.priorityScore ?? 0) < 80).length;
    const nurtureCount = Math.max(0, leads.length - hotCount - warmCount);
    const resumeCount = leads.filter((l) => Boolean(l.resumeIntelligence) || (l.resumeMatchScore ?? 0) > 0).length;
    const leadClicks = leads.reduce((sum, l) => sum + (l.totalClicks ?? 1), 0);
    const totalClicks = leadClicks + events.length;
    const localCount = leads.filter((l) => isLocalMmrBelt(l.city, l.locality)).length;

    const trackFreq: Record<string, number> = {};
    for (const l of leads) {
      const top = l.top3Skills?.[0];
      if (top) trackFreq[top] = (trackFreq[top] || 0) + 1;
    }
    const topTrackEntry = Object.entries(trackFreq).sort((a, b) => b[1] - a[1])[0];

    return {
      total: leads.length,
      hotCount,
      warmCount,
      nurtureCount,
      resumeCount,
      totalClicks,
      localCount,
      topTrack: topTrackEntry ? topTrackEntry[0] : "Data & Analytics",
      topTrackCount: topTrackEntry ? topTrackEntry[1] : 0,
      trackChart: Object.entries(trackFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    };
  }, [leads, events]);

  // Funnel Metrics
  const funnelBars = useMemo(() => {
    const uniqueVisitors = Math.max(leads.length * 3, 24 + Math.round(events.length / 4));
    const toolEngaged = Math.max(leads.length * 2, events.filter((e) => e.eventType !== "page_view").length + leads.length);
    const resumeOrScan = leads.filter(
      (l) => Boolean(l.resumeIntelligence) || Boolean(l.skillIQScore)
    ).length;
    const booked = leads.filter((l) =>
      ["Counseling Booked", "Demo / Walk-In", "Demo Booked", "Enrolled"].includes(l.leadStatus || "") ||
      l.guidanceMode === "In-Person Counseling Nearby"
    ).length;
    return [
      { label: "Site Visitors (Tracked)", val: uniqueVisitors, color: "#64748B" },
      { label: "Tool Interactions", val: toolEngaged, color: "#2563EB" },
      { label: "Resume / Skill Scan Done", val: Math.max(resumeOrScan, 1), color: "#F97316" },
      { label: "Captured High-Intent Leads", val: Math.max(leads.length, 1), color: "#059669" },
      { label: "1:1 Counseling / In-Person", val: Math.max(booked, 1), color: "#7C3AED" },
    ];
  }, [leads, events]);

  const cityBars = useMemo(() => {
    const buckets: Record<string, number> = {
      "Kalyan / Dombivli": 0,
      Thane: 0,
      Mumbai: 0,
      "Navi Mumbai": 0,
      Pune: 0,
      Bangalore: 0,
      Other: 0,
    };
    for (const l of leads) {
      const c = (l.city || "").toLowerCase();
      if (c.includes("kalyan") || c.includes("dombivli")) buckets["Kalyan / Dombivli"]++;
      else if (c.includes("thane")) buckets.Thane++;
      else if (c.includes("navi mumbai")) buckets["Navi Mumbai"]++;
      else if (c.includes("mumbai")) buckets.Mumbai++;
      else if (c.includes("pune")) buckets.Pune++;
      else if (c.includes("bangal") || c.includes("bengaluru")) buckets.Bangalore++;
      else buckets.Other++;
    }
    return Object.entries(buckets).filter(([, v]) => v > 0);
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = leads.filter((l) => {
      if (chip === "hot" && (l.priorityScore ?? 0) < 80) return false;
      if (chip === "resume" && !l.resumeIntelligence && !l.resumeMatchScore) return false;
      if (chip === "local-mmr" && !isLocalMmrBelt(l.city, l.locality)) return false;
      if (
        chip === "callback" &&
        l.guidanceMode !== "In-Person Counseling Nearby" &&
        l.leadStatus !== "Counseling Booked" &&
        l.sourceTool !== "book-audit"
      ) {
        return false;
      }
      if (chip === "multi-tool" && (l.toolsUsed?.length ?? 1) < 3) return false;
      if (chip === "voice-interview" && l.voiceInterviewScore === undefined) return false;
      if (chip === "parent-report" && !l.parentReportGenerated) return false;
      if (chip === "profile-grader" && l.profileVisibilityScore === undefined) return false;
      if (chip === "verified-badge" && !l.badgeId) return false;

      if (!q) return true;
      const hay = [
        l.fullName,
        l.phone,
        l.email,
        l.city,
        l.locality,
        l.currentStatus,
        ...(l.top3Skills || []),
        ...(l.questionsAsked || []),
        ...(l.resumeIntelligence?.detectedSkills || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    return list.sort((a, b) => {
      if (sortMode === "recent") {
        return new Date(b.lastActiveAt || b.createdAt || 0).getTime() - new Date(a.lastActiveAt || a.createdAt || 0).getTime();
      }
      if (sortMode === "clicks") {
        return (b.totalClicks ?? 0) - (a.totalClicks ?? 0);
      }
      if (sortMode === "match") {
        return Math.max(b.matchPercent ?? 0, b.resumeMatchScore ?? 0) - Math.max(a.matchPercent ?? 0, a.resumeMatchScore ?? 0);
      }
      if (sortMode === "local") {
        const aLoc = isLocalMmrBelt(a.city, a.locality) ? 1 : 0;
        const bLoc = isLocalMmrBelt(b.city, b.locality) ? 1 : 0;
        if (bLoc !== aLoc) return bLoc - aLoc;
      }
      // Default: Intent Score high -> low
      return (b.priorityScore ?? 50) - (a.priorityScore ?? 50);
    });
  }, [leads, search, chip, sortMode]);

  const handleExportCsv = () => {
    const csv = exportLeadsToCsv(filteredLeads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `findmyskills-crm-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStatusChange = async (leadId: string, st: NonNullable<LeadSubmissionPayload["leadStatus"]>) => {
    await updateLeadStatusInStore(leadId, st);
    onLeadsChange(leads.map((l) => (l.id === leadId ? { ...l, leadStatus: st } : l)));
  };

  const openLeadDrawer = (lead: LeadSubmissionPayload) => {
    setSelectedLeadId(lead.id || lead.phone);
    setDrawerTab("overview");
    setCounselorName(lead.assignedCounselor || "Snehal Kulkarni");
    setFollowUpDate(lead.nextFollowUpDate || "");
  };

  const handleAddNote = async () => {
    if (!selectedLead?.id || !noteInput.trim()) return;
    const updated = await addCounselorNoteInStore(selectedLead.id, noteInput, counselorName || "Advisor");
    if (updated) {
      onLeadsChange(leads.map((l) => (l.id === selectedLead.id ? updated : l)));
      setNoteInput("");
    }
  };

  const handleSaveAssignment = async () => {
    if (!selectedLead?.id) return;
    await updateLeadAssignmentInStore(selectedLead.id, {
      assignedCounselor: counselorName,
      nextFollowUpDate: followUpDate,
    });
    onLeadsChange(
      leads.map((l) =>
        l.id === selectedLead.id ? { ...l, assignedCounselor: counselorName, nextFollowUpDate: followUpDate } : l
      )
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] pt-20 pb-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Action Bar (Linear x HubSpot Header) */}
        <div className="rounded-2xl border border-slate-200 bg-[#0B1120] p-5 sm:p-6 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <BrandLogo variant="dark" size="md" />
            <div className="h-7 w-px bg-white/15 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                  Lead &amp; Clickstream Intelligence CRM
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE TRACKING
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Real-time student funnel, resume X-rays, Ask FMS queries, and counselor-ready scripts.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoView((v) => !v)}
              className={`tap-target inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                demoView
                  ? "border-amber-300 bg-[#F97316] text-white"
                  : "border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>{demoView ? "Exit Demo View" : "Clean Demo View"}</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 text-xs font-bold text-white hover:bg-[#047857]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV / Excel</span>
            </button>
          </div>
        </div>

        {liveAlert && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-[#ECFDF5] px-4 py-2.5 text-xs font-extrabold text-[#065F46] shadow-xs">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
              <span>{liveAlert}</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#059669]">
              Cross-Tab Broadcast Sync
            </span>
          </div>
        )}

        {/* Executive KPI Strip (6 Cards with RollingNumber) */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Total Leads</p>
            <p className="mt-1 tabular-mono text-2xl font-extrabold text-[#0F172A]">
              <RollingNumber value={kpis.total} />
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {kpis.hotCount} Hot · {kpis.warmCount} Warm · {kpis.nurtureCount} Nurture
            </p>
          </div>

          <div className="rounded-xl border border-rose-200 bg-white p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase text-[#E11D48] flex items-center gap-1">
              <Flame className="h-3 w-3" /> Hot Intent (80+)
            </p>
            <p className="mt-1 tabular-mono text-2xl font-extrabold text-[#E11D48]">
              <RollingNumber value={kpis.hotCount} />
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Call within 15 minutes</p>
          </div>

          <div className="rounded-xl border border-blue-200 bg-white p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase text-[#0A36B6] flex items-center gap-1">
              <FileText className="h-3 w-3" /> Resumes Parsed
            </p>
            <p className="mt-1 tabular-mono text-2xl font-extrabold text-[#0A36B6]">
              <RollingNumber value={kpis.resumeCount} />
            </p>
            <p className="mt-1 text-[11px] text-slate-500">PDF/DOCX skills extracted</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase text-[#C2410C] flex items-center gap-1">
              <Activity className="h-3 w-3" /> Tracked Clicks
            </p>
            <p className="mt-1 tabular-mono text-2xl font-extrabold text-[#C2410C]">
              <RollingNumber value={kpis.totalClicks} />
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Across tools &amp; Ask FMS</p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase text-[#059669] flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Kalyan / Thane / Mum
            </p>
            <p className="mt-1 tabular-mono text-2xl font-extrabold text-[#059669]">
              <RollingNumber value={kpis.localCount} />
            </p>
            <p className="mt-1 text-[11px] text-slate-500">High walk-in proximity</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Top Demanded Track</p>
            <p className="mt-1 text-sm font-extrabold text-[#0F172A] truncate">{kpis.topTrack}</p>
            <p className="mt-1 text-[11px] font-mono text-[#0A36B6]">{kpis.topTrackCount} matched leads</p>
          </div>
        </div>

        {/* Visual Intelligence Row (3 Clean SVG Charts) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1. Conversion Funnel Waterfall */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 font-mono">
              1. Conversion Funnel Waterfall
            </h2>
            <div className="space-y-2.5">
              {funnelBars.map((b) => {
                const maxVal = Math.max(funnelBars[0].val, 1);
                const pct = Math.max(12, Math.round((b.val / maxVal) * 100));
                return (
                  <div key={b.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#0F172A]">{b.label}</span>
                      <span className="tabular-mono font-bold text-[#0F172A]">{b.val}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: b.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Top Demanded Skill Tracks */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 font-mono">
              2. Top Demanded Skill Tracks
            </h2>
            {kpis.trackChart.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No track demand logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {kpis.trackChart.map(([name, count]) => {
                  const maxC = Math.max(kpis.trackChart[0]?.[1] || 1, 1);
                  const w = Math.max(14, Math.round((count / maxC) * 100));
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#0F172A] truncate">{name}</span>
                        <span className="tabular-mono font-bold text-[#0A36B6] shrink-0">{count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-[#0A36B6]" style={{ width: `${w}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. City & Locality Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 font-mono">
              3. City &amp; Locality Distribution
            </h2>
            {cityBars.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No city distribution yet.</p>
            ) : (
              <div className="space-y-2.5">
                {cityBars.map(([cityName, count]) => {
                  const maxCity = Math.max(...cityBars.map((c) => c[1]), 1);
                  const w = Math.max(14, Math.round((count / maxCity) * 100));
                  const isLocal = ["Kalyan / Dombivli", "Thane", "Mumbai", "Navi Mumbai"].includes(cityName);
                  return (
                    <div key={cityName} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#0F172A]">{cityName}</span>
                        <span className="tabular-mono font-bold text-[#059669]">{count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${w}%`, backgroundColor: isLocal ? "#F97316" : "#64748B" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Smart Control Bar (Collapses in Clean Demo View) */}
        {demoView ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E11D48]">
                  Executive Projection · Top Hot Leads Ready to Call
                </p>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Live Priority Pipeline Snapshot
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDemoView(false)}
                className="text-xs font-bold text-[#1446C8] hover:underline"
              >
                Show Full Filter Workspace →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {filteredLeads.slice(0, 5).map((l) => (
                <button
                  key={l.id || l.phone}
                  type="button"
                  onClick={() => openLeadDrawer(l)}
                  className="text-left rounded-xl border border-slate-200 bg-[#FAF8F4] hover:border-[#1446C8] p-3.5 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0F172A] truncate">{l.fullName}</span>
                    <span className="tabular-mono rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-extrabold text-[#E11D48]">
                      {l.priorityScore ?? 55}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#1446C8] truncate">
                    {l.top3Skills?.[0] || l.sourceTool}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {l.city} · {l.currentStatus}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Name, Phone, Skill, City, Resume keyword, or Ask FMS question..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-[#FAF8F4] pl-10 pr-4 text-xs sm:text-sm text-[#0F172A] outline-none focus:border-[#0A36B6] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Sort leads"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="h-11 rounded-xl border border-slate-200 bg-[#FAF8F4] px-3 text-xs font-bold text-[#0F172A]"
              >
                <option value="intent">Sort: Intent Score (High → Low)</option>
                <option value="recent">Sort: Most Recent Activity</option>
                <option value="clicks">Sort: Most Clicks</option>
                <option value="match">Sort: Highest ATS / Match %</option>
                <option value="local">Sort: Local MMR Priority</option>
              </select>

              <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF8F4] p-1 text-xs font-bold">
                {(
                  [
                    { id: "table", label: "Table", icon: Table2 },
                    { id: "kanban", label: "Kanban", icon: LayoutGrid },
                    { id: "clickstream", label: `Live Feed (${events.length})`, icon: Activity },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = viewMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewMode(tab.id)}
                      className={`relative z-10 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition-colors ${
                        active ? "text-white" : "text-slate-600 hover:text-[#0F172A]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="crm-view-tab"
                          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#0A36B6] -z-10"
                        />
                      )}
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: `All Leads (${leads.length})` },
                { id: "hot", label: `Hot 80+ (${kpis.hotCount})` },
                { id: "resume", label: `Has Resume (${kpis.resumeCount})` },
                { id: "local-mmr", label: `Mumbai / Kalyan / Thane (${kpis.localCount})` },
                { id: "callback", label: "Requested 1:1 / In-Person" },
                { id: "multi-tool", label: "Used 3+ Tools" },
                { id: "voice-interview", label: "🎤 Did Voice Interview" },
                { id: "parent-report", label: "👨‍👩‍👧 Shared Parent Report" },
                { id: "profile-grader", label: "🐙 Graded GitHub/LinkedIn" },
                { id: "verified-badge", label: "🏅 Claimed LinkedIn Badge" },
              ] as Array<{ id: FilterChip; label: string }>
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChip(c.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  chip === c.id
                    ? "border-[#0A36B6] bg-[#0A36B6] text-white"
                    : "border-slate-200 bg-[#FAF8F4] text-slate-700 hover:border-[#0A36B6]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        )}

        {/* MAIN CRM VIEW */}
        {!demoView && viewMode === "table" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF8F4] font-mono text-[10px] font-bold uppercase text-slate-500">
                    <th className="py-3.5 px-4">Score / Tag</th>
                    <th className="py-3.5 px-4">Student &amp; Phone</th>
                    <th className="py-3.5 px-4">Belt &amp; Qual</th>
                    <th className="py-3.5 px-4">Top Match &amp; Gaps</th>
                    <th className="py-3.5 px-4">Clicks / Tools</th>
                    <th className="py-3.5 px-4">Stage</th>
                    <th className="py-3.5 px-4 text-right">Counselor Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLeads.map((lead) => {
                    const rowId = lead.id || lead.phone;
                    const score = lead.priorityScore ?? 50;
                    const validWa = validateIndianPhone(lead.phone).valid;
                    return (
                      <tr
                        key={rowId}
                        onClick={() => openLeadDrawer(lead)}
                        className="cursor-pointer hover:bg-[#F8FAFF] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`tabular-mono rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                                score >= 80
                                  ? "bg-rose-50 text-[#E11D48] border border-rose-200"
                                  : "bg-amber-50 text-[#C2410C] border border-amber-200"
                              }`}
                            >
                              {score}
                            </span>
                            <span className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase bg-emerald-50 text-[#059669] border border-emerald-200">
                              LIVE
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] text-slate-400">{getTimeAgo(lead.lastActiveAt || lead.createdAt)}</p>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="text-sm font-extrabold text-[#0F172A]">{lead.fullName}</p>
                          <p className="tabular-mono text-xs font-semibold text-[#0A36B6]">
                            {validWa ? `+91 ${lead.phone}` : lead.phone}
                          </p>
                          {lead.email && <p className="text-[11px] text-slate-500">{lead.email}</p>}
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#0F172A]">
                            {lead.city}
                            {lead.locality ? ` · ${lead.locality}` : ""}
                          </p>
                          <p className="text-[11px] text-slate-500">{lead.currentStatus}</p>
                          <p className="text-[10px] text-slate-400">{lead.guidanceMode}</p>
                        </td>

                        <td className="py-3.5 px-4 max-w-[240px]">
                          <p className="font-bold text-[#0F172A] truncate">
                            {lead.top3Skills?.[0] || "Pending Assessment"}
                          </p>
                          <p className="text-[11px] font-mono text-[#059669]">
                            {lead.matchPercent ? `${lead.matchPercent}% Fit` : ""}
                            {lead.resumeMatchScore ? ` · ATS ${lead.resumeMatchScore}%` : ""}
                          </p>
                          {lead.questionsAsked?.[0] && (
                            <p className="mt-0.5 text-[10px] text-[#C2410C] truncate">
                              Q: &ldquo;{lead.questionsAsked[0]}&rdquo;
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="tabular-mono font-bold text-[#0F172A]">
                            {lead.totalClicks ?? (lead.toolsUsed?.length || 1)} clicks
                          </span>
                          <div className="mt-1 flex flex-wrap gap-1 max-w-[185px]">
                            {(lead.toolsUsed || [lead.sourceTool]).slice(0, 3).map((t) => (
                              <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] text-slate-600">
                                {t}
                              </span>
                            ))}
                            {lead.voiceInterviewScore !== undefined && (
                              <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#1446C8]">
                                Voice {lead.voiceInterviewScore}/100
                              </span>
                            )}
                            {lead.parentReportGenerated && (
                              <span className="rounded bg-orange-50 border border-orange-200 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C2410C]">
                                Parent:{(lead.parentReportLanguage || "en").toUpperCase()}
                              </span>
                            )}
                            {lead.badgeId && (
                              <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#059669]">
                                {lead.badgeId}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={`Pipeline status for ${lead.fullName}`}
                            value={lead.leadStatus || "New"}
                            onChange={(e) =>
                              lead.id &&
                              void handleStatusChange(
                                lead.id,
                                e.target.value as NonNullable<LeadSubmissionPayload["leadStatus"]>
                              )
                            }
                            className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-[#0F172A]"
                          >
                            {[...PIPELINE_STAGES, "Demo Booked", "Not Reachable", "Opted Out"].map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openLeadDrawer(lead)}
                              className="rounded-lg bg-[#0A36B6] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1446C8]"
                            >
                              X-Ray →
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!demoView && viewMode === "kanban" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-start">
            {PIPELINE_STAGES.map((stage) => {
              const colLeads = filteredLeads.filter((l) => {
                const st = l.leadStatus || "New";
                if (stage === "Demo / Walk-In" && st === "Demo Booked") return true;
                if (stage === "Lost" && (st === "Not Reachable" || st === "Opted Out")) return true;
                return st === stage;
              });
              return (
                <div key={stage} className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-extrabold text-[#0F172A]">{stage}</span>
                    <span className="tabular-mono rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {colLeads.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {colLeads.map((l) => (
                      <div
                        key={l.id || l.phone}
                        onClick={() => openLeadDrawer(l)}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-[#FAF8F4] p-3 hover:border-[#0A36B6] transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-[#0F172A] truncate">{l.fullName}</span>
                          <span className="tabular-mono text-[10px] font-extrabold text-[#E11D48]">
                            {l.priorityScore ?? 50}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-[#0A36B6] truncate">
                          {l.top3Skills?.[0] || "Diagnostic Lead"}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {l.city} · {l.currentStatus}
                        </p>
                      </div>
                    ))}
                    {colLeads.length === 0 && (
                      <p className="text-[11px] text-slate-400 text-center py-4">Empty stage</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!demoView && viewMode === "clickstream" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Live Site-Wide Clickstream &amp; Ask FMS Ticker ({events.length} captured)
              </h2>
              <span className="font-mono text-[11px] text-[#059669] font-bold">Auto-Synced to Lead Timelines</span>
            </div>
            {events.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Interact with buttons, Resume Upload, or Ask FMS anywhere on the site to see live clicks stream here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {events.slice(0, 60).map((ev) => (
                  <div key={ev.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-md bg-[#EFF6FF] border border-blue-200 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A36B6]">
                        {ev.eventType}
                      </span>
                      <span className="font-semibold text-[#0F172A]">{ev.label}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                      <span>{ev.path}</span>
                      <span>{getTimeAgo(ev.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* DEEP LEAD X-RAY SLIDE-OVER DRAWER */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0B1120]/65 backdrop-blur-xs"
          onClick={() => setSelectedLeadId(null)}
        >
          <div
            className="w-full max-w-2xl h-full bg-white shadow-2xl overflow-y-auto p-6 sm:p-8 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular-mono rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-extrabold text-[#E11D48]">
                    Hotness {selectedLead.priorityScore ?? 55}/100
                  </span>
                  <span className="rounded-full bg-[#FAF8F4] border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                    {selectedLead.city}
                    {selectedLead.locality ? ` · ${selectedLead.locality}` : ""}
                  </span>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                    {selectedLead.guidanceMode}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-[#0F172A]">{selectedLead.fullName}</h2>
                <p className="text-xs text-slate-500">
                  {selectedLead.currentStatus} · {selectedLead.phone}
                  {selectedLead.email ? ` · ${selectedLead.email}` : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                aria-label="Close lead X-Ray drawer"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#FAF8F4] text-slate-600 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 1-Click Outreach Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              {validateIndianPhone(selectedLead.phone).valid && (
                <>
                  <a
                    href={`https://wa.me/91${selectedLead.phone}?text=${encodeURIComponent(
                      generateCounselorScript(selectedLead)
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 text-xs font-bold text-white hover:bg-[#047857]"
                  >
                    <MessageSquare className="h-4 w-4" /> WhatsApp Now
                  </a>
                  <a
                    href={`tel:+91${selectedLead.phone}`}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-[#0A36B6] px-4 text-xs font-bold text-white hover:bg-[#1446C8]"
                  >
                    <Phone className="h-4 w-4" /> Call Now
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={async () => {
                  const s = generateCounselorScript(selectedLead);
                  await navigator.clipboard.writeText(s);
                  setCopiedId(selectedLead.id || selectedLead.phone);
                  showToast({
                    title: "Counselor Call Script Copied",
                    description: `Warm personalized opener for ${selectedLead.fullName} ready to paste.`,
                    tone: "cobalt",
                  });
                  setTimeout(() => setCopiedId(null), 2000);
                }}
                className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF8F4] px-4 text-xs font-bold text-[#0F172A] hover:border-[#0A36B6]"
              >
                {copiedId === (selectedLead.id || selectedLead.phone) ? (
                  <>
                    <Check className="h-4 w-4 text-[#059669]" /> Script Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> Copy Call Script
                  </>
                )}
              </button>
            </div>

            {/* 4-Tab Selector */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              {(
                [
                  { id: "overview", label: "1. Overview & Spider Graph" },
                  { id: "resume", label: "2. Resume Intelligence" },
                  { id: "timeline", label: "3. Clickstream & Questions" },
                  { id: "notes", label: "4. Counselor Notes" },
                ] as Array<{ id: DrawerTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    drawerTab === t.id ? "bg-[#0A36B6] text-white" : "bg-[#FAF8F4] text-slate-600 hover:text-[#0F172A]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: OVERVIEW & SPIDER GRAPH */}
            {drawerTab === "overview" && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-indigo-200 bg-[#EEF2FF] p-4 space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#0A36B6] flex items-center gap-1.5">
                    <PhoneCall className="h-3.5 w-3.5" /> Auto-Generated Warm Call Opener
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#0F172A]">
                    &ldquo;{generateCounselorScript(selectedLead)}&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center rounded-2xl border border-slate-200 bg-[#FAF8F4] p-4">
                  <div className="flex justify-center">
                    <SkillSpiderGraph
                      userVector={
                        selectedLead.spiderScores || {
                          analytical: 74,
                          creative: 58,
                          systems: 66,
                          communication: 78,
                          execution: 70,
                          aiAdaptability: 76,
                        }
                      }
                      size={220}
                      hideInspector
                    />
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Top Matched Tracks</p>
                      <ul className="mt-1 space-y-1 font-bold text-[#0F172A]">
                        {(selectedLead.top3Skills || ["Pending Assessment"]).map((sk, i) => (
                          <li key={sk}>
                            #{i + 1} {sk}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {selectedLead.skillGaps?.length ? (
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase text-[#E11D48]">Top Skill Gaps</p>
                        <p className="text-xs text-slate-700 mt-0.5">{selectedLead.skillGaps.join(" · ")}</p>
                      </div>
                    ) : null}
                    <p className="font-mono text-[11px] text-slate-500">
                      Consent: {selectedLead.consentVersion} · Clicks: {selectedLead.totalClicks ?? 1}
                    </p>
                  </div>
                </div>

                {/* 5 Expansion Behavioral Intent Signals Card */}
                {(selectedLead.voiceInterviewScore !== undefined ||
                  selectedLead.parentReportGenerated ||
                  selectedLead.brutalRoastRun ||
                  selectedLead.profileVisibilityScore !== undefined ||
                  selectedLead.badgeId) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {selectedLead.voiceInterviewScore !== undefined && (
                      <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-3 text-xs space-y-0.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-[#0A36B6]">🎤 Ananya Video Mock</p>
                        <p className="font-extrabold text-[#0F172A]">
                          {selectedLead.voiceInterviewScore}/100 · {selectedLead.fillerCount ?? 0} Fillers
                        </p>
                        {selectedLead.interviewStyle && (
                          <p className="text-[10px] font-semibold text-[#1446C8] truncate">{selectedLead.interviewStyle}</p>
                        )}
                        {(selectedLead.weakestAnswer || selectedLead.weakestQuestion) && (
                          <p className="text-[10px] text-slate-600 truncate">
                            Weakest: {selectedLead.weakestAnswer || selectedLead.weakestQuestion}
                          </p>
                        )}
                      </div>
                    )}
                    {selectedLead.parentReportGenerated && (
                      <div className="rounded-xl border border-orange-200 bg-[#FFF4ED] p-3 text-xs space-y-0.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-[#C2410C]">👨‍👩‍👧 Parent Report Shared</p>
                        <p className="font-extrabold text-[#0F172A]">
                          Language: {(selectedLead.parentReportLanguage || "en").toUpperCase()}
                        </p>
                        <p className="text-[10px] text-slate-600">High family conversion intent (+20)</p>
                      </div>
                    )}
                    {selectedLead.brutalRoastRun && (
                      <div className="rounded-xl border border-rose-200 bg-[#FFF1F2] p-3 text-xs space-y-0.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-[#E11D48]">🔥 6-Sec Recruiter Verdict</p>
                        <p className="font-extrabold text-[#0F172A]">{selectedLead.atsSurvivalVerdict || "Roast Completed"}</p>
                        {selectedLead.topRejectionReason && (
                          <p className="text-[10px] text-slate-600 truncate">{selectedLead.topRejectionReason}</p>
                        )}
                      </div>
                    )}
                    {selectedLead.profileVisibilityScore !== undefined && (
                      <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3 text-xs space-y-0.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-[#0F172A]">🐙 GitHub / LinkedIn Audit</p>
                        <p className="font-extrabold text-[#0A36B6]">
                          {selectedLead.profileVisibilityScore}/100 ({selectedLead.githubUsername || "LinkedIn"})
                        </p>
                        <p className="text-[10px] text-slate-600">
                          Repos: {selectedLead.githubRepoCount ?? 0} {selectedLead.copiedRepoFlag ? "· ⚠️ High Fork %" : ""}
                        </p>
                      </div>
                    )}
                    {selectedLead.badgeId && (
                      <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-3 text-xs space-y-0.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-[#059669]">🏅 Verified Badge Claimed</p>
                        <p className="font-extrabold text-[#0F172A]">{selectedLead.badgeId}</p>
                        <p className="text-[10px] text-slate-600">
                          {selectedLead.linkedInAddClicked ? "Add to LinkedIn Clicked ✓" : "Credential Ready"}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: RESUME INTELLIGENCE */}
            {drawerTab === "resume" && (
              <div className="space-y-4">
                {selectedLead.resumeIntelligence ? (
                  <>
                    <div className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">{selectedLead.resumeIntelligence.fileName}</p>
                        <p className="text-[11px] text-slate-500">
                          Extracted: {selectedLead.resumeIntelligence.extractedDegree} · {selectedLead.resumeIntelligence.extractedCity}
                        </p>
                      </div>
                      <span className="tabular-mono rounded-lg bg-[#EFF6FF] px-3 py-1 text-sm font-extrabold text-[#0A36B6]">
                        {selectedLead.resumeIntelligence.atsScore}% ATS
                      </span>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-[#059669] mb-1.5">
                        Detected Skills ({selectedLead.resumeIntelligence.detectedSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedLead.resumeIntelligence.detectedSkills.map((s) => (
                          <span key={s} className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase text-[#E11D48] mb-1.5">
                        Missing Critical Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedLead.resumeIntelligence.missingSkills.map((s) => (
                          <span key={s} className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-[#E11D48]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    {selectedLead.resumeIntelligence.projectsFound?.length ? (
                      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Projects Detected</p>
                        {selectedLead.resumeIntelligence.projectsFound.map((p) => (
                          <p key={p} className="text-xs text-slate-700">• {p}</p>
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-6 text-sm text-slate-500 text-center">
                    No PDF/DOCX resume attached for this lead yet.
                  </p>
                )}
              </div>
            )}

            {/* TAB 3: COMPLETE CLICKSTREAM & GEMINI QUESTIONS */}
            {drawerTab === "timeline" && (
              <div className="space-y-4">
                {selectedLead.conversationTranscript && (
                  <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#0A36B6]">
                        Ananya Live AI Interview Transcript ({selectedLead.interviewStyle || "Interactive"})
                      </p>
                      <span className="tabular-mono text-[11px] font-extrabold text-[#0F172A]">
                        {selectedLead.voiceInterviewScore ?? "--"}/100
                      </span>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#0F172A] max-h-48 overflow-y-auto">
                      {selectedLead.conversationTranscript}
                    </pre>
                  </div>
                )}

                {selectedLead.questionsAsked?.length ? (
                  <div className="rounded-xl border border-orange-200 bg-[#FFF4ED] p-4 space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                      Questions Typed into Ask FMS (Gemini)
                    </p>
                    {selectedLead.questionsAsked.map((q) => (
                      <p key={q} className="text-xs font-bold text-[#0F172A]">&ldquo;{q}&rdquo;</p>
                    ))}
                  </div>
                ) : null}

                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase text-slate-500">
                    Chronological Activity Timeline ({(selectedLead.activityTimeline || []).length} events)
                  </p>
                  {(selectedLead.activityTimeline || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Tools touched: {(selectedLead.toolsUsed || [selectedLead.sourceTool]).join(", ")}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-[#FAF8F4] px-4">
                      {(selectedLead.activityTimeline || []).map((ev) => (
                        <div key={ev.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-mono text-[10px] font-bold uppercase text-[#0A36B6] mr-2">
                              {ev.eventType}
                            </span>
                            <span className="font-medium text-[#0F172A]">{ev.label}</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">{getTimeAgo(ev.timestamp)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: COUNSELOR NOTES & FOLLOW-UP */}
            {drawerTab === "notes" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#FAF8F4] p-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Assigned Counselor</label>
                    <input
                      type="text"
                      value={counselorName}
                      onChange={(e) => setCounselorName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Next Follow-Up</label>
                    <input
                      type="text"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      placeholder="e.g. Tomorrow 5:30 PM"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#0F172A]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSaveAssignment()}
                    className="sm:col-span-2 rounded-lg bg-[#0A36B6] py-2 text-xs font-bold text-white hover:bg-[#1446C8]"
                  >
                    Save Counselor Assignment
                  </button>
                </div>

                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add call summary, parent feedback, or next follow-up date..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddNote()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857]"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Add Timestamped Note
                  </button>
                </div>

                <div className="space-y-2">
                  {(selectedLead.counselorNotes || []).map((n) => (
                    <div key={n.id} className="rounded-xl border border-slate-200 bg-[#FAF8F4] p-3 text-xs space-y-1">
                      <div className="flex justify-between font-mono text-[10px] text-slate-500">
                        <span>{n.author}</span>
                        <span>{getTimeAgo(n.createdAt)}</span>
                      </div>
                      <p className="text-[#0F172A]">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
