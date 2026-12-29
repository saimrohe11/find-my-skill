import { addDoc, collection, doc, updateDoc } from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase";
import { broadcastLiveCrm } from "@/lib/crmBroadcast";
import { computeLeadPriorityScore, loadAccessPass } from "@/lib/leadService";
import { CrmActivityEvent, LeadSubmissionPayload } from "@/types/skill";

const EVENTS_KEY = "fms_crm_events_v1";
const VISITOR_ID_KEY = "fms_visitor_id_v1";
const LOCAL_LEADS_KEY = "fms_leads_v1";

export function getVisitorId(): string {
  if (typeof window === "undefined") return "fms-ssr";
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return "fms-anon";
  }
}

export function loadGlobalEvents(): CrmActivityEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    return raw ? (JSON.parse(raw) as CrmActivityEvent[]) : [];
  } catch {
    return [];
  }
}

/**
 * Silent site-wide clickstream & tool behavior tracker.
 * Stores events locally in real time AND streams to active lead timeline + Firestore `events` collection.
 */
export async function trackEvent(
  eventType: CrmActivityEvent["eventType"],
  label: string,
  meta?: Record<string, string | number | boolean>
): Promise<void> {
  if (typeof window === "undefined") return;

  const event: CrmActivityEvent = {
    id: `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    eventType,
    label: label.slice(0, 140),
    path: window.location.pathname + window.location.search,
    timestamp: new Date().toISOString(),
    meta,
  };

  try {
    const existing = loadGlobalEvents();
    localStorage.setItem(EVENTS_KEY, JSON.stringify([event, ...existing].slice(0, 500)));
  } catch {
    // ignore storage quota
  }

  // Merge directly into the active lead record if one exists in localStorage
  const pass = loadAccessPass();
  let updatedLead: LeadSubmissionPayload | null = null;
  try {
    const leadsRaw = localStorage.getItem(LOCAL_LEADS_KEY);
    if (leadsRaw) {
      const list: LeadSubmissionPayload[] = JSON.parse(leadsRaw);
      const targetId = pass?.leadId || list.find((l) => !l.isDemoSeed)?.id;
      if (targetId) {
        const nextList = list.map((item) => {
          if (item.id !== targetId) return item;
          const nextTimeline = [event, ...(item.activityTimeline || [])].slice(0, 80);
          const nextQuestions =
            eventType === "ask_fms_prompt" && meta?.prompt
              ? Array.from(new Set([String(meta.prompt), ...(item.questionsAsked || [])])).slice(0, 20)
              : item.questionsAsked;
          const nextTools =
            meta?.toolId && typeof meta.toolId === "string"
              ? Array.from(new Set([...(item.toolsUsed || []), meta.toolId]))
              : item.toolsUsed;
          const totalClicks = (item.totalClicks ?? 0) + 1;
          const nextPriority = Math.min(
            100,
            Math.max(item.priorityScore ?? 55, computeLeadPriorityScore({ ...item, toolsUsed: nextTools })) +
              (totalClicks % 4 === 0 ? 1 : 0)
          );
          updatedLead = {
            ...item,
            totalClicks,
            activityTimeline: nextTimeline,
            questionsAsked: nextQuestions,
            toolsUsed: nextTools,
            priorityScore: nextPriority,
            lastActiveAt: event.timestamp,
          };
          return updatedLead;
        });
        localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify(nextList));
      }
    }
  } catch {
    // ignore
  }

  broadcastLiveCrm({
    kind: "crm_event",
    event,
    lead: updatedLead,
    summary: `⚡ Live Activity: ${event.label}`,
  });

  const fb = getFirebaseServices();
  if (fb) {
    try {
      const firestoreEvent: Record<string, unknown> = {
        visitorId: getVisitorId(),
        leadId: pass?.leadId || null,
        id: event.id,
        eventType: event.eventType,
        label: event.label,
        path: event.path,
        timestamp: event.timestamp,
      };
      if (meta && Object.keys(meta).length > 0) {
        firestoreEvent.meta = meta;
      }
      await addDoc(collection(fb.db, "events"), firestoreEvent);
      if (updatedLead && (updatedLead as LeadSubmissionPayload).id) {
        const rec = updatedLead as LeadSubmissionPayload;
        await updateDoc(doc(fb.db, "leads", rec.id!), {
          totalClicks: rec.totalClicks ?? 1,
          activityTimeline: rec.activityTimeline ?? [],
          questionsAsked: rec.questionsAsked ?? [],
          priorityScore: rec.priorityScore ?? 60,
          lastActiveAt: event.timestamp,
        });
      }
    } catch {
      // safe fallback when Firestore keys unset or client unauthenticated for update
    }
  }
}
