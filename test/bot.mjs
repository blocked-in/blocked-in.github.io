import { writeFileSync } from 'node:fs';
// A tireless valet: plays a whole night with ordinary controls, to prove that it can be finished.
import { boxOf, angleDiff, clamp, CARS, ways, entryFrom } from '../js/sim.js';
import { createNight } from '../js/night.js';
import { plan, walkPath, setBounds } from './plan.mjs';
const H = Math.PI / 2, P = Math.PI;
export function playNight(i, { seed = 1, assist = {}, log = false, spy, max = 2400 } = {}) {
  const S = createNight(i, { seed, assist }), { me, deck } = S, dt = 1 / 120, _ = setBounds(deck), notes = [], say = (...a) => { notes.push([S.clock(), ...a].join(' ')); if (log) console.log(S.clock(), S.phase, ...a); };
  let bumped = 0, hops = 0, lastDir = 1; const step = (inp) => { S.step(dt, inp); for (const e of S.events.splice(0)) { if (e.type === 'crunch' || e.type === 'touch') { bumped++; say(e.type, e.car.spec.name, 'v', e.kind, (e.sev || 0).toFixed(2), 'at', e.x.toFixed(1), e.z.toFixed(1)); } else if (e.type === 'paid') say('paid', e.tip - e.bill, e.line); else if (e.type === 'note') say('note', e.text); } if (S.t > max) throw new Error('night ' + (i + 1) + ' ran out of time in ' + S.phase); };
  const boxes = (skip) => S.blocks(skip).map((o) => o.spec ? boxOf(o) : o);
  function follow(car, segs, v) {
    const s = car.spec, b0 = bumped;
    for (const L of segs) {
      let k = 1; const dir = lastDir = L.rev ? -1 : 1, t0 = S.t, pts = L.pts;
      for (;;) {
        const rx = car.x - Math.cos(car.a) * s.ax, rz = car.z - Math.sin(car.a) * s.ax;
        const along = (i) => { const p = pts[i - 1], q = pts[i], ux = q[0] - p[0], uz = q[1] - p[1], l = Math.hypot(ux, uz); return { u: ((rx - p[0]) * ux + (rz - p[1]) * uz) / l, l, e: ((rx - p[0]) * uz - (rz - p[1]) * ux) / l }; };
        let w = along(k); while (k < pts.length - 1 && w.u > w.l) w = along(++k);
        const last = k === pts.length - 1, left = last ? w.l - w.u : 9; if (last && left < 0.05) break;
        // The planned wheel angle, corrected for drifting off the line. Looks a little ahead because wheels take time to turn.
        const m = clamp(w.u / w.l, 0, 1), next = !last && w.l - w.u < Math.abs(car.v) * 0.15 ? pts[k + 1] : pts[k], da = angleDiff(pts[k][2], car.a) - angleDiff(pts[k][2], pts[k - 1][2] ?? pts[k][2]) * (1 - m);
        const st = (next[3] + dir * da * 1.6 + dir * clamp(w.e, -0.5, 0.5) * 1.1) / s.steer / (assist.turn || 1);
        spy?.(S, L, k, left, st, w.e);
        const lim = Math.min(v, L.rev ? 1.6 : 9, Math.abs(st) > 0.35 ? 2 : 9, Math.max(0.3, Math.sqrt(Math.max(0, left) * (s.brake * 0.35)))), sp = car.v * dir;
        const wait = Math.abs(clamp(st, -1, 1) * s.steer * (assist.turn || 1) - car.steer) > (Math.abs(car.v) < 0.1 ? 0.08 : 0.3) && S.t - t0 < 1.5;
        step({ steer: st, go: wait && Math.abs(car.v) < 0.1 ? 0 : sp < lim ? dir * (lim < 1 ? 0.5 : 0.9) : 0, hand: sp > lim + 0.35 || (wait && Math.abs(car.v) > 0.02) });
        if (me.mode !== 'in') return true; if (bumped > b0) { for (let q = 0; q < 60; q++) step({ hand: true }); return false; } if (S.t - t0 > 60) { say('gave up a leg'); break; }
      }
      while (me.mode === 'in' && Math.abs(car.v) > 0.03) step({ hand: true });
    }
    return true;
  }
  const goalLen = (r) => r.length * 5 + r.flatMap((q) => q.pts).length;
  const MOUTH = { x: 16, z: 0, a: 0 }; // everything leaving the garage passes here first
  function goTo(car, goals, v = 4, tol = 0.35) {
    if (deck.inGarage(car.x) && goals[0].x > 20 && !goTo(car, [MOUTH], v, 0.5)) return false;
    for (let n = 0; n < 10; n++) {
      const obs = boxes(car); let done = false, any = false;
      for (const [m, snug] of [[0.24, 0.16], [0.14, 0.12], [0.1, 0.05], [0.05, 0.015]]) { const r = goals.map((g) => plan(obs, car.spec, car, g, { margin: m, snug, tol, cap: 250000 })).filter(Boolean).sort((a, b) => goalLen(a) - goalLen(b)); if (r.length) { any = true; done = follow(car, r[0], n ? 1.2 : v); break; } }
      if (done) return true; if (!any) return false;
      // Nudged something: straighten up, ease back the other way, and look again.
      const back = -lastDir; for (let q = 0; q < 90 && me.mode === 'in'; q++) step({ steer: 0, go: q > 30 ? back * 0.4 : 0, hand: q <= 30 }); for (let q = 0; q < 40; q++) step({ hand: true });
    }
    return false;
  }
  function walkTo(x, z) {
    for (let n = 0; n < 8; n++) {
      let p = walkPath(boxes(null), [me.x, me.z], [x, z]); const clear = !!p; if (!p) p = walkPath(S.blocks(null).filter((o) => !o.spec || o.spec.H > 1.7).map((o) => o.spec ? boxOf(o) : o), [me.x, me.z], [x, z]); if (!p) return false;
      let hop = false;
      for (const [px, pz] of p) { const t = S.t; while (!hop && Math.hypot(px - me.x, pz - me.z) > 0.12 && S.t - t < 1.5) { const d = Math.hypot(px - me.x, pz - me.z), q = d < 0.3 && clear ? 0.5 : 1; step({ mx: (px - me.x) / d * q, mz: (pz - me.z) / d * q }); if (me.busy?.act === 'hop') { hop = true; hops++; while (me.mode === 'busy') step({}); } } if (hop) break; }
      if (!hop) return Math.hypot(me.x - x, me.z - z) < 0.8;
    }
    return false;
  }
  function enter(car) {
    const obs = S.blocks(car), e = entryFrom(car, obs, 1e3, 1e3); // every way in, any distance
    const w = e.w, opts = [['L', w.L.need], ['R', w.R.need], ['B', w.B.need], ['L', w.L.window], ['R', w.R.window]].filter((o) => o[1]);
    for (const [k] of opts) { if (!walkTo(...w[k].stand)) continue; for (let q = 0; q < 24 && S.prompt?.car !== car; q++) step({ mx: (car.x - me.x) * 0.02, mz: (car.z - me.z) * 0.02 }); if (S.prompt?.car !== car) { say('reached the wrong car', S.prompt?.car.tag); continue; } S.use(); if (me.mode === 'busy') { say('in', car.spec.name, me.busy.how); while (me.mode === 'busy') step({}); return true; } }
    return false;
  }
  const out = () => { S.use(); if (me.mode !== 'busy') return false; say('out', me.busy.car.spec.name, me.busy.how); while (me.mode === 'busy') step({}); return true; };
  const freeSpot = (car, g) => { const b = { ...g, hl: car.spec.hl + 0.1, hw: car.spec.hw + 0.1 }; return !boxes(car).some((o) => Math.hypot(o.x - b.x, o.z - b.z) < 14 && over(b, o)); };
  function park(car) {
    const bays = car.kind === 'duchess' ? [] : deck.bays.filter((b) => freeSpot(car, b)).sort((a, b) => a.x - b.x);
    for (const b of bays) { if (goTo(car, [{ x: b.x, z: b.z, a: b.a }, { x: b.x, z: b.z, a: b.a + P }], 4, 0.2)) return b.n; }
    const zs = deck.kind === 'carousel' ? [1.2, -1.2, 3.4, -3.4] : deck.kind === 'ramps' ? [2, -2] : [deck.aisle / 2 - 1.2, -deck.aisle / 2 + 1.2], x0 = deck.kind === 'carousel' ? -7.5 : deck.west + 0.4;
    for (let x = x0 + car.spec.hl; x < 9 - car.spec.hl; x += 1) for (const z of zs) { const g = { x, z, a: P }; if (freeSpot(car, g) && goTo(car, [g, { ...g, a: 0 }])) return 'aisle ' + x.toFixed(0); }
    return null;
  }
  const lot = () => [43, 49, 55].flatMap((x) => [-1.9, -5].map((z) => ({ x, z, a: 0 })));
  function dig(car, depth = 0) { // move whichever single car, or pair, is in the way
    const obs = S.blocks(car), goal = [MOUTH], near = S.cars.filter((c) => c !== car && c.state === 'valet' && deck.inGarage(c.x));
    const can = (gone) => { const o = obs.filter((q) => !gone.includes(q)).map((q) => q.spec ? boxOf(q) : q); return goal.some((g) => plan(o, car.spec, car, g, { margin: 0.12, tol: 0.5, cap: 250000 })); };
    const near2 = near.sort((a, b) => Math.hypot(a.x - car.x, a.z - car.z) - Math.hypot(b.x - car.x, b.z - car.z)).filter((c, i) => i < 5 || Math.abs(c.z) < 3.4); let pick = null;
    const ready = (c) => plan(boxes(c), c.spec, c, MOUTH, { margin: 0.12, tol: 0.5, cap: 250000 }); for (const c of near2) if (can([c])) { pick ??= [c]; if (ready(c)) { pick = [c]; break; } }
    if (!pick) for (const a of near2) { for (const b of near2) if (a.tag < b.tag && can([a, b])) { pick = [a, b]; break; } if (pick) break; }
    if (!pick) { const aisle = near2.filter((c) => Math.abs(c.z) < 3.4); if (aisle.length > 2 && can(aisle)) pick = aisle; }
    if (!pick) return false;
    for (const c of pick.sort((a, b) => b.x - a.x)) { if (!plan(boxes(c), c.spec, c, MOUTH, { margin: 0.12, tol: 0.5, cap: 250000 }) && (depth > 2 || !dig(c, depth + 1))) { say('blocker is boxed in too', c.spec.name); return false; } say('dig out', c.spec.name); if (!enter(c)) { say('no way in on foot', JSON.stringify([...boxes(null).filter((o) => !o.kind && Math.hypot(o.x - c.x, o.z - c.z) < 6).map((o) => [o.x, o.z, o.a, o.hl].map((v) => +v.toFixed(1))), [c.x, c.z]])); return false; } const g = lot().filter((q) => freeSpot(c, q)).at(-1); if (!g || !goTo(c, [g])) { say('no route up', !!g); out(); return false; } if (!out()) return false; }
    return true;
  }
  const stats = { seen: 0 }, dump = (c) => { if (log) writeFileSync(`/tmp/stuck-${S.i + 1}.json`, JSON.stringify({ stuck: c.tag, me: { x: S.me.x, z: S.me.z }, table: S.table, cars: S.cars.filter((q) => q.state !== 'gone' && q.x != null).map((q) => ({ tag: q.tag, kind: q.kind, state: q.state, x: q.x, z: q.z, a: q.a, called: q.called })) })); };
  while (S.phase !== 'closed') {
    if (S.phase === 'arrivals') {
      const c = S.queue()[0]; if (!c || !c.ready) { if (Math.hypot(me.x - 38, me.z + 6) > 1.5) walkTo(38, -6); else step({}); continue; }
      if (!enter(c)) throw new Error('cannot get into the queue car ' + JSON.stringify({ me: [me.x, me.z, me.mode], c: [c.x, c.z, c.kind], p: S.prompt?.text, k: S.prompt?.car.tag, tag: c.tag })); const t = S.t, at = park(c); if (at == null) throw new Error('no space for ' + c.spec.name + ' ' + c.tag);
      if (!out()) throw new Error('trapped in ' + c.spec.name); say('parked', c.tag, c.spec.name, 'in', at, 'took', (S.t - t).toFixed(0) + 's');
    } else if (S.phase === 'lull') { step({}); S.skipLull(); } else {
      const c = S.waitingOut().sort((a, b) => (stats.later === a.tag) - (stats.later === b.tag) || b.outWait - a.outWait)[0]; if (!c) { step({}); continue; }
      const goal = [{ x: deck.drop.x, z: deck.drop.z, a: 0 }], r = !deck.inGarage(c.x) || plan(boxes(c), c.spec, c, MOUTH, { margin: 0.12, tol: 0.5, cap: 250000 });
      const via = S.table ? { x: S.table.x, z: 0, a: 0 } : deck.kind === 'ramps' && c.x < -18 ? { x: -23, z: 0, a: 0 } : null;
      if (!r && via && Math.hypot(c.x - via.x, c.z) > 1 && plan(boxes(c), c.spec, c, via, { margin: 0.12, tol: 0.5, cap: 250000 }) && enter(c)) { say('by way of the open floor', c.spec.name); if (goTo(c, [via], 4, 0.5) && goTo(c, [MOUTH], 4, 0.5) && goTo(c, goal)) { for (let k = 0; k < 240 && me.mode !== 'busy' && me.mode !== 'foot'; k++) step({ hand: true }); while (me.mode === 'busy') step({}); } if (me.mode === 'in') out(); continue; }
      if (!r) { stats.dug = (stats.dug || 0) + 1; if (stats.dug > 12 || stats.failed > 3) { dump(c); throw new Error('stuck: cannot free ' + c.spec.name); } if (!dig(c)) { stats.failed = (stats.failed || 0) + 1; stats.later = c.tag; say('dig failed for', c.spec.name); step({}); } continue; }
      if (!enter(c)) throw new Error('cannot reach ' + c.spec.name); if (!goTo(c, goal)) { stats.later = c.tag; if ((stats.lost = (stats.lost || 0) + 1) > 4) { dump(c); throw new Error('lost the way in ' + c.spec.name); }; out(); continue; }
      for (let k = 0; k < 240 && me.mode !== 'busy' && me.mode !== 'foot'; k++) step({ hand: true }); while (me.mode === 'busy') step({});
      if (me.mode === 'in') out();
    }
  }
  return { S, notes, dug: stats.dug || 0, hops };
}
import { overlap as over } from '../js/sim.js';
