import fs from "node:fs";
import path from "node:path";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc152-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence";
const SHOTS = path.join(ROOT, "shots/public");
fs.mkdirSync(SHOTS, { recursive: true });

const PHASES = {
  before: {
    sha: "09d768c3207303a113e0b87e9ed0c812400b30ee",
    main: "http://127.0.0.1:4513",
    p2: "http://127.0.0.1:4514",
    label: "Before",
  },
  after: {
    sha: "395c6dea0ac1b566ba6a269ca74f1df3022e73e6",
    main: "http://127.0.0.1:4511",
    p2: "http://127.0.0.1:4512",
    label: "After",
  },
};
const VIEWS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];
const CASES = [
  { pageId: "P1", urlKind: "main", path: "/", state: "closed", fullPage: false, title: "P1 home" },
  { pageId: "P1", urlKind: "main", path: "/", state: "fallback", fullPage: false, title: "P1 home fallback" },
  { pageId: "P2", urlKind: "p2", path: "/", state: "closed", fullPage: true, title: "P2 public information" },
  { pageId: "P2", urlKind: "p2", path: "/", state: "fallback", fullPage: true, title: "P2 public information fallback" },
  { pageId: "P2", variant: "section", urlKind: "p2", path: "/", state: "closed", fullPage: false, title: "P2 registration section" },
  { pageId: "P2", variant: "section", urlKind: "p2", path: "/", state: "fallback", fullPage: false, title: "P2 registration section fallback" },
  { pageId: "P3", urlKind: "main", path: "/register/", state: "closed", fullPage: false, title: "P3 register status" },
  { pageId: "P3", urlKind: "main", path: "/register/", state: "fallback", fullPage: false, title: "P3 register status fallback" },
];

const collectScript = ({ pageId, expectedState, viewportH, fullPage }) => {
  const round = (n) => Math.round(n * 1000) / 1000;
  const rectOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: round(r.x), y: round(r.y), top: round(r.top), left: round(r.left), width: round(r.width), height: round(r.height), right: round(r.right), bottom: round(r.bottom) };
  };
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0;
  };
  const visibleText = document.body.innerText.replace(/[ \t]+/g, " ").replace(/\n+/g, "\n").trim();
  const targets = [];
  const seen = new Set();
  const add = (id, label, el) => {
    if (!el || !visible(el) || seen.has(el)) return;
    const r = el.getBoundingClientRect();
    if (!fullPage && (r.bottom <= 0 || r.top >= innerHeight)) return;
    seen.add(el);
    const cs = getComputedStyle(el);
    targets.push({
      id, label, text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160),
      rect: rectOf(el), computedColor: cs.color, computedBackground: cs.backgroundColor,
      computedFontSize: cs.fontSize, computedFontWeight: cs.fontWeight,
    });
  };
  const addAll = (prefix, label, selector, limit = 8) => {
    Array.from(document.querySelectorAll(selector)).filter(visible).slice(0, limit).forEach((el, index) => add(`${prefix}-${index + 1}`, label, el));
  };
  let surface = "";
  if (pageId === "P1") {
    surface = ".launch-state:not([hidden])";
    add("p1-status", "P1 status line", document.querySelector(`${surface} .launch-status`));
    add("p1-pill", "P1 full/fallback pill", document.querySelector(`${surface} .launch-full`));
    add("p1-cta", "P1 CTA รู้จักค่าย YC", document.querySelector(`${surface} .launch-cta`));
    add("p1-member", "P1 existing member login link", document.querySelector(`${surface} .launch-member`));
    add("p1-note", "P1 note", document.querySelector(`${surface} .launch-note`));
  } else if (pageId === "P2") {
    surface = `#register [data-registration-state-panel="${expectedState === "closed" ? "closed" : "unknown"}"]:not([hidden])`;
    add("p2-hero-pill", "P2 hero pill", document.querySelector(".hero-full:not([hidden])"));
    add("p2-heading", "P2 section heading", document.querySelector(`${surface} .registration-heading`));
    addAll("p2-section-note", "P2 section note", `${surface} .section-note`, 3);
    addAll("p2-h3", "P2 subheading", `${surface} h3`, 3);
    addAll("p2-body", "P2 body", `${surface} .registration-grid p`, 4);
    add("p2-box-title", "P2 closed box title", document.querySelector(`${surface} .registration-box b`));
    add("p2-box-body", "P2 closed box body", document.querySelector(`${surface} .registration-box span`));
    add("p2-cta", "P2 member login button", document.querySelector(`${surface} .registration-action`));
    add("p2-help", "P2 FAQ link", document.querySelector(`${surface} .registration-help`));
  } else {
    surface = ".coming-content:not([hidden])";
    add("p3-status", "P3 status line", document.querySelector(`${surface} .coming-status`));
    add("p3-heading", "P3 heading", document.querySelector(`${surface} h1`));
    add("p3-description", "P3 description", document.querySelector(`${surface} .coming-description`));
    add("p3-note", "P3 note", document.querySelector(`${surface} .coming-note`));
    add("p3-cta", "P3 primary CTA", document.querySelector(`${surface} .coming-action`));
    add("p3-info-link", "P3 รู้จักค่าย YC link", document.querySelector(`${surface} .coming-information-link`));
  }
  let supportSelector;
  if (pageId === "P1") {
    supportSelector = ".launch-state:not([hidden]) a, .launch-state:not([hidden]) button";
    if (!document.querySelector(".launch-state:not([hidden])")) supportSelector = ".launch-hero a, .launch-hero button";
  } else if (pageId === "P2") {
    const panel = document.querySelector('#register [data-registration-state-panel]:not([hidden])');
    supportSelector = panel
      ? '#register [data-registration-state-panel]:not([hidden]) a, #register [data-registration-state-panel]:not([hidden]) button'
      : "#register a, #register button";
  } else {
    supportSelector = ".coming-content:not([hidden]) a, .coming-content:not([hidden]) button";
    if (!document.querySelector(".coming-content:not([hidden])")) supportSelector = ".coming-content a, .coming-content button";
  }
  const supports = [];
  for (const el of document.querySelectorAll(supportSelector)) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    supports.push({
      tag: el.tagName.toLowerCase(),
      text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 100),
      href: el.getAttribute("href"), rect: rectOf(el),
      backgroundColor: cs.backgroundColor, color: cs.color,
      borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth,
      borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth,
    });
  }
  return {
    url: location.href,
    viewport: { w: innerWidth, h: innerHeight },
    htmlState: document.documentElement.dataset.registrationState || null,
    document: {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    },
    fonts: {
      status: document.fonts.status,
      thai: document.fonts.check('600 16px "YC27 Body"', "ผู้สมัครเต็มแล้ว"),
      heading: document.fonts.check('600 32px "YC27 Heading"', "ผู้สมัครเต็มแล้ว"),
    },
    text: {
      visibleText,
      capacityNumberPresent: /\b700\b/.test(visibleText),
      claimsFull: visibleText.includes("ผู้สมัครเต็มแล้ว"),
      claimsClosed: visibleText.includes("ปิดรับสมัครแล้ว"),
      hasApplyCta: Array.from(document.querySelectorAll("a, button")).some((el) => visible(el) && /ไปยังระบบสมัคร/.test(el.textContent || "")),
      memberLoginLink: Array.from(document.querySelectorAll("a")).some((el) => visible(el) && /สมาชิกเดิม/.test(el.textContent || "") && el.getAttribute("href") === "https://register.thaiyc.com/"),
      visiblePanel: (() => {
        if (pageId === "P1") return document.querySelector(".launch-state:not([hidden])")?.getAttribute("data-registration-state-panel") ?? "none";
        if (pageId === "P3") return document.querySelector(".coming-content:not([hidden])")?.getAttribute("data-registration-state-panel") ?? "none";
        return document.querySelector('#register [data-registration-state-panel]:not([hidden])')?.getAttribute("data-registration-state-panel") ?? "none";
      })(),
    },
    textTargets: targets,
    supports,
  };
};

