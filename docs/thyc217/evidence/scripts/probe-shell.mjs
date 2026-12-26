// THYC-217 real-app shell probe.
// Usage: node probe-shell.mjs <scope: before|after> <baseUrl> <sha>
// Local Next dev/build + THYC-59 synthetic fixture API on 8459. Support tickets
// are intercepted in-browser with synthetic payloads because the fixture server
// does not implement /v1/registration/tickets. No real API, DB or production.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc217-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const [scope, base, sha] = process.argv.slice(2);
if (!["before", "after"].includes(scope) || !base || !sha) throw new Error("usage: probe-shell.mjs before|after <base> <sha>");
const OUT = `/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc217/${scope}`;
mkdirSync(OUT, { recursive: true });
const FIXTURE = "http://127.0.0.1:8459";
const now = "2026-12-26T14:30:00.000Z";
const minutesAgo = (m) => new Date(Date.parse(now) - m * 60_000).toISOString();
const TICKET_LIST = {
  items: [
    { id: "59000000-0000-4000-8000-000000000301", subject: "คำถามเรื่องค่าเล่าเรียน", category: "payment", status: "waiting_staff", version: 1, lastMessageAt: minutesAgo(5), unreadCount: 1, lastMessage: { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: minutesAgo(5) } },
    { id: "59000000-0000-4000-8000-000000000302", subject: "ขอเปลี่ยน Workshop", category: "workshop", status: "closed", version: 2, lastMessageAt: minutesAgo(120), unreadCount: 0, lastMessage: { id: 11, authorKind: "staff", authorRole: "admissions", body: "ดำเนินการให้แล้วครับ", createdAt: minutesAgo(120) } },
  ],
  page: 1, pageSize: 100, total: 2, counts: { all: 2, waitingStaff: 1, waitingApplicant: 0, closed: 1 }, unreadCount: 1,
};
const TICKET_DETAIL = {
  ticket: TICKET_LIST.items[0],
  messages: [
    { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: minutesAgo(5), mine: true },
    { id: 11, authorKind: "staff", authorRole: "finance", body: "ทีมการเงินได้ตอบกลับแล้วครับ", createdAt: minutesAgo(2), mine: false },
  ],
};

