import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc216-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const OUT = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc218-r3';
const API = 'http://127.0.0.1:18779';
const phases = [
  { phase: 'before', base: 'http://127.0.0.1:4492', sha: '7f9a911ea89f03e843587a0a916cc5a4e4cf6891' },
  { phase: 'after', base: 'http://127.0.0.1:4493', sha: process.env.AFTER_SHA || 'after-head' },
];
const viewports = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const states = ['missing', 'scanning', 'rejected', 'wrapped'];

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
    const px = v => Math.round(v * 100) / 100;
    const rect = el => el.getBoundingClientRect();
    const textBox = el => {
      if (!el) return null;
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const lines = Array.from(range.getClientRects()).map(line => ({ left: px(line.left), top: px(line.top), right: px(line.right), bottom: px(line.bottom), width: px(line.width), height: px(line.height) }));
      return { text: (el.textContent ?? '').trim(), rectLeft: px(rect(el).left), rectTop: px(rect(el).top), rectWidth: px(rect(el).width), rectHeight: px(rect(el).height), textLeft: px(r.left), textTop: px(r.top), textRight: px(r.right), textBottom: px(r.bottom), lineHeight: cs.lineHeight, fontSize: cs.fontSize, lines, lineCount: lines.length, lineLefts: lines.map(line => line.left), wrapped: lines.length > 1 };
    };
    const panel = selector => {
      const box = document.querySelector(selector);
      if (!box) return null;
      const icon = box.querySelector(':scope > svg');
      const titleEl = box.querySelector('.receipt-b-title');
      const ul = box.querySelector('ul');
      const items = ul ? Array.from(ul.querySelectorAll(':scope > li')) : [];
      const noteEl = box.querySelector('.receipt-submit-followup-note, .receipt-submit-blocked-note');
      const title = textBox(titleEl);
      const itemBoxes = items.map(textBox);
      const note = textBox(noteEl);
      const br = rect(box);
      const contentDiv = box.querySelector(':scope > div');
      const titles = [title, ...itemBoxes, note].filter(Boolean);
      const iconRect = icon ? rect(icon) : null;
      const markers = items.map((li, index) => {
        const cs = getComputedStyle(li, '::before');
        const lr = rect(li);
        const txt = itemBoxes[index];
        const hasMarker = cs.content && cs.content !== 'none' && cs.content !== 'normal' && cs.width !== 'auto' && parseFloat(cs.width) > 0;
        if (!hasMarker) return { content: cs.content, present: false, liRectLeft: px(lr.left), textLeft: txt?.textLeft ?? null };
        const markerLeft = px(lr.left + parseFloat(cs.left));
        const markerWidth = parseFloat(cs.width);
        const markerRight = px(markerLeft + markerWidth);
        const matrix = cs.transform && cs.transform !== 'none' ? cs.transform.split(',').map(Number) : [1, 0, 0, 1, 0, 0];
        const translateY = Number.isFinite(matrix[5]) ? matrix[5] : 0;
        const markerCenterY = px(lr.top + parseFloat(cs.top) + translateY);
        const iconRight = iconRect ? px(iconRect.right) : null;
        return {
          content: cs.content, present: true, position: cs.position, left: cs.left, top: cs.top, width: cs.width, height: cs.height,
          borderRadius: cs.borderRadius, backgroundColor: cs.backgroundColor, transform: cs.transform,
          liRectLeft: px(lr.left), markerLeft, markerRight, markerWidth: px(markerWidth), markerHeight: px(parseFloat(cs.height)), markerCenterY,
          firstLineCenterY: txt?.lines?.[0] ? px((txt.lines[0].top + txt.lines[0].bottom) / 2) : null,
          iconRight, textLeft: txt?.textLeft ?? null,
          gapFromIcon: iconRight != null ? px(markerLeft - iconRight) : null,
          gapToText: txt ? px(txt.textLeft - markerRight) : null,
          inGutter: iconRight != null && txt ? (markerLeft >= px(iconRight) && markerRight <= txt.textLeft) : null,
        };
      });
      return {
        left: px(br.left), top: px(br.top), right: px(br.right), bottom: px(br.bottom), width: px(br.width), height: px(br.height),
        contentLeft: contentDiv ? px(rect(contentDiv).left) : null,
        paddingLeft: getComputedStyle(box).paddingLeft,
        ulPaddingLeft: ul ? getComputedStyle(ul).paddingLeft : null,
        ulListStyle: ul ? getComputedStyle(ul).listStyleType : null,
        icon: icon ? { left: px(rect(icon).left), top: px(rect(icon).top), width: px(rect(icon).width), height: px(rect(icon).height), tag: icon.tagName.toLowerCase(), className: icon.getAttribute('class') } : null,
        title,
        items: itemBoxes,
        itemCount: itemBoxes.length,
        markers,
        markersInGutter: markers.map(m => m.inGutter),
        note,
        allTextLefts: titles.map(t => t.textLeft),
        maxTextLeftDelta: titles.length ? px(Math.max(...titles.map(t => t.textLeft)) - Math.min(...titles.map(t => t.textLeft))) : null,
        iconToTextGap: title && icon ? px(title.textLeft - rect(icon).right) : null,
      };
    };
    const submitButton = Array.from(document.querySelectorAll('.receipt-submit-actions button')).find(b => /ส่งใบสมัคร/.test(b.textContent ?? ''));
    const receiptDoc = document.querySelector('.receipt-block');
    const bodyText = document.body.textContent ?? '';
    return {
      url: location.href,
      viewport: { w: innerWidth, h: innerHeight },
      scrollY: px(window.scrollY),
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      docHeight: document.documentElement.scrollHeight,
      pageTitle: document.querySelector('.receipt-step-title h1')?.textContent ?? null,
      warning: panel('.receipt-submit-blockers'),
      yl: panel('.receipt-submit-followups'),
      readyCopy: document.querySelector('.receipt-submit-ready')?.textContent?.trim() ?? null,
      scanPendingNote: document.querySelector('.receipt-submit-scan-note')?.textContent?.trim() ?? null,
      receiptUploaderText: receiptDoc ? receiptDoc.innerText.replace(/\s+/g, ' ').trim().slice(0, 420) : null,
      submitButton: submitButton ? { text: submitButton.textContent.trim(), disabled: submitButton.hasAttribute('disabled') } : null,
      refreshButton: !!Array.from(document.querySelectorAll('.receipt-submit-actions button')).find(b => /ตรวจข้อมูลล่าสุด/.test(b.textContent ?? '')),
      oldCopy: {
        oldYlHeading: bodyText.includes('สิ่งที่ผู้นำกลุ่ม (YL) ยังต้องดำเนินการ'),
        oldYlNote: bodyText.includes('รายการเหล่านี้เป็นงานของ YL'),
        oldWarningHeading: bodyText.includes('ยังขาดเงื่อนไขต่อไปนี้'),
        oldReceiptCatchAll: bodyText.includes('รอไฟล์ผ่านการตรวจหรือเลือกไฟล์ใหม่'),
      },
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
        await page.waitForSelector('.step1-stepper', { timeout: 30000 });
        await page.waitForFunction(() => {
          const buttons = Array.from(document.querySelectorAll('.step1-stepper button'));
          return buttons.length === 3 && buttons.every(b => !b.hasAttribute('disabled'));
        }, null, { timeout: 30000 });
        await page.getByRole('button', { name: /ใบเสร็จสมัครค่าย/ }).click();
        await page.waitForSelector('.receipt-submit', { timeout: 30000 });
        if (state === 'missing' || state === 'rejected' || state === 'wrapped') await page.waitForSelector('.receipt-submit-blockers', { timeout: 15000 });
        await page.waitForSelector('.receipt-submit-followups', { timeout: 15000 });
        if (state === 'scanning') await page.waitForSelector('.receipt-submit-scan-note', { timeout: 15000 });
        await page.waitForTimeout(700);
        await page.evaluate((desktop) => {
          if (desktop) { window.scrollTo(0, 0); return; }
          const bar = document.querySelector('.receipt-submit');
          if (!bar) return;
          const bottom = bar.getBoundingClientRect().bottom + window.scrollY;
          window.scrollTo(0, Math.max(0, bottom - window.innerHeight + 96));
        }, w >= 1000);
        await page.waitForTimeout(300);
        const file = `${phase}-${state}-${w}x${h}.png`;
        await page.screenshot({ path: `${OUT}/shots/${file}` });
        const m = await metrics(page);
        const api = await apiState();
        results.push({ phase, sha, state, file, ...m, consoleErrors: errors, requests: api.requests });
        const fmt = p => p ? `title=${JSON.stringify(p.title?.text)} x=${p.title?.textLeft} items=[${p.items.map(i => `${i.textLeft}:${JSON.stringify(i.text)}`).join(' | ')}] noteLeft=${p.note?.textLeft ?? '-'} delta=${p.maxTextLeftDelta} iconLeft=${p.icon?.left} boxH=${p.height}` : 'none';
        const fmtLines = p => p ? `title(${p.title?.lineCount}L ${p.title?.lineLefts?.join(',')}) items[${p.items.map(i => `${i.lineCount}L [${i.lineLefts?.join(',')}]`).join(' | ')}] note(${p.note?.lineCount}L ${p.note?.lineLefts?.join(',')}) markers[${p.markers.map(mk => mk.present ? `${mk.markerLeft}-${mk.markerRight} inGutter=${mk.inGutter} gaps=${mk.gapFromIcon}/${mk.gapToText}` : `none(content=${mk.content})`).join(' | ')}]` : 'none';
        console.log(phase, state, `${w}x${h}`, '| warning:', fmt(m.warning), '| yl:', fmt(m.yl), '| ylLine/bullet:', fmtLines(m.yl), '| submitDisabled=', m.submitButton?.disabled, '| scanNote=', JSON.stringify(m.scanPendingNote), '| overflow=', m.overflowX, '| errors=', errors.length);
        if (state === 'scanning' && w === 390) {
          // Extra mobile view: focus the receipt uploader's real "กำลังตรวจไฟล์" row/chip while keeping the YL panel and submit state visible.
          await page.evaluate(() => {
            const block = document.querySelector('.receipt-block');
            if (!block) return;
            const top = block.getBoundingClientRect().top + window.scrollY;
            window.scrollTo(0, Math.max(0, top - 132));
          });
          await page.waitForTimeout(300);
          const extraFile = `${phase}-scanning-uploader-${w}x${h}.png`;
          await page.screenshot({ path: `${OUT}/shots/${extraFile}` });
          const extra = await metrics(page);
          results.push({ phase, sha, state: 'scanning-uploader', file: extraFile, ...extra, consoleErrors: errors, requests: api.requests });
          console.log(phase, 'scanning-uploader', `${w}x${h}`, '| uploader=', JSON.stringify((extra.receiptUploaderText ?? '').slice(0, 90)), '| ylVisible=', !!extra.yl, '| submitDisabled=', extra.submitButton?.disabled, '| errors=', errors.length);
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
