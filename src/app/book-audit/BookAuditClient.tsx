"use client";

import React, { useState } from "react";
import { MapPin, ShieldCheck, Video } from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { UniversalAccessGate } from "@/components/UniversalAccessGate";
import { useAccessGate } from "@/context/AccessGateContext";
import { LeadSubmissionPayload } from "@/types/skill";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";

export default function BookAuditPage() {
  const { pass, grantPass } = useAccessGate();
  const [slug, setSlug] = useState("data-science-ai");
  const [confirmedLead, setConfirmedLead] = useState<LeadSubmissionPayload | null>(null);
  const track = SKILL_TRACKS.find((s) => s.slug === slug) ?? SKILL_TRACKS[0];

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mango"
        bgImage="/images/audit-mentor-bg.webp"
        bgAlt="Modern architectural mentorship lounge overlooking twilight skyline"
        eyebrow="Free 1:1 Advisor Session"
        titlePre="Schedule Your Free"
        titleAccent="1:1 Skill Audit"
        description="Review coding requirements, degree transition timelines, portfolio projects, and city-specific Indian salary bands with a dedicated advisor at zero fee."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Book 1:1 Audit" },
        ]}
        stats={[
          { label: "Duration", raw: "15 Mins" },
          { label: "Fee", raw: "₹0 (Free)" },
          { label: "Hubs", raw: "Online + MMR" },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="fruitful-card rounded-2xl p-5 space-y-2">
            <label htmlFor="audit-track" className="block text-xs font-bold text-[#0F172A]">
              Primary Skill Track Interest
            </label>
            <select
              id="audit-track"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="tap-target w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F172A] focus:border-[#1446C8] outline-none"
            >
              {SKILL_TRACKS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            <div className="fruitful-card rounded-2xl p-4 flex items-start gap-3">
              <Video className="h-4 w-4 text-[#1446C8] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#0F172A]">Online Video / WhatsApp Session</p>
                <p className="text-xs text-[#475569]">Available pan-India (Pune, Bengaluru, NCR, Tier-2).</p>
              </div>
            </div>
            <div className="fruitful-card rounded-2xl p-4 flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#EA580C] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#0F172A]">In-Person Counseling Nearby</p>
                <p className="text-xs text-[#475569]">
                  Guidance desks available across Mumbai, Thane, Kalyan-Dombivli &amp; Navi Mumbai.
                </p>
              </div>
            </div>
            <div className="fruitful-card rounded-2xl p-4 flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#0F172A]">DPDP Act 2023 Protected</p>
                <p className="text-xs text-[#475569]">Single-purpose consent; withdraw or delete data anytime.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {confirmedLead || pass ? (
            <div className="fruitful-card rounded-2xl p-8 space-y-3">
              <p className="font-mono text-xs uppercase font-bold text-[#059669]">
                Audit Request Confirmed
              </p>
              <h2 className="text-3xl font-extrabold text-[#0F172A]">
                Booked for {confirmedLead?.fullName || pass?.fullName}
              </h2>
              <p className="text-sm text-[#475569]">
                Your 15-minute 1:1 advisor review for <strong>{track.title}</strong> is queued on{" "}
                <span className="tabular-mono font-bold text-[#1446C8]">
                  +91 {confirmedLead?.phone || pass?.phone}
                </span>{" "}
                ({confirmedLead?.guidanceMode || pass?.guidanceMode}).
              </p>
            </div>
          ) : (
            <UniversalAccessGate
              variant="inline"
              sourceTool="book-audit"
              showCallbackWindow={true}
              contextPayload={{ top3Skills: [track.title] }}
              ctaLabel="Confirm Free 1:1 Skill Audit Call"
              heading="Book Your Free 1:1 Skill Audit"
              subheading="Choose your callback window and Online vs. In-Person guidance mode."
              onSuccess={(lead) => {
                grantPass(lead);
                setConfirmedLead(lead);
              }}
            />
          )}
        </div>
      </div>

      <RecommendedToolsRail currentHref="/book-audit" />
    </div>
  );
}
