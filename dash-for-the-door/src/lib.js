// Core helpers: timing, easing, text, UI overlays, small props.
const { createCanvas } = require('@napi-rs/canvas');

const W = 1920, H = 1080, FPS = 30;
const BEAT = 14 / FPS, BAR = 56 / FPS;
const OL = '#2b2342';
const JP = 'Noto Sans CJK JP';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  io: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  elastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  bounce: t => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};
const pop = (t, a, d = 0.28) => (t < a ? 0 : ease.back(seg(t, a, a + d)));
const fadeIO = (t, a, b, d = 0.14) => Math.min(seg(t, a, a + d), 1 - seg(t, b - d, b));
// deterministic pseudo-random
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- drawing primitives ----------
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); }
function fs(ctx, fill, lw = 6, stroke = OL) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function line(ctx, x1, y1, x2, y2, lw = 6, col = OL) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
}
// capsule from (x1,y1) to (x2,y2) with width w
function capsule(ctx, x1, y1, x2, y2, w, fill, lw = 6) {
  ctx.lineCap = 'round';
  if (lw > 0) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = OL; ctx.lineWidth = w + lw * 2; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
}
// outlined thick curve (tails): pts = [x0,y0, c1x,c1y, c2x,c2y, x1,y1]
function tube(ctx, p, w, fill, lw = 6) {
  ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); };
  if (lw > 0) { path(); ctx.strokeStyle = OL; ctx.lineWidth = w + lw * 2; ctx.stroke(); }
  path(); ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
}
function bez(p, t) {
  const u = 1 - t;
  return [u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6],
          u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7]];
}
function bezTan(p, t) {
  const u = 1 - t;
  const dx = 3 * u * u * (p[2] - p[0]) + 6 * u * t * (p[4] - p[2]) + 3 * t * t * (p[6] - p[4]);
  const dy = 3 * u * u * (p[3] - p[1]) + 6 * u * t * (p[5] - p[3]) + 3 * t * t * (p[7] - p[5]);
  return Math.atan2(dy, dx);
}
function shadow(ctx, x, y, rx, ry = rx * 0.2, a = 0.22) { ctx.save(); ctx.globalAlpha *= a; ell(ctx, x, y, rx, ry); ctx.fillStyle = '#3a1c2c'; ctx.fill(); ctx.restore(); }

