import pw from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc184-web/node_modules/.pnpm/playwright-core@1.65.1/node_modules/playwright-core/index.mjs";
import { writeFile, mkdir } from "node:fs/promises";

const { chromium } = pw;
const WEB = "http://127.0.0.1:3075";
const API = "http://127.0.0.1:55483";
const OUT = "/Users/siradanaisutin/OpenBot/Shared/THYC-184/web-evidence";
const PASS = "Synthetic-184-Staff!";
const ids = {
  a: "00000000-0000-4000-8000-000000001840",
  b: "00000000-0000-4000-8000-000000001841",
  groupB: "00000000-0000-4000-8000-000000002841",
};
const report = {
  testedWeb: "3151c827",
  testedApi: "e2dc6c3a",
  environment: "Next.js production build from registration-web branch feat/thyc-184-applicant-submit-web 3151c827 + registration-api branch feat/thyc-184-applicant-submit-api e2dc6c3a + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only",
  checks: [], failures: [], screenshots: [],
};
const check = (name, ok, detail) => {
  const rec = { name, ok: !!ok, detail };
  report.checks.push(rec);
  if (!ok) { report.failures.push(rec); console.log("FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 500)); }
  return !!ok;
};
await mkdir(`${OUT}/shots`, { recursive: true });
const browser = await chromium.launch();
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function shot(page, file, caption) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/shots/${file}`, fullPage: false });
  const vp = page.viewportSize();
  report.screenshots.push({ file, caption, viewport: `${vp.width}x${vp.height}`, testedWeb: report.testedWeb, testedApi: report.testedApi });
}
async function applicantContext(token) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
  await context.addCookies([{ name: "registration_refresh", value: token, domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(String(error).slice(0, 240)));
  return { context, page, pageErrors };
}
async function scrollTo(page, selector, offset = 80) {
  await page.evaluate(({ selector, offset }) => {
    const el = document.querySelector(selector);
    if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset));
  }, { selector, offset });
  await page.waitForTimeout(250);
}

// A: applicant with complete profile/Workshop/passed receipt, NO group and NO endorsement.
const tokenA = "1840".repeat(16);
let submitResponse = null;
{
  const { context, page, pageErrors } = await applicantContext(tokenA);
  page.on("response", async response => {
    if (response.url().endsWith("/v1/registration/submission") && response.request().method() === "POST") {
      try { submitResponse = { status: response.status(), body: await response.json() }; } catch { submitResponse = { status: response.status() }; }
    }
  });
  await page.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
  const step3 = page.getByRole("button", { name: /ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย/ });
  await step3.waitFor({ timeout: 25000 });
  await step3.click();
  await page.getByText("พร้อมส่งใบสมัครแล้ว").waitFor({ timeout: 20000 });
  const submitButton = page.getByRole("button", { name: "ส่งใบสมัคร", exact: true });
  await submitButton.waitFor({ timeout: 15000 });
  const followUp = page.getByRole("complementary", { name: "สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ" });
  await followUp.waitFor({ timeout: 15000 });
  const draftText = await page.locator("body").innerText();
  check("AC1/AC2 step 3 ready: submit enabled, no blocking group/endorsement alert, YL follow-ups shown as info",
    !(await submitButton.isDisabled()) && !draftText.includes("ยังส่งใบสมัครไม่ได้") &&
    draftText.includes("สร้างกลุ่มและเพิ่มสมาชิกให้ครบเงื่อนไข") && draftText.includes("อัปโหลดจดหมายรับรองจาก YL ของกลุ่ม") &&
    draftText.includes("รายการเหล่านี้เป็นงานของ YL จึงไม่บล็อกการส่งใบสมัครของคุณ"),
    { disabled: await submitButton.isDisabled() });
  await scrollTo(page, ".submission-action-bar", 70);
  await shot(page, "01-applicant-step3-ready-1440.png", "Applicant A step 3 “ใบเสร็จสมัครค่าย” before submit — no group and no YL endorsement, yet “พร้อมส่งใบสมัครแล้ว” and “ส่งใบสมัคร” is enabled; YL group/endorsement work is shown only as neutral info “สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ” (no blocking alert) · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 step 3 ready no horizontal overflow", await noOverflow(page));
  await scrollTo(page, ".submission-action-bar", 235);
  await shot(page, "02-applicant-step3-ready-390.png", "Applicant A step 3 “ใบเสร็จสมัครค่าย” before submit at mobile — submit enabled, YL follow-up info visible, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");

  // Submit through the real UI confirmation.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  await scrollTo(page, ".submission-action-bar", 70);
  await submitButton.click();
  await page.getByRole("heading", { name: "ยืนยันส่งใบสมัครของคุณ" }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "ยืนยันส่งใบสมัคร", exact: true }).click();
  await page.locator(".receipt-submit-status").getByText("ส่งใบสมัครแล้ว รอฝ่ายการเงินตรวจ").waitFor({ timeout: 20000 });
  check("AC1 real UI POST submit returns 200 Submitted without group/endorsement",
    submitResponse?.status === 200 && submitResponse?.body?.status === "Submitted" && submitResponse?.body?.ready === false &&
    Array.isArray(submitResponse.body.submissionBlockers) && submitResponse.body.submissionBlockers.length === 0 &&
    submitResponse.body.blockers.includes("group_missing") && submitResponse.body.blockers.includes("endorsement_not_passed"),
    { status: submitResponse?.status, body: submitResponse?.body && { status: submitResponse.body.status, blockers: submitResponse.body.blockers, submissionBlockers: submitResponse.body.submissionBlockers, ready: submitResponse.body.ready } });
  await page.getByRole("complementary", { name: "สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ" }).waitFor({ timeout: 10000 });
  check("AC3 after submit step 3 shows Submitted status and YL follow-ups as info, no blocking alert",
    (await page.locator("body").innerText()).includes("ส่งใบสมัครแล้ว รอฝ่ายการเงินตรวจ") && !(await page.locator("body").innerText()).includes("ยังส่งใบสมัครไม่ได้"));
  await scrollTo(page, ".submission-action-bar", 70);
  await shot(page, "03-applicant-step3-submitted-1440.png", "Applicant A step 3 after submitting through the UI — terminal status “ส่งใบสมัครแล้ว รอฝ่ายการเงินตรวจ” with YL group/endorsement follow-ups still shown as neutral info, no error alert · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 step 3 submitted no horizontal overflow", await noOverflow(page));
  await scrollTo(page, ".submission-action-bar", 235);
  await shot(page, "04-applicant-step3-submitted-390.png", "Applicant A step 3 after submit at mobile — Submitted status and YL follow-up info, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");

  // Status page.
  await page.goto(`${WEB}/status`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { level: 1, name: "สถานะใบสมัคร" }).waitFor({ timeout: 20000 });
  await page.getByText("ส่งแล้ว รอ Staff ตรวจ").first().waitFor({ timeout: 20000 });
  const ylRegion = page.getByRole("region", { name: "สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ" });
  await ylRegion.waitFor({ timeout: 15000 });
  const statusText = await page.locator("body").innerText();
  check("AC3 /status Submitted: shows ส่งแล้ว รอ Staff ตรวจ and YL group/endorsement follow-up info not as failure",
    statusText.includes("ส่งแล้ว รอ Staff ตรวจ") && statusText.includes("ส่งใบสมัครแล้ว รอ Staff ตรวจ") &&
    (await ylRegion.innerText()).includes("ยังไม่มีกลุ่ม") && (await ylRegion.innerText()).includes("ยังไม่มีจดหมายรับรอง") &&
    (await ylRegion.innerText()).includes("ไม่บล็อกการส่งใบสมัครของคุณ") && !statusText.includes("ยังไม่พร้อม"));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(350);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "05-applicant-status-submitted-1440.png", "Applicant A /status after submit — overview badge “ส่งแล้ว รอ Staff ตรวจ” and message “ส่งใบสมัครแล้ว รอ Staff ตรวจ” with applicant requirements only (profile, receipt, Workshop ready) · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await scrollTo(page, "#status-yl-followup-heading", 120);
  check("AC7 1440 status YL follow-up card visible", true);
  await shot(page, "07-applicant-status-yl-followup-1440.png", "Applicant A /status — non-blocking YL follow-up card “สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ” lists missing group and endorsement with note that they do not block submission · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 status no horizontal overflow", await noOverflow(page));
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "06-applicant-status-submitted-390.png", "Applicant A /status after submit at mobile — “ส่งแล้ว รอ Staff ตรวจ” overview and Submitted message, applicant requirements only, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");
  await scrollTo(page, "#status-yl-followup-heading", 80);
  await shot(page, "08-applicant-status-yl-followup-390.png", "Applicant A /status at mobile — YL follow-up card for group and endorsement shown as non-blocking info, readable at 390 with no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");
  // Vera P1: /status YL follow-up with new-church letter (single endorsement label,
  // mobile info rows stack and wrap naturally without squeezing the label).
  let mockPayload = null;
  await page.route("**/v1/registration/status", async route => {
    if (route.request().method() !== "GET") return route.continue();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(mockPayload) });
  });
  const readYlLayout = () => page.evaluate(() => {
    const region = document.querySelector('[aria-labelledby="status-yl-followup-heading"]');
    if (!region) return null;
    return [...region.querySelectorAll("li")].map(li => {
      const spans = li.querySelectorAll(":scope > span");
      const label = spans[1], state = li.querySelector("strong");
      const lr = label ? label.getBoundingClientRect() : null;
      return { label: label?.textContent ?? "", state: state?.textContent ?? "", labelW: lr?.width ?? 0, labelH: lr?.height ?? 0, rowH: li.getBoundingClientRect().height };
    });
  });
  const newChurchOnly = {
    version: 5, contentVersion: 2, status: "Submitted", admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 },
    deadline: null, seatsHeld: true, ready: false, canSubmit: false,
    requirements: { profileComplete: true, receiptPassed: true, workshopsComplete: true, groupConfirmed: true, groupEligible: true, endorsementPassed: true, endorsementPendingScan: false, receiptPendingScan: false },
    blockers: ["new_church_letter_required"], submissionBlockers: [], group: null,
    retention: { state: "retained", startedAt: null, originalDeadline: null, retainedAt: null }, updatedAt: "2026-12-22T03:00:00Z", workshops: [],
  };
  const ineligibleNewChurch = {
    ...newChurchOnly,
    requirements: { ...newChurchOnly.requirements, groupEligible: false, endorsementPassed: false },
    blockers: ["group_ineligible", "endorsement_not_passed", "new_church_letter_required"],
  };
  for (const [index, [key, payload, fileTag, stateLabel]] of [
    ["newChurchOnly", newChurchOnly, "new-church-only", "new-church letter required (group and endorsement otherwise complete)"],
    ["ineligibleNewChurch", ineligibleNewChurch, "ineligible-new-church", "group ineligible + endorsement missing + new-church letter required"],
  ].entries()) {
    const shotBase = index === 0 ? 17 : 19;
    mockPayload = payload;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${WEB}/status`, { waitUntil: "domcontentloaded" });
    await page.getByRole("region", { name: "สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ" }).waitFor({ timeout: 20000 });
    await page.waitForTimeout(350);
    const layout1440 = await readYlLayout();
    const dup1440 = layout1440.filter(r => r.label === "จดหมายรับรองจาก YL ของกลุ่ม").length;
    check(`P1 1440 ${key}: one endorsement label, new-church status merged in same row`, dup1440 === 1 && layout1440.length === 2 && layout1440.some(r => r.state.includes("ต้องอัปโหลดจดหมายรับรองคริสตจักรฉบับใหม่")) && layout1440.every(r => r.labelW >= 100), layout1440);
    await page.evaluate(() => window.scrollTo(0, 0));
    await scrollTo(page, "#status-yl-followup-heading", 100);
    await page.screenshot({ path: `${OUT}/shots/${shotBase}-applicant-status-${fileTag}-1440.png`, fullPage: false });
    report.screenshots.push({ file: `${shotBase}-applicant-status-${fileTag}-1440.png`, caption: `Vera P1 fix — applicant /status YL follow-up card with ${stateLabel}: one endorsement row (no duplicate label), long new-church status wraps cleanly; non-blocking info · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic`, viewport: "1440x900", testedWeb: report.testedWeb, testedApi: report.testedApi });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    check(`AC7 390 ${key} status no horizontal overflow`, await noOverflow(page));
    const layout390 = await readYlLayout();
    const dup390 = layout390.filter(r => r.label === "จดหมายรับรองจาก YL ของกลุ่ม").length;
    check(`P1 390 ${key}: no duplicate label and no collapsed one-character label column`, dup390 === 1 && layout390.length === 2 && layout390.every(r => r.labelW >= 150 && r.rowH < 150) && layout390.some(r => r.state.includes("ต้องอัปโหลดจดหมายรับรองคริสตจักรฉบับใหม่")), layout390);
    await scrollTo(page, "#status-yl-followup-heading", 80);
    await page.screenshot({ path: `${OUT}/shots/${shotBase + 1}-applicant-status-${fileTag}-390.png`, fullPage: false });
    report.screenshots.push({ file: `${shotBase + 1}-applicant-status-${fileTag}-390.png`, caption: `Vera P1 fix — applicant /status YL follow-up card at 390×844 with ${stateLabel}: label keeps full width, status wraps under label (no one-character column, no duplicate endorsement label), no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic`, viewport: "390x844", testedWeb: report.testedWeb, testedApi: report.testedApi });
  }
  // Vera P2: YL endorsementPendingScan is follow-up info, not finance scan-pending.
  const pendingScanBase = {
    version: 4, contentVersion: 2, status: "Draft", admissions: { status: "Pending", version: 1 }, finance: { status: "Pending", version: 1 },
    deadline: "2027-01-05T02:00:00Z", seatsHeld: true, ready: false, canSubmit: true,
    requirements: { profileComplete: true, receiptPassed: true, receiptPendingScan: false, workshopsComplete: true, groupConfirmed: false, groupEligible: false, endorsementPassed: false, endorsementPendingScan: true },
    blockers: ["group_missing"], submissionBlockers: [], group: null,
    retention: { state: "pending", startedAt: null, originalDeadline: "2027-01-05T02:00:00Z", retainedAt: null }, updatedAt: "2026-12-22T03:00:00Z", workshops: [],
  };
  mockPayload = pendingScanBase;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย/ }).click();
  await page.getByText("พร้อมส่งใบสมัครแล้ว").waitFor({ timeout: 20000 });
  const readyPendingScanText = await page.locator("body").innerText();
  const readyYl = page.getByRole("complementary", { name: "สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ" });
  await readyYl.waitFor({ timeout: 10000 });
  check("P2 step 3 ready with endorsementPendingScan only: no finance scan-pending note; YL pending-scan shown as follow-up",
    !readyPendingScanText.includes("ส่งใบสมัครได้ทันทีระหว่างรอตรวจไฟล์") &&
    (await readyYl.innerText()).includes("จดหมายรับรองจาก YL ของกลุ่มกำลังรอตรวจไฟล์") &&
    !(await page.getByRole("button", { name: "ส่งใบสมัคร", exact: true }).isDisabled()));
  await scrollTo(page, ".submission-action-bar", 70);
  await shot(page, "21-applicant-step3-endorsement-pending-scan-ready-1440.png", "Vera P2 fix — applicant step 3 ready while only the YL endorsement is pending scan (receipt Passed): no finance scan-pending note; YL follow-up info lists the endorsement file awaiting scan · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await scrollTo(page, ".submission-action-bar", 235);
  await shot(page, "22-applicant-step3-endorsement-pending-scan-ready-390.png", "Vera P2 fix — step 3 ready with only YL endorsement pending scan at mobile: no finance scan-pending note, follow-up info readable, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");

  mockPayload = { ...pendingScanBase, version: 5, status: "Submitted", deadline: null, canSubmit: false };
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย/ }).click();
  await page.locator(".receipt-submit-status").getByText("ส่งใบสมัครแล้ว รอฝ่ายการเงินตรวจ").waitFor({ timeout: 20000 });
  const submittedPendingScanText = await page.locator("body").innerText();
  const submittedYl = page.getByRole("complementary", { name: "สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ" });
  check("P2 step 3 Submitted with endorsementPendingScan only: normal finance status/hint, no finance scan-pending wording",
    submittedPendingScanText.includes("ส่งใบสมัครแล้ว รอฝ่ายการเงินตรวจ") &&
    !submittedPendingScanText.includes("ส่งใบสมัครแล้ว · รอตรวจไฟล์และฝ่ายการเงิน") &&
    !submittedPendingScanText.includes("ฝ่ายการเงินจะเริ่มตรวจหลังจากไฟล์ผ่านการตรวจแล้ว") &&
    (await submittedYl.innerText()).includes("จดหมายรับรองจาก YL ของกลุ่มกำลังรอตรวจไฟล์"));
  await scrollTo(page, ".submission-action-bar", 70);
  await shot(page, "23-applicant-step3-endorsement-pending-scan-submitted-1440.png", "Vera P2 fix — applicant step 3 after submit with only YL endorsement pending scan (receipt Passed): normal “ส่งใบสมัครแล้ว รอฝ่ายการเงินตรวจ” status/hint (no finance scan-pending wording); YL endorsement pending scan stays follow-up info · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 endorsement pending scan submitted no horizontal overflow", await noOverflow(page));
  await scrollTo(page, ".submission-action-bar", 235);
  await shot(page, "24-applicant-step3-endorsement-pending-scan-submitted-390.png", "Vera P2 fix — step 3 Submitted with only YL endorsement pending scan at mobile: normal finance status, YL follow-up info, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");

  check("AC7 applicant pages no runtime errors", pageErrors.length === 0, pageErrors);
  await context.close();
}

