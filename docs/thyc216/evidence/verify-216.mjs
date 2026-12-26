// THYC-216 real-app UI evidence (staff support reply helper text).
// BEFORE = local production build of origin/main 23ee9dd0 on 4238.
// AFTER  = local production build of fix/thyc-216-support-helper-copy on 4239.
// API    = local build of fix/thyc-216-no-support-reply-email on 18218,
//          isolated PostgreSQL registration_thyc215 (55692), synthetic data only.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";
const OUT = "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc216";
const TICKET = "21600000-0000-4000-8000-000000000101";
const BEFORE = "http://127.0.0.1:4238", AFTER = "http://127.0.0.1:4239";
const BASE_SHA = "23ee9dd0b2d393ed237de002f376e77d18c0280a";
const WEB_SHA = process.env.WEB_SHA || "PENDING";
const PASSWORD = readFileSync("/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc215-admissions.pw", "utf8").trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [], shots = [], metrics = {};
function check(name, ok, detail) { const item = { name, ok: !!ok, detail }; checks.push(item); console.log(item.ok ? "PASS" : "FAIL", name, "::", detail); }

const browser = await chromium.launch({ headless: true });
for (const [scope, base, sha] of [["before", BEFORE, BASE_SHA], ["after", AFTER, WEB_SHA]]) {
  metrics[scope] = {};
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const vp = `${w}x${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
    await page.goto(`${base}/staff/login`, { waitUntil: "domcontentloaded" });
    await page.locator("#staff-username").fill("pixel215.admissions");
    await page.locator("#staff-current-password").fill(PASSWORD);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(url => url.pathname === "/staff", { timeout: 25000 });
    await page.goto(`${base}/staff/messages/${TICKET}`, { waitUntil: "domcontentloaded" });
    const textbox = page.getByRole("textbox", { name: "ตอบกลับผู้สมัคร" });
    await textbox.waitFor({ timeout: 25000 });
    await sleep(700);
    await page.evaluate(() => { const el = document.activeElement; if (el && el.blur) el.blur(); });
    await textbox.evaluate(el => el.scrollIntoView({ block: "center" }));
    await sleep(350);
    const m = await page.evaluate(() => {
      const norm = s => (s || "").replace(/\s+/g, " ").trim();
      const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
      const desktop = document.querySelector(".support-desktop-only");
      const mobile = document.querySelector(".support-mobile-only");
      const helper = [desktop, mobile].find(el => el && vis(el));
      const r = helper?.getBoundingClientRect();
      const parent = helper?.parentElement?.getBoundingClientRect();
      return {
        desktopText: norm(desktop?.textContent), mobileText: norm(mobile?.textContent),
        desktopVisible: !!desktop && vis(desktop), mobileVisible: !!mobile && vis(mobile),
        helperText: norm(helper?.textContent),
        helperRect: r ? { x: +r.x.toFixed(1), y: +r.y.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1), bottom: +r.bottom.toFixed(1) } : null,
        helperParentWidth: parent ? +parent.width.toFixed(1) : null,
        helperClipped: r && parent ? (r.right > parent.right + 1 || r.left < parent.left - 1 || r.width > parent.width + 1) : null,
        scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      };
    });
    const file = `${scope}-staff-support-reply-${vp}.png`;
    await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
    metrics[scope][vp] = m;
    shots.push({ file, scope, viewport: vp, webSha: sha, helperText: m.helperText, url: `/staff/messages/${TICKET}`, state: "staff thread with applicant question, reply composer visible, no message sent" });
    const oldText = "ผู้สมัครจะได้รับการแจ้งเตือนทางอีเมลเมื่อส่งคำตอบ";
    const oldMobile = "ผู้สมัครจะได้รับอีเมลแจ้งเตือน";
    if (scope === "before") {
      check(`BEFORE ${vp} old helper text visible`, m.helperText === (w === 390 ? oldMobile : oldText) && m.helperClipped === false && m.overflow === false,
        `visible=${w === 390 ? "mobile" : "desktop"} text="${m.helperText}" clipped=${m.helperClipped} overflow=${m.overflow}`);
    } else {
      const expected = w === 390 ? "ผู้สมัครจะเห็นในกล่องข้อความ ไม่มีอีเมลแจ้งเตือน" : "ผู้สมัครจะเห็นคำตอบนี้ในกล่องข้อความ ไม่มีอีเมลแจ้งเตือน";
      check(`AFTER ${vp} new helper text visible, old promise absent`, m.helperText === expected && !m.helperText.includes("อีเมลแจ้งเตือนเมื่อ") && !m.desktopText.includes("ได้รับการแจ้งเตือนทางอีเมล") && !m.mobileText.includes("ได้รับอีเมลแจ้งเตือน") && m.helperClipped === false && m.overflow === false,
        `visible=${w === 390 ? "mobile" : "desktop"} text="${m.helperText}" clipped=${m.helperClipped} overflow=${m.overflow} oldTextInDom=${m.desktopText.includes("ได้รับการแจ้งเตือนทางอีเมล") || m.mobileText.includes("ได้รับอีเมลแจ้งเตือน")}`);
    }
    console.log("SHOT", file);
    await context.close();
  }
}
await browser.close();
writeFileSync(`${OUT}/verify-manifest.json`, JSON.stringify({
  ticket: "THYC-216", webSha: WEB_SHA, baseSha: BASE_SHA, beforeUrl: BEFORE, afterUrl: AFTER, apiUrl: "http://127.0.0.1:18218",
  env: "local production builds + local API build (THYC-216) on 18218 + isolated local PostgreSQL registration_thyc215 (55692) + synthetic ticket 21600000-0000-4000-8000-000000000101; browser Chromium headless; no reply sent",
  testedAt: new Date().toISOString(), checks, shots, metrics,
}, null, 2));
if (checks.some(c => !c.ok)) process.exit(1);
