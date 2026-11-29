// Real touch events through the page, in landscape and with the phone held upright (game drawn sideways).
const { open, step, PHONE } = require('./t'); const assert = require('assert');
module.exports = async browser => {
  for (const [name, vp] of [['landscape', PHONE], ['upright', { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ['desktop', { width: 1440, height: 900, deviceScaleFactor: 1 }]]) {
    const page = await open(browser, vp, { seed: 31 });
    const tapL = async (x, y) => { const p = await page.evaluate((x, y) => __dash.toPage(x, y), x, y); if (vp.hasTouch) await page.touchscreen.tap(p[0], p[1]); else await page.mouse.click(p[0], p[1]); };
    const mid = k => page.evaluate(k => { const b = __dash.btn[k]; return [b.x + b.w / 2, b.y + b.h / 2]; }, k);
    const st = () => page.evaluate(() => ({ s: __dash.G.state, p: __dash.G.paused, j: __dash.G.jumps, mode: __dash.G.mode, snd: __dash.G.t }));
    await step(page, 0.3);
    await page.evaluate(() => { window.__mini = 'keys'; });
    let m = await mid('sound'); await tapL(m[0], m[1]); await step(page, 0.1); const s1 = await page.evaluate(() => localStorage.getItem('dash.sound')); assert.strictEqual(s1, 'false', name + ': sound button'); await tapL(m[0], m[1]); await step(page, 0.1);
    m = await mid('play'); await tapL(m[0], m[1]); await step(page, 0.1); assert.strictEqual((await st()).s, 'run', name + ': play button');
    await step(page, 1.5); await tapL(700, 400); await step(page, 0.1); assert.strictEqual((await st()).j, 1, name + ': tap jumps');
    await step(page, 1.0); m = await mid('pause'); await tapL(m[0], m[1]); await step(page, 0.1); assert.strictEqual((await st()).p, true, name + ': pause button'); assert.strictEqual((await st()).j, 1, name + ': pause tap is not a jump');
    const d0 = (await step(page, 1)).dist; assert.strictEqual((await step(page, 1)).dist, d0, name + ': paused game stands still');
    m = await mid('resume'); await tapL(m[0], m[1]); await step(page, 0.1); assert.strictEqual((await st()).p, false, name + ': resume button');
    await page.evaluate(() => { window.__bot = true; }); for (let i = 0; i < 400 && (await st()).s !== 'mini'; i++) await step(page, 0.1, false);
    await page.evaluate(() => { window.__bot = false; }); await step(page, 1.0);
    const key = await page.evaluate(() => { const m = __dash.G.mini; return [(__dash.VW / 2 / 1 ), m.real]; });
    const uf = await page.evaluate(() => { const f = Math.min(1, __dash.VW / 1450); return { f, uw: __dash.VW / f, oy: (780 / f - 780) / 2 }; });
    await tapL((uf.uw / 2 + (key[1] - 1) * 310) * uf.f, (470 + uf.oy) * uf.f); await step(page, 0.05);
    assert.strictEqual(await page.evaluate(() => __dash.G.mini && __dash.G.mini.ok), true, name + ': tapping the real keys wins the doorway game');
    await page.evaluate(() => { window.__bot = true; }); for (let i = 0; i < 1500 && !/won|caught/.test((await st()).s); i++) await step(page, 0.1, false);
    await step(page, 1.0); assert.strictEqual((await st()).s, 'won', name + ': bot finishes the day');
    m = await mid('home'); await tapL(m[0], m[1]); await step(page, 0.1); assert.strictEqual((await st()).s, 'title', name + ': home button');
    m = await mid('endless'); await tapL(m[0], m[1]); await step(page, 0.1); assert.strictEqual((await st()).mode, 'endless', name + ': endless button');
    if (!vp.hasTouch) { await page.keyboard.press('Space'); await step(page, 1.6); await page.keyboard.press('Space'); await step(page, 0.1); assert.ok((await st()).j >= 1, 'space bar jumps'); await page.keyboard.press('Escape'); await step(page, 0.1); assert.strictEqual((await st()).p, true, 'escape pauses'); }
    console.log(name, 'taps ok', page.errs.join('|')); await page.close();
  }
};
