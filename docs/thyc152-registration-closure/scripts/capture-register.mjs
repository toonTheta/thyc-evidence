import fs from "node:fs";
import path from "node:path";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc152-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence";
const SHOTS = path.join(ROOT, "shots/register");
fs.mkdirSync(SHOTS, { recursive: true });

const PHASES = {
  before: {
    base: "http://127.0.0.1:4491",
    sha: "c0e684e2e9d78cd68e5e6fdf1bb98702b36e075d",
    label: "Before",
  },
  after: {
    base: "http://127.0.0.1:4492",
    sha: "c2c663154a2cb11408dae466de00833c0f030362",
    label: "After",
  },
};
const VIEWS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];
const STATES = ["normal", "loading", "full", "error", "full-verify"];

const TURNSTILE_SCRIPT = `window.turnstile={render:function(el,o){window.__turnstileCb=o.callback;setTimeout(function(){o.callback('synthetic-turnstile-token')},40);return 'synthetic-widget';},remove:function(){},reset:function(){}};`;

const challenge = () => ({
  challengeId: "synthetic-challenge-152",
  expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  resendAvailableAt: new Date(Date.now() + 60 * 1000).toISOString(),
});

const collectScript = (state) => {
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
  const scope = document.querySelector('[class*="page_"]') || document.body;
  const textTargets = [];
  const seen = new Set();
  const addText = (id, label, el) => {
    if (!el || !visible(el) || seen.has(el)) return;
    seen.add(el);
    const cs = getComputedStyle(el);
    textTargets.push({
      id, label, text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120),
      rect: rectOf(el), computedColor: cs.color, computedBackground: cs.backgroundColor,
      computedFontSize: cs.fontSize, computedFontWeight: cs.fontWeight,
    });
  };
  const firstVisible = (selector) => Array.from(scope.querySelectorAll(selector)).find(visible) || null;
  addText("card-eyebrow", "Card eyebrow", firstVisible('[class*="cardEyebrow"] span'));
  addText("card-title", "Card title", firstVisible('[class*="cardTitle"]'));
  addText("card-description", "Card description", firstVisible('[class*="cardDescription"]'));
  addText("full-guide-title", "Full guide title", firstVisible('[class*="fullGuide"] strong'));
  addText("full-guide-body", "Full guide body", firstVisible('[class*="fullGuide"] p'));
  addText("full-note", "Full OTP note", firstVisible('[class*="securityNote"] span'));
  const alert = Array.from(scope.querySelectorAll('[role="alert"]')).find((el) => el.textContent.trim().length > 0 && visible(el));
  addText("error-alert", "Error alert", alert);
  const buttons = Array.from(scope.querySelectorAll("button")).filter(visible);
  const primary = buttons.find((b) => b.type === "submit" || /fullAction/.test(b.className)) || buttons[0];
  if (primary) {
    const label = Array.from(primary.querySelectorAll("span")).find((s) => s.textContent.trim().length > 0) || primary;
    addText("primary-label", "Primary button label", label);
  }
  const supports = Array.from(scope.querySelectorAll("a, button, input")).filter(visible).map((el) => {
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(), id: el.id || null, text: (el.textContent || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 80),
      href: el.getAttribute("href"), rect: rectOf(el),
      backgroundColor: cs.backgroundColor, color: cs.color,
      borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth,
      opacity: cs.opacity, dataLoading: el.getAttribute("data-loading"), disabled: !!el.disabled,
      labelText: el.tagName === "BUTTON" ? (Array.from(el.querySelectorAll("span")).find((s) => s.textContent.trim())?.textContent.trim() || "") : "",
    };
  });
  const emailInput = document.getElementById("email");
  const heading = firstVisible('[data-testid="registration-full-card"] h2, [data-testid="registration-full-verify-card"] h2');
  const fullCard = document.querySelector('[data-testid="registration-full-card"]');
  const verifyCard = document.querySelector('[data-testid="registration-full-verify-card"]');
  const visibleText = document.body.innerText.replace(/\s+/g, " ").trim();
  return {
    url: location.href,
    state: state,
    viewport: { w: innerWidth, h: innerHeight },
    scroll: { x: scrollX, y: scrollY },
    document: {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    },
    fonts: {
      status: document.fonts.status,
      body: getComputedStyle(document.body).fontFamily,
      thaiIBM: document.fonts.check('600 16px "IBM Plex Sans Thai"'),
      thaiGlyph: document.fonts.check('700 16px "IBM Plex Sans Thai"', "ผู้สมัครเต็มแล้ว"),
    },
    textTargets,
    text: {
      visibleText,
      fullCard: !!fullCard,
      fullVerifyCard: !!verifyCard,
      fullHeadlinePresent: visibleText.includes("ผู้สมัครเต็มแล้ว"),
      otpNotePresent: visibleText.includes("ยังไม่มีการส่งรหัส OTP ไปยังอีเมลนี้"),
      capacityNumberPresent: /\b700\b/.test(visibleText),
      errorAlertText: alert ? alert.textContent.trim() : "",
    },
    focus: {
      tag: document.activeElement ? document.activeElement.tagName : null,
      id: document.activeElement ? document.activeElement.id : null,
      text: document.activeElement ? (document.activeElement.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80) : null,
      describedBy: heading ? heading.getAttribute("aria-describedby") : null,
      headingId: heading ? heading.id : null,
      headingTabIndex: heading ? heading.getAttribute("tabindex") : null,
    },
    email: emailInput ? { value: emailInput.value, disabled: emailInput.disabled } : null,
    supports,
  };
};