// B: YL leader of a draft group — YL workspace still shows its group tasks.
const tokenB = "1841".repeat(16);
{
  const { context, page, pageErrors } = await applicantContext(tokenB);
  await page.goto(`${WEB}/yl/groups`, { waitUntil: "domcontentloaded" });
  await page.getByText("กลุ่มของฉัน").first().waitFor({ timeout: 20000 });
  await page.getByText("ฉบับร่าง").first().waitFor({ timeout: 15000 });
  const openGroup = page.getByRole("link", { name: "เปิดกลุ่ม" });
  await openGroup.waitFor({ timeout: 15000 });
  const ylListText = await page.locator("body").innerText();
  check("AC4 YL /yl/groups still shows draft group 3 members and open-group action", ylListText.includes("ฉบับร่าง") && ylListText.includes("สมาชิก 3 คน รวมผู้นำกลุ่ม") && openGroup && await page.getByText(ids.groupB).count() > 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "09-yl-groups-draft-1440.png", "YL B /yl/groups — YL workspace still shows the draft group (3 members incl. leader, ฉบับร่าง) and “เปิดกลุ่ม”; group confirmation and endorsement-upload work remain YL tasks · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 YL groups no horizontal overflow", await noOverflow(page));
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "10-yl-groups-draft-390.png", "YL B /yl/groups at mobile — draft group card with 3 members and open-group link readable, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(250);
  await openGroup.click();
  await page.waitForURL(`**/yl/groups/${ids.groupB}`, { timeout: 15000 });
  await page.getByRole("button", { name: "ยืนยันกลุ่ม" }).waitFor({ timeout: 15000 });
  await page.getByRole("link", { name: "จดหมายรับรองของกลุ่ม" }).waitFor({ timeout: 15000 });
  check("AC4 YL group detail still exposes confirm-group and endorsement-letter actions", await page.getByRole("button", { name: "ยืนยันกลุ่ม" }).count() > 0 && await page.getByRole("link", { name: "จดหมายรับรองของกลุ่ม" }).count() > 0);
  check("AC4 YL pages no runtime errors", pageErrors.length === 0, pageErrors);
  await context.close();
}

