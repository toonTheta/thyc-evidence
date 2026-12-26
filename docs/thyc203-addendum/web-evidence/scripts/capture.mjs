import { chromium } from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc203-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const PGB = "/opt/homebrew/opt/postgresql@17/bin/psql";
const PGPORT = "55796";
const DB = "registration_feature_test";
const WEB = "http://127.0.0.1:3061";
const OUT = "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/evidence/thyc203-addendum";
const TESTED_WEB = process.env.THYC203_WEB_SHA || "bdc9269899e28d32980f85acb170a1ca21868b79";
const TESTED_API = "e2a8aa2220f148c331aaa6f954a648da137706ad";
const F = "00000000-0000-4000-8000-000000000105"; // active YL group leader (manageGroups true)
const A = "00000000-0000-4000-8000-000000000107"; // synthetic member
const H = "00000000-0000-4000-8000-000000000106"; // active YL without group (manageGroups false)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function psql(sql) {
  return execFileSync(PGB, ["-h", "127.0.0.1", "-p", PGPORT, "-U", "postgres", "-d", DB, "-Atc", sql], {
    encoding: "utf8",
    env: { ...process.env, LC_ALL: "C", LANG: "C" },
  }).trim();
}
function token(uid) {
  const t = Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  psql(`WITH s AS (INSERT INTO auth_refresh_sessions(user_id,user_agent,expires_at) VALUES ('${uid}','thyc203-addendum',now()+interval '2 days') RETURNING id) INSERT INTO auth_refresh_tokens(session_id,token_digest) SELECT id,sha256(convert_to('${t}','UTF8')) FROM s;`);
  return t;
}

