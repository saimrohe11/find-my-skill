import { addDoc, collection, doc, getDocs, limit, orderBy, query, setDoc, updateDoc } from "firebase/firestore";
import { getFirebaseServices } from "./firebase";
import { broadcastLiveCrm } from "./crmBroadcast";
import { AXIS_META } from "@/data/skills";
import { AxisVector, CrmActivityEvent, FmsAccessPass, LeadSubmissionPayload } from "@/types/skill";
import { loadSkillSignals } from "./sessionStore";

/** Recursively removes undefined keys/elements because Firebase Firestore rejects undefined values. */
function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.filter((v) => v !== undefined).map((v) => stripUndefined(v)) as unknown as T;
  }
  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return input;
}

/** Bounds Firestore SDK network retries so slow/adblocked connections never stall UI confirmation. */
async function awaitWithTimeout<T>(promise: Promise<T>, ms = 3500): Promise<{ ok: boolean; value?: T }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const guarded = promise.then(
    (value) => ({ ok: true as const, value }),
    () => ({ ok: false as const })
  );
  try {
    return await Promise.race([
      guarded,
      new Promise<{ ok: false }>((resolve) => {
        timer = setTimeout(() => resolve({ ok: false }), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const LOCAL_LEADS_KEY = "fms_leads_v1";
const ACCESS_PASS_KEY = "fms_access_pass_v1";
const LOCAL_UNLOCK_KEY = "fms_unlocked_profile_v1";
const LOCAL_PEER_KEY = "fms_peer_checks_v1";

const BLOCKED_SPAM_PHONES = new Set([
  "9999999999",
  "9876543210",
  "9123456789",
  "9000000000",
  "8888888888",
  "8765432109",
  "7777777777",
  "7890123456",
  "6789012345",
  "6666666666",
  "9898989898",
  "9191919191",
  "8989898989",
  "7878787878",
]);

const JUNK_NAMES = new Set([
  "asdf",
  "test",
  "testing",
  "qwerty",
  "demo",
  "user",
  "name",
  "abc",
  "xyz",
  "fake",
  "admin",
  "null",
  "none",
  "na",
  "sample",
]);

export function validateIndianName(rawName: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = rawName.trim().replace(/\s+/g, " ");
  if (cleaned.length < 2) {
    return { valid: false, cleaned, error: "Please enter your full name (minimum 2 characters)." };
  }
  if (!/^[a-zA-Z\s.'-]+$/.test(cleaned)) {
    return { valid: false, cleaned, error: "Please use letters only for your full name." };
  }
  const lettersOnly = cleaned.replace(/[^a-zA-Z]/g, "").toLowerCase();
  if (lettersOnly.length < 2 || new Set(lettersOnly).size < 2) {
    return { valid: false, cleaned, error: "Please enter your real name to personalize your report." };
  }
  if (/(.)\1{2,}/.test(lettersOnly) || JUNK_NAMES.has(lettersOnly)) {
    return { valid: false, cleaned, error: "Please enter a valid full name." };
  }
  return { valid: true, cleaned };
}

export function validateIndianPhone(rawPhone: string): { valid: boolean; cleaned: string; error?: string } {
  const digits = rawPhone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      valid: false,
      cleaned: digits,
      error: "Please enter a valid 10-digit Indian mobile number to unlock your report.",
    };
  }
  if (/^(\d)\1{9}$/.test(digits) || /^(\d\d)\1{4}$/.test(digits) || BLOCKED_SPAM_PHONES.has(digits)) {
    return {
      valid: false,
      cleaned: digits,
      error: "Please enter a valid 10-digit Indian mobile number to unlock your report.",
    };
  }
  const asc = "01234567890123456789";
  const desc = "98765432109876543210";
  const head6 = digits.slice(0, 6);
  const tail6 = digits.slice(4, 10);
  if (asc.includes(head6) || desc.includes(head6) || asc.includes(tail6) || desc.includes(tail6)) {
    return {
      valid: false,
      cleaned: digits,
      error: "Please enter a valid 10-digit Indian mobile number to unlock your report.",
    };
  }
  return { valid: true, cleaned: digits };
}

export function getStoredUtms(): { utmSource?: string; utmMedium?: string; utmCampaign?: string } {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const saved = sessionStorage.getItem("fms_utms_v1");
    const parsed = saved ? JSON.parse(saved) : {};
    const merged = {
      utmSource: params.get("utm_source") || parsed.utmSource || undefined,
      utmMedium: params.get("utm_medium") || parsed.utmMedium || undefined,
      utmCampaign: params.get("utm_campaign") || parsed.utmCampaign || undefined,
    };
    sessionStorage.setItem("fms_utms_v1", JSON.stringify(merged));
    return merged;
  } catch {
    return {};
  }
}

export function computeLeadPriorityScore(lead: Partial<LeadSubmissionPayload>): number {
  let score = 42;
  const city = (lead.city || "").toLowerCase();
  if (["mumbai", "kalyan", "dombivli", "thane", "navi mumbai"].some((c) => city.includes(c))) {
    score += 20;
  } else if (["pune", "bangalore", "bengaluru", "delhi ncr"].some((c) => city.includes(c))) {
    score += 11;
  }
  if (lead.guidanceMode === "In-Person Counseling Nearby") score += 9;
  if (lead.resumeIntelligence) score += 10;
  if ((lead.matchPercent ?? 0) >= 80) score += 5;
  if ((lead.skillIQScore ?? 0) >= 180) score += 5;
  if ((lead.sandboxScore ?? 0) >= 66) score += 4;
  if ((lead.toolsUsed?.length ?? 0) >= 3) score += 4;
  if ((lead.questionsAsked?.length ?? 0) >= 1) score += 3;
  if (lead.sourceTool === "book-audit" || lead.sourceTool === "roadmap-unlock") score += 5;
  // Expansion behavioral intent & urgency boosts
  if (lead.voiceInterviewScore !== undefined) {
    score += lead.voiceInterviewScore < 60 ? 15 : 6;
  }
  if (lead.parentReportGenerated) score += 20;
  if (lead.brutalRoastRun) {
    score += (lead.atsSurvivalVerdict || "").includes("AUTO-REJECTED") ? 12 : 5;
  }
  if (lead.profileVisibilityScore !== undefined && (lead.profileVisibilityScore < 65 || lead.copiedRepoFlag)) {
    score += 8;
  }
  if (lead.badgeId) score += 5;
  return Math.min(100, score);
}

export function generateCounselorScript(lead: LeadSubmissionPayload): string {
  const first = lead.fullName?.split(" ")[0] || "there";
  const topSkill = lead.top3Skills?.[0] || "your matched skill track";
  const match = lead.matchPercent ? `${lead.matchPercent}%` : "strong alignment";
  const arch = lead.archetype || "Skill Explorer";
  const iq = lead.skillIQPercentile ? ` (Top ${100 - lead.skillIQPercentile + 1}% Skill IQ)` : "";
  const sandbox = lead.sandboxScore !== undefined ? ` with ${lead.sandboxScore}% Sandbox Aptitude` : "";
  const langLabel =
    lead.parentReportLanguage === "mr"
      ? "Marathi"
      : lead.parentReportLanguage === "hi"
        ? "Hindi"
        : "English";

  const extraSignals: string[] = [];
  if (lead.parentReportGenerated) {
    extraSignals.push(`I also noticed you generated the ${langLabel} Parent Clarity Report so we can clarify ROI cleanly with your family`);
  }
  if (lead.voiceInterviewScore !== undefined) {
    extraSignals.push(
      `on your ${lead.interviewTrack || topSkill} live AI interview${
        lead.interviewStyle ? ` (${lead.interviewStyle})` : ""
      } you scored ${lead.voiceInterviewScore}/100${
        lead.weakestAnswer
          ? ` — especially needing polish around "${lead.weakestAnswer.slice(0, 56)}"`
          : lead.weakestQuestion
            ? ` (especially needing polish on ${lead.weakestQuestion.slice(0, 48)})`
            : ""
      }`
    );
  }
  if (lead.brutalRoastRun && lead.topRejectionReason) {
    extraSignals.push(`our 6-sec Recruiter Scanner flagged "${lead.topRejectionReason.slice(0, 56)}"`);
  }
  if (lead.githubUsername && lead.profileVisibilityScore !== undefined) {
    extraSignals.push(
      `your GitHub/LinkedIn grade is ${lead.profileVisibilityScore}/100${lead.copiedRepoFlag ? " due to forked/unoriginal repos" : ""}`
    );
  }
  if (lead.badgeId) {
    extraSignals.push(`you earned Verified Badge ${lead.badgeId}`);
  }

  const resumeCtx = lead.resumeIntelligence?.detectedSkills?.length
    ? ` Seeing ${lead.resumeIntelligence.detectedSkills.slice(0, 3).join(", ")} on your resume gives you a fast head start.`
    : "";
  const signalText = extraSignals.length > 0 ? ` Specifically, ${extraSignals.join(" and ")}.` : "";
  const questionCtx = lead.questionsAsked?.[0]
    ? ` Regarding your question ("${lead.questionsAsked[0].slice(0, 52)}"), I have your actionable Kalyan/Mumbai roadmap ready.`
    : ` Let's walk through fixing your exact top gaps and placement timeline in 10 minutes.`;

  let topAxis = "Analytical & Practical";
  if (lead.spiderScores) {
    const sorted = Object.entries(lead.spiderScores).sort((a, b) => b[1] - a[1]);
    const meta = AXIS_META.find((m) => m.key === sorted[0]?.[0]);
    if (meta) topAxis = meta.label;
  }

  return `Hi ${first}, you mapped your Skill DNA on Find My Skills (${topSkill}, ${match} as '${arch}'${iq}${sandbox}) with strong ${topAxis} indicators from ${lead.currentStatus}.${resumeCtx}${signalText}${questionCtx}`;
}

export function saveAccessPass(lead: LeadSubmissionPayload): FmsAccessPass {
  const pass: FmsAccessPass = {
    unlocked: true,
    leadId: lead.id || `fms-lead-${Date.now().toString(36)}`,
    fullName: lead.fullName,
    phone: lead.phone,
    currentStatus: lead.currentStatus,
    city: lead.city,
    locality: lead.locality,
    guidanceMode: lead.guidanceMode,
    unlockedAt: lead.createdAt || new Date().toISOString(),
    sourceTool: lead.sourceTool,
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(ACCESS_PASS_KEY, JSON.stringify(pass));
      localStorage.setItem(
        LOCAL_UNLOCK_KEY,
        JSON.stringify({
          unlockedAt: pass.unlockedAt,
          fullName: pass.fullName,
          phone: pass.phone,
          city: pass.city,
        })
      );
    } catch {
      // ignore
    }
  }
  return pass;
}

export function loadAccessPass(): FmsAccessPass | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ACCESS_PASS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FmsAccessPass;
    return parsed?.unlocked ? parsed : null;
  } catch {
    return null;
  }
}

export function clearAccessPass(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ACCESS_PASS_KEY);
    localStorage.removeItem(LOCAL_UNLOCK_KEY);
  } catch {
    // ignore
  }
}

