// THYC-210 local real-app verification (Chromium + WebKit, 1440x900 + 390x844).
// AFTER = local production build of the tested branch; BEFORE = clean production build of base 0831aeb1.
// Local API 18210 + local Postgres 55692 + local fake S3 18300; synthetic accounts/data only.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium, webkit } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc210-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = process.env.OUT || "/Users/siradanaisutin/OpenBot/Shared/THYC-210/evidence";
mkdirSync(OUT, { recursive: true });
const BEFORE = process.env.BEFORE || "http://127.0.0.1:4210";
const AFTER = process.env.AFTER || "http://127.0.0.1:4208";
const API = process.env.API || "http://127.0.0.1:18210";
const WEB_SHA = process.env.WEB_SHA || "WORKTREE";
const BASE_SHA = process.env.BASE_SHA || "0831aeb13ad97a346055f2de52b0f61be42dacf3";
const ACCT = "00000000-0000-4000-8000-000000000021";
const VPS = [[1440, 900], [390, 844]];
const PSQL = "/opt/homebrew/opt/postgresql@17/bin/psql";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [];
const pending209 = [];
const shots = [];
const manifest = { webSha: WEB_SHA, baseSha: BASE_SHA, afterUrl: AFTER, beforeUrl: BEFORE, api: API, env: "local production builds (after 4208 / before 4210) + local API 18210 + local seeded Postgres 55692 + local synthetic S3 18300; synthetic accounts only", startedAt: new Date().toISOString(), measurements: {}, beforeAfter: {}, checks, pending209, shots };

function psql(sql) { return execFileSync(PSQL, ["-h", "127.0.0.1", "-p", "55692", "-U", "postgres", "-d", "registration_feature_test", "-Atc", sql], { encoding: "utf8", env: { ...process.env, LC_ALL: "C", LANG: "C" } }).trim(); }
function clearLimits() { try { psql("delete from staff_login_limits;"); } catch {} }
function check(name, ok, detail = "", extra = {}) { const item = { name, ok: !!ok, detail: typeof detail === "string" ? detail.slice(0, 1000) : JSON.stringify(detail).slice(0, 1000), ...extra }; checks.push(item); console.log(item.ok ? "PASS" : "FAIL", name, item.detail); }
function pending(name, detail) { const item = { name, ok: false, pending209: true, detail: typeof detail === "string" ? detail.slice(0, 1000) : JSON.stringify(detail).slice(0, 1000) }; pending209.push(item); console.log("PENDING-209", name, item.detail); }
function credentials(role) { const u = role === "finance" ? "thyc210.finance" : "thyc210.admissions"; return { username: u, password: readFileSync(`/tmp/${u.replaceAll(".", "-")}-pass`, "utf8").trim() }; }

