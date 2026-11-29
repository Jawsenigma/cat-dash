const { open, PHONE } = require('./t');
module.exports = async browser => {
  const page = await open(browser, PHONE, { seed: 9 });
  await page.evaluate(() => { window.__bot = true; __dash.newRun('day'); });
  const out = await page.evaluate(() => { const d = __dash, slow = []; let spr = d.sprites();
    for (let i = 0; i < 60 * 70 && d.G.state !== 'won'; i++) { const t0 = performance.now(); d.tick(1 / 60); const t1 = performance.now(); d.render(1 / 60); const t2 = performance.now(); const n = d.sprites();
      if (t2 - t0 > 8) slow.push({ i, st: d.G.state, tick: +(t1 - t0).toFixed(1), draw: +(t2 - t1).toFixed(1), newSpr: n - spr, mini: d.G.mini && d.G.mini.kind, banner: !!d.G.banner, pops: d.G.pops.length }); spr = n; }
    return slow; });
  for (const s of out) console.log(JSON.stringify(s));
};
