/**
 * FindMySkill -> Google Sheets Live Lead Webhook (Google Apps Script)
 * Target Sheet ID: 1o6PdAXk7H2lF6FsvD68QMs1RI9Wm_vcqM_z1ZGCLlhA
 *
 * SETUP (60 Seconds):
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Replace Code.gs contents with this entire script and click Save.
 * 3. Click Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the generated `https://script.google.com/macros/s/.../exec` URL.
 * 5. Set NEXT_PUBLIC_LEAD_WEBHOOK_URL=<that URL> in `.env.local` and run `npm run build && firebase deploy --only hosting`.
 */

const SPREADSHEET_ID = "1o6PdAXk7H2lF6FsvD68QMs1RI9Wm_vcqM_z1ZGCLlhA";
const SHEET_NAME = "Leads";

const HEADERS = [
  "LeadID",
  "CreatedAt",
  "LastActiveAt",
  "PriorityScore",
  "LeadStatus",
  "FullName",
  "Phone",
  "CurrentStatus",
  "City",
  "Locality",
  "GuidanceMode",
  "Archetype",
  "SkillIQ",
  "Percentile",
  "Top3Skills",
  "MatchPct",
  "SkillGaps",
  "SandboxScore",
  "ResumeMatchScore",
  "AIRiskScore",
  "ToolsUsed",
  "ComparedPairs",
  "AIRiskChecked",
  "CodingComfort",
  "SourceTool",
  "UTM_Source",
  "UTM_Medium",
  "UTM_Campaign",
  "ConsentVersion",
  "ConsentTimestamp",
  "MarketingConsent",
  "CallOpenerScript",
];

function getOrInitSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

function buildCallScript(data) {
  const first = String(data.fullName || "there").split(" ")[0];
  const topSkill = (data.top3Skills && data.top3Skills[0]) || "your matched skill track";
  const match = data.matchPercent ? `${data.matchPercent}%` : "strong alignment";
  const arch = data.archetype || "Skill Explorer";
  return `Hi ${first}, you mapped your Skill DNA on FindMySkill — you scored ${match} for ${topSkill} as '${arch}' from ${data.currentStatus || "your background"}. I'm calling to review your top skill gaps and 6-month roadmap.`;
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || "{}";
    const data = JSON.parse(raw);
    const sheet = getOrInitSheet();

    // Multi-tool activity enrichment update
    if (data.event === "lead_enriched" && data.leadId) {
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
        const rowIndex = ids.indexOf(data.leadId);
        if (rowIndex !== -1) {
          const r = rowIndex + 2;
          sheet.getRange(r, 3).setValue(data.lastActiveAt || new Date().toISOString());
          if (data.sandboxScore !== undefined) sheet.getRange(r, 18).setValue(data.sandboxScore);
          if (data.resumeMatchScore !== undefined) sheet.getRange(r, 19).setValue(data.resumeMatchScore);
          if (data.aiRiskScore !== undefined) sheet.getRange(r, 20).setValue(data.aiRiskScore);
          const existingTools = String(sheet.getRange(r, 21).getValue() || "");
          if (data.toolId && !existingTools.includes(data.toolId)) {
            sheet.getRange(r, 21).setValue(existingTools ? `${existingTools} | ${data.toolId}` : data.toolId);
          }
          if (data.comparedPair) {
            const curPairs = String(sheet.getRange(r, 22).getValue() || "");
            if (!curPairs.includes(data.comparedPair)) {
              sheet.getRange(r, 22).setValue(curPairs ? `${curPairs} | ${data.comparedPair}` : data.comparedPair);
            }
          }
          return ContentService.createTextOutput(JSON.stringify({ ok: true, updated: data.leadId })).setMimeType(
            ContentService.MimeType.JSON
          );
        }
      }
    }

    const row = [
      data.id || "",
      data.createdAt || new Date().toISOString(),
      data.lastActiveAt || data.createdAt || new Date().toISOString(),
      data.priorityScore || 50,
      data.leadStatus || "New",
      data.fullName || "",
      data.phone ? `'${data.phone}` : "",
      data.currentStatus || "",
      data.city || "",
      data.locality || "",
      data.guidanceMode || "",
      data.archetype || "",
      data.skillIQScore || "",
      data.skillIQPercentile || "",
      (data.top3Skills || []).join(" | "),
      data.matchPercent || "",
      (data.skillGaps || []).join(" | "),
      data.sandboxScore ?? "",
      data.resumeMatchScore ?? "",
      data.aiRiskScore ?? "",
      (data.toolsUsed || [data.sourceTool || ""]).filter(Boolean).join(" | "),
      (data.comparedPairs || []).join(" | "),
      (data.aiRiskChecked || []).join(" | "),
      data.codingComfort || "",
      data.sourceTool || "",
      data.utmSource || "",
      data.utmMedium || "",
      data.utmCampaign || "",
      data.consentVersion || "",
      data.consentTimestamp || "",
      data.marketingConsent ? "Yes" : "No",
      buildCallScript(data),
    ];

    sheet.appendRow(row);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, inserted: data.id || true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(
      ContentService.MimeType.JSON
    );
  }
}
