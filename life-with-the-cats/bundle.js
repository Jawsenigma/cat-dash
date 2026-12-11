(function(){const defs={},cache={};const shim={'@napi-rs/canvas':{createCanvas:(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;}}};
function req(n){if(shim[n])return shim[n];n=n.replace('./','');if(cache[n])return cache[n].exports;const m=cache[n]={exports:{}};defs[n](m,m.exports,req);return m.exports;}
defs['lib']=function(module,exports,require){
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

};
defs['chars']=function(module,exports,require){
// Characters: the five cats and Bethany, in the Ep 2 chibi style.
const L = require('./lib');
const { OL, ell, fs, rr, line, capsule, bez, bezTan, shadow, txt, star4, lerp } = L;

const CATS = {
  simba:  { base: '#f6953b', dark: '#de6d1c', belly: '#fff8ee', paw: '#fff8ee', earIn: '#ffb9b0', eye: '#93b83c', whisk: OL, feat: OL, size: 1.0, star: true },
  saki:   { base: '#5d5b68', dark: '#484651', belly: '#72707e', paw: '#5d5b68', earIn: '#827f8f', eye: '#f6c61e', whisk: '#dedcea', feat: OL, size: 1.03, fluffy: true },
  macy:   { base: '#fffaf2', dark: '#6f675e', patch: '#958d82', belly: '#fffaf2', paw: '#fffaf2', earIn: '#ffb9b0', eye: '#e3a92f', whisk: OL, feat: OL, size: 0.98 },
  cali:   { base: '#2c2733', dark: '#f08a2e', belly: '#2c2733', paw: '#2c2733', earIn: '#5d4c5a', eye: '#f6c61e', whisk: '#dedcea', feat: '#f3e7d6', size: 0.74 },
  floppy: { base: '#f8ba68', dark: '#e89b47', belly: '#fdeccf', paw: '#fdeccf', earIn: '#ffd3bd', eye: '#93b83c', whisk: OL, feat: OL, size: 1.2, fluffy: true, happy: true },
};

// ---------- cat head ----------
function headShape(ctx, rx = 96, ry = 80) {
  const k = 0.6;
  ctx.beginPath(); ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * k, -ry, rx, -ry * k, rx, 6);
  ctx.bezierCurveTo(rx, ry * 0.72, rx * 0.6, ry, 0, ry);
  ctx.bezierCurveTo(-rx * 0.6, ry, -rx, ry * 0.72, -rx, 6);
  ctx.bezierCurveTo(-rx, -ry * k, -rx * k, -ry, 0, -ry);
  ctx.closePath();
}
function tuft(ctx, sd) {
  ctx.beginPath(); ctx.moveTo(sd * 78, -22); ctx.lineTo(sd * 130, 0); ctx.lineTo(sd * 100, 14); ctx.lineTo(sd * 126, 40); ctx.lineTo(sd * 88, 42); ctx.lineTo(sd * 96, 66); ctx.lineTo(sd * 52, 62); ctx.lineTo(sd * 50, 0); ctx.closePath();
}
function catEye(ctx, x, y, kind, c, look, sd) {
  const lx = look[0], ly = look[1];
  ctx.lineCap = 'round';
  const stroke = (lw = 6) => { ctx.strokeStyle = c.feat; ctx.lineWidth = lw; ctx.stroke(); };
  if (kind === 'happy') { ctx.beginPath(); ctx.moveTo(x - 18, y + 6); ctx.quadraticCurveTo(x, y - 20, x + 18, y + 6); stroke(); return; }
  if (kind === 'sleep') { ctx.beginPath(); ctx.moveTo(x - 17, y - 2); ctx.quadraticCurveTo(x, y + 15, x + 17, y - 2); stroke(); return; }
  if (kind === 'x') { ctx.beginPath(); ctx.moveTo(x - 14, y - 13); ctx.lineTo(x + 14, y + 13); ctx.moveTo(x + 14, y - 13); ctx.lineTo(x - 14, y + 13); stroke(7); return; }
  if (kind === 'dizzy') { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.42, r = i * 0.5; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } stroke(4.5); return; }
  if (kind === 'wide') { ell(ctx, x, y, 21, 23); fs(ctx, '#fff', 5); ell(ctx, x + lx, y + ly, 6, 7); ctx.fillStyle = '#1e1830'; ctx.fill(); return; }
  if (kind === 'plead') {
    ell(ctx, x, y, 28, 32); fs(ctx, c.eye, 5); ell(ctx, x, y + 1, 21, 25); ctx.fillStyle = '#1e1830'; ctx.fill();
    ell(ctx, x - 8, y - 11, 10, 10); ctx.fillStyle = '#fff'; ctx.fill(); ell(ctx, x + 9, y + 11, 5.5, 5.5); ctx.fill(); ell(ctx, x - 10, y + 12, 3, 3); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 2, 20, 0.5, 2.6); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5; ctx.stroke();
    return;
  }
  // open / angry / half / sad
  ctx.save();
  if (kind === 'angry') { ctx.beginPath(); ctx.moveTo(x + sd * 32, y - 38); ctx.lineTo(x - sd * 32, y - 8); ctx.lineTo(x - sd * 32, y + 44); ctx.lineTo(x + sd * 32, y + 44); ctx.closePath(); ctx.clip(); }
  if (kind === 'sad') { ctx.beginPath(); ctx.moveTo(x - sd * 32, y - 34); ctx.lineTo(x + sd * 32, y - 10); ctx.lineTo(x + sd * 32, y + 44); ctx.lineTo(x - sd * 32, y + 44); ctx.closePath(); ctx.clip(); }
  if (kind === 'half') { ctx.beginPath(); ctx.rect(x - 32, y - 5, 64, 44); ctx.clip(); }
  ell(ctx, x, y, 22, 27); fs(ctx, c.eye, 5);
  ell(ctx, x + lx, y + ly + 2, 14, 19); ctx.fillStyle = '#1e1830'; ctx.fill();
  ell(ctx, x + lx - 6, y + ly - 9, 7, 7); ctx.fillStyle = '#fff'; ctx.fill(); ell(ctx, x + lx + 6, y + ly + 10, 3.5, 3.5); ctx.fill();
  ctx.restore();
  if (kind === 'angry') line(ctx, x + sd * 30, y - 37, x - sd * 28, y - 9, 8);
  if (kind === 'sad') line(ctx, x - sd * 28, y - 32, x + sd * 28, y - 11, 7);
  if (kind === 'half') line(ctx, x - 24, y - 5, x + 24, y - 5, 7);
}
function helmet(ctx, star = false) {
  ctx.beginPath(); ctx.moveTo(-86, -40); ctx.bezierCurveTo(-88, -132, 88, -132, 86, -40); ctx.closePath(); fs(ctx, '#5f9e48', 6);
  ctx.beginPath(); ctx.moveTo(-62, -74); ctx.quadraticCurveTo(-46, -108, -10, -116); ctx.strokeStyle = 'rgba(160,214,130,0.75)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  rr(ctx, -95, -50, 190, 22, 11); fs(ctx, '#4b8739', 6);
  if (star) star4(ctx, 0, -86, 16, '#ffd23f');
}
function looseHelmet(ctx, x, y, s, rot, star = false) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.translate(0, 44); helmet(ctx, star); ctx.restore(); }

function catHead(ctx, who, o = {}) {
  const c = CATS[who];
  let { eyes = c.happy ? 'happy' : 'open', mouth = 'w', helmet: hel = false, look = [0, 0], blush = true, ear = 0 } = o;
  // ears
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.scale(sd, 1); ctx.rotate(sd === 1 ? ear : 0);
    const outer = who === 'cali' ? (sd === 1 ? c.dark : c.base) : who === 'macy' ? c.patch : c.base;
    ctx.beginPath(); ctx.moveTo(18, -64); ctx.lineTo(82, -132); ctx.lineTo(98, -36); ctx.closePath(); fs(ctx, outer, 6);
    ctx.beginPath(); ctx.moveTo(44, -68); ctx.lineTo(76, -108); ctx.lineTo(84, -52); ctx.closePath(); ctx.fillStyle = who === 'cali' && sd === 1 ? '#ffc3a0' : c.earIn; ctx.fill();
    ctx.restore();
  }
  // silhouette (head + cheek fluff as one outline)
  const shapes = [() => headShape(ctx)];
  if (c.fluffy) shapes.push(() => tuft(ctx, -1), () => tuft(ctx, 1));
  ctx.lineJoin = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 12;
  for (const sh of shapes) { sh(); ctx.stroke(); }
  ctx.fillStyle = c.base; for (const sh of shapes) { sh(); ctx.fill(); }
  // markings, clipped to the head
  ctx.save(); headShape(ctx); ctx.clip();
  if (who === 'simba' || who === 'floppy') {
    ell(ctx, 0, 38, who === 'floppy' ? 54 : 48, 33); ctx.fillStyle = c.belly; ctx.fill();
    for (const dx of [-17, 0, 17]) line(ctx, dx, -82, dx * 0.85, -56 - (dx ? 0 : 4), 8, c.dark);
    for (const sd of [-1, 1]) { line(ctx, sd * 100, 0, sd * 74, 4, 7, c.dark); line(ctx, sd * 100, 20, sd * 76, 20, 7, c.dark); }
  } else if (who === 'saki') {
    ell(ctx, 0, 40, 40, 26); ctx.fillStyle = c.belly; ctx.fill();
  } else if (who === 'macy') {
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 12, -92); ctx.bezierCurveTo(sd * 14, -30, sd * 26, 30, sd * 104, 36); ctx.lineTo(sd * 110, -92); ctx.closePath(); ctx.fillStyle = c.patch; ctx.fill();
      line(ctx, sd * 40, -84, sd * 42, -60, 7, c.dark); line(ctx, sd * 60, -76, sd * 64, -54, 7, c.dark);
      line(ctx, sd * 100, -2, sd * 78, 2, 6, c.dark);
    }
  } else if (who === 'cali') {
    ctx.beginPath(); ctx.moveTo(10, -92); ctx.bezierCurveTo(-8, -34, 28, 0, 6, 44); ctx.lineTo(36, 92); ctx.lineTo(112, 92); ctx.lineTo(112, -92); ctx.closePath(); ctx.fillStyle = c.dark; ctx.fill();
    ell(ctx, 56, 44, 18, 12, -0.2); ctx.fillStyle = '#fbe3c0'; ctx.fill();
    ell(ctx, 66, -58, 16, 11, 0.5); ctx.fillStyle = c.base; ctx.fill();
  }
  ctx.restore();
  // whiskers
  for (const sd of [-1, 1]) { line(ctx, sd * 74, 24, sd * 126, 14, 3, c.whisk); line(ctx, sd * 76, 33, sd * 130, 33, 3, c.whisk); line(ctx, sd * 74, 42, sd * 124, 52, 3, c.whisk); }
  // blush
  if (blush) { ctx.save(); ctx.globalAlpha *= 0.55; for (const sd of [-1, 1]) { ell(ctx, sd * 68, 32, 15, 9); ctx.fillStyle = '#ff8098'; ctx.fill(); } ctx.restore(); }
  // eyes
  catEye(ctx, -42, 0, eyes, c, look, -1); catEye(ctx, 42, 0, eyes, c, look, 1);
  // nose + mouth
  ctx.beginPath(); ctx.moveTo(-8, 19); ctx.lineTo(8, 19); ctx.lineTo(0, 28); ctx.closePath(); fs(ctx, '#ff7d9c', 3);
  ctx.strokeStyle = c.feat; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  if (mouth === 'w' || mouth === 'smug') {
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, 33); ctx.quadraticCurveTo(-8, 44, -16, mouth === 'smug' ? 36 : 34); ctx.moveTo(0, 33); ctx.quadraticCurveTo(8, 44, 16, mouth === 'smug' ? 30 : 34); ctx.stroke();
  } else if (mouth === 'flat') { ctx.beginPath(); ctx.moveTo(-9, 38); ctx.lineTo(9, 38); ctx.stroke(); }
  else if (mouth === 'frown') { ctx.beginPath(); ctx.moveTo(-13, 44); ctx.quadraticCurveTo(0, 32, 13, 44); ctx.stroke(); }
  else if (mouth === 'o') { ell(ctx, 0, 40, 7, 8); fs(ctx, '#7a2233', 4); }
  else if (mouth === 'open' || mouth === 'big') {
    const b = mouth === 'big' ? 1.55 : 1;
    ell(ctx, 0, 42 + (b - 1) * 10, 12 * b, 14 * b); fs(ctx, '#7a2233', 4);
    ell(ctx, 0, 49 + (b - 1) * 16, 8 * b, 6.5 * b); ctx.fillStyle = '#ff8fa3'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-7 * b, 31); ctx.lineTo(-4 * b, 38); ctx.lineTo(-1 * b, 31); ctx.fill(); ctx.beginPath(); ctx.moveTo(7 * b, 31); ctx.lineTo(4 * b, 38); ctx.lineTo(1 * b, 31); ctx.fill();
  }
  if (hel) { ctx.save(); ctx.rotate(o.helmetTilt || 0); helmet(ctx, !!c.star); ctx.restore(); }
}

// ---------- cat body ----------
function tailDraw(ctx, c, who, p, w) {
  const N = 12;
  const rad = i => (c.fluffy ? w * (0.62 + 0.5 * Math.sin((i / N) * Math.PI * 0.9 + 0.35)) : w * 0.5);
  ctx.strokeStyle = OL; ctx.lineWidth = 12;
  for (let i = 0; i <= N; i++) { const q = bez(p, i / N); ell(ctx, q[0], q[1], rad(i), rad(i)); ctx.stroke(); }
  for (let i = 0; i <= N; i++) { const q = bez(p, i / N); ell(ctx, q[0], q[1], rad(i), rad(i)); ctx.fillStyle = who === 'macy' ? c.patch : c.base; ctx.fill(); }
  if (who !== 'saki') {
    const col = who === 'cali' ? c.dark : c.dark;
    for (const tt of [0.38, 0.56, 0.74]) { const q = bez(p, tt), a = bezTan(p, tt) + Math.PI / 2, r = rad(tt * N) * 0.72; line(ctx, q[0] - Math.cos(a) * r, q[1] - Math.sin(a) * r, q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, who === 'cali' ? 11 : 8, col); }
  }
  if (who === 'simba') { const q = bez(p, 1); ell(ctx, q[0], q[1], rad(N) - 1, rad(N) - 1); ctx.fillStyle = c.paw; ctx.fill(); }
}
function fluffCollar(ctx, c, y, w) {
  ctx.beginPath(); ctx.moveTo(-w, y - 26);
  const n = 4; for (let i = 0; i < n; i++) { const x0 = -w + (2 * w / n) * i, x1 = x0 + 2 * w / n; ctx.quadraticCurveTo((x0 + x1) / 2, y + 30 - Math.abs(i - 1.5) * 9, x1, y - (i === n - 1 ? 26 : 2)); }
  ctx.closePath(); fs(ctx, c.belly, 5);
}

