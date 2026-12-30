import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(PW);
const BASE = "http://127.0.0.1:4482";
const BEFORE_SHA = process.env.BEFORE_SHA || "aa8708ca";
const AFTER_SHA = process.env.AFTER_SHA || "THYC-dynamic-web-branch";
const OLD = JSON.parse(fs.readFileSync(process.env.OLD_MEASUREMENTS || path.join(HERE, "measurements.json"), "utf8"));
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];

const staffMeasure = () => {
  const normalize = s => (s || "").replace(/\s+/g, " ").trim();
  const rows = Array.from(document.querySelectorAll("[data-workshop]"));
  const inventory = document.querySelector("[data-room]")?.closest("section");
  const roomHints = rows.map(r => normalize(r.querySelector('[class*="roomHint"]')?.textContent || ""));
  return {
    url: location.href, pathname: location.pathname,
    heading: normalize(document.querySelector("h1")?.textContent || ""),
    lead: normalize(document.querySelector(".yc-page-header__lead, .yc-lead")?.textContent || ""),
    rowCount: rows.length, roomHintCount: roomHints.filter(Boolean).length, roomHints: roomHints.filter(Boolean),
    inventoryPresent: !!inventory, inventoryRoomCount: document.querySelectorAll("[data-room]").length,
    inventoryText: normalize(inventory?.textContent || "").slice(0, 1200),
    metrics: Array.from(document.querySelectorAll(".yc-metric")).map(el => normalize(el.textContent)),
    firstRow: normalize(rows[0]?.textContent || "").slice(0, 400),
    overflowX: document.documentElement.scrollWidth > innerWidth, scrollWidth: document.documentElement.scrollWidth, innerWidth,
    pageHeight: document.documentElement.scrollHeight, bodyExcerpt: normalize(document.body.innerText).slice(0, 1600),
  };
};
const publicMeasure = () => {
  const normalize = s => (s || "").replace(/\s+/g, " ").trim();
  const roomLeak = () => {
    const text = document.body.innerText;
    const names = ["David1", "David2", "Avana Church", "Nazareth", "Bethlehem", "Bethel", "Jerusalem", "GrandPark main", "GP06+TV", "A003+TV", "ห้องที่จัดให้"];
    return names.filter(name => text.includes(name));
  };
  const radios = Array.from(document.querySelectorAll('input[type="radio"]'));
  const fullCards = Array.from(document.querySelectorAll('[data-state="full"]'));
  return {
    url: location.href, pathname: location.pathname,
    heading: normalize(document.querySelector("h1, h2")?.textContent || ""),
    radioCount: radios.length,
    disabledRadioCount: radios.filter(r => r.disabled).length,
    fullCardCount: fullCards.length,
    fullCardText: normalize(fullCards[0]?.textContent || "").slice(0, 300),
    fullRadioDisabled: fullCards.length ? !!fullCards[0].querySelector("input[type=radio]")?.disabled : null,
    dynamicNote: normalize(Array.from(document.querySelectorAll(".field-hint")).map(el => el.textContent).find(t => t && t.includes("ระบบจัดสรรห้อง")) || ""),
    fullBadgePresent: Array.from(document.querySelectorAll("span")).some(el => normalize(el.textContent) === "เต็ม"),
    roomNamesVisible: roomLeak(),
    overflowX: document.documentElement.scrollWidth > innerWidth,
    scrollWidth: document.documentElement.scrollWidth, innerWidth, pageHeight: document.documentElement.scrollHeight,
    bodyExcerpt: normalize(document.body.innerText).slice(0, 1800),
  };
};
const ylMeasure = () => {
  const normalize = s => (s || "").replace(/\s+/g, " ").trim();
  const roomLeak = () => {
    const text = document.body.innerText;
    const names = ["David1", "David2", "Avana Church", "Nazareth", "Bethlehem", "Bethel", "Jerusalem", "GrandPark main", "GP06+TV", "A003+TV", "ห้องที่จัดให้"];
    return names.filter(name => text.includes(name));
  };
  const radios = Array.from(document.querySelectorAll('input[type="radio"]'));
  const text = normalize(document.body.innerText);
  return {
    url: location.href, pathname: location.pathname,
    heading: normalize(document.querySelector("h1")?.textContent || ""),
    radioCount: radios.length,
    disabledRadioCount: radios.filter(r => r.disabled).length,
    dynamicGuidance: text.includes("รอบนี้จัดสรรห้องอัตโนมัติตามยอดจอง"),
    fullOptionPresent: text.includes("เต็ม"),
    roomNamesVisible: roomLeak(),
    overflowX: document.documentElement.scrollWidth > innerWidth,
    scrollWidth: document.documentElement.scrollWidth, innerWidth, pageHeight: document.documentElement.scrollHeight,
    bodyExcerpt: text.slice(0, 1800),
  };
};

