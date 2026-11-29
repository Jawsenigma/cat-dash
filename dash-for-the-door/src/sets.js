// Backgrounds and sets.
const L = require('./lib');
const { W, H, OL, ell, fs, rr, line, txt, createCanvas, rnd, lerp } = L;

const FLOOR = 820, GROUND = 935;
const cache = {};
function htLayer(key, col, f, step = 34) {
  if (!cache[key]) {
    const c = createCanvas(W, H), x = c.getContext('2d'); x.fillStyle = col;
    for (let j = 0; j * step * 0.866 < H + step; j++) for (let i = 0; i * step < W + step; i++) {
      const px = i * step + (j % 2) * step / 2, py = j * step * 0.866, r = step * 0.52 * Math.max(0, Math.min(1, f(px / W, py / H)));
      if (r > 0.9) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    }
    cache[key] = c;
  }
  return cache[key];
}
function rays(ctx, cx, cy, rot, col, n = 14, R = 1700, frac = 0.5) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { const a0 = rot + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n * frac; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); ctx.closePath(); ctx.fill(); }
}
function burstBG(ctx, t, kind = 'title') {
  const P = {
    title:  { a: '#ffc41f', b: '#ffa51b', d1: '#ff4f8b', d2: '#ffe873' },
    roll:   { a: '#4a2ea6', b: '#583bbd', d1: '#e0409a', d2: '#6c50cf' },
    orange: { a: '#ffb224', b: '#ff8f1f', d1: '#ffd95e', d2: '#ffd95e' },
    teal:   { a: '#4fd6a8', b: '#3cc496', d1: '#a4f0c8', d2: '#ffe873' },
    gloom:  { a: '#4c5a82', b: '#566692', d1: '#7786b5', d2: '#3d496c' },
    pink:   { a: '#ffd9e6', b: '#ffc7da', d1: '#ffa9c6', d2: '#fff' },
  }[kind];
  ctx.fillStyle = P.a; ctx.fillRect(0, 0, W, H);
  rays(ctx, W / 2, H * 0.52, t * 0.12, P.b, 14);
  ctx.drawImage(htLayer(kind + '1', P.d1, (x, y) => (1.25 - Math.hypot(x - 0, (y - 1) * 0.9) * 1.35) * (kind === 'roll' ? 0.5 : 1)), 0, 0);
  ctx.drawImage(htLayer(kind + '2', kind === 'roll' ? P.d1 : P.d2, (x, y) => 1.1 - Math.hypot(x - 1, y * 0.9) * 1.6), 0, 0);
}
function speedBG(ctx, t, bg = '#2a0f4e', c1 = '#ff3d8b', c2 = '#8a2bd6') {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 1100); g.addColorStop(0, bg); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const n = 46, k = Math.floor(t * 12);
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n + rnd(i) * 0.08, w = 0.012 + rnd(i * 3 + k) * 0.03, r0 = 220 + rnd(i * 7 + k) * 260;
    ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); ctx.lineTo(W / 2 + Math.cos(a - w) * 1500, H / 2 + Math.sin(a - w) * 1500); ctx.lineTo(W / 2 + Math.cos(a + w) * 1500, H / 2 + Math.sin(a + w) * 1500); ctx.closePath();
    ctx.fillStyle = i % 3 ? c1 : '#ff8fbd'; ctx.fill();
  }
}
function nightBG(ctx, t, withStars = true) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#191040'); g.addColorStop(1, '#43207f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(htLayer('night', '#5a34a6', (x, y) => 0.95 - Math.hypot(x * 1.1, (y - 1) * 0.8) * 1.15, 30), 0, 0);
  if (withStars) for (let i = 0; i < 46; i++) { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i)); ctx.globalAlpha = a; ell(ctx, rnd(i) * W, rnd(i + 99) * H * 0.9, 1.5 + rnd(i + 5) * 3, 1.5 + rnd(i + 5) * 3); ctx.fillStyle = '#fff'; ctx.fill(); }
  ctx.globalAlpha = 1;
}

