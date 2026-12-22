import pw from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc185-web/node_modules/.pnpm/playwright-core@1.65.1/node_modules/playwright-core/index.mjs";
import { mkdir, writeFile } from "node:fs/promises";

const { chromium } = pw;
const MODE = process.argv[2] === "before" ? "before" : "after";
const WEB = MODE === "before" ? "http://127.0.0.1:3074" : "http://127.0.0.1:3075";
const ID = "00000000-0000-4000-8000-000000001860";
const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-185/web-evidence";
const OUT = `${ROOT}/${MODE}`;
const testedWeb = MODE === "before" ? "2a97b15a" : "97d9b1dd";
const testedApi = "e2dc6c3a";
const PASSWORD = "Synthetic-184-Staff!";
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const report = {
  mode: MODE, testedWeb, testedApi,
  environment: "Next.js production build + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only",
  checks: [], failures: [], screenshots: [], metrics: [],
};
const check = (name, ok, detail) => { const rec = { name, ok: !!ok, detail }; report.checks.push(rec); if (!ok) { report.failures.push(rec); console.log("FAIL", name, JSON.stringify(detail).slice(0, 700)); } return !!ok; };
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
shake();
function shake() {}

async function newPage(user = "thyc184-combined", viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", err => errors.push(`pageerror:${String(err).slice(0, 180)}`));
  page.on("console", msg => { if (msg.type() === "error" && !/401|Failed to load resource/.test(msg.text())) errors.push(`console:${msg.text().slice(0, 180)}`); });
  await page.goto(`${WEB}/staff/login`, { waitUntil: "domcontentloaded" });
  await page.locator("#staff-username").fill(user);
  await page.locator("#staff-current-password").fill(PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => new URL(url).pathname !== "/staff/login", { timeout: 20000 });
  return { context, page, errors };
}

async function readyManage(page) {
  await page.goto(`${WEB}/staff/applicants/${ID}/manage`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { level: 1, name: "ศิรดนัย ทดสอบจัดการ" }).waitFor({ timeout: 25000 });
  await page.getByText("จดหมายรับรอง", { exact: false }).first().waitFor({ timeout: 15000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(550);
}

async function shot(page, name, caption) {
  await page.waitForTimeout(220);
  await page.waitForFunction(() => [...document.querySelectorAll("img")].every(img => img.complete && img.naturalWidth > 0), { timeout: 5000 }).catch(() => {});
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  const vp = page.viewportSize();
  report.screenshots.push({ file: `${name}.png`, caption, viewport: `${vp.width}x${vp.height}`, testedWeb, testedApi });
  return { name, caption };
}

async function scrollToText(page, text, offset = 90) {
  await page.evaluate(({ text, offset }) => {
    const nodes = [...document.querySelectorAll("h1,h2,h3,p,span,div")];
    const target = nodes.find(el => el.children.length === 0 && (el.textContent || "").trim().includes(text)) || nodes.find(el => (el.textContent || "").includes(text));
    if (target) {
      const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
      window.scrollTo(0, y);
    }
  }, { text, offset });
  await page.waitForTimeout(180);
}

async function scrollToSelector(page, selector, offset = 20) {
  await page.evaluate(({ selector, offset }) => {
    const el = document.querySelector(selector);
    const stickyOffset = window.innerWidth <= 960 ? 84 : 0;
    if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset - stickyOffset));
  }, { selector, offset });
  await page.waitForTimeout(180);
}

async function rectInfo(page, selector) {
  return page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), visible: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth };
  }, selector);
}

async function scrollToBottom(page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(180);
}

async function baseMetrics(page) {
  return page.evaluate(() => {
    const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
    const textBlob = [...document.querySelectorAll("body *")].filter(visible).map(el => [el.innerText || "", el.getAttribute("aria-label") || "", el.getAttribute("title") || "", el.getAttribute("alt") || ""].join(" ")).join("\n");
    const h1 = document.querySelector("h1");
    const h1s = h1 ? getComputedStyle(h1) : null;
    const card = document.querySelector(".staff-manage__card, .staff-detail");
    const cards = card ? getComputedStyle(card) : null;
    const small = [...document.querySelectorAll(".staff-manage button, .staff-manage a.yc-button, .staff-manage [role=button]")].filter(visible)
      .map(el => ({ text: (el.textContent || "").trim().slice(0, 34), h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width) }))
      .filter(x => x.h < 44);
    return {
      path: location.pathname,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      uuidMatches: (textBlob.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/ig) || []).length,
      legacyStaffDetail: document.querySelectorAll(".staff-detail").length,
      h1: h1?.textContent,
      h1Font: h1s ? { family: h1s.fontFamily, size: h1s.fontSize, weight: h1s.fontWeight, lineHeight: h1s.lineHeight } : null,
      card: cards ? { radius: cards.borderRadius, padding: cards.padding, border: cards.border, bg: cards.backgroundColor } : null,
      cards: document.querySelectorAll(".staff-manage__card").length,
      smallTargets: small,
      visibleButtons: [...document.querySelectorAll("button, a.yc-button")].filter(visible).map(el => (el.textContent || "").trim()).filter(Boolean).slice(0, 20),
      headings: [...document.querySelectorAll(".staff-manage h2, .staff-detail-section > h2, .yc27-admin-review-panel > h2")].filter(visible).map(el => (el.textContent || "").trim()),
    };
  });
}

