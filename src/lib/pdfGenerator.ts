import { jsPDF } from "jspdf";
import { AssessmentResult, CityTierKey, SkillTrackMatch, SkillTrackProfile } from "@/types/skill";
import { AXIS_META, CITY_TIERS, SKILL_TRACKS } from "@/data/skills";
import { INTERVIEW_BANK } from "@/data/interviewBank";
import { renderSpiderGraphToDataURL } from "@/lib/spiderSnapshot";

function pdfClean(str: string): string {
  return String(str)
    .replace(/₹/g, "Rs.")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function drawBrandRibbonMark(doc: jsPDF, cx: number, cy: number) {
  const s = 0.22;
  const ox = cx - 7;
  const oy = cy - 7;
  // 1. Left rising ribbon (#1446C8)
  doc.setFillColor(20, 70, 200);
  doc.triangle(ox + 8 * s, oy + 45 * s, ox + 25 * s, oy + 20 * s, ox + 15 * s, oy + 51 * s, "F");
  doc.triangle(ox + 25 * s, oy + 20 * s, ox + 29.1 * s, oy + 30.8 * s, ox + 15 * s, oy + 51 * s, "F");
  // 2. Center ruby fold (#DC2626)
  doc.setFillColor(220, 38, 38);
  doc.triangle(ox + 25 * s, oy + 20 * s, ox + 32.5 * s, oy + 20 * s, ox + 34 * s, oy + 44 * s, "F");
  doc.triangle(ox + 32.5 * s, oy + 20 * s, ox + 41 * s, oy + 36 * s, ox + 34 * s, oy + 44 * s, "F");
  // 3. Right rising tangerine ribbon + arrowhead (#F97316)
  doc.setFillColor(249, 115, 22);
  doc.triangle(ox + 34 * s, oy + 44 * s, ox + 46 * s, oy + 20 * s, ox + 41 * s, oy + 36 * s, "F");
  doc.triangle(ox + 46 * s, oy + 20 * s, ox + 49 * s, oy + 24 * s, ox + 41 * s, oy + 36 * s, "F");
  doc.triangle(ox + 39 * s, oy + 17 * s, ox + 56 * s, oy + 10 * s, ox + 53 * s, oy + 28 * s, "F");
}

function drawFooter(doc: jsPDF, pageNum: number, totalPages: number, userName?: string) {
  const M = 18;
  const pageW = 210;
  doc.setDrawColor(226, 232, 240);
  doc.line(M, 282, pageW - M, 282);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Find My Skills · Personalized Free Report for ${userName?.trim() || "Indian Learner"} · 100% Independent Data`,
    M,
    287
  );
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 70, 200);
  doc.text(`Page ${pageNum} of ${totalPages}`, pageW - M, 287, { align: "right" });
}

function drawPageHeaderStrip(doc: jsPDF, eyebrow: string, title: string) {
  const M = 18;
  const pageW = 210;
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageW, 20, "F");
  doc.setFillColor(249, 115, 22);
  doc.rect(0, 20, pageW, 1.1, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(249, 115, 22);
  doc.text(eyebrow.toUpperCase(), M, 7.5);

  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(title, M, 15.2);

  doc.setFontSize(9.5);
  doc.text("find", pageW - M - 20, 13.5);
  doc.setTextColor(249, 115, 22);
  doc.text("my", pageW - M - 13, 13.5);
  doc.setTextColor(255, 255, 255);
  doc.text("skills", pageW - M - 7.5, 13.5);
}

/**
 * Executive 5-Page Personalized Career & Skill Blueprint A4 PDF Generator.
 * Enforces explicit 18mm margins, zero text collisions, embedded 2x Spider Graph PNG,
 * and 100% neutral FindMySkill branding.
 */
export async function generateFivePageBlueprintPdf(options: {
  track: SkillTrackProfile;
  userName?: string;
  city?: string;
  assessment?: AssessmentResult | null;
  hoursPerDay?: number;
}): Promise<{ doc: jsPDF; filename: string }> {
  const { track, userName, city, assessment, hoursPerDay = 2 } = options;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const M = 18;
  const pageW = 210;
  const CW = pageW - M * 2; // 174mm
  const TOTAL_PAGES = 5;
  const todayStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const cityClean = city?.trim() || "Mumbai";
  const cityTierKey: CityTierKey = cityClean.toLowerCase().includes("bangal")
    ? "bangalore"
    : cityClean.toLowerCase().includes("pune")
      ? "pune"
      : cityClean.toLowerCase().includes("delhi") || cityClean.toLowerCase().includes("ncr")
        ? "delhi-ncr"
        : cityClean.toLowerCase().includes("other") || cityClean.toLowerCase().includes("remote")
          ? "tier2-remote"
          : "mumbai-mmr";
  const cityMeta = CITY_TIERS.find((c) => c.key === cityTierKey) ?? CITY_TIERS[0];
  const cityMult = track.cityMultipliers[cityTierKey] ?? 1;

  const userVector = assessment?.userVector ?? {
    analytical: 68,
    creative: 58,
    systems: 62,
    communication: 66,
    execution: 64,
    aiAdaptability: 70,
  };
  const topMatches: SkillTrackMatch[] = assessment?.topMatches ?? [
    {
      track,
      matchPercentage: 89,
      whyYouMatched: [
        `Strong overall fit with ${track.shortTitle}.`,
        `Supports ${hoursPerDay} hrs/day practical pace.`,
        `High demand across Indian hubs.`,
      ],
      topSkillGaps: [],
    },
    ...SKILL_TRACKS.filter((s) => s.slug !== track.slug)
      .slice(0, 4)
      .map((t, i) => ({ track: t, matchPercentage: 81 - i * 5, topSkillGaps: [], whyYouMatched: [] })),
  ];
  const rank1Match = topMatches[0];
  const rank2Match = topMatches[1] ?? topMatches[0];
  const hiddenGem = assessment?.hiddenGem ?? {
    track: SKILL_TRACKS[3] ?? track,
    matchPercentage: 76,
    topSkillGaps: [],
    isHiddenGem: true,
  };
  const personalAiRisk = assessment?.personalAiRiskScore ?? Math.max(18, 100 - track.aiSafetyScore);

  const radarPng = await renderSpiderGraphToDataURL({
    userVector,
    targetVector: track.vector,
    userLabel: "Your DNA Profile",
    targetLabel: track.shortTitle,
    darkMode: false,
  });

  // =========================================================================
  // PAGE 1 — EXECUTIVE COVER & SKILL DNA SUMMARY
  // =========================================================================
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageW, 48, "F");
  doc.setFillColor(20, 70, 200);
  doc.rect(0, 48, pageW, 1.3, "F");

  drawBrandRibbonMark(doc, M + 7, 16.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("find", M + 17, 14.5);
  doc.setTextColor(249, 115, 22);
  doc.text("my", M + 28.5, 14.5);
  doc.setTextColor(255, 255, 255);
  doc.text("skills", M + 38, 14.5);

  doc.setFontSize(8.5);
  doc.setTextColor(56, 189, 248);
  doc.text("YOUR PERSONALIZED SKILL DNA BLUEPRINT (2026-27 INDIA REPORT)", M + 17, 20.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(`Target Career: ${track.title}`, M, 31.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const metaLine = `${userName ? `Prepared for: ${userName}` : "Candidate Dossier"}  |  ${assessment?.intake.educationStatus || "Indian Learner"}  |  City: ${cityClean}  |  ${todayStr}`;
  doc.text(metaLine, M, 39.5);

  // Skill IQ Pill on Header Right
  doc.setFillColor(19, 27, 49);
  doc.setDrawColor(56, 189, 248);
  doc.roundedRect(pageW - M - 46, 9, 46, 16, 2.5, 2.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("ALL-INDIA SKILL IQ", pageW - M - 23, 14.5, { align: "center" });
  doc.setFontSize(10.5);
  doc.setTextColor(34, 211, 238);
  doc.text(
    assessment
      ? `${assessment.skillIQScore}/300 (${ordinal(assessment.skillIQPercentile)})`
      : `Calibrated Mode`,
    pageW - M - 23,
    21.5,
    { align: "center" }
  );

  let y = 54;

  // Archetype Spotlight Card
  doc.setFillColor(255, 244, 237);
  doc.setDrawColor(253, 186, 116);
  doc.roundedRect(M, y, CW, 49, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(194, 65, 12);
  doc.text("ARCHETYPE SPOTLIGHT & PERSONALIZED MATCH SIGNALS", M + 5, y + 7);

  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    pdfClean(
      assessment
        ? `${assessment.archetype.name} - ${rank1Match.matchPercentage}% Track Match`
        : `${track.title} - Personalized Career Path`
    ),
    M + 5,
    y + 14.5
  );

  const reasons =
    rank1Match.whyYouMatched && rank1Match.whyYouMatched.length > 0
      ? rank1Match.whyYouMatched.slice(0, 3)
      : [
          `Balanced fit with ${track.codingLabel} intensity (${track.timeToFirstJobMonths[0]}-${track.timeToFirstJobMonths[1]} mos ramp).`,
          `Strong alignment with 2026-27 Indian fresher hiring benchmarks in ${cityMeta.shortLabel}.`,
          `${track.aiSafetyScore}% AI resilience score protects your long-term earning trajectory.`,
        ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  let ry = y + 20.5;
  for (const r of reasons) {
    const lines = doc.splitTextToSize(pdfClean(`• ${r}`), CW - 12);
    for (const ln of lines.slice(0, 2)) {
      doc.text(ln, M + 5, ry);
      ry += 4.3;
    }
    ry += 0.8;
  }

  y = 110;

  // Dual Visual Block: Left 2x Spider Graph PNG + Right 6-Axis Horizontal Bars
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Interactive 6-Axis Skill DNA vs. Benchmark", M, y);
  doc.text("Axis Breakdown (You vs. Needed)", M + 90, y);

  if (radarPng && radarPng.startsWith("data:image/png")) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(M, y + 3, 86, 74, 3, 3, "FD");
    doc.addImage(radarPng, "PNG", M + 1, y + 4, 84, 72);
  } else {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(M, y + 3, 86, 74, 3, 3, "FD");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Live Spider Overlay Ready Online", M + 43, y + 40, { align: "center" });
  }

  // Right: 6-Axis Horizontal Bars
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(M + 90, y + 3, 84, 74, 3, 3, "FD");

  let by = y + 10;
  for (const ax of AXIS_META) {
    const uVal = Math.round(userVector[ax.key]);
    const tVal = Math.round(track.vector[ax.key]);
    const gap = tVal - uVal;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(ax.shortLabel, M + 94, by);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    if (gap <= 0) {
      doc.setTextColor(5, 150, 105);
      doc.text(`${uVal}/${tVal} (+${Math.abs(gap)})`, M + 170, by, { align: "right" });
    } else if (gap < 12) {
      doc.setTextColor(20, 70, 200);
      doc.text(`${uVal}/${tVal} (-${gap})`, M + 170, by, { align: "right" });
    } else {
      doc.setTextColor(225, 29, 72);
      doc.text(`${uVal}/${tVal} (-${gap} gap)`, M + 170, by, { align: "right" });
    }

    // Track bar background
    const barW = 76;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(M + 94, by + 2, barW, 3.2, 1, 1, "F");
    // User bar fill
    if (gap <= 0) doc.setFillColor(5, 150, 105);
    else if (gap < 12) doc.setFillColor(20, 70, 200);
    else doc.setFillColor(225, 29, 72);
    doc.roundedRect(M + 94, by + 2, Math.max(4, (uVal / 100) * barW), 3.2, 1, 1, "F");
    // Target benchmark tick marker
    const tx = M + 94 + (tVal / 100) * barW;
    doc.setFillColor(234, 88, 12);
    doc.rect(tx - 0.6, by + 1, 1.2, 5.2, "F");

    by += 11.4;
  }

  y = 195;

  // Bottom 2 Summary Cards on Page 1
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(M, y, 84, 72, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(20, 70, 200);
  doc.text("KEY BENCHMARKS · #1 MATCH", M + 5, y + 8);
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfClean(track.shortTitle), M + 5, y + 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Fresher Pay: Rs.${track.salaryLpa.fresher[0]}-${track.salaryLpa.fresher[1]} LPA`, M + 5, y + 24);
  doc.text(`• 5-Yr Ceiling: Rs.${track.salaryLpa.fiveYear[0]}-${track.salaryLpa.fiveYear[1]} LPA`, M + 5, y + 31);
  doc.text(pdfClean(`• Coding: ${track.codingLabel}`).slice(0, 44), M + 5, y + 38);
  doc.text(`• Time to First Job: ${track.timeToFirstJobMonths[0]}-${track.timeToFirstJobMonths[1]} Months`, M + 5, y + 45);
  doc.text(`• Skill Half-Life: ${track.skillHalfLifeYears} Years`, M + 5, y + 52);
  doc.text(`• Hiring Demand: ${track.hiringDemandScore}/100 in 2026-27`, M + 5, y + 59);

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(M + 90, y, 84, 72, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(5, 150, 105);
  doc.text("AI DISRUPTION DEFENSE SCORE", M + 95, y + 8);
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(`${track.aiSafetyScore}% AI-Safe Track`, M + 95, y + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.3);
  doc.setTextColor(51, 65, 85);
  const aiWrap = doc.splitTextToSize(pdfClean(track.aiRiskSummary), 74);
  doc.text(aiWrap.slice(0, 6), M + 95, y + 26);

  drawFooter(doc, 1, TOTAL_PAGES, userName);

  // =========================================================================
  // PAGE 2 — TOP 5 MATCHED TRACKS & #1 VS #2 COMPARISON
  // =========================================================================
  doc.addPage();
  drawPageHeaderStrip(doc, "Page 2 · Career Match Ranking", "Top 5 Matched Tracks & Decision Matrix");

  y = 28;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Your Top 5 Ranked Tracks (${cityMeta.shortLabel} Calibration)`, M, y);
  y += 5;

  // Table Header
  doc.setFillColor(15, 23, 42);
  doc.rect(M, y, CW, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(255, 255, 255);
  doc.text("RANK", M + 3, y + 6);
  doc.text("SKILL TRACK", M + 15, y + 6);
  doc.text("MATCH", M + 72, y + 6);
  doc.text("CODING", M + 89, y + 6);
  doc.text("RAMP", M + 115, y + 6);
  doc.text("FRESHER PAY", M + 130, y + 6);
  doc.text("AI SAFE", M + 171, y + 6, { align: "right" });
  y += 9;

  topMatches.slice(0, 5).forEach((m, idx) => {
    const rMult = m.track.cityMultipliers[cityTierKey] ?? 1;
    const fLow = (m.track.salaryLpa.fresher[0] * rMult).toFixed(1);
    const fHigh = (m.track.salaryLpa.fresher[1] * rMult).toFixed(1);
    if (idx % 2 === 0) doc.setFillColor(255, 255, 255);
    else doc.setFillColor(248, 247, 243);
    doc.setDrawColor(226, 232, 240);
    doc.rect(M, y, CW, 12, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(idx === 0 ? 20 : 194, idx === 0 ? 70 : 65, idx === 0 ? 200 : 12);
    doc.text(`#${idx + 1}`, M + 3, y + 7.5);

    doc.setTextColor(15, 23, 42);
    doc.text(pdfClean(m.track.shortTitle).slice(0, 26), M + 15, y + 7.5);

    doc.setTextColor(20, 70, 200);
    doc.text(`${m.matchPercentage}%`, M + 72, y + 7.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const codeShort = m.track.codingLevel === "no-code" ? "Zero/No Code" : m.track.codingLevel === "low-code" ? "Low Code" : "Core Coding";
    doc.text(codeShort, M + 89, y + 7.5);
    doc.text(`${m.track.timeToFirstJobMonths[0]}-${m.track.timeToFirstJobMonths[1]}m`, M + 115, y + 7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`Rs.${fLow}-${fHigh}L`, M + 130, y + 7.5);
    doc.setTextColor(5, 150, 105);
    doc.text(`${m.track.aiSafetyScore}%`, M + 171, y + 7.5, { align: "right" });
    y += 12;
  });

  y += 10;

  // Built-in #1 vs #2 Comparison Card
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Head-to-Head Verdict: #1 ${rank1Match.track.shortTitle} vs. #2 ${rank2Match.track.shortTitle}`, M, y);
  y += 5;

  const colW = (CW - 6) / 2;
  const sideConfigs: Array<{
    match: SkillTrackMatch;
    title: string;
    accent: [number, number, number];
    bg: [number, number, number];
  }> = [
    { match: rank1Match, title: "#1 BEST FIT", accent: [20, 70, 200], bg: [239, 246, 255] },
    { match: rank2Match, title: "#2 RUNNER-UP", accent: [234, 88, 12], bg: [255, 244, 237] },
  ];
  sideConfigs.forEach((side, idx) => {
    const sx = M + idx * (colW + 6);
    doc.setFillColor(side.bg[0], side.bg[1], side.bg[2]);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(sx, y, colW, 68, 3, 3, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(side.accent[0], side.accent[1], side.accent[2]);
    doc.text(`${side.title} · ${side.match.matchPercentage}% FIT`, sx + 5, y + 8);
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(side.match.track.shortTitle, sx + 5, y + 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(`Coding: ${side.match.track.codingLabel}`, sx + 5, y + 23);
    doc.text(`Fresher Pay: Rs.${side.match.track.salaryLpa.fresher[0]}-${side.match.track.salaryLpa.fresher[1]} LPA`, sx + 5, y + 29);
    doc.text(`5-Yr Peak: Rs.${side.match.track.salaryLpa.fiveYear[0]}-${side.match.track.salaryLpa.fiveYear[1]} LPA`, sx + 5, y + 35);
    doc.text(`AI Resilience: ${side.match.track.aiSafetyScore}% Safe`, sx + 5, y + 41);
    const tLines = doc.splitTextToSize(`Core Stack: ${side.match.track.coreTools.slice(0, 5).join(", ")}`, colW - 10);
    doc.text(tLines.slice(0, 2), sx + 5, y + 48);
  });

  y += 76;

  // Bottom 2 Callout Boxes: Hidden Gem + Current Degree AI-Disruption Warning
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(M, y, colW, 56, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(5, 150, 105);
  doc.text(`HIDDEN GEM OPPORTUNITY · ${hiddenGem.matchPercentage}% FIT`, M + 5, y + 8);
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(hiddenGem.track.shortTitle, M + 5, y + 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  const gemDesc = doc.splitTextToSize(hiddenGem.track.tagline, colW - 10);
  doc.text(gemDesc.slice(0, 3), M + 5, y + 23);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(5, 150, 105);
  doc.text(`Fresher: Rs.${hiddenGem.track.salaryLpa.fresher[0]}-${hiddenGem.track.salaryLpa.fresher[1]}L | AI-Safe: ${hiddenGem.track.aiSafetyScore}%`, M + 5, y + 48);

  const wx = M + colW + 6;
  doc.setFillColor(255, 241, 242);
  doc.setDrawColor(253, 164, 175);
  doc.roundedRect(wx, y, colW, 56, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(225, 29, 72);
  doc.text("DEGREE & BASELINE AUTOMATION ALERT", wx + 5, y + 8);
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`${personalAiRisk}% Baseline Exposure Risk`, wx + 5, y + 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  const warnText = doc.splitTextToSize(
    `Relying solely on textbook degree knowledge without ${track.coreTools.slice(0, 3).join("/")} tools exposes entry roles to AI automation. Closing top 2 Spider Graph gaps sharply cuts risk.`,
    colW - 10
  );
  doc.text(warnText.slice(0, 4), wx + 5, y + 23);

  drawFooter(doc, 2, TOTAL_PAGES, userName);

  // =========================================================================
  // PAGE 3 — PERSONALIZED 6-MONTH ROADMAP FOR #1 TRACK
  // =========================================================================
  doc.addPage();
  drawPageHeaderStrip(doc, "Page 3 · Month-by-Month Execution Plan", `6-Month Skill Roadmap: ${track.shortTitle}`);

  y = 28;

  // Highlighted Box: Exact Top 2 Skill Gaps to Close First
  const top2Gaps =
    rank1Match.topSkillGaps && rank1Match.topSkillGaps.length > 0
      ? rank1Match.topSkillGaps.slice(0, 2)
      : AXIS_META.slice(0, 2).map((ax) => ({
          axis: ax.key,
          label: ax.label,
          userScore: userVector[ax.key],
          targetScore: track.vector[ax.key],
          delta: track.vector[ax.key] - userVector[ax.key],
        }));

  doc.setFillColor(255, 241, 242);
  doc.setDrawColor(253, 164, 175);
  doc.roundedRect(M, y, CW, 36, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(225, 29, 72);
  doc.text("EXACT TOP 2 SPIDER GRAPH GAPS TO CLOSE FIRST", M + 5, y + 7.5);

  let gy = y + 14;
  for (const g of top2Gaps) {
    const axMeta = AXIS_META.find((a) => a.key === g.axis);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const gapLabel = g.delta > 0 ? `-${g.delta} pts behind target` : "Ready to showcase";
    doc.text(`${g.label} (You: ${g.userScore} vs Needed: ${g.targetScore} · ${gapLabel})`, M + 5, gy);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    const fixLine = doc.splitTextToSize(axMeta?.fixHint || "Complete hands-on lab checklists below.", CW - 12);
    doc.text(fixLine[0] ?? "", M + 5, gy + 4.3);
    gy += 11;
  }

  y = 70;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Weekly Commitment: ${hoursPerDay * 7} hrs/wk · Free/Low-Cost Starter Execution Checklist`, M, y);
  y += 5;

  for (const step of track.sixMonthRoadmap.slice(0, 6)) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(M, y, CW, 31, 2.5, 2.5, "FD");

    // Month pill
    doc.setFillColor(20, 70, 200);
    doc.roundedRect(M + 4, y + 4, 21, 7, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(`MONTH ${step.month}`, M + 14.5, y + 8.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(step.focus, M + 29, y + 8.8);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(194, 65, 12);
    doc.text(`Core Tools: ${step.tools.join(", ")}`, M + 4, y + 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const mLines = doc.splitTextToSize(`Milestone: ${step.milestone}`, CW - 10);
    doc.text(mLines[0] ?? "", M + 4, y + 21.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(5, 150, 105);
    const pLines = doc.splitTextToSize(`Build Deliverable: ${step.projectIdea}`, CW - 10);
    doc.text(pLines[0] ?? "", M + 4, y + 27);

    y += 33.5;
  }

  drawFooter(doc, 3, TOTAL_PAGES, userName);

  // =========================================================================
  // PAGE 4 — CITY SALARY PROJECTION & 3 PORTFOLIO PROJECT BLUEPRINTS
  // =========================================================================
  doc.addPage();
  drawPageHeaderStrip(
    doc,
    "Page 4 · Compensation & Portfolio Proof",
    `${cityMeta.shortLabel} Salary Growth & 3 Recruiter-Ready Projects`
  );

  y = 28;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(M, y, CW, 64, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`0-Yr -> 2-Yr -> 5-Yr Compensation Trajectory (${cityMeta.label})`, M + 6, y + 9);

  const s0Low = Number((track.salaryLpa.fresher[0] * cityMult).toFixed(1));
  const s0High = Number((track.salaryLpa.fresher[1] * cityMult).toFixed(1));
  const s2Low = Number((track.salaryLpa.twoYear[0] * cityMult).toFixed(1));
  const s2High = Number((track.salaryLpa.twoYear[1] * cityMult).toFixed(1));
  const s5Low = Number((track.salaryLpa.fiveYear[0] * cityMult).toFixed(1));
  const s5High = Number((track.salaryLpa.fiveYear[1] * cityMult).toFixed(1));

  const maxScale = Math.max(s5High, 32);
  const salaryRows: Array<{
    label: string;
    band: string;
    val: number;
    color: [number, number, number];
  }> = [
    { label: "Year 0-1 (Fresher Entry)", band: `Rs.${s0Low}-${s0High} LPA`, val: (s0Low + s0High) / 2, color: [20, 70, 200] },
    { label: "Year 2-3 (Proven Practitioner)", band: `Rs.${s2Low}-${s2High} LPA`, val: (s2Low + s2High) / 2, color: [15, 23, 42] },
    { label: "Year 5 (Senior Specialist)", band: `Rs.${s5Low}-${s5High} LPA`, val: (s5Low + s5High) / 2, color: [234, 88, 12] },
  ];

  let sy = y + 18;
  for (const row of salaryRows) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(row.label, M + 6, sy);
    doc.setTextColor(15, 23, 42);
    doc.text(row.band, M + CW - 6, sy, { align: "right" });

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(M + 6, sy + 2.5, CW - 12, 4.5, 1.5, 1.5, "F");
    doc.setFillColor(row.color[0], row.color[1], row.color[2]);
    doc.roundedRect(M + 6, sy + 2.5, Math.max(10, (row.val / maxScale) * (CW - 12)), 4.5, 1.5, 1.5, "F");
    sy += 14;
  }

  y = 100;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`3 Deployed Portfolio Projects That Beat 90% of College Resumes`, M, y);
  y += 5;

  // Guarantee 3 recruiter-ready Portfolio Blueprints (fallback to Month 4 & Month 6 capstones cleanly)
  const fallbackProjects = [2, 4, 5].map((idx) => {
    const rm = track.sixMonthRoadmap[idx] ?? track.sixMonthRoadmap[track.sixMonthRoadmap.length - 1];
    return {
      title: rm?.projectIdea || `${track.shortTitle} Production Capstone`,
      impact: rm?.milestone || `Demonstrates end-to-end ${track.shortTitle} workflow execution.`,
      stack: rm?.tools || track.coreTools.slice(0, 3),
      architectureSteps: [],
      resumeBullets: [`Built & presented ${rm?.projectIdea || track.shortTitle} (${rm?.tools.slice(0, 3).join(", ")}) solving verified business metrics.`],
    };
  });
  const projects3 = [...track.portfolioProjects];
  for (const fp of fallbackProjects) {
    if (projects3.length >= 3) break;
    if (!projects3.some((p) => p.title.toLowerCase() === fp.title.toLowerCase())) {
      projects3.push(fp);
    }
  }

  for (const [idx, proj] of projects3.slice(0, 3).entries()) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(M, y, CW, 54, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(194, 65, 12);
    doc.text(pdfClean(`PROJECT 0${idx + 1} · STACK: ${proj.stack.join(" · ")}`), M + 5, y + 7.5);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfClean(proj.title), M + 5, y + 14.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    const impLines = doc.splitTextToSize(pdfClean(`Problem & Impact: ${proj.impact}`), CW - 10);
    doc.text(impLines.slice(0, 2), M + 5, y + 21);

    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(M + 5, y + 32, CW - 10, 17, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(5, 150, 105);
    doc.text("COPY-PASTE RESUME IMPACT BULLET:", M + 8, y + 37.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const bLines = doc.splitTextToSize(pdfClean(`"${proj.resumeBullets[0] || proj.impact}"`), CW - 16);
    doc.text(bLines.slice(0, 2), M + 8, y + 43);

    y += 58;
  }

  drawFooter(doc, 4, TOTAL_PAGES, userName);

  // =========================================================================
  // PAGE 5 — HIRING REALITY CHECK, MISTAKES & TOP 8 INTERVIEW QUESTIONS
  // =========================================================================
  doc.addPage();
  drawPageHeaderStrip(doc, "Page 5 · Interview & Reality Check", `Real Day-in-the-Life, Rejections & Top 8 Interview Questions`);

  y = 28;
  // Day in the life + Boring Reality
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(M, y, CW, 48, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(20, 70, 200);
  doc.text("REAL DAY-IN-THE-LIFE SNAPSHOT", M + 5, y + 7.5);

  let dy = y + 14;
  for (const s of track.dayInTheLife.schedule.slice(0, 4)) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(194, 65, 12);
    doc.text(s.time, M + 5, dy);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    const tLines = doc.splitTextToSize(s.task, CW - 30);
    doc.text(tLines[0] ?? "", M + 25, dy);
    dy += 5.8;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const bLines = doc.splitTextToSize(`Unfiltered Hard Part: ${track.dayInTheLife.boringPart}`, CW - 10);
  doc.text(bLines.slice(0, 2), M + 5, y + 39);

  y = 82;
  // Top 3 Reasons Freshers Get Rejected
  doc.setFillColor(255, 244, 237);
  doc.setDrawColor(253, 186, 116);
  doc.roundedRect(M, y, CW, 34, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(194, 65, 12);
  doc.text("TOP 3 REASONS INDIAN FRESHERS GET REJECTED (AVOID THESE)", M + 5, y + 7.5);

  let ey = y + 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  const rawRejectionList = [
    ...track.entryBarriers,
    ...(track.dayInTheLife.rejectionReasons || []),
    "Listing passive certificate names without deployed GitHub repos or live dashboards.",
    "Failing practical scenario debugging, SQL joins, or metric verification checks.",
  ];
  const dedupedRejections = Array.from(new Set(rawRejectionList)).slice(0, 3);
  for (const [i, barrier] of dedupedRejections.entries()) {
    const wrapped = doc.splitTextToSize(pdfClean(`${i + 1}. ${barrier}`), CW - 10);
    doc.text(wrapped[0] ?? "", M + 5, ey);
    ey += 6.2;
  }

  y = 122;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Top 8 Indian Technical Interview Questions (${track.shortTitle})`, M, y);
  y += 4.5;

  const trackQuestions = INTERVIEW_BANK.filter((q) => q.trackSlug === track.slug);
  const fallbackQuestions = INTERVIEW_BANK.filter((q) => q.trackSlug !== track.slug);
  const combined8 = [...trackQuestions, ...fallbackQuestions].slice(0, 8);

  for (const [i, q] of combined8.entries()) {
    doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 247, i % 2 === 0 ? 255 : 243);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(M, y, CW, 17, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(20, 70, 200);
    const qLines = doc.splitTextToSize(pdfClean(`Q${i + 1}. ${q.question}`), CW - 10);
    doc.text(qLines[0] ?? "", M + 4, y + 6.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    const aLines = doc.splitTextToSize(pdfClean(`Tip (${q.keyTakeaway}): ${q.idealAnswerOutline}`), CW - 10);
    doc.text(aLines[0] ?? "", M + 4, y + 12.5);

    y += 18.8;
  }

  drawFooter(doc, 5, TOTAL_PAGES, userName);

  const safeSlug = track.slug.replace(/[^a-z0-9-]/gi, "-");
  const filename = `findmyskill-${safeSlug}-5page-blueprint.pdf`;
  return { doc, filename };
}

export async function downloadSkillBlueprintPdf(options: {
  track: SkillTrackProfile;
  userName?: string;
  city?: string;
  assessment?: AssessmentResult | null;
  hoursPerDay?: number;
}): Promise<{ filename: string; pageCount: number }> {
  const { doc, filename } = await generateFivePageBlueprintPdf(options);
  doc.save(filename);
  return { filename, pageCount: doc.getNumberOfPages() };
}
