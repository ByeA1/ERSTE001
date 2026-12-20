import { assemblyPose, heroFrame, poseGrip, solids, moduleOf } from '../public/cases/arm/r6-scene.js';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const read = (name) => readFileSync('public/cases/arm/' + name);
const [table, motion, steps] = ['parts', 'motion', 'assembly-steps'].map((n) =>
  JSON.parse(read(n + '.json')),
);
assert.equal(createHash('sha256').update(read('r6-bodies.bin')).digest('hex'), table.sha256);
assert.equal(motion.kind, 'illustration');
assert.equal(new Set(table.parts.map((_, i) => moduleOf(i))).size, 6);
for (const variant of ['bodies', 'mobile']) {
  const buffer = gunzipSync(read('r6-' + variant + '.bin'));
  const parts = solids(
    buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
    table.parts,
  );
  const matrices = (u) => {
    assemblyPose(parts, steps, u);
    return parts.flatMap((m) => {
      m.updateMatrix();
      return m.matrix.elements.map((v) => (v === 0 ? 0 : v));
    });
  };
  const samples = Array.from({ length: 41 }, (_, i) => i / 40);
  const refs = samples.map(matrices);
  for (let j = 0; j < 10; j++) {
    for (const i of [...samples.keys()].reverse()) assert.deepEqual(matrices(samples[i]), refs[i]);
    for (const i of samples.keys()) assert.deepEqual(matrices(samples[i]), refs[i]);
  }
  for (const u of [0, 1, 2]) {
    assemblyPose(parts, steps, u);
    parts.forEach((m, i) => {
      const offset = [0, 0, 0];
      for (const channel of steps.channels)
        if (channel.ids.includes(i)) channel.offset.forEach((x, k) => (offset[k] += x));
      const target = u === 2 ? table.parts[i].flat : [...offset.map((x) => u * x), 0, 0, 0, 1];
      const actual = [...m.position.toArray(), ...m.quaternion.toArray()];
      assert.ok(
        actual.every((x, k) => Math.abs(x - target[k]) < 1e-5),
        'pose ' + u + ' part ' + i,
      );
    });
  }
  const before = matrices(1 - 1e-7),
    after = matrices(1);
  assert.ok(before.every((x, i) => Math.abs(x - after[i]) < 1e-4));
  assemblyPose(parts, steps, 2);
  const lever = parts[42].geometry.attributes.position;
  const bounds = parts[42].geometry.boundingBox.clone().makeEmpty();
  for (let k = 0; k < lever.count; k++) {
    const p = parts[42].position
      .clone()
      .fromBufferAttribute(lever, k)
      .applyQuaternion(parts[42].quaternion)
      .add(parts[42].position);
    bounds.expandByPoint(p);
  }
  assert.ok(
    bounds.max.y - bounds.min.y > 53 && bounds.max.z < 10.1 && Math.abs(bounds.min.z) < 0.02,
    'L1 must lie flat',
  );
  const contact = (q) => {
    assemblyPose(parts, steps, 0);
    const { fingers } = poseGrip(parts, motion, q);
    for (let j = 0; j < 3; j++) {
      const { first, theta, limit } = motion.fingers[j],
        c = Math.cos((theta * Math.PI) / 180),
        s = Math.sin((theta * Math.PI) / 180);
      const radial = (p) => p.x * c + p.z * s;
      const support = Math.max(...motion.target.outline.map(([x, z]) => x * c + z * s));
      assert.ok(Math.abs(support - limit) < 1e-5);
      const { pad, touch } = fingers[j];
      assert.ok(radial(pad) >= support - 1e-5);
      if (touch) assert.ok(Math.abs(radial(pad) - support) < 0.1);
      // Check both links against the whole supporting half-space, including
      // interpolated frames and the simplified mobile tessellation.
      for (const m of parts.slice(first, first + 2)) {
        const pos = m.geometry.attributes.position,
          pt = m.position.clone();
        for (let k = 0; k < pos.count; k++) {
          pt.fromBufferAttribute(pos, k).applyQuaternion(m.quaternion).add(m.position);
          if (pt.y > motion.target.bottom && pt.y < motion.target.top)
            assert.ok(
              radial(pt) > support - 0.05,
              'Finger ' + j + ' inside target at ' + q + ' by ' + (support - radial(pt)),
            );
        }
      }
    }
    return fingers.map((f) => f.touch);
  };
  for (let i = 0; i <= 320; i++) contact(i / 320);
  assemblyPose(parts, steps, 0);
  // Bounding a sphere around the fixed pivot checks every orientation, including
  // an arbitrary mid-drag angle with the full vertical bob at the same time.
  const [pivot, span] = heroFrame(1);
  assert.equal(span, 212);
  for (const aspect of [0.78, 1, 1.4])
    assert.ok(Math.abs(heroFrame(aspect)[1] * Math.min(aspect, 1) - span) < 1e-9);
  let radiusSq = 0;
  const point = pivot.clone();
  for (let sample = 0; sample < motion.free.length; sample++) {
    poseGrip(parts, motion, sample / (motion.free.length - 1), true);
    for (const mesh of parts) {
      const a = mesh.geometry.attributes.position;
      for (let j = 0; j < a.count; j++) {
        point.fromBufferAttribute(a, j).applyQuaternion(mesh.quaternion).add(mesh.position);
        radiusSq = Math.max(radiusSq, point.distanceToSquared(pivot));
      }
    }
  }
  assert.ok(Math.sqrt(radiusSq) + 3.3 < span / 2, 'fixed hero frame clips the free sweep');
  console.log(variant, 'max hero radius', Math.sqrt(radiusSq).toFixed(2), 'mm');
  poseGrip(parts, motion, 0, true);
  assert.ok(
    parts.every(
      (m) => m.position.length() < 1e-5 && m.quaternion.angleTo(m.quaternion.clone().identity()) < 1e-5,
    ),
  );
  assert.deepEqual(contact(0.65), [true, false, false]);
  assert.deepEqual(contact(0.91), [true, true, false]);
  assert.deepEqual(contact(1), [true, true, true]);
  assert.deepEqual(matrices(0), refs[0]);
  console.log(
    variant,
    '98 bodies × 41 positions × 10 round trips, endpoints, 321 illustrative pad projections and contact order OK',
  );
}
