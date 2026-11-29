// Hearts must only ever go down during a run, in both modes.
const { open } = require('./t'); const assert = require('assert');
module.exports = async browser => {
  for (const mode of ['endless', 'day']) for (let seed = 1; seed <= 3; seed++) {
    const page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed: seed * 911 });
    const r = await page.evaluate(mode => { const d = __dash; window.__bot = true; window.__react = 0.6; window.__sloppy = 0.1; d.newRun(mode); let h = 3, up = 0, minis = 0, was = 'run', trail = [3];
      for (let i = 0; i < 60 * 900 && !/won|caught/.test(d.G.state); i++) { d.tick(1 / 60); if (d.G.state === 'mini' && was !== 'mini') minis++; was = d.G.state; if (d.G.hearts > h) up++; if (d.G.hearts !== h) trail.push(d.G.hearts); h = d.G.hearts; }
      return { end: d.G.state, up, minis, trail: trail.join('>'), dist: Math.floor(d.G.dist) }; }, mode);
    assert.strictEqual(r.up, 0, 'a heart came back'); console.log(mode, 'seed', seed, JSON.stringify(r)); await page.close();
  }
};
