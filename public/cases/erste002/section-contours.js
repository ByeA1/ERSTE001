import * as THREE from "three";

const containment = (point, polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i].uv,
      b = polygon[j].uv;
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
};

// A closed indexed mesh intersects a plane in rings. Each crossing edge is
// shared by two triangles, so its ID connects segments without fuzzy welding.
export function createContourReader(geometry) {
  const positions = geometry.getAttribute("position").array;
  const indices = geometry.index.array;
  const count = positions.length / 3;
  // The cut translates across a dense CAD shell. Cache vertex projections
  // and the projected extent of each run of triangles for parallel slices.
  const projection = new Float64Array(count);
  const axis = new THREE.Vector3();
  const stride = 32 * 3;
  const blocks = Math.ceil(indices.length / stride);
  const minimum = new Float64Array(blocks);
  const maximum = new Float64Array(blocks);

  function project(normal) {
    axis.copy(normal);
    for (let i = 0, k = 0; i < count; i++, k += 3)
      projection[i] = positions[k] * axis.x + positions[k + 1] * axis.y + positions[k + 2] * axis.z;
    for (let block = 0; block < blocks; block++) {
      const end = Math.min(indices.length, (block + 1) * stride);
      let lo = Infinity, hi = -Infinity;
      for (let i = block * stride; i < end; i++) {
        const d = projection[indices[i]];
        lo = Math.min(lo, d);
        hi = Math.max(hi, d);
      }
      minimum[block] = lo;
      maximum[block] = hi;
    }
  }
  const u = new THREE.Vector3(),
    v = new THREE.Vector3();

  return (plane) => {
    if (!axis.equals(plane.normal)) project(plane.normal);
    const { y } = plane.normal;
    // Keep exact hits at vertices on the retained side to avoid zero-length edges.
    const offset = plane.constant + 1e-9;

    u.set(Math.abs(y) > 0.85 ? 1 : 0, Math.abs(y) > 0.85 ? 0 : 1, 0)
      .cross(plane.normal)
      .normalize();
    v.crossVectors(plane.normal, u);
    const crossings = new Map();
    function vertex(a, b) {
      const key = Math.min(a, b) * count + Math.max(a, b);
      const existing = crossings.get(key);
      if (existing) return existing;
      const da = projection[a] + offset, db = projection[b] + offset;
      const t = da / (da - db);
      const point = new THREE.Vector3(
        THREE.MathUtils.lerp(positions[a * 3], positions[b * 3], t),
        THREE.MathUtils.lerp(positions[a * 3 + 1], positions[b * 3 + 1], t),
        THREE.MathUtils.lerp(positions[a * 3 + 2], positions[b * 3 + 2], t),
      ).addScaledVector(plane.normal, 1e-9);
      const node = {
        point,
        uv: new THREE.Vector2(point.dot(u), point.dot(v)),
        neighbors: [],
        seen: false,
      };
      crossings.set(key, node);
      return node;
    }
    for (let block = 0; block < blocks; block++) {
      if (minimum[block] >= -offset || maximum[block] < -offset) continue;
      const end = Math.min(indices.length, (block + 1) * stride);
      for (let i = block * stride; i < end; i += 3) {
        const a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2];
        const sa = projection[a] >= -offset,
          sb = projection[b] >= -offset,
          sc = projection[c] >= -offset;
        if (sa === sb && sb === sc) continue;
        let first, second;
        if (sa === sb) {
          first = vertex(c, a);
          second = vertex(c, b);
        } else if (sa === sc) {
          first = vertex(b, a);
          second = vertex(b, c);
        } else {
          first = vertex(a, b);
          second = vertex(a, c);
        }
        first.neighbors.push(second);
        second.neighbors.push(first);
      }
    }

    const rings = [];
    for (const seed of crossings.values()) {
      if (seed.seen) continue;
      let ring = [];
      let previous,
        node = seed;
      while (node && !node.seen && node.neighbors.length === 2) {
        node.seen = true;
        ring.push(node);
        const next = node.neighbors.find((neighbor) => neighbor !== previous);
        previous = node;
        node = next;
      }
      if (node !== seed || ring.length < 3) continue;
      // Planar CAD facets can contribute thousands of collinear crossings.
      // Skip straight-through vertices before triangulation, never corners.
      if (ring.length > 64) {
        const corners = ring.filter(({ uv: p }, i) => {
          const a = ring[(i + ring.length - 1) % ring.length].uv;
          const b = ring[(i + 1) % ring.length].uv;
          const dx = b.x - a.x, dy = b.y - a.y;
          const cross = (p.x - a.x) * dy - (p.y - a.y) * dx;
          return cross * cross > 1e-20 * (dx * dx + dy * dy) ||
            (p.x - a.x) * (p.x - b.x) + (p.y - a.y) * (p.y - b.y) >= 0;
        });
        if (corners.length >= 3) ring = corners;
      }
      const area = Math.abs(THREE.ShapeUtils.area(ring.map((item) => item.uv)));
      if (area > 1e-14)
        rings.push({ ring, area, depth: 0, parent: null, holes: [] });
    }

    // A cavity is an odd-depth ring. A solid island inside it starts a new face.
    rings.sort((a, b) => b.area - a.area);
    for (let i = 0; i < rings.length; i++) {
      const item = rings[i];
      for (let j = i - 1; j >= 0; j--) {
        const parent = rings[j];
        if (!containment(item.ring[0].uv, parent.ring)) continue;
        item.parent = parent;
        item.depth = parent.depth + 1;
        if (item.depth % 2 === 1) parent.holes.push(item.ring);
        break;
      }
    }
    const points = [],
      faces = [];
    for (const { depth, ring, holes } of rings) {
      if (depth % 2) continue;
      const outline = ring.map((item) => item.uv);
      const voids = holes.map((hole) => hole.map((item) => item.uv));
      const triangles = THREE.ShapeUtils.triangulateShape(outline, voids);
      const vertices = [ring, ...holes].flat();
      const start = points.length;
      for (const node of vertices) points.push(node.point);
      for (const [a, b, c] of triangles) {
        const p = vertices[a].uv,
          q = vertices[b].uv,
          r = vertices[c].uv;
        const forward =
          (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0;
        faces.push(
          start + a,
          start + (forward ? c : b),
          start + (forward ? b : c),
        );
      }
    }
    return { points, faces };
  };
}
