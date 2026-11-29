// ---- main loop, taps, boot ----
function goTitle() { G.state = 'title'; G.paused = false; G.mini = null; G.exit = null; Sound.music(false); Scores.sync(); }
function handleTap(tp) {
  const x = tp.x, y = tp.y;
  if (G.paused) {
    if (tp.pause || inBox(btn.resume, x, y, 12) || tp.key) { G.paused = false; if (G.state === 'run') Sound.music(true); }
    else if (inBox(btn.psound, x, y, 10)) Sound.toggle();
    else if (inBox(btn.quit, x, y, 10)) goTitle();
    return;
  }
  switch (G.state) {
    case 'title':
      if (inBox(btn.endless, x, y, 8)) { Sound.play('tap'); newRun('endless'); }
      else if (inBox(btn.sound, x, y, 8)) { Sound.toggle(); Sound.play('tap'); }
      else if (inBox(btn.play, x, y, 14) || tp.key) { Sound.play('tap'); goFull(); newRun('day'); }
      break;
    case 'run':
      if (tp.pause || (!tp.key && inBox(btn.pause, x, y))) { G.paused = true; Sound.music(false); }
      else if (!G.exit) G.buf = 0.14;
      break;
    case 'mini': if (!tp.pause) miniTap(x, y); break;
    case 'won': case 'caught':
      if (G.endT < 0.7) break;
      if (inBox(btn.next, x, y, 12) || tp.key) { Sound.play('tap'); newRun(G.mode); }
      else if (inBox(btn.alt, x, y, 10)) { Sound.play('tap'); if (G.mode === 'day') newRun('endless'); else goTitle(); }
      else if (inBox(btn.home, x, y, 10)) { Sound.play('tap'); goTitle(); }
      break;
  }
}
// Android can go properly full screen from a tap; iPhone cannot, so it uses the Home Screen icon instead
function goFull() {
  if (!coarse || isIOS || standalone || TEST) return;
  try { const el = document.documentElement, p = el.requestFullscreen && el.requestFullscreen(); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* not supported */ } }).catch(() => {}); } catch (e) { /* not allowed here */ }
}
// a simple player used for automated testing and the ?bot=1 demo
// window.__react (seconds) limits the test player to what a person could do: it only knows about a cat once it has been on screen that long
function seen(o, wx) { const R = window.__react; if (!R) return true; if (o.seenT === undefined) { if (sx(wx) < WV - 10) o.seenT = G.t; return false; } return G.t - o.seenT >= R; }
function botThink() {
  if (G.state !== 'run' || !G.ground || G.exit || G.buf > 0) return false;
  const b = bethX(), v = G.speed;
  for (const e of G.ents) {
    if (e.type === 'floppy' && !e.land && (e.st === 'hover' || e.st === 'down') && seen(e, e.x) && e.x > b - 110 && e.x < b + v * 0.75 + 110) return false;
    if (e.type === 'macy' && G.gear.phones <= 0) for (const w of e.waves) if (w.high && !w.dead && !w.hit && seen(w, w.x) && w.x > b - 70 && w.x < b + (v + 300) * 0.75 + 70) return false;
  }
  for (const e of G.ents) {
    if (e.type === 'simba' && !e.gone && !e.hit) { const d = e.x - b; if (d > 60 && d < 0.645 * (v + (e.rolling ? ROLL : 0)) - 96 && seen(e, e.x)) return true; }
    else if (e.type === 'floppy' && e.land && (e.st === 'down' || e.st === 'floor') && !e.hit && G.gear.box <= 0) { const d = e.x - b; if (d > 60 && d < 0.645 * v - 114 && seen(e, e.x)) return true; }
    else if (e.type === 'saki' && e.st === 'pounce' && !e.hit && e.fake) { const d = e.px - b; if (G.gear.boots < 0.5 && seen(e, e.px) && ((e.ph === 1 && d > 0 && d < 0.64 * v - 80) || (e.ph === 2 && d > 0 && d < 0.63 * (v + LUNGE) - 80))) return true; }
    else if (e.type === 'saki' && e.st === 'pounce' && !e.hit) { const d = e.px - b, c = v + 300; if (d > 0 && d < 0.63 * c - 80 && G.gear.boots < d / c + 0.15 && seen(e, e.px)) return true; }
    else if (e.type === 'macy') { for (const w of e.waves) if (!w.hit && !w.dead && !w.high) { const d = w.x - b, c = v + 300; if (d > 0 && d < 0.6 * c - 38 && G.gear.phones < d / c + 0.15 && seen(w, w.x)) return true; } }
    else if (e.type === 'gear' && !e.got && e.h > 400) { const d = e.x - b; if (d > v * 0.2 && d < v * 0.36 && seen(e, e.x)) return true; }
  }
  const k = G.cali && G.cali.keys; if (k && k.high) { const eta = (k.s - BX) / k.vs; if (eta > 0.12 && eta < 0.36) return true; }
  return false;
}
const BOT = /[?&]bot=1/.test(location.search);
// window.__sloppy (seconds) makes the test player late by a random amount, to see how forgiving the timing is
let botWait = -1;
function botStep(dt) {
  if (window.__react) for (const e of G.ents) { if (e.type === 'macy') for (const w of e.waves) seen(w, w.x); else if (e.type !== 'saki') seen(e, e.x); else if (e.st === 'pounce') seen(e, e.px); }
  if (botWait >= 0) { botWait -= dt; if (botWait < 0) { botWait = -1; if (G.ground && !G.exit) G.buf = 0.14; } return; }
  if (botThink()) { if (window.__sloppy) botWait = Math.random() * window.__sloppy; else G.buf = 0.14; }
}
function tick(dt) {
  G.t += dt; BX = clamp(WV * 0.2, 330, 470) + inset.l / Z * 0.5;
  while (input.taps.length) handleTap(input.taps.shift());
  if (G.paused) return;
  if (G.state === 'run') {
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < n && G.state === 'run'; i++) { if (BOT || window.__bot) botStep(dt / n); updateRun(dt / n); }
  } else if (G.state === 'mini') { if ((BOT || window.__bot) && G.mini) botMini(); updateMini(dt); }
  else if (G.state !== 'title') G.endT += dt;
}
function botMini() {
  const m = G.mini; if (m.phase !== 'play' || m.ok !== null) return; const cx = UW / 2;
  if (window.__botFail) return;
  if (m.kind === 'keys' && m.t > 0.4) miniHit(cx + (m.real - 1) * 310, 470);
  else if (m.kind === 'box') m.tx = m.cat === undefined ? m.fx : m.cat;
  else if (m.kind === 'treats' && Math.floor(m.t * 12) !== Math.floor((m.t - 1 / 60) * 12)) miniHit(cx, 400);
  else if (m.kind === 'phones' && Math.abs(m.pos - m.zone) < 0.04) miniHit(cx, 400);
  else if (m.kind === 'boots' && m.t > 0.3) { miniHit(cx - 240, 470); if (m.t > 0.6) miniHit(cx + 240, 470); }
}
function render(dt) {
  applyTransform();
  if (G.state === 'title') { drawTitle(); return; }
  const live = !G.paused && G.state === 'run';
  ctx.save(); if (G.shake > 0) ctx.translate(Math.sin(G.t * 80) * 11 * G.shake / 0.35, Math.cos(G.t * 64) * 7 * G.shake / 0.35);
  worldOn(); drawWorld(); drawBeth(); drawFx(); ctx.restore(); ctx.restore();
  drawMacy(); drawHUD(); drawBanner();
  if (G.state === 'mini') drawMini();
  if (G.state === 'won' || G.state === 'caught') drawResult();
  if (G.paused) drawPause();
}
let lastTs = 0;
function frame(ts) { const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) || 0.016; lastTs = ts; tick(dt); render(dt); requestAnimationFrame(frame); }

window.addEventListener('resize', layout); window.addEventListener('orientationchange', () => setTimeout(layout, 250));
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'run' && !G.paused) { G.paused = true; Sound.music(false); } });
window.__dash = { G, SAVE, Scores, tick, render, layout, newRun, goTitle, endRun, input, botThink, btn, toPage: (x, y) => rotated ? [pageW - offY - y * pageScale, offX + x * pageScale] : [offX + x * pageScale, offY + y * pageScale], get VW() { return VW; }, get rotated() { return rotated; }, sprites: () => sprites.size, toLogical };

(async function boot() {
  layout();
  const want = ['400 40px "Anton"', '700 40px "Poppins"', 'italic 700 40px "Poppins"', '500 40px "Poppins"', '900 40px "Noto Sans CJK JP"'];
  try { await Promise.race([Promise.all(want.map(f => document.fonts.load(f, 'Aあ玄'))), new Promise(r => setTimeout(r, 4000))]); } catch (e) { /* fall back to system fonts */ }
  const el = document.getElementById('loading'); if (el) el.remove();
  layout(); Scores.sync();
  if (!TEST) requestAnimationFrame(t => { lastTs = t; requestAnimationFrame(frame); }); else render(0);
})();
