import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata, buildToolJsonLd } from "@/lib/seo";
import VoiceInterviewClient from "./VoiceInterviewClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Free 3-Min AI Voice Mock Interviewer India (With Filler Word Detector)",
  description:
    "Practice realistic Indian technical and HR interviews using browser voice recognition or timed type mode. Detect filler words, get 0-100 readiness scores, and practice stronger model answers.",
  path: "/tools/voice-interview",
  ogImage: "/images/tools/tool-voice-interview.webp",
  keywords: [
    "free AI mock interview India",
    "voice interview practice fresher",
    "Find My Skill voice interview",
    "fresher placement mock interview online",
  ],
});

export default function VoiceInterviewServerPage() {
  const jsonLd = buildToolJsonLd({
    name: "AI Voice Mock Interviewer",
    description: "3-minute browser speech-to-text mock interviewer with filler word counter and Gemini feedback.",
    path: "/tools/voice-interview",
    breadcrumbName: "AI Voice Mock Interview",
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <VoiceInterviewClient />
    </>
  );
}
