import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import SandboxClient from "./SandboxClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Free 5-Minute Coding, Cyber Security, Data & Marketing Sandboxes",
  description:
    "Test real practical tasks before choosing a career track: Cyber threat logs, SQL data queries, full-stack debugging, performance marketing ROAS & QA bug triage.",
  path: "/tools/sandbox",
  ogImage: "/images/tools/tool-11.webp",
  keywords: ["free career sandbox India", "test coding aptitude free", "cyber security data marketing quiz sandbox"],
});

export default function SandboxServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "Interactive 5-Minute Live Skill Sandboxes",
    description: "Hands-on mini labs in Cyber Security, Data Analytics, Full-Stack, Digital Marketing & QA Testing.",
    path: "/tools/sandbox",
    breadcrumbName: "Live Sandboxes",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SandboxClient />
    </>
  );
}
