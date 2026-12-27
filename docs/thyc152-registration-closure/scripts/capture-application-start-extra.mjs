import fs from "node:fs";
import path from "node:path";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc152-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence";
const SHOTS = path.join(ROOT, "shots/application-start");
fs.mkdirSync(SHOTS, { recursive: true });
const BASE = "http://127.0.0.1:4492";
const SHA = "474d02618d603af32bada15dca89c0ee0da7e55e";
const EMAIL = "synthetic.applicant152@example.test";
const VIEWS = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const CASES = [
  { id: "status-unavailable-503", path: "/status", availability: "503" },
  { id: "status-unavailable-malformed", path: "/status", availability: "malformed" },
  { id: "status-unavailable-timeout", path: "/status", availability: "timeout" },
  { id: "status-unavailable-network", path: "/status", availability: "network" },
  { id: "status-existing-submitted", path: "/status", availability: "closed-should-not-call", status: "Submitted" },
  { id: "guard-409-other", path: "/", profile: "409-other" },
  { id: "guard-code-only", path: "/", profile: "code-only" },
  { id: "guard-network", path: "/", profile: "network" },
];
const BLANK_PROFILE = { firstName: "", lastName: "", nickname: "", birthDate: "", maritalStatus: "", gender: "", phone: "", lineId: "", workDeptId: null, occupationOther: "", addressLine: "", provinceId: null, amphureId: null, districtId: null, postalCode: "", country: "", churchId: null, churchOther: "", foodAllergies: "" };
const profileRecord = (overrides = {}) => ({ profile: { ...BLANK_PROFILE, ...(overrides.profile ?? {}) }, churchName: "", updatedAt: null, completedAt: null, nationalIdLast4: "", nationalIdConsent: false, ...overrides });
const draftStatus = { version: 1, contentVersion: 1, status: "Draft", admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 }, deadline: null, seatsHeld: false, ready: false, canSubmit: false, requirements: { profileComplete: false, endorsementPassed: false, receiptPassed: false, workshopsComplete: false }, blockers: [], workshops: [] };
const submittedStatus = { ...draftStatus, status: "Submitted", ready: true, canSubmit: false, requirements: { profileComplete: true, endorsementPassed: true, receiptPassed: true, workshopsComplete: true }, deadline: "2027-01-10T03:00:00Z", seatsHeld: true };
const roleAccess = { role: "member", version: 0, selected: false, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } };
const tokens = { user: { id: "synthetic-user-152", email: EMAIL, createdAt: "2026-01-01T00:00:00Z" }, accessToken: "synthetic-access-token", tokenType: "Bearer", expiresIn: 900 };

