import { readFile, writeFile } from 'node:fs/promises';
import { chapters, media } from '../content/erste002-engineering-visual.mjs';
import { stages } from '../content/erste002-engineering-history.mjs';
import { furtherEvidence, mediaSpecs, meshViews } from '../content/erste002-engineering-media-spec.mjs';
import { annotatedChapters, markedPlates, overviewCrop, overviewMarks } from '../content/erste002-engineering-annotations.mjs';

const repo = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('public/cases/erste002/engineering-assets.json', repo), 'utf8'));
const meshAudit = JSON.parse(await readFile(new URL('docs/erste002-engineering-visual-evidence/route-stl-audit.json', repo), 'utf8'));
const detailAudit = JSON.parse(await readFile(new URL('docs/erste002-engineering-visual-evidence/v2-v3-detail-audit.json', repo), 'utf8'));
const sideAudit = JSON.parse(await readFile(new URL('docs/erste002-engineering-visual-evidence/button-v4-v5-side-audit.json', repo), 'utf8'));
const assetRoot = './assets/engineering/';
const usedSlots = [];
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const t = (zh, en, tag = 'span', attrs = '') => `<${tag}${attrs ? ' '+attrs : ''} data-zh="${escape(zh)}" data-en="${escape(en)}">${escape(zh)}</${tag}>`;
const localized = (pair, tag) => t(...pair, tag);
const aria = (zh, en) => `aria-label="${escape(zh)}" data-aria-zh="${escape(zh)}" data-aria-en="${escape(en)}"`;

function fileFor(slot) {
  const spec = mediaSpecs[slot];
  if (!spec) throw new Error(`Unmapped figure: ${slot}`);
  if (spec.version) {
    const source = meshAudit.packages.find(record=>record.version === spec.version);
    const image = markedPlates[slot]?.view
      ? detailAudit.figures.find(record=>record.view === markedPlates[slot].view && record.version === spec.version)
      : (spec.view === 'button-side' ? sideAudit.figures : source?.images)?.find(record=>record.view === spec.view && record.version === spec.version);
    if (!image) throw new Error(`Missing audited mesh view: ${slot}`);
    return { ...image, provenance: `${source.source} · ${image.members.join(', ')}` };
  }
  const source = manifest.photos.find(record=>record.id === media[slot]?.source);
  if (!source) throw new Error(`Missing archived photo: ${slot}`);
  return { ...source.variants.at(-1), small: source.variants[0], provenance: source.source };
}

const pageUrl = 'http://127.0.0.1:5210/cases/erste002/engineering.html';

function figure(slot, visual, title, kind, options = {}) {
  const spec = mediaSpecs[slot];
  if (!spec) throw new Error(`Missing media spec: ${slot}`);
  usedSlots.push(slot);
  return `<figure class="archive-media ${options.className || ''}" id="media-${slot}" data-media-slot="${slot}" data-media-id="${spec.id}" data-media-kind="${kind}">
    ${visual}<figcaption id="${spec.id}"${options.captionHidden ? ' class="visually-hidden"' : ''}>${localized(title)}</figcaption>
  </figure>`;
}