async function runScenario(browser, phaseKey, view, state) {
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
  let releaseLoading = null;
  await page.route("https://challenges.cloudflare.com/**", (route) => route.fulfill({
    status: 200, contentType: "application/javascript", body: TURNSTILE_SCRIPT,
  }));
  await page.route("https://api.thaiyc.com/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    requests.push(`${method} ${url.pathname}`);
    if (url.pathname === "/v1/auth/refresh") {
      return route.fulfill({
        status: 401, contentType: "application/json",
        body: JSON.stringify({ code: "unauthenticated", message: "ยังไม่ได้เข้าสู่ระบบ" }),
      });
    }
    if (url.pathname === "/v1/auth/otp/request") {
      if (state === "loading") {
        return new Promise((resolve) => {
          releaseLoading = () => resolve(route.fulfill({
            status: 500, contentType: "application/json",
            body: JSON.stringify({ code: "internal_error", message: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง" }),
          }).catch(() => {}));
        });
      }
      if (state === "full") {
        return route.fulfill({
          status: 409, contentType: "application/json",
          body: JSON.stringify({ code: "registration_full", message: "ผู้สมัครเต็มแล้ว" }),
        });
      }
      if (state === "error") {
        return route.fulfill({
          status: 429, contentType: "application/json",
          body: JSON.stringify({ code: "rate_limited", message: "มีการร้องขอมากเกินไป กรุณาลองใหม่ภายหลัง", retryAt: new Date(Date.now() + 60000).toISOString() }),
        });
      }
      if (state === "full-verify") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(challenge()) });
      }
      return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "unexpected synthetic state" }) });
    }
    if (url.pathname === "/v1/auth/otp/verify") {
      if (state === "full-verify") {
        return route.fulfill({
          status: 409, contentType: "application/json",
          body: JSON.stringify({ code: "registration_full", message: "ผู้สมัครเต็มแล้ว" }),
        });
      }
      return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "unexpected synthetic verify" }) });
    }
    return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "unrouted synthetic endpoint" }) });
  });

  await page.goto(`${phase.base}/`, { waitUntil: "domcontentloaded" });
  const email = page.getByRole("textbox", { name: "อีเมลของเธอ" });
  await email.waitFor({ timeout: 30000 });
  await page.waitForFunction(() => {
    const b = document.querySelector('button[type="submit"]');
    return b && !b.disabled;
  }, null, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);

  let syntheticEmail = "";
  if (state === "normal") {
    // Capture untouched normal screen.
  } else if (state === "loading") {
    syntheticEmail = "synthetic.loading152@example.test";
    await email.fill(syntheticEmail);
    await page.locator('button[type="submit"]').click();
    await page.waitForSelector('button[data-loading][type="submit"]', { timeout: 5000 });
    await page.waitForTimeout(150);
  } else if (state === "full") {
    syntheticEmail = "synthetic.new152@example.test";
    await email.fill(syntheticEmail);
    await page.locator('button[type="submit"]').click();
    await page.waitForFunction(() => {
      const card = document.querySelector('[data-testid="registration-full-card"]');
      const alert = Array.from(document.querySelectorAll('[role="alert"]')).some((el) => el.textContent.trim());
      return !!card || alert;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(350);
  } else if (state === "error") {
    syntheticEmail = "synthetic.error152@example.test";
    await email.fill(syntheticEmail);
    await page.locator('button[type="submit"]').click();
    await page.waitForFunction(() => {
      const alert = Array.from(document.querySelectorAll('[role="alert"]')).some((el) => el.textContent.trim());
      const loading = document.querySelector('button[data-loading]');
      return alert && !loading;
    }, null, { timeout: 10000 });
    await page.waitForTimeout(250);
  } else if (state === "full-verify") {
    syntheticEmail = "synthetic.verify152@example.test";
    await email.fill(syntheticEmail);
    await page.locator('button[type="submit"]').click();
    await page.locator("#otp").waitFor({ timeout: 10000 });
    await page.locator("#otp").fill("123456");
    await page.waitForFunction(() => {
      const b = Array.from(document.querySelectorAll("button")).find((el) => /ยืนยันและเข้าสู่ระบบ/.test(el.textContent || ""));
      return b && !b.disabled;
    }, null, { timeout: 5000 });
    await page.mouse.move(0, 0);
    await page.getByRole("button", { name: "ยืนยันและเข้าสู่ระบบ" }).click({ force: true });
    await page.waitForFunction(() => {
      const card = document.querySelector('[data-testid="registration-full-verify-card"]');
      const alert = Array.from(document.querySelectorAll('[role="alert"]')).some((el) => el.textContent.trim());
      return !!card || alert;
    }, null, { timeout: 10000 });
    await page.waitForFunction(() => !document.querySelector('[data-sonner-toast]'), null, { timeout: 7000 }).catch(() => {});
    await page.waitForTimeout(350);
  }

  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  const file = `thyc152-reg-${phaseKey}-${state}-${view.w}x${view.h}.png`;
  const metrics = await page.evaluate(collectScript, state);
  const requestsAtCapture = [...requests];
  await page.screenshot({ path: path.join(SHOTS, file), fullPage: true, animations: "disabled", caret: "hide" });

  const interaction = {};
  if (phaseKey === "after" && (state === "full" || state === "full-verify")) {
    interaction.headingFocused = await page.evaluate(() => {
      const el = document.activeElement;
      return !!el && el.tagName === "H2" && el.getAttribute("tabindex") === "-1" && (el.textContent || "").includes("ผู้สมัครเต็มแล้ว");
    });
    const beforeCtaRequests = requests.length;
    await page.getByRole("button", { name: "ใช้อีเมลอื่น" }).click({ force: true });
    await page.waitForTimeout(250);
    interaction.cta = await page.evaluate(() => {
      const input = document.getElementById("email");
      return {
        emailVisible: !!input,
        value: input ? input.value : null,
        focused: document.activeElement === input,
        fullGone: !document.querySelector('[data-testid="registration-full-card"], [data-testid="registration-full-verify-card"]'),
        visibleError: Array.from(document.querySelectorAll('[role="alert"]')).some((el) => el.textContent.trim().length > 0 && el.offsetParent !== null),
      };
    });
    interaction.ctaRequestsDelta = requests.length - beforeCtaRequests;
    if (interaction.cta.emailVisible) {
      await page.keyboard.type("x");
      interaction.cta.afterTypingX = await page.locator("#email").inputValue();
      interaction.cta.fullValueSelected = interaction.cta.afterTypingX === "x";
    }
  }
  if (state === "loading" && releaseLoading) {
    releaseLoading();
    await page.waitForTimeout(250);
  }
  if (state === "normal" || state === "error") {
    interaction.typedEmailRetained = await page.locator("#email").inputValue();
  }

  await context.close();
  return {
    page: "register",
    scenario: state,
    phase: phaseKey,
    sha: phase.sha,
    viewport: view,
    dpr: 2,
    screenshot: `shots/register/${file}`,
    syntheticEmail,
    requests: requestsAtCapture,
    consoleErrors,
    metrics,
    interaction,
  };
}

const browser = await chromium.launch();
const results = [];
try {
  for (const phaseKey of ["before", "after"]) {
    for (const view of VIEWS) {
      for (const state of STATES) {
        const run = await runScenario(browser, phaseKey, view, state);
        results.push(run);
        console.log(`register ${phaseKey} ${state} ${view.w}x${view.h} errors=${run.consoleErrors.length} full=${run.metrics.text.fullCard} verify=${run.metrics.text.fullVerifyCard} alert=${JSON.stringify(run.metrics.text.errorAlertText)}`);
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(ROOT, "register-metrics.json"), JSON.stringify({ generatedAt: new Date().toISOString(), captures: results }, null, 2) + "\n");
console.log("register capture done", results.length);
