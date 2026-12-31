// Draws the Palisade: the garage below, the front steps above, and whatever you have done with the cars.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/addons/geometries/RoundedBoxGeometry.js';
import { RAMP, height, angleDiff, clamp, toWorld, boxOf } from './sim.js';
import { makeCarModel, makePerson, drawScuffs, merge, std } from './models.js';
const { lerp } = THREE.MathUtils, ease = (k, dt) => 1 - Math.exp(-k * dt), V = (...a) => new THREE.Vector3(...a);
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const glowTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const glow = (color, size, opacity) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(size); return m; };
export const MARK_COLORS = { early: '#e2574c', late: '#4f9a8b', overnight: '#5d79c4', trouble: '#e0a02f', '?': '#a99bb5' };

export function createView(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture, cam = new THREE.PerspectiveCamera(56, 1, 0.08, 400);
  const view = { mode: 'chase', yaw: 0, pitch: 0, back: false, quality: 1, info: () => R.info.render };
  let scene, S, world, models, tags, people, sun, hemi, lamps, head, brake, near, guide, wide = 1, tall = 1, mirrors, sky, t = 0, valet, stride = 0, camPos = V(40, 7, 8), camLook = V(38, 4, 0), snap = true, slow = 0, frames = 0, ratio = Math.min(devicePixelRatio || 1, 2);

  function build(state) {
    scene?.traverse((o) => { o.geometry?.dispose(); if (o.material && !o.material.userData?.keep) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.map?.isCanvasTexture && m.map !== glowTex && m.map.dispose()); });
    S = state; scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.28; models = new Map(); tags = new Map(); people = new Map(); snap = true;
    const D = S.deck, H = RAMP.h, roofH = 3.05; world = { pillars: [], ceiling: new THREE.Group() }; scene.add(world.ceiling);
    // sky and sea
    sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { n: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec3 p; uniform float n; float h(vec2 v){return fract(sin(dot(v,vec2(12.99,78.2)))*43758.5);} void main(){ float y = max(p.y,0.); vec3 a = mix(vec3(1.,.55,.32), vec3(.36,.4,.68), smoothstep(0.,.38,y)); a = mix(a, vec3(.13,.18,.42), smoothstep(.3,.9,y)); vec3 b = mix(vec3(.09,.12,.27), vec3(.015,.02,.07), smoothstep(0.,.6,y)); vec2 q = floor(vec2(atan(p.z,p.x)*420., p.y*420.)); b += step(.9991, h(q))*step(.05,p.y)*.7; gl_FragColor = vec4(mix(a,b,n),1.);\n#include <colorspace_fragment>\n }' })); scene.add(sky);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 260), std(0x2b4a6b, { roughness: 0.25, metalness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -4, 170); scene.add(sea);
    hemi = new THREE.HemisphereLight(0x8fa6e0, 0x2a2430, 0.6); sun = new THREE.DirectionalLight(0xffd3a0, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; const sc = sun.shadow.camera; sc.left = sc.bottom = -15; sc.right = sc.top = 15; sc.near = 1; sc.far = 60; scene.add(hemi, sun, sun.target);

    // garage floor, with yellow lines painted once too often
    const W = RAMP.x0 - D.west, dz = D.D * 2, px = 88;
    const wet = canvasTex(1024, 1024, (c) => { c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, 1024, 1024); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const x = r() * 1024, y = r() * 1024, q = 30 + r() * 110, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(30,30,30,.9)'); g.addColorStop(0.6, 'rgba(50,50,50,.7)'); g.addColorStop(1, 'rgba(180,180,180,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, q, q * (0.4 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }, false);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, dz), new THREE.MeshStandardMaterial({ roughness: 1, roughnessMap: wet, metalness: 0.05, envMapIntensity: 1.6, map: canvasTex(W * px | 0, dz * px | 0, (c, w, h) => {
      c.scale(w / W, h / dz); c.fillStyle = '#4a5468'; c.fillRect(0, 0, W, dz); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 14000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,26,40,.13)' : 'rgba(160,175,205,.07)'; c.fillRect(r() * W, r() * dz, 0.02 + r() * 0.07, 0.02 + r() * 0.05); }
      for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * dz, q = 0.2 + r() * 0.6, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(12,12,20,.5)'); g.addColorStop(1, 'rgba(12,12,20,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
      c.translate(-D.west, D.D); c.strokeStyle = 'rgba(60,64,80,.6)'; c.lineWidth = 0.03; for (let x = Math.ceil(D.west); x < RAMP.x0; x += 5) { c.beginPath(); c.moveTo(x, -D.D); c.lineTo(x, D.D); c.stroke(); }
      const line = (x1, z1, x2, z2, w = 0.11) => { for (const [o, col] of [[0.02, 'rgba(120,88,20,.7)'], [0, '#e9b52f'], [-0.012, '#f6cd57']]) { c.strokeStyle = col; c.lineWidth = o ? w * 0.8 : w; c.beginPath(); c.moveTo(x1 + o, z1 + o); c.lineTo(x2 + o, z2 + o); c.stroke(); } };
      for (const b of D.bays) { const z0 = b.side * D.aisle / 2, z1 = b.side * (D.D - 0.05); for (const e of [-1, 1]) line(b.x + e * b.hw, z0, b.x + e * b.hw, z1); line(b.x - b.hw, z1, b.x + b.hw, z1); c.save(); c.translate(b.x, z0 + b.side * 0.75); c.rotate(b.side < 0 ? 0 : Math.PI); c.fillStyle = '#f1c44a'; c.font = '700 .8px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.scale(1, 1.25); c.fillText(b.n, 0, 0); c.restore(); }
      c.setLineDash([1, 1]); c.strokeStyle = 'rgba(240,235,215,.42)'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(D.west + 1.4, 0); c.lineTo(RAMP.x0, 0); c.stroke(); c.setLineDash([]);
    }) })); floor.rotation.x = -Math.PI / 2; floor.position.set((D.west + RAMP.x0) / 2, 0, 0); floor.receiveShadow = true; scene.add(floor);

    // walls: cream over deep blue, a brass-yellow band at bumper height
    const blue = std(0x2c4268, { roughness: 0.75 }), cream = std(0xcfc6ae, { roughness: 0.9 }), band = std(0xd9a531, { roughness: 0.6 }), conc = std(0x525b6e, { roughness: 0.95 });
    const slab = (l, h, w, x, y, z, m, cast = false, parent = scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
    const wall = (x0, x1, z0, z1) => { const l = x1 - x0, w = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2; slab(l, 1.15, w, x, 0.575, z, blue); slab(l + 0.02, 0.09, w + 0.02, x, 1.18, z, band); slab(l, H - 1.2, w, x, 1.2 + (H - 1.2) / 2, z, cream); };
    wall(D.west - 0.6, D.west, -D.D - 0.6, D.D + 0.6); wall(D.west, RAMP.x0, -D.D - 0.6, -D.D); wall(D.west, RAMP.x0, D.D, D.D + 0.6); wall(RAMP.x0, RAMP.x0 + 0.6, -D.D - 0.6, -RAMP.w - 0.02); wall(RAMP.x0, RAMP.x0 + 0.6, RAMP.w + 0.02, D.D + 0.6);
    for (const p of D.pillars) { const g = new THREE.Group(), m = std(0xc9c0aa, { roughness: 0.85, transparent: true }), b = std(0x2c4268, { transparent: true }), y = std(0xe2ad33, { transparent: true }); slab(p.hl * 2, roofH, p.hw * 2, 0, roofH / 2, 0, m, true, g); slab(p.hl * 2 + 0.02, 0.85, p.hw * 2 + 0.02, 0, 0.425, 0, b, false, g); for (const h of [0.88, 1.06]) slab(p.hl * 2 + 0.04, 0.1, p.hw * 2 + 0.04, 0, h, 0, y, false, g); g.position.set(p.x, 0, p.z); scene.add(g); world.pillars.push({ g, p, mats: [m, b, y], o: 1 }); }
    // ceiling, beams, pipes and lamps
    slab(W, 0.3, dz, (D.west + RAMP.x0) / 2, roofH + 0.18, 0, std(0x343d52, { roughness: 1 }), false, world.ceiling); for (let i = 0; i < 5; i++) slab(0.35, 0.24, dz, D.west + W * (i + 0.5) / 5, roofH - 0.05, 0, conc, false, world.ceiling);
    const pipe = (len, r, x, y, z, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m); o.rotation.z = Math.PI / 2; o.position.set(x, y, z); world.ceiling.add(o); }; pipe(W, 0.07, (D.west + RAMP.x0) / 2, 2.82, -D.aisle / 2 - 1.9, std(0x8a3f3a)); pipe(W, 0.05, (D.west + RAMP.x0) / 2, 2.8, -D.aisle / 2 - 2.15, std(0xb9a77a, { metalness: 0.5 })); pipe(W, 0.09, (D.west + RAMP.x0) / 2, 2.8, D.aisle / 2 + 2.6, std(0x5b6a86));
    lamps = []; const shade = std(0x7a1f33, { side: THREE.DoubleSide, roughness: 0.5 }), poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffb765, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false });
    world.pool = poolMat; world.bulb = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
    for (const x of [D.west + W * 0.18, D.west + W * 0.5, D.west + W * 0.82]) for (const z of [-D.aisle * 0.72, D.aisle * 0.72]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 20, 1, true), shade); c.position.set(x, 2.62, z); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), world.bulb); b.position.set(x, 2.53, z); world.ceiling.add(c, b);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), poolMat); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, z); scene.add(p);
    }
    for (const x of [D.west + W * 0.2, D.west + W * 0.8]) for (const z of [-3.6, 3.6]) { const l = new THREE.PointLight(0xffbe78, 26, 15, 1.7); l.position.set(x, 2.45, z); scene.add(l); lamps.push(l); }

    // the ramp
    const n = 40, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const x = RAMP.x0 + (RAMP.x1 - RAMP.x0) * i / n; for (const z of [-1, 1]) { pos.push(x, height(x) + 0.003, z * (RAMP.w + 0.05)); uv.push(i / n, z < 0 ? 0 : 1); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, std(0xffffff, { roughness: 0.9, map: canvasTex(1024, 384, (c) => { c.fillStyle = '#5a6272'; c.fillRect(0, 0, 1024, 384); c.fillStyle = 'rgba(20,24,34,.35)'; for (let x = 0; x < 1024; x += 14) c.fillRect(x, 0, 3, 384); c.strokeStyle = '#e9b52f'; c.lineWidth = 9; c.strokeRect(-20, 16, 1064, 352); c.fillStyle = 'rgba(245,238,215,.6)'; for (const x of [250, 620]) { c.beginPath(); c.moveTo(x + 90, 160); c.lineTo(x, 192); c.lineTo(x + 90, 224); c.fill(); } }) })); rm.receiveShadow = true; scene.add(rm);
    const gold = std(0xcf9f45, { metalness: 0.75, roughness: 0.3 });
    for (const z of [-1, 1]) { slab(RAMP.x1 - RAMP.x0, H + 0.75, 0.5, (RAMP.x0 + RAMP.x1) / 2, (H + 0.75) / 2, z * (RAMP.w + 0.27), cream, true); slab(RAMP.x1 - RAMP.x0, 0.1, 0.6, (RAMP.x0 + RAMP.x1) / 2, H + 0.78, z * (RAMP.w + 0.27), gold); }
    slab(0.5, 0.9, RAMP.w * 2 + 1.1, RAMP.x0 + 0.1, H + 0.35, 0, cream); const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.62), new THREE.MeshBasicMaterial({ map: canvasTex(880, 124, (c) => { c.fillStyle = '#5e1628'; c.fillRect(0, 0, 880, 124); c.strokeStyle = '#d9ae55'; c.lineWidth = 7; c.strokeRect(8, 8, 864, 108); c.fillStyle = '#f3dfae'; c.font = '700 64px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GARAGE  ·  60 CARS', 440, 66); }) })); sign.rotation.y = Math.PI / 2; sign.position.set(RAMP.x0 + 0.37, H + 0.36, 0); scene.add(sign);

    // above ground
    const lawn = std(0x54704a, { roughness: 1 }), lay = (x0, x1, z0, z1, m, y = H) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; scene.add(o); return o; };
    world.ceiling.add(lay(-60, RAMP.x0, -60, 34, lawn, H + 0.02)); lay(RAMP.x0, RAMP.x1, -60, -RAMP.w, lawn); lay(RAMP.x0, RAMP.x1, RAMP.w, 34, lawn); lay(RAMP.x1, 160, 8.5, 34, lawn); lay(RAMP.x1, 160, -60, -12, lawn);
    lay(-60, RAMP.x1, -60, 60, std(0x2a2630, { roughness: 1 }), -0.06);
    const F = [RAMP.x1, 160, -12, 8.5], drive = lay(...F, std(0xffffff, { roughness: 0.88, map: canvasTex(4096, 628, (c, w, h) => {
      c.scale(w / (F[1] - F[0]), h / (F[3] - F[2])); c.translate(-F[0], -F[2]); c.fillStyle = '#8b7f74'; c.fillRect(F[0], F[2], 200, 30); let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 22000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,48,42,.2)' : 'rgba(225,205,180,.12)'; c.fillRect(F[0] + r() * 134, F[2] + r() * 21, 0.13, 0.06); }
      c.fillStyle = '#b9aa92'; c.fillRect(F[0], -12, 134, 5.6); c.fillStyle = '#d8b04c'; c.fillRect(F[0], -6.45, 134, 0.08);
      const d = D.drop; c.strokeStyle = '#f1e4c0'; c.lineWidth = 0.14; c.setLineDash([0.7, 0.4]); c.beginPath(); c.roundRect(d.x - d.hl, d.z - d.hw, d.hl * 2, d.hw * 2, 0.6); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(243,226,184,.75)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 1.1px Georgia'; c.save(); c.translate(d.x, d.z); c.rotate(Math.PI); c.fillText('DEPARTURES', 0, 0); c.restore(); c.save(); c.translate(44, -3.4); c.rotate(Math.PI); c.fillStyle = 'rgba(243,226,184,.5)'; c.fillText('ARRIVALS', 0, 0); c.restore();
    }) }));
    const plaster = std(0xeadfc4, { roughness: 0.9 }), burg = std(0x7a1f33, { roughness: 0.7 }), win = new THREE.MeshBasicMaterial({ color: 0xf0ad55, toneMapped: false }), dim = std(0x33405c, { roughness: 0.2 }), trim = [], lit = [], off = [], awn = [];
    slab(56, 15, 6, 54, H + 7.5, -11.4 - 0.5, plaster, true); slab(57, 0.6, 7, 54, H + 15.2, -11.9, gold);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 17; i++) { const x = 28.4 + i * 3.2, y = H + 2.2 + f * 3.4; if (!f && Math.abs(x - 40.5) < 3) continue; const g = new THREE.PlaneGeometry(1.25, 1.9); g.translate(x, y, -8.87); ((i * 7 + f * 5) % 9 < 5 ? lit : off).push(g); trim.push(new THREE.BoxGeometry(1.6, 0.14, 0.3).translate(x, y - 1.05, -8.8)); if (f < 2) awn.push(new THREE.BoxGeometry(1.7, 0.08, 0.95).rotateX(0.5).translate(x, y + 1.2, -8.5)); }
    for (const [l, m] of [[lit, win], [off, dim], [trim, gold], [awn, burg]]) { const o = merge(l, m, false); scene.add(o); }
    for (let i = 0; i < 3; i++) slab(6.4 - i * 0.5, 0.16, 2 - i * 0.5, 40.5, H + 0.08 + i * 0.16, -7.9 - i * 0.25, std(0xd9ccb0)); slab(7.4, 0.16, 4.2, 40.5, H + 3.6, -7, burg, true); slab(7.5, 0.35, 0.08, 40.5, H + 3.45, -4.9, gold); for (const x of [37.1, 43.9]) slab(0.14, 3.6, 0.14, x, H + 1.8, -5.1, gold, true); slab(2.6, 2.8, 0.1, 40.5, H + 1.9, -8.85, win); slab(0.1, 2.8, 0.14, 40.5, H + 1.9, -8.8, gold);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.2), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1500, 150, (c) => { c.fillStyle = '#5e1628'; c.fillRect(0, 0, 1500, 150); c.strokeStyle = '#d9ae55'; c.lineWidth = 8; c.strokeRect(8, 8, 1484, 134); c.fillStyle = '#ffdf9a'; c.shadowColor = '#ff9d3c'; c.shadowBlur = 16; c.font = '700 96px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('THE GRAND PALISADE', 750, 78); }) })); name.position.set(42, H + 4.55, -6.0); scene.add(name);
    const hedge = std(0x35553a, { roughness: 1 }), bush = (x, z, l, w) => { const o = new THREE.Mesh(new RoundedBoxGeometry(l, 1, w, 3, 0.22), hedge); o.position.set(x, H + 0.5, z); o.castShadow = o.receiveShadow = true; scene.add(o); };
    bush(93, 9, 133, 0.9); bush(RAMP.x1 - 0.3, -7, 0.7, 7.2); bush(RAMP.x1 - 0.3, 6.2, 0.7, 5.8); const trunk = std(0x7a5b43), leaf = std(0x3f6e49, { side: THREE.DoubleSide, roughness: 0.9 });
    for (const [x, z] of [[29, 11.5], [61, 12], [72, 11], [88, 11.5], [18, 8], [16, -9], [2, 13], [-12, -13]]) { const g = new THREE.Group(), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 6, 8), trunk); tr.position.y = 3; tr.castShadow = true; g.add(tr); const L = []; for (let i = 0; i < 9; i++) { const q = new THREE.PlaneGeometry(2.6, 0.55, 5, 1), p = q.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, -(((p.getX(k) + 1.3) / 2.6) ** 2) * 1.3 - Math.abs(p.getY(k)) * 0.35); q.translate(1.4, 0, 0); q.rotateX(-Math.PI / 2); q.rotateY(i * 0.7); q.translate(0, 6, 0); L.push(q); } g.add(merge(L, leaf)); g.position.set(x, H, z); g.rotation.z = Math.sin(x) * 0.07; scene.add(g); }
    world.outGlow = []; for (const x of [30, 48, 62, 78]) for (const z of [-6.2, 8]) { slab(0.09, 3, 0.09, x, H + 1.5, z, gold); const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), world.bulb); b.position.set(x, H + 3.1, z); const g = glow(0xffb765, 1.5, 0.35); g.position.copy(b.position); const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), poolMat); p.rotation.x = -Math.PI / 2; p.position.set(x, H + 0.02, z); scene.add(b, g, p); }

    // the lights of the car you are driving
    head = new THREE.SpotLight(0xffedc4, 0, 22, 0.62, 0.7, 1.2); brake = new THREE.SpotLight(0xff2414, 0, 9, 0.95, 0.9, 1.3); scene.add(head, head.target, brake, brake.target);
    near = glow(0xffb03a, 0.5, 0); near.material.depthTest = false; near.renderOrder = 5; scene.add(near);
    guide = new THREE.Group(); for (let i = 0; i < 2; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(75), 3)), new THREE.LineBasicMaterial({ color: 0xffd873 })); l.frustumCulled = false; guide.add(l); } scene.add(guide);
    valet = makePerson({ coat: 0x8a1f36 }); scene.add(valet);
    mirrors = [0, 1, 2].map((i) => { const rt = new THREE.WebGLRenderTarget(i ? 200 : 360, i ? 150 : 110, { samples: 2 }), m = new THREE.Mesh(new THREE.PlaneGeometry(i ? 0.22 : 0.34, i ? 0.15 : 0.1), new THREE.MeshBasicMaterial({ map: rt.texture })), g = new THREE.Group(), f = new THREE.Mesh(new RoundedBoxGeometry(i ? 0.25 : 0.37, i ? 0.18 : 0.13, 0.03, 2, 0.012), std(0x15161a)); const uvs = m.geometry.attributes.uv; for (let k = 0; k < 4; k++) uvs.setX(k, 1 - uvs.getX(k)); m.position.z = 0.017; g.add(f, m); scene.add(g); return { rt, g, cam: new THREE.PerspectiveCamera(i ? 38 : 26, i ? 1.33 : 3.27, 0.05, 80) }; });
  }

  function tagSprite(c) {
    const key = `${c.tag}|${c.mark}|${c.called}`; let q = tags.get(c); if (q?.key === key) return q.s; if (q) { scene.remove(q.s); q.s.material.map.dispose(); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 150, (x) => {
      x.fillStyle = c.called ? '#f6c64b' : 'rgba(249,240,218,.95)'; x.strokeStyle = c.called ? '#7a1f33' : '#b58b3a'; x.lineWidth = 7; x.beginPath(); x.roundRect(8, 8, 240, 134, 28); x.fill(); x.stroke(); x.fillStyle = '#3a1520'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${c.mark ? 62 : 84}px Georgia`; x.fillText(c.tag, 128, c.mark ? 52 : 78);
      if (c.mark) { x.fillStyle = MARK_COLORS[c.mark]; x.font = 'italic 700 44px "Segoe Print","Bradley Hand",Georgia'; x.fillText(c.mark === '?' ? '?' : c.mark, 128, 108); }
    }) })); s.scale.set(0.95, 0.56, 1); s.renderOrder = 6; scene.add(s); tags.set(c, { key, s }); return s;
  }
  function placeCar(c, dt) {
    let m = models.get(c); if (!m) { m = makeCarModel(c.kind, c.color); m.userData.n = -1; scene.add(m); models.set(c, m); Object.assign(m.userData, { pitch: 0, roll: 0, vp: 0, vr: 0, pv: 0 }); }
    const u = m.userData, s = c.spec, ca = Math.cos(c.a), xr = c.x - ca * s.ax, xf = xr + ca * s.wb, hr = height(xr), hf = height(xf), slope = Math.atan2(hf - hr, s.wb);
    m.position.set(c.x, hr + (hf - hr) * (s.ax / s.wb), c.z); m.rotation.set(0, -c.a, slope, 'YXZ');
    // Weight: the body rocks on its springs when speed or direction changes.
    const acc = dt ? clamp((c.v - u.pv) / dt, -12, 12) : 0, lat = c.v * c.v / s.wb * Math.tan(c.steer); u.pv = c.v; const k = 90 / Math.sqrt(s.mass), d = 9;
    u.vp += (acc * 0.0042 * k * 0.6 - u.pitch * k - u.vp * d) * dt; u.pitch += u.vp * dt; u.vr += (lat * 0.01 * k * 0.6 - u.roll * k - u.vr * d) * dt; u.roll += u.vr * dt; u.body.rotation.set(clamp(-u.roll, -0.06, 0.06), 0, clamp(u.pitch, -0.05, 0.05)); u.body.position.y = -Math.abs(u.pitch) * 0.3;
    for (const w of u.wheels) { w.userData.spin.rotation.z -= c.v * dt / w.userData.r; if (w.userData.front) w.rotation.y = -c.steer; }
    for (const q of ['L', 'R']) { const o = u.doors[q], z = o.userData.z, a = c.doors[q] || 0; if (o.userData.up) o.rotation.z = -a * 1.1; else o.rotation.y = -z * a * 1.05; } if (u.doors.B) u.doors.B.rotation.z = -(c.doors.B || 0) * 1.3;
    u.tail.emissiveIntensity = c === S.me.car && c.braking ? 3 : c.state === 'queue' && c.v > 0.1 ? 1.6 : c.state === 'leaving' ? 1 : 0.22;
    if (u.n !== c.scuffs.length + c.dent) { u.n = c.scuffs.length + c.dent; drawScuffs(m, c.scuffs); } return m;
  }
  function guest(g) {
    let p = people.get(g); if (!p) { const coats = [0x355c7d, 0xb5566b, 0x3f6f5c, 0xc9973f, 0x6a4f86, 0x4b4f5e, 0xd8c9a8], skins = [0xf0c6a0, 0xc98d62, 0x8a5a3c, 0xe2ae84, 0x5f3d2a]; p = makePerson({ coat: coats[g.coat * 7 | 0], skin: skins[g.hat * 5 | 0], hat: g.reg === 'abernathy' ? 'grey' : g.hat > 0.6 ? 'brim' : 'hair', dress: g.reg === 'abernathy' || g.reg === 'duchess' || g.coat > 0.55, bags: g.leave === 'overnight' && !g.reg ? 1 + (g.coat * 3 | 0) : 0 }); scene.add(p); people.set(g, p); } return p;
  }
  function constrain(p) {
    const D = S.deck; if (view.mode === 'top') return p;
    if (p.x < RAMP.x0 + 0.7) { p.y = Math.min(p.y, 2.72); p.x = Math.max(p.x, D.west + 0.35); p.z = clamp(p.z, -D.D + 0.35, D.D - 0.35); if (p.x > RAMP.x0 - 0.35 && Math.abs(p.z) > RAMP.w - 0.3) { if (Math.abs(p.z) - RAMP.w > p.x - RAMP.x0 + 0.35) p.x = RAMP.x0 - 0.35; else p.z = Math.sign(p.z) * (RAMP.w - 0.3); } }
    else if (p.x < RAMP.x1 && Math.abs(p.z) < 5 && p.y < RAMP.h + 1.6) p.z = clamp(p.z, -RAMP.w + 0.3, RAMP.w - 0.3);
    p.y = Math.max(p.y, (Math.abs(p.z) > RAMP.w + 0.6 && p.x > RAMP.x0 + 0.7 ? RAMP.h : height(p.x)) + 0.35); if (p.x > RAMP.x1) p.z = clamp(p.z, -7.9, 8.2); return p;
  }
  view.build = build; view.reset = () => { snap = true; view.yaw = view.pitch = 0; };
  view.resize = (w, h) => { wide = w; tall = h; R.setPixelRatio(ratio * (view.quality || 0.5)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  // Which way is "forward" on foot.
  view.heading = () => Math.atan2(camLook.z - camPos.z, camLook.x - camPos.x);

  view.render = (dt, opt = {}) => {
    if (!scene) return; t += dt; const me = S.me, D = S.deck, busyCar = me.busy?.car, c = me.car || (me.busy?.act === 'in' || me.busy?.act === 'hop' ? null : busyCar), hopping = me.busy?.act === 'hop', driving = me.mode === 'in' || (me.mode === 'busy' && me.busy.act !== 'in' && !hopping);
    for (const [q, m] of models) if (q.state === 'gone') { scene.remove(m); models.delete(q); const g = tags.get(q); if (g) { scene.remove(g.s); tags.delete(q); } }
    let mine = null; for (const q of S.cars) if (q.state !== 'gone') { const m = placeCar(q, dt); if (q === c) mine = m; }
    // people
    const out = me.mode === 'foot' || me.mode === 'busy'; valet.visible = out && !(me.mode === 'busy' && !hopping && me.busy.act !== 'in' && me.busy.t < me.busy.dur * 0.45);
    if (out) { let x = me.x, z = me.z, up = 0; if (hopping) { const b = me.busy, u = clamp(b.t / b.dur, 0, 1); x = lerp(b.from[0], b.at[0], u); z = lerp(b.from[1], b.at[1], u); up = Math.sin(u * Math.PI) ** 0.5 * b.car.spec.H * 0.78; valet.scale.setScalar(1); } else if (me.mode === 'busy') { const b = me.busy, u = clamp(b.t / b.dur, 0, 1), box = boxOf(b.car), inside = toWorld(box, b.side === 'B' ? -b.car.spec.hl + 0.3 : b.car.spec.seat, b.side === 'L' ? -b.car.spec.hw * 0.4 : b.side === 'R' ? b.car.spec.hw * 0.4 : 0), at = b.at || b.from; const k = b.act === 'in' ? u : 1 - u; x = lerp(at[0], inside[0], k * k); z = lerp(at[1], inside[1], k * k); valet.scale.setScalar(1 - 0.25 * k); if (b.act === 'in' && u > 0.7) valet.visible = false; } else valet.scale.setScalar(1); stride += me.speed * dt * 2.6; valet.position.set(x, height(x) + up, z); valet.rotation.y = -me.a; valet.userData.pose(stride, hopping ? 0.9 : me.mode === 'foot' ? Math.min(1, me.speed / 4) * 0.8 : 0); }
    for (const p of people.values()) p.visible = false; const q0 = S.queue(); q0.slice(0, 4).forEach((q) => { const p = guest(q.guest); p.visible = q.ready || q.v < 0.4; p.position.set(q.x - 0.2, RAMP.h, q.z - q.spec.hw - 1.05); p.rotation.y = -Math.PI / 2 + Math.sin(t * 0.7 + q.tag) * 0.25; p.userData.pose(t * 2 + q.tag, 0.04); });
    S.waitingOut().slice(0, 7).forEach((q, i) => { const p = guest(q.guest); p.visible = true; p.position.set(33.4 + i * 1.5, RAMP.h, 7.7); p.rotation.y = Math.PI / 2; p.userData.pose(t * 5 + i, q.outWait > 80 ? 0.12 : 0.04); });

    // camera
    const fx = c && driving ? c.x : me.x, fz = c && driving ? c.z : me.z, fa = c && driving ? c.a : me.a, fy = height(fx); let pos, look, fov = 58, k = 7; const mode = opt.title ? 'title' : view.mode === 'top' && !opt.overhead ? 'chase' : view.mode;
    const inCab = driving && c && (mode === 'driver' || mode === 'window') && me.mode === 'in';
    if (mode === 'title') { const a = t * 0.05; pos = V(44 + Math.sin(a) * 5, RAMP.h + 3.3, 16); look = V(37.5, RAMP.h + 3.3, -5); fov = 44; k = 100; }
    else if (mode === 'top') { pos = V(fx - 0.01, fy + 24, fz); look = V(fx, fy, fz); fov = 50; k = 6; }
    else if (inCab) {
      const e = mine.userData.eye, off = mode === 'window' ? V(c.spec.seat - 0.1, Math.min(e[1] + 0.08, c.spec.H), -c.spec.hw - 0.26) : V(...e); mine.updateMatrixWorld(); pos = off.clone().applyMatrix4(mine.matrixWorld); const yaw = c.a + view.yaw + (mode === 'window' ? Math.PI - 0.1 : view.back ? Math.PI + 0.25 : 0), pit = view.pitch - (mode === 'window' ? 0.3 : 0.08); look = pos.clone().add(V(Math.cos(yaw) * Math.cos(pit), Math.sin(pit) + Math.sin(mine.rotation.z) * Math.cos(yaw - c.a), Math.sin(yaw) * Math.cos(pit))); fov = 74; k = 60;
    } else {
      const car = driving && c, dist = car ? 3.3 + c.spec.hl * 1.05 : 4.1, yaw = (car ? fa : view.walkYaw ?? fa) + view.yaw + (view.back ? Math.PI : 0), up = car ? 2.25 + c.spec.H * 0.25 : 2.2, pit = clamp(view.pitch, -0.5, 0.6);
      pos = V(fx - Math.cos(yaw) * dist, height(fx - Math.cos(yaw) * dist * 0.8) + up - pit * 2.5, fz - Math.sin(yaw) * dist); if (Math.abs(fx - 18) > 9) pos.y = fy + up - pit * 2.5; look = V(fx + Math.cos(yaw) * (car ? 1.2 : 1), fy + (car ? 0.75 : 1.2), fz + Math.sin(yaw) * (car ? 1.2 : 1)); constrain(pos);
    }
    if (snap || mode !== view.last) { camPos.copy(pos); camLook.copy(look); snap = false; view.last = mode; } else { camPos.lerp(pos, inCab ? 1 : ease(k, dt)); camLook.lerp(look, inCab ? 1 : ease(k * 1.6, dt)); if (!inCab && mode === 'chase') constrain(camPos); }
    cam.position.copy(camPos); cam.lookAt(camLook); cam.fov += (fov - cam.fov) * ease(8, dt); cam.updateProjectionMatrix();
    world.ceiling.visible = mode !== 'top'; valet.visible &&= !inCab; for (const p of world.pillars) { const a = camPos, b = V(fx, 0, fz), dx = b.x - a.x, dz = b.z - a.z, u = clamp(((p.p.x - a.x) * dx + (p.p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(a.x + dx * u - p.p.x, a.z + dz * u - p.p.z), want = !inCab && u > 0.02 && u < 0.92 && d < 0.62 ? 0.22 : 1; p.o += (want - p.o) * ease(10, dt); p.mats.forEach((m) => { m.opacity = p.o; m.depthWrite = p.o > 0.6; }); }

    // light
    const below = clamp((RAMP.x0 + 4 - cam.position.x) / 6, 0, 1), night = { arrivals: clamp(S.pt / 400, 0, 1) * 0.55, lull: 0.75, departures: 0.95, closed: 1 }[S.phase], dark = S.dark ? 0 : 1; world.lit = (world.lit ?? 1) + (dark - (world.lit ?? 1)) * ease(dark ? 3 : 20, dt); const L = world.lit;
    sky.position.copy(cam.position); sky.material.uniforms.n.value = night; const f = mode === 'title' ? [40, 0] : [fx, fz]; sun.target.position.set(f[0], height(f[0]), f[1]); sun.position.set(f[0] + lerp(-7, 1.5, below), height(f[0]) + lerp(16, 22, below), f[1] + lerp(14, 2, below));
    sun.intensity = lerp(lerp(2.6, 0.7, night), 1.05 * L, below); sun.color.set(below > 0.5 ? 0xffd9ae : night > 0.6 ? 0x9fb2ff : 0xffc28e); hemi.intensity = lerp(lerp(1.5, 0.75, night), 0.7 * (0.12 + 0.88 * L), below); scene.environmentIntensity = lerp(0.4, 0.3 * (0.2 + 0.8 * L), below); for (const l of lamps) l.intensity = 26 * L; world.pool.opacity = 0.26 * L; world.bulb.color.setRGB(1 * L + 0.05, 0.86 * L + 0.05, 0.62 * L + 0.05);
    if (c && driving && mine) {
      const s = c.spec, y = mine.position.y + 0.65, sl = mine.rotation.z, P = (f, r = 0, h = 0) => { const [x, z] = toWorld(boxOf(c), f, r); return V(x, y + Math.sin(sl) * f + h, z); }; head.position.copy(P(s.hl + 0.05)); head.target.position.copy(P(s.hl + 7, 0, -0.7)); head.intensity = lerp(18 * night, 34, below) * (L < 0.5 ? 2 : 1);
      brake.position.copy(P(-s.hl - 0.05)); brake.target.position.copy(P(-s.hl - 5, 0, -0.35)); brake.intensity += ((c.braking || Math.abs(c.v) < 0.05 ? 26 : 5) * lerp(0.5, 1, below) - brake.intensity) * ease(14, dt);
    } else { head.intensity *= 0.8; brake.intensity *= 0.8; }
    const nd = S.near; if (opt.glow !== false && me.mode === 'in' && nd.d < 0.9) { const u = 1 - nd.d / 0.9; near.position.set(nd.x, fy + 0.55, nd.z); near.scale.setScalar(0.25 + u * 0.55); near.material.opacity = u * 0.75; near.material.color.set(nd.d < 0.25 ? 0xff4a2a : 0xffb03a); } else near.material.opacity = 0;
    guide.visible = !!(opt.guides && me.mode === 'in'); if (guide.visible) { const s = c.spec, dir = c.v < -0.05 || view.rev ? -1 : 1; guide.children.forEach((l, i) => { const p = l.geometry.attributes.position; let x = c.x - Math.cos(c.a) * s.ax, z = c.z - Math.sin(c.a) * s.ax, a = c.a; const f0 = dir > 0 ? s.hl + s.ax : -s.rear, r = (i ? 1 : -1) * s.hw; for (let n = 0; n < 25; n++) { const X = x + Math.cos(a) * f0 - Math.sin(a) * r, Z = z + Math.sin(a) * f0 + Math.cos(a) * r; p.setXYZ(n, X, height(X) + 0.04, Z); a += dir * 0.22 / s.wb * Math.tan(c.steer); x += Math.cos(a) * 0.22 * dir; z += Math.sin(a) * 0.22 * dir; } p.needsUpdate = true; }); }
    // key tags float above the cars
    for (const q of S.cars) { if (q.state === 'gone' || q.state === 'leaving' || (q.state === 'queue')) { const g = tags.get(q); if (g) g.s.visible = false; continue; } const s = tagSprite(q), on = q.called && !q.returned ? 1 : me.mode === 'in' && q === me.car ? 0 : me.mode === 'in' ? 0.35 : 0.85; s.visible = on > 0 && !opt.title && !(q === me.car && inCab); s.material.opacity = on; s.material.depthTest = !q.called; s.position.set(q.x, height(q.x) + q.spec.H + 0.5 + (q.called ? Math.sin(t * 4) * 0.07 : 0), q.z); const d = cam.position.distanceTo(s.position), k2 = clamp(d / 9, 0.75, q.called ? 2.6 : 1.2); s.scale.set(0.95 * k2, 0.56 * k2, 1); if (d < 1.6) s.visible = false; }

    // mirrors: one redrawn per frame, in turn
    const mir = inCab && mode === 'driver'; mirrors.forEach((m, i) => {
      m.g.visible = !!mir && !(i === 0 && c.spec.drums); if (!mir) return; const u = mine.userData, s = c.spec, e = u.eye, at = i === 0 ? V(e[0] + 0.62, e[1] + 0.17, 0) : V(s.seat + s.dl * 0.62, u.belt + 0.14, (i === 1 ? -1 : 1) * (s.hw + 0.02)); const wpos = at.clone().applyMatrix4(mine.matrixWorld); m.g.position.copy(wpos); m.g.lookAt(cam.position);
    });
    if (mir) { const i = frames % 3, m = mirrors[i], s = c.spec, r = i === 0 ? 0 : i === 1 ? -1 : 1; if (m.g.visible) { const o = V(i ? s.seat + 0.3 : s.seat - 0.6, mine.userData.eye[1] + 0.05, r * (s.hw + 0.1)).applyMatrix4(mine.matrixWorld), a = c.a + Math.PI + r * -0.13; m.cam.position.copy(o); m.cam.lookAt(o.x + Math.cos(a) * 5, o.y - 0.75, o.z + Math.sin(a) * 5); const vis = mine.visible; mine.visible = i > 0; mirrors.forEach((q) => { q.v = q.g.visible; q.g.visible = false; }); const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(m.rt); R.render(scene, m.cam); R.setRenderTarget(null); R.shadowMap.autoUpdate = sh; mine.visible = vis; mirrors.forEach((q) => { q.g.visible = q.v; }); } }
    R.render(scene, cam); frames++;
    // Ease off the resolution on slower machines.
    if (!view.fixed && dt > 0) { slow = lerp(slow, dt, 0.03); if (frames > 90 && frames % 60 === 0) { if (slow > 0.024 && view.quality > 0.5) { view.quality -= 0.15; view.resize(wide, tall); } } }
  };
  view.project = (x, y, z) => { const v = V(x, y, z).project(cam); return { x: (v.x + 1) / 2 * wide, y: (1 - v.y) / 2 * tall, ahead: v.z < 1 }; };
  return view;
}
