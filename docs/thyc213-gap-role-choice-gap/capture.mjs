import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc213-gap';
const API = 'http://127.0.0.1:18772';
const phases = [
  { phase: 'before', base: 'http://127.0.0.1:4470', sha: 'a0b3c1381b057cb9f31e702699dc0ebce474324a' },
  { phase: 'after', base: 'http://127.0.0.1:4471', sha: process.env.AFTER_SHA || 'after-head' },
];
const viewports = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}

async function metrics(page) {
  return page.evaluate(() => {
    const card = document.querySelector('[data-role-card]');
    const header = card.children[0];
    const body = card.querySelector('[data-role-state] > div:nth-child(2)') || [...card.children].find(el => el !== header)?.children?.[0] || null;
    const fieldset = card.querySelector('fieldset');
    const grid = fieldset.querySelector(':scope > div');
    const note = fieldset.querySelector(':scope > p');
    const labels = [...fieldset.querySelectorAll('label')];
    const button = card.querySelector('button');
    const cs = el => getComputedStyle(el);
    const rect = el => el.getBoundingClientRect();
    const r = { card: rect(card), fieldset: rect(fieldset), grid: rect(grid), note: rect(note), button: button ? rect(button) : null };
    const px = v => Number(v.toFixed(2));
    const bodyEl = card.children[1];
    return {
      url: location.href,
      roleState: card.getAttribute('data-role-state'),
      viewport: { w: innerWidth, h: innerHeight },
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      card: { w: px(r.card.width), h: px(r.card.height), gap: cs(card).gap, padding: cs(card).padding, borderRadius: cs(card).borderRadius, display: cs(card).display },
      body: bodyEl ? { display: cs(bodyEl).display, gap: cs(bodyEl).gap } : null,
      options: { display: cs(fieldset).display, gap: cs(fieldset).gap, margin: cs(fieldset).margin, padding: cs(fieldset).padding, w: px(r.fieldset.width) },
      grid: { display: cs(grid).display, flexDirection: cs(grid).flexDirection, gap: cs(grid).gap, h: px(r.grid.height), bottom: px(r.grid.bottom) },
      note: { role: note.getAttribute('role'), text: note.textContent, marginTop: cs(note).marginTop, marginBottom: cs(note).marginBottom, padding: cs(note).padding, border: cs(note).border, bg: cs(note).backgroundColor, color: cs(note).color, h: px(r.note.height), top: px(r.note.top), bottom: px(r.note.bottom), w: px(r.note.width) },
      gapOptionsToNotePx: px(r.note.top - r.grid.bottom),
      gapNoteToButtonPx: button ? px(r.button.top - r.note.bottom) : null,
      gapHeaderToOptionsPx: px(r.fieldset.top - rect(header).bottom),
      labels: labels.map(l => ({ text: l.textContent, checked: l.querySelector('input')?.checked, disabled: l.querySelector('input')?.disabled, w: px(rect(l).width), h: px(rect(l).height), padding: cs(l).padding, border: cs(l).border, bg: cs(l).backgroundColor })),
      button: button ? { text: button.textContent, disabled: button.disabled, ariaBusy: button.getAttribute('aria-busy'), w: px(r.button.width), h: px(r.button.height), bg: cs(button).backgroundColor, color: cs(button).color } : null,
      labelsOverflow: labels.some(l => rect(l).right > innerWidth || rect(l).left < 0),
      cardOverflow: r.card.right > innerWidth || r.card.left < 0,
      docHeight: document.documentElement.scrollHeight,
      otherCards: [...document.querySelectorAll('main.application-shell section[aria-labelledby]')].filter(s => !s.hasAttribute('data-role-card')).map(s => ({ label: s.getAttribute('aria-labelledby'), docTop: px(rect(s).top + window.scrollY), h: px(rect(s).height), w: px(rect(s).width), cardPadding: cs(s.parentElement).padding, cardRadius: cs(s.parentElement).borderRadius })),
    };
  });
}

const results = [];
const browser = await chromium.launch();
try {
  for (const { phase, base, sha } of phases) {
    for (const { w, h } of viewports) {
      await control({ mode: 'normal', reset: true });
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
      const page = await context.newPage();
      const errors = [];
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      page.on('pageerror', err => errors.push(String(err)));
      const shot = async state => {
        const card = page.locator('[data-role-card]');
        await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(250);
        const file = `${phase}-${state}-${w}x${h}.png`;
        await page.screenshot({ path: `${OUT}/shots/${file}` });
        const m = await metrics(page);
        results.push({ phase, sha, state, file, ...m });
        console.log(phase, state, `${w}x${h}`, 'gap=', m.gapOptionsToNotePx, 'options=', m.options.gap, 'noteMarginTop=', m.note.marginTop, 'state=', m.roleState);
      };

      await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-role-card][data-role-state="D1"]', { timeout: 30000 });
      await shot('d1-unselected');

      await page.locator('[data-role-card] label').filter({ hasText: 'ผู้นำกลุ่ม (YL)' }).click();
      await page.waitForSelector('[data-role-card][data-role-state="D2"]');
      await page.waitForTimeout(150);
      await shot('d2-yl-selected');

      await control({ mode: 'saving' });
      await page.locator('[data-role-card] button').click();
      await page.waitForSelector('[data-role-card][data-role-state="D3"]');
      await shot('d3-saving');

      await control({ mode: 'error' });
      await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-role-card][data-role-state="D1"]', { timeout: 30000 });
      await page.locator('[data-role-card] label').filter({ hasText: 'ผู้นำกลุ่ม (YL)' }).click();
      await page.waitForSelector('[data-role-card][data-role-state="D2"]');
      await page.locator('[data-role-card] button').click();
      await page.waitForSelector('[data-role-card][data-role-state="D4"]', { timeout: 10000 });
      await page.waitForTimeout(200);
      await shot('d4-error');

      results.push({ phase, sha, viewport: `${w}x${h}`, consoleErrors: errors });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
console.log('done', results.length);
