import { readFile, writeFile } from 'node:fs/promises';
import registry from '../content/projects.json' with { type: 'json' };
import { gunzipSync } from 'node:zlib';
import { moduleOf, solids } from '../public/cases/arm/r6-scene.js';

// Bakes stable hit regions for the *same* orthographic plate used without WebGL.
// The flat camera matches arm-studio.py. No mesh or second render is needed on hover.
async function layoutRegions() {
  const data = gunzipSync(await readFile('public/cases/arm/r6-bodies.bin'));
  const { parts } = JSON.parse(await readFile('public/cases/arm/parts.json', 'utf8'));
  const bodies = solids(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), parts);
  const px = 3200 / 384.525;
  return bodies.map(({ geometry, userData: { pos, q } }, i) => {
    geometry.applyQuaternion(q).translate(...pos.toArray());
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const x = Math.floor(1600 + (min.x + 0.523) * px) - 2,
      y = Math.floor(983 - (max.y - 1.268) * px) - 2;
    return [
      x,
      y,
      Math.ceil(1600 + (max.x + 0.523) * px) + 2 - x,
      Math.ceil(983 - (min.y - 1.268) * px) + 2 - y,
      parts[i].partId,
      parts[i].instanceId,
      moduleOf(i),
    ];
  });
}
const regions = await layoutRegions();
const animateMechanisms = true;
const period = registry.projects.find((project) => project.id === 'arm').period;
const enText = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const t = (zh, en, tag = 'span') => `<${tag} data-zh="${enText(zh)}" data-en="${enText(en)}">${zh}</${tag}>`;
const img = (name, zh, en) => `<img src="plates/${name}.webp" loading="lazy" alt="${zh} / ${en}">`;
const label = (n, en) => `<div class="kicker"><i>${n}</i>${en}</div>`;
const btn = (id, icon, zh, en) =>
  `<button type="button" id="${id}" title="${zh} / ${en}" aria-label="${zh} / ${en}">${icon}</button>`;
