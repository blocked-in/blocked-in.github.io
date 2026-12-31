// Finds a drivable route between two poses around fixed obstacles (hybrid A*).
import { overlap, angleDiff, toWorld } from '../js/sim.js';
let X0 = -14, X1 = 62, Z0 = -10, Z1 = 10;
export const setBounds = (D) => { X0 = Math.floor(D.west) - 1; Z1 = Math.ceil(Math.max(9, D.D)) + 1; Z0 = -Z1; };
export function plan(solids, s, from, to, { margin = 0.18, steerUse = 0.9, res = 0.45, cap = 60000, snug = 0.13, tol = 0.35, atol = 0.07 } = {}) {
  const d = s.ax, STEP = 0.6, NA = 72, rear = (p) => ({ x: p.x - Math.cos(p.a) * d, z: p.z - Math.sin(p.a) * d, a: p.a });
  const body = (p, m) => ({ x: p.x + Math.cos(p.a) * d, z: p.z + Math.sin(p.a) * d, a: p.a, hl: s.hl + m, hw: s.hw + m });
  const a0 = rear(from), g = rear(to);
  // Starting snug against something is fine as long as the route opens up.
  const free = (p, near) => { const b = body(p, near ? Math.min(snug, margin) : margin); return !solids.some((o) => overlap(b, o)); };
  const W = (X1 - X0) * 2, H = (Z1 - Z0) * 2, h = new Float32Array(W * H).fill(1e9), cell = (x, z) => { const i = Math.floor((x - X0) * 2), j = Math.floor((z - Z0) * 2); return i < 0 || j < 0 || i >= W || j >= H ? -1 : i + W * j; };
  const bl = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) bl[i + W * j] = solids.some((o) => overlap({ x: X0 + i / 2 + 0.25, z: Z0 + j / 2 + 0.25, a: 0, hl: 0.3, hw: 0.3 }, o)) ? 1 : 0;
  let q = [cell(g.x, g.z)]; if (q[0] < 0) return null; h[q[0]] = 0;
  while (q.length) { const n = []; for (const c of q) { const i = c % W, j = c / W | 0; for (const [u, v, w] of [[1, 0, .5], [-1, 0, .5], [0, 1, .5], [0, -1, .5], [1, 1, .7], [1, -1, .7], [-1, 1, .7], [-1, -1, .7]]) { const x = i + u, y = j + v, e = x + W * y; if (x < 0 || y < 0 || x >= W || y >= H || bl[e]) continue; if (h[c] + w < h[e] - 1e-4) { h[e] = h[c] + w; n.push(e); } } } q = n; }
  const heap = [], push = (n) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[i].f <= heap[c].f) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  const key = (p) => `${Math.round(p.x / res)},${Math.round(p.z / res)},${((Math.round(p.a / (2 * Math.PI) * NA) % NA) + NA) % NA}`;
  const seen = new Map(), max = s.steer * steerUse; push({ ...a0, c: 0, f: 0, dir: 0, st: 0 }); let n = 0;
  while (heap.length && n++ < cap) {
    const p = pop(), k = key(p); if (seen.has(k) && seen.get(k) <= p.c) continue; seen.set(k, p.c);
    if (Math.hypot(p.x - g.x, p.z - g.z) < tol && Math.abs(angleDiff(p.a, g.a)) < atol) { const out = []; for (let m = p; m; m = m.up) out.unshift({ x: m.x, z: m.z, dir: m.dir, a: m.a, st: m.st }); out[0].dir = out[1]?.dir ?? 1; const segs = []; let cur; out.forEach((o, i) => { if (!i) return; if (!cur || cur.rev !== o.dir < 0) { cur = { rev: o.dir < 0, pts: [[out[i - 1].x, out[i - 1].z, out[i - 1].a, o.st]] }; segs.push(cur); } cur.pts.push([o.x, o.z, o.a, o.st]); }); return segs; }
    const near = Math.hypot(p.x - a0.x, p.z - a0.z) < 1.6;
    for (const dir of [1, -1]) for (const u of [0, 0.4, -0.4, 1, -1]) {
      const st = u * max, da = dir * STEP / s.wb * Math.tan(st), m = { x: p.x + Math.cos(p.a + da / 2) * dir * STEP, z: p.z + Math.sin(p.a + da / 2) * dir * STEP, a: p.a + da, dir, st, up: p };
      const c = cell(m.x, m.z); if (c < 0 || h[c] > 1e8 || !free(m, near)) continue;
      m.c = p.c + STEP * (dir < 0 ? 1.4 : 1) + (p.dir && p.dir !== dir ? 4 : 0) + Math.abs(st - p.st) * 0.4; m.f = m.c + 1.3 * Math.max(h[c], Math.hypot(m.x - g.x, m.z - g.z)); push(m);
    }
  }
  return null;
}
// A walking route for a person, on a 20 cm grid.
export function walkPath(solids, from, to, r = 0.17) {
  const k = 5, W = (X1 - X0) * k, H = (Z1 - Z0) * k, id = (x, z) => Math.round((x - X0) * k) + W * Math.round((z - Z0) * k), xy = (c) => [X0 + (c % W) / k, Z0 + (c / W | 0) / k], ok = new Int8Array(W * H).fill(-1);
  const free = (c) => { if (ok[c] < 0) { const [x, z] = xy(c); ok[c] = solids.every((o) => { const dx = x - o.x, dz = z - o.z, C = Math.cos(o.a), S = Math.sin(o.a); return Math.hypot(Math.max(0, Math.abs(dx * C + dz * S) - o.hl), Math.max(0, Math.abs(-dx * S + dz * C) - o.hw)) >= r; }) ? 1 : 0; } return ok[c]; };
  const a = id(...from), b = id(...to), up = new Int32Array(W * H).fill(-1); up[a] = a; let q = [a], end = -1;
  const near = (c) => { const [x, z] = xy(c); return Math.hypot(x - to[0], z - to[1]) < 0.35; };
  while (q.length && end < 0) { const n = []; for (const c of q) { if (near(c)) { end = c; break; } for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const e = c + d; if (e < 0 || e >= W * H || up[e] >= 0) continue; if (!free(e)) { const [x, z] = xy(e); if (Math.hypot(x - from[0], z - from[1]) > 0.5) continue; } up[e] = c; n.push(e); } } q = n; }
  if (end < 0) return null; const out = []; for (let c = end; c !== a; c = up[c]) out.unshift(xy(c)); return out;
}
