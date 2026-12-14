import * as THREE from "../erste002/vendor/three.module.min.js";
import { RenderFrameLimiter } from "../shared/render-frame.js";
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const finishes = {
  A: ["#24384D", "#516E88", "#C1CBD2", "#E19B46", "#C27C39"],
  B: ["#DFE2DC", "#97A5AC", "#EFF1EB", "#EF572B", "#C24B25"],
  C: ["#303439", "#565B61", "#A4AAB1", "#D94136", "#9C3534"],
  D: ["#164743", "#38746B", "#D7DBC8", "#E6BC80", "#B99460"],
  E: ["#34363A", "#84868B", "#CECFD1", "#FF6906", "#FF9926"],
};
// Orbit around the same pose, interpolating framing independently of the
// tendon timeline. A drag takes over from the current camera immediately.
const views = [
  { az: -2.03, el: -.23, height: 7, span: 215, fit: .75 },
  { az: -2.04, el: .34, height: 41, span: 145, fit: .75 },
  { az: -1.23, el: -1.39, height: -45, span: 132, fit: .94 },
];
let cameraMove;
let { az, el, height, span, fit } = views[0];
let current = "E",
  mode = 0,
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches,
  active = true;
// Reflected light panels keep the purchased hardware silver in every finish.
const studio = document.createElement("canvas");
studio.width = 256;
studio.height = 128;
const studioContext = studio.getContext("2d");
const strip = studioContext.createLinearGradient(0, 0, 0, 128);
for (const [stop, value] of [
  [0, "#e5e8ee"],
  [0.28, "#ffffff"],
  [0.43, "#788996"],
  [0.49, "#374557"],
  [0.52, "#f7f8ff"],
  [0.7, "#c4cfd7"],
  [1, "#576778"],
]) {
  strip.addColorStop(stop, value);
}
studioContext.fillStyle = strip;
studioContext.fillRect(0, 0, 256, 128);
studioContext.fillStyle = "#fff";
for (const [x,w] of [[15,9], [91,22], [175,6], [232,14]]) studioContext.fillRect(x, 22, w, 85);
studioContext.fillStyle = "#303945";
studioContext.fillRect(113, 22, 13, 85);
const chromeEnvironment = new THREE.CanvasTexture(studio);
chromeEnvironment.mapping = THREE.EquirectangularReflectionMapping;
chromeEnvironment.colorSpace = THREE.SRGBColorSpace;
const fixed = {
  goldMetal: "#C99D57",
  clip: "#41464A",
  caseBlack: "#282F33",
  label: "#4E5558",

  silver: "#cbd4dc",
  chrome: "#D6E0E9",
  night: "#182330",
  rubber: "#222b33",
  line: "#ff5827",
};
const host = $("#model"),
  range = $(".transport input"),
  limiter = new RenderFrameLimiter(),
  V = THREE.Vector3,
  Mat = THREE.Matrix4;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000),
  scene = new THREE.Scene(),
  items = [],
  segments = [],
  wrap = [];
const phases = [
  [
    "三指一起靠近。圆柱偏向 A 指，因此 A 指会最先接触。",
    "All three fingers approach. The cylinder is closer to A, so A will make contact first.",
  ],
  [
    "A 指停住。一级差动偏转，B、C 两路继续收绳。",
    "A stops. The first stage pivots and B and C keep moving.",
  ],
  [
    "B 指接触。二级差动开始偏转，C 指继续包络圆柱。",
    "B makes contact. The second stage pivots and C closes the remaining gap.",
  ],
  [
    "三指完成包络。三个绕线轴停在不同高度。",
    "All fingers have made contact. The three outputs settle at different heights.",
  ],
];
const caps = [3.88942, 6.49526, 8.08714],
  deg = Math.PI / 180;
let renderer,
  scale = 1,
  playing = false,
  raf = 0,
  dirty = true,
  previous = 0,
  low = false,
  visible = false;
