import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { SKILL_ARCHETYPES } from "@/data/archetypes";
import { SKILL_TRACKS } from "@/data/skills";
import { analyzeResumeAndJd } from "@/lib/resumeAnalyzer";
import { validateIndianPhone } from "@/lib/leadService";
import { AssessmentResult, AxisKey, AxisVector, SkillTrackMatch } from "@/types/skill";

export interface ParsedResumeIntelligence {
  fileName: string;
  rawText: string;
  candidateName?: string;
  email?: string;
  phone?: string;
  educationStatus: string;
  city: string;
  experienceLevel: string;
  projects: string[];
  detectedSkills: string[];
  missingCriticalSkills: string[];
  atsMatchPercent: number;
  resumeVector: AxisVector;
  rankedTracks: SkillTrackMatch[];
  summarySnippet: string;
  parsedAt: string;
}

const RESUME_SESSION_KEY = "fms_parsed_resume_v1";

/**
 * Extracts plain text cleanly in the browser from .pdf (via pdfjs-dist), .docx (via mammoth), or .txt/.md files.
 */
export async function extractTextFromResumeFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const buffer = await file.arrayBuffer();
    const pdfjs = await import("pdfjs-dist");
    if (typeof window !== "undefined") {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    }
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const pages: string[] = [];
    const maxPages = Math.min(pdf.numPages, 8);
    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const parts = content.items.map((it) => {
        if (!("str" in it) || typeof it.str !== "string") return "";
        const eol = "hasEOL" in it && Boolean(it.hasEOL);
        return `${it.str}${eol ? "\n" : " "}`;
      });
      pages.push(parts.join(""));
    }
    return pages.join("\n").replace(/[ \t]+\n/g, "\n").trim();
  }

  if (
    name.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const buffer = await file.arrayBuffer();
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return (result.value || "").trim();
  }

  return (await file.text()).trim();
}

const IGNORE_HEADER_WORDS = new Set([
  "resume",
  "curriculum",
  "vitae",
  "cv",
  "profile",
  "summary",
  "objective",
  "skills",
  "experience",
  "education",
  "projects",
  "contact",
  "page",
]);

