import { chromium } from '/Users/siradanaisutin/OpenBot/Agents/agent-62da568f-43f7-4e12-83b3-bc302ebbb4a7/worktrees/thyc224-web/node_modules/.pnpm/playwright@1.65.1/node_modules/playwright/index.mjs';
const T='/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc224-r1';
const variants = {
 current: '',
 translate: '.buttonLink .buttonLabel > svg { transform: none !important; translate: 0 -2px; }',
 relative: '.buttonLink .buttonLabel > svg { transform: none !important; position: relative; top: -2px; }',
 inlineblock: '.buttonLink .buttonLabel > svg { display: inline-block; transform: translateY(-2px); }',
};
const browser=await chromium.launch();
for (const [name, css] of Object.entries(variants)) {
 for (const phase of ['before','after']) {
  if (phase==='before' && css) continue;
  const ctx=await browser.newContext({viewport:{width:1440,height:700},deviceScaleFactor:3,reducedMotion:'reduce',locale:'th-TH'});
  const page=await ctx.newPage();
  await page.goto(`file://${T}/harness/harness-${phase}-states-b.html`);
  await page.waitForFunction(()=>document.title==='ready');
  if (css) await page.addStyleTag({content:css});
  await page.screenshot({path:`${T}/harness/test-arrow-${phase}-${name}.png`});
  await ctx.close();
 }
}
await browser.close();
