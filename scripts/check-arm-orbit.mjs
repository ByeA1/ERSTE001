import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceCamera, beginDrag, coast, dragTo, tweenCamera } from '../public/cases/arm/orbit-motion.js';
const pos = (t, x, y = 0) => ({ pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, timeStamp: t });
function flick(duration = 120, rest = 0) {
  const s = { yaw: 15, pitch: 10, zoom: 1 };
  const d = beginDrag(s, pos(0, 0), 680);
  for (let i = 1; i <= 8; i++) dragTo(s, d, pos((duration * i) / 8, i * 17, -i * 4));
  s.cameraMove = coast(s, d, duration + rest, 0);
  return s;
}
test('flick decays in the release direction, independent of frame rate', () => {
  let end;
  for (const fps of [24, 30, 60, 90, 120, 144]) {
    const s = flick();
    let t = 0;
    const start = s.yaw;
    while (s.cameraMove) {
      const before = { ...s };
      advanceCamera(s, (t += 1000 / fps));
      assert.ok(s.yaw < before.yaw && s.pitch > before.pitch);
      assert.ok(t < 1500);
    }
    assert.ok(start - s.yaw > 40 && start - s.yaw < 145);
    if (end) assert.deepEqual([s.yaw, s.pitch], end);
    end = [s.yaw, s.pitch];
  }
});
test('slow release, deliberate hold and near-vertical touch do not fling', () => {
  assert.equal(flick(2200).cameraMove, null);
  assert.equal(flick(90, 140).cameraMove, null);
  const s = { yaw: 0, pitch: 0, zoom: 1 },
    d = beginDrag(s, pos(0, 0), 320);
  assert.equal(dragTo(s, d, { ...pos(24, 1, 22), pointerType: 'touch' }), false);
  assert.equal(coast(s, d, 25, 25), null);
});
test('vertical touch rotates freely in the model dialog', () => {
  const s = { yaw: 0, pitch: 0, zoom: 1, expanded: true };
  const d = beginDrag(s, pos(0, 0), 320);
  assert.ok(dragTo(s, d, { ...pos(24, 0, 22), pointerType: 'touch' }));
  assert.ok(s.pitch < 0);
  assert.equal(s.yaw, 0);
});
test('fast reversal changes the launch direction and a new move cancels the old one', () => {
  const s = { yaw: 0, pitch: 0, zoom: 1 },
    d = beginDrag(s, pos(0, 0), 550);
  dragTo(s, d, pos(50, 120));
  dragTo(s, d, pos(100, 55));
  s.cameraMove = coast(s, d, 105, 105);
  assert.ok(s.cameraMove.dx > 0);
  advanceCamera(s, 198);
  s.cameraMove = tweenCamera(s, { yaw: 0, pitch: 0, zoom: 1 }, 320, 200);
  advanceCamera(s, 600);
  assert.deepEqual([s.yaw, s.pitch, s.zoom, s.cameraMove], [0, 0, 1, null]);
});
test('reset takes the short arc after multiple turns and has exact endpoints', () => {
  const s = { yaw: 1071, pitch: -709, zoom: 2 };
  s.cameraMove = tweenCamera(s, { yaw: 0, pitch: 0, zoom: 1 }, 320, 20);
  advanceCamera(s, 180);
  assert.deepEqual([s.yaw, s.pitch, s.zoom], [-4.5, 5.5, 1.5]);
  advanceCamera(s, 340);
  assert.deepEqual([s.yaw, s.pitch, s.zoom], [0, 0, 1]);
});
test('return meets the moving orbit at its velocity, including a late frame', () => {
  for (const duration of [380, 820]) {
    const sample = (now) => {
      const s = { yaw: 715, orbitYaw: -6, grip: 0.8 };
      s.cameraMove = tweenCamera(s, { yaw: 0, orbitYaw: 0, grip: 0 }, duration, 0);
      s.cameraMove.follow = (target, t, time) => {
        const angle = ((time - duration) * Math.PI) / 3900;
        target.orbitYaw = 6.8 * Math.sin(angle);
        target.grip = (1 - Math.cos(angle)) / 2;
      };
      advanceCamera(s, now);
      return s;
    };
    const before = sample(duration - 1);
    const after = sample(duration + 1);
    assert.ok(Math.abs(before.yaw + before.orbitYaw + after.orbitYaw) < 0.00001);
    assert.equal(after.cameraMove, null);
    const late = sample(duration + 12);
    assert.equal(late.orbitYaw, 6.8 * Math.sin((12 * Math.PI) / 3900));
    assert.ok(late.grip > 0);
  }
});
