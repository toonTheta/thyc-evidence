// THYC-208 local real-app verification: Next.js production build + local API 18208 + local seeded Postgres 55692.
// Synthetic @example.test accounts only. No Production/real applicant data.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium, webkit } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc208-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = process.env.OUT || "/Users/siradanaisutin/OpenBot/Shared/THYC-208/evidence";
mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || "http://127.0.0.1:4208";
const API = process.env.API || "http://127.0.0.1:18208";
const WEB_SHA = process.env.WEB_SHA || "WORKTREE";
const API_SHA = process.env.API_SHA || "WORKTREE";
const UID = "00000000-0000-4000-8000-000000000007"; // cand-b@example.test synthetic
const UID_OTHER = "00000000-0000-4000-8000-000000000008"; // cand-grouped@example.test synthetic
const UID_BLANK = "00000000-0000-4000-8000-000000000010"; // cand-incomplete@example.test synthetic
const VPS = [[1440, 900], [390, 844]];
const PSQL = "/opt/homebrew/opt/postgresql@17/bin/psql";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [];
const shots = [];
const manifest = { webSha: WEB_SHA, apiSha: API_SHA, env: "Next.js production build (127.0.0.1:4208) + local API 18208 + local seeded Postgres 55692 (registration_feature_test); synthetic @example.test accounts only", startedAt: new Date().toISOString(), checks, shots, measurements: {} };