function status(n) {
  all("[data-pose]").forEach((button,i) => button.setAttribute("aria-pressed", String(n === i)));
  const [zh, en] = phases[n],
    node = $("#status");
  if (node.dataset.zh === zh && node.textContent) return;
  node.dataset.zh = zh;
  node.dataset.en = en;
  const text = document.documentElement.lang.startsWith("en") ? en : zh;
  if (node.textContent !== text) node.textContent = text;
}
function finish(id) {
  current = id;
  const [gun, blue, titanium, brass, bronze] = finishes[id],
    colors = { ...fixed, gun, blue, edge: blue, titanium, brass, bronze };
  if (id === "E") Object.assign(colors, {
    edge: "#FF5805", goldMetal: "#FF5D00", night: "#171819",
    caseBlack: "#202126", label: "#5B5D61", silver: "#C7CBD1", rubber: "#1D1E21",
  });
  const hero = $("#hero");
  if (hero.getAttribute("src") !== "arm-" + id + ".webp") hero.src = "arm-" + id + ".webp";
  all("[data-color]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.color === id)),
  );
  for (const { mesh, mat } of items) {
    mesh.material.color.set(colors[mat]);
    if (["brass","bronze","goldMetal"].includes(mat))
      mesh.material.metalness = id === "E" ? .23 : mat === "goldMetal" ? .83 : .6;
  }
  requestDraw();
}
for (const b of all("[data-color]")) {
  let [a, c, d, e] = finishes[b.dataset.color];
  b.querySelector("i").style.background =
    "linear-gradient(90deg," +
    a +
    " 42%," +
    c +
    " 42% 64%," +
    d +
    " 64% 82%," +
    e +
    " 82%)";
  b.onclick = () => finish(b.dataset.color);
}
function around(point, axis, angle) {
  return new Mat()
    .makeTranslation(...point)
    .multiply(new Mat().makeRotationAxis(axis, angle))
    .multiply(new Mat().makeTranslation(...point.map((x) => -x)));
}
// Contact limits fitted to the projected tip edges against an offset Ø34 cylinder.
// Recover both differential angles from the three axial output coordinates.
function solve(u) {
  const [a, b, c] = caps.map((cap) => Math.min(cap, u));
  let p = 0,
    r = 0;
  for (let k = 0; k < 6; k++) {
    r = Math.asin((c - b) / (56.9 * Math.cos(p)));
    p = Math.asin(((b + c) / 2 - a - 8 * (1 - Math.cos(p) * Math.cos(r))) / 51);
  }
  return { a, b, c, p, r, t: a + 34 * Math.sin(p) - 6 * (1 - Math.cos(p)) };
}
const markers = Array.from("ABC", (letter) => {
  const tag = document.createElement("span");
  tag.className = "marker";
  tag.textContent = letter;
  host.append(tag);
  return { tag, anchor: new V() };
});
const tip = [
    [32.6925, -44.9733],
    [34, -45],
    [32.84, -44.979],
  ],
  Y = new V(0, 1, 0),
  X = new V(1, 0, 0),
  Z = new V(0, 0, 1);
const barGeo = new THREE.CylinderGeometry(0.43, 0.43, 1, 10),
  cord = new THREE.MeshBasicMaterial({ color: 0xff813c });
