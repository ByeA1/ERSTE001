import { readFile, writeFile } from 'node:fs/promises';
import { issues, phases } from '../content/arm-issues.mjs';

// Emit full bilingual HTML. Both the terminal bridge and standalone toolbar
// translate leaf nodes, so the content and figure labels work without a router.
const review = JSON.parse(await readFile('content/arm-review.json', 'utf8'));
const date = review.date.replaceAll('-', '.');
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
  ['scope','评审范围','Scope'], ['travel','绳长分析','Tendon travel'], ['limits','运动边界','Limits'],
  ['assembly','装配复核','Assembly'], ['issues','问题清单','Open issues'],
];
function start(isArchive) {
  const title = isArchive ? '工程档案 / Engineering Archive' : '三指自适应夹爪 / Adaptive Gripper';
  const desc = isArchive ? '三指夹爪的 STEP 几何检查、绳路与差动复核、装配问题和待验证事项。' : '独立机器人末端执行器研发。通过数字样机查看单执行器如何经两级差动驱动三根双关节手指。';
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
    <div><span data-rhine-logo aria-hidden="true"></span>${isArchive ? 'PROJECT A.R.M. &nbsp;/&nbsp; ENGINEERING' : 'ROBOTICS &nbsp;/&nbsp; 01'}</div>
    <a href="/" data-project-close data-project-local-navigation>${t('返回终端','Terminal')}</a>
    ${isArchive ? `<a class="return" data-project-local-navigation data-project-toolbar-action data-toolbar-zh="返回项目" data-toolbar-en="Back to project" data-toolbar-short-zh="项目" data-toolbar-short-en="Project" href="index.html" data-case>${t('返回项目','Project')}</a>` : ''}
    <div class="state">${t(isArchive?'工程评审':'数字样机 · 评审中',isArchive?'Design review':'Digital prototype · In review')}<time datetime="${review.date}">${date}</time></div>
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
const colors = [['A','深海钛金','Abyss'],['B','陶瓷白橙','Porcelain'],['C','石墨信号红','Graphite'],['D','松绿香槟','Juniper'],['E','石墨橙','Graphite orange']];
const inspection = [
  ['face','三指与双关节','Three articulated fingers','三根手指围绕掌盘布置，每指由近指节和远指节铰接。设计希望近节先闭合，接触后远节继续包络。这个顺序要在单指台架上确认。',
    'Each finger has a proximal and a distal link. The aim is for the proximal link to close first and the distal link to wrap around the object after contact. That sequence needs a single-finger test.'],
  ['truss','掌盘与腕部桁架','Palm and wrist truss','掌盘定位三处指根。三根开窗立柱将掌盘与上法兰连接起来，留出观察拉叉、销轴与分支腱绳的窗口。',
    'The palm locates the three finger roots. Three open struts join it to the upper flange, leaving the fork, pivots and tendon branches visible.'],
  ['inside','拉叉与两级杠杆','Fork and differential','主腱绳沿腕轴牵引拉叉，两根光轴引导直线运动。一级杠杆分出 A 指和双指组，二级杠杆再分配 B、C 两路行程。',
    'The main tendon pulls a fork along two guide rods. The first lever divides travel between A and a pair. A second lever splits the pair into B and C.'],
  ['motor','卷线轮与执行器托架','Drum and actuator mount','托架携带候选执行器，卷线轮收放主腱绳。模型只表达安装包络，输出接口、连续扭矩和线束空间还在复核。',
    'The bracket carries a candidate actuator. Its drum winds the input tendon. The CAD envelope is provisional while output coupling, continuous torque and wiring clearance are reviewed.'],
];
const steps = [
  ['单指台架','Single-finger rig','分别锁住一个关节，再让两节自由活动。测往返绳长、关节角、张力和迟滞，确认释放后复位。',
    'Lock each joint in turn, then release both. Measure tendon travel, joint angles, tension and hysteresis in both directions. Check return after release.'],
  ['腕部驱动台架','Wrist drive rig','依次阻挡一指、两指，再松开支绳，记录三路行程与张力。检查止挡、回中、防脱与预紧锁定。',
    'Block one and then two outputs, then slacken a branch. Measure travel and tension across all three. Check stops, centring, retention and preload locking.'],
  ['整机样机制造','Physical prototype','根据台架结果修订零件与接口，复核配合和工具路径，再制造、装配并低载联调。',
    'Revise components and interfaces from bench data. Recheck fits and tool access before building, assembling and running at low load.'],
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
      <p>${t('一个执行器如何让三根手指各自停在不同的位置？两级杠杆差动把主腱绳的行程分给三路输出。',
        'How can three fingers stop at different positions with just one actuator? Two lever differentials divide the travel of a single tendon among three outputs.')}</p>
      <div class="actions">${primary('engineering.html','工程档案','Engineering archive')}<a href="#motion">${play} ${t('运动演示','Motion study')}</a></div>
    </div>
    <figure class="plate">
      <div class="render">
        ${dial}
        <img id="hero" src="arm-E.webp" fetchpriority="high" alt="Project A.R.M. — CAD">
        <svg class="leaders" viewBox="0 0 460 405" aria-hidden="true">
          <path pathLength="1" d="M309 60 266 32H126"/>
          <path pathLength="1" d="M245 187 332 294H431"/>
          <path pathLength="1" d="M146 272 74 180H21"/>
          <circle cx="309" cy="60" r="4"/><circle cx="245" cy="187" r="4"/><circle cx="146" cy="272" r="4"/>
        </svg>
        <a class="tag a" href="#architecture" data-inspect="motor"><b>01</b>${t('单执行器','Actuator')}</a>
        <a class="tag b" href="#architecture" data-inspect="inside"><b>02</b>${t('两级差动','Differential')}</a>
        <a class="tag c" href="#architecture" data-inspect="face"><b>03</b>${t('双关节手指','Two links')}</a>
      </div>
      <figcaption class="finish"><span class="mono">CMF</span>
        ${colors.map(([id,zh,en])=>`<button data-color="${id}" aria-label="${zh} / ${en}" aria-pressed="${id==='E'}"><i></i>${t(zh,en)}</button>`).join('')}
      </figcaption>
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
    ${inspection.map(([name,zh,en],i)=>`<img loading="lazy" id="part-${name}" src="e-${name}.webp" alt="${zh} / ${en}"${i?' hidden':''}>`).join('')}
    <figcaption class="mono">CAD &nbsp; / &nbsp; <span id="part-number">01</span> — 04</figcaption>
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
      <p>${t('以偏心圆柱为例，拖动进度条或切换接触阶段，观察一根手指停下后，另两路如何继续运动。',
        'Scrub through closure around an offset cylinder. Watch how the remaining outputs move after the first finger stops.')}</p>
      <div class="demo-label mono">${target} ${t('数字样机运动示意','Digital motion study')} &nbsp; / &nbsp; Ø34 mm</div>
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
  <div class="row">${heading(3,'ENGINEERING DEVELOPMENT','从运动示意到工程复核','From motion to review')}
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
    <p>${t('开放桁架保留了观察杠杆和腱绳的窗口。工程评审采用松绿香槟 D 版。页面默认的石墨橙 E 沿用了同一套机械结构，只改变配色。圆弧外壳与折面护甲仅为外观研究。',
      'The open truss leaves the levers and tendons visible. The review covers Juniper D. The default Graphite orange E finish uses the same geometry. Halo and Facet are form studies only.')}</p>
  </div>
  <div class="twins">
    <article>
      <figure class="photo"><img src="e-truss.webp" alt="Wrist truss" loading="lazy"></figure>
      ${kicker('A','RETURN / STOPS')}
      <h3>${t('松绳之后，杠杆会停在哪里？','Where does the lever stop when slack?')}</h3>
      <p>${t('在拉叉起点、一级居中的条件下，二级偏转约 13.02° 就会碰到掌盘。要让机构可靠复位，还需设计独立止挡与回中结构。',
        'At the fork origin with the first lever centred, the second touches the palm at about 13.02°. Independent stops and a centring mechanism are still needed.')}</p>
      ${rail('engineering.html#limits','查看越界剖面','Inspect the section')}
    </article>
    <article>
      <figure class="photo"><img src="e-motor.webp" alt="Drum and mount" loading="lazy"></figure>
      ${kicker('B','DRUM / RETENTION')}
      <h3>${t('两个孔之间，还剩多少材料？','How much material remains between holes?')}</h3>
      <p>${t('卷轮前挡边两孔之间的净壁只有 0.0528 mm。静态干涉筛查无法发现这种问题，下一轮要重排孔位并复核卷轮及锁线结构。',
        'Only 0.0528 mm separates two holes in the drum flange. A collision check misses this issue. The next pass will revise the hole pattern and line lock.')}</p>
      ${rail('engineering.html#assembly','复核卷轮与装配','Review drum and assembly')}
    </article>
  </div>
</section>
<section id="validation" class="tint">
  <div class="block shell split">
    <div>
      ${heading(4,'VALIDATION & ROADMAP','验证到哪一步了？','What has been verified?')}
      <h3>${t('已完成 · 数字样机检查','Completed · Digital checks')}</h3>
      <p>${t('119 个实体重新导入后均有效。仅在保存姿态下筛查了 7,021 组零件对，未检出静态正体积干涉。全行程和实物性能仍需验证。',
        'All 119 solids were valid after reimport. Screening 7,021 pairs found no positive-volume interference in the saved pose. Full travel and physical performance remain unverified.')}</p>
      <h3>${t('进行中 · 结构优化','In progress · Mechanical revisions')}</h3>
      <p>${t('优先解决指内绳路、差动回中与限位、绕线轴防脱和卷轮薄壁。执行器尚未定型。',
        'Priorities are the internal tendon path, centring and stops, winder retention and drum wall thickness. Actuator selection remains open.')}</p>
      ${rail('engineering.html#issues','查看评审问题清单','Open the issue register')}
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
      <h2>${t('评审对象 · 开放桁架 01 / 松绿香槟 D','Review · Open truss 01 / Juniper D')}</h2>
      <p>${t('从 SolidWorks 的手指与差动组件，到加入导向、掌盘和驱动托架的整机数字样机。这次评审聚焦打样前仍需修改的结构。',
        'The SolidWorks finger and differential assemblies now sit in a digital prototype with guides, palm and drive mount. This review identifies changes needed before fabrication.')}</p>
      <div class="actions"><a class="primary" href="#travel">${t('开始阅读','Explore review')} ${icon('M12 3V21M4 13L12 21 20 13')}</a><a href="#issues">${t('问题清单','Open issues')} / ${issues.length}</a></div>
    </div>
    <figure class="plate archive-plate">
      ${dial}
      <img src="e-inside.webp" fetchpriority="high" alt="Two-stage differential — CAD">
      ${caption('FIG. 01', '腕部传动 · 石墨橙外观示意','Wrist drive · Graphite orange study')}
    </figure>
  </div>
  <div class="facts">
    ${[[review.valid+' / '+review.valid,'重新导入后几何有效的实体','Valid solids after reimport'],[total,'保存姿态下筛查的零件对','Pairs screened in the saved pose'],[0,'检出的静态正体积干涉','Positive-volume static interferences']].map(([n,zh,en])=>`<div><strong>${n}</strong>${t(zh,en)}</div>`).join('')}
  </div>
  <p class="scope-note">${t('检查仅覆盖这份 STEP 的保存姿态。全行程、夹持力、寿命和 100 g 提起目标均待验证。',
    'These results cover one saved STEP pose. Full travel, grip force, service life and the 100 g lift target remain unverified.')}</p>
  <div class="source mono">${date}　/　${review.source} <span>SHA-256 &nbsp; ${review.sha256.slice(0,12)}…</span></div>
${index(archive)}`;
const samples = review.samples;
const last = samples.at(-1);
const plot = [2,3,4].map((col,i) => {
  const points = samples.map(row=>[(row[0]/last[0]*540).toFixed(2),(224-row[col]*32).toFixed(2)].join(','));
  return `<polyline class="line-${i}" points="${points.join(' ')}"/>`;
}).join('');
const travel = `<section id="travel" class="block shell split">
  <div>
    ${heading(1,'TENDON TRAVEL','同一指姿，两种收绳量','One pose, two take-up estimates')}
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
    ${caption('P.02','腕侧增量 − 指内缩短 · 直穿假设','Wrist extension − finger shortening · Straight spans')}
  </figure>
</section>`;
const poses = [
  ['0°','一级居中，二级处于中位。此剖面显示掌盘与二级杠杆的间隙。','Both levers are centred. The section shows clearance between the secondary lever and palm.'],
  ['+13.02°','在此单轴工况下，二级杠杆开始接触掌盘。拉叉位置改变，接触角也会改变。','Approximate first contact with the palm in this single-axis case. The angle changes with fork position.'],
  ['+16°',`人为施加的越界姿态。二级件与掌盘重叠 ${review.overlap.toFixed(2)} mm³，剖面侵入约 1.48 mm。`,
    `Deliberate overtravel. The lever intersects the palm by ${review.overlap.toFixed(2)} mm³. Section penetration is about 1.48 mm.`],
];
const limits = `<section id="limits" class="night">
  <div class="shell block split">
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
      ${heading(2,'DIFFERENTIAL LIMITS','从静态间隙到运动边界','Clearance changes with motion')}
      <p>${t('保存姿态没有发现正体积干涉。换一个条件，固定掌盘、拉叉回到起点、一级居中，只偏转二级杠杆，就能复现接触。切换剖面角度可查看接触位置。',
        'The saved pose showed no positive-volume interference. Hold the palm fixed, put the fork at its origin and centre the first lever. Rotating the second lever alone reproduces contact. Select an angle to inspect the section.')}</p>
      <p>${t('这是为检查限位而构造的工况。松绳后能否到达该姿态，取决于实际回位力和约束。现阶段需要分别设计两级止挡，验证组合偏角及释放后回中。',
        'This is a deliberately imposed case. Return forces and constraints determine whether slack could produce it. Each stage needs stops, followed by tests of combined offsets and centring after release.')}</p>
      <div class="reference mono">ARM_Test_16deg.step &nbsp; / &nbsp; ${t('仅供检查','Diagnostic only')}</div>
    </div>
  </div>
</section>`;
const assembly = `<section id="assembly" class="block shell">
  ${heading(3,'ASSEMBLY REVIEW','从几何检查到装配','Beyond the collision check')}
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
</section>`;
const register = `<section id="issues" class="tint">
  <div class="shell block">
    ${heading(4,'OPEN ISSUES','评审问题清单','Open issues')}
    <div class="filters">${[['全部','All'],...phases].map(([zh,en],i)=>`<button data-filter="${i-1}" aria-pressed="${i===0}">${t(zh,en)} <b>${pad(issues.filter(([phase])=>!i || phase===i-1).length)}</b></button>`).join('')}</div>
    <div class="register">
      ${issues.map(([phase,title,finding,action],i)=>`<details data-phase="${phase}"${!i?' open':''}>
        <summary><b>${pad(i+1)}</b>${t(...title)}<small>${t(...phases[phase])}</small></summary>
        <div><p>${t(...finding)}</p><p><b>${t('下一步','Next step')}</b>${t(...action)}</p></div>
      </details>`).join('\n')}
    </div>
    <p class="source">${t('资料依据','Sources')} &nbsp; / &nbsp; ARM_Engineering_Review.pdf · ARM_Review_Evidence.zip · ${date}</p>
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
