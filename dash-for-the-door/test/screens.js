// Screenshots of every screen and special moment, on several devices.
const { open, step, shot, PHONE } = require('./t');
const run = (page, mode, bot) => page.evaluate((mode, bot) => { window.__bot = bot; __dash.newRun(mode); }, mode, bot !== false);
async function until(page, cond, max, render) { for (let i = 0; i < (max || 90) * 10; i++) { await step(page, 0.1, false); if (await page.evaluate(cond)) { if (render !== false) await step(page, 0.0001); return true; } } return false; }
module.exports = async (browser, args) => {
  const only = args[0];
  const sets = {
    async moments() {
      const page = await open(browser, PHONE, { seed: 4242 });
      await page.addStyleTag({ content: '#safe{padding:0 59px 21px 59px !important}' }); await page.evaluate(() => __dash.layout());   // an iPhone's notch and home bar
      await step(page, 0.6); await shot(page, 'A0_title_notch');
      await run(page, 'day');
      const want = {
        floppy: () => __dash.G.ents.some(e => e.type === 'floppy' && e.st === 'hover' && Math.abs(e.x - (__dash.G.camX + 456)) < 260),
        macy: () => __dash.G.ents.some(e => e.type === 'macy' && e.waves.some(w => w.x - __dash.G.camX > 700 && w.x - __dash.G.camX < 1500)),
        saki: () => __dash.G.ents.some(e => e.type === 'saki' && e.st === 'pounce' && e.px - __dash.G.camX < 1500 && e.px - __dash.G.camX > 800),
        simba: () => __dash.G.ents.some(e => e.type === 'simba' && e.x - __dash.G.camX > 560 && e.x - __dash.G.camX < 700 && !__dash.G.ground),
        cali: () => __dash.G.cali && __dash.G.cali.st === 'fumble' && __dash.G.cali.t > 0.9,
        gear: () => __dash.G.ents.some(e => e.type === 'gear' && !e.got && e.x - __dash.G.camX > 800 && e.x - __dash.G.camX < 1200),
        warn: () => __dash.G.ents.some(e => e.type === 'finale' && e.st === 'warn' && e.t > 0.5),
        reflect: () => __dash.G.ents.some(e => e.type === 'finale' && e.st === 'reflect' && e.t > 0.3),
        exit: () => !!__dash.G.exit && __dash.G.exit.t > 0.5,
      }, got = {};
      for (let i = 0; i < 1400; i++) {
        const r = await step(page, 0.05, false);
        for (const k in want) if (!got[k] && await page.evaluate(want[k])) { got[k] = 1; await step(page, 0.0001); await shot(page, 'A1_' + k); }
        if (r.state === 'won' || r.state === 'caught') break;
      }
      console.log('moments', Object.keys(got).join(' '), 'missing', Object.keys(want).filter(k => !got[k]).join(' '));
      await page.close();
    },
    async minis() {
      for (const kind of ['keys', 'box', 'treats', 'phones', 'boots']) {
        const page = await open(browser, PHONE, { seed: 77 });
        await page.evaluate(k => { window.__mini = k; }, kind); await run(page, 'day');
        await until(page, () => __dash.G.state === 'mini', 60, false); await step(page, 0.4); await shot(page, 'B_' + kind + '_0intro');
        await page.evaluate(() => { window.__botFail = true; }); await step(page, 1.9); await shot(page, 'B_' + kind + '_1play');
        if (kind === 'keys' || kind === 'boots') { await page.evaluate(() => { window.__botFail = false; }); await until(page, () => __dash.G.mini && __dash.G.mini.phase === 'done', 10, false); await step(page, 0.5); await shot(page, 'B_' + kind + '_2nice'); }
        else { await until(page, () => __dash.G.mini && __dash.G.mini.phase === 'done', 10, false); await step(page, 0.5); await shot(page, 'B_' + kind + '_2fail'); }
        console.log(kind, page.errs.join('|')); await page.close();
      }
    },
    async states() {
      let page = await open(browser, PHONE, { seed: 5 });
      await run(page, 'day', false); await until(page, () => __dash.G.hearts === 2, 30, false); await step(page, 0.25); await shot(page, 'C_hit');
      await until(page, () => __dash.G.state === 'caught', 60, false); await step(page, 1.3); await shot(page, 'C_caught_day');
      console.log('after caught', JSON.stringify(await page.evaluate(() => __dash.SAVE)));
      await run(page, 'endless'); await step(page, 9, false); await page.evaluate(() => { __dash.G.paused = true; }); await step(page, 0.1); await shot(page, 'C_pause');
      await page.evaluate(() => { __dash.G.paused = false; }); await until(page, () => __dash.G.dist > 800, 120, false); await step(page, 0.2); await shot(page, 'C_endless_lap2');
      await page.evaluate(() => { window.__bot = false; }); await until(page, () => __dash.G.state === 'caught', 60, false); await step(page, 1.3); await shot(page, 'C_caught_endless');
      console.log('after endless', JSON.stringify(await page.evaluate(() => __dash.SAVE)), page.errs.join('|')); await page.close();
    },
    async devices() {
      const devs = { portrait: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, desktop: { width: 1440, height: 900, deviceScaleFactor: 1 }, laptop169: { width: 1536, height: 864, deviceScaleFactor: 1.25 }, ipad: { width: 1024, height: 768, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, se: { width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
      for (const name in devs) {
        const page = await open(browser, devs[name], { seed: 99 });
        if (name === 'portrait') { await page.addStyleTag({ content: '#safe{padding:59px 0 34px 0 !important}' }); await page.evaluate(() => __dash.layout()); }
        await step(page, 0.6); await shot(page, 'D_' + name + '_0title');
        await run(page, 'day'); await step(page, 1.0); await shot(page, 'D_' + name + '_1start');
        await until(page, () => __dash.G.ents.some(e => e.type === 'floppy' && e.st === 'hover' && Math.abs(e.x - __dash.G.camX - 420) < 500), 40); await shot(page, 'D_' + name + '_2floppy');
        await until(page, () => __dash.G.state === 'mini', 40, false); await step(page, 1.5); await shot(page, 'D_' + name + '_3mini');
        await until(page, () => __dash.G.state === 'won' || __dash.G.state === 'caught', 120, false); await step(page, 1.3); await shot(page, 'D_' + name + '_4end');
        console.log(name, JSON.stringify(await page.evaluate(() => ({ VW: Math.round(__dash.VW), rot: __dash.rotated, st: __dash.G.state }))), page.errs.join('|')); await page.close();
      }
    },
  };
  for (const k in sets) if (!only || only === k) await sets[k]();
};
