import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import SkillTreeClient from "./SkillTreeClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Interactive Node Skill Trees & Career Roadmaps India",
  description:
    "Click through visual SVG skill roadmaps with hours, tools, projects, and live Mastery % tracking across Data Science, Cyber Security, Full-Stack, Cloud & Marketing.",
  path: "/tools/skill-tree",
  ogImage: "/images/tools/tool-03.webp",
  keywords: ["interactive skill tree roadmap", "data science roadmap India", "cyber security roadmap 2026"],
});

export default function SkillTreeServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Interactive Node Skill Trees",
    description: "Step-by-step interactive SVG skill trees with Mastery % progress tracking.",
    path: "/tools/skill-tree",
    breadcrumbName: "Node Skill Trees",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SkillTreeClient />
    </>
  );
}
