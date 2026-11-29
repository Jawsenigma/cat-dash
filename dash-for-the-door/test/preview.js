// The single-file preview inside a sandboxed frame without storage access, the way an embedded viewer runs it.
const http = require('http'), fs = require('fs'), path = require('path'); const { shot } = require('./t');
module.exports = async browser => {
  const dir = path.join(__dirname, '..', 'preview');
  const srv = http.createServer((q, r) => { if (q.url.startsWith('/wrap')) { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!DOCTYPE html><body style="margin:0;background:#888"><div style="height:60px"></div><iframe sandbox="allow-scripts" src="/index.html?test=1" style="border:0;width:100vw;height:calc(100vh - 60px);display:block"></iframe>'); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(fs.readFileSync(path.join(dir, 'index.html'))); } });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const base = 'http://127.0.0.1:' + srv.address().port;
  for (const [name, vp] of [['phone_upright', { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ['phone_sideways', { width: 844, height: 390, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ['desktop_panel', { width: 900, height: 700, deviceScaleFactor: 2 }]]) {
    const page = await browser.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.setViewport(vp); await page.goto(base + '/wrap'); const frame = page.frames().find(f => f.url().includes('index.html'));
    await frame.waitForFunction(() => window.__dash && !document.getElementById('loading'), { timeout: 15000 });
    const info = await frame.evaluate(() => { let ls = 'ok'; try { localStorage.getItem('x'); } catch (e) { ls = 'blocked'; } const d = __dash; for (let i = 0; i < 30; i++) d.tick(1 / 60); d.render(0); return { ls, fonts: [...document.fonts].filter(f => f.status === 'loaded').length, VW: Math.round(d.VW), rot: d.rotated }; });
    await shot(page, 'P_' + name + '_title');
    const p = await frame.evaluate(() => { const b = __dash.btn.play; return __dash.toPage(b.x + b.w / 2, b.y + b.h / 2); });
    if (vp.hasTouch) await page.touchscreen.tap(p[0], p[1] + 60); else await page.mouse.click(p[0], p[1] + 60);
    const r = await frame.evaluate(() => { const d = __dash; window.__bot = true; for (let i = 0; i < 60 * 90 && !/won|caught/.test(d.G.state); i++) { d.tick(1 / 60); if (i === 300) d.render(0); } const mid = d.G.state; d.render(0); return { started: d.G.runT > 0, end: d.G.state, dist: Math.floor(d.G.dist), save: d.SAVE.beth }; });
    await shot(page, 'P_' + name + '_end');
    console.log(name, JSON.stringify(info), JSON.stringify(r), 'errors:', errs.join('|') || 'none'); await page.close();
  }
  srv.close();
};
