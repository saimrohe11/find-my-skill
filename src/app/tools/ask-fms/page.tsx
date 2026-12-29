import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import AskFmsClient from "./AskFmsClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Ask FMS — Free Indian Skill & Career AI Co-Pilot (Gemini)",
  description:
    "Ask honest questions about Data Analytics vs Cyber Security, IT jobs without heavy coding after B.Com/BA, Mumbai/Bengaluru fresher pay, and 6-month job switch paths.",
  path: "/tools/ask-fms",
  ogImage: "/images/tools/tool-01.webp",
  keywords: ["Ask FMS", "AI career mentor India", "IT jobs after BCom without coding", "Find My Skill AI"],
});

export default function AskFmsServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Ask FMS AI Skill Co-Pilot",
    description: "Free Indian skill & salary intelligence co-pilot powered by Gemini AI.",
    path: "/tools/ask-fms",
    breadcrumbName: "Ask FMS Co-Pilot",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <AskFmsClient />
    </>
  );
}
