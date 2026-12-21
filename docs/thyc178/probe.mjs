import pw from "/Users/siradanaisutin/OpenBot/Shared/THYC-125-review/site-head/node_modules/playwright/index.js";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = pw;
const APP = process.env.APP || "http://127.0.0.1:3113";
const MODE = process.env.MODE || "probe";
const SHA = process.env.TESTED_SHA || "unknown";
const BASE = "/Users/siradanaisutin/OpenBot/Shared/THYC-178";
const OUT = `${BASE}/${MODE === "probe" ? "probe" : "screenshots"}`;
await mkdir(OUT, { recursive: true });
const CORS = { "access-control-allow-origin": APP, "access-control-allow-credentials": "true", "access-control-allow-headers": "content-type,authorization", "access-control-allow-methods": "GET,POST,PUT,OPTIONS" };
const user = { id: "u1", email: "applicant@example.test", createdAt: "2026-01-01T00:00:00Z" };
const TURNSTILE_STUB = `window.turnstile={render:function(el,o){setTimeout(function(){o.callback&&o.callback("synthetic-turnstile-token")},30);return "widget-1";},remove:function(){},reset:function(){}};`;
const profile = { profile: { firstName: "สมชาย", lastName: "ใจดี", nickname: "มั่นใจ", birthDate: "1995-05-05", maritalStatus: "single", gender: "male", phone: "0812345678", workDeptId: 1, occupationOther: "", addressLine: "10 ถนนทดสอบ แขวงทดสอบ", provinceId: 1, amphureId: 11, districtId: 111, postalCode: "10200", country: "", churchId: 1, churchOther: "", foodAllergies: "" }, churchName: "คริสตจักรตัวอย่าง", updatedAt: "2026-12-21T08:00:00Z", completedAt: "2026-12-21T08:10:00Z" };
function handler(state) {
  return async (route) => {
    const req = route.request(); const url = new URL(req.url()); const path = url.pathname; const method = req.method();
    const json = (status, body) => route.fulfill({ status, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(body) });
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    if (path === "/v1/staff/auth/refresh" && method === "POST") return state.auth === "staff" ? json(200, { staff: { id: "s1", username: "staff", roles: ["admissions", "finance"], mustChangePassword: false }, accessToken: "synthetic-staff", accessExpiresAt: new Date(Date.now() + 600000).toISOString(), sessionExpiresAt: new Date(Date.now() + 3600000).toISOString() }) : json(401, { code: "unauthenticated", message: "unauthenticated" });
    if (path === "/v1/staff/auth/session") return json(200, { staff: { id: "s1", username: "staff", roles: ["admissions", "finance"], mustChangePassword: false } });
    if (path === "/v1/staff/applicants") return json(200, { items: [], total: 0, page: 1, pageSize: 20, counts: { total: 0, admissionsPending: 0, financePending: 0 }, permissions: { admissions: true, finance: true } });
    if (path.startsWith("/v1/staff/")) return json(200, { items: [], total: 0, page: 1, pageSize: 20, counts: { total: 0, admissionsPending: 0, financePending: 0 }, permissions: { admissions: true, finance: true }, staff: [] });
    if (path === "/v1/auth/refresh") return state.auth === "staff" ? json(200, { user: { id: "s1", email: "staff@example.test", createdAt: "2026-01-01T00:00:00Z" }, accessToken: "synthetic", tokenType: "Bearer", expiresIn: 900 }) : state.auth === "anon" ? json(401, { code: "unauthenticated", message: "unauthenticated" }) : json(200, { user, accessToken: "synthetic", tokenType: "Bearer", expiresIn: 900 });
    if (path === "/v1/auth/session") return json(200, { user: state.auth === "staff" ? { id: "s1", email: "staff@example.test", createdAt: "2026-01-01T00:00:00Z" } : user });
    if (path === "/v1/auth/otp/request") return json(200, { challengeId: "chal-synthetic", expiresAt: new Date(Date.now() + 300000).toISOString(), resendAvailableAt: new Date(Date.now() + 60000).toISOString() });
    if (path === "/v1/registration/profile") return json(200, profile);
    if (path === "/v1/registration/yl-access") return json(200, state.yl ? { role: "YL", version: 2, selected: true, staffOverride: false, churchId: null, active: true, capabilities: { manageGroups: true } } : { role: "member", version: 1, selected: true, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } });
    if (path === "/v1/registration/endorsement") return json(200, { applicationVersion: 1, source: null, sourceVersion: 0, bindingVersion: 0, current: null, requiresNewChurchLetter: false, canUploadSelf: false, blockers: [], replacementRequirement: null });
    if (path === "/v1/registration/status") return json(200, { version: 1, contentVersion: 1, status: "Draft", admissions: { status: "Pending" }, finance: { status: "Pending" }, deadline: null, seatsHeld: false, ready: false, canSubmit: false, requirements: {} });
    if (path === "/v1/registration/documents") return json(200, { items: [], status: "Draft", applicationVersion: 1, admissions: { status: "Pending" }, finance: { status: "Pending" } });
    if (path === "/v1/registration/reservations") return json(200, { version: 1, status: "Draft", seats: [] });
    if (path === "/v1/workshops") return json(200, { rounds: [] });
    if (path === "/v1/reference/provinces") return json(200, { items: [{ id: 1, name: "กรุงเทพมหานคร" }] });
    if (path === "/v1/reference/work-dept") return json(200, { items: [{ id: 1, name: "ค้าขาย" }] });
    if (path.startsWith("/v1/reference/amphures")) return json(200, { items: [{ id: 11, name: "พระนคร" }] });
    if (path.startsWith("/v1/reference/districts")) return json(200, { items: [{ id: 111, name: "พระบรมมหาราชวัง", zipCode: "10200" }] });
    if (path === "/v1/reference/churchs") return json(200, { items: [{ id: 1, name: "คริสตจักรตัวอย่าง" }] });
    if (path === "/v1/registration/tickets") return json(200, { items: [], page: 1, pageSize: 100, total: 0, counts: { all: 0, waitingStaff: 0, waitingApplicant: 0, closed: 0 }, unreadCount: 0 });
    if (path.startsWith("/v1/yl/")) return json(200, { items: [], groups: [], members: [] });
    if (path.startsWith("/v1/staff/")) return json(200, { items: [], applicants: [], total: 0, accounts: [], roles: [], workshops: [], groups: [] });
    return json(200, {});
  };
}
const browser = await chromium.launch();
const report = { testedSha: SHA, app: APP, routes: {}, buttons: {}, mockButtons: {}, fontResponses: [], screenshots: [] };
const routes = [
  { id: "gallery", path: "/ci-preview", auth: "anon", wait: "h2" },
  { id: "auth-start", path: "/", auth: "anon", wait: "#email" },
  { id: "step1", path: "/", auth: "user", wait: "h1" },
  { id: "status", path: "/status", auth: "user", wait: "h1" },
  { id: "help", path: "/help", auth: "user", wait: "h1" },
  { id: "messages", path: "/messages", auth: "user", wait: "h1" },
  { id: "yl", path: "/yl", auth: "user", yl: true, wait: "h1" },
  { id: "staff-login", path: "/staff/login", auth: "anon", wait: "h1" },
  { id: "staff-applicants", path: "/staff/applicants", auth: "staff", wait: "h1" },
];
for (const r of routes) {
  for (const [label, width, height] of [["desktop-1440", 1440, 900], ["mobile-390", 390, 844]]) {
    const state = { auth: r.auth, yl: !!r.yl };
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage(); const pageErrors = []; page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("response", (res) => { if (/JaoLatte/i.test(res.url())) report.fontResponses.push({ route: r.id, url: res.url(), status: res.status() }); });
    await page.route("https://challenges.cloudflare.com/**", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: TURNSTILE_STUB }));
    await page.route("**/v1/**", handler(state));
    await page.goto(APP + r.path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(900);
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    const m = await page.evaluate(() => {
      const cs = (el) => el ? getComputedStyle(el) : null;
      const vis = (el) => { if (!el) return false; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden"; };
      const bodyBg = cs(document.body)?.backgroundColor;
      const main = document.querySelector("main"); const mainBg = cs(main)?.backgroundColor;
      const sidebarEl = document.querySelector("[class*='__sidebar']"); const brandEl = document.querySelector("[class*='__brand']");
      const sidebarBg = vis(sidebarEl) && cs(sidebarEl).display !== "contents" ? cs(sidebarEl).backgroundColor : null;
      const brandBg = vis(brandEl) && cs(brandEl).position === "fixed" ? cs(brandEl).backgroundColor : null;
      const h1s = [...document.querySelectorAll("h1")].filter(vis).map((h) => ({ text: h.textContent.trim().slice(0, 80), font: cs(h).fontFamily, size: cs(h).fontSize, weight: cs(h).fontWeight, color: cs(h).color }));
      const allBtns = [...document.querySelectorAll("button, a[role='button'], a")].filter(vis);
      const btnInfo = (b) => ({ text: b.textContent.trim().replace(/\s+/g, " ").slice(0, 80), tag: b.tagName, cls: String(b.className).slice(0, 80), bg: cs(b).backgroundColor, color: cs(b).color, border: cs(b).borderTopColor, radius: cs(b).borderTopLeftRadius, h: +b.getBoundingClientRect().height.toFixed(1) });
      const buttons = allBtns.slice(0, 50).map(btnInfo);
      const redButtons = allBtns.filter((b) => ["rgb(255, 36, 21)", "rgb(232, 29, 15)", "rgb(253, 108, 1)"].includes(cs(b).backgroundColor)).map(btnInfo);
      const cards = [...document.querySelectorAll("[class*='__card'], [class*='__formCard'], [class*='__otpCard']")].filter(vis).slice(0, 6).map((c) => ({ bg: cs(c).backgroundColor, cls: String(c.className).slice(0, 50) }));
      const all = [...document.querySelectorAll("body *")].filter(vis);
      const legacyOrange = all.filter((el) => { const s = getComputedStyle(el); return s.backgroundColor === "rgb(253, 108, 1)" || s.color === "rgb(253, 108, 1)"; }).length;
      const oldCanvas = all.filter((el) => getComputedStyle(el).backgroundColor === "rgb(250, 244, 233)").length;
      const creamSurface = all.filter((el) => getComputedStyle(el).backgroundColor === "rgb(255, 241, 215)" && !/badge|alert|note|warning|status/i.test(String(el.className))).length;
      return { finalUrl: location.pathname, title: document.title, bodyBg, mainBg, sidebarBg, brandBg, h1s, buttons, cards, redButtons, legacyOrange, oldCanvas, creamSurface, overflow: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText.replace(/\s+/g, " ").slice(0, 180), fontCheck: document.fonts ? document.fonts.check('700 44px "JaoLatte"') : null, fontStatus: document.fonts ? document.fonts.status : null };
    });
    m.pageErrors = pageErrors;
    report.routes[`${r.id}-${label}`] = m;
    if (MODE !== "probe") {
      const file = `v22-${r.id}-${label}.png`;
      await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
      report.screenshots.push({ file, route: r.path, state: r.id, viewport: `${width}x${height}`, testedSha: SHA });
    }
    if (r.id === "gallery") {
      const readMock = async () => page.evaluate(() => {
        const pick = (txt) => [...document.querySelectorAll("main button")].find((b) => b.textContent.includes(txt));
        const info = (b) => { if (!b) return null; const s = getComputedStyle(b); return { text: b.textContent.trim().slice(0, 30), bg: s.backgroundColor, color: s.color, border: s.borderTopColor, radius: s.borderTopLeftRadius, h: +b.getBoundingClientRect().height.toFixed(1), weight: s.fontWeight }; };
        return { loginPrimary: info(pick("ลองดูหน้าสมัคร")), applicationPrimary: info(pick("ดูขั้นตอนถัดไป")), applicationSecondary: info(pick("บันทึกร่างตัวอย่าง")) };
      });
      const loginMock = await readMock();
      await page.locator("button", { hasText: "หน้าสมัครค่าย" }).first().click(); await page.waitForTimeout(180);
      const appMock = await readMock();
      await page.locator("button", { hasText: "หน้าเข้าสู่ระบบ" }).first().click(); await page.waitForTimeout(180);
      report.mockButtons[`${label}`] = { ...loginMock, applicationPrimary: appMock.applicationPrimary, applicationSecondary: appMock.applicationSecondary };
    }
    if (MODE !== "probe" && r.id === "gallery") {
      await page.evaluate(() => document.querySelector("#ds-controls")?.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(350);
      const gfile = `v22-gallery-buttons-${label}.png`;
      await page.screenshot({ path: `${OUT}/${gfile}`, fullPage: false });
      report.screenshots.push({ file: gfile, route: "/ci-preview#ds-controls", state: "gallery primary/secondary/danger(destructive)/accent tones/disabled/loading", viewport: `${width}x${height}`, testedSha: SHA });
      const readBtn = async () => page.evaluate(() => {
        const pick = (txt) => [...document.querySelectorAll("button")].find((b) => b.textContent.includes(txt));
        const info = (b) => { if (!b) return null; const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return { text: b.textContent.trim().slice(0, 30), bg: s.backgroundColor, color: s.color, border: s.borderTopColor, borderW: s.borderTopWidth, radius: s.borderTopLeftRadius, h: +r.height.toFixed(1), outline: s.outline, outlineColor: s.outlineColor, outlineWidth: s.outlineWidth, shadow: s.boxShadow, opacity: s.opacity, cursor: s.cursor, disabled: b.disabled }; };
        return { primary: info(pick("ทดลองกด")), secondary: info(pick("บันทึกร่าง")), ghost: info(pick("รีเฟรชรายการ")), danger: info(pick("ลบรายการตัวอย่าง")), accentYellow: info(pick("เสริม · เหลือง")), accentLightBlue: info(pick("เสริม · ฟ้าอ่อน")), accentBlue: info(pick("เสริม · น้ำเงิน")), disabled: info(pick("ปุ่ม disabled")), loading: info(pick("ปุ่มกำลังทำงาน")) };
      });
      const normal = await readBtn();
      const primaryBtn = page.getByRole("button", { name: /ทดลองกด/ }).first();
      await primaryBtn.hover(); await page.waitForTimeout(280);
      const hovered = await primaryBtn.evaluate((b) => { const s = getComputedStyle(b); return { bg: s.backgroundColor, color: s.color, shadow: s.boxShadow, transform: s.transform }; });
      const secondaryBtn = page.getByRole("button", { name: /บันทึกร่าง/ }).first();
      await secondaryBtn.hover(); await page.waitForTimeout(280);
      const secondaryHover = await secondaryBtn.evaluate((b) => { const s = getComputedStyle(b); return { bg: s.backgroundColor, color: s.color }; });
      await secondaryBtn.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab"); await page.waitForTimeout(150);
      const focused = await secondaryBtn.evaluate((b) => { const s = getComputedStyle(b); return { outline: s.outline, outlineColor: s.outlineColor, outlineWidth: s.outlineWidth }; });
      const hfile = `v22-gallery-buttons-hover-focus-${label}.png`;
      await page.screenshot({ path: `${OUT}/${hfile}`, fullPage: false });
      report.screenshots.push({ file: hfile, route: "/ci-preview#ds-controls", state: "gallery primary hover #D9661F + secondary keyboard focus ring #1F58B0", viewport: `${width}x${height}`, testedSha: SHA });
      const styleOf = (b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return { text: b.textContent.trim().slice(0, 30), bg: s.backgroundColor, color: s.color, border: s.borderTopColor, outline: s.outline, outlineColor: s.outlineColor, outlineWidth: s.outlineWidth, shadow: s.boxShadow, h: +r.height.toFixed(1), radius: s.borderTopLeftRadius }; };
      const kbdFocus = async (b) => { await page.mouse.move(0, 0); await b.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab"); await page.waitForTimeout(150); };
      const dangerBtn = page.getByRole("button", { name: /ลบรายการตัวอย่าง/ }).first();
      await dangerBtn.hover(); await page.waitForTimeout(300);
      const dangerHoverOnly = await dangerBtn.evaluate(styleOf);
      await kbdFocus(dangerBtn); await dangerBtn.hover(); await page.waitForTimeout(220);
      const dangerHoverFocus = await dangerBtn.evaluate(styleOf);
      const dfile = `v22-gallery-danger-hover-focus-${label}.png`;
      await page.screenshot({ path: `${OUT}/${dfile}`, fullPage: false });
      report.screenshots.push({ file: dfile, route: "/ci-preview#ds-controls", state: "destructive gallery button ลบรายการตัวอย่าง: red #FF2415 hover #E81D0F ink #000000 + keyboard focus ring #1F58B0", viewport: `${width}x${height}`, testedSha: SHA });
      const accentBtns = {
        yellow: page.getByRole("button", { name: /เสริม · เหลือง/ }).first(),
        lightBlue: page.getByRole("button", { name: /เสริม · ฟ้าอ่อน/ }).first(),
        blue: page.getByRole("button", { name: /เสริม · น้ำเงิน/ }).first(),
      };
      const accentHover = {};
      for (const [k, b] of Object.entries(accentBtns)) { await b.hover(); await page.waitForTimeout(300); accentHover[k] = await b.evaluate(styleOf); }
      const accentFocus = {};
      for (const [k, b] of Object.entries(accentBtns)) { await kbdFocus(b); accentFocus[k] = await b.evaluate(styleOf); }
      await kbdFocus(accentBtns.yellow); await accentBtns.lightBlue.hover(); await page.waitForTimeout(250);
      const accentShotYellowFocus = await accentBtns.yellow.evaluate(styleOf);
      const accentShotLightBlueHover = await accentBtns.lightBlue.evaluate(styleOf);
      const afile = `v22-gallery-accents-hover-focus-${label}.png`;
      await page.screenshot({ path: `${OUT}/${afile}`, fullPage: false });
      report.screenshots.push({ file: afile, route: "/ci-preview#ds-controls", state: "accent supplemental buttons: yellow keyboard focus ring #1F58B0 + light-blue hover #8AA5F8; blue hover/focus measured", viewport: `${width}x${height}`, testedSha: SHA });
      report.buttons[label] = { normal, primaryHover: hovered, secondaryHover, secondaryFocus: focused, dangerNormal: normal.danger, dangerHover: dangerHoverOnly, dangerHoverFocus, accentHover, accentFocus, accentShot: { hovered: "light-blue", focused: "yellow", yellowFocused: accentShotYellowFocus, lightBlueHovered: accentShotLightBlueHover } };
    }
    console.log(r.id, label, m.finalUrl, "body", m.bodyBg, "main", m.mainBg, "sidebar", m.sidebarBg, "brand", m.brandBg, "h1", m.h1s.map(h => `${h.text}|${h.font.split(",")[0]}|${h.size}`).join(" ; "), "btns", m.buttons.length, "overflow", m.overflow, "errors", pageErrors.length, "legacyOrange", m.legacyOrange, "oldCanvas", m.oldCanvas, "cream", m.creamSurface, "font", m.fontCheck);
    await ctx.close();
  }
}
await writeFile(`${BASE}/${MODE === "probe" ? "probe.json" : "evidence.json"}`, JSON.stringify(report, null, 1));
await browser.close();
