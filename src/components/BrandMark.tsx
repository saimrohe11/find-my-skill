import React from "react";
import { BrandLogo } from "./BrandLogo";

/**
 * Legacy compatibility shim forwarding to Siri-inspired BrandLogo.
 */
export function BrandMark({ variant = "dark" }: { variant?: "light" | "dark" }) {
  return <BrandLogo variant={variant === "light" ? "dark" : "light"} />;
}
