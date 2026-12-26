// THYC-217 addendum AC3: exact-timestamp check for /messages -> /help (390x844, normal motion).
// Real local production build (SHA 9944f5a7) + THYC-59 synthetic fixture API.
// Support tickets are synthetic browser route interception (fixture lacks /v1/registration/tickets).
// No real API/DB/production. Frames come from CDP Page.startScreencast (epoch ms); DOM state is
// sampled every requestAnimationFrame using performance.timeOrigin + performance.now (same wall clock).
import { writeFileSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc217-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc217/addendum";
const FRAMES = `${OUT}/ac3-frames`;
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });
const BASE = "http://127.0.0.1:3059";
const FIXTURE = "http://127.0.0.1:8459";
const SHA = "9944f5a7f347db7eaee911d564e451b62abce1e0";
const now = "2026-12-26T14:30:00.000Z";
const ago = (m) => new Date(Date.parse(now) - m * 60000).toISOString();
const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": BASE, "Access-Control-Allow-Credentials": "true", "Cache-Control": "no-store" };
const list = { items: [{ id: "59000000-0000-4000-8000-000000000301", subject: "คำถามเรื่องค่าเล่าเรียน", category: "payment", status: "waiting_staff", version: 1, lastMessageAt: ago(5), unreadCount: 1, lastMessage: { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: ago(5) } }], page: 1, pageSize: 100, total: 1, counts: { all: 1, waitingStaff: 1, waitingApplicant: 0, closed: 0 }, unreadCount: 1 };

async function reset() {
  const res = await fetch(`${FIXTURE}/__thyc59/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "applicant", state: "normal" }) });
  if (!res.ok) throw new Error(`reset failed ${res.status}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await reset();
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "th-TH", timezoneId: "Asia/Bangkok", deviceScaleFactor: 1 });
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 200)));
await page.route("**/v1/registration/tickets**", (route) => route.request().method() === "GET" ? route.fulfill({ status: 200, headers, body: JSON.stringify(list) }) : route.continue());
await page.goto(`${BASE}/messages`, { waitUntil: "domcontentloaded" });
await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
await page.locator("h1").first().waitFor({ timeout: 20000 });
await sleep(800);

const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on("Page.screencastFrame", async (event) => {
  frames.push({ epochMs: Math.round(event.metadata.timestamp * 1000), sessionId: event.sessionId, data: event.data });
  try { await cdp.send("Page.screencastFrameAck", { sessionId: event.sessionId }); } catch {}
});
await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1, maxWidth: 390, maxHeight: 844 });

await page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]');
  window.__t217 = { nav, main: document.querySelector("main"), samples: [], running: true };
  const sample = () => {
    if (!window.__t217.running) return;
    const now = performance.timeOrigin + performance.now();
    const activeEl = nav.querySelector('a[aria-current="page"]');
    const helpEl = nav.querySelector('a[href="/help"]');
    const msgEl = nav.querySelector('a[href="/messages"]');
    const h1 = document.querySelector("h1");
    const cs = (el, prop) => el ? getComputedStyle(el)[prop] : null;
    window.__t217.samples.push({
      epochMs: +now.toFixed(1),
      path: location.pathname,
      active: activeEl?.getAttribute("href") ?? null,
      heading: h1?.textContent?.trim().slice(0, 40) ?? null,
      helpColor: cs(helpEl, "color"),
      msgColor: cs(msgEl, "color"),
      helpBeforeOpacity: helpEl ? getComputedStyle(helpEl, "::before").opacity : null,
      msgBeforeOpacity: msgEl ? getComputedStyle(msgEl, "::before").opacity : null,
      navItemTransition: cs(helpEl, "transitionDuration"),
      navSame: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]') === window.__t217.nav,
      mainSame: document.querySelector("main") === window.__t217.main,
      pageIn: (document.getAnimations?.() || []).filter((a) => a.animationName === "pageIn" && a.playState === "running").length,
    });
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
});
await sleep(120);
const clickAt = await page.evaluate(() => performance.timeOrigin + performance.now());
await page.locator('nav[aria-label="เมนูผู้สมัคร"] a[href="/help"]').click();
await sleep(1500);
await page.evaluate(() => { window.__t217.running = false; });
const data = await page.evaluate(() => window.__t217.samples);
try { await cdp.send("Page.stopScreencast"); } catch {}

