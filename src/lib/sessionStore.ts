import { AssessmentResult } from "@/types/skill";

const RESULT_KEY = "fms_latest_assessment_v1";
const SIGNALS_KEY = "fms_skill_signals_v1";
const TREE_PROGRESS_KEY = "fms_tree_progress_v1";

export interface SkillSignals {
  sandboxScore?: number;
  sandboxTrack?: string;
  resumeMatchScore?: number;
  aiRiskScore?: number;
}

export function saveAssessmentResult(result: AssessmentResult): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RESULT_KEY, JSON.stringify(result));
  } catch {
    // ignore
  }
}

export function loadAssessmentResult(): AssessmentResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(RESULT_KEY);
    return raw ? (JSON.parse(raw) as AssessmentResult) : null;
  } catch {
    return null;
  }
}

export function saveSkillSignal(patch: Partial<SkillSignals>): void {
  if (typeof window === "undefined") return;
  try {
    const prev = loadSkillSignals();
    localStorage.setItem(SIGNALS_KEY, JSON.stringify({ ...prev, ...patch }));
  } catch {
    // ignore
  }
}

export function loadSkillSignals(): SkillSignals {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SIGNALS_KEY);
    return raw ? (JSON.parse(raw) as SkillSignals) : {};
  } catch {
    return {};
  }
}

export type NodeProgressState = "not-started" | "learning" | "mastered";

export function loadTreeProgress(): Record<string, NodeProgressState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(TREE_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveTreeProgress(map: Record<string, NodeProgressState>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TREE_PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}
