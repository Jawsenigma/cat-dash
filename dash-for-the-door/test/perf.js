// Frame cost, a real-time run with the normal animation loop, and a long endless run for leaks.
const { open, step, PHONE } = require('./t');
module.exports = async browser => {
  // 1) cost of one frame (update + draw) on an iPhone-sized canvas, measured in this headless desktop Chrome
  let page = await open(browser, PHONE, { seed: 9 });
  await page.evaluate(() => { window.__bot = true; __dash.newRun('day'); });
  const cost = await page.evaluate(() => { const d = __dash, ts = [], canvas = document.getElementById('game'); for (let i = 0; i < 60 * 20 && d.G.state !== 'won'; i++) { const t0 = performance.now(); d.tick(1 / 60); d.render(1 / 60); if (d.G.state === 'run') ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { frames: ts.length, canvas: canvas.width + 'x' + canvas.height, avg: +(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(2), p95: +ts[Math.floor(ts.length * 0.95)].toFixed(2), max: +ts[ts.length - 1].toFixed(2), sprites: d.sprites() }; });
  console.log('frame cost ms', JSON.stringify(cost)); await page.close();
  // 2) the real loop (no test flag): boots, animates, bot plays for 12 s of wall-clock time
  page = await browser.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setViewport(PHONE); await page.goto((await pageUrl(browser)) + '?bot=1'); await page.waitForFunction(() => window.__dash && !document.getElementById('loading'), { timeout: 15000 });
  await page.touchscreen.tap(300, 270);      // PLAY
  const live = await page.evaluate(() => new Promise(res => { const ds = []; let last = 0; const t0 = performance.now(); (function f(ts) { if (last) ds.push(ts - last); last = ts; if (performance.now() - t0 < 30000) requestAnimationFrame(f); else { ds.sort((a, b) => a - b); res({ frames: ds.length, fps: +(1000 / (ds.reduce((a, b) => a + b, 0) / ds.length)).toFixed(1), p99: +ds[Math.floor(ds.length * 0.99)].toFixed(1), worst: +ds[ds.length - 1].toFixed(1), over25ms: ds.filter(d => d > 25).length, state: __dash.G.state, dist: Math.floor(__dash.G.dist), hearts: __dash.G.hearts }); } })(0); }));
  console.log('live 30 s', JSON.stringify(live), 'errors', errs.join('|') || 'none'); await page.close();
  // 3) a long endless run: nothing should pile up
  page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed: 3 });
  await page.evaluate(() => { window.__bot = true; __dash.newRun('endless'); });
  for (let i = 0; i < 12; i++) { const r = await step(page, 30, false); const x = await page.evaluate(() => ({ ents: __dash.G.ents.length, decor: __dash.G.decor.length, rooms: __dash.G.rooms.length, parts: __dash.G.parts.length, pops: __dash.G.pops.length, spr: __dash.sprites(), v: Math.round(__dash.G.speed), room: __dash.G.room.i })); console.log((i + 1) * 30 + 's', JSON.stringify(r), JSON.stringify(x)); if (r.state === 'caught') break; }
  console.log('errors', page.errs.join('|') || 'none'); await page.close();
};
async function pageUrl(browser) { const p = await browser.newPage(); await p.close(); return require('./t').url(); }
