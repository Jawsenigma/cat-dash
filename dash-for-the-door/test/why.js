const { open, step } = require('./t');
module.exports = async (browser, args) => {
  for (let seed = 1; seed <= 10; seed++) {
    const page = await open(browser, { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { seed: seed * 104729 });
    await page.evaluate(day => { window.__bot = true; __dash.SAVE.day = day; __dash.newRun('day'); __dash.G.log = []; }, 3 + seed);
    let r; for (let i = 0; i < 300; i++) { r = await step(page, 0.5, false); if (r.state === 'won' || r.state === 'caught') break; }
    const log = await page.evaluate(() => __dash.G.log); if (log.length) console.log(seed, JSON.stringify(log));
    await page.close();
  }
};
