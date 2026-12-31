// Screenshots of set scenes: node test/shots.mjs out-folder name...
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = new URL('..', import.meta.url).pathname, types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
export const serve = () => http.createServer(async (q, r) => { try { const p = join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); r.setHeader('content-type', types[extname(p)] || 'application/octet-stream'); r.end(await readFile(p)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
export const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
if (process.argv[1].endsWith('shots.mjs')) {
  const dir = process.argv[2], want = process.argv.slice(3), srv = serve(), b = await launch(), p = await b.newPage({ viewport: { width: 1200, height: 700 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 400)));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__game); await p.evaluate(() => { __game.view.fixed = true; });
  const put = (n) => p.evaluate((n) => { // fill the garage by hand
    const G = __game; if (n === 'title') return; G.start(5, 1); const S = G.S; for (let i = 0; i < 120 * 330; i++) S.step(1 / 120); const D = S.deck; let k = 0; for (const c of S.cars) { if (c.tag > 13) continue; c.state = 'valet'; c.parked = true; c.v = 0; c.driven = 1; if (c.kind === 'duchess') Object.assign(c, { x: -4.5, z: 2.1, a: Math.PI + 0.02 }); else { const b = D.bays[k++]; Object.assign(c, { x: b.x + (k % 3 - 1) * 0.12, z: b.z, a: b.a + (k % 2 ? Math.PI : 0) + (k % 3 - 1) * 0.05 }); } c.mark = ['early', 'late', 'overnight', 'trouble', null][k % 5]; } S.events.length = 0;
    const me = S.me, get = (c) => { me.mode = 'in'; me.car = c; }; const V = G.view; V.walkYaw = 0;
    if (n === 'foot') { me.x = 8; me.z = 0.5; V.walkYaw = Math.PI; } if (n === 'steps') { me.x = 33; me.z = -1; V.walkYaw = -0.5; }
    const sedan = S.cars.find((c) => c.kind === 'sedan' && c.tag > 6); if (['drive', 'driver', 'window'].includes(n)) { Object.assign(sedan, { x: 4, z: -0.6, a: 0.5 }); get(sedan); if (n !== 'drive') V.mode = n; } if (n === 'cars') { const row = []; S.cars.forEach((c) => { if (!row.some((r) => r.kind === c.kind)) row.push(c); else c.x = -200; }); row.forEach((c, i) => Object.assign(c, { x: 32 + (i % 4) * 5.5 + (c.kind === 'duchess' ? 3 : 0), z: i < 4 ? -2.5 : 3.5, a: 1.2 })); me.x = 40; me.z = 8; V.walkYaw = me.a = -Math.PI / 2; row[0].doors.L = 1; } if (n === 'ramp') { Object.assign(sedan, { x: 20, z: 0, a: 0 }); get(sedan); } if (n === 'top') { G.opt.overhead = true; V.mode = 'top'; me.x = 0; me.z = 0; }
    V.reset();
  }, n);
  for (const n of want) { await put(n); await p.waitForTimeout(2500); await p.screenshot({ path: `${dir}/${n}.png` }); console.log(n, await p.evaluate(() => JSON.stringify(__game.view.info()))); }
  await b.close(); srv.close();
}
