import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire("c:\\Users\\Admin\\Downloads\\find my career website\\find-my-skill\\package.json");
const { chromium } = require("playwright-core");
const { jsPDF } = require("jspdf");

const CHROME_PATH = "C:\\Users\\Admin\\AppData\\Local\\ms-playwright\\chromium-1260\\chrome-win64\\chrome.exe";
const LIVE_URL = "https://findmyskill-in.web.app";
const PROJECT_DIR = "c:\\Users\\Admin\\Downloads\\find my career website\\find-my-skill";
const PITCH_DIR = path.join(PROJECT_DIR, "pitch");
const ASSETS_DIR = path.join(PITCH_DIR, "assets");
const DEMO_SHOTS_DIR = "C:\\Users\\Admin\\.gemini\\antigravity\\brain\\d1d4ea7d-a42a-48ce-a131-07592270ded0\\scratch\\owner-demo-shots";
const PDF_OUT = path.join(ASSETS_DIR, "sample-live-blueprint.pdf");
const TEST_RESUME_PDF = path.join(ASSETS_DIR, "owner-demo-resume.pdf");

fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(DEMO_SHOTS_DIR, { recursive: true });

function buildRealTestResumePdf(outPath) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("ROHAN KULKARNI", 20, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Kalyan West, Thane, Mumbai MMR | +91 9820194422 | rohan.kulkarni@gmail.com", 20, 30);
  doc.text("Education: B.Com Graduate (2025) - Commerce & Financial Accounting", 20, 40);
  doc.text("Skills: Advanced Excel, Pivot Tables, XLOOKUP, Power Query, SQL Joins, CTEs, Window Functions, Power BI DAX, TallyPrime, GST", 20, 52, { maxWidth: 170 });
  doc.text("Project: Built automated D2C Order Margin Dashboard using Power BI DAX and SQL reducing reporting time by 35%", 20, 72, { maxWidth: 170 });
  doc.text("Experience: Junior MIS Intern (6 months) analyzing city-wise sales drop-offs and customer retention KPIs.", 20, 90, { maxWidth: 170 });
  const ab = doc.output("arraybuffer");
  fs.writeFileSync(outPath, Buffer.from(ab));
}

async function waitAndCheckImages(page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((res) => {
              img.addEventListener("load", res, { once: true });
              img.addEventListener("error", res, { once: true });
              setTimeout(res, 6000);
            })
      )
    );
  });

  return page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    const broken = imgs
      .filter((i) => !i.complete || i.naturalWidth === 0)
      .map((i) => i.getAttribute("src") || i.alt);
    return { total: imgs.length, broken };
  });
}

