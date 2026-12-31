// Menus, controls and the running night.
import { createNight, MARKS } from './night.js';
import { NIGHTS, GARAGES, LEVELS, carsFor, betFor } from './people.js';
import { CARS, RAMP } from './sim.js';
import { createView, MARK_COLORS } from './scene.js';
import { audio, floorSound, startAudio, setSound, sleepAudio, drive as engineSound, music, sfx } from './audio.js';
const $ = (s) => document.querySelector(s), body = document.body, hex = (c) => '#' + c.toString(16).padStart(6, '0'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEY = 'boxed-in-1', save = { done: {}, jar: 0, pins: {}, dents: {}, opt: {}, own: {}, paint: {}, spent: 0, daily: {} }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }, opt = { glow: true, sound: true, music: true, level: 'normal', ...save.opt }; if (!LEVELS[opt.level]) opt.level = 'normal';
// The setting's own helps, plus any switched on by hand.
const helps = () => { const a = { ...LEVELS[opt.level] }; for (const k in opt) if (opt[k]) a[k] = opt[k]; return a; };
const OPTS = [['sound', 'Sound'], ['music', 'The band upstairs'], ['glow', 'Glow on whatever you are about to touch'], ['patient', 'Endless patience', 'Guests never mind waiting'], ['slow', 'Slower evenings', 'More time between guests and a longer lull'], ['noClock', 'No clock', 'The lull lasts until you ring the bell, and guests come down one at a time'], ['wide', 'Wider bays'], ['soft', 'Soft collisions', 'Cars nudge and never dent'], ['autoHand', 'Handbrake sets itself'], ['guides', 'Guide lines for the wheels'], ['overhead', 'Allow the overhead camera'], ['all', 'Open every night', 'Skip ahead to any garage']];
const view = createView($('#view')); const lastMode = { m: 'foot' }; let S = null, idx = 0, mode = 'title', seed = 1, sayT = 0, noteT = 0, boardKey = '', acc = 0, hintT = 0;
export const game = { startDaily, intro, get S() { return S; }, get mode() { return mode; }, view, opt, start, save };
window.__game = game;

