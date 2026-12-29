import { CrmActivityEvent, LeadSubmissionPayload } from "@/types/skill";

export const FMS_LIVE_CRM_CHANNEL = "fms_live_crm_channel";

export type LiveCrmBroadcastMessage =
  | {
      kind: "lead_created";
      lead: LeadSubmissionPayload;
      summary: string;
    }
  | {
      kind: "lead_enriched";
      lead: LeadSubmissionPayload;
      summary: string;
    }
  | {
      kind: "crm_event";
      event: CrmActivityEvent;
      lead?: LeadSubmissionPayload | null;
      summary: string;
    };

/**
 * Broadcasts live lead creation, tool enrichment, and clickstream telemetry
 * to any open `/admin-leads` CRM console tab via BroadcastChannel API.
 */
export function broadcastLiveCrm(message: LiveCrmBroadcastMessage): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(FMS_LIVE_CRM_CHANNEL);
    ch.postMessage(message);
    ch.close();
  } catch {
    // Graceful no-op in restricted browsing contexts
  }
}
