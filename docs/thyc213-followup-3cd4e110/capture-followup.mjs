// THYC-213 follow-up real-app evidence: D5 unresolved guard + stale background GET race.
// BEFORE = production build of 6a594605 on 4480; AFTER = production build of 3cd4e110 on 4481.
// API = local registration-api origin/main build on 18780; DB = isolated PostgreSQL clone on 55750.
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const ROOT = "/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc213-role-save";
const OUT = `${ROOT}/followup/shots`;
mkdirSync(OUT, { recursive: true });
const BEFORE = { name: "before", base: "http://127.0.0.1:4480", sha: "6a594605a280abe43209eb2adfb1bdfd2c80c0fe" };
const AFTER = { name: "after", base: "http://127.0.0.1:4481", sha: "3cd4e1105caae29e714833b062d07669977c59ac" };
const VIEWPORTS = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const PSQL = "/opt/homebrew/opt/postgresql@17/bin/psql";
const DB = "registration_feature_test";
const PGPORT = "55750";
const API = "http://127.0.0.1:18780";
const UID = {
  unselected: "00000000-0000-4000-8000-000000000007",
};
const NAT_ID = "1100000000016";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const manifest = {
  ticket: "THYC-213",
  scope: "Follow-up at 3cd4e110: D5 unresolved draft/complete/submit guard, stale role GET generation guard, dead .skeletonButton CSS removal",
  before: BEFORE,
  after: AFTER,
  env: "production builds of real web app (6a594605 BEFORE on 4480, 3cd4e110 AFTER on 4481); real registration-api origin/main cd7a68b on 127.0.0.1:18780; isolated clone of local synthetic PostgreSQL on 127.0.0.1:55750; synthetic @example.test accounts only",
  startedAt: new Date().toISOString(),
  flows: [],
  checks: [],
  consoleErrors: [],
};
const checks = [];
function check(name, ok, detail = "") {
  const item = { name, ok: !!ok, detail: typeof detail === "string" ? detail.slice(0, 1400) : JSON.stringify(detail).slice(0, 1400) };
  checks.push(item);
  if (!ok) console.log("CHECK FAIL", name, item.detail);
}
function psql(sql) {
  return execFileSync(PSQL, ["-h", "127.0.0.1", "-p", PGPORT, "-U", "postgres", "-d", DB, "-Atc", sql], { encoding: "utf8", env: { ...process.env, LC_ALL: "C", LANG: "C" } }).trim();
}
function resetUser(uid = UID.unselected) {
  psql(`update users set applicant_role='member', role_version=0, role_selected=false, role_staff_override=false where id='${uid}'; update registration_profiles set national_id=NULL, national_id_consent_at=NULL, completed_at=now(), first_name='สมปอง', last_name='โบสถ์บี', nickname='ปอง' where user_id='${uid}';`);
}
function bumpRoleVersion(uid = UID.unselected, delta = 2) {
  psql(`update users set role_version = role_version + ${delta} where id='${uid}';`);
}
function roleRow(uid = UID.unselected) {
  return psql(`select applicant_role||'|'||role_version||'|'||role_selected||'|'||role_staff_override from users where id='${uid}';`);
}
function tokenFor(uid) {
  const token = Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  psql(`WITH s AS (INSERT INTO auth_refresh_sessions(user_id,user_agent,expires_at) VALUES ('${uid}','thyc213-followup-evidence',now()+interval '7 days') RETURNING id) INSERT INTO auth_refresh_tokens(session_id,token_digest) SELECT id,sha256(convert_to('${token}','UTF8')) FROM s;`);
  return token;
}
async function openApp(browser, base, uid, vp) {
  const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  const token = tokenFor(uid);
  await context.addCookies([{ name: "registration_refresh", value: token, domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  page.on("request", req => {
    const url = req.url();
    if (!url.startsWith(API)) return;
    const path = new URL(url).pathname;
    if (!["/v1/registration/role", "/v1/registration/profile", "/v1/registration/yl-access", "/v1/registration/status"].includes(path)) return;
    if (req.method() === "OPTIONS") return;
    let body;
    try { body = req.postData() ? JSON.parse(req.postData()) : undefined; } catch { body = undefined; }
    requests.push({ method: req.method(), path, body });
  });
  page.on("pageerror", e => errors.push(String(e).slice(0, 240)));
  page.on("console", m => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 240)); });
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-role-card]", { timeout: 30000 });
  await page.waitForFunction(() => { const c = document.querySelector("[data-role-card]"); return c && c.getAttribute("data-role-state") !== "loading"; }, null, { timeout: 30000 });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("strong, span, p, div, a, li, small")) {
      if (el.children.length === 0 && /@example\.test/.test(el.textContent || "")) el.style.filter = "blur(4px)";
    }
  });
  return { context, page, requests, errors };
}
async function shot(page, file) {
  await page.waitForTimeout(180);
  await page.screenshot({ path: `${OUT}/${file}` });
  return file;
}
async function scrollToCard(page) {
  const card = page.locator("[data-role-card]");
  await card.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(180);
}
async function snapshot(page, requests) {
  const dom = await page.evaluate(() => {
    const card = document.querySelector("[data-role-card]");
    const fieldset = card?.querySelector("fieldset") ?? null;
    const grid = fieldset?.querySelector(":scope > div") ?? null;
    const note = grid?.nextElementSibling ?? null;
    const rect = el => el.getBoundingClientRect();
    const px = v => Math.round(v * 100) / 100;
    const toasts = [...document.querySelectorAll("[data-sonner-toast]")].map(el => el.textContent?.trim() ?? "");
    const cardControls = card ? [...card.querySelectorAll("button, a")].map(el => ({ tag: el.tagName.toLowerCase(), text: el.textContent?.trim() ?? "", disabled: el.disabled ?? null, href: el.getAttribute("href") })) : [];
    const active = document.activeElement;
    const activeInfo = active ? { tag: active.tagName.toLowerCase(), id: active.id || null, role: active.getAttribute("role"), type: active.getAttribute("type"), value: active.getAttribute("value"), text: (active.textContent || "").trim().slice(0, 80), inRoleCard: !!card?.contains(active), dataRoleCard: active.hasAttribute("data-role-card") } : null;
    return {
      url: location.pathname,
      step: document.querySelector("[data-step]")?.getAttribute("data-step") ?? null,
      roleState: card?.getAttribute("data-role-state") ?? null,
      roleRequired: card?.getAttribute("data-role-required") ?? null,
      roleAriaBusy: card?.getAttribute("aria-busy") ?? null,
      cardButtons: cardControls,
      hasRoleSaveButton: cardControls.some(c => /บันทึกตัวเลือกบทบาท|กำลังบันทึก…|ลองอีกครั้ง/.test(c.text)),
      reloadButton: cardControls.some(c => /โหลดข้อมูลล่าสุด/.test(c.text)),
      fieldsetGap: fieldset ? getComputedStyle(fieldset).rowGap || getComputedStyle(fieldset).gap : null,
      gapOptionsToNotePx: grid && note ? px(rect(note).top - rect(grid).bottom) : null,
      noteText: note ? (note.textContent || "").trim().slice(0, 300) : null,
      cardText: card ? (card.innerText || "").trim().replace(/\s+/g, " ").slice(0, 900) : null,
      toastTexts: toasts,
      activeElement: activeInfo,
      radiosRendered: document.querySelectorAll('[data-role-card] input[type="radio"]').length,
      workshopHeading: [...document.querySelectorAll("h2")].some(h => h.textContent?.includes("เลือก Workshop")),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      saveErrorText: document.querySelector(".save-error")?.textContent?.trim() ?? null,
    };
  });
  const rel = requests.filter(r => r.path === "/v1/registration/role" || r.path === "/v1/registration/profile").map(r => ({ method: r.method, path: r.path, role: r.body?.role, expectedVersion: r.body?.expectedVersion, intent: r.body?.intent }));
  const postCalls = rel.filter(r => r.method === "POST");
  return { ...dom, apiCalls: rel, postCalls, rolePosts: postCalls.filter(r => r.path === "/v1/registration/role").length, profilePosts: postCalls.filter(r => r.path === "/v1/registration/profile").length };
}
async function selectRole(page, label = "ผู้นำกลุ่ม (YL)") {
  await page.locator("[data-role-card] label").filter({ hasText: label }).click();
  await page.waitForFunction((expected) => document.querySelector("[data-role-card] input:checked")?.value === expected, label.startsWith("ผู้นำ") ? "YL" : "member");
  await page.waitForSelector('[data-role-card][data-role-state="D2"]');
}
async function prepareComplete(page) {
  const input = page.locator("#nationalId");
  await input.fill(NAT_ID);
  const consent = page.locator("#nationalIdConsent");
  if (!(await consent.isChecked())) await consent.check();
  await page.waitForFunction(() => {
    const btn = [...document.querySelectorAll("button")].find(b => (b.textContent || "").trim() === "บันทึกและถัดไป");
    return btn && !btn.disabled;
  }, null, { timeout: 10000 });
}
async function clickSave(page, label) {
  const loc = page.locator("button").filter({ hasText: label }).first();
  await loc.click();
}
async function waitRoleState(page, pattern, timeout = 15000) {
  await page.waitForFunction((p) => { const c = document.querySelector("[data-role-card]"); return c && new RegExp(p).test(c.getAttribute("data-role-state") || ""); }, pattern, { timeout });
}
async function waitForToast(page, text, timeout = 10000) {
  await page.waitForFunction((t) => [...document.querySelectorAll("[data-sonner-toast]")].some(el => (el.textContent || "").includes(t)), text, { timeout });
}
function recordFlow(phase, vpKey, flow, file, s) {
  manifest.flows.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, flow, file, ...s });
}

