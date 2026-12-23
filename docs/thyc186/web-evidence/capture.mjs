import pw from "/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc186-web/node_modules/.pnpm/playwright-core@1.65.1/node_modules/playwright-core/index.mjs";
import { mkdir, writeFile } from "node:fs/promises";

const { chromium } = pw;
const MODE = process.argv[2] === "before" ? "before" : "after";
const WEB = MODE === "before" ? "http://127.0.0.1:3074" : "http://127.0.0.1:3075";
const ROOT = "/Users/siradanaisutin/OpenBot/Shared/THYC-186/web-evidence";
const OUT = `${ROOT}/${MODE}`;
const testedWeb = MODE === "before" ? "14a64fe3" : "334c0fc8";
const testedApi = "e2dc6c3a";
const G = "00000000-0000-4000-8000-000000002841";
const APPLICANT = "00000000-0000-4000-8000-000000001860";
const report = { mode: MODE, testedWeb, testedApi, environment: "Next.js production build + isolated PostgreSQL 17.6 registration_feature_test, synthetic fixtures only", checks: [], failures: [], screenshots: [], metrics: [] };
const check = (name, ok, detail) => { const rec = { name, ok: !!ok, detail }; report.checks.push(rec); if (!ok) { report.failures.push(rec); console.log("FAIL", name, JSON.stringify(detail).slice(0, 900)); } return !!ok; };
const stateTag = MODE === "before" ? "BEFORE (base 14a64fe3)" : "AFTER (head 334c0fc8)";
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const ylRoutes = [
  ["yl", "/yl", "ภาพรวมการเป็นผู้นำ", "เข้าสู่พื้นที่ YL"],
  ["yl-groups", "/yl/groups", "กลุ่มของฉัน", "กลุ่มผู้สมัคร"],
  ["yl-group", `/yl/groups/${G}`, "กลุ่มของฉัน", "กลุ่มของฉัน"],
  ["yl-endorsement", `/yl/groups/${G}/endorsement`, "กลุ่มของฉัน", "จดหมายรับรองของกลุ่ม"],
  ["yl-workshops", `/yl/groups/${G}/members/00000000-0000-4000-8000-000000001841/workshops`, "กลุ่มของฉัน", "Workshop"],
];
const applicantRoutes = [["applicant-apply", "/", "ใบสมัคร"], ["applicant-status", "/status", "สถานะใบสมัคร"], ["applicant-messages", "/messages", "ข้อความถึงทีมงาน"], ["applicant-help", "/help", "คู่มือการสมัคร"]];
const staffRoutes = [["staff-overview", "/staff", "ภาพรวมงานรับสมัคร"], ["staff-applicants", "/staff/applicants", "ผู้สมัครทั้งหมด"], ["staff-b3", `/staff/applicants/${APPLICANT}`, "ศิรดนัย ทดสอบจัดการ"], ["staff-documents", `/staff/applicants/${APPLICANT}/documents`, "เอกสารผู้สมัคร"]];

async function newContext(viewport) {
  return browser.newContext({ viewport, locale: "th-TH", timezoneId: "Asia/Bangkok", reducedMotion: "reduce" });
}
async function shot(page, name, caption) {
  await page.waitForTimeout(220);
  await page.waitForFunction(() => [...document.querySelectorAll("img")].every(img => img.complete && img.naturalWidth > 0), { timeout: 6000 }).catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  const vp = page.viewportSize();
  report.screenshots.push({ file: `${name}.png`, caption, viewport: `${vp.width}x${vp.height}`, testedWeb, testedApi });
}