const reset = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 1 5M4 4v7h7"/></svg>';
const modules = [
  [
    '两级杠杆差动',
    'Two-stage differential',
    'lever',
    '输入端拉动传动叉。一级杠杆的一端接一根分绳，另一端托住二级杠杆，再分出两路。某一路先绷紧时，支点两侧可以转动，把剩余行程留给另外两路。',
    'The fork pulls the first lever. One end takes a tendon and the other carries a second lever with two more branches. The levers can pivot when a branch tightens, leaving travel for the others.',
    'L1 + L2',
  ],
  [
    '单电机与腱绳',
    'Servo and tendon',
    'drive',
    'ST3215 系列舵机带动主卷线轮。主绳沿轮槽切线引出，穿过安装板中心孔，牵引腕内的传动叉。转动由此变成沿导向轴的直线位移。',
    'An ST3215 series servo turns the drum. The main tendon leaves the groove tangentially, passes through the mounting plate and pulls the fork along its guides.',
    'ST3215',
  ],
  [
    '近指节与远指节',
    'Two links per finger',
    'joints',
    '近指节绕指根轴 J1 摆动，远指节绕 J2 弯曲。一根分绳穿过两段指节，固定在指尖侧。近指节受阻后，远端仍有弯曲的自由度。',
    'The proximal link pivots at J1 and the distal link bends at J2. A single tendon runs through both links and terminates at the tip. The distal joint can still flex after the proximal link meets an object.',
    'J1 → J2',
  ],
  [
    '扭簧回位与限位',
    'Spring return and stops',
    'spring',
    '六个关节各放一只扭簧。松绳时，簧脚通过槽壁推动指节回位，端面限定转角。R6 将簧脚槽和绳孔分开，试装时要检查簧脚是否跳槽、腱绳是否擦碰簧圈。',
    'Each of the six joints has a torsion spring. Its legs bear on the slots to reopen the finger, while end faces limit travel. R6 separates the slots from the tendon holes. A trial fit must check leg retention and coil clearance.',
    'J2 / Ø 0.50',
  ],
  [
    '张紧与固定',
    'Tension and retention',
    'lock',
    '每路分绳单独调节。M2×3 紧定螺钉将绳尾压在横孔内。松开轴端螺钉，在杠杆叉口内转动绕线轴收掉余绳，再通过垫圈锁紧轴端。试拉前在孔口做记号，便于辨认滑移。',
    'Three winders set the initial branch lengths independently. An M2×3 set screw clamps the tail at the cross-hole. Loosen the end screw, turn the shaft in the lever fork to take up slack, then retighten against the washers. Marking the line at the hole will reveal slip during pull tests.',
    'M2 × 3',
  ],
  [
    '腕部支撑与导向',
    'Wrist and guides',
    'wrist',
    '三块 W65 支撑板连接指根盘和电机安装板。两根光轴为传动叉导向，一侧圆孔定位，另一侧腰孔给轴距偏差留出空间，降低装配后卡滞的风险。',
    'Three W65 struts connect the palm and motor plates. Two rods guide the fork. A round hole locates one side and a slot accommodates spacing variation on the other to reduce the risk of binding.',
    'W65 / P78',
  ],
];
const summaries = [
  [
    '一级杠杆分出一路，二级杠杆再分两路。先接触的一指停下时，杠杆偏转，其余两指继续闭合。',
    'One lever splits off one line, the next divides two. When a finger stops, pivoting levers let the others close.',
  ],
  [
    'ST3215 带动卷线轮，主绳沿轮槽切线穿过安装板，拉动传动叉。',
    'An ST3215 turns the drum. The tendon leaves tangentially and pulls the fork through the plate opening.',
  ],
  [
    '分绳穿过近指节，固定在远指节。J1 受阻后，J2 仍可弯曲。',
    'The line passes through the first link and anchors at the tip. J2 can still flex when J1 stops.',
  ],
  [
    '松绳后，簧脚抵住槽壁，推动关节回位。指节端面限制转角。',
    'As the tendon relaxes, the spring legs push against their slots to reopen the joint. End faces limit travel.',
  ],
  [
    '紧定螺钉压住绳尾。在杠杆叉口内转动绕线轴，收掉余绳，再锁紧轴端。',
    'A set screw holds the tail. Turn the winder in the lever fork to take up slack, then lock the shaft end.',
  ],
  [
    '双轴约束传动叉的移动方向。圆孔定位，腰孔为轴距偏差留出余量。',
    'Two rods guide the fork. A round hole locates it while a slot allows for rod spacing variation.',
  ],
];
const lockPhases = [
  ['松开轴端', 'Loosen'],
  ['转轴收绳', 'Take up slack'],
  ['压紧锁定', 'Lock'],
  ['松开轴端', 'Loosen'],
  ['退绕复位', 'Unwind'],
  ['锁回原位', 'Relock'],
];
const motionLabels = [
  [
    ['同步收绳', 'Pull together'],
    ['A 接触 · B、C 继续', 'A touches · B + C move'],
    ['B 接触 · C 继续', 'B touches · C moves'],
    ['三路贴合', 'All in contact'],
    ['松绳复位', 'Release'],
  ],
  [
    ['卷轮收绳', 'Wind in'],
    ['卷轮放绳', 'Pay out'],
  ],
  [
    ['指节伸展', 'Extend'],
    ['指节弯曲', 'Flex'],
  ],
  [
    ['松绳回位', 'Spring return'],
    ['关节弯曲', 'Joint flexion'],
  ],
  lockPhases,
  [
    ['传动叉上移', 'Fork rises'],
    ['传动叉回落', 'Fork returns'],
  ],
];
const branchPins = '<div class="pins" aria-hidden="true"><b>A</b><b>B</b><b>C</b></div>';
const timeline = [
  [
    '框架布局',
    'Frame layout',
    '用三块相同的弓形支撑板连接两盘，先确定差动机构在腕内的活动空间。',
    'Three matching struts join the plates and define a working space for the differential.',
  ],
  [
    '试配工装',
    'Fit gauges',
    '把光轴、铰轴和绕线轴的试孔集中在一块试孔板上，分别检查横孔与竖孔。',
    'A test plate groups bores for guides, pins and winders so horizontal and vertical prints can be checked separately.',
  ],
  [
    '双轴导向',
    'Twin guides',
    '调整传动连接件的圆孔和腰孔，利用腰孔长边补偿两根导向轴的间距偏差。',
    'Revised the round and slotted bores in the fork to accommodate guide spacing variation.',
  ],
  [
    '端面限位',
    'Joint stops',
    '同步修订指根盘和两段指节，加入双端面限位，重新布置三路绳孔。',
    'Revised the palm and both links together, adding end stops and relocating the three tendon paths.',
  ],
  [
    '传动对中',
    'Drive alignment',
    '将电机端与差动机构移回盘心，让三根绕线轴的出绳位置对准指根孔。',
    'Moved the drive and differential onto the plate centreline to align the three winders with the palm holes.',
  ],
  [
    '簧脚入槽',
    'Spring seats',
    '在指根与两段指节开槽，给折弯簧脚单独的落点。支撑板两端增加平垫。',
    'Cut dedicated seats for bent spring legs in the palm and both links. Added flat washers at both ends of each strut.',
  ],
];
const steps = [
  ['三指张开', 'Open'],
  ['主轮收绳', 'Take up slack'],
  ['A 指先接触', 'First contact at A'],
  ['杠杆偏转，重新分配行程', 'Levers redistribute travel'],
  ['B 指接触，C 指继续闭合', 'B touches, C keeps closing'],
  ['三指包络', 'Three contacts'],
  ['松绳回位', 'Release'],
];
// Reuse the R6 pad projections for the non-WebGL contact sheet.
const motion = JSON.parse(await readFile('public/cases/arm/motion.json', 'utf8'));
function contactSheet() {
  return [0, motion.fingers[0].hit, 1]
    .map((progress, k) => {
      const sample = motion.samples[Math.round(progress * (motion.samples.length - 1))];
      const pads = motion.fingers.map(({ theta, limit, tangent, hit, id }, i) => {
        const x = limit + sample[i * 4 + 3];
        return `<g transform="rotate(${-theta})"><path d="M58 ${-tangent} H${x}" stroke="${progress >= hit ? '#ff5a24' : '#ddd'}" stroke-width="5"/><circle cx="${x}" cy="${-tangent}" r="2.6" fill="#ff5a24"/></g>`;
      });
      return `<div><svg viewBox="-65 -65 130 130" aria-hidden="true"><circle r="60" stroke="#666" fill="none"/><polygon points="${motion.target.outline.map(([x, z]) => x + ',' + -z).join(' ')}" fill="#859ee1"/>${pads.join('')}</svg>${t(...steps[[0, 2, 5][k]])}</div>`;
    })
    .join('');
}
const html = `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f5f6f8"><title>Project A.R.M. V1 / 三指自适应夹爪</title>
<meta name="description" content="Project A.R.M. 三指欠驱动夹爪。观察 R6 装配、偏心抓取原理、腱绳几何与首版试制记录。">
<link rel="icon" href="/favicon.svg"><link rel="preload" href="plates/studio.webp" as="image">
<link rel="stylesheet" href="edition.css"></head>
<body data-project-ready="loading">
<div id="scroller" tabindex="0">
<main>
<section id="overview">
<div class="hero">
<div class="title">
<div class="kicker"><b class="mark"></b> ROBOTICS <em>/</em> V1 <em>·</em> R6</div>
<h1><small>PROJECT </small>A<b>.</b>R<b>.</b>M<b>.</b></h1>
<h2>三指自适应夹爪</h2><div class="subtitle">Adaptive Robotic Gripper</div>
${t('一台电机，三根手指，六个关节。', 'One motor, three fingers, six joints.', 'p')}
</div>
<div class="hero-figure">
<div class="orbit interactive" id="hero" tabindex="0" role="group" aria-label="旋转夹爪，使用方向键 / Rotate gripper with arrow keys">
<svg class="draft" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="175"/><g id="dial-scale"><circle cx="200" cy="200" r="185" pathLength="360" stroke-dasharray=".55 2.45" stroke-width="4"/><circle cx="200" cy="200" r="185" pathLength="360" stroke-dasharray=".8 14.2" stroke-width="10"/></g><g id="dial-arc" transform="rotate(-59 200 200)"><circle cx="200" cy="200" r="175" pathLength="360" stroke-dasharray="46 360" stroke-width="10"/><circle cx="200" cy="200" r="175" pathLength="360" transform="rotate(179 200 200)" stroke-dasharray="4 3 2 3 2 360" stroke-width="10"/></g><path d="M200 5V395M5 200H395" stroke-dasharray="7 3 1 3"/><path d="M200 10v12m0 356v12M10 200h12m356 0h12"/></svg>
<img src="plates/studio.webp" fetchpriority="high" alt="R6 三指夹爪完整装配 / Complete R6 gripper">
<svg class="leaders" viewBox="0 0 400 400" aria-hidden="true"><path d="M129 105H222L255 23H300 M320 262L207 336H129"/><circle cx="129" cy="105" r="3"/><circle cx="320" cy="262" r="3"/><text x="252" y="17">02 / DRIVE</text><text x="129" y="349">04 / J2</text></svg>
</div>
<div class="rotate-hint">${btn('float', 'Ⅱ', '暂停展示', 'Pause motion')}${btn('home', reset, '复位', 'Reset')}${t('拖动旋转', 'Drag to rotate')}</div>
</div></div>
<nav class="rail"><span>01 — 06</span>${[
  ['grasp', '自适应抓取', 'Grasp'],
  ['assembly', '装配探索', 'Assembly'],
  ['architecture', '核心机构', 'Mechanism'],
  ['iteration', '设计演进', 'Iterations'],
  ['validation', '制造与验证', 'Validation'],
]
  .map(([id, z, e], i) => `<a href="#${id}"><i>0${i + 2}</i>${t(z, e)}</a>`)
  .join('')}</nav>
</section>
<section id="grasp" class="night pad">
<div class="grasp-lead">
<div>${label('02', 'ADAPTIVE GRASP')}${t('一台电机，三种行程', 'One motor, three paths', 'h2')}</div>
${t('腕部的一台舵机通过腱绳带动六个关节，省去了各关节的独立驱动。抓取异形件时，A 指先碰到凸面，两级杠杆随之偏转。B 指贴合后，C 指还能继续闭合。松开主绳，扭簧让关节回位。', 'One servo in the wrist drives six joints through tendons. A touches the wide side of the part first. The two levers pivot, letting B close and then C reach the narrow side. Springs reopen the fingers on release. This is how the underactuated fingers adapt.', 'p')}
</div>
<div class="pair">
${[
  ['demo', 'palm', '异形件包络', 'Finger contact'],
  ['linkage', 'lever', '两级杠杆差动', 'Two-stage differential'],
]
  .map(
    ([id, plate, z, e], i) => `<figure>
