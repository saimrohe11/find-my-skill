import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import AdminLeadsClient from "./AdminLeadsClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Lead & Clickstream Intelligence CRM (Protected)",
  description: "Protected counselor console for Find My Skills.",
  path: "/admin-leads",
  noIndex: true,
});

export default function AdminLeadsServerPage() {
  return <AdminLeadsClient />;
}
