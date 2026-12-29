export type AxisKey =
  | "analytical"
  | "creative"
  | "systems"
  | "communication"
  | "execution"
  | "aiAdaptability";

export type AxisVector = Record<AxisKey, number>;

export type RiasecCode = "R" | "I" | "A" | "S" | "E" | "C";

export type CodingComfort = "no-code" | "low-code" | "loves-coding";

export type AudienceChipId = "12th" | "commerce-arts" | "tech-grad" | "switcher";

export type TimelineHorizon = "3-6-months" | "6-12-months" | "1-2-years";

export type PrimaryPriority =
  | "fast-job-6m"
  | "high-ceiling-5y"
  | "ai-proof-career"
  | "creative-remote";

export type CityTierKey =
  | "mumbai-mmr"
  | "bangalore"
  | "pune"
  | "delhi-ncr"
  | "tier2-remote";

export type SkillCategory =
  | "Data & AI"
  | "Cyber & Cloud"
  | "Software & Testing"
  | "Growth & Design"
  | "Finance & Business"
  | "Core & Public";

export interface RoadmapMonth {
  month: number;
  focus: string;
  tools: string[];
  milestone: string;
  projectIdea: string;
}

export interface PortfolioBlueprint {
  title: string;
  impact: string;
  stack: string[];
  architectureSteps: string[];
  resumeBullets: string[];
}

export interface SkillTrackProfile {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  category: SkillCategory;
  tagline: string;
  isHighDemandCore: boolean;
  vector: AxisVector;
  riasecPrimary: RiasecCode[];
  codingLevel: CodingComfort;
  codingLabel: string;
  difficulty: "Beginner-Friendly" | "Moderate" | "Steep" | "Highly Competitive";
  timeToFirstJobMonths: [number, number];
  hiringDemandScore: number;
  aiSafetyScore: number;
  skillHalfLifeYears: number;
  aiRiskSummary: string;
  salaryLpa: {
    fresher: [number, number];
    twoYear: [number, number];
    fiveYear: [number, number];
  };
  cityMultipliers: Record<CityTierKey, number>;
  bestForDegrees: string[];
  entryBarriers: string[];
  coreAtomicSkillIds: string[];
  coreTools: string[];
  certificationsThatMatter: string[];
  sixMonthRoadmap: RoadmapMonth[];
  portfolioProjects: PortfolioBlueprint[];
  dayInTheLife: {
    schedule: Array<{ time: string; task: string }>;
    dailyStack: string[];
    boringPart: string;
    rejectionReasons: string[];
    pivotCaseStudy: {
      persona: string;
      startBackground: string;
      duration: string;
      outcome: string;
    };
  };
  typicalTrackCostInr: [number, number];
  faqs: Array<{ q: string; a: string }>;
}

export interface AtomicSkill {
  id: string;
  name: string;
  category: "Data & BI" | "AI & Automation" | "Coding & Web" | "Security & Cloud" | "Growth & Design" | "Finance & Ops";
  axisBoost: Partial<AxisVector>;
  salaryLiftLpa: number;
  demandScore: number;
  learningHours: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  synonyms: string[];
  unlocksRoles: string[];
}

export interface SkillTreeNode {
  id: string;
  title: string;
  tier: 1 | 2 | 3 | 4;
  hours: number;
  tools: string[];
  summary: string;
  checklist: string[];
  dependsOn: string[];
}

export interface SkillTreeGraph {
  trackSlug: string;
  title: string;
  subtitle: string;
  nodes: SkillTreeNode[];
}

export interface QuestionOption {
  id: string;
  label: string;
  sublabel?: string;
  signalTag?: string;
  isNeutralSkip?: boolean;
  practicalScore?: number;
  weights: Partial<AxisVector>;
  riasec: RiasecCode[];
}

export type QuestionBranchPool =
  | "universal"
  | "business-nocode"
  | "tech-code"
  | "deep-general"
  | "deep-practical";

export interface AssessmentQuestion {
  id: string;
  mode: "quick" | "deep";
  branchPool?: QuestionBranchPool;
  focusAxis?: AxisKey;
  categoryTag: string;
  diagnosticFeedback: string;
  prompt: string;
  whyWeAsk?: string;
  contextHint: string;
  options: QuestionOption[];
}

export interface SkillArchetype {
  id: string;
  name: string;
  badge: string;
  primaryAxes: [AxisKey, AxisKey];
  tagline: string;
  superpower: string;
  blindSpot: string;
  thrivesIn: string;
  topTrackSlugs: string[];
}

export interface DegreeRescueProfile {
  slug: string;
  title: string;
  shortName: string;
  stream: "12th" | "Commerce & Management" | "Arts & Humanities" | "IT & Engineering" | "Postgrad";
  typicalReality: string;
  aiVulnerabilityScore: number;
  whatAiAutomates: string[];
  whatStaysHuman: string[];
  rescueTracks: Array<{
    skillSlug: string;
    transitionMonths: string;
    codingRequired: string;
    fresherLpa: string;
    whyItWorks: string;
  }>;
  mistakesToAvoid: string[];
  faqs: Array<{ q: string; a: string }>;
}

export interface AiRiskTarget {
  id: string;
  name: string;
  kind: "Indian Degree" | "Current Skill / Role";
  riskScore: number;
  skillHalfLifeYears: number;
  riskBand: "Critical" | "High" | "Moderate" | "Low";
  verdict: string;
  automatedTasks: string[];
  humanSafeTasks: string[];
  upgradeTrackSlugs: [string, string];
  upgradeRationale: string;
}

