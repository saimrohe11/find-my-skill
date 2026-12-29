import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import VerifyBadgeClient from "./VerifyBadgeClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Verify Skill IQ Digital Credential & LinkedIn Badge — Find My Skill",
  description:
    "Official verification registry for Find My Skills Skill IQ Digital Badges featuring verified 6-axis Spider Graph scores, All-India percentiles, and 1-click Add to LinkedIn.",
  path: "/verify",
  ogImage: "/images/tools/tool-verify-badge.webp",
  keywords: [
    "Find My Skill verify badge",
    "verified Skill IQ certificate LinkedIn",
    "Indian tech skill credential verify",
  ],
});

export default function VerifyServerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Verify Credential", item: `${SITE_URL}/verify` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <VerifyBadgeClient />
    </>
  );
}
