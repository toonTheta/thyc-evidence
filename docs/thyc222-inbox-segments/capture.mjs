import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc219-222-r1';
const API = 'http://127.0.0.1:18780';
const BEFORE = 'e41ae3c0b797064aaad2002a7bc559669d5df5a7';

const cards = [
  { id: '219', slug: 'yl-groups-ready', after: '53f47528ae8a6b8aa3460db5c2c63c0089cd5e8d', baseBefore: 'http://127.0.0.1:4492', baseAfter: 'http://127.0.0.1:4493', mode: 'yl-ready' },
  { id: '220', slug: 'receipt-upload', after: 'fe3d0c001661daa24dfda043d48936a42a005618', baseBefore: 'http://127.0.0.1:4492', baseAfter: 'http://127.0.0.1:4494', mode: 'receipt' },
  { id: '221', slug: 'new-question-modal', after: '6db23eb30ebe0c57960f225b255b09b6c5eed5e4', baseBefore: 'http://127.0.0.1:4492', baseAfter: 'http://127.0.0.1:4495', mode: 'support-empty' },
  { id: '222', slug: 'messages-filter', after: '72db5012faa353d568ded089f6e30da1a34ad3b4', baseBefore: 'http://127.0.0.1:4492', baseAfter: 'http://127.0.0.1:4496', mode: 'support-inbox' },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
let baseUrl = '';

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}
async function apiState() { return (await fetch(`${API}/__state`)).json(); }

async function run219(page) {
  await page.goto(baseUrl + '/yl/groups', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-group-state="ready"]', { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.locator('[data-group-state="ready"]').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const px = v => Math.round(v * 100) / 100;
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }; };
    const state = document.querySelector('[data-group-state]');
    const text = document.body.innerText;
    const createCard = document.querySelector('#yl-create-title')?.closest('form');
    const aside = document.querySelector('#yl-next-title')?.closest('aside');
    const btn = createCard?.querySelector('button[type="submit"]') ?? Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'สร้างกลุ่ม');
    const removed = [
      'สร้างกลุ่มโดยมีคุณเป็นหัวหน้า',
      'พร้อมสร้างกลุ่ม',
      'ข้อมูลทั่วไปครบ',
      'กลุ่มฉบับร่างยังไม่ยืนยัน',
      'ค้นหาจากคริสตจักรเดียวกัน',
      'กลุ่มฉบับร่างยังไม่พร้อม',
      'ดูว่าสมาชิกคนไหนยังไม่ได้รับรอง',
    ].map(t => ({ text: t, count: (text.split(t).length - 1) }));
    return {
      url: location.href,
      groupState: state?.getAttribute('data-group-state') ?? null,
      title: document.querySelector('#yl-create-title')?.textContent?.trim() ?? null,
      createButton: btn ? { text: btn.textContent?.trim() ?? null, disabled: btn.disabled, ariaBusy: btn.getAttribute('aria-busy') } : null,
      createCard: rect(createCard),
      aside: rect(aside),
      emptyGrid: rect(state),
      seenCopy: {
        createBodyPresent: text.includes('สร้างกลุ่มโดยมีคุณเป็นหัวหน้า'),
        readyBarPresent: text.includes('พร้อมสร้างกลุ่ม'),
        createHelperPresent: text.includes('กลุ่มฉบับร่างยังไม่ยืนยัน'),
        next1HintPresent: text.includes('ค้นหาจากคริสตจักรเดียวกัน'),
        next2HintPresent: text.includes('กลุ่มฉบับร่างยังไม่พร้อม'),
        next3HintPresent: text.includes('ดูว่าสมาชิกคนไหนยังไม่ได้รับรอง'),
      },
      removedCopyCounts: removed,
      removedCopyTotal: removed.reduce((n, x) => n + x.count, 0),
      asideTitle: document.querySelector('#yl-next-title')?.textContent?.trim() ?? null,
      nextItems: Array.from(document.querySelectorAll('#yl-next-title ~ ol li strong')).map(el => el.textContent?.trim()),
      bodyText: (state?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 700),
    };
  });
}

