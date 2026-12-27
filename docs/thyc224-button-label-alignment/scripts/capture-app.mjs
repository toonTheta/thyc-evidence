import fs from 'node:fs';
import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc224-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';

const T = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc224-r3';
const API = 'http://127.0.0.1:18783';
const BASE_BEFORE = 'http://127.0.0.1:4489';
const BASE_AFTER = 'http://127.0.0.1:4490';
const BEFORE_SHA = '2c6137cbc1cf2a8c925a076608a09b087c734805';
const AFTER_SHA = '511de0b9b7c3c6af930dcec5ece8bf35ec06e1e9';
const VIEWS = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}
const statusBody = await (await fetch(`${API}/v1/registration/status`)).text();

const collectScript = (selectors) => {
  const round = v => Math.round(v * 1000) / 1000;
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: round(r.left), top: round(r.top), width: round(r.width), height: round(r.height), right: round(r.right), bottom: round(r.bottom) }; };
  const els = [];
  for (const sel of selectors) for (const el of document.querySelectorAll(sel)) if (!els.includes(el)) els.push(el);
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const out = [];
  for (const el of els) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    let label = null;
    if (el.tagName === 'A') {
      label = Array.from(el.children).find(c => !(c.className || '').includes('buttonLinkIcon')) ?? null;
    } else {
      label = el.querySelector('[class*="buttonLabel"]') ?? Array.from(el.children).find(c => c.tagName === 'SPAN') ?? null;
    }
    const lcs = label ? getComputedStyle(label) : null;
    const spinner = el.querySelector('[class*="spinner"]');
    const icon = el.querySelector('svg');
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    out.push({
      tag: el.tagName.toLowerCase(), text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
      ariaLabel: el.getAttribute('aria-label'), className: el.className,
      buttonRect: rect(el), backgroundColor: cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? bodyBg : cs.backgroundColor,
      color: cs.color, fontSize: cs.fontSize, lineHeight: cs.lineHeight, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom,
      paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, minHeight: cs.minHeight, gap: cs.gap,
      display: cs.display, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth,
      disabled: !!el.disabled, ariaBusy: el.getAttribute('aria-busy'), dataLoading: el.getAttribute('data-loading'),
      scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
      label: label ? {
        text: (label.textContent || '').trim(), rect: rect(label), className: label.className,
        display: lcs.display, transform: lcs.transform,
      } : null,
      spinner: spinner ? { rect: rect(spinner), className: spinner.className } : null,
      icon: icon ? { rect: rect(icon), className: icon.className, transform: getComputedStyle(icon).transform } : null,
    });
  }
  return {
    url: location.href, viewport: { w: innerWidth, h: innerHeight },
    scrollX: window.scrollX, scrollY: window.scrollY,
    docWidth: document.documentElement.scrollWidth, docHeight: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth > innerWidth,
    buttons: out,
  };
};

