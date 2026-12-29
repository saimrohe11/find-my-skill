"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Briefcase, Compass, GraduationCap, MapPin, Plane, Sparkles, Users } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { FoilTiltCard } from "./motion/FoilTiltCard";
import { ScrollReveal } from "./motion/ScrollPrimitives";
import { useAccessGate } from "@/context/AccessGateContext";
import { useAuth } from "@/context/AuthContext";

const FAST_TRACK_ITEMS = [
  { label: "Merit Skill Track", sub: "Structured 6-month projects", icon: Award },
  { label: "B.Com / Non-IT Switcher", sub: "No-heavy-coding pivots", icon: Compass },
  { label: "Final-Year Student", sub: "Placement-ready before exams", icon: GraduationCap },
  { label: "Women in Tech", sub: "Flexible & remote tracks", icon: Sparkles },
  { label: "Fresher Job-Seeker", sub: "ATS resume + mock rounds", icon: Briefcase },
  { label: "Tier-2 / Bharat Access", sub: "100% free tools anywhere", icon: MapPin },
];

export function PerforatedSkillPass() {
  const router = useRouter();
  const { unlocked, openGateModal } = useAccessGate();
  const { openAuthModal } = useAuth();

  const handleEligibilityClick = () => {
    if (unlocked) {
      router.push("/tools/salary-roi");
      return;
    }
    openGateModal({
      sourceTool: "boarding-pass-eligibility",
      heading: "Claim Your 100% Free Skill Pass",
      subheading: "Save ₹3,00,000+ vs traditional 2-year degrees — unlock all 15 career tools & personalized 5-page PDF.",
      ctaLabel: "Check Eligibility & Unlock Free",
    });
  };

  return (
    <section className="fms-paper-texture py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-200/70">
      <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Value Proposition & 2x3 Icon Highlights */}
        <ScrollReveal className="lg:col-span-6 space-y-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-[#FFF4ED] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
              Free Skill &amp; Upskilling Pass
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
              Save up to <span className="text-[#C2410C]">₹3,00,000+</span> vs. traditional 2-year degrees.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
              Avoid spending ₹4L–₹18L on outdated theory before verifying real hiring demand. Claim your free Find My Skills diagnostic pass built for every Indian learner stage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FAST_TRACK_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF4ED] text-[#EA580C]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{item.label}</p>
                    <p className="text-xs text-[#64748B]">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={handleEligibilityClick}
              className="btn-cobalt-sheen tap-target rounded-lg bg-[#0A36B6] hover:bg-[#1446C8] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors"
            >
              Check My Eligibility ›
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("signup")}
              className="tap-target rounded-lg border border-slate-300 bg-white hover:border-[#0A36B6] px-5 py-3 text-xs sm:text-sm font-bold text-[#0F172A] transition-colors"
            >
              Create Free Account
            </button>
            <span className="text-xs font-mono font-semibold text-slate-500">
              <Users className="inline h-3.5 w-3.5 mr-1 text-[#059669]" />
              34 verified 2026–27 hiring tracks
            </span>
          </div>
        </ScrollReveal>

        {/* Right Perforated Boarding-Pass Ticket Card */}
        <ScrollReveal delay={0.08} className="lg:col-span-6">
          <FoilTiltCard maxTiltDeg={5.5}>
            <div className="relative flex flex-col sm:flex-row rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-gradient-to-br from-[#0B1120] via-[#131B31] to-[#432312] text-white">
            {/* Semicircular Ticket Tear Notches */}
            <span
              className="hidden sm:block absolute top-0 left-[69%] -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-[#FAF8F4] z-20"
              aria-hidden="true"
            />
            <span
              className="hidden sm:block absolute bottom-0 left-[69%] -translate-x-1/2 translate-y-1/2 h-6 w-6 rounded-full bg-[#FAF8F4] z-20"
              aria-hidden="true"
            />

            {/* Main Left Pass Body */}
            <div className="flex-1 p-6 sm:p-7 space-y-5 sm:border-r border-dashed border-white/25">
              <div className="flex items-center justify-between gap-2">
                <BrandLogo variant="dark" size="sm" />
                <div className="text-right">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#F97316]">
                    SKILL PASS
                  </p>
                  <p className="font-mono text-[10px] text-slate-300">SESSION 2026–27</p>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <span>FROM</span>
                  <span>TO</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white">
                  <span>Current Degree</span>
                  <span className="flex-1 flex items-center justify-center gap-1.5 px-1 text-[#F97316]">
                    <span className="h-px flex-1 border-t border-dashed border-white/30" />
                    <Plane className="h-3.5 w-3.5 shrink-0" />
                    <span className="h-px flex-1 border-t border-dashed border-white/30" />
                  </span>
                  <span className="text-emerald-300">₹6–18 LPA Role</span>
                </div>
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                  DIAGNOSTIC + 15 TOOLS + 5-PAGE PDF
                </p>
                <p className="mt-1 tabular-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                  100% FREE
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#1446C8]" />
                    <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                    <span className="h-2 w-2 rounded-full bg-[#F97316]" />
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                    <span className="h-2 w-2 rounded-full bg-[#A855F7]" />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-200">6 ways to fast-track</span>
                </div>
                <Link href="/tools/salary-roi" className="text-xs font-bold text-[#F97316] hover:underline">
                  ROI Sim →
                </Link>
              </div>
            </div>

            {/* Right Boarding Stub With Crisp Vector Barcode */}
            <div className="sm:w-[31%] bg-black/25 p-5 sm:p-6 flex sm:flex-col items-center justify-between gap-4 text-center">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">PASS VALUE</p>
                <p className="tabular-mono text-lg font-extrabold text-emerald-300">₹0 Cost</p>
              </div>

              {/* Crisp Vector Barcode */}
              <svg width="78" height="44" viewBox="0 0 78 44" fill="none" aria-hidden="true" className="opacity-90">
                {[
                  [2, 3], [7, 1.5], [11, 4], [17, 2], [21, 1.5], [25, 3.5], [31, 2],
                  [35, 1.5], [39, 4], [45, 2.5], [50, 1.5], [54, 3.5], [60, 2], [65, 3], [71, 2], [75, 1.5],
                ].map(([x, w], idx) => (
                  <rect key={idx} x={x} y="4" width={w} height="34" fill="#FFFFFF" fillOpacity="0.88" />
                ))}
              </svg>

              <div className="text-center">
                <p className="font-mono text-[10px] text-slate-300">FMS-INDIA-2026</p>
                <p className="font-mono text-[9px] text-[#F97316] uppercase">Zero Paywalls</p>
              </div>
            </div>
            </div>
          </FoilTiltCard>
        </ScrollReveal>
      </div>
    </section>
  );
}
