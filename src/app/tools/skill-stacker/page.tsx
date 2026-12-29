import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import SkillStackerClient from "./SkillStackerClient";

export const metadata: Metadata = buildPageMetadata({
  title: "What-If Skill Stacker & India Salary Multiplier Calculator",
  description:
    "Toggle SQL, Python, Power BI, GenAI, VAPT & Cloud atomic skills to simulate real Indian fresher LPA jumps and top matching roles live.",
  path: "/tools/skill-stacker",
  ogImage: "/images/tools/tool-04.webp",
  keywords: ["skill salary multiplier India", "high income skills India 2026", "Find My Skill stacker"],
});

export default function SkillStackerServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Skill Stacker & Salary Multiplier",
    description: "Interactive salary multiplier across 124 atomic Indian hiring skills.",
    path: "/tools/skill-stacker",
    breadcrumbName: "Skill Stacker",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SkillStackerClient />
    </>
  );
}
