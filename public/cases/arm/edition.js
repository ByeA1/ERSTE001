import { modelDialog } from './model-dialog.js';
import { beginDrag, dragTo, coast, tweenCamera, advanceCamera } from './orbit-motion.js';
import { RenderFrameLimiter } from '../shared/render-frame.js';
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const root = document.documentElement,
  scroll = $('#scroller'),
  limiter = new RenderFrameLimiter();
const tr = (zh, en) => (root.lang.startsWith('en') ? en : zh);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const touchLayout = matchMedia('(any-pointer: coarse)');
const tabs = all('.tabs button'),
  modules = all('.modules button'),
  spread = $('#spread'),
  time = $('#time');
const create = (host) => ({
  host: typeof host === 'string' ? $(host) : host,
  u: 0,
  yaw: 0,
  pitch: 0,
  zoom: 1,
  group: -1,
  chosen: -1,
  grip: 0,
  dirty: true,
  visible: false,
});
const hero = create('#hero'),
  demo = create('#demo'),
  linkage = create('#linkage'),
  view = create('#viewer'),
  tray = { host: $('#tray'), chosen: -1 },
  states = [hero, demo, linkage, view];
const featureEnabled =
  $('#architecture').dataset.closeups === 'true' &&
  new URLSearchParams(location.search).get('mechanisms') !== 'static';
const architecture = $('#architecture');
architecture.classList.toggle('motion-edition', featureEnabled);
const closeups = featureEnabled
  ? all('.mechanisms figure').map((host, detailIndex) => ({
      ...create(host),
      detailIndex,
      elapsed: 0,
      previous: 0,
    }))
  : [];
states.push(...closeups);
function stopDetail(s) {
  s.previous = 0;
  s.surface?.remove();
  s.surface = null;
  s.host.classList.remove('live');
}
let closeupStatus = 'idle';
async function loadDetails() {
  closeupStatus = 'loading';
  try {
    const { createCloseups } = await import('./mechanism-motion.js');
    if (ended || !studio) return;
    studio.installCloseups(createCloseups);
    closeupStatus = 'ready';
    refresh();
  } catch (e) {
    closeupStatus = 'failed';
    architecture.classList.remove('motion-edition');
    console.warn('R6 static close-ups', e);
  }
}
function tickDetails(now) {
  let next = Infinity;
  for (const s of closeups) {
    if (!s.visible || s.failed || !motionAllowed()) continue;
    if (closeupStatus === 'idle') loadDetails();
    if (closeupStatus !== 'ready') continue;
    const dt = s.previous ? now - s.previous : 0;
    const interval = low ? 50 : 32;
    if (!s.previous || dt >= interval - 1 || s.dirty) {
      s.elapsed = (s.elapsed + Math.min(dt, 100)) % 8400;
      s.previous = now;
      s.dirty = true;
    }
    next = Math.min(next, interval - (now - s.previous) - 9);
  }
  return next;
}

let active = true,
  low = false,
  reduced = false,
  studio,
  loading = false,
  fallback = false,
  raf = 0,
  transition,
  playing = !reduce.matches,
  last = 0,
  percent = 0,
  ended = false;