function detectCandidateName(rawText: string, fileName: string): string | undefined {
  const firstChunks = rawText
    .split(/\r?\n|\||•|·/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3 && s.length <= 42);

  for (const chunk of firstChunks.slice(0, 6)) {
    const words = chunk.split(/\s+/);
    if (words.length >= 1 && words.length <= 4 && /^[A-Za-z.'\-\s]+$/.test(chunk)) {
      const lower = chunk.toLowerCase();
      if (!words.some((w) => IGNORE_HEADER_WORDS.has(w.toLowerCase())) && !lower.includes("india")) {
        return words
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
      }
    }
  }

  const fileStem = fileName
    .replace(/\.(pdf|docx|txt|md)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b(resume|cv|final|updated|\d{4})\b/gi, "")
    .trim();
  if (fileStem.length >= 3 && /^[A-Za-z\s]+$/.test(fileStem)) {
    return fileStem
      .split(/\s+/)
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }
  return undefined;
}

function detectEducation(lower: string): string {
  if (/\b(b\.?tech|b\.?e\.?|bachelor of engineering|computer science engineering)\b/.test(lower)) {
    return "B.Tech / BE";
  }
  if (/\b(b\.?sc\.?\s*it|bsc\s*it|bca|bachelor of computer application)\b/.test(lower)) {
    return "B.Sc IT / BCA";
  }
  if (/\b(m\.?com|mba|pgdm|master of commerce)\b/.test(lower)) {
    return "Graduate / Job Seeker";
  }
  if (/\b(b\.?com|bachelor of commerce|bba|b\.?a\.?\b|bachelor of arts|tally)\b/.test(lower)) {
    return "B.Com / BA / BBA";
  }
  if (/\b(12th|hsc|junior college)\b/.test(lower)) {
    return "12th Student";
  }
  return "Graduate / Job Seeker";
}

function detectIndianCity(lower: string): string {
  if (/\b(kalyan|dombivli|ulhasnagar|ambernath|badlapur)\b/.test(lower)) return "Kalyan / Dombivli";
  if (/\b(thane|ghodbunder|mira road)\b/.test(lower)) return "Thane";
  if (/\b(navi mumbai|vashi|airoli|nerul|panvel|kharghar)\b/.test(lower)) return "Navi Mumbai";
  if (/\b(mumbai|andheri|bandra|powai|lower parel|dadar|borivali|bkc)\b/.test(lower)) return "Mumbai";
  if (/\b(pune|hinjewadi|kharadi|magarpatta)\b/.test(lower)) return "Pune";
  if (/\b(bengaluru|bangalore|whitefield|koramangala|indiranagar|hsr)\b/.test(lower)) return "Bangalore";
  if (/\b(delhi|gurugram|gurgaon|noida|ncr)\b/.test(lower)) return "Delhi NCR";
  return "Mumbai";
}

function detectExperienceLevel(lower: string): string {
  const yrMatch = lower.match(/(\d+)\+?\s*(years?|yrs?)\s*(of)?\s*(experience|exp)/i);
  if (yrMatch) return `${yrMatch[1]} Year(s) Experience`;
  if (/\b(intern|internship|trainee|mis coordinator)\b/.test(lower)) return "Internship / 0–1 Yr";
  return "Fresher / Student";
}

function detectProjects(rawText: string): string[] {
  const segments = rawText
    .split(/\r?\n|(?=[•▪])|(?=\bproject\b)/i)
    .map((s) => s.replace(/^[•▪\-*:\s]+/, "").trim())
    .filter((s) => s.length >= 16 && s.length <= 160);

  const hits = segments.filter((s) =>
    /(project|built|dashboard|developed|deployed|pipeline|analysis|app|audit|campaign|system)/i.test(s)
  );
  return Array.from(new Set(hits)).slice(0, 4);
}

const AXES: AxisKey[] = ["analytical", "creative", "systems", "communication", "execution", "aiAdaptability"];

function computeTrackSimilarity(userVector: AxisVector, targetVector: AxisVector): number {
  let diffSum = 0;
  for (const ax of AXES) {
    diffSum += Math.abs((userVector[ax] || 50) - (targetVector[ax] || 50));
  }
  const avgDiff = diffSum / AXES.length;
  return Math.max(42, Math.min(96, Math.round(98 - avgDiff * 1.15)));
}

export function parseFullResumeIntelligence(
  rawText: string,
  fileName = "uploaded-resume.pdf",
  preferredTargetSlug?: string
): ParsedResumeIntelligence {
  const cleanedText = rawText.replace(/\s+\n/g, "\n").trim();
  const lower = cleanedText.toLowerCase();

  const emailMatch = cleanedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatches = cleanedText.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/g) || [];
  let validPhone: string | undefined;
  for (const candidate of phoneMatches) {
    const chk = validateIndianPhone(candidate);
    if (chk.valid) {
      validPhone = chk.cleaned;
      break;
    }
  }

  const candidateName = detectCandidateName(cleanedText, fileName);
  const educationStatus = detectEducation(lower);
  const city = detectIndianCity(lower);
  const experienceLevel = detectExperienceLevel(lower);
  const projects = detectProjects(cleanedText);

  // Baseline analysis to obtain resumeVector + matched skills across all 124 atomic skills
  const probe = analyzeResumeAndJd(cleanedText, preferredTargetSlug || SKILL_TRACKS[0].slug);

  // Boost axes gently for quantified outcomes and project shipping
  const resumeVector: AxisVector = { ...probe.resumeVector };
  if (projects.length >= 2) {
    resumeVector.execution = Math.min(96, resumeVector.execution + 8);
    resumeVector.analytical = Math.min(96, resumeVector.analytical + 4);
  }
  if (/\b(lead|presented|client|stakeholder|pitch|mentor)\b/i.test(lower)) {
    resumeVector.communication = Math.min(96, resumeVector.communication + 10);
  }

  // Rank all 34 tracks against the parsed resume vector + skill overlap
  const detectedIds = new Set(probe.matchedSkills.map((s) => s.id));
  const rankedTracks: SkillTrackMatch[] = SKILL_TRACKS.map((track) => {
    const sim = computeTrackSimilarity(resumeVector, track.vector);
    const coreCount = Math.max(1, track.coreAtomicSkillIds.length);
    const coreOverlap = track.coreAtomicSkillIds.filter((id) => detectedIds.has(id)).length;
    const overlapBonus = Math.round((coreOverlap / coreCount) * 14);
    const matchPercentage = Math.min(96, Math.max(48, Math.round(sim * 0.85 + overlapBonus)));

    const gaps = AXES.map((axis) => ({
      axis,
      label: axis,
      userScore: resumeVector[axis],
      targetScore: track.vector[axis],
      delta: resumeVector[axis] - track.vector[axis],
    }))
      .sort((a, b) => a.delta - b.delta)
      .slice(0, 2);

    const matchedCoreNames = ATOMIC_SKILLS.filter(
      (s) => track.coreAtomicSkillIds.includes(s.id) && detectedIds.has(s.id)
    ).map((s) => s.name);

    return {
      track,
      matchPercentage,
      whyYouMatched: [
        matchedCoreNames.length > 0
          ? `Resume already carries ${matchedCoreNames.slice(0, 3).join(", ")}`
          : `Strong transferable aptitude signals for ${track.shortTitle}`,
        `Calibrated for ${educationStatus} learners targeting ${city}`,
        `Realistic fresher range: ₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA in ${track.timeToFirstJobMonths[0]}–${track.timeToFirstJobMonths[1]} months`,
      ],
      topSkillGaps: gaps,
    };
  }).sort((a, b) => b.matchPercentage - a.matchPercentage);

  const chosenSlug = preferredTargetSlug || rankedTracks[0]?.track.slug || "business-data-analytics";
  const finalReport = analyzeResumeAndJd(cleanedText, chosenSlug);

  return {
    fileName,
    rawText: cleanedText,
    candidateName,
    email: emailMatch?.[0],
    phone: validPhone,
    educationStatus,
    city,
    experienceLevel,
    projects,
    detectedSkills: finalReport.matchedSkills.map((s) => s.name),
    missingCriticalSkills: finalReport.missingCriticalSkills.map((s) => s.name),
    atsMatchPercent: finalReport.atsMatchPercent,
    resumeVector,
    rankedTracks,
    summarySnippet: cleanedText.slice(0, 500),
    parsedAt: new Date().toISOString(),
  };
}