// ---------- furniture ----------
function floorWood(ctx, col = '#c9905f', ln = '#b47d50') {
  ctx.fillStyle = col; ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.strokeStyle = ln; ctx.lineWidth = 4;
  const ys = [FLOOR + 62, FLOOR + 128, FLOOR + 198];
  for (const y of ys) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const rows = [FLOOR, ...ys, H];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const x = (i * 460 + r * 190 + 120) % W; ctx.beginPath(); ctx.moveTo(x, rows[r]); ctx.lineTo(x, rows[r + 1]); ctx.stroke(); }
}
function picture(ctx, x, y, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  rr(ctx, -84, -66, 168, 132, 6); fs(ctx, '#fff', 6); ctx.fillStyle = '#a9d6ee'; ctx.fillRect(-68, -50, 136, 100);
  ctx.fillStyle = '#f6953b'; ell(ctx, 0, 14, 34, 28); ctx.fill(); ctx.beginPath(); ctx.moveTo(-32, 4); ctx.lineTo(-26, -34); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(32, 4); ctx.lineTo(26, -34); ctx.lineTo(4, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function plant(ctx, x, y = FLOOR + 46, s = 1, sway = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const leaf = (a, len, w) => { ctx.save(); ctx.translate(0, -74); ctx.rotate(a + sway * (0.4 + Math.abs(a))); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-w, -len * 0.4, -w * 0.7, -len * 0.9, 0, -len); ctx.bezierCurveTo(w * 0.7, -len * 0.9, w, -len * 0.4, 0, 0); ctx.closePath(); fs(ctx, '#58b06b', 6); ctx.restore(); };
  leaf(-1.0, 150, 44); leaf(1.0, 150, 44); leaf(-0.48, 190, 46); leaf(0.48, 190, 46); leaf(0, 210, 46);
  ctx.beginPath(); ctx.moveTo(-64, -80); ctx.lineTo(64, -80); ctx.lineTo(50, 0); ctx.lineTo(-50, 0); ctx.closePath(); fs(ctx, '#e37b5c', 6);
  ctx.restore();
}
function door(ctx, x, open = 0, o = {}) {
  const y0 = 176, w = 300;
  rr(ctx, x, y0, w, FLOOR - y0 + 6, 16); fs(ctx, '#fff', 6);
  if (open > 0) {
    const g = ctx.createLinearGradient(0, y0, 0, FLOOR); g.addColorStop(0, '#bfe8ff'); g.addColorStop(0.7, '#fff6d6'); g.addColorStop(1, '#ffe9a8');
    ctx.fillStyle = g; ctx.fillRect(x + 22, y0 + 24, w - 44, FLOOR - y0 - 24);
    rr(ctx, x + 22, y0 + 24, w - 44, FLOOR - y0 - 24, 4); ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.stroke();
  }
  const lw = (w - 44) * (1 - open * 0.78), lx = x + w - 22 - lw, sk = open * 26;
  ctx.beginPath(); ctx.moveTo(lx, y0 + 24 + sk); ctx.lineTo(x + w - 22, y0 + 24); ctx.lineTo(x + w - 22, FLOOR); ctx.lineTo(lx, FLOOR + sk * 0.6); ctx.closePath(); fs(ctx, o.col || '#6fa8c9', 6);
  if (lw > 70) {
    ctx.save(); ctx.strokeStyle = '#5b93b5'; ctx.lineWidth = 6;
    rr(ctx, lx + lw * 0.13, y0 + 70 + sk * 0.8, lw * 0.74, 180, 12); ctx.stroke(); rr(ctx, lx + lw * 0.13, y0 + 292 + sk * 0.6, lw * 0.74, 300, 12); ctx.stroke(); ctx.restore();
  }
  ell(ctx, lx + Math.max(16, lw * 0.16), y0 + 372 + sk * 0.6, 19, 19); fs(ctx, '#ffd23f', 6);
  rr(ctx, x + 8, FLOOR - 4, w - 16, 40, 8); fs(ctx, '#9c6a4b', 6);
}
function darkDoor(ctx, x) { rr(ctx, x, 176, 300, FLOOR - 176 + 6, 16); fs(ctx, '#fff', 6); rr(ctx, x + 22, 200, 256, FLOOR - 200, 4); fs(ctx, '#17132e', 6); }
function sideTable(ctx, x, withDish = true, withKeys = true) {
  rr(ctx, x + 16, 700, 22, 156, 6); fs(ctx, '#a86c45', 6); rr(ctx, x + 282, 700, 22, 156, 6); fs(ctx, '#a86c45', 6);
  rr(ctx, x, 676, 320, 34, 12); fs(ctx, '#b47748', 6);
  plant(ctx, x + 56, 676, 0.42);
  if (withDish) { ell(ctx, x + 226, 670, 62, 13); fs(ctx, '#fdfdff', 5); if (withKeys) L.keys(ctx, x + 216, 652, 0.95, 0.5); }
}
function hallway(ctx, o = {}) {
  const { door: dx = null, doorOpen = 0, dark = null, table = null, tableKeys = true, plants = [], pic = null, picTilt = 0, sway = 0, wall = '#f5dfc5' } = o;
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, FLOOR);
  ctx.fillStyle = '#ead7bf'; ctx.fillRect(0, 640, W, FLOOR - 640); ctx.fillStyle = '#d9c5ad'; ctx.fillRect(0, 632, W, 14);
  floorWood(ctx);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, FLOOR - 18, W, 18); ctx.fillStyle = '#b89877'; ctx.fillRect(0, FLOOR - 2, W, 5);
  if (pic !== null) picture(ctx, pic, 372, picTilt);
  if (dark !== null) darkDoor(ctx, dark);
  if (dx !== null) door(ctx, dx, doorOpen);
  if (table !== null) sideTable(ctx, table, true, tableKeys);
  for (const px of plants) plant(ctx, px, FLOOR + 46, 1, sway);
}
function windowFrame(ctx, x, y, w, h, sky) {
  rr(ctx, x - 14, y - 14, w + 28, h + 28, 10); fs(ctx, '#fff', 6);
  sky(x, y, w, h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  rr(ctx, x, y, w, h, 2); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke();
  for (const sd of [0, 1]) { ctx.beginPath(); const cx = sd ? x + w + 20 : x - 20, d = sd ? -1 : 1; ctx.moveTo(cx, y - 26); ctx.lineTo(cx + d * 78, y - 26); ctx.quadraticCurveTo(cx + d * 40, y + h * 0.6, cx + d * 26, y + h + 30); ctx.lineTo(cx, y + h + 30); ctx.closePath(); fs(ctx, '#f78fb8', 6); }
}
function office(ctx, o = {}) {
  ctx.fillStyle = '#dde7f6'; ctx.fillRect(0, 0, W, FLOOR); ctx.fillStyle = '#ccd8ec'; ctx.fillRect(0, 640, W, FLOOR - 640); ctx.fillStyle = '#bccae2'; ctx.fillRect(0, 632, W, 14);
  floorWood(ctx); ctx.fillStyle = '#fff'; ctx.fillRect(0, FLOOR - 18, W, 18); ctx.fillStyle = '#b89877'; ctx.fillRect(0, FLOOR - 2, W, 5);
  windowFrame(ctx, 150, 150, 340, 380, (x, y, w, h) => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#9fd8ff'); g.addColorStop(1, '#fff3c9'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); const s = ctx.createRadialGradient(x + w / 2, y + h * 0.45, 10, x + w / 2, y + h * 0.45, 150); s.addColorStop(0, 'rgba(255,246,170,1)'); s.addColorStop(1, 'rgba(255,246,170,0)'); ctx.fillStyle = s; ctx.fillRect(x, y, w, h); });
  picture(ctx, 1640, 330);
  const dx = o.desk === undefined ? 960 : o.desk;
  rr(ctx, dx + 20, 716, 22, 146, 6); fs(ctx, '#a86c45', 6); rr(ctx, dx + 378, 716, 22, 146, 6); fs(ctx, '#a86c45', 6);
  rr(ctx, dx, 690, 420, 34, 12); fs(ctx, '#b47748', 6);
}
function bed(ctx, bx, o = {}) {   // bx = left edge; bed is 920 wide, head on the right
  const { lump = 0, dim = false } = o;
  rr(ctx, bx + 20, FLOOR - 8, 26, 44, 6); fs(ctx, '#7a4e3a', 6); rr(ctx, bx + 850, FLOOR - 8, 26, 44, 6); fs(ctx, '#7a4e3a', 6);
  rr(ctx, bx + 880, FLOOR - 190, 50, 200, 12); fs(ctx, '#8a5a40', 6);
  rr(ctx, bx, FLOOR - 40, 900, 44, 10); fs(ctx, '#8a5a40', 6);
  rr(ctx, bx + 16, FLOOR - 92, 870, 58, 16); fs(ctx, '#fdfdff', 6);
  rr(ctx, bx + 680, FLOOR - 128, 200, 60, 26); fs(ctx, '#fff', 6);
  const top = FLOOR - 150 - lump * 46;
  const blanket = () => { ctx.beginPath(); ctx.moveTo(bx + 30, FLOOR - 36); ctx.bezierCurveTo(bx + 30, top - 10, bx + 150, top, bx + 320, top); ctx.bezierCurveTo(bx + 520, top - lump * 20, bx + 640, top + 10, bx + 668, FLOOR - 36); ctx.closePath(); };
  blanket(); fs(ctx, '#f78fb8', 6);
  ctx.save(); blanket(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) { ell(ctx, bx + 54 + i * 48 + (j % 2) * 24, FLOOR - 190 + j * 36, 6, 6); ctx.fill(); }
  ctx.restore();
  return { top };
}
function nightstand(ctx, x, clock, o = {}) {
  rr(ctx, x, FLOOR - 150, 200, 170, 12); fs(ctx, '#a0674a', 6); line(ctx, x + 8, FLOOR - 70, x + 192, FLOOR - 70, 5, '#7a4e3a'); ell(ctx, x + 100, FLOOR - 110, 8, 8); ctx.fillStyle = '#ffd23f'; ctx.fill();
  ctx.save(); ctx.translate(x + 100 + (o.shake || 0), FLOOR - 196); ctx.rotate(o.rot || 0);
  if (o.glow) { const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 150); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-150, -150, 300, 300); }
  rr(ctx, -84, -44, 168, 88, 16); fs(ctx, '#3fb7ae', 6); rr(ctx, -68, -30, 136, 60, 8); fs(ctx, '#17323a', 4);
  txt(ctx, clock, 0, 20, { font: 'Poppins', weight: 700, size: 46, fill: '#ffd86b', lw: 0, ls: 2 });
  ctx.restore();
}
function rug(ctx, x, y, rx = 300) { ell(ctx, x, y, rx, rx * 0.2); fs(ctx, '#f7a3c6', 6); ell(ctx, x, y, rx * 0.72, rx * 0.13); ctx.strokeStyle = '#ffd1e3'; ctx.lineWidth = 6; ctx.stroke(); }
function bedroom(ctx, o = {}) {
  const { night = false, clock = '6:59', bx = 760, t = 0, lump = 1, clockShake = 0, clockGlow = false, win = 150 } = o;
  ctx.fillStyle = night ? '#5a5492' : '#a59ed6'; ctx.fillRect(0, 0, W, FLOOR);
  ctx.fillStyle = night ? '#4b3e5e' : '#8f7078'; ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = night ? '#6b65a6' : '#bdb7e6'; ctx.fillRect(0, FLOOR - 14, W, 14);
  windowFrame(ctx, win, 150, 320, 380, (x, y, w, h) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (night) { g.addColorStop(0, '#131046'); g.addColorStop(1, '#3b2a78'); } else { g.addColorStop(0, '#5a4f9e'); g.addColorStop(0.55, '#f2a9b4'); g.addColorStop(1, '#ffe7a0'); }
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    if (night) { ell(ctx, x + w * 0.7, y + h * 0.28, 34, 34); ctx.fillStyle = '#fff6c9'; ctx.fill(); ell(ctx, x + w * 0.7 + 14, y + h * 0.28 - 8, 30, 30); ctx.fillStyle = '#1a1552'; ctx.fill();
      for (let i = 0; i < 9; i++) { ell(ctx, x + rnd(i + 3) * w, y + rnd(i + 30) * h, 2.5, 2.5); ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(t * 2 + i)})`; ctx.fill(); } }
    else { const s = ctx.createRadialGradient(x + w / 2, y + h * 0.82, 6, x + w / 2, y + h * 0.82, 130); s.addColorStop(0, 'rgba(255,250,200,1)'); s.addColorStop(1, 'rgba(255,250,200,0)'); ctx.fillStyle = s; ctx.fillRect(x, y, w, h); }
  });
  const b = bed(ctx, bx, { lump });
  nightstand(ctx, bx + 944, clock, { shake: clockShake, glow: clockGlow });
  return b;
}
function hq(ctx, t = 0) {   // inside the cardboard-box headquarters
  ctx.fillStyle = '#e8c58c'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(190,150,95,0.35)'; ctx.lineWidth = 5; for (let x = 30; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 870); ctx.stroke(); }
  ctx.fillStyle = '#d6ae72'; ctx.fillRect(0, 870, W, H - 870); line(ctx, 0, 870, W, 870, 6, '#b98d55');
  ctx.save(); ctx.translate(1500, 70); ctx.rotate(-0.08); rr(ctx, -150, -22, 300, 44, 4); ctx.fillStyle = 'rgba(214,190,150,0.9)'; ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(250, 110); ctx.rotate(0.06); rr(ctx, -120, -20, 240, 40, 4); ctx.fillStyle = 'rgba(214,190,150,0.9)'; ctx.fill(); ctx.restore();
  // hanging bulb + glow
  const sw = Math.sin(t * 1.4) * 14; line(ctx, 960, 0, 960 + sw, 120, 5);
  const g = ctx.createRadialGradient(960 + sw, 160, 10, 960 + sw, 160, 900); g.addColorStop(0, 'rgba(255,248,210,0.9)'); g.addColorStop(1, 'rgba(255,248,210,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ell(ctx, 960 + sw, 150, 26, 32); fs(ctx, '#fff7c2', 5);
}
function street(ctx, t, scroll = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, '#8fd3ff'); g.addColorStop(1, '#fff1cf'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const s = ctx.createRadialGradient(1560, 210, 20, 1560, 210, 330); s.addColorStop(0, 'rgba(255,250,200,1)'); s.addColorStop(0.25, 'rgba(255,244,170,0.9)'); s.addColorStop(1, 'rgba(255,244,170,0)'); ctx.fillStyle = s; ctx.fillRect(1100, 0, 820, 620);
  for (let i = 0; i < 3; i++) { const cx = ((i * 760 + 200 - scroll * 0.15) % (W + 500) + W + 500) % (W + 500) - 250, cy = 150 + i * 70; ctx.fillStyle = 'rgba(255,255,255,0.92)'; ell(ctx, cx, cy, 110, 36); ctx.fill(); ell(ctx, cx + 60, cy - 26, 70, 40); ctx.fill(); ell(ctx, cx - 60, cy - 14, 60, 32); ctx.fill(); }
  const cols = ['#ffc7a8', '#bfd9f2', '#ffe1a6', '#d9c7f2', '#b9e6cf'];
  for (let i = 0; i < 9; i++) {
    const bw = 250 + rnd(i) * 120, bh = 300 + rnd(i + 20) * 260, x = ((i * 330 - scroll * 0.5) % 2970 + 2970) % 2970 - 400;
    rr(ctx, x, FLOOR - bh, bw, bh + 10, 8); fs(ctx, cols[i % 5], 6);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let r = 0; r < Math.floor(bh / 95) - 0; r++) for (let c = 0; c < 3; c++) { rr(ctx, x + 30 + c * (bw - 60) / 3 + 8, FLOOR - bh + 34 + r * 92, (bw - 60) / 3 - 22, 50, 6); ctx.fill(); }
  }
  ctx.fillStyle = '#d9d3df'; ctx.fillRect(0, FLOOR, W, H - FLOOR); line(ctx, 0, FLOOR, W, FLOOR, 6);
  ctx.strokeStyle = '#c2bbcb'; ctx.lineWidth = 5; for (let i = 0; i < 8; i++) { const x = ((i * 300 - scroll) % 2400 + 2400) % 2400 - 200; ctx.beginPath(); ctx.moveTo(x, FLOOR + 4); ctx.lineTo(x - 70, H); ctx.stroke(); }
}
// cinematic close-up band with speed lines
function band(ctx, y0, y1, t, c0 = '#1436c8', c1 = '#3f67f0') {
  ctx.save(); ctx.fillStyle = 'rgba(20,14,40,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip();
  ctx.fillStyle = c0; ctx.fillRect(0, y0, W, y1 - y0);
  for (let i = 0; i < 26; i++) { const y = y0 + rnd(i) * (y1 - y0), len = 200 + rnd(i + 9) * 500, x = ((rnd(i + 4) * 2600 - t * (1500 + rnd(i) * 900)) % 2600 + 2600) % 2600 - 400; rr(ctx, x, y, len, 5 + rnd(i + 2) * 8, 6); ctx.fillStyle = i % 4 ? c1 : 'rgba(255,255,255,0.55)'; ctx.fill(); }
  ctx.restore();
}
function bandEdges(ctx, y0, y1) { ctx.fillStyle = '#fff'; ctx.fillRect(0, y0 - 6, W, 10); ctx.fillRect(0, y1 - 4, W, 10); ctx.fillStyle = OL; ctx.fillRect(0, y0 - 9, W, 4); ctx.fillRect(0, y1 + 5, W, 4); }

module.exports = { FLOOR, GROUND, htLayer, rays, burstBG, speedBG, nightBG, hallway, office, bedroom, bed, nightstand, rug, hq, street, band, bandEdges,
  picture, plant, door, darkDoor, sideTable, windowFrame, floorWood };
