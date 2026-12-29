"use client";

import React from "react";
import {
  UniversalAccessGate,
  UniversalAccessGateContextPayload,
} from "./UniversalAccessGate";
import { LeadSubmissionPayload } from "@/types/skill";

export function SoftGateForm(
  props: UniversalAccessGateContextPayload & {
    sourceTool: string;
    defaultStatus?: string;
    ctaLabel?: string;
    heading?: string;
    subheading?: string;
    showCallbackWindow?: boolean;
    onUnlocked?: (lead: LeadSubmissionPayload) => void;
  }
) {
  const {
    sourceTool,
    defaultStatus,
    ctaLabel,
    heading,
    subheading,
    showCallbackWindow,
    onUnlocked,
    ...contextPayload
  } = props;

  return (
    <UniversalAccessGate
      variant="inline"
      sourceTool={sourceTool}
      defaultStatus={defaultStatus}
      ctaLabel={ctaLabel}
      heading={heading}
      subheading={subheading}
      showCallbackWindow={showCallbackWindow}
      contextPayload={contextPayload}
      onSuccess={onUnlocked}
    />
  );
}
