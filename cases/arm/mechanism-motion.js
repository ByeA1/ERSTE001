// Illustrative cutaways in the R6 export frame (mm). The main assembly,
// the original spring mesh and the stored motion samples are immutable.
export function createCloseups({
  scene,
  parts,
  motion,
  poseGrip,
  vec,
  rot,
  pivot,
  horn,
  axis,
  range,
  smooth,
}) {
  const groups = [
    range(40, 64),
    range(65, 94),
    [...range(24, 31), 96],
    [...range(24, 30)],
    [42, 44, 52, 53, 54, 55],
    [...range(0, 15), 40, 41, 47, 65],
  ].map((ids) => new Set(ids));
  const spring = parts[31].clone();
  spring.geometry = parts[31].geometry.clone();
  spring.frustumCulled = false;
  scene.add(spring);
  const original = parts[31].geometry.attributes;
  const { position, normal } = spring.geometry.attributes;
  const f = motion.fingers[0];
  // Interpolate the leg rotations across the coil for visual explanation only.
  // The upper leg travels with J1 and the lower leg with the distal link.
  const weights = Float32Array.from(
    { length: position.count },
    (_, i) => 1 - smooth(-1.28, 1.28, position.getZ(i)),
  );
  function twist() {
    const a = parts[24],
      b = parts[25];
    const relative = a.quaternion.clone().invert().multiply(b.quaternion);
    const bend = 2 * Math.atan2(relative.z, relative.w);
    const [x, y] = f.j2;
    const p = original.position,
      n = original.normal;
    for (let i = 0; i < weights.length; i++) {
      const angle = weights[i] * bend,
        c = Math.cos(angle),
        s = Math.sin(angle);
      const dx = p.getX(i) - x,
        dy = p.getY(i) - y;
      position.setXY(i, x + dx * c - dy * s, y + dx * s + dy * c);
      normal.setXY(i, n.getX(i) * c - n.getY(i) * s, n.getX(i) * s + n.getY(i) * c);
    }
    position.needsUpdate = normal.needsUpdate = true;
    spring.position.copy(a.position);
    spring.quaternion.copy(a.quaternion);
  }
  const centre = horn.clone().multiplyScalar(-29.4).setY(9);
  function turn(ids, angle, distance = 0) {
    const { q, d } = pivot(centre, rot(axis, angle), axis.clone().multiplyScalar(distance));
    for (const id of ids) {
      parts[id].quaternion.copy(q);
      parts[id].position.copy(d);
    }
  }
  function tension(state, t) {
    // A looped, reversible explanation, with no assumed screw pitch or preload.
    const p = Math.min(t, 1 - t) * 2;
    const release = smooth(0.02, 0.22, p) - smooth(0.7, 0.9, p);
    const winding = smooth(0.23, 0.69, p);
    const angle = 165 * winding;
    turn([44, 55], angle);
    turn([52], 0, 0.45 * release);
    turn([53], 0, 0.95 * release);
    turn([54], 240 * release, 1.65 * release);
    const phase = p < 0.22 ? 0 : p < 0.7 ? 1 : 2;
    const step = t > 0.5 ? 5 - phase : phase;
    setPhase(state, step);
    const linePoint = (y, z) =>
      centre
        .clone()
        .addScaledVector(axis, -0.95)
        .addScaledVector(horn, z)
        .setY(9 + y);
    const path = [
      linePoint(-17, -2.23),
      linePoint(-9, -2.23 - 1.9 * (1 - winding)),
      linePoint(-5, -2.23 - 1.5 * (1 - winding)),
    ];
    // Follow the rotating hole until its mouth reaches the tangent, then
    // increase the wrap angle as the shaft takes up the line.
    const mouth = (angle * Math.PI) / 180,
      tangent = Math.PI / 2;
    const segments = mouth > tangent ? 10 : 0;
    for (let j = 0; j <= segments; j++) {
      const a = segments ? tangent + ((mouth - tangent) * j) / segments : mouth;
      path.push(linePoint(-2.23 * Math.cos(a), -2.23 * Math.sin(a)));
    }
    path.push(linePoint(0, 0));
    return [path];
  }
  // The isolated lever shot exaggerates only the three driver coordinates.
  // Keep pivot frames and the second lever's parent transform exactly as in R6.
  const differential = {
    ...motion,
    samples: motion.samples.map((row) => row.map((v, j) => (j >= 12 ? v * 4 : v))),
  };
  // A centred reference stroke for the separate drum and guide cutaways.
  // Reuse the R6 drum radius and fork axis without changing the grasp cycle.
  const stroke = {
    ...motion,
    samples: [0, 12].map((lift) => [...motion.samples[0].slice(0, 12), lift, 0, 0]),
  };
  function setPhase(state, step) {
    if (state.step === step) return;
    state.step = step;
    state.host.querySelectorAll('.phase span').forEach((el, i) => (el.hidden = i !== step));
  }
  function distribute(state, t) {
    // Linger at the two hand-offs. Keep the camera still during transfer.
    const [a, b] = motion.fingers.map((f) => f.hit);
    const q =
      a * smooth(0.035, 0.225, t) +
      (b - a) * smooth(0.255, 0.44, t) +
      (1 - b) * smooth(0.47, 0.655, t) -
      smooth(0.735, 0.975, t);
    const pose = poseGrip(parts, differential, Math.max(0, Math.min(1, q)));
    const hits = pose.fingers.filter((f) => f.touch).length;
    setPhase(state, t > 0.735 ? 4 : hits);
    return pose;
  }
  function run(state, aspect) {
    const i = state.detailIndex,
      t = state.elapsed / 8400;
    const phase = 2 * Math.PI * t,
      wave = 0.5 * Math.sin(phase),
      sway = 0.5 * Math.cos(phase),
      u = 0.5 - sway;
    spring.visible = i === 3;
    let branches,
      centrePoint,
      angles,
      span,
      lines = [],
      radius = 0.8;
    const fit = (w, h) => Math.max(w / aspect, h);
    if (i === 4) {
      lines = tension(state, t);
      centrePoint = centre.clone().addScaledVector(axis, 1.4).setY(9);
      angles = [178 + 25 * wave, 16 + 5 * sway, -14 + 6 * wave];
      span = fit(31, 20);
      radius = 0.52;
    } else {
      const result =
        i === 0
          ? distribute(state, t)
          : i === 1 || i === 5
            ? poseGrip(parts, stroke, u)
            : poseGrip(parts, motion, u, true);
      if (i !== 0) setPhase(state, t < 0.5 ? 0 : 1);
      switch (i) {
        case 0:
          branches = result.fingers;
          centrePoint = vec(0, 12, 0);
          // Half the previous orbit amplitude and a steady view through the split.
          const settle = 1 - smooth(0.12, 0.24, t) + smooth(0.74, 0.9, t);
          angles = [-19 + 15 * wave * settle, 15 + 6 * sway * settle, -7];
          span = fit(92, 79);
          lines = result.lines.map((line) => line.slice(0, 2));
          break;
        case 1:
          centrePoint = vec(4, 65, -3);
          angles = [32 + 19 * wave, 22 + 7 * sway, 19];
          span = fit(114, 100);
          lines = [result.lines[0]];
          break;
        case 2:
          centrePoint = result.fingers[0].hinge.clone().add(vec(-4, 2, 0));
          angles = [-14 + 16 * wave, -15, 68 + 6 * wave];
          span = fit(86, 54);
          lines = [result.lines[1].slice(1)];
          break;
        case 3:
          twist();
          centrePoint = result.fingers[0].hinge.clone();
          angles = [100 + 10 * wave, -8 + 6 * sway, -22];
          span = fit(19, 12);
          break;
        case 5:
          centrePoint = vec(0, 9, 0);
          angles = [-15 + 21 * wave, -21 + 5 * sway, 22];
          span = fit(134, 124);
          lines = [[result.lines[0][0], vec(0, 46, 0)]];
          break;
      }
    }
    return { ids: groups[i], centre: centrePoint, angles, span, lines, radius, branches };
  }
  return {
    run,
    hide() {
      spring.visible = false;
    },
  };
}
