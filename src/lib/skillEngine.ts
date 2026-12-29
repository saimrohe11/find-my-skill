import {
  AssessmentIntake,
  AssessmentQuestion,
  AssessmentResult,
  AxisKey,
  AxisVector,
  CodingComfort,
  PrimaryPriority,
  RiasecCode,
  SkillArchetype,
  SkillTrackMatch,
  SkillTrackProfile,
} from "@/types/skill";
import { AXIS_META, SKILL_TRACKS } from "@/data/skills";
import { ATOMIC_SKILLS } from "@/data/atomicSkills";
import { ASSESSMENT_QUESTIONS } from "@/data/questions";
import { SKILL_ARCHETYPES } from "@/data/archetypes";

const AXES: AxisKey[] = [
  "analytical",
  "creative",
  "systems",
  "communication",
  "execution",
  "aiAdaptability",
];

const RIASEC_KEYS: RiasecCode[] = ["R", "I", "A", "S", "E", "C"];

const AXIS_LABELS: Record<AxisKey, string> = Object.fromEntries(
  AXIS_META.map((m) => [m.key, m.label])
) as Record<AxisKey, string>;

export const QUICK_STEP_TARGET = 12;
export const DEEP_STEP_TARGET = 20;

export function clampScore(val: number, min = 20, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Adaptive Multi-Stage Selector:
 * Dynamically chooses the next most informative scenario card based on Stage 1
 * (audience + codingComfort + priority) and live running Axis scores.
 */
export function pickNextAdaptiveQuestion(
  intake: AssessmentIntake,
  answers: Record<string, string>,
  askedIds: string[],
  mode: "quick" | "deep"
): AssessmentQuestion | null {
  const maxQuestions = mode === "quick" ? QUICK_STEP_TARGET : DEEP_STEP_TARGET;
  if (askedIds.length >= maxQuestions) return null;

  const poolMode =
    mode === "quick"
      ? ASSESSMENT_QUESTIONS.filter((q) => q.mode === "quick")
      : ASSESSMENT_QUESTIONS;

  const remaining = poolMode.filter((q) => !askedIds.includes(q.id));
  if (remaining.length === 0) return null;

  // Stage 2A: First 4 universal everyday anchor scenarios come first cleanly
  const anchorOrder = ["q_insta_store", "q_sunday_sprint", "q_ai_habit", "q_group_project"];
  for (const anchorId of anchorOrder) {
    if (!askedIds.includes(anchorId)) {
      const found = remaining.find((q) => q.id === anchorId);
      if (found) return found;
    }
  }

  // Compute current axis leaders to prioritize tie-breaker discrimination
  const { userVector } = computeUserSkillVectors(answers, intake);
  const sortedAxes = [...AXES].sort((a, b) => userVector[b] - userVector[a]);
  const topAxisA = sortedAxes[0];
  const topAxisB = sortedAxes[1];

  const isLowNoCodeUser =
    intake.codingComfort === "no-code" ||
    (intake.codingComfort === "low-code" && intake.audience === "commerce-arts");
  const isCodeFocusedUser =
    intake.codingComfort === "loves-coding" ||
    (intake.audience === "tech-grad" && intake.codingComfort !== "no-code");

  // Score candidate next questions by branch relevance & tie-break focus
  const scored = remaining.map((q) => {
    let score = 0;

    // Prioritize quick core scenarios before deep pool during first 12 cards
    if (q.mode === "quick") score += askedIds.length < QUICK_STEP_TARGET ? 40 : 12;
    else score += askedIds.length >= QUICK_STEP_TARGET ? 35 : 5;

    // Adaptive Stage 2 branching
    if (q.branchPool === "business-nocode") {
      score += isLowNoCodeUser ? 50 : intake.codingComfort === "loves-coding" ? -28 : 14;
    } else if (q.branchPool === "tech-code") {
      score += isCodeFocusedUser ? 50 : intake.codingComfort === "no-code" ? -35 : 10;
    } else if (q.branchPool === "universal") {
      score += 24;
    } else if (q.branchPool === "deep-practical") {
      score += 30;
    } else {
      score += 22;
    }

    // Encourage balanced diagnostic signals on close leading axes
    if (q.focusAxis && (q.focusAxis === topAxisA || q.focusAxis === topAxisB)) {
      score += 8;
    }

    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.q ?? null;
}

export function computeUserSkillVectors(
  answers: Record<string, string>,
  intake: AssessmentIntake
): {
  userVector: AxisVector;
  riasecScores: Record<RiasecCode, number>;
  practicalScore: number;
  selectedSignals: Array<{ questionId: string; focusAxis?: AxisKey; signalTag: string }>;
} {
  const raw: AxisVector = {
    analytical: 28,
    creative: 28,
    systems: 28,
    communication: 28,
    execution: 28,
    aiAdaptability: 28,
  };
  const riasecScores: Record<RiasecCode, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };

  let answeredCount = 0;
  let practicalSum = 0;
  let practicalCount = 0;
  const selectedSignals: Array<{ questionId: string; focusAxis?: AxisKey; signalTag: string }> = [];

  for (const q of ASSESSMENT_QUESTIONS) {
    const selectedId = answers[q.id];
    if (!selectedId) continue;
    const opt = q.options.find((o) => o.id === selectedId);
    if (!opt) continue;
    answeredCount += 1;

    for (const axis of AXES) raw[axis] += opt.weights[axis] ?? 0;
    for (const code of opt.riasec) riasecScores[code] += 1;
    if (typeof opt.practicalScore === "number") {
      practicalSum += opt.practicalScore;
      practicalCount += 1;
    }
    if (opt.signalTag) {
      selectedSignals.push({ questionId: q.id, focusAxis: q.focusAxis, signalTag: opt.signalTag });
    }
  }

  const scaleFactor = answeredCount > 0 ? 12 / Math.max(6, answeredCount) : 1;

  const codingBoost: Record<CodingComfort, Partial<AxisVector>> = {
    "no-code": { communication: 6, creative: 5, systems: -5, execution: -3 },
    "low-code": { analytical: 5, aiAdaptability: 5 },
    "loves-coding": { systems: 7, execution: 8, analytical: 4 },
  };

  const audienceBias: Record<AssessmentIntake["audience"], Partial<AxisVector>> = {
    "12th": { aiAdaptability: 4 },
    "commerce-arts": { communication: 5, analytical: 4, creative: 2 },
    "tech-grad": { systems: 5, execution: 5 },
    switcher: { execution: 5, communication: 4 },
  };

  const priorityBias: Partial<Record<PrimaryPriority, Partial<AxisVector>>> = {
    "fast-job-6m": { execution: 3, communication: 3 },
    "high-ceiling-5y": { analytical: 4, aiAdaptability: 3 },
    "ai-proof-career": { aiAdaptability: 6, systems: 3 },
    "creative-remote": { creative: 6, communication: 4 },
  };

  const userVector = {} as AxisVector;
  for (const axis of AXES) {
    const pDelta = intake.priority ? (priorityBias[intake.priority]?.[axis] ?? 0) : 0;
    const adjusted =
      28 +
      (raw[axis] - 28) * scaleFactor * 0.96 +
      (codingBoost[intake.codingComfort]?.[axis] ?? 0) +
      (audienceBias[intake.audience]?.[axis] ?? 0) +
      pDelta;
    userVector[axis] = clampScore(adjusted, 24, 97);
  }

  const practicalScore = practicalCount > 0 ? Math.round(practicalSum / practicalCount) : 74;

  return { userVector, riasecScores, practicalScore, selectedSignals };
}

export function computeSkillIQAndPercentile(
  userVector: AxisVector,
  mode: "quick" | "deep",
  sandboxBonus = 0,
  practicalScore = 74
): { skillIQScore: number; skillIQPercentile: number } {
  const sorted = AXES.map((a) => userVector[a]).sort((a, b) => b - a);
  const top3Avg = (sorted[0] + sorted[1] + sorted[2]) / 3;
  const overallAvg = sorted.reduce((acc, v) => acc + v, 0) / 6;

  const composite = top3Avg * 0.62 + overallAvg * 0.28 + practicalScore * 0.1;
  const modeLift = mode === "deep" ? 11 : 0;
  const rawIq = Math.round(composite * 2.7 + modeLift + sandboxBonus * 0.22);
  const skillIQScore = Math.max(92, Math.min(296, rawIq));

  const z = (skillIQScore - 168) / 38;
  const percentile = Math.round((1 / (1 + Math.exp(-z))) * 98 + 1);
  return {
    skillIQScore,
    skillIQPercentile: Math.max(12, Math.min(99, percentile)),
  };
}

export function computeProjectedSixMonthVector(
  userVector: AxisVector,
  targetVector: AxisVector,
  monthsCompleted = 6
): AxisVector {
  const progress = Math.max(0, Math.min(1, monthsCompleted / 6));
  const result = { ...userVector };
  for (const axis of AXES) {
    const diff = targetVector[axis] - userVector[axis];
    if (diff > 0) {
      result[axis] = clampScore(userVector[axis] + diff * 0.74 * progress, 24, 99);
    } else {
      result[axis] = clampScore(userVector[axis] + 4 * progress, 24, 99);
    }
  }
  return result;
}

function getDegreeRealismScore(
  track: SkillTrackProfile,
  audience: AssessmentIntake["audience"],
  educationStatus: string
): number {
  const statusLow = educationStatus.toLowerCase();
  const degreeTokens: string[] = [];
  if (audience === "commerce-arts" || statusLow.includes("com") || statusLow.includes("bba") || statusLow.includes("ba")) {
    degreeTokens.push("bcom", "bba", "ba", "mcom");
  }
  if (audience === "tech-grad" || statusLow.includes("bca") || statusLow.includes("it") || statusLow.includes("tech")) {
    degreeTokens.push("bca", "bsc-it", "btech", "bsc");
  }
  if (audience === "12th" || statusLow.includes("12th")) {
    degreeTokens.push("12th-commerce", "12th-science", "12th-arts");
  }
  if (audience === "switcher") {
    // Realistic 6–9 month pivots shine for switchers; multi-year govt exams penalize slightly
    return track.timeToFirstJobMonths[0] <= 8 ? 13 : 6;
  }

  const hits = degreeTokens.filter((t) => track.bestForDegrees.includes(t)).length;
  if (hits >= 2) return 15;
  if (hits === 1) return 12;
  if (track.bestForDegrees.includes("any")) return 11;
  // Commerce/non-IT trying ultra-heavy hardware/kernel roles without degree prerequisite
  if (audience === "commerce-arts" && track.codingLevel === "loves-coding") return 2;
  return 6;
}

function getCodingCompatibilityScore(track: SkillTrackProfile, coding: CodingComfort): number {
  // 0 to 20 scale (20% total match weight)
  if (coding === "no-code") {
    if (track.codingLevel === "no-code") return 20;
    if (track.codingLevel === "low-code") return track.category === "Data & AI" || track.slug === "software-testing-qa" ? 12 : 8;
    return 1; // strongly prevents B.Com zero-code learners getting matched with C++/Firmware/Java backend!
  }
  if (coding === "low-code") {
    if (track.codingLevel === "low-code") return 20;
    if (track.codingLevel === "no-code") return 14;
    return 9;
  }
  // loves-coding
  if (track.codingLevel === "loves-coding") return 20;
  if (track.codingLevel === "low-code") return 15;
  return 7;
}

function getTimelineAndPriorityScore(track: SkillTrackProfile, intake: AssessmentIntake): number {
  // 0 to 10 scale (10% total match weight)
  let pts = 5;
  if (intake.timeline === "3-6-months") {
    if (track.timeToFirstJobMonths[0] <= 5) pts += 3;
    else if (track.timeToFirstJobMonths[0] >= 10) pts -= 4;
  } else if (intake.timeline === "6-12-months" && track.timeToFirstJobMonths[0] > 12) {
    pts -= 3;
  } else if (intake.timeline === "1-2-years" && track.salaryLpa.fiveYear[1] >= 28) {
    pts += 2;
  }

  switch (intake.priority) {
    case "fast-job-6m":
      if (track.timeToFirstJobMonths[0] <= 6 && track.hiringDemandScore >= 85) pts += 2.5;
      break;
    case "high-ceiling-5y":
      if (track.salaryLpa.fiveYear[1] >= 26) pts += 2.5;
      break;
    case "ai-proof-career":
      if (track.aiSafetyScore >= 86) pts += 2.5;
      break;
    case "creative-remote":
      if (track.vector.creative >= 68 || track.category === "Growth & Design") pts += 2.5;
      break;
    default:
      break;
  }

  return Math.max(0, Math.min(10, pts));
}

function buildWhyYouMatched(
  track: SkillTrackProfile,
  userVector: AxisVector,
  intake: AssessmentIntake,
  selectedSignals: Array<{ questionId: string; focusAxis?: AxisKey; signalTag: string }>
): string[] {
  const bullets: string[] = [];

  // 1. Cite specific answer signals aligning with this track's top axes
  const trackSortedAxes = [...AXES].sort((a, b) => track.vector[b] - track.vector[a]);
  const alignedSignals = selectedSignals
    .filter((s) => s.focusAxis && trackSortedAxes.slice(0, 3).includes(s.focusAxis))
    .map((s) => s.signalTag);

  if (alignedSignals.length >= 2) {
    bullets.push(`You leaned toward ${alignedSignals[0]} and ${alignedSignals[1]}.`);
  } else if (alignedSignals.length === 1) {
    bullets.push(`Your scenario instinct highlighted ${alignedSignals[0]}.`);
  } else {
    const topUserAxis = [...AXES].sort((a, b) => userVector[b] - userVector[a])[0];
    bullets.push(
      `Your ${AXIS_LABELS[topUserAxis]} strength (${userVector[topUserAxis]}/100) aligns directly with ${track.shortTitle}.`
    );
  }

  // 2. Cite coding comfort + degree transition realism
  const codingText =
    intake.codingComfort === "no-code"
      ? "low/zero coding preference"
      : intake.codingComfort === "low-code"
        ? "SQL & scripting comfort"
        : "strong appetite for coding & architecture";
  bullets.push(
    `Matches your ${codingText} and realistic fit for ${intake.educationStatus} backgrounds (${track.codingLabel}).`
  );

  // 3. Cite timeline / priority + Indian ROI benchmark
  const priorityLabel =
    intake.priority === "high-ceiling-5y"
      ? `strong ₹${track.salaryLpa.fiveYear[0]}–${track.salaryLpa.fiveYear[1]}L 5-year ceiling`
      : intake.priority === "ai-proof-career"
        ? `high ${track.aiSafetyScore}% AI resilience score`
        : intake.priority === "creative-remote"
          ? `creative impact & flexible team workflows`
          : `practical ${track.timeToFirstJobMonths[0]}–${track.timeToFirstJobMonths[1]} month hiring ramp`;

  bullets.push(
    `Supports your goal with ${priorityLabel} and ₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA fresher pay.`
  );

  return bullets;
}

export function scoreSkillTrackMatch(
  userVector: AxisVector,
  track: SkillTrackProfile,
  riasecScores: Record<RiasecCode, number>,
  intake: AssessmentIntake,
  practicalScore = 74,
  selectedSignals: Array<{ questionId: string; focusAxis?: AxisKey; signalTag: string }> = []
): SkillTrackMatch & { rawCompositeScore: number } {
  let dot = 0;
  let magU = 0;
  let magT = 0;
  let squaredGapSum = 0;

  for (const axis of AXES) {
    const u = userVector[axis];
    const t = track.vector[axis];
    dot += u * t;
    magU += u * u;
    magT += t * t;
    const deficit = Math.max(0, t - u);
    squaredGapSum += deficit * deficit * 1.15 + Math.abs(t - u) * 2.4;
  }

  const cosineSim = magU > 0 && magT > 0 ? dot / (Math.sqrt(magU) * Math.sqrt(magT)) : 0.7;
  const normalizedProximity = Math.max(0, 1 - Math.sqrt(squaredGapSum / AXES.length) / 92);

  // Component 1: Weighted Axis Affinity (45%) + subtle RIASEC tie-break
  const totalRiasec = Math.max(1, RIASEC_KEYS.reduce((acc, k) => acc + riasecScores[k], 0));
  const riasecHits = track.riasecPrimary.reduce((acc, code) => acc + riasecScores[code], 0);
  const riasecFactor = (riasecHits / totalRiasec) * 4;
  const axisAffinity45 = (cosineSim * 22 + normalizedProximity * 23) + riasecFactor;

  // Component 2: Coding Compatibility (20%)
  const coding20 = getCodingCompatibilityScore(track, intake.codingComfort);

  // Component 3: Background Transition Realism (15%)
  const background15 = getDegreeRealismScore(track, intake.audience, intake.educationStatus);

  // Component 4: Timeline & Priority Fit (10%)
  const timelinePriority10 = getTimelineAndPriorityScore(track, intake);

  // Component 5: Practical Micro-Check (10%)
  const practicalAlign =
    track.isHighDemandCore ? (practicalScore / 100) * 10 : Math.min(10, (practicalScore / 100) * 8 + 1.5);

  const rawCompositeScore = axisAffinity45 + coding20 + background15 + timelinePriority10 + practicalAlign;

  const topSkillGaps = AXES.map((axis) => ({
    axis,
    label: AXIS_LABELS[axis],
    userScore: userVector[axis],
    targetScore: track.vector[axis],
    delta: track.vector[axis] - userVector[axis],
  }))
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 2);

  return {
    track,
    matchPercentage: clampScore(rawCompositeScore, 42, 96),
    whyYouMatched: buildWhyYouMatched(track, userVector, intake, selectedSignals),
    topSkillGaps,
    rawCompositeScore,
  };
}

export function resolveSkillArchetype(userVector: AxisVector, topTrackSlug: string): SkillArchetype {
  const sortedAxes = [...AXES].sort((a, b) => userVector[b] - userVector[a]);
  const primary = sortedAxes[0];
  const secondary = sortedAxes[1];

  let best = SKILL_ARCHETYPES[0];
  let bestScore = -1;
  for (const arch of SKILL_ARCHETYPES) {
    let score = 0;
    if (arch.primaryAxes[0] === primary) score += 10;
    if (arch.primaryAxes[1] === secondary) score += 8;
    if (arch.primaryAxes.includes(primary) && arch.primaryAxes.includes(secondary)) score += 5;
    if (arch.topTrackSlugs.includes(topTrackSlug)) score += 6;
    if (arch.topTrackSlugs[0] === topTrackSlug) score += 3;
    if (score > bestScore) {
      bestScore = score;
      best = arch;
    }
  }
  return best;
}

export function computePersonalAiRiskScore(userVector: AxisVector, intake: AssessmentIntake): number {
  const baseByAudience: Record<AssessmentIntake["audience"], number> = {
    "12th": 56,
    "commerce-arts": 64,
    "tech-grad": 48,
    switcher: 60,
  };
  const base = baseByAudience[intake.audience];
  const defense =
    (userVector.aiAdaptability - 50) * 0.35 +
    (userVector.systems - 50) * 0.2 +
    (userVector.creative - 50) * 0.15;
  return Math.max(14, Math.min(82, Math.round(base - defense)));
}

export function evaluateSkillAssessment(
  answers: Record<string, string>,
  intake: AssessmentIntake,
  mode: "quick" | "deep",
  sessionId = `fms-${Date.now().toString(36)}`
): AssessmentResult {
  const { userVector, riasecScores, practicalScore, selectedSignals } = computeUserSkillVectors(
    answers,
    intake
  );
  const { skillIQScore, skillIQPercentile } = computeSkillIQAndPercentile(
    userVector,
    mode,
    0,
    practicalScore
  );

  const rawRanked = SKILL_TRACKS.map((track) =>
    scoreSkillTrackMatch(userVector, track, riasecScores, intake, practicalScore, selectedSignals)
  ).sort((a, b) => b.rawCompositeScore - a.rawCompositeScore);

  // Softmax-style contrast calibration across top ranks so matches feel differentiated (e.g. 92%, 84%, 76%, 68%)
  const topRaw = rawRanked[0]?.rawCompositeScore ?? 85;
  const medianRaw = rawRanked[Math.floor(rawRanked.length / 2)]?.rawCompositeScore ?? 60;
  const span = Math.max(10, topRaw - medianRaw);

  const calibratedRanked: SkillTrackMatch[] = rawRanked.map((entry, idx) => {
    const zNorm = (entry.rawCompositeScore - medianRaw) / span; // ~ 1.0 at top, 0 at median
    const expWeight = 1 / (1 + Math.exp(-(zNorm - 0.32) * 3.1));
    const rankSpacing = idx === 0 ? 0 : Math.min(idx * 2.2, 18);
    const calibratedPct = Math.round(52 + expWeight * 42 - rankSpacing * 0.45);
    return {
      track: entry.track,
      matchPercentage: Math.max(46, Math.min(95, calibratedPct)),
      whyYouMatched: entry.whyYouMatched,
      topSkillGaps: entry.topSkillGaps,
    };
  });

  // Ensure monotonic strictly readable top 5 spacing without inversions
  for (let i = 1; i < Math.min(6, calibratedRanked.length); i++) {
    if (calibratedRanked[i].matchPercentage >= calibratedRanked[i - 1].matchPercentage) {
      calibratedRanked[i].matchPercentage = Math.max(48, calibratedRanked[i - 1].matchPercentage - 4);
    }
  }

  const topMatches = calibratedRanked.slice(0, 5);
  const hiddenGemPool = calibratedRanked.slice(4, 14);
  const hiddenGemCandidate =
    hiddenGemPool.sort(
      (a, b) =>
        b.track.aiSafetyScore +
        b.track.hiringDemandScore * 0.5 +
        b.matchPercentage -
        (a.track.aiSafetyScore + a.track.hiringDemandScore * 0.5 + a.matchPercentage)
    )[0] ?? calibratedRanked[5];

  const hiddenGem: SkillTrackMatch = { ...hiddenGemCandidate, isHiddenGem: true };
  const archetype = resolveSkillArchetype(userVector, topMatches[0].track.slug);
  const projectedSixMonthVector = computeProjectedSixMonthVector(userVector, topMatches[0].track.vector, 6);
  const personalAiRiskScore = computePersonalAiRiskScore(userVector, intake);

  return {
    sessionId,
    mode,
    intake,
    userVector,
    projectedSixMonthVector,
    skillIQScore,
    skillIQPercentile,
    riasecScores,
    archetype,
    topMatches,
    hiddenGem,
    personalAiRiskScore,
    completedAt: new Date().toISOString(),
  };
}

/**
 * Tool 03: "What-If" Skill Stacking & Salary Multiplier Evaluator.
 */
export function evaluateAtomicSkillStack(selectedIds: string[]): {
  vector: AxisVector;
  totalHours: number;
  projectedFresherRange: [number, number];
  projectedTwoYearRange: [number, number];
  hiringDemandScore: number;
  unlockedRoles: string[];
  topMatchedTrack: SkillTrackProfile;
} {
  const chosen = ATOMIC_SKILLS.filter((s) => selectedIds.includes(s.id));
  const vector: AxisVector = {
    analytical: 34,
    creative: 34,
    systems: 34,
    communication: 34,
    execution: 34,
    aiAdaptability: 34,
  };

  let totalLift = 0;
  let totalHours = 0;
  let demandSum = 0;
  const roleCounts: Record<string, number> = {};

  for (const sk of chosen) {
    totalLift += sk.salaryLiftLpa * 0.45;
    totalHours += sk.learningHours;
    demandSum += sk.demandScore;
    for (const axis of AXES) {
      vector[axis] = clampScore(vector[axis] + (sk.axisBoost[axis] ?? 0), 25, 98);
    }
    for (const role of sk.unlocksRoles) {
      roleCounts[role] = (roleCounts[role] ?? 0) + 1;
    }
  }

  const baseLow = chosen.length === 0 ? 2.4 : Math.min(9.5, 2.6 + totalLift * 0.85);
  const baseHigh = chosen.length === 0 ? 3.2 : Math.min(13.5, baseLow + 2.4 + chosen.length * 0.25);

  const twoYrLow = Number((baseLow * 1.75).toFixed(1));
  const twoYrHigh = Number((baseHigh * 1.85).toFixed(1));

  const hiringDemandScore =
    chosen.length === 0
      ? 42
      : Math.min(98, Math.round(demandSum / chosen.length + Math.min(8, chosen.length * 1.2)));

  const unlockedRoles = Object.entries(roleCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([role]) => role);

  let bestTrack = SKILL_TRACKS[0];
  let bestHits = -1;
  for (const track of SKILL_TRACKS) {
    const hits = track.coreAtomicSkillIds.filter((id) => selectedIds.includes(id)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestTrack = track;
    }
  }

  return {
    vector,
    totalHours,
    projectedFresherRange: [Number(baseLow.toFixed(1)), Number(baseHigh.toFixed(1))],
    projectedTwoYearRange: [twoYrLow, twoYrHigh],
    hiringDemandScore,
    unlockedRoles,
    topMatchedTrack: bestTrack,
  };
}

/**
 * Tool 10: Adjacent / Transferable Skill Overlap Finder.
 */
export function findAdjacentTracks(selectedAtomicSkillIds: string[]): Array<{
  track: SkillTrackProfile;
  overlapPercent: number;
  ownedCoreSkills: string[];
  missingCoreSkills: string[];
}> {
  return SKILL_TRACKS.map((track) => {
    const core = track.coreAtomicSkillIds;
    const owned = core.filter((id) => selectedAtomicSkillIds.includes(id));
    const missing = core.filter((id) => !selectedAtomicSkillIds.includes(id));
    const overlapPercent = core.length > 0 ? Math.round((owned.length / core.length) * 100) : 0;

    return {
      track,
      overlapPercent,
      ownedCoreSkills: owned.map((id) => ATOMIC_SKILLS.find((s) => s.id === id)?.name || id),
      missingCoreSkills: missing.map((id) => ATOMIC_SKILLS.find((s) => s.id === id)?.name || id),
    };
  }).sort((a, b) => b.overlapPercent - a.overlapPercent || b.track.hiringDemandScore - a.track.hiringDemandScore);
}