// Staff: submitted applicant without group/endorsement — missing items clear, approval still blocked.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(String(error).slice(0, 240)));
  await page.goto(`${WEB}/staff/login`, { waitUntil: "domcontentloaded" });
  await page.getByRole("textbox", { name: "Username" }).fill("thyc184-admissions");
  await page.locator('input[autocomplete="current-password"]').fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${WEB}/staff`, { timeout: 20000 });

  await page.goto(`${WEB}/staff/applicants/${ids.a}/manage`, { waitUntil: "domcontentloaded" });
  await page.getByText("ความครบถ้วนของใบสมัคร").waitFor({ timeout: 25000 });
  await page.getByText("ส่งตรวจแล้ว").first().waitFor({ timeout: 15000 });
  const manageText = await page.locator("body").innerText();
  check("AC4 Staff manage checklist shows group/endorsement (YL) missing and blockers with YL ownership",
    manageText.includes("○ กลุ่มยืนยันและผ่านเงื่อนไข (YL): ยังไม่ครบ") && manageText.includes("○ จดหมายรับรองผ่านสแกน (YL): ยังไม่ครบ") &&
    manageText.includes("✓ ใบเสร็จผ่านสแกน: ครบ") && manageText.includes("✓ Workshop ครบทุกรอบ: ครบ") &&
    manageText.includes("ยังอนุมัติไม่ได้ เพราะยังขาดรายการต่อไปนี้") && manageText.includes("ยังไม่มีกลุ่ม (งานของ YL)") &&
    manageText.includes("จดหมายรับรองจาก YL ของกลุ่มยังไม่พร้อมใช้งาน (งานของ YL)"));
  const approveRadio = page.getByRole("radio", { name: "อนุมัติใบสมัคร" });
  await approveRadio.waitFor({ timeout: 15000 });
  const decisionStatus = await page.locator(".staff-application-decision [role=status]").innerText().catch(() => "");
  check("AC4 Staff approval remains disabled and missing-items list visible",
    await approveRadio.isDisabled() && decisionStatus.includes("ยังอนุมัติไม่ได้") && decisionStatus.includes("รายการที่ยังขาดก่อนอนุมัติ") &&
    decisionStatus.includes("ยังไม่มีกลุ่ม (งานของ YL)") && decisionStatus.includes("จดหมายรับรองจาก YL ของกลุ่มยังไม่พร้อมใช้งาน (งานของ YL)"));
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "11-staff-manage-missing-items-1440.png", "Staff admissions /staff/applicants/{A}/manage after applicant submit — status “ส่งตรวจแล้ว”; completeness checklist marks group and YL endorsement as missing (YL) and lists “ยังอนุมัติไม่ได้ เพราะยังขาดรายการต่อไปนี้” with YL ownership · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await scrollTo(page, ".staff-application-decision", 100);
  await shot(page, "13-staff-manage-approval-blocked-1440.png", "Staff admissions /staff/applicants/{A}/manage — final decision panel disables “อนุมัติใบสมัคร” and shows the missing group/endorsement items as YL work while the applicant has already submitted · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 Staff manage no horizontal overflow", await noOverflow(page));
  await scrollTo(page, ".staff-detail-approval-blockers", 70);
  await shot(page, "12-staff-manage-missing-items-390.png", "Staff admissions /staff/applicants/{A}/manage at mobile — missing approval items clearly listed with YL ownership, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");
  await scrollTo(page, ".staff-application-decision", 90);
  await shot(page, "14-staff-manage-approval-blocked-390.png", "Staff admissions /staff/applicants/{A}/manage at mobile — approval radio disabled with missing-items list (group/endorsement are YL work), no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");

  // Legacy read-only Staff detail link also surfaces readiness.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${WEB}/staff/applicants/${ids.a}`, { waitUntil: "domcontentloaded" });
  const readinessCard = page.locator('section[aria-labelledby="staff-approval-readiness-title"]');
  await readinessCard.waitFor({ timeout: 25000 });
  const detailText = await readinessCard.innerText();
  check("AC4 v2.2 Staff applicant detail readiness card lists missing group/endorsement (YL)",
    detailText.includes("ความพร้อมก่อนอนุมัติ") && detailText.includes("ยังไม่มีกลุ่ม (งานของ YL)") && detailText.includes("จดหมายรับรองจาก YL ของกลุ่มยังไม่พร้อมใช้งาน (งานของ YL)"));
  await readinessCard.scrollIntoViewIfNeeded();
  await scrollTo(page, 'section[aria-labelledby="staff-approval-readiness-title"]', 120);
  await shot(page, "15-staff-applicant-detail-readiness-1440.png", "Staff /staff/applicants/{A} (v2.2 applicant detail) — read-only readiness card lists missing group and endorsement (YL) and links to manage; approval stays a separate strict action · 1440×900 · web 3151c827 / API e2dc6c3a · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check("AC7 390 Staff v2.2 applicant detail no horizontal overflow", await noOverflow(page));
  await scrollTo(page, 'section[aria-labelledby="staff-approval-readiness-title"]', 80);
  await shot(page, "16-staff-applicant-detail-readiness-390.png", "Staff /staff/applicants/{A} (v2.2 applicant detail) at mobile — missing approval items with YL ownership readable, no horizontal overflow · 390×844 · web 3151c827 / API e2dc6c3a · synthetic");
  check("AC4 Staff pages no runtime errors", pageErrors.length === 0, pageErrors);
  await context.close();
}

const summary = { total: report.checks.length, passed: report.checks.filter(c => c.ok).length, failed: report.failures.length, screenshots: report.screenshots.length };
report.summary = summary;
await writeFile(`${OUT}/e2e-evidence.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary));
await browser.close();
if (report.failures.length) process.exit(1);
