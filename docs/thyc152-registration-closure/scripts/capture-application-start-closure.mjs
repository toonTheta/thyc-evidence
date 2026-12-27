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

const traceInitScript = () => {
  const trace = { fetch: [], mutations: [] };
  window.__thyc152Trace = trace;
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.includes("/v1/registration/availability")) {
      const entry = {
        url, startedAtPerf: performance.now(), startedAtWall: Date.now(),
        abortedAtPerf: null, abortedAtWall: null, rejectedAtPerf: null, rejectedAtWall: null,
        resolvedAtPerf: null, error: null,
      };
      trace.fetch.push(entry);
      const signal = init && init.signal;
      if (signal) {
        if (signal.aborted) { entry.abortedAtPerf = performance.now(); entry.abortedAtWall = Date.now(); }
        else signal.addEventListener("abort", () => { entry.abortedAtPerf = performance.now(); entry.abortedAtWall = Date.now(); }, { once: true });
      }
      return origFetch.apply(this, arguments).then((res) => { entry.resolvedAtPerf = performance.now(); return res; }, (err) => {
        entry.rejectedAtPerf = performance.now(); entry.rejectedAtWall = Date.now(); entry.error = String((err && err.name) || err); throw err;
      });
    }
    return origFetch.apply(this, arguments);
  };
  const check = () => {
    const loading = !!document.querySelector('[role="status"][aria-busy="true"]');
    const empty = Array.from(document.querySelectorAll("h2")).some(h => (h.textContent || "").trim() === "ยังไม่มีข้อมูลใบสมัคร");
    const full = !!document.querySelector('[data-testid="registration-full-application-card"]');
    const text = document.body ? document.body.innerText : "";
    const state = { t: performance.now(), wall: Date.now(), loading, empty, full, hasFullCopy: text.includes("ผู้สมัครเต็มแล้ว") };
    const prev = trace.mutations[trace.mutations.length - 1];
    if (!prev || prev.loading !== state.loading || prev.empty !== state.empty || prev.full !== state.full || prev.hasFullCopy !== state.hasFullCopy) trace.mutations.push(state);
  };
  document.addEventListener("DOMContentLoaded", () => {
    check();
    new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  });
};

