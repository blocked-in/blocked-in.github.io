// Boxed In: driving, doors and collisions. No drawing code, so whole nights can be tested on their own.
// Ground plane is x and z. Heading 0 faces +x and a larger heading turns right. Metres and seconds.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// rear: rear axle to back bumper. seat: driver's position along the car from its middle. door: how the doors open.
export const CARS = {
  pip: { name: 'the Pip', L: 2.75, W: 1.55, H: 1.5, wb: 1.85, rear: 0.45, steer: 0.68, rate: 2.7, accel: 4.4, brake: 12, max: 5.5, seat: 0.1, door: 'side', dl: 0.95, hatch: true, mass: 0.6 },
  sedan: { name: 'the Harbor sedan', L: 4.5, W: 1.8, H: 1.45, wb: 2.7, rear: 0.9, steer: 0.62, rate: 2.2, accel: 3.0, brake: 9.5, max: 5.5, seat: 0.15, door: 'side', dl: 1.1, mass: 1.4 },
  minivan: { name: 'the minivan', L: 4.9, W: 1.95, H: 1.8, wb: 3.0, rear: 0.95, steer: 0.62, rate: 2.0, accel: 2.7, brake: 9, max: 5.2, seat: 0.85, door: 'side', dl: 1.1, hatch: true, mass: 1.8 },
  marlowe: { name: 'the Marlowe', L: 5.9, W: 2.0, H: 1.45, wb: 3.3, rear: 1.4, steer: 0.62, rate: 1.7, accel: 2.4, brake: 3.4, max: 5.2, seat: 0.0, door: 'side', dl: 1.35, mass: 2 },
  vespertine: { name: 'the Vespertine', L: 4.4, W: 1.95, H: 1.1, wb: 2.6, rear: 0.85, steer: 0.58, rate: 2.6, accel: 5.4, brake: 13, max: 6, seat: 0.1, door: 'up', dl: 1.2, mass: 1.4, low: true },
  bandvan: { name: "the band's van", L: 5.2, W: 2.0, H: 2.15, wb: 3.1, rear: 1.0, steer: 0.62, rate: 1.9, accel: 2.6, brake: 8, max: 5.2, seat: 1.15, door: 'side', dl: 1.05, hatch: true, mass: 2.2, drums: true },
  duchess: { name: 'the Duchess', L: 9.0, W: 2.0, H: 1.5, wb: 6.0, rear: 1.4, steer: 0.68, rate: 1.7, accel: 2.0, brake: 7, max: 5, seat: 1.75, door: 'side', dl: 1.15, mass: 3 },
  farm: { name: 'the Farm Truck', L: 5.6, W: 2.1, H: 2.75, wb: 3.5, rear: 1.15, steer: 0.62, rate: 1.8, accel: 2.4, brake: 7.5, max: 5.2, seat: 0.75, door: 'side', dl: 1.05, mass: 2.4, chickens: true },
  whisper: { name: 'the Whisper', L: 4.55, W: 1.85, H: 1.5, wb: 2.85, rear: 0.85, steer: 0.62, rate: 2.5, accel: 4.6, brake: 11, max: 5.6, seat: 0.2, door: 'side', dl: 1.1, hatch: true, mass: 1.5, silent: true },
};
for (const s of Object.values(CARS)) { s.hl = s.L / 2; s.hw = s.W / 2; s.ax = s.hl - s.rear; }