function cat(ctx, who, x, y, s = 1, o = {}) {
  const c = CATS[who];
  const { pose = 'sit', t = 0, flip = false, squash = 1, rot = 0, alpha = 1, tilt = 0, armL = 0.2, armR = 0.2, run = 0, noShadow = false, headDy = 0 } = o;
  if (alpha <= 0) return;
  const S = s * c.size;
  const wag = Math.sin(t * 3.1 + who.length * 1.7) * 9;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (!noShadow && pose !== 'head') shadow(ctx, x + (pose === 'quad' || pose === 'crouch' ? (flip ? 70 : -70) * S : 0), y + 2, (pose === 'quad' || pose === 'crouch' || pose === 'flat' || pose === 'dead' ? 130 : 84) * S);
  ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.scale(S, S);
  if (rot) ctx.rotate(rot);
  if (squash !== 1) ctx.scale(1 + (1 - squash) * 0.6, squash);
  ctx.lineJoin = 'round';
  const head = (hx, hy, extra = 0) => { ctx.save(); ctx.translate(hx, hy + headDy); ctx.rotate(tilt + extra); catHead(ctx, who, o); ctx.restore(); };
  const tailW = c.fluffy ? 46 : 30;

  if (pose === 'head') { head(0, 0); ctx.restore(); return; }

  if (pose === 'stand') {
    tailDraw(ctx, c, who, [44, -58, 124, -44, 150, -118, 112 + wag, -168], tailW);
    for (const sd of [-1, 1]) { capsule(ctx, sd * 26, -64, sd * 26, -18, 32, c.base); ell(ctx, sd * 28, -11, 26, 14); fs(ctx, c.paw, 6); }
    ell(ctx, 0, -106, 60, 66); fs(ctx, c.base, 6);
    ctx.save(); ell(ctx, 0, -106, 60, 66); ctx.clip();
    if (who === 'simba' || who === 'floppy' || who === 'saki') { ell(ctx, 0, -94, 34, 48); ctx.fillStyle = c.belly; ctx.fill(); }
    if (who === 'simba') for (const sd of [-1, 1]) { line(ctx, sd * 62, -110, sd * 44, -108, 7, c.dark); line(ctx, sd * 62, -90, sd * 46, -90, 7, c.dark); }
    if (who === 'macy') { ell(ctx, 50, -88, 30, 40); ctx.fillStyle = c.patch; ctx.fill(); line(ctx, 62, -100, 40, -96, 6, c.dark); line(ctx, 62, -80, 42, -78, 6, c.dark); }
    if (who === 'cali') { ell(ctx, -34, -116, 28, 30); ctx.fillStyle = c.dark; ctx.fill(); }
    ctx.restore();
    if (c.fluffy) fluffCollar(ctx, c, -142, 54);
    const arm = (sd, a) => { const sx = sd * 50, sy = -148, ex = sx + sd * Math.sin(a) * 62, ey = sy + Math.cos(a) * 62; capsule(ctx, sx, sy, ex, ey, 28, c.base); ell(ctx, ex, ey, 16, 16); fs(ctx, c.paw, 6); };
    if (armL <= 1.4) arm(-1, armL); if (armR <= 1.4) arm(1, armR);
    head(0, -220);
    if (armL > 1.4) arm(-1, armL); if (armR > 1.4) arm(1, armR);
  } else if (pose === 'sit') {
    tailDraw(ctx, c, who, [50, -24, 132, -8, 152, -72, 114 + wag, -114], tailW);
    for (const sd of [-1, 1]) { ell(ctx, sd * 52, -11, 24, 13); fs(ctx, c.paw, 6); }
    const body = () => { ctx.beginPath(); ctx.moveTo(0, -142); ctx.bezierCurveTo(48, -142, 72, -70, 68, -34); ctx.bezierCurveTo(66, -4, 30, 0, 0, 0); ctx.bezierCurveTo(-30, 0, -66, -4, -68, -34); ctx.bezierCurveTo(-72, -70, -48, -142, 0, -142); ctx.closePath(); };
    body(); fs(ctx, c.base, 6);
    ctx.save(); body(); ctx.clip();
    if (who === 'simba' || who === 'floppy' || who === 'saki') { ell(ctx, 0, -60, 34, 50); ctx.fillStyle = c.belly; ctx.fill(); }
    if (who === 'simba') for (const sd of [-1, 1]) { line(ctx, sd * 70, -62, sd * 50, -60, 7, c.dark); line(ctx, sd * 70, -42, sd * 52, -42, 7, c.dark); }
    if (who === 'macy') { ell(ctx, 56, -50, 30, 40); ctx.fillStyle = c.patch; ctx.fill(); line(ctx, 68, -62, 46, -58, 6, c.dark); line(ctx, 68, -42, 48, -40, 6, c.dark); }
    if (who === 'cali') { ell(ctx, -40, -66, 28, 32); ctx.fillStyle = c.dark; ctx.fill(); }
    ctx.restore();
    if (c.fluffy) fluffCollar(ctx, c, -104, 52);
    for (const sd of [-1, 1]) { capsule(ctx, sd * 17, -56, sd * 17, -18, 25, who === 'saki' || who === 'cali' ? c.base : c.belly); ell(ctx, sd * 18, -10, 19, 12); fs(ctx, c.paw, 6); }
    head(0, -180);
  } else if (pose === 'quad' || pose === 'crouch') {
    const low = pose === 'crouch';
    const bob = low ? 0 : Math.abs(Math.sin(run * Math.PI * 2)) * 10;
    ctx.translate(0, -bob);
    tailDraw(ctx, c, who, low ? [-168, -50, -226, -62, -250, -30, -290, -36 + wag * 0.4] : [-165, -90, -216, -102, -244, -150, -206 + wag, -192], tailW);
    const a = Math.sin(run * Math.PI * 2) * 0.95;
    const leg = (hx, ang, near) => { const ex = hx + Math.sin(ang) * 54, ey = -60 + Math.cos(ang) * 54 + bob; capsule(ctx, hx, -64, ex, ey, 28, near ? c.base : c.dark === '#f08a2e' ? c.base : c.base); ell(ctx, ex + 6, ey, 17, 12); fs(ctx, c.paw, 6); };
    if (!low) { leg(-140, -a, false); leg(-22, a, false); }
    ell(ctx, -80, low ? -50 : -86, 100, low ? 44 : 50); fs(ctx, c.base, 6);
    ctx.save(); ell(ctx, -80, low ? -50 : -86, 100, low ? 44 : 50); ctx.clip();
    if (who === 'simba' || who === 'floppy') { ell(ctx, -70, low ? -14 : -44, 84, 24); ctx.fillStyle = c.belly; ctx.fill(); for (const dx of [-130, -104, -78]) line(ctx, dx, low ? -98 : -140, dx + 4, low ? -72 : -112, 8, c.dark); }
    if (who === 'macy') { ell(ctx, -110, low ? -70 : -108, 50, 34); ctx.fillStyle = c.patch; ctx.fill(); }
    if (who === 'cali') { ell(ctx, -120, low ? -62 : -100, 40, 30); ctx.fillStyle = c.dark; ctx.fill(); ell(ctx, -50, low ? -30 : -60, 26, 22); ctx.fill(); }
    ctx.restore();
    if (!low) { leg(-112, a, true); leg(4, -a, true); }
    else { for (const dx of [30, 62]) { ell(ctx, dx, -11, 24, 13); fs(ctx, c.paw, 6); } }
    head(low ? 18 : 14, low ? -88 : -124);
  } else if (pose === 'dead') {
    // on its back, feet in the air, head resting to the right
    const tw = Math.sin(t * 10) * 3;
    tailDraw(ctx, c, who, [-26, -44, -90, -66, -120, -26, -156, -22], tailW);
    capsule(ctx, -12, -92, -34, -142 + tw, 26, c.base); ell(ctx, -36, -146 + tw, 17, 14); fs(ctx, c.paw, 6);
    capsule(ctx, 22, -98, 14, -152 - tw, 26, c.base); ell(ctx, 13, -156 - tw, 17, 14); fs(ctx, c.paw, 6);
    ell(ctx, 40, -62, 82, 58); fs(ctx, c.base, 6);
    ctx.save(); ell(ctx, 40, -62, 82, 58); ctx.clip(); ell(ctx, 40, -74, 56, 38); ctx.fillStyle = c.belly; ctx.fill(); ctx.restore();
    capsule(ctx, 70, -104, 78, -150 + tw, 26, c.base); ell(ctx, 79, -154 + tw, 16, 14); fs(ctx, c.paw, 6);
    ctx.save(); ctx.translate(146, -92); ctx.rotate(1.15); catHead(ctx, who, o); ctx.restore();
  } else if (pose === 'flat') {
    tailDraw(ctx, c, who, [136, -36, 176, -46, 196, -14, 232, -18], tailW * 0.9);
    ell(ctx, 146, -11, 26, 13); fs(ctx, c.paw, 6);
    ell(ctx, 56, -38, 106, 38); fs(ctx, c.base, 6);
    ctx.save(); ell(ctx, 56, -38, 106, 38); ctx.clip();
    if (who === 'macy') { ell(ctx, 96, -56, 46, 26); ctx.fillStyle = c.patch; ctx.fill(); }
    if (who === 'cali') { ell(ctx, 100, -52, 40, 24); ctx.fillStyle = c.dark; ctx.fill(); }
    if (who === 'simba' || who === 'floppy') for (const dx of [70, 96, 122]) line(ctx, dx, -80, dx + 4, -58, 8, c.dark);
    ctx.restore();
    ell(ctx, -128, -11, 26, 13); fs(ctx, c.paw, 6);
    head(-46, -60, -0.1);
    ell(ctx, 30, -9, 24, 12); fs(ctx, c.paw, 6);
  }
  ctx.restore();
}

// ---------- Bethany ----------
const B = { hair: '#7b4a2f', hairHi: '#9d6b47', skin: '#f7ddcd', suit: '#2a3780', pants: '#3b3b4d', shoe: '#231b2f', pj: '#a48be0', teal: '#2ec4b6' };

function bag(ctx, x, y, s = 1, o = {}) {   // origin: top-centre (hand)
  const { open = 0, eyes = 0, rot = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-22, 16); ctx.quadraticCurveTo(0, -30, 22, 16); ctx.strokeStyle = OL; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = '#b97d46'; ctx.lineWidth = 6; ctx.stroke();
  rr(ctx, -48, 10, 96, 78, 13); fs(ctx, '#dba56c', 6);
  if (open > 0) {
    ctx.beginPath(); ctx.moveTo(-40, 14); ctx.quadraticCurveTo(0, 14 + 38 * open, 40, 14); ctx.closePath(); ctx.fillStyle = '#1e1830'; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke();
    if (eyes > 0) for (const sd of [-1, 1]) { ell(ctx, sd * 12, 14 + 13 * open, 6.5 * eyes, 8 * eyes * open); ctx.fillStyle = '#ffd92e'; ctx.fill(); ell(ctx, sd * 12, 14 + 13 * open, 2 * eyes, 6 * eyes * open); ctx.fillStyle = '#1e1830'; ctx.fill(); }
  } else { line(ctx, -48, 36, 48, 36, 4, '#b97d46'); }
  rr(ctx, -8, 30, 16, 14, 4); fs(ctx, '#ffd23f', 4);
  ctx.restore();
}