const collectScript = () => {
  const round = (n) => Math.round(n * 1000) / 1000;
  const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: round(r.x), y: round(r.y), top: round(r.top), left: round(r.left), width: round(r.width), height: round(r.height), right: round(r.right), bottom: round(r.bottom) }; };
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0; };
  const text = document.body.innerText.replace(/\s+/g, " ").trim();
  const targets = []; const seen = new Set();
  const add = (id, label, el) => {
    if (!el || !visible(el) || seen.has(el)) return; seen.add(el);
    const cs = getComputedStyle(el);
    targets.push({ id, label, text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160), rect: rectOf(el), computedColor: cs.color, computedBackground: cs.backgroundColor, computedFontSize: cs.fontSize, computedFontWeight: cs.fontWeight });
  };
  const emptyTitle = Array.from(document.querySelectorAll("h2")).find(el => visible(el) && (el.textContent || "").trim() === "ยังไม่มีข้อมูลใบสมัคร");
  add("empty-title", "Empty card title", emptyTitle);
  if (emptyTitle) {
    const card = emptyTitle.closest('[class*="stateCard"]') || emptyTitle.parentElement;
    add("empty-description", "Empty card description", card?.querySelector('[class*="stateDescription"]'));
    const links = Array.from(card?.querySelectorAll("a") ?? []).filter(visible);
    links.forEach((el, i) => add(`empty-link-${i + 1}`, `Empty card link ${i + 1}`, el));
  }
  const alert = Array.from(document.querySelectorAll('[role="alert"]')).find(el => el.textContent.trim().length > 0 && visible(el));
  add("error-alert", "Editor generic error alert", alert);
  const fullCard = document.querySelector('[data-testid="registration-full-application-card"]');
  const supports = [];
  const controls = fullCard && visible(fullCard) ? fullCard.querySelectorAll("a, button") : document.querySelectorAll('[class*="stateActions"] a, [class*="stateActions"] button');
  for (const el of controls) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    supports.push({ tag: el.tagName.toLowerCase(), text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80), href: el.getAttribute("href"), rect: rectOf(el), backgroundColor: cs.backgroundColor, color: cs.color, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth });
  }
  return {
    viewport: { w: innerWidth, h: innerHeight },
    document: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, scrollHeight: document.documentElement.scrollHeight, horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth },
    fonts: { status: document.fonts.status, thai: document.fonts.check('600 16px "IBM Plex Sans Thai"', "ผู้สมัครเต็มแล้ว") },
    text: {
      visibleText: text,
      fullCardPresent: !!(fullCard && visible(fullCard)),
      emptyCardPresent: !!emptyTitle,
      editorHeadingPresent: Array.from(document.querySelectorAll("h1")).some(h => visible(h) && (h.textContent || "").includes("มารู้จักกัน")),
      errorAlertText: alert ? alert.textContent.trim() : "",
      capacityNumberPresent: /\b700\b/.test(text),
      fullCopyPresent: text.includes("ผู้สมัครเต็มแล้ว") && text.includes("ขณะนี้ผู้สมัครครบตามจำนวนที่รับไว้แล้ว จึงไม่เปิดรับสมัครเพิ่มในรอบนี้"),
      backLinkVisible: Array.from(document.querySelectorAll("a")).some(a => visible(a) && (a.textContent || "").trim() === "กลับไปหน้าใบสมัคร"),
      faqLinkVisible: Array.from(document.querySelectorAll("a")).some(a => visible(a) && (a.textContent || "").trim() === "ดูคำถามที่พบบ่อย"),
      signOutVisibleCount: Array.from(document.querySelectorAll("button")).filter(b => visible(b) && (b.getAttribute("aria-label") === "ออกจากระบบ" || (b.textContent || "").trim() === "ออกจากระบบ")).length,
    },
    textTargets: targets, supports,
  };
};

