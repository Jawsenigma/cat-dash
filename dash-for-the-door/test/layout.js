const { open, step } = require('./t');
module.exports = async (browser, args) => {
  for (const [seed, day] of [[11, 3], [12, 9], [13, 20]]) {
    const page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed });
    const out = await page.evaluate(day => { const d = __dash; d.SAVE.day = day; window.__bot = true; d.newRun('day'); const seen = new Map();
      for (let i = 0; i < 60 * 80 && d.G.state !== 'won' && d.G.state !== 'caught'; i++) { d.tick(1 / 60); for (const e of d.G.ents) if (e.type !== 'treat' && !seen.has(e)) seen.set(e, { t: e.type === 'gear' ? 'g:' + e.kind : e.type + (e.n ? e.n : ''), m: Math.round(e.x / 60) }); }
      return { base: d.G.base, end: d.G.state, hearts: d.G.hearts, list: [...seen.values()].sort((a, b) => a.m - b.m).map(e => e.t + '@' + e.m).join(' ') }; }, day);
    console.log('day', day, JSON.stringify(out));
    await page.close();
  }
};
