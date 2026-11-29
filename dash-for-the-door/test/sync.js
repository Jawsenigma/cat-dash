// The game's own score client talking to apps-script/Code.gs (run against an in-memory sheet), through real fetch calls.
const { open, step, PHONE } = require('./t'); const assert = require('assert'); const fs = require('fs'), path = require('path');
const { makeEnv } = require('./gs_mock');
const EXEC = 'https://script.google.com/macros/s/TEST/exec';
module.exports = async browser => {
  let E = makeEnv(), mode = 'ok', calls = [];
  const wire = async page => {
    await page.setRequestInterception(true);
    page.on('request', req => {
      const u = req.url();
      if (u.endsWith('/config.js')) return req.respond({ status: 200, contentType: 'text/javascript', body: 'window.DASH_CONFIG = { scoreUrl: "' + EXEC + '", startCats: 1, startBethany: 1, startDay: 3 };' });
      if (u.startsWith(EXEC)) {
        const p = Object.fromEntries(new URL(u).searchParams); calls.push(p.a);
        if (mode === 'down') return req.abort('internetdisconnected');
        const out = E.get(p);                                   // the sheet is updated...
        if (mode === 'lost') return req.abort('connectionreset'); // ...but the reply never arrives
        if (mode === 'html') return req.respond({ status: 200, contentType: 'text/html', body: '<html>Sign in</html>' });
        return req.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(out) });
      }
      req.continue();
    });
  };
  const settle = page => page.waitForFunction(() => !__dash.Scores.busy, { timeout: 5000 });
  const finish = (page, mode, result, dist, treats) => page.evaluate((mode, result, dist, treats) => { const d = __dash; d.newRun(mode); d.G.dist = dist; d.G.treats = treats; d.endRun(result); }, mode, result, dist, treats);
  const save = page => page.evaluate(() => Object.assign({}, __dash.SAVE, { online: __dash.Scores.online, pending: __dash.SAVE.pending.length }));

  // a) new phone, new sheet
  let page = await open(browser, PHONE, { before: wire }); await settle(page);
  let s = await save(page); assert.deepStrictEqual([s.cats, s.beth, s.day, s.online], [1, 1, 3, true], 'fresh start');
  await finish(page, 'day', 'won', 750, 60); await settle(page); s = await save(page);
  assert.deepStrictEqual([s.cats, s.beth, s.day, s.best, s.treats, s.pending], [1, 2, 4, 750, 60, 0], 'a win reaches the sheet'); assert.deepStrictEqual(E.get({}), { ok: true, cats: 1, bethany: 2, day: 4, best: 750, treats: 60, runs: 1 });
  // b) no connection: the run waits on the phone, then goes up once
  mode = 'down'; await finish(page, 'day', 'caught', 300, 20); await settle(page); s = await save(page);
  assert.deepStrictEqual([s.cats, s.beth, s.day, s.pending, s.online], [2, 2, 5, 1, false], 'offline run kept locally'); assert.strictEqual(E.get({}).runs, 1);
  mode = 'ok'; await page.evaluate(() => __dash.goTitle()); await settle(page); s = await save(page);
  assert.deepStrictEqual([s.cats, s.beth, s.day, s.pending, s.online], [2, 2, 5, 0, true], 'offline run sent later'); assert.deepStrictEqual(E.get({}), { ok: true, cats: 2, bethany: 2, day: 5, best: 750, treats: 80, runs: 2 });
  // c) the sheet got the run but the reply was lost: the retry must not count it twice
  mode = 'ok'; await page.evaluate(() => { __dash.Scores.busy = true; });   // hold the automatic sync so the first attempt can be made to fail
  await finish(page, 'endless', 'caught', 1300, 150); mode = 'lost'; await page.evaluate(() => { __dash.Scores.busy = false; return __dash.Scores.sync(); }); s = await save(page);
  assert.strictEqual(s.pending, 1, 'still waiting after a lost reply');
  mode = 'ok'; await page.evaluate(() => __dash.Scores.sync()); await settle(page); s = await save(page);
  assert.deepStrictEqual([s.pending, s.best, s.treats], [0, 1300, 230]); assert.deepStrictEqual(E.get({}), { ok: true, cats: 2, bethany: 2, day: 5, best: 1300, treats: 230, runs: 3 }, 'counted once');
  // d) a sign-in page instead of JSON (wrong deployment access): stays playable, marked offline
  mode = 'html'; await page.evaluate(() => __dash.Scores.sync()); await settle(page); assert.strictEqual((await save(page)).online, false);
  mode = 'ok'; await page.close();
  // e) a second device picks up the season from the sheet
  page = await open(browser, { width: 1440, height: 900, deviceScaleFactor: 1 }, { before: wire }); await settle(page); s = await save(page);
  assert.deepStrictEqual([s.cats, s.beth, s.day, s.best, s.online], [2, 2, 5, 1300, true], 'second device adopts the sheet'); await page.close();
  // f) runs played before the sheet was connected seed a brand-new sheet, without double-counting a run that is still waiting
  E = makeEnv(); mode = 'down';
  page = await open(browser, PHONE, { before: async p => { await wire(p); await p.evaluateOnNewDocument(() => { try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('dash.save', JSON.stringify({ cats: 3, beth: 4, day: 8, best: 900, treats: 300, runs: 6, pending: [] })); } } catch (e) {} }); }, clear: false });
  await settle(page); await finish(page, 'day', 'won', 750, 40); await settle(page); s = await save(page); assert.deepStrictEqual([s.cats, s.beth, s.day, s.pending], [3, 5, 9, 1]);
  mode = 'ok'; await page.evaluate(() => __dash.Scores.sync()); await settle(page); s = await save(page);
  assert.deepStrictEqual([s.cats, s.beth, s.day, s.best, s.treats, s.pending], [3, 5, 9, 900, 340, 0]); assert.deepStrictEqual(E.get({}), { ok: true, cats: 3, bethany: 5, day: 9, best: 900, treats: 340, runs: 7 }, 'seed then run');
  console.log('score sync ok;', calls.length, 'calls;', page.errs.filter(e => !/Failed to load resource|net::ERR/.test(e)).join('|')); await page.close();
};
