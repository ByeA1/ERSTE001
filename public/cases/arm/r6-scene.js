import * as T from '../erste002/vendor/three.module.min.js';

const vec = (...args) => new T.Vector3(...args),
  quat = () => new T.Quaternion();
const rad = Math.PI / 180,
  mix = (a, b, t) => a + (b - a) * t;
const X = vec(1, 0, 0),
  Y = vec(0, 1, 0),
  Z = vec(0, 0, 1);
const horn = vec(0.5, 0, Math.sqrt(0.75)),
  axis = vec(horn.z, 0, -0.5);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, j) => j + a);
const rot = (axis, d) => quat().setFromAxisAngle(axis, d * rad);
export const smooth = (a, b, p) => T.MathUtils.smoothstep(p, a, b);
const rev = 'r6-acba5288-facets3';
async function get(path) {
  const r = await fetch(path + '?v=' + rev);
  if (!r.ok) throw Error(path);
  if (path.endsWith('.json')) return r.json();
  const b = await r.arrayBuffer();
  if (new Uint8Array(b)[0] !== 31) return b;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export function solids(buffer, table) {
  const view = new DataView(buffer);
  if (view.getUint32(0) !== 0x41524d36 || view.getUint32(4, true) !== 98 || table.length !== 98)
    throw Error('R6 mesh mismatch');
  const paint = (color, metalness, roughness) => new T.MeshStandardMaterial({ color, metalness, roughness });
  const light = paint(0xc3c6ce, 0.44, 0.32),
    dark = paint(0x393d47, 0.46, 0.34),
    orange = paint(0xfd5316, 0.17, 0.32),
    steel = paint(0xdbe6ec, 0.53, 0.23),
    black = paint(0x282b32, 0.24, 0.38);
  let p = 8;
  const list = table.map((info, i) => {
    const n = view.getUint32(p, true),
      m = view.getUint32(p + 4, true);
    p += 8;
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.BufferAttribute(
        Float32Array.from(new Int16Array(buffer, p, n * 3), (x) => x / 256),
        3,
      ),
    );
    p += 6 * n;
    geo.setIndex(new T.BufferAttribute(new Uint16Array(buffer, p, m * 3), 1));
    p += 6 * m;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const mat = [0, 16, 24, 32, 65].includes(i)
      ? light
      : [1, 2, 3, 44, 45, 46, 47, 66, 71, 72, 73, 74].includes(i)
        ? dark
        : [17, 25, 33, 42, 43, 75].includes(i)
          ? orange
          : i >= 67 && i <= 70
            ? black
            : steel;
    const mesh = new T.Mesh(geo, mat);
    mesh.name = info.instanceId;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = {
      centre: geo.boundingBox.getCenter(vec()),
      pos: vec().fromArray(info.flat),
      q: quat().fromArray(info.flat, 3),
    };
    return mesh;
  });
  if (p !== buffer.byteLength) throw Error('Invalid body count');
  return list;
}

// All coordinates are millimetres in the Y-up export. A pose is an absolute
// transform from that export, never an increment from the previous frame.
function pivot(point, q, translation = vec()) {
  return { q, d: translation.clone().add(point).sub(point.clone().applyQuaternion(q)) };
}
function apply(p, v) {
  return v.clone().applyQuaternion(p.q).add(p.d);
}
function chain(parent, child) {
  return { q: parent.q.clone().multiply(child.q), d: apply(parent, child.d) };
}
function at(mesh) {
  return mesh.userData.centre.clone().applyQuaternion(mesh.quaternion).add(mesh.position);
}

function sample(samples, q) {
  const n = q * (samples.length - 1),
    i = Math.floor(n);
  return samples[i].map((x, j) => mix(x, samples[Math.ceil(n)][j], n - i));
}

