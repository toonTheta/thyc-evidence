// THYC-213 combined hotfix real-app evidence on a local synthetic API + PostgreSQL clone.
// BEFORE = production build of a0b3c138 on 4480; AFTER = production build of ce922ad9 on 4481.
// API = local registration-api origin/main build on 18780; DB = isolated PostgreSQL clone on 55750.
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const ROOT = "/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc213-role-save";
const OUT = `${ROOT}/shots`;
mkdirSync(OUT, { recursive: true });
const BEFORE = { name: "before", base: "http://127.0.0.1:4480", sha: "a0b3c1381b057cb9f31e702699dc0ebce474324a" };
const AFTER = { name: "after", base: "http://127.0.0.1:4481", sha: "1f5a8750fb533e36a9f3d6138b2fd11a1f8f3d80" };
const VIEWPORTS = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const PSQL = "/opt/homebrew/opt/postgresql@17/bin/psql";
const DB = "registration_feature_test";
const PGPORT = "55750";
const API = "http://127.0.0.1:18780";
const UID = {
  unselected: "00000000-0000-4000-8000-000000000007",
  ylActive: "00000000-0000-4000-8000-000000000001",
  ylInactive: "00000000-0000-4000-8000-000000000011",
};
const NAT_ID = "1100000000016";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const manifest = { ticket: "THYC-213", scope: "P1 Card 05 gap + remove role save button + combined role-first save", before: BEFORE, after: AFTER, env: "production builds of real web app; real registration-api origin/main cd7a68b on 127.0.0.1:18780; isolated clone of local synthetic PostgreSQL on 127.0.0.1:55750; synthetic @example.test accounts only", startedAt: new Date().toISOString(), states: [], flows: [], checks: [], consoleErrors: [] };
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
  if (uid !== UID.unselected) return;
  psql(`update users set applicant_role='member', role_version=0, role_selected=false, role_staff_override=false where id='${uid}'; update registration_profiles set national_id=NULL, national_id_consent_at=NULL, completed_at=now(), first_name='สมปอง', last_name='โบสถ์บี', nickname='ปอง' where user_id='${uid}';`);
}
function setSavedMember(uid = UID.unselected) {
  resetUser();
  psql(`update users set applicant_role='member', role_version=1, role_selected=true, role_staff_override=false where id='${uid}';`);
}
function bumpRoleVersion(uid = UID.unselected, delta = 2) {
  psql(`update users set role_version = role_version + ${delta} where id='${uid}';`);
}
function roleRow(uid = UID.unselected) {
  return psql(`select applicant_role||'|'||role_version||'|'||role_selected||'|'||role_staff_override from users where id='${uid}';`);
}
function tokenFor(uid) {
  const token = Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  psql(`WITH s AS (INSERT INTO auth_refresh_sessions(user_id,user_agent,expires_at) VALUES ('${uid}','thyc213-role-save-evidence',now()+interval '7 days') RETURNING id) INSERT INTO auth_refresh_tokens(session_id,token_digest) SELECT id,sha256(convert_to('${token}','UTF8')) FROM s;`);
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
  await page.addStyleTag({ content: "p,span,div,a { text-rendering: optimizeLegibility; }" });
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
      fieldsetDisplay: fieldset ? getComputedStyle(fieldset).display : null,
      gapOptionsToNotePx: grid && note ? px(rect(note).top - rect(grid).bottom) : null,
      noteSelector: note ? `${note.tagName.toLowerCase()}${note.getAttribute("role") ? `[role=${note.getAttribute("role")}]` : ""}` : null,
      noteText: note ? (note.textContent || "").trim().slice(0, 300) : null,
      cardText: card ? (card.innerText || "").trim().replace(/\s+/g, " ").slice(0, 900) : null,
      noteBg: note ? getComputedStyle(note).backgroundColor : null,
      toastTexts: toasts,
      activeElement: activeInfo,
      workshopHeading: [...document.querySelectorAll("h2")].some(h => h.textContent?.includes("เลือก Workshop")),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      saveErrorText: document.querySelector(".save-error")?.textContent?.trim() ?? null,
      fieldErrorText: document.querySelector("#firstName-error")?.textContent?.trim() ?? null,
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
async function blockRolePost(page, origin) {
  await page.route("**/v1/registration/role", async route => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": origin, "access-control-allow-credentials": "true" }, body: JSON.stringify({ code: "internal_error", message: "synthetic role failure for evidence" }) });
  });
}
async function waitRoleState(page, pattern, timeout = 15000) {
  await page.waitForFunction((p) => { const c = document.querySelector("[data-role-card]"); return c && new RegExp(p).test(c.getAttribute("data-role-state") || ""); }, pattern, { timeout });
}