// ---------- text ----------
function txt(ctx, s, x, y, o = {}) {
  const { size = 60, font = 'Anton', weight = '', italic = false, fill = '#fff', stroke = OL, align = 'center', base = 'alphabetic',
          rot = 0, skew = 0, scale = 1, sx = 1, alpha = 1, shadow: sh = null, sdx = 6, sdy = 6, ls = 0 } = o;
  const lw = o.lw === undefined ? size * 0.2 : o.lw;
  if (alpha <= 0 || scale <= 0) return;
  ctx.save();
  ctx.translate(x, y); if (rot) ctx.rotate(rot); if (skew) ctx.transform(1, 0, skew, 1, 0, 0); ctx.scale(scale * sx, scale);
  ctx.font = `${italic ? 'italic ' : ''}${weight ? weight + ' ' : ''}${size}px "${font}"`;
  ctx.textAlign = align; ctx.textBaseline = base; ctx.lineJoin = 'round';
  ctx.letterSpacing = ls ? ls + 'px' : '0px';
  ctx.globalAlpha *= alpha;
  if (sh) { ctx.strokeStyle = sh; ctx.fillStyle = sh; ctx.lineWidth = lw; ctx.strokeText(s, sdx, sdy); ctx.fillText(s, sdx, sdy); }
  if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = fill; ctx.fillText(s, 0, 0);
  ctx.restore();
}
function measure(ctx, s, size, font = 'Anton', weight = '', ls = 0, italic = false) {
  ctx.save(); ctx.font = `${italic ? 'italic ' : ''}${weight ? weight + ' ' : ''}${size}px "${font}"`; ctx.letterSpacing = ls ? ls + 'px' : '0px';
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// bilingual caption, bottom centre
function caption(ctx, jp, en, a = 1, y = 0, x = W / 2) {
  if (a <= 0) return;
  const dy = (1 - a) * 10;
  if (jp) txt(ctx, jp, x, 978 + y + dy, { font: JP, weight: 700, size: 50, lw: 11, alpha: a });
  if (en) txt(ctx, en, x, 1040 + y + dy, { font: 'Poppins', weight: 700, italic: true, size: 45, fill: '#ffd23f', lw: 10, alpha: a });
}
// katakana sound effect lettering
function sfx(ctx, s, x, y, o = {}) {
  const { size = 78, rot = -0.1, fill = '#fff', p = 1, shake = 0, t = 0, col2 = '#ff4f8b' } = o;
  if (p <= 0) return;
  const jx = shake ? Math.sin(t * 47) * shake : 0, jy = shake ? Math.cos(t * 53) * shake : 0;
  txt(ctx, s, x + jx, y + jy, { font: JP, weight: 900, size, rot, fill, lw: size * 0.22, scale: p, shadow: col2, sdx: size * 0.07, sdy: size * 0.07, alpha: o.alpha === undefined ? 1 : o.alpha });
}
// parallelogram tag with text
function tag(ctx, s, x, y, o = {}) {
  const { size = 40, bg = '#ff3d7f', fg = '#fff', pad = 22, slant = 14, ls = 3, align = 'left', font = 'Anton', weight = '', outline = OL, lw = 5, alpha = 1, scale = 1 } = o;
  if (alpha <= 0 || scale <= 0) return 0;
  const w = measure(ctx, s, size, font, weight, ls) + pad * 2, h = size * 1.32;
  ctx.save(); ctx.globalAlpha *= alpha;
  let x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.translate(x0 + w / 2, y); ctx.scale(scale, scale); ctx.translate(-w / 2, 0);
  ctx.beginPath(); ctx.moveTo(slant, -h / 2); ctx.lineTo(w + slant, -h / 2); ctx.lineTo(w - slant, h / 2); ctx.lineTo(-slant, h / 2); ctx.closePath();
  fs(ctx, bg, lw, outline);
  txt(ctx, s, w / 2 + ls / 2, size * (font === 'Anton' ? 0.38 : 0.36), { size, font, weight, fill: fg, lw: 0, ls });
  ctx.restore();
  return w;
}

// ---------- UI overlays ----------
const JPNUM = ['', '第一段階', '第二段階', '第三段階', '第四段階', '第五段階'];
function phaseBanner(ctx, n, title, operative, t) {
  // slides in at 0, holds, leaves by 2.5s
  const a = Math.min(ease.out(seg(t, 0.0, 0.3)), 1 - ease.in(seg(t, 2.3, 2.6)));
  if (a <= 0) return;
  ctx.save(); ctx.translate(-820 * (1 - a), 0);
  ctx.beginPath(); ctx.moveTo(50, 34); ctx.lineTo(770, 34); ctx.lineTo(738, 242); ctx.lineTo(18, 242); ctx.closePath();
  ctx.fillStyle = 'rgba(64,50,72,0.96)'; ctx.fill();
  const w = tag(ctx, 'PHASE ' + n, 106, 78, { size: 38, bg: '#ff3d7f', ls: 5, pad: 26 });
  txt(ctx, JPNUM[n], 106 + w + 30, 92, { font: JP, weight: 900, size: 36, fill: '#ffd23f', lw: 0, align: 'left' });
  txt(ctx, title, 98, 182, { size: 88, lw: 0, align: 'left' });
  txt(ctx, operative, 100, 224, { size: 31, lw: 0, align: 'left', fill: '#3fc1f0', ls: 3 });
  ctx.restore();
}
// Bethany's counter card (top-left, after the banner leaves)
function counterCard(ctx, title, jp, t, t0) {
  const a = ease.out(seg(t, t0, t0 + 0.28));
  if (a <= 0) return;
  ctx.save(); ctx.translate(-700 * (1 - a), 0);
  ctx.beginPath(); ctx.moveTo(44, 40); ctx.lineTo(690, 40); ctx.lineTo(664, 206); ctx.lineTo(18, 206); ctx.closePath();
  ctx.fillStyle = 'rgba(31,24,54,0.96)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(44, 40); ctx.lineTo(62, 40); ctx.lineTo(36, 206); ctx.lineTo(18, 206); ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill();
  const w = tag(ctx, "BETHANY'S COUNTER", 98, 80, { size: 30, bg: '#ffd23f', fg: OL, ls: 4, pad: 20, lw: 0 });
  txt(ctx, jp, 98 + w + 26, 92, { font: JP, weight: 900, size: 30, fill: '#ff7fae', lw: 0, align: 'left' });
  txt(ctx, title, 92, 176, { size: 70, lw: 0, align: 'left' });
  ctx.restore();
}
// rotated rubber stamp
function stamp(ctx, s, x, y, t, t0, col = '#22a565', o = {}) {
  const p = seg(t, t0, t0 + 0.16);
  if (p <= 0) return;
  const { size = 46, rot = -0.07 } = o;
  const sc = lerp(2.2, 1, ease.out(p));
  const w = measure(ctx, s, size, 'Anton', '', 3) + 44, h = size * 1.5;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, p * 2) * (o.alpha === undefined ? 1 : o.alpha);
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
  txt(ctx, s, 2, size * 0.37, { size, fill: col, lw: 0, ls: 3 });
  ctx.restore();
}
// morale / resolve bar, top right
function bar(ctx, label, val, o = {}) {
  const { dmg = 0, dt = -1, alpha = 1, x = 1396, y = 60 } = o;   // dt: seconds since damage (for the floating number)
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  const shake = dt >= 0 && dt < 0.35 ? Math.sin(dt * 90) * 7 * (1 - dt / 0.35) : 0;
  ctx.translate(shake, 0);
  txt(ctx, label, x + 2, y, { size: 34, align: 'left', lw: 9, ls: 2 });
  rr(ctx, x - 2, y + 22, 352, 38, 14); ctx.fillStyle = '#3a3052'; ctx.fill();
  const col = val > 50 ? '#55d67c' : val > 25 ? '#ffc93c' : '#ff4d5e';
  if (val > 0.5) { ctx.save(); rr(ctx, x - 2, y + 22, 352, 38, 14); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(x - 2, y + 22, 352 * val / 100, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 2, y + 26, 352 * val / 100, 8); ctx.restore(); }
  rr(ctx, x - 2, y + 22, 352, 38, 14); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
  txt(ctx, Math.round(val) + '%', x + 366, y + 58, { size: 40, align: 'left', lw: 9 });
  if (dt >= 0 && dt < 1.3 && dmg) {
    const a = 1 - seg(dt, 0.9, 1.3);
    txt(ctx, '-' + dmg, x + 300, y + 112 + ease.out(seg(dt, 0, 0.5)) * 10, { size: 52, fill: '#ff3b4e', lw: 10, alpha: a, scale: 0.6 + 0.4 * ease.back(seg(dt, 0, 0.2)), rot: -0.06 });
  }
  ctx.restore();
}

