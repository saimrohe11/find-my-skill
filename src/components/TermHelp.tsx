"use client";

import React, { useState } from "react";
import { HelpCircle } from "lucide-react";

const GLOSSARY: Record<string, string> = {
  "ATS Score": "Automated software score (0–100%) companies use to filter resumes before a human recruiter opens yours.",
  "Skill Half-Life": "Estimated years before half of the tools in this role get replaced or heavily automated by newer AI tech.",
  LPA: "Lakhs Per Annum — total annual salary package in India (e.g., ₹6.0 LPA = ~₹45K–₹48K/month in-hand).",
  "SOC Analyst": "Security Operations Center Analyst — watches company logins and network alerts to stop hackers early.",
  "Full Stack": "Building both the visible screens users tap (Frontend) and the database/server logic behind them (Backend).",
  SQL: "Simple structured language used everywhere to pull, filter, and join business data tables.",
  API: "Application Programming Interface — the messenger connecting mobile app screens to backend databases.",
  RAG: "Retrieval-Augmented Generation — connecting an AI model to real verified company documents so it stops guessing.",
  VAPT: "Vulnerability Assessment & Penetration Testing — ethical hacking to find security holes before attackers do.",
};

export function TermHelp({ term, compact = false }: { term: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const explanation = GLOSSARY[term];
  if (!explanation) return <span>{term}</span>;

  return (
    <span className="relative inline-flex items-center gap-1 align-baseline">
      <span>{term}</span>
      <button
        type="button"
        aria-label={`Explain ${term} in plain English`}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className={`inline-flex items-center justify-center rounded-full border border-slate-300/80 bg-white/80 text-slate-500 hover:border-[#1446C8] hover:text-[#1446C8] transition-colors ${
          compact ? "h-3.5 w-3.5" : "h-4 w-4"
        }`}
      >
        <HelpCircle className="h-3 w-3" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-1.5 w-56 -translate-x-1/2 rounded-xl border border-slate-700 bg-[#0B1120] p-2.5 text-left font-sans text-[11px] font-normal leading-relaxed text-slate-100 shadow-xl pointer-events-none"
        >
          <strong className="block text-[#38BDF8] mb-0.5">{term}</strong>
          {explanation}
        </span>
      )}
    </span>
  );
}
