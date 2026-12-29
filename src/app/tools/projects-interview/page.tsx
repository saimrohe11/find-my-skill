import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import ProjectsInterviewClient from "./ProjectsInterviewClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Portfolio Project Blueprints & 160+ Indian Interview Drills",
  description:
    "Practice recruiter-tested portfolio blueprints and 160+ interactive technical interview questions across Data Science, Cyber Security, Full-Stack, Marketing & Cloud.",
  path: "/tools/projects-interview",
  ogImage: "/images/tools/tool-11.webp",
  keywords: ["portfolio projects fresher India", "SQL Power BI Cyber Full Stack interview questions", "Find My Skill interview prep"],
});

export default function ProjectsInterviewServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Portfolio Blueprints & Interview Drills",
    description: "Curated portfolio projects and interactive Q&A interview drills for Indian freshers.",
    path: "/tools/projects-interview",
    breadcrumbName: "Projects & Interview Prep",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProjectsInterviewClient />
    </>
  );
}