const checks = [];
const manifest = [];
function check(name, ok, detail = "") {
  checks.push({ name, ok: !!ok, detail: String(detail).slice(0, 700) });
  console.log(ok ? "PASS" : "FAIL", name, detail ? String(detail).slice(0, 900) : "");
  if (!ok) throw new Error("check failed: " + name);
}
async function open(browser, uid, viewport) {
  const [w, h] = viewport === "390x844" ? [390, 844] : [1440, 900];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce", deviceScaleFactor: 1 });
  await ctx.addCookies([{ name: "registration_refresh", value: token(uid), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await ctx.newPage();
  const errors = [];
  const requests = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("response", (res) => {
    const u = new URL(res.url());
    if (u.pathname.startsWith("/v1/")) requests.push({ status: res.status(), method: res.request().method(), path: u.pathname });
  });
  return { ctx, page, errors, requests };
}
async function openReceipt(page) {
  await page.goto(`${WEB}/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย/ }).click({ force: true });
  await page.getByRole("heading", { level: 1, name: "ใบเสร็จสมัครค่าย" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(900);
}
const collect = (page) => page.evaluate(() => {
  const card = document.querySelector("[data-step-content]");
  const yl = document.querySelector('[data-testid="yl-shortcut"]');
  const stack = card?.parentElement;
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top * 10) / 10, bottom: Math.round(b.bottom * 10) / 10, left: Math.round(b.left * 10) / 10, right: Math.round(b.right * 10) / 10, width: Math.round(b.width * 10) / 10, height: Math.round(b.height * 10) / 10 }; };
  const cr = r(card), yr = r(yl);
  const cs = yl ? getComputedStyle(yl) : null;
  const link = yl?.querySelector("a");
  const button = yl?.querySelector("button");
  const bcs = button ? getComputedStyle(button) : null;
  const footer = [...document.querySelectorAll(".applicant-page-footer, .applicant-mobile-links")].find((el) => getComputedStyle(el).display !== "none");
  const fr = r(footer);
  const visible = (el) => !!el && !el.closest("[hidden]") && getComputedStyle(el).visibility !== "hidden" && el.getBoundingClientRect().width > 0;
  return {
    card: cr, yl: yr, footer: fr,
    stackChildren: stack ? stack.children.length : null,
    stackDisplay: stack ? getComputedStyle(stack).display : null,
    stackGap: stack ? getComputedStyle(stack).gap : null,
    ylInsideCard: !!(card && yl && card.contains(yl)),
    ylIsSiblingOfCard: !!(stack && yl && yl.parentElement === stack && card.parentElement === stack),
    gap: cr && yr ? Math.round((yr.top - cr.bottom) * 10) / 10 : null,
    ylBottomMinusCardBottom: cr && yr ? Math.round((yr.bottom - cr.bottom) * 10) / 10 : null,
    ylStyle: cs ? { backgroundColor: cs.backgroundColor, borderTopWidth: cs.borderTopWidth, borderTopColor: cs.borderTopColor, borderRadius: cs.borderTopLeftRadius, boxShadow: cs.boxShadow } : null,
    linkHref: link?.getAttribute("href") || null,
    linkHeight: link ? Math.round(link.getBoundingClientRect().height * 10) / 10 : null,
    linkWidth: link ? Math.round(link.getBoundingClientRect().width * 10) / 10 : null,
    button: button ? {
      text: button.innerText.trim(), rect: r(button), height: Math.round(button.getBoundingClientRect().height * 10) / 10, width: Math.round(button.getBoundingClientRect().width * 10) / 10,
      backgroundColor: bcs.backgroundColor, color: bcs.color, borderColor: bcs.borderTopColor, borderRadius: bcs.borderTopLeftRadius, fontSize: bcs.fontSize, fontWeight: bcs.fontWeight,
    } : null,
    ylText: yl?.innerText || "",
    hasYlLink: !!link,
    hasYlButton: !!button,
    hasYlHeading: !!Array.from(document.querySelectorAll("h1,h2,h3,h4")).find((h) => h.textContent?.includes("พื้นที่ผู้นำกลุ่ม (YL)")),
    receiptVisible: visible(card),
    ylVisible: visible(yl),
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
  };
});
async function tabTo(page, selector) {
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate((sel) => document.activeElement?.matches(sel) ?? false, selector);
    if (hit) return true;
  }
  return false;
}
const step1State = (page) => page.evaluate(() => {
  const step1 = [...document.querySelectorAll("button[aria-label]")].find((b) => /ขั้นตอนที่ 1 จาก 3: ข้อมูลทั่วไป/.test(b.getAttribute("aria-label") || ""));
  const churchHeading = document.getElementById("church-heading");
  const churchInput = document.getElementById("churchId") || document.getElementById("churchOther");
  const section = churchHeading?.closest("section");
  const hr = churchHeading?.getBoundingClientRect();
  const sr = section?.getBoundingClientRect();
  const ae = document.activeElement;
  return {
    step1AriaCurrent: step1?.getAttribute("aria-current") || null,
    churchHeadingFound: !!churchHeading,
    churchSectionVisible: !!churchHeading && !churchHeading.closest("[hidden]") && !!hr && hr.width > 0,
    churchSectionRect: sr ? { top: Math.round(sr.top * 10) / 10, bottom: Math.round(sr.bottom * 10) / 10 } : null,
    churchHeadingRect: hr ? { top: Math.round(hr.top * 10) / 10, bottom: Math.round(hr.bottom * 10) / 10 } : null,
    viewportHeight: window.innerHeight,
    headingInViewport: !!hr && hr.top >= 0 && hr.top < window.innerHeight,
    activeElement: ae ? { tag: ae.tagName, id: ae.id || null, text: (ae.textContent || "").trim().slice(0, 60) } : null,
    focusWithinChurchSection: !!(ae && section && section.contains(ae)),
  };
});

const browser = await chromium.launch({ headless: true });
const networkLog = [];
try {
  const states = [["yl", F, "YL"], ["member", A, "member"], ["yl-unavailable", H, "YL"]];
  for (const [state, uid, kind] of states) {
    for (const viewport of ["1440x900", "390x844"]) {
      const { ctx, page, errors, requests } = await open(browser, uid, viewport);
      await openReceipt(page);
      if (kind === "YL") await page.waitForSelector('[data-testid="yl-shortcut"]', { timeout: 15000 }).catch(() => {});
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await sleep(350);
      const m = await collect(page);
      const vpLabel = viewport.replace("x", "×");

      check(`after ${state} ${viewport}: no console errors`, errors.length === 0, errors.join(" | "));
      check(`after ${state} ${viewport}: no horizontal overflow`, !m.overflow, JSON.stringify({ overflow: m.overflow, scrollWidth: m.scrollWidth, innerWidth: m.innerWidth }));

      if (state === "yl") {
        check(`after yl ${viewport}: YL card rendered with ready copy`, !!m.yl && m.ylText.includes("พื้นที่ผู้นำกลุ่ม (YL)") && m.ylText.includes("สิทธิ์จัดการกลุ่มพร้อมใช้งาน"), m.ylText);
        check(`after yl ${viewport}: workspace link to /yl/groups, no review button`, m.linkHref === "/yl/groups" && !m.hasYlButton, JSON.stringify({ href: m.linkHref, button: m.hasYlButton }));
        check(`after yl ${viewport}: link touch target >=44`, m.linkHeight >= 44, m.linkHeight);
        check(`after yl ${viewport}: YL card own surface + radius`, !!m.ylStyle && m.ylStyle.backgroundColor === "rgb(255, 255, 255)" && parseFloat(m.ylStyle.borderRadius) >= 18, JSON.stringify(m.ylStyle));
        check(`after yl ${viewport}: YL card does not overlap footer`, m.yl && m.footer ? m.yl.bottom <= m.footer.top + 1 : true, JSON.stringify({ ylBottom: m.yl?.bottom, footerTop: m.footer?.top }));
        const expectedGap = viewport === "1440x900" ? 24 : 20;
        const expectedRadius = viewport === "1440x900" ? "24px" : "20px";
        check(`after yl ${viewport}: separate card radius ${expectedRadius}, gap ${expectedGap}px`, m.ylStyle?.borderRadius === expectedRadius && !m.ylInsideCard && m.ylIsSiblingOfCard && m.stackChildren === 2 && m.gap === expectedGap && m.stackGap === `${expectedGap}px`, JSON.stringify({ radius: m.ylStyle?.borderRadius, gap: m.gap, stackGap: m.stackGap, kids: m.stackChildren, sibling: m.ylIsSiblingOfCard }));
        networkLog.push({ flow: `yl ${viewport}`, requests: requests.filter((r) => r.path.includes("role") || r.path.includes("yl-access") || r.path.includes("profile")) });
      } else if (state === "member") {
        check(`after member ${viewport}: no YL card/heading/link/button`, m.yl === null && !m.hasYlHeading && !m.hasYlLink && !m.hasYlButton, JSON.stringify({ yl: m.yl, heading: m.hasYlHeading, link: m.hasYlLink, button: m.hasYlButton }));
        check(`after member ${viewport}: receipt rendered and no empty YL card`, !!m.card && m.stackChildren === 1, JSON.stringify({ kids: m.stackChildren, card: m.card }));
      } else {
        check(`after yl-unavailable ${viewport}: YL card rendered with warning banner copy`, !!m.yl && m.ylText.includes("พื้นที่ผู้นำกลุ่ม (YL)") && m.ylText.includes("สิทธิ์จัดการกลุ่มยังไม่พร้อม"), m.ylText);
        check(`after yl-unavailable ${viewport}: no workspace link; review button present with exact Thai label`, !m.hasYlLink && !!m.button && m.button.text === "ตรวจสอบข้อมูลคริสตจักร", JSON.stringify({ link: m.hasYlLink, button: m.button }));
        check(`after yl-unavailable ${viewport}: black filled button (#222021 bg, #FFFFFF text)`, m.button?.backgroundColor === "rgb(34, 32, 33)" && m.button?.color === "rgb(255, 255, 255)" && m.button?.borderColor === "rgb(34, 32, 33)" && parseFloat(m.button?.borderRadius) >= 8, JSON.stringify(m.button));
        check(`after yl-unavailable ${viewport}: button height >=44px (measured ${m.button?.height}px)`, m.button?.height >= 44, JSON.stringify({ height: m.button?.height, width: m.button?.width }));
        check(`after yl-unavailable ${viewport}: button inside card bounds, no horizontal overflow`, m.button && m.yl ? m.button.rect.left >= m.yl.left && m.button.rect.right <= m.yl.right + 0.5 && !m.overflow : false, JSON.stringify({ button: m.button?.rect, yl: m.yl }));
        check(`after yl-unavailable ${viewport}: button does not overlap footer`, m.button && m.footer ? m.button.rect.bottom <= m.footer.top + 1 && m.yl.bottom <= m.footer.top + 1 : true, JSON.stringify({ buttonBottom: m.button?.rect.bottom, ylBottom: m.yl?.bottom, footerTop: m.footer?.top }));
        const expectedGap = viewport === "1440x900" ? 24 : 20;
        const expectedRadius = viewport === "1440x900" ? "24px" : "20px";
        check(`after yl-unavailable ${viewport}: separate card radius ${expectedRadius}, gap ${expectedGap}px`, m.ylStyle?.borderRadius === expectedRadius && !m.ylInsideCard && m.ylIsSiblingOfCard && m.gap === expectedGap, JSON.stringify({ radius: m.ylStyle?.borderRadius, gap: m.gap, kids: m.stackChildren, sibling: m.ylIsSiblingOfCard }));
        networkLog.push({ flow: `yl-unavailable ${viewport}`, requests: requests.filter((r) => r.path.includes("role") || r.path.includes("yl-access") || r.path.includes("profile")) });
      }

      const file = `thyc203-addendum-after-${state}-${viewport}.png`;
      await page.screenshot({ path: `${OUT}/shots/${file}` });
      const caption = state === "yl"
        ? `THYC-203 addendum (After) · / ขั้นที่ 3 «ใบเสร็จสมัครค่าย» · YL active + manageGroups · ลิงก์ «เข้าสู่พื้นที่ YL» → /yl/groups (ไม่เปลี่ยน) · ${vpLabel} · tested Web ${TESTED_WEB.slice(0, 7)}`
        : state === "member"
          ? `THYC-203 addendum (After) · / ขั้นที่ 3 «ใบเสร็จสมัครค่าย» · member · ไม่มีการ์ด YL/ช่องว่างว่าง · ${vpLabel} · tested Web ${TESTED_WEB.slice(0, 7)}`
          : `THYC-203 addendum (After) · / ขั้นที่ 3 «ใบเสร็จสมัครค่าย» · YL active ไม่มี manageGroups · banner + ปุ่มดำ «ตรวจสอบข้อมูลคริสตจักร» สูง ${m.button?.height}px · ${vpLabel} · tested Web ${TESTED_WEB.slice(0, 7)}`;
      manifest.push({
        file, phase: "after", testedWeb: TESTED_WEB, testedApi: TESTED_API, dateUtc: new Date().toISOString(),
        route: "/", step: "3 ใบเสร็จสมัครค่าย", viewport: vpLabel, state, metrics: state === "yl-unavailable" ? { ...m, focus: undefined, afterEnter: undefined, afterClick: undefined } : m, caption,
      });

      if (state === "yl-unavailable") {
        // Keyboard: Tab to the black CTA, verify focus-visible ring, press Enter.
        const focusedByTab = await tabTo(page, '[data-testid="yl-shortcut"] button');
        check(`after yl-unavailable ${viewport}: black CTA reachable by Tab`, focusedByTab);
        const focusStyle = await page.evaluate(() => {
          const b = document.querySelector('[data-testid="yl-shortcut"] button');
          const s = getComputedStyle(b);
          return { matchesFocusVisible: b.matches(":focus-visible"), outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, outlineOffset: s.outlineOffset };
        });
        check(`after yl-unavailable ${viewport}: focus-visible ring present (3px outline, offset 2px)`, focusStyle.matchesFocusVisible && focusStyle.outlineStyle === "solid" && focusStyle.outlineWidth === "3px" && focusStyle.outlineOffset === "2px", JSON.stringify(focusStyle));
        await page.screenshot({ path: `${OUT}/shots/thyc203-addendum-after-yl-unavailable-focus-${viewport}.png` });
        await page.keyboard.press("Enter");
        await page.waitForTimeout(700);
        const afterEnter = await step1State(page);
        check(`after yl-unavailable ${viewport}: Enter returns to step 1`, afterEnter.step1AriaCurrent === "step", JSON.stringify(afterEnter));
        check(`after yl-unavailable ${viewport}: church section 03 visible and scrolled into viewport`, afterEnter.churchSectionVisible && afterEnter.headingInViewport, JSON.stringify(afterEnter));
        check(`after yl-unavailable ${viewport}: focus lands inside church section (heading or church input)`, afterEnter.focusWithinChurchSection && (afterEnter.activeElement?.id === "churchId" || afterEnter.activeElement?.id === "churchOther" || afterEnter.activeElement?.id === "church-heading"), JSON.stringify(afterEnter.activeElement));
        check(`after yl-unavailable ${viewport}: step 1 no horizontal overflow`, !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
        await page.screenshot({ path: `${OUT}/shots/thyc203-addendum-after-yl-unavailable-step1-church-${viewport}.png` });
        manifest[manifest.length - 1].focus = focusStyle;
        manifest[manifest.length - 1].afterEnter = afterEnter;

        // Return to step 3 and verify mouse click also returns to step 1 church section.
        await page.getByRole("button", { name: /ขั้นตอนที่ 3 จาก 3: ใบเสร็จสมัครค่าย/ }).click({ force: true });
        await page.waitForSelector('[data-testid="yl-shortcut"] button', { timeout: 15000 });
        await page.waitForTimeout(500);
        await page.getByTestId("yl-shortcut").getByRole("button", { name: "ตรวจสอบข้อมูลคริสตจักร" }).click();
        await page.waitForTimeout(700);
        const afterClick = await step1State(page);
        check(`after yl-unavailable ${viewport}: click returns to step 1 and focuses church section`, afterClick.step1AriaCurrent === "step" && afterClick.churchSectionVisible && afterClick.headingInViewport && afterClick.focusWithinChurchSection, JSON.stringify(afterClick));
        manifest[manifest.length - 1].afterClick = afterClick;
        check(`after yl-unavailable ${viewport}: no console errors after CTA interaction`, errors.length === 0, errors.join(" | "));
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(`${OUT}/evidence.json`, JSON.stringify({
  card: "THYC-203 addendum", testedWeb: TESTED_WEB, testedApi: TESTED_API,
  env: "local Next production build (NEXT_PUBLIC_API_URL=http://127.0.0.1:18196) + restored isolated PostgreSQL 17 (port 55796, synthetic fixtures) + real registration-api e2a8aa22 (port 18196); synthetic fixtures only",
  checks, manifest, networkLog,
}, null, 2));
console.log("DONE", manifest.length, "shots", checks.length, "checks");