function picture(slot, options = {}) {
  const spec = mediaSpecs[slot];
  const source = media[slot] || {};
  const asset = fileFor(slot);
  const kind = spec.version ? 'stl' : 'photo';
  const title = options.overview?.caption || source.title || spec.caption;
  const label = source.version || meshViews[spec.view].label;
  const marks = source.marks?.map(([name,x,y])=>`<b class="photo-pin" style="--pin-x:${x}%;--pin-y:${y}%">${name}</b>`).join('') || '';
  const responsive = asset.small ? `srcset="${assetRoot}${asset.small.file} ${asset.small.width}w, ${assetRoot}${asset.file} ${asset.width}w" sizes="${source.sizes || '(max-width: 800px) 94vw, 50vw'}"` : '';
  const alt = title.map((caption,i)=>spec.version ? `${spec.version} / ${label[i]} / ${caption}` : caption);
  const framed = options.contain || spec.version;
  const [x,y,w,h] = overviewCrop;
  const crop = options.overview;
  if (crop && (x+w>asset.width || y+h>asset.height)) throw Error('Overview crop exceeds '+asset.file);
  const style = crop
    ? `--plate-ratio:${w}/${h};--crop-left:${-x/w*100}%;--crop-top:${-y/h*100}%;--crop-width:${asset.width/w*100}%;--crop-height:${asset.height/h*100}%`
    : `--plate-ratio:${spec.view === 'button-side' ? asset.width+'/'+asset.height : spec.ratio}`;
  const visual = `<button type="button" class="image-open${framed ? ' framed-image' : ''}${crop ? ' is-common-crop' : ''}" style="${style}" data-open-media data-full="${assetRoot}${asset.file}" ${aria('放大 '+alt[0], 'Enlarge '+alt[1])}>
    <img width="${asset.width}" height="${asset.height}" src="${assetRoot}${asset.file}" ${responsive} ${slot === 'cover' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${escape(alt[0])}" data-alt-zh="${escape(alt[0])}" data-alt-en="${escape(alt[1])}">
    ${crop ? overviewFocus(crop.focus) : ''}
    ${options.noLabel ? '' : `<span class="kind-label">${spec.version ? `<b>${spec.version}</b> · ` : ''}${localized(label)}</span>`}
    ${marks ? `<span class="photo-pins" aria-hidden="true">${marks}</span>` : ''}<span class="zoom-mark" aria-hidden="true">↗</span></button>`;
  return figure(slot, visual, title, kind, options);
}

function overviewFocus([cx,cy,rx,ry,angle=0]) {
  return `<svg class="overview-focus" viewBox="${overviewCrop.join(' ')}" aria-hidden="true"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${cx} ${cy})"/></svg>`;
}

function sectionTitle(id, headline, lead) {
  const [, number, , name] = chapters.find(([key])=>key === id);
  return `<header class="chapter-title"><p class="section-kicker"><b>${number}</b>${name}</p><h2>${localized(headline)}</h2>${lead ? t(...lead,'p','class="chapter-lead"') : ''}</header>`;
}

