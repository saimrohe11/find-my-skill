import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import ResumeXrayClient from "./ResumeXrayClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Free Resume Checker, ATS X-Ray & Resume Spider Graph India",
  description:
    "Upload any PDF, DOCX, or TXT resume to extract skills across 124 Indian hiring benchmarks, build a live Spider Graph, inspect missing ATS keywords, and get Gemini bullet rewrites.",
  path: "/tools/resume-xray",
  ogImage: "/images/tools/tool-05.webp",
  keywords: [
    "free ATS resume checker India",
    "resume skill gap analyzer",
    "PDF resume spider graph",
    "Find My Skill resume X-Ray",
  ],
});

export default function ResumeXrayServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Resume & Job Description ATS X-Ray",
    description: "Client-side PDF/DOCX/TXT resume parser extracting skills, ATS fit %, missing keywords, and Spider Graph alignment.",
    path: "/tools/resume-xray",
    breadcrumbName: "Resume & JD X-Ray",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ResumeXrayClient />
    </>
  );
}
