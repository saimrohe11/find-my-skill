import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import PrivacyWithdrawClient from "./PrivacyWithdrawClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Withdraw Consent & Delete Data (DPDP Act 2023)",
  description: "1-click DPDP Act 2023 consent withdrawal and mobile data erasure portal for Find My Skills.",
  path: "/privacy-withdraw",
});

export default function PrivacyWithdrawServerPage() {
  return <PrivacyWithdrawClient />;
}
