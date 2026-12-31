// Cars, people and small props, built from simple shapes. Each car is merged into a handful of meshes.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/addons/geometries/RoundedBoxGeometry.js';
import { CARS } from './sim.js';
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const M = {
  dark: std(0x17181c, { roughness: 0.75 }), chrome: std(0xd9dde2, { roughness: 0.18, metalness: 1 }), seat: std(0x6b4a3a, { roughness: 0.9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
  lamp: std(0xfff3cf, { emissive: 0xffe6a8, emissiveIntensity: 0.5 }), tire: std(0x1b1b1e, { roughness: 0.95 }), hub: std(0xe6dfcb, { roughness: 0.35, metalness: 0.5 }), wood: std(0x8a5a33, { roughness: 0.7 }), cream: std(0xf5ead0),
};
const box = (l, h, w, x, y, z, r = 0.05) => { const g = new RoundedBoxGeometry(l, h, w, 2, Math.min(r, l / 2.1, h / 2.1, w / 2.1)); g.translate(x, y, z); return g; };
const tidy = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
export const merge = (list, mat, cast = true) => { const m = new THREE.Mesh(mergeGeometries(list.map(tidy)), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
function side(points, width, bevel = 0.09) { // a smooth side profile pushed out to the car's width
  const s = new THREE.Shape(), n = points.length; const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const q = points.map(([x, y, sharp]) => ({ x, y, sharp }));
  for (let i = 0; i < n; i++) { const p = points[i], a = points[(i + n - 1) % n], b = points[(i + 1) % n], c = p[2] ?? 0.35, A = [p[0] + (a[0] - p[0]) * c, p[1] + (a[1] - p[1]) * c], B = [p[0] + (b[0] - p[0]) * c, p[1] + (b[1] - p[1]) * c]; if (!i) s.moveTo(...A); else s.lineTo(...A); s.quadraticCurveTo(p[0], p[1], ...B); }
  s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(width - bevel * 2) / 2); return g;
}
function bar(a, b, t) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.BoxGeometry(t, A.distanceTo(B) + t * 0.6, t), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(q); g.translate(...A.add(B).multiplyScalar(0.5)); return g; }
function quad(a, b, c, d) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; }

// belt: top of the doors. base/roof: front and back of the windows at the belt and at the roof. body: side profile from the nose, as fractions of the length.
const LOOK = {
  pip: { wheel: 0.27, belt: 0.86, base: [0.95, -1.12], roof: [0.42, -0.86], body: [[1, .3], [1, .62], [.72, .86], [-.88, .9], [-1, .66], [-1, .3]], two: 0xf7f0dd, round: 0.45 },
  sedan: { wheel: 0.31, belt: 0.88, base: [0.95, -1.35], roof: [0.3, -0.85], body: [[1, .3], [.99, .7], [.42, .84], [-.62, .88], [-.98, .84], [-1, .32]], round: 0.3 },
  minivan: { wheel: 0.32, belt: 0.95, base: [1.65, -2.2], roof: [0.95, -2.02], body: [[1, .3], [.99, .72], [.66, .93], [-.95, .97], [-1, .8], [-1, .32]], round: 0.3, wood: true },
  marlowe: { wheel: 0.35, belt: 0.9, base: [0.75, -1.3], roof: [0.2, -0.8], body: [[1, .34], [1, .76], [.3, .88], [-.5, .9], [-1, 1.12, .12], [-.99, .36]], round: 0.3, two: 0xf8f1e0, fins: true },
  vespertine: { wheel: 0.33, belt: 0.68, base: [1.2, -1.25], roof: [0.18, -0.6], body: [[1, .16], [1, .34], [.45, .64], [-.6, .74], [-1, .72], [-1, .3]], round: 0.25, wing: true },
  bandvan: { wheel: 0.33, belt: 1.1, base: [2.15, -2.4], roof: [1.65, -2.34], body: [[1, .32], [1, .86], [.86, 1.08], [-.97, 1.12], [-1, .9], [-1, .34]], round: 0.3, two: 0xf4ecd8, van: true },
  farm: { wheel: 0.4, belt: 1.12, cab: 1.98, base: [1.95, 0.1], roof: [1.5, 0.22], body: [[1, .4], [1, .92], [.74, 1.14], [.06, 1.16], [.02, .86], [-1, .84], [-1, .42]], round: 0.2, farm: true },
  whisper: { wheel: 0.33, belt: 0.92, base: [1.5, -1.65], roof: [0.35, -0.75], body: [[1, .26], [.98, .62], [.55, .88], [-.6, .98], [-.97, .9], [-1, .3]], round: 0.45, smooth: true },
  duchess: { wheel: 0.34, belt: 0.92, base: [2.6, -3.2], roof: [1.95, -2.75], body: [[1, .32], [1, .76], [.55, .88], [-.72, .92], [-.99, .86], [-1, .34]], round: 0.3, long: true },
};
export function makeCarModel(kind, color) {
  const s = CARS[kind], K = LOOK[kind], g = new THREE.Group(), W = s.W - 0.06, top = K.cab || s.H, bins = { paint: [], dark: [], chrome: [], glass: [], seat: [], lamp: [], tail: [], two: [], wood: [] };
  const paint = std(color, { roughness: 0.32, metalness: 0.08, envMapIntensity: 1.1 }), two = K.two ? std(K.two, { roughness: 0.35 }) : paint, tail = std(0x7a1512, { emissive: 0xff2a14, emissiveIntensity: 0.25 });
  bins.paint.push(side(K.body.map(([f, y, c]) => [f * (s.hl - 0.09), y > 0.5 ? y - 0.08 : y + 0.04, c ?? K.round]), W));
  const y1 = K.belt - 0.04, y2 = top - 0.05, w1 = W / 2 - 0.1, w2 = W / 2 - (K.van || kind === 'minivan' ? 0.16 : 0.24), [b0, b1] = K.base, [r0, r1] = K.roof, t = 0.065, mb = s.seat - s.dl * 0.42, mr = mb - 0.02;
  (K.two ? bins.two : bins.paint).push(box(r0 - r1 + 0.1, 0.09, w2 * 2 + 0.08, (r0 + r1) / 2, y2, 0, 0.045));
  const posts = K.two ? bins.two : bins.paint;
  for (const z of [-1, 1]) {
    posts.push(bar([b0, y1, z * w1], [r0, y2, z * w2], t), bar([b1, y1, z * w1], [r1, y2, z * w2], t * 1.5), bar([mb, y1, z * w1], [mr, y2, z * w2], t * 1.1));
    if (K.long) for (const f of [-0.6, -2]) posts.push(bar([f, y1, z * w1], [f, y2, z * w2], t));
    if (K.van) posts.push(quad([mb, y1, z * w1], [mr, y2, z * w2], [r1, y2, z * w2], [b1, y1, z * w1]), quad([b1, y1, z * w1], [r1, y2, z * w2], [mr, y2, z * w2], [mb, y1, z * w1]));
    else bins.glass.push(quad([mb, y1, z * w1], [mr, y2, z * w2], [r1, y2, z * w2], [b1, y1, z * w1]));
    bins.glass.push(quad([b0, y1, z * w1], [r0, y2, z * w2], [mr, y2, z * w2], [mb, y1, z * w1]));
  }
  bins.glass.push(quad([b0, y1, -w1], [r0, y2, -w2], [r0, y2, w2], [b0, y1, w1]));
  if (K.van) posts.push(quad([b1, y1, w1], [r1, y2, w2], [r1, y2, -w2], [b1, y1, -w1]), quad([b1, y1, -w1], [r1, y2, -w2], [r1, y2, w2], [b1, y1, w1]));
  else bins.glass.push(quad([b1, y1, w1], [r1, y2, w2], [r1, y2, -w2], [b1, y1, -w1]));
  // inside
  bins.dark.push(box(b0 - b1 - 0.1, 0.03, w1 * 2 - 0.02, (b0 + b1) / 2, Math.max(y1 + 0.03, K.belt + 0.005), 0, 0.01));
  for (const z of [-0.36, 0.36]) bins.seat.push(box(0.16, 0.5, 0.46, s.seat - 0.35, y1 + 0.12, z * s.W / 1.8, 0.07));
  if (s.L > 4 && !K.van && !K.farm && kind !== 'vespertine') bins.seat.push(box(0.16, 0.42, s.W * 0.66, b1 + 0.62, y1 + 0.08, 0, 0.07));
  bins.dark.push(box(0.3, 0.12, s.W * 0.78, Math.min(b0 - 0.2, s.seat + 0.75), y1 + 0.05, 0, 0.05));
  const wheel = new THREE.TorusGeometry(0.17, 0.018, 6, 20); wheel.rotateY(Math.PI / 2); wheel.rotateZ(0.35); wheel.translate(s.seat + 0.45, y1 + 0.13, -0.36 * s.W / 1.8); bins.dark.push(wheel);
  // trim and lights
  const fy = K.body[0][1] + 0.12, ly = (K.body[1][1] + K.body[0][1]) / 2 + 0.05, slim = kind === 'vespertine';
  bins[slim ? 'dark' : 'chrome'].push(box(0.12, slim ? 0.07 : 0.13, W * 0.96, s.hl - 0.07, slim ? 0.2 : fy, 0, 0.05), box(0.12, 0.13, W * 0.96, -s.hl + 0.07, fy + 0.02, 0, 0.05));
  if (!slim && !K.smooth) bins.dark.push(box(0.06, 0.16, W * 0.42, s.hl - 0.04, ly, 0, 0.03));
  for (const z of [-1, 1]) {
    if (slim) bins.lamp.push(box(0.3, 0.05, 0.36, s.hl - 0.36, 0.4, z * W * 0.32, 0.02)); else { const l = new THREE.CylinderGeometry(0.115, 0.13, 0.09, 18); l.rotateZ(-Math.PI / 2); l.translate(s.hl - 0.04, ly + 0.02, z * W * 0.36); bins.lamp.push(l); const c = new THREE.TorusGeometry(0.125, 0.02, 6, 18); c.rotateY(Math.PI / 2); c.translate(s.hl - 0.01, ly + 0.02, z * W * 0.36); bins.chrome.push(c); }
    bins.tail.push(box(0.07, K.van ? 0.3 : 0.12, K.fins ? 0.14 : 0.3, -s.hl + 0.05, ly + (K.fins ? 0.22 : 0.06), z * W * 0.39, 0.03));
    if (K.fins) bins.paint.push(side([[-s.hl + 0.06, 0.85, 0.2], [-s.hl + 0.02, 1.2, 0.1], [-s.hl + 1.9, 0.86, 0.2]], 0.1, 0.03).translate(0, 0, z * (W / 2 - 0.1)));
    bins.chrome.push(box(0.09, 0.09, 0.16, s.seat + s.dl * 0.6, y1 + 0.1, z * (s.hw - 0.06), 0.03));
    if (K.wood) bins.wood.push(box(3.1, 0.26, 0.03, -0.5, 0.62, z * (W / 2 + 0.005), 0.01));
    if (K.fins || K.long) bins.chrome.push(box(s.L * 0.78, 0.03, 0.02, 0, 0.6, z * (W / 2 + 0.005), 0.01));
  }
  if (K.smooth) bins.lamp.push(box(0.05, 0.035, W * 0.6, s.hl - 0.03, ly + 0.1, 0, 0.015));
  if (K.farm) { // a flat bed, slatted sides and a teetering stack of crates
    for (const z of [-1, 1]) for (const y of [1, 1.2]) bins.wood.push(box(2.9, 0.12, 0.05, -1.35, y, z * (W / 2 - 0.04), 0.01)); for (const y of [1, 1.2]) bins.wood.push(box(0.05, 0.12, W * 0.94, -2.76, y, 0, 0.01));
    const hens = [], comb = [], slats = []; for (const [x, y, z, r] of [[-0.55, 0.92, -0.46, 0], [-0.55, 0.92, 0.46, 0.05], [-1.42, 0.92, -0.46, 0.03], [-1.42, 0.92, 0.46, -0.04], [-2.28, 0.92, -0.46, 0], [-2.28, 0.92, 0.46, 0.05], [-0.7, 1.53, -0.4, 0.08], [-0.7, 1.53, 0.45, -0.1], [-1.6, 1.53, -0.42, -0.06], [-1.62, 1.53, 0.42, 0.1], [-1.1, 2.14, 0.05, 0.22]]) {
      for (const h of [0.02, 0.29, 0.56]) for (const q of [[0.78, 0.045, 0.03, 0, 0.4], [0.78, 0.045, 0.03, 0, -0.4], [0.03, 0.045, 0.8, 0.39, 0], [0.03, 0.045, 0.8, -0.39, 0]]) slats.push(new THREE.BoxGeometry(q[0], q[1], q[2]).translate(q[3], h, q[4]).rotateY(r).translate(x, y, z)); slats.push(new THREE.BoxGeometry(0.78, 0.03, 0.8).rotateY(r).translate(x, y, z));
      for (const k of [-0.18, 0.19]) { hens.push(new THREE.SphereGeometry(0.15, 10, 8).scale(1.1, 1, 0.9).translate(x + k * 0.5, y + 0.2, z + k), new THREE.SphereGeometry(0.075, 8, 6).translate(x + k * 0.5 + 0.13, y + 0.38, z + k)); comb.push(new THREE.BoxGeometry(0.06, 0.07, 0.025).translate(x + k * 0.5 + 0.13, y + 0.46, z + k)); }
    }
    const pile = new THREE.Group(); pile.add(merge(slats, M.wood), merge(hens, M.cream), merge(comb, std(0xc8342c), false)); g.userData.pile = pile;
  }
  if (K.wing) bins.paint.push(box(0.3, 0.05, W * 0.92, -s.hl + 0.25, 0.94, 0, 0.02), box(0.1, 0.24, 0.05, -s.hl + 0.3, 0.82, 0.6, 0.02), box(0.1, 0.24, 0.05, -s.hl + 0.3, 0.82, -0.6, 0.02));
  if (K.long) bins.chrome.push(box(0.16, 0.09, 0.04, s.hl - 0.3, 0.86, 0, 0.02));
  // wheels sit just proud of the body, in dark arches
  const wheels = [], fr = -s.hl + s.rear, ff = fr + s.wb;
  for (const [f, front] of [[ff, true], [fr, false]]) for (const z of [-1, 1]) {
    const arch = new THREE.CylinderGeometry(K.wheel + 0.06, K.wheel + 0.06, 0.05, 24); arch.rotateX(Math.PI / 2); arch.translate(f, K.wheel, z * (W / 2 - 0.018)); bins.dark.push(arch);
    const w = new THREE.Group(), tire = new THREE.TorusGeometry(K.wheel - 0.085, 0.085, 10, 24), hub = new THREE.CylinderGeometry(K.wheel * 0.62, K.wheel * 0.62, 0.12, 20), nub = box(0.05, K.wheel * 0.9, 0.13, 0, 0, 0, 0.02); hub.rotateX(Math.PI / 2);
    const spin = new THREE.Group(); spin.add(merge([tire], M.tire), merge([hub, nub], M.hub, false)); w.add(spin); w.position.set(f, K.wheel, z * (s.hw - 0.12)); w.userData = { spin, front, r: K.wheel }; wheels.push(w);
  }
  const body = new THREE.Group(); for (const [k, list] of Object.entries(bins)) if (list.length) body.add(merge(list, { paint, two, tail }[k] || M[k], k !== 'glass'));
  // doors: thin panels on real hinges
  const doors = {}, dh = y1 - 0.34;
  for (const [k, z] of [['L', -1], ['R', 1]]) {
    const h = new THREE.Group(); h.position.set(s.seat + s.dl * 0.62, 0, z * (W / 2 + 0.004)); const p = [box(s.dl, dh, 0.035, -s.dl / 2, 0.34 + dh / 2, 0, 0.015)]; h.add(merge(p, paint)); h.add(merge([box(0.13, 0.025, 0.03, -s.dl + 0.16, y1 - 0.13, z * 0.03, 0.01)], M.chrome, false)); h.userData = { z, up: s.door === 'up' }; body.add(h); doors[k] = h;
  }
  if (s.hatch) { const h = new THREE.Group(); h.position.set(K.roof[1] - 0.02, y2, 0); h.add(merge([bar([0, 0, 0], [K.base[1] - K.roof[1] - 0.05, y1 - y2 - 0.1, 0], 0.03).scale(1, 1, W * 0.6 / 0.03)], paint)); body.add(h); doors.B = h; }
  const pile0 = g.userData.pile; g.add(body, ...wheels); g.userData = { body, wheels, doors, tail, scuffs: new THREE.Group(), eye: [s.seat - 0.12, y1 + (top - y1) * 0.52, -0.36 * s.W / 1.8], top, belt: y1, spec: s }; body.add(g.userData.scuffs); if (pile0) { g.userData.pile = pile0; body.add(pile0); }
  return g;
}
const scuffMat = [std(0x2b2422, { roughness: 1 }), std(0xaeb2b6, { roughness: 0.55, metalness: 0.4 })];
export function drawScuffs(model, scuffs) {
  const box3 = model.userData.scuffs, s = model.userData.spec; box3.clear();
  scuffs.forEach((q, n) => {
    const onSide = s.hw - Math.abs(q.r) < s.hl - Math.abs(q.f), z = Math.sign(q.r || 1) * (s.hw - 0.012), x = Math.sign(q.f || 1) * (s.hl - 0.015), len = 0.2 + q.sev * 0.6;
    for (let i = 0; i < 3 + (q.sev * 5 | 0); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(onSide ? len * (0.5 + (i * 7 % 5) / 8) : 0.012, 0.015 + q.sev * 0.02, onSide ? 0.012 : len * (0.5 + (i * 7 % 5) / 8)), scuffMat[(i + n) % 2]), y = 0.36 + i * 0.055; m.position.set(onSide ? Math.max(-s.hl + 0.2, Math.min(s.hl - 0.2, q.f + ((i * 13) % 7 - 3) * 0.02)) : x, y, onSide ? z : Math.max(-s.hw + 0.15, Math.min(s.hw - 0.15, q.r))); m.rotation[onSide ? 'z' : 'x'] = ((i * 5) % 7 - 3) * 0.05; box3.add(m); }
  });
}
export function makePerson({ coat = 0x7a1f33, legs = 0x22222a, skin = 0xd9a47c, hat = 'pillbox', dress = false, bags = 0 } = {}) {
  const g = new THREE.Group(), C = std(coat, { roughness: 0.8 }), L = std(legs, { roughness: 0.85 }), S = std(skin, { roughness: 0.7 }), limb = (mat, len, r, x, y) => { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat); m.position.y = -len / 2 - r * 0.4; m.castShadow = true; p.add(m); p.position.set(0, y, x); g.add(p); return p; };
  const add = (geo, mat, y, x = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.castShadow = true; g.add(m); return m; };
  const l1 = limb(L, 0.5, 0.085, -0.1, 0.78), l2 = limb(L, 0.5, 0.085, 0.1, 0.78), a1 = limb(C, 0.38, 0.06, -0.225, 1.3), a2 = limb(C, 0.38, 0.06, 0.225, 1.3);
  add(new THREE.CapsuleGeometry(0.185, 0.34, 6, 14), C, 1.05); if (dress) add(new THREE.CylinderGeometry(0.17, 0.33, 0.65, 16), C, 0.66); add(new THREE.SphereGeometry(0.17, 18, 14), S, 1.52);
  if (hat === 'pillbox') { add(new THREE.CylinderGeometry(0.13, 0.145, 0.11, 18), C, 1.69); add(new THREE.CylinderGeometry(0.147, 0.147, 0.025, 18), std(0xd8b04c, { metalness: 0.7, roughness: 0.3 }), 1.65); }
  else if (hat === 'brim') { add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 20), L, 1.67); add(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 16), L, 1.74); }
  else { const h = add(new THREE.SphereGeometry(0.182, 16, 12, 0, 7, 0, 1.75), std(hat === 'grey' ? 0xc9c4ba : 0x4a2f20, { roughness: 1 }), 1.59, -0.02); h.rotation.z = 0.25; }
  for (let i = 0; i < bags; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.42 + i * 0.08, 0.5, 2, 0.04), M.wood); b.position.set(-0.1 - i * 0.24, 0.22 + i * 0.04, 0.55); b.castShadow = true; g.add(b); }
  g.userData.pose = (phase, amt) => { const k = Math.sin(phase) * amt; l1.rotation.z = k; l2.rotation.z = -k; a1.rotation.z = -k * 0.9; a2.rotation.z = k * 0.9; g.position.y += Math.abs(Math.cos(phase)) * 0.04 * amt; };
  return g;
}