async function readShell(page) {
  return page.evaluate(() => {
    const shell = document.querySelector('[data-tone]');
    if (!shell) return { missing: true, overflow: document.documentElement.scrollWidth - innerWidth };
    const all = sel => [...shell.querySelectorAll(sel)];
    const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.display !== "none" && s.visibility !== "hidden" && r.bottom > 0 && r.top < innerHeight; };
    const cs = el => el ? getComputedStyle(el) : null;
    const rect = el => el ? (r => ({ x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1) }))(el.getBoundingClientRect()) : null;
    const aside = shell.querySelector("aside");
    const brand = all('[class*="brand"]').find(el => !String(el.className).includes("brandCopy") && el.querySelector(".brand-logo")) || all('[class*="brand"]')[0] || null;
    const brandCopy = shell.querySelector('[class*="brandCopy"]');
    const logo = shell.querySelector(".brand-logo");
    const topbarArea = shell.querySelector('[class*="topbarArea"]');
    const topbarDot = shell.querySelector('[class*="topbarDot"]');
    const nav = shell.querySelector('nav[aria-label="เมนูผู้นำกลุ่ม"]');
    const workspace = shell.querySelector('[class*="workspace"]');
    const workspaceLabel = shell.querySelector('[class*="workspaceLabel"]');
    const navSection = shell.querySelector('[class*="navSection"]');
    const account = aside ? [...aside.children].find(el => String(el.className).includes("account")) : null;
    const accountRow = account?.querySelector('[class*="accountRow"]') || null;
    const avatar = account?.querySelector('[class*="avatar"]') || null;
    const signout = account?.querySelector('button') || null;
    const links = nav ? [...nav.querySelectorAll("a")] : [];
    const more = nav?.querySelector('button[aria-haspopup="dialog"]') || null;
    const navList = nav?.querySelector("ul");
    const visibleTabs = navList ? [...navList.children].filter(li => vis(li) && li.getBoundingClientRect().bottom > innerHeight - 120) : [];
    const activeLink = links.find(a => a.getAttribute("aria-current") === "page") || null;
    const activeVisible = links.find(a => vis(a) && a.getAttribute("aria-current") === "page") || null;
    const inactiveVisible = links.find(a => vis(a) && !a.getAttribute("aria-current")) || null;
    const activeMark = activeVisible?.querySelector('[class*="navMark"]') || null;
    const inactiveMark = inactiveVisible?.querySelector('[class*="navMark"]') || null;
    const activeCss = activeVisible ? getComputedStyle(activeVisible) : null;
    const activeBefore = activeVisible ? getComputedStyle(activeVisible, "::before") : null;
    const moreMark = more?.querySelector('[class*="navMark"]') || null;
    const allFocusable = [...shell.querySelectorAll('a, button')].filter(vis).map(el => { const r = el.getBoundingClientRect(); return { text: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40), tag: el.tagName, w: Math.round(r.width), h: Math.round(r.height), fs: getComputedStyle(el).fontSize }; });
    const fonts = [...shell.querySelectorAll("a, button, strong, p, span")].slice(0, 80).map(el => getComputedStyle(el).fontFamily);
    return {
      path: location.pathname,
      overflow: document.documentElement.scrollWidth - innerWidth,
      tone: shell.getAttribute("data-tone"),
      htmlBg: getComputedStyle(document.body).backgroundColor,
      sidebar: aside ? { display: cs(aside).display, bg: cs(aside).backgroundColor, borderRight: `${cs(aside).borderRightWidth} ${cs(aside).borderRightStyle} ${cs(aside).borderRightColor}`, rect: rect(aside), padding: cs(aside).padding } : null,
      brand: brand ? { bg: cs(brand).backgroundColor, borderBottom: `${cs(brand).borderBottomWidth} ${cs(brand).borderBottomStyle} ${cs(brand).borderBottomColor}`, rect: rect(brand), padding: cs(brand).padding, gap: cs(brand).gap } : null,
      logo: logo ? { rect: rect(logo) } : null,
      brandCopy: brandCopy ? { text: brandCopy.innerText.replace(/\n+/g, " | "), display: cs(brandCopy).display, strongFont: brandCopy.querySelector("strong") ? cs(brandCopy.querySelector("strong")).fontFamily : null, strongSize: brandCopy.querySelector("strong") ? cs(brandCopy.querySelector("strong")).fontSize : null } : null,
      topbarArea: topbarArea ? { display: cs(topbarArea).display, text: topbarArea.textContent, color: cs(topbarArea).color, fontSize: cs(topbarArea).fontSize, fontWeight: cs(topbarArea).fontWeight, whiteSpace: cs(topbarArea).whiteSpace, rect: rect(topbarArea) } : null,
      topbarDot: topbarDot ? { rect: rect(topbarDot), bg: cs(topbarDot).backgroundColor, radius: cs(topbarDot).borderRadius } : null,
      workspace: workspace ? { display: cs(workspace).display, text: workspace.innerText.replace(/\n+/g, " | "), rect: rect(workspace) } : null,
      workspaceLabel: workspaceLabel ? { text: workspaceLabel.textContent, color: cs(workspaceLabel).color, fontWeight: cs(workspaceLabel).fontWeight, fontSize: cs(workspaceLabel).fontSize } : null,
      navSection: navSection ? { display: cs(navSection).display, text: navSection.textContent } : null,
      nav: nav ? { label: nav.getAttribute("aria-label"), bg: cs(nav).backgroundColor, borderTop: `${cs(nav).borderTopWidth} ${cs(nav).borderTopStyle} ${cs(nav).borderTopColor}`, shadow: cs(nav).boxShadow, rect: rect(nav), minHeight: cs(nav).minHeight, position: cs(nav).position } : null,
      links: links.map(a => ({ text: a.getAttribute("aria-label"), href: a.getAttribute("href"), current: a.getAttribute("aria-current"), visible: vis(a), h: +a.getBoundingClientRect().height.toFixed(1), color: cs(a).color, weight: cs(a).fontWeight, bg: cs(a).backgroundColor, radius: cs(a).borderRadius, border: cs(a).borderTopWidth + " " + cs(a).borderTopColor, shadow: cs(a).boxShadow, markBg: a.querySelector('[class*="navMark"]') ? cs(a.querySelector('[class*="navMark"]')).backgroundColor : null, markColor: a.querySelector('[class*="navMark"]') ? cs(a.querySelector('[class*="navMark"]')).color : null, markRect: rect(a.querySelector('[class*="navMark"]')) })),
      active: activeVisible ? { text: activeVisible.getAttribute("aria-label"), bg: activeCss.backgroundColor, color: activeCss.color, weight: activeCss.fontWeight, border: activeCss.borderTopWidth + " " + activeCss.borderTopStyle + " " + activeCss.borderTopColor, radius: activeCss.borderRadius, shadow: activeCss.boxShadow, markBg: activeMark ? cs(activeMark).backgroundColor : null, markColor: activeMark ? cs(activeMark).color : null, markRect: rect(activeMark), indicator: activeBefore ? { w: activeBefore.width, h: activeBefore.height, bg: activeBefore.backgroundColor, top: activeBefore.top, opacity: activeBefore.opacity, transform: activeBefore.transform, radius: activeBefore.borderRadius } : null } : null,
      inactive: inactiveVisible ? { text: inactiveVisible.getAttribute("aria-label"), color: cs(inactiveVisible).color, weight: cs(inactiveVisible).fontWeight, bg: cs(inactiveVisible).backgroundColor, markBg: inactiveMark ? cs(inactiveMark).backgroundColor : null, markColor: inactiveMark ? cs(inactiveMark).color : null } : null,
      more: more ? { display: cs(more).display, visible: vis(more), text: more.textContent.trim(), dataActive: more.getAttribute("data-active"), ariaExpanded: more.getAttribute("aria-expanded"), ariaHaspopup: more.getAttribute("aria-haspopup"), rect: rect(more), markBg: moreMark ? cs(moreMark).backgroundColor : null, markColor: moreMark ? cs(moreMark).color : null, color: cs(more).color, weight: cs(more).fontWeight } : null,
      visibleTabs: visibleTabs.map(li => ({ rect: rect(li), text: (li.textContent || "").trim().slice(0, 20) })),
      account: account ? { bg: cs(account).backgroundColor, border: cs(account).borderTopWidth + " " + cs(account).borderTopColor, radius: cs(account).borderRadius, padding: cs(account).padding, display: cs(account).display, rect: rect(account), borderColor: cs(account).borderTopColor } : null,
      accountRow: accountRow ? { display: cs(accountRow).display } : null,
      avatar: avatar ? { rect: rect(avatar), bg: cs(avatar).backgroundColor, color: cs(avatar).color, fontSize: cs(avatar).fontSize } : null,
      signout: signout ? { aria: signout.getAttribute("aria-label"), rect: rect(signout), bg: cs(signout).backgroundColor, color: cs(signout).color, border: cs(signout).borderTopWidth + " " + cs(signout).borderTopColor, minHeight: cs(signout).minHeight } : null,
      activeLinkLabel: activeLink?.getAttribute("aria-label") || null,
      focusables: allFocusable,
      hasJaoLatte: fonts.some(f => /JaoLatte/i.test(f)),
      logoComputedRect: logo ? rect(logo) : null,
      brandRect: brand ? rect(brand) : null,
    };
  });
}

