/**
 * Bakes the resting heap for the hero.
 *
 * 2,080 slabs (one per week of a 40-year career) are dropped with a real rigid-body
 * solver, offline. Only the final pose of each slab is shipped, quantised to 16 bits,
 * so the page gets a physically true pile for about 33 KB and no physics engine.
 *
 *   node scripts/bake-heap.mjs
 *
 * Output: Int16LE, 8 values per slab: x y z (1/512 unit), qx qy qz qw (1/32767), open sky 0..1000.
 * Slabs are written in calendar order (row = year, column = week) so that when the heap
 * unrolls into the 40-year field, neighbours stay neighbours.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import { writeFileSync } from 'node:fs';

const N = 2080, COLS = 52, ROWS = 40;
const W = 1, H = 1.3, D = 0.26, LEAN = Math.tan((19 * Math.PI) / 180);

let seed = 40;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());

await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -28, z: 0 });
world.timestep = 1 / 60;

const fixed = (hx, hy, hz, x, y, z, tilt = 0) => {
  const q = { x: Math.sin(tilt / 2), y: 0, z: 0, w: Math.cos(tilt / 2) };
  world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(q).setFriction(0.9));
};
fixed(80, 0.5, 60, 0, -0.5, 0);
fixed(80, 150, 0.5, 0, 150, -8.5);

const pts = [];
for (const z of [-D / 2, D / 2]) for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) pts.push(x + y * LEAN, y, z);
const hull = new Float32Array(pts);

const spawnX = () => {
  const r = rnd();
  if (r < 0.52) return 10.5 + gauss() * 4.6;   // the big mound, right of the headline
  if (r < 0.7) return -13 + gauss() * 4.2;     // a smaller one, far left
  return -22 + rnd() * 46;                     // the spill that joins them
};
const bodies = [];
for (let i = 0; i < N; i++) {
  const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), c = rnd() * Math.PI;
  const s = Math.sin(c);
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnX(), 3 + (i / N) * 95 + rnd() * 3, -1.2 + gauss() * 2.3)
      .setRotation({ x: Math.sin(b) * Math.cos(a) * s, y: Math.sin(b) * Math.sin(a) * s, z: Math.cos(b) * s, w: Math.cos(c) })
      .setAngvel({ x: gauss() * 3, y: gauss() * 3, z: gauss() * 3 })
      .setLinvel(0, -10, 0).setAngularDamping(0.4),
  );
  world.createCollider(RAPIER.ColliderDesc.convexHull(hull).setFriction(0.55).setRestitution(0.04).setDensity(1), body);
  bodies.push(body);
}
const t0 = Date.now();
let steps = 0;
while (steps < 1000 && Date.now() - t0 < 50000) { world.step(); steps++; if (steps > 380 && steps % 40 === 0 && bodies.every((b) => b.isSleeping())) break; }

const rest = bodies.map((b) => { const p = b.translation(), q = b.rotation(); return { p, q, sky: 1 }; });
/* how much open sky each slab sees: count neighbours above it inside a cone */
for (const a of rest) {
  let block = 0;
  for (const b of rest) {
    if (a === b) continue;
    const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z;
    if (dy < 0.05 || dy > 4) continue;
    const r2 = dx * dx + dz * dz, lim = 0.55 + dy * 0.75;
    if (r2 < lim * lim) block += (1 - Math.sqrt(r2) / lim) / (0.7 + dy * 0.45);
  }
  a.sky = 1 / (1 + block * 0.62);
}
/* calendar order: columns follow x, rows follow depth then height */
rest.sort((a, b) => a.p.x - b.p.x);
const ordered = new Array(N);
for (let c = 0; c < COLS; c++) {
  const col = rest.slice(c * ROWS, (c + 1) * ROWS).sort((a, b) => (b.p.z - a.p.z) + (a.p.y - b.p.y) * 0.8);
  col.forEach((s, r) => { ordered[r * COLS + c] = s; });
}
const out = new Int16Array(N * 8);
const q16 = (v, k) => Math.max(-32767, Math.min(32767, Math.round(v * k)));
let maxY = 0;
ordered.forEach((s, i) => {
  maxY = Math.max(maxY, s.p.y);
  out.set([q16(s.p.x, 512), q16(s.p.y, 512), q16(s.p.z, 512), q16(s.q.x, 32767), q16(s.q.y, 32767), q16(s.q.z, 32767), q16(s.q.w, 32767), Math.round(s.sky * 1000)], i * 8);
});
writeFileSync(new URL('../public/world/heap.bin', import.meta.url), Buffer.from(out.buffer));
const moving = bodies.filter((b) => !b.isSleeping()).length;
console.log('steps', steps, 'ms', Date.now() - t0, 'still moving', moving, 'top', maxY.toFixed(2), 'x', rest[0].p.x.toFixed(1), rest[N - 1].p.x.toFixed(1), 'bytes', out.byteLength);
