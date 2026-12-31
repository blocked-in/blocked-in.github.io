// Every car can pull away uphill from a standstill, forwards and in reverse, and rolls if left alone.
import assert from 'node:assert/strict'; import { createNight } from '../js/night.js'; import { makeCar, CARS } from '../js/sim.js';
for (const k in CARS) for (const go of [1, -1, 0, 0.28]) {
  const S = createNight(0), c = makeCar(k, 19, 0, go < 0 ? Math.PI : 0, { state: 'valet', guest: {}, tag: 9 }); S.cars.push(c); S.me.mode = 'in'; S.me.car = c; for (let i = 0; i < 240; i++) S.step(1 / 120, { go });
  if (go) assert.ok(c.x > 19.05, `${k} climbs with ${go}: ${c.x}`); else assert.ok(c.x < 18.6, `${k} rolls: ${c.x}`);
}
console.log('hills ok');