async function tabAudit(page, wanted) {
  // Keyboard traversal from top of document collects focus-visible rings for leader shell controls.
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur?.(); });
  await page.locator("body").click({ position: { x: 1, y: 1 } }).catch(() => {});
  const seen = [];
  for (let i = 0; i < 32; i++) {
    await page.keyboard.press("Tab");
    const a = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const s = getComputedStyle(el);
      return { tag: el.tagName, label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 60), haspopup: el.getAttribute("aria-haspopup"), inShell: !!el.closest('[data-tone="leader"]'), focusVisible: el.matches(":focus-visible"), outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, outlineOffset: s.outlineOffset, h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width) };
    });
    if (!a) continue;
    if (!seen.some(x => x.label === a.label && x.tag === a.tag)) seen.push(a);
    if (wanted && a.label.includes(wanted) && a.focusVisible) return { seen, hit: a };
    if (seen.length > 14) break;
  }
  return { seen, hit: null };
}

async function captureYl() {
  const context = await newContext({ width: 1440, height: 900 });
  await context.addCookies([{ name: "registration_refresh", value: "1841".repeat(16), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 180)));
  for (const [name, path, activeLabel, h1Text] of ylRoutes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(WEB + path, { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้นำกลุ่ม"]').waitFor({ timeout: 25000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(1100);
    await shot(page, `${name}-1440`, `${stateTag} — ${path} — YL shell desktop · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const m1440 = await readShell(page);
    report.metrics.push({ area: "yl", route: name, viewport: "1440x900", ...m1440 });
    check(`YL ${path} 1440: no horizontal overflow`, m1440.overflow <= 0, m1440.overflow);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(450);
    await shot(page, `${name}-390`, `${stateTag} — ${path} — YL shell mobile · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const m390 = await readShell(page);
    report.metrics.push({ area: "yl", route: name, viewport: "390x844", ...m390 });
    check(`YL ${path} 390: no horizontal overflow`, m390.overflow <= 0, m390.overflow);
    if (MODE === "after") {
      check(`YL ${path} 1440: tone=leader, 5 YL links, active=${activeLabel}, exactly one aria-current`, m1440.tone === "leader" && m1440.links.length === 5 && m1440.activeLinkLabel === activeLabel && m1440.links.filter(l => l.current === "page").length === 1, { tone: m1440.tone, active: m1440.activeLinkLabel, links: m1440.links.map(l => ({ t: l.text, cur: l.current })) });
      check(`YL ${path} 1440: sidebar 252px canvas + 5 visible links, no More row on desktop, active white card + orange navMark 28×28 + indicator 4×24`, m1440.sidebar?.rect.w === 252 && m1440.sidebar?.bg === "rgb(250, 249, 246)" && m1440.sidebar?.borderRight === "1px solid rgb(230, 217, 198)" && m1440.links.filter(l => l.visible).length === 5 && m1440.more?.visible === false && m1440.active?.bg === "rgb(255, 255, 255)" && m1440.active?.color === "rgb(34, 32, 33)" && m1440.active?.weight === "600" && m1440.active?.border === "1px solid rgb(230, 217, 198)" && m1440.active?.markBg === "rgb(236, 117, 46)" && m1440.active?.markColor === "rgb(34, 32, 33)" && Math.abs((m1440.active?.markRect?.w || 0) - 28) <= 0.6 && Math.abs((m1440.active?.markRect?.h || 0) - 28) <= 0.6 && m1440.active?.indicator?.w === "4px" && m1440.active?.indicator?.h === "24px" && m1440.active?.indicator?.bg === "rgb(236, 117, 46)", { sidebar: m1440.sidebar, active: m1440.active, more: m1440.more, visible: m1440.links.filter(l => l.visible).length });
      check(`YL ${path} 1440: account card white + avatar 34px + signout >=44px; brand/workspace editorial + no JaoLatte`, m1440.account?.bg === "rgb(255, 255, 255)" && m1440.account?.radius === "14px" && m1440.avatar?.bg === "rgb(34, 32, 33)" && Math.abs((m1440.avatar?.rect.w || 0) - 34) <= 0.6 && (m1440.signout?.rect.h || 0) >= 44 && /Youth Challenge 2027/.test(m1440.brandCopy?.text || "") && /พื้นที่ YL/.test(m1440.brandCopy?.text || "") && m1440.workspaceLabel?.text === "พื้นที่ YL" && m1440.navSection?.text === "เมนูหลัก" && !m1440.hasJaoLatte, { account: m1440.account, avatar: m1440.avatar, signout: m1440.signout, brandCopy: m1440.brandCopy, workspace: m1440.workspaceLabel, navSection: m1440.navSection, jao: m1440.hasJaoLatte });
      check(`YL ${path} 1440: interactive shell targets >=44px`, m1440.focusables.every(el => el.h >= 44), m1440.focusables.filter(el => el.h < 44));
      check(`YL ${path} 390: tone=leader, paper-light 58px topbar + 44px logo + dot 7px + พื้นที่ YL + transparent 44×44 signout`, m390.tone === "leader" && m390.brand?.bg === "rgb(250, 249, 246)" && m390.brand?.borderBottom === "1px solid rgb(230, 217, 198)" && Math.abs((m390.brand?.rect.h || 0) - 58) <= 1 && Math.abs((m390.logo?.rect.w || 0) - 44) <= 0.6 && ["flex", "inline-flex"].includes(m390.topbarArea?.display) && /พื้นที่ YL/.test(m390.topbarArea?.text || "") && m390.topbarDot?.bg === "rgb(236, 117, 46)" && Math.abs((m390.topbarDot?.rect.w || 0) - 7) <= 0.6 && m390.signout?.bg === "rgba(0, 0, 0, 0)" && Math.abs((m390.signout?.rect.w || 0) - 44) <= 0.6 && Math.abs((m390.signout?.rect.h || 0) - 44) <= 0.6 && m390.signout?.aria === "ออกจากระบบ", { brand: m390.brand, logo: m390.logo, topbarArea: m390.topbarArea, dot: m390.topbarDot, signout: m390.signout });
      check(`YL ${path} 390: bottom tabbar white .97 + border + 5 equal slots >=61px (4 tabs + More), active transparent + peach navMark 30×26 + orange label 600 + 28×3 indicator, inactive muted`, m390.nav?.position === "fixed" && /rgba\(255, 255, 255, 0\.97\)/.test(m390.nav?.bg || "") && m390.nav?.borderTop === "1px solid rgb(230, 217, 198)" && m390.visibleTabs.length === 5 && m390.visibleTabs.every(t => t.rect.h >= 61 && Math.abs(t.rect.w - m390.visibleTabs[0].rect.w) <= 1) && m390.active?.bg === "rgba(0, 0, 0, 0)" && m390.active?.color === "rgb(168, 68, 0)" && m390.active?.weight === "600" && m390.active?.markBg === "rgb(255, 230, 190)" && m390.active?.markColor === "rgb(168, 68, 0)" && Math.abs((m390.active?.markRect?.w || 0) - 30) <= 0.6 && Math.abs((m390.active?.markRect?.h || 0) - 26) <= 0.6 && m390.active?.indicator?.w === "28px" && m390.active?.indicator?.h === "3px" && m390.active?.indicator?.bg === "rgb(236, 117, 46)" && m390.inactive?.color === "rgb(98, 93, 91)" && m390.inactive?.markBg === "rgba(0, 0, 0, 0)" && m390.inactive?.markColor === "rgb(98, 93, 91)" && m390.more?.visible === true && m390.more?.markBg === "rgba(0, 0, 0, 0)" && m390.more?.markColor === "rgb(98, 93, 91)", { nav: m390.nav, tabs: m390.visibleTabs, active: m390.active, inactive: m390.inactive, more: m390.more });
      check(`YL ${path} 390: visible shell targets >=44px and no JaoLatte`, m390.focusables.every(el => el.h >= 44) && !m390.hasJaoLatte, { small: m390.focusables.filter(el => el.h < 44), jao: m390.hasJaoLatte });
    } else {
      check(`before YL ${path} 390: legacy paper shell active orange block (baseline)`, m390.tone === "paper" && m390.active?.bg === "rgb(236, 117, 46)" && m390.active?.markBg === null, { tone: m390.tone, active: m390.active });
    }
  }
  if (MODE === "after") {
    // More sheet + focus assertions on /yl mobile (fresh navigation in same session)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(WEB + "/yl", { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้นำกลุ่ม"]').waitFor({ timeout: 25000 });
    await page.waitForTimeout(900);
    const more = page.locator('nav[aria-label="เมนูผู้นำกลุ่ม"] button[aria-haspopup="dialog"]');
    await more.click();
    const dialog = page.getByRole("dialog", { name: "เพิ่มเติม" });
    await dialog.waitFor();
    await page.waitForTimeout(250);
    await shot(page, "more-open-390", `AFTER (head 334c0fc8) — /yl — More sheet open with คู่มือการสมัคร · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const dmore = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]'); const link = d?.querySelector("a"); const close = d?.querySelector("button[aria-label]");
      const ls = link ? getComputedStyle(link) : null; const lr = link?.getBoundingClientRect(); const cr = close?.getBoundingClientRect();
      const r = d?.getBoundingClientRect();
      return { text: d?.innerText || "", cls: d?.className || "", linkHref: link?.getAttribute("href") || null, linkCurrent: link?.getAttribute("aria-current") || null, linkBg: ls?.backgroundColor || null, linkColor: ls?.color || null, linkWeight: ls?.fontWeight || null, linkRect: lr ? { w: Math.round(lr.width), h: Math.round(lr.height) } : null, hasMark: !!link?.querySelector('[class*="navMark"]'), closeH: cr ? Math.round(cr.height) : null, rect: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) } : null, overflow: document.documentElement.scrollWidth - innerWidth, hasSignout: !!d && [...d.querySelectorAll("button")].some(b => (b.getAttribute("aria-label") || b.textContent || "").includes("ออกจากระบบ")), moreExpanded: document.querySelector('button[aria-haspopup="dialog"]')?.getAttribute("aria-expanded") };
    });
    report.metrics.push({ area: "yl", state: "more-open", viewport: "390x844", ...dmore });
    check("YL 390 More sheet: title เพิ่มเติม, description เมนูผู้นำกลุ่ม, link คู่มือการสมัคร with navMark, no staff footer/signout, target >=44, no overflow", dmore.text.includes("เพิ่มเติม") && dmore.text.includes("เมนูผู้นำกลุ่ม") && dmore.text.includes("คู่มือการสมัคร") && dmore.linkHref === "/help" && dmore.hasMark && dmore.linkRect?.h >= 44 && dmore.linkRect?.w >= 44 && !dmore.hasSignout && dmore.overflow <= 0 && dmore.rect.top >= 0 && dmore.rect.bottom <= 844, dmore);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    check("YL 390 More sheet: Escape closes and returns focus to More button", await page.evaluate(() => document.activeElement?.getAttribute("aria-haspopup") === "dialog"), await page.evaluate(() => ({ tag: document.activeElement?.tagName, text: document.activeElement?.textContent?.trim().slice(0, 30), popup: document.activeElement?.getAttribute("aria-haspopup") })));
    const focusMobile = await tabAudit(page, "เพิ่มเติม");
    report.metrics.push({ area: "yl", state: "focus-mobile-tabs", ...focusMobile });
    const moreHit = focusMobile.seen.find(x => x.label.includes("เพิ่มเติม") && x.focusVisible);
    check("YL 390 focus: tabbar More button focus ring 3px solid rgb(31, 88, 176) offset 3px", moreHit && moreHit.outlineStyle === "solid" && moreHit.outlineWidth === "3px" && moreHit.outlineColor === "rgb(31, 88, 176)" && moreHit.outlineOffset === "3px", focusMobile.seen);
    await page.locator('nav[aria-label="เมนูผู้นำกลุ่ม"] button[aria-haspopup="dialog"]').click();
    await dialog.waitFor();
    await page.waitForTimeout(150);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    const moreDialogFocus = await page.evaluate(() => { const el = document.activeElement; const s = getComputedStyle(el); return { tag: el?.tagName, text: (el?.getAttribute("aria-label") || el?.textContent || "").trim(), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset }; });
    report.metrics.push({ area: "yl", state: "focus-more-dialog-link", ...moreDialogFocus });
    check("YL 390 focus: More dialog link focus ring 3px solid rgb(31, 88, 176) offset 3px", moreDialogFocus.text.includes("คู่มือการสมัคร") && moreDialogFocus.style === "solid" && moreDialogFocus.width === "3px" && moreDialogFocus.color === "rgb(31, 88, 176)" && moreDialogFocus.offset === "3px", moreDialogFocus);
    await page.screenshot({ path: `${OUT}/focus-mobile-more-390.png`, fullPage: false });
    report.screenshots.push({ file: "focus-mobile-more-390.png", caption: `AFTER (head 334c0fc8) — /yl — focus ring #1F58B0 3px offset 3px on คู่มือการสมัคร in More dialog · 390×844 · web ${testedWeb} / API fixture ${testedApi}`, viewport: "390x844", testedWeb, testedApi });
    await page.keyboard.press("Escape");
    // Desktop focus + screenshots
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(WEB + "/yl", { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้นำกลุ่ม"]').waitFor({ timeout: 25000 });
    await page.waitForTimeout(700);
    const focusDesktopNav = await tabAudit(page, "กลุ่มของฉัน");
    report.metrics.push({ area: "yl", state: "focus-desktop-nav", ...focusDesktopNav });
    const navHit = focusDesktopNav.hit;
    check("YL 1440 focus: sidebar nav link focus ring 3px solid rgb(31, 88, 176) offset 3px", navHit && navHit.outlineStyle === "solid" && navHit.outlineWidth === "3px" && navHit.outlineColor === "rgb(31, 88, 176)" && navHit.outlineOffset === "3px" && navHit.h >= 44, { hit: navHit, seen: focusDesktopNav.seen });
    await page.screenshot({ path: `${OUT}/focus-desktop-nav-1440.png`, fullPage: false });
    report.screenshots.push({ file: "focus-desktop-nav-1440.png", caption: `AFTER (head 334c0fc8) — /yl — keyboard focus ring #1F58B0 3px offset 3px on กลุ่มของฉัน sidebar link · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`, viewport: "1440x900", testedWeb, testedApi });
    const focusDesktopSignout = await tabAudit(page, "ออกจากระบบ");
    report.metrics.push({ area: "yl", state: "focus-desktop-signout", ...focusDesktopSignout });
    const signHit = focusDesktopSignout.hit;
    check("YL 1440 focus: signout button focus ring 3px solid rgb(31, 88, 176) offset 3px", signHit && signHit.outlineStyle === "solid" && signHit.outlineWidth === "3px" && signHit.outlineColor === "rgb(31, 88, 176)" && signHit.outlineOffset === "3px" && signHit.h >= 44, { hit: signHit, seen: focusDesktopSignout.seen });
    await page.screenshot({ path: `${OUT}/focus-desktop-signout-1440.png`, fullPage: false });
    report.screenshots.push({ file: "focus-desktop-signout-1440.png", caption: `AFTER (head 334c0fc8) — /yl — keyboard focus ring #1F58B0 3px offset 3px on ออกจากระบบ ghost button · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`, viewport: "1440x900", testedWeb, testedApi });
  }
  check(`YL capture: no page errors`, errors.length === 0, errors);
  await context.close();
}

async function captureRegressionApplicant() {
  const context = await newContext({ width: 1440, height: 900 });
  await context.addCookies([{ name: "registration_refresh", value: "1840".repeat(16), domain: "127.0.0.1", path: "/v1/auth", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 180)));
  for (const [name, path] of applicantRoutes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(WEB + path, { waitUntil: "domcontentloaded" });
    await page.locator('nav[aria-label="เมนูผู้สมัคร"]').waitFor({ timeout: 25000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(1000);
    await shot(page, `${name}-1440`, `${stateTag} — ${path} — applicant shell regression (unchanged) · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const o1 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`regression applicant ${path} 1440: no overflow`, o1 <= 0, o1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(450);
    await shot(page, `${name}-390`, `${stateTag} — ${path} — applicant shell regression (unchanged) · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const o2 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`regression applicant ${path} 390: no overflow`, o2 <= 0, o2);
  }
  check("regression applicant capture: no page errors", errors.length === 0, errors);
  await context.close();
}

async function captureRegressionStaff() {
  const context = await newContext({ width: 1440, height: 900 });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 180)));
  await page.goto(WEB + "/staff/login", { waitUntil: "domcontentloaded" });
  await page.locator("#staff-username").fill("thyc184-combined");
  await page.locator("#staff-current-password").fill("Synthetic-184-Staff!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => new URL(url).pathname !== "/staff/login", { timeout: 20000 });
  for (const [name, path] of staffRoutes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(WEB + path, { waitUntil: "domcontentloaded" });
    await page.locator("main.staff-main").waitFor({ timeout: 25000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(950);
    await shot(page, `${name}-1440`, `${stateTag} — ${path} — Staff shell regression (unchanged) · 1440×900 · web ${testedWeb} / API fixture ${testedApi}`);
    const o1 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`regression staff ${path} 1440: no overflow`, o1 <= 0, o1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(450);
    await shot(page, `${name}-390`, `${stateTag} — ${path} — Staff shell regression (unchanged) · 390×844 · web ${testedWeb} / API fixture ${testedApi}`);
    const o2 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`regression staff ${path} 390: no overflow`, o2 <= 0, o2);
  }
  check("regression staff capture: no page errors", errors.length === 0, errors);
  await context.close();
}

try {
  await captureYl();
  await captureRegressionApplicant();
  await captureRegressionStaff();
  report.ok = report.failures.length === 0;
  await writeFile(`${OUT}/evidence.json`, JSON.stringify(report, null, 2));
  await writeFile(`${OUT}/metrics.json`, JSON.stringify(report.metrics, null, 2));
  console.log(`${MODE}: checks=${report.checks.length} failures=${report.failures.length} screenshots=${report.screenshots.length}`);
} catch (err) {
  console.error(`${MODE} capture crashed`, err);
  report.ok = false; report.crash = String(err);
  try { await writeFile(`${OUT}/evidence.json`, JSON.stringify(report, null, 2)); } catch {}
  process.exitCode = 1;
} finally { await browser.close(); }
