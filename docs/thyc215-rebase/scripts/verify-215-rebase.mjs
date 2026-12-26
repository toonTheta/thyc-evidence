// THYC-215 real-app verification AFTER rebase onto origin/main 038a01f8.
// BEFORE = production build of origin/main 038a01f8 on 127.0.0.1:4261.
// AFTER  = production build of tested head (fix/thyc-215-workshop-rosters-export) on 127.0.0.1:4260.
// API    = local build of THYC-214 PR #80 d22d494 on 127.0.0.1:18230 (separate instance, same DB
//          isolated registration_thyc215_rebase on PostgreSQL 127.0.0.1:55741 (THYC-214 seed, 153 eligible rows)).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-982b23b6-ae3a-40e6-8762-7585bad8a183/worktrees/thyc215-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";

const OUT = process.env.OUT || "/Users/siradanaisutin/OpenBot/Agents/agent-982b23b6-ae3a-40e6-8762-7585bad8a183/evidence/thyc215-rebase";
mkdirSync(OUT, { recursive: true });
const BEFORE = process.env.BEFORE || "http://127.0.0.1:4261";
const AFTER = process.env.AFTER || "http://127.0.0.1:4260";
const API = process.env.API || "http://127.0.0.1:18230";
const WEB_SHA = process.env.WEB_SHA || "PENDING";
const BASE_SHA = process.env.BASE_SHA || "038a01f8d639f5165839120f7293b9b1152db4e8";
const API_SHA = process.env.API_SHA || "d22d494a685dab2cac79d59753b83fefbf3910aa";
const TMP = "/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode";
const PSQL = "/opt/homebrew/opt/postgresql@17/bin/psql";
const ENV = "local production builds BEFORE 038a01f8 :4261 / AFTER " + WEB_SHA + " :4260; local API d22d494 :18230 (same binary/env as :18215, own port + CORS for :4260/:4261); isolated synthetic PostgreSQL registration_thyc215_rebase :55741 (own DB on the same cluster; schema cloned from migrated registration_feature_test + THYC-214 seed SQL; 153 eligible rows, 2 rounds / 3 workshops; shared registration_feature_test was emptied externally at 15:48)";
const ORIGIN = AFTER;
const PW = JSON.parse(readFileSync(`${TMP}/thyc215-rebase-pw.json`, "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [];
const shots = [];
const beforeMetrics = {};
const afterMetrics = {};
const downloads = {};
const manifest = { ticket: "THYC-215", webSha: WEB_SHA, baseSha: BASE_SHA, apiSha: API_SHA, beforeUrl: BEFORE, afterUrl: AFTER, apiUrl: API, env: ENV, startedAt: new Date().toISOString(), checks, shots, beforeMetrics, afterMetrics, downloads };
function check(name, ok, detail = "") {
  const item = { name, ok: !!ok, detail: typeof detail === "string" ? detail.slice(0, 2000) : JSON.stringify(detail).slice(0, 2000) };
  checks.push(item);
  console.log(item.ok ? "PASS" : "FAIL", name, item.detail ? `:: ${item.detail}` : "");
}
function psql(sql) {
  return execFileSync(PSQL, ["-h", "127.0.0.1", "-p", "55741", "-U", "postgres", "-d", "registration_thyc215_rebase", "-Atc", sql], { encoding: "utf8", env: { ...process.env, LC_ALL: "C", LANG: "C", PGCONNECT_TIMEOUT: "5" } }).trim();
}
function sha256(buffer) { return createHash("sha256").update(buffer).digest("hex"); }
function parseCsv(text) {
  const rows = []; let row = []; let field = ""; let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  if (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "") rows.pop();
  return rows;
}
function csvSummary(buffer) {
  const bom = buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf;
  const text = (bom ? buffer.subarray(3) : buffer).toString("utf8");
  const rows = parseCsv(text);
  const header = rows[0] || [];
  const data = rows.slice(1);
  const expected = "round_id,round_name,starts_at,ends_at,workshop_id,workshop_name,reference_code,first_name,last_name,nickname,church".split(",");
  return {
    bytes: buffer.length, sha256: sha256(buffer), bom,
    header, headerCols: header.length, headerExact: JSON.stringify(header) === JSON.stringify(expected),
    dataRows: data.length, rowsCounted: rows.length - 1,
    timesPlus07: data.length > 0 && data.every(r => String(r[2] || "").endsWith("+07:00") && String(r[3] || "").endsWith("+07:00")),
    noEmailColumn: data.every(r => r.every(c => !String(c).includes("@"))),
    allRows11Cols: data.every(r => r.length === 11),
    workshops: [...new Set(data.map(r => r[5]))].sort(),
  };
}
async function redact(page) {
  await page.evaluate(() => {
    const email = /@example\.test/;
    for (const el of document.querySelectorAll("strong, span, p, div, a, li, td, dd")) {
      if (el.children.length === 0 && (email.test(el.textContent || "") || /00000000-0000-4000-8000-\d{12}/.test(el.textContent || ""))) el.style.filter = "blur(5px)";
    }
  });
}
async function shot(page, name, extra = {}) {
  await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 6000 }).catch(() => {});
  await redact(page);
  await page.evaluate(() => { const el = document.activeElement; if (el && el.blur) el.blur(); window.scrollTo(0, 0); });
  await sleep(200);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  shots.push({ file: `${name}.png`, scope: extra.scope || "after", webSha: extra.scope === "before" ? BASE_SHA : WEB_SHA, ...extra });
  console.log("SHOT", name);
}
async function login(browser, base, username, password, vp) {
  const context = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1, acceptDownloads: true });
  const page = await context.newPage();
  await page.goto(`${base}/staff/login`, { waitUntil: "domcontentloaded" });
  await page.locator("#staff-username").fill(username);
  await page.locator("#staff-current-password").fill(password);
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
async function apiLogin(username, password) {
  const response = await fetch(`${API}/v1/staff/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN }, body: JSON.stringify({ username, password }) });
  const body = await response.json();
  if (!response.ok) throw new Error(`login failed ${response.status} ${JSON.stringify(body).slice(0, 120)}`);
  return body.accessToken;
}
async function apiGet(path, token) {
  const headers = { Origin: ORIGIN, Accept: "text/csv, application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { headers });
  const bytes = Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: Object.fromEntries(response.headers.entries()), bytes };
}

// ---------- DB facts (read-only) ----------
const dbEligible = Number(psql("select count(*) from workshop_seats s join registration_applications a on a.user_id=s.user_id and a.status='Approved' join workshop_rounds r on r.id=s.round_id join workshops w on w.id=s.workshop_id and w.round_id=s.round_id join users u on u.id=s.user_id join registration_profiles p on p.user_id=s.user_id where s.status='Confirmed';"));
const dbRounds = psql("select r.id, r.name, r.open, r.published, count(w.id) from workshop_rounds r left join workshops w on w.round_id=r.id group by r.id order by r.id;").split("\n").map(l => l.split("|"));
const dbWorkshops = psql("select w.id, w.round_id, w.name, w.capacity, count(*) filter (where s.status='Confirmed'), count(*) filter (where s.status not in ('Confirmed','Cancelled')) from workshops w left join workshop_seats s on s.workshop_id=w.id and s.round_id=w.round_id group by w.id order by w.round_id, w.id;").split("\n").map(l => l.split("|"));
const dbStats = {
  eligible: dbEligible, rounds: dbRounds.length, workshops: dbWorkshops.length,
  byRound: Object.fromEntries(dbRounds.map(r => [r[0], { name: r[1], workshops: dbWorkshops.filter(w => w[1] === r[0]).map(w => ({ name: w[2], capacity: Number(w[3]), confirmed: Number(w[4]), pending: Number(w[5]) })) }])),
};
console.log("DB", JSON.stringify(dbStats));
writeFileSync(`${OUT}/db-facts.json`, JSON.stringify(dbStats, null, 2));

const browser = await chromium.launch({ headless: true });
const contexts = [];

// ---------- BEFORE (origin/main 038a01f8): workshops rooms + reports (admissions) ----------
{
  const s = await login(browser, BEFORE, "ivy214-admissions", PW.admissions, [1440, 900]);
  contexts.push(s.context);
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const tag = `${w}x${h}`;
    await s.page.setViewportSize({ width: w, height: h });
    await goto(s.page, `${BEFORE}/staff/workshops`, "Workshop และห้องเรียน");
    await sleep(500);
    const info = await pageInfo(s.page);
    beforeMetrics[`workshops-${tag}`] = info;
    const rows = (await s.page.locator("[data-workshop]").allTextContents()).map(r => r.replace(/\s+/g, " ").trim());
    check(`BEFORE workshops ${tag}: baseline main still shows room title, room card and room-less per-row copy`, info.title === "Workshop และห้องเรียน" && info.text.includes("ความจุห้องรวม") && info.text.includes("ยังไม่ระบุห้อง") && info.roomWords.includes("ห้องเรียน") && rows.length === dbStats.byRound.r1.workshops.length, `title=${info.title}; roomWords=${info.roomWords.join("|")}; rows=${rows.length}; overflow=${info.overflow} (${info.scrollWidth}/${info.clientWidth})`);
    await shot(s.page, `before-staff-workshops-${tag}`, { scope: "before", page: "/staff/workshops", state: "baseline main 038a01f8 (Admissions): room card, room note, per-row ยังไม่ระบุห้อง", viewport: tag, engine: "chromium" });

    await goto(s.page, `${BEFORE}/staff/reports`, "รายงานสรุป");
    await waitReports(s.page, ["ส่งออกรายชื่อผู้ยืนยันแล้ว"]);
    const rinfo = await pageInfo(s.page);
    beforeMetrics[`reports-admissions-${tag}`] = rinfo;
    check(`BEFORE reports ${tag}: admissions has Name Tag only; no workshop roster section/button`, !rinfo.text.includes("รายชื่อผู้เข้าร่วม Workshop") && rinfo.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && !rinfo.text.includes("Room report"), `hasRoster=${rinfo.text.includes("รายชื่อผู้เข้าร่วม Workshop")}; hasNameTag=${rinfo.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว")}; hasFinance=${rinfo.text.includes("ดาวน์โหลดรายงานการเงิน")}; overflow=${rinfo.overflow} (${rinfo.scrollWidth}/${rinfo.clientWidth})`);
    check(`BEFORE reports ${tag}: no horizontal overflow`, !rinfo.overflow && rinfo.scrollWidth === rinfo.clientWidth, `${rinfo.scrollWidth}/${rinfo.clientWidth}`);
    await shot(s.page, `before-staff-reports-admissions-${tag}`, { scope: "before", page: "/staff/reports", state: "baseline main 038a01f8 (Admissions): Name Tag export only, no workshop roster export", viewport: tag, engine: "chromium" });
  }
  await s.context.close();
}

// ---------- AFTER (tested head rebase): admissions flows ----------
const adm = await login(browser, AFTER, "ivy214-admissions", PW.admissions, [1440, 900]);
contexts.push(adm.context);
const page = adm.page;

for (const [w, h] of [[1440, 900], [390, 844]]) {
  const tag = `${w}x${h}`;
  await page.setViewportSize({ width: w, height: h });
  await goto(page, `${AFTER}/staff/workshops`, "Workshop และยอดจอง");
  await page.getByRole("heading", { name: "ยอดจองและที่ว่าง" }).waitFor({ timeout: 20000 });
  await sleep(300);
  const info = await pageInfo(page);
  const rows = (await page.locator("[data-workshop]").allTextContents()).map(r => r.replace(/\s+/g, " ").trim());
  afterMetrics[`workshops-${tag}`] = { ...info, rows };
  const round1 = dbStats.byRound.r1;
  const expBooked = round1.workshops.reduce((n, x) => n + x.confirmed + x.pending, 0);
  const expConfirmed = round1.workshops.reduce((n, x) => n + x.confirmed, 0);
  const expPending = round1.workshops.reduce((n, x) => n + x.pending, 0);
  check(`AFTER workshops ${tag}: title/heading = Workshop และยอดจอง + ยอดจองและที่ว่าง`, info.title === "Workshop และยอดจอง" && info.headings.includes("ยอดจองและที่ว่าง") && info.text.includes("Workshop และยอดจอง"), `title=${info.title}; headings=${info.headings.slice(0, 6).join("|")}`);
  check(`AFTER workshops ${tag}: zero room wording in rendered DOM`, info.roomWords.length === 0 && !/ห้องเรียน|ความจุของห้อง|ความจุห้อง|ยังไม่ระบุห้อง|Room/.test(info.text), `roomWords=${info.roomWords.join("|")}`);
  check(`AFTER workshops ${tag}: 4 cards จองแล้ว/ยืนยันแล้ว/รอตรวจ/วิชาเต็ม with DB-matching counts`, JSON.stringify(info.metrics.map(m => m.label)) === JSON.stringify(["จองแล้ว", "ยืนยันแล้ว", "รอตรวจ", "วิชาเต็ม"]) && info.metrics[0].value === `${expBooked}คน` && info.metrics[1].value === `${expConfirmed}คน` && info.metrics[2].value === `${expPending}คน`, `metrics=${JSON.stringify(info.metrics)}; DB r1 booked=${expBooked} confirmed=${expConfirmed} pending=${expPending}`);
  check(`AFTER workshops ${tag}: round 1 shows ${dbStats.byRound.r1.workshops.length} workshop rows (of ${dbStats.workshops} across ${dbStats.rounds} rounds: ${dbWorkshops.map(x => x[2]).join(", ")}) and note copy kept`, rows.length === dbStats.byRound.r1.workshops.length && rows.some(r => r.includes("Workshop A")) && rows.some(r => r.includes("Workshop B")) && info.text.includes("วิชาละไม่เกิน 100 คน") && info.text.includes("วิธีอ่านยอดจอง"), `rows=${rows.length}; sample=${rows.map(r => r.slice(0, 60)).join(" / ")}`);
  check(`AFTER workshops ${tag}: no horizontal overflow`, !info.overflow && info.scrollWidth === info.clientWidth, `${info.scrollWidth}/${info.clientWidth}`);
  check(`AFTER workshops ${tag}: controls >=44px high`, info.controls.length > 0 && info.controls.every(c => c.height >= 44), JSON.stringify(info.controls));
  if (w === 1440) {
    // Round selector -> round 2 (Workshop C only)
    const opts = await page.locator("select").first().locator("option").evaluateAll(os => os.map(o => ({ value: o.value, label: o.textContent.trim() })));
    const r2 = opts.find(o => /รอบที่ 2/.test(o.label));
    await page.locator("select").first().selectOption(r2.value);
    await page.waitForFunction(() => document.body.innerText.includes("Workshop C"), null, { timeout: 10000 });
    const rows2 = (await page.locator("[data-workshop]").allTextContents()).map(r => r.replace(/\s+/g, " ").trim());
    const info2 = await pageInfo(page);
    check(`AFTER workshops 1440x900: round selector switches to round 2 (Workshop C, room wording still absent)`, rows2.length === dbStats.byRound.r2.workshops.length && rows2[0].includes("Workshop C") && info2.roomWords.length === 0, `rounds=${opts.map(o => o.label).join("|")}; r2rows=${JSON.stringify(rows2.map(r => r.slice(0, 70)))}; roomWords=${info2.roomWords.join("|")}`);
    await shot(page, "after-staff-workshops-round2-1440x900", { page: "/staff/workshops", state: "round 2 selected: Workshop C; no room copy; 4 booking/quota cards", viewport: "1440x900", engine: "chromium" });
    await page.locator("select").first().selectOption(opts.find(o => /รอบที่ 1/.test(o.label)).value);
    await page.waitForFunction(() => document.body.innerText.includes("Workshop A"), null, { timeout: 10000 });
    await sleep(200);
  }
  if (w === 390) {
    await page.getByRole("button", { name: "เพิ่มเติม" }).click();
    const dialog = page.getByRole("dialog", { name: "เมนูเพิ่มเติม" });
    await dialog.waitFor({ timeout: 5000 });
    const dialogText = (await dialog.innerText()).replace(/\s+/g, " ");
    check(`AFTER workshops 390x844: mobile More sheet shows Workshop และยอดจอง`, dialogText.includes("Workshop และยอดจอง"), dialogText.slice(0, 220));
    await page.keyboard.press("Escape");
    await sleep(150);
  }
  const focus = await focusRingCheck(page, "รีเฟรช");
  check(`AFTER workshops ${tag}: keyboard focus ring visible`, !!focus && focus.outlineStyle !== "none" && parseFloat(focus.outlineWidth) >= 2, JSON.stringify(focus));
  await shot(page, `after-staff-workshops-${tag}`, { page: "/staff/workshops", state: "Admissions round 1: rooms removed; title Workshop และยอดจอง; booking/quota cards + 3 seeded workshops across 2 rounds", viewport: tag, engine: "chromium", measured: { title: info.title, overflow: info.overflow, scrollWidth: info.scrollWidth, clientWidth: info.clientWidth, controls: info.controls, metrics: info.metrics, rooms: info.roomWords.length } });

  // Reports as Admissions
  await goto(page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop", "ส่งออกรายชื่อผู้ยืนยันแล้ว"]);
  const rinfo = await pageInfo(page);
  afterMetrics[`reports-admissions-${tag}`] = rinfo;
  const hasSection = await page.getByRole("heading", { name: "รายชื่อผู้เข้าร่วม Workshop" }).isVisible();
  const rosterButton = page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" });
  const hasDesc = rinfo.text.includes("เฉพาะผู้สมัครที่อนุมัติแล้วและยืนยันที่นั่งในวิชานั้น · ใช้ส่งต่อทีมวิชาการ");
  check(`AFTER reports admissions ${tag}: workshop roster section + description visible`, hasSection && await rosterButton.isVisible() && hasDesc, `section=${hasSection}; desc=${hasDesc}`);
  check(`AFTER reports admissions ${tag}: Name Tag preserved, no Finance export (admissions-only account), no Room report`, rinfo.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && !rinfo.text.includes("ดาวน์โหลดรายงานการเงิน") && !rinfo.text.includes("Room report"), `nameTag=${rinfo.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว")}; finance=${rinfo.text.includes("ดาวน์โหลดรายงานการเงิน")}; roomReport=${rinfo.text.includes("Room report")}`);
  check(`AFTER reports admissions ${tag}: no horizontal overflow`, !rinfo.overflow && rinfo.scrollWidth === rinfo.clientWidth, `${rinfo.scrollWidth}/${rinfo.clientWidth}`);
  check(`AFTER reports admissions ${tag}: controls >=44px high, roster button ${rinfo.controls.find(c => c.text.includes("ผู้เข้าร่วม Workshop"))?.width}x${rinfo.controls.find(c => c.text.includes("ผู้เข้าร่วม Workshop"))?.height}`, rinfo.controls.length >= 2 && rinfo.controls.every(c => c.height >= 44), JSON.stringify(rinfo.controls));
  const rfocus = await focusRingCheck(page, "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop");
  check(`AFTER reports admissions ${tag}: keyboard focus ring visible on roster export`, !!rfocus && rfocus.outlineStyle !== "none" && parseFloat(rfocus.outlineWidth) >= 2, JSON.stringify(rfocus));
  await shot(page, `after-staff-reports-admissions-${tag}`, { page: "/staff/reports", state: "Admissions: Name Tag export + new Workshop roster export section/button/description; no Room report", viewport: tag, engine: "chromium", measured: { title: rinfo.title, overflow: rinfo.overflow, scrollWidth: rinfo.scrollWidth, clientWidth: rinfo.clientWidth, controls: rinfo.controls } });
}

// ---------- Real roster export clicks (Admissions, AFTER) ----------
const apiAdmissions = await apiLogin("ivy214-admissions", PW.admissions);
const apiFinance = await apiLogin("ivy214-finance", PW.finance);
const rosterApi = await apiGet("/v1/staff/reports/workshop-rosters.csv", apiAdmissions);
writeFileSync(`${OUT}/workshop-rosters-api.csv`, rosterApi.bytes);
const apiSummary = csvSummary(rosterApi.bytes);
downloads.api = apiSummary;
check("API contract: GET /v1/staff/reports/workshop-rosters.csv Admissions -> 200 text/csv attachment yc-workshop-rosters.csv", rosterApi.status === 200 && /^text\/csv/i.test(rosterApi.headers["content-type"] || "") && /filename="?yc-workshop-rosters\.csv"?/.test(rosterApi.headers["content-disposition"] || ""), `status=${rosterApi.status}; content-type=${rosterApi.headers["content-type"]}; disposition=${rosterApi.headers["content-disposition"]}`);
check(`API CSV: UTF-8 BOM + exact 11-column header + ${dbEligible} data rows matching DB eligible count`, apiSummary.bom && apiSummary.headerExact && apiSummary.headerCols === 11 && apiSummary.dataRows === dbEligible && apiSummary.allRows11Cols && apiSummary.timesPlus07 && apiSummary.noEmailColumn, `bytes=${apiSummary.bytes}; bom=${apiSummary.bom}; cols=${apiSummary.headerCols}; rows=${apiSummary.dataRows}; dbEligible=${dbEligible}; +07:00=${apiSummary.timesPlus07}; noEmail=${apiSummary.noEmailColumn}; sha256=${apiSummary.sha256}; header=${apiSummary.header.join(",")}; workshops=${apiSummary.workshops.join("|")}`);
const finDirect = await apiGet("/v1/staff/reports/workshop-rosters.csv", apiFinance);
const anonDirect = await apiGet("/v1/staff/reports/workshop-rosters.csv");
check("API authz: Finance -> 403 forbidden, no session -> 401 unauthenticated", finDirect.status === 403 && anonDirect.status === 401, `finance=${finDirect.status}; anon=${anonDirect.status}`);
const q400 = [];
for (const q of ["?q=x", "?status=Approved", "?page=1", "?foo=1"]) { const r = await apiGet(`/v1/staff/reports/workshop-rosters.csv${q}`, apiAdmissions); q400.push({ q, status: r.status }); }
check("API validation: any query string on workshop-rosters -> 400 invalid_request", q400.every(x => x.status === 400), JSON.stringify(q400));
const roomGone = await apiGet("/v1/staff/reports/room.csv", apiAdmissions);
check("API preserved: legacy /v1/staff/reports/room.csv still 404", roomGone.status === 404, `status=${roomGone.status}`);

// Real Chromium download at 1440x900
await page.setViewportSize({ width: 1440, height: 900 });
await goto(page, `${AFTER}/staff/reports`, "รายงานสรุป");
await waitReports(page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
{
  const rosterButton = page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" });
  const reqP = page.waitForRequest(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  const respP = page.waitForResponse(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  const dlP = page.waitForEvent("download");
  await rosterButton.click();
  const [req, resp, download] = await Promise.all([reqP, respP, dlP]);
  const downloaded = readFileSync(await download.path());
  const respBytes = Buffer.from(await resp.body());
  const respComparable = respBytes[0] === 0xef && respBytes[1] === 0xbb && respBytes[2] === 0xbf ? respBytes : Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), respBytes]);
  const dlSummary = csvSummary(downloaded);
  writeFileSync(`${OUT}/workshop-rosters-downloaded.csv`, downloaded);
  downloads.ui1440 = { ...dlSummary, filename: download.suggestedFilename(), requestUrl: req.url(), requestMethod: req.method(), status: resp.status(), contentType: resp.headers()["content-type"] };
  check("W2 real click 1440x900: GET /v1/staff/reports/workshop-rosters.csv with no query string", req.method() === "GET" && req.url() === `${API}/v1/staff/reports/workshop-rosters.csv` && !req.url().includes("?"), `${req.method()} ${req.url()}`);
  check("W2 real click 1440x900: downloaded filename yc-workshop-rosters.csv, HTTP 200 text/csv", download.suggestedFilename() === "yc-workshop-rosters.csv" && resp.status() === 200 && /^text\/csv/i.test(resp.headers()["content-type"] || ""), `filename=${download.suggestedFilename()}; status=${resp.status()}; content-type=${resp.headers()["content-type"]}`);
  check(`W2 real click 1440x900: downloaded CSV has BOM, 11 columns, ${dbEligible} data rows, +07:00, no email, byte-identical to API`, dlSummary.bom && dlSummary.headerExact && dlSummary.dataRows === dbEligible && dlSummary.timesPlus07 && dlSummary.noEmailColumn && Buffer.compare(downloaded, rosterApi.bytes) === 0, `downloaded=${downloaded.length}b sha256=${dlSummary.sha256}; api=${rosterApi.bytes.length}b sha256=${apiSummary.sha256}; equalApi=${Buffer.compare(downloaded, rosterApi.bytes) === 0}; equalBrowserResp=${Buffer.compare(downloaded, respComparable) === 0}; rows=${dlSummary.dataRows}; cols=${dlSummary.headerCols}`);
  const notice = await page.locator(".yc-note--success").innerText().catch(() => "");
  check("W2 real click 1440x900: success notice shown and button re-enabled", notice.includes("เตรียมไฟล์รายชื่อผู้เข้าร่วม Workshop สำเร็จ") && !(await rosterButton.isDisabled()), notice.replace(/\s+/g, " ").slice(0, 160));
  await shot(page, "after-staff-reports-roster-success-1440x900", { page: "/staff/reports", state: "after real roster export click: success notice, button re-enabled, yc-workshop-rosters.csv downloaded (153 rows)", viewport: "1440x900", engine: "chromium", measured: { downloadedBytes: downloaded.length, rows: dlSummary.dataRows, cols: dlSummary.headerCols, sha256: dlSummary.sha256 } });
}

// Real click at 390x844
await page.setViewportSize({ width: 390, height: 844 });
await goto(page, `${AFTER}/staff/reports`, "รายงานสรุป");
await waitReports(page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
{
  const rosterButton = page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" });
  const dlP = page.waitForEvent("download");
  const respP = page.waitForResponse(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  await rosterButton.click();
  const [download, resp] = await Promise.all([dlP, respP]);
  const downloaded = readFileSync(await download.path());
  const dlSummary = csvSummary(downloaded);
  downloads.ui390 = { ...dlSummary, filename: download.suggestedFilename(), status: resp.status() };
  check(`W2 real click 390x844: downloads yc-workshop-rosters.csv with ${dbEligible} rows / 11 cols, equal to API`, download.suggestedFilename() === "yc-workshop-rosters.csv" && dlSummary.dataRows === dbEligible && dlSummary.headerCols === 11 && Buffer.compare(downloaded, rosterApi.bytes) === 0, `filename=${download.suggestedFilename()}; bytes=${downloaded.length}; rows=${dlSummary.dataRows}; equalApi=${Buffer.compare(downloaded, rosterApi.bytes) === 0}`);
  const notice = await page.locator(".yc-note--success").innerText().catch(() => "");
  check("W2 real click 390x844: success notice shown and button re-enabled", notice.includes("เตรียมไฟล์รายชื่อผู้เข้าร่วม Workshop สำเร็จ") && !(await rosterButton.isDisabled()), notice.replace(/\s+/g, " ").slice(0, 160));
  await shot(page, "after-staff-reports-roster-success-390x844", { page: "/staff/reports", state: "after real roster export click on mobile: success notice, yc-workshop-rosters.csv downloaded (153 rows)", viewport: "390x844", engine: "chromium", measured: { downloadedBytes: downloaded.length, rows: dlSummary.dataRows, cols: dlSummary.headerCols, sha256: dlSummary.sha256 } });
}

// Pending state (1440)
await page.setViewportSize({ width: 1440, height: 900 });
await goto(page, `${AFTER}/staff/reports`, "รายงานสรุป");
await waitReports(page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
{
  let routed = 0;
  await page.route("**/v1/staff/reports/workshop-rosters.csv", async route => { routed++; await sleep(900); await route.continue(); });
  const dlP = page.waitForEvent("download");
  const respP = page.waitForResponse(r => r.url().includes("/v1/staff/reports/workshop-rosters.csv"));
  await page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).click();
  await sleep(250);
  const pending = await page.evaluate(() => {
    const norm = s => (s || "").replace(/\s+/g, " ").trim();
    const buttons = [...document.querySelectorAll("main button")].map(b => ({ text: norm(b.textContent), disabled: b.disabled })).filter(b => /ดาวน์โหลด|ส่งออก|กำลังเตรียมไฟล์/.test(b.text));
    return { buttons, busyText: norm(document.body.innerText).includes("กำลังเตรียมไฟล์…") };
  });
  check("W2 pending 1440x900: button disabled + กำลังเตรียมไฟล์… while real request in flight, other export disabled too", pending.busyText && pending.buttons.length >= 2 && pending.buttons.some(b => b.text === "กำลังเตรียมไฟล์…" && b.disabled) && pending.buttons.every(b => b.disabled), JSON.stringify(pending));
  await shot(page, "after-staff-reports-roster-pending-1440x900", { page: "/staff/reports", state: "pending export (real request delayed 900ms): buttons disabled, กำลังเตรียมไฟล์…", viewport: "1440x900", engine: "chromium" });
  const [dl, resp] = await Promise.all([dlP, respP]);
  const dlSummary = csvSummary(readFileSync(await dl.path()));
  check("W2 pending 1440x900: delayed real request completes with yc-workshop-rosters.csv and re-enables button", routed === 1 && resp.status() === 200 && dl.suggestedFilename() === "yc-workshop-rosters.csv" && dlSummary.dataRows === dbEligible && !(await page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).isDisabled()), `routed=${routed}; status=${resp.status()}; rows=${dlSummary.dataRows}`);
  await page.unroute("**/v1/staff/reports/workshop-rosters.csv");
}

// Error state (500) + retry (1440)
await goto(page, `${AFTER}/staff/reports`, "รายงานสรุป");
await waitReports(page, ["ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop"]);
{
  let downloadFired = 0;
  const onDl = () => downloadFired++;
  page.on("download", onDl);
  await page.route("**/v1/staff/reports/workshop-rosters.csv", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "internal_error", message: "synthetic 500 for THYC-215 error state" }) }));
  await page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).click();
  await page.getByRole("alert").waitFor({ timeout: 10000 });
  await sleep(200);
  const errState = await page.evaluate(() => {
    const norm = s => (s || "").replace(/\s+/g, " ").trim();
    const alert = document.querySelector('[role="alert"]');
    const button = [...document.querySelectorAll("main button")].find(b => norm(b.textContent).includes("รายชื่อผู้เข้าร่วม Workshop"));
    return { alert: norm(alert?.textContent), buttonText: norm(button?.textContent), disabled: button?.disabled, successShown: !!document.querySelector(".yc-note--success") };
  });
  check("W2 error 1440x900: 500 shows alert, roster button back to normal/enabled, no false success, no download", errState.alert.includes("ดาวน์โหลดไม่สำเร็จ") && errState.buttonText === "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" && errState.disabled === false && !errState.successShown && downloadFired === 0, JSON.stringify({ ...errState, downloadFired }));
  await shot(page, "after-staff-reports-roster-error-1440x900", { page: "/staff/reports", state: "500 error: alert shown, button re-enabled, no download", viewport: "1440x900", engine: "chromium" });
  await page.unroute("**/v1/staff/reports/workshop-rosters.csv");
  const dlP = page.waitForEvent("download");
  await page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).click();
  const dl = await dlP;
  page.off("download", onDl);
  const notice = await page.locator(".yc-note--success").innerText().catch(() => "");
  check("W2 error recovery 1440x900: retry after error downloads yc-workshop-rosters.csv and shows success", dl.suggestedFilename() === "yc-workshop-rosters.csv" && notice.includes("เตรียมไฟล์รายชื่อผู้เข้าร่วม Workshop สำเร็จ") && !(await page.getByRole("button", { name: "ดาวน์โหลดรายชื่อผู้เข้าร่วม Workshop" }).isDisabled()), notice.replace(/\s+/g, " ").slice(0, 160));
}

