// Menus, controls and the running night.
import { createNight, MARKS } from './night.js';
import { NIGHTS } from './people.js';
import { createView, MARK_COLORS } from './scene.js';
import { audio, startAudio, setSound, sleepAudio, drive as engineSound, music, sfx } from './audio.js';
const $ = (s) => document.querySelector(s), body = document.body, hex = (c) => '#' + c.toString(16).padStart(6, '0'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEY = 'boxed-in-1', save = { done: {}, jar: 0, pins: {}, dents: {}, opt: {} }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }, opt = { glow: true, sound: true, music: true, ...save.opt };
const OPTS = [['sound', 'Sound'], ['music', 'The band upstairs'], ['glow', 'Glow on whatever you are about to touch'], ['patient', 'Endless patience', 'Guests never mind waiting'], ['slow', 'Slower evenings', 'More time between guests and a longer lull'], ['noClock', 'No clock', 'The lull lasts until you ring the bell, and guests come down one at a time'], ['wide', 'Wider bays'], ['soft', 'Soft collisions', 'Cars nudge and never dent'], ['guides', 'Guide lines for the wheels'], ['overhead', 'Allow the overhead camera']];
const view = createView($('#view')); let S = null, idx = 0, mode = 'title', seed = 1, sayT = 0, noteT = 0, boardKey = '', acc = 0, hintT = 0;
export const game = { get S() { return S; }, get mode() { return mode; }, view, opt, start, save };
window.__game = game;

function home() {
  mode = 'title'; body.className = 'title' + (touch ? ' touch' : ''); $('#hud').hidden = true; document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  S = createNight(2, { seed: 4 }); S.phase = 'arrivals'; S.pt = 120; for (let i = 0; i < 120 * 40; i++) S.step(1 / 120); S.events.length = 0; view.build(S);
  $('#nights').replaceChildren(...NIGHTS.map((n, i) => { const li = document.createElement('li'), b = document.createElement('button'), d = save.done[i]; b.innerHTML = `<b>${i + 1}</b><span>${n.title}</span><small>${d != null ? '$' + d + (save.pins[i] ? ' · pin' : '') : n.cars.length + ' cars'}</small>`; b.disabled = i > 0 && save.done[i - 1] == null && save.done[i] == null; b.onclick = () => start(i); li.append(b); return li; }));
  const p = Object.keys(save.pins).length; $('#jar').textContent = save.jar ? `$${save.jar} in the jar${p ? `, ${p} enamel ${p > 1 ? 'pins' : 'pin'}` : ''}` : '';
}
function start(i, s = Math.random() * 1e9 | 0) {
  startAudio(); idx = i; seed = s; S = createNight(i, { seed, dents: save.dents, assist: opt }); view.build(S); view.reset(); view.mode = 'chase'; view.walkYaw = 1.2; boardKey = ''; mode = 'play'; acc = 0; body.className = touch ? 'touch' : ''; $('#hud').hidden = false; $('#say').hidden = $('#hint').hidden = true;
  document.querySelectorAll('dialog[open]').forEach((d) => d.close()); note(S.info.note, 7); hintT = i === 0 ? 1e9 : 0; keys.clear();
}
const note = (text, t = 4) => { const n = $('#note'); n.textContent = text; n.hidden = false; noteT = t; };
const say = (who, text, t = 7) => { const n = $('#say'); n.children[0].textContent = who; n.children[1].textContent = text; n.hidden = false; sayT = t; };
function pause() { if (mode !== 'play') return; mode = 'paused'; $('#d-pause').showModal(); sleepAudio(true); }
function resume() { if (mode !== 'paused') return; $('#d-pause').close(); mode = 'play'; sleepAudio(false); }