async function secondaryInteractiveShadows(page, selector) {
  const loc = page.locator(selector).first();
  await loc.scrollIntoViewIfNeeded();
  const before = await loc.evaluate(el => getComputedStyle(el).boxShadow);
  await loc.hover();
  await page.waitForTimeout(250);
  const hover = await loc.evaluate(el => getComputedStyle(el).boxShadow);
  const box = await loc.boundingBox();
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(200);
  const active = await loc.evaluate(el => getComputedStyle(el).boxShadow);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(200);
  const rest = await loc.evaluate(el => getComputedStyle(el).boxShadow);
  return { before, hover, active, rest };
}

async function secondaryShadowInfo(page, root = ".staff-manage") {
  return page.evaluate(root => {
    const scope = document.querySelector(root) || document.body;
    const visible = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden"; };
    const list = [...scope.querySelectorAll("button")].filter(el => visible(el) && !el.disabled && getComputedStyle(el).backgroundColor === "rgb(255, 255, 255)" && getComputedStyle(el).borderTopColor === "rgb(230, 217, 198)");
    const bad = list.filter(el => getComputedStyle(el).boxShadow !== "rgb(227, 212, 189) 3px 3px 0px 0px").map(el => ({ text: (el.textContent || "").trim().slice(0, 34), shadow: getComputedStyle(el).boxShadow }));
    return { count: list.length, labels: list.map(el => (el.textContent || "").trim().slice(0, 34)), bad };
  }, root);
}

