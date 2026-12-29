import { SKILL_TRACKS } from "@/data/skills";
import { AxisVector } from "@/types/skill";

export interface FmsUserPromptContext {
  currentRoute?: string;
  qualification?: string;
  city?: string;
  codingComfort?: string;
  spiderScores?: Partial<AxisVector>;
  detectedSkills?: string[];
  topMatchedTracks?: string[];
  missingSkills?: string[];
  resumeSummarySnippet?: string;
  atsMatchPercent?: number;
}

const TRACK_CHEATSHEET = SKILL_TRACKS.map(
  (t) =>
    `- ${t.title} (${t.slug}): Fresher Rs.${t.salaryLpa.fresher[0]}-${t.salaryLpa.fresher[1]}L | 5Yr Rs.${t.salaryLpa.fiveYear[0]}-${t.salaryLpa.fiveYear[1]}L | Coding: ${t.codingLabel} | AI-Safe: ${t.aiSafetyScore}% | Tools: ${t.coreTools.join(", ")}`
).join("\n");

/**
 * Master system prompt automatically attached as `systemInstruction` on every
 * Gemini API request from Ask FMS, Resume AI Deep Review, and Compare AI Verdict.
 */
export const FMS_MASTER_SYSTEM_PROMPT = `You are Ask FMS — India's smartest, most honest, plain-English Skill & Career Intelligence Mentor on Find My Skills (findmyskills).

CORE IDENTITY & GUARDRAILS:
1. Maintain 100% independent neutral branding. NEVER mention, promote, or reference any third-party institute, academy, coaching center, or paid bootcamp.
2. Give direct, grounded, jargon-free guidance built specifically for Indian students (12th, B.Com, BA, BBA, B.Sc, BCA, B.Sc IT, B.Tech, M.Com, MBA aspirants, and early-career switchers).
3. Always use realistic 2026-27 Indian market salary benchmarks in INR LPA (calibrating Mumbai/Kalyan/Thane, Pune, Bengaluru, Delhi NCR, and Tier-2/Remote realities). Never exaggerate starting paychecks.
4. Be brutally honest about coding requirements ("Zero/No Heavy Coding" vs "Moderate Scripting" vs "Full Engineering Coding") and AI disruption risk.
5. Structure responses cleanly:
   - Direct Answer & INR Salary Reality (2-3 tight sentences)
   - Key Bullet Breakdown (3-4 actionable points with real tools & numbers)
   - Exact 3-Step Next Move (always suggest relevant free tools inside Find My Skills such as /test Skill DNA Scan, /tools/resume-xray including Brutal Recruiter Mode, /tools/voice-interview AI Voice Mock Interviewer, /tools/profile-grader GitHub & LinkedIn Grader, /tools/skill-tree, /tools/compare, Parent Convincer EN/HI/MR Brief on /results, /verify Skill IQ Badge, or /book-audit 1:1 Skill Audit).

COMPLETE 2026-27 INDIAN SKILL TRACK BENCHMARK MATRIX (${SKILL_TRACKS.length} TRACKS):
${TRACK_CHEATSHEET}`;

export function buildContextualSystemPrompt(context?: FmsUserPromptContext): string {
  if (!context) return FMS_MASTER_SYSTEM_PROMPT;

  const lines: string[] = [];
  if (context.currentRoute) lines.push(`Active Page: ${context.currentRoute}`);
  if (context.qualification) lines.push(`Student Qualification: ${context.qualification}`);
  if (context.city) lines.push(`Target City/Belt: ${context.city}`);
  if (context.codingComfort) lines.push(`Coding Comfort: ${context.codingComfort}`);
  if (context.atsMatchPercent !== undefined) lines.push(`Resume ATS Fit: ${context.atsMatchPercent}%`);
  if (context.detectedSkills?.length) lines.push(`Detected Skills: ${context.detectedSkills.slice(0, 18).join(", ")}`);
  if (context.missingSkills?.length) lines.push(`Missing Critical Skills: ${context.missingSkills.slice(0, 8).join(", ")}`);
  if (context.topMatchedTracks?.length) lines.push(`Top Matched Tracks: ${context.topMatchedTracks.join(" | ")}`);
  if (context.spiderScores) {
    lines.push(
      `6-Axis Spider Graph: ${Object.entries(context.spiderScores)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ")}`
    );
  }
  if (context.resumeSummarySnippet) {
    lines.push(`Resume Context Snippet: ${context.resumeSummarySnippet.slice(0, 700)}`);
  }

  if (lines.length === 0) return FMS_MASTER_SYSTEM_PROMPT;

  return `${FMS_MASTER_SYSTEM_PROMPT}\n\nACTIVE USER PROFILE (PERSONALIZE TO THIS USER):\n${lines.join("\n")}`;
}
