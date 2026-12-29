"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analyticsTracker";

/**
 * Invisible global clickstream + page_view telemetry tracker mounted once in RootLayout.
 */
export function SiteClickTracker() {
  const pathname = usePathname();
  const lastClickRef = useRef<{ label: string; at: number }>({ label: "", at: 0 });

  useEffect(() => {
    void trackEvent("page_view", `Visited ${pathname}`, { route: pathname });
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const actionable = target.closest("button, a") as HTMLElement | null;
      if (!actionable) return;
      // Skip noise clicks inside CRM / internal toggles
      if (window.location.pathname.startsWith("/admin-leads")) return;

      const label =
        actionable.getAttribute("aria-label") ||
        actionable.textContent?.replace(/\s+/g, " ").trim().slice(0, 72) ||
        "Interactive click";
      if (!label || label.length < 2) return;

      const now = Date.now();
      if (lastClickRef.current.label === label && now - lastClickRef.current.at < 700) return;
      lastClickRef.current = { label, at: now };

      const href = actionable.tagName === "A" ? (actionable as HTMLAnchorElement).getAttribute("href") || "" : "";
      void trackEvent("cta_click", label, href ? { href } : undefined);
    };

    document.addEventListener("click", onClick, { passive: true });
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
