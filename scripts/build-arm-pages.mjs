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

const target = icon('M12 1V7M12 17V23M1 12H7M17 12H23M12 4A8 8 0 1 1 11.99 4');
import {show} from './arm-show.mjs';
const archive = [
  ['scope','首版试制','First build'], ['eng-differential','设计与传动','Design'], ['travel','绳长分析','Tendon travel'], ['limits','运动边界','Limits'],
  ['assembly','装配复核','Assembly'], ['issues','前版评审','Prior review'],['tests','试验记录','Tests'],
];
function start() {
  const title = 'V1 工程档案 / Engineering Archive';
  const desc = 'Project A.R.M. R6 首版试制。查看收绳量、限位、扭簧间隙、试装计划和前版评审。';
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
<body class="archive">
<div id="scroller" tabindex="0">
<main>
<section class="opening shell" id="scope">
  <header class="mast mono">
    <div><span data-rhine-logo aria-hidden="true"></span>PROJECT A.R.M.<span class="mast-section">/ ENGINEERING</span></div>
    <a href="/" data-project-close data-project-local-navigation>${t('返回终端','Terminal')}</a>
    <a class="return" data-project-local-navigation data-project-toolbar-action data-toolbar-zh="返回项目" data-toolbar-en="Back to project" data-toolbar-short-zh="项目" data-toolbar-short-en="Project" href="index.html" data-case>${t('返回项目','Project')}</a>
    <div class="state">${t('R6 · 已下单，待装配','R6 · Ordered, unassembled')}<time datetime="${orderDate}">${date}</time></div>
  </header>`;
}
function index(items) {
  return `</section>
  <nav class="sequence" aria-label="章节 / Chapters"><div class="shell">
    ${items.map(([id,zh,en],i) => `<a href="#${id}"${!i ? ' aria-current="location"' : ''}><b>${pad(i)}</b>${t(zh,en)}</a>`).join('\n    ')}
  </div></nav>`;
}
function end() {
  return `</main>
  <footer class="shell"><span class="mono">PROJECT A.R.M. &nbsp;/&nbsp; ${date}</span>
    <a href="#tests">${t('查看验证计划','Validation plan')} ${arrow}</a>
    <a href="#scope">${t('回到顶部','Top')} ↑</a>
  </footer>
</div>
<script type="module" src="./reader.js"></script>

</body></html>
`;
}
const kicker = (num,en) => `<div class="kicker mono"><b>${num}</b>${en}</div>`;
const caption = (id,zh,en) => `<figcaption><b>${id}</b> ${t(zh,en)}</figcaption>`;
const heading = (i,name,zh,en) => `${kicker(pad(i),name)}<h2>${t(zh,en)}</h2>`;
const primary = (url,zh,en) => `<a class="primary" href="${url}">${t(zh,en)} ${arrow}</a>`;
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
const dial = `<svg class="dial" viewBox="0 0 600 600" aria-hidden="true" fill="none" stroke="currentColor">
  <circle cx="300" cy="300" r="238" stroke-width="1.4"/>
  <circle cx="300" cy="300" r="248" stroke-width="9" stroke-dasharray="1.65 6.466"/>
  <circle cx="300" cy="300" r="261" stroke-width="2" stroke-dasharray="148 57"/>
  <circle cx="300" cy="300" r="270" stroke-width="11" stroke-dasharray="82 342"/>
  <path stroke-width="4" d="M300 16v35M300 549v35M16 300h35M549 300h35"/>
</svg>`;

const previousMotion = `<section id="motion" class="night">
  <div class="shell block split">
    <div class="simulation">
      <div id="model"><img hidden data-src="e-inside.webp" alt="Wrist differential"></div>
      <div class="transport"><button id="play" aria-label="播放 / Play">▶</button><input type="range" min="0" max="1000" value="0" aria-label="演示进度 / Motion progress"><button id="reset" aria-label="复位 / Reset">↺</button></div>
      <div class="modes">${[['整机','Assembly'],['透视腕部','Inside wrist'],['指尖视角','Fingertips']].map((label,i)=>`<button aria-pressed="${!i}">${t(...label)}</button>`).join('')}</div>
      <div class="stages">${[['张开','Open'],['A 接触','A stops'],['B 接触','B stops'],['C 接触','C stops']].map(([zh,en],i)=>`<button data-pose="${i}" aria-pressed="${i===0}">${t(zh,en)}</button>`).join('')}</div>
    </div>
    <div class="controls">
      ${kicker('D','JUNIPER / 2026.12.13')}<h3>${t('前版差动演示','Earlier differential study')}</h3>
      <p>${t('这是改版前的数字样机，读数仅对应旧构型。以偏心圆柱为例，拖动进度条或切换接触阶段，观察一根手指停下后，另两路如何继续运动。',
        'This study uses the earlier geometry and its original values. Scrub through closure around an offset cylinder. Watch how the remaining outputs move after the first finger stops.')}</p>
      <div class="demo-label mono">${target} ${t('12.13 前版运动示意','13 DEC · Earlier model')} &nbsp; / &nbsp; Ø34 mm</div>
      <p class="note" id="status" aria-live="polite"></p>
      <div class="read">${t('演示收绳','Model take-up')} <b id="prior-travel">0.00 mm</b>${t('卷轮转角','Drum')} <b id="turn">0.0°</b></div>
      <div class="channels">${['A','B','C'].map(id=>`<div>${id}<meter min="0" max="9" aria-label="${id}"></meter><output></output></div>`).join('')}</div>
      <small>${t('拖动模型旋转，双击恢复视角。A、B、C 为绕线轴的演示位移。关节按假设联动，未求解绳索弹性和抓持力。所有读数仅供观察运动关系。',
        'Drag to rotate. Double-click to reset. A, B and C show simulated winder travel. This assumed joint coupling omits elasticity and grip force. The readings are illustrative only.')}</small>
      ${rail('engineering.html#travel','为何收绳量仍需标定','Why the travel needs calibration')}
    </div>
  </div>
</section>`;

const scope = `${start()}
  <div class="hero">
    <div class="backplate" aria-hidden="true"><i></i></div>
    <div class="intro">
      ${kicker('00','V1 / R6　·　ZHANG LINGFENG')}
      <h1>${t('工程档案','Engineering archive')}</h1>
      <h2>${t('三指欠驱动夹爪的结构设计与验证','Design and verification of a three-finger underactuated gripper')}</h2>
      <p>${t('张凌峰 · 第一版机械与工装设计完成。单台舵机通过两级杠杆和三路腱绳驱动六个关节。首批零件于 12 月 16 日下单，待装配与实测。','The mechanical design and fixture are complete. One servo drives six joints through two levers and three tendons. Parts ordered on 16 December await assembly and testing.')}</p>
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
const design = `<section class="shell block" id="eng-differential">
${heading(1,'V1 / DIFFERENTIAL','一根主绳，怎样分成三路？','How does one line split into three?')}
<div class="split">
<div><p>${t('卷线轮收紧主绳，拉叉沿两根光轴上移。一级杠杆的一端牵引 C 指，另一端带着二级杠杆运动。二级杠杆再把行程分给 A、B 两指。','The drum pulls the fork along two guides. One end of the primary lever pulls C. The other moves a second lever that splits travel between A and B.')}</p>
<p>${t('A 指先接触时，二级杠杆可以偏转，让 B 指继续闭合。关节力矩取决于绳张力与当时的垂直力臂。扭簧预紧、孔口摩擦和姿态都会改变各指的闭合次序，三路张力未必相等。','When A meets the object, the second lever tilts so B can keep moving. Torque depends on tendon tension and the perpendicular moment arm. Spring preload, guide friction and pose affect closure order and tension balance.')}</p></div>
<figure class="lever"><svg viewBox="0 0 430 235" role="img" aria-label="主绳经两级杠杆分至 C 和 A、B 三指">
<path d="M216 12V70M60 70V196M295 70V133M213 133V196M377 133V196" fill="none" stroke="#25282a" stroke-width="3"/>
<path d="M60 70H295M213 133H377" stroke="#ba4307" stroke-width="13"/>
<g stroke="#111" stroke-width="4" fill="#d1ff32"><circle cx="216" cy="70" r="8"/><circle cx="295" cy="133" r="8"/></g>
<g font-family="monospace" font-weight="bold" font-size="17"><text x="232" y="27">IN ↑</text><text x="88" y="54">L1</text><text x="227" y="116">L2</text><text x="55" y="221">C</text><text x="208" y="221">A</text><text x="372" y="221">B</text></g></svg>
${caption('FIG. 02A','黄绿点为输入支点。示意图未按比例绘制。','Lime marks the input pivots. Diagram not to scale.')}</figure></div>
<div class="record">${[
['2026.11.12','立项','Kickoff','从两指构想出发，目标是稳定提起 100 g 物体。','An initial two-finger concept aimed at a stable 100 g lift.'],
['2026.12.06','改为三指','Three fingers','用三处接触包络物体，保留单电机驱动，增加第二级杠杆。','Three contact regions and a second lever retain the single motor.'],
['2026.12.13','Juniper D','Juniper D','旧版评审发现绳长不一致、极限姿态干涉和绕线轴止退问题，详见前版评审。','Review identified travel mismatch, end-pose interference and winder retention risks.'],
['2026.12.16','V1 · R6','V1 · R6','双轴导向与外弓支撑进入首版试制。首件需检查拉叉回中、绕线轴锁紧及装配通道。','Twin guides and bowed supports entered the first build. Check fork centring, winder locks and tool access.']
].map(([date,z,e,a,b])=>`<div><b>${date}</b><strong>${t(z,e)}</strong><p>${t(a,b)}</p></div>`).join('')}</div>
<figure class="inventory"><a href="fallback/layout.webp"><img loading="lazy" src="fallback/layout.webp" alt="R6 同比例铺散 / R6 orthographic layout"></a>
${caption('FIG. 02B','R6 同比例铺散 · 98 个 STEP 实体，含舵机内部件，不含软绳。点击打开原图。','98 R6 solids, including servo internals and excluding soft tendons. Open full size.')}</figure>
<div class="twins">${inspection.map(([key,z,e,a,b])=>`<article><figure class="photo"><img loading="lazy" src="r6-${key}.webp" alt="${z} / ${e}"></figure><h3>${t(z,e)}</h3><p>${t(a,b)}</p></article>`).join('')}</div>
</section>`;
const tests=`<section class="shell block" id="tests">
${heading(6,'R6 / TEST LOG','装配与试验记录','Assembly and test log')}
<p>${t('截至 2026 年 12 月 17 日，机械设计已完成。当前选型为 ST3215-C018（12 V），主绳一根、支绳三根。实购绳径为 0.55 mm。以下为试验计划，尚无实物抓取结果。','17 December 2026. Mechanical design complete. Selected drive: ST3215-C018 (12 V), one main and three branch tendons, 0.55 mm line ordered. These tests are planned. No physical grip results yet.')}</p>
<div class="record">${steps.map(([z,e,a,b],i)=>`<div><b>R6 / 0${i+1}</b><strong>${t(z,e)}</strong><p>${t(a,b)}</p></div>`).join('')}</div>
<p>${t('首次负载测试前，先确定提升高度、保持时间、重复次数和成功判据。每次记录物体材质、质量、偏心距、接触顺序、滑移量和释放情况，保留同版视频。','Define lift height, hold time, repetitions and pass criteria before loading. Record material, mass, offset, contact order, slip and release. Keep video tied to the tested revision.')}</p>
</section>${end()}`;

const samples = review.samples;
const last = samples.at(-1);
const plot = [2,3,4].map((col,i) => {
  const points = samples.map(row=>[(row[0]/last[0]*540).toFixed(2),(224-row[col]*32).toFixed(2)].join(','));
  return `<polyline class="line-${i}" points="${points.join(' ')}"/>`;
}).join('');
const travel = `<section id="travel" class="shell">
  <div class="block split">
    <div>
      ${heading(2,'R6 / TENDON TRAVEL','12 mm 行程够用吗？','Is 12 mm enough?')}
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
    ${rail('index.html#motion','查看 R6 爆炸装配','Explore R6 assembly')}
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
      ${heading(3,'R6 / STROKE LIMITS','工作终点与机械止挡','Stroke and hard stop')}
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
  ${heading(4,'R6 / FIRST FIT','图纸与实物的差异','What changed in the order?')}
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
      <figure class="photo"><img src="r6-motor.webp" loading="lazy" alt="R6 · Servo and drum">
        ${caption('R6','改版后的舵机与主轮','Revised servo and drum')}</figure>
      <h3>${t('从工具避让到双接口支架','Access and the new bracket')}</h3>
      <p>${t('前版 13 个紧固点中，有两处工具通道受阻。图中的 R6 支架已让出双接口位置，实际插头卡扣、线束弯折与拧紧空间仍需试装确认。','Two of the 13 tool paths were blocked in the earlier design. The R6 bracket shown here clears both sockets in CAD. Latches, cable bends and tool access still need a fit check.')}</p>
    </article>
  </div>
  <div class="estimate"><div><b class="mono">${t('条件估算 · P.06','Conditional estimate · P.06')}</b><strong>0.236–0.386 N·m</strong></div>
    <p>${t('按三路总张力 33–54 N、卷轮有效半径 5 mm、总效率 0.70 估算。尚未计入回位、冲击和加速，持续保压温升也未实测。执行器未定型，不能据此推断抓取质量。',
    'Estimated for a combined tension of 33–54 N, a 5 mm effective radius and 0.70 overall efficiency. Return forces, shock and acceleration are excluded. Holding temperature is untested. Actuator selection and payload remain open.')}</p></div>
  </div>
</section>`;
const register = `<section id="issues" class="tint">
  <div class="shell block">
    ${heading(5,'JUNIPER / 2026.12.13','前版评审记录','Prior design review')}
    <p>${t(`以下 12 项保留了 12 月 13 日开放桁架 D 版的发现和当时的建议。该版重新导入的 119 个实体均有效，保存姿态下筛查 ${total} 对，未检出正体积干涉。下表不代表 R6 的验收进度。`,`These 12 findings and proposed actions refer to the 13 December Juniper D model. All 119 solids were valid on reimport. Screening ${total} pairs in the saved pose found no volume overlap. These are historical findings, separate from R6 acceptance.`)}</p>
    <details class="history">
      <summary>${t('12 月 13 日前版运动演示','Motion study · 13 December')}</summary>
      ${previousMotion}
    </details>
    <div class="filters">${[['全部','All'],...phases].map(([zh,en],i)=>`<button data-filter="${i-1}" aria-pressed="${i===0}">${t(zh,en)} <b>${pad(issues.filter(([phase])=>!i || phase===i-1).length)}</b></button>`).join('')}</div>
    <div class="register">
      ${issues.map(([phase,title,finding,action],i)=>`<details data-phase="${phase}"${!i?' open':''}>
        <summary><b>${pad(i+1)}</b>${t(...title)}<small>${t(...phases[phase])}</small></summary>
        <div><p>${t(...finding)}</p><p><b>${t('下一步','Next step')}</b>${t(...action)}</p></div>
      </details>`).join('\n')}
    </div>
    <p class="source">${t('资料依据','Sources')} &nbsp; / &nbsp; ARM_Engineering_Review.pdf · ARM_Review_Evidence.zip · ${previousDate}</p>
    ${primary('#tests','后续验证计划','Validation plan')}
  </div>
</section>`;

for (const [name, chunks] of [['index', [show(t)]], ['engineering',[scope,design,travel,limits,assembly,register,tests]]]) {
  const path = 'public/cases/arm/' + name + '.html';
  const html = chunks.join('\n').replace(/[ \t]+$/gm,'');
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')).replaceAll('\r\n','\n') !== html) throw Error('Regenerate ' + path);
  } else await writeFile(path, html);
}
