// THYC-217 addendum (Vera review, SHA 9944f5a7 unchanged): AC4 retry click + YL success + permissions; AC5 YL child routes.
// Real local production build (next start) + THYC-59 synthetic fixture API on 8459.
// No real API/DB/production. Endpoints the fixture server does not implement
// (candidate-search, group endorsements, and a non-leader group view) are supplied as
// synthetic JSON through controlled browser route interception and are labelled as such.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc217-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc217/addendum";
mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:3059";
const FIXTURE = "http://127.0.0.1:8459";
const SHA = process.argv[2] || "9944f5a7f347db7eaee911d564e451b62abce1e0";
const GROUP = "59000000-0000-4000-8000-000000000002";
const APPLICANT = "59000000-0000-4000-8000-000000000001";
const OTHER_LEADER = "59000000-0000-4000-8000-000000000099";
const CANDIDATE = "59000000-0000-4000-8000-000000000010";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const checks = [];
const shots = [];
function check(name, ok, detail) { const row = { name, ok: !!ok, detail }; checks.push(row); console.log(row.ok ? "PASS" : "FAIL", name, "::", detail); }

async function reset(actor = "applicant", state = "normal", target = "") {
  const res = await fetch(`${FIXTURE}/__thyc59/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor, state, target }) });
  if (!res.ok) throw new Error(`fixture reset failed ${res.status}`);
}
const person = { id: APPLICANT, email: "thyc59-applicant@example.test", firstName: "ทดสอบ", lastName: "สังเคราะห์", nickname: "Sample", churchId: 1, churchName: "คริสตจักรสังเคราะห์", profileComplete: true, applicationStatus: "Draft", applicationVersion: 1, currentGroupId: GROUP, requiresNewChurchLetter: false, workshops: [] };
const otherLeaderPerson = { ...person, id: OTHER_LEADER, firstName: "ผู้นำ", lastName: "สังเคราะห์", nickname: "Leader" };
const leaderGroup = { id: GROUP, leaderId: APPLICANT, churchId: 1, churchName: "คริสตจักรสังเคราะห์", status: "draft", version: 1, staffSizeException: false, mixedChurchException: false, leaderActive: true, eligible: false, memberCount: 1, members: [person] };
const nonLeaderGroup = { id: GROUP, leaderId: OTHER_LEADER, churchId: 1, churchName: "คริสตจักรสังเคราะห์", status: "draft", version: 1, staffSizeException: false, mixedChurchException: false, leaderActive: true, eligible: false, memberCount: 2, members: [otherLeaderPerson, { ...person, currentGroupId: GROUP }] };
const candidate = { id: CANDIDATE, firstName: "สมชาย", lastName: "สังเคราะห์", nickname: "Sample", churchId: 1, churchName: "คริสตจักรสังเคราะห์", churchOther: "", profileComplete: true, applicationStatus: "Draft", applicationVersion: 1, currentGroupId: null, requiresNewChurchLetter: false, workshops: [] };
const candidateSearchSuccess = { mode: "name", items: [candidate], total: 1, page: 1, pageSize: 20 };
const endorsementsSuccess = {
  groupId: GROUP, groupVersion: 1, documents: [], uploads: [],
  members: [{ id: APPLICANT, firstName: "ทดสอบ", lastName: "สังเคราะห์", churchId: 1, churchName: "คริสตจักรสังเคราะห์", applicationVersion: 1, source: "self", sourceVersion: 1, bindingVersion: 1, covered: false, requiresNewChurchLetter: false, scanStatus: null, admissionsStatus: "Draft", profileComplete: true, generateEligible: true, generationBlockers: [], replacementRequirement: null }],
};

const browser = await chromium.launch({ headless: true });
async function newPage(viewport) {
  const context = await browser.newContext({ viewport, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  const page = await context.newPage();
  const requests = [];
  page.on("request", (req) => { const url = new URL(req.url()); if (url.pathname.startsWith("/v1/")) requests.push({ method: req.method(), path: url.pathname, at: Date.now() }); });
  const responses = [];
  page.on("response", (res) => { const url = new URL(res.url()); if (url.pathname.startsWith("/v1/")) responses.push({ method: res.request().method(), path: url.pathname, status: res.status() }); });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  const refreshCount = () => requests.filter((r) => r.method === "POST" && r.path === "/v1/auth/refresh").length;
  return { context, page, requests, responses, errors, refreshCount };
}
const jsonHeaders = { "Content-Type": "application/json", "Access-Control-Allow-Origin": BASE, "Access-Control-Allow-Credentials": "true", "Cache-Control": "no-store" };
async function shot(page, name) { await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false }); shots.push(`${name}.png`); }
async function installYlRoutes(page) {
  await page.route(`**/v1/yl/groups/${GROUP}/candidate-search`, (route) => route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify(candidateSearchSuccess) }));
  await page.route(`**/v1/yl/groups/${GROUP}/endorsements`, (route) => route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify(endorsementsSuccess) }));
}
async function snapShell(page) {
  return page.evaluate(() => {
    const ref = window.__t217addShell || null;
    const nav = document.querySelector('nav[aria-label="เมนูผู้สมัคร"]');
    const main = document.querySelector("main");
    return {
      path: location.pathname,
      active: nav?.querySelector('a[aria-current="page"]')?.getAttribute("href") ?? null,
      navSame: ref ? nav === ref.nav : null,
      mainSame: ref ? main === ref.main : null,
      brandSame: ref ? document.querySelector('[class*="brand"]') === ref.brand : null,
      navVisible: !!nav && nav.getBoundingClientRect().height > 0,
      heading: document.querySelector("h1")?.textContent?.trim().slice(0, 50) ?? null,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  });
}
async function rememberShell(page) {
  await page.evaluate(() => {
    window.__t217addShell = { nav: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]'), main: document.querySelector("main"), brand: document.querySelector('[class*="brand"]') };
  });
  return true;
}

// ---------- AC4.1: real click on /status error retry -> success inside the same shell ----------
{
  await reset("applicant", "error", "/v1/registration/status");
  const s = await newPage({ width: 390, height: 844 });
  try {
    await s.page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await s.page.locator("main").getByRole("alert").waitFor({ timeout: 20000 });
    await s.page.getByRole("button", { name: "ลองใหม่" }).waitFor({ timeout: 10000 });
    await sleep(350);
    await rememberShell(s.page);
    const before = await s.page.evaluate(() => ({
      alertText: document.querySelector("main [role=alert]")?.innerText?.trim().slice(0, 160) ?? "",
      retryVisible: [...document.querySelectorAll("button")].some((b) => b.textContent?.trim() === "ลองใหม่" && b.getBoundingClientRect().height > 0),
      statusRequests: 0,
    }));
    before.statusRequests = s.requests.filter((r) => r.path === "/v1/registration/status").length;
    await shot(s.page, "ac4-status-error-before-retry-390x844");
    // Switch the fixture to success, then click the real retry button in the browser.
    await reset("applicant", "normal");
    await s.page.getByRole("button", { name: "ลองใหม่" }).click();
    await s.page.locator("#status-overview-heading").waitFor({ timeout: 20000 });
    await sleep(550);
    const after = await snapShell(s.page);
    const afterData = await s.page.evaluate(() => ({
      alertCount: document.querySelectorAll("main [role=alert]").length,
      overview: document.querySelector("#status-overview-heading")?.innerText?.replace(/\s+/g, " ").trim().slice(0, 120) ?? "",
      statusMessage: document.querySelector('#status-overview-heading')?.closest('[data-status]')?.innerText?.replace(/\s+/g, " ").trim().slice(0, 220) ?? "",
    }));
    const statusCalls = s.requests.filter((r) => r.path === "/v1/registration/status").length;
    const statusResponses = s.responses.filter((r) => r.path === "/v1/registration/status").map((r) => r.status);
    await shot(s.page, "ac4-status-after-retry-success-390x844");
    check("AC4 390x844 /status error shows alert + retry inside shell", before.alertText.includes("โหลดสถานะใบสมัครไม่สำเร็จ") && before.retryVisible && before.statusRequests >= 1, JSON.stringify(before));
    check("AC4 390x844 clicking retry calls /v1/registration/status again and renders Draft content in same shell", after.path === "/status" && after.active === "/status" && after.navSame && after.mainSame && after.brandSame && after.navVisible && afterData.alertCount === 0 && afterData.overview.includes("ยังไม่ส่งใบสมัคร") && statusCalls >= 2 && statusResponses.includes(503) && statusResponses.includes(200) && s.refreshCount() === 1 && !s.errors.length, JSON.stringify({ after, afterData, statusCalls, statusResponses, refresh: s.refreshCount(), errors: s.errors }));
  } finally { await s.context.close(); }
}

// ---------- AC4.2 + AC5: YL group + endorsement success, entered from real tab, child links, reloads ----------
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const vp = `${w}x${h}`;
  await reset("yl", "normal");
  const s = await newPage({ width: w, height: h });
  await installYlRoutes(s.page);
  try {
    // Entry at /status, then enter the YL area through the real "จัดการกลุ่ม" tab.
    await s.page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await s.page.locator("#status-overview-heading").waitFor({ timeout: 20000 });
    await sleep(400);
    const entryRefresh = s.refreshCount();
    await rememberShell(s.page);
    check(`AC5 ${vp} entry restores session once before entering YL tab`, entryRefresh === 1, `refresh=${entryRefresh}`);

    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"] a[href="/yl/groups"]').click();
    await s.page.waitForURL((u) => u.pathname === "/yl/groups", { timeout: 15000 });
    await s.page.getByRole("heading", { name: "กลุ่มของฉัน", level: 1 }).waitFor({ timeout: 20000 });
    await s.page.getByText("สมชาย สังเคราะห์").waitFor({ timeout: 15000 });
    await sleep(300);
    const groupTab = await snapShell(s.page);
    const groupTabData = await s.page.evaluate(() => ({
      alerts: [...document.querySelectorAll("main [role=alert]")].map((el) => el.innerText.trim().slice(0, 120)),
      candidateVisible: document.body.innerText.includes("สมชาย สังเคราะห์"),
      addButtonVisible: [...document.querySelectorAll("button")].some((b) => b.textContent?.trim() === "เพิ่ม" && b.getBoundingClientRect().height > 0),
      endorsementLinkVisible: !!document.querySelector(`a[href="/yl/groups/${location.pathname.split("/").filter(Boolean).pop()}/endorsement"]`) || !!document.querySelector('a[aria-label*="จดหมายรับรองของกลุ่ม"]'),
    }));
    await shot(s.page, `ac4-yl-group-tab-${vp}`);
    check(`AC4/AC5 ${vp} /yl/groups entered from tab renders real group content (candidate success, no error) in same shell`, groupTab.path === "/yl/groups" && groupTab.active === "/yl/groups" && groupTab.navSame && groupTab.mainSame && groupTab.brandSame && groupTab.navVisible && groupTabData.alerts.length === 0 && groupTabData.candidateVisible && groupTabData.addButtonVisible && groupTabData.endorsementLinkVisible && s.refreshCount() === 1 && !s.errors.length, JSON.stringify({ groupTab, groupTabData, refresh: s.refreshCount(), errors: s.errors }));

    // Click the endorsement link (in-app navigation to /yl/groups/[id]/endorsement).
    await s.page.locator('a[aria-label*="จดหมายรับรองของกลุ่ม"]').click();
    await s.page.waitForURL((u) => u.pathname === `/yl/groups/${GROUP}/endorsement`, { timeout: 15000 });
    await s.page.getByRole("heading", { name: "จดหมายรับรองของกลุ่ม", level: 1 }).waitFor({ timeout: 20000 });
    await s.page.getByText("ต้องกรอกชื่อในแบบฟอร์ม 1 คน").waitFor({ timeout: 15000 });
    await sleep(300);
    const endorsementFromGroup = await snapShell(s.page);
    const endorsementData = await s.page.evaluate(() => ({
      alerts: [...document.querySelectorAll("main [role=alert]")].map((el) => el.innerText.trim().slice(0, 160)),
      recipientCountVisible: document.body.innerText.includes("ต้องกรอกชื่อในแบบฟอร์ม 1 คน"),
      noUploadsTextVisible: document.body.innerText.includes("ยังไม่มีไฟล์ที่อัปโหลดผ่าน YL"),
      formCardVisible: !!document.querySelector('[aria-label="แบบฟอร์มรับรองจากคริสตจักร"]'),
    }));
    await shot(s.page, `ac4-yl-endorsement-from-group-${vp}`);
    check(`AC4/AC5 ${vp} /yl/groups/[id]/endorsement reached by tapping from group renders success content in same shell`, endorsementFromGroup.path === `/yl/groups/${GROUP}/endorsement` && endorsementFromGroup.active === "/yl/groups" && endorsementFromGroup.navSame && endorsementFromGroup.mainSame && endorsementFromGroup.brandSame && endorsementFromGroup.navVisible && endorsementData.alerts.length === 0 && endorsementData.recipientCountVisible && endorsementData.noUploadsTextVisible && endorsementData.formCardVisible && s.refreshCount() === 1 && !s.errors.length, JSON.stringify({ endorsementFromGroup, endorsementData, refresh: s.refreshCount(), errors: s.errors }));

    // Back link -> /yl/groups/[id] (in-app navigation, not a cold load).
    await s.page.getByRole("link", { name: "กลับไปดูกลุ่ม" }).click();
    await s.page.waitForURL((u) => u.pathname === `/yl/groups/${GROUP}`, { timeout: 15000 });
    await s.page.getByRole("heading", { name: "กลุ่มของฉัน", level: 1 }).waitFor({ timeout: 20000 });
    await s.page.getByText("สมชาย สังเคราะห์").waitFor({ timeout: 15000 });
    await sleep(300);
    const groupIdFromLink = await snapShell(s.page);
    const groupIdData = await s.page.evaluate(() => ({ alerts: [...document.querySelectorAll("main [role=alert]")].map((el) => el.innerText.trim().slice(0, 120)), candidateVisible: document.body.innerText.includes("สมชาย สังเคราะห์") }));
    await shot(s.page, `ac5-yl-group-id-from-real-link-${vp}`);
    check(`AC5 ${vp} /yl/groups/[id] entered from in-app link keeps the exact same shell DOM nodes`, groupIdFromLink.path === `/yl/groups/${GROUP}` && groupIdFromLink.active === "/yl/groups" && groupIdFromLink.navSame && groupIdFromLink.mainSame && groupIdFromLink.brandSame && groupIdFromLink.navVisible && groupIdData.alerts.length === 0 && groupIdData.candidateVisible && s.refreshCount() === 1 && !s.errors.length, JSON.stringify({ groupIdFromLink, groupIdData, refresh: s.refreshCount(), errors: s.errors }));

    // Reload /yl/groups/[id].
    await s.page.reload({ waitUntil: "domcontentloaded" });
    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await s.page.getByRole("heading", { name: "กลุ่มของฉัน", level: 1 }).waitFor({ timeout: 20000 });
    await s.page.getByText("สมชาย สังเคราะห์").waitFor({ timeout: 15000 });
    await sleep(350);
    const groupReload = await snapShell(s.page);
    const groupReloadData = await s.page.evaluate(() => ({ alerts: [...document.querySelectorAll("main [role=alert]")].map((el) => el.innerText.trim().slice(0, 120)), candidateVisible: document.body.innerText.includes("สมชาย สังเคราะห์") }));
    await shot(s.page, `ac5-yl-group-id-after-reload-${vp}`);
    check(`AC5 ${vp} reload /yl/groups/[id] restores once (refresh 2) with same active tab and success content`, groupReload.path === `/yl/groups/${GROUP}` && groupReload.active === "/yl/groups" && groupReload.navVisible && !groupReload.overflowX && groupReloadData.alerts.length === 0 && groupReloadData.candidateVisible && s.refreshCount() === 2 && !s.errors.length, JSON.stringify({ groupReload, groupReloadData, refresh: s.refreshCount(), errors: s.errors }));

    // Enter endorsement again from the group then reload the endorsement route.
    await s.page.locator('a[aria-label*="จดหมายรับรองของกลุ่ม"]').click();
    await s.page.waitForURL((u) => u.pathname === `/yl/groups/${GROUP}/endorsement`, { timeout: 15000 });
    await s.page.getByText("ต้องกรอกชื่อในแบบฟอร์ม 1 คน").waitFor({ timeout: 15000 });
    await sleep(250);
    await s.page.reload({ waitUntil: "domcontentloaded" });
    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await s.page.getByRole("heading", { name: "จดหมายรับรองของกลุ่ม", level: 1 }).waitFor({ timeout: 20000 });
    await s.page.getByText("ต้องกรอกชื่อในแบบฟอร์ม 1 คน").waitFor({ timeout: 15000 });
    await sleep(350);
    const endorsementReload = await snapShell(s.page);
    const endorsementReloadData = await s.page.evaluate(() => ({ alerts: [...document.querySelectorAll("main [role=alert]")].map((el) => el.innerText.trim().slice(0, 160)), recipientCountVisible: document.body.innerText.includes("ต้องกรอกชื่อในแบบฟอร์ม 1 คน"), noUploadsTextVisible: document.body.innerText.includes("ยังไม่มีไฟล์ที่อัปโหลดผ่าน YL") }));
    await shot(s.page, `ac5-yl-endorsement-after-reload-${vp}`);
    check(`AC5 ${vp} reload /yl/groups/[id]/endorsement restores once (refresh 3) with same active tab and success content`, endorsementReload.path === `/yl/groups/${GROUP}/endorsement` && endorsementReload.active === "/yl/groups" && endorsementReload.navVisible && !endorsementReload.overflowX && endorsementReloadData.alerts.length === 0 && endorsementReloadData.recipientCountVisible && endorsementReloadData.noUploadsTextVisible && s.refreshCount() === 3 && !s.errors.length, JSON.stringify({ endorsementReload, endorsementReloadData, refresh: s.refreshCount(), errors: s.errors }));
  } finally { await s.context.close(); }
}

// ---------- AC4.3: permission check - non-leader member is read-only on group and denied endorsements ----------
{
  await reset("yl", "normal");
  const s = await newPage({ width: 390, height: 844 });
  await s.page.route(`**/v1/yl/groups/${GROUP}`, (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "GET" && url.pathname === `/v1/yl/groups/${GROUP}`) return route.fulfill({ status: 200, headers: jsonHeaders, body: JSON.stringify(nonLeaderGroup) });
    return route.continue();
  });
  try {
    await s.page.goto(`${BASE}/yl/groups/${GROUP}`, { waitUntil: "domcontentloaded" });
    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await s.page.getByRole("heading", { name: "กลุ่มของฉัน", level: 1 }).waitFor({ timeout: 20000 });
    await s.page.getByText("คุณเป็นสมาชิกในกลุ่มนี้ · ดูข้อมูลได้อย่างเดียว").waitFor({ timeout: 15000 });
    await sleep(300);
    const readOnly = await s.page.evaluate(() => ({
      readOnlyNotice: document.body.innerText.includes("คุณเป็นสมาชิกในกลุ่มนี้ · ดูข้อมูลได้อย่างเดียว"),
      candidateSection: !!document.querySelector('section[aria-label="ค้นหาผู้สมัคร"]'),
      endorsementLink: !!document.querySelector('a[aria-label*="จดหมายรับรองของกลุ่ม"]'),
      active: document.querySelector('nav[aria-label="เมนูผู้สมัคร"] a[aria-current="page"]')?.getAttribute("href") ?? null,
      navVisible: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]')?.getBoundingClientRect().height > 0,
      errorAlerts: [...document.querySelectorAll("main [role=alert]")].length,
    }));
    await shot(s.page, "ac4-yl-group-readonly-nonleader-390x844");
    check("AC4 390x844 non-leader member sees read-only group inside shell (no candidate search / no endorsement link, no error)", readOnly.readOnlyNotice && !readOnly.candidateSection && !readOnly.endorsementLink && readOnly.active === "/yl/groups" && readOnly.navVisible && readOnly.errorAlerts === 0 && s.refreshCount() === 1 && !s.errors.length, JSON.stringify({ readOnly, refresh: s.refreshCount(), errors: s.errors }));

    await s.page.goto(`${BASE}/yl/groups/${GROUP}/endorsement`, { waitUntil: "domcontentloaded" });
    await s.page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 30000 });
    await s.page.locator("main [role=alert]").waitFor({ timeout: 20000 });
    await sleep(300);
    const denied = await s.page.evaluate(() => ({
      alertText: document.querySelector("main [role=alert]")?.innerText?.trim().slice(0, 160) ?? "",
      recipientForm: document.body.innerText.includes("ต้องกรอกชื่อในแบบฟอร์ม"),
      active: document.querySelector('nav[aria-label="เมนูผู้สมัคร"] a[aria-current="page"]')?.getAttribute("href") ?? null,
      navVisible: document.querySelector('nav[aria-label="เมนูผู้สมัคร"]')?.getBoundingClientRect().height > 0,
    }));
    await shot(s.page, "ac4-yl-endorsement-denied-nonleader-390x844");
    check("AC4 390x844 non-leader is denied endorsement form inside shell with denied alert", denied.alertText.includes("สิทธิ์หรือเซสชันเปลี่ยนแปลง") && !denied.recipientForm && denied.active === "/yl/groups" && denied.navVisible && s.refreshCount() === 2 && !s.errors.length, JSON.stringify({ denied, refresh: s.refreshCount(), errors: s.errors }));
  } finally { await s.context.close(); }
}

await browser.close();
const report = {
  ticket: "THYC-217", scope: "Vera CONDITIONAL addendum: AC3 timestamp sync, AC4 retry + YL success + permissions, AC5 YL child route reload", testedSha: SHA, testedAt: new Date().toISOString(),
  environment: "Real local production build (next start) of 9944f5a7 + THYC-59 synthetic fixture API; Chromium headless (Playwright 1.65.1); no real API/DB/production; no production code change",
  controlledInputs: {
    fixtureApi: "THYC-59 synthetic fixture on 127.0.0.1:8459",
    routeInterceptedSuccess: ["POST /v1/yl/groups/{id}/candidate-search -> 1 synthetic candidate (fixture returns 501 fixture_not_implemented)", "GET /v1/yl/groups/{id}/endorsements -> synthetic GroupEndorsements with 1 eligible member, no uploads (fixture returns 501)"],
    routeInterceptedPermission: ["GET /v1/yl/groups/{id} -> synthetic non-leader group (leaderId is another synthetic member) to exercise the existing read-only / denied UI"],
    retryScenario: "fixture actor applicant state error target /v1/registration/status -> reset to normal before clicking the real retry button",
  },
  checks, shots,
};
const serialized = JSON.stringify(report);
if (/THYC59-synthetic-only|eyJ[A-Za-z0-9_-]{10,}/.test(serialized)) throw new Error("Report redaction guard failed");
writeFileSync(`${OUT}/addendum-report.json`, JSON.stringify(report, null, 2));
const failed = checks.filter((c) => !c.ok);
console.log(`SUMMARY ${checks.length - failed.length}/${checks.length} passed; failures=${failed.length}`);
process.exitCode = failed.length ? 1 : 0;