async function runCase(browser, phaseKey, view, testCase) {
  const phase = PHASES[phaseKey];
  const context = await browser.newContext({
    viewport: { width: view.w, height: view.h },
    deviceScaleFactor: 2,
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const requests = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => consoleErrors.push(String(err)));
  await page.route("**/v1/registration/availability", (route) => {
    requests.push(`${route.request().method()} /v1/registration/availability`);
    if (testCase.state === "closed") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "closed" }) });
    }
    return route.fulfill({ status: 503, contentType: "text/plain", body: "synthetic unavailable" });
  });
  const base = testCase.urlKind === "p2" ? phase.p2 : phase.main;
  await page.goto(`${base}${testCase.path}`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready);
  if (phaseKey === "after") {
    const want = testCase.state === "closed" ? "closed" : "unknown";
    await page.waitForFunction((state) => document.documentElement.dataset.registrationState === state, want, { timeout: 10000 });
  }
  await page.waitForTimeout(350);
  if (testCase.variant === "section") {
    await page.evaluate(() => document.getElementById("register")?.scrollIntoView({ block: "start" }));
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await page.waitForTimeout(150);
  const suffix = testCase.variant === "section" ? "-section" : "";
  const file = `thyc152-pub-${phaseKey}-${testCase.pageId}-${testCase.state}${suffix}-${view.w}x${view.h}.png`;
  const metrics = await page.evaluate(collectScript, {
    pageId: testCase.pageId,
    expectedState: testCase.state,
    viewportH: view.h,
    fullPage: testCase.fullPage,
  });
  await page.screenshot({ path: path.join(SHOTS, file), fullPage: testCase.fullPage, animations: "disabled", caret: "hide" });
  await context.close();
  return {
    page: testCase.pageId,
    pageTitle: testCase.title,
    variant: testCase.variant || "full",
    requestedState: testCase.state,
    phase: phaseKey,
    sha: phase.sha,
    viewport: view,
    dpr: 2,
    fullPage: testCase.fullPage,
    screenshot: `shots/public/${file}`,
    requests,
    consoleErrors,
    metrics,
  };
}

const browser = await chromium.launch();
const results = [];
try {
  for (const phaseKey of ["before", "after"]) {
    for (const view of VIEWS) {
      for (const testCase of CASES) {
        const run = await runCase(browser, phaseKey, view, testCase);
        results.push(run);
        const m = run.metrics;
        console.log(`public ${phaseKey} ${testCase.pageId} ${testCase.variant || "full"} ${testCase.state} ${view.w}x${view.h} panel=${m.text.visiblePanel} state=${m.htmlState} full=${m.text.claimsFull} closed=${m.text.claimsClosed} 700=${m.text.capacityNumberPresent} apply=${m.text.hasApplyCta} member=${m.text.memberLoginLink} overflow=${m.document.horizontalOverflow} requests=${run.requests.length} errors=${run.consoleErrors.length}`);
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(ROOT, "public-metrics.json"), JSON.stringify({ generatedAt: new Date().toISOString(), captures: results }, null, 2) + "\n");
console.log("public capture done", results.length);
