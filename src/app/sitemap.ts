import type { MetadataRoute } from "next";
import { POPULAR_COMPARISONS, SKILL_TRACKS } from "@/data/skills";
import { DEGREES } from "@/data/degrees";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://findmyskill-in.web.app").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes = [
    "",
    "/test",
    "/book-audit",
    "/tools",
    "/tools/ask-fms",
    "/tools/skill-tree",
    "/tools/skill-stacker",
    "/tools/sandbox",
    "/tools/resume-xray",
    "/tools/ai-risk-meter",
    "/tools/compare",
    "/tools/degree-rescue",
    "/tools/salary-roi",
    "/tools/adjacent-skills",
    "/tools/projects-interview",
    "/tools/planner",
    "/tools/voice-interview",
    "/tools/profile-grader",
    "/verify",
    "/skills",
    "/privacy",
    "/privacy-withdraw",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${baseUrl}${r}`,
    lastModified: now,
    changeFrequency: r === "" ? "weekly" : "monthly",
    priority: r === "" ? 1.0 : 0.8,
  }));

  for (const s of SKILL_TRACKS) {
    entries.push({ url: `${baseUrl}/skills/${s.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.85 });
  }
  for (const p of POPULAR_COMPARISONS) {
    entries.push({ url: `${baseUrl}/compare/${p.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.75 });
  }
  for (const d of DEGREES) {
    entries.push({ url: `${baseUrl}/after/${d.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.8 });
  }

  return entries;
}