export function makeCargo(kind) {
  const g = new THREE.Group(), add = (geo, color, x, y, z, o) => { const m = new THREE.Mesh(geo, std(color, o)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (kind === 'cake') { add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), 0xd9ae55, 0, 0, 0); add(new THREE.CylinderGeometry(0.145, 0.145, 0.12, 20), 0xfff6ea, 0, 0.07, 0); add(new THREE.CylinderGeometry(0.1, 0.1, 0.11, 20), 0xf4b7c0, 0, 0.18, 0); add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), 0xfff6ea, 0, 0.28, 0); add(new THREE.SphereGeometry(0.03, 10, 8), 0xc8342c, 0, 0.35, 0); }
  else { const fur = 0xc78a4a; add(new THREE.CapsuleGeometry(0.11, 0.16, 4, 10), fur, 0, 0.12, 0); add(new THREE.SphereGeometry(0.105, 14, 10), fur, 0.05, 0.36, 0); add(new THREE.BoxGeometry(0.11, 0.07, 0.08), 0xe9cfa6, 0.15, 0.33, 0); add(new THREE.SphereGeometry(0.02, 8, 6), 0x17181c, 0.21, 0.345, 0); for (const z of [-0.09, 0.09]) { add(new THREE.BoxGeometry(0.05, 0.13, 0.03), 0x8a5a33, 0.02, 0.34, z * 1.15); add(new THREE.SphereGeometry(0.014, 6, 6), 0x17181c, 0.13, 0.4, z * 0.5); } }
  return g;
}
export function makeBike() {
  const g = new THREE.Group(), red = std(0xa3283f, { roughness: 0.35 }), W = (x) => { const t = new THREE.TorusGeometry(0.31, 0.022, 6, 28); t.translate(x, 0.33, 0); return t; }; g.add(merge([W(-0.5), W(0.5)], M.tire), merge([bar([-0.5, 0.33, 0], [-0.12, 0.78, 0], 0.03), bar([-0.12, 0.78, 0], [0.4, 0.8, 0], 0.03), bar([0.4, 0.8, 0], [0.5, 0.33, 0], 0.03), bar([-0.05, 0.32, 0], [0.38, 0.72, 0], 0.03), bar([-0.5, 0.33, 0], [-0.05, 0.32, 0], 0.025), bar([-0.05, 0.32, 0], [-0.16, 0.88, 0], 0.03)], red), merge([bar([0.4, 0.8, 0], [0.36, 1, 0], 0.025), bar([0.36, 1, -0.26], [0.36, 1, 0.26], 0.025)], M.chrome), merge([box(0.24, 0.05, 0.14, -0.17, 0.9, 0, 0.02), box(0.2, 0.18, 0.28, 0.6, 0.86, 0, 0.02)], M.wood)); return g;
}