const ODILE = { pin: 'Not a mark on any of them. I listened very carefully. Here. A pin, for the jacket.', good: 'I have driven the Col de Turini in snow, and I have seen worse parking than yours. This is a compliment.', fine: 'The cars came back. The guests went home. This is the whole job.', dents: 'I heard that from my office. My office is three floors up.', loss: 'The hotel has lost a little money tonight. The hotel is used to it.' };
function finish() {
  mode = 'end'; const n = S.results.length, d = S.results.filter((r) => r.dent > 0).length; Object.assign(save.dents, S.regularScuffs || {});
  // The jar holds each night's best, so replaying a night can only help.
  const t = Math.max(0, S.tips); save.done[idx] = Math.max(save.done[idx] ?? 0, t); save.jar = Object.values(save.done).reduce((a, b) => a + b, 0); if (S.pin) save.pins[idx] = 1; store();
  $('#d-end h2').textContent = `Midnight, night ${idx + 1}`; $('#odile').textContent = `Odile: "${ODILE[S.pin ? 'pin' : S.tips <= 0 ? 'loss' : d > n / 3 ? 'dents' : d ? 'fine' : 'good']}"`;
  $('#bill').replaceChildren(...S.results.map((r) => { const tr = document.createElement('tr'); for (const [i, v] of [r.tag, r.name, r.bill ? `−$${r.bill}` : `$${r.tip}`].entries()) { const td = document.createElement('td'); td.textContent = v; if (i === 1) { const e = document.createElement('em'); e.textContent = r.line; td.append(e); } tr.append(td); } return tr; }));
  if (S.fines) { const tr = document.createElement('tr'); tr.innerHTML = `<td></td><td>Cars left in the drive</td><td>−$${S.fines}</td>`; $('#bill').append(tr); }
  const stay = S.guests.filter((g) => g.leave === 'overnight').length; $('#total').textContent = `${S.tips < 0 ? '−' : ''}$${Math.abs(S.tips)} in the jar`; if (stay) $('#odile').textContent += ` ${stay === 1 ? 'One guest is' : stay + ' guests are'} staying the night.`;
  $('#d-end [data-a=next]').hidden = idx + 1 >= NIGHTS.length; setTimeout(() => { if (mode === 'end') { $('#d-end').showModal(); $('#d-end').scrollTop = 0; } }, 900); sfx.coins(7);
}
function events() {
  for (const e of S.events.splice(0)) {
    const g = e.car?.guest;
    if (e.type === 'greet') { say(g.name, e.car.oldDent ? 'You again. It still has the dent.' : g.says); }
    else if (e.type === 'inside') { say(g.name, g.says, 9); note(g.inside, 6); }
    else if (e.type === 'note') note(e.text); else if (e.type === 'open') sfx.open(); else if (e.type === 'shut') sfx.shut(); else if (e.type === 'tap') sfx.tap(); else if (e.type === 'hop') { sfx.touch(); if (!save.hopped) { save.hopped = 1; note('Boxed in on foot? Keep walking at a low car and you slide over it.', 4); } }
    else if (e.type === 'crunch') { sfx.crunch(e.sev); buzz(e.sev * 400 + 60); view.shake = e.sev; } else if (e.type === 'touch') { sfx.touch(); buzz(30); } else if (e.type === 'thump') { sfx.thump(); note('The drum kit arrives.', 2.5); }
    else if (e.type === 'honk') sfx.honk(1 + (e.car.tag % 5) * 0.06); else if (e.type === 'bell') { sfx.bell(); say(g.name, `Number ${e.car.tag}, please.`, 5); }
    else if (e.type === 'paid') { say(g.name, e.line + (e.bill ? '' : e.tip ? ` ($${e.tip})` : ''), 5); if (!e.bill) sfx.coins(2 + e.tip / 4); }
    else if (e.type === 'lull') note(opt.noClock ? 'The lull. Everyone is at dinner. Move whatever you like, then ring the bell.' : 'The lull. Everyone is at dinner. Fix what you can before they come back down.', 7);
    else if (e.type === 'departures') { sfx.bell(); note('Departures. Bring each car up to the front steps.', 5); } else if (e.type === 'mark') sfx.mark(); else if (e.type === 'power') { sfx.power(e.off); note(e.off ? 'The power is out. Park by your own lights.' : 'The lights are back.', 4); }
    else if (e.type === 'closed') finish();
  }
}
const buzz = (ms) => { try { if (touch) navigator.vibrate?.(ms); const p = [...(navigator.getGamepads?.() || [])].find(Boolean); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: 0.8, weakMagnitude: 0.5 }); } catch {} };

