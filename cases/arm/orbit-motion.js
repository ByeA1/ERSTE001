// Pointer timestamps in ms and angles in degrees. Integrate from the release
// pose, so the travelled angle does not depend on the display refresh rate.
const shortest = (angle) => angle - 360 * Math.round(angle / 360);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function beginDrag(s, e, width) {
  return {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    yaw: s.yaw,
    pitch: s.pitch,
    last: e.timeStamp,
    ax: 0,
    ay: 0,
    vx: 0,
    vy: 0,
    moved: false,
    scale: clamp(290 / width, 0.39, 0.65) / Math.sqrt(s.zoom),
  };
}
export function dragTo(s, d, e) {
  const dx = e.clientX - d.x,
    dy = e.clientY - d.y;
  if (e.pointerType === 'touch' && !s.expanded) return false;
  if (!d.moved && Math.hypot(dx, dy) < 5) return false;
  const ax = -dx * d.scale,
    ay = -dy * d.scale;
  const dt = e.timeStamp - d.last;
  if (dt > 0) {
    const blend = !d.moved || dt > 90 ? 1 : 1 - Math.exp(-dt / 32);
    d.vx += ((ax - d.ax) / Math.max(5, dt) - d.vx) * blend;
    d.vy += ((ay - d.ay) / Math.max(5, dt) - d.vy) * blend;
    d.ax = ax;
    d.ay = ay;
    d.last = e.timeStamp;
  }
  d.moved = true;
  s.yaw = d.yaw + ax;
  s.pitch = d.pitch + ay;
  return true;
}
export function coast(s, d, stamp, now) {
  const speed = Math.hypot(d.vx, d.vy);
  const rest = Math.max(0, stamp - d.last - 18);
  const v = Math.max(0, speed * Math.exp(-rest / 31) - 0.038);
  if (!d.moved || rest > 95 || v < 0.012) return null;
  const launch = 0.63 * Math.tanh(v / 0.63);
  const tau = 135 + 138 * launch;
  const distance = launch * tau;
  return {
    start: now,
    duration: tau * Math.log(distance / 0.23),
    tau,
    yaw: s.yaw,
    pitch: s.pitch,
    dx: (d.vx / speed) * distance,
    dy: (d.vy / speed) * distance,
  };
}
export function tweenCamera(s, to, duration, now) {
  const from = {};
  for (const key in to) {
    const value = s[key] ?? 0;
    from[key] = key === 'yaw' || key === 'pitch' ? to[key] + shortest(value - to[key]) : value;
  }
  return { from, to, start: now, duration };
}
export function advanceCamera(s, now) {
  const m = s.cameraMove;
  if (!m) return;
  const elapsed = clamp(now - m.start, 0, m.duration);
  const done = elapsed >= m.duration;
  if (m.tau) {
    const fraction = done ? 1 : -Math.expm1(-elapsed / m.tau);
    s.yaw = m.yaw + fraction * m.dx;
    s.pitch = m.pitch + fraction * m.dy;
  } else {
    const t = elapsed / m.duration;
    // A moving target needs zero blend velocity and acceleration at both ends.
    if (m.follow) m.follow(m.to, t, now);
    const ease = m.follow ? t ** 3 * (10 + t * (6 * t - 15)) : t * t * (3 - 2 * t);
    for (const key in m.to) s[key] = done ? m.to[key] : m.from[key] + (m.to[key] - m.from[key]) * ease;
  }
  if (done) s.cameraMove = null;
  s.dirty = true;
}
