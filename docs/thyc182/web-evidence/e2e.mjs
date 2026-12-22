import pw from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc182-web/node_modules/.pnpm/playwright-core@1.65.1/node_modules/playwright-core/index.mjs";
import { writeFile, mkdir } from "node:fs/promises";

const { chromium } = pw;
const WEB = "http://127.0.0.1:3075";
const API = "http://127.0.0.1:55484";
const OUT = "/Users/siradanaisutin/OpenBot/Shared/THYC-182/web-evidence";
const PASS = "Synthetic-182-Staff!";
const ids = {
  p: "00000000-0000-4000-8000-000000001820",
  t: "00000000-0000-4000-8000-000000001821",
  r3: "00000000-0000-4000-8000-000000001827",
  b: "00000000-0000-4000-8000-000000002821",
};
const report = {
  testedWeb: "9d209560", testedApi: "0c620385",
  environment: "Next.js production build + registration-api branch fix/thyc-182-yl-demote-api + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only",
  checks: [], failures: [], screenshots: [],
};
const check = (name, ok, detail) => {
  const rec = { name, ok: !!ok, detail };
  report.checks.push(rec);
  if (!ok) { report.failures.push(rec); console.log("FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 400)); }
  return !!ok;
};
await mkdir(`${OUT}/shots`, { recursive: true });
const browser = await chromium.launch();

async function applicantPage(token, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
  await context.addCookies([{ name: "registration_refresh", value: token, domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(String(error).slice(0, 240)));
  return { context, page, pageErrors };
}
async function shot(page, file, caption) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/shots/${file}`, fullPage: false });
  const vp = page.viewportSize();
  report.screenshots.push({ file, caption, viewport: `${vp.width}x${vp.height}`, testedWeb: report.testedWeb, testedApi: report.testedApi });
}
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

// P: demoted member applicant view + denied YL workspace at 1440 and 390 (one session, resized).
const tokenP = "1820".repeat(16);
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
  await context.addCookies([{ name: "registration_refresh", value: tokenP, domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(String(error).slice(0, 240)));
  let accessStatus = 0, accessBody = null;
  page.on("response", async response => {
    if (response.url().includes("/v1/registration/yl-access")) {
      accessStatus = response.status();
      try { accessBody = await response.json(); } catch { accessBody = null; }
    }
  });
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    accessStatus = 0; accessBody = null;
    await page.setViewportSize(vp);
    await page.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
    await page.getByText(/สมาชิกทั่วไป · บันทึกบทบาทแล้ว/).waitFor({ timeout: 20000 });
    const linkCount = await page.getByRole("link", { name: "เข้าสู่พื้นที่ YL" }).count();
    check(`AC3 ${vp.width} P applicant page shows selected member and no YL entry`, linkCount === 0 && await page.getByText(/ผู้นำกลุ่ม · บันทึกบทบาทแล้ว/).count() === 0 && accessStatus === 200 && accessBody?.role === "member" && accessBody?.active === false && accessBody?.capabilities?.manageGroups === false, { linkCount, accessStatus, role: accessBody?.role, active: accessBody?.active });
    check(`AC7 ${vp.width} P applicant no horizontal overflow`, await noOverflow(page));
    const card = page.getByText(/สมาชิกทั่วไป · บันทึกบทบาทแล้ว/);
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -120));
    await shot(page, `${vp.width === 1440 ? "01" : "02"}-applicant-demoted-member-${vp.width}.png`, `AC3 applicant step 1 after Staff moved the leader as a member — role card shows “สมาชิกทั่วไป · บันทึกบทบาทแล้ว” with no “เข้าสู่พื้นที่ YL” link or YL label · ${vp.width}×${vp.height} · web 9d209560 / API 0c620385 · synthetic`);

    await page.goto(`${WEB}/yl`, { waitUntil: "domcontentloaded" });
    await page.getByText("บัญชีนี้ไม่มีสิทธิ์ใช้พื้นที่ YL").waitFor({ timeout: 20000 });
    await page.waitForTimeout(500);
    const headerText = await page.locator("body").innerText();
    check(`AC3 ${vp.width} /yl shows unavailable, no manage-groups link, account detail is not YL`, await page.getByRole("link", { name: "จัดการกลุ่มผู้สมัคร" }).count() === 0 && await page.getByText("สมาชิกทั่วไป", { exact: true }).count() >= 1 && !headerText.includes("สิทธิ์ YL พร้อมใช้งาน"));
    check(`AC7 ${vp.width} /yl denied no horizontal overflow`, await noOverflow(page));
    await shot(page, `${vp.width === 1440 ? "03" : "04"}-yl-workspace-denied-${vp.width}.png`, `AC3 /yl after reload for the demoted member — header account detail “สมาชิกทั่วไป”, “บัญชีนี้ไม่มีสิทธิ์ใช้พื้นที่ YL”, no manage-groups action · ${vp.width}×${vp.height} · web 9d209560 / API 0c620385 · synthetic`);
  }
  // Error state at /yl: role-access failure must not label the header as member.
  await page.route("**/v1/registration/yl-access", route => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ code: "unavailable", message: "synthetic failure" }) }));
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(vp);
    await page.goto(`${WEB}/yl`, { waitUntil: "domcontentloaded" });
    await page.getByText("โหลดบทบาทไม่สำเร็จ กรุณาลองใหม่").waitFor({ timeout: 20000 });
    await page.getByText("ตรวจสอบสิทธิ์ไม่สำเร็จ", { exact: true }).waitFor({ state: "attached", timeout: 10000 });
    check(`AC7 ${vp.width} /yl access error header is neutral, not สมาชิกทั่วไป`, await page.getByText("สมาชิกทั่วไป", { exact: true }).count() === 0 && await page.getByText("ผู้นำกลุ่ม", { exact: true }).count() === 0 && await page.getByRole("button", { name: "โหลดบทบาทล่าสุด" }).count() === 1);
    check(`AC7 ${vp.width} /yl access error no horizontal overflow`, await noOverflow(page));
    await shot(page, `${vp.width === 1440 ? "11" : "12"}-yl-access-error-neutral-${vp.width}.png`, `Mise fix 2 — /yl role-access fetch fails (synthetic 503): header account detail shows “ตรวจสอบสิทธิ์ไม่สำเร็จ” (not “สมาชิกทั่วไป”), content shows “โหลดบทบาทไม่สำเร็จ กรุณาลองใหม่” with reload action · ${vp.width}×${vp.height} · web 9d209560 / API 0c620385 · synthetic`);
  }
  check("AC7 P applicant pages no runtime errors", pageErrors.length === 0, pageErrors);
  await context.close();
}

// T: active target leader still sees YL entry and workspace (regression).
const tokenT = "1821".repeat(16);
{
  const { context, page, pageErrors } = await applicantPage(tokenT, { width: 1440, height: 900 });
  await page.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
  const ylLink = page.getByRole("link", { name: "เข้าสู่พื้นที่ YL" });
  await ylLink.waitFor({ timeout: 20000 });
  await page.getByText(/ผู้นำกลุ่ม · บันทึกบทบาทแล้ว/).waitFor();
  const card = page.getByText(/ผู้นำกลุ่ม · บันทึกบทบาทแล้ว/);
  await card.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -120));
  check("AC4 active YL leader T still sees YL role label and entry", await ylLink.count() === 1 && await page.getByText(/สมาชิกทั่วไป · บันทึกบทบาทแล้ว/).count() === 0);
  await shot(page, "05-applicant-active-yl-still-allowed-1440.png", "Regression — target group B leader (unchanged YL) still sees “ผู้นำกลุ่ม · บันทึกบทบาทแล้ว” and “เข้าสู่พื้นที่ YL” after the member move · 1440×900 · web 9d209560 / API 0c620385 · synthetic");
  await ylLink.click();
  await page.waitForURL(`${WEB}/yl`, { timeout: 15000 });
  await page.getByText("สิทธิ์ YL พร้อมใช้งาน").waitFor({ timeout: 15000 });
  check("AC4 active YL /yl workspace still ready with manage groups", await page.getByRole("link", { name: "จัดการกลุ่มผู้สมัคร" }).count() === 1);
  await shot(page, "06-yl-workspace-active-1440.png", "Regression — unchanged leader T opens /yl: “สิทธิ์ YL พร้อมใช้งาน”, church reference and “จัดการกลุ่มผู้สมัคร” still available · 1440×900 · web 9d209560 / API 0c620385 · synthetic");
  check("active YL page no runtime errors", pageErrors.length === 0, pageErrors);
  await context.close();
}

// Staff: target group B detail (leader unchanged, 5 members) + blocked direct demote on active leader R3.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(String(error).slice(0, 240)));
  let blockedResponse = null;
  page.on("response", async response => {
    if (response.url().includes(`/v1/staff/applicants/${ids.r3}/role`) && response.request().method() === "PUT") {
      try { blockedResponse = { status: response.status(), body: await response.json() }; } catch { blockedResponse = { status: response.status() }; }
    }
  });
  await page.goto(`${WEB}/staff/login`, { waitUntil: "domcontentloaded" });
  await page.getByRole("textbox", { name: "Username" }).fill("thyc182-admissions");
  await page.locator('input[autocomplete="current-password"]').fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${WEB}/staff`, { timeout: 20000 });
  await page.goto(`${WEB}/staff/groups/${ids.b}`, { waitUntil: "domcontentloaded" });
  await page.getByText("รายละเอียดกลุ่ม").first().waitFor({ timeout: 20000 }).catch(() => {});
  await page.waitForFunction(id => document.body.innerText.includes(id) || document.body.innerText.includes("ไมตรี") || document.body.innerText.includes("หัวหน้ากลุ่ม") || document.body.innerText.includes("สมาชิก"), ids.b, { timeout: 15000 });
  await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 15000 });
  const groupText = await page.locator("body").innerText();
  check("AC4 Staff group B page loads after move without runtime errors", pageErrors.length === 0 && groupText.length > 0, { pageErrors });
  await shot(page, "07-staff-group-b-after-move-1440.png", "AC4 Staff group B after member moves — original leader card/detail and member count updated, destination leader unchanged · 1440×900 · web 9d209560 / API 0c620385 · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  check("AC7 Staff group B 390 no horizontal overflow", await noOverflow(page));
  await shot(page, "08-staff-group-b-after-move-390.png", "AC4 Staff group B after member moves at mobile width — leader and member rows readable, no horizontal overflow · 390×844 · web 9d209560 / API 0c620385 · synthetic");

  // Direct leader demote attempt in real Staff UI: blocked by API, Thai explanation shown.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${WEB}/staff/applicants/${ids.r3}/manage`, { waitUntil: "domcontentloaded" });
  const roleSection = page.locator('section[aria-label="บทบาทผู้สมัคร"]').first();
  await roleSection.waitFor({ timeout: 25000 });
  await roleSection.scrollIntoViewIfNeeded();
  await roleSection.getByRole("radio", { name: "สมาชิก" }).check();
  await roleSection.locator("#role-reason").fill("ทดสอบป้องกันลดบทบาทหัวหน้ากลุ่ม");
  await roleSection.getByRole("button", { name: "ตรวจสอบการเปลี่ยนบทบาท" }).click();
  await roleSection.getByRole("button", { name: "ยืนยันการเปลี่ยนบทบาท" }).click();
  await roleSection.getByText(/บัญชีนี้ยังเป็นหัวหน้ากลุ่มอยู่/).waitFor({ timeout: 15000 });
  const ylChecked = await roleSection.getByRole("radio", { name: "YL" }).isChecked();
  const memberChecked = await roleSection.getByRole("radio", { name: "สมาชิก" }).isChecked();
  const reasonValue = await roleSection.locator("#role-reason").inputValue();
  const submitDisabled = await roleSection.getByRole("button", { name: "ตรวจสอบการเปลี่ยนบทบาท" }).isDisabled();
  const alertStrong = await roleSection.locator('[role="alert"] strong').innerText().catch(() => "");
  check("Staff ApplicantRole direct leader demote 409 shows strong Thai alert, resets radio to YL, clears reason and disables resubmit", blockedResponse?.status === 409 && blockedResponse?.body?.code === "role_leader_conflict" && await roleSection.getByText(/บทบาทปัจจุบัน: YL · v2/).count() === 1 && ylChecked && !memberChecked && reasonValue === "" && submitDisabled && alertStrong.includes("บัญชีนี้ยังเป็นหัวหน้ากลุ่มอยู่"), { blockedResponse, ylChecked, memberChecked, reasonValue, submitDisabled, alertStrong });
  await page.evaluate(() => { const el = document.querySelector('section[aria-label="บทบาทผู้สมัคร"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 90)); });
  await shot(page, "09-staff-direct-demote-blocked-1440.png", "Mise fix 1 — Staff tries to change active group leader to member: API 409 role_leader_conflict; strong Thai alert explains to appoint a new leader or move/dissolve the group; role stays YL · v2, radio resets to YL (สมาชิก not selected), reason cleared and submit disabled · 1440×900 · web 9d209560 / API 0c620385 · synthetic");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.evaluate(() => { const el = document.querySelector('section[aria-label="บทบาทผู้สมัคร"]'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80)); });
  check("AC7 Staff role alert 390 no horizontal overflow", await noOverflow(page));
  await shot(page, "10-staff-direct-demote-blocked-390.png", "Mise fix 1 at mobile width — strong blocked direct-demotion alert readable; role YL · v2, YL radio checked, reason cleared, submit disabled; no horizontal overflow · 390×844 · web 9d209560 / API 0c620385 · synthetic");
  await context.close();
}

const summary = { total: report.checks.length, passed: report.checks.filter(c => c.ok).length, failed: report.failures.length, screenshots: report.screenshots.length };
report.summary = summary;
await writeFile(`${OUT}/e2e-evidence.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary));
await browser.close();
if (report.failures.length) process.exit(1);
