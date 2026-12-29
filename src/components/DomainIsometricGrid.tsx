"use client";

import React from "react";
import Link from "next/link";
import { FadeImage } from "./FadeImage";
import { ScrollReveal, StaggerGrid, StaggerItem } from "./motion/ScrollPrimitives";

const DOMAIN_CARDS = [
  {
    domain: "AI & DATA",
    title: "Data Science, Analytics & GenAI",
    summary: "SQL, Python, Power BI & RAG pipelines. Zero heavy CS prerequisite.",
    href: "/skills/data-science-ai",
    image: "/images/iso-ai.webp",
    badge: "• HIGHEST HIRING 2026",
    cardBg: "bg-[#EFF6FF] border-blue-200/80 text-[#0F172A]",
    titleColor: "text-[#1446C8]",
    linkColor: "text-[#1446C8]",
    subColor: "text-[#475569]",
  },
  {
    domain: "CYBER",
    title: "Ethical Hacking, SOC & VAPT",
    summary: "Linux, SIEM, Burp Suite & network defense in high-compliance hubs.",
    href: "/skills/cyber-security",
    image: "/images/iso-cyber.webp",
    badge: "• HIGHEST HIRING 2026",
    cardBg: "bg-[#1C1917] border-stone-800 text-white",
    titleColor: "text-[#FB923C]",
    linkColor: "text-[#FCD34D]",
    subColor: "text-stone-300",
  },
  {
    domain: "FULL STACK",
    title: "Python, Java & Next.js Apps",
    summary: "Production APIs, React UIs & PostgreSQL architecture for product teams.",
    href: "/skills/python-full-stack",
    image: "/images/iso-fullstack.webp",
    badge: null,
    cardBg: "bg-[#FFF4ED] border-orange-200/80 text-[#0F172A]",
    titleColor: "text-[#C2410C]",
    linkColor: "text-[#EA580C]",
    subColor: "text-[#475569]",
  },
  {
    domain: "MARKETING",
    title: "Performance Ads, SEO & CRO",
    summary: "Meta Ads, GA4 attribution & AI creative scaling — zero coding.",
    href: "/skills/digital-marketing",
    image: "/images/iso-marketing.webp",
    badge: null,
    cardBg: "bg-[#1446C8] border-blue-800 text-white",
    titleColor: "text-[#FDE047]",
    linkColor: "text-white",
    subColor: "text-blue-100",
  },
  {
    domain: "CLOUD",
    title: "AWS, Docker & Kubernetes",
    summary: "Terraform IaC, CI/CD reliability & scalable Linux infrastructure.",
    href: "/skills/cloud-devops",
    image: "/images/iso-cloud.webp",
    badge: null,
    cardBg: "bg-[#065F46] border-emerald-800 text-white",
    titleColor: "text-[#6EE7B7]",
    linkColor: "text-white",
    subColor: "text-emerald-100",
  },
  {
    domain: "QA & UI",
    title: "Automation QA & Figma UX",
    summary: "Playwright SDET suites or interactive Figma design systems.",
    href: "/skills/software-testing-qa",
    image: "/images/iso-qa.webp",
    badge: null,
    cardBg: "bg-[#4C1D95] border-violet-900 text-white",
    titleColor: "text-[#DDD6FE]",
    linkColor: "text-white",
    subColor: "text-violet-100",
  },
];

export function DomainIsometricGrid() {
  return (
    <section className="fms-paper-texture py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-200/70">
      <div className="mx-auto max-w-7xl space-y-8">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                Great careers start with <span className="text-[#C2410C]">the right skill domain</span>
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#475569]">
                Compare core Indian digital domains before committing 6 months of effort.
              </p>
            </div>
            <Link href="/skills" className="text-sm font-bold text-[#1446C8] hover:underline">
              Browse All 34 Tracks →
            </Link>
          </div>
        </ScrollReveal>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {DOMAIN_CARDS.map((card) => (
            <StaggerItem key={card.domain}>
              <Link
                href={card.href}
                className={`group rounded-2xl border overflow-hidden shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-150 flex h-full flex-col justify-between ${card.cardBg}`}
              >
                <div className="relative h-44 w-full overflow-hidden">
                  <FadeImage
                    src={card.image}
                    alt={card.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 220px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {card.badge && (
                    <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wide text-[#0F172A] shadow-sm">
                      {card.badge}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className={`font-mono text-[11px] font-extrabold tracking-widest uppercase ${card.titleColor}`}>
                      {card.domain}
                    </span>
                    <h3 className="mt-1 text-sm font-bold leading-snug line-clamp-2">{card.title}</h3>
                    <p className={`mt-1.5 text-xs leading-relaxed line-clamp-2 ${card.subColor}`}>{card.summary}</p>
                  </div>

                  <span className={`mt-4 inline-flex items-center text-xs font-bold ${card.linkColor} group-hover:underline`}>
                    Explore {card.domain.toLowerCase()} ›
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
