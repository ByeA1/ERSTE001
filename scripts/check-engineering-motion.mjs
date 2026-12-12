import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const { chromium } = createRequire(import.meta.url)('../.audit/model-logo/tools/node_modules/playwright');
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4173';
const out = process.env.REVIEW_OUT || '.audit/archive-motion';
const path = '/cases/erste002/engineering.html';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.REVIEW_CHANNEL || 'msedge' });
const errors = [];
async function open(width,height,reducedMotion = 'no-preference') {
  const page = await browser.newPage({
    viewport:{width,height}, isMobile:width<700, hasTouch:width<700, reducedMotion, serviceWorkers:'block',
  });
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.entries = [];
    document.addEventListener('animationstart', e => {
      if (e.animationName.startsWith('archive-'))
        window.entries.push([e.animationName, e.target.closest('[data-media-slot]')?.dataset.mediaSlot]);
    });
  });
  return page;
}
const shot = (page,name) => page.screenshot({path:out+'/'+name+'.jpg',quality:91});

try {
  for (const [width,height] of [[390,844],[1440,900],[320,568]]) {
    const page = await open(width,height);
    await page.goto(origin+path+(width===320?'?lang=en':''));
    await page.waitForFunction(()=>window.entries.some(([n])=>n==='archive-title'));
    await shot(page,width+'-reveal');
    await page.waitForTimeout(1050);
    assert.equal(await page.evaluate(()=>window.entries.filter(([n])=>n==='archive-title').length),2);
    await shot(page,width+'-cover');
    await page.locator('.current-section').click();
    await page.waitForTimeout(280);
    await shot(page,width+'-picker');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>document.activeElement.matches('.current-section')),true);
    await page.locator('.current-section').click();
    await page.locator('.chapter-picker a[href="#eng-evolution"]').click();
    await page.waitForFunction(()=>document.body.dataset.archiveSection==='eng-evolution');
    await page.waitForFunction(()=>window.entries.some(([n])=>n==='archive-trace'));
    await page.waitForTimeout(720);
    assert.ok(await page.evaluate(()=>window.entries.some(([n])=>n==='archive-pin')));
    await shot(page,width+'-drawing');
    await page.evaluate(()=>document.querySelector('#scroller').scrollTop=0);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(()=>window.entries.filter(([n])=>n==='archive-title').length),2);
    await page.locator('.prototype-jump').click();
    await page.waitForFunction(()=>document.body.dataset.archiveSection==='eng-v5-current');
    await page.waitForTimeout(550);
    await page.locator('table').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>window.entries.some(([n])=>n==='archive-value'));
    await page.waitForTimeout(1050);
    await shot(page,width+'-table');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('[data-entry]'));
    assert.ok(await page.evaluate(()=>document.querySelector('#scroller').scrollWidth<=innerWidth+1));
    console.log(width,'title, menu, trace, pins, one-shot, weight shortcut, graph and reduced motion passed');
    await page.close();
  }
  const host = await open(390,844);
  await host.goto(origin);
  await host.waitForFunction(()=>window.rhine?.stats().ready);
  await host.evaluate(()=>window.rhine.archive());
  await host.locator('.archive-actions .archive-direct').click();
  await host.waitForSelector('.project-case[data-case-phase=loading]');
  const frame = host.mainFrame().childFrames().find(f=>f.url().includes(path));
  await frame.waitForSelector('[data-entry=queued]',{state:'attached'});
  assert.equal(await frame.locator('.hero-copy').getAttribute('data-entry'), 'queued');
  // While the iframe is inert, animation events may not reach document.
  // Verify the actual timeline and translation during the host crossfade.
  await frame.waitForFunction(()=> {
    const title = document.querySelector('.title-line em');
    return title.getAnimations().some(a=>a.animationName==='archive-title' && a.playState==='running') &&
      getComputedStyle(title).transform!=='none';
  });
  await host.waitForSelector('.project-case[data-case-phase=open]');
  await frame.waitForFunction(()=>getComputedStyle(document.querySelector('.title-line em')).transform==='none');
  await host.waitForTimeout(850);
  await shot(host,'hosted');
  await frame.locator('.current-section').click();
  await host.keyboard.press('Escape');
  assert.ok(await host.locator('.project-case[open]').isVisible());
  await host.locator('.project-case-close').click();
  await host.waitForSelector('.project-case[open]',{state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('Hosted reveal timing, dialog keyboard isolation and return passed');
} finally { await browser.close(); }
