import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import ToolsHubClient from "./ToolsHubClient";

export const metadata: Metadata = buildPageMetadata({
  title: "15 Free Career, Resume, Voice Mock & Salary Tools for India",
  description:
    "Explore all 15 free Find My Skill tools: AI Voice Mock Interviewer, GitHub & LinkedIn Profile Grader, Verified Skill IQ Badge, Gemini Ask FMS, Skill IQ Scan, Node Skill Trees, Resume ATS X-Ray & Brutal Scan, Comparator & Salary ROI.",
  path: "/tools",
  ogImage: "/images/tools-hub-bg.webp",
  keywords: [
    "Find My Skill tools",
    "free career tools India",
    "AI mock interview India",
    "GitHub LinkedIn profile grader",
    "resume checker ATS India",
  ],
});

export default function ToolsHubServerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "15 Free Tools", item: `${SITE_URL}/tools` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ToolsHubClient />
    </>
  );
}
