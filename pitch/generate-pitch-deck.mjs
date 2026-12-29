import fs from "node:fs";
import path from "node:path";
import PptxGenJS from "pptxgenjs";

const PITCH_DIR = "c:\\Users\\Admin\\Downloads\\find my career website\\find-my-skill\\pitch";
const ASSETS_DIR = path.join(PITCH_DIR, "assets");
const OUT_PPTX = path.join(PITCH_DIR, "FindMySkill_Aksnova_Lead_Engine.pptx");
const LIVE_URL_FILE = path.join(PITCH_DIR, "LIVE_URL.txt");

const LIVE_URL = fs.existsSync(LIVE_URL_FILE)
  ? fs.readFileSync(LIVE_URL_FILE, "utf-8").trim()
  : "https://findmyskill-in.web.app";

const C = {
  navy: "0B1120",
  navyCard: "131B31",
  navyBorder: "1E293B",
  cream: "FAF8F4",
  white: "FFFFFF",
  ink: "0F172A",
  slate: "475569",
  muted: "64748B",
  border: "E2E8F0",
  cobalt: "0A36B6",
  cobaltBright: "2563EB",
  cobaltTint: "EFF6FF",
  tangerine: "F97316",
  copper: "C2410C",
  peachTint: "FFF4ED",
  emerald: "059669",
  emeraldBright: "10B981",
  emeraldTint: "ECFDF5",
  crimson: "DC2626",
  rose: "E11D48",
  roseTint: "FFF1F2",
  violet: "7C3AED",
  violetTint: "F5F3FF",
  slateLight: "CBD5E1",
};

const FONT_HEAD = "Calibri";
const FONT_BODY = "Calibri";

function asset(name) {
  return path.join(ASSETS_DIR, name);
}

function addSlideHeader(slide, { eyebrow, title, slideNum, dark = false }) {
  slide.background = { color: dark ? C.navy : C.cream };

  // Brand mark top-left (aspect 496:112 ~= 4.43)
  const logoFile = dark ? asset("logo-dark-hi.png") : asset("logo-light-hi.png");
  if (fs.existsSync(logoFile)) {
    slide.addImage({ path: logoFile, x: 0.55, y: 0.28, w: 1.55, h: 0.35 });
  }

  // Slide pill top-right
  slide.addShape("roundRect", {
    x: 11.75,
    y: 0.28,
    w: 1.05,
    h: 0.3,
    rectRadius: 0.15,
    fill: { color: dark ? C.navyCard : C.white },
    line: { color: dark ? C.navyBorder : C.border, pt: 1 },
  });
  slide.addText(`${String(slideNum).padStart(2, "0")} / 14`, {
    x: 11.75,
    y: 0.29,
    w: 1.05,
    h: 0.28,
    align: "center",
    valign: "middle",
    fontFace: FONT_BODY,
    fontSize: 9.5,
    bold: true,
    color: dark ? C.tangerine : C.cobalt,
  });

  // Eyebrow + Bold Title
  slide.addText(eyebrow.toUpperCase(), {
    x: 0.55,
    y: 0.72,
    w: 11.5,
    h: 0.24,
    fontFace: FONT_BODY,
    fontSize: 9.5,
    bold: true,
    charSpacing: 1.4,
    color: C.tangerine,
  });

  slide.addText(title, {
    x: 0.55,
    y: 0.96,
    w: 12.2,
    h: 0.52,
    fontFace: FONT_HEAD,
    fontSize: 25,
    bold: true,
    color: dark ? C.white : C.ink,
  });
}

function addBrowserFrame(slide, { imgName, x, y, w, h, urlPath = "", darkFrame = false }) {
  const fullPath = asset(imgName);
  const chromeH = 0.28;
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: darkFrame ? "0F172A" : C.white },
    line: { color: darkFrame ? "334155" : C.border, pt: 1.1 },
    shadow: { type: "outer", blur: 8, offset: 3, angle: 45, opacity: 0.16, color: "000000" },
  });

  // Browser chrome strip
  slide.addShape("rect", {
    x: x + 0.02,
    y: y + 0.02,
    w: w - 0.04,
    h: chromeH,
    fill: { color: darkFrame ? "1E293B" : "F1F5F9" },
  });
  ["EF4444", "F59E0B", "10B981"].forEach((dotCol, i) => {
    slide.addShape("ellipse", {
      x: x + 0.14 + i * 0.14,
      y: y + 0.11,
      w: 0.09,
      h: 0.09,
      fill: { color: dotCol },
    });
  });
  slide.addText(`findmyskill-in.web.app${urlPath}`, {
    x: x + 0.65,
    y: y + 0.05,
    w: w - 0.85,
    h: 0.2,
    fontFace: FONT_BODY,
    fontSize: 8.5,
    color: darkFrame ? C.slateLight : C.muted,
    valign: "middle",
  });

  if (fs.existsSync(fullPath)) {
    slide.addImage({
      path: fullPath,
      x: x + 0.04,
      y: y + chromeH + 0.03,
      w: w - 0.08,
      h: h - chromeH - 0.07,
      sizing: { type: "contain", w: w - 0.08, h: h - chromeH - 0.07 },
    });
  }
}

function addFooterNote(slide, text, dark = false) {
  slide.addText(text, {
    x: 0.55,
    y: 7.08,
    w: 12.2,
    h: 0.25,
    fontFace: FONT_BODY,
    fontSize: 8.5,
    color: dark ? "94A3B8" : C.muted,
  });
}

