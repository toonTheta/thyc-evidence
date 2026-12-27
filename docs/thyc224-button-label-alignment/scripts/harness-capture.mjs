import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc224-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';

const T = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc224-r3';
const AFTER = '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc224-web';
const BEFORE = '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc224-before';
const FONT = `${AFTER}/public/yc27/IBMPlexSansThai-Bold.ttf`;
const BEFORE_SHA = '2c6137cbc1cf2a8c925a076608a09b087c734805';
const AFTER_SHA = '511de0b9b7c3c6af930dcec5ece8bf35ec06e1e9';
const VIEWS = [{ w: 1440, h: 700 }, { w: 390, h: 700 }];

const chevron = `<svg class="measure-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;
const help = `<svg class="measure-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`;
const refresh = `<svg class="measure-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`;
const logout = `<svg class="measure-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/></svg>`;
const arrowRight = `<svg class="measure-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;

const cases = [
  { id: 'primary-profile', group: 'core', kind: 'link', variant: 'primary', label: 'ไปกรอกข้อมูลทั่วไป', icon: chevron, iconProp: true },
  { id: 'primary-workshop', group: 'core', kind: 'link', variant: 'primary', label: 'เลือก Workshop', icon: chevron, iconProp: true },
  { id: 'primary-receipt', group: 'core', kind: 'link', variant: 'primary', label: 'แนบหลักฐานการชำระเงิน', icon: chevron, iconProp: true },
  { id: 'primary-review', group: 'core', kind: 'link', variant: 'primary', label: 'ตรวจสอบและส่งใบสมัคร', icon: chevron, iconProp: true, worst: true },
  { id: 'secondary-faq', group: 'core', kind: 'link', variant: 'secondary', label: 'ดูคำถามที่พบบ่อย', statusSmall: true },
  { id: 'secondary-update', group: 'core', kind: 'button', variant: 'secondary', label: 'อัปเดตสถานะ', statusSmall: true },
  { id: 'button-icon-label', group: 'states-a', kind: 'button', variant: 'primary', label: 'ดาวน์โหลดรายละเอียด', icon: help, iconProp: true },
  { id: 'button-loading-label', group: 'states-a', kind: 'button', variant: 'primary', label: 'กำลังบันทึก', loading: true },
  { id: 'button-disabled-primary', group: 'states-a', kind: 'button', variant: 'primary', label: 'ตรวจสอบและส่งใบสมัคร', disabled: true },
  { id: 'button-disabled-secondary', group: 'states-a', kind: 'button', variant: 'secondary', label: 'ปิดใช้งาน', disabled: true },
  { id: 'button-loading-only', group: 'states-a', kind: 'button', variant: 'secondary', loading: true, ariaLabel: 'กำลังโหลด' },
  { id: 'button-icon-only', group: 'states-b', kind: 'button', variant: 'secondary', icon: refresh, iconProp: true, ariaLabel: 'รีเฟรชรายการ' },
  { id: 'link-icon-only', group: 'states-b', kind: 'link', variant: 'primary', icon: chevron, iconProp: true, ariaLabel: 'เปิดสถานะ' },
  { id: 'button-legacy-icon-children', group: 'states-b', kind: 'legacy-button', variant: 'ghost', label: 'ออกจากระบบ' },
  { id: 'link-trailing-icon-children', group: 'states-b', kind: 'legacy-link', variant: 'secondary', label: 'ไปกลุ่มของฉัน' },
  { id: 'button-primary-trailing-icon-children', group: 'states-b', kind: 'trailing-button', variant: 'primary', label: 'บันทึกและถัดไป' },
  { id: 'multiline-secondary', group: 'states-b', kind: 'button', variant: 'secondary', label: 'ตรวจสอบและส่งใบสมัครอีกครั้งหลังแก้ไขข้อมูล', multiline: true },
];
const GROUPS = ['core', 'states-a', 'states-b'];

function markup(c, phase) {
  const after = phase === 'after';
  const cls = (...xs) => xs.filter(Boolean).join(' ');
  const labelSpan = `<span class="${cls(after && c.kind === 'link' ? 'buttonLabel' : '', c.kind === 'button' || c.kind === 'legacy-button' ? 'ed-buttonLabel' : '', 'measure-label')}">${c.label ?? ''}</span>`;
  if (c.kind === 'link') {
    const iconPart = c.iconProp ? `<span class="buttonLinkIcon" aria-hidden="true">${c.icon}</span>` : '';
    return `<a class="${cls('buttonLink', `buttonLink_${c.variant}`, c.statusSmall && 'status-small', c.multiline && 'multiline')}" href="#" ${c.ariaLabel ? `aria-label="${c.ariaLabel}"` : ''}>${iconPart}${labelSpan}</a>`;
  }
  if (c.kind === 'button') {
    const lead = c.loading ? '<span class="spinner measure-icon" aria-hidden="true"></span>' : (c.iconProp ? c.icon : '');
    return `<button type="button" class="${cls('button', `button_${c.variant}`, c.statusSmall && 'status-small', c.multiline && 'multiline')}" ${c.disabled ? 'disabled' : ''} ${c.loading ? 'data-loading="true" aria-busy="true"' : ''} ${c.ariaLabel ? `aria-label="${c.ariaLabel}"` : ''}>${lead}${labelSpan}</button>`;
  }
  if (c.kind === 'legacy-button') {
    return `<button type="button" class="${cls('button', `button_${c.variant}`, 'legacy-button')}"><span class="ed-buttonLabel">${logout}<span class="measure-label legacy-text">${c.label}</span></span></button>`;
  }
  if (c.kind === 'legacy-link') {
    return `<a class="${cls('buttonLink', `buttonLink_${c.variant}`, 'legacy-link')}" href="#"><span class="${cls(after && 'buttonLabel')}"><span class="measure-label legacy-text">${c.label}</span>${arrowRight}</span></a>`;
  }
  if (c.kind === 'trailing-button') {
    return `<button type="button" class="${cls('button', `button_${c.variant}`, 'trailing-button')}"><span class="ed-buttonLabel"><span class="measure-label legacy-text">${c.label}</span>${arrowRight}</span></button>`;
  }
}

function harnessCss(phase) {
  const dir = phase === 'before' ? BEFORE : AFTER;
  const tokens = fs.readFileSync(path.join(dir, 'src/common/design-system/editorial/tokens.css'), 'utf8');
  // Emulate CSS Modules isolation: both raw files define .buttonLabel, but in the app they are distinct hashed classes.
  const editorial = fs.readFileSync(path.join(dir, 'src/common/design-system/editorial/components.module.css'), 'utf8').replace(/\.buttonLabel\b/g, '.ed-buttonLabel');
  const yc = fs.readFileSync(path.join(dir, 'src/common/design-system/yc/yc.module.css'), 'utf8');
  return `
