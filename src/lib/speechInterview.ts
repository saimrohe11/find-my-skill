import { SkillTrackProfile } from "@/types/skill";
import { ananyaVoiceEngine, InterviewLanguageFeel, InterviewVibe } from "./realisticVoiceEngine";

export interface VoiceInterviewQuestion {
  id: string;
  category:
    | "Icebreaker & Background"
    | "Core Tool & Concept"
    | "Project Deep-Dive & Debugging"
    | "Hiring Manager & Salary Round"
    | "Conceptual Core"
    | "Practical Project Scenario"
    | "HR & Pressure Round";
  question: string;
  modelHint: string;
}

export interface ConversationTurnMessage {
  id: string;
  turnIndex: number;
  speaker: "ananya" | "student";
  category?: string;
  text: string;
  timestamp: string;
  quickFeedbackTag?: string;
  fillerWordsDetected?: string[];
  wpm?: number;
}

export interface AnanyaTurnOutput {
  reaction: string;
  nextQuestion: string;
  quickFeedbackTag: string;
  category: VoiceInterviewQuestion["category"];
  modelHint: string;
  poweredBy: "gemini" | "fms-engine";
}

export const FILLER_WORDS = [
  "um",
  "uh",
  "like",
  "actually",
  "basically",
  "you know",
  "kind of",
  "sort of",
  "matlab",
] as const;

export function countFillerWords(text: string): { count: number; breakdown: string[] } {
  if (!text.trim()) return { count: 0, breakdown: [] };
  let total = 0;
  const found: string[] = [];
  for (const word of FILLER_WORDS) {
    const matches = text.match(new RegExp(`\\b${word}\\b`, "gi"));
    if (matches && matches.length > 0) {
      total += matches.length;
      found.push(`${word} (${matches.length}x)`);
    }
  }
  return { count: total, breakdown: found };
}

export const INTERVIEW_TURN_CATEGORIES: VoiceInterviewQuestion["category"][] = [
  "Icebreaker & Background",
  "Core Tool & Concept",
  "Project Deep-Dive & Debugging",
  "Hiring Manager & Salary Round",
];

/**
 * Generates Ananya Sharma's personalized warm Turn 1 opening greeting referencing the student's
 * name, current qualification, or extracted resume project/skills.
 */
