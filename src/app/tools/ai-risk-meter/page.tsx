import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import AiRiskMeterClient from "./AiRiskMeterClient";

export const metadata: Metadata = buildPageMetadata({
  title: "AI Replacement Risk Calculator & Career Safety Meter India",
  description:
    "Check 2026–27 AI automation risk and Skill Half-Life years for B.Com, BA, BCA, Manual QA, Support, Content Writing & Coding roles with safe transition tracks.",
  path: "/tools/ai-risk-meter",
  ogImage: "/images/tools/tool-06.webp",
  keywords: ["will AI replace my job calculator", "AI job risk meter India", "AI proof skills India 2026"],
});

export default function AiRiskMeterServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "AI Automation Risk & Half-Life Meter",
    description: "Evaluate AI automation vulnerability and discover AI-resilient skill pivots.",
    path: "/tools/ai-risk-meter",
    breadcrumbName: "AI Risk Meter",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <AiRiskMeterClient />
    </>
  );
}
