import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc121-final';
const API = 'http://127.0.0.1:18776';
const phases = [
  { phase: 'before', base: 'http://127.0.0.1:4492', sha: 'f43057de1cc689768ed4b780c82a18b33796643e' },
  { phase: 'after', base: 'http://127.0.0.1:4493', sha: process.env.AFTER_SHA || 'after-head' },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }, { w: 320, h: 844 }];
const CHURCH = 'โรงเรียนกรุงเทพคริสเตียนวิทยาลัย';
const SECOND = 'คริสตจักรพระพร';

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}
async function apiState() {
  const response = await fetch(`${API}/__state`);
  return response.json();
}

async function metrics(page) {
  return page.evaluate((churchName) => {
    const px = v => Number(v.toFixed(2));
    const rect = el => el.getBoundingClientRect();
    const churchRoot = document.querySelector('.church-search');
    const input = document.querySelector('#churchId');
    const help = document.querySelector('#church-help');
    const error = document.querySelector('#church-error');
    const section = document.querySelector('#church-heading')?.closest('section') ?? null;
    const card = section?.parentElement ?? null;
    const nextCard = card?.nextElementSibling ?? null;
    const modeGroup = churchRoot?.querySelector('fieldset') ?? null;
    const text = churchRoot?.textContent ?? '';
    const selectedIndex = text.indexOf('เลือกแล้ว:');
    return {
      url: location.href,
      viewport: { w: innerWidth, h: innerHeight },
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      docHeight: document.documentElement.scrollHeight,
      churchRootPresent: !!churchRoot,
      card: card ? { top: px(rect(card).top), w: px(rect(card).width), h: px(rect(card).height), bottom: px(rect(card).bottom) } : null,
      nextCardTop: nextCard ? px(rect(nextCard).top) : null,
      cardGapToNext: nextCard && card ? px(rect(nextCard).top - rect(card).bottom) : null,
      mode: modeGroup ? { value: modeGroup.querySelector('input:checked')?.value ?? null, top: px(rect(modeGroup).top), h: px(rect(modeGroup).height) } : null,
      input: input ? {
        value: input.value,
        placeholder: input.getAttribute('placeholder'),
        top: px(rect(input).top), bottom: px(rect(input).bottom), w: px(rect(input).width), h: px(rect(input).height),
        ariaDescribedby: input.getAttribute('aria-describedby'),
        ariaInvalid: input.getAttribute('aria-invalid'),
        ariaExpanded: input.getAttribute('aria-expanded'),
        role: input.getAttribute('role'),
      } : null,
      help: {
        count: document.querySelectorAll('#church-help').length,
        text: help?.textContent ?? null,
        visible: !!help && rect(help).width > 0 && rect(help).height > 0,
        top: help ? px(rect(help).top) : null,
        h: help ? px(rect(help).height) : null,
        gapFromInput: help && input ? px(rect(help).top - rect(input).bottom) : null,
      },
      selectedLine: {
        count: (text.match(/เลือกแล้ว:/g) ?? []).length,
        index: selectedIndex,
        snippet: selectedIndex >= 0 ? text.slice(Math.max(0, selectedIndex - 20), selectedIndex + 80) : null,
        bodyExact: (document.body.textContent ?? '').includes(`เลือกแล้ว: ${churchName}`),
      },
      error: {
        count: document.querySelectorAll('#church-error').length,
        text: error?.textContent ?? null,
        role: error?.getAttribute('role') ?? null,
        visible: !!error && rect(error).width > 0 && rect(error).height > 0,
        top: error ? px(rect(error).top) : null,
        h: error ? px(rect(error).height) : null,
        gapFromPrevious: error ? px(rect(error).top - (help ? rect(help).bottom : input ? rect(input).bottom : 0)) : null,
      },
      helpAfterErrorOrInput: error ? px(rect(error).top - (help ? rect(help).bottom : input ? rect(input).bottom : 0)) : null,
    };
  }, CHURCH);
}

const results = [];
const browser = await chromium.launch();
try {
  for (const { phase, base, sha } of phases) {
    for (const { w, h } of viewports) {
      const states = ['unselected', 'selected', 'changed', 'cleared', 'unselected-error', 'selected-error'];
      for (const state of states) {
        const mode = state.endsWith('-error') ? 'churchError' : 'normal';
        await control({ mode, reset: true });
        const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
        const page = await context.newPage();
        const errors = [];
        page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
        page.on('pageerror', err => errors.push(String(err)));
        const open = async () => {
          await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('#churchId', { timeout: 30000 });
          await page.waitForTimeout(250);
        };
        const pickChurch = async (query, name) => {
          await page.locator('#churchId').fill(query);
          await page.waitForSelector('#church-listbox [role="option"]', { timeout: 10000 });
          await page.locator('#church-listbox [role="option"]').filter({ hasText: name }).first().click();
          await page.waitForTimeout(200);
        };
        const record = async (stateName, extra = {}) => {
          await page.locator('#church-heading').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          await page.waitForTimeout(180);
          const file = `${phase}-${stateName}-${w}x${h}.png`;
          await page.screenshot({ path: `${OUT}/shots/${file}` });
          const m = await metrics(page);
          const api = await apiState();
          results.push({ phase, sha, state: stateName, file, ...m, consoleErrors: errors, requests: api.requests, ...extra });
          console.log(phase, stateName, `${w}x${h}`, 'value=', JSON.stringify(m.input?.value), 'help=', m.help.count, 'selectedLine=', m.selectedLine.count, 'err=', m.error.count, 'describedby=', JSON.stringify(m.input?.ariaDescribedby), 'invalid=', m.input?.ariaInvalid, 'gapInputNext=', m.help.gapFromInput ?? m.helpAfterErrorOrInput, 'overflow=', m.overflowX);
        };

        if (state === 'unselected') {
          await open();
          await record(state);
        } else if (state === 'unselected-error') {
          await open();
          await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
          await page.waitForSelector('#church-error', { timeout: 10000 });
          await record(state, { action: 'click บันทึกร่าง with empty church' });
        } else if (state === 'selected') {
          await open();
          await pickChurch('กรุงเทพ', CHURCH);
          await record(state, { action: 'search กรุงเทพ -> pick โรงเรียนกรุงเทพคริสเตียนวิทยาลัย' });
        } else if (state === 'changed') {
          await open();
          await pickChurch('กรุงเทพ', CHURCH);
          await pickChurch('พระ', SECOND);
          await record(state, { action: 'pick first church, then search พระ -> pick คริสตจักรพระพร' });
        } else if (state === 'cleared') {
          await open();
          await pickChurch('กรุงเทพ', CHURCH);
          await page.locator('#churchId').fill('');
          await page.waitForTimeout(400);
          await record(state, { action: 'pick church, then clear search input' });
        } else if (state === 'selected-error') {
          await open();
          await pickChurch('กรุงเทพ', CHURCH);
          await control({ mode: 'churchError' });
          await page.getByRole('button', { name: 'บันทึกร่าง' }).click();
          await page.waitForSelector('#church-error', { timeout: 10000 });
          await record(state, { action: 'pick church, stub profile POST returns 422 churchId error' });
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