async function resetFixture() {
  const res = await fetch(`${FIXTURE}/__thyc59/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "applicant", state: "normal" }) });
  if (!res.ok) throw new Error(`fixture reset failed ${res.status}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TABS = [
  { key: "application", label: "ใบสมัคร", href: "/" },
  { key: "status", label: "สถานะ", href: "/status" },
  { key: "messages", label: "ข้อความ", href: "/messages" },
  { key: "guide", label: "คู่มือ", href: "/help" },
  { key: "groups", label: "จัดการกลุ่ม", href: "/yl/groups" },
  { key: "messages-again", label: "ข้อความ", href: "/messages" },
  { key: "status-again", label: "สถานะ", href: "/status" },
  { key: "application-again", label: "ใบสมัคร", href: "/" },
];

const report = { ticket: "THYC-217", scope, base, testedSha: sha, testedAt: new Date().toISOString(), viewports: {}, nav: null, video: null };

const browser = await chromium.launch({ headless: true });
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const vp = `${w}x${h}`;
  await resetFixture();
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  const page = await context.newPage();
  const refreshCalls = [];
  page.on("request", (req) => { if (req.method() === "POST" && req.url().includes("/v1/auth/refresh")) refreshCalls.push({ at: Date.now(), url: req.url() }); });
  await page.route("**/v1/registration/tickets**", async (route) => {
    const req = route.request();
    if (req.method() !== "GET") return route.continue();
    const url = new URL(req.url());
    const isDetail = /\/tickets\/[^/]+$/.test(url.pathname);
    const body = isDetail ? TICKET_DETAIL : TICKET_LIST;
    await route.fulfill({ status: 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Cache-Control": "no-store" }, body: JSON.stringify(body) });
  });
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 200)));

  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 45000 });
  await page.locator("h1").first().waitFor({ timeout: 30000 });
  await sleep(700);
  const refreshAfterEntry = refreshCalls.length;
  const navSelector = 'nav[aria-label="เมนูผู้สมัคร"]';
  const brandSelector = '[class*="brand"]';
  await page.evaluate(({ navSelector, brandSelector }) => {
    const nav = document.querySelector(navSelector);
    const brand = document.querySelector(brandSelector);
    const main = document.querySelector("main");
    window.__probe = { nav, brand, main };
    window.__frames = [];
    window.__observer = new MutationObserver(() => {
      const text = document.body.innerText || "";
      const f = window.__frames[window.__frames.length - 1];
      if (!f) return;
      if (text.includes("กำลังตรวจสอบเซสชัน")) f.checkingText = true;
      if (document.querySelector('input[type="email"], input[autocomplete="email"]')) f.loginVisible = true;
      if (!nav.isConnected) f.navDisconnected = true;
      if (!brand.isConnected) f.brandDisconnected = true;
    });
    window.__observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    const tick = () => {
      const f = window.__frames[window.__frames.length - 1];
      if (f && window.__probe.nav && !window.__probe.nav.isConnected) f.navDisconnected = true;
      if (f && window.__probe.brand && !window.__probe.brand.isConnected) f.brandDisconnected = true;
      window.__probe.raf = requestAnimationFrame(tick);
    };
    window.__probe.raf = requestAnimationFrame(tick);
  }, { navSelector, brandSelector });

  report.viewports[vp] = { refreshAfterEntry, tabs: [] };
  let stepIndex = 0;
  for (const tab of TABS) {
    stepIndex += 1;
    const before = refreshCalls.length;
    await page.evaluate(() => {
      window.__frames.push({ checkingText: false, loginVisible: false, navDisconnected: false, brandDisconnected: false });
    });
    const link = page.locator(`${navSelector} a[href="${tab.href}"]`).first();
    // Desktop sidebar contains the same labels; aria-label keeps the selector stable.
    await link.click();
    const immediate = await page.evaluate((href) => {
      const nav = document.querySelector('nav[aria-label="menubar"], nav[aria-label="เมนูผู้สมัคร"]');
      const current = nav?.querySelector('a[aria-current="page"]');
      const main = document.querySelector("main");
      const running = (document.getAnimations?.() || []).filter((a) => a.animationName === "pageIn" && a.playState === "running").length;
      const text = document.body.innerText || "";
      return { currentHref: current?.getAttribute("href") ?? null, checkingText: text.includes("กำลังตรวจสอบเซสชัน"), pageInRunning: running, mainHasShell: !!main };
    }, tab.href);
    try {
      await page.waitForURL((url) => url.pathname === tab.href, { timeout: 25000 });
    } catch { /* before/after both should navigate; recorded below */ }
    // Wait for content heading in the new route to settle.
    await page.locator("h1").first().waitFor({ timeout: 30000 });
    await sleep(700);
    const after = await page.evaluate((href) => {
      const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]');
      const brand = document.querySelector('[class*="brand"]');
      const current = nav?.querySelector('a[aria-current="page"]');
      const frames = window.__frames;
      const any = (key) => frames.some((f) => f[key]);
      const main = document.querySelector("main");
      const h1 = document.querySelector("h1")?.textContent?.trim() ?? "";
      return {
        path: location.pathname,
        navSameNode: nav === window.__probe.nav,
        brandSameNode: brand === window.__probe.brand,
        mainSameNode: main === window.__probe.main,
        currentHref: current?.getAttribute("href") ?? null,
        checkingSeen: any("checkingText"),
        loginSeen: any("loginVisible"),
        navDisconnectedSeen: any("navDisconnected"),
        brandDisconnectedSeen: any("brandDisconnected"),
        pageInRunning: (document.getAnimations?.() || []).filter((a) => a.animationName === "pageIn" && a.playState === "running").length,
        heading: h1.slice(0, 80),
        navRect: (() => { const r = nav?.getBoundingClientRect(); return r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null; })(),
        h1Top: Math.round(document.querySelector("h1")?.getBoundingClientRect().top ?? -1),
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      };
    }, tab.href);
    const refreshDuring = refreshCalls.length - before;
    const file = `${scope}-${String(stepIndex).padStart(2, "0")}-${tab.key}-${vp}.png`;
    await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
    const row = { step: stepIndex, tab: tab.label, href: tab.href, immediate, after, refreshDuring, file };
    report.viewports[vp].tabs.push(row);
    console.log(scope, vp, `#${stepIndex}`, tab.label, "->", after.path, "navSame=", after.navSameNode, "brandSame=", after.brandSameNode, "current=", after.currentHref, "checking=", after.checkingSeen, "login=", after.loginSeen, "refreshDuring=", refreshDuring, "immediateCurrent=", immediate.currentHref, "pageIn(running)=", immediate.pageInRunning);
  }
  report.viewports[vp].refreshTotal = refreshCalls.length;
  report.viewports[vp].pageErrors = pageErrors;
  await context.close();
}

// Optional WebM recording of one tab-switching pass on mobile (real app, same interception).
if (process.env.RECORD_VIDEO === "1") {
  await resetFixture();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "no-preference", deviceScaleFactor: 2, recordVideo: { dir: `${OUT}/video-raw`, size: { width: 780, height: 1688 } } });
  const page = await context.newPage();
  await page.route("**/v1/registration/tickets**", async (route) => {
    const req = route.request();
    if (req.method() !== "GET") return route.continue();
    const isDetail = /\/tickets\/[^/]+$/.test(new URL(req.url()).pathname);
    await route.fulfill({ status: 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Cache-Control": "no-store" }, body: JSON.stringify(isDetail ? TICKET_DETAIL : TICKET_LIST) });
  });
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 45000 });
  await page.locator("h1").first().waitFor({ timeout: 30000 });
  await sleep(900);
  try {
    for (const href of ["/status", "/messages", "/messages/59000000-0000-4000-8000-000000000301", "/help", "/messages", "/status", "/", "/yl/groups"]) {
      await page.locator(`a[href="${href}"]`).first().click({ timeout: 10000 });
      await sleep(1400);
    }
    const video = page.video();
    await context.close();
    report.video = await video.path();
  } catch (error) {
    report.videoError = String(error).slice(0, 400);
    await context.close().catch(() => {});
  }
}

await browser.close();
writeFileSync(`${OUT}/probe-${scope}.json`, JSON.stringify(report, null, 2));
console.log("REPORT", `${OUT}/probe-${scope}.json`);
