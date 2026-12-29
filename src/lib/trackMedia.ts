import { SkillTrackProfile } from "@/types/skill";
import type { CinematicTheme } from "@/components/PageCinematicHero";

export function getTrackPhoto(track: Pick<SkillTrackProfile, "slug" | "category">): string {
  if (track.slug === "cyber-security") return "/images/track-cyber.webp";
  if (
    track.slug.includes("full-stack") ||
    track.slug === "game-development" ||
    track.slug === "embedded-systems-iot"
  ) {
    return "/images/track-fullstack.webp";
  }
  if (track.slug === "cloud-devops") return "/images/track-cloud.webp";
  if (track.slug === "software-testing-qa" || track.slug === "ui-ux-design") {
    return "/images/track-qa.webp";
  }
  if (track.category === "Growth & Design" || track.category === "Finance & Business") {
    return "/images/track-marketing.webp";
  }
  return "/images/track-ai.webp";
}

export function getTrackHeroTheme(track: Pick<SkillTrackProfile, "slug" | "category">): CinematicTheme {
  if (track.slug === "cyber-security") return "cyber";
  if (track.slug === "cloud-devops") return "mint";
  if (track.category === "Growth & Design") return "mango";
  if (track.category === "Cyber & Cloud" || track.category === "Software & Testing") return "cobalt";
  if (track.category === "Finance & Business") return "plum";
  return "cobalt";
}