const browser = await chromium.launch();
const results = [];
try {
  // Staff after — recapture at final head with same synthetic staff fixture as before.
  for (const { w, h } of viewports) {
    await fetch("http://127.0.0.1:8080/__control", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", locale: "th-TH" });
    const page = await context.newPage();
    const consoleErrors = [], pageErrors = [], browserRequests = [];
    page.on("console", msg => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    page.on("pageerror", err => pageErrors.push(String(err)));
    page.on("request", req => { if (req.url().includes("/v1/")) browserRequests.push({ method: req.method(), url: req.url() }); });
    let error = null, topMeasure = null, inventoryMeasure = null;
    const topFile = `thyc-dynamic-after-staff-top-${w}x${h}.png`;
    const invFile = `thyc-dynamic-after-staff-inventory-${w}x${h}.png`;
    try {
      await page.goto(`${BASE}/staff/workshops`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("h1", { timeout: 30000 });
      await page.waitForFunction(() => document.body.innerText.includes("Workshop และยอดจอง") && document.querySelectorAll("[data-workshop]").length > 0, null, { timeout: 20000 });
      await page.waitForTimeout(700);
      topMeasure = await page.evaluate(staffMeasure);
      await page.locator("h1").scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(HERE, "shots", topFile) });
      await page.locator("[data-room]").first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      inventoryMeasure = await page.evaluate(staffMeasure);
      await page.screenshot({ path: path.join(HERE, "shots", invFile) });
    } catch (err) {
      error = String(err);
    }
    const state = await (await fetch("http://127.0.0.1:8080/__state")).json();
    results.push({
      phase: "after", role: "staff", tested_sha: AFTER_SHA, viewport: { w, h }, topFile, inventoryFile: invFile,
      error, top: topMeasure, afterScroll: inventoryMeasure,
      stub_requests: state.requests.map(r => ({ method: r.method, path: r.path, status: r.status })),
      browser_requests: browserRequests, consoleErrors, pageErrors,
    });
    console.log(`staff ${w}x${h} | rows=${topMeasure?.rowCount} | roomHints=${topMeasure?.roomHintCount} | inventory=${topMeasure?.inventoryPresent}/${topMeasure?.inventoryRoomCount} | overflowX=${topMeasure?.overflowX} | console=${consoleErrors.length} page=${pageErrors.length}${error ? " | ERROR " + error : ""}`);
    await context.close();
  }

  // Applicant workshop step.
  for (const { w, h } of viewports) {
    await fetch("http://127.0.0.1:8080/__control", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", locale: "th-TH" });
    const page = await context.newPage();
    const consoleErrors = [], pageErrors = [], browserRequests = [];
    page.on("console", msg => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    page.on("pageerror", err => pageErrors.push(String(err)));
    page.on("request", req => { if (req.url().includes("/v1/")) browserRequests.push({ method: req.method(), url: req.url() }); });
    let error = null, topMeasure = null, fullMeasure = null;
    const topFile = `thyc-dynamic-after-applicant-workshop-${w}x${h}.png`;
    const fullFile = `thyc-dynamic-after-applicant-full-${w}x${h}.png`;
    try {
      await page.goto(`${BASE}/?step=2`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelectorAll(".workshop-card").length > 0, null, { timeout: 30000 });
      await page.waitForTimeout(700);
      topMeasure = await page.evaluate(publicMeasure);
      await page.screenshot({ path: path.join(HERE, "shots", topFile) });
      const full = page.locator('[data-state="full"]').first();
      if (await full.count()) {
        await full.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(300);
        fullMeasure = await page.evaluate(publicMeasure);
        await page.screenshot({ path: path.join(HERE, "shots", fullFile) });
      }
    } catch (err) {
      error = String(err);
      await page.screenshot({ path: path.join(HERE, "shots", `thyc-dynamic-after-applicant-error-${w}x${h}.png`) }).catch(() => {});
    }
    const state = await (await fetch("http://127.0.0.1:8080/__state")).json();
    results.push({
      phase: "after", role: "applicant", tested_sha: AFTER_SHA, viewport: { w, h }, topFile, fullFile,
      error, top: topMeasure, fullCard: fullMeasure,
      stub_requests: state.requests.map(r => ({ method: r.method, path: r.path, status: r.status })),
      browser_requests: browserRequests, consoleErrors, pageErrors,
    });
    console.log(`applicant ${w}x${h} | radios=${topMeasure?.radioCount} disabled=${topMeasure?.disabledRadioCount} full=${topMeasure?.fullCardCount} fullDisabled=${topMeasure?.fullRadioDisabled} leak=${JSON.stringify(topMeasure?.roomNamesVisible)} | overflowX=${topMeasure?.overflowX} | console=${consoleErrors.length} page=${pageErrors.length}${error ? " | ERROR " + error : ""}`);
    await context.close();
  }

  // YL delegated workshop editor.
  for (const { w, h } of viewports) {
    await fetch("http://127.0.0.1:8080/__control", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", locale: "th-TH" });
    const page = await context.newPage();
    const consoleErrors = [], pageErrors = [], browserRequests = [];
    page.on("console", msg => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    page.on("pageerror", err => pageErrors.push(String(err)));
    page.on("request", req => { if (req.url().includes("/v1/")) browserRequests.push({ method: req.method(), url: req.url() }); });
    let error = null, topMeasure = null;
    const topFile = `thyc-dynamic-after-yl-editor-${w}x${h}.png`;
    try {
      await page.goto(`${BASE}/yl/groups/g-synthetic-235/members/u-member-synthetic/workshops`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.body.innerText.includes("รอบนี้จัดสรรห้องอัตโนมัติตามยอดจอง") && document.querySelectorAll('input[type="radio"]').length > 0, null, { timeout: 30000 });
      await page.waitForTimeout(700);
      topMeasure = await page.evaluate(ylMeasure);
      await page.screenshot({ path: path.join(HERE, "shots", topFile) });
    } catch (err) {
      error = String(err);
      await page.screenshot({ path: path.join(HERE, "shots", `thyc-dynamic-after-yl-error-${w}x${h}.png`) }).catch(() => {});
    }
    const state = await (await fetch("http://127.0.0.1:8080/__state")).json();
    results.push({
      phase: "after", role: "yl", tested_sha: AFTER_SHA, viewport: { w, h }, topFile,
      error, top: topMeasure,
      stub_requests: state.requests.map(r => ({ method: r.method, path: r.path, status: r.status })),
      browser_requests: browserRequests, consoleErrors, pageErrors,
    });
    console.log(`yl ${w}x${h} | radios=${topMeasure?.radioCount} disabled=${topMeasure?.disabledRadioCount} guidance=${topMeasure?.dynamicGuidance} full=${topMeasure?.fullOptionPresent} leak=${JSON.stringify(topMeasure?.roomNamesVisible)} | overflowX=${topMeasure?.overflowX} | console=${consoleErrors.length} page=${pageErrors.length}${error ? " | ERROR " + error : ""}`);
    await context.close();
  }
} finally { await browser.close(); }
const beforeResults = (OLD.results || []).filter(r => r.phase === "before");
fs.writeFileSync(path.join(HERE, "measurements.json"), JSON.stringify({
  manifest: {
    generated_at: new Date().toISOString(),
    before_sha: BEFORE_SHA,
    after_sha: AFTER_SHA,
    synthetic_api: "http://127.0.0.1:8080",
    note: "Staff /staff/workshops, applicant /?step=2 workshop step, and YL delegated workshop editor with synthetic dynamicSeating=true fixtures (no production data/calls); before results/screenshots from main aa8708ca retained.",
  },
  results: [...beforeResults, ...results],
}, null, 2));
console.log("done", results.length, "runs +", beforeResults.length, "before runs");
