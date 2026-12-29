import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Counselor Lead Engine (Protected)",
  robots: { index: false, follow: false },
};

export default function AdminLeadsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
