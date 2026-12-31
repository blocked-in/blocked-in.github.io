// One night at the Palisade: arrivals, the lull, departures, and what everybody tipped.
import { CARS, makeDeck, makeCar, driveCar, addScuff, bestWay, entryFrom, ways, boxOf, boxGap, pointGap, toWorld, toLocal, overlap, angleDiff, clamp, height, RAMP } from './sim.js';
import { castNight, NIGHTS } from './people.js';
export const MARKS = ['early', 'late', 'overnight', 'trouble', '?'];
const NOSE = 37.5, R = 0.15;
export const HOW = { door: 'Get in', across: 'Climb across from the passenger side', hatch: 'Crawl in through the back', window: 'Wriggle in through the window' };

export function createNight(i, { seed = 1, dents = {}, assist = {} } = {}) {
  const deck = makeDeck({ wide: assist.wide }), info = NIGHTS[i], guests = castNight(i, seed);
  const S = { i, info, deck, guests, assist, cars: [], phase: 'arrivals', t: 0, pt: 0, tips: 0, contacts: 0, streak: 0, dark: false, events: [], near: { d: 9 }, prompt: null, results: [], fines: 0,
    me: { x: deck.steps.x - 2, z: deck.steps.z + 0.6, a: Math.PI / 2, mode: 'foot', car: null, busy: null, speed: 0 } };
  const me = S.me, ev = (type, d = {}) => S.events.push({ type, ...d });
  const live = () => S.cars.filter((c) => c.state !== 'gone' && c.state !== 'leaving');
  const blocks = (c) => [...deck.solids, ...live().filter((o) => o !== c)];
  const patience = assist.patient ? 0 : 1;
  S.queue = () => S.cars.filter((c) => c.state === 'queue');
  S.waitingOut = () => S.cars.filter((c) => c.called && !c.returned);
  S.blocks = blocks;

  function spawn(g) {
    const last = S.queue().at(-1), x = Math.max(74, last ? last.x + last.spec.hl + CARS[g.kind].hl + 1.2 : 0);
    const c = makeCar(g.kind, x, deck.pickup.z, Math.PI, { guest: g, tag: g.id, mark: null, state: 'queue', wait: 0, called: false, color: g.color });
    if (g.reg && dents[g.reg]) { c.scuffs = dents[g.reg].map((s) => ({ ...s, old: true })); if (c.scuffs.length) c.oldDent = true; }
    S.cars.push(c); g.car = c;
  }
  function runQueue(dt) {
    let ahead = null;
    for (const c of S.queue()) {
      let goal = NOSE + c.spec.hl; if (ahead) goal = Math.max(goal, ahead.x + ahead.spec.hl + c.spec.hl + 1.2);
      const nose = c.x - c.spec.hl;
      for (const o of [...live().filter((o) => o.state !== 'queue').map(boxOf), ...(me.mode === 'foot' ? [{ x: me.x, z: me.z, a: 0, hl: 0.4, hw: 0.4 }] : [])]) {
        if (o.x < c.x && pointGapBand(o, c)) { const edge = o.x + Math.abs(Math.cos(o.a)) * o.hl + Math.abs(Math.sin(o.a)) * o.hw; if (edge < nose + 0.3) goal = Math.max(goal, edge + 0.9 + c.spec.hl); }
      }
      const d = c.x - goal, want = d > 0.02 ? Math.min(6, Math.sqrt(2 * 2.5 * d)) : 0;
      c.v += clamp(want - c.v, -5 * dt, 2.5 * dt); if (d <= 0.02) c.v = 0; c.braking = want < c.v + 0.1; c.x -= Math.min(c.v * dt, Math.max(0, d));
      const first = !ahead; c.ready = first && d < 0.3; c.wait += dt * patience; ahead = c;
      if (c.ready && !c.greeted) { c.greeted = true; ev('greet', { car: c }); }
      if (first && c.wait > 40) { c.honk = (c.honk ?? 0) - dt; if (c.honk <= 0) { c.honk = 14; ev('honk', { car: c }); } }
    }
  }
  const pointGapBand = (o, c) => Math.abs(o.z - c.z) < c.spec.hw + 0.2 + Math.abs(Math.sin(o.a)) * o.hl + Math.abs(Math.cos(o.a)) * o.hw;

  const curve = (t, a, b) => 1 - 0.7 * clamp((t - a) / (b - a), 0, 1);
  function settle(c, way) { // the guest looks the car over
    const g = c.guest, inT = curve(c.wait, 40, 260), outT = curve(c.outWait, 55, 210), d = c.dent;
    let tip = g.pay * (inT * 0.4 + outT * 0.6), line = '', bill = 0;
    if (d > 0) tip *= Math.max(0, 1 - 0.15 - d * 0.9);
    if (d > 0.75) { bill = Math.round(6 + d * 8); tip = 0; }
    tip = Math.round(tip); S.tips += tip - bill;
    const quick = c.outWait < 55;
    if (bill) line = 'What have you DONE to it?'; else if (d > 0) line = 'Was that scratch there before?'; else if (quick && inT > 0.95) line = 'The finest valet service I have ever had.'; else if (quick) line = 'That was quick!'; else if (outT < 0.6) line = 'We had begun to think of taking a bus.'; else line = 'Thank you. Goodnight.';
    S.streak = quick && !d ? S.streak + 1 : 0;
    S.results.push({ name: g.name, kind: c.spec.name, tag: c.tag, tip, bill, dent: d, inWait: c.wait, outWait: c.outWait, line });
    if (g.reg) (S.regularScuffs ??= {})[g.reg] = c.scuffs.map((s) => ({ f: s.f, r: s.r, sev: s.sev }));
    ev('paid', { car: c, tip, bill, line, streak: S.streak });
  }

  function startIn(c, o) { me.busy = { act: 'in', car: c, how: o.how, side: o.side, dur: o.t, t: 0, from: [me.x, me.z] }; me.mode = 'busy'; ev('open', { car: c, how: o.how }); }
  function finishIn(c) {
    me.mode = 'in'; me.car = c; c.v = 0; c.driven = (c.driven || 0) + 1;
    if (c.state === 'queue') { c.state = 'valet'; c.ready = false; ev('inside', { car: c }); }
    ev('shut', { car: c });
  }
  function getOut() {
    const c = me.car, w = bestWay(c, blocks(c));
    if (!w.how) { ev('tap', { car: c, at: w.w.L.hit }); ev('note', { text: 'Every door is blocked. Nobody is getting out of this one.' }); return; }
    if (w.how !== 'door') { ev('tap', { car: c, at: w.w.L.hit, open: w.w.L.open }); ev('note', { text: { across: "The driver's door taps and stops. You climb across to the passenger side.", hatch: 'Both doors are blocked. You crawl over the seats and out through the back.', window: 'No door will open. You wriggle out of the window.' }[w.how] }); }
    else ev('open', { car: c, how: 'door' });
    c.v = 0; c.tapOpen = w.w.L.open; me.busy = { act: 'out', car: c, how: w.how, side: w.side, dur: w.t, t: 0, at: w.at }; me.mode = 'busy';
  }
  function deliver(c) { c.returned = true; me.busy = { act: 'hand', car: c, how: 'door', side: 'L', dur: 0.8, t: 0, at: toWorld(boxOf(c), c.spec.seat, -c.spec.hw - 0.5) }; me.mode = 'busy'; ev('open', { car: c, how: 'door' }); }

  function busy(dt) {
    const b = me.busy, c = b.car; b.t += dt; if (b.act === 'hop') { if (b.t >= b.dur) { me.busy = null; me.mode = 'foot'; [me.x, me.z] = b.at; unstick(); } return; } const u = clamp(b.t / b.dur, 0, 1), swing = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.6;
    if (b.how !== 'window') c.doors[b.side] = swing || 0; if (b.how !== 'door' && b.act === 'out' && b.t < 0.7) c.doors.L = Math.min(c.tapOpen ?? 0.2, 0.3) * Math.sin(b.t / 0.7 * Math.PI);
    if (u < 1) return;
    c.doors.L = c.doors.R = c.doors.B = 0; me.busy = null;
    if (b.act === 'in') return finishIn(c);
    me.car = null; me.mode = 'foot'; [me.x, me.z] = b.at; me.a = c.a + (b.side === 'R' ? 1 : -1) * Math.PI / 2; ev('shut', { car: c }); unstick();
    if (b.act === 'hand') { c.state = 'leaving'; settle(c); }
    else if (deck.inGarage(c.x)) { if (!c.parked) ev('parked', { car: c }); c.parked = true; } else c.parked = false;
  }
  function unstick() {
    for (let k = 0; k < 4; k++) for (const o of [...deck.solids, ...live().map(boxOf)]) {
      const [f, r] = toLocal(o, me.x, me.z), cf = clamp(f, -o.hl, o.hl), cr = clamp(r, -o.hw, o.hw), d = Math.hypot(f - cf, r - cr);
      if (d >= R) continue;
      let nf, nr; if (d > 1e-6) { nf = cf + (f - cf) / d * R; nr = cr + (r - cr) / d * R; } else if (o.hl - Math.abs(f) < o.hw - Math.abs(r)) { nf = Math.sign(f || 1) * (o.hl + R); nr = r; } else { nf = f; nr = Math.sign(r || 1) * (o.hw + R); }
      [me.x, me.z] = toWorld(o, nf, nr);
    }
    me.x = clamp(me.x, deck.west + R, deck.east);
  }
  function walk(inp, dt) {
    const m = Math.hypot(inp.mx || 0, inp.mz || 0), k = m > 1 ? 1 / m : 1; me.speed += (Math.min(1, m) * 5.2 - me.speed) * Math.min(1, dt * 12);
    const x0 = me.x, z0 = me.z; if (m > 0.05) { me.x += inp.mx * k * 5.2 * dt; me.z += inp.mz * k * 5.2 * dt; me.a += angleDiff(Math.atan2(inp.mz, inp.mx), me.a) * Math.min(1, dt * 14); }
    unstick();
    // Walk hard into a low car for a moment and you slide over the top of it.
    const got = ((me.x - x0) * inp.mx + (me.z - z0) * inp.mz) / (m || 1); S.shove = m > 0.6 && got < 5.2 * dt * 0.3 ? (S.shove || 0) + dt : 0;
    if (S.shove > (S.prompt?.way ? 1.6 : 0.6)) { S.shove = 0; hop(inp.mx / m, inp.mz / m); }
  }
  function hop(ux, uz) {
    const all = live(); let over = null;
    for (let d = 0.25; d < 4; d += 0.12) {
      const x = me.x + ux * d, z = me.z + uz * d; if (deck.solids.some((o) => pointGap(x, z, o) < R)) return;
      const on = all.find((c) => pointGap(x, z, boxOf(c)) < R); if (on) { if (on.spec.H > 1.7 || (on.state === 'queue' && on.v > 0.1)) return; over = on; } else if (over) { me.busy = { act: 'hop', car: over, how: 'hop', side: 'L', dur: 0.8 + d * 0.25, t: 0, from: [me.x, me.z], at: [x, z] }; me.mode = 'busy'; ev('hop', { car: over }); return; } else if (d > 1) return;
    }
  }
  function target() { // the car you would get into from here: the nearest door, favouring one a guest is waiting for
    let best = null;
    for (const c of live()) {
      if (c.state === 'queue' && !c.ready) continue; const d = pointGap(me.x, me.z, boxOf(c)); if (d > 1.4) continue;
      const e = entryFrom(c, blocks(c), me.x, me.z), score = (e.best ? e.best.d : 2 + d) - (c.called && e.best ? 0.4 : 0) - 0.25 * Math.cos(angleDiff(Math.atan2(c.z - me.z, c.x - me.x), me.a));
      if (!best || score < best.score) best = { c, e, score };
    }
    return best;
  }
  function look() {
    S.prompt = null; const inp = me.mode;
    if (inp === 'foot') {
      const q = target(); if (!q) return; const { c, e } = q;
      if (e.best) S.prompt = { car: c, text: c.state === 'queue' ? 'Take the keys' : HOW[e.best.how], way: e.best };
      else S.prompt = { car: c, blocked: true, text: !e.any ? 'No way into this one yet' : { L: "Go round to the driver's side", R: "Driver's door blocked. Try the passenger side", B: 'Both doors blocked. Try the back' }[e.any.side], any: e.any, open: e.w.L.open };
    } else if (inp === 'in' && Math.abs(me.car.v) < 0.35) {
      const c = me.car; if (S.lookFor !== c || c.x !== S.lx || c.z !== S.lz) { S.lookFor = c; S.lx = c.x; S.lz = c.z; S.lookWay = bestWay(c, blocks(c)); }
      const w = S.lookWay; S.prompt = { car: c, out: true, text: { door: 'Get out', across: "Get out (driver's door blocked, passenger side)", hatch: 'Get out (through the back)', window: 'Get out (through the window)' }[w.how] || 'No door will open here', blocked: !w.how };
    }
  }
  S.use = () => {
    if (me.mode === 'in') { if (Math.abs(me.car.v) < 0.35) getOut(); return; }
    if (me.mode !== 'foot') return; look(); const p = S.prompt; if (!p) return;
    if (p.way) startIn(p.car, p.way); else { ev('tap', { car: p.car, open: p.open }); ev('note', { text: p.text + '.' }); }
  };
  S.mark = (k) => { const c = me.car || (S.prompt && S.prompt.car) || S.lastCar; if (!c || !c.driven) return null; c.mark = c.mark === MARKS[k] ? null : MARKS[k]; ev('mark', { car: c }); return c; };
  S.skipLull = () => { if (S.phase === 'lull') S.pt = 1e9; };
  S.quit = () => { for (const c of S.waitingOut()) { c.returned = true; S.results.push({ name: c.guest.name, kind: c.spec.name, tag: c.tag, tip: 0, bill: 0, dent: c.dent, line: 'Went home in a taxi.' }); } close(); };
  function close() { S.phase = 'closed'; S.pin = S.contacts === 0 && S.results.length === guests.filter((g) => g.call != null).length && !S.results.some((r) => r.line.includes('taxi')); ev('closed'); }

  function contact(c, h) {
    if (S.cool > 0 && h.speed < 0.6) return; S.cool = 0.3;
    const sev = assist.soft || h.speed < 0.2 ? 0 : clamp((h.speed - 0.12) * 0.22, 0.04, 1);
    S.contacts++; if (sev) { addScuff(c, h.x, h.z, sev); if (h.other) addScuff(h.other, h.x, h.z, sev * 0.8); }
    ev(sev ? 'crunch' : 'touch', { car: c, other: h.other, sev, x: h.x, z: h.z, kind: h.o.kind });
  }
  function drive(inp, dt) {
    const c = me.car, sl = (height(c.x + 0.5) - height(c.x - 0.5)) * Math.cos(c.a);
    const hit = driveCar(c, inp, dt, deck.solids, live()); if (hit) contact(c, hit);
    if (!inp.hand && Math.abs(sl) > 0.03 && !c.pause) {
      const was = c.v, go = Math.sign(inp.go || 0); c.v = clamp(c.v - sl * 9.8 * (go ? 0.45 * Math.min(1, Math.abs(inp.go)) : 0.9) * dt, -6, 6);
      if (go && was * go >= 0 && c.v * go < 0) c.v = 0; // the brakes hold you while the engine takes up the load
    }
    if (c.thump) { c.thump = false; ev('thump', { car: c }); }
    if (c.spec.low) { // the chin
      c.chin = Math.max(0, (c.chin || 0) - dt); const ang = Math.abs(Math.sin(c.a));
      for (const e of [1, -1]) { const x = c.x + Math.cos(c.a) * c.spec.hl * e; if (!c.chin && Math.abs(c.v) > 0.3 && ang < 0.17 && Math.abs(c.z) < 3 && (x > RAMP.x0 + 0.2 && x < RAMP.x0 + 1 || x > RAMP.x1 - 1 && x < RAMP.x1 - 0.2)) { c.chin = 5; if (!assist.soft) addScuff(c, x, c.z, 0.12); S.contacts++; ev('crunch', { car: c, sev: 0.12, x, z: c.z, kind: 'chin' }); ev('note', { text: 'The chin scrapes. Take the ends of the ramp at an angle.' }); } }
    }
    c.x = Math.min(c.x, deck.east); S.lastCar = c;
    if (c.called && !c.returned && Math.abs(c.v) < 0.3 && Math.abs(c.x - deck.drop.x) < deck.drop.hl && Math.abs(c.z - deck.drop.z) < deck.drop.hw) deliver(c);
  }
  function leave(c, dt) {
    const tx = c.x + 7, tz = 4.9, e = angleDiff(Math.atan2(tz - c.z, tx - c.x), c.a);
    c.v = Math.min(6, c.v + 2 * dt); c.steer += clamp(clamp(e * 1.4, -c.spec.steer, c.spec.steer) - c.steer, -2 * dt, 2 * dt);
    c.a += c.v / c.spec.wb * Math.tan(c.steer) * dt; c.x += Math.cos(c.a) * c.v * dt; c.z += Math.sin(c.a) * c.v * dt;
    if (c.x > 100) c.state = 'gone';
  }

  let next = 0, scan = 0;
  S.step = (dt, inp = {}) => {
    if (S.phase === 'closed') return; S.t += dt; S.pt += dt; S.cool = Math.max(0, (S.cool || 0) - dt);
    if (S.phase === 'arrivals') {
      while (next < guests.length && S.pt > guests[next].at) spawn(guests[next++]);
      if (next === guests.length && !S.queue().length && me.mode === 'foot' && S.cars.every((c) => c.parked)) { S.phase = 'lull'; S.pt = 0; S.lullFor = info.lull * (assist.slow ? 2 : 1); ev('lull'); }
      else if (next === guests.length && !S.queue().length && me.mode === 'foot' && !S.nag) { S.nag = true; ev('note', { text: 'Every car has to be down in the garage before dinner.' }); }
    } else if (S.phase === 'lull') {
      if (!assist.noClock && S.pt > S.lullFor || S.pt >= 1e9) {
        S.phase = 'departures'; S.pt = 0; ev('departures');
        const up = live().filter((c) => !deck.inGarage(c.x)).length; if (up) { S.fines += up * 5; S.tips -= up * 5; ev('note', { text: `Odile: "The drive is not a car park." $${up * 5} from the jar.` }); }
      }
    } else {
      const slow = assist.slow ? 1.6 : 1, due = guests.filter((g) => g.call != null && !g.car.called).sort((a, b) => a.call - b.call);
      const out = S.waitingOut();
      // With the clock off, guests come down one at a time.
      if (due.length && (assist.noClock ? !out.length : S.pt > due[0].call * slow || (!out.length && S.pt > 3 && S.idle > 4))) { const c = due[0].car; c.called = true; c.outWait = 0; ev('bell', { car: c }); }
      S.idle = out.length ? 0 : (S.idle || 0) + dt;
      for (const c of out) c.outWait += dt * patience;
      if (info.dark) { const d = S.pt > 45 && S.pt < 110; if (d !== S.dark) { S.dark = d; ev('power', { off: d }); } }
      if (!due.length && !S.waitingOut().length && me.mode !== 'busy' && !live().some((c) => c.called)) { if ((S.end = (S.end || 0) + dt) > 3) close(); }
    }
    runQueue(dt); for (const c of S.cars) if (c.state === 'leaving') leave(c, dt);
    if (me.mode === 'busy') busy(dt); else if (me.mode === 'in') drive(inp, dt); else walk(inp, dt);
    if (me.mode === 'in' || me.mode === 'busy') { const c = me.car || me.busy?.car; if (me.mode === 'in') { me.x = c.x; me.z = c.z; } }
    if ((scan -= dt) <= 0) {
      scan = 1 / 30; look(); S.near = { d: 9 };
      if (me.mode === 'in') { const b = boxOf(me.car); for (const o of blocks(me.car)) { const q = o.spec ? boxOf(o) : o; if (Math.hypot(q.x - b.x, q.z - b.z) > b.hl + Math.hypot(q.hl, q.hw) + 2.5) continue; const g = boxGap(b, q); if (g.d < S.near.d) S.near = g; } }
    }
  };
  S.clock = () => { const p = { arrivals: [19 * 60, clamp(S.pt / 420, 0, 1) * 120], lull: [21 * 60, clamp(S.pt / (S.lullFor || 1), 0, 1) * 30], departures: [21.5 * 60, clamp(S.pt / 480, 0, 1) * 150], closed: [24 * 60, 0] }[S.phase], m = p[0] + p[1] | 0; return `${(m / 60 | 0) % 12 || 12}:${String(m % 60).padStart(2, '0')}`; };
  return S;
}
