"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { useAccessGate } from "@/context/AccessGateContext";

export function Footer() {
  const { unlocked, pass, resetPass } = useAccessGate();

  return (
    <footer className="border-t border-slate-200/80 bg-[#FAF8F4] text-slate-600 no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1">
            <Link href="/" aria-label="Find My Skills Home">
              <BrandLogo variant="light" size="md" animated />
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Independent, 100% free Indian Skill Intelligence. Transparent INR LPA benchmarks, interactive SVG skill trees, and zero course paywalls.
            </p>
            {unlocked && pass && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-[#ECFDF5] p-3 text-xs">
                <p className="font-semibold text-[#059669]">
                  Free Pass Active · {pass.fullName.split(" ")[0]}
                </p>
                <button
                  type="button"
                  onClick={resetPass}
                  className="mt-1 text-[11px] text-slate-500 underline hover:text-[#1446C8]"
                >
                  Reset saved pass
                </button>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1D21]">
              Skill Tracks
            </h3>
            <ul className="mt-3.5 space-y-2 text-sm">
              <li><Link href="/skills/data-science-ai" className="hover:text-[#1446C8] transition-colors">Data Science &amp; AI</Link></li>
              <li><Link href="/skills/cyber-security" className="hover:text-[#1446C8] transition-colors">Cyber Security &amp; VAPT</Link></li>
              <li><Link href="/skills/python-full-stack" className="hover:text-[#1446C8] transition-colors">Python Full-Stack</Link></li>
              <li><Link href="/skills/business-data-analytics" className="hover:text-[#1446C8] transition-colors">Business &amp; Data Analytics</Link></li>
              <li><Link href="/skills/digital-marketing" className="hover:text-[#1446C8] transition-colors">Digital Marketing</Link></li>
              <li><Link href="/skills" className="font-semibold text-[#1446C8] hover:underline">View all 34 tracks →</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1D21]">
              After Your Degree
            </h3>
            <ul className="mt-3.5 space-y-2 text-sm">
              <li><Link href="/after/12th-commerce" className="hover:text-[#1446C8] transition-colors">After 12th Commerce</Link></li>
              <li><Link href="/after/bcom" className="hover:text-[#1446C8] transition-colors">Skills After B.Com</Link></li>
              <li><Link href="/after/ba" className="hover:text-[#1446C8] transition-colors">Skills After B.A.</Link></li>
              <li><Link href="/after/bsc-it" className="hover:text-[#1446C8] transition-colors">Skills After B.Sc IT / BCA</Link></li>
              <li><Link href="/after/btech" className="hover:text-[#1446C8] transition-colors">Skills After B.Tech / B.E.</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1D21]">
              Top Comparisons
            </h3>
            <ul className="mt-3.5 space-y-2 text-sm">
              <li><Link href="/compare/data-science-ai-vs-cyber-security" className="hover:text-[#1446C8] transition-colors">Data Science vs Cyber Security</Link></li>
              <li><Link href="/compare/python-full-stack-vs-java-full-stack" className="hover:text-[#1446C8] transition-colors">Python vs Java Full-Stack</Link></li>
              <li><Link href="/compare/digital-marketing-vs-mba-strategy-consulting" className="hover:text-[#1446C8] transition-colors">Digital Marketing vs MBA</Link></li>
              <li><Link href="/tools/compare" className="font-semibold text-[#1446C8] hover:underline">Custom comparator →</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1D21]">
              Free Tools &amp; Privacy
            </h3>
            <ul className="mt-3.5 space-y-2 text-sm">
              <li><Link href="/tools/skill-tree" className="hover:text-[#1446C8] transition-colors">Node Skill Trees</Link></li>
              <li><Link href="/tools/resume-xray" className="hover:text-[#1446C8] transition-colors">Resume &amp; JD X-Ray</Link></li>
              <li><Link href="/tools/voice-interview" className="hover:text-[#1446C8] transition-colors">AI Voice Mock Interview</Link></li>
              <li><Link href="/tools/profile-grader" className="hover:text-[#1446C8] transition-colors">GitHub &amp; LinkedIn Grader</Link></li>
              <li><Link href="/verify" className="hover:text-[#1446C8] transition-colors">Verify Skill IQ Badge</Link></li>
              <li><Link href="/book-audit" className="hover:text-[#1446C8] transition-colors">Free 1:1 Skill Audit Call</Link></li>
              <li><Link href="/privacy" className="underline text-[#1A1D21] hover:text-[#1446C8]">Privacy Notice (DPDP 2023)</Link></li>
              <li><Link href="/privacy-withdraw" className="underline text-[#B45309] hover:text-[#1446C8]">Withdraw Consent / Delete Data</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-gray-200 pt-6 text-xs text-gray-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Find My Skills. Independent Indian Skill Intelligence.</p>
          <p className="font-mono text-[11px]">2026–27 India Hiring Benchmarks · Zero Course Paywalls</p>
        </div>
      </div>
    </footer>
  );
}
