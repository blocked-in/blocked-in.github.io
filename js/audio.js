// Every sound is made in the browser: the engine, the doors, and a small jazz band playing upstairs.
let ctx, out, band, bandTone, fx, eng, engGain, engTone, roll, rollGain, noise, clockT = 0, beat = 0, quietBass = 0, phrase = 0;
export const audio = { on: true, music: true, mood: 'arrivals', heat: 0, streak: 0, near: 9, below: 1 };
export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = audio.on ? 0.7 : 0; const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    fx = ctx.createGain(); fx.connect(out); band = ctx.createGain(); band.gain.value = 0.5; bandTone = ctx.createBiquadFilter(); bandTone.type = 'lowpass'; bandTone.frequency.value = 1400; band.connect(bandTone); bandTone.connect(out);
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b;
    eng = [ctx.createOscillator(), ctx.createOscillator(), ctx.createOscillator()]; eng[0].type = 'sawtooth'; eng[1].type = 'triangle'; eng[2].type = 'square'; engTone = ctx.createBiquadFilter(); engTone.type = 'lowpass'; engTone.frequency.value = 300; engGain = ctx.createGain(); engGain.gain.value = 0; eng.forEach((o) => { o.connect(engTone); o.start(); }); engTone.connect(engGain); engGain.connect(fx);
    roll = ctx.createBufferSource(); roll.buffer = noise; roll.loop = true; const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 420; rf.Q.value = 0.6; rollGain = ctx.createGain(); rollGain.gain.value = 0; roll.connect(rf); rf.connect(rollGain); rollGain.connect(fx); roll.start();
    clockT = ctx.currentTime + 0.2;
  } catch { ctx = null; }
}
export function setSound(on) { audio.on = on; if (ctx) out.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.03); }
export function sleepAudio(s) { if (ctx) s ? ctx.suspend() : ctx.resume(); }
function tone(f, at, len, { type = 'sine', vol = 0.2, to, bus = fx, attack = 0.008, cut } = {}) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0004, at + len); let n = o; if (cut) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); n = q; } n.connect(g); g.connect(bus); o.start(at); o.stop(at + len + 0.03); return o; }
function hiss(at, len, { vol = 0.2, f = 1500, q = 0.8, type = 'bandpass', bus = fx, to } = {}) { const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; k.type = type; k.frequency.setValueAtTime(f, at); if (to) k.frequency.exponentialRampToValueAtTime(to, at + len); k.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0004, at + len); s.connect(k); k.connect(g); g.connect(bus); s.start(at, Math.random() * 0.5, len + 0.05); }