async function focusRingCheck(page) {
  const selectors = [
    ["reload", 'button:has-text("โหลดข้อมูลล่าสุด")'],
    ["docs-toggle", 'button:has-text("เปิดตรวจเอกสาร")'],
    ["reject-choice", '.staff-decision-choice--reject input'],
    ["textarea", '.staff-decision-reason textarea'],
    ["change-role", 'button:has-text("เปลี่ยนบทบาท")'],
    ["delete", 'button:has-text("ลบผู้สมัคร")'],
    ["back", 'a.yc-button:has-text("กลับไปหน้าผู้สมัคร")'],
  ];
  const rows = [];
  for (const [name, selector] of selectors) {
    const loc = page.locator(selector).first();
    if (!(await loc.count())) continue;
    const before = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
    await loc.focus().catch(() => {});
    await page.evaluate(({ x, y }) => window.scrollTo(x, y), before);
    const val = await loc.evaluate(el => {
      const resolve = node => {
        const s = getComputedStyle(node);
        if (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) return { target: node.tagName.toLowerCase(), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
        return null;
      };
      let node = el;
      if (el.matches('.staff-decision-choice--reject input')) {
        const label = el.closest("label");
        const r = label ? resolve(label) : null;
        return r || resolve(el);
      }
      if (el.matches("textarea")) { const r = resolve(el); return r; }
      let cur = el;
      for (let i = 0; i < 3 && cur; i++) { const r = resolve(cur); if (r) return r; cur = cur.parentElement; }
      return null;
    }).catch(() => null);
    rows.push({ name, val });
  }
  return rows;
}

async function captureCore() {
  const { context, page, errors } = await newPage("thyc184-combined", { width: 1440, height: 900 });
  await readyManage(page);
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id/manage`;
  // top / actions / bottom desktop
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "manage-admissions-finance-1440-top", `${stateTag} — ${base} — admissions+finance (full) top · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  const m1440 = await baseMetrics(page);
  report.metrics.push({ state: "admissions-finance", viewport: "1440x900", ...m1440 });
  check("admissions-finance 1440: no horizontal overflow", m1440.overflow <= 0, m1440.overflow);
  if (MODE === "after") check("admissions-finance 1440: no actor UUID leaked in visible text/aria", m1440.uuidMatches === 0, m1440.uuidMatches);
  else check("before 1440: legacy UI leaks actor UUIDs (pre-fix baseline)", m1440.uuidMatches > 0, m1440.uuidMatches);
  if (MODE === "after") {
    check("admissions-finance 1440: no legacy .staff-detail DOM", m1440.legacyStaffDetail === 0, m1440.legacyStaffDetail);
    check("after 1440: JaoLatte display title 44px", /JaoLatte/i.test(m1440.h1Font?.family || "") && m1440.h1Font?.size === "44px", m1440.h1Font);
    check("after 1440: card radius 22px / padding 24px / warm #E6D9C6 border (1.5px token)", m1440.card?.radius === "22px" && m1440.card?.padding === "24px" && m1440.card?.border.includes("solid") && m1440.card?.border.includes("230, 217, 198"), m1440.card);
    check("after 1440: primary interactive targets >=44px height", m1440.smallTargets.length === 0, m1440.smallTargets);
    for (const heading of ["ความครบถ้วนของใบสมัคร", "ข้อมูลส่วนตัวและที่ติดต่อ", "Workshop และที่นั่ง", "ประวัติใบสมัครและการตรวจ", "ตรวจและดูแลใบสมัคร", "แก้ไขข้อมูลและบทบาท"]) {
      check(`after 1440: B6 section heading ${heading}`, m1440.headings.includes(heading), m1440.headings);
    }
    const actions = await page.evaluate(() => {
      const approve = document.querySelector(".staff-decision-choice--approve");
      const reject = document.querySelector(".staff-decision-choice--reject");
      const input = approve?.querySelector("input");
      return {
        approveBg: approve ? getComputedStyle(approve).backgroundColor : null,
        approveBorder: approve ? getComputedStyle(approve).borderColor : null,
        approveEnabled: input ? !input.disabled : null,
        rejectBg: reject ? getComputedStyle(reject).backgroundColor : null,
        rejectBorder: reject ? getComputedStyle(reject).borderColor : null,
        deleteBg: (() => { const b = [...document.querySelectorAll(".staff-manage button")].find(x => (x.textContent || "").trim() === "ลบผู้สมัคร"); return b ? getComputedStyle(b).backgroundColor : null; })(),
      };
    });
    check("after 1440: approve uses Editorial orange primary, reject white secondary", actions.approveBg === "rgb(236, 117, 46)" && actions.approveBorder === "rgb(34, 32, 33)" && actions.approveEnabled === true && actions.rejectBg === "rgb(255, 255, 255)", actions);
    check("after 1440: delete button uses danger red #FF2415", actions.deleteBg === "rgb(255, 36, 21)", actions);
    const rings = await focusRingCheck(page);
    report.metrics.push({ state: "focus-rings", viewport: "1440x900", rings });
    check("after 1440: focus rings are 3px #1F58B0 offset 3px on manage controls", rings.length >= 5 && rings.every(r => r.val && r.val.width === "3px" && r.val.color === "rgb(31, 88, 176)" && r.val.offset === "3px"), rings);
    const shadows = await secondaryShadowInfo(page);
    const rejectShadow = await page.evaluate(() => { const el = document.querySelector(".staff-decision-choice--reject"); return el ? getComputedStyle(el).boxShadow : null; });
    report.metrics.push({ state: "secondary-shadows", viewport: "1440x900", ...shadows, rejectShadow });
    check("after 1440: secondary buttons + default reject choice have valid 3px 3px 0 #E3D4BD shadow", shadows.count >= 4 && shadows.bad.length === 0 && rejectShadow === "rgb(227, 212, 189) 3px 3px 0px 0px", { ...shadows, rejectShadow });
    const reloadInteractive = await secondaryInteractiveShadows(page, '.staff-manage button:has-text("โหลดข้อมูลล่าสุด")');
    report.metrics.push({ state: "secondary-interactive-shadows", control: "reload", viewport: "1440x900", ...reloadInteractive });
    check("after 1440 reload secondary: rest 3px beige, hover 4px highlight, active 1px border", reloadInteractive.rest === "rgb(227, 212, 189) 3px 3px 0px 0px" && reloadInteractive.hover === "rgb(247, 211, 166) 4px 4px 0px 0px" && reloadInteractive.active === "rgb(230, 217, 198) 1px 1px 0px 0px", reloadInteractive);
  }
  await scrollToText(page, "ตรวจและดูแลใบสมัคร", 24);
  await shot(page, "manage-admissions-finance-1440-actions", `${stateTag} — ${base} — admissions+finance (full) review/actions column · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  await scrollToBottom(page);
  await shot(page, "manage-admissions-finance-1440-bottom", `${stateTag} — ${base} — admissions+finance (full) history/edit/delete/back · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);

  // mobile 390
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
  await shot(page, "manage-admissions-finance-390-top", `${stateTag} — ${base} — admissions+finance (full) top · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  const m390 = await baseMetrics(page);
  report.metrics.push({ state: "admissions-finance", viewport: "390x844", ...m390 });
  check("admissions-finance 390: no horizontal overflow", m390.overflow <= 0, m390.overflow);
  if (MODE === "after") check("admissions-finance 390: no actor UUID leaked in visible text/aria", m390.uuidMatches === 0, m390.uuidMatches);
  else check("before 390: legacy UI leaks actor UUIDs (pre-fix baseline)", m390.uuidMatches > 0, m390.uuidMatches);
  if (MODE === "after") {
    check("after 390: no legacy .staff-detail DOM", m390.legacyStaffDetail === 0, m390.legacyStaffDetail);
    check("after 390: JaoLatte display title 31px", /JaoLatte/i.test(m390.h1Font?.family || "") && parseFloat(m390.h1Font?.size || "0") >= 28 && parseFloat(m390.h1Font?.size || "0") <= 32, m390.h1Font);
    check("after 390: card radius 18px / padding 16-18px / warm #E6D9C6 border (1.5px token)", m390.card?.radius === "18px" && /16px/.test(m390.card?.padding || "") && /18px/.test(m390.card?.padding || "") && m390.card?.border.includes("solid") && m390.card?.border.includes("230, 217, 198"), m390.card);
    check("after 390: main interactive targets >=44px height", m390.smallTargets.length === 0, m390.smallTargets);
  }
  await scrollToText(page, "Workshop และที่นั่ง", 20);
  await shot(page, "manage-admissions-finance-390-mid", `${stateTag} — ${base} — admissions+finance (full) workshop/history · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  await scrollToText(page, "ตรวจและดูแลใบสมัคร", 20);
  await shot(page, "manage-admissions-finance-390-actions", `${stateTag} — ${base} — admissions+finance (full) review/documents/decision · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  await scrollToBottom(page);
  await shot(page, "manage-admissions-finance-390-bottom", `${stateTag} — ${base} — admissions+finance (full) edit/role/delete/back · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);

  if (MODE === "after") {
    // Decision states: default (approve orange/reject white), reject + reason, confirmation box
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await scrollToSelector(page, ".staff-decision-head", 16);
    await shot(page, "manage-decision-default-1440", `AFTER (head 97d9b1dd) — ${base} — decision default: approve primary orange / reject secondary white · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const d1440 = { approve: await rectInfo(page, ".staff-decision-choice--approve"), reject: await rectInfo(page, ".staff-decision-choice--reject"), submit: await rectInfo(page, ".staff-decision-form button[type=submit]") };
    report.metrics.push({ state: "decision-default", viewport: "1440x900", ...d1440 });
    check("after 1440 decision default: approve/reject choices and review button fully visible in viewport", d1440.approve?.visible && d1440.reject?.visible && d1440.submit?.visible, d1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await scrollToSelector(page, ".staff-decision-head", 16);
    await shot(page, "manage-decision-default-390", `AFTER (head 97d9b1dd) — ${base} — decision default: approve primary orange / reject secondary white · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const d390 = { approve: await rectInfo(page, ".staff-decision-choice--approve"), reject: await rectInfo(page, ".staff-decision-choice--reject"), submit: await rectInfo(page, ".staff-decision-form button[type=submit]"), overflow: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) };
    report.metrics.push({ state: "decision-default", viewport: "390x844", ...d390 });
    check("after 390 decision default: approve/reject choices visible, no overflow", d390.approve?.visible && d390.reject?.visible && d390.overflow <= 0, d390);
    await page.locator(".staff-decision-choice--reject").click();
    await page.locator("textarea.staff-decision-reason").fill("ตรวจแล้วไม่ผ่านเงื่อนไข (synthetic)");
    await page.waitForTimeout(200);
    await scrollToSelector(page, ".staff-decision-head", 16);
    await shot(page, "manage-decision-reject-390", `AFTER (head 97d9b1dd) — ${base} — decision reject selected + reason + enabled review button · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const r390 = await page.evaluate(() => ({ checked: document.querySelector(".staff-decision-choice--reject input")?.checked, warning: (document.querySelector(".staff-decision-form .alert, .staff-decision-form [role=alert]")?.textContent || ""), submitDisabled: document.querySelector(".staff-decision-form button[type=submit]")?.disabled, overflow: document.documentElement.scrollWidth - innerWidth }));
    const r390Submit = await rectInfo(page, ".staff-decision-form button[type=submit]");
    report.metrics.push({ state: "decision-reject", viewport: "390x844", ...r390, submitRect: r390Submit });
    check("after 390 decision reject: reject selected, warning shown, review button enabled and visible", r390.checked && (r390.warning || "").includes("ปฏิเสธถาวรจะคืนที่นั่ง") && r390.submitDisabled === false && r390Submit?.visible && r390.overflow <= 0, { ...r390, submitRect: r390Submit });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(250);
    await scrollToSelector(page, ".staff-decision-head", 16);
    await shot(page, "manage-decision-reject-1440", `AFTER (head 97d9b1dd) — ${base} — decision reject selected + reason + enabled review button · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const r1440Submit = await rectInfo(page, ".staff-decision-form button[type=submit]");
    check("after 1440 decision reject: review button visible, no overflow", r1440Submit?.visible && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), r1440Submit);
    await page.getByRole("button", { name: "ตรวจสอบการตัดสิน" }).click();
    await page.getByRole("group", { name: "ยืนยันการตัดสิน" }).waitFor();
    await page.waitForTimeout(250);
    await scrollToSelector(page, ".staff-decision-confirm", 20);
    await shot(page, "manage-decision-confirm-1440", `AFTER (head 97d9b1dd) — ${base} — decision confirmation box with confirm/cancel · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const c1440 = await page.evaluate(() => { const g = document.querySelector(".staff-decision-confirm"); const b = [...(g?.querySelectorAll("button") || [])]; const r = g?.getBoundingClientRect(); return { text: g?.textContent || "", rect: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null, buttons: b.map(x => ({ text: x.textContent.trim(), visible: x.getBoundingClientRect().top >= 0 && x.getBoundingClientRect().bottom <= innerHeight })) }; });
    report.metrics.push({ state: "decision-confirm", viewport: "1440x900", ...c1440 });
    check("after 1440 decision confirm: exact version text + confirm/cancel buttons visible", (c1440.text || "").includes("สำหรับใบสมัคร v3?") && c1440.buttons.length >= 2 && c1440.buttons.every(x => x.visible), c1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await scrollToSelector(page, ".staff-decision-confirm", 20);
    await shot(page, "manage-decision-confirm-390", `AFTER (head 97d9b1dd) — ${base} — decision confirmation box with confirm/cancel · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const c390 = await page.evaluate(() => { const g = document.querySelector(".staff-decision-confirm"); const b = [...(g?.querySelectorAll("button") || [])]; const r = g?.getBoundingClientRect(); return { rect: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null, buttons: b.map(x => ({ text: x.textContent.trim(), visible: x.getBoundingClientRect().top >= 0 && x.getBoundingClientRect().bottom <= innerHeight })), overflow: document.documentElement.scrollWidth - innerWidth }; });
    report.metrics.push({ state: "decision-confirm", viewport: "390x844", ...c390 });
    check("after 390 decision confirm: confirm/cancel buttons visible and no overflow", c390.buttons.length >= 2 && c390.buttons.every(x => x.visible) && c390.overflow <= 0, c390);
    await page.getByRole("button", { name: "กลับไปแก้ไขการตัดสิน" }).click();

    // Extra D: role form, docs, editor, delete dialog
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "เปลี่ยนบทบาท", exact: true }).click();
    await page.getByRole("radio", { name: "YL" }).waitFor();
    await scrollToText(page, "แก้ไขข้อมูลและบทบาท", 60);
    await shot(page, "manage-role-open-1440", `AFTER (head 97d9b1dd) — ${base} — role change disclosure opened · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    await page.getByRole("button", { name: "ปิดการเปลี่ยนบทบาท", exact: true }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "เปลี่ยนบทบาท", exact: true }).click();
    await page.getByRole("radio", { name: "YL" }).waitFor();
    await scrollToText(page, "แก้ไขข้อมูลและบทบาท", 20);
    await shot(page, "manage-role-open-390", `AFTER (head 97d9b1dd) — ${base} — role change disclosure opened · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    check("after 390 role open: no overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), null);
    await page.getByRole("button", { name: "ปิดการเปลี่ยนบทบาท", exact: true }).click();

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "เปิดตรวจเอกสาร 2 ฉบับ" }).click();
    await page.getByRole("button", { name: "ดูไฟล์ v1" }).first().waitFor();
    await scrollToText(page, "เอกสารประกอบ", 40);
    await shot(page, "manage-documents-open-1440", `AFTER (head 97d9b1dd) — ${base} — documents summary expanded with review list · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const docShadows = await secondaryShadowInfo(page);
    check("after 1440 documents open: file action secondary buttons have valid 3px 3px 0 #E3D4BD shadow", docShadows.count >= 6 && docShadows.bad.length === 0, docShadows);

    await page.getByRole("button", { name: "ลบผู้สมัคร", exact: true }).click();
    await page.getByRole("alertdialog").waitFor();
    await page.waitForTimeout(600);
    await shot(page, "manage-delete-dialog-1440", `AFTER (head 97d9b1dd) — ${base} — delete applicant confirmation dialog · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const dialogInfo = await page.evaluate(() => { const d = document.querySelector('[role="alertdialog"]'); return { label: d?.getAttribute("aria-labelledby"), modal: d?.getAttribute("aria-modal"), h2: d?.querySelector("h2")?.textContent }; });
    check("after 1440 delete dialog: alertdialog modal with labelled title", dialogInfo.modal === "true" && !!dialogInfo.label && dialogInfo.h2 === "ลบผู้สมัครถาวร", dialogInfo);
    const delShadows = await secondaryShadowInfo(page, '[role="alertdialog"]');
    check("after 1440 delete dialog: cancel secondary button has valid 3px 3px 0 #E3D4BD shadow", delShadows.count >= 1 && delShadows.bad.length === 0, delShadows);
    await page.keyboard.press("Escape");
    await page.getByRole("alertdialog").waitFor({ state: "detached" });
    check("after 1440 delete dialog: Escape closes and restores trigger focus", await page.evaluate(() => (document.activeElement?.textContent || "").includes("ลบผู้สมัคร")), await page.evaluate(() => document.activeElement?.textContent));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "ลบผู้สมัคร", exact: true }).click();
    await page.getByRole("alertdialog").waitFor();
    await page.waitForTimeout(500);
    await shot(page, "manage-delete-dialog-390", `AFTER (head 97d9b1dd) — ${base} — delete applicant confirmation dialog · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    check("after 390 delete dialog: no overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), null);
    await page.keyboard.press("Escape");

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: "แก้ไขข้อมูลผู้สมัคร", exact: true }).click();
    await page.locator("#staff-profile-editor").waitFor();
    await page.locator("#profile-nickname").waitFor();
    await page.waitForTimeout(650);
    const editorTop = await page.evaluate(() => ({ y: window.scrollY, focus: document.activeElement?.id, titleTop: document.getElementById("staff-profile-edit-title")?.getBoundingClientRect().top, firstFieldTop: document.getElementById("profile-firstName")?.getBoundingClientRect().top }));
    report.metrics.push({ state: "editor-open", viewport: "1440x900", ...editorTop });
    check("after 1440 editor: heading near top (0-120px), first field visible, heading focused", editorTop.focus === "staff-profile-edit-title" && (editorTop.titleTop ?? -1) >= 0 && (editorTop.titleTop ?? 9999) <= 120 && (editorTop.firstFieldTop ?? 9999) <= 900, editorTop);
    await shot(page, "manage-editor-open-1440", `AFTER (head 97d9b1dd) — ${base} — inline profile editor opened (Editorial v2.2) · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    check("after 1440 editor: no horizontal overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), null);
    const editorShadows = await secondaryShadowInfo(page);
    check("after 1440 editor: cancel/other secondary buttons have valid 3px 3px 0 #E3D4BD shadow", editorShadows.count >= 5 && editorShadows.bad.length === 0, editorShadows);
    const editorCancelInteractive = await secondaryInteractiveShadows(page, '.staff-manage button:has-text("ยกเลิกและโหลดค่าล่าสุด")');
    report.metrics.push({ state: "secondary-interactive-shadows", control: "editor-cancel", viewport: "1440x900", ...editorCancelInteractive });
    check("after 1440 editor cancel secondary: rest 3px beige, hover 4px highlight, active 1px border", editorCancelInteractive.rest === "rgb(227, 212, 189) 3px 3px 0px 0px" && editorCancelInteractive.hover === "rgb(247, 211, 166) 4px 4px 0px 0px" && editorCancelInteractive.active === "rgb(230, 217, 198) 1px 1px 0px 0px", editorCancelInteractive);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.evaluate(() => { const h = document.getElementById("staff-profile-edit-title"); if (h) window.scrollTo(0, Math.max(0, h.getBoundingClientRect().top + window.scrollY - 88)); });
    await page.waitForTimeout(200);
    const editor390 = await page.evaluate(() => ({ titleTop: document.getElementById("staff-profile-edit-title")?.getBoundingClientRect().top, firstFieldTop: document.getElementById("profile-firstName")?.getBoundingClientRect().top, overflow: document.documentElement.scrollWidth - innerWidth }));
    report.metrics.push({ state: "editor-open", viewport: "390x844", ...editor390 });
    await shot(page, "manage-editor-open-390", `AFTER (head 97d9b1dd) — ${base} — inline profile editor opened showing heading + first fields (Editorial v2.2) · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    check("after 390 editor: heading visible below sticky topbar (60-160px), first field visible, no horizontal overflow", (editor390.titleTop ?? -1) >= 60 && (editor390.titleTop ?? 9999) <= 160 && (editor390.firstFieldTop ?? 9999) <= 844 && editor390.overflow <= 0, editor390);
    await page.getByRole("button", { name: "ยกเลิกและโหลดค่าล่าสุด" }).click().catch(() => {});
  }
  check(`${MODE}: manage page has no page/console errors`, errors.length === 0, errors);
  await context.close();
}

async function captureFinance() {
  const { context, page, errors } = await newPage("thyc184-finance", { width: 1440, height: 900 });
  await readyManage(page);
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id/manage`;
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "manage-finance-only-1440-top", `${stateTag} — ${base} — finance-only top · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  await scrollToText(page, "ตรวจและดูแลใบสมัคร", 24);
  await shot(page, "manage-finance-only-1440-actions", `${stateTag} — ${base} — finance-only review/documents (no edit/role/decision/delete) · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  const f1440 = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    hasEdit: !!document.querySelector("button, a") && [...document.querySelectorAll("button")].some(b => /แก้ไขข้อมูล/.test(b.textContent || "")),
    hasRole: [...document.querySelectorAll("button")].some(b => /เปลี่ยนบทบาท/.test(b.textContent || "")),
    hasDecision: [...document.querySelectorAll("h2,h3")].some(h => /ตัดสินใจใบสมัคร/.test(h.textContent || "")),
    hasDelete: [...document.querySelectorAll("button")].some(b => (b.textContent || "").trim() === "ลบผู้สมัคร"),
    hasDocsToggle: [...document.querySelectorAll("button")].some(b => /เปิดตรวจเอกสาร/.test(b.textContent || "")),
    uuid: /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(document.body.innerText),
  }));
  report.metrics.push({ state: "finance-only", viewport: "1440x900", ...f1440 });
  const financeOk = !f1440.hasEdit && !f1440.hasRole && !f1440.hasDecision && !f1440.hasDelete && f1440.overflow <= 0 && (MODE === "before" || (f1440.hasDocsToggle && !f1440.uuid));
  check(MODE === "after" ? "finance-only 1440: no edit/role/decision/delete controls, docs toggle shown, no UUID, overflow 0" : "before finance-only 1440: legacy hides unauthorized actions (pre-fix baseline)", financeOk, f1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await shot(page, "manage-finance-only-390-top", `${stateTag} — ${base} — finance-only top · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  await scrollToText(page, "ตรวจและดูแลใบสมัคร", 20);
  await shot(page, "manage-finance-only-390-actions", `${stateTag} — ${base} — finance-only review/documents (no edit/role/decision/delete) · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  const f390 = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll(".staff-manage button, .staff-manage a.yc-button")].filter(el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.height < 44; }).map(el => ({ t: el.textContent.trim().slice(0, 20), h: el.getBoundingClientRect().height })) }));
  report.metrics.push({ state: "finance-only", viewport: "390x844", ...f390 });
  check("finance-only 390: no overflow and targets >=44", f390.overflow <= 0 && f390.small.length === 0, f390);
  check("finance-only: no page/console errors", errors.length === 0, errors);
  await context.close();
}

