import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc219-222-r1';
const API = 'http://127.0.0.1:18780';
const BEFORE = 'e41ae3c0b797064aaad2002a7bc559669d5df5a7';
const AFTER = '6db23eb30ebe0c57960f225b255b09b6c5eed5e4';
const phases = [
  { phase: 'before', base: 'http://127.0.0.1:4492', sha: BEFORE },
  { phase: 'after', base: 'http://127.0.0.1:4495', sha: AFTER },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];

await fetch(`${API}/__control`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'support-empty', reset: true }) });
const results = [];
const browser = await chromium.launch();
try {
  for (const { phase, base, sha } of phases) {
    for (const { w, h } of viewports) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', locale: 'th-TH' });
      const page = await context.newPage();
      const errors = [];
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      page.on('pageerror', err => errors.push(String(err)));
      await page.goto(base + '/messages?new=1', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[role="dialog"]', { timeout: 30000 });
      await page.waitForTimeout(700);
      const m = await page.evaluate(() => {
        const px = v => Math.round(v * 100) / 100;
        const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: px(r.left), top: px(r.top), right: px(r.right), bottom: px(r.bottom), width: px(r.width), height: px(r.height) }; };
        const dialog = document.querySelector('[role="dialog"]');
        const scrolled = [];
        for (const el of [dialog, ...dialog.querySelectorAll('*')]) {
          const cs = getComputedStyle(el);
          if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(cs.overflowY)) {
            el.scrollTop = el.scrollHeight;
            scrolled.push({ tag: el.tagName, cls: el.className, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight });
          }
        }
        const dialogText = (dialog.innerText || '').replace(/\s+/g, ' ').trim();
        const findEl = (needle) => Array.from(dialog.querySelectorAll('*')).find(el => (el.textContent || '').replace(/\s+/g, ' ').trim() === needle);
        const items = ['ช่วยให้ทีมงานส่งต่อได้ถูกฝ่าย', 'ทีมงานทั้งสองฝ่ายเห็นข้อความนี้', 'ฝ่ายรับสมัครและฝ่ายการเงินช่วยกันตอบจากคิวเดียวกัน', 'ไม่ควรใส่รหัสผ่าน เลขบัตร หรือข้อมูลลับในข้อความ', 'ส่งแล้วจะได้รับคำตอบในหน้า “ข้อความถึงทีมงาน”'].map(t => {
          const el = findEl(t);
          return { text: t, presentInDom: dialogText.includes(t), rect: el ? rect(el) : null, inViewport: el ? (() => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height > 0; })() : null };
        });
        const buttons = Array.from(dialog.querySelectorAll('button')).map(b => ({ text: (b.textContent || '').trim(), rect: rect(b), disabled: b.disabled }));
        return { url: location.href, dialogRect: rect(dialog), scrolled, removedCopy: items, buttons, dialogTextTail: dialogText.slice(-420) };
      });
      const file = `thyc221-${phase}-new-question-modal-bottom-${w}x${h}.png`;
      await page.screenshot({ path: `${OUT}/shots/${file}` });
      results.push({ card: 'THYC-221', phase, sha, mode: 'support-empty', slug: 'new-question-modal-bottom', variant: 'bottom', viewport: { w, h }, file, metrics: m, consoleErrors: errors });
      console.log(`THYC-221 ${phase} bottom ${w}x${h} | removedVisible=${m.removedCopy.filter(x => x.inViewport).length}/${m.removedCopy.filter(x => x.presentInDom).length} | scrolled=${m.scrolled.length} | errors=${errors.length}`);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
const prev = JSON.parse(fs.readFileSync(`${OUT}/measure.json`, 'utf8'));
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify([...prev, ...results], null, 2));
console.log('added', results.length);
