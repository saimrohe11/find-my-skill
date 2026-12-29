import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import TestClient from "./TestClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Free 3-Minute Skill DNA & Skill IQ Assessment India",
  description:
    "Discover your best career skills in 3 minutes on Find My Skill. Plain-English adaptive scan tailored for 12th students, B.Com, BA, BBA, BCA, B.Sc IT, and B.Tech freshers with instant Spider Graph matching.",
  path: "/test",
  ogImage: "/images/scan-studio-bg.webp",
  keywords: [
    "Find My Skill test",
    "free skill assessment test India",
    "career aptitude test after 12th BCom BSc IT",
    "Skill IQ percentile India",
  ],
});

export default function TestServerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Free Skill DNA Scan", item: `${SITE_URL}/test` },
        ],
      },
      {
        "@type": "SoftwareApplication",
        name: "Find My Skill Adaptive Skill IQ Assessment",
        description:
          "3-minute adaptive skill & career psychometric assessment mapping 6 hiring axes across 34+ Indian career tracks.",
        url: `${SITE_URL}/test`,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TestClient />
    </>
  );
}