function bethany(ctx, x, y, s = 1, o = {}) {
  const { eyes = 'normal', mouth = 'smile', armL = 0.12, armR = 0.12, outfit = 'suit', boots = false, phones = null, shades = false, lanyard = false,
          bagHand = null, walk = null, flip = false, tilt = 0, lensWhite = 0, glint = -1, brow = 'none', alpha = 1, noShadow = false, bob: bobIn = 0, blush = true, sweatA = 0 } = o;
  if (alpha <= 0) return {};
  const bob = (walk === null ? 0 : Math.abs(Math.sin(walk * Math.PI * 2)) * 8) + bobIn;
  const f = flip ? -1 : 1;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (!noShadow) shadow(ctx, x, y + 4, 118 * s, 22 * s);
  ctx.translate(x, y - bob * s); ctx.scale(f * s, s); ctx.lineJoin = 'round';
  // hair (back)
  ctx.beginPath(); ctx.moveTo(-98, -420); ctx.bezierCurveTo(-134, -360, -128, -250, -122, -172); ctx.lineTo(-98, -190); ctx.lineTo(-80, -172); ctx.lineTo(-60, -192);
  ctx.lineTo(60, -192); ctx.lineTo(80, -172); ctx.lineTo(98, -190); ctx.lineTo(122, -172); ctx.bezierCurveTo(128, -250, 134, -360, 98, -420); ctx.closePath(); fs(ctx, B.hair, 6);
  // legs
  const wl = walk === null ? 0 : Math.sin(walk * Math.PI * 2);
  for (const sd of [-1, 1]) {
    const dx = wl * sd * 12, lift = Math.max(0, wl * sd) * 12;
    if (boots) {
      rr(ctx, sd * 22 - 19 + dx, -122, 38, 40, 4); fs(ctx, outfit === 'pj' ? B.pj : B.pants, 6);
      rr(ctx, sd * 24 - 27 + dx, -100 - lift, 54, 86, 10); fs(ctx, '#ffd23f', 6);
      ell(ctx, sd * 34 + dx, -14 - lift, 42, 20); fs(ctx, '#ffd23f', 6);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(sd * 24 - 23 + dx, -44 - lift, 46, 24);
      rr(ctx, sd * 24 - 31 + dx, -108 - lift, 62, 18, 7); fs(ctx, '#ffb703', 6);
      rr(ctx, sd * 24 - 16 + dx, -80 - lift, 9, 36, 4); ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fill();
    } else {
      rr(ctx, sd * 22 - 19 + dx, -122, 38, 104 - lift, 6); fs(ctx, outfit === 'pj' ? B.pj : B.pants, 6);
      ell(ctx, sd * 30 + dx, -12 - lift, 36, 18); fs(ctx, outfit === 'pj' ? '#ff9fc0' : B.shoe, 6);
    }
  }
  // torso
  const torso = () => { ctx.beginPath(); ctx.moveTo(-60, -270); ctx.lineTo(60, -270); ctx.quadraticCurveTo(82, -270, 82, -246); ctx.lineTo(78, -128); ctx.quadraticCurveTo(78, -114, 62, -114); ctx.lineTo(-62, -114); ctx.quadraticCurveTo(-78, -114, -78, -128); ctx.lineTo(-82, -246); ctx.quadraticCurveTo(-82, -270, -60, -270); ctx.closePath(); };
  torso(); fs(ctx, outfit === 'pj' ? B.pj : B.suit, 6);
  ctx.save(); torso(); ctx.clip();
  if (outfit === 'suit') {
    ctx.beginPath(); ctx.moveTo(-24, -272); ctx.lineTo(24, -272); ctx.lineTo(0, -216); ctx.closePath(); fs(ctx, '#fff', 5);
    line(ctx, -24, -272, -42, -232, 4); line(ctx, -42, -232, 0, -216, 4); line(ctx, 24, -272, 42, -232, 4); line(ctx, 42, -232, 0, -216, 4);
    for (const by of [-186, -158]) { ell(ctx, 0, by, 6, 6); ctx.fillStyle = '#ffd23f'; ctx.fill(); }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 14; i++) { ell(ctx, -66 + (i % 5) * 33 + ((i / 5 | 0) % 2) * 16, -246 + (i / 5 | 0) * 44, 6, 6); ctx.fill(); }
  }
  ctx.restore();
  if (lanyard) {
    for (const sd of [-1, 1]) { line(ctx, sd * 34, -270, 0, -200, 13); line(ctx, sd * 34, -270, 0, -200, 6, '#ff5d8f'); }
    L.keys(ctx, 0, -190, 0.62, 0.9);
  }
  if (phones === 'neck') {
    ctx.beginPath(); ctx.moveTo(-74, -276); ctx.bezierCurveTo(-60, -226, 60, -226, 74, -276); ctx.strokeStyle = OL; ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = B.teal; ctx.lineWidth = 12; ctx.stroke();
  }
  // arms
  const hands = {};
  const armDraw = (sd, a, key) => {
    const sx = sd * 76, sy = -250, ex = sx + sd * Math.sin(a) * 98, ey = sy + Math.cos(a) * 98;
    capsule(ctx, sx, sy, ex, ey, 38, outfit === 'pj' ? B.pj : B.suit); ell(ctx, ex, ey, 19, 19); fs(ctx, B.skin, 6);
    hands[key] = [x + f * ex * s, y - bob * s + ey * s];
  };
  for (const [sd, a, key] of [[-1, armL, 'hl'], [1, armR, 'hr']]) {
    if (a <= 1.75) armDraw(sd, a, key);
    else hands[key] = [x + f * (sd * 76 + sd * Math.sin(a) * 98) * s, y - bob * s + (-250 + Math.cos(a) * 98) * s];
  }
  // head
  ctx.save(); ctx.translate(0, -352); ctx.rotate(tilt);
  ell(ctx, 0, 0, 92, 84); fs(ctx, B.skin, 6);
  if (blush) { ctx.save(); ctx.globalAlpha *= 0.6; for (const sd of [-1, 1]) { ell(ctx, sd * 64, 34, 17, 10); ctx.fillStyle = '#ff9fb0'; ctx.fill(); } ctx.restore(); }
  // lenses, then eyes
  for (const sd of [-1, 1]) { ell(ctx, sd * 40, 2, 32, 31); ctx.fillStyle = shades ? '#1e1830' : `rgba(255,255,255,${0.3 + 0.7 * lensWhite})`; ctx.fill(); }
  const ey = 4;
  if (!shades && lensWhite < 0.95) for (const sd of [-1, 1]) {
    const ex = sd * 40; ctx.strokeStyle = '#4a2f22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    if (eyes === 'normal') { ell(ctx, ex, ey, 10, 14); ctx.fillStyle = '#4a2f22'; ctx.fill(); ell(ctx, ex - 3, ey - 5, 4, 4); ctx.fillStyle = '#fff'; ctx.fill(); }
    else if (eyes === 'happy') { ctx.beginPath(); ctx.moveTo(ex - 13, ey + 5); ctx.quadraticCurveTo(ex, ey - 13, ex + 13, ey + 5); ctx.stroke(); }
    else if (eyes === 'closed') { ctx.beginPath(); ctx.moveTo(ex - 13, ey - 2); ctx.quadraticCurveTo(ex, ey + 11, ex + 13, ey - 2); ctx.stroke(); }
    else if (eyes === 'squint') { ctx.beginPath(); ctx.moveTo(ex - sd * 11, ey - 10); ctx.lineTo(ex + sd * 9, ey); ctx.lineTo(ex - sd * 11, ey + 10); ctx.stroke(); }
    else if (eyes === 'wide') { ell(ctx, ex, ey, 15, 16); fs(ctx, '#fff', 4, '#4a2f22'); ell(ctx, ex, ey, 5, 6); ctx.fillStyle = '#4a2f22'; ctx.fill(); }
    else if (eyes === 'smug') { ctx.save(); ctx.beginPath(); ctx.rect(ex - 16, ey - 2, 32, 22); ctx.clip(); ell(ctx, ex, ey, 10, 14); ctx.fillStyle = '#4a2f22'; ctx.fill(); ctx.restore(); line(ctx, ex - 14, ey - 2, ex + 14, ey - 2, 6, '#4a2f22'); }
  }
  // mouth
  ctx.strokeStyle = '#6a2f2a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  if (mouth === 'smile') { ctx.beginPath(); ctx.moveTo(-14, 46); ctx.quadraticCurveTo(0, 60, 14, 46); ctx.stroke(); }
  else if (mouth === 'smirk') { ctx.beginPath(); ctx.moveTo(-12, 52); ctx.quadraticCurveTo(4, 58, 18, 42); ctx.stroke(); }
  else if (mouth === 'flat') { ctx.beginPath(); ctx.moveTo(-10, 52); ctx.lineTo(10, 52); ctx.stroke(); }
  else if (mouth === 'o') { ell(ctx, 0, 52, 8, 10); fs(ctx, '#8a2a3a', 4, '#6a2f2a'); }
  else if (mouth === 'grin') { ctx.beginPath(); ctx.moveTo(-19, 42); ctx.lineTo(19, 42); ctx.quadraticCurveTo(16, 68, 0, 68); ctx.quadraticCurveTo(-16, 68, -19, 42); ctx.closePath(); fs(ctx, '#8a2a3a', 4, '#6a2f2a'); ell(ctx, 0, 62, 9, 5); ctx.fillStyle = '#ff8fa3'; ctx.fill(); }
  else if (mouth === 'wavy') { ctx.beginPath(); ctx.moveTo(-15, 52); ctx.quadraticCurveTo(-7, 44, 0, 52); ctx.quadraticCurveTo(7, 60, 15, 52); ctx.stroke(); }
  // hair (front)
  ctx.beginPath(); ctx.moveTo(-100, 14); ctx.bezierCurveTo(-116, -80, -58, -112, 0, -112); ctx.bezierCurveTo(58, -112, 116, -80, 100, 14);
  ctx.bezierCurveTo(88, -44, 40, -64, -14, -70); ctx.bezierCurveTo(-56, -64, -90, -40, -100, 14); ctx.closePath(); fs(ctx, B.hair, 6);
  ctx.beginPath(); ctx.moveTo(-60, -80); ctx.quadraticCurveTo(-30, -98, 12, -96); ctx.strokeStyle = B.hairHi; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 99, 0); ctx.bezierCurveTo(sd * 114, 50, sd * 106, 112, sd * 94, 158); ctx.lineTo(sd * 76, 138); ctx.bezierCurveTo(sd * 72, 100, sd * 76, 50, sd * 86, 0); ctx.closePath(); fs(ctx, B.hair, 6); }
  // brows
  if (brow !== 'none' && !shades) for (const sd of [-1, 1]) {
    const up = brow === 'up' ? -6 : 0, sl = brow === 'angry' ? 9 : brow === 'smug' ? (sd === 1 ? -9 : 3) : 0;
    line(ctx, sd * 56, -38 + up - sl * 0.4, sd * 24, -40 + up + sl, 6, B.hair);
  }
  // glasses
  const frame = '#3b2f4a';
  for (const sd of [-1, 1]) {
    ell(ctx, sd * 40, 2, 32, 31); if (lensWhite > 0 && !shades) { ctx.fillStyle = `rgba(255,255,255,${lensWhite})`; ctx.fill(); } ctx.strokeStyle = frame; ctx.lineWidth = shades ? 9 : 7; ctx.stroke();
    if (shades) { ctx.save(); ell(ctx, sd * 40, 2, 28, 27); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(sd * 40 - 26, 12); ctx.lineTo(sd * 40 + 2, -26); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sd * 40 - 12, 20); ctx.lineTo(sd * 40 + 12, -14); ctx.stroke(); ctx.restore(); }
    if (glint >= 0 && glint <= 1) { ctx.save(); ell(ctx, sd * 40, 2, 29, 28); ctx.clip(); ctx.translate(sd * 40 - 70 + glint * 140, 2); ctx.rotate(0.5); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(-12, -60, 24, 120); ctx.fillRect(22, -60, 8, 120); ctx.restore(); }
    line(ctx, sd * 72, -2, sd * 93, -8, 7, frame);
  }
  line(ctx, -9, 0, 9, 0, 7, frame);
  if (phones === 'on') {
    ctx.beginPath(); ctx.moveTo(-112, -6); ctx.bezierCurveTo(-124, -160, 124, -160, 112, -6); ctx.strokeStyle = OL; ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = B.teal; ctx.lineWidth = 17; ctx.stroke();
    for (const sd of [-1, 1]) { rr(ctx, sd * 116 - 26, -44, 52, 96, 20); fs(ctx, B.teal, 6); rr(ctx, sd * 116 - (sd === 1 ? 26 : -8), -32, 18, 72, 8); fs(ctx, '#1c8f85', 0); }
  }
  if (sweatA > 0) L.sweat(ctx, 96, -66, 1.1, sweatA);
  ctx.restore();
  for (const [sd, a, key] of [[-1, armL, 'hl'], [1, armR, 'hr']]) if (a > 1.75) armDraw(sd, a, key);
  ctx.restore();
  if (bagHand) { const h = hands[bagHand === 'L' ? 'hl' : 'hr']; bag(ctx, h[0], h[1], s, o.bagOpts || {}); }
  hands.head = [x, y - bob * s - 352 * s];
  return hands;
}
function bethHand(x, y, s, side, a, flip = false) { const f = flip ? -1 : 1; return [x + f * (side * 76 + side * Math.sin(a) * 98) * s, y + (-250 + Math.cos(a) * 98) * s]; }

module.exports = { CATS, cat, catHead, bethany, bethHand, bag, looseHelmet, B };

};
defs['people2']=function(module,exports,require){
// Bethany and Tanmay, version 4: fashion-illustration proportions, shaped bodies, relaxed stances, fuller hair and faces.
// Origin at the feet. Bethany is about 800 units tall with hair, Tanmay about 850.
const L = require('./lib');
const { OL, ell, rr, line, shadow, txt } = L;
const LW = 4.5, HS = 1.22;         // outline weight; the head is drawn a little larger than life

const WHO = {
  bethany: { skin: '#fbe0d1', skinSh: '#f1c0ab', blush: '#ff8fa0', hair: '#70462a', hairDk: '#4d2e1a', hairHi: '#b07d50', hairTip: '#cba06c',
    irisA: '#4f3418', irisB: '#bb9550', lash: '#2a1810', brow: '#5a3a22', lip: '#d8525e', lipDk: '#9a2f3c', sh: 72, waist: 57, hip: 82, hipJ: 35, thigh: 76, knee: 48, ankle: 31, arm: [39, 31, 23], neck: 17, k: 1 },   // build B, chosen 5 Dec
  tanmay: { skin: '#c98f66', skinSh: '#ad7652', blush: '#de6f5c', hair: '#1d181b', hairDk: '#0f0c0e', hairHi: '#51454d', hairTip: '#1d181b',
    irisA: '#26160d', irisB: '#73492a', lash: '#1d181b', brow: '#1d181b', lip: '#7a4638', lipDk: '#5a2f26', sh: 92, waist: 60, hip: 57, k: 1.05 },
};
const FIT = {
  cardigan: { top: '#f1e4d1', topSh: '#dccab0', layer: '#e3a9b3', layerSh: '#cb8a95', pants: '#566d9d', pantsSh: '#445885', shoe: '#fdfaf3' },
  scrubs: { top: '#3f8fb5', topSh: '#2f7799', layer: null, pants: '#3f8fb5', pantsSh: '#2f7799', shoe: '#fdfaf3' },
  blazer: { top: '#fbf8f1', topSh: '#e0d9c8', layer: '#7d5234', layerSh: '#5e3b24', pants: '#2e3c60', pantsSh: '#222e4b', shoe: '#a3703f' },   // brown corduroy blazer, dark jeans (his note, 5 Dec)
};
const stroke = (ctx, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const fill = (ctx, col, w = LW) => { ctx.fillStyle = col; ctx.fill(); if (w) stroke(ctx, OL, w); };

function segPath(ctx, x0, y0, x1, y1, w0, w1) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
  ctx.beginPath(); ctx.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); ctx.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
  ctx.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true); ctx.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2); ctx.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true); ctx.closePath();
}
// several segments drawn as one outlined shape (no seams at the joints); each seg: [x0,y0,x1,y1,w0,w1,colour]
function chain(ctx, segs) {
  for (const s of segs) { segPath(ctx, s[0], s[1], s[2], s[3], s[4], s[5]); stroke(ctx, OL, LW * 2); }
  for (const s of segs) { segPath(ctx, s[0], s[1], s[2], s[3], s[4], s[5]); ctx.fillStyle = s[6]; ctx.fill(); }
}

function facePath(ctx, male) {
  ctx.beginPath(); ctx.moveTo(0, -750);
  if (male) { ctx.bezierCurveTo(54, -750, 67, -710, 66, -672); ctx.bezierCurveTo(65, -642, 60, -620, 46, -604); ctx.bezierCurveTo(34, -591, 16, -585, 0, -585);
    ctx.bezierCurveTo(-16, -585, -34, -591, -46, -604); ctx.bezierCurveTo(-60, -620, -65, -642, -66, -672); ctx.bezierCurveTo(-67, -710, -54, -750, 0, -750); }
  else { ctx.bezierCurveTo(52, -750, 65, -712, 64, -672); ctx.bezierCurveTo(63, -640, 50, -612, 26, -597); ctx.quadraticCurveTo(12, -589, 0, -589);
    ctx.quadraticCurveTo(-12, -589, -26, -597); ctx.bezierCurveTo(-50, -612, -63, -640, -64, -672); ctx.bezierCurveTo(-65, -712, -52, -750, 0, -750); }
  ctx.closePath();
}

function eye(ctx, c, sd, male, kind, look) {
  const ex = sd * (male ? 28 : 29), ey = male ? -661 : -654, z = male ? 1 : 1.32, top = male ? 9.5 : 12.5, bot = male ? 7.5 : 9.5;
  ctx.save(); ctx.translate(ex, ey); ctx.scale(sd * z, z);
  if (kind === 'happy' || kind === 'closed') {
    ctx.beginPath(); if (kind === 'happy') { ctx.moveTo(-14, 4); ctx.quadraticCurveTo(1, -12, 17, 3); } else { ctx.moveTo(-14, -2); ctx.quadraticCurveTo(1, 9, 17, -3); }
    stroke(ctx, c.lash, male ? 5 : 4.6);
    if (!male) for (const q of [0, 1]) { ctx.beginPath(); ctx.moveTo(13 + q * 3, (kind === 'happy' ? 0 : 0) + q * 2); ctx.lineTo(21 + q * 2, kind === 'happy' ? -5 + q * 4 : 5 - q * 3); stroke(ctx, c.lash, 2.8); }
    ctx.restore(); return;
  }
  const t = kind === 'wide' ? top + 3.5 : top, b = kind === 'wide' ? bot + 3 : bot, half = kind === 'half';
  const shape = () => { ctx.beginPath(); ctx.moveTo(-15, 3); ctx.bezierCurveTo(-9, -t, 9, -t - 1, 17, -3); ctx.bezierCurveTo(13, b, -4, b + 1, -15, 3); ctx.closePath(); };
  shape(); ctx.fillStyle = '#fffdfb'; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  const ix = 1 + look * 5 * sd, ir = kind === 'wide' ? 8.5 : male ? 9.2 : 10.6;
  const g = ctx.createLinearGradient(0, -ir, 0, ir + 2); g.addColorStop(0, c.irisA); g.addColorStop(0.55, c.irisB); g.addColorStop(1, c.irisB);
  ell(ctx, ix, 0, ir, ir + 1.5); ctx.fillStyle = g; ctx.fill(); ell(ctx, ix, 0, ir, ir + 1.5); stroke(ctx, c.irisA, 1.4);
  ell(ctx, ix, 0.5, ir * 0.42, ir * 0.5); ctx.fillStyle = '#150c08'; ctx.fill();
  ctx.fillStyle = 'rgba(40,20,10,0.24)'; ctx.fillRect(-20, -t - 4, 40, half ? t + 4 : 6.5);
  ell(ctx, ix - 3.6 * sd, -4.6, 3.2, 3.2); ctx.fillStyle = '#fff'; ctx.fill(); if (!male) { ell(ctx, ix + 4 * sd, 5, 1.8, 1.8); ctx.fill(); }
  if (half) { ctx.fillStyle = c.skin; ctx.fillRect(-20, -t - 4, 40, t + 3); }
  ctx.restore();
  ctx.beginPath();
  if (half) { ctx.moveTo(-15, 1); ctx.quadraticCurveTo(0, -3, 17, -2); } else { ctx.moveTo(-15, 3); ctx.bezierCurveTo(-9, -t, 9, -t - 1, 17, -3); }
  if (!male) ctx.lineTo(22.5, -8.5);
  stroke(ctx, c.lash, male ? 4.4 : 4.4);
  if (!male) {
    ctx.beginPath(); ctx.moveTo(13, -7.5); ctx.lineTo(18.5, -13); stroke(ctx, c.lash, 2.4); ctx.beginPath(); ctx.moveTo(7, -t + 1.5); ctx.lineTo(10, -t - 4); stroke(ctx, c.lash, 2.2);
    ctx.beginPath(); ctx.moveTo(-1, b + 0.6); ctx.quadraticCurveTo(9, b, 16, -1); stroke(ctx, 'rgba(60,30,20,0.5)', 1.6);
    if (!half) { ctx.beginPath(); ctx.moveTo(-10, -t - 4.5); ctx.quadraticCurveTo(2, -t - 8, 14, -t - 4); stroke(ctx, 'rgba(170,105,85,0.5)', 1.6); }
  }
  ctx.restore();
}

