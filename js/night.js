// One night at the Palisade: arrivals, the lull, departures, and what everybody tipped.
import { CARS, makeDeck, setFloor, makeCar, driveCar, addScuff, bestWay, entryFrom, ways, boxOf, boxGap, pointGap, toWorld, toLocal, overlap, neatIn, angleDiff, clamp, height, slopeAt, RAMP } from './sim.js';
import { castNight, NIGHTS, betFor, rng } from './people.js';
export const MARKS = ['early', 'late', 'overnight', 'trouble', '?'];
const NOSE = 37.5, R = 0.15;
export const HOW = { door: 'Get in', across: 'Climb across from the passenger side', hatch: 'Crawl in through the back', window: 'Wriggle in through the window' };
const HANDS = 0.38; // how fast you can slide a car on dollies

export function createNight(i, { seed = 1, dents = {}, assist = {}, kit = {}, paint = {}, daily = null } = {}) {
  const info = daily != null ? { title: 'The Daily Mess', note: 'One ticket. Get that car out in as few moves as you can, and touch nothing.', cars: [], deck: 'one', lull: 0 } : NIGHTS[i], kind = info.deck || 'one';
  const deck = makeDeck(kind, { wide: assist.wide }), guests = daily != null ? [] : castNight(i, seed, assist);
  for (const b of paint[kind] || []) deck.bays.push({ ...b, own: true, n: deck.bays.length + 1 });
  const S = { i, info, deck, guests, assist, kit, daily, cars: [], phase: 'arrivals', t: 0, pt: 0, tips: 0, extra: 0, contacts: 0, streak: 0, shaves: 0, neat: 0, moves: 0, dark: false, events: [], near: { d: 9 }, prompt: null, results: [], fines: 0, film: [],
    used: { dolly: false, whistle: false, paint: 0 }, hold: 0, bet: daily == null ? { ...betFor(i), lost: false } : null, table: deck.table ? { ...deck.table, a: 0, w: 0, want: 0 } : null, bike: kit.bike ? { x: deck.steps.x - 4.5, z: deck.steps.z + 0.5, a: 0, down: false } : null,
    me: { x: deck.steps.x - 2, z: deck.steps.z + 0.6, a: Math.PI / 2, mode: 'foot', car: null, busy: null, speed: 0, bike: false } };
  const me = S.me, ev = (type, d = {}) => S.events.push({ type, ...d });
  const live = () => S.cars.filter((c) => c.state !== 'gone' && c.state !== 'leaving');
  const low = (c) => c && c.spec.H > 2.6 ? deck.pipes : [];
  const blocks = (c) => [...deck.solids, ...low(c), ...live().filter((o) => o !== c)];
  const patience = () => assist.patient ? 0 : assist.wait ?? 1;
  S.queue = () => S.cars.filter((c) => c.state === 'queue');
  S.waitingOut = () => S.cars.filter((c) => c.called && !c.returned);
  S.blocks = blocks;
  const pay = (n, text, at) => { S.tips += n; S.extra += n; ev('bonus', { n, text, x: at.x, z: at.z }); };

  function spawn(g) {
    const last = S.queue().at(-1), x = Math.max(74, last ? last.x + last.spec.hl + CARS[g.kind].hl + 1.2 : 0);
    const c = makeCar(g.kind, x, deck.pickup.z, Math.PI, { guest: g, tag: g.id, mark: null, state: 'queue', wait: 0, called: false, color: g.color, cargo: g.cargo || (CARS[g.kind].chickens ? 'hens' : null), slide: 0, fuss: 0 });
    if (g.reg && dents[g.reg]) { c.scuffs = dents[g.reg].map((s) => ({ ...s, old: true })); if (c.scuffs.length) c.oldDent = true; }
    S.cars.push(c); g.car = c;
  }
  const inBand = (o, c) => Math.abs(o.z - c.z) < c.spec.hw + 0.2 + Math.abs(Math.sin(o.a)) * o.hl + Math.abs(Math.cos(o.a)) * o.hw;
  function runQueue(dt) {
    let ahead = null; const wait = S.hold > 0 ? 0 : dt * patience();
    for (const c of S.queue()) {
      let goal = NOSE + c.spec.hl; if (ahead) goal = Math.max(goal, ahead.x + ahead.spec.hl + c.spec.hl + 1.2);
      const nose = c.x - c.spec.hl;
      for (const o of [...live().filter((o) => o.state !== 'queue').map(boxOf), ...(me.mode === 'foot' ? [{ x: me.x, z: me.z, a: 0, hl: 0.4, hw: 0.4 }] : [])]) {
        if (o.x < c.x && inBand(o, c)) { const edge = o.x + Math.abs(Math.cos(o.a)) * o.hl + Math.abs(Math.sin(o.a)) * o.hw; if (edge < nose + 0.3) goal = Math.max(goal, edge + 0.9 + c.spec.hl); }
      }
      const d = c.x - goal, want = d > 0.02 ? Math.min(6, Math.sqrt(2 * 2.5 * d)) : 0;
      c.v += clamp(want - c.v, -5 * dt, 2.5 * dt); if (d <= 0.02) c.v = 0; c.braking = want < c.v + 0.1; c.x -= Math.min(c.v * dt, Math.max(0, d));
      const first = !ahead; c.ready = first && d < 0.3; c.wait += wait; ahead = c;
      if (c.ready && !c.greeted) { c.greeted = true; ev('greet', { car: c }); }
      if (first && c.wait > 40 && S.hold <= 0) { c.honk = (c.honk ?? 0) - dt; if (c.honk <= 0) { c.honk = 14; ev('honk', { car: c }); } }
    }
  }

  // Money
  const curve = (t, a, b) => 1 - 0.7 * clamp((t - a) / (b - a), 0, 1);
  S.multi = () => 1 + Math.min(4, S.streak) * 0.15;
  function settle(c) {
    if (S.daily != null) { S.results.push({ name: 'The ticket', tip: 0, bill: 0, dent: c.dent }); return; }
    const g = c.guest, inT = curve(c.wait, 40, 260), outT = curve(c.outWait, 55, 210), d = c.dent, quick = c.outWait < 60; let tip = g.pay * (inT * 0.4 + outT * 0.6), line = '', bill = 0; const notes = [];
    if (d > 0) tip *= Math.max(0, 1 - 0.15 - d * 0.9);
    if (c.cargo === 'cake') { if (c.slide >= 1) { tip *= 0.5; notes.push('the cake is on the dashboard'); } else { tip += 4; notes.push('the cake survived'); } }
    if (c.cargo === 'hens') { if (c.fuss >= 1) { tip *= Math.max(0.3, 1 - c.fuss * 0.2); notes.push(`${c.fuss} hen ${c.fuss > 1 ? 'riots' : 'riot'}`); } else { tip += 5; notes.push('calm hens'); } }
    if (c.cargo === 'dog') { if ((c.barks || 0) > 2) { tip *= 0.8; notes.push('the dog sulked'); } else { tip += 3; notes.push('a happy dog'); } }
    if (g.kind === 'whisper') { if ((c.charge || 0) > 0.6) { tip += 6; notes.push('fully charged'); } else { tip *= 0.6; notes.push('still flat'); } }
    if (d > 0.75) { bill = Math.round(6 + d * 8); tip = 0; }
    S.streak = quick && !d ? S.streak + 1 : 0; S.best = Math.max(S.best || 0, S.streak); tip = Math.round(tip * S.multi()); S.tips += tip - bill;
    if (bill) line = 'What have you DONE to it?'; else if (d > 0) line = 'Was that scratch there before?'; else if (c.cargo === 'cake' && c.slide >= 1) line = 'That was a wedding cake.'; else if (c.cargo === 'hens' && c.fuss >= 1) line = 'They are not speaking to me.'; else if (quick && inT > 0.95) line = 'The finest valet service I have ever had.'; else if (quick) line = 'That was quick!'; else if (outT < 0.6) line = 'We had begun to think of taking a bus.'; else line = 'Thank you. Goodnight.';
    if (c.outWait > 120) betLost('wait');
    S.results.push({ name: g.name, kind: c.spec.name, tag: c.tag, tip, bill, dent: d, inWait: c.wait, outWait: c.outWait, line, notes });
    if (g.reg) (S.regularScuffs ??= {})[g.reg] = c.scuffs.map((s) => ({ f: s.f, r: s.r, sev: s.sev }));
    ev('paid', { car: c, tip, bill, line, streak: S.streak });
  }
  const betLost = (id) => { if (S.bet && S.bet.id === id && !S.bet.lost && !S.bet.won) { S.bet.lost = true; ev('bet', { won: false }); } };
  S.betCount = () => { const b = S.bet; return !b ? '' : b.id === 'neat' ? `${S.neat} of ${b.n}` : b.id === 'shave' ? `${S.shaves} of 3` : b.id === 'quick' ? `${S.best || 0} of 4` : ''; };
  function betCheck(end) { const b = S.bet; if (!b || b.won || b.lost) return; const ok = { neat: S.neat >= b.n, shave: S.shaves >= 3, quick: (S.best || 0) >= 4, clean: S.phase !== 'arrivals', doors: end, wait: end }[b.id]; if (ok) { b.won = true; S.tips += b.pay; ev('bet', { won: true }); } else if (end) betLost(b.id); }

  // Getting in and out
  function startIn(c, o) { if (me.bike) parkBike(); me.busy = { act: 'in', car: c, how: o.how, side: o.side, dur: o.t, t: 0, from: [me.x, me.z] }; me.mode = 'busy'; if (o.how === 'window' || o.how === 'hatch') betLost('doors'); ev('open', { car: c, how: o.how }); }
  function finishIn(c) {
    me.mode = 'in'; me.car = c; if (c.loose) { ev('note', { text: 'Caught it.' }); c.loose = false; } else c.v = 0; c.driven = (c.driven || 0) + 1; S.moves++; c.shaved = false; c.settled = false;
    if (c.state === 'queue') { c.state = 'valet'; c.ready = false; ev('inside', { car: c }); }
    ev('shut', { car: c });
  }
  function getOut() {
    const c = me.car, w = bestWay(c, blocks(c));
    if (!w.how) { ev('tap', { car: c, at: w.w.L.hit }); ev('note', { text: 'Every door is blocked. Nobody is getting out of this one.' }); return; }
    if (w.how !== 'door') { ev('tap', { car: c, at: w.w.L.hit, open: w.w.L.open }); ev('note', { text: { across: "The driver's door taps and stops. You climb across to the passenger side.", hatch: 'Both doors are blocked. You crawl over the seats and out through the back.', window: 'No door will open. You wriggle out of the window.' }[w.how] }); }
    else ev('open', { car: c, how: 'door' });
    if (w.how === 'window' || w.how === 'hatch') betLost('doors');
    if (assist.autoHand) c.hb = true; c.v = 0; c.tapOpen = w.w.L.open; me.busy = { act: 'out', car: c, how: w.how, side: w.side, dur: w.t, t: 0, at: w.at }; me.mode = 'busy';
  }
  function deliver(c) { c.returned = true; me.busy = { act: 'hand', car: c, how: 'door', side: 'L', dur: 0.8, t: 0, at: toWorld(boxOf(c), c.spec.seat, -c.spec.hw - 0.5) }; me.mode = 'busy'; ev('open', { car: c, how: 'door' }); }
  function busy(dt) {
    const b = me.busy, c = b.car; b.t += dt; if (b.act === 'hop') { if (b.t >= b.dur) { me.busy = null; me.mode = 'foot'; [me.x, me.z] = b.at; unstick(); } return; }
    const u = clamp(b.t / b.dur, 0, 1), swing = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.6;
    if (b.how !== 'window') c.doors[b.side] = swing || 0; if (b.how !== 'door' && b.act === 'out' && b.t < 0.7) c.doors.L = Math.min(c.tapOpen ?? 0.2, 0.3) * Math.sin(b.t / 0.7 * Math.PI);
    if (u < 1) return;
    c.doors.L = c.doors.R = c.doors.B = 0; me.busy = null;
    if (b.act === 'in') return finishIn(c);
    me.car = null; me.mode = 'foot'; [me.x, me.z] = b.at; me.a = c.a + (b.side === 'R' ? 1 : -1) * Math.PI / 2; ev('shut', { car: c }); unstick();
    if (b.act === 'hand') { c.state = 'leaving'; settle(c); }
    else if (deck.inGarage(c.x)) {
      if (!c.parked) ev('parked', { car: c }); c.parked = true; const spot = neatIn(c, deck.bays); c.bay = spot && spot.n;
      if (spot && !c.neat && S.daily == null) { c.neat = true; S.neat++; pay(1, spot.along ? 'Perfect parallel' : 'Neat', c); }
    } else c.parked = false;
    if (!c.hb && Math.abs(slopeAt(c.x) * Math.cos(c.a)) > 0.02 && b.act !== 'hand') c.loose = true;
  }

  // On foot
  function unstick() {
    for (let k = 0; k < 4; k++) for (const o of [...deck.solids, ...live().map(boxOf)]) {
      if (Math.abs(o.x - me.x) + Math.abs(o.z - me.z) > (o.hl + o.hw + R) * 1.5) continue;
      const [f, r] = toLocal(o, me.x, me.z), cf = clamp(f, -o.hl, o.hl), cr = clamp(r, -o.hw, o.hw), d = Math.hypot(f - cf, r - cr);
      if (d >= R) continue;
      let nf, nr; if (d > 1e-6) { nf = cf + (f - cf) / d * R; nr = cr + (r - cr) / d * R; } else if (o.hl - Math.abs(f) < o.hw - Math.abs(r)) { nf = Math.sign(f || 1) * (o.hl + R); nr = r; } else { nf = f; nr = Math.sign(r || 1) * (o.hw + R); }
      [me.x, me.z] = toWorld(o, nf, nr);
    }
    me.x = clamp(me.x, deck.west + R, deck.east);
  }
  function walk(inp, dt) {
    const top = me.bike ? 9 : 5.4, m = Math.hypot(inp.mx || 0, inp.mz || 0), k = m > 1 ? 1 / m : 1; me.speed += (Math.min(1, m) * top - me.speed) * Math.min(1, dt * (me.bike ? 3 : 12));
    const x0 = me.x, z0 = me.z; if (m > 0.05 || me.bike) { const turn = angleDiff(Math.atan2(inp.mz || Math.sin(me.a), inp.mx || Math.cos(me.a)), me.a); if (m > 0.05) me.a += turn * Math.min(1, dt * (me.bike ? 6 : 14)); const go = me.bike ? me.speed * Math.max(0.25, Math.cos(turn)) : 0; me.x += (me.bike ? Math.cos(me.a) * go : inp.mx * k * top) * dt; me.z += (me.bike ? Math.sin(me.a) * go : inp.mz * k * top) * dt; }
    unstick(); if (me.bike) { S.bike.x = me.x; S.bike.z = me.z; S.bike.a = me.a; if (Math.hypot(me.x - x0, me.z - z0) < me.speed * dt * 0.3) me.speed *= 0.8; return; }
    // Walk hard into a low car for a moment and you slide over the top of it.
    const got = ((me.x - x0) * inp.mx + (me.z - z0) * inp.mz) / (m || 1); S.shove = m > 0.6 && got < top * dt * 0.3 ? (S.shove || 0) + dt : 0;
    if (S.shove > (S.prompt?.way ? 1.6 : 0.6)) { S.shove = 0; hop(inp.mx / m, inp.mz / m); }
  }
  function hop(ux, uz) {
    const all = live(); let over = null;
    for (let d = 0.25; d < 4; d += 0.12) {
      const x = me.x + ux * d, z = me.z + uz * d; if (deck.solids.some((o) => pointGap(x, z, o) < R)) return;
      const on = all.find((c) => pointGap(x, z, boxOf(c)) < R); if (on) { if (on.spec.H > 1.7 || Math.abs(on.v) > 0.1) return; over = on; } else if (over) { me.busy = { act: 'hop', car: over, how: 'hop', side: 'L', dur: 0.8 + d * 0.25, t: 0, from: [me.x, me.z], at: [x, z] }; me.mode = 'busy'; ev('hop', { car: over }); return; } else if (d > 1) return;
    }
  }
  function parkBike() { me.bike = false; me.speed = 0; S.bike.a = me.a; ev('bike', { on: false }); }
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
    S.prompt = null;
    if (me.mode === 'foot') {
      const q = target(), nearBike = S.bike && !me.bike && Math.hypot(me.x - S.bike.x, me.z - S.bike.z) < 1.1;
      if (q) { const { c, e } = q;
        if (e.best) S.prompt = { car: c, text: c.state === 'queue' ? 'Take the keys' : HOW[e.best.how], way: e.best };
        else if (!nearBike && !me.bike) S.prompt = { car: c, blocked: true, text: !e.any ? 'No way into this one yet' : { L: "Go round to the driver's side", R: "Driver's door blocked. Try the passenger side", B: 'Both doors blocked. Try the back' }[e.any.side], any: e.any, open: e.w.L.open }; }
      if (!S.prompt && me.bike) S.prompt = { bike: true, text: 'Get off the bicycle' }; else if (!S.prompt && nearBike) S.prompt = { bike: true, text: 'Take the bicycle' };
    } else if (me.mode === 'in' && Math.abs(me.car.v) < 0.35) {
      const c = me.car; if (S.lookFor !== c || c.x !== S.lx || c.z !== S.lz) { S.lookFor = c; S.lx = c.x; S.lz = c.z; S.lookWay = bestWay(c, blocks(c)); }
      const w = S.lookWay, roll = !c.hb && !assist.autoHand && Math.abs(slopeAt(c.x) * Math.cos(c.a)) > 0.02; S.prompt = { car: c, out: true, roll, text: ({ door: 'Get out', across: "Get out (driver's door blocked, passenger side)", hatch: 'Get out (through the back)', window: 'Get out (through the window)' }[w.how] || 'No door will open here') + (roll && w.how ? ', handbrake off!' : ''), blocked: !w.how };
    } else if (me.mode === 'dolly') S.prompt = { car: me.car, text: 'Set it down' };
  }
  S.use = () => {
    if (me.mode === 'dolly') { me.mode = 'foot'; me.car = null; unstick(); ev('shut', {}); return; }
    if (me.mode === 'in') { if (Math.abs(me.car.v) < 0.35) getOut(); return; }
    if (me.mode !== 'foot') return; look(); const p = S.prompt; if (!p) return;
    if (p.bike) { if (me.bike) parkBike(); else { me.bike = true; me.x = S.bike.x; me.z = S.bike.z; me.a = S.bike.a; S.bike.down = false; ev('bike', { on: true }); } return; }
    if (p.way) startIn(p.car, p.way); else { ev('tap', { car: p.car, open: p.open }); ev('note', { text: p.text + '.' }); }
  };
  S.mark = (k) => { const c = me.car || (S.prompt && S.prompt.car) || S.lastCar; if (!c || !c.driven) return null; c.mark = c.mark === MARKS[k] ? null : MARKS[k]; ev('mark', { car: c }); return c; };
  S.skipLull = () => { if (S.phase === 'lull') S.pt = 1e9; };
  // Things bought between shifts, each used once a night.
  S.canDolly = () => kit.dolly && !S.used.dolly && me.mode === 'foot' && !me.bike && S.prompt?.car && S.prompt.car.state === 'valet';
  S.dolly = () => { if (!S.canDolly()) return false; S.used.dolly = true; me.car = S.prompt.car; me.mode = 'dolly'; me.car.v = 0; me.car.loose = false; me.car.hb = true; ev('note', { text: 'The dollies are under it. Slide it sideways, then set it down.' }); ev('open', {}); return true; };
  S.canWhistle = () => kit.whistle && !S.used.whistle && S.phase === 'arrivals' && S.queue().length > 0;
  S.whistle = () => { if (!S.canWhistle()) return false; S.used.whistle = true; S.hold = 45; ev('whistle'); return true; };
  S.canPaint = () => (kit.paint || 0) > S.used.paint && me.mode === 'in' && Math.abs(me.car.v) < 0.1 && deck.inGarage(me.car.x + me.car.spec.hl) && !S.table && !deck.bays.some((b) => overlap({ ...boxOf(me.car) }, { ...b, hl: b.hl - 0.4, hw: b.hw - 0.3 }));
  S.paint = () => { if (!S.canPaint()) return false; const c = me.car, b = { x: c.x, z: c.z, a: c.a, hl: c.spec.hl + 0.35, hw: c.spec.hw + 0.38, own: true, n: deck.bays.length + 1 }; S.used.paint++; deck.bays.push(b); ev('painted', { bay: b, deck: kind }); return true; };
  S.quit = () => { for (const c of S.waitingOut()) { c.returned = true; S.results.push({ name: c.guest?.name, kind: c.spec.name, tag: c.tag, tip: 0, bill: 0, dent: c.dent, line: 'Went home in a taxi.', notes: [] }); } close(); };
  function close() { S.phase = 'closed'; betCheck(true); S.pin = S.daily == null && S.contacts === 0 && S.results.length === guests.filter((g) => g.call != null).length && !S.results.some((r) => r.line?.includes('taxi')); ev('closed'); }

  // Contact, cargo and driving
  function contact(c, h, quiet) {
    if (h.o.h === 2.55 && !h.other) h.o.kind = 'pipe';
    if (S.cool > 0 && h.speed < 0.6) return; S.cool = 0.3;
    const sev = assist.soft || h.speed < (assist.careful ? 0.75 : 0.2) ? 0 : clamp((h.speed - 0.12) * 0.22, 0.04, 1);
    S.contacts++; betLost('clean'); if (sev) { addScuff(c, h.x, h.z, sev); if (h.other) addScuff(h.other, h.x, h.z, sev * 0.8); }
    ev(sev ? 'crunch' : 'touch', { car: c, other: h.other, sev, x: h.x, z: h.z, kind: h.o.kind });
  }
  function cargo(c, dv, dt) {
    const lat = c.v * c.v / c.spec.wb * Math.tan(c.steer), push = Math.abs(lat) * 1.15 + Math.max(0, Math.abs(dv / dt) - 4.5) * 0.5;
    if (c.cargo === 'cake' && c.slide < 1) { c.lean = (c.lean || 0) + (lat * 0.25 - (c.lean || 0)) * dt * 4; if (push > 1.5) { c.slide += (push - 1.5) * dt * 0.28 * (assist.calm || 1); if (c.slide >= 1) ev('cake', { car: c }); else if (c.slide > 0.6 && !c.warned) { c.warned = true; ev('note', { text: 'The cake is near the edge of the seat.' }); } } }
    if (c.cargo === 'hens') { c.panic = Math.max(0, (c.panic || 0) + ((push > 1.6 ? (push - 1.6) * 0.5 * (assist.calm || 1) : 0) - 0.12) * dt); if (c.panic > 0.5 && !c.cluck) { c.cluck = 1.2; ev('cluck', { car: c }); } c.cluck = Math.max(0, (c.cluck || 0) - dt); if (c.panic >= 1) { c.panic = 0; c.fuss++; ev('hens', { car: c }); } }
  }
  // On the kinder settings the car looks where it is going, along the curve it is on, and slows to a crawl before a bump.
  function bumpAhead(c) {
    const dir = Math.sign(c.v), far = c.v * c.v / 14 + 0.12, ax = c.spec.ax, n = Math.ceil(far / 0.3), o = blocks(c).map((o) => o.spec ? boxOf(o) : o).filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < Math.hypot(o.hl, o.hw) + c.spec.hl + far + 0.6);
    for (let k = 1; k <= n; k++) { const d = dir * far * k / n, a = c.a + d * Math.tan(c.steer) / c.spec.wb, m = (c.a + a) / 2, x = c.x - Math.cos(c.a) * ax + Math.cos(m) * d + Math.cos(a) * ax, z = c.z - Math.sin(c.a) * ax + Math.sin(m) * d + Math.sin(a) * ax, b = { ...boxOf(c), x, z, a }; if (o.some((q) => overlap(b, q))) return true; }
    return false;
  }
  // A place to put it: the nearest empty bay that is long enough, or the front steps when its owner is waiting.
  S.aim = null; let aimT = 0;
  function aim(dt) {
    if ((aimT -= dt) > 0) return; aimT = 0.25; const c = me.car; if (!assist.show || me.mode !== 'in' || S.daily != null) { S.aim = null; return; }
    if (c.called) { S.aim = { ...deck.drop, a: 0, out: true }; return; }
    const others = live().filter((o) => o !== c).map(boxOf), ev1 = c.kind === 'whisper', cost = (b) => Math.hypot(b.x - c.x, b.z - c.z) + (!!b.charge === ev1 ? 0 : 30) + (S.aim === b ? -4 : 0);
    S.aim = deck.bays.filter((b) => b.hl + 0.25 > c.spec.hl && b.hw > c.spec.hw && !others.some((o) => overlap({ ...b, hl: b.hl - 0.3, hw: b.hw - 0.2 }, o))).sort((a, b) => cost(a) - cost(b))[0] || null;
  }
  function drive(inp, dt) {
    const c = me.car, sl = slopeAt(c.x) * Math.cos(c.a), v0 = c.v;
    if (inp.go) c.hb = false; else if (inp.hand && Math.abs(c.v) < 0.4 && !c.hb) { c.hb = true; ev('ratchet', { car: c }); }
    if (assist.careful && Math.abs(c.v) > 0.5 && bumpAhead(c)) { c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v) - 0.5, 9 * dt); c.braking = true; }
    const all = live(), hit = driveCar(c, inp, dt, [...deck.solids, ...low(c)], all, { turn: assist.turn }); if (hit) contact(c, hit);
    if (!inp.hand && !c.hb && Math.abs(sl) > 0.02 && !c.pause) {
      const was = c.v, go = Math.sign(inp.go || 0); c.v = clamp(c.v - sl * 9.8 * (go ? 0.45 * Math.min(1, Math.abs(inp.go)) : 0.9) * dt, -6, 6);
      if (go && was * go >= 0 && c.v * go < 0) c.v = 0; // the brakes hold you while the engine takes up the load
    } else if (c.hb && !inp.go) c.v *= Math.max(0, 1 - dt * 12);
    if (c.cargo) cargo(c, c.v - v0, dt);
    if (c.thump) { c.thump = false; ev('thump', { car: c }); }
    if (c.spec.low) { // the chin
      c.chin = Math.max(0, (c.chin || 0) - dt); const ang = Math.abs(Math.sin(c.a));
      for (const e of [1, -1]) { const x = c.x + Math.cos(c.a) * c.spec.hl * e; if (!c.chin && Math.abs(c.v) > 0.3 && ang < 0.17 && Math.abs(c.z) < 3 && (x > RAMP.x0 + 0.2 && x < RAMP.x0 + 1 || x > RAMP.x1 - 1 && x < RAMP.x1 - 0.2)) { c.chin = 5; if (!assist.soft) addScuff(c, x, c.z, 0.12); S.contacts++; betLost('clean'); ev('crunch', { car: c, sev: 0.12, x, z: c.z, kind: 'chin' }); ev('note', { text: 'The chin scrapes. Take the ends of the ramp at an angle.' }); } }
    }
    c.x = Math.min(c.x, deck.east); S.lastCar = c; if (S.bike && !me.bike && !S.bike.down && Math.abs(c.v) > 0.2 && pointGap(S.bike.x, S.bike.z, boxOf(c)) < 0.3) { S.bike.down = true; ev('bikehit', { x: S.bike.x, z: S.bike.z }); }
    // A close shave: within a hand's width, moving, and out again without touching.
    const n = S.near.d; if (hit) { c.brush = null; } else if (n < 0.13 && Math.abs(c.v) > 0.45) c.brush = { d: Math.min(n, c.brush?.d ?? 9), t: S.t, x: S.near.x, z: S.near.z }; else if (c.brush && n > 0.3) { if (!c.shaved && S.daily == null) { c.shaved = true; S.shaves++; pay(1, `Close shave, ${Math.max(1, Math.round(c.brush.d * 39.4))} in`, c.brush); } c.brush = null; }
    if (c.called && !c.returned && Math.abs(c.v) < 0.3 && Math.abs(c.x - deck.drop.x) < deck.drop.hl && Math.abs(c.z - deck.drop.z) < deck.drop.hw) deliver(c);
  }
  // Cars left without a handbrake go for a walk.
  function roll(c, dt) {
    const sl = slopeAt(c.x) * Math.cos(c.a); if (c.settled > 0) { c.settled -= dt; return; }
    if (Math.abs(sl) < 0.015 && Math.abs(c.v) < 0.05) { c.v = 0; c.loose = false; ev('settled', { car: c, bay: neatIn(c, deck.bays) }); return; }
    if (!c.v) { ev('rolling', { car: c }); c.v = -Math.sign(sl) * 0.02; } c.v = clamp(c.v - sl * 4 * dt, -1.7, 1.7);
    const h = driveCar(c, { steer: 0, coast: 1 }, dt, [...deck.solids, ...low(c)], live(), { coast: 0.12 }); if (h) { contact(c, h); c.v = 0; c.settled = 1.5; }
  }
  function slideCar(inp, dt) {
    const c = me.car, ux = -Math.sin(c.a), uz = Math.cos(c.a), k = clamp((inp.mx || 0) * ux + (inp.mz || 0) * uz, -1, 1) * HANDS * dt, x = c.x, z = c.z; c.x += ux * k; c.z += uz * k;
    if (blocks(c).some((o) => overlap(boxOf(c), o.spec ? boxOf(o) : o))) { c.x = x; c.z = z; } else if (k) c.pushed = S.t;
    [me.x, me.z] = toWorld(boxOf(c), 0, (S.dside ??= Math.sign(toLocal(boxOf(c), me.x, me.z)[1]) || 1) * (c.spec.hw + 0.3));
  }
  function turnTable(inp, dt) {
    const T = S.table; if (!T) return; const want = clamp(inp.spin || 0, -1, 1) * 0.3; T.w += clamp(want - T.w, -0.35 * dt, 0.35 * dt); if (Math.abs(T.w) < 1e-4) { if (T.on) { T.on = false; ev('tablestop'); } T.w = 0; return; } if (!T.on) { T.on = true; ev('table'); }
    const da = T.w * dt, on = live().filter((c) => c.state === 'valet' && Math.hypot(c.x - T.x, c.z - T.z) < T.r), c0 = Math.cos(da), s0 = Math.sin(da), spin = (o) => { const x = o.x - T.x, z = o.z - T.z; o.x = T.x + x * c0 - z * s0; o.z = T.z + x * s0 + z * c0; o.a += da; };
    const old = on.map((c) => [c.x, c.z, c.a]); on.forEach(spin); const rest = [...deck.solids, ...live().filter((c) => !on.includes(c))]; let jam = null;
    for (const c of on) for (const o of rest) { const b = o.spec ? boxOf(o) : o, q = overlap(boxOf(c), b); if (q) { const was = overlap({ ...boxOf(c), x: old[on.indexOf(c)][0], z: old[on.indexOf(c)][1], a: old[on.indexOf(c)][2] }, b); if (!was || q.depth > was.depth + 1e-6) jam = { c, o, b }; } }
    if (jam) { on.forEach((c, k) => { [c.x, c.z, c.a] = old[k]; }); const g = boxGap(boxOf(jam.c), jam.b); contact(jam.c, { o: jam.b, other: jam.o.spec ? jam.o : null, speed: Math.min(0.5, Math.abs(T.w) * 3), x: g.x, z: g.z }); if (Math.abs(T.w) > 0.05) ev('note', { text: 'The floor groans and stops. Something is hanging over the edge.' }); T.w = 0; return; }
    T.a += da; if (me.mode === 'foot' && Math.hypot(me.x - T.x, me.z - T.z) < T.r) { spin(me); unstick(); } if (S.bike && !me.bike && Math.hypot(S.bike.x - T.x, S.bike.z - T.z) < T.r) spin(S.bike);
    for (const c of on) if (c.cargo === 'hens') { c.panic = (c.panic || 0) + Math.max(0, Math.abs(T.w) - 0.2) * dt * 1.6; if (c.panic >= 1) { c.panic = 0; c.fuss++; ev('hens', { car: c }); } }
  }
  function leave(c, dt) {
    const e = angleDiff(Math.atan2(4.9 - c.z, 7), c.a); c.v = Math.min(6, c.v + 2 * dt); c.steer += clamp(clamp(e * 1.4, -c.spec.steer, c.spec.steer) - c.steer, -2 * dt, 2 * dt);
    c.a += c.v / c.spec.wb * Math.tan(c.steer) * dt; c.x += Math.cos(c.a) * c.v * dt; c.z += Math.sin(c.a) * c.v * dt; if (c.x > 100) c.state = 'gone';
  }
  function keepers(dt) { // dogs get lonely, batteries fill
    for (const c of live()) if (c.state === 'valet' && c !== me.car) {
      if (c.cargo === 'dog') { const by = Math.hypot(c.x - me.x, c.z - me.z) < 3.2; if (by) { if (c.alone > 20) ev('dog', { car: c }); c.alone = 0; } else { c.alone = (c.alone || 0) + dt; if (c.alone > 75) { c.alone = 50; c.barks = (c.barks || 0) + 1; ev('doghonk', { car: c }); } } }
      if (c.kind === 'whisper' && (c.charge || 0) < 1) { if (c.plug == null || c.plugX !== c.x) { c.plugX = c.x; c.plug = deck.bays.some((b) => b.charge && Math.hypot(b.x - c.x, b.z - c.z) < 1.3); if (c.plug) ev('plug', { car: c }); } if (c.plug) { c.charge = Math.min(1, (c.charge || 0) + dt / 70); if (c.charge >= 1) ev('note', { text: `Number ${c.tag} is fully charged.` }); } }
    }
  }

  // The Daily Mess: the same jam for everybody, solvable by clearing from the ramp inwards.
  function buildMess() {
    const r = rng(daily * 7919 + 13), kinds = ['sedan', 'pip', 'minivan', 'marlowe', 'sedan', 'whisper', 'bandvan', 'vespertine'], cols = [0x3f6ea6, 0x9c3a3f, 0xf2b63d, 0x6f7f56, 0x7fc4b8, 0x7a5a86, 0xd98a94, 0xb9bfc4]; let tag = 1;
    const put = (kind, x, z, a) => { const c = makeCar(kind, x, z, a, { guest: { name: 'Somebody', id: tag, kind, inside: 'Not a clue whose this is.', says: '' }, tag, mark: null, state: 'valet', wait: 0, parked: true, driven: 1, hb: true, color: cols[(tag * 3 + (r() * 3 | 0)) % cols.length], cargo: null, slide: 0, fuss: 0 }); if (blocks(c).some((o) => overlap({ ...boxOf(c), hl: c.spec.hl + 0.12, hw: c.spec.hw + 0.12 }, o.spec ? boxOf(o) : o))) return null; S.cars.push(c); tag++; return c; };
    const out = (k, b) => b.side * Math.max(0, CARS[k].hl - b.hl + 0.2), goal = deck.bays[(r() * 3 | 0) + (r() < 0.5 ? 0 : 6)], wk = ['sedan', 'marlowe', 'minivan', 'pip'][r() * 4 | 0], who = put(wk, goal.x, goal.z - out(wk, goal), goal.a + (r() < 0.4 ? Math.PI : 0));
    for (const b of deck.bays) if (b !== goal && r() < 0.8) { const k = kinds[r() * 5 | 0]; put(k, b.x + (r() - 0.5) * 0.3, b.z - out(k, b) - b.side * r() * 0.4, b.a + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.1); }
    for (let n = 0, k = 0; n < 60 && k < 4 + (daily % 2); n++) { const kind = kinds[r() * kinds.length | 0], L = CARS[kind].hl, x = deck.west + L + 0.5 + k * 3.6 + r() * 1.5; if (x > 7) break; if (put(kind, Math.min(x, 7), (r() < 0.5 ? -1 : 1) * (0.9 + r() * 1.3), (r() < 0.3 ? Math.PI : 0) + (r() - 0.5) * 0.5)) k++; }
    for (const c of S.cars) if (c !== who && !bestWay(c, blocks(c)).how) { c.state = 'gone'; }
    S.cars = S.cars.filter((c) => c.state !== 'gone'); who.called = true; who.outWait = 0; S.who = who; S.phase = 'departures'; me.x = 13; me.z = 0; me.a = Math.PI;
  }
  if (daily != null) buildMess();

  let next = 0, scan = 0, shot = 0;
  S.step = (dt, inp = {}) => {
    if (S.phase === 'closed') return; S.t += dt; S.pt += dt; S.cool = Math.max(0, (S.cool || 0) - dt); S.hold = Math.max(0, S.hold - dt); setFloor(deck);
    if (S.phase === 'arrivals') {
      while (next < guests.length && S.pt > guests[next].at) spawn(guests[next++]);
      const done = next === guests.length && !S.queue().length && me.mode === 'foot';
      if (done && S.cars.every((c) => c.parked && !(c.loose && c.v))) { S.phase = 'lull'; S.pt = 0; S.lullFor = info.lull * (assist.slow ? 2 : 1); betCheck(); ev('lull'); }
      else if (done && !S.nag && !S.cars.every((c) => c.parked)) { S.nag = true; ev('note', { text: 'Every car has to be down in the garage before dinner.' }); }
    } else if (S.phase === 'lull') {
      if (!S.phone && i >= 3 && S.pt > 18 && S.pt < 1e8) { S.phone = true; const g = guests.filter((g) => g.leave === 'late' && g.call > 40).at(-1); if (g) { g.call = 1; for (const o of guests) if (o !== g && o.call != null) o.call += 26; ev('phone', { car: g.car }); } }
      if (!assist.noClock && S.pt > S.lullFor || S.pt >= 1e9) {
        S.phase = 'departures'; S.pt = 0; ev('departures');
        const up = live().filter((c) => !deck.inGarage(c.x)).length; if (up) { S.fines += up * 5; S.tips -= up * 5; ev('note', { text: `Odile: "The drive is not a car park." $${up * 5} from the jar.` }); }
      }
    } else if (daily == null) {
      const slow = assist.slow ? 1.6 : 1, due = guests.filter((g) => g.call != null && !g.car.called).sort((a, b) => a.call - b.call), out = S.waitingOut();
      if (due.length && (assist.noClock ? !out.length : S.pt > due[0].call * slow || (!out.length && S.pt > 3 && S.idle > 3))) { const c = due[0].car; c.called = true; c.outWait = 0; ev('bell', { car: c }); }
      S.idle = out.length ? 0 : (S.idle || 0) + dt; for (const c of out) c.outWait += dt * patience();
      if (info.dark) { const d = S.pt > 45 && S.pt < 110; if (d !== S.dark) { S.dark = d; ev('power', { off: d }); } }
      if (!due.length && !S.waitingOut().length && me.mode !== 'busy' && !live().some((c) => c.called)) { if ((S.end = (S.end || 0) + dt) > 3) close(); }
    } else if (S.who.state !== 'valet' && (S.end = (S.end || 0) + dt) > 1.5) close();
    runQueue(dt); for (const c of S.cars) if (c.state === 'leaving') leave(c, dt); else if (c.loose && c !== me.car) roll(c, dt);
    keepers(dt); turnTable(me.mode === 'busy' ? {} : inp, dt);
    aim(dt); if (me.mode === 'busy') busy(dt); else if (me.mode === 'in') drive(inp, dt); else if (me.mode === 'dolly') slideCar(inp, dt); else walk(inp, dt);
    if (me.mode === 'in') { me.x = me.car.x; me.z = me.car.z; }
    if ((scan -= dt) <= 0) {
      scan = 1 / 30; look(); betCheck(); S.near = { d: 9 };
      if (me.mode === 'in') { const b = boxOf(me.car); for (const o of blocks(me.car)) { const q = o.spec ? boxOf(o) : o; if (Math.hypot(q.x - b.x, q.z - b.z) > b.hl + Math.hypot(q.hl, q.hw) + 2.5) continue; const g = boxGap(b, q); if (g.d < S.near.d) S.near = g; } }
    }
    // A film of the night, for the end.
    if ((shot -= dt) <= 0 && S.pt < 1e8) { shot = 0.3; S.film.push([S.table?.a || 0, me.x, me.z, ...S.cars.filter((c) => c.state !== 'gone' && c.x < 64).flatMap((c) => [c.tag, c.x, c.z, c.a])].map((v) => Math.round(v * 100) / 100)); }
  };
  S.clock = () => { const p = { arrivals: [19 * 60, clamp(S.pt / 420, 0, 1) * 120], lull: [21 * 60, clamp(S.pt / (S.lullFor || 1), 0, 1) * 30], departures: [21.5 * 60, clamp(S.pt / 480, 0, 1) * 150], closed: [24 * 60, 0] }[S.phase], m = p[0] + p[1] | 0; return `${(m / 60 | 0) % 12 || 12}:${String(m % 60).padStart(2, '0')}`; };
  return S;
}
