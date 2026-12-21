import pw from "/Users/siradanaisutin/OpenBot/Shared/THYC-125-review/site-head/node_modules/playwright/index.js";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = pw;
const APP = process.env.APP || "http://127.0.0.1:3111";
const MODE = process.env.MODE || "after";
const SHA = process.env.TESTED_SHA || "unknown";
const BASE = "/Users/siradanaisutin/OpenBot/Shared/THYC-156";
const OUT = `${BASE}/screenshots`;
await mkdir(OUT, { recursive: true });
const HELPER = "ถ้าไม่พบอีเมลใน Inbox ให้ลองตรวจสอบใน Junk";
const CORS = { "access-control-allow-origin": APP, "access-control-allow-credentials": "true", "access-control-allow-headers": "content-type,authorization", "access-control-allow-methods": "GET,POST,PUT,OPTIONS" };
const TURNSTILE_STUB = `window.turnstile={render:function(el,o){setTimeout(function(){o.callback&&o.callback("synthetic-turnstile-token")},30);return "widget-1";},remove:function(){},reset:function(){}};`;
function handler(state) {
  return async (route) => {
    const req = route.request(); const url = new URL(req.url()); const path = url.pathname; const method = req.method();
    const json = (status, body) => route.fulfill({ status, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(body) });
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    if (path === "/v1/auth/refresh") return json(401, { code: "unauthenticated", message: "unauthenticated" });
    if (path === "/v1/auth/otp/request" && method === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      state.lastRequest = body;
      if (state.expired) return json(200, { challengeId: "chal-synthetic", expiresAt: new Date(Date.now() - 1000).toISOString(), resendAvailableAt: new Date(Date.now() + 30000).toISOString() });
      return json(200, { challengeId: "chal-synthetic", expiresAt: new Date(Date.now() + 300000).toISOString(), resendAvailableAt: new Date(Date.now() + 60000).toISOString() });
    }
    if (path === "/v1/auth/otp/verify" && method === "POST") return json(400, { code: "invalid_code", message: "invalid code" });
    return json(200, {});
  };
}
const browser = await chromium.launch();
const report = { mode: MODE, testedSha: SHA, app: APP, checks: [], screenshots: [], observations: {} };
const check = (c, m, d) => { if (!c) throw new Error("ASSERT " + m + " " + JSON.stringify(d ?? "")); report.checks.push({ ok: true, message: m }); };
async function openOtp(width, height, { email = "somchai.jaidee@example.test", expired = false } = {}) {
  const state = { expired };
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const pageErrors = []; page.on("pageerror", (e) => pageErrors.push(e.message));
  await page.route("https://challenges.cloudflare.com/**", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: TURNSTILE_STUB }));
  await page.route("**/v1/**", handler(state));
  await page.goto(APP + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.locator("#email").waitFor({ timeout: 20000 });
  await page.locator("#email").fill(email);
  const send = page.getByRole("button", { name: "รับ OTP ทางอีเมล" });
  await page.waitForFunction(() => !document.querySelector('button[type="submit"]')?.disabled, { timeout: 10000 });
  await send.click();
  await page.getByRole("heading", { level: 1, name: "กรอกรหัส OTP" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
  return { ctx, page, pageErrors, state, email };
}
async function snap(page, name, viewport, stateName) {
  await page.waitForTimeout(200);
  const file = `${name}-${viewport}.png`;
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
  report.screenshots.push({ file, route: "/", page: "OTP entry (screen=otp)", state: stateName, viewport, testedSha: SHA });
}
async function measure(page) {
  return page.evaluate((HELPER_TEXT) => {
    const R = (el) => { const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
    const lead = document.querySelector('[class*="__otpLead"]');
    const chip = lead?.querySelector('[class*="__emailChip"]');
    const helper = document.querySelector('[class*="__otpHelper"]');
    const card = document.querySelector('[data-testid="otp-card"]');
    const h1 = document.querySelector("h1");
    const cs = helper ? getComputedStyle(helper) : null;
    const cardR = card ? R(card) : null;
    const helperR = helper ? R(helper) : null;
    const chipR = chip ? R(chip) : null;
    return {
      urlPath: location.pathname,
      h1: h1?.textContent.trim(),
      helperText: helper?.textContent.trim() ?? null,
      helperInDom: !!helper,
      helperRect: helperR, chipRect: chipR, leadRect: lead ? R(lead) : null, cardRect: cardR,
      helperGapBelowChip: helperR && chipR ? +(helperR.top - chipR.bottom).toFixed(1) : null,
      helperBelowChip: helperR && chipR ? helperR.top >= chipR.bottom - 0.5 : null,
      helperInsideCard: helperR && cardR ? helperR.left >= cardR.left && helperR.right <= cardR.right : null,
      helperAboveForm: helper ? helper.nextElementSibling?.tagName === "FORM" : null,
      helperPrevIsLead: helper ? helper.previousElementSibling === lead : null,
      helperNotClipped: helper ? helper.scrollWidth <= helper.clientWidth + 1 && helperR.right <= innerWidth && helperR.left >= 0 : null,
      display: cs?.display, color: cs?.color, fontSize: cs?.fontSize, fontWeight: cs?.fontWeight, lineHeight: cs?.lineHeight, textAlign: cs?.textAlign, overflowWrap: cs?.overflowWrap,
      viewportWidth: innerWidth, docScrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth - innerWidth,
      otpInput: !!document.querySelector("#otp"), expiryText: document.getElementById("otp-expiry")?.textContent.trim() ?? null,
      verifyDisabled: document.querySelector('button[type="submit"]')?.disabled ?? null,
      helperCount: [...document.querySelectorAll("p")].filter((p) => p.textContent.trim() === HELPER_TEXT).length,
    };
  }, HELPER);
}
for (const [label, width, height] of [["desktop-1440", 1440, 900], ["mobile-390", 390, 844]]) {
  const mobile = width === 390;
  // normal OTP state
  {
    const { ctx, page, pageErrors, state, email } = await openOtp(width, height);
    const m = await measure(page);
    report.observations[`normal-${label}`] = m;
    check(m.h1 === "กรอกรหัส OTP" && m.otpInput, `OTP screen reached, OTP input present ${label}`, m);
    check(m.expiryText?.includes("รหัสจะหมดอายุใน") && m.verifyDisabled === true, `existing OTP expiry + disabled verify until 6 digits unchanged ${label}`, m);
    check(state.lastRequest?.email === email && state.lastRequest?.turnstileToken === "synthetic-turnstile-token", `OTP request sent with email + Turnstile token ${label}`, state.lastRequest);
    check(m.overflow <= 1, `no horizontal overflow ${label}`, m);
    if (MODE === "after") {
      check(m.helperInDom && m.helperText === HELPER && m.helperCount === 1, `helper copy exact and shown once ${label}`, m);
      check(m.helperPrevIsLead && m.helperAboveForm && m.helperBelowChip, `helper directly below destination email and above OTP form ${label}`, m);
      check(m.helperInsideCard && m.helperNotClipped, `helper inside card, not clipped ${label}`, m);
      const expectedFont = mobile ? "13px" : "13.5px";
      check(m.fontSize === expectedFont && m.color === "rgb(98, 93, 91)" && parseFloat(m.lineHeight) / parseFloat(m.fontSize) > 1.55 && m.textAlign === "center" && m.overflowWrap === "anywhere", `helper styling muted ${expectedFont}/1.6 centered, wraps anywhere ${label}`, m);
      check(m.helperGapBelowChip !== null && m.helperGapBelowChip >= 0 && m.helperGapBelowChip <= 24, `helper sits tight under email chip (${m.helperGapBelowChip}px) ${label}`, m);
    } else {
      check(!m.helperInDom && m.helperText === null, `before: helper absent on base build ${label}`, m);
    }
    await snap(page, MODE === "before" ? "before-otp" : "after-otp-normal", label, MODE === "before" ? "OTP screen on base main: no Junk helper under email" : "OTP screen normal: Junk helper directly under destination email");
    check(pageErrors.length === 0, `no page errors normal state ${label}`, pageErrors);
    await ctx.close();
  }
  if (MODE === "after") {
    // long email wrapping
    {
      const email = "a.very.long.email.address.for.otp.helper.check@example.test";
      const { ctx, page, pageErrors } = await openOtp(width, height, { email });
      const m = await measure(page);
      report.observations[`longEmail-${label}`] = m;
      check(m.helperInDom && m.helperText === HELPER && m.helperCount === 1 && m.helperBelowChip && m.helperInsideCard && m.helperNotClipped && m.overflow <= 1, `long email: helper stays visible, inside card, no overflow ${label}`, m);
      await snap(page, "after-otp-long-email", label, "OTP screen with long email address: helper wraps cleanly below chip");
      check(pageErrors.length === 0, `no page errors long email ${label}`, pageErrors);
      await ctx.close();
    }
    // invalid code error state
    {
      const { ctx, page, pageErrors } = await openOtp(width, height);
      await page.locator("#otp").fill("123456");
      await page.getByRole("button", { name: "ยืนยันและเข้าสู่ระบบ" }).click();
      await page.getByText("รหัสไม่ถูกต้องหรือหมดอายุแล้ว").first().waitFor({ timeout: 8000 });
      await page.waitForTimeout(300);
      const m = await measure(page);
      m.errorText = await page.locator('[role="alert"]').first().textContent();
      report.observations[`invalidCode-${label}`] = m;
      check(m.errorText === "รหัสไม่ถูกต้องหรือหมดอายุแล้ว" && m.helperInDom && m.helperText === HELPER && m.helperBelowChip && m.overflow <= 1, `invalid-code error keeps helper visible + error announcement ${label}`, m);
      await snap(page, "after-otp-invalid-code", label, "OTP screen invalid code error: server error alert + helper still visible");
      check(pageErrors.length === 0, `no page errors invalid code ${label}`, pageErrors);
      await ctx.close();
    }
    // expired state (mobile only key state; capture both for completeness)
    {
      const { ctx, page, pageErrors } = await openOtp(width, height, { expired: true });
      const m = await measure(page);
      report.observations[`expired-${label}`] = m;
      check(m.helperInDom && m.helperText === HELPER && m.helperBelowChip && m.helperNotClipped && m.expiryText?.includes("รหัสนี้หมดอายุแล้ว") && m.overflow <= 1, `expired state keeps helper visible and expiry copy unchanged ${label}`, m);
      await snap(page, "after-otp-expired", label, "OTP screen expired challenge: expired copy + helper still visible");
      check(pageErrors.length === 0, `no page errors expired ${label}`, pageErrors);
      await ctx.close();
    }
  }
}
report.ok = true;
const outFile = `${BASE}/browser-evidence-${MODE}.json`;
await writeFile(outFile, JSON.stringify(report, null, 1));
console.log("DONE", MODE, "checks", report.checks.length, "screenshots", report.screenshots.length);
await browser.close();