const deckOf = (i) => NIGHTS[i].deck || 'one', open = (i) => opt.all || i === 0 || save.done[i - 1] != null || save.done[i] != null, today = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 30)) / 864e5) + 1; };
const purse = () => save.jar - save.spent, SHELF = [['bike', 'A bicycle', 60, 'Back to the front steps in half the time. It also has to be parked.'], ['dolly', 'Wheel dollies', 90, 'Once a night, slide one parked car sideways by hand.'], ['whistle', "The doorman's whistle", 70, 'Once a night, the queue waits for 45 seconds and nobody minds.'], ['paint', 'A pot of yellow paint', 40, 'Park anywhere below, then paint a bay around the car. It stays, and it counts as neat. Not in the Carousel.']];
let tab = null;
function menu() {
  const keys = Object.keys(GARAGES); tab ??= deckOf(Math.max(0, NIGHTS.findLastIndex((n, i) => open(i) && !opt.all)));
  $('#tabs').replaceChildren(...keys.map((k) => { const b = document.createElement('button'); b.textContent = GARAGES[k][0]; b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; menu(); demo(); }; return b; })); $('#garage').textContent = GARAGES[tab][1];
  $('#nights').replaceChildren(...NIGHTS.flatMap((n, i) => { if (deckOf(i) !== tab) return []; const li = document.createElement('li'), b = document.createElement('button'), d = save.done[i]; b.innerHTML = `<b>${i + 1}</b><span>${n.title}</span><small>${d != null ? '$' + d + (save.pins[i] ? ' · pin' : '') : carsFor(i, LEVELS[opt.level].few).length + ' cars'}</small>`; b.disabled = !open(i); b.onclick = () => intro(i); li.append(b); return [li]; }));
  $('#levels').replaceChildren(...Object.entries(LEVELS).map(([k, l]) => { const b = document.createElement('button'); b.textContent = l.name; b.setAttribute('aria-pressed', k === opt.level); b.onclick = () => { opt.level = k; save.opt = { ...opt }; store(); menu(); }; return b; })); $('#level').textContent = LEVELS[opt.level].text;
  const q = save.daily[today()], p = Object.keys(save.pins).length; $('#b-daily span').textContent = q ? `Today: ${q.moves} ${q.moves === 1 ? 'move' : 'moves'}` : 'One jam, one ticket'; $('#b-booth span').textContent = `$${purse()} to spend${p ? `, ${p} ${p > 1 ? 'pins' : 'pin'}` : ''}`;
}
function demo() { S = createNight({ one: 2, ramps: 8, carousel: 13 }[tab], { seed: 4 }); S.pt = 120; for (let i = 0; i < 120 * 40; i++) S.step(1 / 120); S.events.length = 0; view.build(S); }
function home() { mode = 'title'; body.className = 'title' + (touch ? ' touch' : ''); $('#hud').hidden = true; closeAll(); menu(); demo(); floorSound(0); }
const closeAll = () => document.querySelectorAll('dialog[open]').forEach((d) => d.close());
function begin(o) { startAudio(); S = o; view.build(S); view.reset(); view.mode = 'chase'; view.walkYaw = S.daily != null ? Math.PI : 1.2; lastMode.m = 'foot'; boardKey = ''; mode = 'play'; acc = 0; body.className = touch ? 'touch' : ''; $('#hud').hidden = false; $('#say').hidden = $('#hint').hidden = true; $('#pops').replaceChildren(); closeAll(); keys.clear(); }
function start(i, s = Math.random() * 1e9 | 0) { idx = i; seed = s; tab = deckOf(i); begin(createNight(i, { seed, dents: save.dents, assist: helps(), kit: save.own, paint: save.paint })); note(`Odile: "${S.info.note}"`, 6); hintT = i === 0 ? 1e9 : 0; }
function startDaily() { idx = 'daily'; begin(createNight(0, { daily: today(), assist: { ...helps(), wide: false } })); hintT = 0; note(`One claim ticket: number ${S.who.tag}. Get it up to the front steps in as few moves as you can.`, 8); }
function intro(i) { startAudio(); idx = i; closeAll(); const n = NIGHTS[i], b = betFor(i); $('#d-intro .over').textContent = `Night ${i + 1}, ${GARAGES[deckOf(i)][0]}, ${carsFor(i, LEVELS[opt.level].few).length} cars, ${LEVELS[opt.level].name.toLowerCase()}`; $('#d-intro h2').textContent = n.title; $('#d-intro .odile').textContent = `Odile: "${n.note}"`; $('#wager').innerHTML = `<b>Tonight's bet, $${b.pay}:</b> ${b.text}.`; $('#d-intro').showModal(); }
function booth() {
  $('#purse').textContent = `$${purse()} to spend. Every night's best takings go in the jar.`;
  $('#shelf').replaceChildren(...SHELF.map(([k, name, cost, text]) => { const d = document.createElement('div'), own = save.own[k] || 0, left = k === 'paint' ? own - (save.paint.used || 0) : 0, max = k === 'paint' ? 6 : 1; d.className = 'item'; d.innerHTML = `<b>${name}${k === 'paint' && left ? ` (${left} unused)` : ''}</b><p>${text}</p>`; const b = document.createElement('button'); b.textContent = own >= max ? 'Yours' : `$${cost}`; b.disabled = own >= max || purse() < cost; b.onclick = () => { save.spent += cost; save.own[k] = own + 1; store(); sfx.coins(6); booth(); }; d.append(b); return d; }));
  if (!$('#d-booth').open) $('#d-booth').showModal();
}
const note = (text, t = 4) => { const n = $('#note'); n.textContent = text; n.hidden = false; noteT = t; };
const say = (who, text, t = 7) => { const n = $('#say'); n.children[0].textContent = who; n.children[1].textContent = text; n.hidden = false; sayT = t; };
function pause() { if (mode !== 'play') return; mode = 'paused'; $('#d-pause').showModal(); sleepAudio(true); }
function resume() { if (mode !== 'paused') return; $('#d-pause').close(); mode = 'play'; sleepAudio(false); }

