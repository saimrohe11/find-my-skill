"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Info, Sparkles, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export type ToastTone = "success" | "cobalt" | "amber" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_BORDER: Record<ToastTone, string> = {
  success: "border-emerald-200 bg-white",
  cobalt: "border-blue-200 bg-white",
  amber: "border-orange-200 bg-white",
  info: "border-slate-200 bg-white",
};

const TONE_ACCENT: Record<ToastTone, string> = {
  success: "text-[#059669]",
  cobalt: "text-[#1446C8]",
  amber: "text-[#EA580C]",
  info: "text-[#0F172A]",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, tone = "success", durationMs = 3800 }: ToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed top-20 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 no-print"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl ${TONE_BORDER[t.tone]}`}
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF8F4] border border-slate-200/80">
                <BrandLogo variant="icon-only" size="sm" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {t.tone === "success" ? (
                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${TONE_ACCENT[t.tone]}`} />
                  ) : t.tone === "amber" ? (
                    <Sparkles className={`h-3.5 w-3.5 shrink-0 ${TONE_ACCENT[t.tone]}`} />
                  ) : (
                    <Info className={`h-3.5 w-3.5 shrink-0 ${TONE_ACCENT[t.tone]}`} />
                  )}
                  <p className="text-xs font-extrabold text-[#0F172A] leading-snug">{t.title}</p>
                </div>
                {t.description && (
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-md p-1 text-slate-400 hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {} };
  }
  return ctx;
}
