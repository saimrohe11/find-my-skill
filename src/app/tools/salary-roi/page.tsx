import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import SalaryRoiClient from "./SalaryRoiClient";

export const metadata: Metadata = buildPageMetadata({
  title: "India Tech Salary & Career ROI Simulator (0 to 5 Years LPA)",
  description:
    "Compare city-adjusted 0–5 year INR LPA growth across Mumbai/Kalyan/Thane, Pune, Bengaluru, Delhi NCR & Tier-2 vs 2-year degree costs.",
  path: "/tools/salary-roi",
  ogImage: "/images/tools/tool-09.webp",
  keywords: ["IT salary India 2026 city wise", "Mumbai Pune Bangalore fresher salary LPA", "upskilling ROI calculator"],
});

export default function SalaryRoiServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "India Salary & Career ROI Simulator",
    description: "City-adjusted 0–5 year salary growth and cost payback calculator for Indian tech roles.",
    path: "/tools/salary-roi",
    breadcrumbName: "Salary & ROI Simulator",
  });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SalaryRoiClient />
    </>
  );
}