// ---------- small props / particles ----------
function star4(ctx, x, y, r, col = '#fff', rot = 0, lw = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? r * 0.28 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
  ctx.closePath(); fs(ctx, col, lw); ctx.restore();
}
function burstStar(ctx, x, y, r, col = '#ffd23f', n = 12, rot = 0, lw = 6, inner = 0.62) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rad = i % 2 ? r * inner : r * (0.9 + 0.2 * rnd(i)); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
  ctx.closePath(); fs(ctx, col, lw); ctx.restore();
}
function heart(ctx, x, y, s, col = '#ff4f8b', rot = 0, lw = 4) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 20, s / 20); ctx.beginPath();
  ctx.moveTo(0, 16); ctx.bezierCurveTo(-26, -2, -14, -22, 0, -8); ctx.bezierCurveTo(14, -22, 26, -2, 0, 16); ctx.closePath();
  fs(ctx, col, lw * 20 / s); ctx.restore();
}
function note(ctx, x, y, s, col = '#ff7fae', rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 30, s / 30);
  ell(ctx, -6, 12, 10, 7.5, -0.4); fs(ctx, col, 4);
  ctx.beginPath(); ctx.moveTo(3, 10); ctx.lineTo(3, -22); ctx.quadraticCurveTo(16, -18, 16, -4); ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}
