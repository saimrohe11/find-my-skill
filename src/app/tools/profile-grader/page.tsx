import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import ProfileGraderClient from "./ProfileGraderClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Free GitHub & LinkedIn Profile Grader India (With AI Rewrites)",
  description:
    "Audit public GitHub repositories for originality vs forked tutorial clones, README proof, and LinkedIn recruiter keyword density. Get 3 custom headlines and quantified bullets free.",
  path: "/tools/profile-grader",
  ogImage: "/images/tools/tool-profile-grader.webp",
  keywords: [
    "free GitHub profile grader",
    "LinkedIn profile headline generator India",
    "recruiter visibility score checker",
    "Find My Skill profile grader",
  ],
});

export default function ProfileGraderServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "GitHub & LinkedIn Profile Grader",
    description: "Free recruiter visibility audit checking repository originality, live demos, and LinkedIn keywords.",
    path: "/tools/profile-grader",
    breadcrumbName: "GitHub & LinkedIn Grader",
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProfileGraderClient />
    </>
  );
}