function mouth(ctx, c, male, kind) {
  const y = male ? -608 : -612;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const open = () => { ctx.beginPath(); ctx.moveTo(-17, y - 5); ctx.quadraticCurveTo(0, y - 1, 17, y - 5); ctx.quadraticCurveTo(14, y + 12, 0, y + 13); ctx.quadraticCurveTo(-14, y + 12, -17, y - 5); ctx.closePath(); };
  if (kind === 'grin') { open(); ctx.fillStyle = '#7a2230'; ctx.fill(); ctx.save(); open(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(-16, y - 6, 32, 7.5); ell(ctx, 0, y + 12.5, 9, 5); ctx.fillStyle = '#f08a98'; ctx.fill(); ctx.restore(); open(); stroke(ctx, male ? c.lipDk : c.lip, male ? 3 : 4.2); }
  else if (kind === 'o') { ctx.beginPath(); ctx.ellipse(0, y + 2, 6.5, 8.5, 0, 0, Math.PI * 2); ctx.fillStyle = '#7a2230'; ctx.fill(); stroke(ctx, male ? c.lipDk : c.lip, male ? 3 : 4.2); }
  else if (male) {
    ctx.beginPath();
    if (kind === 'smile') { ctx.moveTo(-16, y - 5); ctx.quadraticCurveTo(0, y + 10, 16, y - 5); }
    else if (kind === 'smirk') { ctx.moveTo(-12, y + 1); ctx.quadraticCurveTo(3, y + 7, 15, y - 5); }
    else if (kind === 'shy') { ctx.moveTo(-9, y); ctx.quadraticCurveTo(0, y + 6, 9, y); }
    else if (kind === 'wavy') { ctx.moveTo(-12, y + 1); ctx.quadraticCurveTo(-6, y - 4, 0, y + 1); ctx.quadraticCurveTo(6, y + 6, 12, y + 1); }
    else { ctx.moveTo(-9, y + 2); ctx.lineTo(9, y + 2); }
    stroke(ctx, c.lipDk, 3.8);
  } else {
    const up = kind === 'smile' ? 6 : kind === 'shy' ? 4 : kind === 'flat' ? 0 : 2, w = kind === 'shy' ? 12 : 16.5;
    ctx.beginPath(); ctx.moveTo(-w, y - up * 0.7); ctx.quadraticCurveTo(-w * 0.45, y - 7, 0, y - 3.5); ctx.quadraticCurveTo(w * 0.45, y - 7, w, y - up * 0.7);
    ctx.quadraticCurveTo(w * 0.5, y + 10, 0, y + 10.5); ctx.quadraticCurveTo(-w * 0.5, y + 10, -w, y - up * 0.7); ctx.closePath(); ctx.fillStyle = c.lip; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w, y - up * 0.7);
    if (kind === 'wavy') { ctx.quadraticCurveTo(-w / 2, y - 3, 0, y + 1); ctx.quadraticCurveTo(w / 2, y + 5, w, y - up * 0.7); } else ctx.quadraticCurveTo(0, y + up * 0.9, w, y - up * 0.7);
    stroke(ctx, c.lipDk, 2.2);
    ell(ctx, 3, y + 5.5, 4.5, 1.7); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    if (kind === 'smile') for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * (w + 4), y - 7); ctx.quadraticCurveTo(sd * (w + 6), y - 3, sd * (w + 3), y); stroke(ctx, 'rgba(190,110,90,0.45)', 2); }
  }
  ctx.restore();
}