const results = [];
const browser = await chromium.launch();
try {
  for (const phase of ['before', 'after']) {
    const base = phase === 'before' ? BASE_BEFORE : BASE_AFTER;
    const sha = phase === 'before' ? BEFORE_SHA : AFTER_SHA;
    for (const { w, h } of VIEWS) {
      // 1. /status draft (owner-reported primary/secondary/update)
      await control({ mode: 'profile-missing', reset: true, ylManageGroups: false });
      let context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
      let page = await context.newPage();
      const errors = [];
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      page.on('pageerror', err => errors.push(String(err)));
      await page.goto(`${base}/status`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-status]', { timeout: 30000 });
      await page.waitForTimeout(1100);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(200);
      const fileStatus = `thyc224-app-${phase}-status-${w}x${h}.png`;
      let metrics = await page.evaluate(collectScript, ['[data-status] a', '[data-status] button']);
      await page.screenshot({ path: `${T}/shots/${fileStatus}` });
      results.push({ scenario: 'status', phase, sha, viewport: { w, h }, file: fileStatus, consoleErrors: [...errors], metrics });

      // 2. /status loading (click update button, delayed status GET)
      await page.route('**/v1/registration/status*', async route => {
        await new Promise(resolve => setTimeout(resolve, 2200));
        await route.fulfill({ status: 200, contentType: 'application/json', body: statusBody }).catch(() => {});
      });
      const updateButton = page.getByRole('button', { name: /อัปเดตสถานะ/ }).first();
      let loadingError = null;
      if (await updateButton.count()) {
        await updateButton.click();
        await page.waitForSelector('button[data-loading] [class*="spinner"], button[data-loading]', { timeout: 5000 }).catch(err => { loadingError = String(err); });
        await page.waitForTimeout(150);
        const fileLoading = `thyc224-app-${phase}-status-loading-${w}x${h}.png`;
        const loadingMetrics = await page.evaluate(collectScript, ['[data-status] button[data-loading]', '[data-status] a']);
        await page.screenshot({ path: `${T}/shots/${fileLoading}` });
        results.push({ scenario: 'status-loading', phase, sha, viewport: { w, h }, file: fileLoading, consoleErrors: [...errors], loadingError, metrics: loadingMetrics });
      } else {
        results.push({ scenario: 'status-loading', phase, sha, viewport: { w, h }, file: null, consoleErrors: [...errors], loadingError: 'update button not found', metrics: null });
      }
      await context.close();

      // 3. / editor synthetic profile-missing
      await control({ mode: 'profile-missing', reset: true, ylManageGroups: false });
      context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
      page = await context.newPage();
      const editorErrors = [];
      page.on('console', msg => { if (msg.type() === 'error') editorErrors.push(msg.text()); });
      page.on('pageerror', err => editorErrors.push(String(err)));
      await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.step1-stepper', { timeout: 30000 });
      await page.waitForTimeout(1000);

      // reference copy button
      const ref = page.locator('[data-testid="reference-code"]');
      if (await ref.count()) {
        await ref.first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(250);
        const fileRef = `thyc224-app-${phase}-editor-reference-${w}x${h}.png`;
        const refMetrics = await page.evaluate(collectScript, ['button[class*="button_"]', 'a[class*="buttonLink"]']);
        await page.screenshot({ path: `${T}/shots/${fileRef}` });
        results.push({ scenario: 'editor-reference', phase, sha, viewport: { w, h }, file: fileRef, consoleErrors: [...editorErrors], metrics: refMetrics });
      }

      // bottom action buttons (save draft / save + next disabled)
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(350);
      const fileActions = `thyc224-app-${phase}-editor-actions-${w}x${h}.png`;
      const actionMetrics = await page.evaluate(collectScript, ['button[class*="button_"]', 'a[class*="buttonLink"]']);
      await page.screenshot({ path: `${T}/shots/${fileActions}` });
      results.push({ scenario: 'editor-actions', phase, sha, viewport: { w, h }, file: fileActions, consoleErrors: [...editorErrors], metrics: actionMetrics });
      await context.close();

      // 4. / receipt step with synthetic YL manageGroups access -> YlShortcut YCButtonLink trailing ArrowRight
      await control({ mode: 'profile-missing', reset: true, ylManageGroups: true });
      context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
      page = await context.newPage();
      const ylErrors = [];
      page.on('console', msg => { if (msg.type() === 'error') ylErrors.push(msg.text()); });
      page.on('pageerror', err => ylErrors.push(String(err)));
      await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.step1-stepper', { timeout: 30000 });
      await page.waitForTimeout(900);
      const step3 = page.getByRole('button', { name: /ใบเสร็จสมัครค่าย/ }).first();
      await step3.click();
      await page.waitForSelector('[data-testid="yl-shortcut"] a', { timeout: 30000 });
      await page.waitForTimeout(500);
      const ylCard = page.locator('[data-testid="yl-shortcut"]');
      await ylCard.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(250);
      const fileYl = `thyc224-app-${phase}-yl-shortcut-${w}x${h}.png`;
      const ylMetrics = await page.evaluate(collectScript, ['[data-testid="yl-shortcut"] a[class*="buttonLink"]', '[data-testid="yl-shortcut"] button[class*="button_"]']);
      await page.screenshot({ path: `${T}/shots/${fileYl}` });
      results.push({ scenario: 'yl-shortcut', phase, sha, viewport: { w, h }, file: fileYl, consoleErrors: [...ylErrors], metrics: ylMetrics });
      await context.close();
      console.log(`THYC-224 ${phase} ${w}x${h} captured status/loading/editor/yl errors=${errors.length}/${editorErrors.length}/${ylErrors.length}`);
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${T}/app-metrics.json`, JSON.stringify(results, null, 2));
console.log('app capture done', results.length);
