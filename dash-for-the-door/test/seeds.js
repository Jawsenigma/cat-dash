// Many bot runs with different room layouts: is every layout winnable, and do the cats actually bite?
const { open, step, PHONE } = require('./t');
module.exports = async (browser, args) => {
  const n = +(args[0] || 12), rows = [];
  for (let seed = 1; seed <= n; seed++) {
    for (const who of ['bot', 'idle']) {
      if (who === 'idle' && seed > 4) continue;
      const page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed: seed * 7919 });
      await page.evaluate((who, day) => { window.__bot = who === 'bot'; __dash.SAVE.day = day; __dash.G.log = []; __dash.newRun('day'); __dash.G.log = []; }, who, 3 + (seed % 5) * 3);
      let r, t = 0; for (let i = 0; i < 400; i++) { r = await step(page, 0.5, false); t += 0.5; if (r.state === 'won' || r.state === 'caught') break; }
      const x = await page.evaluate(() => ({ log: __dash.G.log, minis: __dash.G.minis, day: __dash.G.dayPlayed }));
      rows.push({ seed, who, day: x.day, end: r.state, secs: t, dist: r.dist, hearts: r.hearts, treats: r.treats, hits: x.log.map(h => h.why + '@' + h.at).join(' '), err: page.errs.join('|') });
      await page.close();
    }
  }
  for (const r of rows) console.log(JSON.stringify(r));
  const bots = rows.filter(r => r.who === 'bot');
  console.log('BOT wins', bots.filter(r => r.end === 'won').length + '/' + bots.length, 'clean', bots.filter(r => !r.hits).length, 'avg secs', (bots.reduce((a, r) => a + r.secs, 0) / bots.length).toFixed(1));
};
