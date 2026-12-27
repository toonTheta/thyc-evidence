import fs from "node:fs";
import path from "node:path";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc152-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence";
const SHOTS = path.join(ROOT, "shots/application-start");
fs.mkdirSync(SHOTS, { recursive: true });

const PHASES = {
  before: { base: "http://127.0.0.1:4491", sha: "c2c663154a2cb11408dae466de00833c0f030362", label: "Before" },
  after: { base: "http://127.0.0.1:4492", sha: "474d02618d603af32bada15dca89c0ee0da7e55e", label: "After" },
};
const VIEWS = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const STATES = ["editor", "application-full", "status-closed", "error", "draft-existing"];
const EMAIL = "synthetic.applicant152@example.test";
const BLANK_PROFILE = {
  firstName: "", lastName: "", nickname: "", birthDate: "", maritalStatus: "", gender: "", phone: "", lineId: "",
  workDeptId: null, occupationOther: "", addressLine: "", provinceId: null, amphureId: null, districtId: null,
  postalCode: "", country: "", churchId: null, churchOther: "", foodAllergies: "",
};
const profileRecord = (overrides = {}) => ({
  profile: { ...BLANK_PROFILE, ...(overrides.profile ?? {}) },
  churchName: "", updatedAt: null, completedAt: null, nationalIdLast4: "", nationalIdConsent: false, ...overrides,
});
const draftStatus = {
  version: 1, contentVersion: 1, status: "Draft",
  admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 },
  deadline: null, seatsHeld: false, ready: false, canSubmit: false,
  requirements: { profileComplete: false, endorsementPassed: false, receiptPassed: false, workshopsComplete: false },
  blockers: [], workshops: [],
};
const roleAccess = { role: "member", version: 0, selected: false, staffOverride: false, churchId: null, active: false, capabilities: { manageGroups: false } };
const tokens = { user: { id: "synthetic-user-152", email: EMAIL, createdAt: "2026-01-01T00:00:00Z" }, accessToken: "synthetic-access-token", tokenType: "Bearer", expiresIn: 900 };

const collectScript = (state) => {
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
  const card = document.querySelector('[data-testid="registration-full-application-card"]');
  if (card && visible(card)) {
    add("full-eyebrow", "Full card eyebrow", card.querySelector('[class*="eyebrow"] span, [class*="eyebrow"]'));
    add("full-title", "Full card headline", card.querySelector("h2"));
    add("full-description", "Full card body", card.querySelector('[id="registration-full-description"]'));
    add("full-guide-title", "Full card guide title", card.querySelector('[class*="guide"] strong'));
    add("full-guide-body", "Full card guide body", card.querySelector('[class*="guide"] p'));
    add("full-cta", "Full card CTA label", Array.from(card.querySelectorAll("button span")).find(s => s.textContent.trim().length > 0));
    add("full-note", "Full card note", card.querySelector('[class*="note"] span'));
  }
  const alert = Array.from(document.querySelectorAll('[role="alert"]')).find(el => el.textContent.trim().length > 0 && visible(el));
  add("error-alert", "Editor error alert", alert);
  const supports = [];
  const controls = card && visible(card) ? card.querySelectorAll("a, button") : document.querySelectorAll('.stateActions a, .stateActions button, button[type="submit"]');
  for (const el of controls) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    supports.push({ tag: el.tagName.toLowerCase(), text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80), href: el.getAttribute("href"), rect: rectOf(el), backgroundColor: cs.backgroundColor, color: cs.color, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth });
  }
  const signOutButtons = Array.from(document.querySelectorAll("button")).filter(b => visible(b) && (b.getAttribute("aria-label") === "ออกจากระบบ" || (b.textContent || "").trim() === "ออกจากระบบ"));
  const heading = card && visible(card) ? card.querySelector("h2") : null;
  return {
    state, url: location.href, viewport: { w: innerWidth, h: innerHeight },
    document: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, scrollHeight: document.documentElement.scrollHeight, horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth },
    fonts: { status: document.fonts.status, thai: document.fonts.check('600 16px "IBM Plex Sans Thai"', "ผู้สมัครเต็มแล้ว") },
    text: {
      visibleText: text,
      fullCardPresent: !!(card && visible(card)),
      fullContext: card ? card.getAttribute("data-full-context") : null,
      editorHeadingPresent: Array.from(document.querySelectorAll("h1")).some(h => visible(h) && (h.textContent || "").includes("มารู้จักกัน")),
      emptyCardPresent: Array.from(document.querySelectorAll("h2")).some(h => visible(h) && (h.textContent || "").trim() === "ยังไม่มีข้อมูลใบสมัคร"),
      errorAlertText: alert ? alert.textContent.trim() : "",
      capacityNumberPresent: /\b700\b/.test(text),
      fullCopyPresent: text.includes("ผู้สมัครเต็มแล้ว") && text.includes("ขณะนี้ผู้สมัครครบตามจำนวนที่รับไว้แล้ว จึงไม่เปิดรับสมัครเพิ่มในรอบนี้"),
      startNotePresent: text.includes("ยังไม่มีการบันทึกข้อมูลหรือสร้างใบสมัครจากครั้งนี้"),
      statusNotePresent: text.includes("ยังไม่มีใบสมัครที่เชื่อมกับบัญชีนี้"),
      signOutVisibleCount: signOutButtons.length,
      editorSaveButtonsVisible: Array.from(document.querySelectorAll("button")).filter(b => visible(b) && /บันทึกร่าง|บันทึกและถัดไป/.test(b.textContent || "")).length,
    },
    focus: {
      tag: document.activeElement ? document.activeElement.tagName : null,
      id: document.activeElement ? document.activeElement.id : null,
      text: document.activeElement ? (document.activeElement.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80) : null,
      describedBy: heading ? heading.getAttribute("aria-describedby") : null,
      tabIndex: heading ? heading.getAttribute("tabindex") : null,
    },
    textTargets: targets, supports,
  };
};