// W3: existing Name Tag export preserved (Admissions)
await goto(page, `${AFTER}/staff/reports`, "รายงานสรุป");
await waitReports(page, ["ส่งออกรายชื่อผู้ยืนยันแล้ว"]);
{
  const reqP = page.waitForRequest(r => r.url().includes("/v1/staff/reports/name-tags.csv"));
  const respP = page.waitForResponse(r => r.url().includes("/v1/staff/reports/name-tags.csv"));
  const dlP = page.waitForEvent("download");
  await page.getByRole("button", { name: "ส่งออกรายชื่อผู้ยืนยันแล้ว" }).click();
  const [req, resp, dl] = await Promise.all([reqP, respP, dlP]);
  const notice = await page.locator(".yc-note--success").innerText().catch(() => "");
  check("W3 Admissions Name Tag export preserved: original endpoint name-tags.csv?q=, filename yc-name-tags.csv, success notice", req.method() === "GET" && req.url() === `${API}/v1/staff/reports/name-tags.csv?q=` && resp.status() === 200 && dl.suggestedFilename() === "yc-name-tags.csv" && notice.includes("เตรียมไฟล์รายชื่อสำหรับป้ายชื่อสำเร็จ"), `${req.method()} ${req.url()}; status=${resp.status()}; file=${dl.suggestedFilename()}; notice=${notice.replace(/\s+/g, " ").slice(0, 80)}`);
}
await adm.context.close();