@font-face { font-family: "IBM Plex Sans Thai"; src: url("file://${FONT}") format("truetype"); font-weight: 700; font-style: normal; }
${tokens}
${editorial}
${yc}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--yc-color-bg-canvas); color: var(--yc-color-text-primary); font-family: var(--yc-type-family-body); }
body { padding: 20px; }
.harness { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
@media (max-width: 760px) { .status-small { padding-left: 10px; padding-right: 10px; font-size: 13.5px; } }
.multiline { width: 190px; }
* { animation: none !important; transition: none !important; }
`;
}

function html(phase, group) {
  const list = cases.filter(c => c.group === group);
  const render = list.map(c => `<div class="item" data-case="${c.id}">${markup(c, phase)}</div>`).join('\n');
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>THYC-224 ${phase} ${group}</title><style>${harnessCss(phase)}</style></head><body>
<div class="harness" id="harness">${render}</div>
<pre id="metrics" style="display:none"></pre>
<script>
window.addEventListener('load', async () => {
  await document.fonts.load('700 16px "IBM Plex Sans Thai"');
  await document.fonts.load('700 13.5px "IBM Plex Sans Thai"');
  await document.fonts.ready;
  const rect = el => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
  const out = [];
  for (const item of document.querySelectorAll('.item')) {
    const id = item.getAttribute('data-case');
    const btn = item.querySelector('a.buttonLink, button.button');
    const label = item.querySelector('.measure-label');
    const icon = item.querySelector('.measure-icon');
    const labelClassEl = btn?.querySelector('[class*="buttonLabel"]');
    const br = btn ? rect(btn) : null;
    const lr = label && label.textContent.trim() ? rect(label) : null;
    const ir = icon ? rect(icon) : null;
    const cs = btn ? getComputedStyle(btn) : null;
    const lcs = labelClassEl ? getComputedStyle(labelClassEl) : null;
    let lineCount = null;
    if (label && lr) {
      const range = document.createRange(); range.selectNodeContents(label); lineCount = range.getClientRects().length;
    }
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    out.push({
      id, tag: btn?.tagName.toLowerCase(), className: btn?.className, ariaLabel: btn?.getAttribute('aria-label'),
      buttonRect: br,
      buttonStyle: cs ? {
        backgroundColor: cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? bodyBg : cs.backgroundColor,
        color: cs.color, fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontSize: cs.fontSize, lineHeight: cs.lineHeight,
        paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight,
        minHeight: cs.minHeight, height: cs.height, width: cs.width, gap: cs.gap,
        borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, display: cs.display, boxSizing: cs.boxSizing,
        scrollWidth: btn.scrollWidth, clientWidth: btn.clientWidth, scrollHeight: btn.scrollHeight, clientHeight: btn.clientHeight,
        overflowX: document.documentElement.scrollWidth > innerWidth,
      } : null,
      label: label && label.textContent.trim() ? {
        text: label.textContent, rect: lr, labelWrapperText: labelClassEl?.textContent?.trim() ?? null,
        wrapperClassMatches: /buttonLabel/.test(labelClassEl?.className ?? ''),
        wrapperDisplay: lcs?.display ?? null, wrapperTransform: lcs?.transform ?? null,
        lineCount,
      } : null,
      icon: icon ? { tag: icon.tagName.toLowerCase(), className: icon.className, rect: ir, computedTransform: getComputedStyle(icon).transform } : null,
      wrapperPresent: !!labelClassEl,
      wrapperTextEmpty: !!labelClassEl && (labelClassEl.textContent ?? '').trim() === '',
    });
  }
  document.getElementById('metrics').textContent = JSON.stringify(out);
  document.title = 'ready';
});
</script></body></html>`;
}