function person(ctx, who, x, y, s = 1, o = {}) {
  const c = Object.assign({}, WHO[who], o.body || {}), male = who === 'tanmay';
  const { outfit = male ? 'blazer' : 'cardigan', hair = 'down', eyes = 'normal', mouth: mk = 'smile', brow = 'soft', blush = 0.3, look = 0,
          armL = male ? 'pocket' : [0.1, 0.1], armR = [0.08, 0.12], flip = false, tilt = 0, sweat = 0, badge = null, steth = false, noShadow = false, walk = null, lean = male ? -1 : 1,
          glasses = male ? 'frames' : 'none', top = null, bottom = null, shoes = null, hat = null, scarf = null, earrings = null } = o;
  const k = Object.assign({}, FIT[outfit]); if (outfit === 'scrubs' && o.scrubs) { k.top = k.pants = o.scrubs; k.topSh = k.pantsSh = o.scrubsSh || o.scrubs; }
  // wardrobe options (all optional; with none of them set the drawing is exactly the series one)
  if (top) k.layer = null; Object.assign(k, o.fit || {});
  const skinLeg = top === 'dress' || bottom === 'skirt' || bottom === 'long' || bottom === 'shorts', shortSl = outfit === 'scrubs' || top === 'tee', noSl = top === 'dress', plainTop = !!top, ponyH = !['down', 'bob', 'bun', 'braid'].includes(hair);
  const dk = h => /^#[0-9a-f]{6}$/i.test(h) ? '#' + [1, 3, 5].map(i => Math.round(parseInt(h.substr(i, 2), 16) * 0.8).toString(16).padStart(2, '0')).join('') : h;
  const specs = kind => { if (!kind || kind === 'none') return; const fr = kind === 'sun' ? '#1c2426' : '#37333f', cy = male ? -660.5 : -654, cx = male ? 28 : 29;
    for (const sd of [-1, 1]) { if (kind === 'round') ell(ctx, sd * cx, cy, 21, 20); else rr(ctx, sd * cx - 23, cy - 16.5, 46, 33, kind === 'sun' ? 14 : 11); ctx.fillStyle = kind === 'sun' ? 'rgba(28,36,38,0.92)' : 'rgba(255,255,255,0.13)'; ctx.fill(); stroke(ctx, fr, 3); line(ctx, sd * (cx + 23), cy - 4.5, sd * 66, cy - 7.5, 3, fr); ctx.beginPath(); ctx.moveTo(sd * cx - 14, cy - 9.5); ctx.lineTo(sd * cx - 4, cy - 9.5); stroke(ctx, 'rgba(255,255,255,0.7)', 2.4); }
    line(ctx, -5, cy - 2.5, 5, cy - 2.5, 3, fr); };
  const S = s * c.k, f = flip ? -1 : 1, hands = {}, SH = c.sh, WA = c.waist + (outfit === 'scrubs' ? 5 : 0), HP = c.hip, hipX = lean * 7;
  ctx.save(); ctx.lineJoin = 'round';
  if (!noShadow) shadow(ctx, x, y + 3, 130 * S, 20 * S);
  ctx.translate(x, y); ctx.scale(f * S, S);
  const wl = walk === null ? 0 : Math.sin(walk * Math.PI * 2);
  const headOn = () => { ctx.translate(hipX * 0.4, -600); ctx.rotate(tilt + lean * 0.025); ctx.scale(HS, HS); ctx.translate(0, 600); };

  // ---- long hair behind the body ----
  if (!male) {
    ctx.save(); headOn();
    if (hair === 'down') {
      ctx.beginPath(); ctx.moveTo(0, -772); ctx.bezierCurveTo(72, -774, 92, -716, 88, -650); ctx.bezierCurveTo(86, -600, 104, -540, 98, -486);
      ctx.bezierCurveTo(96, -462, 84, -450, 72, -462); ctx.quadraticCurveTo(62, -452, 50, -468); ctx.lineTo(-50, -468); ctx.quadraticCurveTo(-62, -452, -72, -462);
      ctx.bezierCurveTo(-84, -450, -96, -462, -98, -486); ctx.bezierCurveTo(-104, -540, -86, -600, -88, -650); ctx.bezierCurveTo(-92, -716, -72, -774, 0, -772); ctx.closePath();
      const g = ctx.createLinearGradient(0, -650, 0, -455); g.addColorStop(0, c.hairDk); g.addColorStop(0.45, c.hair); g.addColorStop(1, c.hairTip); fill(ctx, g);
    } else if (hair === 'bob') {
      ctx.beginPath(); ctx.moveTo(0, -772); ctx.bezierCurveTo(74, -774, 94, -716, 90, -660); ctx.bezierCurveTo(90, -630, 94, -606, 84, -590); ctx.quadraticCurveTo(60, -578, 40, -586); ctx.lineTo(-40, -586); ctx.quadraticCurveTo(-60, -578, -84, -590);
      ctx.bezierCurveTo(-94, -606, -90, -630, -90, -660); ctx.bezierCurveTo(-94, -716, -74, -774, 0, -772); ctx.closePath(); fill(ctx, c.hairDk);
    } else if (hair === 'bun') {
      ell(ctx, 0, -802, 36, 32); fill(ctx, c.hair); ctx.beginPath(); ctx.arc(0, -802, 22, -2.6, -0.9); stroke(ctx, c.hairHi, 4);
    } else if (ponyH) {
      ctx.beginPath(); ctx.moveTo(30, -756); ctx.bezierCurveTo(112, -784, 140, -700, 122, -616); ctx.bezierCurveTo(114, -580, 96, -560, 84, -574); ctx.bezierCurveTo(98, -630, 88, -696, 40, -722); ctx.closePath();
      const g = ctx.createLinearGradient(0, -760, 0, -565); g.addColorStop(0, c.hair); g.addColorStop(1, c.hairTip); fill(ctx, g);
    }
    ctx.restore();
  }

  // ---- legs ----
  const legs = [], legCol = skinLeg ? c.skin : k.pants;
  for (const sd of [-1, 1]) {
    const relax = sd === -lean ? 1 : 0, sw = wl * sd * 18;
    const hx = hipX + sd * (c.hipJ || (male ? 27 : 29)), kx = hx + sd * (4 + relax * 9) + sw * 0.5, ky = -208, ax = hx + sd * (9 + relax * 20) + sw, ay = -42 - Math.max(0, wl * sd) * 12;
    const fat = outfit === 'scrubs' ? 6 : 0;
    legs.push({ sd, ax, ay, relax, segs: [[hx, -372, kx, ky, (c.thigh || (male ? 56 : 60)) + fat, (c.knee || (male ? 41 : 39)) + fat, legCol], [kx, ky, ax, ay, (c.knee || (male ? 41 : 39)) + fat, (c.ankle || (male ? 32 : 26)) + fat, legCol]] });
  }
  for (const lg of legs) {       // shoes first, trouser hems over them
    ctx.save(); ctx.translate(lg.ax + lg.sd * 5, lg.ay + 24); ctx.rotate(lg.sd * (0.08 + lg.relax * 0.14));
    const sd = lg.sd;
    if (shoes === 'heels') { ctx.beginPath(); ctx.moveTo(-sd * 16, -4); ctx.quadraticCurveTo(-sd * 10, -20, sd * 4, -16); ctx.quadraticCurveTo(sd * 26, -8, sd * 42, 9); ctx.lineTo(sd * 40, 13); ctx.lineTo(sd * 4, 13); ctx.quadraticCurveTo(-sd * 6, 4, -sd * 16, -4); ctx.closePath(); fill(ctx, k.shoe); line(ctx, -sd * 12, 0, -sd * 14, 13, 6, OL); }
    else if (shoes === 'sandals') { ctx.beginPath(); ctx.moveTo(-sd * 18, -4); ctx.quadraticCurveTo(-sd * 16, -20, 0, -20); ctx.quadraticCurveTo(sd * 24, -16, sd * 34, 2); ctx.quadraticCurveTo(sd * 34, 9, sd * 24, 9); ctx.lineTo(-sd * 16, 9); ctx.closePath(); fill(ctx, c.skin); line(ctx, -sd * 20, 11, sd * 36, 11, 7, OL); line(ctx, -sd * 20, 11, sd * 36, 11, 3.5, k.shoe); line(ctx, sd * 2, -19, sd * 14, 8, 6, k.shoe); line(ctx, sd * 16, -12, sd * 30, 4, 5, k.shoe); }
    else {
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(-24, -24, -2, -24); ctx.quadraticCurveTo(lg.sd * 26, -22, lg.sd * 34, -2); ctx.quadraticCurveTo(lg.sd * 36, 12, lg.sd * 22, 13); ctx.lineTo(-lg.sd * 18, 13); ctx.quadraticCurveTo(-lg.sd * 26, 12, -22, -6); ctx.closePath();
    fill(ctx, k.shoe); line(ctx, -lg.sd * 20, 8, lg.sd * 32, 8, 3.5, male ? '#3d2819' : '#cfc8ba');
    }
    ctx.restore();
  }
  chain(ctx, legs[0].segs.concat(legs[1].segs));
  if (shoes === 'boots') for (const lg of legs) { const b = lg.segs[1], px = b[2] + (b[0] - b[2]) * 0.42, py = b[3] + (b[1] - b[3]) * 0.42; chain(ctx, [[px, py, b[2], b[3] + 6, b[5] + 16, b[5] + 12, k.shoe]]); }
  if (bottom === 'shorts') for (const lg of legs) { const a = lg.segs[0]; chain(ctx, [[a[0], a[1], a[0] + (a[2] - a[0]) * 0.5, a[1] + (a[3] - a[1]) * 0.5, a[4] + 6, (a[4] + a[5]) / 2 + 8, k.pants]]); }
  for (const lg of legs) { const a = lg.segs[0], b = lg.segs[1]; ctx.beginPath(); ctx.moveTo(a[0] + lg.sd * 12, a[1] + 30); ctx.quadraticCurveTo(a[2] + lg.sd * 9, a[3], b[2] + lg.sd * 6, b[3] - 16); stroke(ctx, skinLeg ? c.skinSh : k.pantsSh, 3); }
  // hips
  ctx.beginPath(); ctx.moveTo(hipX * 0.6 - WA, -428); ctx.lineTo(hipX * 0.6 + WA, -428); ctx.bezierCurveTo(hipX + HP - 2, -414, hipX + HP + 2, -392, hipX + HP, -366); ctx.quadraticCurveTo(hipX + HP - 6, -340, hipX + 30, -336);
  ctx.lineTo(hipX + 3, -340); ctx.lineTo(hipX, -352); ctx.lineTo(hipX - 3, -340); ctx.lineTo(hipX - 30, -336); ctx.quadraticCurveTo(hipX - HP + 6, -340, hipX - HP, -366); ctx.bezierCurveTo(hipX - HP - 2, -392, hipX - HP + 2, -414, hipX * 0.6 - WA, -428); ctx.closePath();
  ctx.fillStyle = k.pants; ctx.fill();
  ctx.beginPath(); ctx.moveTo(hipX * 0.6 + WA, -428); ctx.bezierCurveTo(hipX + HP - 2, -414, hipX + HP + 2, -392, hipX + HP, -366); stroke(ctx, OL, LW); ctx.beginPath(); ctx.moveTo(hipX * 0.6 - WA, -428); ctx.bezierCurveTo(hipX - HP - 2, -414, hipX - HP + 2, -392, hipX - HP, -366); stroke(ctx, OL, LW);
  line(ctx, hipX, -352, hipX, -372, 3, k.pantsSh);
  if (bottom === 'skirt' || bottom === 'long' || top === 'dress') { const hy = bottom === 'long' ? -112 : -252, wd = HP + (bottom === 'long' ? 30 : 24);
    ctx.beginPath(); ctx.moveTo(hipX * 0.6 - WA, -430); ctx.lineTo(hipX * 0.6 + WA, -430); ctx.bezierCurveTo(hipX + HP + 2, -410, hipX + wd, -330, hipX + wd + 6, hy); ctx.quadraticCurveTo(hipX, hy + 16, hipX - wd - 6, hy); ctx.bezierCurveTo(hipX - wd, -330, hipX - HP - 2, -410, hipX * 0.6 - WA, -430); ctx.closePath(); fill(ctx, k.pants);
    ctx.save(); ctx.clip(); for (let i = -2; i <= 2; i++) line(ctx, hipX + i * 16, -400, hipX + i * (wd / 2.3), hy + 12, 2.4, k.pantsSh); ctx.restore(); }

  // ---- neck ----
  ctx.save(); ctx.translate(hipX * 0.4, 0);
  const nw = c.neck || (male ? 22 : 15);
  ctx.beginPath(); ctx.moveTo(-nw, -610); ctx.lineTo(nw, -610); ctx.quadraticCurveTo(nw + 2, -572, nw + 12, -560); ctx.lineTo(-nw - 12, -560); ctx.quadraticCurveTo(-nw - 2, -572, -nw, -610); ctx.closePath(); fill(ctx, c.skin);
  ctx.save(); ctx.clip(); ell(ctx, 0, -612, 30, 22); ctx.fillStyle = c.skinSh; ctx.fill(); ctx.restore();
  ctx.restore();

  // ---- torso ----
  const tx = hipX * 0.5, hem = outfit === 'scrubs' ? -366 : top === 'hoodie' ? -384 : top === 'kurta' ? -262 : -420, exw = top === 'kurta' ? (male ? 10 : 28) : top === 'hoodie' ? (male ? 5 : 22) : 0;
  const torso = () => { ctx.beginPath(); ctx.moveTo(tx - 24, -566);
    ctx.quadraticCurveTo(tx - SH + 16, -568, tx - SH, -548); ctx.quadraticCurveTo(tx - SH - 5, -530, tx - SH + 5, -510);
    if (male) ctx.bezierCurveTo(tx - SH + 8, -480, tx - WA - 4, -450, hipX * 0.6 - WA - 1 - exw, hem + 4);
    else ctx.bezierCurveTo(tx - SH + 2, -486, tx - WA + 2, -462, hipX * 0.6 - WA - (outfit === 'scrubs' ? 8 : exw), hem + 4);
    ctx.quadraticCurveTo(hipX * 0.6, hem + 12, hipX * 0.6 + WA + (outfit === 'scrubs' && !male ? 8 : 1 + exw), hem + 4);
    if (male) ctx.bezierCurveTo(tx + WA + 4, -450, tx + SH - 8, -480, tx + SH - 5, -510);
    else ctx.bezierCurveTo(tx + WA - 2, -462, tx + SH - 2, -486, tx + SH - 5, -510);
    ctx.quadraticCurveTo(tx + SH + 5, -530, tx + SH, -548); ctx.quadraticCurveTo(tx + SH - 16, -568, tx + 24, -566); ctx.closePath(); };
  torso(); fill(ctx, k.top);
  ctx.save(); torso(); ctx.clip(); ctx.translate(tx, 0);
  ctx.fillStyle = 'rgba(60,40,60,0.10)'; ctx.fillRect(lean > 0 ? -SH - 10 : SH - 26, -570, 36, 220);       // a band of shade down one side
  if (top === 'dress') { ctx.beginPath(); ctx.moveTo(-34, -572); ctx.quadraticCurveTo(0, -522, 34, -572); ctx.closePath(); ctx.fillStyle = c.skin; ctx.fill(); stroke(ctx, OL, LW); }
  else if (outfit === 'cardigan' && !plainTop) {
    ctx.beginPath(); ctx.moveTo(-31, -572); ctx.quadraticCurveTo(0, -512, 31, -572); ctx.closePath(); ctx.fillStyle = c.skin; ctx.fill(); stroke(ctx, OL, LW);
    ctx.strokeStyle = k.topSh; ctx.lineWidth = 1.8; for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -550 + Math.abs(i) * 3); ctx.lineTo(i * 6.6, hem + 8); ctx.stroke(); }
  } else if (outfit === 'scrubs') {
    ctx.beginPath(); ctx.moveTo(-27, -572); ctx.lineTo(0, -514); ctx.lineTo(27, -572); ctx.closePath(); ctx.fillStyle = c.skin; ctx.fill(); stroke(ctx, OL, LW);
    line(ctx, -31, -570, 0, -506, 7, k.topSh); line(ctx, 31, -570, 0, -506, 7, k.topSh);
    rr(ctx, 14, -446, 32, 34, 5); stroke(ctx, k.topSh, 3.5); line(ctx, -WA - 12, hem + 30, -WA + 2, hem + 30, 3, k.topSh);
  } else { ctx.beginPath(); ctx.moveTo(-25, -572); ctx.quadraticCurveTo(0, -546, 25, -572); stroke(ctx, k.topSh, 5);
    if (top === 'kurta') { line(ctx, 0, -556, 0, -450, 3, k.topSh); for (const by of [-538, -508, -478]) { ell(ctx, 0, by, 4, 4); ctx.fillStyle = k.topSh; ctx.fill(); } }
    if (top === 'hoodie') { line(ctx, -12, -556, -14, -508, 3.5, '#fbf8f1'); line(ctx, 12, -556, 14, -508, 3.5, '#fbf8f1'); rr(ctx, -40, hem - 46, 80, 34, 8); stroke(ctx, k.topSh, 3.5); } }
  ctx.restore();
  // open layer: cardigan or blazer
  if (k.layer) for (const sd of [-1, 1]) {
    const card = outfit === 'cardigan', bot = card ? -300 : -348, inX = card ? 25 : 19, out = card ? HP + 12 : HP + 8;
    ctx.save(); ctx.translate(tx, 0);
    ctx.beginPath(); ctx.moveTo(sd * 21, -569); ctx.quadraticCurveTo(sd * (SH - 16), -570, sd * SH, -548); ctx.quadraticCurveTo(sd * (SH + 5), -530, sd * (SH - 5), -510);
    ctx.bezierCurveTo(sd * (SH - 6), -468, sd * (WA + 8), -440, sd * out + (hipX - tx), bot + 10); ctx.quadraticCurveTo(sd * (out - 16) + (hipX - tx), bot - 6, sd * (inX + 4) + (hipX - tx), bot + 2);
    ctx.bezierCurveTo(sd * (inX + 10), -400, sd * (inX + 3), -500, sd * 21, -569); ctx.closePath(); fill(ctx, k.layer);
    ctx.save(); ctx.clip(); ctx.strokeStyle = card ? k.layerSh : 'rgba(255,255,255,0.15)'; ctx.lineWidth = card ? 1.8 : 2.2;
    for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(sd * (inX + 5 + i * 7.5), -568); ctx.lineTo(sd * (inX + 9 + i * 8.5), bot + 12); ctx.stroke(); }
    if (card) { ctx.fillStyle = k.layerSh; ctx.fillRect(-140, bot - 10, 280, 22); }
    ctx.restore();
    if (!card) { ctx.beginPath(); ctx.moveTo(sd * 21, -569); ctx.lineTo(sd * 52, -567); ctx.lineTo(sd * 60, -508); ctx.lineTo(sd * 44, -496); ctx.lineTo(sd * 23, -440); ctx.bezierCurveTo(sd * 22, -490, sd * 23, -540, sd * 21, -569); ctx.closePath(); fill(ctx, k.layerSh, 3.5); }
    ctx.restore();
  }
  if (outfit === 'blazer' && k.layer) { ell(ctx, tx + 27, -418, 5, 5); fill(ctx, '#3a2416', 3); }
  if (!male && outfit === 'cardigan' && !plainTop) { ctx.beginPath(); ctx.moveTo(tx - 27, -568); ctx.quadraticCurveTo(tx, -516, tx + 27, -568); stroke(ctx, OL, 8.5); stroke(ctx, '#e7b93f', 4.4); ctx.setLineDash([2.4, 4.8]); stroke(ctx, '#fff3c4', 2); ctx.setLineDash([]); }
  if (steth) { ctx.beginPath(); ctx.moveTo(tx - 30, -574); ctx.bezierCurveTo(tx - 38, -494, tx + 38, -494, tx + 30, -574); stroke(ctx, OL, 11); stroke(ctx, '#3b3550', 5.5); line(ctx, tx, -514, tx, -488, 5.5, '#3b3550'); ell(ctx, tx, -480, 10.5, 10.5); fill(ctx, '#cfd3da', 3.5); ell(ctx, tx, -480, 4, 4); ctx.fillStyle = '#8f96a3'; ctx.fill(); }
  if (badge) { const bx = tx + (male ? 0 : -32), by = male ? -474 : -484;
    if (male) for (const sd of [-1, 1]) { line(ctx, tx + sd * 22, -568, bx, by - 4, 9); line(ctx, tx + sd * 22, -568, bx, by - 4, 4, '#2ec4b6'); } else { ell(ctx, bx, by - 15, 6, 6); fill(ctx, '#cfd3da', 3); line(ctx, bx, by - 9, bx, by - 2, 2.5); }
    rr(ctx, bx - 18, by, 36, 44, 5); fill(ctx, '#fff', 3.5); ctx.fillStyle = male ? '#2ec4b6' : '#ff5d8f'; ctx.fillRect(bx - 15, by + 3, 30, 9);
    ctx.save(); ctx.translate(bx, by + 35); ctx.scale(f, 1); txt(ctx, badge, 0, 0, { size: badge.length > 2 ? 14 : 18, fill: OL, lw: 0 }); ctx.restore(); }

  // ---- arms ----
  for (const [sd, pose, key] of [[-1, armL, 'hl'], [1, armR, 'hr']]) {
    const sx = tx + sd * (SH - 6), sy = -538, U = 100, F = 92, sleeve = k.layer || k.top, card = outfit === 'cardigan' && !plainTop, bare = (shortSl || noSl) && !k.layer;
    const pk = pose === 'pocket', hp = pose === 'hip', a = pk ? 0.2 : hp ? 0.62 : pose[0], b = pk ? 0.5 : hp ? 1.55 : pose[1];
    const ex = sx + sd * Math.sin(a) * U, ey = sy + Math.cos(a) * U, wx = ex + sd * Math.sin(a - b) * F, wy = ey + Math.cos(a - b) * F;
    const hx = wx + sd * Math.sin(a - b) * 13, hy = wy + Math.cos(a - b) * 13, u0 = c.arm ? c.arm[0] : male ? 42 : 31, u1 = c.arm ? c.arm[1] : male ? 33 : 25, f1 = c.arm ? c.arm[2] : male ? 26 : 19, p = card ? 6 : 0;
    if (!pk) { ell(ctx, hx, hy, male ? 15 : 12.5, male ? 17 : 14.5); fill(ctx, c.skin); }
    if (bare) { chain(ctx, [[sx, sy, ex, ey, u0 - 4, u1 - 2, c.skin], [ex, ey, wx, wy, u1 - 2, f1, c.skin]]); if (!noSl) chain(ctx, [[sx, sy, sx + (ex - sx) * 0.6, sy + (ey - sy) * 0.6, u0 + 4, u0 + 1, sleeve]]); }
    else chain(ctx, [[sx, sy, ex, ey, u0 + p, u1 + p, sleeve], [ex, ey, wx, wy, u1 + p, f1 + p + 2, sleeve]]);
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(-(a - b) * sd);
    if (card) { rr(ctx, -17, -7, 34, 12, 5); fill(ctx, k.layerSh, 3.2); }
    if (male && !pk) { if (sd === -1) { rr(ctx, -15, 3, 30, 7, 3.5); fill(ctx, '#e8552d', 3); } else { rr(ctx, -15, 2, 30, 9, 3); fill(ctx, '#7a4a2e', 3); ell(ctx, 0, 6.5, 8, 8); fill(ctx, '#f3ead8', 3); } }
    ctx.restore();
    if (pk) { ctx.beginPath(); ctx.moveTo(wx - 20, wy + 2); ctx.quadraticCurveTo(wx, wy + 12, wx + 20, wy + 2); stroke(ctx, OL, LW); }
    hands[key] = [x + f * hx * S, y + hy * S];
  }

  if (scarf) { ctx.save(); ctx.translate(hipX * 0.45, 0); rr(ctx, 4, -566, 30, 104, 8); fill(ctx, scarf); rr(ctx, -40, -592, 80, 36, 16); fill(ctx, scarf); line(ctx, -22, -574, 24, -572, 2.5, 'rgba(0,0,0,0.18)'); ctx.restore(); }
  // ---- head ----
  ctx.save(); headOn();
  if (male) for (const sd of [-1, 1]) { ell(ctx, sd * 66, -655, 10, 16); fill(ctx, c.skin); ell(ctx, sd * 66, -655, 4, 8); ctx.fillStyle = c.skinSh; ctx.fill(); }
  facePath(ctx, male); fill(ctx, c.skin);
  ctx.save(); facePath(ctx, male); ctx.clip();
  ctx.fillStyle = 'rgba(190,120,95,0.17)'; ctx.fillRect(-80, -760, 160, male ? 52 : 50);
  ctx.globalAlpha = 0.24 + 0.55 * Math.min(1, blush); for (const sd of [-1, 1]) { ell(ctx, sd * 42, -629, 17 + blush * 4, 10 + blush * 3); ctx.fillStyle = c.blush; ctx.fill(); } ctx.globalAlpha = 1;
  if (blush > 0.6) for (const sd of [-1, 1]) for (let i = -1; i <= 1; i++) line(ctx, sd * 42 + i * 7 - 2, -624, sd * 42 + i * 7 + 3, -635, 2, 'rgba(214,72,96,0.8)');
  if (!male) { ctx.fillStyle = 'rgba(176,112,80,0.4)'; for (const [fx, fy] of [[-20, -634], [-13, -629], [-6, -635], [6, -635], [13, -629], [20, -634], [0, -631], [-28, -628], [28, -628]]) { ell(ctx, fx, fy, 1.5, 1.5); ctx.fill(); } }
  if (male) {     // light stubble on the jaw, a neat chin beard
    ctx.fillStyle = 'rgba(29,24,27,0.13)'; ctx.beginPath(); ctx.moveTo(-66, -646); ctx.quadraticCurveTo(-50, -596, 0, -580); ctx.quadraticCurveTo(50, -596, 66, -646); ctx.quadraticCurveTo(44, -612, 0, -606); ctx.quadraticCurveTo(-44, -612, -66, -646); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, -600); ctx.quadraticCurveTo(0, -576, 22, -600); ctx.quadraticCurveTo(0, -592, -22, -600); ctx.closePath(); ctx.fillStyle = 'rgba(29,24,27,0.5)'; ctx.fill();
    rr(ctx, -4.5, -599, 9, 5, 2.5); ctx.fillStyle = 'rgba(29,24,27,0.7)'; ctx.fill();
  }
  ctx.restore();
  for (const sd of [-1, 1]) eye(ctx, c, sd, male, eyes, look);
  for (const sd of [-1, 1]) {
    const up = brow === 'up' ? -6 : 0, sl = brow === 'worry' ? -6 : brow === 'angry' ? 6 : 0, by = male ? -681 : -684;
    ctx.beginPath(); ctx.moveTo(sd * (male ? 11 : 13), by + up + sl + (male ? 3 : 2)); ctx.quadraticCurveTo(sd * 30, by + up - (male ? 6 : 9), sd * (male ? 48 : 49), by + up - sl * 0.4 + (male ? -1 : 2)); stroke(ctx, c.brow, male ? 7 : 4.6);
  }
  ctx.beginPath(); if (male) { ctx.moveTo(4, -650); ctx.quadraticCurveTo(8, -636, 5, -631); ctx.quadraticCurveTo(0, -627, -4, -630); } else { ctx.moveTo(-3, -630); ctx.quadraticCurveTo(1, -626.5, 5, -631); } stroke(ctx, c.skinSh, 3);
  if (male) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -623.5); ctx.quadraticCurveTo(sd * 10, -625, sd * 18, -618.5); ctx.quadraticCurveTo(sd * 10, -618, 0, -617.5); ctx.closePath(); ctx.fillStyle = c.hair; ctx.fill(); }
  mouth(ctx, c, male, mk);

  // ---- hair in front ----
  if (male) {
    ctx.save(); if (hair === 'short') { ctx.translate(0, -700); ctx.scale(1, 0.84); ctx.translate(0, 700); }
    ctx.beginPath(); ctx.moveTo(-65, -668); ctx.bezierCurveTo(-72, -712, -70, -752, -50, -770); ctx.bezierCurveTo(-36, -800, 4, -812, 36, -804); ctx.bezierCurveTo(62, -798, 78, -774, 74, -744);
    ctx.bezierCurveTo(72, -716, 68, -690, 65, -668); ctx.bezierCurveTo(63, -692, 58, -708, 49, -719); ctx.bezierCurveTo(24, -710, -10, -716, -38, -738); ctx.bezierCurveTo(-50, -722, -60, -698, -65, -668); ctx.closePath(); fill(ctx, c.hair);
    ctx.fillStyle = 'rgba(200,150,120,0.16)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 66, -690, 5, 20, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-42, -760); ctx.bezierCurveTo(-18, -796, 34, -796, 60, -762); stroke(ctx, c.hairHi, 5);
    ctx.beginPath(); ctx.moveTo(-32, -746); ctx.bezierCurveTo(-4, -772, 34, -770, 56, -742); stroke(ctx, c.hairHi, 3.4);
    ctx.beginPath(); ctx.moveTo(-22, -734); ctx.bezierCurveTo(4, -750, 30, -748, 48, -730); stroke(ctx, c.hairHi, 2.4);
    if (hair === 'curly') for (let i = 0; i < 7; i++) { ell(ctx, -54 + i * 19, -786 - (3 - Math.abs(i - 3)) * 6, 17, 15); fill(ctx, c.hair, 3.5); }
    ctx.restore();
  } else {
    const long = hair === 'down', bob = hair === 'bob';
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -770); ctx.bezierCurveTo(sd * 46, -782, sd * 86, -750, sd * 82, -694);
      if (long) { ctx.bezierCurveTo(sd * 80, -650, sd * 88, -610, sd * 78, -570); ctx.bezierCurveTo(sd * 72, -540, sd * 70, -512, sd * 60, -490); ctx.quadraticCurveTo(sd * 50, -478, sd * 44, -494);
        ctx.bezierCurveTo(sd * 52, -530, sd * 52, -574, sd * 53, -606); ctx.bezierCurveTo(sd * 55, -632, sd * 59, -664, sd * 50, -692); }
      else if (bob) { ctx.bezierCurveTo(sd * 84, -660, sd * 88, -622, sd * 76, -594); ctx.quadraticCurveTo(sd * 62, -582, sd * 52, -598); ctx.bezierCurveTo(sd * 56, -630, sd * 58, -664, sd * 50, -692); }
      else { ctx.bezierCurveTo(sd * 80, -664, sd * 76, -634, sd * 68, -616); ctx.quadraticCurveTo(sd * 61, -608, sd * 57, -622); ctx.bezierCurveTo(sd * 58, -646, sd * 59, -670, sd * 50, -692); }
      ctx.bezierCurveTo(sd * 40, -712, sd * 20, -718, 0, -715); ctx.closePath();
      const g = ctx.createLinearGradient(0, -770, 0, -485); g.addColorStop(0, c.hair); g.addColorStop(long ? 0.6 : 1, c.hair); g.addColorStop(1, long ? c.hairTip : c.hair); fill(ctx, g);
      ctx.beginPath(); ctx.moveTo(sd * 16, -764); ctx.bezierCurveTo(sd * 50, -766, sd * 72, -742, sd * 72, -700); stroke(ctx, c.hairHi, 5.5);
      ctx.beginPath(); ctx.moveTo(sd * 22, -748); ctx.bezierCurveTo(sd * 46, -748, sd * 60, -730, sd * 62, -708); stroke(ctx, c.hairHi, 2.6);
      if (long) { ctx.beginPath(); ctx.moveTo(sd * 76, -640); ctx.bezierCurveTo(sd * 78, -600, sd * 70, -550, sd * 62, -512); stroke(ctx, c.hairHi, 3.4);
        ctx.beginPath(); ctx.moveTo(sd * 66, -620); ctx.bezierCurveTo(sd * 64, -580, sd * 60, -540, sd * 53, -504); stroke(ctx, c.hairDk, 1.8); }
    }
    line(ctx, 0, -772, 0, -716, 2.6, c.hairDk);
    if (ponyH) { rr(ctx, 40, -760, 16, 24, 6); fill(ctx, '#e3a9b3', 3.2); }
    if (hair === 'braid') { for (let i = 0; i < 7; i++) { ell(ctx, 68 + (i % 2 ? 5 : -5), -604 + i * 22, 15, 15); fill(ctx, i % 2 ? c.hair : c.hairHi, 3.5); } rr(ctx, 58, -458, 22, 12, 5); fill(ctx, '#e3a9b3', 3); }
  }
  specs(glasses);
  if (earrings && !male) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 72, -620, 8, 0, Math.PI * 2); stroke(ctx, OL, 6.5); stroke(ctx, earrings, 3.2); }
  if (hat) { const hc = o.hatCol || '#e98f7f', hs = dk(hc);
    if (hat === 'beanie') { ctx.beginPath(); ctx.moveTo(-82, -716); ctx.bezierCurveTo(-84, -800, -44, -836, 0, -836); ctx.bezierCurveTo(44, -836, 84, -800, 82, -716); ctx.closePath(); fill(ctx, hc); rr(ctx, -86, -740, 172, 34, 14); fill(ctx, hs); ell(ctx, 0, -842, 16, 16); fill(ctx, hs); }
    else if (hat === 'cap') { ctx.beginPath(); ctx.moveTo(-80, -722); ctx.bezierCurveTo(-82, -790, -44, -824, 0, -824); ctx.bezierCurveTo(44, -824, 82, -790, 80, -722); ctx.closePath(); fill(ctx, hc); ctx.beginPath(); ctx.moveTo(-30, -728); ctx.quadraticCurveTo(70, -748, 130, -712); ctx.quadraticCurveTo(70, -704, -30, -716); ctx.closePath(); fill(ctx, hs); }
    else { ell(ctx, 0, -736, 142, 24); fill(ctx, hc); ctx.beginPath(); ctx.moveTo(-74, -736); ctx.bezierCurveTo(-76, -802, -40, -828, 0, -828); ctx.bezierCurveTo(40, -828, 76, -802, 74, -736); ctx.closePath(); fill(ctx, hc); rr(ctx, -76, -756, 152, 16, 6); fill(ctx, hs, 3); } }
  if (o.phones) {      // over-ear headphones, carried over from Episode 3
    ctx.beginPath(); ctx.moveTo(-84, -664); ctx.bezierCurveTo(-92, -800, 92, -800, 84, -664); stroke(ctx, OL, 20); stroke(ctx, '#2ec4b6', 11);
    for (const sd of [-1, 1]) { rr(ctx, sd * 86 - 17, -694, 34, 66, 14); fill(ctx, '#2ec4b6'); rr(ctx, sd * 86 - (sd === 1 ? 17 : -5), -686, 12, 50, 6); ctx.fillStyle = '#1c8f85'; ctx.fill(); }
  }
  if (sweat > 0) L.sweat(ctx, 78, -730, 0.75, sweat);
  ctx.restore();
  ctx.restore();
  hands.head = [x + f * hipX * 0.4 * S, y - (600 + 68 * HS) * S]; hands.top = y - (600 + (male ? 212 : 176) * HS) * S;
  return hands;
}

