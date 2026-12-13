import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('../.audit/model-logo/tools/node_modules/playwright');
const { projects } = JSON.parse(await readFile('content/projects.json', 'utf8'));
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4173';
const out = process.env.REVIEW_OUT;
if (out) await mkdir(out, { recursive: true });

async function toolbar(page, surface, label) {
  const nav = page.locator('.site-navigation');
  await nav.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await surface.locator('[data-project-local-navigation]:visible, .archive-local-header:visible').count(), 0);
  assert.equal(await surface.locator('[data-rhine-logo]:not(:has(svg.rhine-logo))').count(), 0);
  const layout = await nav.evaluate(el => {
    function box(node) {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    }
    const css = getComputedStyle(el);
    return {
      theme: el.dataset.theme, rect: box(el), glass: css.backdropFilter, background: css.backgroundColor,
      controls: [...el.querySelectorAll('button')].filter(b => b.offsetWidth).map(b => [b.innerText, ...box(b)]),
    };
  });
  assert.ok(layout.rect[0] > 0 && layout.rect[1] > 0 && layout.rect[2] <= 1440);
  assert.match(layout.glass, /blur\([1-9]/);
  const inset = await surface.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--project-toolbar-inset'));
  assert.equal(inset, (layout.rect[1] + layout.rect[3] + 6) + 'px');
  if (out) await page.screenshot({ path: out + '/' + label + '.png', clip: { x:0, y:0, width:page.viewportSize().width, height:112 } });
  return layout;
}

const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const [width, height] of [[2508, 1308], [390, 844]]) {
    const mobile = width < 640;
    const page = await browser.newPage({ viewport: {width,height}, isMobile: mobile, hasTouch: mobile,
      serviceWorkers: 'block', reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(45000);
    for (const { id, page: path, archivePage } of projects) {
      for (const target of [archivePage, path].filter(Boolean)) {
        const archive = target === archivePage;
        const label = [id, archive ? 'archive' : 'product', width].join('-');
        await page.goto(origin + '/?returnProject=' + id + '&lang=zh');
        await page.waitForFunction(() => window.rhine?.stats().ready && rhine.stats().startup === 'started');
        await page.evaluate(args => window.DesignTerminal.openProject(args.id, '', args.archive), { id, archive });
        await page.waitForSelector('.project-case[data-case-phase=open]');
        assert.equal(new URL(page.url()).pathname, target);
        const frame = page.mainFrame().childFrames().find(f => new URL(f.url()).pathname === target);
        assert.ok(frame);
        assert.equal(await frame.locator('.site-navigation').count(), 0);
        const hosted = await toolbar(page, frame, label + '-host');
        await page.reload();
        const direct = await toolbar(page, page, label + '-reload');
        assert.deepEqual(direct, hosted, label);
        assert.equal(await page.locator('.site-nav-case-action').isVisible(), archive);
        await page.locator('.site-nav-toggle').click();
        assert.equal(await page.locator('[data-nav-project][aria-current]').getAttribute('data-nav-project'), id);
        await page.locator('.site-nav-language [data-terminal-language=en]').click();
        await page.waitForFunction(() => document.documentElement.lang === 'en');
        assert.equal(new URL(page.url()).searchParams.get('lang'), 'en');
        await page.reload();
        await page.locator('.project-case-close[aria-label="Back to terminal"]').waitFor();
        if (await page.locator('#scroller').count()) {
          await page.locator('#scroller').evaluate(el => el.scrollTo({ top:el.scrollHeight, behavior:'instant' }));
        }
        const box = await page.locator('.site-navigation').boundingBox();
        assert.equal(box.y, direct.rect[1]);
        console.log(label, 'host, reload, menu and language passed', direct.rect);
      }
    }
    await page.locator('.project-case-close').click();
    await page.waitForSelector('.showcase-open[data-project=arm]');
    await page.goto(origin + '/cases/erste002/engineering.html?lang=zh&from=5');
    if (!mobile) {
      await page.locator('.site-nav-language [data-terminal-language=en]').click();
      for (const [w, h] of [[820, 1180], [768, 432], [641, 375], [320, 568]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForFunction(compact => document.querySelector('.site-nav-menu-meta').hasChildNodes() === compact, w <= 640);
        const overflow = await page.locator('.site-navigation').evaluate(bar =>
          [bar, ...bar.querySelectorAll('button, .action-label, .site-nav-compact-label')]
            .some(el => el.offsetWidth && el.scrollWidth > el.clientWidth + 1));
        assert.ok(!overflow, 'toolbar overflow at ' + w);
      }
      await page.setViewportSize({ width, height });
      await page.locator('.site-nav-language [data-terminal-language=zh]').click();
      await page.waitForSelector('[data-product-return][href*="lang=zh"]', { state: 'attached' });
    }
    await page.locator('.site-nav-case-action').click();
    await page.waitForURL('**/cases/erste002/index.html?lang=zh#product/05');
    await page.locator('.site-nav-toggle').click();
    await page.locator('[data-nav-project=erste001]').click();
    await page.waitForURL('**/cases/erste001/index.html?lang=zh');
    await page.locator('.site-navigation').waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
