import { AXIS_META } from "@/data/skills";
import { AxisKey, AxisVector } from "@/types/skill";

const AXES_ORDER: AxisKey[] = [
  "analytical",
  "creative",
  "systems",
  "communication",
  "execution",
  "aiAdaptability",
];

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function polyString(vec: AxisVector, cx: number, cy: number, maxR: number): string {
  return (
    AXES_ORDER.map((axis, idx) => {
      const val = Math.max(8, Math.min(100, vec[axis] ?? 50));
      const p = polar(cx, cy, (val / 100) * maxR, idx * 60);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ")
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates an offscreen SVG -> Canvas 2x Retina PNG Data URL of the exact 6-axis Spider Graph
 * for seamless sharp embedding in 5-page A4 PDFs and 9:16 social cards.
 */
export async function renderSpiderGraphToDataURL(options: {
  userVector?: AxisVector;
  targetVector?: AxisVector;
  projectedVector?: AxisVector;
  peerVector?: AxisVector;
  secondaryVector?: AxisVector;
  userLabel?: string;
  targetLabel?: string;
  projectedLabel?: string;
  peerLabel?: string;
  secondaryLabel?: string;
  darkMode?: boolean;
}): Promise<string> {
  if (typeof document === "undefined") return "";

  const {
    userVector,
    targetVector,
    projectedVector,
    peerVector,
    secondaryVector,
    userLabel = "Your Current Profile",
    targetLabel = "Target Role Benchmark",
    projectedLabel = "6-Month Projected",
    peerLabel = "360° Peers",
    secondaryLabel = "Track B",
    darkMode = false,
  } = options;

  const w = 520;
  const h = 440;
  const cx = w / 2;
  const cy = 202;
  const maxR = 114;
  const rings = [20, 40, 60, 80, 100];

  const bg = darkMode ? "#0B1120" : "#FFFFFF";
  const ringStroke = darkMode ? "rgba(255,255,255,0.16)" : "#CBD5E1";
  const tickFill = darkMode ? "#94A3B8" : "#64748B";
  const labelFill = darkMode ? "#F8FAFC" : "#0F172A";
  const subFill = darkMode ? "#94A3B8" : "#64748B";
  const userStroke = darkMode ? "#22D3EE" : "#1446C8";
  const userFill = darkMode ? "rgba(34,211,238,0.22)" : "rgba(20,70,200,0.15)";
  const targetStroke = darkMode ? "#FB923C" : "#EA580C";
  const targetFill = darkMode ? "rgba(251,146,60,0.16)" : "rgba(234,88,12,0.11)";
  const projStroke = "#10B981";
  const projFill = "rgba(16,185,129,0.14)";
  const peerStroke = "#8B5CF6";
  const peerFill = "rgba(139,92,246,0.14)";

  const ringPaths = rings
    .map((pct) => {
      const r = (pct / 100) * maxR;
      const pts = AXES_ORDER.map((_, idx) => polar(cx, cy, r, idx * 60));
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z";
      return `<path d="${d}" fill="none" stroke="${ringStroke}" stroke-width="${pct === 100 ? "1.3" : "0.9"}" />`;
    })
    .join("");

  const spokes = AXES_ORDER.map((_, idx) => {
    const outer = polar(cx, cy, maxR, idx * 60);
    return `<line x1="${cx}" y1="${cy}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="${ringStroke}" stroke-width="1" />`;
  }).join("");

  const ticks = [40, 60, 80, 100]
    .map((v) => {
      const y = cy - (v / 100) * maxR + 9;
      return `<text x="${cx + 4}" y="${y.toFixed(1)}" font-size="9.5" font-family="monospace" fill="${tickFill}">${v}</text>`;
    })
    .join("");

  // Automatic gap connectors (Target - User >= 12)
  const gapLines =
    userVector && targetVector
      ? AXES_ORDER.map((axis, idx) => {
          const u = userVector[axis];
          const t = targetVector[axis];
          if (t - u < 12) return "";
          const pu = polar(cx, cy, (u / 100) * maxR, idx * 60);
          const pt = polar(cx, cy, (t / 100) * maxR, idx * 60);
          return `<line x1="${pu.x.toFixed(1)}" y1="${pu.y.toFixed(1)}" x2="${pt.x.toFixed(1)}" y2="${pt.y.toFixed(1)}" stroke="#E11D48" stroke-width="2" stroke-dasharray="3 2" />`;
        }).join("")
      : "";

  const projPoly = projectedVector
    ? `<polygon points="${polyString(projectedVector, cx, cy, maxR)}" fill="${projFill}" stroke="${projStroke}" stroke-width="2.2" />`
    : "";

  const secPoly = secondaryVector
    ? `<polygon points="${polyString(secondaryVector, cx, cy, maxR)}" fill="${peerFill}" stroke="${peerStroke}" stroke-width="2" />`
    : "";

  const targetPoly = targetVector
    ? `<polygon points="${polyString(targetVector, cx, cy, maxR)}" fill="${targetFill}" stroke="${targetStroke}" stroke-width="2.3" stroke-dasharray="${userVector ? "5 3" : ""}" />`
    : "";

  const peerPoly = peerVector
    ? `<polygon points="${polyString(peerVector, cx, cy, maxR)}" fill="${peerFill}" stroke="${peerStroke}" stroke-width="2" />`
    : "";

  const userPoly = userVector
    ? `<polygon points="${polyString(userVector, cx, cy, maxR)}" fill="${userFill}" stroke="${userStroke}" stroke-width="2.5" />`
    : "";

  const dots = AXES_ORDER.map((axis, idx) => {
    const val = userVector ? userVector[axis] : targetVector?.[axis];
    if (val === undefined) return "";
    const p = polar(cx, cy, (Math.max(8, val) / 100) * maxR, idx * 60);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${userVector ? userStroke : targetStroke}" stroke="#FFFFFF" stroke-width="1.5" />`;
  }).join("");

  const labels = AXES_ORDER.map((axis, idx) => {
    const pos = polar(cx, cy, maxR + 30, idx * 60);
    const meta = AXIS_META.find((m) => m.key === axis)!;
    const anchor = Math.abs(pos.x - cx) < 12 ? "middle" : pos.x > cx ? "start" : "end";
    const uVal = userVector?.[axis];
    const tVal = targetVector?.[axis];
    const scoreTxt =
      uVal !== undefined && tVal !== undefined
        ? `${uVal} vs ${tVal}`
        : tVal !== undefined
          ? `${tVal}/100`
          : uVal !== undefined
            ? `${uVal}/100`
            : "";

    return `
      <text x="${pos.x.toFixed(1)}" y="${(pos.y - 8).toFixed(1)}" text-anchor="${anchor}" font-size="11.5" font-weight="700" font-family="sans-serif" fill="${labelFill}">${escapeXml(meta.shortLabel)}</text>
      <text x="${pos.x.toFixed(1)}" y="${(pos.y + 5).toFixed(1)}" text-anchor="${anchor}" font-size="9.5" font-family="sans-serif" fill="${subFill}">${escapeXml(meta.plainSub)}</text>
      <text x="${pos.x.toFixed(1)}" y="${(pos.y + 18).toFixed(1)}" text-anchor="${anchor}" font-size="10" font-weight="700" font-family="monospace" fill="${userStroke}">${escapeXml(scoreTxt)}</text>
    `;
  }).join("");

  const legendItems: Array<{ color: string; text: string }> = [];
  if (userVector) legendItems.push({ color: userStroke, text: userLabel });
  if (targetVector) legendItems.push({ color: targetStroke, text: targetLabel });
  if (projectedVector) legendItems.push({ color: projStroke, text: projectedLabel });
  if (secondaryVector) legendItems.push({ color: peerStroke, text: secondaryLabel });
  if (peerVector) legendItems.push({ color: peerStroke, text: peerLabel });

  const legendSvg = legendItems
    .map((item, i) => {
      const lx = 36 + (i % 2) * 240;
      const ly = 398 + Math.floor(i / 2) * 18;
      return `<circle cx="${lx}" cy="${ly - 3}" r="4.5" fill="${item.color}" /><text x="${lx + 10}" y="${ly}" font-size="10.5" font-weight="600" font-family="sans-serif" fill="${labelFill}">${escapeXml(item.text)}</text>`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" rx="12" fill="${bg}" />
    ${ringPaths}${spokes}${ticks}${gapLines}${projPoly}${secPoly}${targetPoly}${peerPoly}${userPoly}${dots}${labels}${legendSvg}
  </svg>`;

  return new Promise((resolve) => {
    const img = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = w * 2;
        canvas.height = h * 2;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } else {
          resolve("");
        }
      } catch {
        resolve("");
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("");
    };
    img.src = url;
  });
}