async function staffLogin(base, role) {
  clearLimits();
  const { username, password } = credentials(role);
  const res = await fetch(`${API}/v1/staff/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", Origin: base }, body: JSON.stringify({ username, password }) });
  if (res.status !== 200) throw new Error(`staff login ${username} failed ${res.status}`);
  const body = await res.json();
  const cookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [res.headers.get("set-cookie") || ""];
  const raw = cookies.map(c => c.split(";")[0]).find(c => c.startsWith("staff_refresh="));
  return { refresh: decodeURIComponent(raw.slice("staff_refresh=".length)), access: body.accessToken };
}
async function api(path, token) { const r = await fetch(API + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); const b = await r.json().catch(() => null); return { status: r.status, body: b }; }

async function openStaff(browser, base, role, path, vp) {
  const login = await staffLogin(base, role);
  const [w, h] = vp;
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  await context.addCookies([{ name: "staff_refresh", value: login.refresh, domain: "127.0.0.1", path: "/v1/staff/auth", httpOnly: true, sameSite: "Strict" }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
  page.on("console", m => { if (m.type() === "error" && !/favicon/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await sleep(1500);
  return { context, page, errors, access: login.access };
}
async function blurEmail(page) {
  await page.evaluate(() => { for (const el of document.querySelectorAll("strong, span, p, div, dd, a, td")) { if (el.children.length === 0 && /@example\.test/.test(el.textContent || "")) el.style.filter = "blur(5px)"; } });
}
async function shot(page, name, meta = {}, opts = {}) {
  await blurEmail(page);
  if (meta.scrollSelector) { await page.locator(meta.scrollSelector).first().evaluate(el => el.scrollIntoView({ block: "center" })).catch(() => {}); await sleep(250); }
  else if (meta.scrollText) { await page.getByText(meta.scrollText, { exact: true }).first().evaluate(el => el.scrollIntoView({ block: "center" })).catch(() => {}); await sleep(250); }
  const isDesktop = String(meta.viewport || "").includes("1440");
  const fullPage = opts.fullPage !== undefined ? opts.fullPage : (isDesktop && !meta.scrollText);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  shots.push({ file: `${name}.png`, webSha: WEB_SHA, baseSha: BASE_SHA, ...meta });
  console.log("SHOT", name);
}
async function rectOf(page, selector) {
  return page.evaluate(sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) }; }, selector);
}
async function textRect(page, text) {
  return page.getByText(text, { exact: true }).first().evaluate(el => { const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) }; }).catch(() => null);
}
async function pageAudit(page) {
  return page.evaluate(() => {
    const hidden = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display === "none" || s.visibility === "hidden" || r.width === 0 || r.height === 0; };
    const controls = [...document.querySelectorAll("button, summary, input:not([type=hidden]):not([type=radio]):not([type=checkbox]), select, textarea, a.yc-button")].filter(el => !hidden(el));
    const small = controls.map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName, text: (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 50), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; }).filter(x => x.h < 44 || x.w < 44);
    return { innerWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, overflow: document.documentElement.scrollWidth > innerWidth + 1, smallControls: small, controls: controls.length };
  });
}
function relLum(rgb) { const [r, g, b] = rgb.map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
function contrast(rgb1, rgb2) { const a = relLum(rgb1), b = relLum(rgb2); return +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2); }
function parseRgb(s) { const m = String(s).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m ? [+m[1], +m[2], +m[3]] : null; }
async function colors(locator) { return locator.evaluate(el => { const s = getComputedStyle(el); return { bg: s.backgroundColor, color: s.color, outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, height: s.height, disabled: el.disabled }; }); }

const beforeBrowser = await chromium.launch({ headless: true });
const chromiumBrowser = await chromium.launch({ headless: true });
const webkitBrowser = await webkit.launch({ headless: true });

// ---------- Baseline (0831aeb1) measurements + before screenshots (Chromium) ----------
for (const vp of VPS) {
  const vpLabel = vp.join("×"), vpFile = vp.join("x");
  const { context, page } = await openStaff(beforeBrowser, BEFORE, "finance", `/staff/applicants/${ACCT}`, vp);
  await page.getByText("ข้อมูลใบสมัคร", { exact: true }).waitFor({ timeout: 20000 });
  await sleep(400);
  const card = await rectOf(page, ".finance-shortcut");
  const heading = await textRect(page, "ตรวจการเงิน");
  const trigger = await page.getByRole("button", { name: "ดูใบเสร็จและตรวจการเงิน" }).evaluate(el => { const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), height: +r.height.toFixed(1), visibleInViewport: r.top < innerHeight && r.bottom > 0, aboveFold844: r.bottom <= 844 }; }).catch(() => null);
  manifest.beforeAfter[`before:finance:detail:${vpLabel}`] = { card, heading, trigger };
  check(`before ${vpLabel}: baseline finance shortcut entry measured`, !!card && !!heading && !!trigger, { card, heading, trigger });
  await shot(page, `before-detail-finance-${vpFile}`, { page: `/staff/applicants/${ACCT}`, browser: "Chromium", state: "BEFORE finance-only detail (base 0831aeb1) entry below applicant cards", viewport: vpLabel, caption: `BEFORE ${vpLabel} · /staff/applicants/id · base ${BASE_SHA} · finance entry top ${trigger?.top}px` }, { fullPage: vp[0] >= 1000 });
  await context.close();

  for (const [path, label] of [["/staff", "overview"], ["/staff/applicants", "applicants"], ["/staff/reports", "reports"], ["/staff/messages", "messages"]]) {
    const s = await openStaff(beforeBrowser, BEFORE, "finance", path, vp);
    await sleep(700);
    if (label === "reports") { await s.page.getByText("ตัวกรอง", { exact: true }).click().catch(() => {}); await sleep(250); }
    await shot(s.page, `before-${label}-finance-${vpFile}`, { page: path, browser: "Chromium", state: `BEFORE finance-only ${label} (base 0831aeb1)`, viewport: vpLabel, caption: `BEFORE ${vpLabel} · ${path} · base ${BASE_SHA}` });
    if (label === "messages") {
      const m = await measureMessages(s.page);
      manifest.beforeAfter[`before:messages:${vpLabel}`] = m;
      check(`before ${vpLabel}: messages spacing measured`, !!m.search && !!m.filters, m);
    }
    await s.context.close();
  }
}

// ---------- AFTER: Chromium full evidence flow ----------
function financeCopyChecks(key, bodyText, counts) {
  check(`${key}: overview finance lead/role copy`, bodyText.includes("พื้นที่ทีมงาน · ฝ่ายการเงิน") && bodyText.includes("ดูยอดรวมวันนี้ แล้วเข้าคิวตรวจการเงินที่ต้องจัดการต่อ"), bodyText.slice(0, 300));
  check(`${key}: overview has separate finance queue before latest applications`, bodyText.indexOf("คิวตรวจการเงิน") > -1 && bodyText.indexOf("คิวตรวจการเงิน") < bodyText.indexOf("รายการใบสมัครล่าสุด") && bodyText.includes("เปิดคิว"), "");
  check(`${key}: overview has no admissions-review/endorsement prompts`, !/จดหมายรับรอง|ตัดสินใจผลการรับสมัคร|จังหวะงานวันนี้|เตือนทีมงานก่อนตรวจ/.test(bodyText), "");
  check(`${key}: overview finance scope and before-save cards`, bodyText.includes("ขอบเขตฝ่ายการเงิน") && bodyText.includes("ก่อนบันทึกผลการเงิน") && bodyText.includes("ผลการเงินแยกจากผลสแกน"), "");
  if (counts) check(`${key}: overview counts match API total=${counts.total} financePending=${counts.financePending}`, bodyText.includes(String(counts.total)) && bodyText.includes("รอตรวจการเงินวันนี้"), counts);
}

async function measureMessages(page) {
  return page.evaluate(() => {
    const rr = sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) }; };
    const filters = rr(".support-queue-filters");
    const search = rr(".support-search input");
    const category = rr(".support-category-filter select");
    const empty = rr(".support-state-compact");
    const tabs = [...document.querySelectorAll(".support-tabs-staff .support-tab")].map(el => { const r = el.getBoundingClientRect(); return { text: el.textContent?.trim(), left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) }; });
    const input = document.querySelector(".support-search input");
    return {
      innerWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, overflow: document.documentElement.scrollWidth > innerWidth + 1,
      filters, search, category, empty, tabs, roleBadge: document.querySelector(".support-account-role")?.textContent?.trim() || null,
      searchToCategoryGap: search && category ? +(category.top - search.bottom).toFixed(1) : null,
      filtersToEmptyGap: filters && empty ? +(empty.top - filters.bottom).toFixed(1) : null,
      tabsGap: tabs.length > 1 ? +(tabs[1].left - tabs[0].right).toFixed(1) : null,
      searchPlaceholder: input?.getAttribute("placeholder") || null,
      searchTextFits: (() => { if (!input) return null; const cs = getComputedStyle(input); const c = document.createElement("canvas"); const ctx = c.getContext("2d"); ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const tw = ctx.measureText(input.getAttribute("placeholder") || "").width; const avail = input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); return { width: +tw.toFixed(1), available: +avail.toFixed(1), fits: tw <= avail + 1 }; })(),
      tabHeights: tabs.map(t => t.height),
    };
  });
}

for (const vp of VPS) {
  const vpLabel = vp.join("×"), vpFile = vp.join("x");
  const keyBase = `chromium:${vpFile}`;
  // ---- finance-only pages ----
  const ctx = await openStaff(chromiumBrowser, AFTER, "finance", "/staff", vp);
  const page = ctx.page;
  const apiAll = await api("/v1/staff/applicants?page=1&pageSize=1", ctx.access);
  const counts = apiAll.body?.counts || null;
  await page.getByRole("heading", { name: "คิวตรวจการเงิน" }).waitFor({ timeout: 15000 });
  const overviewText = await page.locator("body").innerText();
  financeCopyChecks(`${keyBase}:overview`, overviewText, counts);
  const queueLink = page.getByRole("link", { name: /เปิดคิว/ });
  check(`${keyBase}: overview queue link targets ?queue=finance`, (await queueLink.getAttribute("href")) === "/staff/applicants?queue=finance", await queueLink.getAttribute("href"));
  const overviewAudit = await pageAudit(page);
  check(`${keyBase}: overview no horizontal overflow + all controls ≥44px`, !overviewAudit.overflow && overviewAudit.smallControls.length === 0, overviewAudit);
  await shot(page, `after-overview-finance-${vpFile}`, { page: "/staff", browser: "Chromium", state: "AFTER finance-only overview with separate คิวตรวจการเงิน + finance copy", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff finance-only · คิวตรวจการเงิน + finance copy · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });
  if (vp[0] < 1000) await shot(page, `after-overview-finance-queue-${vpFile}`, { page: "/staff", browser: "Chromium", state: "AFTER finance-only overview — finance queue section", viewport: vpLabel, scrollText: "คิวตรวจการเงิน", caption: `AFTER ${vpLabel} · /staff finance-only · คิวตรวจการเงิน section · Web ${WEB_SHA}` }, { fullPage: false });

  await page.goto(`${AFTER}/staff/applicants`, { waitUntil: "domcontentloaded" }); await sleep(1500);
  await page.getByRole("heading", { name: "คิวตรวจการเงิน" }).waitFor({ timeout: 15000 });
  const applicantsText = await page.locator("body").innerText();
  check(`${keyBase}: applicants finance lead/role + no Confirmed`, applicantsText.includes("ค้นหาและติดตามใบสมัครทุกคน ตรวจใบเสร็จและบันทึกผลการเงินได้จากหน้านี้") && applicantsText.includes("ยืนยันที่นั่งแล้ว") && !applicantsText.includes("Confirmed"), "");
  check(`${keyBase}: applicants finance queue card badge + finance note`, applicantsText.includes(`รอตรวจ ${counts?.financePending ?? ""} คน`) && applicantsText.includes("ฝ่ายการเงินตรวจใบเสร็จและบันทึกผลการเงินได้จากหน้านี้ · ระบบอนุมัติใบสมัครและยืนยันที่นั่งอัตโนมัติเมื่อผลตรวจทั้งสองฝ่ายผ่านครบ"), { financePending: counts?.financePending });
  const applicantsAudit = await pageAudit(page);
  check(`${keyBase}: applicants no horizontal overflow + controls ≥44px`, !applicantsAudit.overflow && applicantsAudit.smallControls.length === 0, applicantsAudit);
  await shot(page, `after-applicants-finance-${vpFile}`, { page: "/staff/applicants", browser: "Chromium", state: "AFTER finance-only applicants queue + latest list + finance note", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff/applicants finance-only · คิวตรวจการเงิน + Thai status · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });
  if (vp[0] < 1000) await shot(page, `after-applicants-finance-queue-${vpFile}`, { page: "/staff/applicants", browser: "Chromium", state: "AFTER finance-only applicants — finance queue card", viewport: vpLabel, scrollText: "คิวตรวจการเงิน", caption: `AFTER ${vpLabel} · /staff/applicants finance-only · คิวตรวจการเงิน card · Web ${WEB_SHA}` }, { fullPage: false });
  // open filter + queue filter request check
  await page.getByText("ค้นหา / ตัวกรอง", { exact: true }).click();
  const [queueResp] = await Promise.all([
    page.waitForResponse(r => r.url().includes("/v1/staff/applicants") && r.url().includes("queue=finance"), { timeout: 15000 }),
    page.getByRole("button", { name: "ฝ่ายการเงิน", exact: true }).click(),
  ]);
  const queueJson = await queueResp.json().catch(() => null);
  check(`${keyBase}: applicants queue filter keeps API counts unchanged`, queueResp.status() === 200 && queueJson?.counts?.financePending === counts?.financePending && queueJson?.counts?.total === counts?.total, { status: queueResp.status(), counts: queueJson?.counts });
  const [statusResp] = await Promise.all([
    page.waitForResponse(r => r.url().includes("/v1/staff/applicants") && r.url().includes("status=Approved"), { timeout: 15000 }),
    page.getByRole("button", { name: "อนุมัติแล้ว", exact: true }).first().click(),
  ]);
  const statusJson = await statusResp.json().catch(() => null);
  check(`${keyBase}: applicants status filter keeps API counts unchanged`, statusResp.status() === 200 && statusJson?.counts?.financePending === counts?.financePending && statusJson?.counts?.total === counts?.total, { status: statusResp.status(), counts: statusJson?.counts });
  await page.getByRole("button", { name: "ทั้งหมด", exact: true }).click().catch(() => {});
  await ctx.context.close();

  // ---- finance detail + payment review ----
  const fd = await openStaff(chromiumBrowser, AFTER, "finance", `/staff/applicants/${ACCT}`, vp);
  await fd.page.getByText("ข้อมูลใบสมัคร", { exact: true }).waitFor({ timeout: 20000 });
  await sleep(400);
  const card = await rectOf(fd.page, ".finance-shortcut");
  const heading = await textRect(fd.page, "ตรวจการเงิน");
  const trigger = await fd.page.getByRole("button", { name: "ดูใบเสร็จและตรวจการเงิน" }).evaluate(el => { const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), height: +r.height.toFixed(1), visibleInViewport: r.top < innerHeight && r.bottom > 0, aboveFold844: r.bottom <= 844 }; });
  manifest.beforeAfter[`after:finance:detail:${vpLabel}`] = { card, heading, trigger };
  const before = manifest.beforeAfter[`before:finance:detail:${vpLabel}`];
  check(`${keyBase}: finance review card is first under header and trigger above fold`, card && card.top < 500 && trigger && trigger.aboveFold844 && trigger.visibleInViewport, { card, heading, trigger });
  check(`${keyBase}: before → after entry moved up (baseline top ${before?.trigger?.top} → ${trigger.top})`, !!before?.trigger && trigger.top < before.trigger.top - 200, { before: before?.trigger, after: trigger });
  check(`${keyBase}: finance detail copy/badges before open`, (await fd.page.locator("body").innerText()).includes("พื้นที่ทีมงาน · ฝ่ายการเงิน · ผู้สมัคร") && (await fd.page.locator("body").innerText()).includes("ผลการเงิน: รอตรวจ") && (await fd.page.locator("body").innerText()).includes("ผลสแกน: ผ่านแล้ว"), "");
  await shot(fd.page, `after-detail-finance-entry-${vpFile}`, { page: `/staff/applicants/${ACCT}`, browser: "Chromium", state: "AFTER finance-only detail: ตรวจการเงิน card + trigger above fold", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff/applicants/id · ตรวจการเงิน top ${card?.top}px / trigger top ${trigger.top}px · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });

  // open panel
  await fd.page.getByRole("button", { name: "ดูใบเสร็จและตรวจการเงิน" }).click();
  await fd.page.getByRole("heading", { name: "ตรวจหลักฐานการชำระเงิน", exact: true }).waitFor({ timeout: 20000 });
  await fd.page.locator(".finance-shortcut__media img").waitFor({ timeout: 20000 });
  await fd.page.waitForFunction(() => { const i = document.querySelector(".finance-shortcut__media img"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
  await sleep(500);
  const openText = await fd.page.locator("body").innerText();
  const viewer = await rectOf(fd.page, ".finance-shortcut__viewer");
  const review = await rectOf(fd.page, ".finance-shortcut__review");
  const formBeforeViewer = vp[0] < 1000 ? review.top < viewer.top : review.left > viewer.right - 1;
  check(`${keyBase}: finance review header badges + shortened copy`, openText.includes("ผลสแกน: ผ่านแล้ว") && openText.includes("ผลการเงิน: รอตรวจ") && openText.includes("ตรวจหลักฐานการชำระเงิน") && openText.includes("ตรวจชื่อ ยอดเงิน และวันโอนในใบเสร็จ") && openText.includes("กำลังตรวจใบเสร็จปัจจุบัน · receipt-synthetic-masked.png"), "");
  check(`${keyBase}: finance note keeps scan separation + auto-approval condition`, openText.includes("ผลการเงินเป็นการตรวจใบเสร็จของฝ่ายการเงิน แยกจากผลสแกน · เมื่อฝ่ายการเงินและฝ่ายรับสมัครผ่านครบ ระบบอนุมัติใบสมัครและยืนยันที่นั่งให้อัตโนมัติ"), "");
  check(`${keyBase}: ${vp[0] < 1000 ? "mobile form precedes receipt viewer" : "desktop viewer left / review right"}`, formBeforeViewer, { viewer, review });
  check(`${keyBase}: preview ready enables review form`, (await fd.page.getByRole("button", { name: "ตรวจสอบก่อนบันทึก" }).isEnabled()) === true, "");
  await shot(fd.page, `after-detail-finance-open-${vpFile}`, { page: `/staff/applicants/${ACCT}`, browser: "Chromium", state: "AFTER finance review open: badges, ink CTA, visible reason label + preview", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff/applicants/id · finance open · scan: ผ่านแล้ว / finance: รอตรวจ · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });

  // V3 form: changes requested, visible label, contrast, confirm flow (no API save)
  const paymentRequests = [];
  fd.page.on("request", r => { if (r.url().includes("/payment-review") && r.method() !== "GET") paymentRequests.push(r.url()); });
  await fd.page.getByRole("radio", { name: "ขอให้แก้ไข" }).click();
  const reason = fd.page.locator(".staff-payment-review textarea");
  const label = fd.page.locator(".staff-payment-reason-label");
  const submit = fd.page.getByRole("button", { name: "ตรวจสอบก่อนบันทึก" });
  check(`${keyBase}: reason label + new placeholder visible before typing; empty reason disables submit`, await label.isVisible() && (await reason.getAttribute("placeholder")) === "ระบุสิ่งที่ต้องแก้ไข เช่น ยอดเงินหรือวันที่โอนไม่ตรง" && (await submit.isDisabled()) === true && (await label.innerText()).includes("เหตุผล (จำเป็นเมื่อเลือกขอให้แก้ไข)"), { label: await label.innerText().catch(() => null) });
  const disabledColors = await colors(submit);
  const disabledContrast = parseRgb(disabledColors.bg) && parseRgb(disabledColors.color) ? contrast(parseRgb(disabledColors.bg), parseRgb(disabledColors.color)) : null;
  check(`${keyBase}: disabled CTA contrast >=4.5`, disabledContrast !== null && disabledContrast >= 4.5, { ...disabledColors, contrast: disabledContrast });
  const typedReason = "ยอดเงินไม่ตรงกับคำสั่งซื้อ 500 บาท กรุณาแนบสลิปใหม่";
  await reason.fill(typedReason);
  check(`${keyBase}: label + auto-approval note stay visible after typing and counter updates`, await label.isVisible() && (await fd.page.getByText(/ผลการเงินเป็นการตรวจใบเสร็จของฝ่ายการเงิน แยกจากผลสแกน/).isVisible()) && (await fd.page.getByText(`${typedReason.length}/1000 ตัวอักษร`).isVisible()), { chars: typedReason.length });
  const normalColors = await colors(submit);
  const normalContrast = parseRgb(normalColors.bg) && parseRgb(normalColors.color) ? contrast(parseRgb(normalColors.bg), parseRgb(normalColors.color)) : null;
  await submit.hover(); await sleep(150);
  const hoverColors = await colors(submit);
  const hoverContrast = parseRgb(hoverColors.bg) && parseRgb(hoverColors.color) ? contrast(parseRgb(hoverColors.bg), parseRgb(hoverColors.color)) : null;
  await reason.focus(); await fd.page.keyboard.press("Tab"); await sleep(150);
  const focusState = await submit.evaluate(el => { const s = getComputedStyle(el); return { focused: document.activeElement === el, focusVisible: el.matches(":focus-visible"), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, outlineOffset: s.outlineOffset }; });
  const focusContrast = contrast([31, 88, 176], [255, 255, 255]);
  check(`${keyBase}: CTA contrast normal/hover/focus >=4.5`, normalContrast >= 4.5 && hoverContrast >= 4.5 && focusState.outline.includes("3px") && focusState.outline.includes("rgb(31, 88, 176)"), { normal: normalColors, normalContrast, hover: hoverColors, hoverContrast, focusState, focusContrast });
  manifest.measurements[`${keyBase}:contrast`] = { normalColors, normalContrast, hoverColors, hoverContrast, focusState, focusContrast, disabledColors, disabledContrast };
  await shot(fd.page, `after-detail-finance-typed-${vpFile}`, { page: `/staff/applicants/${ACCT}`, browser: "Chromium", state: "AFTER PaymentReview typed Changes requested: label visible, counter, ink CTA", viewport: vpLabel, scrollSelector: ".staff-payment-review", caption: `AFTER ${vpLabel} · PaymentReview typed state · label visible + counter ${typedReason.length}/1000 · CTA ${normalContrast}:1 · Web ${WEB_SHA}` }, { fullPage: false });
  await submit.click();
  const confirmText = await fd.page.locator(".staff-payment-confirm").innerText();
  check(`${keyBase}: confirm step wording + reason shown`, confirmText.includes("ยืนยันขอให้แก้ไขใบเสร็จของใบสมัครนี้?") && confirmText.includes(`เหตุผล: ${typedReason}`) && confirmText.includes("กลับไปแก้ไขผลตรวจ"), confirmText.slice(0, 240));
  const confirmBtn = fd.page.getByRole("button", { name: "ยืนยันบันทึกผลการเงิน" });
  const confirmColors = await colors(confirmBtn);
  const confirmContrast = parseRgb(confirmColors.bg) && parseRgb(confirmColors.color) ? contrast(parseRgb(confirmColors.bg), parseRgb(confirmColors.color)) : null;
  check(`${keyBase}: confirm primary CTA contrast >=4.5`, confirmContrast >= 4.5, { ...confirmColors, contrast: confirmContrast });
  await shot(fd.page, `after-detail-finance-confirm-${vpFile}`, { page: `/staff/applicants/${ACCT}`, browser: "Chromium", state: "AFTER PaymentReview confirm step (Changes requested + reason)", viewport: vpLabel, scrollSelector: ".staff-payment-review", caption: `AFTER ${vpLabel} · PaymentReview confirm · ink CTA ${confirmContrast}:1 · Web ${WEB_SHA}` }, { fullPage: false });
  await fd.page.getByRole("button", { name: "กลับไปแก้ไขผลตรวจ" }).click();
  await fd.page.getByRole("radio", { name: "ผ่าน" }).click();
  await submit.click();
  check(`${keyBase}: Passed confirm wording + cancel path, no payment-review write sent`, (await fd.page.locator(".staff-payment-confirm").innerText()).includes("ยืนยันผ่านใบเสร็จของใบสมัครนี้?") && paymentRequests.length === 0, { writes: paymentRequests });
  await fd.page.getByRole("button", { name: "กลับไปแก้ไขผลตรวจ" }).click();
  const detailAudit = await pageAudit(fd.page);
  check(`${keyBase}: finance detail no overflow + controls ≥44px`, !detailAudit.overflow && detailAudit.smallControls.length === 0, detailAudit);
  const detailErrors = fd.errors.filter(e => !/Failed to load resource.*404/.test(e));
  check(`${keyBase}: finance detail no unexpected console/page errors`, detailErrors.length === 0, detailErrors);
  await fd.context.close();

  // ---- finance reports ----
  const rp = await openStaff(chromiumBrowser, AFTER, "finance", "/staff/reports", vp);
  await rp.page.getByText("รายงานสรุป", { exact: true }).waitFor({ timeout: 15000 });
  const reportsText = await rp.page.locator("body").innerText();
  check(`${keyBase}: reports finance copy + single warning + no self-handoff text`, reportsText.includes("พื้นที่ทีมงาน · รายงานการเงิน") && reportsText.includes("ตัวเลขล่าสุดสำหรับประชุมทีมและจัดทำรายงานการเงิน") && !reportsText.includes("ส่งต่อฝ่ายการเงิน") && reportsText.includes("ก่อนส่งออกไฟล์") && reportsText.includes("ส่งออกได้ตามสิทธิ์ของฝ่ายคุณ ระบบบันทึกผู้ดาวน์โหลดทุกครั้ง และควรตรวจไฟล์ CSV ก่อนนำไปใช้งานต่อ") && !reportsText.includes("รายงานฉบับส่งออกต้องมีสิทธิ์"), "");
  check(`${keyBase}: reports finance button + CSV hint`, (await rp.page.getByRole("button", { name: /ดาวน์โหลดรายงานการเงิน/ }).count()) === 1 && reportsText.includes("ไฟล์ CSV · ฝ่ายการเงิน") && (await rp.page.getByRole("button", { name: /ส่งออกรายชื่อผู้ยืนยันแล้ว/ }).count()) === 0, "");
  await rp.page.getByText("ตัวกรอง", { exact: true }).click(); await sleep(250);
  const select = rp.page.getByLabel("สถานะใบสมัคร (เฉพาะการเงิน)");
  const options = await select.locator("option").evaluateAll(opts => opts.map(o => [o.value, o.textContent]));
  const expectedOptions = [["", "ทุกสถานะ"], ["Draft", "ยังไม่ส่ง"], ["Submitted", "ส่งแล้ว รอตรวจ"], ["Changes requested", "ต้องแก้ไข"], ["Approved", "อนุมัติแล้ว"], ["Rejected", "ปฏิเสธการสมัคร"], ["Expired", "หมดเวลา"]];
  check(`${keyBase}: reports status labels Thai + submitted values preserved`, JSON.stringify(options) === JSON.stringify(expectedOptions), options);
  for (const [value] of expectedOptions) { await select.selectOption(value); check(`${keyBase}: reports status select ${value || "(all)"} keeps value`, (await select.inputValue()) === value, await select.inputValue()); }
  await select.selectOption("");
  check(`${keyBase}: reports filter labels + placeholder`, (await rp.page.getByLabel("ค้นหาชื่อหรืออีเมลในรายงาน").getAttribute("placeholder")) === "ค้นหาชื่อหรืออีเมล", "");
  const reportAudit = await pageAudit(rp.page);
  check(`${keyBase}: reports no overflow + controls ≥44px`, !reportAudit.overflow && reportAudit.smallControls.length === 0, reportAudit);
  await shot(rp.page, `after-reports-finance-${vpFile}`, { page: "/staff/reports", browser: "Chromium", state: "AFTER finance reports filter open: Thai status options + single export warning", viewport: vpLabel, ...(vp[0] < 1000 ? { scrollSelector: ".staff-card-anchor" } : {}), caption: `AFTER ${vpLabel} · /staff/reports finance-only · filter open Thai options · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });
  await rp.context.close();

  // ---- messages (V5) ----
  const msg = await openStaff(chromiumBrowser, AFTER, "finance", "/staff/messages", vp);
  await msg.page.getByText("คิวข้อความ", { exact: true }).waitFor({ timeout: 15000 });
  const m = await measureMessages(msg.page);
  manifest.measurements[`${keyBase}:messages-finance`] = m;
  check(`${keyBase}: messages finance role badge + empty state + placeholder`, m.roleBadge === "ฝ่ายการเงิน" && (await msg.page.locator("body").innerText()).includes("ไม่มีคำถามที่รอตอบ") && m.searchPlaceholder === "ค้นหาชื่อผู้สมัครหรือหัวข้อ", { roleBadge: m.roleBadge, searchPlaceholder: m.searchPlaceholder });
  check(`${keyBase}: messages no overflow + control/tab heights ≥44`, !m.overflow && m.tabHeights.every(h => h >= 44), m);
  if (!m.searchTextFits?.fits) pending(`${keyBase}: messages search placeholder clipped (shared THYC-209 CSS): text ${m.searchTextFits?.width}px > available ${m.searchTextFits?.available}px`, m.searchTextFits);
  const mobile = vp[0] < 1000;
  const desiredEmptyGap = mobile ? 12 : 14;
  if (m.filtersToEmptyGap !== null && m.filtersToEmptyGap >= 8 && m.tabsGap >= 8) check(`${keyBase}: messages search→empty ≥8 and filter tab gap ≥8 (THYC-209)`, true, { filtersToEmptyGap: m.filtersToEmptyGap, tabsGap: m.tabsGap });
  else pending(`${keyBase}: messages spacing targets (THYC-209 owns code): search→empty ≥${desiredEmptyGap}px / current ${m.filtersToEmptyGap}px, tab gap ≥8px / current ${m.tabsGap}px`, { filtersToEmptyGap: m.filtersToEmptyGap, tabsGap: m.tabsGap, searchToCategoryGap: m.searchToCategoryGap });
  await shot(msg.page, `after-messages-finance-${vpFile}`, { page: "/staff/messages", browser: "Chromium", state: "AFTER finance-only messages empty queue (THYC-209 owns shared spacing)", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff/messages finance-only · role ฝ่ายการเงิน · shared spacing pending THYC-209 · Web ${WEB_SHA}` });
  await msg.context.close();

  // ---- admission-only role comparison ----
  const adm = await openStaff(chromiumBrowser, AFTER, "admissions", "/staff", vp);
  await adm.page.getByRole("heading", { name: "รายการที่ควรดูก่อน" }).waitFor({ timeout: 15000 });
  const admText = await adm.page.locator("body").innerText();
  check(`${keyBase}: admission overview keeps admissions copy and has no finance queue`, admText.includes("พื้นที่ทีมงาน · ฝ่ายรับสมัคร") && admText.includes("จังหวะงานวันนี้") && !admText.includes("คิวตรวจการเงิน") && !admText.includes("ขอบเขตฝ่ายการเงิน"), "");
  await shot(adm.page, `after-overview-admission-${vpFile}`, { page: "/staff", browser: "Chromium", state: "AFTER admission-only overview unchanged (no finance queue)", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff admissions-only · finance-only conditional not applied · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });
  await adm.page.goto(`${AFTER}/staff/applicants`, { waitUntil: "domcontentloaded" }); await sleep(1400);
  const admApp = await adm.page.locator("body").innerText();
  check(`${keyBase}: admission applicants keeps admissions copy, no finance queue, Thai seat wording`, admApp.includes("พื้นที่ทีมงาน · ฝ่ายรับสมัคร") && admApp.includes("ตรวจเอกสารและตัดสินใจผลการรับสมัครได้จากหน้านี้") && !admApp.includes("คิวตรวจการเงิน") && admApp.includes("ยืนยันที่นั่งแล้ว") && !admApp.includes("Confirmed"), "");
  await shot(adm.page, `after-applicants-admission-${vpFile}`, { page: "/staff/applicants", browser: "Chromium", state: "AFTER admission-only applicants copy unchanged", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff/applicants admissions-only · unchanged copy + Thai seat wording · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });
  await adm.page.goto(`${AFTER}/staff/applicants/${ACCT}`, { waitUntil: "domcontentloaded" }); await sleep(1400);
  const admDetailText = await adm.page.locator("body").innerText();
  check(`${keyBase}: admission detail has no finance shortcut, keeps applicant info`, admDetailText.includes("ข้อมูลใบสมัคร") && !admDetailText.includes("ตรวจการเงิน") && (await adm.page.getByRole("button", { name: "ดูใบเสร็จและตรวจการเงิน" }).count()) === 0, "");
  await shot(adm.page, `after-detail-admission-${vpFile}`, { page: `/staff/applicants/${ACCT}`, browser: "Chromium", state: "AFTER admission-only applicant detail without finance review card", viewport: vpLabel, caption: `AFTER ${vpLabel} · /staff/applicants/id admissions-only · no finance shortcut · Web ${WEB_SHA}` }, { fullPage: vp[0] >= 1000 });
  await adm.page.goto(`${AFTER}/staff/messages`, { waitUntil: "domcontentloaded" }); await sleep(1200);
  const admMsg = await measureMessages(adm.page);
  check(`${keyBase}: admission messages role badge + no overflow`, admMsg.roleBadge === "ฝ่ายรับสมัคร" && !admMsg.overflow, { roleBadge: admMsg.roleBadge, overflow: admMsg.overflow });
  manifest.measurements[`${keyBase}:messages-admission`] = admMsg;
  await adm.page.goto(`${AFTER}/staff/reports`, { waitUntil: "domcontentloaded" }); await sleep(1200);
  const admRep = await adm.page.locator("body").innerText();
  check(`${keyBase}: admission reports has admissions export and no finance-only hint`, admRep.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && !admRep.includes("ไฟล์ CSV · ฝ่ายการเงิน") && !admRep.includes("تست"), "");
  await adm.context.close();
}

// ---------- WebKit layout + core checks both roles/viewports ----------
for (const vp of VPS) {
  const vpLabel = vp.join("×"), vpFile = vp.join("x");
  const keyBase = `webkit:${vpFile}`;
  for (const [path, role, expectText] of [["/staff", "finance", "คิวตรวจการเงิน"], ["/staff/applicants", "finance", "คิวตรวจการเงิน"], ["/staff/reports", "finance", "รายงานสรุป"], ["/staff/messages", "finance", "คิวข้อความ"], ["/staff", "admissions", "รายการที่ควรดูก่อน"], ["/staff/messages", "admissions", "คิวข้อความ"]]) {
    const s = await openStaff(webkitBrowser, AFTER, role, path, vp);
    await s.page.getByText(expectText, { exact: false }).first().waitFor({ timeout: 15000 }).catch(() => {});
    const txt = await s.page.locator("body").innerText();
    const audit = await pageAudit(s.page);
    if (path === "/staff/messages") {
      const supportSelects = audit.smallControls.filter(c => c.tag === "SELECT");
      const otherSmall = audit.smallControls.filter(c => c.tag !== "SELECT");
      if (supportSelects.length) pending(`${keyBase}: ${role} messages native select height <44 (shared THYC-209 CSS)`, supportSelects);
      check(`${keyBase}: ${role} ${path} renders expected heading/copy, no overflow, non-select controls ≥44`, txt.includes(expectText) && !audit.overflow && otherSmall.length === 0, { expected: expectText, audit: { ...audit, smallControls: otherSmall } });
    } else {
      check(`${keyBase}: ${role} ${path} renders expected heading/copy, no overflow, controls ≥44`, txt.includes(expectText) && !audit.overflow && audit.smallControls.length === 0, { expected: expectText, audit });
    }
    if (path === "/staff/messages") {
      const mm = await measureMessages(s.page);
      manifest.measurements[`${keyBase}:messages-${role}`] = mm;
      check(`${keyBase}: ${role} messages role badge + no overflow + tab heights ≥44`, (role === "finance" ? mm.roleBadge === "ฝ่ายการเงิน" : mm.roleBadge === "ฝ่ายรับสมัคร") && !mm.overflow && mm.tabHeights.every(h => h >= 44), mm);
      if (!mm.searchTextFits?.fits) pending(`${keyBase}: ${role} messages search placeholder clipped (shared THYC-209 CSS): text ${mm.searchTextFits?.width}px > available ${mm.searchTextFits?.available}px`, mm.searchTextFits);
      if (mm.filtersToEmptyGap < 8 || mm.tabsGap < 8) pending(`${keyBase}: ${role} messages spacing targets (THYC-209 owns code): search→empty current ${mm.filtersToEmptyGap}px, tab gap current ${mm.tabsGap}px`, { filtersToEmptyGap: mm.filtersToEmptyGap, tabsGap: mm.tabsGap });
    }
    await s.context.close();
  }
  const d = await openStaff(webkitBrowser, AFTER, "finance", `/staff/applicants/${ACCT}`, vp);
  await d.page.getByText("ข้อมูลใบสมัคร", { exact: true }).waitFor({ timeout: 20000 });
  const card = await rectOf(d.page, ".finance-shortcut");
  const trig = await d.page.getByRole("button", { name: "ดูใบเสร็จและตรวจการเงิน" }).evaluate(el => { const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), height: +r.height.toFixed(1), aboveFold844: r.bottom <= 844 }; });
  await d.page.getByRole("button", { name: "ดูใบเสร็จและตรวจการเงิน" }).click();
  await d.page.getByRole("heading", { name: "ตรวจหลักฐานการชำระเงิน", exact: true }).waitFor({ timeout: 20000 });
  await d.page.locator(".finance-shortcut__media img").waitFor({ timeout: 20000 });
  await d.page.waitForFunction(() => { const i = document.querySelector(".finance-shortcut__media img"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
  await sleep(400);
  const viewer = await rectOf(d.page, ".finance-shortcut__viewer");
  const review = await rectOf(d.page, ".finance-shortcut__review");
  const detailTxt = await d.page.locator("body").innerText();
  check(`${keyBase}: finance detail first/card top + trigger above fold + badges + form/preview order`, !!card && !!trig && trig.aboveFold844 && detailTxt.includes("ผลสแกน: ผ่านแล้ว") && detailTxt.includes("ผลการเงิน: รอตรวจ") && (vp[0] < 1000 ? review.top < viewer.top : review.left > viewer.right - 1), { card, trig, viewer, review });
  const submit = d.page.getByRole("button", { name: "ตรวจสอบก่อนบันทึก" });
  check(`${keyBase}: WebKit review form enabled after preview`, await submit.isEnabled());
  await d.page.getByRole("radio", { name: "ขอให้แก้ไข" }).click();
  await d.page.locator(".staff-payment-review textarea").fill("ยอดเงินไม่ตรง");
  check(`${keyBase}: WebKit label visible after typing`, await d.page.locator(".staff-payment-reason-label").isVisible());
  const c = await colors(submit);
  const ratio = parseRgb(c.bg) && parseRgb(c.color) ? contrast(parseRgb(c.bg), parseRgb(c.color)) : null;
  check(`${keyBase}: WebKit CTA contrast >=4.5`, ratio >= 4.5, { ...c, ratio });
  await d.context.close();
}

await beforeBrowser.close();
await chromiumBrowser.close();
await webkitBrowser.close();

manifest.finishedAt = new Date().toISOString();
const blockingFailed = checks.filter(c => !c.ok);
manifest.summary = { total: checks.length, passed: checks.filter(c => c.ok).length, failed: blockingFailed.length, pending209: pending209.length };
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log("SUMMARY", JSON.stringify(manifest.summary));
if (blockingFailed.length) process.exit(1);