fs.mkdirSync(`${T}/harness`, { recursive: true });
for (const phase of ['before', 'after']) for (const group of GROUPS) fs.writeFileSync(`${T}/harness/harness-${phase}-${group}.html`, html(phase, group));

const browser = await chromium.launch();
const raw = [];
try {
  for (const phase of ['before', 'after']) {
    for (const group of GROUPS) {
      for (const { w, h } of VIEWS) {
        const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, reducedMotion: 'reduce', locale: 'th-TH' });
        const page = await context.newPage();
        page.on('console', msg => { if (msg.type() === 'error') console.error('console', phase, w, msg.text()); });
        await page.goto(`file://${T}/harness/harness-${phase}-${group}.html`, { waitUntil: 'load' });
        await page.waitForFunction(() => document.title === 'ready', { timeout: 30000 });
        await page.evaluate(() => document.fonts.ready);
        const metrics = await page.evaluate(() => JSON.parse(document.getElementById('metrics').textContent));
        for (const m of metrics) m.group = group;
        const file = `thyc224-harness-${phase}-${group}-${w}x${h}.png`;
        await page.screenshot({ path: `${T}/shots/${file}`, animations: 'disabled' });
        raw.push({ phase, sha: phase === 'before' ? BEFORE_SHA : AFTER_SHA, group, viewport: { w, h }, screenshot: file, metrics });
        console.log(`harness ${phase} ${group} ${w}x${h} metrics=${metrics.length}`);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${T}/harness/raw-metrics.json`, JSON.stringify(raw, null, 2));
console.log('harness done');