const ODILE = { pin: 'Not a mark on any of them. I listened very carefully. Here. A pin, for the jacket.', good: 'I have driven the Col de Turini in snow, and I have seen worse parking than yours. This is a compliment.', fine: 'The cars came back. The guests went home. This is the whole job.', dents: 'I heard that from my office. My office is three floors up.', loss: 'The hotel has lost a little money tonight. The hotel is used to it.' };
function finish() {
  mode = 'end'; floorSound(0); $('#b-share').hidden = S.daily == null; const pop = () => setTimeout(() => { if (mode === 'end') { $('#d-end').showModal(); $('#d-end').scrollTop = 0; film(); } }, 900), row = (a, b, em, c) => { const tr = document.createElement('tr'); for (const [i, v] of [a, b, c].entries()) { const td = document.createElement('td'); td.textContent = v; if (i === 1 && em) { const e = document.createElement('em'); e.textContent = em; td.append(e); } tr.append(td); } return tr; };
  if (S.daily != null) {
    const n = S.moves, k = S.contacts, best = save.daily[S.daily], won = S.results.length && !S.results[0].line; if (won && (!best || n + k * 2 < best.moves + best.touches * 2)) { save.daily[S.daily] = { moves: n, touches: k, time: Math.round(S.t) }; store(); }
    $('#d-end h2').textContent = `The Daily Mess, number ${S.daily}`; $('#odile').textContent = won ? k ? 'Odile: "Out, but I heard it."' : 'Odile: "Not one touch. Show somebody."' : 'Odile: "Tomorrow is another mess."'; const m = `${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}`; $('#bill').replaceChildren(row('', 'Cars you got into', '', n), row('', 'Touches', '', k), row('', 'Time', '', m)); $('#total').textContent = ''; $('#d-end [data-a=next]').hidden = true; share = `Boxed In, Daily Mess ${S.daily}: ${n} ${n === 1 ? 'move' : 'moves'}, ${k} ${k === 1 ? 'touch' : 'touches'}, ${m}\n${location.origin}${location.pathname}`; return pop();
  }
  const n = S.results.length, d = S.results.filter((r) => r.dent > 0).length; Object.assign(save.dents, S.regularScuffs || {});
  // The jar holds each night's best, so replaying a night can only help.
  const t = Math.max(0, S.tips); save.done[idx] = Math.max(save.done[idx] ?? 0, t); save.jar = Object.values(save.done).reduce((a, b) => a + b, 0); if (S.pin) save.pins[idx] = 1; store();
  $('#d-end h2').textContent = `Midnight, night ${idx + 1}`; const stay = S.guests.filter((g) => g.leave === 'overnight').length; $('#odile').textContent = `Odile: "${ODILE[S.pin ? 'pin' : S.tips <= 0 ? 'loss' : d > n / 3 ? 'dents' : d ? 'fine' : 'good']}"${stay ? ` ${stay === 1 ? 'One guest is' : stay + ' guests are'} staying the night.` : ''}`;
  $('#bill').replaceChildren(...S.results.map((r) => row(r.tag, r.name, [r.line, ...(r.notes || [])].join(' ').replace(/([.?!]) (\w)/, (m, a, b) => `${a} ${b.toUpperCase()}`), r.bill ? `−$${r.bill}` : `$${r.tip}`)));
  if (S.extra) $('#bill').append(row('', `Neat parking and close shaves`, `${S.neat} neat, ${S.shaves} close`, `$${S.extra}`)); if (S.bet) $('#bill').append(row('', `Odile's bet: ${S.bet.text}`, S.bet.won ? 'You won it.' : 'She kept her money.', S.bet.won ? `$${S.bet.pay}` : '$0')); if (S.fines) $('#bill').append(row('', 'Cars left in the drive', '', `−$${S.fines}`));
  $('#total').textContent = `${S.tips < 0 ? '−' : ''}$${Math.abs(S.tips)} in the jar`; $('#d-end [data-a=next]').hidden = idx + 1 >= NIGHTS.length; if (S.pin) view.burst('gold', S.me.x, S.me.z, undefined, 60); pop(); sfx.coins(7);
}
let share = '', filmT = 0; $('#b-share').onclick = async () => { try { await navigator.clipboard.writeText(share); $('#b-share').textContent = 'Copied'; } catch { $('#b-share').textContent = share; } setTimeout(() => { $('#b-share').textContent = 'Copy my result'; }, 4000); };
// The whole night from above in about fourteen seconds: a little dance of cars.
function film() {
  const cv = $('#film'), c = cv.getContext('2d'), F = S.film, D = S.deck, x0 = D.west - 1.5, x1 = 52, k = Math.min(cv.width / (x1 - x0), cv.height / (D.D * 2 + 1.5)), run = ++filmT, t0 = performance.now(), by = new Map(S.cars.map((q) => [q.tag, q])), len = Math.max(5, Math.min(14, F.length / 40)), hexc = (n) => '#' + n.toString(16).padStart(6, '0');
  const draw = (now) => {
    if (run !== filmT || !$('#d-end').open) return; const u = (Math.max(0, now - t0) / 1000 % (len + 1.5)) / len, i = Math.min(F.length - 1, u * (F.length - 1)), a = F[i | 0], b = F[Math.min(F.length - 1, (i | 0) + 1)], m = i % 1; if (!a) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2b1a26'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, (cv.width - (x1 - x0) * k) / 2 - x0 * k, cv.height / 2); c.fillStyle = '#4a5468'; if (D.table) { c.beginPath(); c.arc(D.table.x, 0, D.ring, 0, 7); c.fill(); c.fillStyle = '#7d5736'; c.beginPath(); c.arc(D.table.x, 0, D.table.r, 0, 7); c.fill(); c.strokeStyle = '#d2a24a'; c.lineWidth = 0.15; c.beginPath(); c.moveTo(D.table.x, 0); c.lineTo(D.table.x + Math.cos(a[0]) * 6, Math.sin(a[0]) * 6); c.stroke(); } else c.fillRect(D.west, -D.D, RAMP.x0 - D.west, D.D * 2);
    if (D.slope) { c.fillStyle = '#2b1a26'; for (const z of [-D.D, D.sideW]) c.fillRect(D.slope[0], z, D.slope[1] - D.slope[0], D.D - D.sideW); } c.fillStyle = '#5a6272'; c.fillRect(RAMP.x0, -RAMP.w, RAMP.x1 - RAMP.x0, RAMP.w * 2); c.fillStyle = '#8b7f74'; c.fillRect(RAMP.x1, -8, 80, 16.5); c.strokeStyle = 'rgba(233,181,47,.75)'; c.lineWidth = 0.1; for (const q of D.bays) { c.save(); c.translate(q.x, q.z); c.rotate(q.a); c.strokeRect(-q.hl, -q.hw, q.hl * 2, q.hw * 2); c.restore(); }
    const nx = new Map(); for (let j = 3; j < b.length; j += 4) nx.set(b[j], j); for (let j = 3; j < a.length; j += 4) { const q = by.get(a[j]); if (!q) continue; const e = nx.get(a[j]), L = (n) => e == null ? a[j + n] : a[j + n] + (b[e + n] - a[j + n]) * m, s = q.spec; c.save(); c.translate(L(1), L(2)); c.rotate(e == null || Math.abs(b[e + 3] - a[j + 3]) > 1 ? a[j + 3] : L(3)); c.fillStyle = hexc(q.color); c.beginPath(); c.roundRect(-s.hl, -s.hw, s.L, s.W, 0.4); c.fill(); c.fillStyle = 'rgba(20,24,34,.6)'; c.fillRect(-s.hl * 0.45, -s.hw * 0.8, s.L * 0.42, s.W * 0.8); c.restore(); }
    c.fillStyle = '#ffd873'; c.beginPath(); c.arc(a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m, 0.35, 0, 7); c.fill(); requestAnimationFrame(draw);
  }; requestAnimationFrame(draw);
}
const pop = (text, x, z, bad) => { const p = view.project(x, 0, z); if (!p.ahead) { p.x = innerWidth / 2; p.y = innerHeight * 0.4; } const d = document.createElement('div'); d.innerHTML = text; if (bad) d.className = 'bad'; d.style.left = clamp(p.x, 90, innerWidth - 90) + 'px'; d.style.top = clamp(p.y - 60, 110, innerHeight * 0.6) + 'px'; $('#pops').append(d); setTimeout(() => d.remove(), 1700); };
function events() {
  for (const e of S.events.splice(0)) {
    const g = e.car?.guest;
    if (e.type === 'bonus') { pop(`${e.text} <small>+$${e.n}</small>`, e.x, e.z); sfx.bonus(S.shaves + S.neat); view.burst('gold', e.x, e.z, undefined, 10); }
    else if (e.type === 'bet') { if (e.won) { sfx.bonus(5); note(`You won Odile's bet. $${S.bet.pay}.`, 4); view.burst('gold', S.me.x, S.me.z, undefined, 40); } }
    else if (e.type === 'cake') { sfx.splat(); pop('The cake!', e.car.x, e.car.z, true); view.burst('cake', e.car.x, e.car.z, undefined, 30); } else if (e.type === 'cluck') sfx.cluck(); else if (e.type === 'hens') { sfx.cluck(true); pop('Hen riot!', e.car.x, e.car.z, true); view.burst('feather', e.car.x, e.car.z, undefined, 40); }
    else if (e.type === 'rolling') { sfx.creak(); pop('It’s rolling!', e.car.x, e.car.z, true); if (!save.rolled) { save.rolled = 1; note('You forgot the handbrake. Run alongside and jump in, or let it find its own way.', 6); } } else if (e.type === 'settled') { if (e.bay) { pop('Parked itself. Perfectly.', e.car.x, e.car.z); sfx.bonus(4); view.burst('gold', e.car.x, e.car.z, undefined, 30); } }
    else if (e.type === 'ratchet') sfx.ratchet(); else if (e.type === 'plug') sfx.ding(); else if (e.type === 'doghonk') { sfx.honk(1.15); say(`Number ${e.car.tag}`, 'The dog is honking. Go and say hello.', 4); } else if (e.type === 'dog') { sfx.woof(); pop('Good dog', e.car.x, e.car.z); }
    else if (e.type === 'phone') { sfx.phone(); say('The booth telephone', `Change of plan. Number ${e.car.tag} is coming down first.`, 9); } else if (e.type === 'whistle') { sfx.whistle(); note('The doorman holds the queue. 45 seconds.', 3); } else if (e.type === 'painted') { (save.paint[e.deck] ??= []).push({ x: e.bay.x, z: e.bay.z, a: e.bay.a, hl: e.bay.hl, hw: e.bay.hw }); save.paint.used = (save.paint.used || 0) + 1; store(); view.repaint(); sfx.mark(); note('Your own bay. It will be here tomorrow.', 4); }
    else if (e.type === 'bike') sfx.ding(); else if (e.type === 'bikehit') { sfx.ding(); sfx.touch(); pop('Mind the bicycle', e.x, e.z, true); } else if (e.type === 'tablestop' || e.type === 'table') sfx.creak();
    else if (e.type === 'greet') { say(g.name, e.car.oldDent ? 'You again. It still has the dent.' : g.says); }
    else if (e.type === 'inside') { say(g.name, g.says, 9); note(g.inside, 6); }
    else if (e.type === 'note') note(e.text); else if (e.type === 'open') sfx.open(); else if (e.type === 'shut') sfx.shut(); else if (e.type === 'tap') sfx.tap(); else if (e.type === 'hop') { sfx.touch(); if (!save.hopped) { save.hopped = 1; note('Boxed in on foot? Keep walking at a low car and you slide over it.', 4); } }
    else if (e.type === 'crunch') { sfx.crunch(e.sev); buzz(e.sev * 400 + 60); view.shake = e.sev; view.burst('spark', e.x, e.z, undefined, 6 + e.sev * 26 | 0); } else if (e.type === 'touch') { sfx.touch(); buzz(30); } else if (e.type === 'thump') { sfx.thump(); note('The drum kit arrives.', 2.5); }
    else if (e.type === 'honk') sfx.honk(1 + (e.car.tag % 5) * 0.06); else if (e.type === 'bell') { sfx.bell(); say(g.name || 'The ticket', `Number ${e.car.tag}, please.`, 5); }
    else if (e.type === 'paid') { if (e.tip) { pop(`$${e.tip}`, e.car.x, e.car.z); view.burst('gold', e.car.x, e.car.z, undefined, 8 + e.tip); } say(g.name, e.line + (e.bill ? '' : e.tip ? ` ($${e.tip})` : ''), 5); if (!e.bill) sfx.coins(2 + e.tip / 4); }
    else if (e.type === 'lull') note(opt.noClock ? 'The lull. Everyone is at dinner. Move whatever you like, then ring the bell.' : 'The lull. Everyone is at dinner. Fix what you can before they come back down.', 7);
    else if (e.type === 'departures') { sfx.bell(); note('Departures. Bring each car up to the front steps.', 5); } else if (e.type === 'mark') sfx.mark(); else if (e.type === 'power') { sfx.power(e.off); note(e.off ? 'The power is out. Park by your own lights.' : 'The lights are back.', 4); }
    else if (e.type === 'closed') finish();
  }
}
const buzz = (ms) => { try { if (touch) navigator.vibrate?.(ms); const p = [...(navigator.getGamepads?.() || [])].find(Boolean); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: 0.8, weakMagnitude: 0.5 }); } catch {} };

