import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const require = createRequire(import.meta.url);
let chromium;
try { ({chromium}=require('playwright')); }
catch { ({chromium}=require('../.audit/model-logo/tools/node_modules/playwright')); }
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4173';
const out = process.env.REVIEW_OUT;
if (out) await mkdir(out, {recursive:true});
const browser = await chromium.launch({...(process.env.REVIEW_BROWSER ? {executablePath:process.env.REVIEW_BROWSER} : {channel:process.env.REVIEW_CHANNEL || 'msedge'}),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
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
    p.setDefaultTimeout(45000);
    const errors = [];
    p.on('pageerror', e=>errors.push(e.message));
    p.on('response', r=>{if(r.status()>=400) errors.push([r.url(),r.status()]);});
    const open = id => p.locator('.sequence a[href="#' + id + '"]').click();
    const shot = async id => {
      if (!out) return;
      await p.waitForTimeout(850);
      await p.screenshot({path:out+'/'+width+'-'+id+'.jpg',quality:93});
    };
    const requests = [];
    p.on('request',r=>requests.push(r.url()));
    await p.goto(origin+'/cases/arm/?lang=zh');
    await p.waitForSelector('body[data-project-ready=ready] #model[data-state]',{state:'attached'});
    await validate(p,'zh');
    assert.equal(await p.locator('main button,main input').count(),0);
    if (width===320) {
      assert.equal(await p.locator('article section:visible').count(),6);
      assert.ok(!requests.some(url=>/r6-(bodies|mobile).bin/.test(url)));
    } else {
      assert.equal(await p.locator('#model').getAttribute('data-bodies'),'98');
      const seek=async x=>{
        await p.evaluate(x=>{
          const sc=document.querySelector('#scroller');
          sc.scrollTop=(document.querySelector('main').offsetHeight-document.querySelector('.screen').offsetHeight)*x/100;
        },x);
        await p.waitForFunction(x=>Math.abs(+document.querySelector('#model').dataset.pose-x)<.025,x);
      };
      await shot('zh');
      await p.mouse.move(width/2,height/2);
      await p.mouse.wheel(0,345);
      await p.waitForFunction(()=>+document.querySelector('#model').dataset.pose>1);
      // Compare the same four rendered frames in both directions.
      const refs=new Map();
      for(const x of [20,50,74,93,100,93,74,50,20]){
        await seek(x);
        await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
        const canvas=p.locator('#model canvas');
        let image=await canvas.screenshot();
        // Wait for compositing to catch up with the submitted WebGL frame.
        for(let k=0;k<4;k++){
          const next=await canvas.screenshot();
          if(image.equals(next))break;
          image=next;
        }
        if(refs.has(x))assert.ok(image.equals(refs.get(x)),'reverse frame '+width+' / '+x);
        else refs.set(x,image);
      }
      await seek(74);
      await shot('explode');
      for(const x of [27,62,67,85,96])await seek(x);
      await language(p,'en');
      await validate(p,'en');
      await shot('en');
    }
    requests.length=0;
    await p.locator('header .archive').click();
    await p.waitForURL('**/engineering.html?lang=*');
    if (width===320)await language(p,'en');
    await open('eng-differential');
    await p.reload();
    await p.waitForSelector('.sequence [href="#eng-differential"][aria-current]',{state:'attached'});
    await open('tests');
    assert.ok(!requests.some(url=>/r6-bodies|r6-mobile|r6-scene|rolling.js|motion.json|assembly-steps|\.glb/.test(url)));
    await open('issues');
    await validate(p,'en');
    for (const [phase,count] of [[0,4],[1,7],[2,1],[-1,12]]) {
      await p.locator('[data-filter="'+phase+'"]').click();
      assert.equal(await p.locator('.register details:visible').count(), count);
    }
    await p.locator('.register details summary').last().click();
    assert.equal(await p.locator('.history canvas').count(),0);
    await p.locator('.history summary').click();
    await p.waitForSelector('.history #model canvas');
    await p.locator('[data-pose="3"]').click();
    await p.waitForFunction(()=>document.querySelectorAll('.channels .hit').length===3);
    assert.equal(await p.locator('#prior-travel').textContent(),'6.13 mm');
    assert.deepEqual(await p.locator('.channels output').allTextContents(),['3.89 mm','6.50 mm','8.09 mm']);
    await p.locator('.history summary').click();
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
    if (!process.env.REVIEW_DIRECT_ONLY && (width===1440 || width===390)) {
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
      await frame.waitForFunction(()=>Math.abs(+document.querySelector('#model').dataset.pose-74)<.02);
      await validate(frame,'en');
      await frame.locator('header .archive').click();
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
  await fallback.route('**/r6-*.bin*',route=>route.abort());
  await fallback.goto(origin+'/cases/arm/index.html?lang=en');
  await fallback.waitForSelector('body[data-project-ready=ready] article section img:visible');
  await validate(fallback,'en');
  assert.equal(await fallback.locator('#play').isVisible(),false);
  console.log('Model unavailable: static fallback passed');
} finally { await browser.close(); }