module.exports = { person, WHO, FIT, HS };

};
defs['props4']=function(module,exports,require){
// Props and extras for Episode 4. Everything is drawn in world units with the origin on the ground (y down inside draw()).
const L = require('./lib'); const { OL, rr, ell, line, txt } = L;
const F = (ctx, col, lw = 5) => { ctx.fillStyle = col; ctx.fill(); if (lw) { ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); } };
const S = (ctx, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };

// Bethany's little car from the side, facing right. Origin: ground under the middle. About 1500 long, 560 high.
// win(ctx) draws whatever shows through the passenger window (clipped).
function carSide(ctx, o = {}) {
  const { col = '#f2b84b', colSh = '#d99a2b', win = null, bounce = 0 } = o;
  ctx.save(); ctx.translate(0, -bounce);
  ell(ctx, 0, 6, 760, 26); ctx.fillStyle = 'rgba(40,30,60,0.16)'; ctx.fill();
  const body = () => { ctx.beginPath(); ctx.moveTo(-730, -150); ctx.quadraticCurveTo(-744, -300, -640, -320); ctx.lineTo(-420, -340); ctx.bezierCurveTo(-330, -540, -240, -560, -60, -560); ctx.lineTo(180, -560);
    ctx.bezierCurveTo(330, -556, 400, -420, 470, -340); ctx.lineTo(660, -310); ctx.quadraticCurveTo(748, -290, 742, -150); ctx.quadraticCurveTo(740, -110, 700, -110); ctx.lineTo(-690, -110); ctx.quadraticCurveTo(-730, -110, -730, -150); ctx.closePath(); };
  body(); F(ctx, col, 7);
  ctx.save(); body(); ctx.clip(); ctx.fillStyle = colSh; ctx.fillRect(-760, -190, 1520, 90); ctx.restore();
  // windows
  const glass = (pts) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
  const rear = [[-380, -350], [-300, -500], [-240, -520], [-90, -520], [-90, -350]], front = [[-50, -350], [-50, -520], [170, -520], [290, -470], [400, -350]];
  glass(rear); F(ctx, '#bfe6f2', 6); glass(front); ctx.fillStyle = '#cfeef7'; ctx.fill();
  if (win) { ctx.save(); glass(front); ctx.clip(); win(ctx); ctx.restore(); }
  glass(front); S(ctx, OL, 6);
  ctx.save(); glass(front); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(40, -330); ctx.lineTo(150, -540); ctx.stroke(); ctx.restore();
  line(ctx, -70, -340, -70, -120, 5); rr(ctx, -10, -300, 60, 16, 8); F(ctx, '#fff', 4);
  rr(ctx, 690, -250, 50, 44, 12); F(ctx, '#fff6c9', 5); rr(ctx, -742, -260, 34, 50, 10); F(ctx, '#ff6b6b', 5);
  for (const wx of [-450, 470]) { ell(ctx, wx, -100, 118, 118); F(ctx, '#2b2342', 7); ell(ctx, wx, -100, 60, 60); F(ctx, '#d9dbe3', 6); ell(ctx, wx, -100, 16, 16); ctx.fillStyle = '#8f96a3'; ctx.fill(); }
  ctx.restore();
}
// A car seen from the front. Origin: ground under the middle. About 760 wide, 600 high. inside(ctx) draws the cabin (clipped to the windscreen).
function carFront(ctx, o = {}) {
  const { col = '#f2b84b', colSh = '#d99a2b', inside = null, lights = 1 } = o;
  ell(ctx, 0, 8, 400, 26); ctx.fillStyle = 'rgba(40,30,60,0.18)'; ctx.fill();
  for (const sd of [-1, 1]) { rr(ctx, sd * 300 - 60, -120, 120, 130, 26); F(ctx, '#2b2342', 6); }
  ctx.beginPath(); ctx.moveTo(-360, -90); ctx.lineTo(-372, -250); ctx.quadraticCurveTo(-372, -300, -330, -318); ctx.lineTo(-268, -560); ctx.quadraticCurveTo(-256, -600, -210, -600); ctx.lineTo(210, -600); ctx.quadraticCurveTo(256, -600, 268, -560);
  ctx.lineTo(330, -318); ctx.quadraticCurveTo(372, -300, 372, -250); ctx.lineTo(360, -90); ctx.quadraticCurveTo(358, -60, 320, -60); ctx.lineTo(-320, -60); ctx.quadraticCurveTo(-358, -60, -360, -90); ctx.closePath(); F(ctx, col, 7);
  const ws = () => { ctx.beginPath(); ctx.moveTo(-300, -330); ctx.lineTo(-246, -548); ctx.quadraticCurveTo(-240, -566, -214, -566); ctx.lineTo(214, -566); ctx.quadraticCurveTo(240, -566, 246, -548); ctx.lineTo(300, -330); ctx.closePath(); };
  ws(); ctx.fillStyle = '#cfeef7'; ctx.fill();
  if (inside) { ctx.save(); ws(); ctx.clip(); inside(ctx); ctx.restore(); }
  ws(); S(ctx, OL, 7);
  ctx.save(); ws(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(-260, -330); ctx.lineTo(-150, -580); ctx.stroke(); ctx.restore();
  rr(ctx, -150, -190, 300, 70, 16); F(ctx, '#3b3550', 6); for (let i = -2; i <= 2; i++) line(ctx, i * 50, -180, i * 50, -130, 5, '#6a6384');
  for (const sd of [-1, 1]) { ell(ctx, sd * 270, -210, 54, 40); F(ctx, lights ? '#fff6c9' : '#e8e2c8', 6); rr(ctx, sd * 392 - 22, -360, 44, 34, 10); F(ctx, colSh, 5); }
  rr(ctx, -70, -112, 140, 40, 6); F(ctx, '#fff', 5);
}
// a friendly dog from the side, facing left. Origin at the feet, about 300 long.
function dog(ctx, o = {}) {
  const { wag = 0, sniff = 0, col = '#c98d57', colDk = '#8a5a34' } = o;
  ell(ctx, 0, 4, 150, 16); ctx.fillStyle = 'rgba(40,30,60,0.16)'; ctx.fill();
  ctx.save(); ctx.translate(126, -170); ctx.rotate(-0.6 + Math.sin(wag) * 0.5); rr(ctx, -10, -90, 22, 96, 11); F(ctx, col, 6); ctx.restore();
  for (const lx of [-70, -34, 60, 96]) { rr(ctx, lx - 14, -86, 28, 86, 12); F(ctx, lx === -34 || lx === 96 ? colDk : col, 6); }
  rr(ctx, -110, -196, 250, 126, 56); F(ctx, col, 6);
  ctx.save(); ctx.translate(-120, -196 + sniff * 60); ctx.rotate(-sniff * 0.5);
  ell(ctx, 0, -14, 70, 62); F(ctx, col, 6); rr(ctx, -112, -22, 76, 50, 22); F(ctx, '#e9c9a4', 6); ell(ctx, -108, -10, 13, 10); ctx.fillStyle = OL; ctx.fill();
  ell(ctx, -26, -30, 8, 10); ctx.fillStyle = OL; ctx.fill(); ell(ctx, -28, -33, 3, 3); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, -66); ctx.quadraticCurveTo(64, -60, 46, 20); ctx.quadraticCurveTo(20, 6, 14, -40); ctx.closePath(); F(ctx, colDk, 6);
  rr(ctx, -34, 30, 84, 16, 8); F(ctx, '#ff5d8f', 5);
  ctx.restore();
}
// a pigeon. Origin at the feet, about 110 tall.
function pigeon(ctx, o = {}) {
  const { flap = 0, look = 1 } = o;
  ctx.save(); ctx.scale(look, 1);
  line(ctx, -8, -8, -8, 0, 5, '#e8823a'); line(ctx, 10, -8, 10, 0, 5, '#e8823a');
  ctx.beginPath(); ctx.moveTo(-64, -40); ctx.quadraticCurveTo(-30, -88, 20, -70); ctx.quadraticCurveTo(40, -30, 4, -8); ctx.quadraticCurveTo(-30, -6, -64, -40); ctx.closePath(); F(ctx, '#9aa3b5', 5);
  ctx.save(); ctx.translate(-10, -52); ctx.rotate(-flap * 1.1); ctx.beginPath(); ctx.moveTo(-40, 6); ctx.quadraticCurveTo(-10, -30 - flap * 30, 26, -4); ctx.quadraticCurveTo(-4, 16, -40, 6); ctx.closePath(); F(ctx, '#7b849a', 5); ctx.restore();
  ell(ctx, 30, -92, 24, 24); F(ctx, '#9aa3b5', 5); rr(ctx, 14, -74, 30, 12, 6); ctx.fillStyle = '#7bd0b0'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(52, -94); ctx.lineTo(74, -88); ctx.lineTo(52, -84); ctx.closePath(); F(ctx, '#f2b84b', 4);
  ell(ctx, 36, -96, 5, 5); ctx.fillStyle = '#e8552d'; ctx.fill(); ell(ctx, 36, -96, 2, 2); ctx.fillStyle = OL; ctx.fill();
  ctx.restore();
}
// small generic extras: a child and a manager (front view, simple shapes; not based on anyone)
function kid(ctx, o = {}) {
  const { point = 0, happy = 1, col = '#ffb14a', hair = '#3b2a20', skin = '#f3c9a8' } = o;
  rr(ctx, -58, -210, 116, 150, 34); F(ctx, col, 6);
  for (const sd of [-1, 1]) { rr(ctx, sd * 30 - 20, -70, 40, 62, 12); F(ctx, '#5b72a0', 6); ell(ctx, sd * 32, -6, 30, 14); F(ctx, '#fff', 5); }
  if (point) { ctx.save(); ctx.translate(50, -180); ctx.rotate(-1.15); rr(ctx, -16, -8, 120, 34, 16); F(ctx, col, 6); ell(ctx, 112, 9, 18, 18); F(ctx, skin, 5); ctx.restore(); }
  ell(ctx, 0, -290, 104, 96); F(ctx, skin, 6);
  ctx.beginPath(); ctx.moveTo(-104, -292); ctx.bezierCurveTo(-110, -410, 110, -410, 104, -292); ctx.bezierCurveTo(70, -350, -70, -350, -104, -292); ctx.closePath(); F(ctx, hair, 6);
  for (const sd of [-1, 1]) { ell(ctx, sd * 40, -282, 11, 15); ctx.fillStyle = OL; ctx.fill(); ell(ctx, sd * 40 - 3, -288, 4, 4); ctx.fillStyle = '#fff'; ctx.fill(); ell(ctx, sd * 66, -252, 16, 9); ctx.fillStyle = 'rgba(255,140,150,0.6)'; ctx.fill(); }
  ctx.beginPath(); if (happy) { ctx.moveTo(-22, -254); ctx.quadraticCurveTo(0, -226, 22, -254); ctx.closePath(); F(ctx, '#8a2a3a', 5); } else { ctx.ellipse(0, -244, 12, 16, 0, 0, Math.PI * 2); F(ctx, '#8a2a3a', 5); }
}
function manager(ctx, o = {}) {
  const { look = 0, walk = 0 } = o, bob = Math.abs(Math.sin(walk * Math.PI * 2)) * 8;
  ctx.save(); ctx.translate(0, -bob);
  for (const sd of [-1, 1]) { rr(ctx, sd * 34 - 24, -330, 48, 320, 14); F(ctx, '#3b3550', 6); ell(ctx, sd * 38, -8, 40, 16); F(ctx, '#2b2342', 5); }
  ctx.beginPath(); ctx.moveTo(-96, -580); ctx.lineTo(96, -580); ctx.lineTo(110, -300); ctx.lineTo(-110, -300); ctx.closePath(); F(ctx, '#f5f1e8', 6);
  line(ctx, 0, -576, 0, -306, 4, '#cfc8b8'); rr(ctx, 30, -500, 50, 60, 6); F(ctx, '#fff', 4); ctx.fillStyle = '#8a45e6'; ctx.fillRect(34, -496, 42, 12);
  rr(ctx, -150, -470, 90, 120, 8); F(ctx, '#b9814a', 6); rr(ctx, -142, -456, 74, 96, 4); F(ctx, '#fff', 4); for (let i = 0; i < 4; i++) line(ctx, -132, -440 + i * 20, -80, -440 + i * 20, 4, '#b7b0c9');
  ell(ctx, 0, -690, 96, 100); F(ctx, '#e8c4a2', 6);
  ctx.beginPath(); ctx.moveTo(-98, -690); ctx.bezierCurveTo(-110, -820, 110, -820, 98, -690); ctx.bezierCurveTo(60, -760, -60, -760, -98, -690); ctx.closePath(); F(ctx, '#8f8a94', 6); ell(ctx, 0, -806, 40, 34); F(ctx, '#8f8a94', 6);
  for (const sd of [-1, 1]) { rr(ctx, sd * 40 - 30, -712, 60, 44, 12); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(); S(ctx, '#8a45e6', 6); ell(ctx, sd * 40 + look * 8, -690, 8, 10); ctx.fillStyle = OL; ctx.fill(); }
  line(ctx, -10, -690, 10, -690, 6, '#8a45e6'); line(ctx, -18, -640, 18, -640, 6, '#7a3a30');
  ctx.restore();
}
function paperCup(ctx, s = 1) { ctx.save(); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-17, -40); ctx.lineTo(17, -40); ctx.lineTo(12, 14); ctx.lineTo(-12, 14); ctx.closePath(); F(ctx, '#fff', 5); ctx.fillStyle = '#b9814a'; ctx.fillRect(-15, -22, 30, 18); rr(ctx, -21, -50, 42, 12, 5); F(ctx, '#5a4034', 5); ctx.restore(); }
function plant(ctx, s = 1) { ctx.save(); ctx.scale(s, s); for (const [a, l] of [[-0.9, 190], [-0.4, 250], [0, 280], [0.45, 240], [0.95, 180]]) { ctx.save(); ctx.translate(0, -120); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-46, -l * 0.5, 0, -l); ctx.quadraticCurveTo(46, -l * 0.5, 0, 0); ctx.closePath(); F(ctx, '#4fb07a', 5); line(ctx, 0, -10, 0, -l + 20, 3, '#2f8a5a'); ctx.restore(); }
  ctx.beginPath(); ctx.moveTo(-70, -130); ctx.lineTo(70, -130); ctx.lineTo(54, 0); ctx.lineTo(-54, 0); ctx.closePath(); F(ctx, '#e07a5f', 6); rr(ctx, -80, -150, 160, 30, 10); F(ctx, '#c9634a', 6); ctx.restore(); }