function hud() {
  $('#time').textContent = S.clock(); $('#tips').textContent = (S.tips < 0 ? '−$' : '$') + Math.abs(S.tips); const L = S.phase === 'lull'; $('#phase').textContent = L ? (opt.noClock ? 'The lull' : `The lull, ${Math.floor(Math.max(0, S.lullFor - S.pt) / 60)}:${String(Math.floor(Math.max(0, S.lullFor - S.pt) % 60)).padStart(2, '0')}`) : { arrivals: 'Arrivals', departures: 'Departures', closed: 'Midnight' }[S.phase]; $('#b-lull').hidden = !L;
  const me = S.me, p = S.prompt, act = $('#act'); act.hidden = !p || me.mode === 'busy' || S.phase === 'closed' || (me.mode === 'in' && me.car.called && !p.blocked && Math.abs(me.car.x - S.deck.drop.x) < 9 && me.car.x > 30);
  if (p) { const html = (p.blocked ? '' : '<kbd>E</kbd>') + p.text; if (act.dataset.h !== html) { act.innerHTML = act.dataset.h = html; act.className = p.blocked ? 'no' : ''; } }
  body.classList.toggle('driving', me.mode === 'in');
  const cars = S.cars.map((c) => ({ c, k: c.state === 'queue' ? 'wait' : c === me.car ? 'now' : c.called && !c.returned ? 'call' : c.returned ? 'out' : '' })), key = cars.map(({ c, k }) => c.tag + k + c.mark).join();
  if (key !== boardKey) { boardKey = key; $('#board').replaceChildren(...cars.map(({ c, k }) => { const d = document.createElement('div'); d.className = 'tag ' + k; d.style.setProperty('--c', hex(c.color)); d.style.setProperty('--m', MARK_COLORS[c.mark] || '#888'); d.title = `${c.guest.name}, ${c.spec.name}`; d.innerHTML = `<b>${c.tag}</b><i>${c.mark ? (c.mark === 'overnight' ? 'night' : c.mark) : ''}</i>${k === 'call' || (c.called && !c.returned) ? '<u></u>' : ''}`; d.dataset.t = c.tag; return d; })); }
  for (const { c } of cars) if (c.called && !c.returned) $(`#board [data-t="${c.tag}"] u`)?.style.setProperty('--p', Math.min(100, c.outWait / 1.5) + '%');
  const mc = me.car || (p && p.car.driven && p.car), M = $('#marks'); M.hidden = !mc || S.phase === 'departures' || S.phase === 'closed'; if (!M.hidden) [...M.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', mc.mark === MARKS[i]));
  if (hintT > 0 && !touch) { const h = $('#hint'); h.hidden = false; const x = me.mode === 'in' ? (S.phase === 'departures' ? 'Drive up the ramp and stop inside the Departures box.' : 'W and S go and reverse, A and D steer. Hold Shift to crawl. C changes the camera. Stop in a bay, then press E to get out.') : S.phase === 'arrivals' ? 'Walk with W A S D and drag the mouse to look. Take the keys from the first car at the steps.' : S.phase === 'departures' ? 'Find the car with the yellow tag and bring it up.' : 'Walk around, move a car, or ring the bell to carry on.'; if (h.textContent !== x) h.textContent = x; } else $('#hint').hidden = true;
}

// Controls
const keys = new Set(), touch = matchMedia('(pointer: coarse)').matches, stick = { x: 0, y: 0 }, pedal = { go: 0, back: 0 }; let pad0 = [], easeGo = 0;
const isKey = (...k) => k.some((q) => keys.has(q));
function act() { if (mode === 'play') S.use(); } function camera() { const o = ['chase', 'driver', 'window', ...(opt.overhead ? ['top'] : [])]; view.mode = o[(o.indexOf(view.mode) + 1) % o.length]; view.yaw = view.pitch = 0; }
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (mode !== 'play') { if (mode === 'paused' && e.code === 'KeyP') resume(); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (e.code === 'KeyE' || e.code === 'Enter') act(); else if (e.code === 'KeyC') camera(); else if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); pause(); } else if (/^Digit[1-5]$/.test(e.code)) S.mark(+e.code[5] - 1);
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); pedal.go = pedal.back = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let drag = null; const cv = $('#view'); cv.addEventListener('pointerdown', (e) => { startAudio(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id || mode !== 'play') return; look((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * -0.004); drag.x = e.clientX; drag.y = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { drag = null; });
let still = 0; function look(dx, dy) { still = 0; if (S.me.mode === 'foot') view.walkYaw += dx; else view.yaw = clamp(view.yaw + dx, -2.9, 2.9); view.pitch = clamp(view.pitch + dy, -0.6, 0.6); }
const st = $('#stick'); const mv = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.max(1, Math.hypot(x, y)); stick.x = x / d; stick.y = y / d; st.firstElementChild.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; };
st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); st.on = true; mv(e); }); st.addEventListener('pointermove', (e) => st.on && mv(e)); for (const k of ['pointerup', 'pointercancel']) st.addEventListener(k, () => { st.on = false; stick.x = stick.y = 0; st.firstElementChild.style.transform = ''; });
for (const [id, k] of [['#p-go', 'go'], ['#p-back', 'back']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); pedal[k] = 1; b.classList.add('on'); }); for (const q of ['pointerup', 'pointercancel']) b.addEventListener(q, () => { pedal[k] = 0; b.classList.remove('on'); }); }
$('#act').onclick = act; $('#b-cam').onclick = camera; $('#b-pause').onclick = pause; $('#b-lull').onclick = () => S.skipLull();
MARKS.forEach((m, i) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${i + 1}</kbd>${m === '?' ? '?' : m}`; b.setAttribute('aria-pressed', false); b.onclick = () => S.mark(i); $('#marks').append(b); });
document.addEventListener('contextmenu', (e) => e.target === cv && e.preventDefault()); document.addEventListener('click', (e) => { if (e.target.closest?.('#hud button')) e.target.closest('button').blur(); });
document.addEventListener('click', (e) => { const a = e.target.closest?.('[data-a]')?.dataset.a; if (!a) return; if (a === 'resume') resume(); else if (a === 'options') options(); else if (a === 'keys') $('#d-keys').showModal(); else if (a === 'close') e.target.closest('dialog').close(); else { sleepAudio(false); if (a === 'restart') start(idx); else if (a === 'next') start(idx + 1); else home(); } });
$('#d-pause').addEventListener('cancel', (e) => { e.preventDefault(); resume(); }); $('#d-end').addEventListener('cancel', (e) => e.preventDefault()); $('#b-options').onclick = options;
function options() { $('#opts').replaceChildren(...OPTS.map(([k, name, sub]) => { const l = document.createElement('label'), t = document.createElement('span'), i = document.createElement('input'); t.textContent = name; if (sub) { const s = document.createElement('small'); s.textContent = sub; t.append(s); } i.type = 'checkbox'; i.checked = !!opt[k]; i.onchange = () => { opt[k] = i.checked; save.opt = { ...opt }; store(); applyOpt(); }; l.append(t, i); return l; })); $('#d-options').showModal(); }
function applyOpt() { setSound(opt.sound); audio.music = opt.music; if (S && mode !== 'title') Object.assign(S.assist, { ...opt, wide: S.assist.wide }); if (!opt.overhead && view.mode === 'top') view.mode = 'chase'; }

function input(dt) {
  let sx = (isKey('KeyD', 'ArrowRight') ? 1 : 0) - (isKey('KeyA', 'ArrowLeft') ? 1 : 0), sy = (isKey('KeyW', 'ArrowUp') ? 1 : 0) - (isKey('KeyS', 'ArrowDown') ? 1 : 0), hand = isKey('Space'), g = sy * (isKey('ShiftLeft', 'ShiftRight') ? 0.28 : 1); view.back = isKey('KeyB');
  const p = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected && q.mapping === 'standard'); let px = 0, py = 0;
  if (p) { const dz = (v) => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86, B = p.buttons.map((b) => b.pressed), hit = (i) => B[i] && !pad0[i]; px = dz(p.axes[0]); py = -dz(p.axes[1]); const rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0); if (rx || ry) look(rx * dt * 2.6, -ry * dt * 1.6); if (hit(0)) act(); if (hit(3)) camera(); if (hit(9)) pause(); [12, 15, 13, 14].forEach((b, i) => hit(b) && S.mark(i)); hand ||= B[1]; const t = p.buttons[7].value - p.buttons[6].value; if (Math.abs(t) > 0.03) g = t; pad0 = B; view.back ||= B[11]; }
  const x = clamp(sx + stick.x + px, -1, 1); if (pedal.go || pedal.back) g = pedal.go - pedal.back; view.rev = g < 0;
  if (S.me.mode === 'in') { // keys and pedals squeeze on over a quarter of a second
    if (p && Math.abs(p.buttons[7].value - p.buttons[6].value) > 0.03) easeGo = g; else easeGo += clamp(g - easeGo, -dt * (g ? 4 : 9), dt * (g ? 4 : 9)); if (g && Math.sign(g) !== Math.sign(easeGo)) easeGo = Math.sign(g) * 0.1;
    // The view drifts back behind the car once you are moving.
    still += dt; if (!drag && still > 1.2 && view.mode === 'chase' && Math.abs(S.me.car.v) > 0.8) { view.yaw *= Math.exp(-dt * 2); view.pitch *= Math.exp(-dt * 2); } return { steer: x, go: easeGo, hand };
  }
  easeGo = 0; const f = clamp(sy + py - stick.y, -1, 1); if (S.me.mode === 'foot') { if (!drag && f > 0.1 && Math.abs(x) > 0.05) view.walkYaw += x * dt * 1.5; view.yaw = 0; } const h = view.walkYaw; return { mx: Math.cos(h) * f - Math.sin(h) * x, mz: Math.sin(h) * f + Math.cos(h) * x };
}
const lastMode = { m: 'foot' }; let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  if (mode === 'play' || mode === 'end') {
    const inp = mode === 'play' ? input(dt) : {}; acc += dt; while (acc >= 1 / 120) { S.step(1 / 120, inp); acc -= 1 / 120; }
    if (S.me.mode !== lastMode.m) { if (S.me.mode === 'foot') { view.walkYaw = S.me.a; view.yaw = view.pitch = 0; } if (S.me.mode === 'in') view.yaw = view.pitch = 0; lastMode.m = S.me.mode; }
    events(); if (mode === 'play') hud(); if ((sayT -= dt) < 0) $('#say').hidden = true; if ((noteT -= dt) < 0) $('#note').hidden = true;
    const me = S.me; audio.mood = S.phase === 'closed' ? 'lull' : S.phase; audio.heat = Math.min(1, S.waitingOut().length / 3); audio.streak = S.streak; audio.below = S.deck.inGarage(me.x); engineSound(me.mode === 'in' ? me.car : null, S.near.d, dt); music();
  }
  if (mode !== 'paused') view.render(dt, { title: mode === 'title', glow: opt.glow, guides: opt.guides, overhead: opt.overhead }); requestAnimationFrame(frame);
}
const size = () => view.resize(innerWidth, innerHeight); addEventListener('resize', size); size(); applyOpt(); home(); requestAnimationFrame(frame);