export function isReportUnlocked(): boolean {
  return Boolean(loadAccessPass());
}

export async function submitLead(
  payload: Omit<LeadSubmissionPayload, "id" | "createdAt" | "priorityScore" | "leadStatus">
): Promise<{ ok: boolean; lead: LeadSubmissionPayload; pass: FmsAccessPass; deliveryChannels: string[] }> {
  const createdAt = new Date().toISOString();
  const signals = loadSkillSignals();

  const mergedPayload: Omit<LeadSubmissionPayload, "id" | "createdAt" | "priorityScore" | "leadStatus"> = {
    ...payload,
    sandboxScore: payload.sandboxScore ?? signals.sandboxScore,
    resumeMatchScore: payload.resumeMatchScore ?? signals.resumeMatchScore,
    aiRiskScore: payload.aiRiskScore ?? signals.aiRiskScore,
  };

  const leadId = `fms-lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const priorityScore = computeLeadPriorityScore(mergedPayload);
  const fullRecord: LeadSubmissionPayload = {
    ...mergedPayload,
    id: leadId,
    priorityScore,
    leadStatus: "New",
    toolsUsed: Array.from(new Set([payload.sourceTool, ...(payload.toolsUsed || [])])),
    lastActiveAt: createdAt,
    createdAt,
  };

  const deliveryChannels: string[] = [];
  const pass = saveAccessPass(fullRecord);

  if (typeof window !== "undefined") {
    try {
      const existingRaw = localStorage.getItem(LOCAL_LEADS_KEY);
      const existing: LeadSubmissionPayload[] = existingRaw ? JSON.parse(existingRaw) : [];
      localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify([fullRecord, ...existing].slice(0, 200)));
      deliveryChannels.push("local-session");
    } catch {
      // ignore storage quota
    }
    const bandTag = (fullRecord.priorityScore ?? 50) >= 80 ? "HOT" : "WARM";
    broadcastLiveCrm({
      kind: "lead_created",
      lead: fullRecord,
      summary: `⚡ Live Lead Captured: ${fullRecord.fullName} · ${fullRecord.top3Skills?.[0] || fullRecord.sourceTool} · ${fullRecord.priorityScore}/100 ${bandTag}`,
    });
  }

  const fb = getFirebaseServices();
  if (fb) {
    const res = await awaitWithTimeout(setDoc(doc(fb.db, "leads", leadId), stripUndefined(fullRecord)));
    if (res.ok) deliveryChannels.push("firestore");
  }

  const webhookUrl = process.env.NEXT_PUBLIC_LEAD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fullRecord),
      });
      deliveryChannels.push("webhook");
    } catch {
      // fallback preserved
    }
  }

  return { ok: true, lead: fullRecord, pass, deliveryChannels };
}

export interface LeadEnrichmentPatch {
  toolId: string;
  sandboxScores?: Record<string, number>;
  resumeMatchScore?: number;
  comparedPair?: string;
  aiRiskTarget?: string;
  aiRiskScore?: number;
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
}

export async function enrichLeadActivity(leadId: string, patch: LeadEnrichmentPatch): Promise<void> {
  if (!leadId) return;
  const now = new Date().toISOString();
  let updatedRecord: LeadSubmissionPayload | null = null;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_LEADS_KEY);
      if (raw) {
        const list: LeadSubmissionPayload[] = JSON.parse(raw);
        const nextList = list.map((item) => {
          if (item.id !== leadId) return item;
          const toolsUsed = Array.from(new Set([...(item.toolsUsed || [item.sourceTool]), patch.toolId]));
          const sandboxScores = patch.sandboxScores
            ? { ...(item.sandboxScores || {}), ...patch.sandboxScores }
            : item.sandboxScores;
          const latestSandboxVal = patch.sandboxScores ? Object.values(patch.sandboxScores)[0] : item.sandboxScore;
          const comparedPairs = patch.comparedPair
            ? Array.from(new Set([...(item.comparedPairs || []), patch.comparedPair]))
            : item.comparedPairs;
          const aiRiskChecked = patch.aiRiskTarget
            ? Array.from(new Set([...(item.aiRiskChecked || []), patch.aiRiskTarget]))
            : item.aiRiskChecked;

          const candidate: LeadSubmissionPayload = {
            ...item,
            toolsUsed,
            sandboxScores,
            sandboxScore: latestSandboxVal ?? item.sandboxScore,
            resumeMatchScore: patch.resumeMatchScore ?? item.resumeMatchScore,
            comparedPairs,
            aiRiskChecked,
            aiRiskScore: patch.aiRiskScore ?? item.aiRiskScore,
            voiceInterviewScore: patch.voiceInterviewScore ?? item.voiceInterviewScore,
            voiceSubScores: patch.voiceSubScores ?? item.voiceSubScores,
            fillerCount: patch.fillerCount ?? item.fillerCount,
            interviewTrack: patch.interviewTrack ?? item.interviewTrack,
            interviewStyle: patch.interviewStyle ?? item.interviewStyle,
            weakestQuestion: patch.weakestQuestion ?? item.weakestQuestion,
            weakestAnswer: patch.weakestAnswer ?? item.weakestAnswer,
            conversationTranscript: patch.conversationTranscript ?? item.conversationTranscript,
            parentReportGenerated: patch.parentReportGenerated ?? item.parentReportGenerated,
            parentReportLanguage: patch.parentReportLanguage ?? item.parentReportLanguage,
            brutalRoastRun: patch.brutalRoastRun ?? item.brutalRoastRun,
            atsSurvivalVerdict: patch.atsSurvivalVerdict ?? item.atsSurvivalVerdict,
            topRejectionReason: patch.topRejectionReason ?? item.topRejectionReason,
            githubUsername: patch.githubUsername ?? item.githubUsername,
            githubRepoCount: patch.githubRepoCount ?? item.githubRepoCount,
            profileVisibilityScore: patch.profileVisibilityScore ?? item.profileVisibilityScore,
            copiedRepoFlag: patch.copiedRepoFlag ?? item.copiedRepoFlag,
            profileTargetTrack: patch.profileTargetTrack ?? item.profileTargetTrack,
            badgeId: patch.badgeId ?? item.badgeId,
            badgeUrl: patch.badgeUrl ?? item.badgeUrl,
            linkedInAddClicked: patch.linkedInAddClicked ?? item.linkedInAddClicked,
            lastActiveAt: now,
          };
          candidate.priorityScore = Math.max(candidate.priorityScore ?? 50, computeLeadPriorityScore(candidate));
          updatedRecord = candidate;
          return candidate;
        });
        localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify(nextList));
      }
    } catch {
      // ignore
    }
  }

  if (updatedRecord) {
    const r = updatedRecord as LeadSubmissionPayload;
    broadcastLiveCrm({
      kind: "lead_enriched",
      lead: r,
      summary: `⚡ Live Tool Signal: ${r.fullName} · ${patch.toolId} (${r.priorityScore ?? 60}/100)`,
    });
  }

  const fb = getFirebaseServices();
  if (fb && updatedRecord) {
    const rec = updatedRecord as LeadSubmissionPayload;
    await awaitWithTimeout(
      updateDoc(
        doc(fb.db, "leads", leadId),
        stripUndefined({
          toolsUsed: rec.toolsUsed ?? [],
          sandboxScores: rec.sandboxScores ?? {},
          sandboxScore: rec.sandboxScore ?? null,
          resumeMatchScore: rec.resumeMatchScore ?? null,
          comparedPairs: rec.comparedPairs ?? [],
          aiRiskChecked: rec.aiRiskChecked ?? [],
          aiRiskScore: rec.aiRiskScore ?? null,
          voiceInterviewScore: rec.voiceInterviewScore,
          voiceSubScores: rec.voiceSubScores,
          fillerCount: rec.fillerCount,
          interviewTrack: rec.interviewTrack,
          interviewStyle: rec.interviewStyle,
          weakestQuestion: rec.weakestQuestion,
          weakestAnswer: rec.weakestAnswer,
          conversationTranscript: rec.conversationTranscript,
          parentReportGenerated: rec.parentReportGenerated,
          parentReportLanguage: rec.parentReportLanguage,
          brutalRoastRun: rec.brutalRoastRun,
          atsSurvivalVerdict: rec.atsSurvivalVerdict,
          topRejectionReason: rec.topRejectionReason,
          githubUsername: rec.githubUsername,
          githubRepoCount: rec.githubRepoCount,
          profileVisibilityScore: rec.profileVisibilityScore,
          copiedRepoFlag: rec.copiedRepoFlag,
          profileTargetTrack: rec.profileTargetTrack,
          badgeId: rec.badgeId,
          badgeUrl: rec.badgeUrl,
          linkedInAddClicked: rec.linkedInAddClicked,
          priorityScore: rec.priorityScore,
          lastActiveAt: now,
        })
      )
    );
  }

  const webhookUrl = process.env.NEXT_PUBLIC_LEAD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "lead_enriched",
          leadId,
          toolId: patch.toolId,
          sandboxScores: patch.sandboxScores,
          resumeMatchScore: patch.resumeMatchScore,
          comparedPair: patch.comparedPair,
          aiRiskTarget: patch.aiRiskTarget,
          aiRiskScore: patch.aiRiskScore,
          lastActiveAt: now,
        }),
      });
    } catch {
      // ignore
    }
  }
}

export async function fetchAllEventsForAdmin(): Promise<Array<CrmActivityEvent & { leadId?: string | null; visitorId?: string }>> {
  const fb = getFirebaseServices();
  let remoteEvents: Array<CrmActivityEvent & { leadId?: string | null; visitorId?: string }> = [];

  if (fb && fb.auth.currentUser) {
    try {
      const q = query(collection(fb.db, "events"), orderBy("timestamp", "desc"), limit(300));
      const snap = await getDocs(q);
      remoteEvents = snap.docs.map((d) => ({
        ...(d.data() as CrmActivityEvent & { leadId?: string | null; visitorId?: string }),
        id: d.id,
      }));
    } catch {
      remoteEvents = [];
    }
  }

  let localEvents: Array<CrmActivityEvent & { leadId?: string | null; visitorId?: string }> = [];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("fms_crm_events_v1");
      localEvents = raw ? JSON.parse(raw) : [];
    } catch {
      localEvents = [];
    }
  }

  const merged = [...remoteEvents];
  const seen = new Set(remoteEvents.map((e) => `${e.eventType}-${e.timestamp}-${e.label}`));
  for (const ev of localEvents) {
    const key = `${ev.eventType}-${ev.timestamp}-${ev.label}`;
    if (!seen.has(key)) merged.push(ev);
  }
  return merged.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function fetchAllLeadsForAdmin(): Promise<LeadSubmissionPayload[]> {
  const fb = getFirebaseServices();
  let remoteLeads: LeadSubmissionPayload[] = [];
  let remoteEvents: Array<CrmActivityEvent & { leadId?: string | null }> = [];

  if (fb && fb.auth.currentUser) {
    try {
      const [leadSnap, eventSnap] = await Promise.all([
        getDocs(query(collection(fb.db, "leads"), orderBy("createdAt", "desc"))),
        getDocs(query(collection(fb.db, "events"), orderBy("timestamp", "desc"), limit(300))),
      ]);
      remoteLeads = leadSnap.docs.map((d) => ({ ...(d.data() as LeadSubmissionPayload), id: d.id }));
      remoteEvents = eventSnap.docs.map((d) => ({
        ...(d.data() as CrmActivityEvent & { leadId?: string | null }),
        id: d.id,
      }));
    } catch {
      remoteLeads = [];
    }
  }

  let localLeads: LeadSubmissionPayload[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_LEADS_KEY);
      const parsed: LeadSubmissionPayload[] = raw ? JSON.parse(raw) : [];
      localLeads = parsed.filter((l) => !l.isDemoSeed);
      if (localLeads.length !== parsed.length) {
        localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify(localLeads));
      }
    } catch {
      localLeads = [];
    }
  }

  const merged = [...remoteLeads.filter((l) => !l.isDemoSeed)];
  const seen = new Set(merged.map((l) => l.id || `${l.phone}-${l.createdAt}`));
  for (const item of localLeads) {
    const key = item.id || `${item.phone}-${item.createdAt}`;
    if (!seen.has(key)) merged.push(item);
  }

  // Group Firestore clickstream events by leadId so cross-device engagement appears accurately
  const eventsByLead = new Map<string, CrmActivityEvent[]>();
  for (const ev of remoteEvents) {
    if (!ev.leadId) continue;
    const arr = eventsByLead.get(ev.leadId) || [];
    arr.push(ev);
    eventsByLead.set(ev.leadId, arr);
  }

  const enriched = merged.map((lead) => {
    const extraEvents = (lead.id ? eventsByLead.get(lead.id) : undefined) || [];
    if (extraEvents.length === 0) return lead;
    const combinedTimeline = [...(lead.activityTimeline || [])];
    const timelineSeen = new Set(combinedTimeline.map((e) => `${e.eventType}-${e.timestamp}-${e.label}`));
    const extraTools = new Set(lead.toolsUsed || [lead.sourceTool]);
    const extraQuestions = new Set(lead.questionsAsked || []);
    for (const ev of extraEvents) {
      const k = `${ev.eventType}-${ev.timestamp}-${ev.label}`;
      if (!timelineSeen.has(k)) {
        combinedTimeline.push(ev);
        timelineSeen.add(k);
      }
      if (ev.meta?.toolId && typeof ev.meta.toolId === "string") {
        extraTools.add(ev.meta.toolId);
      }
      if (ev.eventType === "ask_fms_prompt" && ev.meta?.prompt) {
        extraQuestions.add(String(ev.meta.prompt));
      }
    }
    combinedTimeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return {
      ...lead,
      activityTimeline: combinedTimeline.slice(0, 80),
      toolsUsed: Array.from(extraTools),
      questionsAsked: Array.from(extraQuestions).slice(0, 20),
      totalClicks: Math.max(lead.totalClicks ?? 0, combinedTimeline.length),
      lastActiveAt: combinedTimeline[0]?.timestamp || lead.lastActiveAt,
    };
  });

  return enriched.sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));
}

export async function updateLeadStatusInStore(
  leadId: string,
  leadStatus: NonNullable<LeadSubmissionPayload["leadStatus"]>
): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_LEADS_KEY);
      if (raw) {
        const list: LeadSubmissionPayload[] = JSON.parse(raw);
        localStorage.setItem(
          LOCAL_LEADS_KEY,
          JSON.stringify(list.map((l) => (l.id === leadId ? { ...l, leadStatus } : l)))
        );
      }
    } catch {
      // ignore
    }
  }

  const fb = getFirebaseServices();
  if (fb && fb.auth.currentUser) {
    await awaitWithTimeout(updateDoc(doc(fb.db, "leads", leadId), { leadStatus }));
  }
}

export async function submitErasureRequest(phone: string, reason: string): Promise<boolean> {
  const { valid, cleaned } = validateIndianPhone(phone);
  if (!valid) return false;
  const payload = { phone: cleaned, reason: reason.slice(0, 300), requestedAt: new Date().toISOString() };

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_LEADS_KEY);
      if (raw) {
        const list: LeadSubmissionPayload[] = JSON.parse(raw);
        localStorage.setItem(
          LOCAL_LEADS_KEY,
          JSON.stringify(list.map((l) => (l.phone === cleaned ? { ...l, leadStatus: "Opted Out" as const } : l)))
        );
      }
    } catch {
      // ignore
    }
  }

  const fb = getFirebaseServices();
  if (fb) {
    try {
      await addDoc(collection(fb.db, "erasure_requests"), stripUndefined(payload));
    } catch {
      // fallback ok
    }
  }
  return true;
}

export async function savePeerCheckScore(sessionId: string, raterName: string, scores: AxisVector): Promise<void> {
  const entry = { sessionId, raterName: raterName.trim() || "Peer", scores, createdAt: new Date().toISOString() };
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_PEER_KEY);
      const map: Record<string, typeof entry[]> = raw ? JSON.parse(raw) : {};
      map[sessionId] = [...(map[sessionId] || []), entry];
      localStorage.setItem(LOCAL_PEER_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }
  const fb = getFirebaseServices();
  if (fb) {
    try {
      await addDoc(collection(fb.db, "peer_checks"), stripUndefined(entry));
    } catch {
      // ignore
    }
  }
}

export function getPeerCheckAverage(sessionId: string): { count: number; average: AxisVector | null } {
  if (typeof window === "undefined") return { count: 0, average: null };
  try {
    const raw = localStorage.getItem(LOCAL_PEER_KEY);
    if (!raw) return { count: 0, average: null };
    const map: Record<string, Array<{ scores: AxisVector }>> = JSON.parse(raw);
    const list = map[sessionId] || [];
    if (!list.length) return { count: 0, average: null };
    const avg: AxisVector = { analytical: 0, creative: 0, systems: 0, communication: 0, execution: 0, aiAdaptability: 0 };
    for (const item of list) {
      for (const k of Object.keys(avg) as Array<keyof AxisVector>) avg[k] += item.scores[k] ?? 50;
    }
    for (const k of Object.keys(avg) as Array<keyof AxisVector>) avg[k] = Math.round(avg[k] / list.length);
    return { count: list.length, average: avg };
  } catch {
    return { count: 0, average: null };
  }
}

export function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? "").replace(/\r?\n/g, " ");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportLeadsToCsv(leads: LeadSubmissionPayload[]): string {
  const headers = [
    "PriorityScore",
    "LeadStatus",
    "FullName",
    "Phone",
    "Email",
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
    "DetectedResumeSkills",
    "AIRiskScore",
    "TotalClicks",
    "ToolsUsed",
    "QuestionsAsked",
    "ComparedPairs",
    "AssignedCounselor",
    "NextFollowUpDate",
    "CodingComfort",
    "SourceTool",
    "ConsentVersion",
    "ConsentTimestamp",
    "MarketingConsent",
    "LastActiveAt",
    "CreatedAt",
    "VoiceScore",
    "ParentReportLang",
    "BrutalRoastVerdict",
    "GitHubScore",
    "VerifiedBadgeID",
    "CounselorOpenerScript",
  ];

  const rows = leads.map((lead) =>
    [
      lead.priorityScore ?? 50,
      lead.leadStatus ?? "New",
      lead.fullName,
      lead.phone,
      lead.email ?? "",
      lead.currentStatus,
      lead.city,
      lead.locality ?? "",
      lead.guidanceMode,
      lead.archetype ?? "",
      lead.skillIQScore ?? "",
      lead.skillIQPercentile ?? "",
      (lead.top3Skills || []).join(" | "),
      lead.matchPercent ?? "",
      (lead.skillGaps || []).join(" | "),
      lead.sandboxScore ?? "",
      lead.resumeMatchScore ?? "",
      (lead.resumeIntelligence?.detectedSkills || []).join(" | "),
      lead.aiRiskScore ?? "",
      lead.totalClicks ?? 0,
      (lead.toolsUsed || [lead.sourceTool]).join(" | "),
      (lead.questionsAsked || []).join(" | "),
      (lead.comparedPairs || []).join(" | "),
      lead.assignedCounselor ?? "",
      lead.nextFollowUpDate ?? "",
      lead.codingComfort ?? "",
      lead.sourceTool,
      lead.consentVersion,
      lead.consentTimestamp,
      lead.marketingConsent ? "Yes" : "No",
      lead.lastActiveAt ?? "",
      lead.createdAt ?? "",
      lead.voiceInterviewScore ?? "",
      lead.parentReportLanguage ?? "",
      lead.atsSurvivalVerdict ?? "",
      lead.profileVisibilityScore ?? "",
      lead.badgeId ?? "",
      generateCounselorScript(lead),
    ]
      .map(sanitizeCsvCell)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

export async function addCounselorNoteInStore(
  leadId: string,
  note: string,
  author = "Aksnova Senior Advisor"
): Promise<LeadSubmissionPayload | null> {
  const clean = note.trim();
  if (!clean) return null;
  const entry = {
    id: `note-${Date.now().toString(36)}`,
    author,
    note: clean,
    createdAt: new Date().toISOString(),
  };
  let updated: LeadSubmissionPayload | null = null;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_LEADS_KEY);
      if (raw) {
        const list: LeadSubmissionPayload[] = JSON.parse(raw);
        const nextList = list.map((l) => {
          if (l.id !== leadId) return l;
          updated = { ...l, counselorNotes: [entry, ...(l.counselorNotes || [])] };
          return updated;
        });
        localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify(nextList));
      }
    } catch {
      // ignore
    }
  }
  const fb = getFirebaseServices();
  if (fb && fb.auth.currentUser && updated) {
    try {
      await updateDoc(doc(fb.db, "leads", leadId), {
        counselorNotes: (updated as LeadSubmissionPayload).counselorNotes || [],
      });
    } catch {
      // ignore
    }
  }
  return updated;
}

export async function updateLeadAssignmentInStore(
  leadId: string,
  patch: { assignedCounselor?: string; nextFollowUpDate?: string }
): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_LEADS_KEY);
      if (raw) {
        const list: LeadSubmissionPayload[] = JSON.parse(raw);
        localStorage.setItem(
          LOCAL_LEADS_KEY,
          JSON.stringify(list.map((l) => (l.id === leadId ? { ...l, ...patch } : l)))
        );
      }
    } catch {
      // ignore
    }
  }
  const fb = getFirebaseServices();
  if (fb && fb.auth.currentUser) {
    try {
      await updateDoc(doc(fb.db, "leads", leadId), stripUndefined(patch));
    } catch {
      // ignore
    }
  }
}


export async function submitResumeLead(params: {
  fileName: string;
  candidateName?: string;
  email?: string;
  phone?: string;
  educationStatus: string;
  city: string;
  experienceLevel: string;
  projects: string[];
  detectedSkills: string[];
  missingSkills: string[];
  atsScore: number;
  summarySnippet: string;
  spiderScores: AxisVector;
  topMatches: Array<{ title: string; matchPercentage: number }>;
  sourceTool?: string;
}): Promise<LeadSubmissionPayload> {
  const createdAt = new Date().toISOString();
  const utms = getStoredUtms();
  const cleanName = params.candidateName?.trim() || "Resume Uploader";
  const phoneChk = params.phone ? validateIndianPhone(params.phone) : { valid: false, cleaned: "" };
  const leadId = `fms-resume-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  const record: LeadSubmissionPayload = {
    id: leadId,
    fullName: cleanName,
    phone: phoneChk.valid ? phoneChk.cleaned : "Awaiting Number",
    email: params.email,
    currentStatus: params.educationStatus,
    city: params.city,
    guidanceMode: "Online Video Call",
    sourceTool: params.sourceTool || "resume-upload-hero",
    spiderScores: params.spiderScores,
    top3Skills: params.topMatches.slice(0, 3).map((m) => m.title),
    matchPercent: params.topMatches[0]?.matchPercentage,
    skillGaps: params.missingSkills.slice(0, 2),
    resumeMatchScore: params.atsScore,
    toolsUsed: [params.sourceTool || "resume-upload-hero"],
    totalClicks: 1,
    resumeIntelligence: {
      fileName: params.fileName,
      extractedName: params.candidateName,
      extractedEmail: params.email,
      extractedPhone: phoneChk.valid ? phoneChk.cleaned : undefined,
      extractedDegree: params.educationStatus,
      extractedCity: params.city,
      experienceLevel: params.experienceLevel,
      projectsFound: params.projects,
      detectedSkills: params.detectedSkills,
      missingSkills: params.missingSkills,
      atsScore: params.atsScore,
      summarySnippet: params.summarySnippet,
    },
    activityTimeline: [
      {
        id: `evt-res-${Date.now().toString(36)}`,
        eventType: "resume_uploaded",
        label: `Parsed ${params.fileName} (${params.detectedSkills.length} skills, ${params.atsScore}% ATS)`,
        path: typeof window !== "undefined" ? window.location.pathname : "/",
        timestamp: createdAt,
      },
    ],
    utmSource: utms.utmSource,
    utmMedium: utms.utmMedium,
    utmCampaign: utms.utmCampaign,
    consentVersion: "v1.0-2026",
    consentTimestamp: createdAt,
    coreCallbackConsent: true,
    marketingConsent: false,
    leadStatus: "New",
    lastActiveAt: createdAt,
    createdAt,
  };
  record.priorityScore = computeLeadPriorityScore(record);

  if (typeof window !== "undefined") {
    try {
      const existingRaw = localStorage.getItem(LOCAL_LEADS_KEY);
      const existing: LeadSubmissionPayload[] = existingRaw ? JSON.parse(existingRaw) : [];
      localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify([record, ...existing].slice(0, 200)));
    } catch {
      // ignore
    }
    broadcastLiveCrm({
      kind: "lead_created",
      lead: record,
      summary: `⚡ Live Lead Captured: ${record.fullName} · Resume Uploaded · ${record.priorityScore}/100 ${(record.priorityScore ?? 50) >= 80 ? "HOT" : "NEW"}`,
    });
  }

  // Only push directly to Firestore if a verified Indian phone was extracted (rules require valid 10-digit Indian phone)
  const fb = getFirebaseServices();
  if (fb && phoneChk.valid) {
    await awaitWithTimeout(setDoc(doc(fb.db, "leads", leadId), stripUndefined(record)));
  }

  const webhookUrl = process.env.NEXT_PUBLIC_LEAD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
    } catch {
      // ignore
    }
  }

  return record;
}