function puff(ctx, x, y, r, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a;
  ell(ctx, x, y, r, r * 0.8); fs(ctx, '#fff8ee', 4, '#cdb9a5'); ell(ctx, x + r * 0.9, y + r * 0.2, r * 0.6, r * 0.5); fs(ctx, '#fff8ee', 4, '#cdb9a5');
  ell(ctx, x - r * 0.8, y + r * 0.25, r * 0.5, r * 0.42); fs(ctx, '#fff8ee', 4, '#cdb9a5'); ctx.restore();
}
function sweat(ctx, x, y, s = 1, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(12, 0, 10, 14, 0, 14); ctx.bezierCurveTo(-10, 14, -12, 0, 0, -16); fs(ctx, '#7fd4ff', 4); ctx.restore();
}
function zzz(ctx, x, y, t, s = 1, col = '#fff') {
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.6 + i / 3) % 1;
    txt(ctx, 'Z', x + ph * 46 * s + Math.sin(ph * 6) * 6, y - ph * 70 * s, { size: (18 + ph * 26) * s, fill: col, lw: 6, alpha: Math.sin(ph * Math.PI), rot: 0.2 });
  }
}
function bang(ctx, s, x, y, p, o = {}) {   // "!" / "?!" / "?" pop
  if (p <= 0) return;
  const { size = 96, fill = '#ffd23f', rot = 0.12 } = o;
  txt(ctx, s, x, y, { size, fill, lw: size * 0.2, scale: p, rot });
}
function keys(ctx, x, y, s = 1, rot = 0, tagText = null) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.strokeStyle = OL; ctx.lineWidth = 12; ctx.stroke(); ctx.strokeStyle = '#d7dbe8'; ctx.lineWidth = 5; ctx.stroke();
  for (const [a, len] of [[0.5, 48], [1.15, 42]]) {
    ctx.save(); ctx.rotate(a); rr(ctx, 12, -6, len, 12, 5); fs(ctx, '#ffc933', 4);
    rr(ctx, 12 + len - 18, 4, 8, 10, 2); fs(ctx, '#ffc933', 4); rr(ctx, 12 + len - 32, 4, 8, 8, 2); fs(ctx, '#ffc933', 4); ctx.restore();
  }
  if (tagText) { ctx.save(); ctx.rotate(-0.5); rr(ctx, -84, 8, 74, 34, 6); fs(ctx, '#fff', 4); txt(ctx, tagText, -47, 34, { size: 22, fill: '#ff3b4e', lw: 0 }); ctx.restore(); }
  ctx.restore();
}
function ghost(ctx, x, y, s = 1, a = 1, face = 'calm') {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-26, 30); ctx.lineTo(-26, -8); ctx.bezierCurveTo(-26, -46, 26, -46, 26, -8); ctx.lineTo(26, 30);
  ctx.quadraticCurveTo(17, 18, 9, 30); ctx.quadraticCurveTo(0, 18, -9, 30); ctx.quadraticCurveTo(-17, 18, -26, 30); ctx.closePath(); fs(ctx, '#fff', 5);
  ell(ctx, 0, -52, 20, 6); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.stroke();
  if (face === 'calm') { ctx.beginPath(); ctx.arc(-10, -8, 6, Math.PI, 0); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(10, -8, 6, Math.PI, 0); ctx.stroke(); }
  else { ell(ctx, -10, -10, 5, 7); ctx.fillStyle = OL; ctx.fill(); ell(ctx, 10, -10, 5, 7); ctx.fill(); ell(ctx, 0, 6, 5, 6); ctx.fill(); }
  ctx.restore();
}
function box(ctx, x, y, s = 1, label = null) {   // open cardboard box, origin bottom-centre
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // back flaps
  ctx.beginPath(); ctx.moveTo(-108, -150); ctx.lineTo(-150, -196); ctx.lineTo(-70, -206); ctx.lineTo(-40, -150); ctx.closePath(); fs(ctx, '#c9965f', 6);
  ctx.beginPath(); ctx.moveTo(108, -150); ctx.lineTo(150, -196); ctx.lineTo(70, -206); ctx.lineTo(40, -150); ctx.closePath(); fs(ctx, '#c9965f', 6);
  rr(ctx, -110, -150, 220, 150, 8); fs(ctx, '#dba96f', 6);
  ctx.fillStyle = '#c9965f'; ctx.fillRect(-18, -147, 36, 144);
  if (label) txt(ctx, label, 0, -58, { size: 40, fill: '#8a5a2e', lw: 0, rot: -0.04 });
  ctx.restore();
}
function boxFront(ctx, x, y, s = 1) {   // front lip drawn over a cat sitting inside
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(ctx, -110, -112, 220, 112, 8); fs(ctx, '#dba96f', 6); ctx.fillStyle = '#c9965f'; ctx.fillRect(-18, -109, 36, 106);
  ctx.beginPath(); ctx.moveTo(-110, -112); ctx.lineTo(-134, -72); ctx.lineTo(134, -72); ctx.lineTo(110, -112); ctx.closePath(); fs(ctx, '#e8bb85', 6);
  ctx.restore();
}
function treatBag(ctx, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-34, -52); ctx.lineTo(34, -52); ctx.lineTo(40, 46); ctx.quadraticCurveTo(0, 56, -40, 46); ctx.closePath(); fs(ctx, '#ff5d8f', 6);
  rr(ctx, -38, -64, 76, 16, 5); fs(ctx, '#ffd23f', 5);
  ell(ctx, 0, -2, 22, 14); fs(ctx, '#fff', 4);
  // fish icon
  ctx.beginPath(); ctx.ellipse(-3, -2, 11, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#ff9a3c'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(7, -2); ctx.lineTo(15, -8); ctx.lineTo(15, 4); ctx.closePath(); ctx.fill();
  txt(ctx, 'TREATS', 0, 36, { size: 17, fill: '#fff', lw: 0, ls: 1 });
  ctx.restore();
}
function laptop(ctx, x, y, s = 1, open = 1) {  // origin: bottom-centre of base
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (open > 0.05) {
    ctx.save(); ctx.translate(0, -12); ctx.scale(1, open);
    rr(ctx, -110, -150, 220, 150, 10); fs(ctx, '#3d3a4f', 6); rr(ctx, -96, -138, 192, 122, 4); ctx.fillStyle = '#eaf4ff'; ctx.fill();
    ctx.fillStyle = '#7f9bd8'; for (let i = 0; i < 6; i++) ctx.fillRect(-80, -124 + i * 17, [120, 150, 90, 140, 110, 70][i], 7);
    ctx.restore();
  }
  rr(ctx, -128, -14, 256, 16, 6); fs(ctx, '#55516b', 6);
  ctx.restore();
}
function mug(ctx, x, y, s = 1, col = '#ff5d8f') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(22, -22, 12, -1.2, 1.2); ctx.strokeStyle = OL; ctx.lineWidth = 12; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
  rr(ctx, -22, -44, 44, 44, 7); fs(ctx, col, 5); ctx.restore();
}
function scoreboard(ctx, x, y, s, cats, beth, o = {}) {
  const { popB = 1, popC = 1, alpha = 1 } = o;
  if (alpha <= 0 || s <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  rr(ctx, -330, -96, 660, 192, 26); fs(ctx, '#1f1836', 8, '#fff');
  rr(ctx, -330, -96, 660, 54, 26); ctx.save(); ctx.clip(); ctx.fillStyle = '#ff3d7f'; ctx.fillRect(-330, -96, 660, 50); ctx.restore();
  txt(ctx, 'SEASON SCORE', -8, -55, { size: 34, lw: 0, ls: 6 });
  txt(ctx, '戦績', 196, -56, { font: JP, weight: 900, size: 28, fill: '#ffd23f', lw: 0 });
  txt(ctx, 'CATS', -196, 22, { size: 54, fill: '#ffb14a', lw: 0, ls: 3 });
  txt(ctx, '猫軍', -196, 66, { font: JP, weight: 900, size: 26, fill: '#fff', lw: 0, alpha: 0.75 });
  txt(ctx, 'BETHANY', 196, 22, { size: 54, fill: '#7fd4ff', lw: 0, ls: 3 });
  txt(ctx, 'ベサニー', 196, 66, { font: JP, weight: 900, size: 26, fill: '#fff', lw: 0, alpha: 0.75 });
  txt(ctx, String(cats), -52, 60, { size: 108, lw: 0, scale: popC });
  txt(ctx, '-', 0, 48, { size: 80, lw: 0, fill: '#8f86b5' });
  txt(ctx, String(beth), 52, 60, { size: 108, lw: 0, scale: popB, fill: popB > 1.02 ? '#ffd23f' : '#fff' });
  ctx.restore();
}

module.exports = { createCanvas, W, H, FPS, BEAT, BAR, OL, JP, clamp, lerp, seg, ease, pop, fadeIO, rnd,
  ell, fs, rr, line, capsule, tube, bez, bezTan, shadow, txt, measure, caption, sfx, tag, phaseBanner, counterCard, stamp, bar,
  star4, burstStar, heart, note, puff, sweat, zzz, bang, keys, ghost, box, boxFront, treatBag, laptop, mug, scoreboard };