export function overlap(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z, ra = Math.hypot(a.hl, a.hw) + Math.hypot(b.hl, b.hw);
  if (dx * dx + dz * dz > ra * ra) return null;
  let best = null;
  const ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a);
  for (const [ux, uz] of [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]]) {
    const r = a.hl * Math.abs(ca * ux + sa * uz) + a.hw * Math.abs(-sa * ux + ca * uz) + b.hl * Math.abs(cb * ux + sb * uz) + b.hw * Math.abs(-sb * ux + cb * uz);
    const d = dx * ux + dz * uz, depth = r - Math.abs(d);
    if (depth <= 0) return null;
    if (!best || depth < best.depth) { const k = d < 0 ? -1 : 1; best = { depth, x: ux * k, z: uz * k }; }
  }
  return best;
}
export const corners = (b) => { const c = Math.cos(b.a), s = Math.sin(b.a); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + i * b.hl * c - j * b.hw * s, b.z + i * b.hl * s + j * b.hw * c]); };
export const toWorld = (b, f, r) => [b.x + Math.cos(b.a) * f - Math.sin(b.a) * r, b.z + Math.sin(b.a) * f + Math.cos(b.a) * r];
export const toLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a); return [dx * c + dz * s, -dx * s + dz * c]; };
export function pointGap(x, z, b) { const [f, r] = toLocal(b, x, z); return Math.hypot(Math.max(0, Math.abs(f) - b.hl), Math.max(0, Math.abs(r) - b.hw)); }
// Smallest gap between two boxes, with the nearest point on the second one.
export function boxGap(a, b) {
  if (overlap(a, b)) return { d: 0, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  let best = { d: 1e9 };
  for (const [x, z] of corners(a)) { const [f, r] = toLocal(b, x, z), cf = clamp(f, -b.hl, b.hl), cr = clamp(r, -b.hw, b.hw), d = Math.hypot(f - cf, r - cr); if (d < best.d) { const [px, pz] = toWorld(b, cf, cr); best = { d, x: px, z: pz }; } }
  for (const [x, z] of corners(b)) { const d = pointGap(x, z, a); if (d < best.d) best = { d, x, z }; }
  return best;
}
export const boxOf = (c) => ({ x: c.x, z: c.z, a: c.a, hl: c.spec.hl, hw: c.spec.hw });

// Every garage hangs off the same ramp up to the hotel's front steps. Floors only slope along x.
export const RAMP = { x0: 10.4, x1: 26.4, h: 3.4, w: 2.9 };
const eased = (x, x0, x1, h, e = 0.14) => { const t = clamp((x - x0) / (x1 - x0), 0, 1), f = (u) => u < e ? u * u / (2 * e) : u > 1 - e ? 1 - e - (1 - u) * (1 - u) / (2 * e) : u - e / 2; return h * f(t) / (1 - e); };
let base = null;
export const setFloor = (deck) => { base = deck.floor; };
export const height = (x) => x >= RAMP.x0 ? eased(x, RAMP.x0, RAMP.x1, RAMP.h) : base ? base(x) : 0;
export const slopeAt = (x) => height(x + 0.5) - height(x - 0.5);

export function makeDeck(kind = 'one', { wide = false } = {}) {
  const R = RAMP, solids = [], bays = [], pillars = [], pipes = [], D = { kind, solids, bays, pillars, pipes, floor: null, east: 60, D: 8.8,
    pickup: { x: 40, z: -3.4 }, steps: { x: 40, z: -6.7 }, drop: { x: 39, z: 4.6, hl: 6.5, hw: 2.4, a: 0 }, inGarage: (x) => x < R.x0 };
  const box = (x0, x1, z0, z1, kind, h = 3.4) => { const s = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: 0, hl: (x1 - x0) / 2, hw: (z1 - z0) / 2, kind, h }; solids.push(s); return s; };
  const bay = (x, z, a, hl, hw, side) => { const b = { x, z, a, hl, hw, side, n: bays.length + 1 }; bays.push(b); return b; };
  const pillar = (x, z) => pillars.push(box(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 'pillar'));
  if (kind === 'ramps') { // two landings joined by a long slope, with parallel spaces along it
    const bw = wide ? 3 : 2.7, sl = 3.2, dw = wide ? 2.75 : 2.5; Object.assign(D, { bw, aisle: 7, west: -28.6, D: 8.8, slope: [-18.5, 1.6], sideW: sl + dw, drop2: 2.4 }); D.floor = (x) => -2.4 + eased(x, -18.5, 1.6, 2.4, 0.1);
    for (const x0 of [R.x0 - 1.5, -19.2]) for (const side of [-1, 1]) { for (let i = 0; i < 2; i++) bay(x0 - bw * (i + 0.5), side * 6.15, side * Math.PI / 2, 2.65, bw / 2, side); pillar(x0 - bw * 2 - 0.45, side * 4.4); }
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) Object.assign(bay(-2.1 - i * 6.3, side * (sl + dw / 2), 0, 3.05, dw / 2, side), { along: true });
    for (const s of [-1, 1]) box(D.slope[0], D.slope[1], s < 0 ? -9.8 : D.sideW, s < 0 ? -D.sideW : 9.8, 'wall');
    bays[0].charge = bays[2].charge = true; pipes.push({ x: -21.9, z: -6.6, a: 0, hl: 2.7, hw: 0.12, h: 2.55 });
  } else if (kind === 'carousel') { // a turntable ringed by bays
    const cx = -2, r = 6.35, out = wide ? 12.35 : 12.2; Object.assign(D, { west: cx - out, D: out, aisle: 12, table: { x: cx, z: 0, r }, ring: out });
    for (let i = 0; i < 11; i++) { const t = Math.PI / 4 + i * 0.4712; bay(cx + Math.cos(t) * 9.25, Math.sin(t) * 9.25, t, 2.65, wide ? 1.5 : 1.4); if (i < 10) { const u = t + 0.2356; pillar(cx + Math.cos(u) * 10.2, Math.sin(u) * 10.2); pillars.at(-1).round = true; } }
    const n = 22, a0 = Math.asin(2.9 / out), da = (Math.PI * 2 - a0 * 2) / n; for (let i = 0; i < n; i++) { const t = a0 + da * (i + 0.5), w = { x: cx + Math.cos(t) * (out + 0.5), z: Math.sin(t) * (out + 0.5), a: t + Math.PI / 2, hl: Math.tan(da / 2) * (out + 1), hw: 0.5, kind: 'wall', h: 3.4 }; solids.push(w); }
    bays[0].charge = bays[10].charge = true;
  } else {
    const bw = wide ? 3.05 : 2.7, pw = 0.8, bl = 5.3, aisle = wide ? 7.8 : 7.0, half = bw * 3 + pw, ox = R.x0 - 1.5 - half; Object.assign(D, { bw, bl, aisle, half, ox, D: aisle / 2 + bl, west: ox - half - 1.5 });
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const x = ox - half + bw * (i + 0.5) + pw * Math.floor(i / 2); bay(x, side * (aisle / 2 + bl / 2), side * Math.PI / 2, bl / 2, bw / 2, side); if (i === 1 || i === 3) pillar(x + bw / 2 + pw / 2, side * (aisle / 2 + 0.9)); }
    bays[5].charge = bays[11].charge = true; pipes.push({ x: bays[0].x + bw / 2, z: -aisle / 2 - 2.6, a: 0, hl: bw, hw: 0.12, h: 2.55 });
  }
  if (kind !== 'carousel') { box(D.west - 1, D.west, -D.D - 1, D.D + 1, 'wall'); box(D.west - 1, R.x0, -D.D - 1, -D.D, 'wall'); box(D.west - 1, R.x0, D.D, D.D + 1, 'wall'); }
  box(R.x0, R.x0 + 1, -D.D - 1, -R.w, 'wall'); box(R.x0, R.x0 + 1, R.w, D.D + 1, 'wall');
  box(R.x0 + 1, R.x1, -R.w - 0.5, -R.w, 'ramp'); box(R.x0 + 1, R.x1, R.w, R.w + 0.5, 'ramp');
  box(R.x1 - 0.6, R.x1, -11, -R.w, 'hedge', 1); box(R.x1 - 0.6, R.x1, R.w, 9.5, 'hedge', 1);
  box(R.x1, 72, -12, -8, 'hotel', 10); box(R.x1, 72, 8.5, 9.5, 'hedge', 1);
  setFloor(D); return D;
}
// Between the lines, straight, and reasonably central.
export function neatIn(car, bays) { return bays.find((b) => { const [f, r] = toLocal(b, car.x, car.z), d = Math.abs(Math.sin(car.a - b.a)), s = car.spec; return d < 0.075 && Math.abs(r) + s.hw + d * s.hl < b.hw + 0.02 && Math.abs(f) < 0.75 + Math.max(0, b.hl - s.hl); }) || null; }

