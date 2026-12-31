// node test/nights.test.mjs [night] [seed]   plays one night from start to finish
import assert from 'node:assert/strict'; import { playNight } from './bot.mjs';
const n = +(process.argv[2] || 1), seed = +(process.argv[3] || 1), { S, dug, hops } = playNight(n - 1, { seed, log: process.env.LOG });
assert.equal(S.phase, 'closed'); assert.equal(S.results.length, S.guests.filter((g) => g.call != null).length);
console.log(`night ${n} seed ${seed}: finished in ${(S.t / 60).toFixed(1)} min, ${S.guests.length} cars, $${S.tips}, ${S.contacts} contacts, ${dug} dug out, ${hops} hops, pin ${S.pin}`);