const files = ['assembly', 'explode'];
function partNote(id, i) {
  if (id === 'M78')
    return tr(
      '电机板承接舵机支架。主绳从中心孔穿过，三块支撑板把驱动端和指根盘连成一体。',
      'The motor plate carries the servo bracket. The central opening passes the main tendon, and the struts join this plate to the palm.',
    );
  if (id === 'P78')
    return tr(
      '指根盘连接三个 J1 铰座。每路分绳从独立的导绳孔穿出，绳孔旁的槽用来安放扭簧静脚。',
      'The palm carries all three J1 hinges. Separate holes route the tendons alongside seats for the fixed spring legs.',
    );
  if (id === 'L1')
    return tr(
      '一级杠杆将传动叉的牵引分给一路分绳和二级支点。先接触的一路受阻时，杠杆仍能绕销轴摆动。',
      'The first lever divides the pull between one tendon and the second pivot. It can tilt about its pin as a branch meets resistance.',
    );
  if (id === 'L2')
    return tr(
      '二级杠杆随一级支点移动，两端各接一路分绳。两指接触时间不同，杠杆的转动为它们留出不同的收绳量。',
      'The second lever travels with its pivot on the first. Each end takes one line, allowing different travel as the fingers touch in sequence.',
    );
  if (id === 'fork')
    return tr(
      '主绳牵引传动叉沿光轴移动，叉口通过销轴连接一级杠杆，把直线运动送入差动机构。',
      'The main line pulls the fork along the guide rods. A pin across its jaws couples the sliding input to the first lever.',
    );
  if (id.endsWith(' pin'))
    return tr(
      '销轴确定铰接运动的轴线。试装要确认穿销顺畅、挡圈就位，并检查关节转动时是否卡滞。',
      'The pin defines the pivot axis. Check insertion, clip seating and freedom of rotation during trial assembly.',
    );
  if (id.endsWith(' clip'))
    return tr(
      '挡圈用于限制销轴轴向窜动。试装时要确认挡圈完全入槽，摆动时不碰到相邻结构。',
      'The retaining clip keeps its pin from sliding out. Check that it seats in the groove and clears the adjacent link.',
    );
  if (id === 'M2×3')
    return tr(
      i < 40
        ? '远指节内的紧定螺钉压住绳尾，将分绳的拉力传到指端。'
        : '绕线轴横孔中的紧定螺钉压住绳尾，调节后需检查是否滑移。',
      i < 40
        ? 'The distal set screw holds the tendon end so its tension reaches the fingertip.'
        : 'The set screw at the winder cross-hole retains the line. Check for slip after adjustment.',
    );
  if (i >= 4 && i <= 15)
    return tr(
      '支撑板两端通过 M3 螺钉锁紧，螺钉头与盘面之间各放一片平垫。试装时检查垫片是否贴平。',
      'M3 screws secure the struts at both ends. A flat washer sits below each head. Check for full seating against the plate.',
    );
  if (i >= 76 && i <= 83)
    return tr(
      'M3 螺钉和螺母把支架固定到电机板。安装舵机前要确认紧固件不高出安装面。',
      'M3 screws and nuts hold the bracket to the motor plate. Check clearance beneath the servo before fitting it.',
    );
  return '';
}
function partTitle(i) {
  const part = studio?.table[i] ?? (regions[i] && { partId: regions[i][4] });
  const names = {
    'J1 link': '近指节',
    'J2 link': '远指节',
    'J1 spring': '指根扭簧',
    'J2 spring': '指间扭簧',
    fork: '传动叉',
    drum: '主卷线轮',
    winder: '绕线轴',
    L1: '一级杠杆',
    L2: '二级杠杆',
    P78: '指根盘',
    M78: '电机安装板',
    W65: '支撑板',
    bracket: '舵机支架',
    horn: '舵盘',
    'servo motor': '电机',
    'servo output': '输出轴',
    'end cap': '端盖',
    'servo PCB': '电路板',
    'Ø3×70': '导向轴',
    'finger clip': '指节挡圈',
    'lever clip': '杠杆挡圈',
    'spring washer': '弹垫',
    'horn washer': '舵盘垫片',
  };
  const id = part?.partId || '';
  const name =
    names[id] ||
    id
      .replace(' pin', ' 销轴')
      .replace(' washer', ' 平垫')
      .replace(' nut', ' 螺母')
      .replace(' head', ' 螺钉')
      .replace('servo housing', '舵机外壳');
  return tr(name, id);
}
function info() {
  const { group, chosen } = view,
    part = studio?.table[chosen];
  trayInfo();
  $('#clear').hidden = group < 0;
  modules.forEach((b, i) => b.setAttribute('aria-pressed', i === group));
  $('.readout strong').textContent =
    group < 0
      ? fallback
        ? tr('静态分解图', 'Static plates')
        : tr('自由观察', 'Inspect in 3D')
      : (part ? part.instanceId + ' · ' + partTitle(chosen) + ' / ' : '') +
        modules[group].querySelector('span').textContent;
  $('.readout p').textContent =
    group < 0
      ? fallback
        ? tr(
            '当前无法加载三维视图。选择机构查看局部渲染。',
            '3D unavailable. Select a mechanism for a detail render.',
          )
        : view.expanded
          ? tr(
              '拖动旋转，点选零件，双指或加减键缩放。',
              'Drag to rotate, tap a part, pinch or use +/− to zoom.',
            )
          : touchLayout.matches
            ? tr(
                '点击查看模型，单指旋转，双指缩放。',
                'Open the model to rotate with one finger or pinch to zoom.',
              )
            : tr(
                '点击模型全屏查看并点选零件。拖动旋转，数字键 1–6 选择机构。',
                'Click the model to inspect parts in full screen. Drag to rotate or use 1–6 to select a mechanism.',
              )
      : partNote(part?.partId || '', chosen) || all('.mechanisms article p')[group].textContent;
  if (fallback) {
    const img = $('#viewer img'),
      source = group < 0 ? null : all('.mechanisms img')[group];
    img.src = source?.src || 'plates/' + files[Math.round(view.u)] + '.webp';
    img.alt = source?.alt || tabs[Math.round(view.u)].innerText;
  }
}
function select(group, chosen = -1) {
  if (
    motionAllowed() &&
    view.visible &&
    view.zoom > 1 &&
    view.focusOffset &&
    (view.group !== group || view.chosen !== chosen)
  ) {
    view.focusFrom = view.focusOffset;
    view.focusStart = performance.now();
    view.focusProgress = 0;
  }
  view.group = group;
  view.chosen = chosen;
  info();
  request(view);
}
function trayInfo() {
  const i = tray.chosen >= 0 ? tray.chosen : hovered,
    part = regions[i] && { partId: regions[i][4], instanceId: regions[i][5] };
  $('#tray-name').textContent = part
    ? part.instanceId + '  /  ' + partTitle(i)
    : tr('点选查看零件  /  98 个展示实体', 'Pick a part  /  98 display solids');
  $('#tray-note').textContent = part
    ? partNote(part.partId, i) || all('.mechanisms article p')[regions[i][6]].textContent
    : tr(
        '两级杠杆并排放置，右上为三套指节。图中实体数量不代表物料清单数量。',
        'The two levers sit side by side, with three finger sets at the top right. Display solids are not BOM quantities.',
      );
  $('#flat-clear').disabled = tray.chosen < 0;
}
// Keep hit areas fixed while the rendered parts lift. Each piece samples
// exactly the same pixels as the static fallback, including its highlights.
const regions = JSON.parse(tray.host.dataset.regions);
const plate = tray.host.querySelector('img');
const tiles = [];
let hovered = -1,
  lifted = -1;
