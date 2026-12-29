"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  clearAccessPass,
  enrichLeadActivity,
  LeadEnrichmentPatch,
  loadAccessPass,
  saveAccessPass,
} from "@/lib/leadService";
import { FmsAccessPass, LeadSubmissionPayload } from "@/types/skill";
import { fireBrandConfetti } from "@/lib/confetti";
import { useToast } from "@/components/ToastProvider";
import {
  UniversalAccessGate,
  UniversalAccessGateContextPayload,
} from "@/components/UniversalAccessGate";

export interface GateRequestOptions {
  sourceTool: string;
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  defaultStatus?: string;
  showCallbackWindow?: boolean;
  contextPayload?: UniversalAccessGateContextPayload;
  onSuccess?: (lead: LeadSubmissionPayload) => void;
}

interface AccessGateContextValue {
  unlocked: boolean;
  hydrated: boolean;
  pass: FmsAccessPass | null;
  isGateOpen: boolean;
  openGateModal: (options: GateRequestOptions) => void;
  closeGateModal: () => void;
  grantPass: (lead: LeadSubmissionPayload) => void;
  resetPass: () => void;
  recordToolActivity: (patch: LeadEnrichmentPatch) => void;
}

const AccessGateContext = createContext<AccessGateContextValue>({
  unlocked: false,
  hydrated: false,
  pass: null,
  isGateOpen: false,
  openGateModal: () => {},
  closeGateModal: () => {},
  grantPass: () => {},
  resetPass: () => {},
  recordToolActivity: () => {},
});

export function AccessGateProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [pass, setPass] = useState<FmsAccessPass | null>(null);
  const passRef = useRef<FmsAccessPass | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [modalOpts, setModalOpts] = useState<GateRequestOptions | null>(null);
  const pendingCallbackRef = useRef<((lead: LeadSubmissionPayload) => void) | undefined>(undefined);
  const recordedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const existing = loadAccessPass();
      if (existing) {
        passRef.current = existing;
        setPass(existing);
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const grantPass = useCallback(
    (lead: LeadSubmissionPayload) => {
      const saved = saveAccessPass(lead);
      passRef.current = saved;
      setPass(saved);
      fireBrandConfetti("unlock");
      showToast({
        title: "Free Pass Activated — All 15 Tools Unlocked",
        description: `Welcome, ${lead.fullName.split(" ")[0]}! PDF exports & comparisons are now unlocked.`,
        tone: "success",
      });
    },
    [showToast]
  );

  const resetPass = useCallback(() => {
    clearAccessPass();
    recordedKeysRef.current.clear();
    passRef.current = null;
    setPass(null);
  }, []);

  const openGateModal = useCallback((options: GateRequestOptions) => {
    pendingCallbackRef.current = options.onSuccess;
    setModalOpts(options);
  }, []);

  const closeGateModal = useCallback(() => {
    pendingCallbackRef.current = undefined;
    setModalOpts(null);
  }, []);

  const handleModalSuccess = useCallback(
    (lead: LeadSubmissionPayload) => {
      const saved = saveAccessPass(lead);
      passRef.current = saved;
      setPass(saved);
      fireBrandConfetti("unlock");
      showToast({
        title: "Free Pass Activated — All 15 Tools Unlocked",
        description: `Welcome, ${lead.fullName.split(" ")[0]}! All tools and blueprints are ready.`,
        tone: "success",
      });
      const cb = pendingCallbackRef.current;
      pendingCallbackRef.current = undefined;
      setModalOpts(null);
      cb?.(lead);
    },
    [showToast]
  );

  const recordToolActivity = useCallback((patch: LeadEnrichmentPatch) => {
    const current = passRef.current;
    if (!current?.unlocked || !current.leadId) return;
    const dedupeKey = JSON.stringify(patch);
    if (recordedKeysRef.current.has(dedupeKey)) return;
    recordedKeysRef.current.add(dedupeKey);
    void enrichLeadActivity(current.leadId, patch);
  }, []);

  return (
    <AccessGateContext.Provider
      value={{
        unlocked: Boolean(pass?.unlocked),
        hydrated,
        pass,
        isGateOpen: Boolean(modalOpts),
        openGateModal,
        closeGateModal,
        grantPass,
        resetPass,
        recordToolActivity,
      }}
    >
      {children}
      {modalOpts && (
        <UniversalAccessGate
          variant="modal"
          sourceTool={modalOpts.sourceTool}
          heading={modalOpts.heading}
          subheading={modalOpts.subheading}
          ctaLabel={modalOpts.ctaLabel}
          defaultStatus={modalOpts.defaultStatus}
          showCallbackWindow={modalOpts.showCallbackWindow}
          contextPayload={modalOpts.contextPayload}
          onClose={closeGateModal}
          onSuccess={handleModalSuccess}
        />
      )}
    </AccessGateContext.Provider>
  );
}

export function useAccessGate() {
  return useContext(AccessGateContext);
}
