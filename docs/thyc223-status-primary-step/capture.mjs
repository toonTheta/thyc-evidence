import { chromium } from '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc223-r1/src-223/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc223-r1';
const API = 'http://127.0.0.1:18780';
const BEFORE = '2c6137cbc1cf2a8c925a076608a09b087c734805';
const AFTER = '4820f984003c173694772c39b60e3b3dc99b9361';
const BASE_BEFORE = 'http://127.0.0.1:4481';
const BASE_AFTER = 'http://127.0.0.1:4482';

const cases = [
  { mode: 'profile-missing', slug: 'profile-missing', label: 'ข้อมูลทั่วไปยังไม่ครบ', core: true },
  { mode: 'workshop-missing', slug: 'workshop-missing', label: 'ข้อมูลทั่วไปครบ แต่ Workshop ยังไม่ครบ/ยังไม่ Hold', core: true },
  { mode: 'receipt-missing', slug: 'receipt-missing', label: 'เจ้าของ: ข้อมูลทั่วไป + Workshop พร้อม แต่ receipt ยังไม่พร้อม', core: true },
  { mode: 'all-ready', slug: 'all-ready', label: 'ครบทุกขั้น (receipt ผ่านแล้ว)', core: true },
  { mode: 'submitted', slug: 'submitted', label: 'ส่งใบสมัครแล้ว (Submitted)', core: true },
  { mode: 'receipt-pending-scan', slug: 'receipt-pending-scan', label: 'receipt อัปโหลดแล้วรอตรวจไฟล์ (receiptPendingScan)', core: false },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}
async function apiState() { return (await fetch(`${API}/__state`)).json(); }

const statusMetrics = () => {
  const px = v => Math.round(v * 100) / 100;
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }; };
  const overview = document.querySelector('[data-status]');
  const nav = document.querySelector('nav[aria-label="ทางลัด"]');
  const actionEls = Array.from(overview?.querySelectorAll('a, button') ?? []);
  const actionItems = actionEls.map(el => ({
    tag: el.tagName.toLowerCase(),
    text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
    href: el.getAttribute('href'),
    variant: el.className.match(/yc-button--(primary|secondary|ghost)/)?.[1] ?? null,
    disabled: el.hasAttribute('disabled'),
  }));
  const primaryEl = actionEls.find(el => el.tagName === 'A' && el.getAttribute('href') !== '/help') ?? actionEls[0] ?? null;
  const bodyText = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
  const buttons = Array.from(document.querySelectorAll('button')).map(b => ({ text: (b.textContent || '').replace(/\s+/g, ' ').trim(), ariaLabel: b.getAttribute('aria-label'), disabled: b.disabled }));
  const reqCard = document.querySelector('[aria-labelledby="status-requirements-heading"]');
  const requirements = Array.from(reqCard?.querySelectorAll('li') ?? []).map(li => ({
    state: li.getAttribute('data-state'),
    label: (li.querySelector('span:nth-child(2)')?.textContent || '').trim(),
    value: (li.querySelector('strong')?.textContent || '').trim(),
    text: (li.innerText || '').replace(/\s+/g, ' ').trim(),
  }));
  return {
    url: location.href,
    pathname: location.pathname,
    pageTitle: document.querySelector('h1')?.textContent?.trim() ?? null,
    statusBadge: overview?.querySelector('[role="status"]')?.textContent?.trim() ?? null,
    statusAttr: overview?.getAttribute('data-status') ?? null,
    nextHeading: overview?.querySelector('h3')?.textContent?.trim() ?? null,
    overviewMessage: (overview?.querySelector('p')?.textContent || '').replace(/\s+/g, ' ').trim(),
    overviewRect: rect(overview),
    primaryAction: primaryEl ? {
      tag: primaryEl.tagName.toLowerCase(),
      text: (primaryEl.textContent || '').replace(/\s+/g, ' ').trim(),
      href: primaryEl.getAttribute('href'),
      variant: primaryEl.className.match(/yc-button--(primary|secondary|ghost)/)?.[1] ?? primaryEl.className,
      rect: rect(primaryEl),
    } : null,
    actionItems,
    helpLinks: Array.from(document.querySelectorAll('a[href="/help"]')).length,
    updateStatusButtons: buttons.filter(b => (b.text || '').includes('อัปเดตสถานะ') || (b.ariaLabel || '').includes('อัปเดตสถานะ')).length,
    updateStatusTextCount: (bodyText.match(/อัปเดตสถานะ/g) ?? []).length,
    refreshIconButtons: buttons.filter(b => /refresh/i.test(b.text || '')).length,
    shortcuts: nav ? {
      items: Array.from(nav.querySelectorAll('a, button')).map(el => ({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').replace(/\s+/g, ' ').trim(), href: el.getAttribute('href') })),
      rect: rect(nav),
    } : null,
    requirements,
    bodyExcerpt: bodyText.slice(0, 1200),
    overflowX: document.documentElement.scrollWidth > innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  };
};

const editorMetrics = () => {
  const px = v => Math.round(v * 100) / 100;
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }; };
  const root = document.querySelector('[data-step]');
  const active = document.querySelector('[data-step-sticky] [aria-current="step"], .step1-stepper [aria-current="step"]');
  const bodyText = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
  const receiptHeading = document.querySelector('.receipt-step-heading #page-title, .receipt-step-title h1');
  const receiptSub = document.querySelector('.receipt-step-sub');
  const workshopHeading = document.querySelector('#step-heading');
  const heroTitle = document.querySelector('h1#page-title');
  const visible = el => !!el && el.closest('[hidden]') === null && el.getBoundingClientRect().height > 0;
  const drop = document.querySelector('.receipt-drop');
  const uploader = drop ?? document.querySelector('[class*="receipt-drop"]');
  const stepperButtons = Array.from(document.querySelectorAll('[data-step-sticky] button')).map(b => ({
    label: b.getAttribute('aria-label'),
    current: b.getAttribute('aria-current'),
    disabled: b.disabled,
  }));
  return {
    url: location.href,
    pathname: location.pathname,
    search: location.search,
    dataStep: root?.getAttribute('data-step') ?? null,
    activeStepLabel: active?.getAttribute('aria-label') ?? null,
    stepperButtons,
    heading: receiptHeading?.textContent?.trim() ?? workshopHeading?.textContent?.trim() ?? heroTitle?.textContent?.trim() ?? null,
    receiptHeading: receiptHeading?.textContent?.trim() ?? null,
    receiptSubtitle: receiptSub?.textContent?.trim() ?? null,
    receiptStepPresent: !!receiptHeading,
    receiptUploaderPresent: visible(uploader),
    receiptUploaderText: visible(uploader) ? (uploader.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220) : null,
    receiptUploaderRect: visible(uploader) ? rect(uploader) : null,
    profileFormPresent: !!document.querySelector('form [name="firstName"], form #firstName'),
    workshopHeadingPresent: !!workshopHeading,
    bodyExcerpt: bodyText.slice(0, 900),
    overflowX: document.documentElement.scrollWidth > innerWidth,
  };
};