function markedPicture(slot) {
  const { frame:[w,h], title, marks } = markedPlates[slot];
  const spec = mediaSpecs[slot];
  const asset = fileFor(slot);
  const alt = spec.caption.map((line,i)=>`${line} / ${marks.map(({n,label})=>n+' '+label[i]).join(' · ')}`);
  const pin = (n,[x,y])=>`<span class="mark-pin" aria-hidden="true" style="left:${x/w*100}%;top:${y/h*100}%">${n}</span>`;
  const drawing = `<svg class="mark-lines" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    ${marks.map(mark=>mark.paths.map(d=>`<path pathLength="1" class="mark-outline" d="${d}"/><path pathLength="1" d="${d}"/>`).join('') + mark.targets.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7"/>`).join('')).join('')}
    </svg>` + marks.map(({n,at,secondAt})=>pin(n,at)+(secondAt ? pin(n,secondAt) : '')).join('');
  const visual = `<p class="plate-heading">${localized(title)}</p>
    <button type="button" class="image-open framed-image" style="--plate-ratio:${asset.width}/${asset.height}" data-open-media data-full="${assetRoot}${asset.file}" ${aria('放大 '+alt[0], 'Enlarge '+alt[1])}>
      <img width="${asset.width}" height="${asset.height}" src="${assetRoot}${asset.file}" loading="lazy" decoding="async" alt="${escape(alt[0])}" data-alt-zh="${escape(alt[0])}" data-alt-en="${escape(alt[1])}">
      ${drawing}<span class="zoom-mark" aria-hidden="true">↗</span>
    </button>
    <ul class="plate-legend">${marks.map(({n,label})=>`<li><b>${n}</b>${localized(label)}</li>`).join('')}</ul>`;
  return figure(slot,visual,spec.caption,'stl',{className:'marked-plate',captionHidden:true});
}

function annotatedChapter(id) {
  const record = annotatedChapters[id];
  const note = ({id,label,text})=>`<li${id ? ` id="${id}" data-topic` : ''}><strong>${localized(label)}</strong><p>${localized(text)}</p></li>`;
  return `<section class="chapter annotated-chapter ${record.className}" id="${id}" data-chapter>
    ${sectionTitle(id,record.headline)}
    <div class="marked-study">
      <div class="marked-geometry">
        ${t(...record.method,'p','class="plate-method"')}
        <div class="marked-grid">${record.slots.map(markedPicture).join('')}</div>
      </div>
      <ol class="study-readout">${record.notes.map(note).join('')}</ol>
    </div>
    ${record.boundary ? t(...record.boundary,'p','class="plate-boundary"') : ''}
  </section>`;
}

function versionComparison() {
  return `<section class="chapter version-comparison" data-chapter id="eng-comparison">
    ${sectionTitle('eng-comparison',['五版结构对比','Five revisions side by side'],['STL 同机位、同尺度 · 红圈标出观察位置','Matched STL views at the same scale · red outlines locate details'])}
    <div class="version-grid">${stages.map(({version},i)=>`<article class="version-card" data-version="${version}">
      <h3><b>${version}</b></h3>
      ${picture(`${version.toLowerCase()}-inside`, {noLabel:true,overview:overviewMarks[i]})}
    </article>`).join('')}</div>
  </section>`;
}

const pair = (...slots)=>`<div class="archive-pair">${slots.map(slot=>picture(slot,{captionHidden:true})).join('')}</div>`;
const thicknessNotes = [
  ['01',['前部盖片','Front panel']],
  ['02',['盖片后段','Rear of panel']],
  ['03',['后连接片','Rear mounting tab']],
].map(([n,label],i)=>`<li><b>${n}</b>${localized(label)}<span aria-label="V4 to V5">${sideAudit.figures.map(figure=>figure.verticalSectionIntercepts[i].toFixed(2)).join(' → ')} mm</span></li>`).join('');
const stiffness = [
  [['前侧握持区', 'Front grip area'], '1.20', '0.14'],
  [['中部握持区', 'Mid grip area'], '0.32', '0.21'],
  [['后侧握持区', 'Rear grip area'], '0.19', '0.12'],
];
const maximum = Math.max(...stiffness.flatMap(row => row.slice(1).map(Number)));
const valueCell = value => `<td style="--fraction:${Number(value) / maximum}">${value} mm</td>`;
const stiffnessRows = stiffness.map(([position, v4, v5])=>`<tr><th scope="row">${localized(position)}</th>${valueCell(v4)}${valueCell(v5)}</tr>`).join('');
const body = `
<section class="overview chapter" data-chapter id="eng-overview">
  <div class="hero-grid"><div class="hero-copy">
    <p class="eyebrow">ERSTE002 / ENGINEERING</p>
    <h1><span class="title-line"><span>THE COST OF</span></span> <span class="title-line"><em>LIGHTNESS.</em></span></h1>
    ${t('轻量化的结构代价','The structure behind an open-base mouse','h2')}
    ${t('ERSTE002 采用原创模具，右手外形曲面与壳体结构均为自主设计。五版设计与多轮样机装配探索了开放式底部如何兼顾轻量化与整机刚性。','ERSTE002 uses an original shell design. Its right-handed shape and shell structure were developed specifically for the project. Five revisions and multiple prototype builds explored how an open base could balance low weight with assembly stiffness.','p')}
    <a class="prototype-jump" href="#eng-v5-current"><b>35.99 <small>g</small></b>${t('V5 整机实测','V5 assembled weight')}<span aria-hidden="true">↘</span></a>
  </div>${picture('cover', {className:'cover-image',captionHidden:true})}</div>
</section>

${versionComparison()}
${annotatedChapter('eng-evolution')}
${annotatedChapter('eng-support')}

<section class="chapter" data-chapter id="eng-built">
  <div class="archive-split">
    ${sectionTitle('eng-built',['整机装成，支撑仍偏弱','The mouse went together. The support still flexed.'],['V4 红滚轮样机完成整机装配。新增支撑杆仍偏弱，前部支撑方式需要调整。','The V4 red-wheel prototype was fully assembled. Its added support rod still flexed too much, prompting a rethink of the front support.'])}
    ${picture('stiffness-photo', {contain:true})}
  </div>
</section>

