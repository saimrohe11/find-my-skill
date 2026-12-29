import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import CompareToolClient from "./CompareToolClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Compare Any 2 Tech & Career Skills Side-by-Side (Spider Graph)",
  description:
    "Compare Data Science vs Cyber Security, Python vs Java Full-Stack, Digital Marketing vs MBA, and 34 Indian career tracks across 12 salary, coding & AI-safety dimensions.",
  path: "/tools/compare",
  ogImage: "/images/tools/tool-07.webp",
  keywords: ["data science vs cyber security India", "python vs java full stack salary", "compare tech careers India"],
});

export default function CompareToolServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Side-by-Side Skill & Career Comparator",
    description: "3-layer interactive Spider Graph and 12-dimension Indian hiring comparison matrix.",
    path: "/tools/compare",
    breadcrumbName: "Skill Comparator",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <CompareToolClient />
    </>
  );
}