function preparePlate() {
  if (!plate.naturalWidth || tiles.length) return;
  const layer = document.createElement('div');
  layer.className = 'parts-layer';
  layer.setAttribute('aria-hidden', 'true');
  for (const [x, y, w, h] of regions) {
    const tile = document.createElement('canvas');
    tile.width = w;
    tile.height = h;
    tile.getContext('2d').drawImage(plate, x, y, w, h, 0, 0, w, h);
    Object.assign(tile.style, {
      left: x / 32 + '%',
      top: y / 19.66 + '%',
      width: w / 32 + '%',
      height: h / 19.66 + '%',
    });
    tile.style.setProperty('--lift', Math.min(4, 1.08 + 88 / Math.max(w, h)));
    layer.append(tile);
    tiles.push(tile);
  }
  tray.host.append(layer);
  tray.host.classList.add('live');
  liftPart();
}
plate.addEventListener('load', preparePlate, { once: true });
function liftPart() {
  const i = tray.chosen >= 0 ? tray.chosen : hovered;
  tray.host.classList.toggle('isolate', i >= 0);
  tray.host.classList.toggle('locked', tray.chosen >= 0);

  if (lifted !== i) tiles[lifted]?.classList.remove('lift');
  tiles[i]?.classList.add('lift');
  lifted = i;
  trayInfo();
}
function chooseFlat(i) {
  hovered = -1;
  tray.chosen = i;
  liftPart();
}
function nextFlat(dir) {
  const total = regions.length;
  chooseFlat(tray.chosen < 0 ? (dir === 1 ? 0 : total - 1) : (tray.chosen + dir + total) % total);
}
$('#flat-prev').onclick = () => nextFlat(-1);
$('#flat-next').onclick = () => nextFlat(1);
$('#flat-clear').onclick = () => chooseFlat(-1);
function hitPart(e) {
  const box = tray.host.getBoundingClientRect();
  const x = ((e.clientX - box.left) * 3200) / box.width,
    y = ((e.clientY - box.top) * 1966) / box.height;
  let best = ((e.pointerType === 'touch' ? 10 : 3) * 3200) / box.width,
    hit = -1;
  regions.forEach(([l, t, w, h], i) => {
    const d = Math.hypot(Math.max(0, l - x, x - l - w), Math.max(0, t - y, y - t - h));
    if (d < best) {
      best = d;
      hit = i;
    }
  });
  return hit;
}
tray.host.onpointermove = (e) => {
  if (e.pointerType === 'touch' || e.buttons) return;
  const i = hitPart(e);
  tray.host.classList.toggle('targeting', i >= 0);
  if (tray.chosen < 0 && i !== hovered) {
    hovered = i;
    liftPart();
  }
};
tray.host.onpointerleave = tray.host.onpointercancel = () => {
  tray.host.classList.remove('targeting');
  if (hovered !== -1) {
    hovered = -1;
    liftPart();
  }
};
tray.host.onclick = (e) => {
  const i = hitPart(e);
  chooseFlat(i === tray.chosen ? -1 : i);
};
$('#process').onkeydown = (e) => {
  if (e.key === 'Escape') chooseFlat(-1);
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    nextFlat(e.key === 'ArrowLeft' ? -1 : 1);
  }
};
let drifting = true,
  phase = 0,
  prior = 0,
  timer;
let inspect = false,
  returnAt = 0;
const motionAllowed = () => !reduce.matches && !reduced;
const orbitRate = Math.PI / 3900;
const waveRate = (2 * Math.PI) / 5100;
const dial = $('#dial-scale'),
  arc = $('#dial-arc');