<section class="chapter" data-chapter id="eng-decisions">
  ${sectionTitle('eng-decisions',['前部支撑修订','Revised front support'],['V5 重排前杆、扩大主杆与上盖的连接区；上盖功能片体与开口底缘加入折边。','V5 reroutes the front bridge, enlarges the main rod joint and adds flanges to the upper shell’s front panels and open edge.'])}
  <div class="marked-grid" id="eng-case-stiffness" data-topic>${['v4-mounting','v5-mounting'].map(markedPicture).join('')}</div>
  <article class="button-study" id="eng-case-button" data-topic aria-labelledby="button-title">
    <header>
      <p class="section-kicker"><b>V4 → V5</b>BUTTON MECHANISM</p>
      ${t('按键盖的刚柔分配','Button cover stiffness and flex','h3','id="button-title"')}
      ${t('V4 按压时倾斜并局部翘起。V5 延长后连接、保留镂空，并调整盖片厚度；按键盖未做折边。','The V4 cover tilted and lifted locally under a press. V5 extends the rear attachment, retains the cutouts and redistributes panel thickness. The button cover has no added flange.','p','class="chapter-lead"')}
    </header>
    <div class="button-sections">
      ${pair('v4-button-side','v5-button-side')}
      <ol class="thickness-notes">${thicknessNotes}</ol>
      ${t('04 为后连接内侧局部。侧剖同位置、同尺度；数值为 STL 垂向截距，非公称板厚。','04 shows the rear attachment from below. Sections use the same plane and scale. Values are vertical STL intercepts, not nominal thickness.','p','class="plate-boundary"')}
    </div>
  </article>
</section>

<section class="chapter current-chapter" data-chapter id="eng-current">
  ${sectionTitle('eng-current',['开放式底部的装配取舍','Assembly trade-offs of an open base'],['在 ERSTE002 中，跨接杆连接开口两侧，也占用了内部装配空间。若下一版优先考虑安装空间与连续的承载路径，设计者倾向传统上下壳。','The spanning members connect the sides of the opening and take up assembly space. If mounting room and a continuous load path take priority in a future revision, the designer favours a conventional upper and lower shell.'])}
  ${t('本项目的实物对比基于 V4 和 V5 两版开放式底部样机。','The prototype comparison covers the V4 and V5 open-base builds.','p','class="plate-boundary"')}
</section>

<section class="chapter" data-chapter id="eng-v5-current">
  <div class="archive-split">
    ${sectionTitle('eng-v5-current',['V5 整机装配 · 35.99 g','V5 assembled · 35.99 g'],['上盖 1.7.3，按键盖 1.7.2。整机装配后实测 35.99 g。与 V4 手压对比，V5 握持区侧壁的刚性明显提升，手感接近市售量产鼠标。','Upper shell 1.7.3 and button covers 1.7.2. The assembled prototype weighed 35.99 g. In a hand-press comparison with V4, the grip sidewalls of V5 felt noticeably stiffer and closer in feel to a mass-produced mouse.'])}
    ${picture('v5-build-photo',{contain:true})}
  </div>
  <section class="stiffness-study" id="eng-v5-stiffness" data-topic aria-labelledby="stiffness-study-title">
    ${t('侧壁刚度初算','Preliminary sidewall stiffness analysis','h3','id="stiffness-study-title"')}
    ${t('基于 V4 上盖 1.6 和 V5 上盖 1.7.3 的原始 STL。两版采用相同的线弹性材料假设（弹性模量 1 GPa，泊松比 0.35），一侧沿加载方向约束，对侧施加 4 N。表中为加载区的平均位移。','The model uses the original STL files for V4 upper shell 1.6 and V5 upper shell 1.7.3. Both use the same linear elastic properties (Young’s modulus 1 GPa, Poisson’s ratio 0.35). One side is restrained in the loading direction and 4 N is applied to the other. The table shows mean displacement in the loaded area.','p','class="chapter-lead"')}
    <table>
      ${t('4 N 侧向加载下的模拟位移','Simulated displacement under a 4 N lateral load','caption')}
      <thead><tr><th scope="col">${t('加载位置','Load position')}</th><th scope="col">V4</th><th scope="col">V5</th></tr></thead>
      <tbody>${stiffnessRows}</tbody>
    </table>
    ${t('前、后侧采用 0.90 mm 网格，中部采用 0.75 mm 网格。前侧复算的变形降幅为约 34%–88%，说明具体比例对网格敏感。这些结果用于判断裸上盖的局部改善趋势。','The front and rear use a 0.90 mm grid and the mid grip uses a 0.75 mm grid. Repeat runs gave a roughly 34%–88% reduction at the front, showing sensitivity to the grid. The results indicate local trends for the upper shell alone.','p','class="plate-boundary"')}
    ${t('上盖 STL 实体体积由 14.93 cm³ 增至 17.18 cm³，约增加 15.0%。','The solid volume from the upper-shell STL increased from 14.93 cm³ to 17.18 cm³, about 15.0%.','p','class="plate-boundary"')}
    <div class="archive-pair v5-structure-views">
      ${picture('v5-underside-photo',{contain:true})}
      ${picture('v5-upper')}
    </div>
  </section>