export function makeCar(kind, x, z, a, extra = {}) { return { kind, spec: CARS[kind], x, z, a, v: 0, steer: 0, slide: 0, scuffs: [], dent: 0, doors: { L: 0, R: 0, B: 0 }, ...extra }; }

// How far each way out can open. A person needs about 45 cm at a door, 30 cm at a window.
const ARC = [0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1.0, 1.1];
export function ways(car, blocks) {
  const s = car.spec, b = boxOf(car), near = blocks.filter((o) => o !== car && Math.hypot(o.x - car.x, o.z - car.z) < s.hl + (o.hl ?? o.spec.hl) + (o.hw ?? o.spec.hw) + 2.2).map((o) => o.spec ? boxOf(o) : o);
  const clear = (x, z, r) => near.every((o) => pointGap(x, z, o) >= r);
  const side = (r) => {
    const hinge = [s.seat + s.dl * 0.62, r * s.hw]; let open = 0, hit = null;
    for (const g of ARC) {
      let ok = true;
      for (const t of [0.5, 0.75, 1]) { const [x, z] = toWorld(b, hinge[0] - Math.cos(g) * s.dl * t, hinge[1] + r * Math.sin(g) * s.dl * t); if (!clear(x, z, 0.02)) { ok = false; hit ??= [x, z]; } }
      if (!ok) break; open = g;
    }
    const out = [s.seat - 0.1, r * (s.hw + 0.32)], stand = toWorld(b, ...out);
    // Lower standards than a door: 30 cm along the glass is enough to wriggle.
    const free = (w) => { const [x, z] = toWorld(b, out[0], r * (s.hw + w / 2 + 0.02)); return clear(x, z, w / 2); };
    const need = s.door === 'up' ? free(0.34) : open >= 0.4 && free(0.42);
    return { open: s.door === 'up' ? (need ? 1.1 : 0.15) : open, need, window: free(0.3), stand, hit };
  };
  const L = side(-1), R = side(1), back = toWorld(b, -s.hl - 0.4, 0), B = { open: 1.1, need: !!s.hatch && clear(back[0], back[1], 0.3), stand: back };
  return { L, R, B };
}
export function bestWay(car, blocks) {
  const w = ways(car, blocks);
  if (w.L.need) return { how: 'door', side: 'L', t: 0.8, at: w.L.stand, w };
  if (w.R.need) return { how: 'across', side: 'R', t: 2.4, at: w.R.stand, w };
  if (w.B.need) return { how: 'hatch', side: 'B', t: 3.2, at: w.B.stand, w };
  if (w.L.window) return { how: 'window', side: 'L', t: 4.2, at: w.L.stand, w };
  if (w.R.window) return { how: 'window', side: 'R', t: 4.8, at: w.R.stand, w };
  return { how: null, w };
}
// Getting in works only from where you are standing.
export function entryFrom(car, blocks, x, z) {
  const w = ways(car, blocks), opts = [];
  const d = (p) => Math.hypot(p.stand[0] - x, p.stand[1] - z);
  for (const [k, how, t] of [['L', 'door', 0.8], ['R', 'across', 2.4], ['B', 'hatch', 3.2]]) if (w[k].need) opts.push({ how, side: k, t, at: w[k].stand, d: d(w[k]) });
  for (const [k, t] of [['L', 4.2], ['R', 4.8]]) if (!w[k].need && w[k].window) opts.push({ how: 'window', side: k, t, at: w[k].stand, d: d(w[k]) });
  opts.sort((a, b) => a.d - b.d);
  return { best: opts.find((o) => o.d < 1.25) || null, any: opts[0] || null, w };
}