const figure = $('.hero-figure');
const hosted = window.frameElement?.classList.contains('project-case-frame');
let awaitingReveal = hosted && window.frameElement.inert;
let intro = motionAllowed() && (!location.hash || location.hash === '#overview') && !scroll.scrollTop;
let introStart, introTimeout;
const fingersOpenAt = 980;
let sweep = 1;
function revealHero() {
  awaitingReveal = false;
  // A slow model download must never leave the poster hidden indefinitely.
  if (intro && introStart == null) introTimeout = setTimeout(finishIntro, 1400);
}
function finishIntro() {
  if (!intro) return;
  clearTimeout(introTimeout);
  intro = false;
  figure.classList.remove('staging', 'arriving');
  sweep = 1;
  // Leave the running orbit untouched when the last labels finish fading in.
  if (!inspect) hero.zoom = 1;
}
if (intro) {
  figure.classList.add('staging');
  if (!awaitingReveal) revealHero();
}
function overlayEntrance(elapsed) {
  // Only the extra camera travel eases to zero. The orbit keeps its velocity.
  const t = Math.min(1, elapsed / 1120);
  const approach = (1 - t * t) ** 3;
  const settle = approach * (1 - t);
  const open = Math.min(1, Math.max(0, (elapsed - 180) / (fingersOpenAt - 180)));
  hero.orbitYaw -= 64 * settle;
  hero.orbitPitch += 18 * approach;
  hero.roll -= 24 * settle;
  hero.floatOffset += 16 * approach;
  hero.zoom = 1 - 0.32 * settle;
  hero.grip = 0.78 + (hero.grip - 0.78) * open * open * (3 - 2 * open);
  sweep = Math.min(1, elapsed / 820);
  if (elapsed >= 1400) finishIntro();
}
// Every ray has a permanent anchor on the outer rim. Only its inward
// length changes. Batch the 120 strokes into two SVG paths per frame.
const tickPaths = [...dial.querySelectorAll('path')];
const rays = Array.from({ length: 120 }, (_, i) => {
  const angle = (i * Math.PI) / 60,
    x = Math.cos(angle),
    y = Math.sin(angle);
  return {
    x,
    y,
    major: i % 5 === 0,
    start: ((i + 30) % 60) / 60,
    anchor: 'M' + (200 + 196 * x).toFixed(2) + ' ' + (200 + 196 * y).toFixed(2),
  };
});
let waveTurn = 0;
function drawWave(angle) {
  const x = Math.cos(angle),
    y = Math.sin(angle);
  const paths = ['', ''];
  for (const ray of rays) {
    const along = ray.x * x + ray.y * y;
    const crest = Math.max(0, along) ** 14 + 0.58 * Math.max(0, -along) ** 20;
    const growth = sweep === 1 ? 1 : Math.max(0, Math.min(1, sweep * 6 - ray.start * 5));
    const length = ((ray.major ? 7 : 3.4) + 8.4 * crest) * growth;
    paths[+ray.major] += ray.anchor + 'l' + (-ray.x * length).toFixed(2) + ' ' + (-ray.y * length).toFixed(2);
  }
  tickPaths.forEach((path, i) => path.setAttribute('d', paths[i]));
}
dialPose();
function dialPose() {
  const yaw = hero.yaw + (hero.orbitYaw || 0),
    pitch = hero.pitch + (hero.orbitPitch || 0);
  const length = 46 + 23 * hero.grip + 12 * Math.sin((pitch * Math.PI) / 180);
  drawWave(waveTurn + ((-yaw - 45 + 22 * Math.sin((pitch * Math.PI) / 180)) * Math.PI) / 180);
  const turn = -59 + yaw + pitch - 10 * hero.grip - 155 * (1 - sweep) ** 2;
  arc.setAttribute('transform', 'rotate(' + turn + ' 200 200)');
  arc.firstElementChild.setAttribute('stroke-dasharray', length + ' 360');
}
const entrance = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) {
        entrance.unobserve(target);
        if (motionAllowed() && active) target.classList.add('enter');
      }
  },
  { root: scroll },
);
for (const element of all(
  '.title > *, .pad h2, .kicker, main h3, article > div > p, .brief, .grasp-lead p, #travel p, #iteration li p, #validation p',
)) {
  entrance.observe(element);
}
function swayEnabled() {
  return drifting && motionAllowed();
}
function moveTo(s, goal, duration) {
  const smooth = s.visible && motionAllowed() && Object.keys(goal).some((k) => (s[k] ?? 0) !== goal[k]);
  s.cameraMove = smooth ? tweenCamera(s, goal, duration, performance.now()) : null;
  if (!smooth) Object.assign(s, goal);
  request(s);
}
function inspectHero() {
  inspect = true;
  finishIntro();
  returnAt = prior = 0;
}
function releaseHero() {
  if (!inspect || hero.expanded) return;
  returnAt = performance.now() + Math.max(1550, (hero.cameraMove?.duration || 0) + 810);
  request(hero);
}
function orbitPose(target) {
  target.orbitYaw = 6.8 * Math.sin(phase);
  target.orbitPitch = 3.4 * Math.sin(phase * 2);
  target.roll = 2.4 * Math.sin(phase);
  target.floatOffset = 3.3 * Math.sin(phase * 2);
  target.grip = (1 - Math.cos(phase)) * 0.5;
}
function resetHero(duration = 380) {
  finishIntro();
  inspect = false;
  phase = prior = returnAt = 0;
  moveTo(
    hero,
    { zoom: 1, yaw: 0, pitch: 0, orbitYaw: 0, orbitPitch: 0, roll: 0, floatOffset: 0, grip: 0 },
    duration,
  );
  const move = hero.cameraMove;
  if (!move || !swayEnabled()) return;
  const startWave = waveTurn;
  move.follow = (target, t, now) => {
    // Cross the home pose at full orbit speed. Include any fraction of a
    // frame past the end, so the next tick continues on exactly the same clock.
    const offset = now - (move.start + duration);
    phase = offset * orbitRate;
    orbitPose(target);
    // Integrate smoothstep to accelerate the tick wave from rest to full speed.
    const travel = duration * t ** 3 * (1 - t / 2) + Math.max(0, offset);
    waveTurn = startWave + travel * waveRate;
    prior = now;
  };
}
function tickHero(now) {
  if (inspect) {
    if (returnAt && now >= returnAt) resetHero(820);
    return;
  }
  if (intro) {
    // Align full extension with the turning point of the continuous grip cycle.
    if (awaitingReveal || !hero.surface) return;
    if (introStart == null) {
      clearTimeout(introTimeout);
      introStart = now;
      figure.classList.replace('staging', 'arriving');
    }
    const elapsed = now - introStart;
    phase = (elapsed - fingersOpenAt) * orbitRate;
    waveTurn = elapsed * waveRate;
  } else if (prior) {
    const dt = Math.min(now - prior, 120);
    phase = (phase + dt * orbitRate) % (2 * Math.PI);
    waveTurn = (waveTurn + dt * waveRate) % (2 * Math.PI);
  }
  orbitPose(hero);
  if (intro) overlayEntrance(now - introStart);
  prior = now;
  hero.dirty = true;
}
function iconButton(b, enabled, pause, resume) {
  b.textContent = enabled ? 'Ⅱ' : '▶';
  b.title = enabled ? pause : resume;
  b.setAttribute('aria-label', b.title);
}
function updateSway() {
  $('#float').hidden = !motionAllowed();
  iconButton($('#float'), drifting, tr('暂停展示', 'Pause motion'), tr('继续展示', 'Resume motion'));
  clearTimeout(timer);
  prior = 0;
  if (hero.visible) request(hero);
  else if (studio) request();
}
$('#float').onclick = () => {
  if (intro || hero.cameraMove?.follow) inspectHero();
  drifting = !drifting;
  if (!drifting) {
    hero.cameraMove = null;
    if (hero.surface) hero.keepSurface = true;
  }
  if (drifting && inspect) {
    if (hero.expanded) resetHero();
    else releaseHero();
  }
  updateSway();
};

