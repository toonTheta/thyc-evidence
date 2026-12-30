import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(PW);
const BASES = { before: "http://127.0.0.1:4481", after: "http://127.0.0.1:4482" };
const SHAS = { before: process.env.BEFORE_SHA || "aa8708ca", after: process.env.AFTER_SHA || "THYC-dynamic-web-branch" };
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];

const measure = () => {
  const normalize = s => (s || "").replace(/\s+/g, " ").trim();
  const rows = Array.from(document.querySelectorAll("[data-workshop]"));
  const inventory = document.querySelector("[data-room]")?.closest("section");
  const roomHints = rows.map(r => normalize(r.querySelector('[class*="roomHint"]')?.textContent || ""));
  return {
    url: location.href,
    pathname: location.pathname,
    heading: normalize(document.querySelector("h1")?.textContent || ""),
    lead: normalize(document.querySelector(".yc-page-header__lead, .yc-lead")?.textContent || ""),
    rowCount: rows.length,
    roomHintCount: roomHints.filter(Boolean).length,
    roomHints: roomHints.filter(Boolean),
    inventoryPresent: !!inventory,
    inventoryRoomCount: document.querySelectorAll("[data-room]").length,
    inventoryText: normalize(inventory?.textContent || "").slice(0, 1200),
    metrics: Array.from(document.querySelectorAll(".yc-metric")).map(el => normalize(el.textContent)),
    firstRow: normalize(rows[0]?.textContent || "").slice(0, 400),
    overflowX: document.documentElement.scrollWidth > innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    pageHeight: document.documentElement.scrollHeight,
    bodyExcerpt: normalize(document.body.innerText).slice(0, 1600),
  };
};

const results = [];
const browser = await chromium.launch();
try {
  for (const phase of ["before", "after"]) {
    for (const { w, h } of viewports) {
      await fetch("http://127.0.0.1:8080/__control", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", locale: "th-TH" });
      const page = await context.newPage();
      const consoleErrors = [], pageErrors = [], requests = [];
      page.on("console", msg => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
      page.on("pageerror", err => pageErrors.push(String(err)));
      page.on("request", req => { if (req.url().includes("/v1/")) requests.push({ method: req.method(), url: req.url() }); });
      let error = null, topMeasure = null, inventoryMeasure = null;
      const topFile = `thyc-dynamic-${phase}-staff-top-${w}x${h}.png`;
      const invFile = `thyc-dynamic-${phase}-staff-inventory-${w}x${h}.png`;
      try {
        await page.goto(`${BASES[phase]}/staff/workshops`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector("h1", { timeout: 30000 });
        await page.waitForFunction(() => document.body.innerText.includes("Workshop และยอดจอง") && document.querySelectorAll("[data-workshop]").length > 0, null, { timeout: 20000 });
        await page.waitForTimeout(700);
        topMeasure = await page.evaluate(measure);
        await page.locator("h1").scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(HERE, "shots", topFile) });
        if (phase === "after") {
          const inventory = page.locator("[data-room]").first();
          await inventory.scrollIntoViewIfNeeded();
          await page.waitForTimeout(250);
          inventoryMeasure = await page.evaluate(measure);
          await page.screenshot({ path: path.join(HERE, "shots", invFile) });
        }
      } catch (err) {
        error = String(err);
        await page.screenshot({ path: path.join(HERE, "shots", `thyc-dynamic-${phase}-error-${w}x${h}.png`) }).catch(() => {});
      }
      const state = await (await fetch("http://127.0.0.1:8080/__state")).json();
      results.push({
        phase, tested_sha: SHAS[phase], viewport: { w, h }, topFile, inventoryFile: phase === "after" ? invFile : null,
        error, top: topMeasure, afterScroll: inventoryMeasure,
        stub_requests: state.requests.map(r => ({ method: r.method, path: r.path, status: r.status })),
        browser_requests: requests, consoleErrors, pageErrors,
      });
      console.log(`${phase} ${w}x${h} | heading="${topMeasure?.heading}" | rows=${topMeasure?.rowCount} | roomHints=${topMeasure?.roomHintCount} | inventory=${topMeasure?.inventoryPresent}/${topMeasure?.inventoryRoomCount} | overflowX=${topMeasure?.overflowX} | console=${consoleErrors.length} page=${pageErrors.length}${error ? " | ERROR " + error : ""}`);
      await context.close();
    }
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(HERE, "measurements.json"), JSON.stringify({
  manifest: { generated_at: new Date().toISOString(), before_sha: SHAS.before, after_sha: SHAS.after, synthetic_api: "http://127.0.0.1:8080", note: "Staff /staff/workshops with synthetic dynamicSeating=true catalog fixture; no production data/calls" },
  results,
}, null, 2));
console.log("done", results.length, "runs");