// Moves one car for one step. others: every other car plus the walls. Returns the hardest contact, if any.
export function driveCar(car, inp, dt, solids, cars, opt = {}) {
  const s = car.spec, go = clamp(inp.go || 0, -1, 1), v0 = car.v;
  // Heavy at a standstill, lighter once rolling.
  const load = 0.45 + 0.55 * clamp(Math.abs(car.v) / 0.8, 0, 1), want = clamp(inp.steer || 0, -1, 1) * s.steer * (opt.turn || 1), rate = s.rate * load * (Math.abs(want) < Math.abs(car.steer) ? 1.5 : 1) * dt;
  car.steer += clamp(want - car.steer, -rate, rate);
  const slow = (k) => { car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), k * dt); };
  car.pause = Math.max(0, (car.pause || 0) - dt); car.braking = false;
  if (inp.hand) { slow(Math.max(s.brake * 0.8, 5)); car.braking = true; }
  else if (go && car.v && Math.sign(go) !== Math.sign(car.v)) { car.braking = true; slow(s.brake * Math.abs(go)); if (!car.v) car.pause = 0.15; }
  else if (go && !car.pause) {
    const top = (go > 0 ? s.max : 2.6) * Math.max(0.12, Math.abs(go));
    car.push = Math.min(1, (car.push || 0) + dt * 2.2 / Math.max(0.5, s.mass)); // a heavy car takes a breath first
    if (Math.abs(car.v) < top) car.v += go * s.accel * car.push * (1 - Math.abs(car.v) / top * 0.8) * dt; else slow(2);
  } else { slow(opt.coast ?? 1.5 + Math.abs(car.v) * 0.5); car.push = 0; }
  if (!go) car.push = 0;
  // The drum kit arrives a moment after the brakes do.
  if (s.drums) {
    const dec = (Math.abs(v0) - Math.abs(car.v)) / dt;
    if (car.braking && dec > 4) car.kit = Math.min(1.4, (car.kit || 0) + Math.abs(v0) * dt * 1.6);
    if (car.kit > 0.25 && Math.abs(car.v) < 0.25 && !car.lurch) { car.lurch = car.kit * 0.55; car.lurchDir = Math.sign(v0) || 1; car.kit = 0; car.thump = true; }
    if (!car.braking) car.kit = Math.max(0, (car.kit || 0) - dt);
  }
  let v = car.v; if (car.lurch) { v += car.lurchDir * car.lurch * 1.6; car.lurch = Math.max(0, car.lurch - dt * 1.5); }
  if (!v) return null;
  const px = car.x, pz = car.z, pa = car.a, da = v / s.wb * Math.tan(car.steer) * dt;
  const rx = car.x - Math.cos(pa) * s.ax + Math.cos(pa + da / 2) * v * dt, rz = car.z - Math.sin(pa) * s.ax + Math.sin(pa + da / 2) * v * dt;
  car.a = pa + da; car.x = rx + Math.cos(car.a) * s.ax; car.z = rz + Math.sin(car.a) * s.ax;
  let hit = null; const old = { x: px, z: pz, a: pa, hl: s.hl, hw: s.hw };
  const test = (o, other) => {
    const now = overlap(boxOf(car), o); if (!now) return;
    const was = overlap(old, o); if (was && now.depth <= was.depth + 1e-6) return; // easing out of it
    // A light car gets nudged by a careless bumper.
    if (other && other.spec.mass < 1 && Math.abs(v) > 0.2) {
      const mx = other.x, mz = other.z; other.x -= now.x * now.depth * 1.05; other.z -= now.z * now.depth * 1.05;
      if (![...solids, ...cars.filter((c) => c !== other && c !== car).map(boxOf)].some((q) => overlap(boxOf(other), q))) { hit = pick(hit, { o, other, speed: Math.abs(v) * 0.6, soft: true }); car.v *= 0.9; return; }
      other.x = mx; other.z = mz;
    }
    hit = pick(hit, { o, other, speed: Math.abs(v), stop: true });
  };
  const pick = (a, b) => !a || b.stop && !a.stop || b.speed > a.speed ? b : a;
  for (const o of solids) test(o); for (const c of cars) if (c !== car && !c.gone) test(boxOf(c), c);
  if (hit) {
    const g = boxGap(boxOf(car), hit.o); let x = g.x, z = g.z;
    let best = 1e9; for (const [cx, cz] of corners(boxOf(car))) { const d = pointGap(cx, cz, hit.o); if (d < best) { best = d; x = cx; z = cz; } }
    for (const [cx, cz] of corners(hit.o)) if (pointGap(cx, cz, boxOf(car)) < 1e-6) { x = cx; z = cz; }
    hit.x = x; hit.z = z;
    if (hit.stop) { car.x = px; car.z = pz; car.a = pa; car.v = -car.v * 0.12; if (Math.abs(car.v) < 0.08) car.v = 0; car.lurch = 0; }
  }
  return hit;
}
export function addScuff(car, x, z, sev) {
  const [f, r] = toLocal(boxOf(car), x, z), s = car.spec, near = car.scuffs.find((q) => Math.hypot(q.f - f, q.r - r) < 0.5);
  if (near) near.sev = Math.min(1, near.sev + sev * 0.4); else car.scuffs.push({ f: clamp(f, -s.hl, s.hl), r: clamp(r, -s.hw, s.hw), sev: Math.min(1, sev) });
  car.dent += sev;
}