export function buildAnanyaOpeningGreeting(params: {
  studentName?: string;
  track: SkillTrackProfile;
  vibe: InterviewVibe;
  langFeel: InterviewLanguageFeel;
  candidateDegree?: string;
  resumeSkills?: string[];
  resumeProjects?: string[];
}): { greeting: string; question: string; modelHint: string; category: VoiceInterviewQuestion["category"] } {
  const { studentName, track, vibe, langFeel, candidateDegree, resumeSkills, resumeProjects } = params;
  const firstName = studentName?.trim().split(" ")[0] || "";
  const hiName = firstName ? `Hi ${firstName}` : "Hi there";
  const tool1 = track.coreTools[0] || track.shortTitle;
  const tool2 = track.coreTools[1] || "workflow tools";
  const projectRef = resumeProjects?.[0];
  const degreeCtx = candidateDegree ? ` from a ${candidateDegree} background` : "";
  const skillRef = resumeSkills?.length ? resumeSkills.slice(0, 2).join(" and ") : tool1;

  let openerLead = `${hiName}, I'm Ananya Sharma, Senior Talent Partner.`;
  if (vibe === "friendly") {
    openerLead = `${hiName}, welcome! I'm Ananya Sharma. Super glad we're doing this quick ${track.shortTitle} mock round—just relax and treat this like a real conversation.`;
  } else if (vibe === "strict") {
    openerLead = `${hiName}, I'm Ananya, leading technical hiring for ${track.shortTitle}. We have 4 focused rounds today, so keep your examples sharp and numbers-driven.`;
  } else {
    openerLead = `${hiName}, good to meet you! I'm Ananya Sharma on the ${track.shortTitle} hiring panel today.`;
  }

  let question = "";
  if (projectRef) {
    question =
      langFeel === "hinglish"
        ? `Maine dekha aapne "${projectRef}" par kaam kiya hai${degreeCtx}. Briefly bataiye yeh ${track.shortTitle} role aap kyun target kar rahe ho aur ${skillRef} mein aapka Sabse strong edge kya hai?`
        : `I noticed "${projectRef}" in your background${degreeCtx}. Briefly walk me through what drew you toward ${track.shortTitle} and where you feel strongest across ${skillRef}.`;
  } else if (resumeSkills && resumeSkills.length > 0) {
    question =
      langFeel === "hinglish"
        ? `Your profile highlights ${skillRef}${degreeCtx}. Briefly bataiye aap ${track.shortTitle} mein apna career kyun build karna chahte ho, aur aapne ab tak kya practical banaya hai?`
        : `I see ${skillRef} on your profile${degreeCtx}. Tell me in 30 seconds why you're targeting ${track.shortTitle} right now and one practical thing you've already built or analyzed.`;
  } else {
    question =
      langFeel === "hinglish"
        ? `Before we jump into tools like ${tool1} and ${tool2}, apna short intro dijiye${degreeCtx}—aap ${track.shortTitle} role mein kis tarah ki problem solving enjoy karte ho?`
        : `To start us off${degreeCtx}, introduce yourself briefly and share what excites you most about ${track.shortTitle} work using ${tool1} and ${tool2}.`;
  }

  const topProject = track.portfolioProjects[0]?.title || `${track.shortTitle} Capstone`;
  const modelHint = `Hi Ananya, I'm coming from ${candidateDegree || "my academic background"}, and what hooked me into ${track.shortTitle} was solving real business problems with ${tool1} and ${tool2}. Recently, I built ${projectRef || topProject} where I applied structured checks and reduced manual errors measurably. Now I'm focused on contributing from Week 1 at fresher production quality.`;

  return {
    greeting: `${openerLead} ${question}`,
    question: `${openerLead} ${question}`,
    modelHint,
    category: "Icebreaker & Background",
  };
}

export function buildAnanyaClosingLine(params: {
  studentName?: string;
  track: SkillTrackProfile;
  langFeel: InterviewLanguageFeel;
}): string {
  const firstName = params.studentName?.trim().split(" ")[0];
  const nameTag = firstName ? `, ${firstName}` : "";
  if (params.langFeel === "hinglish") {
    return `Bahut badhiya baat karke achha laga${nameTag}! Maine aapke saare 4 responses analyze kar liye hain. Chaliye ab aapka exact Interview Readiness Scorecard aur stronger answers dekhte hain.`;
  }
  return `Thanks so much for chatting with me today${nameTag}! I've evaluated all four rounds and prepared your exact interview scorecard alongside stronger answers you can practice aloud—let's take a look.`;
}

