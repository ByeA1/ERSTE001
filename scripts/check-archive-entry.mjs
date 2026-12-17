import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('../.audit/model-logo/tools/node_modules/playwright');
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4173';
const out = process.env.REVIEW_OUT || '.audit/archive-entry';
await mkdir(out, { recursive: true });

async function drag(session, x, y, dx, dy) {
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [{ x, y }]);
  for (let i = 1; i <= 10; i++) {
    await send('touchMove', [{ x: x + dx * i/10, y: y + dy * i/10 }]);
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  await send('touchEnd', []);
}

const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const [width, height, lang] of [[390,844,'zh'],[1366,768,'en'],[320,568,'en']]) {
    const touch = width < 700;
    const context = await browser.newContext({
      viewport: {width, height}, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const errors = [], models = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/shell-full|story-app\.js/.test(r.url())) models.push(r.url()); });
    await page.addInitScript(lang => localStorage.setItem('design-terminal-language', lang), lang);
    page.setDefaultTimeout(16000);
    await page.goto(origin + '/');
    await page.waitForFunction(() => window.rhine?.stats().ready);
    // This suite exercises ERSTE002 specifically, independent of the opening project.
    await page.evaluate(() => { window.rhine.archive(); window.rhine.select(1); });
    await page.waitForFunction(() => window.rhine.stats().mode === 'archive');
    const link = page.locator('.archive-actions .archive-direct');
    await link.waitFor();
    await page.waitForTimeout(950);
    assert.equal(await link.innerText(), lang === 'zh' ? '工程档案' : 'Engineering archive');
    const bounds = await link.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1 && bounds.y + bounds.height <= height);
    const shot = name => page.screenshot({path: out + '/' + width + '-' + name + '.jpg', quality:90});
    await shot('archive');
    await link.click();
    await page.waitForSelector('.project-case[data-case-phase=open]');
    assert.equal(new URL(page.url()).pathname, '/cases/erste002/engineering.html');
    const frame = page.mainFrame().childFrames().find(f => f.url().includes('/engineering.html'));
    assert.ok(frame);
    await frame.waitForFunction(lang => document.documentElement.lang.startsWith(lang), lang);
    const cover = frame.locator('[data-open-media]').first();
    await cover.locator('img').evaluate(i => i.decode());
    await shot('engineering');
    if (width === 390) {
      const box = await cover.boundingBox();
      await drag(session, 180, box.y + box.height * .68, 0, -180);
      await frame.waitForFunction(() => document.querySelector('#scroller').scrollTop > 90);
      await frame.locator('#scroller').evaluate(s => s.scrollTop = 0);
      await page.waitForTimeout(450);
      await cover.click();
      const dialog = frame.locator('.media-dialog');
      const first = await dialog.getAttribute('data-media-slot');
      await dialog.locator('img').evaluate(i => i.decode());
      const image = await dialog.locator('img').boundingBox();
      await drag(session, 275, image.y + image.height / 2, -155, 3);
      await frame.waitForFunction(id => document.querySelector('.media-dialog').dataset.mediaSlot !== id, first);
      await page.keyboard.press('Escape');
      assert.ok(await cover.evaluate(el => document.activeElement === el));
    }
    assert.deepEqual(models, []);
    if (width === 390) {
      await page.locator('.site-nav-case-action').click();
      await frame.waitForURL(/erste002\/index.html/);
      await frame.waitForFunction(() => document.body.dataset.projectReady === 'ready');
      assert.ok(models.length > 0);
      await page.waitForURL('**/cases/erste002/index.html?lang=zh');
      await frame.locator('[data-open-current-archive]').first().click();
      await page.waitForURL('**/cases/erste002/engineering.html?lang=zh');
    }
    await page.locator('.project-case-close').click();
    await page.waitForFunction(() => !document.querySelector('.project-case').open);
    await page.waitForTimeout(900);
    await shot('detail');
    const detail = page.locator('.detail-actions .archive-direct');
    await detail.click();
    await page.waitForSelector('.project-case[data-case-phase=open]');
    await page.goBack();
    await page.waitForFunction(() => !document.querySelector('.project-case').open);
    assert.deepEqual(errors, []);
    console.log(width, lang, 'archive entry, model isolation, return and browser back passed');
    await context.close();
  }
} finally { await browser.close(); }