export interface SandboxChallenge {
  id: string;
  title: string;
  scenario: string;
  artifactCodeOrData: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export interface SandboxTrack {
  skillSlug: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  badgeLabel: string;
  axisFocus: AxisKey;
  challenges: SandboxChallenge[];
}

export interface InterviewQuestion {
  id: string;
  trackSlug: string;
  difficulty: "Fresher" | "Mid-Level" | "Scenario";
  question: string;
  keyTakeaway: string;
  idealAnswerOutline: string;
}

export interface AssessmentIntake {
  audience: AudienceChipId;
  educationStatus: string;
  codingComfort: CodingComfort;
  timeline: TimelineHorizon;
  priority?: PrimaryPriority;
}

export interface SkillTrackMatch {
  track: SkillTrackProfile;
  matchPercentage: number;
  whyYouMatched?: string[];
  topSkillGaps: Array<{
    axis: AxisKey;
    label: string;
    userScore: number;
    targetScore: number;
    delta: number;
  }>;
  isHiddenGem?: boolean;
}

export interface AssessmentResult {
  sessionId: string;
  mode: "quick" | "deep";
  intake: AssessmentIntake;
  userVector: AxisVector;
  projectedSixMonthVector: AxisVector;
  skillIQScore: number; // 0-300 Pluralsight-style
  skillIQPercentile: number; // 1-99 All-India Percentile
  riasecScores: Record<RiasecCode, number>;
  archetype: SkillArchetype;
  topMatches: SkillTrackMatch[];
  hiddenGem: SkillTrackMatch;
  personalAiRiskScore: number;
  sandboxBoostApplied?: number;
  completedAt: string;
}

export interface CrmActivityEvent {
  id: string;
  eventType:
    | "page_view"
    | "cta_click"
    | "resume_uploaded"
    | "ask_fms_prompt"
    | "scan_step"
    | "scan_completed"
    | "tool_used"
    | "compare_viewed"
    | "sandbox_completed"
    | "pdf_downloaded"
    | "share_card_exported"
    | "auth_signup"
    | "gate_submitted"
    | "callback_booked"
    | "voice_interview_completed"
    | "parent_report_generated"
    | "brutal_roast_run"
    | "profile_graded"
    | "badge_claimed"
    | "linkedin_add_clicked";
  label: string;
  path: string;
  timestamp: string;
  meta?: Record<string, string | number | boolean>;
}

export interface ResumeLeadIntelligence {
  fileName?: string;
  extractedName?: string;
  extractedEmail?: string;
  extractedPhone?: string;
  extractedDegree?: string;
  extractedCity?: string;
  experienceLevel?: string;
  projectsFound?: string[];
  detectedSkills: string[];
  missingSkills: string[];
  atsScore: number;
  summarySnippet: string;
}

export interface CounselorNoteEntry {
  id: string;
  author: string;
  note: string;
  createdAt: string;
}

export interface LeadSubmissionPayload {
  id?: string;
  uid?: string;
  fullName: string;
  phone: string;
  email?: string;
  currentStatus: string;
  city: string;
  locality?: string;
  guidanceMode: "Online Video Call" | "In-Person Counseling Nearby";
  preferredCallbackWindow?: string;
  sourceTool: string;
  spiderScores?: AxisVector;
  skillIQScore?: number;
  skillIQPercentile?: number;
  archetype?: string;
  top3Skills?: string[];
  matchPercent?: number;
  skillGaps?: string[];
  sandboxScore?: number;
  resumeMatchScore?: number;
  aiRiskScore?: number;
  codingComfort?: CodingComfort;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  consentVersion: "v1.0-2026";
  consentTimestamp: string;
  coreCallbackConsent: true;
  marketingConsent: boolean;
  priorityScore?: number;
  leadStatus?:
    | "New"
    | "Called"
    | "Counseling Booked"
    | "Demo / Walk-In"
    | "Demo Booked"
    | "Enrolled"
    | "Not Reachable"
    | "Opted Out"
    | "Lost";
  toolsUsed?: string[];
  sandboxScores?: Record<string, number>;
  comparedPairs?: string[];
  aiRiskChecked?: string[];
  questionsAsked?: string[];
  totalClicks?: number;
  activityTimeline?: CrmActivityEvent[];
  resumeIntelligence?: ResumeLeadIntelligence;
  counselorNotes?: CounselorNoteEntry[];
  assignedCounselor?: string;
  nextFollowUpDate?: string;
  isDemoSeed?: boolean;
  // 5 Expansion Feature Telemetry Signals
  voiceInterviewScore?: number;
  voiceSubScores?: { clarity: number; pacing: number; fillerControl: number };
  fillerCount?: number;
  interviewTrack?: string;
  interviewStyle?: string;
  weakestQuestion?: string;
  weakestAnswer?: string;
  conversationTranscript?: string;
  parentReportGenerated?: boolean;
  parentReportLanguage?: "en" | "hi" | "mr";
  brutalRoastRun?: boolean;
  atsSurvivalVerdict?: string;
  topRejectionReason?: string;
  githubUsername?: string;
  githubRepoCount?: number;
  profileVisibilityScore?: number;
  copiedRepoFlag?: boolean;
  profileTargetTrack?: string;
  badgeId?: string;
  badgeUrl?: string;
  linkedInAddClicked?: boolean;
  lastActiveAt?: string;
  createdAt?: string;
}

export interface VerifiedBadgeCredential {
  badgeId: string;
  name: string;
  trackSlug: string;
  trackTitle: string;
  archetype: string;
  skillIQ: number;
  percentile: number;
  sandboxScore?: number;
  axes: AxisVector;
  issuedAt: string;
}

export interface FmsAccessPass {
  unlocked: true;
  leadId: string;
  uid?: string;
  fullName: string;
  phone: string;
  email?: string;
  currentStatus: string;
  city: string;
  locality?: string;
  guidanceMode: "Online Video Call" | "In-Person Counseling Nearby";
  unlockedAt: string;
  sourceTool: string;
}