</section>`;

if (new Set(usedSlots).size !== usedSlots.length) throw new Error('Duplicate page figure');
if (new Set(Object.values(mediaSpecs).map(({id})=>id)).size !== Object.keys(mediaSpecs).length) throw new Error('Duplicate media ID');

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#111213"><meta name="description" content="ERSTE002 ENGINEERING｜从薄壁筋板的减料假设到开放底部结构的工程复盘"><title>ERSTE002 / Engineering Archive</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="./engineering-archive.css"><link rel="stylesheet" href="./route-transition.css"><script defer src="./route-transition.js"></script></head>
<body>
<header class="archive-local-header">
  <a class="archive-terminal-return" href="/" data-project-close data-project-local-navigation ${aria('返回终端','Back to Terminal')}><span aria-hidden="true">←</span>${t('返回终端','Back to Terminal','span','class="archive-label-wide"')}${t('终端','Terminal','span','class="archive-label-compact"')}</a>
  <span class="archive-header-mark"><span>ERSTE002</span><span>ENGINEERING ARCHIVE</span></span>
  <div class="archive-local-actions">
    <a class="archive-product-return" href="./index.html#product/01" data-product-return data-route-transition="product" data-project-toolbar-action data-toolbar-zh="返回产品" data-toolbar-en="Back to Product" data-toolbar-short-zh="产品" data-toolbar-short-en="Product" ${aria('返回产品','Back to Product')}>${t('返回产品','Back to Product','span','class="archive-label-wide"')}${t('产品','Product','span','class="archive-label-compact"')}</a>
    <nav data-project-local-navigation ${aria('语言','Language')}><button type="button" data-archive-language="zh" aria-pressed="true">中</button><span>/</span><button type="button" data-archive-language="en" aria-pressed="false">EN</button></nav>
  </div>
</header>
<a class="skip-archive" href="#eng-overview">${t('跳至正文','Skip to content')}</a>
<nav class="archive-rail" ${aria('工程章节','Engineering chapters')}>${chapters.map(([id,number,name],i)=>`<a href="#${id}" data-section-link${i===0?' aria-current="location"':''}><span>${number}</span>${t(...name,'span','class="rail-label"')}</a>`).join('')}</nav>
<div id="scroller" tabindex="0" ${aria('ERSTE002 工程档案','ERSTE002 engineering archive')}><main id="engineering-archive">
${body}
</main></div>
<dialog class="chapter-picker" id="chapter-picker" aria-labelledby="picker-title">
  <header><h2 id="picker-title">${t('工程目录','Engineering chapters')}</h2><button type="button" data-picker-close ${aria('关闭目录','Close chapters')}>×</button></header>
  <nav>${chapters.map(([id,number,name])=>`<a href="#${id}"><b>${number}</b>${localized(name)}<span aria-hidden="true">↗</span></a>`).join('')}</nav>
</dialog>
<footer class="reading-progress"><button type="button" class="current-section" aria-haspopup="dialog" aria-controls="chapter-picker"><i aria-hidden="true"></i><b>00</b><span>${t('概览','Overview')}</span></button><div class="reading-track" aria-hidden="true"><span></span></div><output>000%</output><button type="button" data-chapter-prev ${aria('上一章','Previous chapter')} disabled>←</button><button type="button" data-chapter-next ${aria('下一章','Next chapter')}>→</button></footer>
<dialog class="media-dialog" aria-labelledby="media-dialog-title"><header><span id="media-dialog-title">ERSTE002 / ENGINEERING RECORD</span><button type="button" data-media-close>${t('关闭','Close')} ×</button></header><figure><img alt=""><figcaption></figcaption></figure><footer><button type="button" data-media-step="-1">← ${t('上一张','Previous')}</button><output></output><button type="button" data-media-step="1">${t('下一张','Next')} →</button></footer></dialog>
<script type="module" src="./engineering-archive.js"></script></body></html>
`;

