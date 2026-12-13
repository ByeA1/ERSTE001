import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('../.audit/model-logo/tools/node_modules/playwright');
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:5201';
const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const [width, height] of [[1366, 830], [390, 844]]) {
    const mobile = width < 640;
    const page = await browser.newPage({
      viewport: {width, height}, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(45000);
    await page.goto(origin);
    await page.waitForFunction(() => window.rhine?.stats().ready && rhine.stats().startup === 'started');
    await page.evaluate(() => {
      rhine.archive();
      DesignTerminal.openProject('erste001');
      const panel = document.querySelector('.project-case');
      window.coverSamples = [];
      new MutationObserver(() => requestAnimationFrame(() => {
        const phase = panel.dataset.casePhase;
        if (phase !== 'revealing' && phase !== 'open') return;
        const doc = panel.querySelector('iframe:not([hidden])').contentDocument;
        const animation = doc.querySelector('#s01 img').getAnimations()[0];
        window.coverSamples.push({
          phase, covered: !panel.querySelector('.case-loading').hidden,
          time: animation?.currentTime ?? null,
          duration: animation?.effect.getTiming().duration ?? null
        });
      })).observe(panel, {attributes:true, attributeFilter:['data-case-phase']});
    });
    for (const attempt of [1, 2]) {
      await page.waitForSelector('.project-case[data-case-phase=open]');
      const frame = page.mainFrame().childFrames().find(f => f.url().includes('/cases/erste001/'));
      assert.ok(frame);
      await page.waitForFunction(n => window.coverSamples.length >= 2 * n, attempt);
      const samples = await page.evaluate(() => window.coverSamples);
      console.log(width, attempt, samples.slice(-2));
      assert.equal(samples.length, attempt * 2);
      assert.deepEqual(samples.at(-2), {phase:'revealing', covered:true, time:null, duration:null});
      const start = samples.at(-1);
      assert.equal(start.phase, 'open');
      assert.equal(start.covered, false);
      assert.equal(start.duration, 1800);
      assert.ok(start.time !== null && start.time < 50);
      assert.equal(await frame.locator('[data-project-close]').isVisible(), false);
      await page.locator('.site-navigation .project-case-close').waitFor();
      if (attempt === 1) {
        await page.locator('.site-navigation .project-case-close').click();
        await page.waitForFunction(() => !document.querySelector('.project-case').open);
        await page.locator('.showcase-open[data-project=erste001]').click();
      }
    }
    await page.reload();
    const back = page.locator('.site-navigation .project-case-close');
    await back.waitFor();
    assert.match(await back.innerText(), /返回终端/);
    assert.equal(await page.locator('#s01 img').evaluate(el => el.getAnimations()[0]?.animationName), 'hero-smooth-fade');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#s01 img')).opacity === '1');
    if (process.env.REVIEW_OUT) await page.screenshot({path: process.env.REVIEW_OUT + '/standalone-' + width + '.jpg'});
    if (mobile) await page.locator('.site-nav-toggle').click();
    await page.locator('.site-nav-language [data-terminal-language=en]').click();
    await page.reload();
    assert.match(await back.innerText(), /Back to terminal/);
    await page.locator('#scroller').evaluate(el => el.scrollTo({top:el.scrollHeight, behavior:'instant'}));
    const box = await back.boundingBox();
    assert.ok(box.y >= 0 && box.y < 60 && box.x >= 0 && box.x + box.width <= width);
    await back.click();
    await page.waitForSelector('.showcase-open[data-project=erste001]');
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, '/');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.equal(await page.evaluate(() => rhine.stats().mode), 'detail');
    if (process.env.REVIEW_OUT) {
      await page.waitForTimeout(1800);
      await page.screenshot({path: process.env.REVIEW_OUT + '/returned-' + width + '.jpg'});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(origin + '/cases/erste001/index.html?lang=zh');
    await back.waitFor();
    assert.match(await back.innerText(), /返回终端/);
    assert.deepEqual(await page.locator('#s01 img, #s01 h1').evaluateAll(elements =>
      elements.map(e => [getComputedStyle(e).opacity, e.getAnimations().length])), [['1',0],['1',0]]);
    assert.deepEqual(errors, []);
    console.log(width, 'fresh and cached cover timing, standalone reload, localized return and reduced motion passed');
    await page.close();
  }
} finally {
  await browser.close();
}
