import confetti from "canvas-confetti";

export const FMS_BRAND_CONFETTI_COLORS = ["#1446C8", "#F97316", "#DC2626", "#10B981"];

export type ConfettiMilestone = "unlock" | "badge" | "sandbox";

/**
 * Triggers a crisp ~0.9s brand-palette confetti burst at earned milestone moments only.
 * Respects prefers-reduced-motion cleanly.
 */
export function fireBrandConfetti(milestone: ConfettiMilestone = "unlock"): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  try {
    const baseOpts = {
      colors: FMS_BRAND_CONFETTI_COLORS,
      disableForReducedMotion: true,
      zIndex: 90,
      ticks: 130,
      gravity: 1.05,
      scalar: 0.9,
    };

    if (milestone === "badge") {
      void confetti({
        ...baseOpts,
        particleCount: 54,
        spread: 68,
        origin: { y: 0.56 },
      });
      return;
    }

    if (milestone === "sandbox") {
      void confetti({
        ...baseOpts,
        particleCount: 44,
        spread: 58,
        origin: { y: 0.62 },
      });
      return;
    }

    void confetti({
      ...baseOpts,
      particleCount: 58,
      spread: 66,
      origin: { y: 0.52 },
    });
  } catch {
    // Graceful no-op on restricted canvas contexts
  }
}
