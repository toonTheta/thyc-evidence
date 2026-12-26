// THYC-215 real-app verification: remove room UI from /staff/workshops and add
// the admissions workshop roster export on /staff/reports.
// BEFORE = production build of origin/main 23ee9dd0 on 4227.
// AFTER  = production build of the THYC-215 branch on 4226.
// API    = local build of THYC-214 branch on 18217 + isolated PostgreSQL db registration_thyc215.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chromium, webkit } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc211-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = process.env.OUT || "/Users/siradanaisutin/OpenBot/Shared/THYC-215/evidence";
mkdirSync(OUT, { recursive: true });
const BEFORE = process.env.BEFORE || "http://127.0.0.1:4227";
const AFTER = process.env.AFTER || "http://127.0.0.1:4226";
const API = process.env.API || "http://127.0.0.1:18217";
const WEB_SHA = process.env.WEB_SHA || "PENDING";
const BASE_SHA = "23ee9dd0b2d393ed237de002f376e77d18c0280a";
const API_SHA = process.env.API_SHA || "PENDING";
const TMP = "/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode";
const PSQL = "/opt/homebrew/opt/postgresql@17/bin/psql";
const DB_URL = "postgres://postgres@127.0.0.1:55692/registration_thyc215?sslmode=disable";
const ORIGIN = AFTER;
const PW = {
  admissions: readFileSync(`${TMP}/thyc215-admissions.pw`, "utf8").trim(),
  finance: readFileSync(`${TMP}/thyc215-finance.pw`, "utf8").trim(),
  combined: readFileSync(`${TMP}/thyc215-combined.pw`, "utf8").trim(),
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [];
const shots = [];
const beforeMetrics = {};
const afterMetrics = {};
const manifest = { ticket: "THYC-215", webSha: WEB_SHA, baseSha: BASE_SHA, apiSha: API_SHA, beforeUrl: BEFORE, afterUrl: AFTER, apiUrl: API, env: "local production builds + THYC-214 local API 18217 + isolated local PostgreSQL registration_thyc215 (port 55692)", startedAt: new Date().toISOString(), checks, shots, beforeMetrics, afterMetrics };
function check(name, ok, detail = "") {
  const item = { name, ok: !!ok, detail: typeof detail === "string" ? detail.slice(0, 2000) : JSON.stringify(detail).slice(0, 2000) };
  checks.push(item);
  console.log(item.ok ? "PASS" : "FAIL", name, item.detail ? `:: ${item.detail}` : "");
}
function psql(sql) {
  return execFileSync(PSQL, ["-h", "127.0.0.1", "-p", "55692", "-U", "postgres", "-d", "registration_thyc215", "-Atc", sql], { encoding: "utf8", env: { ...process.env, LC_ALL: "C", LANG: "C" } }).trim();
}
function sha256(buffer) { return createHash("sha256").update(buffer).digest("hex"); }
async function redact(page) {
  await page.evaluate(() => {
    const email = /@example\.test/;
    for (const el of document.querySelectorAll("strong, span, p, div, a, li, td, dd")) {
      if (el.children.length === 0 && (email.test(el.textContent || "") || /00000000-0000-4000-8000-\d{12}/.test(el.textContent || ""))) el.style.filter = "blur(5px)";
    }
  });
}
async function shot(page, name, extra = {}) {
  await redact(page);
  await page.evaluate(() => { const el = document.activeElement; if (el && el.blur) el.blur(); window.scrollTo(0, 0); });
  await sleep(200);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  shots.push({ file: `${name}.png`, scope: extra.scope || "after", webSha: extra.scope === "before" ? BASE_SHA : WEB_SHA, ...extra });
  console.log("SHOT", name);
}
const contexts = [];
async function newSession(browser, base, account, vp) {
  const context = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1, acceptDownloads: true });
  contexts.push(context);
  const page = await context.newPage();
  psql("delete from staff_login_limits;");
  await page.goto(`${base}/staff/login`, { waitUntil: "domcontentloaded" });
  await page.locator("#staff-username").fill(`pixel215.${account}`);
  await page.locator("#staff-current-password").fill(PW[account]);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === "/staff", { timeout: 25000 });
  return { context, page };
}
async function goto(page, url, readyText) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  if (readyText) await page.getByRole("heading", { level: 1, name: readyText }).waitFor({ timeout: 20000 });
  await sleep(150);
}
async function waitReports(page, buttons) {
  for (const name of buttons) await page.getByRole("button", { name }).first().waitFor({ timeout: 20000 });
  await sleep(120);
}
async function pageInfo(page) {
  return page.evaluate(() => {
    const norm = s => (s || "").replace(/\s+/g, " ").trim();
    const doc = document.documentElement;
    const visible = el => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
    };
    const controls = [...document.querySelectorAll("main button, main a.yc-button, main a.yc-button--secondary, main .yc-button, .staff-reports button, .staff-reports a.yc-button")]
      .filter(visible)
      .map(el => ({
        tag: el.tagName.toLowerCase(),
        text: norm(el.textContent).slice(0, 80),
        width: Math.round(el.getBoundingClientRect().width),
        height: Math.round(el.getBoundingClientRect().height),
        disabled: !!el.disabled,
      }));
    const uniq = [];
    for (const c of controls) if (!uniq.some(u => u.text === c.text && u.width === c.width && u.height === c.height)) uniq.push(c);
    const text = document.body.innerText;
    return {
      title: norm(document.querySelector("h1")?.textContent),
      headings: [...document.querySelectorAll("h1, h2, h3")].filter(visible).map(el => norm(el.textContent)),
      text,
      textLength: text.length,
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      overflow: doc.scrollWidth > doc.clientWidth + 1 || document.body.scrollWidth > doc.clientWidth + 1,
      controls: uniq,
      minControlHeight: uniq.length ? Math.min(...uniq.map(c => c.height)) : null,
      roomWords: ["ห้องเรียน", "ความจุห้อง", "ยังไม่ระบุห้อง", "Room report", "Room"].filter(w => text.includes(w)),
      metrics: [...document.querySelectorAll(".yc-metric")].map(el => ({ label: norm(el.querySelector(".yc-metric__label")?.textContent), value: norm(el.querySelector(".yc-metric__value")?.textContent), sub: norm(el.querySelector(".yc-metric__sub")?.textContent) })),
    };
  });
}
async function focusRingCheck(page, labelPart) {
  const target = page.getByRole("button", { name: new RegExp(labelPart) }).first();
  await target.waitFor({ timeout: 15000 });
  await target.focus();
  return target.evaluate(el => {
    const cs = getComputedStyle(el);
    return { text: (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, boxShadow: cs.boxShadow, tag: el.tagName.toLowerCase(), matchesFocusVisible: el.matches(":focus-visible") };
  });
}
async function apiLogin(account) {
  psql("delete from staff_login_limits;");
  const response = await fetch(`${API}/v1/staff/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN }, body: JSON.stringify({ username: `pixel215.${account}`, password: PW[account] }) });
  const body = await response.json();
  return body.accessToken;
}
async function apiGet(path, token) {
  const headers = { Origin: ORIGIN };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { headers });
  const bytes = Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: Object.fromEntries(response.headers.entries()), bytes };
}

const browserChromium = await chromium.launch({ headless: true });
const browserWebkit = await webkit.launch({ headless: true });
const engines = { chromium: browserChromium, webkit: browserWebkit };

// ---------- V1 / V4: BEFORE and AFTER full-page screenshots + measurements ----------
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const vp = [w, h];
  const tag = `${w}x${h}`;
  // BEFORE (Chromium, baseline main): workshops (admissions) + reports (combined)
  {
    const b = engines.chromium;
    const s = await newSession(b, BEFORE, "admissions", vp);
    await goto(s.page, `${BEFORE}/staff/workshops`, "Workshop และห้องเรียน");
    const info = await pageInfo(s.page);
    beforeMetrics[`workshops-${tag}`] = info;
    check(`BEFORE workshops ${tag}: baseline shows room title and room copy`, info.title === "Workshop และห้องเรียน" && info.text.includes("ความจุห้องรวม") && info.text.includes("ยังไม่ระบุห้อง"), `title=${info.title}; roomWords=${info.roomWords.join("|")}; overflow=${info.overflow} (${info.scrollWidth}/${info.clientWidth})`);
    await shot(s.page, `before-staff-workshops-${tag}`, { page: "/staff/workshops", state: "baseline main: room card, room note, per-row ยังไม่ระบุห้อง", viewport: tag, engine: "chromium" });
    await s.context.close();
  }
  {
    const b = engines.chromium;
    const s = await newSession(b, BEFORE, "combined", vp);
    await goto(s.page, `${BEFORE}/staff/reports`, "รายงานสรุป");
    await waitReports(s.page, ["ส่งออกรายชื่อผู้ยืนยันแล้ว", "ดาวน์โหลดรายงานการเงิน"]);
    const info = await pageInfo(s.page);
    beforeMetrics[`reports-${tag}`] = info;
    check(`BEFORE reports ${tag}: no workshop roster export yet; Finance + Name Tag remain`, !info.text.includes("รายชื่อผู้เข้าร่วม Workshop") && info.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && info.text.includes("ดาวน์โหลดรายงานการเงิน"), `hasRoster=${info.text.includes("รายชื่อผู้เข้าร่วม Workshop")}; hasRoomReport=${info.text.includes("Room report")}; overflow=${info.overflow} (${info.scrollWidth}/${info.clientWidth})`);
    await shot(s.page, `before-staff-reports-${tag}`, { page: "/staff/reports", state: "baseline main: Name Tag + Finance report only", viewport: tag, engine: "chromium" });
    await s.context.close();
  }

  for (const [engineName, b] of Object.entries(engines)) {
    // AFTER workshops (admissions)
    {
      const s = await newSession(b, AFTER, "admissions", vp);
      await goto(s.page, `${AFTER}/staff/workshops`, "Workshop และยอดจอง");
      await s.page.getByRole("heading", { name: "ยอดจองและที่ว่าง" }).waitFor({ timeout: 20000 });
      const info = await pageInfo(s.page);
      const rows = await s.page.locator("[data-workshop]").allTextContents();
      afterMetrics[`workshops-${tag}-${engineName}`] = { ...info, rows: rows.map(r => r.replace(/\s+/g, " ").trim()) };
      check(`V1 ${engineName} ${tag} workshops: title/nav/heading = Workshop และยอดจอง + ยอดจองและที่ว่าง`, info.title === "Workshop และยอดจอง" && info.headings.includes("ยอดจองและที่ว่าง") && info.text.includes("Workshop และยอดจอง"), `title=${info.title}; headings=${info.headings.join("|")}`);
      check(`V1 ${engineName} ${tag} workshops: zero room wording in rendered DOM`, info.roomWords.length === 0 && !/ห้องเรียน|ความจุห้อง|ยังไม่ระบุห้อง|Room/.test(info.text), `roomWords=${info.roomWords.join("|")}`);
      check(`V1 ${engineName} ${tag} workshops: booking/quota metrics and rows`, JSON.stringify(info.metrics.map(m => m.label)) === JSON.stringify(["จองแล้ว", "ยืนยันแล้ว", "รอตรวจ", "วิชาเต็ม"]) && info.metrics[0].value.startsWith("2") && info.metrics[1].value.startsWith("2") && info.metrics[2].value.startsWith("0") && rows.length === 2 && rows[0].includes("1 จาก 100 คน") && rows[0].includes("99") && rows[1].includes("1 จาก 100 คน") && info.text.includes("วิชาละไม่เกิน 100 คน") && info.text.includes("วิธีอ่านยอดจอง"), `metrics=${JSON.stringify(info.metrics)}; rows=${JSON.stringify(rows.map(r => r.replace(/\s+/g, " ").trim()))}`);
      check(`V4 ${engineName} ${tag} workshops: no horizontal overflow`, !info.overflow && info.scrollWidth === info.clientWidth, `${info.scrollWidth}/${info.clientWidth}`);
      check(`V4 ${engineName} ${tag} workshops: controls >=44px high`, info.controls.length > 0 && info.controls.every(c => c.height >= 44), JSON.stringify(info.controls));
      // Round selector switches to round 2 with its two workshops
      if (engineName === "chromium" && w === 1440) {
        await s.page.locator("select").first().selectOption("thyc215-round-2");
        await s.page.waitForFunction(() => document.body.innerText.includes("วิชาทดสอบ 2A"), null, { timeout: 10000 });
        const round2 = (await s.page.locator("[data-workshop]").allTextContents()).map(r => r.replace(/\s+/g, " ").trim());
        check(`V1 chromium ${tag} workshops: round selector shows round 2 workshops`, round2.length === 2 && round2[0].includes("วิชาทดสอบ 2A") && round2[1].includes("วิชาทดสอบ 2B"), JSON.stringify(round2));
        await s.page.locator("select").first().selectOption("thyc215-round-1");
        await s.page.waitForFunction(() => document.body.innerText.includes("วิชาทดสอบ 1A"), null, { timeout: 10000 });
      }
      if (w === 390 && engineName === "chromium") {
        await s.page.getByRole("button", { name: "เพิ่มเติม" }).click();
        const dialog = s.page.getByRole("dialog", { name: "เมนูเพิ่มเติม" });
        await dialog.waitFor({ timeout: 5000 });
        const dialogText = (await dialog.innerText()).replace(/\s+/g, " ");
        check(`V1 ${engineName} ${tag} workshops: mobile More sheet shows Workshop และยอดจอง`, dialogText.includes("Workshop และยอดจอง"), dialogText.slice(0, 200));
        await s.page.keyboard.press("Escape");
        await sleep(150);
      }
      const focus = await focusRingCheck(s.page, "รีเฟรช");
      check(`V4 ${engineName} ${tag} workshops: keyboard focus ring visible`, !!focus && focus.outlineStyle !== "none" && parseFloat(focus.outlineWidth) >= 2, JSON.stringify(focus));
      if (engineName === "chromium") await shot(s.page, `after-staff-workshops-${tag}`, { page: "/staff/workshops", state: "rooms removed; title Workshop และยอดจอง; booking/quota metrics and 2 seeded workshops", viewport: tag, engine: engineName, measured: { title: info.title, overflow: info.overflow, scrollWidth: info.scrollWidth, clientWidth: info.clientWidth, controls: info.controls, metrics: info.metrics, rooms: info.roomWords.length } });
      await s.context.close();
    }

    // AFTER reports (combined admissions+finance: all legacy exports plus the new roster export)
    {
      const s = await newSession(b, AFTER, "combined", vp);
      await goto(s.page, `${AFTER}/staff/reports`, "รายงานสรุป");
      await waitReports(s.page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop", "ส่งออกรายชื่อผู้ยืนยันแล้ว", "ดาวน์โหลดรายงานการเงิน"]);
      const info = await pageInfo(s.page);
      afterMetrics[`reports-${tag}-${engineName}`] = info;
      const hasSection = await s.page.getByRole("heading", { name: "รายชื่อผู้เข้าร่วม Workshop" }).isVisible();
      const rosterButton = s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" });
      const hasDesc = info.text.includes("เฉพาะผู้สมัครที่อนุมัติแล้วและยืนยันที่นั่งในวิชานั้น · ใช้ส่งต่อทีมวิชาการ");
      check(`W2 ${engineName} ${tag} reports: workshop roster section + description visible`, hasSection && await rosterButton.isVisible() && hasDesc, `section=${hasSection}; desc=${hasDesc}`);
      check(`W3 ${engineName} ${tag} reports: Name Tag + Finance report preserved, no Room report`, info.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && info.text.includes("ดาวน์โหลดรายงานการเงิน") && !info.text.includes("Room report"), `nameTag=${info.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว")}; finance=${info.text.includes("ดาวน์โหลดรายงานการเงิน")}; roomReport=${info.text.includes("Room report")}`);
      check(`V4 ${engineName} ${tag} reports: no horizontal overflow`, !info.overflow && info.scrollWidth === info.clientWidth, `${info.scrollWidth}/${info.clientWidth}`);
      check(`V4 ${engineName} ${tag} reports: controls >=44px high`, info.controls.length > 0 && info.controls.every(c => c.height >= 44), JSON.stringify(info.controls));
      const focus = await focusRingCheck(s.page, "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop");
      check(`V4 ${engineName} ${tag} reports: keyboard focus ring visible on roster export`, !!focus && focus.outlineStyle !== "none" && parseFloat(focus.outlineWidth) >= 2, JSON.stringify(focus));
      if (engineName === "chromium") await shot(s.page, `after-staff-reports-${tag}`, { page: "/staff/reports", state: "combined roles: Workshop roster section added; Name Tag and Finance report preserved; no Room report", viewport: tag, engine: engineName, measured: { title: info.title, sections: info.headings, overflow: info.overflow, scrollWidth: info.scrollWidth, clientWidth: info.clientWidth, controls: info.controls } });
      await s.context.close();
    }
  }
}

// ---------- Finance-only denial + screenshots (Chromium, both viewports) ----------
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const tag = `${w}x${h}`;
  const s = await newSession(browserChromium, AFTER, "finance", [w, h]);
  await goto(s.page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(s.page, ["ดาวน์โหลดรายงานการเงิน"]);
  const info = await pageInfo(s.page);
  afterMetrics[`reports-finance-only-${tag}`] = info;
  check(`W2 finance-only ${tag}: no workshop roster section/button/description`, !info.text.includes("รายชื่อผู้เข้าร่วม Workshop") && !info.text.includes("เฉพาะผู้สมัครที่อนุมัติแล้วและยืนยันที่นั่งในวิชานั้น") && (await s.page.getByRole("button", { name: /รายชื่อผู้เข้าร่วม Workshop/ }).count()) === 0, `textHasRoster=${info.text.includes("รายชื่อผู้เข้าร่วม Workshop")}`);
  check(`W3 finance-only ${tag}: Finance report visible, Name Tag hidden, no Room report`, info.text.includes("ดาวน์โหลดรายงานการเงิน") && !info.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && !info.text.includes("Room report"), `finance=${info.text.includes("ดาวน์โหลดรายงานการเงิน")}; nameTag=${info.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว")}`);
  await shot(s.page, `after-staff-reports-finance-only-${tag}`, { page: "/staff/reports", state: "finance-only: no workshop roster section; Finance report remains", viewport: tag, engine: "chromium" });
  await s.context.close();

  const f = await newSession(browserChromium, AFTER, "finance", [w, h]);
  await goto(f.page, `${AFTER}/staff/workshops`, "Workshop");
  await sleep(500);
  const finfo = await pageInfo(f.page);
  check(`W1 finance-only ${tag}: /staff/workshops denied, no workshop rows`, finfo.text.includes("หน้า Workshop และยอดจองสำหรับฝ่ายรับสมัครเท่านั้น") && finfo.roomWords.length === 0 && (await f.page.locator("[data-workshop]").count()) === 0 && !finfo.text.includes("วิชาทดสอบ"), finfo.text.replace(/\s+/g, " ").slice(0, 240));
  await f.context.close();
}

// ---------- V2: direct API contract + real CSV download from the UI ----------
const apiAdmissions = await apiLogin("admissions");
const apiFinance = await apiLogin("finance");
const apiCombined = await apiLogin("combined");
const rosterApi = await apiGet("/v1/staff/reports/workshop-rosters.csv", apiAdmissions);
writeFileSync(`${OUT}/workshop-rosters-api.csv`, rosterApi.bytes);
const rosterText = rosterApi.bytes.subarray(3).toString("utf8");
const rosterLines = rosterText.trim().split(/\r?\n/);
const header = rosterLines[0].split(",");
const seededRows = Number(psql("select count(*) from workshop_seats s join registration_applications a on a.user_id=s.user_id and a.status='Approved' join workshop_rounds r on r.id=s.round_id join workshops w on w.id=s.workshop_id and w.round_id=s.round_id where s.status='Confirmed' and s.round_id like 'thyc215-%';"));
check("W2 API contract: GET /v1/staff/reports/workshop-rosters.csv admissions 200 text/csv attachment", rosterApi.status === 200 && /^text\/csv/i.test(rosterApi.headers["content-type"] || "") && /filename="?yc-workshop-rosters\.csv"?/.test(rosterApi.headers["content-disposition"] || ""), `status=${rosterApi.status}; content-type=${rosterApi.headers["content-type"]}; disposition=${rosterApi.headers["content-disposition"]}`);
check("W2 API CSV: UTF-8 BOM + 11-column header + 4 rows matching DB seed", rosterApi.bytes[0] === 0xef && rosterApi.bytes[1] === 0xbb && rosterApi.bytes[2] === 0xbf && header.length === 11 && rosterLines.length === 5 && seededRows === 4 && rosterLines[0] === "round_id,round_name,starts_at,ends_at,workshop_id,workshop_name,reference_code,first_name,last_name,nickname,church" && rosterText.includes("thyc215-r1-w1") && rosterText.includes("thyc215-r1-w2") && rosterText.includes("thyc215-r2-w1") && rosterText.includes("thyc215-r2-w2") && rosterText.includes("2150000001") && rosterText.includes("2150000002"), `bom=${rosterApi.bytes.subarray(0,3).toString("hex")}; headerCols=${header.length}; dataRows=${rosterLines.length - 1}; dbSeededRows=${seededRows}; header=${rosterLines[0]}; sha256=${sha256(rosterApi.bytes)}`);
check("W2 API authz: finance-only roster request is 403 and anonymous is 401", (await apiGet("/v1/staff/reports/workshop-rosters.csv", apiFinance)).status === 403 && (await apiGet("/v1/staff/reports/workshop-rosters.csv")).status === 401);
const q400 = [];
for (const q of ["?q=", "?status=Approved", "?page=1", "?unknown=1"]) q400.push({ q, status: (await apiGet(`/v1/staff/reports/workshop-rosters.csv${q}`, apiAdmissions)).status });
check("W2 API contract: any query string on workshop-rosters is 400", q400.every(x => x.status === 400), JSON.stringify(q400));

// Real Chromium download at 1440x900 (admissions-only), capture network + download file, compare to direct API bytes.
{
  const s = await newSession(browserChromium, AFTER, "admissions", [1440, 900]);
  await goto(s.page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(s.page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
  const rosterButton = s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" });
  const reqPromise = s.page.waitForRequest(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  const respPromise = s.page.waitForResponse(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  const dlPromise = s.page.waitForEvent("download");
  await rosterButton.click();
  const [req, resp, download] = await Promise.all([reqPromise, respPromise, dlPromise]);
  const downloadedPath = await download.path();
  const downloaded = readFileSync(downloadedPath);
  const respBytes = Buffer.from(await resp.body());
  const suggested = download.suggestedFilename();
  writeFileSync(`${OUT}/workshop-rosters-downloaded.csv`, downloaded);
  check("W2 real-click download: GET /v1/staff/reports/workshop-rosters.csv with no query string", req.method() === "GET" && req.url() === `${API}/v1/staff/reports/workshop-rosters.csv` && !req.url().includes("?"), `${req.method()} ${req.url()}`);
  check("W2 real-click download: filename yc-workshop-rosters.csv and HTTP 200 text/csv", suggested === "yc-workshop-rosters.csv" && resp.status() === 200 && /^text\/csv/i.test(resp.headers()["content-type"] || ""), `filename=${suggested}; status=${resp.status()}; content-type=${resp.headers()["content-type"]}`);
  const respComparable = respBytes[0] === 0xef && respBytes[1] === 0xbb && respBytes[2] === 0xbf ? respBytes : Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), respBytes]);
  check("W2 real-click download: bytes equal browser response, direct API response and direct fetch (BOM/header/rows)", Buffer.compare(downloaded, respComparable) === 0 && Buffer.compare(downloaded, rosterApi.bytes) === 0 && downloaded[0] === 0xef && downloaded[1] === 0xbb && downloaded[2] === 0xbf && downloaded.subarray(3).toString("utf8").trim().split(/\r?\n/).length === 5, `download=${downloaded.length}b sha256=${sha256(downloaded)}; browserResp=${respBytes.length}b (playwright decoded body; comparable with BOM=${respComparable.length}b); api=${rosterApi.bytes.length}b; equalApi=${Buffer.compare(downloaded, rosterApi.bytes) === 0}; equalBrowser=${Buffer.compare(downloaded, respComparable) === 0}`);
  const notice = await s.page.locator(".yc-note--success").innerText().catch(() => "");
  check("W2 real-click download: success notice appears and button re-enabled", notice.includes("เตรียมไฟล์รายชื่อผู้เข้าร่วม Workshop สำเร็จ") && !(await rosterButton.isDisabled()), notice.replace(/\s+/g, " ").slice(0, 160));
  await shot(s.page, "after-staff-reports-roster-success-1440x900", { page: "/staff/reports", state: "after real roster export click: success notice visible", viewport: "1440x900", engine: "chromium" });
  await s.context.close();
}

// Pending state: delay the real request and verify buttons disabled + loading label while waiting.
{
  const s = await newSession(browserChromium, AFTER, "admissions", [1440, 900]);
  await goto(s.page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(s.page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
  let routed = 0;
  await s.page.route("**/v1/staff/reports/workshop-rosters.csv", async route => { routed++; await sleep(900); await route.continue(); });
  const dlPromise = s.page.waitForEvent("download");
  const respPromise = s.page.waitForResponse(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  await s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).click();
  await sleep(250);
  const pending = await s.page.evaluate(() => {
    const norm = s => (s || "").replace(/\s+/g, " ").trim();
    const buttons = [...document.querySelectorAll("main button")].map(b => ({ text: norm(b.textContent), disabled: b.disabled })).filter(b => /ดาวน์โหลด|ส่งออก|กำลังเตรียมไฟล์/.test(b.text));
    return { buttons, busyText: norm(document.body.innerText).includes("กำลังเตรียมไฟล์…") };
  });
  check("W2 pending: roster button disabled + กำลังเตรียมไฟล์… while request in flight; other exports disabled too", pending.busyText && pending.buttons.length >= 2 && pending.buttons.some(b => b.text === "กำลังเตรียมไฟล์…" && b.disabled) && pending.buttons.every(b => b.disabled), JSON.stringify(pending));
  await shot(s.page, "after-staff-reports-roster-pending-1440x900", { page: "/staff/reports", state: "pending export: buttons disabled, กำลังเตรียมไฟล์…", viewport: "1440x900", engine: "chromium" });
  const [dl] = await Promise.all([dlPromise, respPromise]);
  check("W2 pending: delayed real request completes with yc-workshop-rosters.csv and re-enables button", routed === 1 && dl.suggestedFilename() === "yc-workshop-rosters.csv" && !(await s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).isDisabled()));
  await s.page.unroute("**/v1/staff/reports/workshop-rosters.csv");
  await s.context.close();
}

// Error state: 500 response shows alert, never leaves pending stuck; retry succeeds.
{
  const s = await newSession(browserChromium, AFTER, "admissions", [1440, 900]);
  await goto(s.page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(s.page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
  let downloadFired = 0;
  s.page.on("download", () => downloadFired++);
  await s.page.route("**/v1/staff/reports/workshop-rosters.csv", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "synthetic 500 for THYC-215 error state" }) }));
  await s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).click();
  await s.page.getByRole("alert").waitFor({ timeout: 10000 });
  await sleep(200);
  const errState = await s.page.evaluate(() => {
    const norm = s => (s || "").replace(/\s+/g, " ").trim();
    const alert = document.querySelector('[role="alert"]');
    const button = [...document.querySelectorAll("main button")].find(b => norm(b.textContent).includes("รายชื่อผู้เข้าร่วม Workshop"));
    return { alert: norm(alert?.textContent), buttonText: norm(button?.textContent), disabled: button?.disabled, successShown: !!document.querySelector(".yc-note--success") };
  });
  check("W2 error: 500 shows alert, roster button returns to normal/enabled and no false success", errState.alert.includes("ดาวน์โหลดไม่สำเร็จ") && errState.buttonText === "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" && errState.disabled === false && !errState.successShown && downloadFired === 0, JSON.stringify(errState));
  await shot(s.page, "after-staff-reports-roster-error-1440x900", { page: "/staff/reports", state: "500 error: alert shown, button re-enabled, no download", viewport: "1440x900", engine: "chromium" });
  await s.page.unroute("**/v1/staff/reports/workshop-rosters.csv");
  const dlPromise = s.page.waitForEvent("download");
  await s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).click();
  const dl = await dlPromise;
  const notice = await s.page.locator(".yc-note--success").innerText().catch(() => "");
  check("W2 error recovery: retry after error downloads yc-workshop-rosters.csv and shows success", dl.suggestedFilename() === "yc-workshop-rosters.csv" && notice.includes("เตรียมไฟล์รายชื่อผู้เข้าร่วม Workshop สำเร็จ") && !(await s.page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).isDisabled()), notice.replace(/\s+/g, " ").slice(0, 160));
  await s.context.close();
}

