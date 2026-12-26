// Record a real-app mobile tab-switch clip (390x844 @2x) for THYC-217 before/after comparison.
// Usage: node record-video.mjs before|after <baseUrl> ; fixture API 8459 (synthetic).
import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc217-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";
import { mkdirSync, renameSync } from "node:fs";
const [scope, base] = process.argv.slice(2);
const OUT = "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc217/video";
mkdirSync(OUT, { recursive: true });
const now = "2026-12-26T14:30:00.000Z";
const ago = (m) => new Date(Date.parse(now) - m * 60000).toISOString();
const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Cache-Control": "no-store" };
const list = { items: [{ id: "59000000-0000-4000-8000-000000000301", subject: "คำถามเรื่องค่าเล่าเรียน", category: "payment", status: "waiting_staff", version: 1, lastMessageAt: ago(5), unreadCount: 1, lastMessage: { id: 10, authorKind: "applicant", body: "อยากทราบกำหนดชำระครับ", createdAt: ago(5) } }], page: 1, pageSize: 100, total: 1, counts: { all: 1, waitingStaff: 1, waitingApplicant: 0, closed: 0 }, unreadCount: 1 };
await fetch("http://127.0.0.1:8459/__thyc59/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "applicant", state: "normal" }) });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "th-TH", timezoneId: "Asia/Bangkok", recordVideo: { dir: `${OUT}/raw-${scope}`, size: { width: 390, height: 844 } } });
const page = await context.newPage();
await page.route("**/v1/registration/tickets**", (route) => route.request().method() === "GET" ? route.fulfill({ status: 200, headers, body: JSON.stringify(list) }) : route.continue());
await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 45000 });
await page.locator("h1").first().waitFor({ timeout: 30000 });
await new Promise((r) => setTimeout(r, 1200));
for (const href of ["/status", "/messages", "/help", "/status", "/", "/yl/groups"]) {
  await page.locator(`nav[aria-label="メニュ"] a[href="${href}"], nav[aria-label="เมนูผู้สมัคร"] a[href="${href}"]`).first().click();
  await new Promise((r) => setTimeout(r, 1600));
}
const video = page.video();
await context.close();
const path = await video.path();
renameSync(path, `${OUT}/switch-${scope}-390x844.webm`);
console.log("VIDEO", `${OUT}/switch-${scope}-390x844.webm`);
await browser.close();
