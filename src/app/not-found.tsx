import React from "react";
import Link from "next/link";
import { ArrowRight, Compass, Home, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="fms-paper-texture min-h-[78vh] flex items-center justify-center px-4 py-20">
      <div className="fruitful-card w-full max-w-xl rounded-3xl p-8 sm:p-10 text-center space-y-6">
        <div className="flex justify-center">
          <BrandLogo variant="light" size="lg" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#EA580C]">
            404 · Route Not Found
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
            Wrong Turn, Right Destination Ahead.
          </h1>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            That career page moved or doesn&rsquo;t exist yet. Jump straight back into the live 3-minute Skill DNA Scan or explore all 15 free tools below.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#FAF8F4] hover:border-[#1446C8] px-5 py-3 text-sm font-bold text-[#0F172A] transition-colors"
          >
            <Home className="h-4 w-4 text-[#1446C8]" />
            <span>Homepage</span>
          </Link>
          <Link
            href="/test"
            className="btn-cobalt-sheen tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] hover:bg-[#1D4ED8] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            <span>3-Min Skill Scan</span>
          </Link>
          <Link
            href="/tools"
            className="tap-target inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-[#FFF4ED] hover:bg-orange-100/70 px-5 py-3 text-sm font-bold text-[#C2410C] transition-colors"
          >
            <Compass className="h-4 w-4" />
            <span>15 Free Tools</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
