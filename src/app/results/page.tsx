import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import ResultsClient from "./ResultsClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Your Personal Skill DNA Spider Graph & 5-Page Blueprint",
  description:
    "View your 4-mode interactive Spider Graph, Top 5 matched Indian skill tracks, 6-month salary projection, 9:16 Skill DNA PNG card, and 5-page A4 Career Dossier.",
  path: "/results",
  ogImage: "/images/results-stage-bg.webp",
  noIndex: true,
});

export default function ResultsServerPage() {
  return <ResultsClient />;
}