function psql(sql) {
  return execFileSync(PSQL, ["-h", "127.0.0.1", "-p", "55692", "-U", "postgres", "-d", "registration_feature_test", "-Atc", sql], { encoding: "utf8", env: { ...process.env, LC_ALL: "C", LANG: "C" } }).trim();
}
function check(name, ok, detail = "") {
  const item = { name, ok: !!ok, detail: typeof detail === "string" ? detail.slice(0, 900) : JSON.stringify(detail).slice(0, 900) };
  checks.push(item);
  console.log(item.ok ? "PASS" : "FAIL", name, item.detail);
}
function newToken(uid, label = "thyc208-verify") {
  const token = Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  psql(`WITH s AS (INSERT INTO auth_refresh_sessions(user_id,user_agent,expires_at) VALUES ('${uid}','${label}',now()+interval '7 days') RETURNING id) INSERT INTO auth_refresh_tokens(session_id,token_digest) SELECT id,sha256(convert_to('${token}','UTF8')) FROM s;`);
  return token;
}
const staffPassword = readFileSync("/tmp/thyc208-staff-pass", "utf8").trim();
async function staffLoginFresh() {
  const res = await fetch(`${API}/v1/staff/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ username: "thyc208.staff", password: staffPassword }) });
  if (res.status !== 200) throw new Error(`staff login failed ${res.status}`);
  const login = await res.json();
  const cookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [res.headers.get("set-cookie") || ""];
  const raw = cookies.map(c => c.split(";")[0]).find(c => c.startsWith("staff_refresh="));
  if (!raw) throw new Error("staff_refresh cookie missing from login response");
  return { refresh: decodeURIComponent(raw.slice("staff_refresh=".length)), access: login.accessToken };
}
const initialStaff = await staffLoginFresh();
const staffAccess = initialStaff.access;

async function apiJson(path, opts = {}) {
  const res = await fetch(API + path, opts);
  let body = null;
  try { body = await res.json(); } catch {}
  return { status: res.status, body };
}
async function applicantAccess(uid) {
  const tok = newToken(uid, "thyc208-api-check");
  const r = await apiJson("/v1/auth/refresh", { method: "POST", headers: { "Content-Type": "application/json", Cookie: `registration_refresh=${tok}` }, body: "{}" });
  if (r.status !== 200 || !r.body?.accessToken) throw new Error(`applicant refresh failed ${r.status}`);
  return r.body.accessToken;
}

async function openApplicant(browser, uid, vp) {
  const [w, h] = vp;
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  const token = newToken(uid);
  await context.addCookies([{ name: "registration_refresh", value: token, domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await sleep(1800);
  return { context, page };
}
async function openStaff(browser, path, vp) {
  const [w, h] = vp;
  const login = await staffLoginFresh();
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  await context.addCookies([{ name: "staff_refresh", value: login.refresh, domain: "127.0.0.1", path: "/v1/staff/auth", httpOnly: true, sameSite: "Strict" }]);
  const page = await context.newPage();
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
  await page.getByText("LINE ID", { exact: true }).first().waitFor({ timeout: 20000 });
  await sleep(500);
  return { context, page };
}
async function blurEmail(page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("strong, span, p, div, dd, a")) {
      if (el.children.length === 0 && /@example\.test/.test(el.textContent || "")) el.style.filter = "blur(5px)";
    }
  });
}
async function shot(page, name, meta = {}) {
  await blurEmail(page);
  if (!meta.scrollText) meta.scrollText = "LINE ID";
  if (meta.scrollText) {
    await page.getByText(meta.scrollText, { exact: true }).first().evaluate(el => el.scrollIntoView({ block: "center" })).catch(() => {});
    await sleep(250);
  }
  await page.screenshot({ path: `${OUT}/${name}.png` });
  shots.push({ file: `${name}.png`, webSha: WEB_SHA, apiSha: API_SHA, ...meta });
  console.log("SHOT", name);
}
async function measureApplicant(page) {
  return page.evaluate(() => {
    const rr = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), height: +r.height.toFixed(1) }; };
    const input = document.querySelector("#lineId");
    const field = input?.closest(".profile-field");
    const card = input?.closest('[class*="card"]');
    const cr = card?.getBoundingClientRect();
    const ccs = card ? getComputedStyle(card) : null;
    const cs = input ? getComputedStyle(input) : null;
    const phone = document.querySelector("#phone");
    const pcs = phone ? getComputedStyle(phone) : null;
    const firstName = document.querySelector("#firstName");
    const lastName = document.querySelector("#lastName");
    const label = field?.querySelector("label");
    return {
      innerWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, overflow: document.documentElement.scrollWidth > innerWidth + 1,
      value: input?.value, maxLength: input?.getAttribute("maxlength"), type: input?.type,
      labelText: label?.textContent?.replace(/\s+/g, " ").trim(),
      requiredMark: !!field?.querySelector(".required-mark"),
      hint: field?.querySelector(".field-hint")?.textContent || null,
      describedBy: input?.getAttribute("aria-describedby"),
      ariaInvalid: input?.getAttribute("aria-invalid"),
      fieldText: field?.textContent?.replace(/\s+/g, " ").trim(),
      lineId: rr(input), phone: rr(phone), firstName: rr(firstName), lastName: rr(lastName), card: rr(card),
      cardContent: cr ? { left: +(cr.left + parseFloat(ccs.borderLeftWidth) + parseFloat(ccs.paddingLeft)).toFixed(1), right: +(cr.right - parseFloat(ccs.borderRightWidth) - parseFloat(ccs.paddingRight)).toFixed(1) } : null,
      style: cs ? { boxSizing: cs.boxSizing, width: cs.width, height: cs.height, padding: cs.padding, borderRadius: cs.borderRadius, borderWidth: cs.borderWidth } : null,
      phoneStyle: pcs ? { padding: pcs.padding, borderRadius: pcs.borderRadius, borderWidth: pcs.borderWidth } : null,
    };
  });
}
function geometryOk(m, vp) {
  const ref = vp[0] >= 1000 ? m.lastName : m.firstName;
  return !!(m.lineId && ref && Math.abs(m.lineId.left - ref.left) <= 0.6 && Math.abs(m.lineId.right - ref.right) <= 0.6 && Math.abs(m.lineId.width - ref.width) <= 0.6 && m.cardContent && m.lineId.left >= m.cardContent.left - 0.6 && m.lineId.right <= m.cardContent.right + 0.6 && !m.overflow);
}
async function waitSaveEnabled(page) {
  await page.waitForFunction(() => {
    const b = [...document.querySelectorAll("button")].find(b => (b.textContent || "").includes("บันทึกร่าง"));
    return b && !b.disabled;
  }, null, { timeout: 15000 });
}
async function clickSaveDraft(page) {
  await waitSaveEnabled(page);
  const [resp] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith("/v1/registration/profile") && r.request().method() === "POST", { timeout: 15000 }),
    page.getByRole("button", { name: /บันทึกร่าง/ }).click(),
  ]);
  const req = JSON.parse(resp.request().postData() || "{}");
  await sleep(700);
  return { status: resp.status(), body: await resp.json().catch(() => null), sent: req };
}
function staffCell(page) {
  return page.getByText("LINE ID", { exact: true }).first().evaluate(el => ({ tag: el.tagName, next: el.nextElementSibling?.textContent?.trim() }));
}

// API preconditions
psql(`update registration_profiles set line_id=null where user_id in ('${UID}','${UID_OTHER}','${UID_BLANK}');`);
const ownerAccess = await applicantAccess(UID);
const otherAccess = await applicantAccess(UID_OTHER);
const initialProfile = await apiJson("/v1/registration/profile", { headers: { Authorization: `Bearer ${ownerAccess}` } });
check("API initial owner GET has lineId empty string", initialProfile.status === 200 && initialProfile.body?.profile?.lineId === "", { status: initialProfile.status, lineId: initialProfile.body?.profile?.lineId });
const otherInitial = await apiJson("/v1/registration/profile", { headers: { Authorization: `Bearer ${otherAccess}` } });
check("API other applicant initial GET has own empty lineId", otherInitial.status === 200 && otherInitial.body?.profile?.lineId === "", { status: otherInitial.status, lineId: otherInitial.body?.profile?.lineId });
const unauthStaff = await apiJson(`/v1/staff/applicants/${UID}`);
check("staff detail API without token is 401", unauthStaff.status === 401, { status: unauthStaff.status });
const unauthProfile = await apiJson("/v1/registration/profile");
check("applicant profile API without session is 401", unauthProfile.status === 401, { status: unauthProfile.status });

const chromiumBrowser = await chromium.launch({ headless: true });
const webkitBrowser = await webkit.launch({ headless: true });

// ---------- Chromium applicant flow + screenshots ----------
for (const vp of VPS) {
  const key = `chromium:${vp.join("x")}`;
  const vpLabel = vp.join("×");
  const vpFile = vp.join("x");
  psql(`update registration_profiles set line_id=null where user_id='${UID}';`);
  const { context, page } = await openApplicant(chromiumBrowser, UID, vp);

  // 1) before fill (blank line ID)
  const m0 = await measureApplicant(page);
  manifest.measurements[`${key}:before`] = m0;
  check(`${key}: before fill geometry matches ${vp[0] >= 1000 ? "right column" : "single column"} and inside card`, geometryOk(m0, vp), { lineId: m0.lineId, ref: vp[0] >= 1000 ? m0.lastName : m0.firstName, cardContent: m0.cardContent, overflow: m0.overflow });
  check(`${key}: LINE ID height/radius/padding match phone input`, m0.lineId && m0.phone && Math.abs(m0.lineId.height - m0.phone.height) <= 0.6 && m0.style.borderRadius === m0.phoneStyle.borderRadius && m0.style.padding === m0.phoneStyle.padding && m0.style.borderWidth === m0.phoneStyle.borderWidth, { lineId: m0.lineId, phone: m0.phone, style: m0.style, phoneStyle: m0.phoneStyle });
  check(`${key}: label LINE ID, no star, no helper text, type text maxlength 100`, m0.labelText === "LINE ID" && !m0.requiredMark && m0.hint === null && m0.describedBy === null && m0.fieldText === "LINE ID" && m0.type === "text" && m0.maxLength === "100", m0);
  await shot(page, `applicant-before-blank-chromium-${vpFile}`, { scrollText: "LINE ID", page: "/", browser: "Chromium", state: "Step 1 ฟอร์มก่อนกรอก LINE ID (เว้นว่าง)", viewport: vpLabel, caption: `BEFORE FILL ${vpLabel} · / Step 1 “ข้อมูลทั่วไป” · LINE ID blank (optional, no star, no helper) · Web ${WEB_SHA} / API ${API_SHA}` });

  // 2) blank draft save passes
  const blankSave = await clickSaveDraft(page);
  check(`${key}: blank LINE ID draft save POST 200 with lineId "" and no field error`, blankSave.status === 200 && blankSave.sent.profile?.lineId === "" && !blankSave.body?.fields?.lineId && psql(`select coalesce(line_id,'') from registration_profiles where user_id='${UID}';`) === "", { status: blankSave.status, sentLineId: blankSave.sent.profile?.lineId, db: psql(`select coalesce(line_id,'') from registration_profiles where user_id='${UID}';`) });

  // 3) type with surrounding spaces; save trims; reload persists
  const input = page.locator("#lineId");
  await input.scrollIntoViewIfNeeded();
  await input.fill("  @synthetic_line  ");
  check(`${key}: required star absent with typed value`, (await page.locator("#lineId").evaluate(el => el.closest(".profile-field")?.querySelector(".required-mark") === null)) === true);
  await sleep(4200);
  await input.scrollIntoViewIfNeeded();
  await shot(page, `applicant-after-fill-chromium-${vpFile}`, { scrollText: "LINE ID", page: "/", browser: "Chromium", state: "Step 1 กรอก LINE ID @synthetic_line (ยังไม่บันทึก)", viewport: vpLabel, caption: `AFTER FILL ${vpLabel} · / Step 1 “ข้อมูลทั่วไป” · LINE ID = @synthetic_line (typed with spaces, unsaved) · Web ${WEB_SHA} / API ${API_SHA}` });
  const fillSave = await clickSaveDraft(page);
  check(`${key}: typed LINE ID trimmed before POST + 200`, fillSave.status === 200 && fillSave.sent.profile?.lineId === "@synthetic_line", { status: fillSave.status, sentLineId: fillSave.sent.profile?.lineId });
  check(`${key}: DB stores trimmed LINE ID`, psql(`select coalesce(line_id,'') from registration_profiles where user_id='${UID}';`) === "@synthetic_line", psql(`select coalesce(line_id,'') from registration_profiles where user_id='${UID}';`));
  await page.reload({ waitUntil: "domcontentloaded" });
  await sleep(1600);
  const afterReload = await measureApplicant(page);
  manifest.measurements[`${key}:saved`] = afterReload;
  check(`${key}: reload shows saved LINE ID`, afterReload.value === "@synthetic_line", { value: afterReload.value });
  check(`${key}: saved layout matches ${vp[0] >= 1000 ? "right column" : "single column"} and stays inside card`, geometryOk(afterReload, vp), { lineId: afterReload.lineId, ref: vp[0] >= 1000 ? afterReload.lastName : afterReload.firstName, cardContent: afterReload.cardContent, overflow: afterReload.overflow });
  await shot(page, `applicant-saved-reload-chromium-${vpFile}`, { scrollText: "LINE ID", page: "/", browser: "Chromium", state: "Step 1 บันทึกแล้ว reload แสดง LINE ID @synthetic_line", viewport: vpLabel, caption: `SAVED + RELOAD ${vpLabel} · / Step 1 “ข้อมูลทั่วไป” · LINE ID = @synthetic_line persisted and shown after reload · Web ${WEB_SHA} / API ${API_SHA}` });
  await context.close();
}

// Staff sees value while UID has saved LINE ID; staff fallback for blank UID_BLANK.
// Capture both live staff detail views: overview /staff/applicants/{id} and manage /staff/applicants/{id}/manage.
for (const vp of VPS) {
  const vpLabel = vp.join("×");
  const vpFile = vp.join("x");
  const overview = await openStaff(chromiumBrowser, `/staff/applicants/${UID}`, vp);
  const overviewCell = await staffCell(overview.page);
  const overviewReadOnly = (await overview.page.locator("input, textarea, select").evaluateAll(els => els.filter(el => /@synthetic_line/.test(el.value || "")).length)) === 0;
  check(`chromium:${vpLabel}: staff overview sees LINE ID read-only`, overviewCell.tag === "DT" && overviewCell.next === "@synthetic_line" && overviewReadOnly, overviewCell);
  await shot(overview.page, `staff-overview-sees-lineid-chromium-${vpFile}`, { scrollText: "LINE ID", page: `/staff/applicants/${UID}`, browser: "Chromium", state: "Staff ApplicantDetail (overview) แสดง LINE ID @synthetic_line read-only", viewport: vpLabel, caption: `STAFF OVERVIEW ${vpLabel} · /staff/applicants/${UID} · LINE ID = @synthetic_line read-only · Web ${WEB_SHA} / API ${API_SHA}` });
  await overview.context.close();

  const manage = await openStaff(chromiumBrowser, `/staff/applicants/${UID}/manage`, vp);
  const manageCell = await staffCell(manage.page);
  const manageReadOnly = (await manage.page.locator("input, textarea, select").evaluateAll(els => els.filter(el => /@synthetic_line/.test(el.value || "")).length)) === 0;
  check(`chromium:${vpLabel}: staff manage detail sees LINE ID read-only`, manageCell.tag === "DT" && manageCell.next === "@synthetic_line" && manageReadOnly, manageCell);
  await shot(manage.page, `staff-manage-sees-lineid-chromium-${vpFile}`, { scrollText: "LINE ID", page: `/staff/applicants/${UID}/manage`, browser: "Chromium", state: "Staff ApplicantDetail (manage) แสดง LINE ID @synthetic_line read-only", viewport: vpLabel, caption: `STAFF MANAGE DETAIL ${vpLabel} · /staff/applicants/${UID}/manage · LINE ID = @synthetic_line read-only · Web ${WEB_SHA} / API ${API_SHA}` });
  await manage.context.close();

  const fallback = await openStaff(chromiumBrowser, `/staff/applicants/${UID_BLANK}`, vp);
  const ftext = await staffCell(fallback.page);
  check(`chromium:${vpLabel}: staff blank LINE ID shows fallback —`, ftext.tag === "DT" && ftext.next === "—", ftext);
  await shot(fallback.page, `staff-lineid-blank-fallback-chromium-${vpFile}`, { scrollText: "LINE ID", page: `/staff/applicants/${UID_BLANK}`, browser: "Chromium", state: "Staff ApplicantDetail LINE ID ว่าง แสดง fallback —", viewport: vpLabel, caption: `STAFF BLANK FALLBACK ${vpLabel} · /staff/applicants/${UID_BLANK} · LINE ID blank shows — · Web ${WEB_SHA} / API ${API_SHA}` });
  await fallback.context.close();
}

// Clear + reload (Chromium) for both viewports
for (const vp of VPS) {
  const key = `chromium:${vp.join("x")}`;
  const vpLabel = vp.join("×");
  const vpFile = vp.join("x");
  psql(`update registration_profiles set line_id='@synthetic_line' where user_id='${UID}';`);
  const { context, page } = await openApplicant(chromiumBrowser, UID, vp);
  const input = page.locator("#lineId");
  check(`${key}: prefilled saved value before clear`, (await input.inputValue()) === "@synthetic_line", await input.inputValue());
  await input.fill("");
  const clearSave = await clickSaveDraft(page);
  check(`${key}: clearing LINE ID sends explicit "" and returns 200`, clearSave.status === 200 && clearSave.sent.profile?.lineId === "", { status: clearSave.status, sent: clearSave.sent.profile?.lineId });
  check(`${key}: DB cleared`, psql(`select coalesce(line_id,'') from registration_profiles where user_id='${UID}';`) === "", psql(`select coalesce(line_id,'') from registration_profiles where user_id='${UID}';`));
  await page.reload({ waitUntil: "domcontentloaded" });
  await sleep(1600);
  check(`${key}: reload after clear shows empty value`, (await page.locator("#lineId").inputValue()) === "", await page.locator("#lineId").inputValue());
  await shot(page, `applicant-cleared-blank-chromium-${vpFile}`, { scrollText: "LINE ID", page: "/", browser: "Chromium", state: "Step 1 ล้าง LINE ID บันทึกแล้ว reload (เว้นว่าง)", viewport: vpLabel, caption: `CLEARED + RELOAD ${vpLabel} · / Step 1 “ข้อมูลทั่วไป” · LINE ID cleared to blank, save passes, reload shows blank · Web ${WEB_SHA} / API ${API_SHA}` });
  await context.close();
}

// WebKit layout + core flow checks (no extra screenshots needed)
for (const vp of VPS) {
  const key = `webkit:${vp.join("x")}`;
  psql(`update registration_profiles set line_id=null where user_id='${UID}';`);
  const { context, page } = await openApplicant(webkitBrowser, UID, vp);
  const m = await measureApplicant(page);
  manifest.measurements[`${key}:before`] = m;
  check(`${key}: before fill geometry/inside-card/no-overflow`, geometryOk(m, vp), { lineId: m.lineId, ref: vp[0] >= 1000 ? m.lastName : m.firstName, cardContent: m.cardContent, overflow: m.overflow });
  check(`${key}: label/optional/no-helper`, m.labelText === "LINE ID" && !m.requiredMark && m.hint === null && m.fieldText === "LINE ID", { labelText: m.labelText, requiredMark: m.requiredMark, hint: m.hint });
  await page.locator("#lineId").fill("  @webkit_line  ");
  const save = await clickSaveDraft(page);
  check(`${key}: save trims + 200`, save.status === 200 && save.sent.profile?.lineId === "@webkit_line", { status: save.status, sent: save.sent.profile?.lineId });
  await page.reload({ waitUntil: "domcontentloaded" });
  await sleep(1500);
  const mr = await measureApplicant(page);
  manifest.measurements[`${key}:saved`] = mr;
  check(`${key}: reload shows value and stays inside card`, mr.value === "@webkit_line" && geometryOk(mr, vp), { value: mr.value, lineId: mr.lineId, ref: vp[0] >= 1000 ? mr.lastName : mr.firstName, cardContent: mr.cardContent, overflow: mr.overflow });
  await context.close();
}
await webkitBrowser.close();

// API verification: owner GET/staff read/other user isolation
psql(`update registration_profiles set line_id='@synthetic_line' where user_id='${UID}';`);
const ownerAfter = await apiJson("/v1/registration/profile", { headers: { Authorization: `Bearer ${ownerAccess}` } });
check("API owner GET returns saved lineId", ownerAfter.status === 200 && ownerAfter.body?.profile?.lineId === "@synthetic_line", { status: ownerAfter.status, lineId: ownerAfter.body?.profile?.lineId });
const otherAfter = await apiJson("/v1/registration/profile", { headers: { Authorization: `Bearer ${otherAccess}` } });
check("API other applicant GET returns own empty lineId (no leak)", otherAfter.status === 200 && otherAfter.body?.profile?.lineId === "", { status: otherAfter.status, lineId: otherAfter.body?.profile?.lineId });
const staffDetail = await apiJson(`/v1/staff/applicants/${UID}`, { headers: { Authorization: `Bearer ${staffAccess}` } });
check("API staff detail returns lineId read-only", staffDetail.status === 200 && staffDetail.body?.profile?.profile?.lineId === "@synthetic_line", { status: staffDetail.status, lineId: staffDetail.body?.profile?.profile?.lineId });
const staffBlank = await apiJson(`/v1/staff/applicants/${UID_BLANK}`, { headers: { Authorization: `Bearer ${staffAccess}` } });
check("API staff detail blank returns empty lineId", staffBlank.status === 200 && staffBlank.body?.profile?.profile?.lineId === "", { status: staffBlank.status, lineId: staffBlank.body?.profile?.profile?.lineId });
psql(`update registration_profiles set line_id=null where user_id='${UID}';`);

manifest.finishedAt = new Date().toISOString();
manifest.summary = { total: checks.length, passed: checks.filter(c => c.ok).length, failed: checks.filter(c => !c.ok).length };
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log("SUMMARY", JSON.stringify(manifest.summary));
await chromiumBrowser.close();
if (manifest.summary.failed > 0) process.exit(1);
