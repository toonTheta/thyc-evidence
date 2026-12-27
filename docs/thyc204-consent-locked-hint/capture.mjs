import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc204-r1';
const API = 'http://127.0.0.1:18780';
const phases = [
  { phase: 'before', base: 'http://127.0.0.1:4492', sha: 'e41ae3c0b797064aaad2002a7bc559669d5df5a7' },
  { phase: 'after', base: 'http://127.0.0.1:4493', sha: process.env.AFTER_SHA || 'after-head' },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const states = ['saved-consent', 'pre-consent'];

async function control(body) {
  const response = await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}
async function apiState() { return (await fetch(`${API}/__state`)).json(); }

async function metrics(page) {
  return page.evaluate(() => {
    const px = v => Math.round(v * 100) / 100;
    const rect = el => { const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), right: px(r.right), bottom: px(r.bottom), width: px(r.width), height: px(r.height) }; };
    const section = document.querySelector('#identity-heading')?.closest('section');
    const card = section?.parentElement;
    const checkbox = document.querySelector('#nationalIdConsent');
    const hint = document.querySelector('#nationalIdConsent-hint');
    const error = document.querySelector('#nationalIdConsent-error');
    const choice = checkbox?.closest('div');
    const bodyText = document.body.textContent ?? '';
    return {
      url: location.href,
      viewport: { w: innerWidth, h: innerHeight },
      scrollY: px(window.scrollY),
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      card04: card ? rect(card) : null,
      identityHeading: document.querySelector('#identity-heading')?.textContent?.trim() ?? null,
      checkbox: checkbox ? {
        checked: checkbox.checked,
        disabled: checkbox.disabled,
        ariaDescribedby: checkbox.getAttribute('aria-describedby'),
        ariaInvalid: checkbox.getAttribute('aria-invalid'),
        rect: rect(checkbox),
      } : null,
      choiceWrap: choice ? { text: (choice.innerText ?? '').replace(/\s+/g, ' ').trim(), rect: rect(choice) } : null,
      consentHint: { count: document.querySelectorAll('#nationalIdConsent-hint').length, text: hint?.textContent ?? null, visible: !!hint && rect(hint).height > 0, rect: hint ? rect(hint) : null },
      consentError: { count: document.querySelectorAll('#nationalIdConsent-error').length, text: error?.textContent ?? null },
      oldLockedHint: { textPresent: bodyText.includes('บันทึกความยินยอมแล้ว') || bodyText.includes('ไม่สามารถยกเลิกได้'), count: (bodyText.match(/บันทึกความยินยอมแล้ว|ไม่สามารถยกเลิกได้/gu) ?? []).length },
      preConsentHintPresent: bodyText.includes('ต้องยินยอมก่อนบันทึกและถัดไป'),
      nationalIdSavedHint: bodyText.includes('บันทึกแล้ว (ลงท้าย 1234)'),
      bodyTextExcerpt: (section?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 320),
    };
  });
}

const results = [];
const browser = await chromium.launch();
try {
  for (const { phase, base, sha } of phases) {
    for (const { w, h } of viewports) {
      for (const state of states) {
        await control({ mode: state, reset: true });
        const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
        const page = await context.newPage();
        const errors = [];
        page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
        page.on('pageerror', err => errors.push(String(err)));
        await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#identity-heading', { timeout: 30000 });
        await page.waitForSelector('#nationalIdConsent', { timeout: 30000 });
        await page.waitForTimeout(500);
        await page.locator('#identity-heading').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(350);
        const file = `${phase}-${state}-${w}x${h}.png`;
        await page.screenshot({ path: `${OUT}/shots/${file}` });
        const m = await metrics(page);
        const api = await apiState();
        results.push({ phase, sha, state, file, ...m, consoleErrors: errors, requests: api.requests });
        console.log(phase, state, `${w}x${h}`, '| oldLocked=', m.oldLockedHint.count, '| hint=', m.consentHint.count, JSON.stringify(m.consentHint.text), '| preHint=', m.preConsentHintPresent, '| checked=', m.checkbox?.checked, '| disabled=', m.checkbox?.disabled, '| describedby=', JSON.stringify(m.checkbox?.ariaDescribedby), '| cardH=', m.card04?.height, '| overflow=', m.overflowX, '| errors=', errors.length);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(results, null, 2));
console.log('done', results.length);
