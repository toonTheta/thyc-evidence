import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc213-final';
const API = 'http://127.0.0.1:18775';
const phases = [
  { phase: 'before', base: 'http://127.0.0.1:4490', sha: 'a0b3c1381b057cb9f31e702699dc0ebce474324a' },
  { phase: 'after', base: 'http://127.0.0.1:4491', sha: process.env.AFTER_SHA || 'after-head' },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}
async function apiState() {
  const response = await fetch(`${API}/__state`);
  return response.json();
}

async function metrics(page) {
  return page.evaluate(() => {
    const px = v => Number(v.toFixed(2));
    const rect = el => el.getBoundingClientRect();
    const cs = el => getComputedStyle(el);
    const card = document.querySelector('[data-role-card]');
    const fieldset = card?.querySelector('fieldset') ?? null;
    const grid = fieldset?.querySelector(':scope > div') ?? null;
    const note = fieldset?.querySelector(':scope > p') ?? null;
    const labels = [...(fieldset?.querySelectorAll('label') ?? [])];
    const cardButtons = [...(card?.querySelectorAll('button') ?? [])].map(b => ({
      text: (b.textContent ?? '').trim(), disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy'),
      w: px(rect(b).width), h: px(rect(b).height), bg: cs(b).backgroundColor, color: cs(b).color,
    }));
    const mainButtons = [...document.querySelectorAll('button')]
      .filter(b => !b.closest('[data-role-card]') && /บันทึก|กำลังบันทึก/.test(b.textContent ?? ''))
      .map(b => ({
        text: (b.textContent ?? '').trim(), disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy'),
        w: px(rect(b).width), h: px(rect(b).height), bg: cs(b).backgroundColor, color: cs(b).color,
      }));
    const active = document.activeElement;
    const cardRect = card ? rect(card) : null;
    return {
      url: location.href,
      viewport: { w: innerWidth, h: innerHeight },
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      docHeight: document.documentElement.scrollHeight,
      step: document.querySelector('[data-step]')?.getAttribute('data-step') ?? null,
      stepHeading: document.querySelector('#step-heading')?.textContent ?? null,
      roleCardPresent: !!card,
      roleState: card?.getAttribute('data-role-state') ?? null,
      roleRequired: card?.getAttribute('data-role-required') ?? null,
      roleSaving: card?.getAttribute('data-role-saving') ?? null,
      ariaBusyCard: card?.getAttribute('aria-busy') ?? null,
      card: card ? { w: px(cardRect.width), h: px(cardRect.height), gap: cs(card).gap, padding: cs(card).padding, radius: cs(card).borderRadius } : null,
      options: fieldset ? { display: cs(fieldset).display, gap: cs(fieldset).gap, w: px(rect(fieldset).width), h: px(rect(fieldset).height) } : null,
      note: note ? {
        role: note.getAttribute('role'), text: note.textContent, padding: cs(note).padding, bg: cs(note).backgroundColor, color: cs(note).color,
        h: px(rect(note).height), w: px(rect(note).width),
      } : null,
      gapOptionsToNotePx: fieldset && grid && note ? px(rect(note).top - rect(grid).bottom) : null,
      labels: labels.map(l => {
        const input = l.querySelector('input');
        return { text: l.textContent, checked: input?.checked ?? false, disabled: input?.disabled ?? false, w: px(rect(l).width), h: px(rect(l).height) };
      }),
      cardButtons,
      mainButtons,
      savedPanelText: card?.querySelector('[data-role-saved]')?.textContent ?? null,
      alerts: [...document.querySelectorAll('[role="alert"]')].map(e => (e.textContent ?? '').trim()),
      toasts: [...document.querySelectorAll('[data-sonner-toast]')].map(e => (e.textContent ?? '').trim()),
      activeElement: active ? {
        tag: active.tagName, id: active.id, role: active.getAttribute('role'), type: active.getAttribute('type'),
        text: (active.getAttribute('aria-label') ?? active.textContent ?? '').trim().slice(0, 120),
        checked: active instanceof HTMLInputElement ? active.checked : null,
        insideRoleCard: !!(card && card.contains(active)),
      } : null,
    };
  });
}

async function chooseYl(page) {
  await page.locator('[data-role-card] label').filter({ hasText: 'ผู้นำกลุ่ม (YL)' }).click();
  await page.waitForSelector('[data-role-card][data-role-state="D2"]');
}

async function enableComplete(page) {
  await page.locator('#nationalId').fill('1100000000016');
  const consent = page.locator('#nationalIdConsent');
  if (!(await consent.isChecked())) await consent.check();
  await page.waitForFunction(() => {
    const buttons = [...document.querySelectorAll('button')];
    const next = buttons.find(b => (b.textContent ?? '').includes('บันทึกและถัดไป'));
    return next && !next.disabled;
  });
}

async function clickSave(page, phase, intent) {
  if (intent === 'draft') {
    if (phase === 'before') await page.locator('[data-role-card] button').click();
    else await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
  } else {
    await page.getByRole('button', { name: 'บันทึกและถัดไป' }).click();
  }
}