async function renderSvgToHiResPng(browser, svgPath, outPngPath) {
  const svgMarkup = fs.readFileSync(svgPath, "utf-8");
  const page = await browser.newPage({ viewport: { width: 992, height: 224 }, deviceScaleFactor: 2 });
  try {
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent;display:flex;align-items:center;justify-content:center;">
      <div id="wrap" style="display:inline-block;">${svgMarkup}</div>
      <style>svg { width: 496px; height: 112px; display: block; }</style>
    </body></html>`);
    await page.locator("#wrap").screenshot({ path: outPngPath, omitBackground: true });
  } finally {
    await page.close();
  }
}

async function renderPdfCoverToPng(browser, pdfFilePath, outPngPath) {
  const pdfjsLegacyDir = path.join(PITCH_DIR, "node_modules", "pdfjs-dist", "legacy", "build");
  const pdfBytes = fs.readFileSync(pdfFilePath);

  const server = http.createServer((req, res) => {
    const u = (req.url || "/").split("?")[0];
    if (u === "/render.html") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(`<!doctype html><html><body style="margin:0;background:#fff;">
        <canvas id="c" style="display:block;"></canvas>
        <script type="module">
          try {
            const pdfjsLib = await import('/pdf.mjs');
            pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.mjs';
            const resp = await fetch('/sample.pdf');
            const buf = await resp.arrayBuffer();
            const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
            const page = await doc.getPage(1);
            const viewport = page.getViewport({ scale: 2.2 });
            const canvas = document.getElementById('c');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            window.__PDF_STATUS = 'OK';
          } catch (err) {
            window.__PDF_STATUS = 'ERR:' + (err && err.stack ? err.stack : String(err));
          }
        </script></body></html>`);
      return;
    }
    if (u === "/pdf.mjs") {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.end(fs.readFileSync(path.join(pdfjsLegacyDir, "pdf.mjs")));
      return;
    }
    if (u === "/pdf.worker.mjs") {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.end(fs.readFileSync(path.join(pdfjsLegacyDir, "pdf.worker.mjs")));
      return;
    }
    if (u === "/sample.pdf") {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Length", String(pdfBytes.length));
      res.end(pdfBytes);
      return;
    }
    res.statusCode = 404;
    res.end("Not Found");
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const page = await browser.newPage({ viewport: { width: 1500, height: 2200 }, deviceScaleFactor: 1 });
  try {
    await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean(window.__PDF_STATUS), { timeout: 25000 });
    const status = await page.evaluate(() => window.__PDF_STATUS);
    if (status !== "OK") throw new Error(`PDF raster failed: ${status}`);
    await page.locator("#c").screenshot({ path: outPngPath });
  } finally {
    await page.close();
    server.close();
  }
}

async function main() {
  buildRealTestResumePdf(TEST_RESUME_PDF);

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const routeAudit = [];

  try {
    // Rasterize crisp logo PNGs for pptxgenjs
    await renderSvgToHiResPng(
      browser,
      path.join(PROJECT_DIR, "public", "brand", "logo-dark.svg"),
      path.join(ASSETS_DIR, "logo-dark-hi.png")
    );
    await renderSvgToHiResPng(
      browser,
      path.join(PROJECT_DIR, "public", "brand", "logo-light.svg"),
      path.join(ASSETS_DIR, "logo-light-hi.png")
    );

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      acceptDownloads: true,
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("favicon.ico")) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. SEO endpoints check
    for (const ep of ["/sitemap.xml", "/robots.txt", "/llms.txt"]) {
      const r = await page.request.get(`${LIVE_URL}${ep}`);
      routeAudit.push({ route: ep, status: r.status() });
    }

    // 2. Owner-Demo Walkthrough on LIVE "/"
    await page.goto(`${LIVE_URL}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const homeImgs = await waitAndCheckImages(page);
    const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    routeAudit.push({ route: "/", status: 200, imgs: homeImgs.total, broken: homeImgs.broken, overflow: homeOverflow });

    // 01-hero-live.png (before interaction — clean Dual Hero showcase)
    await page.screenshot({ path: path.join(ASSETS_DIR, "01-hero-live.png") });

    // Upload REAL binary test PDF resume right onto Hero Dropzone
    const fileInput = page.locator("section input[type='file']").first();
    await fileInput.setInputFiles(TEST_RESUME_PDF);
    await page.waitForSelector("button:has-text('View Full Spider Graph')", { timeout: 15000 });
    const resumeSkillsPreview = await page.getByText(/Skills Detected/i).first().innerText();
    await page.screenshot({ path: path.join(DEMO_SHOTS_DIR, "demo-desktop-hero-resume-parsed.png") });

    // Ask Gemini / Ask FMS right inside Hero panel
    await page.locator("section input[type='text']").first().fill("Best skills after B.Com in Kalyan without heavy coding?");
    await page.getByRole("button", { name: /^Ask$/i }).first().click();
    await page.waitForSelector("text=ASK FMS", { timeout: 10000 });
    await page.waitForTimeout(300);

    // Scroll to Perforated Boarding Pass + Tracks + Compare Spotlight
    await page.evaluate(() => {
      const h = Array.from(document.querySelectorAll("h2")).find((el) =>
        el.textContent?.includes("Save up to")
      );
      if (h) window.scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + window.scrollY - 95), behavior: "instant" });
    });
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(DEMO_SHOTS_DIR, "demo-desktop-boarding-pass.png") });

    // 02-tracks-and-compare.png (Skill Battle Compare Spotlight)
    await page.evaluate(() => {
      const h = Array.from(document.querySelectorAll("h2")).find((el) =>
        el.textContent?.includes("Compare Side-by-Side")
      );
      if (h) window.scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + window.scrollY - 220), behavior: "instant" });
    });
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(ASSETS_DIR, "02-tracks-and-compare.png") });

    // 08-india-map.png
    await page.evaluate(() => {
      const h = Array.from(document.querySelectorAll("h2")).find((el) =>
        el.textContent?.includes("top hiring hubs")
      );
      if (h) window.scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + window.scrollY - 95), behavior: "instant" });
    });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(ASSETS_DIR, "08-india-map.png") });

    // Tools grid showcase on homepage
    await page.evaluate(() => {
      const h = Array.from(document.querySelectorAll("h2")).find((el) =>
        el.textContent?.includes("Every free tool you need")
      );
      if (h) window.scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + window.scrollY - 85), behavior: "instant" });
    });
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(DEMO_SHOTS_DIR, "demo-desktop-tools-grid.png") });

    // Auth Modal showcase screenshot
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: /^Sign up$/i }).first().click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(DEMO_SHOTS_DIR, "demo-desktop-auth-modal.png") });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);

    // 04-gate-modal.png (Split-Screen Access Gate via Book a 1:1 Skill Audit tab)
    await page.getByRole("button", { name: /Book a 1:1 Skill Audit/i }).click();
    await page.waitForTimeout(450);
    await waitAndCheckImages(page);
    await page.screenshot({ path: path.join(ASSETS_DIR, "04-gate-modal.png") });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);

    // 3. /test mid-scan (03-scan-live.png) -> finish -> /results -> unlock & download 5-Page PDF
    await page.goto(`${LIVE_URL}/test`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const testImgs = await waitAndCheckImages(page);
    routeAudit.push({ route: "/test", status: 200, imgs: testImgs.total, broken: testImgs.broken });

    await page.getByRole("button", { name: /B\.Com \/ BA \/ BBA/i }).first().click();
    await page.getByRole("button", { name: /Zero Coding \/ Keep It Low/i }).click();
    await page.getByRole("button", { name: /Fastest Job in 6 Months/i }).click();
    await page.getByRole("button", { name: /Begin Adaptive Question 1/i }).click();
    await page.waitForTimeout(250);

    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("1");
      await page.waitForTimeout(220);
    }
    await page.evaluate(() => window.scrollTo({ top: 230, behavior: "instant" }));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(ASSETS_DIR, "03-scan-live.png") });

    for (let i = 4; i < 12; i++) {
      await page.keyboard.press("1");
      await page.waitForTimeout(200);
    }
    await page.waitForSelector("button:has-text('Reveal My Skill DNA')", { timeout: 8000 });
    await page.getByRole("button", { name: /Reveal My Skill DNA/i }).click();
    await page.waitForURL("**/results", { timeout: 12000 });
    await page.waitForTimeout(500);

    await page.locator("#fms-fullname").fill("Rohan Kulkarni");
    await page.locator("#fms-phone").fill("9820194422");
    await page.getByRole("checkbox").first().check();
    await page.getByRole("button", { name: /Unlock Full Skill DNA & Blueprint Free/i }).click();
    await page.waitForTimeout(700);

    const resultsImgs = await waitAndCheckImages(page);
    routeAudit.push({ route: "/results", status: 200, imgs: resultsImgs.total, broken: resultsImgs.broken });
    await page.evaluate(() => window.scrollTo({ top: 220, behavior: "instant" }));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ASSETS_DIR, "05-results-spider.png") });

    // Download 5-page PDF -> rasterize Page 1 -> 10-pdf-cover.png
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(200);
    const dlPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /Download 5-Page Career Dossier PDF/i }).click();
    const dl = await dlPromise;
    await dl.saveAs(PDF_OUT);
    await renderPdfCoverToPng(browser, PDF_OUT, path.join(ASSETS_DIR, "10-pdf-cover.png"));

    // 4. /tools/compare (06-compare-arena.png)
    await page.goto(`${LIVE_URL}/tools/compare?a=data-science-ai&b=cyber-security`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    const compareImgs = await waitAndCheckImages(page);
    routeAudit.push({ route: "/tools/compare", status: 200, imgs: compareImgs.total, broken: compareImgs.broken });
    await page.evaluate(() => window.scrollTo({ top: 290, behavior: "instant" }));
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(ASSETS_DIR, "06-compare-arena.png") });

    // 5. /tools/skill-tree (07-skill-tree-and-sandbox.png)
    await page.goto(`${LIVE_URL}/tools/skill-tree`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    const treeImgs = await waitAndCheckImages(page);
    routeAudit.push({ route: "/tools/skill-tree", status: 200, imgs: treeImgs.total, broken: treeImgs.broken });
    await page.evaluate(() => window.scrollTo({ top: 250, behavior: "instant" }));
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(ASSETS_DIR, "07-skill-tree-and-sandbox.png") });

    // 6. Smoke check remaining required routes
    for (const r of [
      "/tools",
      "/tools/sandbox",
      "/tools/resume-xray",
      "/tools/ask-fms",
      "/skills/data-science-and-ai",
      "/skills/mern-full-stack",
      "/after/bcom",
      "/privacy",
    ]) {
      const resp = await page.goto(`${LIVE_URL}${r}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(280);
      const imgs = await waitAndCheckImages(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      routeAudit.push({ route: r, status: resp?.status() || 0, imgs: imgs.total, broken: imgs.broken, overflow });
    }

    // 7. Killer CRM (/admin-leads) -> Sign in -> Load Demo Leads -> Capture 09-admin-leads.png & Lead Drawer!
    const adminResp = await page.goto(`${LIVE_URL}/admin-leads`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.locator("#fms-admin-pass").fill("FMS-ADMIN-2026");
    await page.getByRole("button", { name: /Sign In to Lead Console/i }).click();
    await page.waitForTimeout(450);

    await page.getByRole("button", { name: /Demo Mode: Load 15 Realistic Leads/i }).click();
    await page.waitForTimeout(450);
    const adminImgs = await waitAndCheckImages(page);
    routeAudit.push({ route: "/admin-leads", status: adminResp?.status() || 0, imgs: adminImgs.total, broken: adminImgs.broken });

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(ASSETS_DIR, "09-admin-leads.png") });

    // Open Lead X-Ray Drawer for first live/top lead
    await page.getByRole("button", { name: /X-Ray/i }).first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(DEMO_SHOTS_DIR, "demo-desktop-crm-drawer.png") });

    // 8. Mobile 390x844 visual check
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const mobPage = await mobCtx.newPage();
    mobPage.on("pageerror", (e) => pageErrors.push(`mob: ${e.message}`));
    for (const mr of ["/", "/tools/compare", "/admin-leads"]) {
      await mobPage.goto(`${LIVE_URL}${mr}`, { waitUntil: "networkidle" });
      await mobPage.evaluate(() => document.fonts.ready);
      await mobPage.waitForTimeout(350);
      const ovM = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      const mImgs = await waitAndCheckImages(mobPage);
      routeAudit.push({ mobileRoute: mr, overflow: ovM, broken: mImgs.broken });
      if (mr === "/") await mobPage.screenshot({ path: path.join(DEMO_SHOTS_DIR, "demo-mobile-hero.png") });
    }
    await mobCtx.close();

    console.log(
      JSON.stringify(
        {
          liveUrl: LIVE_URL,
          resumeSkillsPreview,
          pdfBytes: fs.statSync(PDF_OUT).size,
          routeAudit,
          consoleErrors,
          pageErrors,
          failedRequests,
        },
        null,
        2
      )
    );

    if (consoleErrors.length || pageErrors.length || failedRequests.length) {
      process.exitCode = 1;
    }
    if (routeAudit.some((r) => (r.status && r.status !== 200) || (r.broken && r.broken.length > 0) || r.overflow)) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