const browser = await chromium.launch();
try {
  for (const phase of [BEFORE, AFTER]) {
    for (const vp of VIEWPORTS) {
      const vpKey = `${vp.w}x${vp.h}`;
      const mobile = vp.w <= 760;
      const expectedGap = mobile ? 12 : 14;
      const origin = phase.base;
      const tag = `${phase.name}-${vpKey}`;
      console.log("== states", phase.name, vpKey);

      const isAfter = phase.name === "after";
      const oldHelperBody = "การเลือกบทบาทไม่ใช่การอนุมัติใบสมัครค่าย หากต้องการเปลี่ยนภายหลังให้ติดต่อฝ่ายรับสมัคร";
      const newHelperBody = "เมื่อเลือกแล้ว ระบบจะบันทึกตัวเลือกนี้พร้อมกับฟอร์มตอนกดบันทึกร่างหรือบันทึกและถัดไป · การเลือกบทบาทไม่ใช่การอนุมัติใบสมัครค่าย";

      // D1 unselected
      resetUser();
      let app = await openApp(browser, phase.base, UID.unselected, vp);
      await waitRoleState(app.page, "^D1$");
      await scrollToCard(app.page);
      let file = await shot(app.page, `${phase.name}-d1-unselected-${vpKey}.png`);
      let s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D1 unselected", file, ...s });
      check(`${tag} D1 state`, s.roleState === "D1", s.roleState);
      if (isAfter) {
        check(`${tag} D1 gap ${expectedGap}px`, s.gapOptionsToNotePx === expectedGap, { gap: s.gapOptionsToNotePx, fieldsetGap: s.fieldsetGap, display: s.fieldsetDisplay });
        check(`${tag} D1 no role save button`, !s.hasRoleSaveButton && s.cardButtons.length === 0, s.cardButtons);
        check(`${tag} D1 helper copy Rev 3.1`, s.cardText?.includes("เลือกได้ครั้งเดียว") && s.cardText?.includes(newHelperBody), s.noteText);
      } else {
        check(`${tag} D1 BEFORE gap 0px (defect)`, s.gapOptionsToNotePx === 0 && s.fieldsetDisplay === "block", { gap: s.gapOptionsToNotePx, display: s.fieldsetDisplay });
        check(`${tag} D1 BEFORE has disabled card save button`, s.cardButtons.length === 1 && s.cardButtons[0].text === "บันทึกตัวเลือกบทบาท" && s.cardButtons[0].disabled === true, s.cardButtons);
        check(`${tag} D1 BEFORE old helper copy`, s.cardText?.includes("เลือกได้ครั้งเดียว") && s.cardText?.includes(oldHelperBody), s.noteText);
      }
      check(`${tag} D1 no horizontal overflow`, !s.overflowX, s.scrollWidth);

      // D2 selected YL
      await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
      await scrollToCard(app.page);
      file = await shot(app.page, `${phase.name}-d2-yl-selected-${vpKey}.png`);
      s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D2 YL selected (local, unsaved)", file, ...s });
      check(`${tag} D2 state`, s.roleState === "D2", s.roleState);
      if (isAfter) {
        check(`${tag} D2 gap ${expectedGap}px`, s.gapOptionsToNotePx === expectedGap, { gap: s.gapOptionsToNotePx, fieldsetGap: s.fieldsetGap });
        check(`${tag} D2 no role save button`, !s.hasRoleSaveButton, s.cardButtons);
      } else {
        check(`${tag} D2 BEFORE gap 0px (defect)`, s.gapOptionsToNotePx === 0, s.gapOptionsToNotePx);
        check(`${tag} D2 BEFORE has enabled card save button`, s.cardButtons.length === 1 && s.cardButtons[0].text === "บันทึกตัวเลือกบทบาท" && s.cardButtons[0].disabled === false, s.cardButtons);
      }
      check(`${tag} D2 no role POST on select`, s.rolePosts === 0, s.postCalls);
      await app.context.close();

      // D4 role save error
      resetUser();
      app = await openApp(browser, phase.base, UID.unselected, vp);
      await blockRolePost(app.page, origin);
      await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
      if (!isAfter) await app.page.locator("[data-role-card] button").filter({ hasText: "บันทึกตัวเลือกบทบาท" }).click();
      else await clickSave(app.page, "บันทึกร่าง");
      await waitRoleState(app.page, "^D4$");
      await app.page.waitForTimeout(350);
      await scrollToCard(app.page);
      file = await shot(app.page, `${phase.name}-d4-error-${vpKey}.png`);
      s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D4 role save error (non-conflict)", file, ...s });
      check(`${tag} D4 state`, s.roleState === "D4", s.roleState);
      check(`${tag} D4 no success toast`, s.toastTexts.length === 0, s.toastTexts);
      if (isAfter) {
        check(`${tag} D4 gap ${expectedGap}px to alert`, s.gapOptionsToNotePx === expectedGap, { gap: s.gapOptionsToNotePx, fieldsetGap: s.fieldsetGap });
        check(`${tag} D4 copy Rev 3`, s.noteText?.includes("บันทึกตัวเลือกบทบาทไม่สำเร็จ") && s.noteText?.includes("ระบบยังบันทึกตัวเลือกบทบาทไม่ได้ กรุณากดบันทึกอีกครั้ง"), s.noteText);
        check(`${tag} D4 no retry/save button in card`, !s.hasRoleSaveButton && s.cardButtons.length === 0, s.cardButtons);
        check(`${tag} D4 role-first skips profile`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
        check(`${tag} D4 stays step 1`, s.step === "0", s.step);
        check(`${tag} D4 focuses role card`, s.activeElement?.dataRoleCard === true, s.activeElement);
      } else {
        check(`${tag} D4 BEFORE gap 0px to error`, s.gapOptionsToNotePx === 0, { gap: s.gapOptionsToNotePx, fieldsetGap: s.fieldsetGap });
        check(`${tag} D4 BEFORE old error copy`, s.noteText?.includes("ยังบันทึกตัวเลือกไม่สำเร็จ") && s.noteText?.includes("ระบบยังไม่ได้บันทึกบทบาทของคุณ กรุณาลองอีกครั้ง"), s.noteText);
        check(`${tag} D4 BEFORE retry button in card`, s.cardButtons.length === 1 && s.cardButtons[0].text === "ลองอีกครั้ง", s.cardButtons);
        check(`${tag} D4 BEFORE skips profile`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
      }
      await app.context.close();

      // D5 conflict (real 409 via version bump)
      resetUser();
      app = await openApp(browser, phase.base, UID.unselected, vp);
      await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
      bumpRoleVersion(UID.unselected, 2);
      if (!isAfter) await app.page.locator("[data-role-card] button").filter({ hasText: "บันทึกตัวเลือกบทบาท" }).click();
      else await clickSave(app.page, "บันทึกร่าง");
      await waitRoleState(app.page, "^D5$");
      await app.page.waitForTimeout(350);
      await scrollToCard(app.page);
      file = await shot(app.page, `${phase.name}-d5-conflict-${vpKey}.png`);
      s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D5 conflict 409", file, ...s });
      check(`${tag} D5 state`, s.roleState === "D5", s.roleState);
      check(`${tag} D5 conflict title`, s.cardText?.includes("ข้อมูลบทบาทเปลี่ยนจากอีกหน้าต่าง"), s.cardText?.slice(0, 160));
      check(`${tag} D5 reload button only`, s.reloadButton && s.cardButtons.length === 1 && s.cardButtons[0].text === "โหลดข้อมูลล่าสุด", s.cardButtons);
      check(`${tag} D5 no options rendered`, s.fieldsetGap === null, s.fieldsetGap);
      if (isAfter) {
        check(`${tag} D5 conflict copy Rev 3`, s.cardText?.includes("เพื่อไม่ให้บันทึกทับข้อมูลใหม่ กรุณาโหลดข้อมูลล่าสุดก่อนดำเนินการต่อ"), s.cardText?.slice(0, 200));
        check(`${tag} D5 role-first skips profile`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
        check(`${tag} D5 no success toast`, s.toastTexts.length === 0, s.toastTexts);
        check(`${tag} D5 stays step 1`, s.step === "0", s.step);
      } else {
        check(`${tag} D5 BEFORE conflict body`, s.cardText?.includes("เพื่อไม่ให้บันทึกทับข้อมูลใหม่ กรุณาโหลดข้อมูลล่าสุดก่อนเลือกอีกครั้ง"), s.cardText?.slice(0, 200));
        check(`${tag} D5 BEFORE skips profile`, s.rolePosts === 1 && s.profilePosts === 0, s.postCalls);
      }
      await app.context.close();

      // D6 saved member (DB state)
      setSavedMember();
      app = await openApp(browser, phase.base, UID.unselected, vp);
      await waitRoleState(app.page, "^D6$");
      await scrollToCard(app.page);
      file = await shot(app.page, `${phase.name}-d6-saved-member-${vpKey}.png`);
      s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D6 saved member", file, ...s });
      check(`${tag} D6 state`, s.roleState === "D6", s.roleState);
      check(`${tag} D6 no card buttons`, s.cardButtons.length === 0 && !s.hasRoleSaveButton, s.cardButtons);
      check(`${tag} D6 locked copy`, s.cardText?.includes("คุณสมัครในฐานะสมาชิกทั่วไป หากต้องการเปลี่ยนบทบาทภายหลังให้ติดต่อฝ่ายรับสมัคร"), s.cardText?.slice(0, 200));
      await app.context.close();

      // D7 saved YL active
      app = await openApp(browser, phase.base, UID.ylActive, vp);
      await waitRoleState(app.page, "^D7$");
      await scrollToCard(app.page);
      file = await shot(app.page, `${phase.name}-d7-saved-yl-active-${vpKey}.png`);
      s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D7 saved YL active", file, ...s });
      check(`${tag} D7 state`, s.roleState === "D7", s.roleState);
      check(`${tag} D7 only YL link, no save button`, !s.hasRoleSaveButton && s.cardButtons.length === 1 && s.cardButtons[0].tag === "a" && s.cardButtons[0].text === "เข้าสู่พื้นที่ YL" && s.cardButtons[0].href === "/yl/groups", s.cardButtons);
      await app.context.close();

      // D8 saved YL inactive (no church -> checklist)
      app = await openApp(browser, phase.base, UID.ylInactive, vp);
      await waitRoleState(app.page, "^D8$");
      await app.page.waitForSelector("[data-yl-checklist]", { timeout: 10000 }).catch(() => {});
      await scrollToCard(app.page);
      file = await shot(app.page, `${phase.name}-d8-saved-yl-inactive-${vpKey}.png`);
      s = await snapshot(app.page, app.requests);
      manifest.states.push({ phase: phase.name, sha: phase.sha, viewport: vpKey, state: "D8 saved YL inactive (checklist)", file, ...s });
      check(`${tag} D8 state`, s.roleState === "D8", s.roleState);
      check(`${tag} D8 no save button`, !s.hasRoleSaveButton && s.cardButtons.every(b => b.tag === "a"), s.cardButtons);
      check(`${tag} D8 inactive copy + checklist`, s.cardText?.includes("ยังใช้สิทธิ์จัดการกลุ่มไม่ได้ เพราะยังไม่มีคริสตจักรในโปรไฟล์") && s.cardText?.includes("สิ่งที่ต้องทำเพิ่ม"), s.cardText?.slice(0, 240));
      await app.context.close();
      resetUser();
      if (app.errors.length) manifest.consoleErrors.push({ phase: phase.name, viewport: vpKey, state: "D1-D8", errors: app.errors });
    }
  }

  // AFTER-ONLY FLOWS (real API + DB, 409 via DB bump, 500 injected only for role failure)
  for (const vp of VIEWPORTS) {
    const vpKey = `${vp.w}x${vp.h}`;
    const mobile = vp.w <= 760;
    const expectedGap = mobile ? 12 : 14;
    const tag = `after-${vpKey}`;
    const base = AFTER.base;
    const origin = base;
    console.log("== flows", vpKey);

    // Flow 1: validation no selection + complete
    resetUser();
    let app = await openApp(browser, base, UID.unselected, vp);
    await prepareComplete(app.page);
    await clickSave(app.page, "บันทึกและถัดไป");
    await app.page.waitForSelector('[data-role-card] [role="alert"]', { timeout: 10000 });
    await app.page.waitForTimeout(500);
    await scrollToCard(app.page);
    let file = await shot(app.page, `after-flow-validation-complete-no-role-${vpKey}.png`);
    let s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "validation: complete without role is blocked", file, ...s });
    check(`${tag} validation alert copy`, s.noteText?.includes("เลือกบทบาทก่อนบันทึกและถัดไป") && s.noteText?.includes("กรุณาเลือกสมาชิกทั่วไปหรือผู้นำกลุ่ม (YL) ก่อนไปขั้นถัดไป"), s.noteText);
    check(`${tag} validation gap ${expectedGap}px`, s.gapOptionsToNotePx === expectedGap, s.gapOptionsToNotePx);
    check(`${tag} validation no API POST`, s.rolePosts === 0 && s.profilePosts === 0 && s.postCalls.length === 0, s.postCalls);
    check(`${tag} validation focus first radio`, s.activeElement?.tag === "input" && s.activeElement?.type === "radio" && s.activeElement?.value === "member" && s.activeElement?.inRoleCard === true, s.activeElement);
    check(`${tag} validation stays step 1`, s.step === "0" && !s.workshopHeading, { step: s.step, workshopHeading: s.workshopHeading });
    check(`${tag} validation no success toast`, s.toastTexts.length === 0, s.toastTexts);
    await app.context.close();

    // Flow 2: role fail D4 -> no profile -> retry role+profile -> step 2
    resetUser();
    app = await openApp(browser, base, UID.unselected, vp);
    await prepareComplete(app.page);
    await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
    await blockRolePost(app.page, origin);
    await clickSave(app.page, "บันทึกและถัดไป");
    await waitRoleState(app.page, "^D4$");
    await app.page.waitForTimeout(500);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-flow-role-fail-d4-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "role fail during complete -> D4, no profile, no toast", file, ...s });
    check(`${tag} role fail D4 state`, s.roleState === "D4", s.roleState);
    check(`${tag} role fail D4 copy`, s.noteText?.includes("บันทึกตัวเลือกบทบาทไม่สำเร็จ") && s.noteText?.includes("ระบบยังบันทึกตัวเลือกบทบาทไม่ได้ กรุณากดบันทึกอีกครั้ง"), s.noteText);
    check(`${tag} role fail only role POST, no profile`, s.rolePosts === 1 && s.profilePosts === 0 && s.postCalls.length === 1 && s.postCalls[0].path === "/v1/registration/role", s.postCalls);
    check(`${tag} role fail no toast`, s.toastTexts.length === 0, s.toastTexts);
    check(`${tag} role fail stays step 1`, s.step === "0" && !s.workshopHeading, { step: s.step, workshopHeading: s.workshopHeading });
    check(`${tag} role fail focus card`, s.activeElement?.dataRoleCard === true, s.activeElement);
    await app.page.unroute("**/v1/registration/role");
    await clickSave(app.page, "บันทึกและถัดไป");
    await app.page.waitForFunction(() => [...document.querySelectorAll("h2")].some(h => h.textContent?.includes("เลือก Workshop")), null, { timeout: 20000 });
    await app.page.waitForTimeout(250);
    file = await shot(app.page, `after-flow-role-fail-retry-success-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "role fail retry via main save -> role then profile success, step 2", file, ...s });
    check(`${tag} retry success API order`, s.rolePosts === 2 && s.profilePosts === 1 && s.postCalls.length === 3 && s.postCalls.map(c => c.path).join(",") === "/v1/registration/role,/v1/registration/role,/v1/registration/profile" && s.postCalls[2].intent === "complete", s.postCalls);
    check(`${tag} retry success step 2`, s.step === "1" && s.workshopHeading, { step: s.step, workshopHeading: s.workshopHeading });
    check(`${tag} retry success toast once`, s.toastTexts.some(t => t.includes("บันทึกข้อมูลทั่วไปแล้ว")), s.toastTexts);
    check(`${tag} retry DB role selected`, roleRow() === "YL|1|true|false", roleRow());
    await app.context.close();

    // Flow 3: real 409 conflict -> reload -> choose -> save
    resetUser();
    app = await openApp(browser, base, UID.unselected, vp);
    await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
    bumpRoleVersion(UID.unselected, 2);
    await clickSave(app.page, "บันทึกร่าง");
    await waitRoleState(app.page, "^D5$");
    await app.page.waitForTimeout(500);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-flow-conflict-d5-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "role_conflict 409 -> D5, no profile, no toast", file, ...s });
    check(`${tag} conflict D5 state`, s.roleState === "D5", s.roleState);
    check(`${tag} conflict reload only`, s.reloadButton && s.cardButtons.length === 1, s.cardButtons);
    check(`${tag} conflict skips profile`, s.rolePosts === 1 && s.profilePosts === 0 && s.postCalls.length === 1, s.postCalls);
    check(`${tag} conflict no toast`, s.toastTexts.length === 0, s.toastTexts);

    // Unresolved D5 must also block a draft save and return focus to the card (no profile POST, no toast).
    await clickSave(app.page, "บันทึกร่าง");
    await app.page.waitForTimeout(400);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "unresolved D5: draft click blocked (no profile POST, no toast, focus card)", file: null, ...s });
    check(`${tag} unresolved D5 blocks draft`, s.roleState === "D5" && s.rolePosts === 1 && s.profilePosts === 0 && s.toastTexts.length === 0, { state: s.roleState, posts: s.postCalls, toasts: s.toastTexts });
    check(`${tag} unresolved D5 draft focuses card`, s.activeElement?.dataRoleCard === true, s.activeElement);

    await app.page.locator("[data-role-card] button").filter({ hasText: "โหลดข้อมูลล่าสุด" }).click();
    await waitRoleState(app.page, "^D1$");
    await app.page.waitForFunction(() => document.querySelector("[data-role-card] input[type=radio]") && !document.querySelector("[data-role-card] input[type=radio]").checked);
    await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
    await clickSave(app.page, "บันทึกร่าง");
    await waitRoleState(app.page, "^D[678]$");
    await app.page.waitForFunction(() => document.querySelectorAll("[data-sonner-toast]").length > 0, null, { timeout: 10000 });
    await app.page.waitForTimeout(300);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-flow-conflict-reloaded-save-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "after conflict reload + choose + draft -> role then profile success", file, ...s });
    check(`${tag} conflict retry API`, s.rolePosts === 2 && s.profilePosts === 1 && s.postCalls.length === 3 && s.postCalls[0].path === "/v1/registration/role" && s.postCalls[1].path === "/v1/registration/role" && s.postCalls[1].expectedVersion === 2 && s.postCalls[2].path === "/v1/registration/profile" && s.postCalls[2].intent === "draft", s.postCalls);
    check(`${tag} conflict retry saved state`, /^D[678]$/.test(s.roleState || ""), s.roleState);
    check(`${tag} conflict retry toast draft once`, s.toastTexts.some(t => t.includes("บันทึกร่างแล้ว")), s.toastTexts);
    check(`${tag} conflict retry DB role selected`, roleRow().startsWith("YL|") && roleRow().endsWith("|true|false"), roleRow());
    await app.context.close();

    // Flow 4: role ok + profile invalid -> saved state + field errors, no toast, no role repost on retry
    resetUser();
    app = await openApp(browser, base, UID.unselected, vp);
    await prepareComplete(app.page);
    await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
    await app.page.locator("#firstName").fill("");
    await clickSave(app.page, "บันทึกและถัดไป");
    await app.page.waitForSelector("#firstName-error", { timeout: 15000 });
    await waitRoleState(app.page, "^D[678]$");
    await app.page.waitForTimeout(500);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-flow-role-ok-profile-invalid-card-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "role ok + profile invalid -> saved state, field error, no toast (card view)", file, ...s });
    check(`${tag} profile invalid role saved state`, /^D[678]$/.test(s.roleState || ""), s.roleState);
    check(`${tag} profile invalid API order`, s.rolePosts === 1 && s.profilePosts === 1 && s.postCalls.length === 2 && s.postCalls[0].path === "/v1/registration/role" && s.postCalls[0].role === "YL" && s.postCalls[0].expectedVersion === 0 && s.postCalls[1].path === "/v1/registration/profile" && s.postCalls[1].intent === "complete", s.postCalls);
    check(`${tag} profile invalid field error`, s.fieldErrorText === "กรุณากรอกข้อมูลนี้", s.fieldErrorText);
    check(`${tag} profile invalid form notice`, s.saveErrorText === "กรุณาตรวจสอบช่องที่มีข้อความแจ้งเตือน", s.saveErrorText);
    check(`${tag} profile invalid no toast`, s.toastTexts.length === 0, s.toastTexts);
    check(`${tag} profile invalid stays step 1`, s.step === "0" && !s.workshopHeading, { step: s.step, workshopHeading: s.workshopHeading });
    check(`${tag} profile invalid DB role already saved`, roleRow().startsWith("YL|") && roleRow().endsWith("|true|false"), roleRow());
    await app.page.locator("#firstName").evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await app.page.waitForTimeout(150);
    file = await shot(app.page, `after-flow-role-ok-profile-invalid-field-${vpKey}.png`);
    await app.page.locator("#firstName").fill("สมปอง");
    await app.page.waitForFunction(() => {
      const btn = [...document.querySelectorAll("button")].find(b => (b.textContent || "").trim() === "บันทึกและถัดไป");
      return btn && !btn.disabled;
    });
    await clickSave(app.page, "บันทึกและถัดไป");
    await app.page.waitForFunction(() => [...document.querySelectorAll("h2")].some(h => h.textContent?.includes("เลือก Workshop")), null, { timeout: 20000 });
    await app.page.waitForTimeout(250);
    file = await shot(app.page, `after-flow-role-ok-profile-retry-success-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "after profile invalid fixed, retry saves only profile, step 2", file, ...s });
    check(`${tag} profile retry no role repost`, s.rolePosts === 1 && s.profilePosts === 2 && s.postCalls.length === 3 && s.postCalls.map(c => c.path).join(",") === "/v1/registration/role,/v1/registration/profile,/v1/registration/profile" && s.postCalls[2].intent === "complete", s.postCalls);
    check(`${tag} profile retry step 2`, s.step === "1" && s.workshopHeading, { step: s.step, workshopHeading: s.workshopHeading });
    check(`${tag} profile retry toast once`, s.toastTexts.some(t => t.includes("บันทึกข้อมูลทั่วไปแล้ว")), s.toastTexts);
    await app.context.close();

    // Flow 5: role + profile draft success in one click
    resetUser();
    app = await openApp(browser, base, UID.unselected, vp);
    await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
    await clickSave(app.page, "บันทึกร่าง");
    await waitRoleState(app.page, "^D[678]$");
    await app.page.waitForFunction(() => [...document.querySelectorAll("[data-sonner-toast]")].some(el => el.textContent?.includes("บันทึกร่างแล้ว")), null, { timeout: 10000 });
    await app.page.waitForTimeout(300);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-flow-role-profile-success-draft-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "draft click saves role then profile, saved state + single draft toast", file, ...s });
    check(`${tag} draft success API order`, s.rolePosts === 1 && s.profilePosts === 1 && s.postCalls.length === 2 && s.postCalls[0].path === "/v1/registration/role" && s.postCalls[0].role === "YL" && s.postCalls[0].expectedVersion === 0 && s.postCalls[1].path === "/v1/registration/profile" && s.postCalls[1].intent === "draft", s.postCalls);
    check(`${tag} draft success saved state`, /^D[678]$/.test(s.roleState || ""), s.roleState);
    check(`${tag} draft success toast once`, s.toastTexts.some(t => t.includes("บันทึกร่างแล้ว")), s.toastTexts);
    check(`${tag} draft success stays step 1`, s.step === "0", s.step);
    await app.context.close();

    // Flow 6: role + profile complete success in one click -> step 2
    resetUser();
    app = await openApp(browser, base, UID.unselected, vp);
    await prepareComplete(app.page);
    await selectRole(app.page, "ผู้นำกลุ่ม (YL)");
    await clickSave(app.page, "บันทึกและถัดไป");
    await app.page.waitForFunction(() => [...document.querySelectorAll("h2")].some(h => h.textContent?.includes("เลือก Workshop")), null, { timeout: 20000 });
    await app.page.waitForTimeout(250);
    file = await shot(app.page, `after-flow-role-profile-success-complete-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "complete click saves role then profile, single toast, advances to step 2", file, ...s });
    check(`${tag} complete success API order`, s.rolePosts === 1 && s.profilePosts === 1 && s.postCalls.length === 2 && s.postCalls[0].path === "/v1/registration/role" && s.postCalls[0].role === "YL" && s.postCalls[0].expectedVersion === 0 && s.postCalls[1].path === "/v1/registration/profile" && s.postCalls[1].intent === "complete", s.postCalls);
    check(`${tag} complete success step 2`, s.step === "1" && s.workshopHeading, { step: s.step, workshopHeading: s.workshopHeading });
    check(`${tag} complete success toast once`, s.toastTexts.some(t => t.includes("บันทึกข้อมูลทั่วไปแล้ว")), s.toastTexts);
    check(`${tag} complete success DB role selected`, roleRow() === "YL|1|true|false", roleRow());
    check(`${tag} complete success DB consent saved`, psql(`select national_id_consent_at is not null from registration_profiles where user_id='${UID.unselected}';`) === "t");
    await app.context.close();

    // Flow 7: draft without role still saves profile, stays D1, normal draft toast
    resetUser();
    app = await openApp(browser, base, UID.unselected, vp);
    await clickSave(app.page, "บันทึกร่าง");
    await app.page.waitForFunction(() => document.querySelectorAll("[data-sonner-toast]").length > 0, null, { timeout: 10000 });
    await app.page.waitForTimeout(400);
    await scrollToCard(app.page);
    file = await shot(app.page, `after-flow-draft-no-role-${vpKey}.png`);
    s = await snapshot(app.page, app.requests);
    manifest.flows.push({ phase: "after", sha: AFTER.sha, viewport: vpKey, flow: "draft without role saves only profile, stays D1, normal draft toast", file, ...s });
    check(`${tag} draft no role API`, s.rolePosts === 0 && s.profilePosts === 1 && s.postCalls.length === 1 && s.postCalls[0].path === "/v1/registration/profile" && s.postCalls[0].intent === "draft", s.postCalls);
    check(`${tag} draft no role stays D1`, s.roleState === "D1", s.roleState);
    check(`${tag} draft no role toast once`, s.toastTexts.some(t => t.includes("บันทึกร่างแล้ว")), s.toastTexts);
    check(`${tag} draft no role keeps DB unselected`, roleRow() === "member|0|false|false", roleRow());
    await app.context.close();
    resetUser();
    if (app.errors.length) manifest.consoleErrors.push({ phase: "after", viewport: vpKey, state: "flows", errors: app.errors });
  }
} finally {
  await browser.close();
}
manifest.checks = checks;
manifest.finishedAt = new Date().toISOString();
manifest.summary = { total: checks.length, passed: checks.filter(c => c.ok).length, failed: checks.filter(c => !c.ok).length };
writeFileSync(`${ROOT}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log("DONE", manifest.summary);
if (manifest.summary.failed) process.exitCode = 1;