// ---------- Finance-only account (AFTER): no roster button, Finance report preserved, workshops denied ----------
const fin = await login(browser, AFTER, "ivy214-finance", PW.finance, [1440, 900]);
contexts.push(fin.context);
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const tag = `${w}x${h}`;
  await fin.page.setViewportSize({ width: w, height: h });
  await goto(fin.page, `${AFTER}/staff/reports`, "รายงานสรุป");
  await waitReports(fin.page, ["ดาวน์โหลดรายงานการเงิน"]);
  const info = await pageInfo(fin.page);
  afterMetrics[`reports-finance-only-${tag}`] = info;
  check(`AFTER reports finance-only ${tag}: no workshop roster heading/button/description`, !info.text.includes("รายชื่อผู้เข้าร่วม Workshop") && !info.text.includes("เฉพาะผู้สมัครที่อนุมัติแล้วและยืนยันที่นั่งในวิชานั้น") && (await fin.page.getByRole("button", { name: /รายชื่อผู้เข้าร่วม Workshop/ }).count()) === 0, `textHasRoster=${info.text.includes("รายชื่อผู้เข้าร่วม Workshop")}`);
  check(`AFTER reports finance-only ${tag}: Finance report visible & >=44px, Name Tag hidden, no Room report`, info.text.includes("ดาวน์โหลดรายงานการเงิน") && !info.text.includes("ส่งออกรายชื่อผู้ยืนยันแล้ว") && !info.text.includes("Room report") && info.controls.some(c => c.text.includes("ดาวน์โหลดรายงานการเงิน") && c.height >= 44), `controls=${JSON.stringify(info.controls)}`);
  check(`AFTER reports finance-only ${tag}: no horizontal overflow`, !info.overflow && info.scrollWidth === info.clientWidth, `${info.scrollWidth}/${info.clientWidth}`);
  await shot(fin.page, `after-staff-reports-finance-only-${tag}`, { page: "/staff/reports", state: "Finance-only: no workshop roster section/button; Finance report remains", viewport: tag, engine: "chromium", measured: { controls: info.controls, overflow: info.overflow, scrollWidth: info.scrollWidth, clientWidth: info.clientWidth } });
}
// Finance click -> original finance.csv
await fin.page.setViewportSize({ width: 1440, height: 900 });
await goto(fin.page, `${AFTER}/staff/reports`, "รายงานสรุป");
await waitReports(fin.page, ["ดาวน์โหลดรายงานการเงิน"]);
{
  const reqP = fin.page.waitForRequest(r => r.url().includes("/v1/staff/reports/finance.csv"));
  const respP = fin.page.waitForResponse(r => r.url().includes("/v1/staff/reports/finance.csv"));
  const dlP = fin.page.waitForEvent("download");
  await fin.page.getByRole("button", { name: "ดาวน์โหลดรายงานการเงิน" }).click();
  const [req, resp, dl] = await Promise.all([reqP, respP, dlP]);
  const notice = await fin.page.locator(".yc-note--success").innerText().catch(() => "");
  check("W3 Finance report export preserved: original endpoint finance.csv?q=, filename yc-finance.csv, success notice", req.method() === "GET" && req.url() === `${API}/v1/staff/reports/finance.csv?q=` && resp.status() === 200 && dl.suggestedFilename() === "yc-finance.csv" && notice.includes("เตรียมไฟล์รายงานการเงินสำเร็จ"), `${req.method()} ${req.url()}; status=${resp.status()}; file=${dl.suggestedFilename()}; notice=${notice.replace(/\s+/g, " ").slice(0, 80)}`);
}
// Finance denied on /staff/workshops
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const tag = `${w}x${h}`;
  await fin.page.setViewportSize({ width: w, height: h });
  await goto(fin.page, `${AFTER}/staff/workshops`, "Workshop");
  await sleep(500);
  const finfo = await pageInfo(fin.page);
  check(`AFTER workshops finance-only ${tag}: denied copy, no workshop rows, no room wording, no overflow`, finfo.text.includes("หน้า Workshop และยอดจองสำหรับฝ่ายรับสมัครเท่านั้น") && finfo.roomWords.length === 0 && (await fin.page.locator("[data-workshop]").count()) === 0 && !finfo.text.includes("Workshop A") && !finfo.overflow, finfo.text.replace(/\s+/g, " ").slice(0, 200));
}
await fin.context.close();

// ---------- assemble ----------
for (const ctx of contexts) await ctx.close().catch(() => {});
await browser.close();
const passed = checks.filter(c => c.ok).length;
const failed = checks.length - passed;
manifest.finishedAt = new Date().toISOString();
manifest.summary = { total: checks.length, passed, failed };
writeFileSync(`${OUT}/verify-manifest.json`, JSON.stringify(manifest, null, 2));
console.log(`\nSUMMARY ${passed}/${checks.length} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
