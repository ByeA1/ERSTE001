import { readFile, writeFile } from 'node:fs/promises';
import { issues, phases } from '../content/arm-issues.mjs';

// Emit full bilingual HTML. Both the terminal bridge and standalone toolbar
// translate leaf nodes, so the content and figure labels work without a router.
const review = JSON.parse(await readFile('content/arm-review.json', 'utf8'));
const previousDate = review.date.replaceAll('-', '.');
const orderDate = '2026-12-16';
const date = orderDate.replaceAll('-', '.');
const total = review.pairs.toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const escape = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const t = (zh, en) => `<span data-zh="${escape(zh)}" data-en="${escape(en)}">${escape(zh)}</span>`;
const icon = (path, size=18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><path d="${path}"/></svg>`;
const arrow = icon('M5 19 19 5M6 5H19V18');
const play = icon('M6 4 19 12 6 20Z');
const target = icon('M12 1V7M12 17V23M1 12H7M17 12H23M12 4A8 8 0 1 1 11.99 4');
const product = [
  ['overview','概览','Overview'], ['architecture','机械架构','Architecture'],
  ['motion','差动机构','Differential'], ['process','工程研发','Development'], ['validation','验证计划','Validation'],
];
const archive = [
  ['scope','首版试制','First build'], ['travel','绳长分析','Tendon travel'], ['limits','运动边界','Limits'],
  ['assembly','装配复核','Assembly'], ['issues','前版评审','Prior review'],
];
function start(isArchive) {
  const title = isArchive ? '工程档案 / Engineering Archive' : '三指自适应夹爪 / Adaptive Gripper';
  const desc = isArchive ? 'Project A.R.M. R6 首版试制。查看收绳量、限位、扭簧间隙、试装计划和前版评审。' : '单舵机、两级杠杆差动与三根双关节手指。R6 首版零件已下单，尚未装配，100 g 提起目标待实测。';
  return `<!doctype html>
<!-- Generated from scripts/build-arm-pages.mjs and content/arm-*. Edit the sources. -->
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#18191b">
  <title>Project A.R.M. — ${title}</title>
  <meta name="description" content="${desc}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <script>
    if (window.frameElement?.matches('.project-case-frame[inert]'))
      document.documentElement.setAttribute('data-project-pending', '');
  </script>
  <link rel="stylesheet" href="arm.css">
</head>
<body class="${isArchive ? 'archive' : 'project'}"${isArchive ? '' : ' data-project-ready="loading"'}>
<div id="scroller" tabindex="0">
<main>
<section class="opening shell" id="${isArchive ? 'scope' : 'overview'}">
  <header class="mast mono">
    <div><span data-rhine-logo aria-hidden="true"></span>${isArchive ? 'PROJECT A.R.M.<span class="mast-section">/ ENGINEERING</span>' : 'ROBOTICS &nbsp;/&nbsp; 01'}</div>
    <a href="/" data-project-close data-project-local-navigation>${t('返回终端','Terminal')}</a>
    ${isArchive ? `<a class="return" data-project-local-navigation data-project-toolbar-action data-toolbar-zh="返回项目" data-toolbar-en="Back to project" data-toolbar-short-zh="项目" data-toolbar-short-en="Project" href="index.html" data-case>${t('返回项目','Project')}</a>` : ''}
    <div class="state">${t('R6 · 已下单，待装配','R6 · Ordered, unassembled')}<time datetime="${orderDate}">${date}</time></div>
  </header>`;
}
function index(items) {
  return `</section>
  <nav class="sequence" aria-label="章节 / Chapters"><div class="shell">
    ${items.map(([id,zh,en],i) => `<a href="#${id}"${!i ? ' aria-current="location"' : ''}><b>${pad(i)}</b>${t(zh,en)}</a>`).join('\n    ')}
  </div></nav>`;
}
function end(isArchive) {
  return `</main>
  <footer class="shell"><span class="mono">PROJECT A.R.M. &nbsp;/&nbsp; ${date}</span>
    <a data-case href="${isArchive ? 'index.html#validation' : 'engineering.html'}">${isArchive?t('查看验证计划','Validation plan'):t('打开工程档案','Engineering archive')} ${arrow}</a>
    <a href="#${isArchive?'scope':'overview'}">${t('回到顶部','Top')} ↑</a>
  </footer>
</div>
<script type="module" src="reader.js"></script>
${isArchive ? '' : '<script type="module" src="arm.js"></script>'}
</body></html>
`;
}
const kicker = (num,en) => `<div class="kicker mono"><b>${num}</b>${en}</div>`;
const caption = (id,zh,en) => `<figcaption><b>${id}</b> ${t(zh,en)}</figcaption>`;
const heading = (i,name,zh,en) => `${kicker(pad(i),name)}<h2>${t(zh,en)}</h2>`;
const primary = (url,zh,en) => `<a class="primary" data-case href="${url}">${t(zh,en)} ${arrow}</a>`;
const rail = (id,zh,en) => `<a class="text-link" data-case href="${id}">${t(zh,en)} ${arrow}</a>`;
const inspection = [
  ['face','三指与双关节','Three articulated fingers','三根手指围绕掌盘布置，每指由近指节和远指节铰接。设计希望近节先闭合，接触后远节继续包络。这个顺序要在单指台架上确认。',
    'Each finger has a proximal and a distal link. The aim is for the proximal link to close first and the distal link to wrap around the object after contact. That sequence needs a single-finger test.'],
  ['truss','掌盘与外弓支撑','Palm and bowed supports','三块外弓支撑板把掌盘和电机安装板隔开 65 mm。支撑向外让出杠杆的摆动空间，两端各用凸台入槽定位。','Three bowed supports space the palm and motor plate 65 mm apart. The outward curve clears the levers. Tabs at both ends locate the plates.'],
  ['inside','双轴导向与两级杠杆','Guides and levers','主绳牵引连接件沿两根光轴滑动。一级杠杆把行程分给一指和另外两指，二级杠杆再平衡后两路。一个圆孔定位，另一个腰孔补偿轴距误差。','The main tendon pulls a carriage along two rods. The first lever splits travel between one finger and a pair. The second balances the pair. A round bore locates the carriage and a slot accommodates spacing errors.'],
  ['motor','卷线轮与舵机支架','Drum and servo bracket','主卷线轮收放主绳。支架绕开两个插座，实际插头卡扣、线束弯折和工具空间要在试装时核对。','The drum reels in the main tendon. The bracket clears both sockets in CAD. The first fit will check plug latches, cable bends and tool access.'],
];
const steps = [
  ['核收打印件','Inspect the prints','按哑黑 8 件、浅灰 5 件、安全橙 6 件核收。检查绳孔、簧脚槽和支撑板两端的定位面。','Check eight matte black, five light grey and six safety orange parts. Inspect tendon holes, spring slots and the locating faces.'],
  ['试装单指','Fit one finger','逐关节试装直脚扭簧，测销轴游隙。松绳后记录回零角，观察簧脚是否滑脱、绳子是否磨损。','Fit straight-leg springs one joint at a time. Check pin play, return angle, spring seating and tendon wear.'],
  ['校准腕部驱动','Calibrate the wrist','空载手推差动，依次挡住一指、两指，记录剩余行程。先脱绳核对舵机方向，再用实际卷入量标定停点。','Move the unloaded differential by hand. Block one and then two fingers and record remaining travel. Check servo direction off-load before calibrating the stop against measured take-up.'],
  ['抓取与提起实验','Grasp and lift tests','逐级加载，记录电流、温升、滑移和释放表现。以抓取并提起 100 g 物体为初期目标。',
    'Increase load in stages and record current, temperature rise, slip and release. The initial target is to grasp and lift a 100 g object.'],
];
// The masthead is drawn as a single stencil so the lettering does not depend on installed fonts.
const mark = `<svg class="arm-mark" viewBox="0 0 515 140" aria-hidden="true">
  <defs>
    <g id="arm-letters" fill-rule="evenodd">
      <path d="M0 119 25 8 35 0H88L98 8 123 119H82L78 97H45L41 119ZM51 70H73L64 28H60Z"/>
      <path d="M155 119V0H246L265 18V62L248 77 277 119H229L209 83H196V119ZM196 29V55H222L226 51V33L222 29Z"/>
      <path d="M307 119V0H356L379 52 401 0H449V119H410V57L388 103H369L346 57V119Z"/>
    </g>
    <path id="arm-stops" d="M128 119V97H150V119ZM281 119V97H303V119ZM455 119V96H478V119Z"/>
  </defs>
  <g transform="translate(28 5) skewX(-11)">
    <g class="mark-outline" stroke-width="8" stroke-linejoin="round"><use href="#arm-letters"/><use href="#arm-stops"/></g>
    <use href="#arm-letters" fill="currentColor"/><use href="#arm-stops" class="mark-stops"/>
  </g>
</svg>`;

// Fine and heavy divisions sit behind the CAD render, independent of its pose.
const dial = `<svg class="dial" viewBox="0 0 600 600" aria-hidden="true" fill="none" stroke="currentColor">
  <circle cx="300" cy="300" r="238" stroke-width="1.4"/>
  <circle cx="300" cy="300" r="248" stroke-width="9" stroke-dasharray="1.65 6.466"/>
  <circle cx="300" cy="300" r="261" stroke-width="2" stroke-dasharray="148 57"/>
  <circle cx="300" cy="300" r="270" stroke-width="11" stroke-dasharray="82 342"/>
  <path stroke-width="4" d="M300 16v35M300 549v35M16 300h35M549 300h35"/>
</svg>`;

const overview = `${start(false)}
  <div class="hero">
    <div class="backplate" aria-hidden="true"><i></i></div>
    <div class="intro">
      ${kicker('00','UNDERACTUATED GRIPPER')}
      <h1><span class="project-prefix">Project</span> <span class="sr-only">A.R.M.</span>${mark}</h1>
      <h2>${t('三指自适应夹爪','Three-finger adaptive gripper')}</h2>
      <p>${t('一台舵机拉动主绳，两级杠杆把行程分给三指。R6 首版零件已于 12 月 16 日下单，等待到货试装。',
        'One servo pulls the main tendon. Two levers distribute travel across three fingers. R6 parts were ordered on 16 December. Assembly is pending.')}</p>
      <div class="actions">${primary('engineering.html','工程档案','Engineering archive')}<a href="#motion">${play} ${t('运动演示','Motion study')}</a></div>
    </div>
    <figure class="plate">
      <div class="render">
        ${dial}
        <img id="hero" src="r6-assembly.webp" fetchpriority="high" alt="Project A.R.M. R6 — CAD">
        <svg class="leaders" viewBox="0 0 460 405" aria-hidden="true">
          <path pathLength="1" d="M382 132 271 32H126"/>
          <path pathLength="1" d="M238 179 332 294H431"/>
          <path pathLength="1" d="M95 241 68 180H21"/>
          <circle cx="382" cy="132" r="4"/><circle cx="238" cy="179" r="4"/><circle cx="95" cy="241" r="4"/>
        </svg>
        <a class="tag a" href="#architecture" data-inspect="motor"><b>01</b>${t('单执行器','Actuator')}</a>
        <a class="tag b" href="#architecture" data-inspect="inside"><b>02</b>${t('两级差动','Differential')}</a>
        <a class="tag c" href="#architecture" data-inspect="face"><b>03</b>${t('双关节手指','Two links')}</a>
      </div>
    </figure>
  </div>
  <dl class="metadata">
    ${[
      ['立项','Started','2026.11.12','2026.11.12'],
      ['项目类型','Project','独立机器人末端执行器研发','Independent · Robot end effector'],
      ['设计工具','Design tool','SolidWorks','SolidWorks'],
      ['初期提起目标','Initial lift target','100 g · 待实测','100 g · Untested']
    ].map(([a,b,c,d])=>`<div><dt>${t(a,b)}</dt><dd>${t(c,d)}</dd></div>`).join('')}
  </dl>
${index(product)}
<section id="architecture" class="block shell split">
  <div>
    ${heading(1,'MECHANICAL ARCHITECTURE','从指尖到腕部','From fingertip to wrist')}
    <div class="parts">
      ${inspection.map(([name,zh,en,cn,us],i)=>`<div><button aria-controls="detail-${name}" aria-expanded="${i===0}" data-part="${name}"><b>${pad(i+1)}</b>${t(zh,en)}</button>
        <p id="detail-${name}"${i?' hidden':''}>${t(cn,us)}</p></div>`).join('\n')}
    </div>
  </div>
  <figure class="study ruled"><span class="cross">+</span>
    ${inspection.map(([name,zh,en],i)=>`<img loading="lazy" id="part-${name}" src="r6-${name}.webp" alt="${zh} / ${en}"${i?' hidden':''}>`).join('')}
    <figcaption class="mono">R6 CAD &nbsp; / &nbsp; <span id="part-number">01</span> — 04</figcaption>
  </figure>
</section>`;
const motion = `<section id="motion" class="night">
  <div class="shell block split">
    <div class="simulation">
      <div id="model"><img hidden src="e-inside.webp" alt="Wrist differential"></div>
      <div class="transport"><button id="play" aria-label="播放 / Play">▶</button><input type="range" min="0" max="1000" value="0" aria-label="演示进度 / Motion progress"><button id="reset" aria-label="复位 / Reset">↺</button></div>
      <div class="modes">${[['整机','Assembly'],['透视腕部','Inside wrist'],['指尖视角','Fingertips']].map((label,i)=>`<button aria-pressed="${!i}">${t(...label)}</button>`).join('')}</div>
      <div class="stages">${[['张开','Open'],['A 接触','A stops'],['B 接触','B stops'],['C 接触','C stops']].map(([zh,en],i)=>`<button data-pose="${i}" aria-pressed="${i===0}">${t(zh,en)}</button>`).join('')}</div>
    </div>
    <div class="controls">
      ${heading(2,'DIFFERENTIAL MECHANISM','一根主绳，三路行程','One input, three outputs')}
      <p>${t('这是改版前的数字样机，读数仅对应旧构型。以偏心圆柱为例，拖动进度条或切换接触阶段，观察一根手指停下后，另两路如何继续运动。',
        'This study uses the earlier geometry and its original values. Scrub through closure around an offset cylinder. Watch how the remaining outputs move after the first finger stops.')}</p>
      <div class="demo-label mono">${target} ${t('12.13 前版运动示意','13 DEC · Earlier model')} &nbsp; / &nbsp; Ø34 mm</div>
      <p class="note" id="status" aria-live="polite"></p>
      <div class="read">${t('演示收绳','Model take-up')} <b id="travel">0.00 mm</b>${t('卷轮转角','Drum')} <b id="turn">0.0°</b></div>
      <div class="channels">${['A','B','C'].map(id=>`<div>${id}<meter min="0" max="9" aria-label="${id}"></meter><output></output></div>`).join('')}</div>
      <small>${t('拖动模型旋转，双击恢复视角。A、B、C 为绕线轴的演示位移。关节按假设联动，未求解绳索弹性和抓持力。所有读数仅供观察运动关系。',
        'Drag to rotate. Double-click to reset. A, B and C show simulated winder travel. This assumed joint coupling omits elasticity and grip force. The readings are illustrative only.')}</small>
      ${rail('engineering.html#travel','为何收绳量仍需标定','Why the travel needs calibration')}
    </div>
  </div>
</section>`;

const progress = `<section id="process" class="block shell">
  <div class="row">${heading(3,'ENGINEERING DEVELOPMENT','从腕部构型到首版下单','From wrist studies to R6')}
  ${rail('engineering.html','阅读工程档案','Read the review')}</div>
  <div class="form-study">
    <div class="form-tools">
      <h3>${t('同一机构，三种腕部构型','One mechanism, three wrist studies')}</h3>
      <div class="angles"><button data-view="main" aria-pressed="true">${t('整机','Full view')}</button><button data-view="front" aria-pressed="false">${t('指端侧','Finger side')}</button></div>
    </div>
    <div class="forms">
      ${[['开放桁架','Open truss'],['圆弧外壳','Halo'],['折面护甲','Facet']].map(([zh,en],i)=>`<figure>
        <img loading="lazy" src="form-${i+1}-main.webp" alt="${zh} / ${en}">
        ${caption(pad(i+1),zh,en)}</figure>`).join('')}
    </div>
    <p>${t('12 月 13 日的三种外观研究中，开放桁架最方便观察传动。R6 保留了开放结构，把直立支撑改成外弓，给差动杠杆留出摆动空间。首批打印件采用哑黑、浅灰和安全橙。','Of the three concepts studied on 13 December, the open truss offered the clearest view of the drive. R6 bows the supports outward for lever clearance. The first prints use matte black, light grey and safety orange.')}</p>
  </div>
  <div class="twins">
    <article>
      <figure class="photo"><img src="r6-truss.webp" alt="R6 · 外弓支撑 / Bowed supports" loading="lazy"></figure>
      ${kicker('A','R1 — R4 / GUIDES')}
      <h3>${t('让出摆角，留下 1 mm','One millimetre before the stop')}</h3>
      <p>${t('R2 将连接件横板从 25 mm 缩到 16 mm，避让一级杠杆。R3 加入导向腰孔，R4 把工作终点设在 12 mm，距离机械限位还剩 1 mm。','R2 shortened the crosspiece from 25 to 16 mm to clear the first lever. R3 added a guide slot. R4 set the working stroke at 12 mm, leaving 1 mm before the stop.')}</p>
      ${rail('engineering.html#limits','查看行程边界','Check the stops')}
    </article>
    <article>
      <figure class="photo"><img src="r6-face.webp" alt="R6 · 手指回位 / Finger return" loading="lazy"></figure>
      ${kicker('B','R5 — R6 / RETURN')}
      <h3>${t('绳路对中后，手指怎么张开？','What opens the fingers?')}</h3>
      <p>${t('R5 消除了驱动与差动之间的 8 mm 偏置。R6 在六个关节布置回位扭簧。模型为折弯脚，订购的是直脚试样，松绳后能否回位要等单指试装。','R5 removed an 8 mm offset between the drive and differential. R6 added six return springs. The model uses bent legs. The straight-leg samples on order need a one-finger return test.')}</p>
      ${rail('engineering.html#assembly','核对试装差异','Check the fit')}
    </article>
  </div>
</section>
<section id="validation" class="tint">
  <div class="block shell split">
    <div>
      ${heading(4,'VALIDATION & ROADMAP','验证到哪一步了？','What has been verified?')}
      <h3>${t('已完成 · R6 设计与下单','Complete · R6 design and orders')}</h3>
      <p>${t('首版试制包含 11 种、共 19 件打印件。R6 装配记录在 0、12、13 mm 三个姿态下均未检出体积重叠。','The first order includes 19 printed parts across 11 designs. The R6 assembly record reports no volume overlap at 0, 12 or 13 mm.')}</p>
      <h3>${t('待装配 · 实物验证尚未开始','Pending · Assembly and tests')}</h3>
      <p>${t('三处静态检查不能覆盖连续运动。扭簧回位、差动分配、实际夹持力和 100 g 提起目标均待实测。','Three static checks cannot cover continuous motion. Spring return, load sharing, grip force and the 100 g lift target all await testing.')}</p>
      ${rail('engineering.html#issues','回看 12 月 13 日评审清单','Review the 13 December issue log')}
    </div>
    <div class="road">
      <div class="mono">${t('后续计划 · 尚待开展','Planned tests · Not yet performed')}</div>
      <ol>${steps.map(([zh,en,cn,us],i)=>`<li><b>${pad(i+1)}</b><div><h3>${t(zh,en)}</h3><p>${t(cn,us)}</p></div></li>`).join('\n')}</ol>
    </div>
  </div>
</section>${end(false)}`;

const scope = `${start(true)}
  <div class="hero">
    <div class="backplate" aria-hidden="true"><i></i></div>
    <div class="intro">
      ${kicker('00','ENGINEERING ARCHIVE')}
      <h1>${t('工程档案','Engineering archive')}</h1>
      <h2>${t('R6 首版试制 · 已下单，未装配','R6 · Parts ordered, assembly pending')}</h2>
      <p>${t('首批零件于 12 月 16 日下单。手指闭合需要收多少绳？换成直脚扭簧后，松绳能否回位？','Parts were ordered on 16 December. How much tendon travel closes a finger? Will the straight-leg springs reopen it when tension is released?')}</p>
      <div class="actions"><a class="primary" href="#travel">${t('计算收绳量','Explore travel')} ${icon('M12 3V21M4 13L12 21 20 13')}</a><a href="#issues">${t('前版评审','Prior review')} / ${issues.length}</a></div>
    </div>
    <figure class="plate archive-plate">
      ${dial}
      <img src="r6-kit.webp" fetchpriority="high" alt="R6 · 打印件分解 / Exploded CAD view of printed parts">
      ${caption('FIG. 01', 'R6 打印件分解 · CAD','R6 printed parts · Exploded CAD')}
    </figure>
  </div>
  <div class="facts">
    ${[[11,'打印件种类','Part designs'],[19,'单套打印件','Prints per set'],[3,'检查姿态 · 0 / 12 / 13 mm','Poses checked · 0 / 12 / 13 mm']].map(([n,zh,en])=>`<div><strong>${n}</strong>${t(zh,en)}</div>`).join('')}
  </div>
  <p class="scope-note">${t('R6 装配记录包含 106 个组件实例。三个姿态下均未检出体积重叠，尚未验证全行程，100 g 为提起目标。','The R6 record covers 106 component instances. No volume overlap was found at the three poses. Full travel is unverified. The 100 g lift remains a target.')}</p>
  <div class="source mono">${date}　/　R6 · SOLIDWORKS 2025 <span>STEP　SHA-256　16be037069f7…</span></div>
${index(archive)}`;
const samples = review.samples;
const last = samples.at(-1);
const plot = [2,3,4].map((col,i) => {
  const points = samples.map(row=>[(row[0]/last[0]*540).toFixed(2),(224-row[col]*32).toFixed(2)].join(','));
  return `<polyline class="line-${i}" points="${points.join(' ')}"/>`;
}).join('');
const travel = `<section id="travel" class="shell">
  <div class="block split">
    <div>
      ${heading(1,'R6 / TENDON TRAVEL','12 mm 行程够用吗？','Is 12 mm enough?')}
      <p>${t('从张开到闭合，跨过指根 J1 的直绳段缩短约 5.389 mm，跨过指间 J2 的一段缩短约 5.927 mm。单指合计约 11.316 mm。','From open to closed, the straight tendon spans shorten by 5.389 mm at the base (J1) and 5.927 mm at the second joint (J2). That totals 11.316 mm per finger.')}</p>
      <p>${t('两级杠杆居中、三指同步时，12 mm 工作行程只剩约 0.684 mm 理论余量。预紧、绕线偏差和弹性伸长都会占用余量。拖动角度，观察两个孔口之间的直线距离如何变化。','With both levers centred and all three fingers moving together, the theoretical margin is only 0.684 mm. Preload, winding errors and stretch can consume it. Drag either angle to see the span between the two guides change.')}</p>
    </div>
    <figure class="instrument r6-gauge">
      <div class="instrument-head">${t('单指收绳量','Finger take-up')}<b id="r6-total">11.316 mm</b></div>
      <div class="r6-joints">${['J1','J2'].map((id,i)=>`<label>
        <svg viewBox="-8 -8 16 16" aria-hidden="true">
          <circle class="guide"/><path d="M-1 0H1M0 -1V1"/>
          <line class="arm-link"/><line class="span-line"/><circle r=".53" class="fixed-hole"/><circle r=".53" class="moving-hole"/>
        </svg>
        <b>${id} <output>${i?75:50}°</output></b>
        <input type="range" id="r6-${id}" min="${i?0:-15}" max="${i?75:50}" step="0.25" value="${i?75:50}">
        <output>${i?'5.927':'5.389'} mm</output>
      </label>`).join('')}</div>
      <div class="r6-bar"><i></i></div>
      <div class="instrument-head">${t('剩余行程','Stroke left')}<b id="r6-margin">0.684 mm</b></div>
      ${caption('R6','直绳几何估算 · 不计摩擦与弹性','Straight spans · Friction and stretch excluded')}
    </figure>
  </div>
  <div class="block split prior-study">
  <div>
    ${kicker('12.13','JUNIPER / 2026')}
    <h3>${t('前版复盘 · 同一指姿，两种收绳量','Earlier model · Two estimates for one pose')}</h3>
    <p>${t('STEP 中的三条支绳只画到掌盘下表面。评审暂按孔心直穿，比较同一指姿下腕侧增加的绳长与指内缩短的绳长。如果绳不伸长、不滑移，这两项应相等。',
      'The STEP tendons end at the underside of the palm. The review assumes straight spans through hole centres. For an inextensible tendon without slip, added length at the wrist should equal shortening inside the finger.')}</p>
    <div class="comparison">
      <div><strong>${last[1].toFixed(2)} <small>mm</small></strong>${t('原演示末态','Original animation')}</div>
      <div><strong>${review.inverse} <small>mm</small></strong>${t('等绳长约束反算','Length-constrained estimate')}</div>
    </div>
    <p>${t('两者相差约五倍。估算忽略了摩擦、孔口包角、弹性及绕线轴自转。两组数值都不能用于上机控制，需先用单指台架标定。',
      'The estimates differ by about fivefold. Friction, wrap angles, stretch and winder rotation are omitted. Neither value is a control setting. Calibrate one finger first.')}</p>
    ${rail('index.html#motion','对照原运动演示','Compare with the motion study')}
  </div>
  <figure class="chart instrument">
    <div class="instrument-head">${t('三路绳长差','Tendon length mismatch')}<span class="mono">ΔL / mm</span></div>
    <div class="chart-wrap">
      <div class="ticks mono"><span>7</span><span>5</span><span>3</span><span>1</span></div>
      <svg viewBox="0 0 540 224" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H540M0 64H540M0 128H540M0 192H540M0 224H540"/>
        ${plot}
        <path id="cursor" d="M539 0V224"/>
      </svg>
    </div>
    <div class="legend">${['A','B','C'].map((id,i)=>`<div class="line-${i}">${id} <output>${last[i+2].toFixed(2)}</output></div>`).join('')}</div>
    <label>${t('演示姿态','Model pose')} <output id="sample-index">${samples.length} / ${samples.length}</output>
      <input id="sample" type="range" min="0" max="${samples.length-1}" value="${samples.length-1}">
    </label>
    <script type="application/json" id="review-data">${JSON.stringify(samples)}</script>
    ${caption('P.02','前版 · 腕侧增量 − 指内缩短','Earlier model · Wrist extension − finger shortening')}
  </figure>
  </div>
</section>`;
const poses = [
  ['0°','一级居中，二级处于中位。此剖面显示掌盘与二级杠杆的间隙。','Both levers are centred. The section shows clearance between the secondary lever and palm.'],
  ['+13.02°','在此单轴工况下，二级杠杆开始接触掌盘。拉叉位置改变，接触角也会改变。','Approximate first contact with the palm in this single-axis case. The angle changes with fork position.'],
  ['+16°',`人为施加的越界姿态。二级件与掌盘重叠 ${review.overlap.toFixed(2)} mm³，剖面侵入约 1.48 mm。`,
    `Deliberate overtravel. The lever intersects the palm by ${review.overlap.toFixed(2)} mm³. Section penetration is about 1.48 mm.`],
];
const limits = `<section id="limits" class="night">
  <div class="shell block split">
    <div>
      ${heading(2,'R6 / STROKE LIMITS','工作终点与机械止挡','Stroke and hard stop')}
      <p>${t('导向座从起点移动 12 mm 到工作终点，再移动 1 mm 才到端面接触位置。13 mm 是机械保护位置。试装要先手推确认双轴没有卡滞，再测实际剩余间隙。','The carriage travels 12 mm to the working endpoint. The stop faces touch at 13 mm. The last millimetre is reserved for protection. A manual slide test will check binding and the remaining gap.')}</p>
      <p>${t('卷轮芯半径 11.7 mm。按订购的 Ø0.55 mm 绳单层贴合，收进 12 mm 主绳约需转动 57.4°。实际停点要按卷入量标定。','With a core radius of 11.7 mm and a single layer of the ordered 0.55 mm line, 12 mm of take-up corresponds to about 57.4°. Calibrate the stop using actual take-up.')}</p>
    </div>
    <figure class="r6-isolate"><img loading="lazy" src="r6-inside.webp" alt="R6 · 双轴导向和差动 / Guides and differential">${caption('R6','双轴导向与两级杠杆 · CAD','Twin guides and levers · CAD')}</figure>
  </div>
  <div class="shell block split prior-study">
    <figure class="section-view instrument">
      <div class="instrument-head">${t('二级杠杆 / 掌盘','Second stage / palm')} <span class="mono">X = −20.5 mm</span></div>
      <svg viewBox="-39 -29 78 50" fill-rule="evenodd" aria-hidden="true">
        <defs>
          <path id="palm" d="${review.section.palm}"/>
          <path id="lever" d="${review.section.lever}"/>
          <clipPath id="overlap"><use href="#palm" clip-rule="evenodd"/></clipPath>
        </defs>
        <path d="M-38 0H38M0 -27V19" class="axis"/>
        <use href="#palm" fill="#c6c7ca"/>
        <use href="#lever" id="moving" fill="#ff882f"/>
        <g clip-path="url(#overlap)"><use href="#lever" id="collision" fill="#ff3434"/></g>
        <circle id="locator" cx="-27.9" cy="0" r="3.3"/>
      </svg>
      <div class="poses">${poses.map(([value],i)=>`<button data-angle="${parseFloat(value)}" aria-pressed="${i===2}">${value}</button>`).join('')}</div>
      <div aria-live="polite">${poses.map(([,zh,en],i)=>`<p${i!==2?' hidden':''}>${t(zh,en)}</p>`).join('')}</div>
      ${caption('P.03','越界试件剖面 · 仅显示两个零件','Overtravel section · Two parts shown')}
    </figure>
    <div>
      ${kicker('12.13','JUNIPER / 2026')}<h3>${t('前版复盘 · 杠杆何时碰到掌盘？','Earlier model · When does the lever touch the palm?')}</h3>
      <p>${t('保存姿态没有发现正体积干涉。换一个条件，固定掌盘、拉叉回到起点、一级居中，只偏转二级杠杆，就能复现接触。切换剖面角度可查看接触位置。',
        'The saved pose showed no positive-volume interference. Hold the palm fixed, put the fork at its origin and centre the first lever. Rotating the second lever alone reproduces contact. Select an angle to inspect the section.')}</p>
      <p>${t('图中的 13.02° 是前版特定工况下的接触角，与 R6 的 13 mm 轴向止挡不同。R6 两级杠杆的组合偏角和释放后回中仍待试装。','The 13.02° contact angle belongs to the earlier geometry. The R6 axial stop is specified in millimetres. Combined lever motion and return to centre still need a physical check.')}</p>
      <div class="reference mono">ARM_Test_16deg.step &nbsp; / &nbsp; ${t('仅供检查','Diagnostic only')}</div>
    </div>
  </div>
</section>`;
const assembly = `<section id="assembly" class="block shell">
  ${heading(3,'R6 / FIRST FIT','图纸与实物的差异','What changed in the order?')}
  <div class="twins">
    <article>
      <h3>${t('折弯脚模型，直脚试样','Bent legs in CAD, straight legs on order')}</h3>
      <p>${t('六个关节都预留了 0.80 mm 簧脚槽。模型用 Ø0.50 mm 折弯脚扭簧，首批订购 Ø0.4 和 Ø0.5 mm 两种直脚试样。先测脚距、绕向和预紧，再检查松绳回位。','Each of the six joints has a 0.80 mm spring slot. CAD uses 0.50 mm bent-leg wire. The order includes 0.4 and 0.5 mm straight-leg samples. Check leg spacing, winding direction and preload before testing return.')}</p>
    </article>
    <article>
      <h3>${t('销轴各长 1 mm','Pins are 1 mm longer')}</h3>
      <p>${t('模型用 11 和 17 mm 销，实购为 12 和 18 mm。到货后先测卡簧槽位置，按轴向游隙选择垫片，再确认指节能自由转动。','The ordered 12 and 18 mm pins replace 11 and 17 mm pins in CAD. Measure the retaining grooves, shim to suit the actual end play and check free rotation.')}</p>
    </article>
  </div>
  <div class="estimate"><div><b class="mono">J1 / J2　·　0.25°</b><strong>261 + 301</strong></div>
    <p>${t('两关节分别扫描，绳到簧圈包络的最小间隙为 0.619 / 0.625 mm。计算使用 Ø0.6 mm 理想直绳和居中的折弯脚扭簧，未包含直脚变形、销轴偏心和打印误差。','Independent scans gave minimum tendon-to-coil clearances of 0.619 / 0.625 mm for J1 / J2. These assume a straight 0.6 mm line and centred bent-leg springs. Straight-leg deflection, pin eccentricity and print tolerances are excluded.')}</p>
  </div>
  <div class="prior-study">
    ${kicker('12.13','JUNIPER / 2026')}<h3>${t('前版复盘 · 卷轮与装配','Earlier model · Drum and assembly')}</h3>
  <div class="twins">
    <article>
      <figure class="drum ruled">
        <svg viewBox="0 0 480 216" aria-hidden="true">
          <path d="M104 108H376" stroke="currentColor" stroke-dasharray="6 4"/>
          <circle cx="168" cy="108" r="94.5"/><circle cx="312.252" cy="108" r="49.5"/>
          <path d="M262.5 108H262.752M262.626 108V33H321" fill="none" stroke="#bd4621" stroke-width="2"/>
          <text x="327" y="37" fill="#a4361b">0.0528 mm</text>
          <text x="145" y="113">Ø2.10</text><text x="290" y="113">Ø1.10</text>
        </svg>
        ${caption('P.04','卷轮局部尺寸示意 · mm','Drum detail · Dimensions in mm')}
      </figure>
      <h3>${t('卷轮薄壁与绕线轴止退','Drum wall and winder retention')}</h3>
      <p>${t('卷轮两孔之间最薄处仅 0.0528 mm。另做轴向检查时，排除绳索后，三根绕线轴均可向外抽出 10 mm。改版要分别处理孔位、反向止退与预紧锁定。',
        'The web between two holes narrows to 0.0528 mm. In a separate check without tendons, all three winders could move out by 10 mm. Hole placement, retention and locking the preload need separate revisions.')}</p>
    </article>
    <article>
      <figure class="photo"><img src="e-motor.webp" loading="lazy" alt="Actuator envelope">
        ${caption('P.05–06','候选执行器安装包络','Candidate actuator envelope')}</figure>
      <h3>${t('装得进去，还要能拧紧','Access after assembly')}</h3>
      <p>${t('13 个紧固点中有两处直线工具通道受阻。托架只按候选外形布置，输出端用圆柱简化。需重排安装顺序，复核电机尺寸、输出接口和线束出口。',
        'Two of 13 fastener paths are obstructed. The bracket follows a candidate housing with a cylindrical output placeholder. Review the assembly order, motor size, coupling and wiring clearance.')}</p>
    </article>
  </div>
  <div class="estimate"><div><b class="mono">${t('条件估算 · P.06','Conditional estimate · P.06')}</b><strong>0.236–0.386 N·m</strong></div>
    <p>${t('按三路总张力 33–54 N、卷轮有效半径 5 mm、总效率 0.70 估算。尚未计入回位、冲击和加速，持续保压温升也未实测。执行器未定型，不能据此推断抓取质量。',
    'Estimated for a combined tension of 33–54 N, a 5 mm effective radius and 0.70 overall efficiency. Return forces, shock and acceleration are excluded. Holding temperature is untested. Actuator selection and payload remain open.')}</p></div>
  </div>
</section>`;
const register = `<section id="issues" class="tint">
  <div class="shell block">
    ${heading(4,'JUNIPER / 2026.12.13','前版评审记录','Prior design review')}
    <p>${t(`以下 12 项保留了 12 月 13 日开放桁架 D 版的发现和当时的建议。该版重新导入的 119 个实体均有效，保存姿态下筛查 ${total} 对，未检出正体积干涉。下表不代表 R6 的验收进度。`,`These 12 findings and proposed actions refer to the 13 December Juniper D model. All 119 solids were valid on reimport. Screening ${total} pairs in the saved pose found no volume overlap. These are historical findings, separate from R6 acceptance.`)}</p>
    <div class="filters">${[['全部','All'],...phases].map(([zh,en],i)=>`<button data-filter="${i-1}" aria-pressed="${i===0}">${t(zh,en)} <b>${pad(issues.filter(([phase])=>!i || phase===i-1).length)}</b></button>`).join('')}</div>
    <div class="register">
      ${issues.map(([phase,title,finding,action],i)=>`<details data-phase="${phase}"${!i?' open':''}>
        <summary><b>${pad(i+1)}</b>${t(...title)}<small>${t(...phases[phase])}</small></summary>
        <div><p>${t(...finding)}</p><p><b>${t('下一步','Next step')}</b>${t(...action)}</p></div>
      </details>`).join('\n')}
    </div>
    <p class="source">${t('资料依据','Sources')} &nbsp; / &nbsp; ARM_Engineering_Review.pdf · ARM_Review_Evidence.zip · ${previousDate}</p>
    ${primary('index.html#validation','后续验证计划','Validation plan')}
  </div>
</section>${end(true)}`;

for (const [name, chunks] of [['index', [overview,motion,progress]], ['engineering',[scope,travel,limits,assembly,register]]]) {
  const path = 'public/cases/arm/' + name + '.html';
  const html = chunks.join('\n').replace(/[ \t]+$/gm,'');
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')).replaceAll('\r\n','\n') !== html) throw Error('Regenerate ' + path);
  } else await writeFile(path, html);
}
