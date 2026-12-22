import pw from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc183-web/node_modules/.pnpm/playwright-core@1.65.1/node_modules/playwright-core/index.mjs";
import { writeFile, mkdir } from "node:fs/promises";

const { chromium } = pw;
const MODE = process.argv[2] === "before" ? "before" : "after";
const WEB = "http://127.0.0.1:3075";
const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-183/web-evidence";
const OUT = `${ROOT}/${MODE}`;
const testedWeb = MODE === "before" ? "2a97b15a" : "ec7ed1ae";
const report = { mode: MODE, testedWeb, testedApi: "e2dc6c3a", environment: "Next.js production build + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only", checks: [], failures: [], screenshots: [] };
const check = (name, ok, detail) => { const rec = { name, ok: !!ok, detail }; report.checks.push(rec); if (!ok) { report.failures.push(rec); console.log("FAIL", name, JSON.stringify(detail).slice(0, 500)); } return !!ok; };
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function shoot(page, name, caption) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  const vp = page.viewportSize();
  report.screenshots.push({ file: `${name}.png`, caption, viewport: `${vp.width}x${vp.height}`, testedWeb, testedApi: report.testedApi });
}
async function readApplicantShell(page) {
  return page.evaluate(() => {
    const shell = document.querySelector('[data-tone="applicant"]');
    const nav = shell?.querySelector('nav[aria-label="เมนูผู้สมัคร"]');
    const links = nav ? [...nav.querySelectorAll("a")] : [];
    const active = nav?.querySelector('a[aria-current="page"]') ?? null;
    const inactive = links.find(a => !a.hasAttribute("aria-current")) ?? null;
    const css = el => el ? getComputedStyle(el) : null;
    const mark = active?.querySelector('[class*="navMark"]') ?? null;
    const imark = inactive?.querySelector('[class*="navMark"]') ?? null;
    const indicator = active ? getComputedStyle(active, "::before") : null;
    const brand = shell?.querySelector('[class*="brand"]') ?? null;
    const topbar = shell?.querySelector('[class*="topbarArea"]') ?? null;
    const dot = shell?.querySelector('[class*="topbarDot"]') ?? null;
    const signout = shell?.querySelector('button[aria-label="ออกจากระบบ"]') ?? null;
    const logo = brand?.querySelector(".brand-logo") ?? null;
    const sidebar = shell?.querySelector("aside") ?? null;
    const navSection = shell?.querySelector('[class*="navSection"]') ?? null;
    const account = shell?.querySelector('[class*="account"]') ?? null;
    const avatar = shell?.querySelector('[class*="avatar"]') ?? null;
    const brandCopy = shell?.querySelector('[class*="brandCopy"]') ?? null;
    const workspace = shell?.querySelector('[class*="workspace"]') ?? null;
    const rect = el => el ? (r => ({ x: r.x, y: r.y, w: r.width, h: r.height, right: r.right }))(el.getBoundingClientRect()) : null;
    return {
      path: location.pathname,
      tone: shell?.getAttribute("data-tone") ?? null,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      nav: nav && { bg: css(nav).backgroundColor, borderTop: `${css(nav).borderTopWidth} ${css(nav).borderTopColor}`, shadow: css(nav).boxShadow, rect: rect(nav), tag: nav.tagName },
      links: links.map(a => ({ label: a.getAttribute("aria-label"), current: a.getAttribute("aria-current"), h: a.getBoundingClientRect().height, w: a.getBoundingClientRect().width, color: css(a).color, weight: css(a).fontWeight, bg: css(a).backgroundColor })),
      active: active && { label: active.getAttribute("aria-label"), color: css(active).color, weight: css(active).fontWeight, bg: css(active).backgroundColor, rect: rect(active), mark: mark && { bg: css(mark).backgroundColor, color: css(mark).color, rect: rect(mark) }, indicator: indicator && { w: indicator.width, h: indicator.height, bg: indicator.backgroundColor, top: indicator.top, radius: indicator.borderRadius } },
      inactive: inactive && { label: inactive.getAttribute("aria-label"), color: css(inactive).color, weight: css(inactive).fontWeight, bg: css(inactive).backgroundColor, mark: imark && { bg: css(imark).backgroundColor, color: css(imark).color } },
      brand: brand && { bg: css(brand).backgroundColor, borderBottom: `${css(brand).borderBottomWidth} ${css(brand).borderBottomColor}`, rect: rect(brand), text: brand.innerText.replace(/\n+/g, " | ") },
      logo: logo && { rect: rect(logo) },
      brandCopy: brandCopy && { text: brandCopy.innerText.replace(/\n+/g, " | "), display: css(brandCopy).display, rect: rect(brandCopy) },
      workspace: workspace && { text: workspace.innerText.replace(/\n+/g, " | "), display: css(workspace).display },
      topbar: topbar && { display: css(topbar).display, color: css(topbar).color, fontSize: css(topbar).fontSize, weight: css(topbar).fontWeight, gap: css(topbar).gap, text: topbar.textContent, rect: rect(topbar), textOverflow: css(topbar).textOverflow },
      dot: dot && { rect: rect(dot), bg: css(dot).backgroundColor },
      signout: signout && { rect: rect(signout), bg: css(signout).backgroundColor, color: css(signout).color, border: css(signout).border },
      sidebar: sidebar && { bg: css(sidebar).backgroundColor, borderRight: `${css(sidebar).borderRightWidth} ${css(sidebar).borderRightColor}`, rect: rect(sidebar) },
      navSection: navSection && { display: css(navSection).display, text: navSection.textContent },
      account: account && { bg: css(account).backgroundColor, radius: css(account).borderRadius, border: css(account).borderTopWidth + " " + css(account).borderTopColor, rect: rect(account) },
      avatar: avatar && { bg: css(avatar).backgroundColor, color: css(avatar).color, rect: rect(avatar) },
      reducedMotion: active ? { animationName: css(active).animationName, transitionDuration: css(active).transitionDuration } : null,
      signoutCount: shell?.querySelectorAll('button[aria-label="ออกจากระบบ"]').length ?? 0,
      moreCount: shell?.querySelectorAll('[aria-haspopup="dialog"]').length ?? 0,
    };
  });
}
const IS_AFTER = MODE === "after";
const applicantContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
await applicantContext.addCookies([{ name: "registration_refresh", value: "1840".repeat(16), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
const applicantPage = await applicantContext.newPage();
const pageErrors = [];
applicantPage.on("pageerror", e => pageErrors.push(String(e).slice(0, 200)));
const applicantRoutes = [
  ["apply", "/", "ใบสมัครของฉัน", 25000],
  ["status", "/status", "สถานะใบสมัคร", 20000],
  ["messages", "/messages", "ข้อความถึงทีมงาน", 20000],
  ["thread", "/messages/00000000-0000-4000-8000-000000004183", "ข้อความถึงทีมงาน", 20000],
  ["help", "/help", "คู่มือการสมัคร", 20000],
];
const afterMetrics = [];
for (const [name, path, activeLabel, waitMs] of applicantRoutes) {
  await applicantPage.setViewportSize({ width: 390, height: 844 });
  await applicantPage.goto(WEB + path, { waitUntil: "domcontentloaded" });
  await applicantPage.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: waitMs });
  await applicantPage.waitForTimeout(1600);
  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await applicantPage.setViewportSize(vp);
    await applicantPage.waitForTimeout(350);
    await applicantPage.evaluate(() => window.scrollTo(0, 0));
    await shoot(applicantPage, `${name}-${vp.width}`, `${MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head ec7ed1ae)"} — applicant ${path} shell at ${vp.width}×${vp.height} · ${MODE === "before" ? "old paper tone with solid orange active tab" : "applicant tone Staff editorial chrome"} · synthetic returning applicant`);
    if (IS_AFTER) {
      const m = await readApplicantShell(applicantPage);
      afterMetrics.push({ page: name, viewport: `${vp.width}x${vp.height}`, ...m });
      const expectedCurrent = (name === "messages" || name === "thread") ? "ข้อความถึงทีมงาน" : name === "help" ? "คู่มือการสมัคร" : name === "status" ? "สถานะใบสมัคร" : "ใบสมัครของฉัน";
      const currentLinks = m.links.filter(l => l.current === "page");
      check(`${name} ${vp.width}: tone=applicant, 4 links, exactly one current=${expectedCurrent}, no More sheet`, m.tone === "applicant" && m.links.length === 4 && currentLinks.length === 1 && currentLinks[0].label === expectedCurrent && m.moreCount === 0, { tone: m.tone, links: m.links.map(l => l.label), currentLinks });
      check(`${name} ${vp.width}: no horizontal overflow`, m.overflow <= 0 && await noOverflow(applicantPage), { overflow: m.overflow });
      if (vp.width === 390) {
        const canvas = "rgb(250, 249, 246)";
        const border = "rgb(230, 217, 198)";
        const activeInd = m.active?.indicator;
        check(`${name} 390: Staff-style tabbar (paper-light surface, shadow, transparent active tab, peach navMark, orange label/indicator, muted inactive)`,
          m.nav?.bg === "rgba(255, 255, 255, 0.97)" && m.nav?.borderTop === `1px ${border}` && m.nav?.shadow.includes("rgba(34, 32, 33, 0.06)") &&
          m.links.length === 4 && m.links.every(l => l.h >= 61 && l.h >= 44) && Math.abs(m.links[0].h - m.links[3].h) <= 1 &&
          m.active?.bg === "rgba(0, 0, 0, 0)" && m.active?.color === "rgb(168, 68, 0)" && m.active?.weight === "600" &&
          m.active?.mark?.bg === "rgb(255, 230, 190)" && m.active?.mark?.color === "rgb(168, 68, 0)" && Math.abs(m.active.mark.rect.w - 30) <= 0.5 && Math.abs(m.active.mark.rect.h - 26) <= 0.5 &&
          activeInd?.w === "28px" && activeInd?.h === "3px" && activeInd?.bg === "rgb(236, 117, 46)" && activeInd?.top === "0px" &&
          m.inactive?.color === "rgb(98, 93, 91)" && m.inactive?.weight === "500" && m.inactive?.mark?.bg === "rgba(0, 0, 0, 0)" && m.inactive?.mark?.color === "rgb(98, 93, 91)",
          { nav: m.nav, active: m.active, inactive: m.inactive, links: m.links });
        check(`${name} 390: single paper-light topbar with logo 44px + title + dot 7px + existing status text + transparent 44×44 sign-out (or no sign-out on /help)`,
          m.brand?.bg === canvas && m.brand?.borderBottom === `1px ${border}` && Math.abs(m.logo?.rect.w - 44) <= 0.5 &&
          m.topbar?.display === "flex" && m.topbar?.text === "ผู้สมัคร YC Camp 2027" && m.brandCopy?.rect && m.topbar.rect.x >= m.brandCopy.rect.right + 4 && m.topbar?.fontSize === "11.5px" && m.topbar?.weight === "600" && m.topbar?.color === "rgb(98, 93, 91)" && m.topbar?.textOverflow === "clip" &&
          Math.abs(m.dot?.rect.w - 7) <= 0.5 && Math.abs(m.dot?.rect.h - 7) <= 0.5 && m.dot?.bg === "rgb(236, 117, 46)" &&
          (name === "help"
            ? m.signout === null && m.signoutCount === 0 && m.topbar.rect.right <= 390 - 12
            : m.signout && m.account?.radius === "0px" && Math.abs(m.signout.rect.w - 44) <= 0.5 && Math.abs(m.signout.rect.h - 44) <= 0.5 && m.signout.bg === "rgba(0, 0, 0, 0)" && m.topbar.rect.right <= m.signout.rect.x) &&
          m.brand?.text.includes("Youth Challenge 2027"),
          { brand: m.brand, logo: m.logo, topbar: m.topbar, dot: m.dot, signout: m.signout, signoutCount: m.signoutCount });
        check(`${name} 390: reduced-motion disables nav animation/transition`, m.reducedMotion?.animationName === "none" && (m.reducedMotion?.transitionDuration === "0s" || m.reducedMotion?.transitionDuration === "0s, 0s"), m.reducedMotion);
      } else {
        check(`${name} 1440: Staff-pattern desktop sidebar (canvas surface, 252px, brand copy 2 lines, orange eyebrow, เมนูหลัก, white active card, orange 28×28 navMark, 4×24 indicator, white account card + 34px ink avatar)`,
          m.sidebar?.bg === "rgb(250, 249, 246)" && m.sidebar?.borderRight === "1px rgb(230, 217, 198)" && Math.abs(m.sidebar?.rect.w - 252) <= 0.5 &&
          m.brandCopy?.text.includes("Youth Challenge 2027") && m.brandCopy?.text.includes("ผู้สมัคร YC Camp 2027") &&
          m.workspace?.text.includes("ผู้สมัคร YC Camp 2027") && m.navSection?.display !== "none" && m.navSection?.text.includes("เมนูหลัก") &&
          m.active?.bg === "rgb(255, 255, 255)" && m.active?.color === "rgb(34, 32, 33)" && m.active?.weight === "600" && m.active?.rect.h >= 48 &&
          m.active?.mark?.bg === "rgb(236, 117, 46)" && m.active?.mark?.color === "rgb(34, 32, 33)" && Math.abs(m.active.mark.rect.w - 28) <= 0.5 && Math.abs(m.active.mark.rect.h - 28) <= 0.5 &&
          m.active?.indicator?.w === "4px" && m.active?.indicator?.h === "24px" && m.active?.indicator?.bg === "rgb(236, 117, 46)" &&
          m.inactive?.mark?.bg === "rgb(248, 243, 234)" && m.inactive?.mark?.color === "rgb(98, 93, 91)" &&
          (name === "help" ? m.account === null && m.avatar === null : m.account?.bg === "rgb(255, 255, 255)" && m.account?.radius === "14px" && m.avatar?.bg === "rgb(34, 32, 33)" && Math.abs(m.avatar?.rect.w - 34) <= 0.5),
          { sidebar: m.sidebar, brandCopy: m.brandCopy, workspace: m.workspace, navSection: m.navSection, active: m.active, inactive: m.inactive, account: m.account, avatar: m.avatar });
        check(`${name} 1440: no topbar mobile strip, logo 52px, no overflow`, m.topbar?.display === "none" && Math.abs(m.logo?.rect.w - 52) <= 0.5 && m.overflow <= 0, { topbar: m.topbar?.display, logo: m.logo, overflow: m.overflow });
      }
    }
  }
  if (IS_AFTER) {
    // focused zoom crops on mobile: topbar + tabbar for this route
    await applicantPage.setViewportSize({ width: 390, height: 844 });
    await applicantPage.waitForTimeout(350);
    await applicantPage.evaluate(() => window.scrollTo(0, 0));
    await applicantPage.screenshot({ path: `${OUT}/zoom-topbar-${name}-390.png`, clip: { x: 0, y: 0, width: 390, height: 64 } });
    const nav = applicantPage.locator('nav[aria-label="เมนูผู้สมัคร"]');
    await nav.screenshot({ path: `${OUT}/zoom-tabbar-${name}-390.png` });
    report.screenshots.push({ file: `zoom-topbar-${name}-390.png`, caption: `AFTER zoom — applicant ${path} mobile topbar strip (logo + Youth Challenge 2027 + orange dot/status${name === "help" ? ", no account sign-out" : " + transparent 44×44 sign-out"}) · 390×844 crop · web ${testedWeb} / synthetic`, viewport: "390x844", testedWeb, testedApi: report.testedApi });
    report.screenshots.push({ file: `zoom-tabbar-${name}-390.png`, caption: `AFTER zoom — applicant ${path} mobile 4-tab bar active=${activeLabel} (transparent active tab, peach navMark, orange label/28×3 indicator, muted inactive, paper-light surface) · 390×844 element · web ${testedWeb} / synthetic`, viewport: "390x844", testedWeb, testedApi: report.testedApi });
  }
}
if (IS_AFTER) {
  // Keyboard focus ring on applicant mobile tabbar
  await applicantPage.setViewportSize({ width: 390, height: 844 });
  await applicantPage.goto(WEB + "/", { waitUntil: "domcontentloaded" });
  await applicantPage.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 20000 });
  await applicantPage.waitForTimeout(700);
  let focusInfo = null;
  for (let i = 0; i < 25; i++) {
    await applicantPage.keyboard.press("Tab");
    focusInfo = await applicantPage.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const nav = el.closest('nav[aria-label="เมนูผู้สมัคร"]');
      if (!nav) return { inNav: false, tag: el.tagName };
      const cs = getComputedStyle(el);
      return { inNav: true, label: el.getAttribute("aria-label"), outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset };
    });
    if (focusInfo?.inNav) break;
  }
  check("keyboard: Tab reaches applicant tabbar with 3px #1F58B0 focus ring offset 3px", focusInfo?.inNav && focusInfo.outlineStyle === "solid" && parseFloat(focusInfo.outlineWidth) === 3 && focusInfo.outlineColor === "rgb(31, 88, 176)" && focusInfo.outlineOffset === "3px", focusInfo);
  // mobile hover inactive tab keeps muted icon/label per guidance
  await applicantPage.locator('nav[aria-label="เมนูผู้สมัคร"] a[aria-label="สถานะใบสมัคร"]').hover();
  await applicantPage.waitForTimeout(200);
  const mobileHover = await applicantPage.evaluate(() => {
    const a = document.querySelector('nav[aria-label="เมนูผู้สมัคร"] a[aria-label="สถานะใบสมัคร"]');
    const m = a?.querySelector('[class*="navMark"]');
    return a && m ? { label: getComputedStyle(a).color, mark: getComputedStyle(m).color, bg: getComputedStyle(a).backgroundColor } : null;
  });
  check("mobile hover on inactive tab keeps muted icon+label and transparent background", mobileHover?.label === "rgb(98, 93, 91)" && mobileHover?.mark === "rgb(98, 93, 91)" && mobileHover?.bg === "rgba(0, 0, 0, 0)", mobileHover);

  // desktop keyboard focus rings: nav + sign-out must use #1F58B0 (not legacy #387EE7)
  await applicantPage.setViewportSize({ width: 1440, height: 900 });
  await applicantPage.goto(WEB + "/", { waitUntil: "domcontentloaded" });
  await applicantPage.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 20000 });
  await applicantPage.waitForTimeout(800);
  const desktopChromeFocus = [];
  let navShot = false, signoutShot = false;
  for (let i = 0; i < 45; i++) {
    await applicantPage.keyboard.press("Tab");
    const info = await applicantPage.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const isSkip = el.matches('[class*="skipLink"]');
      const inAside = !!el.closest("aside");
      if (!isSkip && !inAside) return null;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, label: el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 40), isSkip, outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset };
    });
    if (!info) continue;
    desktopChromeFocus.push(info);
    if (!navShot && info.label === "ใบสมัครของฉัน") {
      navShot = true;
      await applicantPage.screenshot({ path: `${OUT}/focus-desktop-nav-1440.png`, fullPage: false });
      report.screenshots.push({ file: "focus-desktop-nav-1440.png", caption: "AFTER desktop focus state — applicant / at 1440×900, keyboard focus on sidebar nav link shows 3px solid #1F58B0 ring (offset 3px), Staff-pattern sidebar/white active card; synthetic", viewport: "1440x900", testedWeb, testedApi: report.testedApi });
    }
    if (!signoutShot && info.label === "ออกจากระบบ") {
      signoutShot = true;
      await applicantPage.screenshot({ path: `${OUT}/focus-desktop-signout-1440.png`, fullPage: false });
      report.screenshots.push({ file: "focus-desktop-signout-1440.png", caption: "AFTER desktop focus state — applicant / at 1440×900, keyboard focus on account-card sign-out shows 3px solid #1F58B0 ring (offset 3px), Staff-pattern account card; synthetic", viewport: "1440x900", testedWeb, testedApi: report.testedApi });
    }
    if (desktopChromeFocus.length >= 6 && navShot && signoutShot) break;
  }
  const chromeOk = item => item.outlineStyle === "solid" && parseFloat(item.outlineWidth) === 3 && item.outlineColor === "rgb(31, 88, 176)" && item.outlineOffset === "3px";
  check("desktop 1440 ALL applicant chrome focusables (skip link + 4 nav links + sign-out) use 3px solid #1F58B0 offset 3px (not legacy #387EE7)",
    desktopChromeFocus.length >= 6 && desktopChromeFocus.some(f => f.isSkip) && desktopChromeFocus.filter(f => f.label === "ออกจากระบบ").length === 1 && desktopChromeFocus.every(chromeOk), desktopChromeFocus);

  check("applicant pages: zero runtime pageerrors", pageErrors.length === 0, pageErrors);
}
await applicantContext.close();

