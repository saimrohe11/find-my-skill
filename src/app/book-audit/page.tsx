import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import BookAuditClient from "./BookAuditClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Book Free 1:1 Career & Skill Counselling Session India",
  description:
    "Schedule a free 15-minute online video or in-person 1:1 skill audit across Mumbai, Kalyan, Thane, Pune, Bengaluru & pan-India with verified career advisors.",
  path: "/book-audit",
  ogImage: "/images/audit-mentor-bg.webp",
  keywords: [
    "free career counselling India",
    "book free 1:1 skill audit Mumbai Kalyan Thane",
    "Find My Skill counselling",
  ],
});

export default function BookAuditServerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Free 1:1 Skill Audit", item: `${SITE_URL}/book-audit` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BookAuditClient />
    </>
  );
}
