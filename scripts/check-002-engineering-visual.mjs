import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chapters } from '../content/erste002-engineering-visual.mjs';
import { mediaSpecs } from '../content/erste002-engineering-media-spec.mjs';
import { stages } from '../content/erste002-engineering-history.mjs';

const { chromium } = createRequire(import.meta.url)('../.audit/model-logo/tools/node_modules/playwright');
const url = (process.env.ERSTE_ORIGIN || 'http://127.0.0.1:5210') + '/cases/erste002/engineering.html';
const out = process.env.ERSTE_EVIDENCE || '.audit/erste002-engineering-visual';
await mkdir(out, { recursive: true });
const specs = Object.values(mediaSpecs);
const versions = stages.map(stage=>stage.version);
const doc = await readFile('docs/ERSTE002-engineering-final-media-spec.md','utf8');
const ids = [...doc.matchAll(/\[(IMG-[A-Z0-9-]+)\]\([^\n]+engineering\.html#\1\)/g)].map(match=>match[1]);
const archivedIds = [...doc.matchAll(/^\| `(IMG-[A-Z0-9-]+)` \|/gm)].map(match=>match[1]);
assert.deepEqual([...ids,...archivedIds].sort(),specs.map(spec=>spec.id).sort());
const trace = await readFile('docs/ERSTE002-engineering-traceability.md','utf8');
const traceIds = [...trace.matchAll(/\bIMG-[A-Z0-9-]+/g)].map(match=>match[0]);
assert.ok(traceIds.every(id=>ids.includes(id) || archivedIds.includes(id)));

const audit = JSON.parse(await readFile('docs/erste002-engineering-visual-evidence/route-stl-audit.json','utf8'));
assert.deepEqual(audit.packages.map(record=>record.version),versions);
assert.equal(audit.packages.flatMap(record=>record.members).length,9);
const stl = audit.packages.flatMap(record=>record.images);
assert.equal(stl.length,18);
for (const record of stl) {
  const bytes = await readFile(join('public/cases/erste002/assets/engineering',record.file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256,record.file);
}
const detailAudit = JSON.parse(await readFile('docs/erste002-engineering-visual-evidence/v2-v3-detail-audit.json','utf8'));
const sideAudit = JSON.parse(await readFile('docs/erste002-engineering-visual-evidence/button-v4-v5-side-audit.json','utf8'));
const [front, rear, beforeBridge, afterBridge] = detailAudit.figures;
assert.deepEqual([front.width, front.height], [rear.width, rear.height]);
assert.deepEqual(beforeBridge.crop, afterBridge.crop);
assert.equal(sideAudit.sameProjectionAndScale,true);
assert.deepEqual(sideAudit.figures.map(row=>row.verticalSectionIntercepts),[[.88,.85,1],[1.1,1.06,1]]);
for (const record of [...detailAudit.figures, ...sideAudit.figures]) {
  const bytes = await readFile(join('public/cases/erste002/assets/engineering',record.file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256,record.file);
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const report = { preview: url, browser: browser.version(), checks: [], screenshots: [], errors: [] };
const targets = [...chapters.map(([id])=>id), 'eng-case-button'];
const centerTarget = async (page, id) => page.waitForFunction(id=>{
  const scroller = document.getElementById('scroller');
  const target = document.getElementById(id);
  const viewport = scroller.getBoundingClientRect();
  const y = (target.matches('figcaption') ? target.closest('figure') : target).getBoundingClientRect().top;
  const atEnd = scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1;
  return y >= viewport.top - 1 && y < (atEnd ? viewport.bottom : viewport.top + viewport.height / 2);
},id);

async function visit(page, lang, id) {
  const response = await page.goto(`${url}?lang=${lang}#${id}`);
  assert.ok(!response || response.ok());
  await page.waitForFunction(language=>document.documentElement.lang.startsWith(language) && document.body.dataset.archiveSection,lang);
  await centerTarget(page,id);
}

async function capture(page, label) {
  await page.evaluate(async ()=>{
    const scroller = document.getElementById('scroller').getBoundingClientRect();
    const visible = [...document.querySelectorAll('main img')].filter(image=>{
      const box = image.getBoundingClientRect();
      return box.bottom > scroller.top && box.top < scroller.bottom;
    });
    await Promise.all(visible.map(image=>image.decode()));
  });
  await page.screenshot({path:join(out,label),type:'jpeg',quality:89});
  report.screenshots.push(label);
}

async function openPage(viewport, mobile = false) {
  const page = await browser.newPage({ viewport, reducedMotion:'reduce', serviceWorkers:'block', isMobile:mobile, hasTouch:mobile });
  page.on('pageerror', error=>report.errors.push(error.message));
  page.on('requestfailed', request=>{
    if (!request.failure()?.errorText.includes('ERR_ABORTED')) report.errors.push(request.url());
  });
  return page;
}

try {
  for (const [width,height,lang] of [[1920,1080,'zh'],[1440,900,'en']]) {
    const page = await openPage({width,height});
    const productRuntime = [];
    page.on('request', request=>{
      if (/\.glb\b|three\.module|story-(app|engine)/i.test(request.url())) productRuntime.push(request.url());
    });
    for (const id of targets) {
      await visit(page,lang,id);
      assert.ok(await page.locator('#scroller').evaluate(el=>el.scrollWidth <= el.clientWidth + 1 && window.scrollY === 0));
      await capture(page,`${width}-${lang}-${id.slice(4)}.jpg`);
    }
    assert.deepEqual(await page.locator('.version-card h3 b').allTextContents(),versions);
    assert.deepEqual(await page.locator('[data-section-link] > span:first-child').allTextContents(),chapters.map(chapter=>chapter[1]));
    assert.equal(await page.locator('main details, main nav').count(),0);
    assert.equal(await page.locator('main table').count(),1);
    assert.equal(await page.locator('#eng-v5-stiffness tbody tr').count(),3);
    assert.match(await page.locator('#eng-v5-stiffness').innerText(),/34%–88%/);
    assert.equal(await page.locator('figure[data-media-kind="stl"]').count(),14);
    assert.deepEqual(await page.locator('#eng-case-button figure img').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('src').split('/').at(-1))),sideAudit.figures.map(figure=>figure.file));
    assert.equal(await page.locator('main > section:last-child').getAttribute('id'),'eng-v5-current');
    for (const [section, rows, expectedPins] of [['eng-evolution', [front,rear], 4], ['eng-support', [beforeBridge,afterBridge], 4]]) {
      const plates = page.locator('#'+section+' .marked-plate');
      assert.equal(await plates.count(),2);
      assert.equal(await plates.locator('.mark-pin').count(),expectedPins);
      const images = await plates.locator('img').evaluateAll(nodes=>nodes.map(node=>({
        file:node.getAttribute('src').split('/').at(-1), w:node.clientWidth, h:node.clientHeight
      })));
      assert.deepEqual(images.map(image=>image.file),rows.map(row=>row.file));
      assert.ok(Math.abs(images[0].w-images[1].w)<=1 && Math.abs(images[0].h-images[1].h)<=1,section);
    }
    assert.deepEqual(await page.locator('figure[data-media-id] figcaption').evaluateAll(nodes=>nodes.map(node=>node.id)),ids);
    assert.doesNotMatch(await page.locator('main').innerText(),/孔位不准|侧键小板|微动配合|电池|misaligned|side-button|switch fit|battery/i);
    assert.match(await page.locator('#eng-current').innerText(),lang === 'zh' ? /倾向传统上下壳/ : /favours a conventional upper and lower shell/);
    assert.match(await page.locator('#eng-overview').innerText(),lang === 'zh' ? /原创模具/ : /original shell design/);
    const currentBuild = await page.locator('#eng-v5-current').innerText();
    assert.match(currentBuild,/35\.99 g/);
    assert.match(currentBuild,lang === 'zh' ? /与 V4 手压对比/ : /hand-press comparison with V4/);
    assert.match(await page.locator('#eng-case-button').innerText(),lang === 'zh' ? /按键盖未做折边/ : /button cover has no added flange/);
    assert.equal(await page.locator('#eng-case-stiffness .mark-pin').count(),4);
    const overviewCrops = await page.locator('.version-card .overview-focus').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('viewBox')));
    assert.equal(overviewCrops.length,5);
    assert.equal(new Set(overviewCrops).size,1,'all five STL images use one common crop');
    for (const gallery of ['.version-card figure','#eng-case-button figure','#eng-case-stiffness figure']) {
      const boxes = await page.locator(gallery+' img').evaluateAll(images=>images.map(image=>image.getBoundingClientRect().toJSON()));
      assert.ok(boxes.length > 1 && boxes.every(box=>box.y === boxes[0].y && Math.abs(box.width - boxes[0].width) < 1),gallery);
    }
    for (const id of ids) {
      const figure = page.locator(`figure[data-media-id="${id}"]`);
      await figure.scrollIntoViewIfNeeded();
      await figure.locator('img').evaluate(image=>image.decode());
    }
    assert.deepEqual(productRuntime,[]);
    report.checks.push(`${width} × ${height} ${lang}: all ${ids.length} figures decoded, five revisions and matched rows verified. No overflow, empty frames or product runtime.`);
    await page.close();
  }

  const page = await openPage({width:1440,height:900});
  await visit(page,'zh','eng-support');
  const spanOpener = page.locator('#media-v3-span button');
  await spanOpener.click();
  assert.equal(await page.locator('.media-dialog').getAttribute('data-media-slot'),'v3-span');
  await page.locator('.media-dialog img').evaluate(image=>image.decode());
  await page.keyboard.press('Escape');
  assert.ok(await spanOpener.evaluate(button=>document.activeElement === button));
  for (const id of ids) await visit(page,'zh',id);
  for (const [oldId,target] of [['eng-form','eng-comparison'],['eng-built-button','eng-case-button'],
    ['eng-case-battery','eng-decisions'],['IMG-V2-UP','IMG-V2-IN'],['IMG-H12','IMG-V5-IN']]) {
    await page.goto(`${url}?lang=zh#${oldId}`);
    await centerTarget(page,target);
  }
  await visit(page,'zh','eng-overview');
  await page.locator('[data-chapter-next]').click();
  await centerTarget(page,'eng-comparison');
  const opener = page.locator('#media-v1-inside button');
  await opener.click();
  assert.equal(await page.locator('.media-dialog').getAttribute('data-media-slot'),'v1-inside');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.media-dialog').getAttribute('data-media-slot'),'v2-inside');
  await page.keyboard.press('Escape');
  assert.ok(await opener.evaluate(button=>document.activeElement === button));
  await page.locator('[data-section-link][href="#eng-support"]').click();
  await page.waitForFunction(()=>document.body.dataset.archiveSection === 'eng-support');
  await page.goBack();
  await centerTarget(page,'eng-comparison');
  await page.goForward();
  await centerTarget(page,'eng-support');
  await page.locator('.site-nav-language [data-terminal-language=en]').click();
  await page.waitForFunction(()=>document.documentElement.lang === 'en');
  await page.reload();
  await centerTarget(page,'eng-support');
  await page.close();
  report.checks.push(`${ids.length} public figure links, five legacy links, next chapter, rail, zoom, focus, browser history and language switch passed.`);

  const phone = await openPage({width:390,height:844},true);
  for (const lang of ['zh','en']) {
    for (const id of ['eng-comparison','eng-evolution','eng-support','eng-case-stiffness','eng-case-button','eng-v5-current']) {
      await visit(phone,lang,id);
      assert.ok(await phone.locator('#'+id).evaluate(section=>{
        const width=document.documentElement.clientWidth;
        return [...section.querySelectorAll('img, .chapter-lead, .plate-legend, .thickness-notes, table, th, td')].every(node=>{
          const {left,right}=node.closest('.image-open')?.getBoundingClientRect() ?? node.getBoundingClientRect();
          return left>=-1 && right<=width+1 && node.scrollWidth<=node.clientWidth+1;
        });
      }),lang+' '+id);
    }
    await capture(phone,`390-${lang}-v5-current.jpg`);
  }
  assert.equal(await phone.locator('.version-card').count(),5);
  await phone.close();
  report.checks.push('390 px Chinese and English: all core images and captions fit.');
  assert.deepEqual(report.errors,[]);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  report.failure = error.stack;
  throw error;
} finally {
  await writeFile(join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(report,null,2));