// YL regression (paper tone default must stay unchanged)
const ylContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
await ylContext.addCookies([{ name: "registration_refresh", value: "1841".repeat(16), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
const ylPage = await ylContext.newPage();
await ylPage.goto(WEB + "/yl", { waitUntil: "domcontentloaded" });
await ylPage.waitForTimeout(1800);
for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  await ylPage.setViewportSize(vp); await ylPage.waitForTimeout(350); await ylPage.evaluate(() => window.scrollTo(0, 0));
  await shoot(ylPage, `yl-${vp.width}`, `${MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head ec7ed1ae)"} regression — YL /yl stays paper tone (unchanged) · ${vp.width}×${vp.height} · synthetic leader B`);
  if (IS_AFTER) {
    const tone = await ylPage.evaluate(() => ({ tones: [...document.querySelectorAll("[data-tone]")].map(e => e.getAttribute("data-tone")), overflow: document.documentElement.scrollWidth - window.innerWidth }));
    check(`YL /yl ${vp.width}: paper tone unchanged (no applicant tone) and no overflow`, tone.tones.includes("paper") && !tone.tones.includes("applicant") && tone.overflow <= 0, tone);
  }
}
await ylContext.close();

// Staff regression (tone=staff must stay byte-identical before/after)
const staffContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "th-TH", reducedMotion: "reduce" });
const staffPage = await staffContext.newPage();
await staffPage.goto(WEB + "/staff/login", { waitUntil: "domcontentloaded" });
await staffPage.getByRole("textbox", { name: "Username" }).fill("thyc184-admissions");
await staffPage.locator('input[autocomplete="current-password"]').fill("Synthetic-184-Staff!");
await staffPage.getByRole("button", { name: "Sign in" }).click();
await staffPage.waitForURL(`${WEB}/staff`, { timeout: 20000 });
await staffPage.goto(WEB + "/staff/applicants", { waitUntil: "domcontentloaded" });
await staffPage.getByRole("heading", { name: "ผู้สมัครทั้งหมด" }).waitFor({ timeout: 25000 });
await staffPage.waitForTimeout(1200);
for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  await staffPage.setViewportSize(vp); await staffPage.waitForTimeout(350); await staffPage.evaluate(() => window.scrollTo(0, 0));
  await shoot(staffPage, `staff-applicants-${vp.width}`, `${MODE === "before" ? "BEFORE (base 2a97b15a)" : "AFTER (head ec7ed1ae)"} regression — Staff /staff/applicants stays staff tone (unchanged) · ${vp.width}×${vp.height} · synthetic admissions account`);
  if (IS_AFTER) {
    const tone = await staffPage.evaluate(() => ({ tones: [...document.querySelectorAll("[data-tone]")].map(e => e.getAttribute("data-tone")), overflow: document.documentElement.scrollWidth - window.innerWidth }));
    check(`Staff /staff/applicants ${vp.width}: staff tone unchanged (no applicant tone) and no overflow`, tone.tones.includes("staff") && !tone.tones.includes("applicant") && tone.overflow <= 0, tone);
  }
}
await staffContext.close();

if (IS_AFTER) await writeFile(`${OUT}/metrics.json`, JSON.stringify({ testedWeb, testedApi: report.testedApi, metrics: afterMetrics }, null, 2));
const summary = { mode: MODE, testedWeb, checks: report.checks.length, passed: report.checks.filter(c => c.ok).length, failed: report.failures.length, screenshots: report.screenshots.length };
report.summary = summary;
await writeFile(`${OUT}/evidence.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary));
await browser.close();
if (report.failures.length) process.exit(1);
