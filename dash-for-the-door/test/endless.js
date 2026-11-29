// Endless run: how far does a perfect test player get, and a late (human-ish) one? What catches them?
const { open, step } = require('./t');
module.exports = async (browser, args) => {
  const lates = args.length ? args.map(Number) : [0, 0.15, 0.25];
  for (const late of lates) for (let seed = 1; seed <= 3; seed++) {
    const page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed: seed * 6151 });
    await page.evaluate((late, react) => { window.__bot = true; window.__sloppy = late; window.__react = react; __dash.newRun('endless'); __dash.G.log = []; }, late, +(process.env.REACT || 0));
    let r, t = 0; for (let i = 0; i < 90; i++) { r = await step(page, 10, false); t += 10; if (r.state === 'caught') break; }
    const x = await page.evaluate(() => ({ log: __dash.G.log.map(h => h.why + '@' + h.at + 'm v' + h.v + (h.near ? ' [' + h.near + ']' : '')), room: __dash.G.room.i, v: Math.round(__dash.G.speed), ents: __dash.G.ents.length, decor: __dash.G.decor.length }));
    console.log('react ' + (process.env.REACT || 0) + ' late ' + late * 1000 + 'ms seed ' + seed + ': ' + r.state + ' after ~' + t + 's, ' + r.dist + ' m, lap ' + (Math.floor(x.room / 4) + 1) + ', speed ' + x.v + ', hearts ' + r.hearts + ', ents ' + x.ents + '/' + x.decor + (page.errs.length ? ' ERR ' + page.errs.join('|') : ''));
    for (const h of x.log.slice(0, late ? 3 : 8)) console.log('    ' + h.slice(0, 230));
    await page.close();
  }
};
