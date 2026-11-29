// Screenshots of each new cat power in the endless run.
const { open, step, shot, PHONE } = require('./t');
module.exports = async browser => {
  const page = await open(browser, PHONE, { seed: 2718 });
  await page.evaluate(() => { window.__bot = true; __dash.newRun('endless'); __dash.G.log = []; });
  const on = (lo, hi) => `(x => x - __dash.G.camX > ${lo} && x - __dash.G.camX < ${hi})`;
  const want = {
    lap2: `__dash.G.banner && /LAP 2/.test(__dash.G.banner.a) && __dash.G.banner.t > 0.6`,
    roll: `__dash.G.ents.some(e => e.type === 'simba' && e.rolling && !e.gone && ${on(900, 1500)}(e.x))`,
    hold: `__dash.G.ents.some(e => e.type === 'saki' && e.fake && e.st === 'pounce' && e.ph === 1 && ${on(700, 1900)}(e.px))`,
    lunge: `__dash.G.ents.some(e => e.type === 'saki' && e.fake && e.st === 'pounce' && e.ph === 2 && ${on(500, 1900)}(e.px))`,
    high: `__dash.G.ents.some(e => e.type === 'macy' && e.waves.some(w => w.high && ${on(800, 1500)}(w.x)))`,
    floor: `__dash.G.ents.some(e => e.type === 'floppy' && e.st === 'floor' && ${on(900, 1600)}(e.x))`,
    team: `__dash.G.ents.some(e => e.type === 'floppy' && e.team && e.st === 'hover' && ${on(700, 1700)}(e.x))`,
    lap7: `__dash.G.banner && /LAP 7/.test(__dash.G.banner.a) && __dash.G.banner.t > 0.6`,
  }, got = {};
  for (let i = 0; i < 9000 && Object.keys(got).length < Object.keys(want).length; i++) {
    const r = await step(page, 0.05, false); if (r.state === 'caught') break;
    const hit = await page.evaluate(w => Object.keys(w).filter(k => eval(w[k])), Object.fromEntries(Object.entries(want).filter(([k]) => !got[k])));
    for (const k of hit) { got[k] = 1; await step(page, 0.0001); await shot(page, 'W_' + k); }
  }
  console.log('got', Object.keys(got).join(' '), '| missing', Object.keys(want).filter(k => !got[k]).join(' ') || 'none', '| hits', JSON.stringify(await page.evaluate(() => __dash.G.log.length)), page.errs.join('|'));
};
