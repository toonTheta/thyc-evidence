import pw from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc180-web/node_modules/.pnpm/playwright-core@1.65.1/node_modules/playwright-core/index.mjs";
import { writeFile, mkdir } from "node:fs/promises";

const { chromium } = pw;
const WEB = "http://127.0.0.1:3075";
const OUT = "/Users/siradanaisutin/OpenBot/Shared/THYC-180/web-evidence";
const report = {
  testedWeb: "4ca99e8a",
  testedApi: "e2dc6c3a",
  environment: "Next.js production build from registration-web branch fix/thyc-180-horizontal-stepper-web 4ca99e8a + registration-api synthetic fixture head e2dc6c3a + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only (Web-only card; API not changed)",
  checks: [], failures: [], screenshots: [],
};
const check = (name, ok, detail) => {
  const rec = { name, ok: !!ok, detail };
  report.checks.push(rec);
  if (!ok) { report.failures.push(rec); console.log("FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 700)); }
  return !!ok;
};
await mkdir(`${OUT}/shots`, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
await context.addCookies([{ name: "registration_refresh", value: "1840".repeat(16), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
const page = await context.newPage();
const pageErrors = [];
const profilePosts = [];
page.on("pageerror", error => pageErrors.push(String(error).slice(0, 240)));
page.on("response", response => { if (response.url().endsWith("/v1/registration/profile") && response.request().method() === "POST") profilePosts.push(response.status()); });
const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function shot(file, caption, targetPage = page) {
  await targetPage.waitForTimeout(300);
  await targetPage.screenshot({ path: `${OUT}/shots/${file}`, fullPage: false });
  const vp = targetPage.viewportSize();
  const finalCaption = /^0[1-8]-/.test(file)
    ? `Returning synthetic applicant with profile, Workshop and passed receipt already saved (so completed steps 2–3 show “บันทึกครบแล้ว”) — ${caption}`
    : caption;
  report.screenshots.push({ file, caption: finalCaption, viewport: `${vp.width}x${vp.height}`, testedWeb: report.testedWeb, testedApi: report.testedApi });
}
const stepNames = ["ข้อมูลทั่วไป", "เลือก Workshop", "ใบเสร็จสมัครค่าย"];
async function measureStepper(activeIndex) {
  return page.evaluate(({ stepNames, activeIndex }) => {
    const nav = document.querySelector("[data-step-sticky]");
    const nr = nav?.getBoundingClientRect();
    const buttons = nav ? [...nav.querySelectorAll("li button")] : [];
    const rects = buttons.map(button => button.getBoundingClientRect());
    const visibleHeading = [...document.querySelectorAll(".step-heading h2, .receipt-step-heading h1, .formIntro h2, h2, h1")]
      .map(el => ({ el, r: el.getBoundingClientRect() }))
      .find(({ el, r }) => r.width > 0 && r.height > 0 && el.id === (activeIndex === 2 ? "page-title" : "step-heading") || (r.width > 0 && r.height > 0 && el.matches(".step-heading h2")));
    return {
      navCount: document.querySelectorAll("[data-step-sticky]").length,
      asideCount: document.querySelectorAll("aside.steps-panel").length,
      verticalStepperCount: document.querySelectorAll(".registration-stepper").length,
      navRect: nr ? { x: nr.x, y: nr.y, w: nr.width, h: nr.height, bottom: nr.bottom } : null,
      headingTop: visibleHeading ? visibleHeading.r.top : null,
      labels: buttons.map(b => b.getAttribute("aria-label")),
      currents: nav ? [...nav.querySelectorAll('[aria-current="step"]')].map(n => n.getAttribute("aria-label")) : [],
      buttonRects: rects.map(r => ({ x: r.x, y: r.y, w: r.width, h: r.height })),
      bodyText: document.body.innerText,
      viewport: { w: window.innerWidth, h: window.innerHeight },
      overflowPx: document.documentElement.scrollWidth - window.innerWidth,
    };
  }, { stepNames, activeIndex });
}
function validateStepper(info, activeIndex, label) {
  const namesInOrder = info.labels.map(labelText => stepNames.findIndex(name => labelText.includes(name)));
  const ys = info.buttonRects.map(r => r.y);
  const xs = info.buttonRects.map(r => r.x);
  check(`${label}: single top horizontal stepper (no vertical sidebar)`, info.navCount === 1 && info.asideCount === 0 && info.verticalStepperCount === 0, { navCount: info.navCount, asideCount: info.asideCount, verticalStepperCount: info.verticalStepperCount });
  check(`${label}: order 1→2→3 horizontally, one current step`, JSON.stringify(namesInOrder) === "[0,1,2]" && info.buttonRects.length === 3 &&
    Math.max(...ys) - Math.min(...ys) <= 2 && xs[0] < xs[1] && xs[1] < xs[2] &&
    info.buttonRects.every(r => r.w > 0 && r.h >= 44) &&
    info.currents.length === 1 && info.currents[0].startsWith(`ขั้นตอนที่ ${activeIndex + 1} จาก 3`) &&
    info.navRect && info.navRect.w > 0 && info.navRect.h > 0 && info.navRect.x >= 0 && info.navRect.x + info.navRect.w <= info.viewport.w + 1,
    { labels: info.labels, currents: info.currents, buttonRects: info.buttonRects, navRect: info.navRect });
  check(`${label}: stepper sits above visible step heading`, info.headingTop !== null && info.navRect !== null && info.navRect.bottom <= info.headingTop + 1, { headingTop: info.headingTop, navBottom: info.navRect?.bottom });
  check(`${label}: no horizontal overflow`, info.overflowPx <= 0, { overflowPx: info.overflowPx });
}

await page.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: /^ขั้นตอนที่ 1 จาก 3: ข้อมูลทั่วไป/ }).waitFor({ timeout: 25000 });
await page.getByText("ข้อมูลทั่วไป").first().waitFor();
// ---------- Step 1 general info ----------
validateStepper(await measureStepper(0), 0, "step 1 1440");
await shot("01-applicant-step1-general-1440.png", "Applicant step 1 “ข้อมูลทั่วไป” — single horizontal top stepper 1 → 2 → 3 (current ข้อมูลทั่วไป, completed เลือก Workshop, completed ใบเสร็จสมัครค่าย; no left vertical sidebar) · 1440×900 · web 4ca99e8a / API e2dc6c3a · synthetic");
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(400);
validateStepper(await measureStepper(0), 0, "step 1 390");
await shot("02-applicant-step1-general-390.png", "Applicant step 1 “ข้อมูลทั่วไป” at mobile — top stepper stays horizontal 1 → 2 → 3 with 44px+ targets and no overflow · 390×844 · web 4ca99e8a / API e2dc6c3a · synthetic");

// ---------- Keyboard tab to step 2 and activate with Enter ----------
let keyboardFocused = false, focusOutline = null;
for (let i = 0; i < 30; i++) {
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => { const el = document.activeElement; return el ? { label: el.getAttribute("aria-label") ?? "", tag: el.tagName } : null; });
  if (focused?.label?.startsWith("ขั้นตอนที่ 2 จาก 3")) {
    keyboardFocused = true;
    focusOutline = await page.evaluate(() => { const el = document.activeElement; const cs = el ? getComputedStyle(el) : null; return cs ? { outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor } : null; });
    break;
  }
}
check("keyboard: Tab reaches step 2 button with visible focus ring", keyboardFocused && focusOutline && focusOutline.outlineStyle !== "none" && parseFloat(focusOutline.outlineWidth) >= 1, { keyboardFocused, focusOutline });
await page.keyboard.press("Enter");
await page.getByRole("heading", { level: 2, name: "เลือก Workshop" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(500);
validateStepper(await measureStepper(1), 1, "step 2 390");
check("navigation: keyboard Enter changes to step 2 without profile POST", profilePosts.length === 0, { profilePosts });
check("step 2 mobile: top stepper current step 2 and Workshop selection visible", (await page.locator("body").innerText()).includes("รอบที่ 1 · THYC-184") && (await page.locator('input[type="radio"]:checked').count()) >= 1, { checked: await page.locator('input[type="radio"]:checked').count() });
await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await shot("04-applicant-step2-workshop-390.png", "Applicant step 2 “เลือก Workshop” at mobile — same horizontal top stepper (step 1 complete, step 2 current, step 3 complete), Workshop selection preserved, no vertical sidebar/overflow · 390×844 · web 4ca99e8a / API e2dc6c3a · synthetic");

// ---------- Step 2 desktop ----------
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(400);
validateStepper(await measureStepper(1), 1, "step 2 1440");
await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await shot("03-applicant-step2-workshop-1440.png", "Applicant step 2 “เลือก Workshop” — same single horizontal top stepper 1 → 2 → 3 at the top above content (step 2 current; steps 1/3 complete), same width/alignment as step 1, no left vertical stepper · 1440×900 · web 4ca99e8a / API e2dc6c3a · synthetic");

// ---------- Step 3 receipt (keyboard) ----------
const step3Button = page.getByRole("button", { name: /^ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย/ });
await step3Button.focus();
await page.keyboard.press("Enter");
await page.getByRole("heading", { level: 1, name: "ใบเสร็จสมัครค่าย" }).waitFor({ timeout: 15000 });
await page.getByText("thyc184-receipt-a.png").waitFor({ timeout: 15000 });
await page.getByText("พร้อมส่งใบสมัครแล้ว").waitFor({ timeout: 15000 });
await page.waitForTimeout(500);
validateStepper(await measureStepper(2), 2, "step 3 1440");
check("navigation: keyboard Enter changes to step 3; receipt and submit readiness unchanged", profilePosts.length === 0 && (await page.locator("body").innerText()).includes("ส่งใบสมัคร"), { profilePosts });
await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await shot("05-applicant-step3-receipt-1440.png", "Applicant step 3 “ใบเสร็จสมัครค่าย” — same single horizontal top stepper 1 → 2 → 3 at the top (step 3 current; steps 1/2 complete), receipt file and submission readiness unchanged, no left vertical stepper · 1440×900 · web 4ca99e8a / API e2dc6c3a · synthetic");

// ---------- Step 3 mobile + sticky ----------
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(400);
validateStepper(await measureStepper(2), 2, "step 3 390");
await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await shot("06-applicant-step3-receipt-390.png", "Applicant step 3 “ใบเสร็จสมัครค่าย” at mobile — horizontal top stepper 1 → 2 → 3 (step 3 current), receipt card/readiness intact, no overflow · 390×844 · web 4ca99e8a / API e2dc6c3a · synthetic");
await page.evaluate(() => window.scrollTo(0, 420));
await page.waitForTimeout(500);
const sticky = await page.evaluate(() => {
  const nav = document.querySelector("[data-step-sticky]");
  const r = nav?.getBoundingClientRect();
  const cs = nav ? getComputedStyle(nav) : null;
  return { scrollY: window.scrollY, top: r?.top ?? null, bottom: r?.bottom ?? null, height: r?.height ?? null, position: cs?.position, background: cs?.backgroundColor, buttons: nav ? [...nav.querySelectorAll("li button")].map(b => ({ h: b.getBoundingClientRect().height, y: b.getBoundingClientRect().y })) : [] };
});
check("mobile sticky: horizontal stepper pins below fixed 58px header while scrolling and stays horizontal/readable", sticky.scrollY > 100 && sticky.top !== null && sticky.top >= 57 && sticky.top <= 60 && sticky.position === "sticky" && sticky.buttons.length === 3 && sticky.buttons.every(b => b.h >= 44) && Math.max(...sticky.buttons.map(b => b.y)) - Math.min(...sticky.buttons.map(b => b.y)) <= 2, sticky);
await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await shot("07-applicant-step3-sticky-390.png", "Applicant step 3 at mobile while scrolled — the same horizontal top stepper stays pinned below the fixed header (top 58px, solid bar, 3 equal steps, 44px+ targets), no vertical sidebar/overflow · 390×844 · web 4ca99e8a / API e2dc6c3a · synthetic");
await page.evaluate(() => window.scrollTo(0, 0));

// ---------- Back navigation preserves values; validation and draft behavior unchanged ----------
await page.getByRole("button", { name: /^ขั้นตอนที่ 1 จาก 3: ข้อมูลทั่วไป/ }).click();
await page.getByRole("heading", { level: 2, name: "ข้อมูลทั่วไป" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(300);
const firstName = page.locator("#firstName");
check("back navigation: step 1 form value preserved and no API save triggered", (await firstName.inputValue()) === "ศิรดนัย" && profilePosts.length === 0, { firstName: await firstName.inputValue(), profilePosts });
await firstName.fill("");
await page.getByRole("button", { name: "บันทึกและถัดไป" }).click();
await page.waitForTimeout(700);
const validation = await page.evaluate(() => ({
  current: document.querySelector('[data-step-sticky] [aria-current="step"]')?.getAttribute("aria-label") ?? "",
  invalid: document.querySelector("#firstName")?.getAttribute("aria-invalid"),
  heading: [...document.querySelectorAll("#step-heading, .step-heading h2")].find(el => el.getBoundingClientRect().width > 0)?.textContent ?? "",
}));
check("validation: incomplete step 1 is rejected with field error and stays on step 1 with stepper current=1", validation.current.startsWith("ขั้นตอนที่ 1 จาก 3") && validation.invalid === "true" && profilePosts.length === 1 && profilePosts[0] === 422, { validation, profilePosts });
await page.locator("#firstName").scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -180));
await page.waitForTimeout(300);
await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
await shot("08-applicant-step1-validation-390.png", "Applicant step 1 at mobile after submitting an empty required field — validation still blocks and stays on step 1 with the same horizontal stepper (current ข้อมูลทั่วไป); field error shown, no API save · 390×844 · web 4ca99e8a / API e2dc6c3a · synthetic");
await firstName.fill("ศิรดนัย");
await page.getByRole("button", { name: "บันทึกร่าง" }).click();
await page.waitForTimeout(1200);
check("draft behavior: save draft still posts profile and stays on step 1", profilePosts.length === 2 && profilePosts[1] === 200 && (await page.evaluate(() => document.querySelector('[data-step-sticky] [aria-current="step"]')?.getAttribute("aria-label") ?? "")).startsWith("ขั้นตอนที่ 1 จาก 3"), { profilePosts });
// Step back to Workshop and verify selection still present after all navigation.
await page.getByRole("button", { name: /^ขั้นตอนที่ 2 จาก 3: เลือก Workshop/ }).click();
await page.getByRole("heading", { level: 2, name: "เลือก Workshop" }).waitFor({ timeout: 15000 });
check("forward/back: Workshop selection still checked after navigating all three steps", (await page.locator('input[type="radio"]:checked').count()) >= 1, { checked: await page.locator('input[type="radio"]:checked').count() });
check("applicant pages no runtime errors", pageErrors.length === 0, pageErrors);
await context.close();

// ---------- New applicant (no profile, Workshop or receipt yet) — upcoming steps ----------
const freshContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
await freshContext.addCookies([{ name: "registration_refresh", value: "1850".repeat(16), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
const freshPage = await freshContext.newPage();
const freshErrors = [];
freshPage.on("pageerror", error => freshErrors.push(String(error).slice(0, 240)));
await freshPage.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
await freshPage.getByRole("button", { name: /^ขั้นตอนที่ 1 จาก 3: ข้อมูลทั่วไป/ }).waitFor({ timeout: 25000 });
await freshPage.waitForTimeout(500);
const upcomingInfo = await freshPage.evaluate(() => {
  const nav = document.querySelector("[data-step-sticky]");
  const buttons = nav ? [...nav.querySelectorAll("li")].map(li => ({ status: li.getAttribute("data-status"), label: li.querySelector("button")?.getAttribute("aria-label") ?? "", h: li.querySelector("button")?.getBoundingClientRect().height ?? 0, y: li.querySelector("button")?.getBoundingClientRect().y ?? 0 })) : [];
  const discs = nav ? [...nav.querySelectorAll('li button [class*="stepNumber"]')].map(el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { bg: cs.backgroundColor, color: cs.color, w: r.width, h: r.height }; }) : [];
  return { navCount: document.querySelectorAll("[data-step-sticky]").length, aside: !!document.querySelector("aside.steps-panel"), buttons, discs, overflow: document.documentElement.scrollWidth - window.innerWidth, firstName: document.querySelector("#firstName")?.value ?? "missing" };
});
check("new applicant: step 1 current, steps 2 and 3 upcoming (ยังไม่เริ่ม), same horizontal top stepper",
  upcomingInfo.navCount === 1 && !upcomingInfo.aside && upcomingInfo.buttons.length === 3 &&
  upcomingInfo.buttons[0].status === "current" && upcomingInfo.buttons[0].label.startsWith("ขั้นตอนที่ 1 จาก 3") &&
  upcomingInfo.buttons[1].status === "upcoming" && upcomingInfo.buttons[1].label.includes("ยังไม่เริ่ม") &&
  upcomingInfo.buttons[2].status === "upcoming" && upcomingInfo.buttons[2].label.includes("ยังไม่เริ่ม") &&
  upcomingInfo.buttons.every(b => b.h >= 44) && Math.max(...upcomingInfo.buttons.map(b => b.y)) - Math.min(...upcomingInfo.buttons.map(b => b.y)) <= 2 &&
  upcomingInfo.firstName === "" && upcomingInfo.overflow <= 0,
  upcomingInfo);
check("new applicant upcoming discs use sunken/muted style (not completed ink fill) while current disc uses brand orange",
  upcomingInfo.discs.length === 3 && upcomingInfo.discs[0].bg !== upcomingInfo.discs[1].bg && upcomingInfo.discs[1].bg === upcomingInfo.discs[2].bg &&
  upcomingInfo.discs[1].bg !== "rgb(34, 32, 33)" && upcomingInfo.discs[1].color !== "rgb(255, 255, 255)" &&
  upcomingInfo.discs[0].bg !== "rgb(34, 32, 33)", upcomingInfo.discs);
await freshPage.evaluate(() => window.scrollTo(0, 0));
await shot("09-applicant-new-upcoming-1440.png", "New synthetic applicant with no profile, Workshop or receipt saved yet — step 1 ข้อมูลทั่วไป current (orange disc) while steps 2 เลือก Workshop and 3 ใบเสร็จสมัครค่าย show upcoming “ยังไม่เริ่ม” with sunken/muted discs (not completed ink fill); single horizontal top stepper, no vertical sidebar/overflow · 1440×900 · web 4ca99e8a / API e2dc6c3a · synthetic", freshPage);
await freshPage.setViewportSize({ width: 390, height: 844 });
await freshPage.waitForTimeout(400);
const upcoming390 = await freshPage.evaluate(() => ({ overflow: document.documentElement.scrollWidth - window.innerWidth, discs: [...document.querySelectorAll('[data-step-sticky] li button [class*="stepNumber"]')].map(el => { const cs = getComputedStyle(el); return { bg: cs.backgroundColor, color: cs.color }; }), buttons: [...document.querySelectorAll("[data-step-sticky] li")].map(li => ({ status: li.getAttribute("data-status"), label: li.querySelector("button")?.getAttribute("aria-label") ?? "", h: li.querySelector("button")?.getBoundingClientRect().height ?? 0 })) }));
check("new applicant 390: upcoming steps visible, horizontal row, 44px+ targets, sunken/muted upcoming discs, no overflow", upcoming390.overflow <= 0 && upcoming390.buttons.map(b => b.status).join(",") === "current,upcoming,upcoming" && upcoming390.buttons[1].label.includes("ยังไม่เริ่ม") && upcoming390.buttons[2].label.includes("ยังไม่เริ่ม") && upcoming390.buttons.every(b => b.h >= 44) && upcoming390.discs[1].bg === upcoming390.discs[2].bg && upcoming390.discs[1].bg !== "rgb(34, 32, 33)" && upcoming390.discs[1].color !== "rgb(255, 255, 255)", upcoming390);
await freshPage.evaluate(() => window.scrollTo(0, 0));
await shot("10-applicant-new-upcoming-390.png", "New synthetic applicant at mobile — step 1 current, steps 2–3 upcoming “ยังไม่เริ่ม” with sunken/muted discs (distinct from completed ink fill) in the same horizontal top stepper; 44px+ targets, no overflow · 390×844 · web 4ca99e8a / API e2dc6c3a · synthetic", freshPage);
check("new applicant page no runtime errors", freshErrors.length === 0, freshErrors);
await freshContext.close();

const summary = { total: report.checks.length, passed: report.checks.filter(c => c.ok).length, failed: report.failures.length, screenshots: report.screenshots.length };
report.summary = summary;
await writeFile(`${OUT}/e2e-evidence.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary));
await browser.close();
if (report.failures.length) process.exit(1);