module.exports = { carSide, carFront, dog, pigeon, kid, manager, paperCup, plant, F, S };

};
defs['d3']=function(module,exports,require){
// A small diorama camera for Canvas 2D: flat drawings placed at depths, real perspective, a camera that can move.
// World: x to the right, y up (the ground is y = 0), z away from the viewer.
const L = require('./lib');
const { W, H, OL, rr, ell, line, txt, measure } = L;

// A camera. Things at z = cam.z + cam.f are drawn at scale 1; `hz` is the horizon's height on screen.
function cam(o = {}) { return Object.assign({ x: 0, y: 430, z: -1400, f: 1400, hz: 470 }, o); }
const K = (c, z) => c.f / Math.max(1, z - c.z);
function P(c, x, y, z) { const k = K(c, z); return [W / 2 + (x - c.x) * k, c.hz + (c.y - y) * k, k]; }

// Draw something flat at (x, y, z). Inside draw() the units are world units, the origin is (x, y) and y points down.
function at(ctx, c, x, y, z, draw) { if (z - c.z < 40) return; const [sx, sy, k] = P(c, x, y, z); ctx.save(); ctx.translate(sx, sy); ctx.scale(k, k); draw(ctx, k); ctx.restore(); }

function poly(ctx, c, pts, fill, lw = 0, col = OL) {
  ctx.beginPath(); pts.forEach((p, i) => { const [sx, sy] = P(c, p[0], p[1], Math.max(p[2], c.z + 40)); if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
// the ground between x0..x1 and z0..z1; o.xs / o.zs draw seam lines every so many units
function floor(ctx, c, x0, x1, z0, z1, col, o = {}) {
  poly(ctx, c, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], col);
  if (o.line) { ctx.strokeStyle = o.line; ctx.lineWidth = o.lw || 3;
    if (o.xs) for (let x = Math.ceil(x0 / o.xs) * o.xs; x <= x1; x += o.xs) { const a = P(c, x, 0, Math.max(z0, c.z + 60)), b = P(c, x, 0, z1); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    if (o.zs) for (let z = Math.ceil(Math.max(z0, c.z + 60) / o.zs) * o.zs; z <= z1; z += o.zs) { const a = P(c, x0, 0, z), b = P(c, x1, 0, z); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
}
const wall = (ctx, c, x0, x1, z, y0, y1, col, lw = 0) => poly(ctx, c, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, lw);       // faces the viewer
const side = (ctx, c, x, z0, z1, y0, y1, col, lw = 0) => poly(ctx, c, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], col, lw);     // runs away from the viewer
// a box standing on the ground: front face, top and whichever side is visible
function box(ctx, c, x0, x1, z0, z1, h, cols, lw = 5) {
  const [front, top, sideCol] = cols;
  if (c.x < x0) side(ctx, c, x0, z0, z1, 0, h, sideCol, lw); else if (c.x > x1) side(ctx, c, x1, z0, z1, 0, h, sideCol, lw);
  if (c.y > h) poly(ctx, c, [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], top, lw);
  wall(ctx, c, x0, x1, z0, 0, h, front, lw);
}

// ---- screen-space extras ----
function bubble(ctx, x, y, lines, o = {}) {
  const { size = 40, tail = [0, 70], a = 1, fill = '#fff', col = OL, think = false, pad = 26, italic = false } = o;
  if (a <= 0) return; const ls = [].concat(lines), w = Math.max(...ls.map(s => measure(ctx, s, size, 'Poppins', 700, 0))) + pad * 2, h = ls.length * size * 1.25 + pad * 1.4;
  ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.translate(x, y); const sc = 0.85 + 0.15 * Math.min(1, a); ctx.scale(sc, sc);
  if (think) { for (const [dx, dy, r] of [[tail[0] * 0.45, h / 2 + tail[1] * 0.35, 16], [tail[0] * 0.8, h / 2 + tail[1] * 0.75, 10]]) { ell(ctx, dx, dy, r, r); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke(); } }
  else { ctx.beginPath(); ctx.moveTo(tail[0] * 0.2 - 22, h / 2 - 8); ctx.lineTo(tail[0], h / 2 + tail[1]); ctx.lineTo(tail[0] * 0.2 + 22, h / 2 - 8); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke(); }
  rr(ctx, -w / 2, -h / 2, w, h, think ? h / 2 : 30); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke();
  if (!think) { ctx.fillStyle = fill; ctx.fillRect(tail[0] * 0.2 - 18, h / 2 - 12, 36, 12); }
  ls.forEach((s, i) => txt(ctx, s, 0, -h / 2 + pad * 0.7 + size * (i * 1.25 + 0.9), { font: 'Poppins', weight: 700, italic, size, fill: col, lw: 0 }));
  ctx.restore();
}
// "5 minutes later" style card
function timeCard(ctx, s, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(31,24,54,0.86)'; ctx.fillRect(0, H / 2 - 90, W, 180); txt(ctx, s, W / 2, H / 2 + 26, { size: 84, lw: 0, fill: '#ffd23f', ls: 8 }); ctx.restore(); }

module.exports = { cam, K, P, at, poly, floor, wall, side, box, bubble, timeCard };

};
defs['dogs']=function(module,exports,require){
// Tanmay's two German shepherds, Tyson and Taurus, drawn to sit beside the cats: big front-facing head, thick outline.
// Units match the people (1 unit = about 2 mm at s = 1). Origin on the ground. Default facing right; flip to face left.
const L = require('./lib');
const { OL, ell, fs, rr, line, capsule, bez, shadow } = L;

const DOGS = {
  // darker of the two: full black saddle, dark face, red collar
  taurus: { base: '#cf8d4c', lite: '#f3d5a8', dark: '#2f2a36', mask: '#3f3742', muz: '#3f3742', earIn: '#dda070', eye: '#b06a1f', collar: '#e23b4a', ring: '#ffd23f', size: 1.05, saddle: 1, cap: 1 },
  // lighter: cream-tan face with dark patches round the eyes, faded saddle, blue collar, sometimes a plaid coat
  tyson:  { base: '#e7bd86', lite: '#fdeed4', dark: '#5e4d48', mask: '#66544f', muz: '#7a6b6a', earIn: '#f3cfa8', eye: '#c07d2c', collar: '#3f6fd1', ring: '#e3e6ee', size: 0.95, saddle: 0.62, cap: 0 },
};
const FEAT = '#fdf1dc';

function headShape(ctx, rx = 96, ry = 82) {
  const k = 0.6;
  ctx.beginPath(); ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * k, -ry, rx, -ry * k, rx, 6);
  ctx.bezierCurveTo(rx, ry * 0.72, rx * 0.6, ry, 0, ry);
  ctx.bezierCurveTo(-rx * 0.6, ry, -rx, ry * 0.72, -rx, 6);
  ctx.bezierCurveTo(-rx, -ry * k, -rx * k, -ry, 0, -ry);
  ctx.closePath();
}
function dogEye(ctx, x, y, kind, c, look, sd) {
  const lx = look[0], ly = look[1];
  ctx.lineCap = 'round';
  const st = (lw = 6) => { ctx.strokeStyle = FEAT; ctx.lineWidth = lw; ctx.stroke(); };
  if (kind === 'happy') { ctx.beginPath(); ctx.moveTo(x - 17, y + 6); ctx.quadraticCurveTo(x, y - 19, x + 17, y + 6); st(); return; }
  if (kind === 'sleep') { ctx.beginPath(); ctx.moveTo(x - 16, y - 2); ctx.quadraticCurveTo(x, y + 14, x + 16, y - 2); st(); return; }
  ctx.save();
  if (kind === 'angry') { ctx.beginPath(); ctx.moveTo(x + sd * 30, y - 36); ctx.lineTo(x - sd * 30, y - 6); ctx.lineTo(x - sd * 30, y + 40); ctx.lineTo(x + sd * 30, y + 40); ctx.closePath(); ctx.clip(); }
  if (kind === 'plead') {
    ell(ctx, x, y, 25, 29); fs(ctx, c.eye, 5); ell(ctx, x, y + 1, 19, 23); ctx.fillStyle = '#1e1830'; ctx.fill();
    ell(ctx, x - 7, y - 10, 9, 9); ctx.fillStyle = '#fff'; ctx.fill(); ell(ctx, x + 8, y + 10, 5, 5); ctx.fill();
  } else {
    ell(ctx, x, y, 20, 24); fs(ctx, c.eye, 5);
    ell(ctx, x + lx, y + ly + 2, 13, 17); ctx.fillStyle = '#1e1830'; ctx.fill();
    ell(ctx, x + lx - 5, y + ly - 8, 6.5, 6.5); ctx.fillStyle = '#fff'; ctx.fill(); ell(ctx, x + lx + 6, y + ly + 9, 3, 3); ctx.fill();
  }
  ctx.restore();
  if (kind === 'angry') { line(ctx, x + sd * 30, y - 37, x - sd * 26, y - 8, 13); line(ctx, x + sd * 30, y - 37, x - sd * 26, y - 8, 6, c.lite); }
}
function dogHead(ctx, who, o = {}) {
  const c = DOGS[who];
  const { eyes = 'open', mouth = 'pant', look = [0, 0], ear = 0 } = o;
  // tall upright ears, dark outside and tan inside
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.scale(sd, 1); if (sd === 1 && ear) { ctx.translate(60, -60); ctx.rotate(ear); ctx.translate(-60, 60); }
    ctx.beginPath(); ctx.moveTo(12, -60); ctx.quadraticCurveTo(34, -150, 66, -190); ctx.quadraticCurveTo(106, -124, 99, -30); ctx.closePath(); fs(ctx, c.dark, 6);
    ctx.beginPath(); ctx.moveTo(40, -66); ctx.quadraticCurveTo(50, -126, 67, -154); ctx.quadraticCurveTo(88, -108, 85, -50); ctx.closePath(); ctx.fillStyle = c.earIn; ctx.fill();
    ctx.restore();
  }
  headShape(ctx); fs(ctx, c.base, 6);
  ctx.save(); headShape(ctx); ctx.clip();
  for (const sd of [-1, 1]) { ell(ctx, sd * 78, 44, 40, 34); ctx.fillStyle = c.lite; ctx.fill(); }
  if (c.cap) {   // dark forehead running down between the eyes into the muzzle
    ctx.beginPath(); ctx.moveTo(-58, -90); ctx.quadraticCurveTo(-40, -44, -76, -18); ctx.quadraticCurveTo(-74, 28, -40, 34); ctx.lineTo(40, 34); ctx.quadraticCurveTo(74, 28, 76, -18); ctx.quadraticCurveTo(40, -44, 58, -90); ctx.closePath(); ctx.fillStyle = c.mask; ctx.fill();
  } else {       // patches round the eyes, a thin stripe up the forehead
    for (const sd of [-1, 1]) { ell(ctx, sd * 47, -5, 31, 26, sd * -0.4); ctx.fillStyle = c.mask; ctx.fill(); }
    ell(ctx, 0, -52, 9, 12); ctx.fillStyle = c.mask; ctx.globalAlpha *= 0.5; ctx.fill(); ctx.globalAlpha /= 0.5;
  }
  ctx.restore();
  // muzzle: dark on top, pale lips and chin
  ell(ctx, 0, 50, 50, 42); fs(ctx, c.lite, 6);
  ctx.save(); ell(ctx, 0, 50, 50, 42); ctx.clip(); ctx.fillStyle = c.muz; ctx.fillRect(-60, 0, 120, 52); ell(ctx, 0, 52, 52, 16); ctx.fill(); ctx.restore();
  // mouth
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (mouth === 'pant' || mouth === 'bark') {
    const b = mouth === 'bark' ? 1.25 : 1;
    ctx.beginPath(); ctx.moveTo(-30, 64); ctx.quadraticCurveTo(0, 74, 30, 64); ctx.quadraticCurveTo(22 * b, 64 + 34 * b, 0, 64 + 36 * b); ctx.quadraticCurveTo(-22 * b, 64 + 34 * b, -30, 64); ctx.closePath(); fs(ctx, '#7a2233', 5);
    if (mouth === 'bark') { ctx.fillStyle = '#fff'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 24, 66); ctx.lineTo(sd * 17, 82); ctx.lineTo(sd * 10, 68); ctx.fill(); } }
    else { rr(ctx, -15, 74, 30, 46, 15); fs(ctx, '#ff8fa3', 5); line(ctx, 0, 80, 0, 104, 3, '#e0607c'); }
  } else { ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, 62); ctx.quadraticCurveTo(-14, 76, -28, 64); ctx.moveTo(0, 62); ctx.quadraticCurveTo(14, 76, 28, 64); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke(); }
  // nose
  ell(ctx, 0, 30, 21, 15); ctx.fillStyle = '#17121f'; ctx.fill(); ell(ctx, -7, 25, 6, 3.5); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  // tan dots above the eyes
  if (eyes !== 'angry') for (const sd of [-1, 1]) { ell(ctx, sd * 40, -44, 9, 6, sd * -0.3); ctx.fillStyle = c.cap ? c.base : c.lite; ctx.fill(); }
  dogEye(ctx, -44, -6, eyes, c, look, -1); dogEye(ctx, 44, -6, eyes, c, look, 1);
}
function tail(ctx, c, p, w) {
  const N = 12, rad = i => w * (0.55 + 0.45 * Math.sin((i / N) * Math.PI * 0.85 + 0.3));
  ctx.strokeStyle = OL; ctx.lineWidth = 12;
  for (let i = 0; i <= N; i++) { const q = bez(p, i / N); ell(ctx, q[0], q[1], rad(i), rad(i)); ctx.stroke(); }
  for (let i = 0; i <= N; i++) { const q = bez(p, i / N); ell(ctx, q[0], q[1], rad(i), rad(i)); ctx.fillStyle = i > N * 0.45 ? c.dark : c.base; ctx.fill(); }
}
function plaid(ctx, x0, y0, x1, y1) {
  ctx.fillStyle = '#e07aa8'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = 'rgba(110,60,150,0.5)'; for (let x = x0 - 20; x < x1; x += 52) ctx.fillRect(x, y0, 22, y1 - y0); for (let y = y0 + 8; y < y1; y += 52) ctx.fillRect(x0, y, x1 - x0, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let x = x0 + 14; x < x1; x += 52) ctx.fillRect(x, y0, 4, y1 - y0); for (let y = y0 + 42; y < y1; y += 52) ctx.fillRect(x0, y, x1 - x0, 4);
}
const paw = (ctx, c, x, y, rx = 27, ry = 15) => { ell(ctx, x, y, rx, ry); fs(ctx, c.lite, 6); };
function collar(ctx, c, x, y, w, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); rr(ctx, -w / 2, -11, w, 22, 11); fs(ctx, c.collar, 5); ell(ctx, 0, 16, 10, 10); fs(ctx, c.ring, 4); ctx.restore();
}