async function captureLoading() {
  const { context, page, errors } = await newPage("thyc184-combined", { width: 1440, height: 900 });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/v1/staff/applicants/**", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === "GET" && url.pathname === `/v1/staff/applicants/${ID}`) {
      await gate;
      try { await route.abort(); } catch {}
    } else {
      try { await route.continue(); } catch {}
    }
  });
  await page.goto(`${WEB}/staff/applicants/${ID}/manage`, { waitUntil: "domcontentloaded" });
  await page.getByText("กำลังโหลดรายละเอียดผู้สมัคร…").waitFor({ timeout: 15000 });
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id/manage`;
  await shot(page, "manage-loading-1440", `${stateTag} — ${base} — loading · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await shot(page, "manage-loading-390", `${stateTag} — ${base} — loading · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  const info = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, status: document.querySelector('[role="status"]')?.textContent, cards: document.querySelectorAll(".staff-manage__state-card").length, skeleton: document.querySelectorAll(".staff-manage__skeleton-grid span").length }));
  report.metrics.push({ state: "loading", viewport: "390x844", ...info });
  check("loading: status text visible, no overflow", (info.status || "").includes("กำลังโหลดรายละเอียดผู้สมัคร") && info.overflow <= 0, info);
  if (MODE === "after") check("after loading: v2.2 card/skeleton layout", info.cards >= 1 && info.skeleton === 4, info);
  release();
  await context.close();
  if (errors.length) console.log("loading context closed with errors", errors);
}

async function captureError() {
  const { context, page } = await newPage("thyc184-combined", { width: 1440, height: 900 });
  await page.route("**/v1/staff/applicants/**", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === "GET" && url.pathname === `/v1/staff/applicants/${ID}`) {
      try { await route.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": WEB, "access-control-allow-credentials": "true" }, body: JSON.stringify({ code: "unavailable", message: "synthetic error" }) }); } catch {}
    } else {
      try { await route.continue(); } catch {}
    }
  });
  await page.goto(`${WEB}/staff/applicants/${ID}/manage`, { waitUntil: "domcontentloaded" });
  await page.getByRole("alert").filter({ hasText: "โหลดข้อมูลผู้สมัครไม่สำเร็จ" }).waitFor({ timeout: 15000 });
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id/manage`;
  await shot(page, "manage-error-1440", `${stateTag} — ${base} — load error with retry · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await shot(page, "manage-error-390", `${stateTag} — ${base} — load error with retry · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  const info = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, alert: document.querySelector('[role="alert"]')?.textContent, retry: [...document.querySelectorAll("button")].some(b => (b.textContent || "").trim() === "ลองโหลดข้อมูลใหม่"), cards: document.querySelectorAll(".staff-manage__state-card").length, uuid: /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(document.body.innerText) }));
  report.metrics.push({ state: "error", viewport: "390x844", ...info });
  check("error: alert + secondary retry visible, no overflow, no private data/UUID", (info.alert || "").includes("โหลดข้อมูลผู้สมัครไม่สำเร็จ") && info.retry && info.overflow <= 0 && !info.uuid && !info.alert?.includes("synthetic"), info);
  if (MODE === "after") {
    check("after error: framed in v2.2 card", info.cards >= 1, info.cards);
    const errShadows = await secondaryShadowInfo(page, ".staff-manage");
    report.metrics.push({ state: "secondary-shadows-error", viewport: "390x844", ...errShadows });
    check("after error: secondary retry button has valid 3px 3px 0 #E3D4BD shadow", errShadows.count >= 1 && errShadows.bad.length === 0, errShadows);
  }
  await context.close();
}

async function captureSaved() {
  const { context, page, errors } = await newPage("thyc184-combined", { width: 1440, height: 900 });
  await readyManage(page);
  if (MODE === "before") await page.getByRole("button", { name: "แก้ไขข้อมูล", exact: true }).click();
  else await page.getByRole("button", { name: "แก้ไขข้อมูลผู้สมัคร", exact: true }).click();
  await page.locator("#profile-nickname").waitFor({ timeout: 15000 });
  await page.locator("#profile-nickname").fill("ดนัย-edited");
  await page.locator("#profile-reason").fill("แก้ไขชื่อเล่นตามที่ผู้สมัครแจ้ง (synthetic)");
  await page.getByRole("button", { name: "บันทึกการแก้ไข" }).click();
  const notice = page.getByRole("status").filter({ hasText: "บันทึกข้อมูลผู้สมัครแล้ว" });
  await notice.waitFor({ timeout: 25000 });
  await notice.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id/manage`;
  await shot(page, "manage-saved-1440", `${stateTag} — ${base} — saved profile edit with success notice focused · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  const s1440 = await page.evaluate(() => {
    const el = document.activeElement; const s = el ? getComputedStyle(el) : null;
    return { activeText: el?.textContent?.trim(), outlineWidth: s?.outlineWidth, outlineStyle: s?.outlineStyle, outlineColor: s?.outlineColor, outlineOffset: s?.outlineOffset, overflow: document.documentElement.scrollWidth - innerWidth, editedVisible: [...document.querySelectorAll("dd")].some(x => x.textContent === "ดนัย-edited"), uuid: /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(document.body.innerText), historyText: document.body.innerText.includes("ใบสมัคร v4") };
  });
  report.metrics.push({ state: "saved", viewport: "1440x900", ...s1440 });
  const savedOk = (s1440.activeText || "").includes("บันทึกข้อมูลผู้สมัครแล้ว") && s1440.editedVisible && s1440.historyText && s1440.overflow <= 0 && (MODE === "before" || (!s1440.uuid && s1440.outlineWidth === "3px" && s1440.outlineStyle === "solid" && s1440.outlineColor === "rgb(31, 88, 176)" && s1440.outlineOffset === "3px"));
  check(MODE === "after" ? "saved 1440: success notice visible and focused #1F58B0, edited value + v4 history, no UUID/overflow" : "before saved 1440: legacy saved notice + edited value + v4 history (pre-fix baseline)", savedOk, s1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await notice.scrollIntoViewIfNeeded();
  await shot(page, "manage-saved-390", `${stateTag} — ${base} — saved profile edit with success notice focused · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  check("saved 390: no overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), null);
  check("saved: no page/console errors", errors.length === 0, errors);
  await context.close();
}

async function captureDocuments() {
  const { context, page, errors } = await newPage("thyc184-combined", { width: 1440, height: 900 });
  await page.goto(`${WEB}/staff/applicants/${ID}/documents`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { level: 1, name: "เอกสารผู้สมัคร" }).waitFor({ timeout: 20000 });
  await page.getByText("จดหมายรับรอง · v1", { exact: false }).first().waitFor({ timeout: 15000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(500);
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id/documents`;
  await shot(page, "documents-standalone-1440", `${stateTag} — ${base} — standalone documents route regression (unchanged page) · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  const m1440 = await baseMetrics(page);
  report.metrics.push({ state: "documents-standalone", viewport: "1440x900", ...m1440 });
  check("documents standalone 1440: no overflow", m1440.overflow <= 0, m1440.overflow);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await shot(page, "documents-standalone-390", `${stateTag} — ${base} — standalone documents route regression (unchanged page) · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  const m390 = await baseMetrics(page);
  report.metrics.push({ state: "documents-standalone", viewport: "390x844", ...m390 });
  check("documents standalone 390: no overflow", m390.overflow <= 0, m390.overflow);
  check("documents standalone: no page/console errors", errors.length === 0, errors);
  await context.close();
}

async function captureExtraRegression() {
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  // Staff completed/expired
  for (const [name, path, heading] of [["staff-completed", "/staff/completed", "ใบสมัครอนุมัติแล้ว"], ["staff-expired", "/staff/expired", "ใบสมัครหมดเวลา"]]) {
    const { context, page, errors } = await newPage("thyc184-combined", { width: 1440, height: 900 });
    await page.goto(`${WEB}${path}`, { waitUntil: "domcontentloaded" });
    await page.locator("main.staff-main").waitFor({ timeout: 20000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(900);
    await shot(page, `regression-${name}-1440`, `${stateTag} — ${path} — out-of-scope regression check · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const m1440 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    report.metrics.push({ state: `regression-${name}`, viewport: "1440x900", overflow: m1440 });
    check(`regression ${path} 1440: no horizontal overflow`, m1440 <= 0, m1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await shot(page, `regression-${name}-390`, `${stateTag} — ${path} — out-of-scope regression check · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const m390 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    report.metrics.push({ state: `regression-${name}`, viewport: "390x844", overflow: m390 });
    check(`regression ${path} 390: no horizontal overflow`, m390 <= 0, m390);
    check(`regression ${path}: no page/console errors`, errors.length === 0, errors);
    await context.close();
  }
  // Public auth routes (no applicant cookie)
  for (const [name, path] of [["public-home", "/"], ["public-status", "/status"], ["public-messages", "/messages"]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", err => errors.push(`pageerror:${String(err).slice(0, 180)}`));
    await page.goto(`${WEB}${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(400);
    await shot(page, `regression-${name}-1440`, `${stateTag} — ${path} — public LoginPage regression check · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const m1440 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    report.metrics.push({ state: `regression-${name}`, viewport: "1440x900", overflow: m1440 });
    check(`regression ${path} 1440: no horizontal overflow`, m1440 <= 0, m1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await shot(page, `regression-${name}-390`, `${stateTag} — ${path} — public LoginPage regression check · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const m390 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    report.metrics.push({ state: `regression-${name}`, viewport: "390x844", overflow: m390 });
    check(`regression ${path} 390: no horizontal overflow`, m390 <= 0, m390);
    check(`regression ${path}: no page errors`, errors.length === 0, errors);
    await context.close();
  }
}

async function captureB3() {
  const { context, page, errors } = await newPage("thyc184-combined", { width: 1440, height: 900 });
  await page.goto(`${WEB}/staff/applicants/${ID}`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { level: 1, name: "ศิรดนัย ทดสอบจัดการ" }).waitFor({ timeout: 20000 });
  await page.getByText("แพ้ถั่ว แพ้นม · อาหารทะเล").first().waitFor({ timeout: 15000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(450);
  const stateTag = MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head 97d9b1dd)";
  const base = `/staff/applicants/:id`;
  await shot(page, "b3-applicant-detail-1440", `${stateTag} — ${base} — B3 applicant detail regression (unchanged page) · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await shot(page, "b3-applicant-detail-390", `${stateTag} — ${base} — B3 applicant detail regression (unchanged page) · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
  const info = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, legacy: document.querySelectorAll(".staff-detail").length }));
  report.metrics.push({ state: "b3-regression", viewport: "390x844", ...info });
  check("B3 regression 390: no overflow", info.overflow <= 0, info);
  check("B3 regression: no page/console errors", errors.length === 0, errors);
  await context.close();
}

try {
  await captureCore();
  await captureLoading();
  await captureError();
  await captureFinance();
  await captureB3();
  await captureDocuments();
  await captureExtraRegression();
  await captureSaved();
  report.ok = report.failures.length === 0;
  await writeFile(`${OUT}/evidence.json`, JSON.stringify(report, null, 2));
  await writeFile(`${OUT}/metrics.json`, JSON.stringify(report.metrics, null, 2));
  console.log(`${MODE}: checks=${report.checks.length} failures=${report.failures.length} screenshots=${report.screenshots.length}`);
} catch (err) {
  console.error(`${MODE} capture crashed`, err);
  report.ok = false;
  report.crash = String(err);
  try { await writeFile(`${OUT}/evidence.json`, JSON.stringify(report, null, 2)); } catch {}
  process.exitCode = 1;
} finally {
  await browser.close();
}