const specDoc = [
  '# ERSTE002 ENGINEERING 最终图片与补充证据',
  '',
  '设计者于 2026 年 11 月 19 日确认，1.zip 至 5.zip 依次对应 V1 至 V5。当前 V5 取自 5 号目录：上盖 1.7.3、按键盖 1.7.2。正式工程渲染取自九个原始 STL。每类视图固定正交机位、比例和裁切，保留原始坐标和零件位置。局部图仅取景裁切，使用原网格。STL 坐标单位未声明，渲染用于读几何。',
  '',
  '同版实物照片用于记录外形和装配。性能结果以样机记录或量测为准。档案中的网格只包含壳体和按键盖，PCB、电池、微动及装配运动由实物或装配资料补充。',
  '',
  '## 页面图片',
  '',
  '| 图号 | 类型与用途 | 正式展示文件 | 来源 |',
  '| --- | --- | --- | --- |',
  ...usedSlots.map(slot => {
    const spec = mediaSpecs[slot];
    const asset = fileFor(slot);
    const purpose = spec.version ? 'STL 正式工程渲染 · ' + meshViews[spec.view].label[0] + '。' + (markedPlates[slot]?.marks.map(mark=>mark.label[0]).join('；') || spec.caption[0]) : '档案实拍 · ' + spec.section + '。' + spec.purpose;
    return '| [' + spec.id + '](' + pageUrl + '#' + spec.id + ') | ' + purpose + ' | `' + asset.file + '` | `' + asset.provenance + '` |';
  }),
  '',
  '工程图生成记录含镜头参数、裁切、历史 ZIP 和原始 STL 哈希。 [网格核验记录](erste002-engineering-visual-evidence/route-stl-audit.json)',
  'V2 前/后部局部图来自同一次上盖渲染的等尺度裁切；V2/V3 跨接图采用相同镜头、比例、构图。 [V2/V3 图版参数与哈希](erste002-engineering-visual-evidence/v2-v3-detail-audit.json)；[图版生成脚本](../scripts/render-002-v2-v3.mjs)。标注独立于网格，PCB 干涉及拆杆结果来自历史装配记录。',
  '五版总览在原始同尺度渲染上统一裁切；红圈标记读图位置。V4/V5 前部图标出真实前杆、底缘与接点，未改网格。',
  'V4/V5 按键盖侧剖采用同一平面、尺度和三个取样位置，标值为网格截面的垂向距离。图中 04 使用同机位内侧图的等比例裁切，显示连接片及镂空。 [侧剖核验记录](erste002-engineering-visual-evidence/button-v4-v5-side-audit.json)',
  '',
  '## 保留在档案中的图片',
  '',
  '下列图件不再出现在公开页，图号继续用于内部追溯。',
  '',
  '| 图号 | 档案文件 | 来源 |',
  '| --- | --- | --- |',
  ...Object.entries(mediaSpecs).filter(([slot])=>!usedSlots.includes(slot)).map(([slot,spec])=>{
    const asset = fileFor(slot);
    return '| `' + spec.id + '` | `' + asset.file + '` | `' + asset.provenance + '` |';
  }),
  '',
  '## 需补充的验证资料',
  '',
  '| 版本 | 证据 | 采集方法 | 用途 |',
  '| --- | --- | --- | --- |',
  ...furtherEvidence.map(row => '| ' + row.join(' | ') + ' |'),
  '',
  '摄影使用固定机位、哑灰底和柔和侧光；过程拍摄保留原帧与样件身份。CAD 对照提供各状态同尺度、同剖切位置的原 PNG，建议宽度至少 1400 px。工程事件归属与证据分类见[内部追溯表](ERSTE002-engineering-traceability.md)。',
];


await writeFile(new URL('public/cases/erste002/engineering.html', repo), html.replace(/[\t ]+$/gm, ''));
await writeFile(new URL('docs/ERSTE002-engineering-final-media-spec.md', repo), specDoc.join('\n')+'\n');
console.log(`Generated ${chapters.length} chapters and ${usedSlots.length} public figures.`);