async function runScenario(browser, phaseKey, view, state) {
  const phase = PHASES[phaseKey];
  const context = await browser.newContext({ viewport: { width: view.w, height: view.h }, deviceScaleFactor: 2, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", colorScheme: "light" });
  const page = await context.newPage();
  const consoleErrors = []; const requests = []; const failedResponses = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => consoleErrors.push(String(err)));
  page.on("response", (response) => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`); });
  let profilePosts = 0;
  await page.route("https://api.thaiyc.com/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    requests.push(`${method} ${url.pathname}`);
    if (url.pathname === "/v1/auth/refresh") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tokens) });
    if (url.pathname === "/v1/auth/logout") return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.pathname === "/v1/registration/profile" && method === "GET") {
      if (state === "draft-existing") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profileRecord({ profile: { firstName: "Synthetic", lastName: "Draft", birthDate: "1990-01-01" }, updatedAt: "2026-12-27T08:00:00Z" })) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profileRecord()) });
    }
    if (url.pathname === "/v1/registration/profile" && method === "POST") {
      profilePosts++;
      if (state === "application-full") return route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ code: "registration_full", message: "ผู้สมัครเต็มแล้ว" }) });
      if (state === "error") return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "Something went wrong." }) });
      const body = JSON.parse(route.request().postData() || "{}");
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profileRecord({ profile: body.profile ?? BLANK_PROFILE, updatedAt: "2026-12-27T08:15:00Z", completedAt: null })) });
    }
    if (url.pathname === "/v1/registration/status") {
      if (state === "status-closed") return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "not_found", message: "Applicant not found." }) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(draftStatus) });
    }
    if (url.pathname === "/v1/registration/availability") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "closed" }) });
    if (url.pathname === "/v1/registration/yl-access" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(roleAccess) });
    if (url.pathname === "/v1/registration/role" && method === "POST") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...roleAccess, selected: true, version: 1 }) });
    if (url.pathname === "/v1/registration/documents" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], candidates: [], status: "Draft", applicationVersion: 1, admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 } }) });
    if (url.pathname === "/v1/workshops") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ rounds: [] }) });
    if (url.pathname === "/v1/registration/reservations" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ version: 1, status: "Draft", seats: [] }) });
    if (url.pathname.startsWith("/v1/reference/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "unrouted synthetic endpoint" }) });
  });

  await page.goto(`${phase.base}${state === "status-closed" ? "/status" : "/"}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const text = document.body.innerText;
    return text.includes("มารู้จักกันอีกนิดนะ") || text.includes("สถานะใบสมัคร") || text.includes("ยังไม่มีข้อมูลใบสมัคร");
  }, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);

  if (state === "application-full" || state === "error" || state === "draft-existing") {
    const draft = page.getByRole("button", { name: "บันทึกร่าง" });
    await draft.waitFor({ timeout: 20000 });
    await page.waitForFunction(() => {
      const b = document.querySelector('button[type="button"]');
      return Array.from(document.querySelectorAll("button")).some(el => (el.textContent || "").trim() === "บันทึกร่าง" && !el.disabled);
    }, null, { timeout: 15000 }).catch(() => {});
    await draft.click({ force: true });
    if (state === "application-full") {
      await page.waitForFunction(() => {
        const card = document.querySelector('[data-testid="registration-full-application-card"]');
        const alert = Array.from(document.querySelectorAll('[role="alert"]')).some(el => el.textContent.includes("บันทึกไม่สำเร็จ"));
        return !!card || alert;
      }, null, { timeout: 15000 });
      await page.waitForTimeout(450);
    } else if (state === "error") {
      await page.waitForFunction(() => Array.from(document.querySelectorAll('[role="alert"]')).some(el => el.textContent.includes("บันทึกไม่สำเร็จ")), null, { timeout: 15000 });
      await page.waitForTimeout(250);
    } else {
      await page.getByText("บันทึกข้อมูลแล้ว", { exact: false }).first().waitFor({ timeout: 15000 });
      await page.waitForTimeout(250);
    }
  } else if (state === "status-closed") {
    if (phaseKey === "after") await page.waitForSelector('[data-testid="registration-full-application-card"]', { timeout: 15000 });
    else await page.getByRole("heading", { name: "ยังไม่มีข้อมูลใบสมัคร" }).waitFor({ timeout: 15000 });
    await page.waitForTimeout(300);
  }

  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  const fullPage = await page.locator('[data-testid="registration-full-application-card"]').isVisible().catch(() => false);
  if (!fullPage) {
    if (state === "application-full" || state === "error") {
      await page.evaluate(() => {
        const alert = Array.from(document.querySelectorAll('[role="alert"]')).find(el => el.textContent.includes("บันทึกไม่สำเร็จ"));
        alert?.scrollIntoView({ block: "center", behavior: "instant" });
      });
    } else if (state === "draft-existing") {
      await page.evaluate(() => {
        const status = Array.from(document.querySelectorAll("span")).find(el => (el.textContent || "").includes("บันทึกข้อมูลแล้ว"));
        status?.scrollIntoView({ block: "center", behavior: "instant" });
      });
    }
    await page.waitForTimeout(120);
  }
  const metrics = await page.evaluate(collectScript, state);
  const file = `thyc152-appstart-${phaseKey}-${state}-${view.w}x${view.h}.png`;
  const requestsAtCapture = [...requests];
  await page.screenshot({ path: path.join(SHOTS, file), fullPage, animations: "disabled", caret: "hide" });

  const interaction = {};
  if (phaseKey === "after" && (state === "application-full" || state === "status-closed")) {
    interaction.headingFocused = await page.evaluate(() => document.activeElement?.tagName === "H2" && document.activeElement?.id === "registration-full-title");
    interaction.primaryButtons = await page.evaluate(() => Array.from(document.querySelectorAll("button")).filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.textContent || "").trim() === "ออกจากระบบ"; }).length);
    const beforeRequests = requests.length;
    await page.getByRole("button", { name: "ออกจากระบบ" }).click({ force: true });
    await page.waitForTimeout(300);
    interaction.signOut = await page.evaluate(() => ({
      emailVisible: !!document.querySelector('input[type="email"], [role="textbox"]'),
      loginHeading: Array.from(document.querySelectorAll("h2")).some(h => (h.textContent || "").includes("พร้อมตอบรับเสียงเรียกหรือยัง")),
      fullGone: !document.querySelector('[data-testid="registration-full-application-card"]'),
    }));
    interaction.signOutRequestsDelta = requests.length - beforeRequests;
  }

  await context.close();
  return { page: "application-start", scenario: state, phase: phaseKey, sha: phase.sha, viewport: view, dpr: 2, screenshot: `shots/application-start/${file}`, syntheticEmail: EMAIL, profilePosts, requests: requestsAtCapture, consoleErrors, failedResponses, metrics, interaction };
}

const browser = await chromium.launch();
const results = [];
try {
  for (const phaseKey of ["before", "after"]) {
    for (const view of VIEWS) {
      for (const state of STATES) {
        const run = await runScenario(browser, phaseKey, view, state);
        results.push(run);
        console.log(`app-start ${phaseKey} ${state} ${view.w}x${view.h} full=${run.metrics.text.fullCardPresent} editor=${run.metrics.text.editorHeadingPresent} empty=${run.metrics.text.emptyCardPresent} alert=${JSON.stringify(run.metrics.text.errorAlertText)} signout=${run.metrics.text.signOutVisibleCount} errors=${run.consoleErrors.length}`);
      }
    }
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(ROOT, "application-start-metrics.json"), JSON.stringify({ generatedAt: new Date().toISOString(), captures: results }, null, 2) + "\n");
console.log("application-start capture done", results.length);
