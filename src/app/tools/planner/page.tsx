import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import PlannerClient from "./PlannerClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Study Pace Planner & Job-Ready Target Date Calculator India",
  description:
    "Compute your exact job-ready completion week based on daily study hours, calculate degree savings vs targeted skill stacking, and book a free 1:1 skill audit.",
  path: "/tools/planner",
  ogImage: "/images/tools/tool-12.webp",
  keywords: ["study pace roadmap calculator", "6 month job ready planner India", "Find My Skill planner"],
});

export default function PlannerServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Study Pace Planner & Job-Ready Calculator",
    description: "Personalized weekly study-hour pace calculator and cost-savings planner.",
    path: "/tools/planner",
    breadcrumbName: "Study Pace Planner",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PlannerClient />
    </>
  );
}