let tick = 0, held = false;
export function drive(car, near, dt) {
  if (!ctx) return; const t = ctx.currentTime, on = car && dt > 0, hush = car?.spec.silent ? 0.12 : 1, close = on ? Math.max(0, 1 - near / 0.8) : 0;
  if (on) { const v = Math.abs(car.v), m = car.spec.mass, base = 62 / Math.sqrt(m), f = base + v * 13 + (car.push || 0) * 9; eng[0].frequency.setTargetAtTime(f, t, 0.07); eng[1].frequency.setTargetAtTime(f * 0.5, t, 0.07); eng[2].frequency.setTargetAtTime(f * 1.01, t, 0.07); engTone.frequency.setTargetAtTime(210 + v * 90 + (car.push || 0) * 160, t, 0.08); rollGain.gain.setTargetAtTime(Math.min(0.1, v * 0.03) * (1 + close * 1.6), t, 0.05); }
  else rollGain.gain.setTargetAtTime(0, t, 0.05);
  // Close to something, the band thins out and the engine drops away until only the small sounds are left.
  engGain.gain.setTargetAtTime(on ? 0.085 * hush * (1 - close * 0.72) : 0, t, 0.1); band.gain.setTargetAtTime(audio.music ? 0.5 * (1 - close * 0.88) : 0, t, 0.15); bandTone.frequency.setTargetAtTime((audio.below ? 1500 : 5200) * (1 - close * 0.6), t, 0.2);
  if (close > 0.1 && Math.abs(car.v) > 0.03) { tick -= dt; if (tick <= 0) { tick = 0.06 + near * 0.55; tone(near < 0.25 ? 1900 : 1300, t, 0.03, { vol: 0.05 + close * 0.06 }); } held = close > 0.55; }
  else if (held && on && Math.abs(car.v) < 0.03) { held = false; hiss(t, 0.7, { vol: 0.06, f: 900, to: 400, q: 0.7 }); } // letting out a breath
}
let grind;
export function floorSound(w) { if (!ctx) return; if (!grind) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(); grind = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 27; f.type = 'lowpass'; f.frequency.value = 180; grind.gain.value = 0; grind.o = o; o.connect(f); f.connect(grind); grind.connect(fx); o.start(); } grind.gain.setTargetAtTime(Math.min(0.32, Math.abs(w) * 1.1), ctx.currentTime, 0.1); grind.o.frequency.setTargetAtTime(20 + Math.abs(w) * 50, ctx.currentTime, 0.1); }
export const sfx = {
  bonus(n = 0) { if (ctx) { const t = ctx.currentTime; [0, 4, 7, 12].forEach((k, i) => tone(660 * 2 ** ((k + Math.min(5, n) * 2) / 12), t + i * 0.055, 0.22, { vol: 0.08, type: 'triangle' })); } },
  cluck(big) { if (ctx) { const t = ctx.currentTime; for (let i = 0; i < (big ? 9 : 2); i++) { const d = i * 0.09 + Math.random() * 0.05, f = 620 + Math.random() * 500; tone(f, t + d, 0.09, { vol: big ? 0.13 : 0.07, type: 'sawtooth', to: f * (Math.random() < 0.3 ? 1.7 : 0.7), cut: 2600 }); } } },
  splat() { if (ctx) { const t = ctx.currentTime; hiss(t, 0.3, { vol: 0.4, f: 500, to: 160, q: 0.6 }); tone(180, t, 0.2, { vol: 0.3, to: 50 }); } },
  ratchet() { if (ctx) { const t = ctx.currentTime; for (let i = 0; i < 4; i++) hiss(t + i * 0.045, 0.03, { vol: 0.16, f: 1900 + i * 260, q: 5 }); } },
  creak() { if (ctx) tone(210, ctx.currentTime, 0.7, { vol: 0.07, type: 'sawtooth', to: 130, cut: 700 }); },
  whistle() { if (ctx) { const t = ctx.currentTime; tone(2300, t, 0.7, { vol: 0.12 }); tone(2380, t, 0.7, { vol: 0.1 }); hiss(t, 0.7, { vol: 0.03, f: 2400, q: 6 }); } },
  phone() { if (ctx) { const t = ctx.currentTime; for (const d of [0, 0.45, 1.3, 1.75]) for (let i = 0; i < 8; i++) tone(i % 2 ? 1250 : 1010, t + d + i * 0.04, 0.05, { vol: 0.09, type: 'triangle' }); } },
  ding() { if (ctx) { const t = ctx.currentTime; tone(2400, t, 0.35, { vol: 0.1 }); } },
  woof() { if (ctx) { const t = ctx.currentTime; for (const d of [0, 0.2]) tone(330, t + d, 0.12, { vol: 0.2, type: 'sawtooth', to: 150, cut: 900 }); } },
  crunch(sev = 0.3) { if (!ctx) return; const t = ctx.currentTime; quietBass = 4; hiss(t, 0.25 + sev * 0.5, { vol: 0.35 + sev * 0.5, f: 700, to: 180, q: 0.5 }); for (let i = 0; i < 4 + sev * 6; i++) { hiss(t + Math.random() * (0.15 + sev * 0.35), 0.05, { vol: 0.25, f: 1800 + Math.random() * 3000, q: 4 }); } tone(120, t, 0.25, { vol: 0.35, to: 45 }); if (sev > 0.3) for (let i = 0; i < 5; i++) tone(2400 + Math.random() * 2600, t + 0.2 + i * 0.09, 0.12, { vol: 0.05, type: 'triangle' }); },
  touch() { if (ctx) { const t = ctx.currentTime; tone(150, t, 0.09, { vol: 0.2, to: 80 }); hiss(t, 0.06, { vol: 0.1, f: 900 }); } },
  tap() { if (ctx) { const t = ctx.currentTime; tone(420, t, 0.07, { vol: 0.2, type: 'triangle', to: 260 }); tone(380, t + 0.16, 0.06, { vol: 0.12, type: 'triangle', to: 240 }); } },
  open() { if (ctx) { const t = ctx.currentTime; hiss(t, 0.05, { vol: 0.2, f: 2200, q: 3 }); tone(190, t + 0.06, 0.3, { vol: 0.03, type: 'sawtooth', to: 260, cut: 900 }); } },
  shut() { if (ctx) { const t = ctx.currentTime; tone(95, t, 0.16, { vol: 0.45, to: 48 }); hiss(t, 0.09, { vol: 0.22, f: 500 }); } },
  bell() { if (ctx) { const t = ctx.currentTime; for (const [d, v] of [[0, 0.2], [0.22, 0.16]]) { tone(1865, t + d, 1.2, { vol: v }); tone(4700, t + d, 0.5, { vol: v * 0.3 }); } } },
  honk(k = 1) { if (ctx) { const t = ctx.currentTime; for (const d of [0, 0.28]) for (const f of [350, 440]) tone(f * k, t + d, 0.2, { vol: 0.09, type: 'square', cut: 1500 }); } },
  thump() { if (ctx) { const t = ctx.currentTime; tone(75, t, 0.35, { vol: 0.6, to: 40 }); hiss(t + 0.02, 0.2, { vol: 0.25, f: 320 }); hiss(t + 0.07, 0.9, { vol: 0.12, f: 6500, type: 'highpass' }); } },
  coins(n = 3) { if (ctx) { const t = ctx.currentTime; for (let i = 0; i < Math.min(7, n); i++) { tone(2100 + Math.random() * 900, t + i * 0.07, 0.16, { vol: 0.07, type: 'triangle' }); } } },
  mark() { if (ctx) { const t = ctx.currentTime; hiss(t, 0.12, { vol: 0.09, f: 3200, q: 2, to: 1800 }); hiss(t + 0.13, 0.1, { vol: 0.09, f: 2600, q: 2 }); } },
  power(off) { if (ctx) { const t = ctx.currentTime; tone(off ? 120 : 60, t, 0.9, { vol: 0.25, type: 'sawtooth', to: off ? 30 : 118, cut: 500 }); } },
};

