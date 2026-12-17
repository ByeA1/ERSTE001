import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('../.audit/model-logo/tools/node_modules/playwright');
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4173';
const out = process.env.REVIEW_OUT;
if (out) await mkdir(out, {recursive:true});
const browser = await chromium.launch({channel:process.env.REVIEW_CHANNEL || 'msedge'});
async function validate(surface, lang) {
  await surface.waitForFunction(lang => document.documentElement.lang.startsWith(lang), lang);
  const result = await surface.evaluate(lang => {
    const mismatch = Array.from(document.querySelectorAll('main [data-zh][data-en],footer [data-zh]'))
      .filter(n => n.textContent !== n.dataset[lang]).map(n => n.textContent);
    const scroller = document.querySelector('#scroller');
    const errors = [...document.querySelectorAll('main a[href^="#"], footer a[href^="#"]')]
      .filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.href);
    return [mismatch,errors,scroller.scrollWidth-scroller.clientWidth];
  },lang);
  assert.deepEqual(result,[[],[],0]);
}
async function language(page, lang) {
  const ctl = page.locator('.site-nav-language [data-terminal-language=' + lang + ']');
  if (!await ctl.isVisible()) await page.locator('.site-nav-toggle').click();
  await ctl.click();
  if (await page.locator('.site-nav-menu').isVisible()) await page.locator('.site-nav-toggle').click();
}
try {
  for (const [width,height] of [[1440,900],[390,844],[320,568],[768,1024]]) {
    const p = await browser.newPage({viewport:{width,height}, isMobile:width<800, hasTouch:width<800,
      serviceWorkers:'block', reducedMotion:width===320?'reduce':'no-preference'});
    p.setDefaultTimeout(25000);
    const errors = [];
    p.on('pageerror', e=>errors.push(e.message));
    p.on('response', r=>{if(r.status()>=400) errors.push([r.url(),r.status()]);});
    const open = id => p.locator('.sequence a[href="#' + id + '"]').click();
    const shot = async id => {
      if (!out) return;
      await p.waitForTimeout(850);
      await p.screenshot({path:out+'/'+width+'-'+id+'.jpg',quality:93});
    };
    await p.goto(origin+'/cases/arm/?lang=zh');
    await p.waitForSelector('body[data-project-ready=ready] #model canvas',{state:'attached'});
    await validate(p,'zh');
    await shot('zh');
    assert.equal(await p.locator('#hero').getAttribute('src'),'r6-assembly.webp');
    assert.equal(await p.locator('[data-color],.finish').count(),0);
    await p.locator('#hero').evaluate(el=>el.decode());
    await language(p,'en');
    await validate(p,'en');
    await shot('en');
    await p.locator('[data-inspect=inside]').click();
    await p.locator('#part-inside').waitFor({state:'visible'});
    assert.equal(await p.locator('[data-part=inside]').getAttribute('aria-expanded'),'true');
    for (const name of ['truss','inside','motor','face']) {
      await p.locator('[data-part='+name+']').click();
      await p.locator('#part-'+name).evaluate(img=>img.decode());
      assert.equal(await p.locator('.study img:visible').count(),1);
    }
    await open('motion');
    await p.locator('#play').click();
    await p.waitForFunction(()=>document.querySelector('.transport input').valueAsNumber>10);
    await p.locator('#play').click();
    for (const i of [1,2,3]) {
      await p.locator('[data-pose="'+i+'"]').click();
      await p.waitForFunction(i=>document.querySelectorAll('.channels .hit').length===i,i);
    }
    assert.equal(await p.locator('#travel').textContent(),'6.13 mm');
    assert.deepEqual(await p.locator('.channels output').allTextContents(),['3.89 mm','6.50 mm','8.09 mm']);
    for (const i of [1,2,0]) await p.locator('.modes button').nth(i).click();
    await shot('motion');
    await p.locator('#reset').click();
    await p.waitForFunction(()=>document.querySelector('#travel').textContent==='0.00 mm');
    await open('process');
    await p.locator('[data-view=front]').click();
    await p.locator('.forms img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
    assert.equal(await p.locator('.forms img[src$="front.webp"]').count(),3);
    await p.locator('[data-view=main]').click();
    await open('validation');
    assert.equal(await p.locator('.road li').count(),4);
    await p.locator('#validation a').click();
    await p.waitForURL('**/engineering.html?lang=en#issues');
    await validate(p,'en');
    for (const [phase,count] of [[0,4],[1,7],[2,1],[-1,12]]) {
      await p.locator('[data-filter="'+phase+'"]').click();
      assert.equal(await p.locator('details:visible').count(), count);
    }
    await p.locator('details summary').last().click();
    await language(p,'zh');
    await validate(p,'zh');
    await open('scope');
    await shot('scope');
    await open('limits');
    for (const a of ['0','13.02','16']) {
      await p.locator('[data-angle="'+a+'"]').click();
      assert.equal(await p.locator('.section-view p:visible').count(),1);
    }
    await shot('limits');
    await open('travel');
    const total = p.locator('#r6-total'), margin = p.locator('#r6-margin');
    assert.equal(await total.innerText(),'11.316 mm');
    assert.equal(await margin.innerText(),'0.684 mm');
    await shot('r6-travel');
    await p.locator('#r6-J1').press('Home');
    assert.equal(await total.innerText(),'5.927 mm');
    await p.locator('#r6-J2').press('Home');
    assert.equal(await total.innerText(),'0.000 mm');
    assert.equal(await margin.innerText(),'12.000 mm');
    await p.locator('#r6-J1').press('End');
    assert.equal(await total.innerText(),'5.389 mm');
    await p.locator('#r6-J2').press('End');
    await p.locator('#sample').focus();
    await p.keyboard.press('Home');
    assert.deepEqual(await p.locator('.legend output').allTextContents(),['0.00','0.00','0.00']);
    await p.keyboard.press('End');
    assert.deepEqual(await p.locator('.legend output').allTextContents(),['3.07','5.27','6.51']);
    await p.reload();
    await p.locator('.site-nav-case-action').click();
    await p.waitForURL('**/arm/index.html?lang=zh');
    await validate(p,'zh');
    if (width===1440 || width===390) {
      await p.goto(origin+'/?returnProject=arm&lang=zh');
      const link = p.locator('#detail-content .archive-direct[data-project=arm]');
      await link.click();
      await p.waitForSelector('.project-case[data-case-phase=open] .site-nav-case-action');
      const frame = p.mainFrame().childFrames().find(f=>f.url().includes('/arm/engineering.html'));
      assert.ok(frame);
      await language(p,'en');
      await validate(frame,'en');
      await frame.locator('#travel a').click();
      await frame.waitForURL('**/arm/index.html?lang=en#motion');
      await frame.waitForSelector('#model canvas');
      await frame.waitForFunction(()=>document.querySelector('.sequence [aria-current]')?.hash==='#motion');
      await validate(frame,'en');
      await frame.locator('.intro .primary').click();
      await frame.waitForURL('**/arm/engineering.html?lang=en');
      await p.locator('.site-nav-case-action').click();
      await frame.waitForURL('**/arm/index.html?lang=en');
      await p.locator('.project-case-close').click();
      await link.waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log(width,'A.R.M. bilingual routes, CAD, motion, review and register passed');
    await p.close();
  }
  const fallback = await browser.newPage({serviceWorkers:'block'});
  await fallback.route('**/arm.bin',route=>route.abort());
  await fallback.goto(origin+'/cases/arm/index.html?lang=en');
  await fallback.waitForSelector('body[data-project-ready=ready] #model img:visible');
  await validate(fallback,'en');
  assert.equal(await fallback.locator('#play').isVisible(),false);
  console.log('Model unavailable: static fallback passed');
} finally { await browser.close(); }
