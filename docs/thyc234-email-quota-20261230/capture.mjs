import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = process.env.PLAYWRIGHT_MODULE
  || "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thycquota-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";
const { chromium } = await import(PW);

const API = process.env.SYNTHETIC_API || "http://127.0.0.1:18780";
const BASES = { before: "http://127.0.0.1:4481", after: "http://127.0.0.1:4482" };
const SHAS = {
  before: "e49e37d8",
  after: process.env.AFTER_SHA || "THYC-234-web-branch",
};
const OWNER_COPY = "เนื่องจากมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่พรุ่งนี้";
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const modes = {
  "email-unavailable": { status: 503, body: { code: "email_unavailable", message: "We could not send the email. Please try again later." } },
  "rate-limited": { status: 429, body: { code: "rate_limited", message: "Too many requests. Please try again later." } },
  quota: { status: 429, body: { code: "email_quota_exhausted", message: OWNER_COPY, retryAt: "2026-12-31T00:05:00Z" }, retryAt: true },
  success: { status: 202 },
};

async function control(body) {
  const r = await fetch(`${API}/__control`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}
async function apiState() { return (await fetch(`${API}/__state`)).json(); }

const measure = () => {
  const alert = document.querySelector('[role="alert"]');
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(2), top: +r.top.toFixed(2), width: +r.width.toFixed(2), height: +r.height.toFixed(2) }; };
  const parseColor = value => { const m = (value || "").match(/rgba?\(([^)]+)\)/); if (!m) return null; const parts = m[1].split(",").map(x => parseFloat(x)); return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  let bgEl = alert, bg = null;
  for (let i = 0; bgEl && i < 6; i++, bgEl = bgEl.parentElement) { const c = parseColor(getComputedStyle(bgEl).backgroundColor); if (c && c.a > 0) { bg = c; break; } }
  const fg = alert ? parseColor(getComputedStyle(alert).color) : null;
  let contrast = null;
  if (fg && bg) { const l1 = lum(fg), l2 = lum(bg); contrast = +(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2)); }
  const buttons = Array.from(document.querySelectorAll("button")).map(b => ({ text: (b.textContent || "").replace(/\s+/g, " ").trim(), disabled: b.disabled }));
  return {
    url: location.href,
    pathname: location.pathname,
    alertText: (alert?.innerText || "").replace(/\s+/g, " ").trim(),
    alertRect: rect(alert),
    alertContrast: contrast,
    emailValue: document.querySelector('input[type="email"]')?.value ?? null,
    otpTitlePresent: (document.body.innerText || "").includes("กรอกรหัส OTP"),
    buttons,
    overflowX: document.documentElement.scrollWidth > innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    bodyExcerpt: (document.body.innerText || "").replace(/\s+/g, " ").trim().slice(0, 900),
  };
};

const results = [];
const browser = await chromium.launch();
try {
  for (const phase of ["before", "after"]) {
    const scenario = phase === "before"
      ? [{ slug: "email-unavailable", mode: "email-unavailable" }, { slug: "rate-limited", mode: "rate-limited" }]
      : [{ slug: "quota", mode: "quota" }];
    for (const { slug, mode } of scenario) {
      for (const { w, h } of viewports) {
        await control({ reset: true, mode: modes[mode] });
        const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", locale: "th-TH" });
        const page = await context.newPage();
        const consoleErrors = [], pageErrors = [], requests = [];
        page.on("console", msg => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
        page.on("pageerror", err => pageErrors.push(String(err)));
        page.on("request", req => { if (req.url().includes("/v1/")) requests.push({ method: req.method(), url: req.url() }); });
        await page.route("https://challenges.cloudflare.com/**", route => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
        await page.addInitScript(() => {
          window.turnstile = {
            render(el, opts) { setTimeout(() => opts.callback && opts.callback("synthetic-turnstile-token-234"), 0); return "synthetic-widget-234"; },
            remove() {}, reset() {},
          };
        });
        const file = `thyc234-${phase}-login-${slug}-${w}x${h}.png`;
        let error = null, measured = null, retryMeasure = null;
        try {
          await page.goto(`${BASES[phase]}/`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector('input[type="email"]', { timeout: 30000 });
          await page.fill('input[type="email"]', "synthetic.applicant234@example.test");
          const submit = page.getByRole("button", { name: "รับ OTP ทางอีเมล" });
          await page.waitForFunction(() => { const b = Array.from(document.querySelectorAll("button")).find(x => (x.textContent || "").includes("รับ OTP ทางอีเมล")); return b && !b.disabled; }, null, { timeout: 15000 });
          await submit.click();
          await page.waitForSelector('[role="alert"]', { timeout: 15000 });
          await page.waitForTimeout(500);
          await page.locator("[data-testid=\"email-card\"] [role=\"alert\"]").evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
          await page.waitForTimeout(250);
          measured = await page.evaluate(measure);
          await page.screenshot({ path: path.join(HERE, "shots", file) });
          if (phase === "after" && slug === "quota") {
            // Verify retry works without a page refresh: next request succeeds and advances to OTP.
            await control({ mode: modes.success });
            const emailAfter = await page.inputValue('input[type="email"]');
            await page.waitForFunction(() => { const b = Array.from(document.querySelectorAll("button")).find(x => (x.textContent || "").includes("รับ OTP ทางอีเมล")); return b && !b.disabled; }, null, { timeout: 15000 });
            await page.getByRole("button", { name: "รับ OTP ทางอีเมล" }).click();
            await page.waitForFunction(() => (document.body.innerText || "").includes("กรอกรหัส OTP"), null, { timeout: 15000 });
            await page.waitForTimeout(300);
            retryMeasure = await page.evaluate(measure);
            retryMeasure.emailBeforeRetry = emailAfter;
            await page.screenshot({ path: path.join(HERE, "shots", `thyc234-after-login-quota-retry-otp-${w}x${h}.png`) });
          }
        } catch (err) {
          error = String(err);
          await page.screenshot({ path: path.join(HERE, "shots", `thyc234-${phase}-login-${slug}-${w}x${h}-error.png`) }).catch(() => {});
        }
        const state = await apiState();
        const expect = phase === "after" ? OWNER_COPY : mode === "rate-limited" ? "มีการร้องขอมากเกินไป กรุณาลองใหม่ภายหลัง" : "ไม่สามารถส่งอีเมลได้ กรุณาลองใหม่ภายหลัง";
        results.push({
          card: "THYC-234", phase, scenario: slug, tested_sha: SHAS[phase], viewport: { w, h }, file,
          expected_alert: expect,
          alert_matches_expected: measured?.alertText === expect,
          owner_copy_visible: (measured?.alertText || "").includes(OWNER_COPY),
          error,
          metrics: measured,
          retry: retryMeasure,
          stub_mode: modes[mode],
          requests: state.requests.map(r => ({ method: r.method, path: r.path, status: r.status })),
          browser_requests: requests,
          consoleErrors, pageErrors,
        });
        console.log(`${phase} ${slug} ${w}x${h} | alert="${measured?.alertText}" | match=${measured?.alertText === expect} | email="${measured?.emailValue}" | overflowX=${measured?.overflowX} | console=${consoleErrors.length} page=${pageErrors.length}${retryMeasure ? ' | retry→OTP=' + retryMeasure.otpTitlePresent : ''}${error ? ' | ERROR ' + error : ''}`);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(HERE, "measurements.json"), JSON.stringify({ manifest: { generated_at: new Date().toISOString(), before_sha: SHAS.before, after_sha: SHAS.after, api_stub: API, owner_copy: OWNER_COPY, runs: results.length }, results }, null, 2));
console.log("done", results.length, "runs");
