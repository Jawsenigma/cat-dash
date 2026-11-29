const { open, step, shot, PHONE } = require('./t');
module.exports = async browser => {
  const page = await open(browser, PHONE);
  await step(page, 0.5); await shot(page, 'title');
  console.log('layout', await page.evaluate(() => ({ VW: __dash.VW, rot: __dash.rotated, fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight + ' ' + f.style) })));
  await page.evaluate(() => { window.__bot = true; __dash.G.log = []; __dash.newRun('day'); __dash.G.log = []; });
  let last = '', shots = 0;
  for (let i = 0; i < 240; i++) {
    const r = await step(page, 0.5, i % 4 === 0);
    const info = await page.evaluate(() => { const G = __dash.G; return { st: G.state, mini: G.mini && G.mini.kind, room: G.room && G.room.type, cali: G.cali && G.cali.st, gear: Object.keys(G.gear).filter(k => G.gear[k] > 0).join('+'), ents: G.ents.length, spr: __dash.sprites() }; });
    const key = info.st + '|' + info.mini + '|' + info.room + '|' + info.cali;
    if (key !== last) { console.log((i * 0.5).toFixed(1) + 's', JSON.stringify(r), JSON.stringify(info)); last = key; if (shots < 14) { await step(page, 0.25); await shot(page, 'run_' + String(shots++).padStart(2, '0') + '_' + info.st + (info.mini ? '_' + info.mini : '') + (info.cali ? '_cali' : '')); } }
    if (r.state === 'won' || r.state === 'caught') { await step(page, 1.2); await shot(page, 'end_' + r.state); break; }
  }
  console.log('hits', JSON.stringify(await page.evaluate(() => __dash.G.log)));
  console.log('save', JSON.stringify(await page.evaluate(() => __dash.SAVE)));
  console.log('errors', page.errs);
};