function link(nodes, i, start, end) {
  if (!nodes[i]) {
    nodes[i] = new THREE.Mesh(barGeo, cord);
    scene.add(nodes[i]);
  }
  const m = nodes[i];
  m.position.lerpVectors(start, end, 0.5);
  m.scale.y = start.distanceTo(end) + 0.04;
  m.quaternion.setFromUnitVectors(Y, end.clone().sub(start).normalize());
}
const target = new THREE.Mesh(
  new THREE.CylinderGeometry(17, 17, 32, 80),
  new THREE.MeshStandardMaterial({
    color: 0xb7bbc3,
    roughness: 0.33,
    metalness: 0.2,
  }),
);
target.rotation.x = Math.PI / 2;
target.position.set(4, -3, -71);
scene.add(target);
function update() {
  const u = (Number(range.value) * caps[2]) / 1000;
  const { a, b, c, p, r, t } = solve(u),
    stroke = [a, b, c],
    turn = t / 5;
  const move = new Mat().makeTranslation(0, 0, t),
    pri = move.clone().multiply(around([0, 0, 25], Y, p)),
    sec = pri.clone().multiply(around([0, 0, 19], X, r)),
    spool = around([5, 0, 82], Y, turn);
  const fingers = stroke.map((v, i) => {
    const angle = [0, 240, 120][i] * deg,
      x = Math.cos(angle),
      y = Math.sin(angle),
      axis = new V(-y, x, 0);
    const near = around([34 * x, 34 * y, -13], axis, (v - 9) * 1.4 * deg);
    const end = near
      .clone()
      .multiply(
        around(
          [tip[i][0] * x, tip[i][0] * y, tip[i][1]],
          axis,
          (v - 9) * 2.25 * deg,
        ),
      );
    const pos = [
      [34, 0.1, 19],
      [-16.9, -28.45, 11],
      [-16.9, 28.45, 11],
    ][i];
    const origin = new V(...pos).applyMatrix4(i ? sec : pri);
    const guide = new V(32 * x, 32 * y, 0);
    link(segments, i * 2, origin, guide);
    link(segments, i * 2 + 1, guide, new V(32 * x, 32 * y, -8));
    const marker = markers[i];
    marker.tag.classList.toggle("touch", u >= caps[i] - 0.00001);
    marker.anchor =
      mode === 1
        ? origin.clone().add(new V(6 * x, 6 * y, -5))
        : new V(45 * x, 45 * y, tip[i][1] - 6).applyMatrix4(near);
    return { near, end };
  });
  link(segments, 6, new V(0, 0, 33.6 + t), new V(0, 0, 82));
  function pt(angle) {
    return new V(5 - 5 * Math.cos(angle), 0, 82 + 5 * Math.sin(angle));
  }
  for (let i = 0; i < 32; i++)
    link(
      wrap,
      i,
      pt(((40 * deg + turn) * i) / 32),
      pt(((40 * deg + turn) * (i + 1)) / 32),
    );
  for (const { mesh, group: g, name } of items) {
    mesh.visible = !(
      mode === 1 &&
      (["Mount", "Frame", "Cap", "Form"].includes(g) ||
        name.startsWith("Front") ||
        g.startsWith("Finger"))
    );
    let mat = mesh.matrix;
    mat.identity();
    if (g === "Primary") mat.copy(pri);
    else if (g === "Secondary") mat.copy(sec);
    else if (g === "Draw") mat.copy(move);
    else if (g === "Drum") mat.copy(spool);
    if (g.startsWith("Finger") && !name.startsWith("Base")) {
      const finger = fingers[[0, 2, 1][Number(g.slice(-1)) - 1]];
      mat.copy(/^(Grip|Distal)/.test(name) ? finger.end : finger.near);
    }
    mesh.matrixWorldNeedsUpdate = true;
  }
  target.visible = mode !== 1;
  const hits = caps.filter((n) => u >= n - 0.00001).length;
  status(hits);
  $("#turn").textContent = (turn / deg).toFixed(1) + "°";
  $("#travel").textContent = t.toFixed(2) + " mm";
  all(".channels div").forEach((x, i) => {
    x.querySelector("meter").value = stroke[i];
    x.querySelector("output").textContent = stroke[i].toFixed(2) + " mm";
    x.classList.toggle("hit", i < hits);
  });
}
function draw() {
  const w = host.clientWidth,
    h = host.clientHeight;
  if (!renderer || !w || !h) return;
  const z = height;
  const h2 =
      (span / scale / 2) * Math.max(1, (h / w) * fit),
    w2 = (h2 * w) / h;
  Object.assign(cam, { left: -w2, right: w2, top: h2, bottom: -h2 });
  cam.updateProjectionMatrix();
  cam.up.set(0, 0, 1);
  cam.position.set(
    350 * Math.cos(az) * Math.cos(el),
    350 * Math.sin(az) * Math.cos(el),
    z + 350 * Math.sin(el),
  );
  cam.lookAt(0, 0, z);
  renderer.render(scene, cam);
  for (const { tag, anchor } of markers) {
    const p = anchor.clone().project(cam);
    tag.hidden = Math.abs(p.x) > 0.94 || Math.abs(p.y) > 0.93;
    tag.style.transform =
      "translate(-50%,-50%) translate(" +
      ((1 + p.x) * w) / 2 +
      "px," +
      ((1 - p.y) * h) / 2 +
      "px)";
  }
}
function requestDraw() {
  dirty = true;
  if (!raf && active && visible && renderer && !document.hidden)
    raf = requestAnimationFrame(frame);
}
function frame(now) {
  raf = 0;
  if (!active || !visible || document.hidden) return;
  if (!limiter.admit(now, !low && !reduced)) {
    requestDraw();
    return;
  }
  const start = performance.now();
  if (playing) {
    range.value = Math.min(
      1000,
      Number(range.value) + Math.min(50, now - (previous || now)) / 5.8,
    );
    previous = now;
    if (+range.value >= 1000) play(false);
  }
  if (cameraMove) {
    const { from, to, startTime } = cameraMove;
    const t = reduced || low ? 1 : THREE.MathUtils.smootherstep(now - startTime, 0, 460);
    const mix = key => THREE.MathUtils.lerp(from[key], to[key], t);
    az = mix("az");
    el = mix("el");
    height = mix("height");
    span = mix("span");
    fit = mix("fit");
    scale = mix("scale");
    if (t === 1) cameraMove = null;
  }
  if (dirty || playing) {
    update();
    draw();
    dirty = false;
  }
  limiter.recordFrame(performance.now() - start);
  if (playing || cameraMove) requestDraw();
}
function play(next) {
  playing = next;
  previous = 0;
  $("#play").textContent = next ? "Ⅱ" : "▶";
  $("#play").ariaLabel = next ? "暂停 / Pause" : "播放 / Play";
  requestDraw();
}
function preset(i) {
  mode = i;
  if (!visible || reduced || low) {
    cameraMove = null;
    ({az, el, height, span, fit} = views[i]);
    scale = 1;
  } else {
    const delta = views[i].az - az;
    cameraMove = {
      from: {az, el, height, span, fit, scale},
      to: {...views[i], az: az + Math.atan2(Math.sin(delta), Math.cos(delta)), scale: 1},
      startTime: performance.now(),
    };
  }
  all(".modes button").forEach((b, j) =>
    b.setAttribute("aria-pressed", String(j === i)),
  );
  requestDraw();
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.85));
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  requestDraw();
}
function resume() {
  previous = 0;
  limiter.reset();
  requestDraw();
}
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.source !== parent) return;
  const msg = e.data || {};
  if (msg.type === "design-terminal:pause") active = false;
  if (msg.type === "design-terminal:resume") {
    active = true;
    resume();
  }
  if (msg.type === "design-terminal:case-policy") {
    reduced = msg.reduced;
    low = msg.tier === "low";
    resize();
  }
});
document.addEventListener("visibilitychange", resume);
async function init() {
  const res = await fetch("arm.bin");
  if (!res.ok) throw Error("Missing model");
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf),
    decode = new TextDecoder();
  let offset = 0;
  while (offset < buf.byteLength) {
    const length = dv.getUint16(offset, true);
    offset += 2;
    const [name, mat, group, n, f] = JSON.parse(
      decode.decode(new Uint8Array(buf, offset, length)),
    );
    offset += length;
    const xyz = new Float32Array(3 * n);
    for (let j = 0; j < xyz.length; j++, offset += 2)
      xyz[j] = dv.getInt16(offset, true) / 250;
    const faces = new Uint16Array(buf.slice(offset, offset + 6 * f));
    offset += 6 * f;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
    geo.setIndex(new THREE.BufferAttribute(faces, 1));
    geo.computeVertexNormals();
    if (!(
      mat in fixed ||
      ["gun", "blue", "edge", "titanium", "brass", "bronze"].includes(mat)
    ))
      throw Error("Unknown material " + mat);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        envMap: ["chrome", "silver", "goldMetal", "brass", "bronze"].includes(
          mat,
        )
          ? chromeEnvironment
          : null,
        envMapIntensity: mat === "chrome" ? 1.05 : 0.66,
        metalness:
          mat === "chrome"
            ? 0.95
            : mat === "goldMetal"
              ? 0.83
              : ["silver", "brass", "bronze"].includes(mat)
                ? 0.6
                : 0.25,
        roughness: mat === "chrome" ? .17 : mat === "rubber" ? .72 :
          ["silver", "goldMetal"].includes(mat) ? .27 : .38,
        side: THREE.DoubleSide,
      }),
    );
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    items.push({ mesh, group, name, mat });
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd0d9eb, 1.23));
  for (const [x, y, z, p, col] of [
    [-1, -2, 3, 2.55, 0xfff2dd],
    [2, 1, 1, 2.05, 0xe3f0ff],
    [0, 1, -2, 1.42, 0xffffff],
  ]) {
    let l = new THREE.DirectionalLight(col, p);
    l.position.set(x, y, z);
    scene.add(l);
  }
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    showStaticView();
    return;
  }
  const canvas = renderer.domElement;
  host.appendChild(canvas);
  canvas.style.cssText = "width:100%;height:100%";
  let drag = null;
  canvas.onpointerdown = (e) => {
    cameraMove = null;
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    az -= (e.clientX - drag[0]) * 0.009;
    el = Math.min(1.56, Math.max(-1.56, el + (e.clientY - drag[1]) * 0.009));
    drag = [e.clientX, e.clientY];
    requestDraw();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
  canvas.ondblclick = () => preset(mode);
  canvas.onwheel = (e) => {
    if (!e.shiftKey) return;
    e.preventDefault();
    cameraMove = null;
    scale = Math.max(0.7, Math.min(3, scale * Math.exp(-e.deltaY * 0.001)));
    requestDraw();
  };
  $("#play").onclick = () => {
    if (+range.value === 1000) range.value = 0;
    play(!playing);
  };
  $("#reset").onclick = () => {
    range.value = 0;
    play(false);
    preset(0);
  };
  range.oninput = () => play(false);
  all("[data-pose]").forEach((button, i) => {
    button.onclick = () => {
      range.value = String(i ? Math.ceil(1000 * caps[i - 1] / caps[2]) : 0);
      play(false);
    };
  });
  all(".modes button").forEach((b, i) => (b.onclick = () => preset(i)));
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  }).observe($("#motion"));
  finish(current);
  preset(0);
  resize();
  update();
  draw();
}
function showStaticView() {
  host.querySelector("img").hidden = false;
  all("#model canvas, .modes, .marker, .transport, .stages, .channels, .read, .controls > small, .controls > p:not(#status)").forEach(el => el.hidden = true);
  const status = $("#status");
  status.dataset.zh = "三维预览暂不可用。图中为腕部差动机构的静态 CAD 渲染。";
  status.dataset.en = "3D preview unavailable. This CAD render shows the wrist differential.";
  status.textContent = document.documentElement.lang.startsWith("en") ? status.dataset.en : status.dataset.zh;
}
init().catch(error => {
  console.warn("A.R.M. motion preview unavailable", error);
  showStaticView();
}).finally(() => { document.body.dataset.projectReady = "ready"; });
