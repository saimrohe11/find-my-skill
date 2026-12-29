import { ASK_FMS_KB, matchAskFms } from "@/data/askFmsKb";
import { SKILL_TRACKS } from "@/data/skills";
import { SkillTrackProfile } from "@/types/skill";
import { buildContextualSystemPrompt, FmsUserPromptContext } from "./fmsMasterPrompt";
import type { InterviewLanguageFeel, InterviewVibe } from "./realisticVoiceEngine";
import type { AnanyaTurnOutput, ConversationTurnMessage, VoiceInterviewQuestion } from "./speechInterview";

export interface GeminiStructuredResponse {
  headline: string;
  answer: string;
  highlights: string[];
  threeStepPlan: string[];
  recommendedLinks: Array<{ label: string; href: string }>;
  poweredBy: "gemini" | "fms-engine";
}

export interface GeminiConversationTurn {
  role: "user" | "model";
  text: string;
}

export interface VoiceQuestionFeedback {
  id: string;
  category: string;
  question: string;
  transcript: string;
  score: number;
  weakPhrases: string[];
  critique: string;
  modelAnswer: string;
}

export interface VoiceInterviewEvaluation {
  overallScore: number;
  subScores: {
    clarity: number;
    pacing: number;
    fillerControl: number;
  };
  readinessLabel: string;
  weakestQuestion: string;
  questionFeedback: VoiceQuestionFeedback[];
  actionNext: string;
  poweredBy: "gemini" | "fms-engine";
}

export interface BrutalRecruiterRoast {
  survivalSeconds: number;
  verdictStamp: string;
  topRejectionReason: string;
  flaggedLines: Array<{ label: string; lineText: string; whyRecruiterSkips: string }>;
  roastPoints: string[];
  beforeAfterFixes: Array<{ label: string; before: string; after: string }>;
  poweredBy: "gemini" | "fms-engine";
}

export interface ProfileGraderRewrites {
  linkedInHeadlines: string[];
  projectBullets: string[];
  fixChecklist: string[];
  poweredBy: "gemini" | "fms-engine";
}

let geminiTextCooldownUntil = 0;

/** Shared low-level Gemini caller (uses gemini-3.5-flash-lite + FMS_MASTER_SYSTEM_PROMPT with deterministic fallback). */
async function callGeminiRaw(params: {
  prompt: string;
  context?: FmsUserPromptContext;
  history?: GeminiConversationTurn[];
  temperature?: number;
  maxOutputTokens?: number;
}): Promise<string | null> {
  if (Date.now() < geminiTextCooldownUntil) return null;
  const proxyUrl = process.env.NEXT_PUBLIC_GEMINI_PROXY_URL;
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!proxyUrl && !apiKey) return null;

  const systemPrompt = buildContextualSystemPrompt(params.context);
  const endpoint =
    proxyUrl ||
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
      apiKey || ""
    )}`;

  const contents = [
    ...(params.history || []).slice(-6).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    {
      role: "user",
      parts: [{ text: params.prompt }],
    },
  ];

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: params.temperature ?? 0.4,
          maxOutputTokens: params.maxOutputTokens ?? 1200,
        },
      }),
    });
    if (res.status === 429) {
      geminiTextCooldownUntil = Date.now() + 60_000;
      return null;
    }
    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      text?: string;
    };
    const modelText =
      json.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text || "")
        .join("\n") ||
      json.text ||
      "";
    return modelText.trim() || null;
  } catch {
    return null;
  }
}

function extractJsonObject<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    const cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

function buildLocalFallbackResponse(prompt: string, context?: FmsUserPromptContext): GeminiStructuredResponse {
  const cleanPrompt = prompt.trim();
  const lower = cleanPrompt.toLowerCase();

  const matchedTrack = SKILL_TRACKS.find(
    (t) =>
      lower.includes(t.shortTitle.toLowerCase()) ||
      lower.includes(t.title.toLowerCase()) ||
      t.coreTools.some((tool) => lower.includes(tool.toLowerCase()))
  );

  const profilePrefix = context?.qualification
    ? `For your ${context.qualification}${context.city ? ` (${context.city})` : ""} profile: `
    : "";

  const kbMatch = matchAskFms(cleanPrompt);

  if (matchedTrack && !lower.includes(" vs ")) {
    const fresher = `₹${matchedTrack.salaryLpa.fresher[0]}–${matchedTrack.salaryLpa.fresher[1]} LPA`;
    const fiveYr = `₹${matchedTrack.salaryLpa.fiveYear[0]}–${matchedTrack.salaryLpa.fiveYear[1]} LPA`;
    const skillOverlap = context?.detectedSkills?.length
      ? `You already show relevant signals (${context.detectedSkills.slice(0, 4).join(", ")}), giving you a measurable head start.`
      : `Core hiring toolkit focuses on ${matchedTrack.coreTools.join(", ")}.`;

    return {
      headline: `${matchedTrack.title} — 2026–27 India Reality Check`,
      answer: `${profilePrefix}${matchedTrack.tagline} Starting compensation in India typically opens at ${fresher} and scales to ${fiveYr} by Year 5 with ${matchedTrack.aiSafetyScore}% AI safety.`,
      highlights: [
        `Coding Intensity: ${matchedTrack.codingLabel} (${matchedTrack.difficulty})`,
        `Time to First Offer: ${matchedTrack.timeToFirstJobMonths[0]}–${matchedTrack.timeToFirstJobMonths[1]} months · Hiring Demand ${matchedTrack.hiringDemandScore}/100`,
        skillOverlap,
        `Avoid Trap: ${matchedTrack.entryBarriers[0] || "Listing course names instead of deployed projects"}`,
      ],
      threeStepPlan: [
        `1. Open the interactive Skill Tree for ${matchedTrack.shortTitle} to check off foundation tools.`,
        `2. Build project #1: "${matchedTrack.portfolioProjects[0]?.title || matchedTrack.sixMonthRoadmap[0]?.projectIdea}".`,
        `3. Try the 3-Min Voice Mock Interview or book a Free 1:1 Skill Audit to close remaining interview gaps.`,
      ],
      recommendedLinks: [
        { label: `Explore ${matchedTrack.shortTitle} Roadmap`, href: `/skills/${matchedTrack.slug}` },
        { label: "3-Min AI Voice Interview", href: "/tools/voice-interview" },
        { label: "Compare vs Top Alternatives", href: `/tools/compare?a=${matchedTrack.slug}&b=business-data-analytics` },
      ],
      poweredBy: "fms-engine",
    };
  }

  return {
    headline: kbMatch.question || ASK_FMS_KB[0].question,
    answer: `${profilePrefix}${kbMatch.answer}`,
    highlights: kbMatch.highlights,
    threeStepPlan: [
      "1. Run the 3-Minute Skill DNA Scan (/test) or upload your PDF resume to pinpoint your 6-axis Spider Graph.",
      "2. Test yourself in the AI Voice Mock Interviewer (/tools/voice-interview) & GitHub/LinkedIn Grader (/tools/profile-grader).",
      "3. Share the 1-Page Parent Clarity Brief or book a Free 1:1 Skill Audit to validate your transition.",
    ],
    recommendedLinks: kbMatch.recommendedLinks,
    poweredBy: "fms-engine",
  };
}

