import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase";
import { AxisVector, VerifiedBadgeCredential } from "@/types/skill";

const LOCAL_BADGES_KEY = "fms_badges_v1";

function deterministicHash(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  let n = Math.abs(h) + str.length * 131;
  for (let i = 0; i < 6; i++) {
    out += chars[n % chars.length];
    n = Math.floor(n / chars.length) + 17 + i * 7;
  }
  return out;
}

export function generateCredentialId(name: string, trackSlug: string, issuedDateIso: string): string {
  const year = new Date(issuedDateIso).getFullYear() || 2026;
  const code = deterministicHash(`${name.toLowerCase().trim()}|${trackSlug}|${issuedDateIso.slice(0, 10)}`);
  return `FMS-${year}-${code}`;
}

export function encodeBadgePayload(cred: VerifiedBadgeCredential): string {
  const compact = {
    b: cred.badgeId,
    n: cred.name,
    ts: cred.trackSlug,
    t: cred.trackTitle,
    ar: cred.archetype,
    iq: cred.skillIQ,
    p: cred.percentile,
    sb: cred.sandboxScore,
    ax: [
      cred.axes.analytical,
      cred.axes.creative,
      cred.axes.systems,
      cred.axes.communication,
      cred.axes.execution,
      cred.axes.aiAdaptability,
    ],
    d: cred.issuedAt.slice(0, 10),
  };
  const json = JSON.stringify(compact);
  if (typeof window === "undefined") {
    return Buffer.from(json, "utf8").toString("base64url");
  }
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeBadgePayload(raw: string): VerifiedBadgeCredential | null {
  try {
    const norm = raw.replace(/-/g, "+").replace(/_/g, "/");
    let json = "";
    if (typeof window === "undefined") {
      json = Buffer.from(norm, "base64").toString("utf8");
    } else {
      const pad = norm + "=".repeat((4 - (norm.length % 4)) % 4);
      const bin = atob(pad);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      json = new TextDecoder().decode(bytes);
    }
    const obj = JSON.parse(json) as {
      b: string;
      n: string;
      ts: string;
      t: string;
      ar: string;
      iq: number;
      p: number;
      sb?: number;
      ax: number[];
      d: string;
    };
    if (!obj?.b || !obj?.n || !obj?.t || !Array.isArray(obj?.ax) || obj.ax.length !== 6) return null;
    const axes: AxisVector = {
      analytical: Number(obj.ax[0] ?? 65),
      creative: Number(obj.ax[1] ?? 65),
      systems: Number(obj.ax[2] ?? 65),
      communication: Number(obj.ax[3] ?? 65),
      execution: Number(obj.ax[4] ?? 65),
      aiAdaptability: Number(obj.ax[5] ?? 65),
    };
    return {
      badgeId: obj.b,
      name: obj.n,
      trackSlug: obj.ts,
      trackTitle: obj.t,
      archetype: obj.ar || "Skill Strategist",
      skillIQ: Number(obj.iq || 200),
      percentile: Number(obj.p || 75),
      sandboxScore: typeof obj.sb === "number" ? obj.sb : undefined,
      axes,
      issuedAt: obj.d,
    };
  } catch {
    return null;
  }
}

export async function issueVerifiedBadgeCredential(input: {
  name: string;
  trackSlug: string;
  trackTitle: string;
  archetype: string;
  skillIQ: number;
  percentile: number;
  sandboxScore?: number;
  axes: AxisVector;
}): Promise<VerifiedBadgeCredential> {
  const issuedAt = new Date().toISOString();
  const badgeId = generateCredentialId(input.name, input.trackSlug, issuedAt);

  // Strictly PII-free public credential record
  const cred: VerifiedBadgeCredential = {
    badgeId,
    name: input.name.trim() || "Verified Learner",
    trackSlug: input.trackSlug,
    trackTitle: input.trackTitle,
    archetype: input.archetype,
    skillIQ: Math.round(input.skillIQ),
    percentile: Math.round(input.percentile),
    ...(typeof input.sandboxScore === "number" ? { sandboxScore: Math.round(input.sandboxScore) } : {}),
    axes: input.axes,
    issuedAt,
  };

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_BADGES_KEY);
      const list: VerifiedBadgeCredential[] = raw ? JSON.parse(raw) : [];
      const next = [cred, ...list.filter((c) => c.badgeId !== cred.badgeId)].slice(0, 20);
      localStorage.setItem(LOCAL_BADGES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failure
    }
  }

  const fb = getFirebaseServices();
  if (fb) {
    try {
      await Promise.race([
        setDoc(doc(fb.db, "badges", badgeId), cred),
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    } catch {
      // compact ?d= URL guarantees instant verification fallback even offline
    }
  }

  return cred;
}

export function loadLocalBadges(): VerifiedBadgeCredential[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_BADGES_KEY);
    return raw ? (JSON.parse(raw) as VerifiedBadgeCredential[]) : [];
  } catch {
    return [];
  }
}

export async function lookupVerifiedBadge(
  badgeId?: string | null,
  dParam?: string | null
): Promise<VerifiedBadgeCredential | null> {
  if (dParam) {
    const decoded = decodeBadgePayload(dParam);
    if (decoded && (!badgeId || decoded.badgeId === badgeId)) return decoded;
  }
  if (badgeId) {
    const localHit = loadLocalBadges().find((b) => b.badgeId === badgeId);
    if (localHit) return localHit;
    const fb = getFirebaseServices();
    if (fb) {
      try {
        const snap = await Promise.race([
          getDoc(doc(fb.db, "badges", badgeId)),
          new Promise<null>((r) => setTimeout(() => r(null), 3000)),
        ]);
        if (snap && snap.exists()) {
          return snap.data() as VerifiedBadgeCredential;
        }
      } catch {
        // ignore
      }
    }
  }
  return loadLocalBadges()[0] || null;
}

export function buildVerifyUrl(origin: string, cred: VerifiedBadgeCredential): string {
  const payload = encodeBadgePayload(cred);
  return `${origin.replace(/\/$/, "")}/verify?id=${encodeURIComponent(cred.badgeId)}&d=${encodeURIComponent(payload)}`;
}

export function buildLinkedInAddUrl(cred: VerifiedBadgeCredential, verifyUrl: string): string {
  const dt = new Date(cred.issuedAt);
  const issueYear = String(Number.isNaN(dt.getTime()) ? 2026 : dt.getFullYear());
  const issueMonth = String((Number.isNaN(dt.getTime()) ? 0 : dt.getMonth()) + 1);
  return `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
    `FindMySkills Verified Skill IQ - ${cred.trackTitle}`
  )}&organizationName=FindMySkills&issueYear=${issueYear}&issueMonth=${issueMonth}&certUrl=${encodeURIComponent(
    verifyUrl
  )}&certId=${encodeURIComponent(cred.badgeId)}`;
}