async function run220(page) {
  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.step1-stepper', { timeout: 30000 });
  await page.getByRole('button', { name: /ใบเสร็จสมัครค่าย/ }).click();
  await page.waitForSelector('.receipt-drop-meta', { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.locator('.receipt-drop').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(350);
  return page.evaluate(() => {
    const px = v => Math.round(v * 100) / 100;
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }; };
    const meta = document.querySelector('.receipt-drop-meta');
    const drop = document.querySelector('.receipt-drop');
    const text = document.body.innerText;
    return {
      url: location.href,
      stepHeading: document.querySelector('#page-title')?.textContent?.trim() ?? null,
      metaText: meta?.textContent?.trim() ?? null,
      metaRect: rect(meta),
      dropRect: rect(drop),
      mibCount: (text.match(/MiB/g) ?? []).length,
      mbCount: (text.match(/MB/g) ?? []).length,
      metaMib: (meta?.textContent ?? '').includes('MiB'),
      metaMb: (meta?.textContent ?? '').includes('MB'),
      dropText: (drop?.innerText ?? '').replace(/\s+/g, ' ').trim(),
      bodyTextExcerpt: text.replace(/\s+/g, ' ').trim().slice(0, 500),
    };
  });
}

async function run221(page) {
  await page.goto(baseUrl + '/messages?new=1', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[role="dialog"]', { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.locator('[role="dialog"]').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(250);
  return page.evaluate(() => {
    const px = v => Math.round(v * 100) / 100;
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }; };
    const dialog = document.querySelector('[role="dialog"]');
    const dialogText = (dialog?.innerText ?? '').replace(/\s+/g, ' ').trim();
    const pageText = (document.body.innerText ?? '').replace(/\s+/g, ' ').trim();
    const removed = [
      'ช่วยให้ทีมงานส่งต่อได้ถูกฝ่าย',
      'ทีมงานทั้งสองฝ่ายเห็นข้อความนี้',
      'ฝ่ายรับสมัครและฝ่ายการเงินช่วยกันตอบจากคิวเดียวกัน',
      'ไม่ควรใส่รหัสผ่าน เลขบัตร หรือข้อมูลลับในข้อความ',
      'ส่งแล้วจะได้รับคำตอบในหน้า',
    ].map(t => ({ text: t, inDialog: dialogText.includes(t), inPage: pageText.includes(t) }));
    const buttons = Array.from(dialog?.querySelectorAll('button') ?? []).map(b => ({ text: (b.textContent || '').trim() || b.getAttribute('aria-label') || '', disabled: b.disabled, type: b.getAttribute('type') }));
    const checkboxCount = dialog?.querySelectorAll('input[type="checkbox"]').length ?? 0;
    const radioCount = dialog?.querySelectorAll('input[type="radio"]').length ?? 0;
    return {
      url: location.href,
      dialogOpen: !!dialog,
      dialogTitle: dialog?.querySelector('h1,h2,h3')?.textContent?.trim() ?? null,
      dialogRect: rect(dialog),
      dialogTextExcerpt: dialogText.slice(0, 900),
      removedCopy: removed,
      removedCopyInDialog: removed.filter(r => r.inDialog).length,
      removedCopyInPage: removed.filter(r => r.inPage).length,
      categoryChoiceCount: dialog?.querySelectorAll('input[type="radio"], input[type="checkbox"]').length ?? 0,
      categoryTitles: Array.from(dialog?.querySelectorAll('label') ?? []).map(l => (l.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 20),
      subjectLabelPresent: dialogText.includes('หัวข้อคำถาม'),
      categoryLabelPresent: dialogText.includes('เรื่องที่ถาม'),
      bodyLabelPresent: dialogText.includes('รายละเอียด'),
      buttons,
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
}

async function run222(page) {
  await page.goto(baseUrl + '/messages', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[role="tablist"]', { timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll('ul[aria-label="ข้อความถึงทีมงาน"] > li').length > 0, { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.locator('[role="tablist"]').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(300);
  const metrics = await page.evaluate(() => {
    const px = v => Math.round(v * 100) / 100;
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), right: px(r.right), bottom: px(r.bottom), width: px(r.width), height: px(r.height) }; };
    const bars = Array.from(document.querySelectorAll('[role="tablist"]'));
    const bar = bars.find(el => (el.getAttribute('aria-label') || '').includes('ตัวกรองสถานะ')) ?? bars[0];
    const cs = bar ? getComputedStyle(bar) : null;
    const tabs = bar ? Array.from(bar.querySelectorAll('[role="tab"]')) : [];
    const tabInfo = tabs.map(t => {
      const sp = t.querySelector('span') || t;
      const lines = new Set(Array.from(sp.getClientRects()).map(r => Math.round(r.top))).size;
      const tcs = getComputedStyle(t);
      return {
        text: (t.textContent || '').replace(/\s+/g, ' ').trim(),
        selected: t.getAttribute('aria-selected'),
        rect: rect(t),
        lines,
        whiteSpace: tcs.whiteSpace,
        fontSize: tcs.fontSize,
        padding: tcs.padding,
        flex: tcs.flex,
        minWidth: tcs.minWidth,
        width: tcs.width,
      };
    });
    const tops = Array.from(new Set(tabInfo.map(t => Math.round(t.rect.top))));
    return {
      url: location.href,
      tabListCount: bars.length,
      tabBar: bar ? {
        rect: rect(bar),
        display: cs.display,
        flexWrap: cs.flexWrap,
        gridTemplateColumns: cs.gridTemplateColumns,
        gap: cs.gap,
        overflowX: cs.overflowX,
        whiteSpace: cs.whiteSpace,
        borderRadius: cs.borderRadius,
        scrollWidth: px(bar.scrollWidth),
        clientWidth: px(bar.clientWidth),
        scrollable: bar.scrollWidth > bar.clientWidth + 0.5,
        scrollbarWidth: cs.scrollbarWidth,
      } : null,
      tabCount: tabs.length,
      tabs: tabInfo,
      rows: tops.length,
      allTabsSingleLine: tabInfo.every(t => t.lines === 1),
      pageOverflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      ticketCount: document.querySelectorAll('ul[aria-label="ข้อความถึงทีมงาน"] > li').length,
      pageTitle: document.querySelector('h1')?.textContent?.trim() ?? null,
      listRect: rect(document.querySelector('ul[aria-label="ข้อความถึงทีมงาน"]')),
    };
  });
  // Functional filter check: click waiting_staff then all
  await page.getByRole('tab', { name: /รอทีมงานตอบ/ }).click();
  await page.waitForTimeout(300);
  metrics.filterClick = {
    waitingStaffVisibleTickets: await page.locator('ul[aria-label="ข้อความถึงทีมงาน"] > li').count(),
  };
  await page.getByRole('tab', { name: /ทั้งหมด/ }).click();
  await page.waitForTimeout(300);
  metrics.filterClick.allVisibleTickets = await page.locator('ul[aria-label="ข้อความถึงทีมงาน"] > li').count();
  metrics.filterClick.selectedAfterReturn = await page.getByRole('tab', { name: /ทั้งหมด/ }).getAttribute('aria-selected');
  return metrics;
}

const runners = { '219': run219, '220': run220, '221': run221, '222': run222 };
const results = [];
const browser = await chromium.launch();
try {
  for (const card of cards) {
    for (const { phase, base, sha } of [
      { phase: 'before', base: card.baseBefore, sha: BEFORE },
      { phase: 'after', base: card.baseAfter, sha: card.after },
    ]) {
      for (const { w, h } of (card.id === '222' ? [...viewports, { w: 320, h: 700 }] : viewports)) {
        await control({ mode: card.mode, reset: true });
        const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
        const page = await context.newPage();
        const errors = [];
        page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
        page.on('pageerror', err => errors.push(String(err)));
        baseUrl = base;
        let metrics = null;
        let error = null;
        try {
          metrics = await runners[card.id](page);
        } catch (err) {
          error = String(err);
        }
        const file = `thyc${card.id}-${phase}-${card.slug}-${w}x${h}.png`;
        if (!error) await page.screenshot({ path: `${OUT}/shots/${file}` });
        const api = await apiState();
        const entry = { card: `THYC-${card.id}`, phase, sha, mode: card.mode, slug: card.slug, viewport: { w, h }, file: error ? null : file, error, metrics, consoleErrors: errors, requests: api.requests };
        results.push(entry);
        const m = metrics || {};
        const summary = card.id === '219' ? `removedCopy=${m.removedCopyTotal} state=${m.groupState} btnDisabled=${m.createButton?.disabled} cardH=${m.createCard?.height}`
          : card.id === '220' ? `meta=${JSON.stringify(m.metaText)} MiB=${m.mibCount} MB=${m.mbCount} step=${m.stepHeading}`
          : card.id === '221' ? `dialog=${m.dialogOpen} removedInDialog=${m.removedCopyInDialog} removedInPage=${m.removedCopyInPage} choices=${m.categoryChoiceCount}`
          : `rows=${m.rows} display=${m.tabBar?.display} wrap=${m.tabBar?.flexWrap} overflowX=${m.tabBar?.overflowX} scrollable=${m.tabBar?.scrollable} scrollW=${m.tabBar?.scrollWidth}/${m.tabBar?.clientWidth} pageOverflow=${m.pageOverflowX} single=${m.allTabsSingleLine} tickets=${m.ticketCount}`;
        console.log(`THYC-${card.id} ${phase} ${w}x${h} | ${summary} | errors=${errors.length}${error ? ' | ERROR ' + error : ''}`);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
console.log('done', results.length);