function parseGeminiTextToStructured(
  rawText: string,
  fallback: GeminiStructuredResponse
): GeminiStructuredResponse {
  const cleaned = rawText.replace(/\*\*/g, "").trim();
  if (!cleaned) return fallback;

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const bullets = lines
    .filter((l) => /^[-•*]|\d+\./.test(l))
    .map((l) => l.replace(/^([-•*]|\d+\.)\s*/, "").trim())
    .filter((l) => l.length > 8);

  const prose = lines.filter((l) => !/^[-•*]|\d+\./.test(l));

  return {
    headline: (prose[0] && prose[0].length <= 95 ? prose[0] : fallback.headline).replace(/^#+\s*/, ""),
    answer: prose.slice(prose[0]?.length <= 95 ? 1 : 0, 3).join(" ") || fallback.answer,
    highlights: bullets.slice(0, 4).length > 0 ? bullets.slice(0, 4) : fallback.highlights,
    threeStepPlan: bullets.slice(4, 7).length > 0 ? bullets.slice(4, 7) : fallback.threeStepPlan,
    recommendedLinks: fallback.recommendedLinks,
    poweredBy: "gemini",
  };
}

export async function askGeminiWithFmsPrompt(params: {
  prompt: string;
  context?: FmsUserPromptContext;
  history?: GeminiConversationTurn[];
}): Promise<GeminiStructuredResponse> {
  const fallback = buildLocalFallbackResponse(params.prompt, params.context);
  const raw = await callGeminiRaw({
    prompt: params.prompt,
    context: params.context,
    history: params.history,
  });
  return raw ? parseGeminiTextToStructured(raw, fallback) : fallback;
}

export async function getResumeAiReview(params: {
  targetTitle: string;
  atsScore: number;
  detectedSkills: string[];
  missingSkills: string[];
  resumeSnippet: string;
  qualification?: string;
}): Promise<GeminiStructuredResponse> {
  const prompt = `Review my resume targeting ${params.targetTitle}. Current ATS match: ${params.atsScore}%. Detected skills: ${
    params.detectedSkills.join(", ") || "minimal technical keywords"
  }. Missing critical skills: ${
    params.missingSkills.join(", ") || "none"
  }. Give me concrete Indian fresher resume bullet rewrites and top 3 missing-skill sprints.`;

  return askGeminiWithFmsPrompt({
    prompt,
    context: {
      currentRoute: "/tools/resume-xray",
      qualification: params.qualification,
      atsMatchPercent: params.atsScore,
      detectedSkills: params.detectedSkills,
      missingSkills: params.missingSkills,
      topMatchedTracks: [params.targetTitle],
      resumeSummarySnippet: params.resumeSnippet,
    },
  });
}

export async function getCompareAiVerdict(params: {
  trackA: SkillTrackProfile;
  trackB: SkillTrackProfile;
  cityLabel: string;
  context?: FmsUserPromptContext;
}): Promise<GeminiStructuredResponse> {
  const prompt = `Compare ${params.trackA.title} vs ${params.trackB.title} for a learner targeting ${params.cityLabel}. Break down coding reality, fresher INR LPA ceiling, AI safety, and give a crisp recommendation based on my Spider Graph / profile.`;

  return askGeminiWithFmsPrompt({
    prompt,
    context: {
      ...params.context,
      currentRoute: "/tools/compare",
      city: params.cityLabel,
      topMatchedTracks: [params.trackA.title, params.trackB.title],
    },
  });
}

/** Multi-Turn Conversational Response for Ananya Sharma */
export async function generateAnanyaConversationalTurn(params: {
  track: SkillTrackProfile;
  nextTurnNumber: 2 | 3 | 4;
  vibe: InterviewVibe;
  langFeel: InterviewLanguageFeel;
  latestStudentAnswer: string;
  history: ConversationTurnMessage[];
  candidateDegree?: string;
  resumeSkills?: string[];
  resumeProjects?: string[];
}): Promise<AnanyaTurnOutput> {
  const {
    track,
    nextTurnNumber,
    vibe,
    langFeel,
    latestStudentAnswer,
    history,
    candidateDegree,
    resumeSkills,
    resumeProjects,
  } = params;

  const tool1 = track.coreTools[0] || track.shortTitle;
  const tool2 = track.coreTools[1] || "workflow validation";
  const topProject = resumeProjects?.[0] || track.portfolioProjects[0]?.title || `${track.shortTitle} Capstone`;
  const words = latestStudentAnswer.trim().split(/\s+/).filter(Boolean);
  const lower = latestStudentAnswer.toLowerCase();
  const matchedTool = track.coreTools.find((t) => lower.includes(t.toLowerCase().split(" ")[0]));
  const hasMetric = /(\d+%|\d+\s*(hrs|hours|users|lakhs?|ms|sec)|₹)/i.test(latestStudentAnswer);

  let quickTag = "Good structure";
  if (words.length < 12) quickTag = "Needs concrete example";
  else if (matchedTool && hasMetric) quickTag = "Strong technical point";
  else if (!matchedTool) quickTag = "Name exact tools";

  let fallbackReaction = "";
  if (words.length < 10) {
    fallbackReaction =
      langFeel === "hinglish"
        ? "Got it—thoda short tha, so let's dig slightly deeper with real details."
        : "Got it—that was quite brief, so let's unpack a concrete example together.";
  } else if (matchedTool && hasMetric) {
    fallbackReaction =
      langFeel === "hinglish"
        ? `Nice—aapne ${matchedTool} aur clear numbers mention kiye, which recruiters really notice.`
        : `I really liked how you grounded that with ${matchedTool} and concrete numbers—that builds instant credibility.`;
  } else if (matchedTool) {
    fallbackReaction =
      langFeel === "hinglish"
        ? `Good point on ${matchedTool}—let's see how you'd apply that under real project pressure.`
        : `Good mention of ${matchedTool}—now let's test how you think when things break in practice.`;
  } else {
    fallbackReaction =
      langFeel === "hinglish"
        ? "Samjha, direction acchi hai—let's anchor this into practical tools and numbers now."
        : "Fair enough, I hear your intent—let's anchor that directly into real tools and execution now.";
  }

  let nextCategory: VoiceInterviewQuestion["category"] = "Core Tool & Concept";
  let fallbackQuestion = "";
  let modelHint = "";

  if (nextTurnNumber === 2) {
    nextCategory = "Core Tool & Concept";
    fallbackQuestion =
      langFeel === "hinglish"
        ? `${track.shortTitle} mein jab aap ${tool1} aur ${tool2} saath use karte ho, toh ek real workflow kaise design karoge—aur freshers aksar kahan galti karte hain?`
        : `In real day-to-day ${track.shortTitle} work, how do you pair ${tool1} with ${tool2}, and what common beginner mistake do you watch out for?`;
    modelHint = `In ${track.shortTitle}, I use ${tool1} first to structure clean verified inputs before wiring ${tool2} for downstream outputs. For example, in ${topProject}, validating edge cases up front prevented silent failures that most beginners overlook.`;
  } else if (nextTurnNumber === 3) {
    nextCategory = "Project Deep-Dive & Debugging";
    fallbackQuestion =
      langFeel === "hinglish"
        ? `Imagine aap "${topProject}" ship kar rahe ho aur demo se 2 ghante pehle data ya API break ho gaya. Step-by-step aap root cause kaise isolate aur fix karoge?`
        : `Suppose you're shipping "${topProject}" and an unexpected error silently corrupts the output two hours before review. Walk me through how you'd debug and verify your fix.`;
    modelHint = `First, I reproduce the failing state with minimal inputs rather than guessing. Then I inspect logs/intermediate outputs around ${tool1}, isolate the faulty assumption in ${tool2}, patch it cleanly, and add a sanity check so it stays verified in production.`;
  } else {
    nextCategory = "Hiring Manager & Salary Round";
    fallbackQuestion =
      langFeel === "hinglish"
        ? `Last round question: iss ₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA role ke liye 200+ candidates apply karte hain. Coming from ${candidateDegree || "your background"}, hiring team aapko Week 1 mein shortlist kyun kare?`
        : `Final hiring round: 200+ candidates apply for a ₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA ${track.shortTitle} seat. Coming from ${candidateDegree || "your background"}, why should we back you to deliver from Week 1?`;
    modelHint = `Teams pay for proven execution over generic marks. Alongside my ${candidateDegree || "background"}, I've built practical workflows with ${tool1} and ${tool2} like ${topProject}, measure outcomes in numbers, and can contribute cleanly from Week 1.`;
  }

  const fallback: AnanyaTurnOutput = {
    reaction: fallbackReaction,
    nextQuestion: fallbackQuestion,
    quickFeedbackTag: quickTag,
    category: nextCategory,
    modelHint,
    poweredBy: "fms-engine",
  };

  const historyText = history
    .slice(-6)
    .map((m) => `${m.speaker === "ananya" ? "Ananya" : "Candidate"}: ${m.text}`)
    .join("\n");

  const vibeDesc =
    vibe === "strict"
      ? "Strict Indian Senior Tech Lead — direct, crisp, challenges hand-wavy claims politely"
      : vibe === "panel"
        ? "Balanced MNC Hiring Panel Lead — structured, business-outcome focused"
        : "Warm, encouraging 29-year-old Indian Corporate Talent Partner — calm, supportive yet specific";

  const langDesc =
    langFeel === "hinglish"
      ? "Natural Urban Indian Hinglish (e.g., conversational English mixed effortlessly with warm Hindi connectives)"
      : "Warm, clear Indian Corporate English";

  const prompt = `You are Ananya Sharma (${vibeDesc}) interviewing a student live on video for "${track.title}".
Language style: ${langDesc}.
Candidate background: ${candidateDegree || "Student/Fresher"}. Resume skills: ${(resumeSkills || []).slice(0, 6).join(", ") || "not provided"}. Projects: ${(resumeProjects || []).slice(0, 2).join(", ") || topProject}.
Conversation so far:
${historyText}

Candidate just replied: "${latestStudentAnswer || "(silence / skipped)"}"

Now respond naturally for Turn ${nextTurnNumber} of 4 (topic: ${nextCategory}).
Return ONLY valid JSON:
{
  "reaction": "1 natural conversational sentence directly reacting to what the candidate just said (mention a specific point or notice if brief)",
  "nextQuestion": "1 crisp, realistic Turn ${nextTurnNumber} interview question tailored to ${track.shortTitle} (${tool1}, ${tool2}) and their background",
  "quickFeedbackTag": "2-4 word tag like 'Good structure' | 'Needs concrete example' | 'Strong technical point' | 'Add real metrics'",
  "modelHint": "Clean 2-3 sentence spoken-style Top-5% candidate answer for this next question"
}`;

  const raw = await callGeminiRaw({
    prompt,
    context: {
      currentRoute: "/tools/voice-interview",
      qualification: candidateDegree,
      detectedSkills: resumeSkills,
      topMatchedTracks: [track.title],
    },
    temperature: 0.55,
    maxOutputTokens: 700,
  });

  const parsed = extractJsonObject<{
    reaction?: string;
    nextQuestion?: string;
    quickFeedbackTag?: string;
    modelHint?: string;
  }>(raw);

  if (!parsed?.reaction || !parsed?.nextQuestion) return fallback;

  return {
    reaction: parsed.reaction.trim(),
    nextQuestion: parsed.nextQuestion.trim(),
    quickFeedbackTag: (parsed.quickFeedbackTag || quickTag).trim(),
    category: nextCategory,
    modelHint: parsed.modelHint?.trim() || modelHint,
    poweredBy: "gemini",
  };
}

/** Feature 1 — AI Voice Mock Interview Evaluator */
export async function evaluateVoiceInterviewWithGemini(params: {
  track: SkillTrackProfile;
  level: "fresher" | "early-career";
  questions: Array<{ id: string; category: string; question: string; modelHint: string }>;
  transcripts: Record<string, string>;
  stats: { totalWords: number; wpm: number; fillerCount: number; durationSeconds: number; fillerBreakdown: string[] };
  resumeSkills?: string[];
  vibe?: InterviewVibe;
  langFeel?: InterviewLanguageFeel;
}): Promise<VoiceInterviewEvaluation> {
  const { track, questions, transcripts, stats, level } = params;
  const toolTerms = track.coreTools.map((t) => t.toLowerCase());

  const perQ: VoiceQuestionFeedback[] = questions.map((q) => {
    const raw = (transcripts[q.id] || "").trim();
    const words = raw ? raw.split(/\s+/).filter(Boolean) : [];
    const lower = raw.toLowerCase();
    const hits = toolTerms.filter((tool) => lower.includes(tool.split(" ")[0]));
    const weakMatches: string[] = [];

    for (const filler of ["um", "uh", "like", "actually", "basically", "you know", "kind of", "sort of", "matlab"]) {
      if (new RegExp(`\\b${filler}\\b`, "i").test(raw)) weakMatches.push(`Filler: "${filler}"`);
    }
    if (words.length > 0 && words.length < 18) {
      weakMatches.push("Too brief (< 18 words) — missing concrete example or metric");
    } else if (words.length === 0) {
      weakMatches.push("No response recorded");
    }
    if (words.length >= 10 && !/\d|%|built|created|project|query|tested|designed|fixed/i.test(raw)) {
      weakMatches.push("Lacks measurable project outcome / numbers");
    }

    // Honest scoring: unprepared/brief answers score cleanly in 35-58 band
    let qScore = 24;
    if (words.length >= 8) qScore += Math.min(24, Math.round(words.length * 0.48));
    qScore += Math.min(24, hits.length * 9);
    if (/\d|%|\bproject\b|\bdashboard\b|\bapi\b|\bquery\b|\bfix\b/i.test(raw)) qScore += 14;
    qScore -= Math.min(18, weakMatches.filter((w) => w.startsWith("Filler")).length * 6);
    qScore = Math.max(18, Math.min(92, words.length === 0 ? 18 : qScore));

    const critique =
      words.length === 0
        ? "No spoken or typed answer captured — Indian interviewers treat skipped answers as immediate low confidence."
        : qScore < 55
          ? `Too surface-level for ${track.shortTitle}. Mention specific tools (${track.coreTools.slice(0, 3).join(", ")}) and one real outcome number.`
          : qScore < 75
            ? `Decent foundation, but tighten hedging words and anchor with a concrete ${track.portfolioProjects[0]?.title || "project"} metric.`
            : "Strong structured clarity and tool grounding tailored to Indian hiring managers.";

    return {
      id: q.id,
      category: q.category,
      question: q.question,
      transcript: raw || "(No answer submitted)",
      score: qScore,
      weakPhrases: weakMatches.length > 0 ? weakMatches : ["Tighten pacing & add measurable business metric"],
      critique,
      modelAnswer: q.modelHint,
    };
  });

  const avgClarity = Math.round(perQ.reduce((s, q) => s + q.score, 0) / Math.max(1, perQ.length));
  const pacingScore =
    stats.totalWords < 20
      ? 36
      : stats.wpm >= 100 && stats.wpm <= 160
        ? 84
        : stats.wpm >= 75 && stats.wpm <= 185
          ? 66
          : 48;
  const fillerControl = Math.max(22, Math.min(98, 96 - stats.fillerCount * 9));
  const overall = Math.round(avgClarity * 0.54 + pacingScore * 0.24 + fillerControl * 0.22);
  const weakest = [...perQ].sort((a, b) => a.score - b.score)[0];

  const fallback: VoiceInterviewEvaluation = {
    overallScore: overall,
    subScores: {
      clarity: avgClarity,
      pacing: pacingScore,
      fillerControl,
    },
    readinessLabel:
      overall >= 78
        ? "Interview Ready (Shortlist Tier)"
        : overall >= 58
          ? "Borderline — Needs Polishing Before Placements"
          : "High Risk — Practice Required Before Live Rounds",
    weakestQuestion: weakest?.question || questions[0].question,
    questionFeedback: perQ,
    actionNext:
      overall < 65
        ? `Book a free 15-min 1:1 mock interview audit to fix "${weakest?.category || "technical"}" explanations and eliminate filler hesitation.`
        : `Polish the model answers below and deploy 1 quantified ${track.shortTitle} portfolio project link.`,
    poweredBy: "fms-engine",
  };

  const prompt = `Evaluate this 3-question Indian ${level === "fresher" ? "Fresher/Final-Year" : "0-2 Yr Switcher"} Voice Mock Interview for "${track.title}".
Stats: ${stats.totalWords} words total, ~${stats.wpm} WPM, ${stats.fillerCount} filler words (${stats.fillerBreakdown.join(", ") || "none"}).
Transcripts:
${questions.map((q, idx) => `Q${idx + 1} [${q.category}] (${q.id}): ${q.question}\nAnswer: ${transcripts[q.id] || "(empty)"}`).join("\n\n")}

Return ONLY valid JSON matching:
{
  "overallScore": number (20-95, honest: short/vague answers should score 35-58),
  "subScores": { "clarity": number, "pacing": number, "fillerControl": number },
  "readinessLabel": string,
  "weakestQuestion": string,
  "actionNext": string,
  "questionFeedback": [
    {
      "id": string (exact q id),
      "score": number,
      "weakPhrases": [string],
      "critique": string (max 2 sentences),
      "modelAnswer": string (concise, spoken-style 3-sentence Indian placement gold standard answer)
    }
  ]
}`;

  const raw = await callGeminiRaw({
    prompt,
    context: {
      currentRoute: "/tools/voice-interview",
      topMatchedTracks: [track.title],
      detectedSkills: params.resumeSkills,
    },
    temperature: 0.35,
    maxOutputTokens: 1400,
  });

  const parsed = extractJsonObject<{
    overallScore?: number;
    subScores?: { clarity?: number; pacing?: number; fillerControl?: number };
    readinessLabel?: string;
    weakestQuestion?: string;
    actionNext?: string;
    questionFeedback?: Array<{
      id: string;
      score?: number;
      weakPhrases?: string[];
      critique?: string;
      modelAnswer?: string;
    }>;
  }>(raw);

  if (!parsed || typeof parsed.overallScore !== "number") return fallback;

  const mergedFeedback = perQ.map((baseQ) => {
    const aiQ = parsed.questionFeedback?.find((f) => f.id === baseQ.id);
    if (!aiQ) return baseQ;
    return {
      ...baseQ,
      score: typeof aiQ.score === "number" ? Math.max(15, Math.min(96, Math.round(aiQ.score))) : baseQ.score,
      weakPhrases: aiQ.weakPhrases?.length ? aiQ.weakPhrases.slice(0, 4) : baseQ.weakPhrases,
      critique: aiQ.critique || baseQ.critique,
      modelAnswer: aiQ.modelAnswer || baseQ.modelAnswer,
    };
  });

  return {
    overallScore: Math.max(15, Math.min(96, Math.round(parsed.overallScore))),
    subScores: {
      clarity: Math.round(parsed.subScores?.clarity ?? fallback.subScores.clarity),
      pacing: Math.round(parsed.subScores?.pacing ?? fallback.subScores.pacing),
      fillerControl: Math.round(parsed.subScores?.fillerControl ?? fallback.subScores.fillerControl),
    },
    readinessLabel: parsed.readinessLabel || fallback.readinessLabel,
    weakestQuestion: parsed.weakestQuestion || fallback.weakestQuestion,
    questionFeedback: mergedFeedback,
    actionNext: parsed.actionNext || fallback.actionNext,
    poweredBy: "gemini",
  };
}

/** Feature 3 — 6-Second Brutal Recruiter Simulator */
export async function getBrutalRecruiterRoastWithGemini(params: {
  targetTitle: string;
  targetTools: string[];
  resumeText: string;
  atsScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}): Promise<BrutalRecruiterRoast> {
  const lines = params.resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  const objectiveLine =
    lines.find((l) => /seeking|challenging|reputed|learn and grow|career objective|summary/i.test(l)) ||
    lines[0] ||
    "Generic Career Objective header with no clear target role";
  const softLine =
    lines.find((l) => /hardworking|team player|quick learner|ms word|communication|leadership|hobbies/i.test(l)) ||
    lines.find((l) => /skills/i.test(l)) ||
    lines[1] ||
    "Unquantified keyword/skill dump without context";
  const missingProofLine =
    lines.find((l) => !/(github|vercel|figma|powerbi|http|₹|\d+%)/i.test(l) && /project|experience|intern/i.test(l)) ||
    `Missing deployed links & core tools (${params.missingSkills.slice(0, 3).join(", ")})`;

  const hasLinks = /(github\.com|linkedin\.com|vercel\.app|netlify\.app|figma\.com|loom\.com|http)/i.test(params.resumeText);
  const hasMetrics = /(\d+%|₹\s*\d+|\b\d+\s*(hrs|hours|users|clients|bugs|records|lakhs?)\b)/i.test(params.resumeText);

  const survivalSeconds =
    params.atsScore >= 82 && hasLinks && hasMetrics
      ? 6.0
      : params.atsScore >= 60
        ? 4.4
        : Math.max(1.9, Number((2.2 + params.atsScore / 45).toFixed(1)));

  const verdictStamp =
    params.atsScore >= 85 && hasMetrics
      ? `INTERVIEW READY (${params.atsScore}%+)`
      : params.atsScore >= 58
        ? `SHORTLIST BORDERLINE (${params.atsScore}%)`
        : `AUTO-REJECTED BY ATS (${params.atsScore}% MATCH)`;

  const topMissing = params.missingSkills.slice(0, 3).join(", ") || params.targetTools.slice(0, 2).join(", ");
  const topReason =
    params.atsScore < 58
      ? `Missing critical ATS stack (${topMissing}) and zero verified numbers/links.`
      : !hasLinks
        ? "No clickable GitHub / Power BI / Portfolio URLs for instant 6-second proof."
        : !hasMetrics
          ? "Zero quantified business outcomes (%, ₹, time saved) on project bullets."
          : `Needs tighter alignment on ${topMissing} to cross the 85% top-shortlist bar.`;

  const fallback: BrutalRecruiterRoast = {
    survivalSeconds,
    verdictStamp,
    topRejectionReason: topReason,
    flaggedLines: [
      {
        label: "Eye Fixation #1 (0.8s)",
        lineText: objectiveLine.slice(0, 120),
        whyRecruiterSkips: /seeking|reputed|learn/i.test(objectiveLine)
          ? "Every recruiter ignores 'Seeking a challenging role' copy-paste templates in 0.5 seconds."
          : "Header must state exact target role + 3 verified tools, not vague college filler.",
      },
      {
        label: "Eye Fixation #2 (2.6s)",
        lineText: softLine.slice(0, 120),
        whyRecruiterSkips: "Unproven soft skills or passive tool lists without measurable output carry zero weight on Naukri/LinkedIn ATS.",
      },
      {
        label: "Eye Fixation #3 (4.5s)",
        lineText: missingProofLine.slice(0, 120),
        whyRecruiterSkips: !hasLinks
          ? `Zero clickable proof links plus missing ${topMissing}.`
          : `Lacks crisp before-vs-after numbers proving ${params.targetTitle} readiness.`,
      },
    ],
    roastPoints: [
      params.atsScore < 60
        ? `An Indian hiring manager screening 250 Naukri applications skips this CV in ${survivalSeconds}s because ${topMissing} never appear clearly.`
        : `You hit ${params.atsScore}% keywords, but ${!hasMetrics ? "zero impact numbers makes your project read like a tutorial clone" : "ranking still drops without live demo links"}.`,
      !hasLinks
        ? "No clickable GitHub, Power BI, Figma, or Loom link = instant skepticism during 6-second technical screening."
        : "Replace college-style headings with a stark Impact Summary + Deployed Projects block above the fold.",
      `Missing ATS keywords right now: ${params.missingSkills.slice(0, 4).join(", ") || "Advanced real-world architecture terms"}.`,
    ],
    beforeAfterFixes: [
      {
        label: "Summary Header",
        before: objectiveLine.slice(0, 110),
        after: `Aspiring ${params.targetTitle} proficient in ${params.matchedSkills.slice(0, 3).join(", ") || params.targetTools.slice(0, 2).join(", ")} with deployed portfolio proof targeting ${params.missingSkills[0] || params.targetTools[0]} workflows.`,
      },
      {
        label: "Project Impact Bullet",
        before: softLine.slice(0, 110),
        after: `Built an end-to-end ${params.targetTitle} project using ${params.targetTools.slice(0, 3).join(" + ")}, cutting manual processing effort by 35% (GitHub/Live Demo link attached).`,
      },
    ],
    poweredBy: "fms-engine",
  };

  const prompt = `Act as a brutally honest senior Indian tech recruiter scanning this resume in 6 seconds for "${params.targetTitle}" (${params.atsScore}% ATS match; Missing: ${topMissing}).
Resume text:
${params.resumeText.slice(0, 2200)}

Return ONLY valid JSON:
{
  "roastPoints": [3 witty, sharp, non-abusive Indian hiring-manager observations grounded in the resume's actual lines],
  "topRejectionReason": string (1 crisp sentence),
  "beforeAfterFixes": [
    { "label": string, "before": string (quote or summarize weak CV line), "after": string (strong quantified rewrite for ${params.targetTitle}) }
  ]
}`;

  const raw = await callGeminiRaw({
    prompt,
    context: {
      currentRoute: "/tools/resume-xray",
      topMatchedTracks: [params.targetTitle],
      atsMatchPercent: params.atsScore,
      missingSkills: params.missingSkills,
      detectedSkills: params.matchedSkills,
    },
    temperature: 0.55,
    maxOutputTokens: 1100,
  });

  const parsed = extractJsonObject<{
    roastPoints?: string[];
    topRejectionReason?: string;
    beforeAfterFixes?: Array<{ label: string; before: string; after: string }>;
  }>(raw);

  if (!parsed || !parsed.roastPoints?.length) return fallback;

  return {
    ...fallback,
    topRejectionReason: parsed.topRejectionReason || fallback.topRejectionReason,
    roastPoints: parsed.roastPoints.slice(0, 3),
    beforeAfterFixes:
      parsed.beforeAfterFixes && parsed.beforeAfterFixes.length > 0
        ? parsed.beforeAfterFixes.slice(0, 3)
        : fallback.beforeAfterFixes,
    poweredBy: "gemini",
  };
}

/** Feature 4 — GitHub & LinkedIn Profile Grader Gemini Rewrites */
export async function getProfileGraderRewritesWithGemini(params: {
  targetTrack: SkillTrackProfile;
  githubUsername?: string;
  topRepos: Array<{ name: string; language?: string; description?: string; hasHomepage: boolean; fork: boolean; stars: number }>;
  linkedInHeadline?: string;
  linkedInAbout?: string;
  score: number;
  copiedRepoPct: number;
}): Promise<ProfileGraderRewrites> {
  const stackStr = params.targetTrack.coreTools.slice(0, 4).join(" · ");
  const repoNames = params.topRepos.slice(0, 3).map((r) => `${r.name} (${r.language || "Tech"}${r.fork ? ", fork" : ""})`);

  const fallback: ProfileGraderRewrites = {
    linkedInHeadlines: [
      `Aspiring ${params.targetTrack.shortTitle} | ${stackStr} | Building Quantified Indian Market Projects`,
      `${params.targetTrack.title} Track | ${params.targetTrack.coreTools.slice(0, 3).join(", ")} | Open to Fresher Roles (Mumbai / Pune / Bengaluru)`,
      `Transitioning to ${params.targetTrack.shortTitle} · Practical Projects in ${params.targetTrack.coreTools[0]} & ${params.targetTrack.coreTools[1] || "Analytics"}`,
    ],
    projectBullets:
      params.topRepos.length > 0
        ? params.topRepos.slice(0, 3).map(
            (r, idx) =>
              `Architected "${r.name}" using ${r.language || params.targetTrack.coreTools[idx % params.targetTrack.coreTools.length]} — ${
                r.description
                  ? `${r.description.slice(0, 80)} (added live demo & benchmark metrics).`
                  : `rebuilt as a clean original case study for ${params.targetTrack.shortTitle} recruiters.`
              }`
          )
        : params.targetTrack.portfolioProjects.slice(0, 3).map((p) => `${p.title}: ${p.impact}`),
    fixChecklist: [
      params.copiedRepoPct >= 40
        ? `Archive or rewrite forked tutorial repos (${params.copiedRepoPct}% forks detected) and pin 3 original repositories.`
        : "Pin your top 3 original repositories on GitHub with problem statement + screenshots inside README.md.",
      `Add live hosted demo URLs (Vercel / Render / Power BI Public / Loom) in repo Website & Description fields.`,
      `Place exact Indian recruiter search keywords (${params.targetTrack.coreTools.slice(0, 4).join(", ")}) in the first 120 characters of your LinkedIn Headline.`,
      "Update your GitHub Bio with target role + city + LinkedIn URL so hiring managers can contact you in 1 click.",
      "Earn & attach a verifiable Skill IQ Credential Card directly in LinkedIn Licenses & Certifications.",
    ],
    poweredBy: "fms-engine",
  };

  const prompt = `Rewrite a student's GitHub + LinkedIn profile targeting "${params.targetTrack.title}" in India.
Current Visibility Score: ${params.score}/100. GitHub Handle: ${params.githubUsername || "Not supplied"}.
Fork/Copied Repo %: ${params.copiedRepoPct}%.
Top Repos: ${repoNames.join("; ") || "None provided"}.
Current LinkedIn Headline: "${params.linkedInHeadline || "None"}".
Current LinkedIn About: "${(params.linkedInAbout || "None").slice(0, 400)}".

Return ONLY valid JSON:
{
  "linkedInHeadlines": [3 concise high-converting Indian recruiter LinkedIn headlines],
  "projectBullets": [3 quantified resume/LinkedIn project bullets built around their repos or ${params.targetTrack.shortTitle}],
  "fixChecklist": [5 concrete 48-hour action fixes]
}`;

  const raw = await callGeminiRaw({
    prompt,
    context: {
      currentRoute: "/tools/profile-grader",
      topMatchedTracks: [params.targetTrack.title],
    },
    temperature: 0.45,
    maxOutputTokens: 1100,
  });

  const parsed = extractJsonObject<{
    linkedInHeadlines?: string[];
    projectBullets?: string[];
    fixChecklist?: string[];
  }>(raw);

  if (!parsed || !parsed.linkedInHeadlines?.length) return fallback;

  return {
    linkedInHeadlines: parsed.linkedInHeadlines.slice(0, 3),
    projectBullets: parsed.projectBullets?.length ? parsed.projectBullets.slice(0, 3) : fallback.projectBullets,
    fixChecklist: parsed.fixChecklist?.length ? parsed.fixChecklist.slice(0, 5) : fallback.fixChecklist,
    poweredBy: "gemini",
  };
}
