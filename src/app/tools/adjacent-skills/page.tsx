import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import AdjacentSkillsClient from "./AdjacentSkillsClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Adjacent & Transferable Career Skill Finder India",
  description:
    "Already know Excel, Tally, HTML, Support, or Design? Instantly discover high-paying Indian career tracks where you already have a 40–75% head start.",
  path: "/tools/adjacent-skills",
  ogImage: "/images/tools/tool-10.webp",
  keywords: ["career switch transferable skills India", "excel skills job transition", "adjacent tech roles India"],
});

export default function AdjacentSkillsServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Transferable & Adjacent Skill Finder",
    description: "Overlap engine mapping existing skills onto 34 Indian career tracks.",
    path: "/tools/adjacent-skills",
    breadcrumbName: "Adjacent Skill Finder",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <AdjacentSkillsClient />
    </>
  );
}