export function buildAssessmentResultFromResume(parsed: ParsedResumeIntelligence): AssessmentResult {
  const bestMatches = parsed.rankedTracks.slice(0, 5);
  const topTrack = bestMatches[0]?.track ?? SKILL_TRACKS[0];

  const sortedAxes = ([...AXES] as AxisKey[]).sort((a, b) => parsed.resumeVector[b] - parsed.resumeVector[a]);
  const arch =
    SKILL_ARCHETYPES.find((a) => a.primaryAxes[0] === sortedAxes[0]) ||
    SKILL_ARCHETYPES[0];

  const iqRaw = Math.round(
    145 +
      Object.values(parsed.resumeVector).reduce((acc, v) => acc + v, 0) / 6 +
      Math.min(25, parsed.detectedSkills.length * 3)
  );
  const skillIQScore = Math.max(150, Math.min(285, iqRaw));
  const skillIQPercentile = Math.max(38, Math.min(96, Math.round((skillIQScore - 110) * 0.48)));

  const projectedSixMonthVector: AxisVector = { ...parsed.resumeVector };
  for (const ax of AXES) {
    if (topTrack.vector[ax] > projectedSixMonthVector[ax]) {
      projectedSixMonthVector[ax] = Math.round(
        projectedSixMonthVector[ax] + (topTrack.vector[ax] - projectedSixMonthVector[ax]) * 0.78
      );
    }
  }

  return {
    sessionId: `fms-resume-${Date.now().toString(36)}`,
    mode: "quick",
    intake: {
      audience: parsed.educationStatus.includes("B.Tech") || parsed.educationStatus.includes("IT") ? "tech-grad" : "commerce-arts",
      educationStatus: parsed.educationStatus,
      codingComfort: parsed.resumeVector.execution >= 72 ? "loves-coding" : parsed.resumeVector.execution >= 52 ? "low-code" : "no-code",
      timeline: "3-6-months",
      priority: "fast-job-6m",
    },
    userVector: parsed.resumeVector,
    projectedSixMonthVector,
    skillIQScore,
    skillIQPercentile,
    riasecScores: { R: 62, I: parsed.resumeVector.analytical, A: parsed.resumeVector.creative, S: parsed.resumeVector.communication, E: 68, C: 64 },
    archetype: arch,
    topMatches: bestMatches,
    hiddenGem: parsed.rankedTracks[5] ?? bestMatches[bestMatches.length - 1],
    personalAiRiskScore: Math.max(18, 100 - topTrack.aiSafetyScore),
    completedAt: parsed.parsedAt,
  };
}

export function saveParsedResumeSession(parsed: ParsedResumeIntelligence): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RESUME_SESSION_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage quota
  }
}

export function loadParsedResumeSession(): ParsedResumeIntelligence | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(RESUME_SESSION_KEY);
    return raw ? (JSON.parse(raw) as ParsedResumeIntelligence) : null;
  } catch {
    return null;
  }
}
