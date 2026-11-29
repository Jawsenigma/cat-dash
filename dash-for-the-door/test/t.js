// Headless-Chrome test driver. Usage: node test/t.js <scenario>
const puppeteer = require('puppeteer-core'), path = require('path'), fs = require('fs');
const http = require('http'), SITE = path.join(__dirname, '..', 'site');
const TYPES = { html: 'text/html', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
// the site is served over http, the way GitHub Pages will serve it
const server = http.createServer((q, r) => { const f = path.join(SITE, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e || f.indexOf(SITE) !== 0) { r.writeHead(404); r.end('not found'); } else { r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); } }); });
let URL = '';
const listen = () => new Promise(res => server.listen(0, '127.0.0.1', () => { URL = 'http://127.0.0.1:' + server.address().port + '/?test=1'; res(); }));
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
async function open(browser, vp, extra) {
  const page = await browser.newPage(); const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.setViewport(vp);
  if (extra && extra.seed) await page.evaluateOnNewDocument(s => { window.__seed = s; }, extra.seed);
  if (extra && extra.clear !== false) await page.evaluateOnNewDocument(() => { try { if (!sessionStorage.getItem('k')) { localStorage.clear(); sessionStorage.setItem('k', '1'); } } catch (e) {} });
  if (extra && extra.before) await extra.before(page);
  await page.goto(URL + (extra && extra.q ? extra.q : '')); await page.waitForFunction(() => window.__dash && !document.getElementById('loading'), { timeout: 15000 });
  page.errs = errs; return page;
}
const step = (page, secs, render) => page.evaluate((secs, render) => { const d = window.__dash; let n = Math.round(secs * 60); for (let i = 0; i < n; i++) d.tick(1 / 60); if (render !== false) d.render(1 / 60); return { state: d.G.state, dist: Math.floor(d.G.dist), hearts: d.G.hearts, treats: d.G.treats }; }, secs, render);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
const PHONE = { width: 844, height: 390, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
module.exports = { open, step, shot, PHONE, OUT, puppeteer, url: () => URL.replace('?test=1', '') };
if (require.main === module) (async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  await listen();
  try { await require('./' + process.argv[2])(browser, process.argv.slice(3)); } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