const collectScript = () => {
  const round = (n) => Math.round(n * 1000) / 1000;
  const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: round(r.x), y: round(r.y), top: round(r.top), left: round(r.left), width: round(r.width), height: round(r.height), right: round(r.right), bottom: round(r.bottom) }; };
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0; };
  const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
  const text = norm(document.body.innerText);
  const targets = []; const seen = new Set();
  const add = (id, label, el) => {
    if (!el || !visible(el) || seen.has(el)) return; seen.add(el);
    const cs = getComputedStyle(el);
    targets.push({ id, label, text: norm(el.textContent).slice(0, 200), rect: rectOf(el), computedColor: cs.color, computedBackground: cs.backgroundColor, computedFontSize: cs.fontSize, computedFontWeight: cs.fontWeight });
  };
  const emptyTitle = Array.from(document.querySelectorAll("h2")).find(el => visible(el) && norm(el.textContent) === "ยังไม่มีข้อมูลใบสมัคร");
  add("empty-title", "Empty card title", emptyTitle);
  if (emptyTitle) {
    const card = emptyTitle.closest('[class*="stateCard"]') || emptyTitle.parentElement;
    add("empty-description", "Empty card description", card?.querySelector('[class*="stateDescription"]'));
    const links = Array.from(card?.querySelectorAll("a") ?? []).filter(visible);
    links.forEach((el, i) => add(`empty-link-${i + 1}`, `Empty card link ${i + 1}`, el));
  }
  const alert = Array.from(document.querySelectorAll('[role="alert"]')).find(el => norm(el.textContent).length > 0 && visible(el));
  add("error-alert", "Editor generic error alert", alert);
  const savedRole = document.querySelector("[data-role-saved]");
  const fullCard = document.querySelector('[data-testid="registration-full-application-card"]');
  const controls = fullCard && visible(fullCard) ? fullCard.querySelectorAll("a, button") : document.querySelectorAll('[class*="stateActions"] a, [class*="stateActions"] button, [data-role-saved] a, [data-role-saved] button, button[type="submit"]');
  const supports = [];
  for (const el of controls) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    supports.push({ tag: el.tagName.toLowerCase(), text: norm(el.textContent).slice(0, 80), href: el.getAttribute("href"), rect: rectOf(el), backgroundColor: cs.backgroundColor, color: cs.color, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth });
  }
  const fieldIds = ["firstName", "lastName", "nickname", "birthDate", "maritalStatus", "gender", "phone", "lineId", "workDeptId", "foodAllergies", "addressLine"];
  const fields = {};
  for (const id of fieldIds) {
    const el = document.getElementById(id);
    fields[id] = el ? (el.value ?? "") : null;
  }
  return {
    viewport: { w: innerWidth, h: innerHeight },
    document: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, scrollHeight: document.documentElement.scrollHeight, horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth },
    fonts: { status: document.fonts.status, thai: document.fonts.check('600 16px "IBM Plex Sans Thai"', "ผู้สมัครเต็มแล้ว") },
    text: {
      visibleText: text,
      fullCardPresent: !!(fullCard && visible(fullCard)),
      emptyCardPresent: !!emptyTitle,
      editorHeadingPresent: Array.from(document.querySelectorAll("h1")).some(h => visible(h) && norm(h.textContent).includes("มารู้จักกัน")),
      loadingVisible: !!document.querySelector('[role="status"][aria-busy="true"]'),
      errorAlertText: alert ? norm(alert.textContent) : "",
      capacityNumberPresent: /\b700\b/.test(text),
      fullCopyPresent: text.includes("ผู้สมัครเต็มแล้ว") && text.includes("ขณะนี้ผู้สมัครครบตามจำนวนที่รับไว้แล้ว จึงไม่เปิดรับสมัครเพิ่มในรอบนี้"),
      backLinkVisible: Array.from(document.querySelectorAll("a")).some(a => visible(a) && norm(a.textContent) === "กลับไปหน้าใบสมัคร"),
      faqLinkVisible: Array.from(document.querySelectorAll("a")).some(a => visible(a) && norm(a.textContent) === "ดูคำถามที่พบบ่อย"),
      signOutVisibleCount: Array.from(document.querySelectorAll("button")).filter(b => visible(b) && (b.getAttribute("aria-label") === "ออกจากระบบ" || norm(b.textContent) === "ออกจากระบบ")).length,
    },
    fields,
    role: {
      selectedRadio: document.querySelector('input[name="applicant-role"]:checked')?.value ?? null,
      saved: !!savedRole,
      savedText: savedRole ? norm(savedRole.innerText).slice(0, 180) : "",
      state: document.querySelector("[data-role-card]")?.getAttribute("data-role-state") ?? null,
    },
    focus: {
      tag: document.activeElement ? document.activeElement.tagName : null,
      id: document.activeElement ? document.activeElement.id : null,
    },
    textTargets: targets,
    supports,
  };
};