// ii-V-I-vi in F, one bar each: root, then the chord above middle C.
const CH = [[43, [58, 62, 65, 69]], [36, [58, 62, 64, 69]], [41, [57, 60, 64, 67]], [38, [57, 60, 65, 66]], [43, [58, 62, 65, 69]], [36, [58, 61, 64, 69]], [41, [57, 60, 64, 67]], [48, [58, 62, 64, 67]]], SC = [65, 67, 69, 70, 72, 74, 76, 77, 79, 81], hz = (m) => 440 * 2 ** ((m - 69) / 12);
export function music() {
  if (!ctx || ctx.state !== 'running') return; const lull = audio.mood === 'lull', tempo = lull ? 76 : audio.mood === 'departures' ? 138 + audio.heat * 44 : 126, q = 60 / tempo; if (clockT < ctx.currentTime - 0.5) clockT = ctx.currentTime + 0.05;
  while (clockT < ctx.currentTime + 0.18) {
    const bar = (beat / 4 | 0) % 8, b = beat % 4, [root, ch] = CH[bar], t = clockT, rnd = Math.random;
    if (!lull) {
      if (quietBass > 0) quietBass--; else { const nx = CH[(bar + 1) % 8][0], n = [root, root + (ch[1] - ch[0] === 3 ? 3 : 4), root + 7, nx + (rnd() < 0.5 ? 1 : -1)][b]; tone(hz(n), t, q * 0.95, { type: 'triangle', vol: 0.36, bus: band, attack: 0.015, cut: 700 }); }
      hiss(t, 0.16, { vol: 0.05, f: 7200, q: 0.7, bus: band }); if (b % 2) { hiss(t, 0.09, { vol: 0.09, f: 5200, q: 0.8, bus: band }); hiss(t + q * 0.66, 0.1, { vol: 0.045, f: 7600, bus: band }); }
      if (audio.mood === 'departures' && rnd() < 0.25 + audio.heat * 0.5) { hiss(t + q * 0.66, 0.08, { vol: 0.12, f: 1700, q: 0.9, bus: band }); if (audio.heat > 0.5) hiss(t + q * 0.33, 0.06, { vol: 0.08, f: 1500, bus: band }); }
      if ((b === 0 && rnd() < 0.6) || (b === 1 && rnd() < 0.5) || (b === 3 && rnd() < 0.3)) { const off = rnd() < 0.6 ? q * 0.66 : 0; for (const n of ch) tone(hz(n), t + off, q * 0.8, { type: 'triangle', vol: 0.06, bus: band, cut: 2400 }); }
      if (audio.streak >= 2) { if (phrase <= 0 && b === 0 && rnd() < 0.45) phrase = 4 + rnd() * 5 | 0; if (phrase > 0) { phrase--; for (const o of rnd() < 0.5 ? [0] : [0, 0.66]) { const n = SC[(beat * 3 + (rnd() * 4 | 0)) % SC.length]; const h = tone(hz(n), t + o * q, q * 0.62, { type: 'sawtooth', vol: 0.075, bus: band, attack: 0.03, cut: 1900 }); h.detune.setValueAtTime(-60, t + o * q); h.detune.linearRampToValueAtTime(0, t + o * q + 0.07); } } }
    } else { // just the piano, upstairs
      if (b === 0) { tone(hz(root + 12), t, q * 3.6, { type: 'triangle', vol: 0.13, bus: band }); ch.forEach((n, i) => tone(hz(n), t + 0.04 * i + 0.1, q * 3, { type: 'triangle', vol: 0.055, bus: band, cut: 1800 })); }
      if (rnd() < 0.55) tone(hz(SC[(beat * 5 + (rnd() * 3 | 0)) % SC.length] + 12 * (rnd() < 0.3)), t + (rnd() < 0.4 ? q * 0.66 : 0), q * 1.8, { type: 'sine', vol: 0.09, bus: band });
    }
    beat++; clockT += q;
  }
}