export function buildVoiceInterviewQuestions(params: {
  track: SkillTrackProfile;
  level: "fresher" | "early-career";
  resumeSkills?: string[];
  candidateDegree?: string;
}): VoiceInterviewQuestion[] {
  const { track, level, resumeSkills, candidateDegree } = params;
  const tool1 = track.coreTools[0] || track.shortTitle;
  const tool2 = track.coreTools[1] || "workflow automation";
  const topProject = track.portfolioProjects[0]?.title || track.sixMonthRoadmap[0]?.projectIdea || `${track.shortTitle} Capstone`;
  const degreeLabel = candidateDegree || "your current qualification";
  const skillAnchor =
    resumeSkills && resumeSkills.length > 0
      ? `your resume skills (${resumeSkills.slice(0, 3).join(", ")})`
      : `${tool1} and ${tool2}`;

  return [
    {
      id: "turn-1",
      category: "Icebreaker & Background",
      question: `Introduce yourself and share what drew you to ${track.shortTitle} across ${skillAnchor}.`,
      modelHint: `I'm pivoting from ${degreeLabel} into ${track.shortTitle} after building hands-on workflows with ${tool1} and ${tool2}. In ${topProject}, I turned raw messy inputs into measurable business output.`,
    },
    {
      id: "turn-2",
      category: "Core Tool & Concept",
      question:
        level === "fresher"
          ? `In practical terms, how do you combine ${tool1} and ${tool2} on an Indian product or enterprise team, and what beginner mistake do you watch out for?`
          : `Describe a production bottleneck you diagnosed using ${tool1} and ${tool2}, and how you validated the fix.`,
      modelHint: `I use ${tool1} to structure and validate inputs before wiring ${tool2} for downstream decisions. In ${topProject}, checking edge cases early cut silent failures and improved delivery speed noticeably.`,
    },
    {
      id: "turn-3",
      category: "Project Deep-Dive & Debugging",
      question: `Walk me through one real project breakdown where something unexpected failed midway—what broke and how did you verify your fix?`,
      modelHint: `While building ${topProject}, noisy real-world edge cases broke baseline outputs. I isolated the bottleneck step-by-step, added automated validation in ${tool2}, and documented clean before-and-after metrics on GitHub.`,
    },
    {
      id: "turn-4",
      category: "Hiring Manager & Salary Round",
      question: `We have 200+ applicants for this ₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA role from ${degreeLabel} and CS grads alike. Why should our team shortlist you right now?`,
      modelHint: `Teams hire for Day-1 execution over syllabus marks. I have shipped ${topProject} using ${tool1} and ${tool2}, can defend every architecture trade-off clearly, and bring measurable problem-solving from Week 1.`,
    },
  ];
}

export function speakInterviewPrompt(text: string, enabled: boolean): void {
  if (!enabled) return;
  void ananyaVoiceEngine.speak(text, { muted: false });
}

export function stopInterviewSpeech(): void {
  ananyaVoiceEngine.stop();
}

export interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function createSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  try {
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";
    return rec;
  } catch {
    return null;
  }
}

export async function downloadVoiceFeedbackPdf(params: {
  candidateName: string;
  trackTitle: string;
  overallScore: number;
  subScores: { clarity: number; pacing: number; fillerControl: number };
  readinessLabel: string;
  feedback: Array<{ category: string; question: string; transcript: string; score: number; critique: string; modelAnswer: string }>;
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const w = 210;
  let y = 18;

  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, w, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Find My Skills - Ananya Live AI Interview Report", 16, 15);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`${params.candidateName} | Target Track: ${params.trackTitle}`, 16, 23);
  doc.text(`Overall Readiness: ${params.overallScore}/100 (${params.readinessLabel})`, 16, 29);

  y = 44;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(
    `Technical Clarity: ${params.subScores.clarity}/100   |   Pacing: ${params.subScores.pacing}/100   |   Filler Control: ${params.subScores.fillerControl}/100`,
    16,
    y
  );
  y += 10;

  for (const item of params.feedback) {
    if (y > 245) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(20, 70, 200);
    doc.text(`${item.category} (${item.score}/100)`, 16, y);
    y += 5;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const qLines = doc.splitTextToSize(`Ananya: ${item.question}`, 178);
    doc.text(qLines, 16, y);
    y += qLines.length * 4.5 + 2;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    const tLines = doc.splitTextToSize(`Your Answer: ${item.transcript}`, 178);
    doc.text(tLines, 16, y);
    y += tLines.length * 4.2 + 2;

    doc.setTextColor(190, 18, 60);
    const cLines = doc.splitTextToSize(`Ananya's Feedback: ${item.critique}`, 178);
    doc.text(cLines, 16, y);
    y += cLines.length * 4.2 + 2;

    doc.setTextColor(5, 150, 105);
    const mLines = doc.splitTextToSize(`Top-5% Candidate Answer: ${item.modelAnswer}`, 178);
    doc.text(mLines, 16, y);
    y += mLines.length * 4.2 + 7;
  }

  doc.save(`FindMySkills_Ananya_Interview_${params.trackTitle.replace(/[^a-z0-9]/gi, "_")}.pdf`);
}