async function runD5Guard(browser, phase, vp) {
  const vpKey = `${vp.w}x${vp.h}`;
  const tag = `${phase.name}-d5-${vpKey}`;
  resetUser();
  const app = await openApp(browser, phase.base, UID.unselected, vp);
  await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
  bumpRoleVersion(UID.unselected, 2);
  await clickSave(app.page, "บันทึกร่าง");
  await waitRoleState(app.page, "^D5$");
  await app.page.waitForTimeout(500);
  await scrollToCard(app.page);
  let file = await shot(app.page, `${phase.name}-d5-conflict-${vpKey}.png`);
  let s = await snapshot(app.page, app.requests);
  recordFlow(phase, vpKey, "D5 arrives: conflict alert + only reload-latest; no profile POST or toast", file, s);
  check(`${tag} D5 state`, s.roleState === "D5", s.roleState);
  check(`${tag} D5 only reload button`, s.reloadButton && s.cardButtons.length === 1, s.cardButtons);
  check(`${tag} D5 only role POST`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
  check(`${tag} D5 no toast`, s.toastTexts.length === 0, s.toastTexts);
  check(`${tag} D5 focus reload-latest`, s.activeElement?.tag === "button" && s.activeElement?.text === "โหลดข้อมูลล่าสุด" && s.activeElement?.inRoleCard === true, s.activeElement);

  await prepareComplete(app.page);
  await clickSave(app.page, "บันทึกและถัดไป");
  await app.page.waitForTimeout(450);
  await scrollToCard(app.page);
  file = await shot(app.page, `${phase.name}-d5-complete-blocked-${vpKey}.png`);
  s = await snapshot(app.page, app.requests);
  recordFlow(phase, vpKey, "D5 unresolved: click บันทึกและถัดไป blocked (no new role/profile POST, no toast, stays step 1)", file, s);
  check(`${tag} complete blocked no new POST`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
  check(`${tag} complete blocked no toast`, s.toastTexts.length === 0, s.toastTexts);
  check(`${tag} complete blocked stays D5 step 1`, s.roleState === "D5" && s.step === "0" && !s.workshopHeading, { state: s.roleState, step: s.step, workshop: s.workshopHeading });
  if (phase.name === "after") check(`${tag} complete blocked focuses reload-latest`, s.activeElement?.text === "โหลดข้อมูลล่าสุด" && s.activeElement?.inRoleCard === true, s.activeElement);
  else check(`${tag} complete before focuses card (old)`, s.activeElement?.dataRoleCard === true, s.activeElement);

  await app.page.locator("form").evaluate(form => form.requestSubmit());
  await app.page.waitForTimeout(400);
  s = await snapshot(app.page, app.requests);
  recordFlow(phase, vpKey, "D5 unresolved: form requestSubmit blocked (no new role/profile POST, no toast, stays step 1)", null, s);
  check(`${tag} form submit blocked no new POST`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
  check(`${tag} form submit blocked no toast`, s.toastTexts.length === 0, s.toastTexts);
  check(`${tag} form submit blocked stays D5 step 1`, s.roleState === "D5" && s.step === "0" && !s.workshopHeading, { state: s.roleState, step: s.step, workshop: s.workshopHeading });
  if (phase.name === "after") check(`${tag} form submit blocked focuses reload-latest`, s.activeElement?.text === "โหลดข้อมูลล่าสุด" && s.activeElement?.inRoleCard === true, s.activeElement);
  else check(`${tag} form submit before focuses card (old)`, s.activeElement?.dataRoleCard === true, s.activeElement);

  await clickSave(app.page, "บันทึกร่าง");
  if (phase.name === "after") {
    await app.page.waitForTimeout(450);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-d5-draft-blocked-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    recordFlow(phase, vpKey, "D5 unresolved: click บันทึกร่าง blocked (no role/profile POST, no toast, stays step 1, focus reload-latest)", file, s);
    check(`${tag} draft blocked no new POST`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
    check(`${tag} draft blocked no toast`, s.toastTexts.length === 0, s.toastTexts);
    check(`${tag} draft blocked stays D5 step 1`, s.roleState === "D5" && s.step === "0" && !s.workshopHeading, { state: s.roleState, step: s.step, workshop: s.workshopHeading });
    check(`${tag} draft blocked focuses reload-latest`, s.activeElement?.text === "โหลดข้อมูลล่าสุด" && s.activeElement?.inRoleCard === true, s.activeElement);
    check(`${tag} card buttons still only reload`, s.reloadButton && s.cardButtons.length === 1, s.cardButtons);
  } else {
    await waitForToast(app.page, "บันทึกร่างแล้ว");
    await app.page.waitForTimeout(450);
    await scrollToCard(app.page);
    file = await shot(app.page, `before-d5-draft-saves-profile-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    recordFlow(phase, vpKey, "BEFORE defect: D5 unresolved + บันทึกร่าง saves profile and toasts (profile POST 1, toast 1) while card stays D5", file, s);
    check(`${tag} BEFORE draft defect saves profile`, s.rolePosts === 1 && s.profilePosts === 1, s.postCalls);
    check(`${tag} BEFORE draft defect toasts`, s.toastTexts.some(t => t.includes("บันทึกร่างแล้ว")), s.toastTexts);
    check(`${tag} BEFORE draft defect card still D5`, s.roleState === "D5", s.roleState);
  }
  if (app.errors.length) manifest.consoleErrors.push({ phase: phase.name, viewport: vpKey, flow: "D5 guard", errors: app.errors });
  check(`${tag} no page/console errors`, app.errors.length === 0, app.errors);
  await app.context.close();
}

async function runD5Recovery(browser, phase, vp) {
  const vpKey = `${vp.w}x${vp.h}`;
  const tag = `${phase.name}-d5-recovery-${vpKey}`;
  resetUser();
  const app = await openApp(browser, phase.base, UID.unselected, vp);
  await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
  bumpRoleVersion(UID.unselected, 2);
  await clickSave(app.page, "บันทึกร่าง");
  await waitRoleState(app.page, "^D5$");
  await app.page.waitForTimeout(300);
  await app.page.locator("[data-role-card] button").filter({ hasText: "โหลดข้อมูลล่าสุด" }).click();
  await waitRoleState(app.page, "^D1$");
  await app.page.waitForFunction(() => {
    const radio = document.querySelector("[data-role-card] input[type=radio]");
    return radio && !radio.checked;
  });
  let s = await snapshot(app.page, app.requests);
  const reloadState = { roleState: s.roleState, rolePosts: s.rolePosts, profilePosts: s.profilePosts, toastTexts: s.toastTexts, radiosRendered: s.radiosRendered };
  await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
  await clickSave(app.page, "บันทึกร่าง");
  await waitRoleState(app.page, "^D7$");
  await waitForToast(app.page, "บันทึกร่างแล้ว");
  await app.page.waitForTimeout(450);
  await scrollToCard(app.page);
  const file = await shot(app.page, `${phase.name}-d5-reload-choose-save-${vpKey}.png`);
  s = await snapshot(app.page, app.requests);
  recordFlow(phase, vpKey, "D5 -> reload latest (D1 v2) -> choose YL -> save: role new version then profile succeeds; D7 + draft toast", file, s);
  check(`${tag} reload returned D1 unselected v2`, reloadState.roleState === "D1" && reloadState.rolePosts === 1 && reloadState.profilePosts === 0 && reloadState.radiosRendered === 2, reloadState);
  check(`${tag} reload choose save posts role(ev2) then profile`, s.rolePosts === 2 && s.profilePosts === 1 && s.postCalls.length === 3 && s.postCalls[1].path === "/v1/registration/role" && s.postCalls[1].expectedVersion === 2 && s.postCalls[2].path === "/v1/registration/profile" && s.postCalls[2].intent === "draft", s.postCalls);
  check(`${tag} reload choose save D7 + toast`, s.roleState === "D7" && s.toastTexts.some(t => t.includes("บันทึกร่างแล้ว")), { state: s.roleState, toasts: s.toastTexts });
  check(`${tag} reload choose save DB selected`, roleRow().startsWith("YL|") && roleRow().endsWith("|true|false"), roleRow());
  if (app.errors.length) manifest.consoleErrors.push({ phase: phase.name, viewport: vpKey, flow: "D5 recovery", errors: app.errors });
  check(`${tag} no page/console errors`, app.errors.length === 0, app.errors);
  await app.context.close();
}

async function runStaleGet(browser, phase, vp) {
  const vpKey = `${vp.w}x${vp.h}`;
  const tag = `${phase.name}-stale-${vpKey}`;
  resetUser();
  const app = await openApp(browser, phase.base, UID.unselected, vp);
  let holdNextYl = false;
  let staleCaptured = false;
  let releaseStale = null;
  let staleText = "";
  let heldStale = null;
  let holdProfile = false;
  let profileHeld = false;
  let releaseProfile = null;
  let heldProfile = null;
  let profileText = "";

  await app.page.route("**/v1/registration/yl-access", async route => {
    if (route.request().method() !== "GET" || !holdNextYl) return route.continue();
    holdNextYl = false;
    const response = await route.fetch();
    const body = await response.body();
    staleText = body.toString("utf8").slice(0, 300);
    heldStale = response;
    staleCaptured = true;
    await new Promise(resolve => { releaseStale = resolve; });
    const headers = { ...response.headers() };
    delete headers["content-encoding"];
    delete headers["content-length"];
    await route.fulfill({ status: response.status(), headers, body });
  });
  await app.page.route("**/v1/registration/profile", async route => {
    if (route.request().method() !== "POST" || !holdProfile) return route.continue();
    const response = await route.fetch();
    const body = await response.body();
    profileText = body.toString("utf8").slice(0, 300);
    heldProfile = response;
    profileHeld = true;
    await new Promise(resolve => { releaseProfile = resolve; });
    const headers = { ...response.headers() };
    delete headers["content-encoding"];
    delete headers["content-length"];
    await route.fulfill({ status: response.status(), headers, body });
  });

  holdNextYl = true;
  await app.page.evaluate(() => window.dispatchEvent(new Event("focus")));
  for (let i = 0; i < 160 && !staleCaptured; i++) await sleep(50);
  check(`${tag} background GET captured before save`, staleCaptured && staleText.includes('"selected":false'), staleText.slice(0, 160));
  await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
  holdProfile = true;
  await clickSave(app.page, "บันทึกร่าง");
  await waitRoleState(app.page, "^D7$");
  for (let i = 0; i < 160 && !profileHeld; i++) await sleep(50);
  check(`${tag} profile POST forwarded and held`, profileHeld && !!heldProfile && profileText.includes('"profile"'), { profileHeld, status: heldProfile?.status(), profileText: profileText.slice(0, 120) });

  const preRelease = await snapshot(app.page, app.requests);
  check(`${tag} D7 saved before stale release`, preRelease.roleState === "D7" && preRelease.rolePosts === 1 && preRelease.profilePosts === 1, { state: preRelease.roleState, posts: preRelease.postCalls });
  releaseStale?.();
  await sleep(650);
  await scrollToCard(app.page);
  const shotName = phase.name === "before" ? `before-stale-get-overwrites-d7-to-d1-${vpKey}.png` : `after-stale-get-keeps-d7-${vpKey}.png`;
  let file = await shot(app.page, shotName);
  let s = await snapshot(app.page, app.requests);
  recordFlow(phase, vpKey, phase.name === "before" ? "BEFORE defect: stale background GET (started before role POST) resolves and overwrites saved D7 with D1" : "AFTER: stale background GET (started before role POST) resolves and is ignored; saved D7 remains", file, s);
  check(`${tag} while profile response held: rolePosts 1 profilePosts 1`, s.rolePosts === 1 && s.profilePosts === 1 && s.postCalls[0].path === "/v1/registration/role" && s.postCalls[1].path === "/v1/registration/profile", s.postCalls);
  if (phase.name === "after") {
    check(`${tag} AFTER stale GET ignored, stays D7 saved (no radios)`, s.roleState === "D7" && s.radiosRendered === 0 && (s.cardText || "").includes("ผู้นำกลุ่ม (YL)") && (s.cardText || "").includes("บันทึกแล้ว"), { state: s.roleState, radios: s.radiosRendered, card: (s.cardText || "").slice(0, 160) });
  } else {
    check(`${tag} BEFORE stale GET defect: D7 overwritten to D1 options`, s.roleState === "D1" && s.radiosRendered === 2 && (s.cardText || "").includes("เลือกได้ครั้งเดียว"), { state: s.roleState, radios: s.radiosRendered, card: (s.cardText || "").slice(0, 160) });
  }

  releaseProfile?.();
  await waitForToast(app.page, "บันทึกร่างแล้ว");
  await sleep(700);
  await scrollToCard(app.page);
  file = await shot(app.page, `${phase.name}-stale-get-after-profile-response-${vpKey}.png`);
  s = await snapshot(app.page, app.requests);
  recordFlow(phase, vpKey, "after profile response released: final state after refreshKey background GET", file, s);
  check(`${tag} final toast once`, s.toastTexts.filter(t => t.includes("บันทึกร่างแล้ว")).length === 1, s.toastTexts);
  check(`${tag} final DB role selected`, roleRow().startsWith("YL|") && roleRow().endsWith("|true|false"), roleRow());
  if (phase.name === "after") check(`${tag} AFTER final remains D7`, s.roleState === "D7" && s.radiosRendered === 0, { state: s.roleState, radios: s.radiosRendered });
  if (app.errors.length) manifest.consoleErrors.push({ phase: phase.name, viewport: vpKey, flow: "stale GET", errors: app.errors });
  check(`${tag} no page/console errors`, app.errors.length === 0, app.errors);
  await app.context.close();
}

const browser = await chromium.launch();
try {
  for (const phase of [BEFORE, AFTER]) {
    for (const vp of VIEWPORTS) {
      const vpKey = `${vp.w}x${vp.h}`;
      console.log("== D5 guard", phase.name, vpKey);
      await runD5Guard(browser, phase, vp);
      console.log("== D5 recovery", phase.name, vpKey);
      await runD5Recovery(browser, phase, vp);
      console.log("== stale GET", phase.name, vpKey);
      await runStaleGet(browser, phase, vp);
    }
  }
} finally {
  await browser.close();
}
manifest.checks = checks;
manifest.finishedAt = new Date().toISOString();
manifest.summary = { total: checks.length, passed: checks.filter(c => c.ok).length, failed: checks.filter(c => !c.ok).length };
mkdirSync(`${ROOT}/followup`, { recursive: true });
writeFileSync(`${ROOT}/followup/manifest.json`, JSON.stringify(manifest, null, 2));
console.log("DONE", manifest.summary);
if (manifest.summary.failed) process.exitCode = 1;
