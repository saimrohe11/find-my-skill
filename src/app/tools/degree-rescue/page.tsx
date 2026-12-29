import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import DegreeRescueClient from "./DegreeRescueClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Best Career Skills After 12th, B.Com, BA, BBA, BCA, B.Sc IT & B.Tech",
  description:
    "Curated 6-month job pivots after 11 Indian degrees. Discover realistic fresher packages and no-code / low-code IT skills tailored to your qualification.",
  path: "/tools/degree-rescue",
  ogImage: "/images/tools/tool-08.webp",
  keywords: ["career options after BCom India", "IT skills after BA BBA", "high pay jobs after 12th India"],
});

export default function DegreeRescueServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Indian Degree-to-Skill Rescue Finder",
    description: "6-month realistic job transition finder across 11 Indian academic backgrounds.",
    path: "/tools/degree-rescue",
    breadcrumbName: "Degree Rescue Finder",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <DegreeRescueClient />
    </>
  );
}