async function buildDeck() {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333" x 7.5"
  pptx.title = "Find My Skills — Aksnova High-Intent Lead Engine";
  pptx.subject = "Executive Product & Lead Generation Strategy for Aksnova Edutech";
  pptx.author = "Find My Skills Engineering";

  // =========================================================================
  // SLIDE 1 — COVER SLIDE (DARK CINEMATIC)
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.navy };

    const logoDark = asset("logo-dark-hi.png");
    if (fs.existsSync(logoDark)) s.addImage({ path: logoDark, x: 0.6, y: 0.45, w: 2.15, h: 0.48 });

    // Live URL badge top-right
    s.addShape("roundRect", {
      x: 9.0,
      y: 0.48,
      w: 3.75,
      h: 0.38,
      rectRadius: 0.19,
      fill: { color: "064E3B" },
      line: { color: C.emeraldBright, pt: 1.1 },
    });
    s.addText(`LIVE ON SPARK: ${LIVE_URL}`, {
      x: 9.0,
      y: 0.49,
      w: 3.75,
      h: 0.36,
      align: "center",
      valign: "middle",
      fontFace: FONT_BODY,
      fontSize: 9.5,
      bold: true,
      color: "A7F3D0",
    });

    s.addText("EXECUTIVE PRODUCT & GROWTH ENGINE FOR AKSNOVA EDUTECH", {
      x: 0.6,
      y: 1.35,
      w: 6.2,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 10,
      bold: true,
      charSpacing: 1.5,
      color: C.tangerine,
    });

    s.addText(
      [
        { text: "FIND MY SKILLS\n", options: { fontSize: 38, bold: true, color: C.white } },
        { text: "The Unfair Lead Engine\nBuilt for Aksnova", options: { fontSize: 32, bold: true, color: C.tangerine } },
      ],
      { x: 0.6, y: 1.72, w: 5.9, h: 2.05, lineSpacingMultiple: 1.08 }
    );

    s.addText(
      "A 100% Free, Brand-Neutral Consumer Skill-Intelligence Platform engineered to capture resumes, diagnose Spider Graph gaps, and deliver hyper-qualified Indian students directly to Aksnova counselors.",
      {
        x: 0.6,
        y: 3.92,
        w: 5.75,
        h: 1.15,
        fontFace: FONT_BODY,
        fontSize: 13.5,
        color: C.slateLight,
        lineSpacingMultiple: 1.25,
      }
    );

    const coverStats = [
      { v: "₹0", l: "Hosting Infra Cost" },
      { v: "34+", l: "Indian Skill Tracks" },
      { v: "12", l: "Free Student Tools" },
      { v: "5-Pg", l: "Auto PDF Dossier" },
    ];
    coverStats.forEach((st, i) => {
      const bx = 0.6 + i * 1.46;
      s.addShape("roundRect", {
        x: bx,
        y: 5.38,
        w: 1.36,
        h: 1.05,
        rectRadius: 0.08,
        fill: { color: C.navyCard },
        line: { color: C.navyBorder, pt: 1 },
      });
      s.addText(st.v, {
        x: bx,
        y: 5.48,
        w: 1.36,
        h: 0.45,
        align: "center",
        fontFace: FONT_HEAD,
        fontSize: 20,
        bold: true,
        color: i === 0 ? C.emeraldBright : C.tangerine,
      });
      s.addText(st.l, {
        x: bx + 0.06,
        y: 5.95,
        w: 1.24,
        h: 0.36,
        align: "center",
        fontFace: FONT_BODY,
        fontSize: 9.5,
        color: C.slateLight,
      });
    });

    addBrowserFrame(s, {
      imgName: "01-hero-live.png",
      x: 6.55,
      y: 1.3,
      w: 6.2,
      h: 5.15,
      urlPath: "/",
      darkFrame: true,
    });

    addFooterNote(s, `Live Verification Build · Deployed on Firebase Spark Free Plan · Zero Third-Party Public Branding`, true);
  }

  // =========================================================================
  // SLIDE 2 — THE BROKEN EDTECH LEAD PROBLEM (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Market Reality · Problem & Solution Contrast",
      title: "Why Cold Coaching Ads Bleed Budget (And Why Tools Win)",
      slideNum: 2,
    });

    // Left Card: Broken Traditional Ads
    s.addShape("roundRect", {
      x: 0.55,
      y: 1.72,
      w: 5.95,
      h: 5.05,
      rectRadius: 0.12,
      fill: { color: C.white },
      line: { color: "FECDD3", pt: 1.5 },
    });
    s.addShape("roundRect", { x: 0.78, y: 1.96, w: 2.35, h: 0.32, rectRadius: 0.16, fill: { color: C.roseTint } });
    s.addText("OLD WAY · COLD ADS", {
      x: 0.78,
      y: 1.96,
      w: 2.35,
      h: 0.32,
      align: "center",
      valign: "middle",
      fontSize: 9.5,
      bold: true,
      color: C.rose,
    });
    s.addText("Direct Course Lead-Gen Forms", {
      x: 0.78,
      y: 2.4,
      w: 5.4,
      h: 0.42,
      fontSize: 19,
      bold: true,
      color: C.ink,
    });
    const oldPoints = [
      ["Blind Ad Fatigue:", 'Repeated "Join Data Science Course" banners feel spammy — Indian students scroll past in 0.5s.'],
      ["Sky-High CPL & Fake Leads:", "Bored users enter 9876543210 or random names just to dismiss the ad form."],
      ['Zero Context on First Call:', 'Counselor dials blind ("Sir, aapne form bhara tha") -> 70% hang-ups or "not interested."'],
      ["No Parent Proof:", "Students cannot explain why upskilling beats another degree to skeptical parents."],
    ];
    oldPoints.forEach(([h, b], idx) => {
      const py = 3.05 + idx * 0.88;
      s.addShape("ellipse", { x: 0.82, y: py + 0.08, w: 0.14, h: 0.14, fill: { color: C.rose } });
      s.addText(
        [
          { text: `${h} `, options: { bold: true, color: C.ink } },
          { text: b, options: { color: C.slate } },
        ],
        { x: 1.08, y: py, w: 5.15, h: 0.76, fontSize: 12.2, lineSpacingMultiple: 1.2 }
      );
    });

    // Right Card: Product-Led Growth
    s.addShape("roundRect", {
      x: 6.82,
      y: 1.72,
      w: 5.95,
      h: 5.05,
      rectRadius: 0.12,
      fill: { color: C.white },
      line: { color: "A7F3D0", pt: 1.8 },
    });
    s.addShape("roundRect", { x: 7.05, y: 1.96, w: 2.95, h: 0.32, rectRadius: 0.16, fill: { color: C.emeraldTint } });
    s.addText("NEW ENGINE · PRODUCT-LED", {
      x: 7.05,
      y: 1.96,
      w: 2.95,
      h: 0.32,
      align: "center",
      valign: "middle",
      fontSize: 9.5,
      bold: true,
      color: C.emerald,
    });
    s.addText("Find My Skills Consumer Magnet", {
      x: 7.05,
      y: 2.4,
      w: 5.4,
      h: 0.42,
      fontSize: 19,
      bold: true,
      color: C.cobalt,
    });
    const newPoints = [
      ["Value-First Curiosity Hook:", "Students chase a free Resume Spider Graph, AI Risk score, or 3-minute Skill IQ test voluntarily."],
      ["Verified Real WhatsApp Nos:", "Anti-fake phone regex blocks junk digits; students enter real numbers to unlock their 5-page PDF."],
      ["Full Psychology Pre-Loaded:", "Counselors see exact degree, locality, Ask FMS prompt & skill gaps before dialing."],
      ["Executive PDF Closes Parents:", "Students share their clean branded 5-page Career Dossier straight with family."],
    ];
    newPoints.forEach(([h, b], idx) => {
      const py = 3.05 + idx * 0.88;
      s.addShape("ellipse", { x: 7.08, y: py + 0.08, w: 0.14, h: 0.14, fill: { color: C.emerald } });
      s.addText(
        [
          { text: `${h} `, options: { bold: true, color: C.ink } },
          { text: b, options: { color: C.slate } },
        ],
        { x: 7.34, y: py, w: 5.15, h: 0.76, fontSize: 12.2, lineSpacingMultiple: 1.2 }
      );
    });

    addFooterNote(s, "Aksnova Strategic Shift · From Interruptive Cold Forms to Diagnostic Pull Marketing");
  }

  // =========================================================================
  // SLIDE 3 — STEALTH TROJAN HORSE ARCHITECTURE (DARK)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Trust Architecture · Zero Public Bias -> Maximum Conversion",
      title: "The Neutral Brand Engine That Quietly Feeds Aksnova",
      slideNum: 3,
      dark: true,
    });

    const flowSteps = [
      {
        num: "STEP 01",
        title: "Neutral Consumer Utility",
        accent: C.cobaltBright,
        desc: "Zero coaching logos or upsells on public pages. Students & parents trust 100% unbiased 2026–27 data.",
        kpi: "High Trust / 0 Ad Skepticism",
      },
      {
        num: "STEP 02",
        title: "12 Tools + PDF Resume Scan",
        accent: C.tangerine,
        desc: "Students upload PDFs, ask Gemini AI, run live sandboxes, or compare Data vs Cyber for free.",
        kpi: "Every Click Silently Logged",
      },
      {
        num: "STEP 03",
        title: "1-Time Free Pass & Auth",
        accent: C.emeraldBright,
        desc: "DPDP Act 2023 compliant consent form & Sign Up blocks dummy phones and attaches full profile JSON.",
        kpi: "Verified +91 Mobile + Email",
      },
      {
        num: "STEP 04",
        title: "Enriched Push to Aksnova CRM",
        accent: C.violet,
        desc: "Firestore + Google Sheet Webhook + /admin-leads give counselors Hotness 0–100 & ready call script.",
        kpi: "Instant Counselor Strike Rate",
      },
    ];

    flowSteps.forEach((st, i) => {
      const cx = 0.55 + i * 3.12;
      s.addShape("roundRect", {
        x: cx,
        y: 1.85,
        w: 2.88,
        h: 3.85,
        rectRadius: 0.12,
        fill: { color: C.navyCard },
        line: { color: st.accent, pt: 1.5 },
      });
      s.addShape("roundRect", { x: cx + 0.22, y: 2.1, w: 1.15, h: 0.3, rectRadius: 0.15, fill: { color: st.accent } });
      s.addText(st.num, {
        x: cx + 0.22,
        y: 2.1,
        w: 1.15,
        h: 0.3,
        align: "center",
        valign: "middle",
        fontSize: 9.5,
        bold: true,
        color: C.white,
      });
      s.addText(st.title, {
        x: cx + 0.22,
        y: 2.55,
        w: 2.45,
        h: 0.62,
        fontSize: 16.5,
        bold: true,
        color: C.white,
      });
      s.addText(st.desc, {
        x: cx + 0.22,
        y: 3.28,
        w: 2.45,
        h: 1.45,
        fontSize: 12,
        color: C.slateLight,
        lineSpacingMultiple: 1.25,
      });
      s.addShape("roundRect", {
        x: cx + 0.2,
        y: 4.95,
        w: 2.48,
        h: 0.5,
        rectRadius: 0.08,
        fill: { color: C.navy },
        line: { color: C.navyBorder, pt: 1 },
      });
      s.addText(st.kpi, {
        x: cx + 0.2,
        y: 4.95,
        w: 2.48,
        h: 0.5,
        align: "center",
        valign: "middle",
        fontSize: 10,
        bold: true,
        color: st.accent,
      });

      if (i < 3) {
        s.addText("→", {
          x: cx + 2.86,
          y: 3.45,
          w: 0.28,
          h: 0.4,
          align: "center",
          fontSize: 20,
          bold: true,
          color: C.tangerine,
        });
      }
    });

    s.addShape("roundRect", {
      x: 0.55,
      y: 6.02,
      w: 12.22,
      h: 0.82,
      rectRadius: 0.1,
      fill: { color: C.navyCard },
      line: { color: C.tangerine, pt: 1 },
    });
    s.addText(
      "Why It Works: Students share unbiased tools in college WhatsApp groups — never coaching ads. Aksnova receives counsel-ready buyers instead of cold skeptics.",
      {
        x: 0.78,
        y: 6.1,
        w: 11.75,
        h: 0.65,
        valign: "middle",
        fontSize: 12.5,
        bold: true,
        color: C.white,
      }
    );

    addFooterNote(s, "Public Neutrality + Backend Intelligence · Built Under India DPDP Act 2023 Consent Rules", true);
  }

  // =========================================================================
  // SLIDE 4 — PRODUCT SHOWCASE I: DUAL HERO & CONSUMER UX (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Product Showcase I · Live Screenshots From Firebase Hosting",
      title: "Dual-Power Consumer Hero: Resume Upload + Gemini Ask FMS",
      slideNum: 4,
    });

    addBrowserFrame(s, {
      imgName: "01-hero-live.png",
      x: 0.55,
      y: 1.65,
      w: 6.0,
      h: 3.9,
      urlPath: "/",
    });
    addBrowserFrame(s, {
      imgName: "02-tracks-and-compare.png",
      x: 6.78,
      y: 1.65,
      w: 6.0,
      h: 3.9,
      urlPath: "/#compare",
    });

    const bullets = [
      { t: "New Brand & Transparent Hero", b: "Ascending folded-ribbon logo, zero navbar seam, blue-to-amber trust marquee & perforated Boarding Pass." },
      { t: "Browser PDF/DOCX Parsing", b: "Extracts Name, Phone, Degree, City & 124 skills client-side via pdfjs-dist & mammoth in 1 second." },
      { t: "34+ Indian Tracks & Hubs", b: "Salary ranges calibrated to Mumbai / Kalyan / Thane, Pune, Bengaluru & Remote Indian realities." },
    ];
    bullets.forEach((bl, idx) => {
      const bx = 0.55 + idx * 4.15;
      s.addShape("roundRect", {
        x: bx,
        y: 5.75,
        w: 3.95,
        h: 1.15,
        rectRadius: 0.1,
        fill: { color: C.white },
        line: { color: C.border, pt: 1 },
      });
      s.addText(bl.t, { x: bx + 0.16, y: 5.84, w: 3.6, h: 0.28, fontSize: 11.5, bold: true, color: C.cobalt });
      s.addText(bl.b, { x: bx + 0.16, y: 6.13, w: 3.6, h: 0.68, fontSize: 10.2, color: C.slate, lineSpacingMultiple: 1.15 });
    });

    addFooterNote(s, `Live Demo Assets Captured From ${LIVE_URL} at 1440×900 Retina`);
  }

  // =========================================================================
  // SLIDE 5 — PRODUCT SHOWCASE II: ADAPTIVE SCAN & 4-MODE SPIDER GRAPH (DARK)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Product Showcase II · Adaptive Branching & Skill DNA Centerpiece",
      title: "Visualizing Skill Deficits That Naturally Create Upskilling Urgency",
      slideNum: 5,
      dark: true,
    });

    addBrowserFrame(s, {
      imgName: "03-scan-live.png",
      x: 0.55,
      y: 1.65,
      w: 5.95,
      h: 3.95,
      urlPath: "/test",
      darkFrame: true,
    });
    addBrowserFrame(s, {
      imgName: "05-results-spider.png",
      x: 6.82,
      y: 1.65,
      w: 5.95,
      h: 3.95,
      urlPath: "/results",
      darkFrame: true,
    });

    s.addShape("roundRect", {
      x: 0.55,
      y: 5.78,
      w: 5.95,
      h: 1.12,
      rectRadius: 0.1,
      fill: { color: C.navyCard },
      line: { color: C.navyBorder, pt: 1 },
    });
    s.addText("1. Adaptive Everyday Scenario Scan (/test)", {
      x: 0.72,
      y: 5.87,
      w: 5.6,
      h: 0.28,
      fontSize: 12,
      bold: true,
      color: C.tangerine,
    });
    s.addText(
      "Routes B.Com/no-code students differently from B.Sc IT/B.Tech coders across 12 quick scenarios while growing the live mini radar on screen.",
      { x: 0.72, y: 6.17, w: 5.6, h: 0.65, fontSize: 10.5, color: C.slateLight }
    );

    s.addShape("roundRect", {
      x: 6.82,
      y: 5.78,
      w: 5.95,
      h: 1.12,
      rectRadius: 0.1,
      fill: { color: C.navyCard },
      line: { color: C.navyBorder, pt: 1 },
    });
    s.addText("2. 4-Mode Spider Graph & Month-6 Simulator (/results)", {
      x: 7.0,
      y: 5.87,
      w: 5.6,
      h: 0.28,
      fontSize: 12,
      bold: true,
      color: C.emeraldBright,
    });
    s.addText(
      "Dashed coral gap lines prove -25 pt deficits vs. fresher hiring bar — motivating students to bridge gaps fast and share 9:16 DNA cards on Instagram.",
      { x: 7.0, y: 6.17, w: 5.6, h: 0.65, fontSize: 10.5, color: C.slateLight }
    );

    addFooterNote(s, "Every Spider Graph Vertex Supports Click/Hover Remediation Hints & 360° Peer Checks", true);
  }

  // =========================================================================
  // SLIDE 6 — THE 12-TOOL MOAT VS COMPETITORS (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Competitive Dominance · Unmatched Value Moat",
      title: "Crushing Every Indian Career Platform Combined — At ₹0 Cost",
      slideNum: 6,
    });

    const rows = [
      [
        { text: "Capability", options: { bold: true, fill: C.ink, color: C.white } },
        { text: "Find My Skills", options: { bold: true, fill: C.cobalt, color: C.white } },
        { text: "Mindler / iDream", options: { bold: true, fill: C.ink, color: C.white } },
        { text: "Career17", options: { bold: true, fill: C.ink, color: C.white } },
        { text: "roadmap.sh / Pluralsight", options: { bold: true, fill: C.ink, color: C.white } },
        { text: "FindMyCollege", options: { bold: true, fill: C.ink, color: C.white } },
      ],
      ["Student Cost", "₹0 Free Forever", "₹11,000 – ₹25,000", "₹5,000 – ₹12,000", "Paid Pro Tiers", "Free (Degrees Only)"],
      ["PDF Resume → Spider Graph", "Instant + 34-Track Fit", "No", "No", "No", "No"],
      ["Interactive SVG Skill Trees", "Node Mastery State", "Static PDF", "No", "Tech Only (Paid AI)", "No"],
      ["Hands-On Live Sandboxes", "5 Role Simulations", "No", "No", "Pluralsight Only", "No"],
      ["Gemini AI Career Co-Pilot", "Attached 34-Track KB", "No", "No", "Basic Generic Chat", "College Ask Only"],
      ["Clickstream Sales CRM", "Full Behavior + Call Script", "Manual Notes", "Basic Form", "B2B SaaS Only", "College Lead Forms"],
    ];

    s.addTable(rows, {
      x: 0.55,
      y: 1.62,
      w: 12.22,
      rowH: [0.42, 0.39, 0.39, 0.39, 0.39, 0.39, 0.39],
      colW: [2.42, 2.25, 1.85, 1.65, 2.15, 1.9],
      fontFace: FONT_BODY,
      fontSize: 10.5,
      border: { type: "solid", pt: 0.8, color: C.border },
      fill: { color: C.white },
      color: C.ink,
      valign: "middle",
    });

    s.addText("COMPLETE 12-TOOL FREE ARSENAL BUILT & LIVE:", {
      x: 0.55,
      y: 4.62,
      w: 12.2,
      h: 0.25,
      fontSize: 9.5,
      bold: true,
      color: C.copper,
    });

    const tools12 = [
      "01. Ask FMS (Gemini)",
      "02. 3-Min Skill IQ Scan",
      "03. Interactive Skill Trees",
      "04. 124-Skill Stacker",
      "05. Resume & JD X-Ray",
      "06. AI Risk Meter",
      "07. 3-Layer Comparator",
      "08. 11 Degree Rescue Hubs",
      "09. City Salary & ROI Sim",
      "10. Adjacent Skill Overlap",
      "11. Live 5-Min Sandboxes",
      "12. Planner & 1:1 Audit",
    ];
    tools12.forEach((tl, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const tx = 0.55 + col * 3.08;
      const ty = 4.95 + row * 0.64;
      s.addShape("roundRect", {
        x: tx,
        y: ty,
        w: 2.95,
        h: 0.5,
        rectRadius: 0.08,
        fill: { color: C.white },
        line: { color: C.border, pt: 1 },
      });
      s.addText(tl, {
        x: tx + 0.12,
        y: ty,
        w: 2.7,
        h: 0.5,
        valign: "middle",
        fontSize: 10.8,
        bold: true,
        color: C.ink,
      });
    });

    addFooterNote(s, "Zero Direct Paywalls Means Higher Top-of-Funnel Reach + Higher Share Velocity Across Indian Campuses");
  }

  // =========================================================================
  // SLIDE 7 — CROWN JEWEL TOOLS: COMPARE & INTERACTIVE SKILL TREE (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Deep Engagement Moats · Converting Undecided Browsers",
      title: "Compare Arena & Node Skill Trees Keep Students 5× Longer",
      slideNum: 7,
    });

    addBrowserFrame(s, {
      imgName: "06-compare-arena.png",
      x: 0.55,
      y: 1.65,
      w: 5.95,
      h: 4.1,
      urlPath: "/tools/compare?a=data-science-ai&b=cyber-security",
    });
    addBrowserFrame(s, {
      imgName: "07-skill-tree-and-sandbox.png",
      x: 6.82,
      y: 1.65,
      w: 5.95,
      h: 4.1,
      urlPath: "/tools/skill-tree",
    });

    s.addShape("roundRect", {
      x: 0.55,
      y: 5.95,
      w: 12.22,
      h: 0.95,
      rectRadius: 0.1,
      fill: { color: C.cobaltTint },
      line: { color: "BFDBFE", pt: 1 },
    });
    s.addText(
      [
        { text: "Counselor Impact: ", options: { bold: true, color: C.cobalt } },
        {
          text: 'Students conflicted between "Data Science vs. Cyber Security" or "B.Com to Analytics" self-diagnose using 12 side-by-side metrics + live Skill Trees — handing Aksnova warm course intent automatically logged on their CRM timeline.',
          options: { color: C.ink },
        },
      ],
      { x: 0.78, y: 6.02, w: 11.75, h: 0.8, valign: "middle", fontSize: 12 }
    );

    addFooterNote(s, "Includes Gemini AI Personalized Comparison Verdict & Downloadable Comparison Summary PDF");
  }

  // =========================================================================
  // SLIDE 8 — THE CONVERSION ENGINE: 1-TIME PASS & AUTH (DARK)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Frictionless Conversion Psychology · Zero Payment Friction",
      title: "Fill Once → Unlock All 12 Tools + 5-Page Blueprint Forever",
      slideNum: 8,
      dark: true,
    });

    addBrowserFrame(s, {
      imgName: "04-gate-modal.png",
      x: 0.55,
      y: 1.65,
      w: 6.15,
      h: 4.65,
      urlPath: "/results",
      darkFrame: true,
    });

    const cards = [
      {
        title: "1. Curiosity-First Soft Gate",
        body: "Users invest 2–3 mins answering scenarios or uploading a resume FIRST, then see a frosted curtain requiring one 20-second form to reveal their full DNA.",
        col: C.tangerine,
      },
      {
        title: "2. Anti-Fake Phone Shield",
        body: "Rejects 9999999999, 9876543210, repeated digits, and dummy names (`asdf`, `test`) before Firestore or CRM storage.",
        col: C.emeraldBright,
      },
      {
        title: "3. Firebase Auth + Google Sign Up",
        body: "Clean Sign Up / Login modal merges anonymous browsing clicks, Resume X-Rays & Skill Scans into persistent account leads.",
        col: C.cobaltBright,
      },
      {
        title: "4. DPDP Act 2023 Compliant",
        body: "Separate unticked-by-default WhatsApp consent checkboxes + self-serve /privacy-withdraw deletion route preserve brand integrity.",
        col: C.violet,
      },
    ];

    cards.forEach((c, idx) => {
      const cy = 1.65 + idx * 1.2;
      s.addShape("roundRect", {
        x: 6.95,
        y: cy,
        w: 5.82,
        h: 1.05,
        rectRadius: 0.1,
        fill: { color: C.navyCard },
        line: { color: c.col, pt: 1.2 },
      });
      s.addText(c.title, { x: 7.18, y: cy + 0.1, w: 5.4, h: 0.28, fontSize: 13, bold: true, color: c.col });
      s.addText(c.body, { x: 7.18, y: cy + 0.39, w: 5.4, h: 0.56, fontSize: 11, color: C.slateLight });
    });

    addFooterNote(s, "Single Form Unlock Grants Permanent Free Pass Across All 12 Tools While Logging Downstream Clicks", true);
  }

  // =========================================================================
  // SLIDE 9 — THE 5-PAGE EXECUTIVE PDF DOSSIER (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Instant Tangible Value · Built-In Parent Close",
      title: "Students Walk Away With a Magazine-Grade 5-Page Blueprint PDF",
      slideNum: 9,
    });

    // Portrait PDF frame
    s.addShape("roundRect", {
      x: 0.65,
      y: 1.65,
      w: 3.75,
      h: 5.2,
      rectRadius: 0.1,
      fill: { color: C.white },
      line: { color: C.border, pt: 1.2 },
      shadow: { type: "outer", blur: 10, offset: 4, angle: 45, opacity: 0.14, color: "000000" },
    });
    const pdfCover = asset("10-pdf-cover.png");
    if (fs.existsSync(pdfCover)) {
      s.addImage({
        path: pdfCover,
        x: 0.77,
        y: 1.75,
        w: 3.51,
        h: 4.98,
        sizing: { type: "contain", w: 3.51, h: 4.98 },
      });
    }

    const pages = [
      ["PAGE 1 · SKILL DNA & HIGH-DPI SPIDER GRAPH", "Personalized cover banner, All-India Skill IQ percentile, Archetype reasons, embedded 2× Spider PNG, 6-axis gap bars & AI safety score."],
      ["PAGE 2 · TOP 5 TRACKS & #1 VS #2 VERDICT", "City-calibrated fresher LPA ledger across their Top 5 tracks, head-to-head top-2 verdict, Hidden Gem career & degree risk warning."],
      ["PAGE 3 · MONTH 1 TO MONTH 6 EXECUTION BLUEPRINT", "Highlights exact top 2 Spider Graph gaps first, followed by monthly tools, milestones & weekend portfolio deliverables."],
      ["PAGE 4 · CITY LPA GROWTH & 3 DEPLOYED PROJECTS", "0-Yr -> 2-Yr -> 5-Yr salary curve calibrated to Mumbai MMR / Pune / Bengaluru + 3 copy-paste resume bullet blueprints."],
      ["PAGE 5 · HIRING REALITY, PITFALLS & TOP 8 Q&As", "Honest 9 AM–6 PM schedule, Top 3 fresher rejection traps, and 8 technical interview questions to ask mentors."],
    ];

    pages.forEach(([pt, pb], idx) => {
      const py = 1.65 + idx * 0.84;
      s.addShape("roundRect", {
        x: 4.7,
        y: py,
        w: 8.05,
        h: 0.74,
        rectRadius: 0.08,
        fill: { color: C.white },
        line: { color: C.border, pt: 1 },
      });
      s.addText(pt, { x: 4.88, y: py + 0.06, w: 7.7, h: 0.24, fontSize: 10.5, bold: true, color: C.cobalt });
      s.addText(pb, { x: 4.88, y: py + 0.31, w: 7.7, h: 0.38, fontSize: 10.2, color: C.slate });
    });

    s.addShape("roundRect", {
      x: 4.7,
      y: 5.95,
      w: 8.05,
      h: 0.9,
      rectRadius: 0.1,
      fill: { color: C.peachTint },
      line: { color: "FDBA74", pt: 1.2 },
    });
    s.addText(
      "Family Sales Advantage: Students download & show this neutral 5-page dossier to parents at home — proving why job-focused skill building beats drifting blindly, warming them up before Aksnova's callback.",
      { x: 4.9, y: 6.02, w: 7.65, h: 0.76, valign: "middle", fontSize: 11.2, bold: true, color: C.copper }
    );

    addFooterNote(s, "100% Client-Side Vector jsPDF Generation · ₹0 Server PDF Rendering Cost");
  }

  // =========================================================================
  // SLIDE 10 — COUNSELOR SUPERPOWER: CLICKSTREAM CRM (/admin-leads) (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Counselor Command Center · /admin-leads",
      title: "Hyper-Enriched Leads + Live Clickstream + Ready Call Scripts",
      slideNum: 10,
    });

    // Contrast Strip
    s.addShape("roundRect", {
      x: 0.55,
      y: 1.62,
      w: 4.3,
      h: 0.78,
      rectRadius: 0.08,
      fill: { color: C.roseTint },
      line: { color: "FECDD3", pt: 1 },
    });
    s.addText(
      [
        { text: "Cold Lead: ", options: { bold: true, color: C.rose } },
        { text: '"Rahul, 98xxx" — zero skills, city, or readiness info.', options: { color: C.ink } },
      ],
      { x: 0.7, y: 1.67, w: 4.0, h: 0.68, valign: "middle", fontSize: 10.5 }
    );

    s.addShape("roundRect", {
      x: 5.02,
      y: 1.62,
      w: 7.75,
      h: 0.78,
      rectRadius: 0.08,
      fill: { color: C.emeraldTint },
      line: { color: "A7F3D0", pt: 1 },
    });
    s.addText(
      [
        { text: "Find My Skills Lead: ", options: { bold: true, color: C.emerald } },
        { text: "Rohan · Kalyan W · Hotness 94/100 · B.Com · Uploaded Resume (SQL/Excel) · Asked Gemini AI · Missing Power BI DAX · Clicks: 24 + Auto Call Script.", options: { color: C.ink } },
      ],
      { x: 5.18, y: 1.67, w: 7.45, h: 0.68, valign: "middle", fontSize: 10.5 }
    );

    addBrowserFrame(s, {
      imgName: "09-admin-leads.png",
      x: 0.55,
      y: 2.55,
      w: 7.6,
      h: 4.38,
      urlPath: "/admin-leads",
    });

    // Right: Actual Counselor Call Script & CRM Superpowers
    s.addShape("roundRect", {
      x: 8.35,
      y: 2.55,
      w: 4.42,
      h: 4.38,
      rectRadius: 0.12,
      fill: { color: C.white },
      line: { color: C.border, pt: 1.2 },
    });
    s.addText("CRM CAPABILITIES BUILT-IN:", {
      x: 8.55,
      y: 2.75,
      w: 4.0,
      h: 0.24,
      fontSize: 9.5,
      bold: true,
      color: C.cobalt,
    });
    const crmItems = [
      "• Auto Hotness Sort (Local MMR + Resume + Clicks)",
      "• Kanban Pipeline + Smart Table + Live Ticker",
      "• 4-Tab X-Ray Drawer w/ Mini Spider Graph",
      "• Shows Exact Ask FMS Gemini Prompts Typed",
      "• 1-Click Pre-Filled WhatsApp & Call Buttons",
      "• Safe CSV/Excel Export + Counselor Notes",
    ];
    s.addText(crmItems.join("\n"), {
      x: 8.55,
      y: 3.05,
      w: 4.0,
      h: 1.85,
      fontSize: 11,
      color: C.ink,
      lineSpacingMultiple: 1.35,
    });

    s.addShape("roundRect", {
      x: 8.55,
      y: 4.98,
      w: 4.0,
      h: 1.75,
      rectRadius: 0.08,
      fill: { color: C.cobaltTint },
      line: { color: "BFDBFE", pt: 1 },
    });
    s.addText("AUTO-GENERATED COUNSELOR OPENER:", {
      x: 8.7,
      y: 5.08,
      w: 3.7,
      h: 0.24,
      fontSize: 9,
      bold: true,
      color: C.cobalt,
    });
    s.addText(
      '"Hi Rohan, you scored 88% for Business Analytics on Find My Skills with strong SQL/Excel from Kalyan B.Com. Calling to help close your Power BI DAX gap in 5 months."',
      { x: 8.7, y: 5.34, w: 3.7, h: 1.28, fontSize: 10.2, italic: true, color: C.ink, lineSpacingMultiple: 1.2 }
    );

    addFooterNote(s, "Includes Toggle Between Live Real-Time Clicks & 15 Realistic Demo Pipeline Leads");
  }

  // =========================================================================
  // SLIDE 11 — 4 UNFAIR TRAFFIC CHANNELS (CREAM 2x2)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Distribution Playbook · Zero Cold Ad Waste",
      title: "4 High-Leverage Channels to Flood Aksnova With Warm Leads",
      slideNum: 11,
    });

    const channels = [
      {
        num: "CHANNEL 01",
        title: "Instagram Reels + ManyChat DMs",
        tag: "HIGHEST ORGANIC VELOCITY",
        col: C.rose,
        tint: C.roseTint,
        body: 'Publish punchy AI-Risk & "B.Com to ₹6L IT" Reels ending with: "Comment DNA to test your career free." ManyChat DMs instant link straight to /test or Hero Resume Dropzone.',
      },
      {
        num: "CHANNEL 02",
        title: "College Seminars & Campus QR Slides",
        tag: "KALYAN · THANE · MUMBAI BELT",
        col: C.cobalt,
        tint: C.cobaltTint,
        body: "Project a giant QR slide during college placement workshops (e.g., Birla College & MMR campuses). 150 students scan, map their Spider Graph live in 3 minutes & enter CRM instantly.",
      },
      {
        num: "CHANNEL 03",
        title: "3× Lower-CPL Geo-Targeted Meta Ads",
        tag: "HYPER-LOCAL MMR CAMPAIGNS",
        col: C.copper,
        tint: C.peachTint,
        body: 'Replace expensive "Join Course" ads with value hooks: "Upload Resume -> Free Skill DNA & AI Safety Score" targeting Kalyan, Dombivli, Thane & Navi Mumbai pin codes.',
      },
      {
        num: "CHANNEL 04",
        title: "Built-In Viral Loops & 60+ SEO Routes",
        tag: "ZERO-COST COMPOUNDING",
        col: C.emerald,
        tint: C.emeraldTint,
        body: "Every 9:16 Spotify-Wrapped Story Card & 360° WhatsApp Peer Check pulls friends back to Find My Skills, backed by /skills/*, /compare/* & /after/* Google/AI search pages.",
      },
    ];

    channels.forEach((ch, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = 0.55 + col * 6.22;
      const cy = 1.72 + row * 2.58;
      s.addShape("roundRect", {
        x: cx,
        y: cy,
        w: 5.98,
        h: 2.38,
        rectRadius: 0.12,
        fill: { color: C.white },
        line: { color: C.border, pt: 1.2 },
      });
      s.addShape("roundRect", { x: cx + 0.24, y: cy + 0.22, w: 1.45, h: 0.28, rectRadius: 0.14, fill: { color: ch.tint } });
      s.addText(ch.num, {
        x: cx + 0.24,
        y: cy + 0.22,
        w: 1.45,
        h: 0.28,
        align: "center",
        valign: "middle",
        fontSize: 9,
        bold: true,
        color: ch.col,
      });
      s.addText(ch.tag, {
        x: cx + 1.82,
        y: cy + 0.24,
        w: 3.9,
        h: 0.24,
        fontSize: 9,
        bold: true,
        color: C.muted,
      });
      s.addText(ch.title, { x: cx + 0.24, y: cy + 0.62, w: 5.5, h: 0.36, fontSize: 16.5, bold: true, color: C.ink });
      s.addText(ch.body, {
        x: cx + 0.24,
        y: cy + 1.04,
        w: 5.5,
        h: 1.15,
        fontSize: 12,
        color: C.slate,
        lineSpacingMultiple: 1.25,
      });
    });

    addFooterNote(s, "UTM Parameters Auto-Captured Into Every CRM Record for Exact Reel / Ad / College Attribution");
  }

  // =========================================================================
  // SLIDE 12 — ₹0 INFRA & DPDP COMPLIANCE ARCHITECTURE (DARK)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Technical & Legal Readiness · Built to Scale Without Server Bills",
      title: "₹0 Fixed Hosting Architecture + India DPDP Act 2023 Safeguards",
      slideNum: 12,
      dark: true,
    });

    addBrowserFrame(s, {
      imgName: "08-india-map.png",
      x: 0.55,
      y: 1.68,
      w: 6.1,
      h: 4.5,
      urlPath: "/#hiring-hubs",
      darkFrame: true,
    });

    const archBlocks = [
      ["Frontend Static Bundle (₹0 Server)", "Next.js 16 App Router static export (`94` SSG HTML routes + `sitemap.xml` + `llms.txt`) hosted on Classic Firebase Hosting Spark Plan."],
      ["AI & Client Resume Compute (₹0 Compute)", "PDF & DOCX text extraction runs 100% inside student browser (`pdfjs-dist` + `mammoth`); Gemini 3.5 Flash Lite powers Ask FMS with fallback."],
      ["Real-Time Lead Sync Pipeline", "Valid leads write simultaneously to Firestore `leads` + `events`, Aksnova Google Sheet Apps Script (`scripts/google-sheets-webhook.gs`), & CRM."],
      ["India DPDP Act 2023 / Rules 2025 Ready", "Unchecked-by-default granular consent checkboxes, public create-only `firestore.rules`, CSV formula escaping & `/privacy-withdraw` self-erasure."],
    ];

    archBlocks.forEach(([h, b], idx) => {
      const ay = 1.68 + idx * 1.15;
      s.addShape("roundRect", {
        x: 6.88,
        y: ay,
        w: 5.9,
        h: 1.0,
        rectRadius: 0.1,
        fill: { color: C.navyCard },
        line: { color: C.navyBorder, pt: 1.2 },
      });
      s.addText(h, { x: 7.08, y: ay + 0.08, w: 5.5, h: 0.28, fontSize: 12.5, bold: true, color: C.emeraldBright });
      s.addText(b, { x: 7.08, y: ay + 0.37, w: 5.5, h: 0.55, fontSize: 10.6, color: C.slateLight });
    });

    addFooterNote(s, "Zero Cloud Functions or Blaze Billing Required to Serve Up to Hundreds of Thousands of Static Visits", true);
  }

  // =========================================================================
  // SLIDE 13 — ILLUSTRATIVE FUNNEL IMPACT & SCENARIO ECONOMICS (CREAM)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Illustrative Scenario Benchmarks · Planning Model (Not Historical Actuals)",
      title: "Projected Funnel Economics Across 3 Monthly Traffic Tiers",
      slideNum: 13,
    });

    const econRows = [
      [
        { text: "Monthly Metric (Illustrative Model)", options: { bold: true, fill: C.ink, color: C.white } },
        { text: "Cold Ad Benchmark", options: { bold: true, fill: "64748B", color: C.white } },
        { text: "Tier 1 · Pilot", options: { bold: true, fill: C.cobalt, color: C.white } },
        { text: "Tier 2 · Growth", options: { bold: true, fill: C.cobalt, color: C.white } },
        { text: "Tier 3 · Scale", options: { bold: true, fill: C.tangerine, color: C.white } },
      ],
      ["Monthly Tool / Landing Visits", "2,000 – 10,000", "2,000 visits/mo", "10,000 visits/mo", "30,000 visits/mo"],
      ["Assumed Visitor → Lead Rate", "4% – 8% (Industry Avg)", "25% – 35% (Tool Gate)", "25% – 35% (Tool Gate)", "25% – 35% (Tool Gate)"],
      ["Total Unlocked Qualified Leads", "80 – 160 / mo", "500 – 700 leads", "2,500 – 3,500 leads", "7,500 – 10,500 leads"],
      ["Verified Resumes & Scan Profiles", "0% Pre-Diagnosed", "~65% Pre-Diagnosed", "~65% Pre-Diagnosed", "~65% Pre-Diagnosed"],
      ["Local Belt 1:1 Audit Requests (~20%)", "Low Warm Intent", "100 – 140 local calls", "500 – 700 local calls", "1,500 – 2,100 local calls"],
      ["Organic / Viral Share Multiplier", "~1.02×", "1.15× (DNA Stories)", "1.25× (Peer Checks)", "1.30× (+ SEO Compounding)"],
    ];

    s.addTable(econRows, {
      x: 0.55,
      y: 1.72,
      w: 12.22,
      rowH: [0.46, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45],
      colW: [3.22, 2.25, 2.25, 2.25, 2.25],
      fontFace: FONT_BODY,
      fontSize: 11,
      border: { type: "solid", pt: 0.8, color: C.border },
      fill: { color: C.white },
      color: C.ink,
      valign: "middle",
    });

    s.addShape("roundRect", {
      x: 0.55,
      y: 5.25,
      w: 12.22,
      h: 1.45,
      rectRadius: 0.1,
      fill: { color: C.white },
      line: { color: C.border, pt: 1 },
    });
    s.addText("Clear Planning Assumptions:", {
      x: 0.78,
      y: 5.38,
      w: 11.7,
      h: 0.28,
      fontSize: 11.5,
      bold: true,
      color: C.cobalt,
    });
    s.addText(
      "Figures above represent an illustrative planning benchmark assuming value-first diagnostic gates lift form completion to 25–35% vs. 4–8% for direct course ads, and ~20% of local MMR users opt into 1:1 skill audits. Actual CPL and conversion vary by Aksnova ad creative, geo targeting & counselor SLA.",
      { x: 0.78, y: 5.68, w: 11.7, h: 0.88, fontSize: 11, color: C.slate, lineSpacingMultiple: 1.25 }
    );

    addFooterNote(s, "Replace Assumed Conversion Rates With Live Firebase / Sheets Telemetry After Week-2 Pilot");
  }

  // =========================================================================
  // SLIDE 14 — 30-DAY LAUNCH & ACTIVATION ROADMAP (DARK FINALE)
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, {
      eyebrow: "Immediate Execution Plan · Zero Engineering Bottlenecks",
      title: "30-Day Rollout to Turn Find My Skills Into Daily Enrollments",
      slideNum: 14,
      dark: true,
    });

    const weeks = [
      {
        wk: "WEEK 1",
        title: "Connect Domain, Sheet & Desk",
        col: C.cobaltBright,
        points: [
          "Point custom domain (e.g. findmyskill.in) to Firebase Hosting",
          "Publish Aksnova Google Sheet Apps Script (`google-sheets-webhook.gs`)",
          "Add Gemini + Firebase keys in `.env.local` & deploy",
          "Train counselors on `/admin-leads` & opener scripts",
        ],
      },
      {
        wk: "WEEK 2",
        title: "Reels + Campus QR Activation",
        col: C.tangerine,
        points: [
          "Publish 10 AI-Risk & B.Com-pivot Reels w/ ManyChat DM triggers",
          "Add Giant QR slides to Kalyan / Thane college seminar decks",
          "Run first 50 live students through Resume Upload + /test",
        ],
      },
      {
        wk: "WEEK 3",
        title: "Geo-Targeted Meta Lead Ads",
        col: C.emeraldBright,
        points: [
          "Launch Kalyan, Dombivli, Thane & Navi Mumbai ad sets",
          "Split-test 3 hooks: Resume Spider, 3-Min Skill DNA, AI Risk",
          "Route callbacks under 15 minutes from CRM Hot Queue (80+)",
        ],
      },
      {
        wk: "WEEK 4",
        title: "Optimize Funnel & Scale",
        col: C.violet,
        points: [
          "Audit CRM conversion by sourceTool, UTM & city belt",
          "Double ad spend on top enrolled tracks (Analytics / Cyber)",
          "Enable Google Search Console indexing for 94 SEO routes",
        ],
      },
    ];

    weeks.forEach((w, i) => {
      const wx = 0.55 + i * 3.12;
      s.addShape("roundRect", {
        x: wx,
        y: 1.72,
        w: 2.9,
        h: 4.05,
        rectRadius: 0.12,
        fill: { color: C.navyCard },
        line: { color: w.col, pt: 1.5 },
      });
      s.addShape("roundRect", { x: wx + 0.2, y: 1.95, w: 1.05, h: 0.28, rectRadius: 0.14, fill: { color: w.col } });
      s.addText(w.wk, {
        x: wx + 0.2,
        y: 1.95,
        w: 1.05,
        h: 0.28,
        align: "center",
        valign: "middle",
        fontSize: 9.5,
        bold: true,
        color: C.white,
      });
      s.addText(w.title, {
        x: wx + 0.2,
        y: 2.35,
        w: 2.5,
        h: 0.55,
        fontSize: 15,
        bold: true,
        color: C.white,
      });
      s.addText(w.points.map((p) => `• ${p}`).join("\n\n"), {
        x: wx + 0.2,
        y: 3.02,
        w: 2.5,
        h: 2.55,
        fontSize: 10.8,
        color: C.slateLight,
        lineSpacingMultiple: 1.15,
      });
    });

    // Bottom Finale Strip
    s.addShape("roundRect", {
      x: 0.55,
      y: 6.02,
      w: 12.22,
      h: 0.88,
      rectRadius: 0.12,
      fill: { color: C.cobalt },
      line: { color: C.emeraldBright, pt: 1.2 },
    });
    s.addText(`LIVE NOW AT ${LIVE_URL} — Ready to Turn On High-Intent Aksnova Leads Today`, {
      x: 0.75,
      y: 6.08,
      w: 11.82,
      h: 0.76,
      align: "center",
      valign: "middle",
      fontFace: FONT_HEAD,
      fontSize: 16,
      bold: true,
      color: C.white,
    });

    addFooterNote(s, "Prepared for Aksnova Edutech Leadership · Find My Skills v2.0 Production Deployment", true);
  }

  await pptx.writeFile({ fileName: OUT_PPTX });
  const stat = fs.statSync(OUT_PPTX);
  console.log(`Generated PPTX cleanly: ${OUT_PPTX} (${stat.size} bytes)`);
}

buildDeck().catch((err) => {
  console.error(err);
  process.exit(1);
});