function hud() {
  $('#time').textContent = S.clock(); $('#tips').textContent = (S.tips < 0 ? '−$' : '$') + Math.abs(S.tips); const L = S.phase === 'lull'; $('#phase').textContent = L ? (opt.noClock ? 'The lull' : `The lull, ${Math.floor(Math.max(0, S.lullFor - S.pt) / 60)}:${String(Math.floor(Math.max(0, S.lullFor - S.pt) % 60)).padStart(2, '0')}`) : { arrivals: 'Arrivals', departures: 'Departures', closed: 'Midnight' }[S.phase]; $('#b-lull').hidden = !L; if (S.daily != null) { $('#time').textContent = `${S.moves}`; $('#phase').textContent = `${S.moves === 1 ? 'move' : 'moves'}, ${S.contacts} ${S.contacts === 1 ? 'touch' : 'touches'}`; }
  const sk = $('#streak'); sk.hidden = S.streak < 1; sk.textContent = `Tips ×${S.multi().toFixed(2).replace(/0$/, '')}`; const B = $('#bet'); B.hidden = !S.bet; if (S.bet) { const n = S.betCount(), h = `<b>$${S.bet.pay}</b> <em>${S.bet.text}</em>${n && !S.bet.won && !S.bet.lost ? ` (${n})` : ''}${S.bet.won ? '. Won!' : S.bet.lost ? '. Lost.' : ''}`; if (B.dataset.h !== h) { B.innerHTML = B.dataset.h = h; B.className = S.bet.won ? 'won' : S.bet.lost ? 'lost' : ''; } }
  const mc0 = S.me.mode === 'in' && S.me.car, gz = $('#gauge'), gv = mc0 && (mc0.cargo === 'cake' ? ['The cake', mc0.slide] : mc0.cargo === 'hens' ? ['The hens', mc0.panic || 0] : mc0.kind === 'whisper' ? ['Battery', mc0.charge || 0.04, 1] : null); gz.hidden = !gv; if (gv) { gz.firstElementChild.textContent = gv[0]; gz.querySelector('u').style.width = Math.min(100, gv[1] * 100) + '%'; gz.className = gv[2] ? '' : gv[1] > 0.75 ? 'bad' : gv[1] > 0.4 ? 'warn' : ''; }
  for (const b of document.querySelectorAll('#tools button')) b.hidden = !{ dolly: S.canDolly, paint: S.canPaint, whistle: S.canWhistle }[b.dataset.t](); $('#turn').hidden = !S.table; $('#p-hand').classList.toggle('set', !!(mc0 && mc0.hb));
  const me = S.me, p = S.prompt, act = $('#act'); act.hidden = !p || me.mode === 'busy' || S.phase === 'closed' || (me.mode === 'in' && me.car.called && !p.blocked && Math.abs(me.car.x - S.deck.drop.x) < 9 && me.car.x > 30);
  if (p) { const html = (p.blocked ? '' : '<kbd>E</kbd>') + p.text; if (act.dataset.h !== html) { act.innerHTML = act.dataset.h = html; act.className = p.blocked ? 'no' : ''; } }
  body.classList.toggle('driving', me.mode === 'in');
  const cars = S.cars.map((c) => ({ c, k: c.loose && c.v ? 'roll' : c.state === 'queue' ? 'wait' : c === me.car ? 'now' : c.called && !c.returned ? 'call' : c.returned ? 'out' : '' })), key = cars.map(({ c, k }) => c.tag + k + c.mark).join();
  if (key !== boardKey) { boardKey = key; $('#board').replaceChildren(...cars.map(({ c, k }) => { const d = document.createElement('div'); d.className = 'tag ' + k; d.style.setProperty('--c', hex(c.color)); d.style.setProperty('--m', MARK_COLORS[c.mark] || '#888'); d.title = `${c.guest.name}, ${c.spec.name}`; d.innerHTML = `<b>${c.tag}</b><i>${c.mark ? (c.mark === 'overnight' ? 'night' : c.mark) : ''}</i>${k === 'call' || (c.called && !c.returned) ? '<u></u>' : ''}`; d.dataset.t = c.tag; return d; })); }
  for (const { c } of cars) if (c.called && !c.returned) $(`#board [data-t="${c.tag}"] u`)?.style.setProperty('--p', Math.min(100, c.outWait / 1.5) + '%');
  const mc = me.car || (p && p.car.driven && p.car), M = $('#marks'); M.hidden = !mc || S.phase === 'departures' || S.phase === 'closed'; if (!M.hidden) [...M.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', mc.mark === MARKS[i]));
  if (hintT > 0 && !touch) { const h = $('#hint'); h.hidden = false; const x = me.mode === 'in' ? (S.phase === 'departures' ? 'Drive up the ramp and stop inside the Departures box.' : 'W and S go and reverse, A and D steer. Hold Shift to crawl. C changes the camera. Stop between the lines, tap Space for the handbrake, then press E to get out.') : S.phase === 'arrivals' ? 'Walk with W A S D and drag the mouse to look. Take the keys from the first car at the steps.' : S.phase === 'departures' ? 'Find the car with the yellow tag and bring it up.' : 'Walk around, move a car, or ring the bell to carry on.'; if (h.textContent !== x) h.textContent = x; } else $('#hint').hidden = true;
}

// Controls
const keys = new Set(), touch = matchMedia('(pointer: coarse)').matches, stick = { x: 0, y: 0 }, pedal = { go: 0, back: 0 }; let pad0 = [], easeGo = 0;
const isKey = (...k) => k.some((q) => keys.has(q));
function act() { if (mode === 'play') S.use(); } function camera() { const o = ['chase', 'driver', 'window', ...(opt.overhead ? ['top'] : [])]; view.mode = o[(o.indexOf(view.mode) + 1) % o.length]; view.yaw = view.pitch = 0; }
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (mode !== 'play') { if (mode === 'paused' && e.code === 'KeyP') resume(); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (e.code === 'KeyG') S.dolly(); else if (e.code === 'KeyH') S.paint() || S.whistle(); else if (e.code === 'KeyE' || e.code === 'Enter') act(); else if (e.code === 'KeyC') camera(); else if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); pause(); } else if (/^Digit[1-5]$/.test(e.code)) S.mark(+e.code[5] - 1);
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); pedal.go = pedal.back = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let drag = null; const cv = $('#view'); cv.addEventListener('pointerdown', (e) => { startAudio(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id || mode !== 'play') return; look((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * -0.004); drag.x = e.clientX; drag.y = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { drag = null; });
let still = 0; function look(dx, dy) { still = 0; if (S.me.mode !== 'in') view.walkYaw += dx; else view.yaw = clamp(view.yaw + dx, -2.9, 2.9); view.pitch = clamp(view.pitch + dy, -0.6, 0.6); }
const st = $('#stick'); const mv = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.max(1, Math.hypot(x, y)); stick.x = x / d; stick.y = y / d; st.firstElementChild.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; };
st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); st.on = true; mv(e); }); st.addEventListener('pointermove', (e) => st.on && mv(e)); for (const k of ['pointerup', 'pointercancel']) st.addEventListener(k, () => { st.on = false; stick.x = stick.y = 0; st.firstElementChild.style.transform = ''; });
for (const [id, k] of [['#p-go', 'go'], ['#p-back', 'back']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); pedal[k] = 1; b.classList.add('on'); }); for (const q of ['pointerup', 'pointercancel']) b.addEventListener(q, () => { pedal[k] = 0; b.classList.remove('on'); }); }
for (const b of document.querySelectorAll('#tools button')) b.onclick = () => S[b.dataset.t](); let spin = 0, handT = 0; for (const b of document.querySelectorAll('#turn button')) { b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); spin = +b.dataset.s; }); for (const q of ['pointerup', 'pointercancel']) b.addEventListener(q, () => { spin = 0; }); } { const b = $('#p-hand'); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); handT = 1; }); for (const q of ['pointerup', 'pointercancel']) b.addEventListener(q, () => { handT = 0; }); }
$('#act').onclick = act; $('#b-cam').onclick = camera; $('#b-pause').onclick = pause; $('#b-lull').onclick = () => S.skipLull();
MARKS.forEach((m, i) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${i + 1}</kbd>${m === '?' ? '?' : m}`; b.setAttribute('aria-pressed', false); b.onclick = () => S.mark(i); $('#marks').append(b); });
document.addEventListener('contextmenu', (e) => e.target === cv && e.preventDefault()); document.addEventListener('click', (e) => { if (e.target.closest?.('#hud button')) e.target.closest('button').blur(); });
document.addEventListener('click', (e) => { const a = e.target.closest?.('[data-a]')?.dataset.a; if (!a) return; if (a === 'resume') resume(); else if (a === 'options') options(); else if (a === 'keys') $('#d-keys').showModal(); else if (a === 'close') e.target.closest('dialog').close(); else { sleepAudio(false); if (a === 'begin') start(idx); else if (a === 'restart') idx === 'daily' ? startDaily() : start(idx); else if (a === 'next') { home(); intro(idx + 1); } else home(); } });
$('#d-pause').addEventListener('cancel', (e) => { e.preventDefault(); resume(); }); $('#d-end').addEventListener('cancel', (e) => e.preventDefault()); $('#b-options').onclick = options; $('#b-daily').onclick = startDaily; $('#b-booth').onclick = booth;
function options() { $('#opts').replaceChildren(...OPTS.map(([k, name, sub]) => { const l = document.createElement('label'), t = document.createElement('span'), i = document.createElement('input'); t.textContent = name; if (sub) { const s = document.createElement('small'); s.textContent = sub; t.append(s); } i.type = 'checkbox'; i.checked = !!opt[k]; i.onchange = () => { opt[k] = i.checked; save.opt = { ...opt }; store(); applyOpt(); }; l.append(t, i); return l; })); $('#d-options').showModal(); }
function applyOpt() { setSound(opt.sound); audio.music = opt.music; if (S && mode !== 'title') { const w = S.assist.wide; for (const k in S.assist) delete S.assist[k]; Object.assign(S.assist, helps(), { wide: w }); }; if (mode === 'title' && S) menu(); if (!opt.overhead && view.mode === 'top') view.mode = 'chase'; }

function input(dt) { const o = steerInput(dt); o.spin = (isKey('KeyR') ? 1 : 0) - (isKey('KeyQ') ? 1 : 0) + spin + padSpin; document.querySelectorAll('#turn button').forEach((b) => b.classList.toggle('on', o.spin * b.dataset.s > 0)); return o; }
let padSpin = 0;
function steerInput(dt) {
  let sx = (isKey('KeyD', 'ArrowRight') ? 1 : 0) - (isKey('KeyA', 'ArrowLeft') ? 1 : 0), sy = (isKey('KeyW', 'ArrowUp') ? 1 : 0) - (isKey('KeyS', 'ArrowDown') ? 1 : 0), hand = isKey('Space') || !!handT, g = sy * (isKey('ShiftLeft', 'ShiftRight') ? 0.28 : 1); view.back = isKey('KeyB');
  const p = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected && q.mapping === 'standard'); let px = 0, py = 0;
  if (p) { const dz = (v) => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86, B = p.buttons.map((b) => b.pressed), hit = (i) => B[i] && !pad0[i]; px = dz(p.axes[0]); py = -dz(p.axes[1]); const rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0); if (rx || ry) look(rx * dt * 2.6, -ry * dt * 1.6); if (hit(0)) act(); if (hit(3)) camera(); if (hit(9)) pause(); [12, 15, 13, 14].forEach((b, i) => hit(b) && S.mark(i)); hand ||= B[1]; const t = p.buttons[7].value - p.buttons[6].value; if (Math.abs(t) > 0.03) g = t; pad0 = B; view.back ||= B[11]; padSpin = (B[5] ? 1 : 0) - (B[4] ? 1 : 0); }
  const x = clamp(sx + stick.x + px, -1, 1); if (pedal.go || pedal.back) g = pedal.go - pedal.back; view.rev = g < 0;
  if (S.me.mode === 'in') { // keys and pedals squeeze on over a quarter of a second
    if (p && Math.abs(p.buttons[7].value - p.buttons[6].value) > 0.03) easeGo = g; else easeGo += clamp(g - easeGo, -dt * (g ? 4 : 9), dt * (g ? 4 : 9)); if (g && Math.sign(g) !== Math.sign(easeGo)) easeGo = Math.sign(g) * 0.1;
    // The view drifts back behind the car once you are moving.
    still += dt; if (!drag && still > 1.2 && view.mode === 'chase' && Math.abs(S.me.car.v) > 0.8) { view.yaw *= Math.exp(-dt * 2); view.pitch *= Math.exp(-dt * 2); } return { steer: x, go: easeGo, hand };
  }
  easeGo = 0; const f = clamp(sy + py - stick.y, -1, 1); if (S.me.mode === 'foot') { if (!drag && f > 0.1 && Math.abs(x) > 0.05) view.walkYaw += x * dt * 1.5; view.yaw = 0; } const h = view.walkYaw; return { mx: Math.cos(h) * f - Math.sin(h) * x, mz: Math.sin(h) * f + Math.cos(h) * x };
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  if (mode === 'play' || mode === 'end') {
    const inp = mode === 'play' ? input(dt) : {}; acc += dt; while (acc >= 1 / 120) { S.step(1 / 120, inp); acc -= 1 / 120; }
    if (S.me.mode !== lastMode.m) { if (S.me.mode === 'foot') { view.walkYaw = S.me.a; view.yaw = view.pitch = 0; } if (S.me.mode === 'in') view.yaw = view.pitch = 0; lastMode.m = S.me.mode; }
    events(); if (mode === 'play') hud(); if ((sayT -= dt) < 0) $('#say').hidden = true; if ((noteT -= dt) < 0) $('#note').hidden = true;
    const me = S.me; audio.mood = S.phase === 'closed' ? 'lull' : S.phase; audio.heat = Math.min(1, S.waitingOut().length / 3); audio.streak = S.streak; audio.below = S.deck.inGarage(me.x); floorSound(S.table?.w || 0); engineSound(me.mode === 'in' ? me.car : null, S.near.d, dt); music();
  }
  if (mode !== 'paused') view.render(dt, { title: mode === 'title', glow: opt.glow, guides: opt.guides, overhead: opt.overhead }); requestAnimationFrame(frame);
}
const size = () => view.resize(innerWidth, innerHeight); addEventListener('resize', size); size(); applyOpt(); home(); requestAnimationFrame(frame);