const results = [];
const browser = await chromium.launch();
try {
  for (const { phase, base, sha } of phases) {
    for (const { w, h } of viewports) {
      const states = [
        'd1-unselected', 'd2-yl-selected', 'd3-saving', 'd4-role-error', 'd5-role-conflict',
        'saved-d6-member', 'saved-d7-yl-active', 'saved-d8-yl-inactive', 'complete-no-role', 'success-combined-draft',
      ];
      for (const state of states) {
        const mode = state === 'd3-saving' ? 'saving' : state === 'd4-role-error' ? 'error' : state === 'd5-role-conflict' ? 'conflict' : 'normal';
        await control({ mode, reset: true, access: state === 'saved-d6-member' ? 'member' : state === 'saved-d8-yl-inactive' ? 'ylInactive' : undefined });
        const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
        const page = await context.newPage();
        const errors = [];
        page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
        page.on('pageerror', err => errors.push(String(err)));
        let clicks = 0;
        const open = async () => {
          await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('[data-role-card][data-role-state="D1"]', { timeout: 30000 });
        };
        const record = async (stateName, extra = {}) => {
          if (await page.locator('[data-role-card]').count()) {
            await page.locator('[data-role-card]').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          } else if (stateName === 'complete-no-role') {
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          await page.waitForTimeout(220);
          const file = `${phase}-${stateName}-${w}x${h}.png`;
          await page.screenshot({ path: `${OUT}/shots/${file}` });
          const m = await metrics(page);
          const api = await apiState();
          results.push({ phase, sha, state: stateName, file, clicks, ...m, consoleErrors: errors, requests: api.requests, roleAccess: api.roleAccess, ...extra });
          console.log(phase, stateName, `${w}x${h}`, 'state=', m.roleState, 'step=', m.step, 'cardBtns=', m.cardButtons.length, 'gap=', m.gapOptionsToNotePx, 'posts=', api.requests.filter(r => r.method === 'POST').map(r => r.path).join(','));
        };

        if (state === 'saved-d6-member' || state === 'saved-d8-yl-inactive') {
          await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
          const target = state === 'saved-d6-member' ? 'D6' : 'D8';
          await page.waitForSelector(`[data-role-card][data-role-state="${target}"]`, { timeout: 30000 });
          if (target === 'D8') await page.waitForSelector('[data-role-card][data-status-state="ready"]', { timeout: 15000 }).catch(() => {});
          await page.waitForTimeout(300);
          await record(state);
        } else if (state === 'd1-unselected') {
          await open();
          await record(state);
        } else if (state === 'd2-yl-selected') {
          await open(); await chooseYl(page); await record(state);
        } else if (state === 'd3-saving') {
          await open(); await chooseYl(page);
          clicks += 1;
          if (phase === 'before') {
            await page.locator('[data-role-card] button').click();
            await page.waitForSelector('[data-role-card][data-role-state="D3"]');
            await page.waitForTimeout(180);
          } else {
            await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
            await page.waitForSelector('[data-role-card][data-role-state="D3"]');
            await page.waitForFunction(() => {
              const b = [...document.querySelectorAll('button')].find(x => (x.textContent ?? '').includes('กำลังบันทึก'));
              return !!b;
            });
          }
          await record(state);
        } else if (state === 'd4-role-error' || state === 'd5-role-conflict') {
          await open(); await chooseYl(page);
          clicks += 1;
          await clickSave(page, phase, 'draft');
          const target = state === 'd4-role-error' ? 'D4' : 'D5';
          await page.waitForSelector(`[data-role-card][data-role-state="${target}"]`, { timeout: 10000 });
          await record(state);
        } else if (state === 'saved-d7-yl-active') {
          await open(); await chooseYl(page);
          clicks += 1;
          if (phase === 'before') {
            await page.locator('[data-role-card] button').click();
            await page.waitForSelector('[data-role-card][data-role-state="D7"]');
            await page.waitForTimeout(250);
          } else {
            await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
            await page.waitForSelector('[data-role-card][data-role-state="D7"]');
            await page.waitForFunction(() => document.body.textContent?.includes('บันทึกร่างแล้ว'));
          }
          // Reload after the role has been saved to show the clean locked saved state.
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.waitForSelector('[data-role-card][data-role-state="D7"]', { timeout: 30000 });
          await record(state);
        } else if (state === 'complete-no-role') {
          await open(); await enableComplete(page);
          clicks += 1;
          await page.getByRole('button', { name: 'บันทึกและถัดไป' }).click();
          if (phase === 'before') {
            await page.waitForFunction(() => document.querySelector('[data-step]')?.getAttribute('data-step') === '1' && !!document.querySelector('#step-heading'), null, { timeout: 10000 });
            await page.waitForTimeout(200);
          } else {
            await page.waitForFunction(() => {
              const card = document.querySelector('[data-role-card]');
              const alert = card?.querySelector('[role="alert"]');
              return card?.getAttribute('data-role-required') === 'choice' && !!alert;
            }, null, { timeout: 10000 });
          }
          await record(state);
        } else if (state === 'success-combined-draft') {
          await open(); await chooseYl(page);
          if (phase === 'before') {
            clicks += 1;
            await page.locator('[data-role-card] button').click();
            await page.waitForSelector('[data-role-card][data-role-state="D7"]');
            await page.waitForTimeout(200);
            clicks += 1;
            await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
          } else {
            clicks += 1;
            await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
          }
          await page.waitForFunction(() => {
            const card = document.querySelector('[data-role-card]');
            const toast = document.querySelector('[data-sonner-toast]');
            return card?.getAttribute('data-role-state') === 'D7' && toast && (toast.textContent ?? '').includes('บันทึกร่างแล้ว');
          }, null, { timeout: 10000 });
          await page.waitForTimeout(500);
          await record(state);
        }
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
console.log('done', results.length);
