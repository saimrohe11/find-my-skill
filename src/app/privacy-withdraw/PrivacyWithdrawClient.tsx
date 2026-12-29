"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Trash2 } from "lucide-react";
import { submitErasureRequest, validateIndianPhone } from "@/lib/leadService";
import { PageCinematicHero } from "@/components/PageCinematicHero";

export default function PrivacyWithdrawPage() {
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateIndianPhone(phone);
    if (!check.valid) {
      setError(check.error || "Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    const ok = await submitErasureRequest(check.cleaned, reason);
    if (ok) setSubmitted(true);
    else setError("Could not log erasure request. Please re-check your mobile number.");
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <PageCinematicHero
        compact
        theme="berry"
        bgImage="/images/tools-hub-bg.webp"
        bgAlt="Dark obsidian command console backdrop"
        eyebrow="DPDP Act 2023 · 1-Click Erasure"
        titlePre="Withdraw Consent &"
        titleAccent="Delete Your Data"
        description="Enter your 10-digit Indian mobile number to opt out of all WhatsApp/phone communication and log a deletion request immediately."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Privacy", href: "/privacy" },
          { label: "Withdraw Consent" },
        ]}
      />

      <div className="py-10 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl fruitful-card rounded-2xl p-7 sm:p-9">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <p className="font-mono text-xs font-bold uppercase text-[#B91C1C]">
                Verify 10-Digit Mobile Number
              </p>
            <div>
              <label htmlFor="wd-phone" className="block text-xs font-semibold text-[#1A1D21] mb-1.5">
                10-Digit Mobile Number *
              </label>
              <div className="flex overflow-hidden rounded-xl border border-gray-200">
                <span className="inline-flex min-h-[48px] items-center border-r border-gray-200 bg-[#FAF8F5] px-3 font-mono text-xs text-[#4B5563]">
                  +91
                </span>
                <input
                  id="wd-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="98XXXXXXXX"
                  className="tap-target w-full bg-[#FFFFFF] px-3.5 font-mono text-sm text-[#1A1D21] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="wd-reason" className="block text-xs font-medium text-[#4B5563] mb-1.5">
                Reason (Optional)
              </label>
              <textarea
                id="wd-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Optional feedback..."
                className="w-full rounded-xl border border-gray-200 bg-[#FFFFFF] p-3 text-sm text-[#1A1D21]"
              />
            </div>
            {error && (
              <p className="rounded-xl bg-[#FEF2F2] border border-[#DC2626] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="tap-target w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B91C1C] py-3.5 text-sm font-semibold text-white hover:bg-[#991B1B]"
            >
              <Trash2 className="h-4 w-4" /> Submit Consent Withdrawal &amp; Erasure
            </button>
          </form>
        ) : (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
            <h2 className="text-2xl font-extrabold text-[#1A1D21]">
              Consent Withdrawn
            </h2>
            <p className="text-sm text-[#4B5563]">
              Mobile +91 {phone} has been opted out and queued for erasure under DPDP Act 2023.
            </p>
            <Link
              href="/"
              className="tap-target inline-flex items-center justify-center rounded-xl bg-[#1446C8] px-6 text-xs font-semibold text-white hover:bg-[#0F37A3]"
            >
              Return Home
            </Link>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
