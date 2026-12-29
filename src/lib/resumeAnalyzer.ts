import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { SKILL_MAP } from "@/data/skills";
import { AtomicSkill, AxisKey, AxisVector } from "@/types/skill";

export interface ResumeXRayReport {
  targetSlug: string;
  targetTitle: string;
  atsMatchPercent: number;
  matchedSkills: AtomicSkill[];
  missingCriticalSkills: AtomicSkill[];
  extraJdTermsFound: string[];
  extraJdTermsMissing: string[];
  resumeVector: AxisVector;
  atsFixChecklist: string[];
}

const AXES: AxisKey[] = [
  "analytical",
  "creative",
  "systems",
  "communication",
  "execution",
  "aiAdaptability",
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSkillInText(textLower: string, skill: AtomicSkill): boolean {
  for (const syn of skill.synonyms) {
    const clean = syn.toLowerCase();
    const pattern = new RegExp(`(^|[^a-z0-9+])${escapeRegex(clean)}($|[^a-z0-9+])`, "i");
    if (pattern.test(textLower)) return true;
  }
  return false;
}

export function analyzeResumeAndJd(
  resumeText: string,
  targetSlug: string,
  customJdText = ""
): ResumeXRayReport {
  const target = SKILL_MAP[targetSlug] ?? Object.values(SKILL_MAP)[0];
  const lowerResume = resumeText.toLowerCase();
  const lowerJd = customJdText.toLowerCase();

  const allMatched = ATOMIC_SKILLS.filter((sk) => hasSkillInText(lowerResume, sk));
  const coreAtomic = ATOMIC_SKILLS.filter((sk) => target.coreAtomicSkillIds.includes(sk.id));

  const matchedCore = coreAtomic.filter((sk) => allMatched.some((m) => m.id === sk.id));
  const missingCritical = coreAtomic.filter((sk) => !allMatched.some((m) => m.id === sk.id));

  // Optional custom LinkedIn/Naukri JD cross-check
  let extraJdTermsFound: string[] = [];
  let extraJdTermsMissing: string[] = [];
  if (lowerJd.trim().length > 15) {
    const jdSkills = ATOMIC_SKILLS.filter((sk) => hasSkillInText(lowerJd, sk));
    extraJdTermsFound = jdSkills
      .filter((sk) => allMatched.some((m) => m.id === sk.id))
      .map((s) => s.name);
    extraJdTermsMissing = jdSkills
      .filter((sk) => !allMatched.some((m) => m.id === sk.id))
      .map((s) => s.name);
  }

  const coreCoverage = coreAtomic.length > 0 ? matchedCore.length / coreAtomic.length : 0.4;
  const jdCoverage =
    extraJdTermsFound.length + extraJdTermsMissing.length > 0
      ? extraJdTermsFound.length / (extraJdTermsFound.length + extraJdTermsMissing.length)
      : coreCoverage;

  const hasQuantifiedBullets = /\d+%|\₹|lakh|crore|hours|ms|orders/i.test(resumeText);
  const quantBonus = hasQuantifiedBullets ? 10 : 0;

  const atsMatchPercent = Math.max(
    18,
    Math.min(98, Math.round((coreCoverage * 0.65 + jdCoverage * 0.35) * 86 + quantBonus))
  );

  // Plot resume onto 6-Axis Spider Vector
  const resumeVector: AxisVector = {
    analytical: 30,
    creative: 30,
    systems: 30,
    communication: 30,
    execution: 30,
    aiAdaptability: 30,
  };
  for (const sk of allMatched) {
    for (const axis of AXES) {
      resumeVector[axis] = Math.min(96, resumeVector[axis] + (sk.axisBoost[axis] ?? 0));
    }
  }

  const atsFixChecklist: string[] = [];
  if (missingCritical.length > 0) {
    atsFixChecklist.push(
      `Add missing core keywords via real mini-projects: ${missingCritical
        .slice(0, 3)
        .map((s) => s.name)
        .join(", ")}.`
    );
  }
  if (!hasQuantifiedBullets) {
    atsFixChecklist.push(
      "Quantify impact in bullets using % gains, ₹ savings, latency drops, or dataset volume (ATS recruiters scan numbers first)."
    );
  }
  if (!/github|portfolio|behance|figma|tableau|power bi/i.test(lowerResume)) {
    atsFixChecklist.push(
      "Add clickable GitHub / Power BI / Figma / Live Demo links directly under your header—links double shortlist rates."
    );
  }
  if (extraJdTermsMissing.length > 0) {
    atsFixChecklist.push(
      `Target JD explicitly requests: ${extraJdTermsMissing.slice(0, 4).join(", ")}.`
    );
  }
  atsFixChecklist.push(
    `Keep resume strictly 1 page clean single-column (no multi-column tables that break Naukri/Workday parsers).`
  );

  return {
    targetSlug: target.slug,
    targetTitle: target.title,
    atsMatchPercent,
    matchedSkills: allMatched,
    missingCriticalSkills: missingCritical,
    extraJdTermsFound,
    extraJdTermsMissing,
    resumeVector,
    atsFixChecklist,
  };
}