async function runCase(browser, view, item) {
  const context = await browser.newContext({ viewport: { width: view.w, height: view.h }, deviceScaleFactor: 2, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", colorScheme: "light" });
  const page = await context.newPage();
  const consoleErrors = []; const failedResponses = []; const requests = []; let availabilityRequests = 0;
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => consoleErrors.push(String(err)));
  page.on("response", (response) => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`); });
  await page.route("https://api.thaiyc.com/**", async (route) => {
    const url = new URL(route.request().url()); const method = route.request().method();
    requests.push(`${method} ${url.pathname}`);
    if (url.pathname === "/v1/auth/refresh") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tokens) });
    if (url.pathname === "/v1/auth/logout") return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.pathname === "/v1/registration/availability") {
      availabilityRequests++;
      if (item.availability === "timeout") { await new Promise(r => setTimeout(r, 5600)); return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "closed" }) }).catch(() => {}); }
      if (item.availability === "network") return route.abort("failed");
      if (item.availability === "malformed") return route.fulfill({ status: 200, contentType: "application/json", body: "{not-json" });
      if (item.availability === "503") return route.fulfill({ status: 503, contentType: "text/plain", body: "unavailable" });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "closed" }) });
    }
    if (url.pathname === "/v1/registration/profile" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profileRecord()) });
    if (url.pathname === "/v1/registration/profile" && method === "POST") {
      if (item.profile === "network") return route.abort("failed");
      if (item.profile === "409-other") return route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ code: "version_conflict", message: "Reload the current application before saving." }) });
      if (item.profile === "code-only") return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ code: "registration_full", message: "ผู้สมัครเต็มแล้ว" }) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profileRecord({ updatedAt: "2026-12-27T08:15:00Z" })) });
    }
    if (url.pathname === "/v1/registration/status") {
      if (item.status === "Submitted") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(submittedStatus) });
      return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "not_found", message: "Applicant not found." }) });
    }
    if (url.pathname === "/v1/registration/yl-access") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(roleAccess) });
    if (url.pathname === "/v1/registration/role" && method === "POST") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...roleAccess, selected: true, version: 1 }) });
    if (url.pathname === "/v1/registration/documents") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], candidates: [], status: "Draft", applicationVersion: 1, admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 } }) });
    if (url.pathname === "/v1/workshops") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ rounds: [] }) });
    if (url.pathname === "/v1/registration/reservations") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ version: 1, status: "Draft", seats: [] }) });
    if (url.pathname.startsWith("/v1/reference/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "unrouted synthetic endpoint" }) });
  });
  await page.goto(`${BASE}${item.path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => { const t = document.body.innerText; return t.includes("มารู้จักกันอีกนิดนะ") || t.includes("สถานะใบสมัคร") || t.includes("ยังไม่มีข้อมูลใบสมัคร"); }, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
  if (item.path === "/status") {
    if (item.status === "Submitted") { await page.getByText("ส่งแล้ว รอ Staff ตรวจ").waitFor({ timeout: 20000 }); await page.waitForTimeout(400); }
    else { await page.getByRole("heading", { name: "ยังไม่มีข้อมูลใบสมัคร" }).waitFor({ timeout: 15000 }); await page.waitForTimeout(300); }
  } else {
    const draft = page.getByRole("button", { name: "บันทึกร่าง" });
    await draft.waitFor({ timeout: 20000 });
    await page.waitForFunction(() => Array.from(document.querySelectorAll("button")).some(el => (el.textContent || "").trim() === "บันทึกร่าง" && !el.disabled), null, { timeout: 15000 }).catch(() => {});
    await draft.click({ force: true });
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[role="alert"]')).some(el => el.textContent.includes("บันทึกไม่สำเร็จ")), null, { timeout: 15000 });
    await page.evaluate(() => { const alert = Array.from(document.querySelectorAll('[role="alert"]')).find(el => el.textContent.includes("บันทึกไม่สำเร็จ")); alert?.scrollIntoView({ block: "center", behavior: "instant" }); });
    await page.waitForTimeout(200);
  }
  await page.mouse.move(0, 0);
  const metrics = await page.evaluate(collectScript);
  const file = `thyc152-appstart-after-${item.id}-${view.w}x${view.h}.png`;
  await page.screenshot({ path: path.join(SHOTS, file), fullPage: false, animations: "disabled", caret: "hide" });
  // For timeout, wait slightly for the aborted request to settle; no extra UI mutation expected.
  if (item.availability === "timeout") await page.waitForTimeout(200);
  await context.close();
  return { page: "application-start-extra", scenario: item.id, phase: "after", sha: SHA, viewport: view, dpr: 2, screenshot: `shots/application-start/${file}`, syntheticEmail: EMAIL, availabilityRequests, requests, failedResponses, consoleErrors, metrics };
}

const browser = await chromium.launch();
const results = [];
try {
  for (const view of VIEWS) {
    for (const item of CASES) {
      const run = await runCase(browser, view, item);
      results.push(run);
      console.log(`${item.id} ${view.w}x${view.h} availReq=${run.availabilityRequests} full=${run.metrics.text.fullCardPresent} empty=${run.metrics.text.emptyCardPresent} editor=${run.metrics.text.editorHeadingPresent} alert=${JSON.stringify(run.metrics.text.errorAlertText)} signout=${run.metrics.text.signOutVisibleCount} errors=${run.consoleErrors.length}`);
    }
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(ROOT, "application-start-extra-metrics.json"), JSON.stringify({ generatedAt: new Date().toISOString(), captures: results }, null, 2) + "\n");
console.log("application-start extra capture done", results.length);
