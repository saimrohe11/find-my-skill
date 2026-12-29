import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import PeerCheckClient from "./PeerCheckClient";

export const metadata: Metadata = buildPageMetadata({
  title: "360° Peer Blind-Spot Rating — Find My Skill",
  description: "Rate a friend's real-world strengths across 6 hiring axes in 30 seconds on Find My Skill.",
  path: "/peer-check",
  noIndex: true,
});

export default function PeerCheckServerPage() {
  return <PeerCheckClient />;
}
