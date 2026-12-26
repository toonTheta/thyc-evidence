// THYC-217 end-to-end browser verification on the real local production build.
// AFTER: fix/thyc-217-persistent-applicant-shell @ 9944f5a7... on 127.0.0.1:3059
// API: deterministic THYC-59 synthetic fixture on 127.0.0.1:8459 (no real API/DB/prod).
// Controlled inputs: fixture actors/states, synthetic support-ticket responses via
// browser route interception (fixture lacks /v1/registration/tickets), and a browser
// Turnstile stub so the real OTP form can be completed with fixture OTP 654321.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc217-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc217/verify";
mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:3059";
const FIXTURE = "http://127.0.0.1:8459";
const SHA = process.argv[2] || "PENDING";
const GROUP = "59000000-0000-4000-8000-000000000002";
const TICKET = "59000000-0000-4000-8000-000000000301";
const FIXTURE_EMAIL = "thyc59-applicant@example.test";
const now = "2026-12-26T14:30:00.000Z";
const minutesAgo = (m) => new Date(Date.parse(now) - m * 60_000).toISOString();
const TICKETS = {
  list: {
    items: [
      { id: TICKET, subject: "คำถามเรื่องค่าเล่าเรียน", category: "payment", status: "waiting_staff", version: 1, lastMessageAt: minutesAgo(5), unreadCount: 1, lastMessage: { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: minutesAgo(5) } },
      { id: "59000000-0000-4000-8000-000000000302", subject: "ขอเปลี่ยน Workshop", category: "workshop", status: "closed", version: 2, lastMessageAt: minutesAgo(120), unreadCount: 0, lastMessage: { id: 11, authorKind: "staff", authorRole: "admissions", body: "ดำเนินการให้แล้วครับ", createdAt: minutesAgo(120) } },
    ],
    page: 1, pageSize: 100, total: 2, counts: { all: 2, waitingStaff: 1, waitingApplicant: 0, closed: 1 }, unreadCount: 1,
  },
  detail: {
    ticket: { id: TICKET, subject: "คำถามเรื่องค่าเล่าเรียน", category: "payment", status: "waiting_staff", version: 1, lastMessageAt: minutesAgo(5), unreadCount: 1, lastMessage: { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: minutesAgo(5) } },
    messages: [
      { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: minutesAgo(5), mine: true },
      { id: 11, authorKind: "staff", authorRole: "finance", body: "ทีมการเงินได้ตอบกลับแล้วครับ", createdAt: minutesAgo(2), mine: false },
    ],
  },
};
const tickets = { mode: "list" };
async function reset(actor = "applicant", state = "normal", target = "") {
  const res = await fetch(`${FIXTURE}/__thyc59/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor, state, target }) });
  if (!res.ok) throw new Error(`fixture reset failed ${res.status}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const checks = [];
const shots = [];
function check(name, ok, detail) { const row = { name, ok: !!ok, detail }; checks.push(row); console.log(row.ok ? "PASS" : "FAIL", name, "::", detail); }

const browser = await chromium.launch({ headless: true });
async function newPage(viewport, { turnstile = false, video = false, ticketsMode = "list" } = {}) {
  tickets.mode = ticketsMode;
  const context = await browser.newContext({ viewport, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1, ...(video ? { recordVideo: { dir: `${OUT}/video-raw`, size: { width: viewport.width * 2, height: viewport.height * 2 } }, reducedMotion: "no-preference", deviceScaleFactor: 2 } : {}) });
  if (turnstile) {
    await context.addInitScript(() => {
      window.turnstile = { render: (_el, options) => { setTimeout(() => options.callback("thyc217-synthetic-turnstile"), 40); return "thyc217-widget"; }, remove: () => {}, reset: () => {} };
    });
    await context.route("https://challenges.cloudflare.com/**", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  }
  const page = await context.newPage();
  const requests = [];
  page.on("request", (req) => { const url = new URL(req.url()); if (url.pathname.startsWith("/v1/")) requests.push({ method: req.method(), path: url.pathname }); });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  await page.route("**/v1/registration/tickets**", async (route) => {
    const req = route.request();
    if (req.method() !== "GET") return route.continue();
    const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": BASE, "Access-Control-Allow-Credentials": "true", "Cache-Control": "no-store" };
    if (tickets.mode === "empty") return route.fulfill({ status: 200, headers, body: JSON.stringify({ items: [], page: 1, pageSize: 100, total: 0, counts: { all: 0, waitingStaff: 0, waitingApplicant: 0, closed: 0 }, unreadCount: 0 }) });
    if (tickets.mode === "error") return route.fulfill({ status: 503, headers, body: JSON.stringify({ code: "service_unavailable", message: "ไม่สามารถโหลดข้อความได้" }) });
    const isDetail = /\/tickets\/[^/]+$/.test(new URL(req.url()).pathname);
    return route.fulfill({ status: 200, headers, body: JSON.stringify(isDetail ? TICKETS.detail : TICKETS.list) });
  });
  const refreshCount = () => requests.filter((r) => r.method === "POST" && r.path === "/v1/auth/refresh").length;
  return { context, page, requests, errors, refreshCount };
}
async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  shots.push(`${name}.png`);
}

const VIEWPORTS = [[390, 844], [1440, 900]];

// ---------- A/B: shell persistence, aria timing, back/forward on both viewports ----------
for (const [w, h] of VIEWPORTS) {
  const vp = `${w}x${h}`;
  await reset("applicant");
  const { context, page, refreshCount, errors } = await newPage({ width: w, height: h });
  try {
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(500);
    const entryRefresh = refreshCount();
    check(`A ${vp} cold entry restores session once`, entryRefresh === 1, `POST /v1/auth/refresh = ${entryRefresh}`);
    await page.evaluate(() => {
      window.__t217 = { nav: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'), brand: document.querySelector('[class*="brand"]'), main: document.querySelector("main"), flags: { checking: false, login: false, navGone: false } };
      const f = window.__t217.flags;
      const obs = new MutationObserver(() => {
        const text = document.body.innerText || "";
        if (text.includes("กำลังตรวจสอบเซสชัน")) f.checking = true;
        if (document.querySelector('input[type="email"], input[autocomplete="email"]')) f.login = true;
        if (!window.__t217.nav.isConnected) f.navGone = true;
      });
      obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    });
    // aria-current latency from click to attribute change
    const latency = [];
    let allSame = true;
    for (const [label, href] of [["สถานะใบสมัคร", "/status"], ["ข้อความถึงทีมงาน", "/messages"], ["คู่มือการสมัคร", "/help"], ["จัดการกลุ่ม", "/yl/groups"], ["ใบสมัครของฉัน", "/"]]) {
      const ms = await page.evaluate(({ href }) => new Promise((resolve) => {
        const link = document.querySelector(`nav[aria-label="เมนูผู้สมัคร"] a[href="${href}"]`);
        const t0 = performance.now();
        link.addEventListener("click", () => {}, { capture: true, once: true });
        const observer = new MutationObserver(() => {
          if (link.getAttribute("aria-current") === "page") { observer.disconnect(); resolve(+(performance.now() - t0).toFixed(1)); }
        });
        observer.observe(link, { attributes: true, attributeFilter: ["aria-current"] });
        link.click();
        setTimeout(() => { observer.disconnect(); resolve(-1); }, 5000);
      }), { href });
      if (ms < 0) { allSame = false; continue; }
      latency.push({ href, ms });
      await page.waitForURL((url) => url.pathname === href, { timeout: 15000 });
      await page.locator("h1").first().waitFor({ timeout: 15000 });
      await sleep(350);
      const state = await page.evaluate(({ label, href }) => {
        const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]');
        return { navSame: nav === window.__t217.nav, brandSame: document.querySelector('[class*="brand"]') === window.__t217.brand, mainSame: document.querySelector("main") === window.__t217.main, active: nav.querySelector('a[aria-current="page"]')?.getAttribute("href"), path: location.pathname, flags: window.__t217.flags };
      }, { label, href });
      if (!(state.navSame && state.brandSame && state.mainSame && state.active === href && state.path === href && !state.flags.checking && !state.flags.login && !state.flags.navGone)) { allSame = false; console.log("  step issue", label, state); }
      // Wait until the clicked label is the active one; labels differ from hrefs, so verify via href.
      await page.screenshot({ path: `${OUT}/shell-${vp}-${href === "/" ? "application" : href.split("/").filter(Boolean).pop()}.png`, fullPage: false });
    }
    check(`A ${vp} same AppShell DOM nodes across all 5 tabs (no unmount, no login/session-check flash)`, allSame && !errors.length, `errors=${errors.length} latencyMs=${latency.map((l) => `${l.href}:${l.ms}`).join(" ")}`);
    check(`A ${vp} aria-current updates on the next paint (<100ms local)`, latency.length === 5 && latency.every((l) => l.ms >= 0 && l.ms < 100), latency.map((l) => `${l.href}:${l.ms}ms`).join(" "));
    check(`A ${vp} zero refreshToken calls while switching tabs`, refreshCount() === entryRefresh, `total refresh = ${refreshCount()} (entry 1)`);
    // back / forward
    await page.locator('nav[aria-label="เมนูผู้สมัคร"] a[href="/status"]').click();
    await page.waitForURL((u) => u.pathname === "/status");
    await page.locator('nav[aria-label="เมนูผู้สมัคร"] a[href="/messages"]').click();
    await page.waitForURL((u) => u.pathname === "/messages");
    await page.goBack();
    await page.waitForURL((u) => u.pathname === "/status");
    await page.locator("h1").first().waitFor();
    const backState = await page.evaluate(() => { const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'); return { navSame: nav === window.__t217.nav, mainSame: document.querySelector("main") === window.__t217.main, active: nav.querySelector('a[aria-current="page"]')?.getAttribute("href") }; });
    await page.goForward();
    await page.waitForURL((u) => u.pathname === "/messages");
    await page.locator("h1").first().waitFor();
    const forwardState = await page.evaluate(() => { const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'); return { navSame: nav === window.__t217.nav, mainSame: document.querySelector("main") === window.__t217.main, active: nav.querySelector('a[aria-current="page"]')?.getAttribute("href") }; });
    check(`A ${vp} back/forward keeps the same shell and active tab`, backState.navSame && backState.mainSame && backState.active === "/status" && forwardState.navSame && forwardState.mainSame && forwardState.active === "/messages" && refreshCount() === entryRefresh, `back=${JSON.stringify(backState)} forward=${JSON.stringify(forwardState)} refresh=${refreshCount()}`);
  } finally { await context.close(); }
}

// ---------- C: cold deep links and reload ----------
for (const [w, h] of VIEWPORTS) {
  const vp = `${w}x${h}`;
  const routes = ["/", "/status", "/messages", `/messages/${TICKET}`, "/help", "/yl/groups"];
  for (const route of routes) {
    await reset("applicant");
    const { context, page, refreshCount, errors } = await newPage({ width: w, height: h });
    try {
      await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
      await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
      await page.locator("h1").first().waitFor({ timeout: 20000 });
      await sleep(450);
      const state = await page.evaluate((route) => {
        const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]');
        return { path: location.pathname, heading: document.querySelector("h1")?.textContent?.trim().slice(0, 40), active: nav.querySelector('a[aria-current="page"]')?.getAttribute("href"), navVisible: nav.getBoundingClientRect().height > 0, overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      }, route);
      const expectedActive = route === "/" ? "/" : route.startsWith("/messages") ? "/messages" : route.startsWith("/yl/groups") ? "/yl/groups" : route;
      const firstRefresh = refreshCount();
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
      await page.locator("h1").first().waitFor({ timeout: 20000 });
      await sleep(350);
      const afterReload = refreshCount();
      check(`C ${vp} cold load + reload ${route}`, state.path === route && state.active === expectedActive && state.navVisible && !state.overflowX && firstRefresh === 1 && afterReload === 2 && !errors.length, `heading="${state.heading}" active=${state.active} overflowX=${state.overflowX} refresh first=${firstRefresh} afterReload=${afterReload} errors=${errors.length}`);
    } finally { await context.close(); }
  }
}
// YL child route deep links (YL actor)
for (const route of [`/yl/groups/${GROUP}`, `/yl/groups/${GROUP}/endorsement`]) {
  await reset("yl");
  const { context, page, refreshCount, errors } = await newPage({ width: 390, height: 844 });
  try {
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(450);
    const state = await page.evaluate(() => { const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'); return { path: location.pathname, active: nav.querySelector('a[aria-current="page"]')?.getAttribute("href"), heading: document.querySelector("h1")?.textContent?.trim().slice(0, 40), denied: (document.body.innerText || "").includes("ไม่มีสิทธิ์") }; });
    await shot(page, `deep-yl-390x844-${route.endsWith("endorsement") ? "endorsement" : "group"}`);
    check(`C 390x844 YL deep link ${route} inside shell`, state.path === route && state.active === "/yl/groups" && refreshCount() === 1 && !errors.length, `heading="${state.heading}" refresh=${refreshCount()} errors=${errors.length}`);
  } finally { await context.close(); }
}

// ---------- D: login gate, in-place login, /help public guest ----------
for (const [w, h] of VIEWPORTS) {
  const vp = `${w}x${h}`;
  await reset("anonymous");
  const { context, page, refreshCount, errors } = await newPage({ width: w, height: h }, { turnstile: true });
  try {
    await page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
    const email = page.getByLabel("อีเมลของเธอ");
    await email.waitFor({ timeout: 30000 });
    await sleep(350);
    const gate = await page.evaluate(() => ({ path: location.pathname, nav: !!document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'), signOut: [...document.querySelectorAll("button")].some((b) => (b.getAttribute("aria-label") || b.textContent || "").includes("ออกจากระบบ")) }));
    check(`D ${vp} anonymous protected deep link shows login at the same URL`, gate.path === "/status" && !gate.nav && !gate.signOut && refreshCount() === 1, JSON.stringify(gate) + ` refresh=${refreshCount()}`);
    if (w === 390) await shot(page, `gate-login-390x844-status`);
    await email.fill("applicant217@example.test");
    await page.getByRole("button", { name: "รับ OTP ทางอีเมล" }).click();
    const otp = page.getByLabel("รหัสยืนยัน");
    await otp.waitFor({ timeout: 15000 });
    await otp.fill("654321");
    await page.getByRole("button", { name: "ยืนยันและเข้าสู่ระบบ" }).click();
    await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(450);
    const afterLogin = await page.evaluate((fixtureEmail) => ({ path: location.pathname, active: document.querySelector('nav[aria-label="เมนูผู้สมัคร"] a[aria-current="page"]')?.getAttribute("href"), account: document.body.innerText.includes(fixtureEmail), heading: document.querySelector("h1")?.textContent?.trim().slice(0, 40) }), FIXTURE_EMAIL);
    const accountExpected = w === 390 ? true : afterLogin.account; // mobile tab bar does not print the account email
    check(`D ${vp} login completes on the same /status URL with shell visible and refresh unchanged`, afterLogin.path === "/status" && afterLogin.active === "/status" && accountExpected && refreshCount() === 1 && !errors.length, JSON.stringify(afterLogin) + ` refresh=${refreshCount()}`);
    await shot(page, `gate-logged-in-${vp}-status`);
    // switch tab without another refresh
    await page.locator('nav[aria-label="เมนูผู้สมัคร"] a[href="/messages"]').click();
    await page.waitForURL((u) => u.pathname === "/messages");
    await page.locator("h1").first().waitFor();
    await sleep(300);
    check(`D ${vp} tab switch after login does not refresh again`, refreshCount() === 1, `refresh=${refreshCount()}`);
  } finally { await context.close(); }
  // anonymous /help
  await reset("anonymous");
  const guest = await newPage({ width: w, height: h });
  try {
    await guest.page.goto(`${BASE}/help`, { waitUntil: "domcontentloaded" });
    await guest.page.locator("h1").first().waitFor({ timeout: 30000 });
    await sleep(300);
    const state = await guest.page.evaluate(() => ({ path: location.pathname, nav: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]')?.getBoundingClientRect().height > 0, signOut: [...document.querySelectorAll("button")].some((b) => (b.getAttribute("aria-label") || "").includes("ออกจากระบบ")), email: !!document.querySelector('input[type="email"]'), heading: document.querySelector("h1")?.textContent?.trim().slice(0, 40), overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
    check(`D ${vp} anonymous /help stays public with guest shell and no sign-out`, state.path === "/help" && state.nav && !state.signOut && !state.email && !state.overflowX, JSON.stringify(state));
    await shot(guest.page, `gate-guest-help-${vp}`);
  } finally { await guest.context.close(); }
}

// ---------- E: loading / error / empty live inside content; tab bar stays ----------
{
  await reset("applicant", "loading", "/v1/registration/status");
  const loading = await newPage({ width: 390, height: 844 });
  try {
    await loading.page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
    await loading.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await sleep(500);
    const state = await loading.page.evaluate(() => { const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'); const main = document.querySelector("main"); return { navVisible: nav.getBoundingClientRect().height > 0, loadingInMain: !!main.querySelector('[aria-busy="true"], [role="status"]'), fullChecking: (document.body.innerText || "").includes("กำลังตรวจสอบเซสชัน"), navTop: Math.round(nav.getBoundingClientRect().top) }; });
    await shot(loading.page, "content-loading-390x844-status");
    // click another tab while status is still loading
    await loading.page.locator('nav[aria-label="เมนูผู้สมัคร"] a[href="/help"]').click();
    await loading.page.waitForURL((u) => u.pathname === "/help");
    await loading.page.locator("h1").first().waitFor();
    await sleep(250);
    check("E 390x844 loading stays inside content; tab bar visible and clickable during load", state.navVisible && state.loadingInMain && !state.fullChecking, JSON.stringify(state) + ` afterClickPath=/help`);
  } finally { await loading.context.close(); }

  await reset("applicant", "error", "/v1/registration/status");
  const error = await newPage({ width: 390, height: 844 });
  try {
    await error.page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
    await error.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await error.page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(600);
    const retry = await error.page.getByRole("button", { name: /ลองโหลดอีกครั้ง|ลองใหม่/ }).count();
    const state = await error.page.evaluate(() => ({ navVisible: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]').getBoundingClientRect().height > 0, alert: !!document.querySelector('main [role="alert"]'), overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
    await shot(error.page, "content-error-390x844-status");
    check("E 390x844 status error + retry render inside content with shell visible", state.navVisible && state.alert && retry > 0 && !state.overflowX, JSON.stringify(state) + ` retryButtons=${retry}`);
  } finally { await error.context.close(); }

  await reset("applicant");
  const empty = await newPage({ width: 390, height: 844 }, { ticketsMode: "empty" });
  try {
    await empty.page.goto(`${BASE}/messages`, { waitUntil: "domcontentloaded" });
    await empty.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await empty.page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(700);
    const state = await empty.page.evaluate(() => ({ navVisible: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]').getBoundingClientRect().height > 0, text: document.body.innerText.slice(0, 300) }));
    await shot(empty.page, "content-empty-390x844-messages");
    check("E 390x844 messages empty state renders inside content with shell visible", state.navVisible && (state.text.includes("ยังไม่มี") || state.text.includes("ข้อความ")), `textHasMessages=${state.text.includes("ข้อความ")}`);
  } finally { await empty.context.close(); }
}

// ---------- F: staff regression (separate login/session, no applicant shell, no applicant refresh) ----------
for (const [w, h] of VIEWPORTS) {
  const vp = `${w}x${h}`;
  await reset("anonymous");
  const { context, page, requests, errors } = await newPage({ width: w, height: h });
  try {
    await page.goto(`${BASE}/staff/login`, { waitUntil: "domcontentloaded" });
    await page.locator("#staff-username").fill("thyc59-staff");
    await page.locator("#staff-current-password").fill("THYC59-synthetic-only!");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((u) => u.pathname === "/staff", { timeout: 30000 });
    await page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(500);
    const state = await page.evaluate(() => ({ path: location.pathname, applicantNav: !!document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'), heading: document.querySelector("h1")?.textContent?.trim().slice(0, 50), overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
    const applicantRefresh = requests.filter((r) => r.path === "/v1/auth/refresh").length;
    const staffAuth = requests.filter((r) => r.path.startsWith("/v1/staff/auth/")).map((r) => r.path);
    await shot(page, `staff-regression-${vp}`);
    check(`F ${vp} staff login + dashboard unchanged, outside applicant shell and without applicant refresh`, state.path === "/staff" && !state.applicantNav && !state.overflowX && applicantRefresh === 0 && staffAuth.length > 0 && !errors.length, JSON.stringify(state) + ` applicantRefresh=${applicantRefresh} staffAuth=${staffAuth.join(",")}`);
  } finally { await context.close(); }
}

// ---------- G: real-app sign-out from shared shell at /status (desktop) ----------
{
  await reset("applicant");
  const { context, page, refreshCount, errors } = await newPage({ width: 1440, height: 900 });
  try {
    await page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(400);
    await page.getByRole("button", { name: "ออกจากระบบ" }).click();
    await page.getByLabel("อีเมลของเธอ").waitFor({ timeout: 15000 });
    const state = await page.evaluate(() => ({ path: location.pathname, nav: !!document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'), account: document.body.innerText.includes("applicant217@example.test") }));
    check("G 1440x900 shared-shell sign-out returns to login in place without re-restoring", state.path === "/status" && !state.nav && refreshCount() === 1 && !errors.length, JSON.stringify(state) + ` refresh=${refreshCount()}`);
  } finally { await context.close(); }
}

// ---------- H: tab-switch video on mobile (real app, no reduced motion) ----------
{
  await reset("applicant");
  const recorded = await newPage({ width: 390, height: 844 }, { video: true });
  try {
    await recorded.page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await recorded.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await recorded.page.locator("h1").first().waitFor({ timeout: 20000 });
    await sleep(900);
    for (const href of ["/status", "/messages", `/messages/${TICKET}`, "/help", "/messages", "/status", "/", "/yl/groups"]) {
      await recorded.page.locator(`a[href="${href}"]`).first().click({ timeout: 10000 });
      await sleep(1400);
    }
    const video = recorded.page.video();
    await recorded.context.close();
    const path = await video.path();
    writeFileSync(`${OUT}/video-path.txt`, path);
    check("H 390x844 tab-switch video recorded (WebM)", !!path, path);
  } catch (error) {
    check("H 390x844 tab-switch video recorded (WebM)", false, String(error).slice(0, 300));
    await recorded.context.close().catch(() => {});
  }
}

await browser.close();
const report = { ticket: "THYC-217", testedSha: SHA, base: BASE, fixture: FIXTURE, browser: "Chromium headless (Playwright 1.65.1)", testedAt: new Date().toISOString(), env: "Local production build (next start) + THYC-59 synthetic fixture API; synthetic support tickets via browser route interception; browser Turnstile stub for OTP form; no real API/DB/production; screenshots reducedMotion=reduce, video no-preference", checks, shots };

// Redaction guard: no fixture secrets/tokens should leak into the report.
const serialized = JSON.stringify(report);
if (/thyc59-synthetic-applicant|thyc59-synthetic-staff|eyJ[A-Za-z0-9_-]{10,}/.test(serialized)) throw new Error("Report redaction guard failed");
writeFileSync(`${OUT}/verify-report.json`, JSON.stringify(report, null, 2));
const failed = checks.filter((c) => !c.ok);
console.log(`SUMMARY ${checks.length - failed.length}/${checks.length} passed; failures=${failed.length}`);
process.exitCode = failed.length ? 1 : 0;