async function runStatusHang(browser, view) {
  const context = await browser.newContext({ viewport: { width: view.w, height: view.h }, deviceScaleFactor: 2, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", colorScheme: "light" });
  await context.addInitScript(traceInitScript);
  const page = await context.newPage();
  const consoleErrors = []; const pageErrors = []; const requests = []; const failedResponses = [];
  const routeTiming = { availabilityRouteStartWall: null };
  let availabilityRequests = 0;
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("response", (response) => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`); });
  page.on("requestfailed", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/v1/registration/availability") requests.push(`FAILED ${request.method()} /v1/registration/availability (${request.failure()?.errorText ?? "failed"})`);
  });
  await page.route("https://api.thaiyc.com/**", async (route) => {
    const url = new URL(route.request().url()); const method = route.request().method();
    requests.push(`${method} ${url.pathname}`);
    if (url.pathname === "/v1/auth/refresh") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tokens) });
    if (url.pathname === "/v1/auth/logout") return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.pathname === "/v1/registration/status") return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "not_found", message: "Applicant not found." }) });
    if (url.pathname === "/v1/registration/availability") {
      availabilityRequests++;
      routeTiming.availabilityRouteStartWall = Date.now();
      // Intentional server hang: never continue/fulfill/abort; the client must abort at 5s and show the old empty card.
      return;
    }
    if (url.pathname.startsWith("/v1/reference/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  await page.goto(`${BASE}/status`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__thyc152Trace.fetch.length > 0, null, { timeout: 20000 });
  const startedAtPerf = await page.evaluate(() => window.__thyc152Trace.fetch[0].startedAtPerf);
  // Let ~1s of hang pass, then capture loading state (must still be loading, never full).
  await page.waitForTimeout(1000);
  await page.evaluate(() => document.fonts.ready);
  const duringHang = await page.evaluate(collectScript);
  const duringTrace = await page.evaluate(() => JSON.parse(JSON.stringify(window.__thyc152Trace)));
  const duringElapsedMs = await page.evaluate((start) => performance.now() - start, startedAtPerf);
  const duringShot = `thyc152-appstart-after-status-hang-loading-${view.w}x${view.h}.png`;
  await page.screenshot({ path: path.join(SHOTS, duringShot), fullPage: false, animations: "disabled", caret: "hide" });

  await page.waitForFunction(() => {
    const trace = window.__thyc152Trace;
    const emptyVisible = Array.from(document.querySelectorAll("h2")).some(h => (h.textContent || "").trim() === "ยังไม่มีข้อมูลใบสมัคร");
    const loading = !!document.querySelector('[role="status"][aria-busy="true"]');
    return emptyVisible && !loading && trace.fetch[0].abortedAtPerf !== null;
  }, null, { timeout: 15000 });
  const emptyObservedWall = Date.now();
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  const finalDom = await page.evaluate(collectScript);
  const finalTrace = await page.evaluate(() => JSON.parse(JSON.stringify(window.__thyc152Trace)));
  const finalShot = `thyc152-appstart-after-status-hang-timeout-${view.w}x${view.h}.png`;
  await page.screenshot({ path: path.join(SHOTS, finalShot), fullPage: false, animations: "disabled", caret: "hide" });

  const fetch = finalTrace.fetch[0];
  const abortElapsedMs = fetch.abortedAtPerf !== null ? round(fetch.abortedAtPerf - fetch.startedAtPerf) : null;
  const rejectElapsedMs = fetch.rejectedAtPerf !== null ? round(fetch.rejectedAtPerf - fetch.startedAtPerf) : null;
  const emptyMutation = [...finalTrace.mutations].reverse().find(m => m.empty && !m.loading) ?? null;
  const emptyAppearedElapsedMs = emptyMutation ? round(emptyMutation.t - fetch.startedAtPerf) : null;
  const emptyAfterAbortMs = emptyMutation && fetch.abortedAtPerf !== null ? round(emptyMutation.t - fetch.abortedAtPerf) : null;
  const loadingMutation = finalTrace.mutations.find(m => m.loading && !m.empty) ?? null;
  await context.close();

  return {
    page: "application-start-closure", scenario: "status-hang-timeout", phase: "after", sha: SHA, viewport: view, dpr: 2, syntheticEmail: EMAIL,
    availabilityRequests, requests, failedResponses, consoleErrors, pageErrors,
    screenshots: { loading: `shots/application-start/${duringShot}`, final: `shots/application-start/${finalShot}` },
    elapsed: {
      fetchStartedAtPerf: fetch.startedAtPerf, abortedAtPerf: fetch.abortedAtPerf, rejectedAtPerf: fetch.rejectedAtPerf,
      abortElapsedMs, rejectElapsedMs, emptyAppearedElapsedMs, emptyAfterAbortMs,
      duringHangElapsedMs: round(duringElapsedMs), routeStartWallDeltaMs: routeTiming.availabilityRouteStartWall !== null ? fetch.startedAtWall - routeTiming.availabilityRouteStartWall : null,
      loadingMutationElapsedMs: loadingMutation ? round(loadingMutation.t - fetch.startedAtPerf) : null,
      emptyObservedAfterWaitWall: emptyObservedWall,
    },
    trace: { fetch, mutations: finalTrace.mutations },
    duringHang: {
      text: duringHang.text, role: duringHang.role, fields: duringHang.fields, document: duringHang.document,
      textTargets: duringHang.textTargets, supports: duringHang.supports,
    },
    final: finalDom,
    finalScreenshot: `shots/application-start/${finalShot}`,
  };
}

const FIELD_VALUES = {
  firstName: "สมชาย",
  lastName: "ทดสอบระบบ",
  nickname: "ชาย",
  maritalStatus: "single",
  gender: "male",
  phone: "0812345678",
  lineId: "synthetic152",
  occupationOption: "นักศึกษา",
  foodAllergies: "แพ้ถั่วและนม",
  addressLine: "123/45 ถนนทดสอบ แขวงทดลอง เขตทดลอง",
};

async function runField500(browser, view) {
  const context = await browser.newContext({ viewport: { width: view.w, height: view.h }, deviceScaleFactor: 2, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", colorScheme: "light" });
  const page = await context.newPage();
  const consoleErrors = []; const pageErrors = []; const requests = []; const failedResponses = [];
  const state = { availabilityRequests: 0, profilePosts: 0, rolePosts: 0, profilePostPayloads: [], rolePostPayloads: [] };
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("response", (response) => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`); });
  await page.route("https://api.thaiyc.com/**", async (route) => {
    const url = new URL(route.request().url()); const method = route.request().method();
    requests.push(`${method} ${url.pathname}`);
    if (url.pathname === "/v1/auth/refresh") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tokens) });
    if (url.pathname === "/v1/auth/logout") return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.pathname === "/v1/registration/profile" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profileRecord()) });
    if (url.pathname === "/v1/registration/profile" && method === "POST") {
      state.profilePosts++;
      try { state.profilePostPayloads.push(JSON.parse(route.request().postData() || "{}")); } catch { state.profilePostPayloads.push({ raw: route.request().postData() }); }
      return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "Something went wrong." }) });
    }
    if (url.pathname === "/v1/registration/status") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(draftStatus) });
    if (url.pathname === "/v1/registration/availability") {
      state.availabilityRequests++;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "closed" }) });
    }
    if (url.pathname === "/v1/registration/yl-access" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(roleAccess) });
    if (url.pathname === "/v1/registration/role" && method === "POST") {
      state.rolePosts++;
      try { state.rolePostPayloads.push(JSON.parse(route.request().postData() || "{}")); } catch { state.rolePostPayloads.push({ raw: route.request().postData() }); }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...roleAccess, role: "member", version: 1, selected: true }) });
    }
    if (url.pathname === "/v1/reference/work-dept") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [{ id: 7, name: FIELD_VALUES.occupationOption }] }) });
    if (url.pathname.startsWith("/v1/reference/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    if (url.pathname === "/v1/registration/documents" && method === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], candidates: [], status: "Draft", applicationVersion: 1, admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 } }) });
    if (url.pathname === "/v1/workshops") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ rounds: [] }) });
    if (url.pathname === "/v1/registration/reservations") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ version: 1, status: "Draft", seats: [] }) });
    return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "unrouted synthetic endpoint" }) });
  });

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.body.innerText.includes("มารู้จักกันอีกนิดนะ"), null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('[data-role-card][data-role-state="D1"]', { timeout: 20000 });
  await page.waitForFunction(() => {
    const input = document.getElementById("workDeptId");
    return !!input && !input.disabled;
  }, null, { timeout: 15000 });

  await page.fill("#firstName", FIELD_VALUES.firstName);
  await page.fill("#lastName", FIELD_VALUES.lastName);
  await page.fill("#nickname", FIELD_VALUES.nickname);
  await page.selectOption("#maritalStatus", FIELD_VALUES.maritalStatus);
  await page.selectOption("#gender", FIELD_VALUES.gender);
  await page.fill("#phone", FIELD_VALUES.phone);
  await page.fill("#lineId", FIELD_VALUES.lineId);
  await page.click("#workDeptId");
  await page.getByRole("option", { name: FIELD_VALUES.occupationOption }).click();
  await page.fill("#foodAllergies", FIELD_VALUES.foodAllergies);
  await page.fill("#addressLine", FIELD_VALUES.addressLine);
  await page.locator('input[name="applicant-role"][value="member"]').check({ force: true });
  await page.waitForSelector('[data-role-card][data-role-state="D2"]', { timeout: 10000 });
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);

  const before = await page.evaluate(collectScript);
  const beforeFullShot = `thyc152-appstart-after-form-500-before-full-${view.w}x${view.h}.png`;
  const beforeShot = `thyc152-appstart-after-form-500-before-${view.w}x${view.h}.png`;
  await page.screenshot({ path: path.join(SHOTS, beforeShot), fullPage: false, animations: "disabled", caret: "hide" });
  await page.screenshot({ path: path.join(SHOTS, beforeFullShot), fullPage: true, animations: "disabled", caret: "hide" });

  await page.getByRole("button", { name: "บันทึกร่าง" }).click();
  await page.waitForFunction(() => Array.from(document.querySelectorAll('[role="alert"]')).some(el => (el.textContent || "").includes("บันทึกไม่สำเร็จ")), null, { timeout: 15000 });
  await page.waitForTimeout(350);
  const after = await page.evaluate(collectScript);
  await page.evaluate(() => {
    const alert = Array.from(document.querySelectorAll('[role="alert"]')).find(el => (el.textContent || "").includes("บันทึกไม่สำเร็จ"));
    alert?.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await page.waitForTimeout(150);
  const afterShot = `thyc152-appstart-after-form-500-after-${view.w}x${view.h}.png`;
  const afterFullShot = `thyc152-appstart-after-form-500-after-full-${view.w}x${view.h}.png`;
  await page.screenshot({ path: path.join(SHOTS, afterShot), fullPage: false, animations: "disabled", caret: "hide" });
  await page.screenshot({ path: path.join(SHOTS, afterFullShot), fullPage: true, animations: "disabled", caret: "hide" });

  const fieldIds = Object.keys(before.fields);
  const comparison = Object.fromEntries(fieldIds.map(id => [id, { before: before.fields[id], after: after.fields[id], equal: before.fields[id] === after.fields[id] }]));
  const allFieldsEqual = fieldIds.every(id => comparison[id].equal);
  const rolePreserved = before.role.selectedRadio === "member" && after.role.saved && after.role.savedText.includes("สมาชิกทั่วไป");
  await context.close();

  return {
    page: "application-start-closure", scenario: "form-500-preserve-fields", phase: "after", sha: SHA, viewport: view, dpr: 2, syntheticEmail: EMAIL,
    availabilityRequests: state.availabilityRequests, profilePosts: state.profilePosts, rolePosts: state.rolePosts,
    requests, failedResponses, consoleErrors, pageErrors,
    submittedProfilePayloads: state.profilePostPayloads, submittedRolePayloads: state.rolePostPayloads,
    screenshots: {
      beforeViewport: `shots/application-start/${beforeShot}`, beforeFullPage: `shots/application-start/${beforeFullShot}`,
      afterViewport: `shots/application-start/${afterShot}`, afterFullPage: `shots/application-start/${afterFullShot}`,
    },
    before, after, comparison, allFieldsEqual, rolePreserved,
    fieldValuesFilled: FIELD_VALUES,
  };
}

function round(n) { return Math.round(n * 100) / 100; }

const browser = await chromium.launch();
const results = [];
try {
  for (const view of VIEWS) {
    const hang = await runStatusHang(browser, view);
    results.push(hang);
    console.log(`status-hang-timeout ${view.w}x${view.h} abortMs=${hang.elapsed.abortElapsedMs} emptyMs=${hang.elapsed.emptyAppearedElapsedMs} duringLoading=${hang.duringHang.text.loadingVisible} finalEmpty=${hang.final.text.emptyCardPresent} finalFull=${hang.final.text.fullCardPresent} back=${hang.final.text.backLinkVisible} faq=${hang.final.text.faqLinkVisible} signout=${hang.final.text.signOutVisibleCount} availReq=${hang.availabilityRequests}`);
    const field = await runField500(browser, view);
    results.push(field);
    console.log(`form-500-preserve-fields ${view.w}x${view.h} posts=${field.rolePosts}/${field.profilePosts} allEqual=${field.allFieldsEqual} role=${field.rolePreserved} editor=${field.after.text.editorHeadingPresent} full=${field.after.text.fullCardPresent} alert=${JSON.stringify(field.after.text.errorAlertText)} availReq=${field.availabilityRequests}`);
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(ROOT, "application-start-closure-metrics.json"), JSON.stringify({ generatedAt: new Date().toISOString(), captures: results }, null, 2) + "\n");
console.log("application-start closure capture done", results.length);