const guideIdx = data.findIndex((s) => s.path === "/help");
const guideTime = guideIdx >= 0 ? data[guideIdx].epochMs : null;
const mismatch = data.filter((s) => (s.path === "/help" || s.heading === "ขั้นตอนการสมัคร YC Camp") && s.active !== "/help");
const changed = [];
let prevKey = null;
for (const s of data) { const key = `${s.path}|${s.active}|${s.heading}`; if (key !== prevKey) { changed.push({ epochMs: s.epochMs, path: s.path, active: s.active, heading: s.heading }); prevKey = key; } }

let keyFrame = null;
const frameRows = frames.map((f, i) => {
  const file = `ac3-frames/frame-${String(i).padStart(3, "0")}-t${f.epochMs}.png`;
  writeFileSync(`${OUT}/${file}`, Buffer.from(f.data, "base64"));
  const before = [...data].reverse().find((s) => s.epochMs <= f.epochMs) ?? null;
  const after = data.find((s) => s.epochMs >= f.epochMs) ?? null;
  const row = {
    i, epochMs: f.epochMs, deltaMs: guideTime === null ? null : +(f.epochMs - guideTime).toFixed(1), file,
    domBefore: before ? { epochMs: before.epochMs, active: before.active, heading: before.heading, path: before.path, helpColor: before.helpColor, msgColor: before.msgColor, helpBeforeOpacity: before.helpBeforeOpacity, msgBeforeOpacity: before.msgBeforeOpacity } : null,
    domAfter: after ? { epochMs: after.epochMs, active: after.active, heading: after.heading, path: after.path } : null,
  };
  return row;
});
if (guideTime !== null) {
  // Frame closest to +12 ms after the DOM commit: heading already guide, visual color fade just started.
  keyFrame = frameRows.filter((f) => f.deltaMs !== null).sort((a, b) => Math.abs(a.deltaMs - 12) - Math.abs(b.deltaMs - 12))[0] ?? null;
  if (keyFrame) copyFileSync(`${OUT}/${keyFrame.file}`, `${OUT}/ac3-frame-guide-visible-aria-current-help-390x844.png`);
  const settled = frameRows.filter((f) => f.deltaMs !== null && f.deltaMs > 180).sort((a, b) => a.deltaMs - b.deltaMs)[0];
  if (settled) copyFileSync(`${OUT}/${settled.file}`, `${OUT}/ac3-frame-guide-settled-390x844.png`);
}
const report = {
  ticket: "THYC-217", check: "AC3 exact-timestamp sync /messages -> /help", testedSha: SHA, testedAt: new Date().toISOString(),
  browser: "Chromium headless (Playwright 1.65.1)", viewport: "390x844", reducedMotion: "no-preference",
  env: "Real local production build + THYC-59 synthetic fixture API; support ticket list injected via browser route interception; no real API/DB/prod",
  clock: "DOM sample epochMs = performance.timeOrigin + performance.now(); frame epochMs = CDP Page.screencastFrame metadata.timestamp * 1000 (same wall clock)",
  clickAtEpochMs: +clickAt.toFixed(1), guideFirstSeenEpochMs: guideTime, sampleCount: data.length,
  domMismatchCount: mismatch.length, domMismatchSamples: mismatch.slice(0, 3), changed,
  navItemTransitionDuration: data[guideIdx]?.navItemTransition ?? null,
  cssNote: "aria-current flips at the same rAF as pathname and h1. The tab label/icon color uses the existing 150ms --yc-motion-duration-fast transition, so a frame captured just after commit still shows the old tab color fading out while aria-current is already /help.",
  keyFrame,
  settledFrame: frameRows.filter((f) => f.deltaMs !== null && f.deltaMs > 180).sort((a, b) => a.deltaMs - b.deltaMs)[0] ?? null,
  frames: frameRows,
  samples: data,
  pageErrors,
};
writeFileSync(`${OUT}/ac3-timing.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ testedSha: SHA, sampleCount: data.length, domMismatchCount: mismatch.length, changed, guideFirstSeenEpochMs: guideTime, keyFrame: keyFrame && { epochMs: keyFrame.epochMs, deltaMs: keyFrame.deltaMs, domBefore: keyFrame.domBefore, domAfter: keyFrame.domAfter }, file: "addendum/ac3-frame-guide-visible-aria-current-help-390x844.png" }, null, 2));
await context.close();
await browser.close();
