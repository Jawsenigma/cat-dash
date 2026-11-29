// A late, human-ish test player: how many day runs does it win, and what catches it?
const { open, step } = require('./t');
module.exports = async (browser, args) => {
  for (const late of (args.length ? args.map(Number) : [0.1, 0.18, 0.26])) {
    let wins = 0, n = 10, why = {}, hearts = 0;
    for (let seed = 1; seed <= n; seed++) {
      const page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed: seed * 104729 });
      await page.evaluate((late, day) => { window.__bot = true; window.__sloppy = late; __dash.SAVE.day = day; __dash.newRun('day'); __dash.G.log = []; }, late, 3 + seed);
      let r; for (let i = 0; i < 300; i++) { r = await step(page, 0.5, false); if (r.state === 'won' || r.state === 'caught') break; }
      if (r.state === 'won') { wins++; hearts += r.hearts; }
      for (const h of await page.evaluate(() => __dash.G.log)) why[h.why] = (why[h.why] || 0) + 1;
      await page.close();
    }
    console.log('late up to ' + late * 1000 + ' ms: wins ' + wins + '/' + n, 'hearts left on wins', (hearts / Math.max(1, wins)).toFixed(1), 'hits', JSON.stringify(why));
  }
};