export function poseGrip(parts, motion, q, free = false) {
  const row = sample(motion.samples, free ? 0 : q);
  if (free) {
    const angles = sample(motion.free, q);
    for (let j = 0; j < 3; j++) {
      row[j * 4] = angles[j * 2];
      row[j * 4 + 1] = angles[j * 2 + 1];
    }
    row[12] = angles[6];
    row[13] = row[14] = 0;
  }
  const set = (ids, p) =>
    ids.forEach((id) => {
      parts[id].position.copy(p.d);
      parts[id].quaternion.copy(p.q);
    });
  const lift = vec(0, row[12], 0);
  const one = pivot(vec(0, 15.5, 0), rot(axis, row[13]), lift);
  const two = chain(one, pivot(horn.clone().multiplyScalar(14.7).setY(9), rot(horn, row[14])));
  set([47, 48, 49, 64], { d: lift, q: quat() });
  set([42, 44, 50, 51, 52, 53, 54, 55], one);
  set([43, 45, 46, ...range(56, 63)], two);
  const centre = axis.clone().multiplyScalar(12).setY(70);
  set([72, 73, 75, ...range(88, 94)], pivot(centre, rot(horn, -row[12] / 12 / rad)));
  const lines = [[vec(0, 27.8 + lift.y, 0), vec(0, 70, 0)]];
  const fingers = motion.fingers.map((f, j) => {
    const r = X.clone().applyAxisAngle(Y, -f.theta * rad);
    const tangent = vec().crossVectors(r, Y);
    const pt = (x, y, z = 0) => r.clone().multiplyScalar(x).setY(y).addScaledVector(tangent, z);
    const a = row[j * 4],
      b = row[j * 4 + 1],
      k = f.first;
    const root = pt(34, -33),
      mid = pt(...f.j2);
    const J1 = pivot(root, rot(tangent, -a - f.base));
    const J2 = chain(J1, pivot(mid, rot(tangent, -b - f.end + f.base)));
    set([k, k + 4, k + 5, k + 7], J1);
    set([k + 1, k + 6], J2);
    const bend = (x, y, angle) => pt(-x, -y).applyAxisAngle(tangent, -angle * rad);
    const hinge = apply(J1, mid);
    const end = hinge.clone().add(bend(3.25, 14, a + b));
    lines.push([
      apply(j === 2 ? one : two, pt(29.4, j === 2 ? 9 : 0.5)),
      pt(29.4, -28),
      root.clone().add(bend(3.65, 5, a)),
      hinge.clone().add(bend(3.65, -5, a)),
      hinge.clone().add(bend(3.25, 4, a + b)),
      end,
    ]);
    const pad = pt(f.limit + row[4 * j + 3], row[4 * j + 2], f.tangent);
    return {
      root,
      hinge,
      pad,
      touch: !free && q >= f.hit,
      tag: pt(50, -52, j === 2 ? 13 : 11),
      branch: lines[j + 1][0],
      travel: lines[j + 1][0].y - (j === 2 ? 9 : 0.5),
    };
  });
  return { lines, fingers };
}

function exploded(parts, steps, p) {
  for (const {
    ids,
    interval: [a, b],
    offset,
  } of steps.channels) {
    const delta = vec()
      .fromArray(offset)
      .multiplyScalar(1 - smooth(a, b, p));
    for (const id of ids) parts[id].position.add(delta);
  }
}

function cables(scene) {
  const material = new T.MeshBasicMaterial({ color: 0xff713d });
  const cylinder = new T.CylinderGeometry(0.47, 0.47, 1, 7);
  const rods = range(0, 15).map(() => {
    const obj = new T.Mesh(cylinder, material);
    scene.add(obj);
    return obj;
  });
  return (lines, alpha) => {
    if (!alpha) {
      for (const obj of rods) obj.visible = false;
      return;
    }
    let i = 0;
    for (const line of lines)
      for (let j = 1; j < line.length; j++) {
        const a = line[j - 1],
          b = line[j],
          rod = rods[i++];
        rod.visible = alpha > 0;
        if (!rod.visible) continue;
        rod.position.lerpVectors(a, b, 0.5);
        rod.scale.set(alpha, a.distanceTo(b), alpha);
        rod.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
      }
  };
}

