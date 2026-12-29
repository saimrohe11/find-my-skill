import assert from "node:assert/strict";
import {
  evaluateSkillAssessment,
  evaluateAtomicSkillStack,
  findAdjacentTracks,
  computeProjectedSixMonthVector,
  pickNextAdaptiveQuestion,
} from "./skillEngine";
import { analyzeResumeAndJd } from "./resumeAnalyzer";
import { validateIndianName, validateIndianPhone } from "./leadService";
import { ASSESSMENT_QUESTIONS } from "../data/questions";
import { INTERVIEW_BANK } from "../data/interviewBank";
import { ATOMIC_SKILLS } from "../data/atomicSkills";
import type { AssessmentIntake } from "../types/skill";

// 1. Verify dataset completeness requirements
assert.ok(ATOMIC_SKILLS.length >= 80, `Expected 80+ atomic skills, got ${ATOMIC_SKILLS.length}`);
assert.ok(INTERVIEW_BANK.length >= 150, `Expected 150+ interview Q&As, got ${INTERVIEW_BANK.length}`);
assert.ok(ASSESSMENT_QUESTIONS.every((q) => Boolean(q.whyWeAsk)), "Every question must explain why we ask it");

// 2. Verify Adaptive Branching: Persona A (B.Com, no-code) gets business-nocode questions over tech-code
{
  const intakeBcom: AssessmentIntake = {
    audience: "commerce-arts",
    educationStatus: "B.Com / BA / BBA",
    codingComfort: "no-code",
    timeline: "3-6-months",
    priority: "fast-job-6m",
  };
  const bcomAnswers: Record<string, string> = {};
  const askedBcom: string[] = [];
  for (let i = 0; i < 12; i++) {
    const q = pickNextAdaptiveQuestion(intakeBcom, bcomAnswers, askedBcom, "quick");
    assert.ok(q, `Expected adaptive question ${i + 1}`);
    askedBcom.push(q.id);
    // Prefer analytical/communication/creative business options
    const pick =
      q.options.find((o) => !o.isNeutralSkip && ((o.weights.analytical ?? 0) >= 12 || (o.weights.communication ?? 0) >= 12)) ??
      q.options[0];
    bcomAnswers[q.id] = pick.id;
  }
  assert.ok(askedBcom.some((id) => id.startsWith("q_biz_")), "B.Com no-code branch must deliver business-nocode scenarios");
  assert.ok(!askedBcom.includes("q_tech_stack_love"), "B.Com no-code branch should skip heavy compiler/coding questions");

  const resBcom = evaluateSkillAssessment(bcomAnswers, intakeBcom, "quick", "test-bcom");
  const top3Bcom = resBcom.topMatches.slice(0, 3).map((m) => m.track.slug);
  assert.ok(
    top3Bcom.some((s) =>
      ["business-data-analytics", "digital-marketing", "fintech-financial-analysis", "ecommerce-operations", "ui-ux-design"].includes(s)
    ),
    `Expected commerce-realistic top 3 matches, got ${top3Bcom.join(", ")}`
  );
  assert.ok(
    !top3Bcom.includes("embedded-systems-iot") && !top3Bcom.includes("java-full-stack"),
    `Zero-coding B.Com should not get hardcore coding tracks in top 3, got ${top3Bcom.join(", ")}`
  );
  assert.ok((resBcom.topMatches[0].whyYouMatched?.length ?? 0) >= 3, "Expected 3 Why You Matched explanations");
  assert.ok(
    resBcom.topMatches[0].matchPercentage > resBcom.topMatches[2].matchPercentage,
    "Expected spread-normalized match percentages"
  );
}

