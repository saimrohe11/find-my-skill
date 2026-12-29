import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo";
import { PageCinematicHero } from "@/components/PageCinematicHero";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Notice & DPDP Act 2023 Compliance",
  description:
    "How Find My Skills handles consent, student profile protection, and 1-click consent withdrawal under India's DPDP Act 2023 and DPDP Rules 2025.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="mint"
        bgImage="/images/audit-mentor-bg.webp"
        bgAlt="Warm twilight consultation backdrop"
        eyebrow="DPDP Act 2023 & Rules 2025 · Consent v1.0-2026"
        titlePre="Find My Skills Privacy &"
        titleAccent="Consent Notice"
        description="Transparent, purpose-limited handling of Indian student assessment records and optional advisor callbacks with 1-click consent withdrawal."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Privacy Notice" },
        ]}
        stats={[
          { label: "Paid Paywalls", value: 0 },
          { label: "Consent", raw: "dpdp-2023" },
        ]}
      />

      <div className="py-10 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl fruitful-card rounded-2xl p-7 sm:p-10 space-y-6">
          <div className="flex items-center gap-2 text-[#059669] font-mono text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" />
            <span>DPDP Act 2023 &amp; Rules 2025 Notice · Consent v1.0-2026</span>
          </div>

        <p className="text-sm leading-relaxed text-[#4B5563]">
          Find My Skills is an independent, 100% free Indian skill intelligence platform with zero paid plans or credit-card gates. All reports and 12 diagnostic tools unlock permanently through a single free verification submission.
        </p>

        <div className="space-y-4 text-sm leading-relaxed text-[#4B5563]">
          <section>
            <h2 className="text-base font-bold text-[#1A1D21]">1. Purpose-Limited Collection</h2>
            <p className="mt-1">
              We collect only your name, 10-digit Indian WhatsApp/mobile number, education stage, city/locality, and voluntary assessment/tool interaction signals strictly to unlock your free reports/PDFs and arrange your optional free 1:1 skill roadmap call with our verified career counseling partner.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-[#1A1D21]">2. Affirmative &amp; Granular Consent</h2>
            <p className="mt-1">
              Core callback and report unlock consent requires an unticked-by-default checkbox. Optional hiring alerts and skill guides on WhatsApp use a separate unticked opt-in checkbox.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-[#1A1D21]">3. 1-Click Withdrawal &amp; Erasure</h2>
            <p className="mt-1">
              You may withdraw consent or request full deletion of your mobile number and skill profile anytime under India&apos;s DPDP Act 2023.
            </p>
          </section>
        </div>

        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
          <Link
            href="/privacy-withdraw"
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 text-xs font-semibold text-white hover:bg-[#991B1B]"
          >
            <Trash2 className="h-4 w-4" /> Withdraw Consent / Delete My Data
          </Link>
          <Link
            href="/"
            className="tap-target inline-flex items-center rounded-xl border border-slate-200 bg-[#FAF8F4] px-5 text-xs font-semibold text-[#1446C8] hover:border-[#1446C8]"
          >
            Return Home
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