<figcaption><i>0${i + 1}</i> ${t(z, e)}<small>${i ? 'L1 + L2' : 'J1 + J2'}</small></figcaption>
<div class="motion-art" id="${id}" role="img" aria-label="${z} / ${e}">${img(plate, z, e)}
<div class="pins" aria-hidden="true">${['A', 'B', 'C'].map((a) => '<b>' + a + '</b>').join('')}</div></div>
</figure>`,
  )
  .join('')}
</div>
<div class="travel-strips">${t('分绳行程', 'Tendon travel')}${['A', 'B', 'C'].map((id) => '<b>' + id + '<i></i></b>').join('')}</div>
<div class="sheet">${contactSheet()}</div>
<div class="transport">
<div class="now">${steps.map(([z, e], i) => `<span ${i ? 'hidden' : ''}><i>0${i + 1}</i>${t(z, e)}</span>`).join('')}</div>
<button id="play">${t('播放', 'Play')}</button>${btn('replay', reset, '重播', 'Replay')}
<input id="time" type="range" min="0" max="1000" value="0" aria-label="抓取进度 / Grasp progress">
<output for="time">0%</output></div>
<small>${t('原理示意 · 两幅图同步显示同一时刻。字母对应三路分绳，接触后变为橙色。关节耦合和直绳行程为几何近似，未模拟摩擦或抓取力。', 'Illustration · Matching letters trace each tendon across both views. Orange marks contact. Joint coupling and straight tendon spans are approximations. Friction and grip force are not simulated.')}</small>
</section>
<section id="assembly" class="pad">
${label('03A', 'EXPLORE THE ASSEMBLY')}
<div class="toolhead">${t('装配探索', 'Assembly explorer', 'h2')}
<div class="tabs">${[
  ['完整装配', 'Assembly'],
  ['爆炸视图', 'Exploded'],
]
  .map(([z, e], i) => `<button aria-pressed="${i === 0}">${t(z, e)}</button>`)
  .join('')}</div></div>
<div class="bench">
<div class="viewport"><div id="viewer" class="interactive" role="group" tabindex="0" aria-label="方向键旋转，加减键缩放，数字键选机构 / Arrows rotate, +/- zoom, 1–6 select">${img('assembly', 'R6 装配图', 'R6 assembly')}</div>
<div class="zoom">${btn('plus', '+', '放大', 'Zoom in')}${btn('minus', '−', '缩小', 'Zoom out')}${btn('reset', reset, '恢复视角', 'Reset view')}</div>
<div class="caption">R6 &nbsp; / &nbsp; CAD</div></div>
<aside><div class="modules">${modules.map(([z, e], i) => `<button aria-pressed="false"><i>0${i + 1}</i>${t(z, e)}</button>`).join('')}</div>
<div class="readout" aria-live="polite"><strong></strong><p></p></div>
<button id="clear" hidden>× &nbsp; ${t('取消选中', 'Clear selection')}</button>
</aside></div>
<div class="controls">${btn('cycle', 'Ⅱ', '暂停分解', 'Pause explosion')}<label for="spread">${t('爆炸程度', 'Explode')}</label><input id="spread" type="range" min="0" max="1000" value="0"><output for="spread">0%</output>
<button id="restore">${reset}${t('恢复整机', 'Restore assembly')}</button></div>
<small>${t('R6 结构示意。舵机保留为整件，挡圈按刚体展示，未模拟弹性变形。', 'R6 exploded illustration. The servo stays together. Clip flex is not simulated.')}</small>
<div id="process">
<div class="toolhead"><div>${label('03B', 'PARTS LAYOUT')}${t('零件平铺图', 'Parts layout', 'h2')}</div>
<a class="raw" href="plates/flat.webp" target="_blank" rel="noopener">${t('查看原图', 'Full resolution')} ↗</a></div>
<div data-regions="${enText(JSON.stringify(regions))}" id="tray" tabindex="0" role="group" aria-label="平铺零件，点选查看或用左右键浏览 / Pick parts or use left and right arrows">${img('flat', 'R6 零件平铺，一级与二级杠杆并排放置', 'R6 parts with both levers lying side by side')}</div>
<div class="tray-footer"><strong id="tray-name" aria-live="polite"></strong><div class="tray-tools">${btn('flat-prev', '←', '上一件', 'Previous part')}${btn('flat-next', '→', '下一件', 'Next part')}${btn('flat-clear', reset, '取消选中', 'Clear selection')}</div></div>
<p id="tray-note"></p></div>
</section>
<section id="architecture" class="pad" data-closeups="${animateMechanisms}">
${label('04', 'MECHANISM')}${t('从主绳到指尖', 'From drum to fingertip', 'h2')}
<div class="closeup-note">${t('R6 机构动作示意 · 非实测轨迹', 'R6 motion illustrations · Not measured trajectories')}</div>
<div class="mechanisms">${modules.map(([z, e, file, zh, en, spec], i) => `<article id="${i ? 'detail-' + i : 'eng-differential'}"><figure>${img(file, z, e)}<figcaption>${i === 0 ? '<span>' + spec + '</span>' + t('行程与转角 ×4', 'Travel & angles ×4') : spec}</figcaption>${i === 0 ? branchPins : ''}<div class="phase">${motionLabels[i].map(([zh, en]) => t(zh, en)).join('')}</div></figure><div><i>0${i + 1}</i>${t(z, e, 'h3')}${t(zh, en, 'p')}<div class="brief">${t(...summaries[i])}</div></div></article>`).join('')}</div>
<div id="travel"><div><div class="kicker">R6 / ${t('几何计算', 'GEOMETRY')}</div>${t('单指需要收多少绳？', 'How much line does one finger take up?', 'h3')}${t('拖动关节角度，比较两对绳孔之间的直线距离与初始值。J1 从 −15° 起算，J2 从 0° 起算。仅适用于三指同步、差动居中的几何估算。', 'Change the joint angles to compare straight spans between tendon holes against the starting angles of −15° at J1 and 0° at J2. Assumes synchronous fingers and a centred differential.', 'p')}</div>
<div class="gauge">${[1, 2].map((i, j) => `<label>J${i}<output></output><input type="range" id="r6-J${i}" min="${j ? 0 : -15}" max="${j ? 75 : 50}" step=".25" value="${j ? 41 : 10}"><output></output></label>`).join('')}
<div>${t('合计缩短', 'Total shortening')} <output id="r6-total"></output></div>
<div>${t('相对 12 mm 参考行程的余量', 'Remaining within 12 mm reference')} <output id="r6-margin"></output></div></div></div>
</section>
<section id="iteration" class="pad">
<div>${label('05', 'DESIGN ITERATION')}${t('六次机械修订', 'Six revisions', 'h2')}<small>V1 &nbsp; / &nbsp; ${period}</small></div>
<ol>${timeline.map(([z, e, zh, en], i) => `<li><i>R${i + 1}</i>${t(z, e, 'h3')}${t(zh, en, 'p')}</li>`).join('')}</ol></section>
<section id="validation" class="night pad">
<div>${label('06', 'PROTOTYPING & VALIDATION')}${t('首版试制', 'First build', 'h2')}
${t('机械和工装设计已完成。2026 年 12 月 16 日，首批打印件与配件已下单。现有记录止于试装前。', 'Mechanical and fixture designs are complete. The first prints and hardware were ordered on 16 December 2026. Assembly has yet to be documented.', 'p')}
<figure>${img('prints', '19 件打印件的 CAD 排布', 'CAD layout of the 19 prints')}<figcaption>${t('打印清单 · 11 种，共 19 件', 'Print list · 11 types, 19 pieces')} / CAD</figcaption></figure></div>
<div class="checks">
${[
  [
    'CAD 静态检查',
    'Static CAD checks',
    '差动行程 0、12、13 mm 三个姿态未检出体积重叠。只检查了这三个位置，尚未验证全程联动。',
    'The CAD checks found no volume overlap at 0, 12 and 13 mm of differential travel. Coupled motion over the full stroke remains unverified.',
  ],
  [
    '单指试装',
    'Single-finger fit',
    '先核收打印件、清理簧脚槽，试穿销再穿绳。CAD 使用折弯脚扭簧，实购直脚样件和替代销轴需单独试配。',
    'Inspect the prints and clear the slots. Fit the pins before threading the line. CAD shows bent spring legs. Straight-leg samples and substitute pins need a separate fit check.',
  ],
  [
    '驱动联调',
    'Drive commissioning',
    '待单指回弹顺畅后，再装齐三指、调平分绳，低速检查收放绳、限位和松绳回位。',
    'Once one finger returns freely, assemble all three, balance the branches and check winding, stops and release at low speed.',
  ],
  [
    '100 g 提起目标',
    '100 g lift target',
    '计划用已知质量的物体验证稳定抓取与提起，记录姿态和滑移。尚无整机负载实测结果。',
    'The planned test uses a known mass and records orientation and slip during a stable grasp and lift. Measured payload is still unknown.',
  ],
]
  .map(([z, e, zh, en], i) => `<div><i>0${i + 1}</i>${t(z, e, 'h3')}${t(zh, en, 'p')}</div>`)
  .join('')}</div>
</section></main>
<footer>PROJECT A.R.M. &nbsp; / &nbsp; V1 <span>${period}</span><a href="#overview">${t('回到顶部', 'Back to top')} ↑</a></footer>
</div><script type="module" src="edition.js"></script></body></html>`;
const redirect = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Project A.R.M.</title>
<script>
const page=new URL("index.html",location.href);
page.search=location.search;
const routes={'eng-differential':'eng-differential',scope:'grasp',travel:'travel',assembly:'assembly',motion:'grasp',model:'assembly',limits:'iteration',issues:'iteration',tests:'validation','prior-travel':'iteration',collision:'iteration',locator:'assembly',palm:'detail-5',lever:'eng-differential',overlap:'iteration','r6-J1':'travel','r6-J2':'travel'};
const section=location.hash.slice(1);
page.hash=Object.hasOwn(routes,section)?routes[section]:'architecture';
location.replace(page.href);
</script></head><body><a href="index.html#architecture">Project A.R.M. / 核心机构</a></body></html>`;
for (const [name, body] of [
  ['index', html],
  ['engineering', redirect],
]) {
  const file = `public/cases/arm/${name}.html`;
  if (process.argv.includes('--check')) {
    if ((await readFile(file, 'utf8')).replaceAll('\r\n', '\n') !== body + '\n')
      throw Error('Run node scripts/build-arm-pages.mjs');
  } else await writeFile(file, body + '\n');
}
