"use client";

import React, { useEffect } from "react";
import { UniversalAccessGate, UniversalAccessGateContextPayload } from "./UniversalAccessGate";
import { useAccessGate } from "@/context/AccessGateContext";

interface SeoGatedModuleProps {
  sourceTool: string;
  heading: string;
  subheading: string;
  ctaLabel: string;
  defaultStatus?: string;
  contextPayload?: UniversalAccessGateContextPayload;
  toolActivityId: string;
  previewLabels: string[];
  children: React.ReactNode;
}

export function SeoGatedModule({
  sourceTool,
  heading,
  subheading,
  ctaLabel,
  defaultStatus,
  contextPayload,
  toolActivityId,
  previewLabels,
  children,
}: SeoGatedModuleProps) {
  const { unlocked, hydrated, grantPass, recordToolActivity } = useAccessGate();

  useEffect(() => {
    if (unlocked) {
      recordToolActivity({ toolId: toolActivityId });
    }
  }, [unlocked, toolActivityId, recordToolActivity]);

  if (!hydrated) {
    return (
      <div className="rounded-xl border border-gray-200 bg-[#FFFFFF] p-8 text-center text-sm text-[#6B7280]">
        Loading interactive blueprint modules...
      </div>
    );
  }

  if (unlocked) {
    return <div className="space-y-8">{children}</div>;
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-[#FFFFFF] p-6 sm:p-8 space-y-6 shadow-sm">
      <div
        className="pointer-events-none select-none grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4 opacity-60"
        style={{ filter: "blur(6px)" }}
        aria-hidden="true"
      >
        {previewLabels.map((lbl) => (
          <div key={lbl} className="rounded-xl border border-gray-200 bg-[#FAF8F5] p-4">
            <p className="font-mono text-[10px] uppercase text-[#6B7280]">{lbl}</p>
            <p className="mt-1 tabular-mono text-lg font-bold text-[#1A1D21]">██.█%</p>
          </div>
        ))}
      </div>

      <div className="mx-auto max-w-xl">
        <UniversalAccessGate
          variant="inline"
          sourceTool={sourceTool}
          defaultStatus={defaultStatus}
          heading={heading}
          subheading={subheading}
          ctaLabel={ctaLabel}
          contextPayload={contextPayload}
          onSuccess={(lead) => {
            grantPass(lead);
            recordToolActivity({ toolId: toolActivityId });
          }}
        />
      </div>
    </div>
  );
}