// Both the contact calculation and the drawing use this XZ polygon.
export function targetGeometry({ outline, bottom, top, bevel }) {
  const points = [];
  const cx = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
  const cz = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
  const loops = [
    [bottom, 0.74],
    [bottom + bevel, 1],
    [top - bevel, 1],
    [top, 0.74],
  ].map(([y, s]) => outline.map(([x, z]) => [mix(cx, x, s), y, mix(cz, z, s)]));
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    points.push(...loops[0][i], ...loops[0][j], cx, bottom, cz, ...loops[3][j], ...loops[3][i], cx, top, cz);
    for (let k = 0; k < 3; k++) {
      const a = loops[k],
        b = loops[k + 1];
      points.push(...a[i], ...b[i], ...a[j], ...a[j], ...b[i], ...b[j]);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// The orthographic parts plate is a separate surface, never a travel segment.
const station = (steps, u) => mix(steps.assembled, steps.exploded[1], u);
export function assemblyPose(parts, steps, u) {
  for (const m of parts) {
    m.position.set(0, 0, 0);
    m.quaternion.identity();
  }
  if (u === 2) {
    for (const m of parts) {
      m.position.copy(m.userData.pos);
      m.quaternion.copy(m.userData.q);
    }
    return;
  }
  exploded(parts, steps, station(steps, u));
}
const orient = (yaw, pitch, roll) => rot(Y, yaw).multiply(rot(X, -pitch)).multiply(rot(Z, roll));
// The R6 free sweep stays within 101 mm of this wrist-centred pivot.
// Keep the orthographic scale independent of yaw, pitch and finger travel.
export function heroFrame(aspect) {
  return [vec(0, -3, 0), 212 / Math.min(1, aspect)];
}
export function moduleOf(i) {
  if (i >= 95 || [23, 31, 39].includes(i)) return 3;
  if (i >= 16 && i < 40) return (i - 16) % 8 === 6 ? 4 : 2;
  if (i >= 66) return 1;
  if ((i >= 44 && i <= 46) || (i >= 52 && i <= 64)) return 4;
  if (i >= 42 && i <= 51) return 0;
  return 5;
}
function studio(renderer) {
  const room = new T.Scene();
  room.background = new T.Color(0x64656a);
  const geo = new T.PlaneGeometry(1, 1);
  for (const [x, y, z, w, h, p] of [
    [-3, 2, 3, 2, 6, 2.8],
    [4, 0, 1, 1, 7, 3],
    [0, 4, -2, 6, 3, 3.4],
    [-1, -4, 2, 6, 1, 1.1],
    [0, 0, -4, 2, 5, 1.4],
  ]) {
    const strip = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(p, p, p) }));
    strip.position.set(x, y, z);
    strip.scale.set(w, h, 1);
    strip.lookAt(0, 0, 0);
    room.add(strip);
  }
  const pm = new T.PMREMGenerator(renderer),
    map = pm.fromScene(room, 0.04, 0.1, 20, { size: 128 });
  pm.dispose();
  geo.dispose();
  room.children.forEach((m) => m.material.dispose());
  return map;
}
// Keep the original meshes for picking and transparent selection. On drivers
// with native multi-draw, opaque parts share one batch per finish. Instance
// matrices still come from the same absolute R6 part poses.
function makeBatches(scene, parts, base) {
  const instance = [];
  const batches = [];
  for (const material of new Set(base)) {
    const ids = parts.map((_, i) => i).filter((i) => base[i] === material);
    const total = (count) => ids.reduce((n, i) => n + count(parts[i].geometry), 0);
    const batch = new T.BatchedMesh(
      ids.length,
      total((g) => g.attributes.position.count),
      total((g) => g.index.count),
      material,
    );
    batch.sortObjects = false;
    batch.perObjectFrustumCulled = false;
    batch.frustumCulled = false;
    batch.castShadow = batch.receiveShadow = true;
    for (const i of ids) {
      const slot = batch.addInstance(batch.addGeometry(parts[i].geometry));
      instance[i] = { batch, slot };
    }
    scene.add(batch);
    batches.push(batch);
  }
  return {
    show(on) {
      for (const batch of batches) batch.visible = on;
      if (!on) return;
      for (let i = 0; i < parts.length; i++) {
        const m = parts[i],
          { batch, slot } = instance[i];
        batch.setVisibleAt(slot, m.visible);
        if (!m.visible) continue;
        m.updateMatrix();
        batch.setMatrixAt(slot, m.matrix);
        m.visible = false;
      }
    },
    dispose() {
      for (const batch of batches) {
        scene.remove(batch);
        batch.dispose();
      }
    },
  };
}
export async function createStudio(onLost) {
  const canvas = document.createElement('canvas'),
    gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) throw Error('WebGL2 unavailable');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const lite =
    matchMedia('(pointer: coarse), (max-width: 800px)').matches ||
    !!(info && /swiftshader|software|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
  const [raw, table, motion, steps] = await Promise.all(
    [lite ? 'r6-mobile.bin' : 'r6-bodies.bin', 'parts.json', 'motion.json', 'assembly-steps.json'].map(get),
  );
  if ([table, motion, steps].some((x) => x.revision !== 'R6')) throw Error('R6 data mismatch');
  const parts = solids(raw, table.parts),
    base = parts.map((m) => m.material);
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  canvas.addEventListener('webglcontextlost', onLost);
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  const env = studio(renderer);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  scene.add(...parts);
  const batches = gl.getExtension('WEBGL_multi_draw') ? makeBatches(scene, parts, base) : null;
  const ghost = new T.MeshStandardMaterial({
    color: 0x90949f,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    roughness: 0.65,
  });
  let closeups;
  function installCloseups(factory) {
    closeups = factory({ scene, parts, motion, poseGrip, vec, rot, pivot, horn, axis, range, smooth });
    closeups.hide();
  }
  const wire = cables(scene),
    target = new T.Mesh(
      targetGeometry(motion.target),
      new T.MeshStandardMaterial({ color: 0x7289c8, metalness: 0.36, roughness: 0.42 }),
    );
  target.castShadow = target.receiveShadow = true;
  scene.add(target);
  const key = new T.DirectionalLight(0xfffcfb, 2.05),
    rim = new T.DirectionalLight(0xeaf0ff, 3.4);
  scene.add(key, rim, new T.HemisphereLight(0xf8f8ff, 0xc6cbd6, 0.8));
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 768 : 1536);
  Object.assign(key.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 40, far: 950 });
  key.shadow.bias = -0.00016;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 3;
  const floor = new T.Mesh(new T.PlaneGeometry(530, 390), new T.ShadowMaterial({ opacity: 0.17 }));
  floor.position.z = -0.3;
  floor.receiveShadow = true;
  scene.add(floor);
  // The guide lines share a persistent buffer, including their dash distances.
  const axes = steps.channels
    .filter((c) => ['hinge pin', 'lever pin', 'frame fasteners', 'guide', 'drum', 'winder'].includes(c.name))
    .flatMap((c) =>
      c.ids.filter((i) => i < 10 || (i >= 16 && i <= 75)).map((i) => ({ i, c, offset: vec(...c.offset) })),
    );
  const geometry = new T.BufferGeometry();
  const attribute = (name, size) => {
    const a = new T.BufferAttribute(new Float32Array(2 * axes.length * size), size);
    a.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return a;
  };
  const linePoints = attribute('position', 3),
    lineDashes = attribute('lineDistance', 1),
    lineColors = attribute('color', 4);
  const guides = new T.LineSegments(
    geometry,
    new T.LineDashedMaterial({
      color: 0xc34111,
      dashSize: 2,
      gapSize: 1.8,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
  );
  guides.frustumCulled = false;
  scene.add(guides);
  function drawGuides(u, group) {
    guides.visible = u > 0 && u <= 1 && group === -1;
    if (!guides.visible) return;
    let n = 0;
    for (const { i, c, offset } of axes) {
      const amount = 1 - smooth(...c.interval, station(steps, u));
      if (amount <= 0) continue;
      const to = at(parts[i]),
        from = to.clone().addScaledVector(offset, -amount);
      linePoints.setXYZ(n, from.x, from.y, from.z);
      linePoints.setXYZ(n + 1, to.x, to.y, to.z);
      lineColors.setXYZW(n, 1, 1, 1, 0.6 * amount);
      lineColors.setXYZW(n + 1, 1, 1, 1, 0.6 * amount);
      lineDashes.setX(n + 1, amount * offset.length());
      n += 2;
    }
    geometry.setDrawRange(0, n);
    linePoints.needsUpdate = lineDashes.needsUpdate = lineColors.needsUpdate = true;
  }
  const caster = new T.Raycaster();
  let current;
  function pick(x, y, state, low) {
    if (current !== state) render(state, low);
    caster.setFromCamera(new T.Vector2(x, y), camera);
    const first = caster.intersectObjects(parts, false)[0];
    return first ? parts.indexOf(first.object) : -1;
  }
  // Bound projected geometry without allocating vectors per sample. Retain
  // exactly the original sampling order to keep the camera fit unchanged.
  const samples = parts.map((m) => {
    const a = m.geometry.attributes.position,
      step = Math.max(1, Math.floor(a.count / 240));
    const points = new Float32Array(3 * Math.ceil(a.count / step));
    for (let i = 0, j = 0; i < a.count; i += step) {
      points[j++] = a.getX(i);
      points[j++] = a.getY(i);
      points[j++] = a.getZ(i);
    }
    return points;
  });
  const inv = quat(),
    local = quat(),
    basis = new T.Matrix4(),
    offset = vec();
  function frame(aspect, state) {
    inv.copy(camera.quaternion).invert();
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity;
    for (let i = 0; i < parts.length; i++) {
      const m = parts[i],
        a = samples[i];
      const e = basis.makeRotationFromQuaternion(local.multiplyQuaternions(inv, m.quaternion)).elements;
      const d = offset.copy(m.position).applyQuaternion(inv);
      for (let j = 0; j < a.length; j += 3) {
        const x = a[j],
          y = a[j + 1],
          z = a[j + 2];
        const X = e[0] * x + e[4] * y + e[8] * z + d.x,
          Y = e[1] * x + e[5] * y + e[9] * z + d.y,
          Z = e[2] * x + e[6] * y + e[10] * z + d.z;
        x0 = Math.min(x0, X);
        x1 = Math.max(x1, X);
        y0 = Math.min(y0, Y);
        y1 = Math.max(y1, Y);
        z0 = Math.min(z0, Z);
        z1 = Math.max(z1, Z);
      }
    }
    const centre = vec((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyQuaternion(camera.quaternion);
    // The dialog uses this projected aspect to animate the same orthographic fit.
    state.fitAspect = (x1 - x0) / (y1 - y0);
    return [centre, Math.max((x1 - x0) / aspect, y1 - y0) * 1.14];
  }
  // Both grasp views read the same pose. Camera-only gestures can reuse
  // the last set of absolute transforms without recomposing all 98 parts.
  let poseKind, poseValue, gripResult;
  function render(state, low) {
    const { host, u, yaw, pitch, zoom, group, chosen, grip } = state;
    const hero = host.id === 'hero',
      demo = host.id === 'demo',
      detail = host.id === 'linkage',
      flat = smooth(1, 2, u);
    const w = state.width ?? host.clientWidth,
      h = state.height ?? host.clientHeight,
      aspect = w / h;
    if (!w || !h) return;
    const ratio = Math.min(
      Math.max(1.25, devicePixelRatio),
      low ? 1 : lite ? 1.5 : state.detailIndex != null ? 1.6 : 2,
      Math.sqrt((lite ? 1100000 : 3100000) / (w * h)),
    );
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    // Keep a single drawing buffer when two differently sized views overlap.
    if (width > canvas.width || height > canvas.height) {
      renderer.setSize(Math.max(width, canvas.width), Math.max(height, canvas.height), false);
    }
    const bottom = canvas.height - height;
    renderer.setViewport(0, bottom, width, height);
    renderer.setScissor(0, bottom, width, height);
    renderer.setScissorTest(true);
    renderer.shadowMap.enabled = !low && !(lite && (demo || detail || state.detailIndex != null));
    scene.environmentIntensity = 0.68 - 0.23 * flat;
    key.intensity = 2.05 - flat * 0.91;
    const kind = hero ? 'free' : demo || detail ? 'grip' : 'assembly';
    const value = kind === 'assembly' ? u : grip;
    let feature;
    closeups?.hide();
    if (state.detailIndex != null) {
      poseKind = null;
      assemblyPose(parts, steps, 0);
      feature = closeups.run(state, aspect);
    } else if (kind !== poseKind || value !== poseValue) {
      assemblyPose(parts, steps, u);
      gripResult = kind === 'assembly' ? null : poseGrip(parts, motion, grip, hero);
      poseKind = kind;
      poseValue = value;
    }
    let fingers;
    target.visible = demo;
    wire([], 0);
    if (feature) wire(feature.lines, feature.radius);
    if (demo || detail) {
      const result = gripResult;
      fingers = result.fingers;
      if (detail)
        wire(
          result.lines.map((line) => line.slice(0, 2)),
          1,
        );
      if (demo)
        wire(
          result.lines.slice(1).map((line) => line.slice(1)),
          0.85,
        );
    }
    const q = feature
      ? orient(...feature.angles)
      : hero
        ? orient(-18, -25, -44 + (state.roll || 0))
        : detail
          ? orient(-8, 23, 0)
          : demo
            ? orient(4, -79, 0)
            : orient(-18, -24, aspect > 1.3 ? -48 : -35)
                .slerp(orient(-20, 15, aspect > 1.3 ? -55 : -36), Math.min(1, u))
                .slerp(quat(), flat);
    camera.quaternion
      .copy(rot(X, pitch + (state.orbitPitch || 0)))
      .multiply(rot(Y, yaw + (state.orbitYaw || 0)))
      .multiply(q);
    const [centre, span] = feature
      ? [feature.centre, feature.span]
      : flat
        ? [vec(-0.523, 1.268, 19.101), 384.525 / aspect]
        : hero
          ? heroFrame(aspect)
          : detail
            ? [vec(0, 9, 0), Math.max(89, 88 / aspect)]
            : demo
              ? [vec(0, -62, 0), Math.max(122, 129 / aspect)]
              : frame(aspect, state);
    if (hero) {
      centre.add(vec(0, state.floatOffset || 0, 0).applyQuaternion(camera.quaternion));
    }
    const focusOffset = vec();
    if (zoom > 1 && group !== -1) {
      const focus = new T.Box3();
      parts.forEach((m, i) => {
        if (chosen === -1 ? moduleOf(i) === group : i === chosen) focus.expandByPoint(at(m));
      });
      focus
        .getCenter(focusOffset)
        .sub(centre)
        .multiplyScalar(1 - 1 / zoom);
    }
    if (state.focusFrom) focusOffset.lerp(state.focusFrom, 1 - state.focusProgress);
    state.focusOffset = focusOffset;
    centre.add(focusOffset);
    camera.position.set(0, 0, 850).applyQuaternion(camera.quaternion).add(centre);
    const half = span / (2 * zoom * (state.dialogZoom || 1));
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    key.position.set(-225 + flat * 196, 320 - flat * 268, 330).applyQuaternion(camera.quaternion);
    rim.position.set(3, 4, -3).applyQuaternion(camera.quaternion);
    key.shadow.camera.zoom = 1 + 0.85 * (1 - smooth(0, 0.55, u));
    key.shadow.camera.updateProjectionMatrix();
    floor.visible = u === 2 && !yaw && !pitch;
    parts.forEach((m, i) => {
      m.visible = feature
        ? feature.ids.has(i)
        : detail
          ? i >= 40 && i <= 64
          : demo
            ? i === 0 || (i >= 16 && i < 40) || i >= 95
            : true;
      const highlight = chosen !== -1 ? chosen === i : group !== -1 ? moduleOf(i) === group : null;
      m.material = highlight === false ? ghost : base[i];
      m.castShadow = highlight !== false;
    });
    drawGuides(u, group);
    batches?.show(chosen === -1 && group === -1);
    renderer.render(scene, camera);
    if (feature?.branches) {
      const tags = (state.marks ??= host.querySelectorAll('.pins b'));
      feature.branches.forEach(({ branch, touch }, i) => {
        const p = branch.clone().addScaledVector(Y, -10).project(camera);
        tags[i].style.left = (50 + 50 * p.x).toFixed(2) + '%';
        tags[i].style.top = (50 - 50 * p.y).toFixed(2) + '%';
        tags[i].classList.toggle('hit', touch);
      });
    }
    if (hero) {
      const leaders = (state.leaders ??= host.querySelector('.leaders'));
      const anchors = [75, 25].map((id, i) => {
        const a = at(parts[id]).project(camera);
        const x = (a.x + 1) * 200,
          y = (1 - a.y) * 200;
        leaders.children[i + 1].setAttribute('cx', x);
        leaders.children[i + 1].setAttribute('cy', y);
        return [x, y];
      });
      const [[x, y], [x2, y2]] = anchors;
      leaders.firstElementChild.setAttribute('d', `M${x} ${y}H222L255 23H300 M${x2} ${y2}L207 336H129`);
    }
    current = state;
    // One WebGL context. Inactive surfaces retain a bitmap only.
    const surface = (state.surface ??= host.appendChild(document.createElement('canvas')));
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    const ctx = surface.getContext('2d');
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(canvas, 0, 0, width, height, 0, 0, width, height);
    host.classList.add('live');
    if (fingers)
      return fingers.map((f) => {
        const point = detail ? f.branch.clone().addScaledVector(Y, -13) : f.tag.clone();
        const projected = point.project(camera);
        return { ...f, x: 50 * (1 + projected.x), y: 50 * (1 - projected.y) };
      });
  }
  function dispose() {
    canvas.removeEventListener('webglcontextlost', onLost);
    batches?.dispose();
    scene.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    new Set([...base, ghost]).forEach((m) => m.dispose());
    env.dispose();
    key.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {
    render,
    pick,
    dispose,
    installCloseups,
    table: table.parts,
    hits: motion.fingers.map((f) => f.hit),
  };
}