// pose: 'sit' (front), 'stand' (side, walks with run), 'lie' (front paws stretched out), 'belly' (on his back)
function dog(ctx, who, x, y, s = 1, o = {}) {
  const c = DOGS[who];
  const { pose = 'sit', t = 0, flip = false, tilt = 0, run = 0, noShadow = false, coat = false, alpha = 1 } = o;
  if (alpha <= 0) return;
  const S = s * c.size, wag = Math.sin(t * 6) * 14;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (!noShadow && pose !== 'head') shadow(ctx, x + (pose === 'sit' ? 0 : (flip ? 150 : -150) * S), y + 2, (pose === 'sit' ? 130 : 250) * S);
  ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.scale(S, S); ctx.lineJoin = 'round';
  const head = (hx, hy, extra = 0) => { ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt + extra); dogHead(ctx, who, o); ctx.restore(); };
  if (pose === 'head') { head(0, 0); ctx.restore(); return; }

  if (pose === 'sit') {
    tail(ctx, c, [70, -34, 150, -16, 196, -40, 226 + wag, -84], 30);
    for (const sd of [-1, 1]) paw(ctx, c, sd * 74, -13, 32, 16);
    const body = () => { ctx.beginPath(); ctx.moveTo(-46, -276); ctx.lineTo(46, -276); ctx.bezierCurveTo(74, -210, 104, -130, 102, -58); ctx.bezierCurveTo(102, -6, 46, 0, 0, 0); ctx.bezierCurveTo(-46, 0, -102, -6, -102, -58); ctx.bezierCurveTo(-104, -130, -74, -210, -46, -276); ctx.closePath(); };
    body(); fs(ctx, c.base, 6);
    ctx.save(); body(); ctx.clip();
    if (coat) { plaid(ctx, -120, -290, 120, -40); ctx.fillStyle = '#8f8a94'; ctx.fillRect(-120, -52, 240, 12); }
    else for (const sd of [-1, 1]) { ell(ctx, sd * 108, -170, 44 * c.saddle + 8, 104); ctx.fillStyle = c.dark; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-52, -280); ctx.quadraticCurveTo(-66, -150, -34, -76); ctx.quadraticCurveTo(0, -56, 34, -76); ctx.quadraticCurveTo(66, -150, 52, -280); ctx.closePath(); ctx.fillStyle = c.lite; ctx.fill();
    if (coat) { ctx.strokeStyle = '#8f8a94'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-52, -280); ctx.quadraticCurveTo(-66, -150, -34, -76); ctx.moveTo(52, -280); ctx.quadraticCurveTo(66, -150, 34, -76); ctx.stroke(); }
    ctx.restore();
    for (const sd of [-1, 1]) { capsule(ctx, sd * 27, -128, sd * 27, -26, 36, c.base); paw(ctx, c, sd * 29, -13); }
    collar(ctx, c, 0, -228, 116);
    head(0, -340);
  } else if (pose === 'stand') {
    const bob = Math.abs(Math.sin(run * Math.PI * 2)) * 8, a = Math.sin(run * Math.PI * 2) * 0.42;
    ctx.translate(0, -bob);
    tail(ctx, c, [-318, -226, -372, -196, -384, -120, -352 - wag, -64], 28);
    const leg = (hx, ang, far) => { const ex = hx + Math.sin(ang) * 130, ey = Math.min(-152 + Math.cos(ang) * 130, -24) + bob; capsule(ctx, hx, -152, ex, ey, 46, far ? shade(c.base) : c.base); paw(ctx, c, ex + 8, ey + 10, 31, 16); };
    leg(-268, -a, true); leg(-50, a, true);
    capsule(ctx, -40, -252, 8, -304, 100, c.base);
    const body = () => { ctx.beginPath(); ctx.moveTo(-6, -270); ctx.bezierCurveTo(-90, -312, -250, -300, -316, -240); ctx.bezierCurveTo(-352, -200, -336, -138, -280, -128); ctx.bezierCurveTo(-200, -112, -100, -108, -30, -126); ctx.bezierCurveTo(30, -148, 36, -236, -6, -270); ctx.closePath(); };
    body(); fs(ctx, c.base, 6);
    ctx.save(); body(); ctx.clip();
    if (coat) { plaid(ctx, -300, -316, -56, -160); ctx.fillStyle = '#8f8a94'; ctx.fillRect(-300, -168, 250, 10); ctx.fillRect(-64, -316, 10, 158); ctx.fillRect(-304, -316, 10, 158); }
    else { ell(ctx, -176, -298, 150, 48 + 46 * c.saddle); ctx.fillStyle = c.dark; ctx.fill(); }
    ell(ctx, -2, -168, 46, 54); ctx.fillStyle = c.lite; ctx.fill();
    ctx.restore();
    leg(-236, a, false); if (!coat) { ell(ctx, -252, -176, 56, 62); ctx.fillStyle = c.base; ctx.fill(); ctx.beginPath(); ctx.ellipse(-252, -176, 56, 62, 0, 0.5, 2.9); ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.stroke(); }
    leg(-12, -a, false);
    collar(ctx, c, -22, -284, 108, 0.75);
    head(34, -356);
  } else if (pose === 'lie') {
    tail(ctx, c, [-286, -40, -340, -34, -372, -22, -410, -30 + wag * 0.3], 26);
    const body = () => { ctx.beginPath(); ctx.moveTo(-20, -168); ctx.bezierCurveTo(-110, -176, -250, -150, -296, -84); ctx.bezierCurveTo(-320, -30, -280, 0, -220, 0); ctx.lineTo(-20, 0); ctx.bezierCurveTo(40, 0, 50, -150, -20, -168); ctx.closePath(); };
    body(); fs(ctx, c.base, 6);
    ctx.save(); body(); ctx.clip();
    ell(ctx, -170, -160, 150, 50 + 40 * c.saddle); ctx.fillStyle = c.dark; ctx.fill();
    ell(ctx, -4, -70, 46, 70); ctx.fillStyle = c.lite; ctx.fill();
    ctx.restore();
    ell(ctx, -226, -52, 66, 52); fs(ctx, c.base, 6); paw(ctx, c, -176, -14, 40, 16);
    capsule(ctx, -30, -40, 96, -30, 36, shade(c.base)); paw(ctx, c, 112, -26);
    capsule(ctx, -40, -18, 124, -16, 38, c.base); paw(ctx, c, 142, -13, 30, 16);
    collar(ctx, c, -2, -150, 112, 0.1);
    head(14, -236);
  } else if (pose === 'belly') {
    const tw = Math.sin(t * 9) * 5;
    tail(ctx, c, [-140, -40, -210, -52, -250, -24, -300, -20 + wag * 0.4], 26);
    const flop = (x0, x1, dir, d) => { capsule(ctx, x0, -150, x1, -214 + d, 42, c.base); ell(ctx, x1 + dir * 20, -230 + d, 28, 18, dir * 0.6); fs(ctx, c.lite, 6); };
    flop(-104, -136, -1, tw); flop(-44, -58, -1, -tw);
    const body = () => ell(ctx, 0, -90, 176, 84);
    body(); fs(ctx, c.base, 6);
    ctx.save(); body(); ctx.clip(); ell(ctx, 0, -116, 140, 60); ctx.fillStyle = c.lite; ctx.fill(); ell(ctx, 0, 0, 190, 34); ctx.fillStyle = c.dark; ctx.fill(); ctx.restore();
    flop(64, 70, 1, tw); flop(118, 138, 1, -tw);
    collar(ctx, c, 150, -112, 110, 1.25);
    ctx.save(); ctx.translate(226, -112); ctx.rotate(1.05 + tilt); dogHead(ctx, who, o); ctx.restore();
  }
  ctx.restore();
}
function shade(hex) { const n = parseInt(hex.slice(1), 16); const f = v => Math.round(v * 0.84).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); }

module.exports = { DOGS, dog, dogHead };

};
window.M={L:req('lib'),C:req('chars'),PP:req('people2'),X:req('props4'),D:req('d3'),DG:req('dogs')};})();
