import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('../.audit/model-logo/tools/node_modules/playwright'));
}
const out = process.env.REVIEW_OUT;
if (out) await mkdir(out, { recursive: true });
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4173';
const browser = await chromium.launch({
  channel: process.env.REVIEW_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
const shot = async (p, name) => {
  if (out) await p.screenshot({ path: out + '/' + name + '.png' });
};
function track(p) {
  p.setDefaultTimeout(18000);
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
}
async function language(p, lang) {
  const ctl = p.locator('.site-nav-language [data-terminal-language=' + lang + ']');
  if (!(await ctl.isVisible())) await p.locator('.site-nav-toggle').click();
  await ctl.click();
  if (await p.locator('.site-nav-menu').isVisible()) await p.locator('.site-nav-toggle').click();
  await p.waitForFunction((l) => document.documentElement.lang.startsWith(l), lang);
}
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [844, 390],
    [1920, 1080],
    [320, 568],
  ]) {
    const mobile = width < 900;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      serviceWorkers: 'block',
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    });
    track(p);
    const go = async (id) => {
      await p.locator('#' + id).evaluate((el) => el.scrollIntoView());
      await p.waitForTimeout(300);
    };
    const input = (sel, v) =>
      p.locator(sel).evaluate((el, v) => {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    await p.goto(origin + '/cases/arm/?lang=zh');
    await p.evaluate(() => document.fonts.ready);
    if (width === 1440) {
      // Sample actual model draws, not display refreshes skipped by the frame limiter.
      const poses = await p.locator('.hero-figure.arriving #hero.live').evaluate((host) => {
        const arc = host.querySelector('#dial-arc');
        const finger = host.querySelector('.leaders circle:last-of-type');
        const samples = [];
        const observer = new MutationObserver(() => {
          samples.push({
            angle: Number.parseFloat(arc.getAttribute('transform').slice(7)),
            point: [finger.getAttribute('cx'), finger.getAttribute('cy')],
            entering: !!host.closest('.arriving'),
          });
        });
        observer.observe(arc, { attributes: true, attributeFilter: ['transform'] });
        return new Promise((resolve) => {
          const check = () => {
            if (samples.length < 3 || samples.at(-3).entering) return requestAnimationFrame(check);
            observer.disconnect();
            resolve(samples.slice(-6));
          };
          check();
        });
      });
      for (let i = 1; i < poses.length; i++) {
        assert.ok(poses[i].angle > poses[i - 1].angle, 'the dial continues through the last entrance frames');
        assert.notDeepEqual(poses[i].point, poses[i - 1].point, 'the fingertip keeps moving into the loop');
      }
    }
    if (width === 320) assert.equal(await p.locator('.hero-figure:is(.arriving, .staging)').count(), 0);
    assert.equal(await p.locator('main section').count(), 6);
    assert.equal(await p.locator('.site-nav-case-action').isVisible(), false);
    await language(p, 'en');
    assert.equal(await p.locator('#assembly > .toolhead h2').innerText(), 'Assembly explorer');
    assert.equal(
      await p.evaluate(() =>
        [...document.querySelectorAll('#scroller,main,section:not(#overview),aside,nav.rail,article')]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.id || e.className)
          .join(','),
      ),
      '',
    );
    if (width === 1440) await shot(p, 'English');
    await language(p, 'zh');
    assert.equal(await p.locator('.tabs button').count(), 2);
    assert.equal(await p.locator('.hero a').count(), 0);
    if (width === 320) {
      assert.ok(!(await p.locator('#float').isVisible()));
      await go('grasp');
      await p.waitForSelector('#linkage.live');
      await p.waitForTimeout(460);
      assert.equal(await p.locator('#time').inputValue(), '0');
      await go('assembly');
      await p.waitForSelector('#viewer.live');
      assert.equal(await p.locator('#cycle').innerText(), '▶');
      const b = await p.locator('#viewer').boundingBox();
      await p.mouse.move(b.x + 45, b.y + 160);
      await p.mouse.down();
      await p.mouse.move(b.x + 189, b.y + 150, { steps: 5 });
      await p.mouse.up();
      const still = () => p.locator('#viewer canvas').evaluate((c) => c.toDataURL().slice(-1024));
      await p.waitForTimeout(75);
      const atRest = await still();
      await p.waitForTimeout(220);
      assert.equal(await still(), atRest, 'no inertia with reduced motion');
    }
    if (width === 390) {
      const client = await p.context().newCDPSession(p);
      const drag = async (x, y, dx, dy) => {
        for (let i = 0; i <= 10; i++) {
          await client.send('Input.dispatchTouchEvent', {
            type: i ? 'touchMove' : 'touchStart',
            touchPoints: [{ x: x + (i * dx) / 10, y: y + (i * dy) / 10 }],
          });
          await p.waitForTimeout(20);
        }
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      await drag(120, 510, 120, 0);
      await p.waitForSelector('#hero.live');
      assert.equal(await p.locator('#model-dialog[open]').count(), 0);
      await p.locator('#hero').tap();
      await p.waitForSelector('#model-dialog[open] #hero');
      await p.goBack();
      await p.waitForSelector('#model-dialog[open]', { state: 'detached' });
      await p.goForward();
      await p.waitForSelector('#model-dialog[open] #hero');
      await p.locator('.model-close').tap();
      await p.waitForSelector('#model-dialog[open]', { state: 'detached' });
      await drag(185, 575, 0, -210);
      await p.waitForFunction(() => document.querySelector('#scroller').scrollTop > 85);
      await go('assembly');
      await p.waitForSelector('#viewer.live');
      const b = await p.locator('#viewer').boundingBox();
      const top = () => p.locator('#scroller').evaluate((el) => el.scrollTop),
        before = await top();
      await input('#spread', 450);
      await p.waitForTimeout(200);
      const phonePose = () => p.locator('#viewer canvas').evaluate((c) => c.toDataURL().slice(-1600));
      const inline = await phonePose();
      await drag(140, b.y + 135, 95, 0);
      await p.waitForTimeout(150);
      assert.equal(await phonePose(), inline, 'ordinary swipes do not orbit');
      await p.locator('#viewer').tap();
      await p.waitForSelector('#model-dialog[open] #viewer');
      await p.goBack();
      await p.waitForSelector('#model-dialog[open]', { state: 'detached' });
      assert.equal(await top(), before);
      await p.locator('.viewport .expand').tap();
      await p.waitForSelector('#model-dialog[open] #viewer');
      await p.waitForTimeout(400);
      await drag(170, 360, 0, 100);
      await p.waitForTimeout(70);
      const touchLaunch = await phonePose();
      await p.waitForTimeout(175);
      assert.notEqual(await phonePose(), touchLaunch, 'touch inertia');
      assert.equal(await top(), before);
      await p.locator('.model-close').tap();
      await p.waitForSelector('#model-dialog[open]', { state: 'detached' });
      assert.equal(await top(), before);
      assert.equal(await p.locator('#spread').inputValue(), '450');
      await drag(168, b.y + 160, 0, -120);
      await p.waitForTimeout(350);
      assert.ok((await top()) > before + 35);
      console.log('Touch orbit and vertical page scroll passed');
    }
    if (width === 1440) {
      await p.waitForSelector('#hero.live');
      const pose = () => p.locator('#hero canvas').evaluate((c) => c.toDataURL().slice(-4096));
      const start = await pose();
      await p.waitForTimeout(560);
      assert.notEqual(await pose(), start);
      await p.locator('#float').click();
      await p.waitForTimeout(250);
      const paused = await pose();
      await p.waitForTimeout(400);
      assert.equal(await pose(), paused);
      await p.locator('#float').click();
      const h = await p.locator('#hero').boundingBox();
      await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
      await p.mouse.down();
      await p.mouse.move(h.x + 0.7 * h.width, h.y + 0.55 * h.height, { steps: 6 });
      await p.mouse.up();
      await p.waitForTimeout(65);
      const dial = () =>
        p.locator('#hero').evaluate((hero) => {
          const ticks = hero.querySelector('#dial-scale');
          const paths = [...ticks.querySelectorAll('path')].map((path) => path.getAttribute('d'));
          return {
            fixed: !ticks.hasAttribute('transform'),
            anchors: paths.flatMap((path) => path.match(/M[^l]+/g)),
            paths,
            arc: hero.querySelector('#dial-arc').getAttribute('transform'),
          };
        });
      const releasedDial = await dial();
      const release = await pose();
      await p.waitForTimeout(230);
      assert.notEqual(await pose(), release, 'the camera should coast after a flick');
      const movingDial = await dial();
      assert.ok(movingDial.fixed && releasedDial.fixed);
      assert.equal(movingDial.anchors.length, 120);
      assert.deepEqual(movingDial.anchors, releasedDial.anchors, 'tick origins remain fixed');
      assert.notDeepEqual(movingDial.paths, releasedDial.paths, 'tick lengths follow inertia');
      assert.notEqual(movingDial.arc, releasedDial.arc, 'orange arc follows inertia');
      // Coast duration varies with release velocity. Detect the hold in the
      // rendered pose before comparing pixels instead of assuming a fixed time.
      const held = await p.locator('#hero').evaluate(async (hero) => {
        const scale = hero.querySelector('#dial-scale path');
        const start = performance.now();
        let prior, since;
        while (performance.now() - start < 2600 && !hero.classList.contains('resting')) {
          const value = scale.getAttribute('d');
          if (prior !== value) {
            prior = value;
            since = performance.now();
          } else if (performance.now() - since > 165) return true;
          await new Promise(requestAnimationFrame);
        }
        return false;
      });
      assert.ok(held, 'inertia should reach the inspection hold');
      const inspection = await pose();
      await p.waitForTimeout(90);
      assert.equal(await pose(), inspection, 'inertia should settle before auto-return');
      const handoff = await p.locator('#hero').evaluate(async (hero) => {
        const arc = hero.querySelector('#dial-arc');
        const finger = hero.querySelector('.leaders circle:last-of-type');
        const frames = [];
        const observer = new MutationObserver(() => {
          if (!hero.classList.contains('resting')) return;
          frames.push({
            angle: parseFloat(arc.getAttribute('transform').slice(7)),
            point: [finger.getAttribute('cx'), finger.getAttribute('cy')],
          });
        });
        observer.observe(arc, { attributes: true, attributeFilter: ['transform'] });
        const deadline = performance.now() + 4000;
        while (frames.length < 3 && performance.now() < deadline) await new Promise(requestAnimationFrame);
        observer.disconnect();
        return frames;
      });
      assert.ok(handoff.length >= 3, 'drag returns to the live orbit');
      assert.ok(handoff[1].angle > handoff[0].angle, 'dial continues on the first frame after return');
      assert.notDeepEqual(handoff[1].point, handoff[0].point, 'no repeated home pose after return');
      assert.notEqual(await pose(), inspection);
      await p.locator('#hero').press('ArrowLeft');
      await p.waitForSelector('#hero.live');
      await p.locator('#home').click();
      await p.waitForSelector('#hero.resting');
      await p.locator('.rail a[href="#assembly"]').click();
      await p.waitForSelector('#viewer.live');
      await p.waitForFunction(() => +document.querySelector('#spread').value > 45);
      await p.locator('#cycle').click();
      const frozen = await p.locator('#spread').inputValue();
      await p.waitForTimeout(250);
      assert.equal(await p.locator('#spread').inputValue(), frozen);
      await p.locator('#restore').click();
      await p.waitForFunction(() => document.querySelector('#spread').value === '0');
      await p.waitForTimeout(250);
      const box = await p.locator('#viewer').boundingBox();
      const canvas = () => p.locator('#viewer canvas').evaluate((c) => c.toDataURL().slice(-2048));
      const initial = await canvas();
      await p.mouse.move(box.x + 300, box.y + 180);
      await p.mouse.down();
      await p.mouse.move(box.x + 475, box.y + 222, { steps: 8 });
      await p.mouse.up();
      await p.waitForTimeout(75);
      const launch = await canvas();
      await p.waitForTimeout(165);
      assert.notEqual(await canvas(), launch, 'assembly should coast after a flick');
      await p.mouse.down();
      await p.waitForTimeout(100);
      const braked = await canvas();
      await p.waitForTimeout(200);
      assert.equal(await canvas(), braked);
      await p.mouse.up();
      assert.equal(await p.locator('#clear').isVisible(), false, 'braking is not a part selection');
      assert.equal(await p.locator('#model-dialog[open]').count(), 0, 'braking stays inline');
      await p.locator('#plus').click();
      await p.waitForTimeout(300);
      assert.notEqual(await canvas(), initial);
      await p.locator('#reset').click();
      await p.waitForTimeout(400);
      assert.equal(await canvas(), initial);
      await p.mouse.move(box.x + 330, box.y + 250);
      const before = await p.locator('#scroller').evaluate((e) => e.scrollTop);
      await p.mouse.wheel(0, 250);
      await p.waitForTimeout(300);
      assert.ok((await p.locator('#scroller').evaluate((e) => e.scrollTop)) > before + 100);
      await go('assembly');
      const slider = await p.locator('#spread').boundingBox();
      await p.mouse.move(slider.x + 9, slider.y + 12);
      await p.mouse.down();
      for (const f of [0.88, 0.18, 0.64])
        await p.mouse.move(slider.x + slider.width * f, slider.y + 12, { steps: 5 });
      await p.mouse.up();
      await p.waitForTimeout(400);
      assert.ok(Math.abs((await p.locator('#spread').evaluate((e) => e.valueAsNumber)) - 640) < 15);
      await shot(p, 'Slider');
      for (const i of [1, 0, 1, 0, 1]) await p.locator('.tabs button').nth(i).click();
      await p.waitForFunction(() => document.querySelector('#spread').valueAsNumber === 1000);
      await p.waitForTimeout(1400);
      await go('process');
      const v = await p.locator('#tray').boundingBox();
      await p.waitForSelector('#tray.live');
      await p.mouse.move(v.x + v.width * 0.562, v.y + v.height * 0.576);
      await p.waitForSelector('#tray .lift');
      await p.waitForTimeout(350);
      const scales = await p
        .locator('#tray canvas')
        .evaluateAll((nodes) => nodes.map((node) => new DOMMatrix(getComputedStyle(node).transform).a));
      assert.equal(scales.length, 98);
      assert.ok(scales[42] > 1 && scales.every((scale, i) => i === 42 || scale < 1));
      await p.mouse.click(v.x + v.width * 0.562, v.y + v.height * 0.576);
      await p.mouse.move(v.x + v.width * 0.17, v.y + v.height * 0.24);
      assert.match(await p.locator('#tray-name').innerText(), /一级杠杆/);
      await p.waitForTimeout(300);
      const filters = await p
        .locator('#tray canvas')
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).filter));
      assert.ok(
        filters.every((filter, i) => filter.includes('blur(') === (i !== 42)),
        'only the confirmed part stays sharp',
      );
      await shot(p, 'Part');
      await p.locator('#flat-next').click();
      assert.doesNotMatch(await p.locator('#tray-name').innerText(), /R6-42/);
      await p.locator('#flat-clear').click();
      await go('assembly');
      assert.equal(await p.locator('#spread').inputValue(), '1000');
      await p.locator('#restore').click();
      await p.waitForFunction(() => document.querySelector('#spread').valueAsNumber === 0);
      await p.waitForTimeout(350);
      assert.equal(await canvas(), initial);
      const rect = await p.locator('#viewer').boundingBox();
      await p.mouse.click(rect.x + rect.width * 0.47, rect.y + rect.height * 0.42);
      await p.waitForSelector('#model-dialog[open] #viewer');
      await p.waitForTimeout(400);
      const full = await p.locator('#viewer').boundingBox();
      await p.mouse.click(full.x + full.width * 0.47, full.y + full.height * 0.42);
      await p.locator('.model-parts').click();
      await p.waitForSelector('#clear:visible');
      assert.match(await p.locator('.readout strong').innerText(), /R6-/);
      await p.locator('#clear').click();
      await p.locator('.model-close').click();
      await p.waitForSelector('#model-dialog[open]', { state: 'detached' });
      for (let i = 1; i <= 6; i++) {
        await p.locator('#viewer').press(String(i));
        assert.equal(
          await p
            .locator('.modules button')
            .nth(i - 1)
            .getAttribute('aria-pressed'),
          'true',
        );
        if (i === 1) {
          await p.waitForTimeout(350);
          await shot(p, 'Differential');
        }
      }
      await p.locator('#viewer').press('Escape');
      assert.ok(!(await p.locator('#clear').isVisible()));
      await go('grasp');
      await p.waitForSelector('#demo.live');
      await p.waitForSelector('#linkage.live');
      assert.equal(await p.evaluate(() => window.scrollY), 0);
      const a = await p.locator('#demo').boundingBox(),
        b = await p.locator('#linkage').boundingBox();
      assert.ok(a.x + a.width <= b.x + 1 && Math.abs(a.y - b.y) < 1);
      await p.waitForFunction(() => document.querySelector('#time').valueAsNumber > 35);
      await p.locator('#play').click();
      const v0 = await p.locator('#time').inputValue();
      await p.waitForTimeout(250);
      assert.equal(await p.locator('#time').inputValue(), v0);
      for (const [n, count] of [
        [330, 1],
        [600, 2],
        [700, 3],
        [1000, 0],
      ]) {
        await input('#time', n);
        await p.waitForFunction(
          (c) =>
            ['#demo', '#linkage', '.travel-strips'].every(
              (sel) => document.querySelectorAll(sel + ' .hit').length === c,
            ),
          count,
        );
      }
      await p.locator('#replay').click();
      await p.waitForFunction(() => document.querySelector('#time').valueAsNumber < 100);
      await go('iteration');
      await p.waitForTimeout(350);
      const hidden = await p.locator('#time').inputValue();
      await p.waitForTimeout(400);
      assert.equal(await p.locator('#time').inputValue(), hidden);
      await go('grasp');
      await p.waitForFunction((v) => document.querySelector('#time').value !== v, hidden);
      if (await p.locator('#architecture[data-closeups=true]').count()) {
        await go('architecture');
        await p.waitForSelector('#eng-differential figure.live');
        for (const count of [1, 2, 3, 0]) {
          await p.waitForFunction(
            (n) => document.querySelectorAll('#eng-differential .pins .hit').length === n,
            count,
          );
        }
        await go('detail-4');
        await p.waitForSelector('#detail-4 figure.live');
        const detail = p.locator('#detail-4 canvas');
        assert.equal(await detail.evaluate((c) => getComputedStyle(c).pointerEvents), 'none');
        const stage = p.locator('#detail-4 .phase span:visible');
        const firstStage = await stage.innerText();
        await p.waitForFunction(
          (first) =>
            [...document.querySelectorAll('#detail-4 .phase span')].some(
              (el) => !el.hidden && el.innerText !== first,
            ),
          firstStage,
        );
        await shot(p, 'Winder');
        await go('grasp');
        await p.waitForSelector('.mechanisms canvas', { state: 'detached' });
      }
      await go('iteration');
      await input('#r6-J1', -15);
      await input('#r6-J2', 0);
      assert.equal(await p.locator('#r6-total').innerText(), '0.000 mm');
      console.log(
        'Pick, zoom, restore, keyboard, rapid switches, pointer scrub, wheel, contacts, replay, pause, geometry passed',
      );
    }
    await p.goto(origin + '/cases/arm/engineering.html?lang=en#travel');
    await p.waitForURL('**/arm/index.html?lang=en#travel');
    await p.waitForFunction(
      () =>
        Math.abs(
          document.querySelector('#travel').getBoundingClientRect().top -
            document.querySelector('#scroller').getBoundingClientRect().top,
        ) < 4,
    );
    assert.equal(await p.locator('#assembly > .toolhead h2').innerText(), 'Assembly explorer');
    await p.goto(origin + '/cases/arm/engineering.html?lang=zh#tests');
    await p.waitForURL('**/arm/index.html?lang=zh#validation');
    console.log(width, 'bilingual page, legacy anchors and layout passed');
    await p.close();
  }
  const p = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  track(p);
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await p.goto(origin + '/cases/arm/index.html?lang=en#assembly');
  await p.waitForSelector('body.static');
  assert.equal(await p.locator('.sheet>div').count(), 3);
  await p.locator('#tray img').evaluate((e) => e.decode());
  for (const [i, name] of ['assembly', 'explode'].entries()) {
    await p.locator('.tabs button').nth(i).click();
    assert.ok((await p.locator('#viewer img').getAttribute('src')).endsWith(name + '.webp'));
  }
  await p.locator('.modules button').first().click();
  await p.locator('#viewer img').evaluate((e) => e.decode());
  assert.ok((await p.locator('#viewer img').getAttribute('src')).endsWith('lever.webp'));
  await p.close();
  console.log('Static fallback passed');
  if (!process.env.REVIEW_DIRECT_ONLY) {
    const h = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    });
    track(h);
    await h.goto(origin + '/?returnProject=arm&lang=zh');
    const link = h.locator('#detail-content .showcase-open[data-project=arm]');
    await link.waitFor();
    assert.equal(await h.locator('#detail-content .archive-direct:visible').count(), 0);
    await h.waitForTimeout(1700);
    await shot(h, 'Home');
    await link.click();
    await h.waitForSelector('.project-case[data-case-phase=open]');
    const frame = h.frames().find((f) => f !== h.mainFrame() && f.url().includes('/cases/arm/'));
    assert.ok(frame);
    await language(h, 'en');
    await frame.waitForFunction(() => document.documentElement.lang === 'en');
    await frame.locator('#hero').press('Enter');
    await frame.waitForSelector('#model-dialog[open] #hero');
    await h.goBack();
    await frame.waitForSelector('#model-dialog[open]', { state: 'detached' });
    assert.equal(await h.locator('.project-case[open]').count(), 1);
    await h.goForward();
    await frame.waitForSelector('#model-dialog[open] #hero');
    await h.keyboard.press('Escape');
    await frame.waitForSelector('#model-dialog[open]', { state: 'detached' });
    await frame.locator('.rail a[href="#assembly"]').click();
    await frame.waitForSelector('#viewer.live');
    await frame.locator('#viewer').click();
    await frame.waitForSelector('#model-dialog[open] #viewer');
    await h.goBack();
    await frame.waitForSelector('#model-dialog[open]', { state: 'detached' });
    assert.equal(await h.locator('.project-case[open]').count(), 1);
    await h.evaluate(() => history.back());
    await frame.waitForFunction(() => !location.hash && document.querySelector('#scroller').scrollTop === 0);
    await h.locator('.project-case-close').click();
    await link.waitFor();
    console.log('Single entry, iframe, language, return passed');
  }
  assert.deepEqual(errors, []);
  console.log('No console or network errors');
} finally {
  await browser.close();
}