// An explicit pause or manual edit survives scrolling out and back in.
let cycling = !reduce.matches,
  cycleLast = 0,
  hold = 1650,
  direction = 1;
let manualDemo = false,
  manualView = false;
function cycleLabel() {
  iconButton($('#cycle'), cycling, tr('暂停分解', 'Pause explosion'), tr('循环分解', 'Loop explosion'));
}
function holdView() {
  manualView = true;
  if (transition) {
    transition = null;
    sync();
  }
  if (!cycling) return;
  cycling = false;
  cycleLast = 0;
  cycleLabel();
}
$('#cycle').onclick = () => {
  manualView = true;
  cycling = !cycling;
  if (cycling) {
    transition = null;
    select(-1);
    cameraReset(view);
    direction = view.u >= 1 ? -1 : view.u <= 0 ? 1 : direction;
    hold = cycleLast = 0;
  }
  cycleLabel();
  request(view);
};
function tickAssembly(now) {
  const dt = cycleLast ? (hold > 0 ? now - cycleLast : Math.min(125, now - cycleLast)) : 0;
  cycleLast = now;
  if (hold > 0) {
    hold = Math.max(0, hold - dt);
    return;
  }
  view.u = Math.min(1, Math.max(0, view.u + (direction * dt) / 5550));
  if (view.u === 1 || view.u === 0) {
    direction = view.u === 1 ? -1 : 1;
    hold = 1650;
  }
  view.dirty = true;
  sync();
}
function stopCamera(s) {
  s.focusFrom = null;
  const m = s.cameraMove;
  if (!m) return;
  if (m.to) Object.assign(s, m.to);
  s.cameraMove = null;
}
function policy() {
  if (!motionAllowed()) {
    finishIntro();
    stopCamera(hero);
    stopCamera(view);
    if (transition) {
      view.u = transition.to;
      transition = null;
      sync();
    }
  }
  if (!motionAllowed() || !manualDemo) playing = motionAllowed();
  if (!motionAllowed() || !manualView) cycling = motionAllowed();
  syncPlay();
  cycleLabel();
  updateSway();
  refresh();
}
reduce.addEventListener('change', policy);
function fallbackMode() {
  fallback = true;
  finishIntro();
  viewerDialog.back();
  viewerDialog.dismiss(true);
  clearTimeout(timer);
  architecture.classList.remove('motion-edition');
  playing = false;
  transition = null;
  studio?.dispose();
  studio = null;
  document.body.classList.add('static');
  for (const s of states) {
    s.surface?.remove();
    s.host.classList.remove('live');
    s.host.removeAttribute('tabindex');
  }
  view.u = Math.round(view.u);
  view.group = view.chosen = -1;
  info();
  sync();
  syncPlay();
}
async function load() {
  if (loading || fallback || studio || ended) return;
  loading = true;
  try {
    const api = await import('./r6-scene.js');
    const next = await api.createStudio(fallbackMode);
    if (ended || fallback) {
      next.dispose();
      return;
    }
    studio = next;
    studio.moduleOf = api.moduleOf;
    scrub();
    request();
  } catch {
    fallbackMode();
  } finally {
    loading = false;
  }
}
function request(state) {
  if (state) state.dirty = true;
  if (!active || document.hidden || ended || fallback) return;
  if (!studio) {
    load();
    return;
  }
  if (!raf) raf = requestAnimationFrame(frame);
}
function frame(now) {
  raf = 0;
  if (!active || document.hidden || !studio) return;
  if (
    !limiter.admit(
      now,
      !low && !!(hero.cameraMove || view.cameraMove || transition || hero.dragging || view.dragging),
    )
  ) {
    request();
    return;
  }
  const start = performance.now();
  const detailDelay = tickDetails(now);
  const floating = hero.visible && swayEnabled() && (!inspect || !!returnAt);
  const showing = playing && (demo.visible || linkage.visible);
  const exploding = cycling && view.visible;
  if (floating && !hero.cameraMove) tickHero(now);
  if (hero.visible) advanceCamera(hero, now);
  if (view.visible) advanceCamera(view, now);
  if (view.visible && view.focusFrom) {
    const f = Math.min(1, Math.max(0, (now - view.focusStart) / 230));
    view.focusProgress = f * f * (3 - 2 * f);
    if (f === 1) view.focusFrom = null;
    view.dirty = true;
  }
  if (exploding) tickAssembly(now);
  if (transition && view.visible) {
    const { from, to, duration } = transition;
    transition.start ??= now;
    const f = Math.min(1, (now - transition.start) / duration);
    view.u = from + (to - from) * f * f * (3 - 2 * f);
    if (f === 1) {
      view.u = to;
      transition = null;
    }
    view.dirty = true;
    sync();
  }
  if (showing) {
    percent = (percent + (last ? Math.min(120, now - last) : 0) / 10600) % 1;
    last = now;
    scrub();
  }
  try {
    for (const s of states) {
      if (!s.dirty || !s.visible) continue;
      s.dirty = false;
      if (s === hero) dialPose();
      if (s.detailIndex != null) {
        if (s.failed || !motionAllowed() || closeupStatus !== 'ready') {
          stopDetail(s);
          continue;
        }
        try {
          studio.render(s, low);
        } catch (e) {
          s.failed = true;
          stopDetail(s);
          console.warn('R6 close-up', e);
        }
        continue;
      }
      if (
        s === hero &&
        !s.keepSurface &&
        s.zoom === 1 &&
        !s.grip &&
        !swayEnabled() &&
        !hero.yaw &&
        !hero.pitch &&
        !s.orbitYaw &&
        !s.orbitPitch
      ) {
        s.surface?.remove();
        s.surface = null;
        s.host.classList.remove('live');
        continue;
      }
      if (s === hero) {
        s.host.classList.toggle('resting', !inspect && !s.cameraMove);
      }
      const fingers = studio.render(s, low);
      if (fingers) {
        s.marks ??= s.host.querySelectorAll('.pins b');
        s.marks.forEach((pin, i) => {
          const { x, y, touch } = fingers[i];
          const left = x.toFixed(3) + '%',
            top = y.toFixed(3) + '%';
          if (pin.style.left !== left) pin.style.left = left;
          if (pin.style.top !== top) pin.style.top = top;
          pin.classList.toggle('hit', touch);
          if (s === linkage) {
            s.strips ??= all('.travel-strips b');
            s.strips[i].classList.toggle('hit', touch);
            s.strips[i].style.setProperty('--length', Math.max(0, fingers[i].travel / 5));
          }
        });
      }
    }
  } catch (e) {
    console.warn('R6 static plates', e);
    fallbackMode();
    return;
  }
  limiter.recordFrame(performance.now() - start);
  clearTimeout(timer);
  // Sleep through the hold at each endpoint. Input always wakes the next frame.
  const moving =
    (view.visible && (transition || view.cameraMove || view.focusFrom)) || (hero.visible && hero.cameraMove);
  if (moving || showing || (floating && !inspect) || (exploding && !hold)) request();
  else {
    const delay = Math.min(
      detailDelay,
      floating && returnAt ? returnAt - now : Infinity,
      exploding ? hold : Infinity,
    );
    if (Number.isFinite(delay)) timer = setTimeout(() => request(), Math.max(1, delay));
  }
}
function meter(input, f) {
  const value = Math.round(f * 1000);
  if (input.valueAsNumber !== value) input.value = value;
  if (input.datasetProgress === value) return;
  input.datasetProgress = value;
  input.style.setProperty('--pct', value / 10 + '%');
  const text = Math.round(value / 10) + '%';
  if (input.nextElementSibling.value !== text) input.nextElementSibling.value = text;
}
function sync() {
  meter(spread, Math.min(1, view.u));

  tabs.forEach((b, i) => {
    const active = String((transition?.to ?? view.u) === i);
    if (b.getAttribute('aria-pressed') !== active) b.setAttribute('aria-pressed', active);
  });
}
function change(to) {
  holdView();
  transition = null;
  cameraReset(view);
  if (!view.visible || fallback || reduce.matches || reduced || to === view.u) {
    view.u = to;
    if (fallback) select(-1);
  } else transition = { from: view.u, to, duration: 400 + Math.abs(view.u - to) * 290 };
  sync();
  request(view);
}
function cameraReset(s) {
  moveTo(s, { yaw: 0, pitch: 0, zoom: 1 }, 320);
}
function zoom(factor) {
  holdView();
  const zoom = view.cameraMove?.to?.zoom ?? view.zoom;
  moveTo(view, { zoom: Math.min(4, Math.max(0.65, zoom * factor)) }, 205);
}
tabs.forEach((b, i) => (b.onclick = () => change(i)));
modules.forEach(
  (b, i) =>
    (b.onclick = () => {
      holdView();
      select(view.group === i && view.chosen === -1 ? -1 : i);
    }),
);
spread.onpointerdown = holdView;
spread.oninput = () => {
  holdView();
  transition = null;
  view.u = spread.valueAsNumber / 1000;
  sync();
  request(view);
};
$('#plus').onclick = () => zoom(1.25);
$('#minus').onclick = () => zoom(0.8);
$('#reset').onclick = () => {
  holdView();
  cameraReset(view);
};
$('#home').onclick = () => resetHero();
$('#restore').onclick = () => {
  select(-1);
  change(0);
};
$('#clear').onclick = () => select(-1);
const viewerDialog = modelDialog({
  scroll,
  models: [hero, view],
  motionAllowed,
  onChange(s) {
    s.cancelGesture();
    if (s === view) info();
    if (s === hero && !s.expanded) releaseHero();
    if (s === hero && s.expanded) {
      if (intro) inspectHero();
      // A paused, reset hero normally falls back to the poster. Keep the live
      // surface after inspection so closing never swaps the model for a photo.
      s.keepSurface = true;
      returnAt = 0;
    }
    s.width = s.host.clientWidth;
    s.height = s.host.clientHeight;
    if (s.expanded) s.visible = true;
    // Redraw at the new aspect before the next paint, even on a paused pose.
    if (studio && active && !document.hidden && !fallback && !ended) {
      cancelAnimationFrame(raf);
      limiter.reset();
      s.dirty = true;
      frame(performance.now());
    } else request(s);
  },
});
touchLayout.addEventListener('change', info);
for (const s of [hero, view]) {
  const host = s.host;
  const region = host.parentElement;
  for (const button of region.querySelectorAll('.model-open-button')) {
    button.onclick = () => viewerDialog.open(s, button);
  }
  const points = new Map();
  let drag, pinch, tap;
  function distance() {
    const [a, b] = points.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  function startPinch() {
    drag = null;
    pinch = { distance: Math.max(1, distance()), zoom: s.zoom };
    if (s === view) holdView();
  }
  host.onpointerdown = (e) => {
    if (fallback || e.button !== 0 || e.target.closest('button')) return;
    // Leave inline scrolling and pinch zoom to the browser.
    if (!s.expanded && e.pointerType === 'touch') {
      tap = e.isPrimary ? e : null;
      return;
    }
    if (points.size && (!s.expanded || e.pointerType !== 'touch')) return;
    const braking = s.expanded ? !!s.cameraMove || !!s.focusFrom : !!s.cameraMove?.tau;
    s.focusFrom = null;
    s.cameraMove = null;
    if (s === hero) inspectHero();
    host.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    if (points.size > 1) {
      startPinch();
      return;
    }
    drag = beginDrag(s, e, host.clientWidth);
    drag.braking = braking;
    load();
  };
  host.onpointermove = (e) => {
    if (tap?.pointerId === e.pointerId && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 6)
      tap = null;
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, e);
    if (pinch) {
      s.zoom = Math.min(4, Math.max(0.65, (pinch.zoom * distance()) / pinch.distance));
    } else {
      if (!dragTo(s, drag, e)) return;
      s.dragging = true;
      if (s === view) holdView();
    }
    request(s);
  };
  function pick(e) {
    if (!studio || !s.surface) return;
    holdView();
    const r = host.getBoundingClientRect();
    const i = studio.pick(
      (2 * (e.clientX - r.left)) / r.width - 1,
      1 - (2 * (e.clientY - r.top)) / r.height,
      s,
      low,
    );
    if (i < 0 || i === s.chosen) select(-1);
    else select(studio.moduleOf(i), i);
  }
  s.cancelGesture = () => {
    const ids = [...points.keys()];
    points.clear();
    tap = drag = pinch = null;
    s.dragging = false;
    for (const id of ids) if (host.hasPointerCapture(id)) host.releasePointerCapture(id);
    if (ids.length && s === hero) releaseHero();
  };
  function finish(e, cancelled) {
    if (tap?.pointerId === e.pointerId) {
      const start = tap;
      tap = null;
      if (!cancelled && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) <= 6)
        viewerDialog.open(s, host);
    }
    if (!points.delete(e.pointerId)) return;
    if (cancelled) {
      s.cancelGesture();
    } else if (points.size > 1) {
      startPinch();
      return;
    } else if (points.size === 1) {
      // Start from the remaining finger, without a position jump or a spurious pick.
      pinch = null;
      drag = beginDrag(s, points.values().next().value, host.clientWidth);
      drag.braking = true;
      return;
    } else if (drag?.moved) {
      if (motionAllowed()) s.cameraMove = coast(s, drag, e.timeStamp, performance.now());
    } else if (drag && !drag.braking && !s.expanded) {
      viewerDialog.open(s, host);
      return;
    } else if (s === view && drag && !drag.braking) pick(e);
    drag = pinch = null;
    s.dragging = false;
    if (s === hero) releaseHero();
    request(s);
  }
  host.onpointerup = (e) => finish(e, false);
  host.onpointercancel = host.onlostpointercapture = (e) => finish(e, true);
  host.onkeydown = (e) => {
    const key = e.key;
    if (e.target === host && !s.expanded && (key === 'Enter' || key === ' ')) {
      if (!e.repeat) viewerDialog.open(s, host);
    } else if (s === view && s.expanded && /^[1-6]$/.test(key) && !e.ctrlKey && !e.altKey && !e.metaKey) {
      modules[+key - 1].click();
    } else if (key === 'Home') {
      if (s === hero) resetHero();
      else {
        holdView();
        cameraReset(s);
      }
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      if (s === hero) inspectHero();
      else holdView();
      const { yaw = s.yaw, pitch = s.pitch } = s.cameraMove?.to || {};
      moveTo(
        s,
        {
          yaw: yaw + (key === 'ArrowLeft' ? 12 : key === 'ArrowRight' ? -12 : 0),
          pitch: pitch + (key === 'ArrowUp' ? 12 : key === 'ArrowDown' ? -12 : 0),
        },
        155,
      );
      if (s === hero) releaseHero();
    } else if (s === view && ['+', '=', '-'].includes(key)) zoom(key === '-' ? 0.8 : 1.25);
    else return;
    e.preventDefault();
  };
}
$('#assembly').onkeydown = (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (/^[1-6]$/.test(e.key)) modules[+e.key - 1].click();
  if (e.key === 'Escape' && view.group >= 0) {
    e.preventDefault();
    select(-1);
  }
};
function syncPlay() {
  const label = $('#play span');
  label.dataset.zh = playing ? '暂停' : '播放';
  label.dataset.en = playing ? 'Pause' : 'Play';
  label.textContent = tr(label.dataset.zh, label.dataset.en);
}
function scrub() {
  meter(time, percent);
  const [first, second] = studio?.hits || [0, 0];
  const keys = [
    [0, 0],
    [0.065, 0],
    [0.315, first],
    [0.39, first],
    [0.545, second],
    [0.69, 1],
    [0.79, 1],
    [1, 0],
  ];
  const j = keys.findIndex(([p], i) => i > 0 && p >= percent);
  const [a, x] = keys[j - 1],
    [b, y] = keys[j];
  const u = (percent - a) / (b - a);
  const fraction = j === 7 ? u * u * (3 - 2 * u) : j === 2 ? u * u * (2 - u) : u;
  const grip = x + (y - x) * fraction;
  demo.grip = linkage.grip = grip;
  const step = keys.slice(0, -1).findLastIndex(([p]) => percent >= p);
  if (step !== demo.step) {
    demo.step = step;
    all('.now>span').forEach((s, i) => (s.hidden = i !== step));
  }
  if (grip !== demo.renderedGrip) {
    demo.renderedGrip = grip;
    demo.dirty = linkage.dirty = true;
  }
}
function play(next) {
  manualDemo = true;
  playing = next;
  last = 0;
  if (next && percent >= 1) percent = 0;
  syncPlay();
  request(demo);
}
$('#play').onclick = () => play(!playing);
$('#replay').onclick = () => {
  percent = 0;
  play(true);
};
time.onpointerdown = () => play(false);
time.oninput = () => {
  play(false);
  percent = time.valueAsNumber / 1000;
  scrub();
};
function gauge() {
  const total = [
    [4.6, -5, 3.65, 5],
    [3.65, -5, 3.25, 4],
  ].reduce((sum, [ax, ay, x, y], i) => {
    const input = $('#r6-J' + (i + 1));
    const span = (angle) => {
      const r = (angle * Math.PI) / 180,
        c = Math.cos(r),
        s = Math.sin(r);
      return Math.hypot(x * c + y * s - ax, y * c - x * s - ay);
    };
    const delta = span(input.min) - span(input.value);
    input.previousElementSibling.value = input.value + '°';
    input.nextElementSibling.value = delta.toFixed(3) + ' mm';
    input.style.setProperty('--pct', (100 * (input.value - input.min)) / (input.max - input.min) + '%');
    return sum + delta;
  }, 0);
  $('#r6-total').value = total.toFixed(3) + ' mm';
  $('#r6-margin').value = (12 - total).toFixed(3) + ' mm';
}
$('.gauge').oninput = gauge;
gauge();
function route(event) {
  const hash = location.hash.slice(1),
    id = hash === 'intent' ? 'grasp' : hash;
  if (['motion', 'model'].includes(id)) {
    $('#assembly').scrollIntoView();
    change(1);
  } else if (id) document.getElementById(id)?.scrollIntoView();
  else if (event?.type === 'hashchange') scroll.scrollTop = 0;
}
function refresh() {
  if (document.hidden || !active) {
    hero.cancelGesture();
    view.cancelGesture();
    clearTimeout(timer);
    stopCamera(hero);
    stopCamera(view);
  }
  for (const s of closeups) {
    s.previous = 0;
    if (!motionAllowed()) stopDetail(s);
  }
  architecture.classList.toggle('illustrating', motionAllowed());
  last = prior = cycleLast = 0;
  limiter.reset();
  for (const s of states) s.dirty = true;
  if (states.some((s) => s.visible && s !== hero) || studio) request();
}
const observer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const s = states.find((s) => s.host === e.target);
      if (s.expanded) continue;
      s.visible = e.isIntersecting && e.intersectionRatio >= 0.08;
      if (!s.visible) {
        if (s === hero) finishIntro();
        stopCamera(s);
        if (s.detailIndex != null) stopDetail(s);
      }
      if (s === demo || s === linkage) last = 0;
      if (s === view) {
        cycleLast = 0;
        if (!s.visible && transition) {
          view.u = transition.to;
          transition = null;
          sync();
        }
      }
      if (s === hero) prior = 0;
      if (s.visible && (s !== hero || swayEnabled() || s.yaw || s.pitch)) request(s);
    }
  },
  { root: scroll, threshold: [0, 0.08] },
);
const resize = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const s = states.find((state) => state.host === target);
    s.width = target.clientWidth;
    s.height = target.clientHeight;
  }
  refresh();
});
for (const s of states) {
  observer.observe(s.host);
  resize.observe(s.host);
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== parent) return;
  const m = e.data || {};
  if (
    awaitingReveal &&
    (m.type === 'design-terminal:case-revealing' || m.type === 'design-terminal:case-presented')
  )
    revealHero();
  if (m.type === 'design-terminal:pause') {
    active = false;
    refresh();
  }
  if (m.type === 'design-terminal:case-presented') viewerDialog.syncHistory();
  if (m.type === 'design-terminal:resume') {
    active = true;
    refresh();
  }
  if (m.type === 'design-terminal:case-policy') {
    low = m.tier === 'low';
    reduced = !!m.reduced;
    policy();
  }
});
document.addEventListener('visibilitychange', refresh);
window.addEventListener('pagehide', (e) => {
  if (e.persisted) return;
  ended = true;
  clearTimeout(introTimeout);
  clearTimeout(timer);
  cancelAnimationFrame(raf);
  observer.disconnect();
  entrance.disconnect();
  resize.disconnect();
  studio?.dispose();
});
window.addEventListener('hashchange', route);
new MutationObserver(() => {
  info();
  updateSway();
  syncPlay();
  cycleLabel();
}).observe(root, { attributes: true, attributeFilter: ['lang'] });
architecture.classList.toggle('illustrating', motionAllowed());
preparePlate();
info();
cycleLabel();
syncPlay();
updateSway();
sync();
scrub();
document.body.dataset.projectReady = 'ready';
if (document.activeElement === document.body) scroll.focus({ preventScroll: true });
document.fonts.ready.then(() =>
  requestAnimationFrame(() => {
    route();
    if (!hosted) viewerDialog.syncHistory();
  }),
);