// W3: combined role Finance report + Name Tag still call the original endpoints and download original filenames.
{
  const s = await newSession(browserChromium, AFTER, "combined", [1440, 900]);
  await goto(s.page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(s.page, ["ส่งออกรายชื่อผู้ยืนยันแล้ว", "ดาวน์โหลดรายงานการเงิน"]);
  const cases = [
    { button: "ส่งออกรายชื่อผู้ยืนยันแล้ว", suffix: "/v1/staff/reports/name-tags.csv?q=", filename: "yc-name-tags.csv", notice: "เตรียมไฟล์รายชื่อสำหรับป้ายชื่อสำเร็จ" },
    { button: "ดาวน์โหลดรายงานการเงิน", suffix: "/v1/staff/reports/finance.csv?q=", filename: "yc-finance.csv", notice: "เตรียมไฟล์รายงานการเงินสำเร็จ" },
  ];
  for (const c of cases) {
    const reqPromise = s.page.waitForRequest(r => r.url().includes("/v1/staff/reports/"));
    const respPromise = s.page.waitForResponse(r => r.url().includes("/v1/staff/reports/"));
    const dlPromise = s.page.waitForEvent("download");
    await s.page.getByRole("button", { name: c.button }).click();
    const [req, resp, dl] = await Promise.all([reqPromise, respPromise, dlPromise]);
    const notice = await s.page.locator(".yc-note--success").innerText().catch(() => "");
    check(`W3 ${c.button}: original endpoint ${c.suffix} + filename ${c.filename} + success notice`, req.method() === "GET" && req.url() === `${API}${c.suffix}` && resp.status() === 200 && dl.suggestedFilename() === c.filename && notice.includes(c.notice), `${req.method()} ${req.url()}; status=${resp.status()}; file=${dl.suggestedFilename()}; notice=${notice.replace(/\s+/g, " ").slice(0, 80)}`);
  }
  await s.context.close();
}

// ---------- assemble ----------
for (const ctx of contexts) await ctx.close().catch(() => {});
await browserChromium.close();
await browserWebkit.close();
const passed = checks.filter(c => c.ok).length;
const failed = checks.length - passed;
manifest.finishedAt = new Date().toISOString();
manifest.summary = { total: checks.length, passed, failed };
writeFileSync(`${OUT}/verify-manifest.json`, JSON.stringify(manifest, null, 2));
console.log(`\nSUMMARY ${passed}/${checks.length} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