// 3. Verify Persona B (B.Sc IT, loves coding) gets tech-code scenarios & tech matches
{
  const intakeTech: AssessmentIntake = {
    audience: "tech-grad",
    educationStatus: "B.Sc IT / BCA",
    codingComfort: "loves-coding",
    timeline: "6-12-months",
    priority: "high-ceiling-5y",
  };
  const techAnswers: Record<string, string> = {};
  const askedTech: string[] = [];
  for (let i = 0; i < 20; i++) {
    const q = pickNextAdaptiveQuestion(intakeTech, techAnswers, askedTech, "deep");
    if (!q) break;
    askedTech.push(q.id);
    const best =
      q.options.find((o) => !o.isNeutralSkip && ((o.weights.systems ?? 0) >= 12 || (o.weights.execution ?? 0) >= 12)) ??
      q.options[0];
    techAnswers[q.id] = best.id;
  }
  assert.ok(askedTech.some((id) => id.startsWith("q_tech_")), "Tech branch must include coding/architecture scenarios");
  const resTech = evaluateSkillAssessment(techAnswers, intakeTech, "deep", "test-tech");
  assert.ok(resTech.skillIQScore >= 170 && resTech.skillIQScore <= 296);
  const top3Tech = resTech.topMatches.slice(0, 3).map((m) => m.track.slug);
  assert.ok(
    top3Tech.some((s) =>
      ["cyber-security", "cloud-devops", "python-full-stack", "data-science-ai", "java-full-stack", "software-testing-qa"].includes(s)
    ),
    `Expected engineering matches for B.Sc IT, got ${top3Tech.join(", ")}`
  );
}

// 4. Verify What-If Skill Stacker & Adjacent Finder
{
  const stack = evaluateAtomicSkillStack(["excel-power-query", "sql-postgres", "power-bi-dax"]);
  assert.equal(stack.topMatchedTrack.slug, "business-data-analytics");
  assert.ok(stack.projectedFresherRange[0] >= 4.0);
  const adj = findAdjacentTracks(["excel-power-query", "sql-postgres", "power-bi-dax"]);
  assert.ok(adj[0].overlapPercent >= 40);
}

// 5. Verify Resume Gap X-Ray NLP matcher
{
  const weakReport = analyzeResumeAndJd(
    "Skills: Excel, Pivot Tables, SQL Joins, Power BI, DAX. Saved 18% cost.",
    "data-science-ai",
    "Looking for Python, Scikit-Learn, FastAPI, SQL"
  );
  assert.ok(weakReport.matchedSkills.some((s) => s.id === "sql-postgres"));
  assert.ok(weakReport.missingCriticalSkills.some((s) => s.id === "python-pandas"));
  assert.ok(weakReport.atsMatchPercent >= 25 && weakReport.atsMatchPercent < 45);

  const strongReport = analyzeResumeAndJd(
    "Skills: Python, Pandas, PostgreSQL SQL, Power BI DAX, Statistics, Scikit-Learn, RAG Vector DB, FastAPI, Git. Reduced churn 22%.",
    "data-science-ai",
    "Looking for Python, Scikit-Learn, FastAPI, SQL"
  );
  assert.ok(strongReport.atsMatchPercent >= 80, `Expected >=80 ATS match, got ${strongReport.atsMatchPercent}`);
}

// 6. Verify 6-Month Growth Projection
{
  const u = { analytical: 50, creative: 50, systems: 45, communication: 60, execution: 65, aiAdaptability: 50 };
  const t = { analytical: 95, creative: 48, systems: 72, communication: 68, execution: 82, aiAdaptability: 96 };
  const m3 = computeProjectedSixMonthVector(u, t, 3);
  const m6 = computeProjectedSixMonthVector(u, t, 6);
  assert.ok(m6.analytical > m3.analytical && m3.analytical > u.analytical);
}

// 7. Verify Anti-Spam Name & Indian Mobile Validators
{
  assert.equal(validateIndianName("Aarav Kulkarni").valid, true);
  assert.equal(validateIndianName("Riya D'Souza").valid, true);
  assert.equal(validateIndianName("asdf").valid, false);
  assert.equal(validateIndianName("aaa").valid, false);
  assert.equal(validateIndianName("test").valid, false);
  assert.equal(validateIndianName("x").valid, false);

  assert.equal(validateIndianPhone("9820198201").valid, true);
  assert.equal(validateIndianPhone("+91 9820198201").valid, true);
  assert.equal(validateIndianPhone("9999999999").valid, false);
  assert.equal(validateIndianPhone("1234567890").valid, false);
  assert.equal(validateIndianPhone("9876543210").valid, false);
  assert.equal(validateIndianPhone("9898989898").valid, false);
  assert.equal(validateIndianPhone("6789012345").valid, false);
}

console.log("All Adaptive Find My Skill engine tests passed!");