const results = [];
const browser = await chromium.launch();
try {
  for (const testCase of cases) {
    for (const phase of ['before', 'after']) {
      const base = phase === 'before' ? BASE_BEFORE : BASE_AFTER;
      const sha = phase === 'before' ? BEFORE : AFTER;
      for (const { w, h } of viewports) {
        await control({ mode: testCase.mode, reset: true });
        const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
        const page = await context.newPage();
        const errors = [];
        page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
        page.on('pageerror', err => errors.push(String(err)));
        const file = `thyc223-${phase}-${testCase.slug}-${w}x${h}.png`;
        let metrics = null, afterClick = null, error = null;
        let statusPageRequests = [];
        try {
          await page.goto(`${base}/status`, { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('[data-status]', { timeout: 30000 });
          await page.waitForTimeout(1200);
          if (testCase.mode === 'submitted') {
            await page.locator('nav[aria-label="ทางลัด"]').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
            await page.waitForTimeout(300);
          } else {
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.waitForTimeout(250);
          }
          metrics = await page.evaluate(statusMetrics);
          await page.screenshot({ path: `${OUT}/shots/${file}` });
          statusPageRequests = (await apiState()).requests.map(r => ({ method: r.method, path: r.path, status: r.status }));

          if (metrics.primaryAction && metrics.primaryAction.tag === 'a') {
            const primaryName = metrics.primaryAction.text;
            await page.getByRole('link', { name: primaryName, exact: true }).first().click();
            await page.waitForSelector('.step1-stepper', { timeout: 30000 });
            await page.waitForTimeout(1200);
            afterClick = await page.evaluate(editorMetrics);
            if (phase === 'after') {
              const scrollTarget = afterClick.dataStep === '2'
                ? '.receipt-step-heading, .receipt-step-title'
                : afterClick.dataStep === '1'
                  ? '#step-heading'
                  : '.step1-stepper';
              await page.locator(scrollTarget).first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
              await page.waitForTimeout(300);
              afterClick = await page.evaluate(editorMetrics);
              const clickFile = `thyc223-after-click-${testCase.slug}-${w}x${h}.png`;
              await page.screenshot({ path: `${OUT}/shots/${clickFile}` });
              afterClick.screenshot = clickFile;
            } else {
              afterClick.screenshot = null;
            }
          }
        } catch (err) {
          error = String(err);
          if (!fs.existsSync(`${OUT}/shots/${file}`)) await page.screenshot({ path: `${OUT}/shots/${file}` }).catch(() => {});
        }
        const api = await apiState();
        const statusGets = api.requests.filter(r => r.path === '/v1/registration/status' && r.method === 'GET').length;
        results.push({
          card: 'THYC-223', phase, sha, mode: testCase.mode, slug: testCase.slug, label: testCase.label, core: testCase.core,
          viewport: { w, h }, file, error, metrics, afterClick, statusPageRequests,
          statusPageGetCount: statusPageRequests.filter(r => r.method === 'GET' && r.path === '/v1/registration/status').length,
          statusGetCount: statusGets, requests: api.requests.map(r => ({ method: r.method, path: r.path, status: r.status })),
          consoleErrors: errors,
        });
        console.log(`THYC-223 ${phase} ${testCase.slug} ${w}x${h} | badge=${metrics?.statusBadge} next="${metrics?.nextHeading}" primary="${metrics?.primaryAction?.text}" href=${metrics?.primaryAction?.href} updateBtns=${metrics?.updateStatusButtons} text=${metrics?.updateStatusTextCount} | landing step=${afterClick?.dataStep} heading="${afterClick?.heading}" | statusGET=${statusGets} errors=${errors.length}${error ? ' | ERROR ' + error : ''}`);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
console.log('done', results.length);
