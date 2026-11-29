/* Dash for the Door - a Bethany's Cat Army game. Built file: edit src/ and run node build.js */
(function(){
"use strict";
var __m={},__c={};
function require(n){n=n.replace("./","");if(n==="@napi-rs/canvas")return{createCanvas:function(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}};if(!__c[n]){var m={exports:{}};__c[n]=m;__m[n](m,m.exports,require);}return __c[n].exports;}
__m["lib"]=function(module,exports,require){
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
__m["chars"]=function(module,exports,require){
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
__m["sets"]=function(module,exports,require){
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

};

// ===== g_core =====
// ---- core: config, canvas + sideways layout, sprites, input, storage, sound ----
const L = require('./lib'), C = require('./chars'), S = require('./sets');
const { OL, JP, txt, tag, ell, fs, rr, line, star4, heart, note, puff, burstStar, measure, clamp, lerp, seg, ease, rnd } = L;
const CFG = Object.assign({ scoreUrl: '', startCats: 1, startBethany: 1, startDay: 3 }, window.DASH_CONFIG || {});
const TEST = /[?&]test=1/.test(location.search);

const VH = 780, SS = 0.9, OY = -218, GY = 624, FY = 520, PPM = 60;
const WTOP = -560, WBOT = 900;
let UF = 1, UW = 1688, UOY = 0;   // menus and doorway games are laid out for a phone and scaled down to fit squarer screens
let Z = 0.74, GYS = 652;      // the world is drawn zoomed out so jumps and floating cats stay on screen; squarer screens zoom out further so they see as far ahead as a phone does
let VW = 1688, WV = 1688 / Z, PX = 1, rotated = false, pageScale = 1, offX = 0, offY = 0, pageW = 0, pageH = 0;
const inset = { l: 0, r: 0, t: 0, b: 0 };
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d', { alpha: false });
const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = !!navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);

// ---------- layout ----------
let sprites = new Map();
function layout() {
  const w = window.innerWidth, h = window.innerHeight; if (!w || !h) return;
  pageW = w; pageH = h;
  rotated = coarse && h > w * 1.02;                       // phone held upright: draw the game sideways
  const lw = rotated ? h : w, lh = rotated ? w : h;        // the long/short side as the game sees it
  VW = clamp(lw / lh * VH, 1100, 2040); Z = clamp(VW / 2281, 0.6, 0.74); GYS = 652 - (0.74 - Z) * 260; WV = VW / Z;
  pageScale = Math.min(lw / VW, lh / VH);
  const ox = (lw - VW * pageScale) / 2, oy = (lh - VH * pageScale) / 2;
  offX = ox; offY = oy;
  const dpr = Math.min(window.devicePixelRatio || 1, 2, 2200 / Math.max(w, h));
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const k = pageScale * dpr;
  if (Math.abs(k - PX) > 0.01) { PX = k; sprites = new Map(); }
  canvas._dpr = dpr;
  // safe areas (notch, home bar), measured from CSS and mapped onto the game's edges
  const p = getComputedStyle(document.getElementById('safe'));
  const st = parseFloat(p.paddingTop) || 0, sr = parseFloat(p.paddingRight) || 0, sb = parseFloat(p.paddingBottom) || 0, sl = parseFloat(p.paddingLeft) || 0;
  const m = rotated ? { l: st, r: sb, t: sr, b: sl } : { l: sl, r: sr, t: st, b: sb };
  inset.l = Math.max(0, m.l - ox) / pageScale; inset.r = Math.max(0, m.r - ox) / pageScale; inset.t = Math.max(0, m.t - oy) / pageScale; inset.b = Math.max(0, m.b - oy) / pageScale;
  UF = Math.min(1, (VW - inset.l - inset.r) / 1450); UW = VW / UF; UOY = (VH / UF - VH) / 2;
}
function uiOn() { ctx.save(); ctx.scale(UF, UF); ctx.translate(0, UOY); }
function uiBox(b) { return b ? { x: b.x * UF, y: (b.y + UOY) * UF, w: b.w * UF, h: b.h * UF } : null; }
function uiPt(x, y) { return [x / UF, y / UF - UOY]; }
function applyTransform() {
  const d = canvas._dpr || 1, k = pageScale * d;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1f1836'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (rotated) ctx.setTransform(0, k, -k, 0, (pageW - offY) * d, offX * d);
  else ctx.setTransform(k, 0, 0, k, offX * d, offY * d);
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
}
function worldOn() { ctx.save(); ctx.translate(0, GYS - GY * Z); ctx.scale(Z, Z); }
function toLogical(px, py) { return rotated ? [(py - offX) / pageScale, (pageW - offY - px) / pageScale] : [(px - offX) / pageScale, (py - offY) / pageScale]; }

// ---------- sprites (each character pose is drawn once, then stamped) ----------
function sprite(key, w, h, ox, oy, draw) {
  let s = sprites.get(key);
  if (!s) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * PX); c.height = Math.ceil(h * PX);
    const x = c.getContext('2d'); x.scale(PX, PX); x.translate(ox, oy); draw(x);
    s = { c, w, h, ox, oy }; sprites.set(key, s);
  }
  return s;
}
function blit(s, x, y, o) {
  if (o) {
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.sx !== undefined) ctx.scale(o.sx, o.sy === undefined ? o.sx : o.sy);
    if (o.a !== undefined) ctx.globalAlpha *= o.a; ctx.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); ctx.restore();
  } else ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);
}
const WIDE = { quad: 1, crouch: 1, dead: 1, flat: 1 };
function catSpr(who, o) {
  const key = 'cat|' + who + '|' + JSON.stringify(o), draw = x => { x.scale(SS, SS); C.cat(x, who, 0, 0, o.s || 1, Object.assign({ noShadow: true }, o)); };
  return WIDE[o.pose] ? sprite(key, 700, 380, 350, 340, draw) : sprite(key, 460, 480, 230, 450, draw);
}
function headSpr(who, o) { return sprite('head|' + who + '|' + JSON.stringify(o), 560, 540, 280, 300, x => { x.scale(SS, SS); C.cat(x, who, 0, 0, o.s || 1, Object.assign({ noShadow: true, pose: 'head' }, o)); }); }
function bethSpr(o) { return sprite('beth|' + JSON.stringify(o), 360, 510, 180, 478, x => { x.scale(SS, SS); C.bethany(x, 0, 0, 1, Object.assign({ noShadow: true }, o)); }); }
function drawSpr(key, w, h, ox, oy, fn) { return sprite(key, w, h, ox, oy, x => { x.scale(SS, SS); fn(x); }); }
function shadowAt(x, y, rx, a) { ctx.save(); ctx.globalAlpha *= (a === undefined ? 0.2 : a); ell(ctx, x, y, rx, rx * 0.2); ctx.fillStyle = '#3a1c2c'; ctx.fill(); ctx.restore(); }
function fit(s, x, y, maxW, o) { let size = o.size; while (measure(ctx, s, size, o.font || 'Anton', o.weight || '', o.ls || 0, o.italic) > maxW && size > 18) size -= 2; txt(ctx, s, x, y, Object.assign({}, o, { size })); }
function button(label, cx, cy, w, h, col, fg, pressed) {
  const d = pressed ? 5 : 0;
  rr(ctx, cx - w / 2 + 5, cy - h / 2 + 9, w, h, h / 2); ctx.fillStyle = OL; ctx.fill();
  rr(ctx, cx - w / 2 + d * 0.6, cy - h / 2 + d, w, h, h / 2); fs(ctx, col || '#ffd23f', 7);
  txt(ctx, label, cx + d * 0.6, cy + h * 0.19 + d, { size: h * 0.5, fill: fg || OL, lw: 0, ls: 3 });
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
const inBox = (b, x, y, pad) => b && x >= b.x - (pad || 0) && x <= b.x + b.w + (pad || 0) && y >= b.y - (pad || 0) && y <= b.y + b.h + (pad || 0);

// ---------- input ----------
const input = { taps: [], down: false, x: 0, y: 0, moved: false };
function onDown(px, py) { const p = toLogical(px, py); input.down = true; input.x = p[0]; input.y = p[1]; input.taps.push({ x: p[0], y: p[1] }); Sound.unlock(); }
function onMove(px, py) { const p = toLogical(px, py); input.x = p[0]; input.y = p[1]; }
canvas.addEventListener('pointerdown', e => { e.preventDefault(); onDown(e.clientX, e.clientY); }, { passive: false });
canvas.addEventListener('pointermove', e => { e.preventDefault(); onMove(e.clientX, e.clientY); }, { passive: false });
window.addEventListener('pointerup', () => { input.down = false; Sound.unlock(); });      // iPhones only let sound start from the end of a touch
window.addEventListener('pointercancel', () => { input.down = false; });
window.addEventListener('click', () => Sound.unlock());
for (const ev of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(ev, e => { e.preventDefault(); if (ev === 'touchend') Sound.unlock(); }, { passive: false });
window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { input.taps.push({ x: VW / 2, y: VH / 2, key: true }); Sound.unlock(); } }
  if (e.code === 'Escape' || e.code === 'KeyP') input.taps.push({ x: -1, y: -1, pause: true });
});

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: play on without saving */ } },
};

// ---------- sound (all synthesised, nothing to download) ----------
const Sound = (() => {
  let ac = null, master = null, on = store.get('dash.sound', true), musicTimer = null, nextBar = 0, bar = 0;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function unlock() {
    if (!on) return;
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); }
      if (ac.state !== 'running') ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(f0, f1, d, type, vol, when, curve) {
    if (!ac || !on) return; const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency[curve === 'lin' ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, vol, when, hp) {
    if (!ac || !on) return; const t = ac.currentTime + (when || 0), n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || 900;
    s.buffer = b; g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const fx = {
    jump: () => tone(300, 720, 0.14, 'square', 0.13),
    treat: n => tone(mtof(84 + Math.min(n || 0, 7)), null, 0.09, 'triangle', 0.22),
    gear: () => [84, 88, 91, 96].forEach((m, i) => tone(mtof(m), null, 0.16, 'triangle', 0.2, i * 0.06)),
    hit: () => { tone(160, 50, 0.3, 'square', 0.25); noise(0.18, 0.3); },
    clang: () => { [523, 1318, 1741, 2593].forEach(f => tone(f, f, 0.35, 'sine', 0.12)); noise(0.03, 0.2, 0, 2500); },
    pop: () => tone(420, 900, 0.07, 'sine', 0.2),
    zoom: () => tone(280, 1600, 0.3, 'sawtooth', 0.08),
    yowl: () => { tone(415, 830, 0.3, 'sawtooth', 0.09, 0, 'lin'); tone(830, 800, 0.55, 'sawtooth', 0.09, 0.3, 'lin'); },
    meow: () => { tone(680, 1020, 0.14, 'sawtooth', 0.1, 0, 'lin'); tone(1020, 640, 0.24, 'sawtooth', 0.1, 0.14, 'lin'); },
    steal: () => { tone(900, 500, 0.12, 'square', 0.14); tone(500, 300, 0.2, 'square', 0.14, 0.12); },
    thud: () => { tone(120, 50, 0.22, 'sine', 0.4); noise(0.1, 0.2); },
    tap: () => tone(1200, 900, 0.04, 'square', 0.08),
    good: () => { tone(mtof(84), null, 0.1, 'triangle', 0.22); tone(mtof(88), null, 0.22, 'triangle', 0.22, 0.09); },
    bad: () => { tone(220, 150, 0.2, 'sawtooth', 0.12); tone(150, 110, 0.3, 'sawtooth', 0.12, 0.2); },
    win: () => [72, 77, 81, 84, 81, 84, 89].forEach((m, i) => tone(mtof(m), null, i === 6 ? 0.6 : 0.14, 'square', 0.14, i * 0.11)),
    fail: () => [[58, 0.36], [57, 0.36], [56, 0.36], [55, 1.0]].reduce((t, [m, d]) => { tone(mtof(m), mtof(m) * 0.97, d, 'sawtooth', 0.14, t, 'lin'); return t + d; }, 0),
    slam: () => { tone(95, 38, 0.4, 'sine', 0.5); noise(0.25, 0.3); },
    shing: () => { [3100, 4380, 5650].forEach(f => tone(f, f * 1.2, 0.5, 'sine', 0.05)); },
    tick: () => tone(1500, null, 0.03, 'square', 0.05),
  };
  // a light two-bar loop of the series theme under the run
  const LEAD = [[0, .5, 72], [.5, .5, 77], [1, .5, 81], [1.5, 1, 84], [2.5, .5, 81], [3, 1, 77], [4, .5, 74], [4.5, .5, 77], [5, .5, 81], [5.5, 1, 86], [6.5, .5, 84], [7, 1, 81]];
  const BASS = [41, 53, 41, 53, 41, 53, 41, 53, 38, 50, 38, 50, 38, 50, 38, 50];
  function schedule() {
    if (!ac || !on) return; const beat = 0.4286;
    while (nextBar < ac.currentTime + 0.3) {
      const t0 = Math.max(nextBar, ac.currentTime + 0.02) - ac.currentTime, tr = (bar % 4 === 3) ? 2 : 0;
      for (const [b, d, m] of LEAD) tone(mtof(m + tr), null, d * beat * 0.9, 'square', 0.035, t0 + b * beat);
      BASS.forEach((m, i) => tone(mtof(m + tr), null, 0.18, 'triangle', 0.11, t0 + i * beat * 0.5));
      for (let i = 0; i < 8; i++) if (i % 2) noise(0.03, 0.05, t0 + i * beat, 6000);
      nextBar = Math.max(nextBar, ac.currentTime) + 8 * beat; bar++;
    }
  }
  return {
    unlock, play(n, a) { try { if (fx[n]) fx[n](a); } catch (e) { /* sound is optional */ } },
    music(run) { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } if (run && on) { unlock(); nextBar = ac ? ac.currentTime + 0.1 : 0; musicTimer = setInterval(schedule, 120); } },
    get on() { return on; }, toggle() { on = !on; store.set('dash.sound', on); if (!on && musicTimer) { clearInterval(musicTimer); musicTimer = null; } if (on) unlock(); return on; },
  };
})();


// ===== g_world =====
// ---- world: save data, rooms, course generation, cats, gear, the run itself ----
const SAVE = Object.assign({ cats: CFG.startCats, beth: CFG.startBethany, day: CFG.startDay, best: 0, treats: 0, runs: 0, pending: [] }, store.get('dash.save', {}));
const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
const dayName = d => DAYS[((d - 1) % 5 + 5) % 5];
const G = { state: 'title', t: 0, ents: [], decor: [], rooms: [], pops: [], parts: [], gear: {}, paused: false };
let BX = 340;

const ROOMS = {
  bedroom: { wall: '#a8a0d8', band: '#9b93cc', strip: '#8e86c0', floor: '#8f7078', ln: '#7f626a', base: '#c5bfea', name: 'BEDROOM', jp: '寝室' },
  hallway: { wall: '#f5dfc5', band: '#ead7bf', strip: '#d9c5ad', floor: '#c9905f', ln: '#b47d50', base: '#ffffff', name: 'HALLWAY', jp: '廊下' },
  office:  { wall: '#dde7f6', band: '#ccd8ec', strip: '#bccae2', floor: '#c9905f', ln: '#b47d50', base: '#ffffff', name: 'HOME OFFICE', jp: '仕事部屋' },
  front:   { wall: '#f8d3d2', band: '#efc4c4', strip: '#e0b3b3', floor: '#c9905f', ln: '#b47d50', base: '#ffffff', name: 'FRONT HALL', jp: '玄関' },
};
const ORDER = ['bedroom', 'hallway', 'office', 'front'];
const LEN = { bedroom: 170, hallway: 215, office: 215, front: 165 };          // metres
const DECOR = { bedroom: ['window', 'pic', 'bed', 'plant'], hallway: ['pic', 'plant', 'table', 'pic'], office: ['window', 'desk', 'pic', 'plant'], front: ['pic', 'plant', 'pic', 'table'] };
// Endless run: every room is 4% faster than the one before, and each new lap gives one cat a new power.
const GROWTH = 1.04, TOP_SPEED = 4200;
const POWERS = [
  { name: 'SIMBA ROLLS', jp: 'シンバ、転がる' },
  { name: 'SAKI FAKES', jp: 'サキのフェイント' },
  { name: "MACY'S HIGH NOTES", jp: 'メイシーの高音' },
  { name: 'FLOPPY LANDS', jp: 'フロッピー、着地' },
  { name: 'TEAM-UPS', jp: '合体技' },
];
function roomSpeed(i) { return G.mode === 'endless' ? Math.min(TOP_SPEED, G.base * Math.pow(GROWTH, i)) : G.base + (i % 4) * 50; }
function lapOf(i) { return G.mode === 'endless' ? Math.floor(i / 4) : 0; }
function sakiReach(v) { return Math.max(1520, 30 + 1.04 * (v + 300)); }     // how far ahead Saki leaps from, so there is always about a second to answer
const ROLL = 260, LUNGE = 520;
const GEAR_FOR = { simba: 'treats', saki: 'boots', floppy: 'box', macy: 'phones' };
const POOL = { bedroom: ['simba', 'simba', 'floppy'], hallway: ['saki', 'simba', 'macy', 'saki'], office: ['floppy', 'macy', 'saki', 'simba'], front: ['simba', 'saki', 'floppy'] };
const GEAR = {
  boots:  { name: 'RAIN BOOTS', col: '#ffd23f', vs: 'saki' },
  phones: { name: 'HEADPHONES', col: '#2ec4b6', vs: 'macy' },
  shades: { name: 'SUNGLASSES', col: '#b9a7ff', vs: 'finale' },
  treats: { name: 'TREAT BAG', col: '#ff7fae', vs: 'simba' },
  box:    { name: 'EMPTY BOX', col: '#e8bb85', vs: 'floppy' },
  decoy:  { name: 'DECOY KEYS', col: '#ffc933', vs: 'cali' },
};

function rand() { G.seed = (Math.imul(G.seed, 1664525) + 1013904223) >>> 0; return G.seed / 4294967296; }
const pick = a => a[Math.floor(rand() * a.length)];
const bethX = () => G.camX + BX;
const sx = wx => wx - G.camX;

// ---------- course ----------
function addArc(x, n, v) { const w = 0.23 * (v || 830); for (let k = 0; k < n; k++) { const p = (k + 0.5) / n; G.ents.push({ type: 'treat', x: x - w + p * 2 * w, h: 430 + Math.sin(p * Math.PI) * 110 }); } }
function addRow(x, n, gap) { for (let k = 0; k < n; k++) G.ents.push({ type: 'treat', x: x + k * gap, h: 80 }); }
function addGear(kind, x) { G.ents.push({ type: 'gear', kind, x, h: kind === 'shades' ? 480 : 290 }); }   // gear sits at head height and is picked up by running into it; only the sunglasses need a jump
// How long Macy's yowl keeps Bethany busy, in seconds, for n waves
function macyTime(n, v) { return 0.35 + 1900 / (v + 300) + 0.98 * (n - 1); }
function genRoom() {
  const i = G.roomCount++, type = ORDER[i % 4], day = G.mode === 'day', last = day && i === 3;
  const lap = lapOf(i), v = roomSpeed(i);                                        // running speed in this room
  const x0 = G.genX, x1 = x0 + LEN[type] * PPM * (G.mode === 'endless' ? v / (G.base * Math.pow(GROWTH, i % 4)) : 1), room = { type, x0, x1, i };   // faster rooms are longer, so each one lasts about as long
  G.rooms.push(room); G.genX = x1;
  let dx = x0 + 300, di = Math.floor(rand() * 4);
  while (dx < x1 - 420) { const kind = DECOR[type][di++ % DECOR[type].length]; G.decor.push({ kind, x: dx, tilt: (rand() - 0.5) * 0.08 }); dx += (kind === 'bed' ? 1150 : kind === 'desk' ? 760 : 520) + rand() * 380; }
  const diff = clamp((day ? (SAVE.day - 1) * 0.05 : 0.25) + i * 0.1, 0, 1.2), finale = type === 'front';
  // Each cat keeps Bethany busy over a stretch of floor: from `pre` before it to `post` after it.
  // Stretches never overlap, so there is always time to land and react before the next one.
  let free = x0 + (i === 0 ? 1500 : 900), prev = null, first = i === 0;
  if (i % 4 === 1) { G.caliAt = x0 + 260; free = x0 + 260 + v * 5.3; }            // Cali strikes once per lap, at the start of the hallway, with the floor to herself
  const fx = x1 - 900, warn = 900 + 2.2 * v, end = finale ? fx - warn + 400 : x1 - 500;
  const sc = v + 300, reach = sakiReach(v), sakiPre = Math.max(1150, reach - v * ((reach - 124 - 0.056 * sc) / sc - 0.3));
  for (let guard = 0; guard < 40; guard++) {
    let kind = pick(POOL[type]); if (kind === prev && rand() < 0.65) kind = pick(POOL[type]);
    if (first) { kind = 'simba'; first = false; }
    const n = 2 + (rand() < 0.35 + diff * 0.4 ? 1 : 0);
    if (kind === 'macy' && free + v * (macyTime(n, v) + 0.5) > end) kind = 'simba';
    const PRE = { simba: 0.6 * v, saki: sakiPre, floppy: 130, macy: 0 }, at = k => Math.max(free + PRE[k], k === 'macy' ? 0 : (G.lastAt[k] || -1e9) + 2450);   // the same cat is never on screen twice
    if (at(kind) - free - PRE[kind] > 300) { for (const k of POOL[type]) if (k !== 'macy' && at(k) - PRE[k] < at(kind) - PRE[kind]) kind = k; }
    // powers unlocked by the lap (endless only); each is mixed in with the cat's ordinary move
    const roll = kind === 'simba' && lap >= 1 && rand() < 0.55, fake = kind === 'saki' && lap >= 2 && rand() < 0.55, land = kind === 'floppy' && lap >= 4 && rand() < 0.5;
    const team = kind === 'macy' && lap >= 5 && rand() < 0.6, highs = kind === 'macy' && lap >= 3 && !team ? Array.from({ length: n }, () => rand() < 0.42) : null;
    if (highs && highs.every(h => h)) highs[Math.floor(rand() * n)] = false;
    const pre = land ? 0.6 * v : PRE[kind], post = kind === 'simba' ? 0.67 * v - 140 : kind === 'saki' ? 0.9 * v - 680 + (fake ? 0.25 * v : 0) : kind === 'floppy' ? (land ? 0.67 * v - 100 : 110) : v * (macyTime(n, v) + 0.5);
    const x = at(kind) + pre - PRE[kind]; if (x + Math.max(0, post) > end) break;
    G.lastAt[kind] = x;
    if (rand() < Math.max(0.1, 0.24 - 0.03 * lap)) addGear(GEAR_FOR[kind], x - pre - 140);
    if (kind === 'simba') { const at0 = 1.3 * v; G.ents.push(roll ? { type: 'simba', hz: 1, x: x + ROLL * at0 / (v + ROLL), roll: at0 } : { type: 'simba', hz: 1, x }); addArc(x, 3, v); }   // a rolling Simba starts further off and meets her at x
    else if (kind === 'saki') G.ents.push({ type: 'saki', hz: 1, x, st: 'lurk', px: x, reach, fake, ph: 0 });
    else if (kind === 'floppy') { G.ents.push({ type: 'floppy', hz: 1, x, st: 'wait', y: -800, land }); if (land) addArc(x, 3, v); else addRow(x - 160, 4, 105); }
    else { G.ents.push({ type: 'macy', hz: 1, x, st: 'wait', waves: [], n, highs, team }); if (team) G.lastAt.floppy = x + v * 2; }
    free = x + post + v * (Math.max(0.2, 0.3 - 0.02 * lap) + rand() * 0.5 * (1 - diff * 0.5));
    prev = kind;
  }
  if (finale) { addGear('shades', fx - 900 - 0.9 * v); G.ents.push({ type: 'finale', x: fx, warn, st: 'wait', door: last, t: 0 }); }
  if (!last) G.ents.push({ type: 'doorway', x: x1 });
  return room;
}
function roomAt(wx) { for (const r of G.rooms) if (wx < r.x1) return r; return G.rooms[G.rooms.length - 1]; }

function newRun(mode) {
  Object.assign(G, {
    state: 'run', mode, t: 0, runT: 0, camX: -BX, dist: 0, hearts: 3, treats: 0, combo: 0, hasKeys: true, speed: 0,
    base: 800 + Math.min(150, 14 * (SAVE.day - 1)) + (mode === 'endless' ? 30 : 0), by: 0, vy: 0, ground: true, inv: 0, buf: 0, hitT: 0, jumps: 0,
    gear: { boots: 0, phones: 0, shades: 0, treats: 0, box: 0, decoy: 0 }, ents: [], decor: [], rooms: [], pops: [], parts: [], shake: 0, banner: null,
    genX: -600, roomCount: 0, lastAt: {}, minis: [], mini: null, cali: null, caliAt: 1e12, room: null, exit: null, newBest: false, dayPlayed: SAVE.day, endT: 0, paused: false, intro: 0,
  });
  G.seed = ((Date.now() & 0xffffff) ^ (SAVE.runs * 7919 + 13)) >>> 0;
  if (TEST && window.__seed) G.seed = window.__seed >>> 0;
  genRoom(); genRoom(); G.room = G.rooms[0];
  setBanner(dayLabel(), ROOMS.bedroom.name, 'TAP ANYWHERE TO JUMP', 2.6);
  Sound.music(true);
}
const dayLabel = () => G.mode === 'endless' ? 'ENDLESS RUN' : dayName(G.dayPlayed) + ' · DAY ' + G.dayPlayed;
function updateFx(dt) {
  for (const p of G.parts) { p.t += dt; if (!p.puff && !p.spark) { p.x += (p.vx + G.speed) * dt; p.y += p.vy * dt; p.vy += 900 * dt; } }
  if (G.parts.length > 40) G.parts = G.parts.filter(p => p.t < p.dur);
  for (const p of G.pops) { p.t += dt; if (p.ride) p.x += G.speed * dt; }
  if (G.pops.length > 12) G.pops = G.pops.filter(p => p.t < p.dur);
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
}
function setBanner(a, b, c, dur) { G.banner = { a, b, c, t: 0, dur: dur || 2.2 }; }
function popup(s, x, y, o) { G.pops.push(Object.assign({ s, x, y, t: 0, dur: 0.9, size: 78, world: true }, o || {})); }
function burst(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rand() * 6.283, v = 160 + rand() * 280; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, dur: 0.5 + rand() * 0.3, col: col || '#fff', r: 8 + rand() * 9 }); } }

function giveGear(kind, secs) {
  G.gear[kind] = secs; Sound.play('gear');
  popup(GEAR[kind].name + '!', bethX() + 330, GY - 470, { size: 64, fill: GEAR[kind].col, latin: true, dur: 1.3, ride: true });
  burst(bethX(), GY - 380 - G.by, 10, GEAR[kind].col);
}
function hits(x0, x1, lo, hi) { const b = bethX(); return !(x1 < b - 24 || x0 > b + 24) && lo < G.by + 356 && hi > G.by; }   // hit boxes are a little smaller than the drawings, so near misses count as misses
function damage(force, why) {
  if (G.state !== 'run' || (G.inv > 0 && !force)) return false;
  if (G.log) G.log.push({ why: why || '?', at: Math.round(G.dist), v: Math.round(G.speed), by: Math.round(G.by), near: G.ents.filter(e => Math.abs(e.x - bethX()) < 1500 && e.type !== 'treat').map(e => e.type + (e.st ? ':' + e.st : '') + '@' + Math.round((e.px || e.x) - bethX())).join(' ') });
  G.hearts--; G.inv = 1.5; G.grace = 0; G.hitT = 0.45; G.shake = 0.35; G.combo = 0; Sound.play('hit'); burst(bethX(), GY - 200 - G.by, 12, '#ff4d5e');
  if (G.hearts <= 0) endRun('caught');
  return true;
}
function endRun(result) {
  G.state = result; G.endT = 0; G.result = result; Sound.music(false); Sound.play(result === 'won' ? 'win' : 'fail');
  Scores.finish(result);
}

// ---------- per-frame update ----------
function updateRun(dt) {
  G.runT += dt; G.intro = Math.min(1, G.runT / 1.4);
  const target = roomSpeed(G.room ? G.room.i : 0) * (0.55 + 0.45 * G.intro) * (G.hitT > 0 ? 0.55 : 1);
  G.speed += (target - G.speed) * Math.min(1, dt * 5);
  if (G.exit) return updateExit(dt);
  G.camX += G.speed * dt; G.dist = Math.max(0, bethX() / PPM);
  // jump
  G.buf = Math.max(0, G.buf - dt);
  if (G.ground && G.buf > 0) { G.vy = 1270; G.ground = false; G.buf = 0; G.jumps++; Sound.play('jump'); G.parts.push({ puff: 1, x: bethX() - 20, y: GY - 10, t: 0, dur: 0.35 }); }
  if (!G.ground) { G.vy -= 3500 * dt; G.by += G.vy * dt; if (G.by <= 0) { G.by = 0; G.vy = 0; G.ground = true; } }
  G.inv = Math.max(0, G.inv - dt); G.grace = Math.max(0, (G.grace || 0) - dt); G.hitT = Math.max(0, G.hitT - dt); G.shake = Math.max(0, G.shake - dt);
  for (const k in G.gear) if (G.gear[k] > 0 && G.gear[k] < 900) G.gear[k] = Math.max(0, G.gear[k] - dt);
  const r = roomAt(bethX()); if (r !== G.room) G.room = r;
  while (G.genX < G.camX + WV + 3000 + G.speed * 2.5 && !(G.mode === 'day' && G.roomCount >= 4)) genRoom();
  const b = bethX();
  for (const e of G.ents) updateEnt(e, b, dt);
  if (!G.cali && b > G.caliAt) { G.caliAt = 1e12; G.cali = { st: 'in', x: G.camX - 220, t: 0, tries: 0, keys: null }; }
  updateCali(dt);
  updateFx(dt);
  if (G.ents.length > 60) G.ents = G.ents.filter(e => e.x > G.camX - 1600 || e.keep);
  if (G.decor.length > 30) G.decor = G.decor.filter(d => d.x > G.camX - 1400);
  if (G.rooms.length > 3 && G.rooms[0].x1 < G.camX - 400) G.rooms.shift();
}
function updateEnt(e, b, dt) {
  const d = e.x - b;
  switch (e.type) {
    case 'treat':
      if (!e.got && Math.abs(d) < 62 && e.h > G.by - 30 && e.h < G.by + 392) { e.got = 1; G.treats++; G.combo++; Sound.play('treat', G.combo); G.parts.push({ spark: 1, x: e.x, y: GY - e.h, t: 0, dur: 0.3 }); }
      break;
    case 'gear':
      if (!e.got && Math.abs(d) < 74 && e.h > G.by - 30 && e.h < G.by + 404) { e.got = 1; giveGear(e.kind, e.kind === 'shades' ? 999 : 8); }
      break;
    case 'simba':
      if (!e.gone && G.gear.treats > 0 && d < 780 && d > -80) { e.gone = 1; e.vx = 0; Sound.play('zoom'); popup('ピューン!', e.x, GY - 230); }
      if (e.roll && !e.rolling && !e.gone && d < e.roll) { e.rolling = 1; popup('ゴロゴロ', e.x + 40, GY - 250, { size: 64 }); }
      if (e.rolling && !e.gone) e.x -= ROLL * dt;
      if (e.gone) { e.vx = Math.min(1500, e.vx + 3200 * dt); e.x += (G.speed + e.vx) * dt; }
      else if (!e.hit && hits(e.x - 72, e.x + 72, 0, 70)) { e.hit = 1; damage(false, 'simba'); }
      break;
    case 'saki':
      if (e.st === 'lurk' && d < (e.reach || 1520)) { e.st = 'pounce'; e.px = e.x - 30; e.t = 0; Sound.play('zoom'); }
      else if (e.st === 'pounce') {
        e.t += dt;
        if (e.fake) {          // the fake: dart out, freeze, then lunge. Jumping at the dart comes down right in front of the lunge.
          const g = e.px - b;
          if (e.ph === 0 && g < 0.8 * (G.speed + 300) - 80) e.ph = 1;
          else if (e.ph === 1 && g < 0.25 * (G.speed + LUNGE)) { e.ph = 2; Sound.play('zoom'); }
        }
        e.px -= (e.fake ? [300, 0, LUNGE][e.ph] : 300) * dt;      // slow enough that a jump taken just before she leaps still lands in time for the next one
        if (hits(e.px - 70, e.px + 56, 0, 66)) {
          if (G.gear.boots > 0) { e.st = 'bonk'; e.t = 0; Sound.play('clang'); popup('カンッ!', e.px, GY - 200, { size: 96, fill: '#ffd23f' }); G.treats += 2; }
          else if (!e.hit) { e.hit = 1; damage(false, 'saki'); }
        }
        if (e.px < G.camX - 300) e.st = 'done';
      } else if (e.st === 'bonk') e.t += dt;
      break;
    case 'floppy':
      if (e.st === 'wait' && d < Math.max(1900, G.speed * 1.9)) { e.st = 'down'; e.t = 0; }
      if (e.st === 'down') { e.t += dt; e.y = lerp(-800, e.land ? 0 : -455, e.land ? ease.in(clamp(e.t / 0.85)) : ease.out(clamp(e.t / 0.85))); if (e.t >= 0.85) { e.st = e.land ? 'floor' : 'hover'; if (e.land) { Sound.play('thud'); popup('ドスン', e.x, GY - 200, { size: 70 }); G.shake = Math.max(G.shake, 0.12); } } }
      if ((e.st === 'down' || e.st === 'hover' || e.st === 'floor') && G.gear.box > 0 && d < 720) { e.st = 'box'; e.t = 0; e.y0 = e.y; Sound.play('thud'); popup('すぽっ', e.x - 40, GY - 330); G.treats += 2; }
      if (e.st === 'hover') e.t += dt;
      if (!e.land && (e.st === 'down' || e.st === 'hover') && !e.hit && hits(e.x - 64, e.x + 64, -e.y - 6, -e.y + 190)) { e.hit = 1; damage(false, 'floppy'); }
      if (e.st === 'floor' && !e.hit && hits(e.x - 90, e.x + 90, 0, 78)) { e.hit = 1; damage(false, 'floppy-floor'); }
      if (e.st === 'box') e.t += dt;
      break;
    case 'macy':
      if (e.st === 'wait' && d < 0) { e.st = 'yowl'; e.t = 0; e.sent = 0; Sound.play('yowl'); }
      if (e.st === 'yowl') {
        e.t += dt;
        if (e.sent < e.n && e.t >= 0.35 + e.sent * 0.98) {
          e.waves.push({ x: b + 1900, t: 0, high: !!(e.highs && e.highs[e.sent]) }); e.sent++; if (e.sent > 1) Sound.play('yowl');
          if (e.team && e.sent === 1) {       // team-up: Floppy floats in so that she passes under him halfway between the first two waves
            G.ents.push({ type: 'floppy', hz: 1, x: b + G.speed * (1900 / (G.speed + 300) + 0.49), st: 'down', t: 0, y: -800, team: 1 });
            popup('TEAM-UP!', bethX() + 700, GY - 560, { latin: true, size: 84, fill: '#ffd23f', dur: 1.3, ride: true });
          }
        }
        if (e.sent >= e.n && !e.waves.some(w => w.x > G.camX - 80)) e.st = 'done';
      }
      for (const w of e.waves) {
        w.x -= 300 * dt; w.t += dt;
        if (!w.hit && !w.dead && hits(w.x - 14, w.x + 14, w.high ? 410 : 0, w.high ? 570 : 58)) { if (G.gear.phones > 0) { w.dead = 1; G.treats++; Sound.play('treat', 3); } else { w.hit = 1; damage(false, 'macy'); } }
      }
      e.keep = e.st === 'yowl';
      break;
    case 'doorway':
      if (!e.done && d < 0) {
        e.done = 1;
        if (G.cali && !G.hasKeys) { G.hasKeys = true; popup('KEYS BACK!', bethX() + 330, GY - 540, { latin: true, size: 56, fill: '#ffc933', ride: true }); }
        G.cali = null; startMini();
      }
      break;
    case 'finale': updateFinale(e, d, dt); break;
  }
}
function updateFinale(e, d, dt) {
  e.t += dt;
  if (e.st === 'wait' && d < (e.warn || 2900)) { e.st = 'warn'; e.t = 0; setBanner('ULTIMATE TECHNIQUE', 'FIVE-CAT PLEADING EYES', G.gear.shades > 0 ? 'SUNGLASSES READY' : 'GRAB THE SUNGLASSES!', 3); Sound.play('shing'); }
  else if (e.st === 'warn' && d < 900) {
    e.t = 0;
    G.banner = null;
    if (G.gear.shades > 0) { e.st = 'reflect'; G.gear.shades = 1.2; Sound.play('clang'); popup('REFLECTED!', bethX() + 640, GY - 590, { latin: true, size: 120, dur: 1.5, ride: true }); G.treats += 5; G.shake = 0.25; }
    else { e.st = 'beam'; popup('AWW...', bethX() + 330, GY - 470, { latin: true, size: 76, fill: '#ff7fae', dur: 1.2, ride: true }); damage(true, 'eyes'); }
  }
  if (e.door && G.state === 'run' && d < -620) { G.exit = { t: 0, x0: bethX(), door: e.x + 760 }; Sound.play('pop'); }
}
function updateExit(dt) {
  const x = G.exit; x.t += dt; G.by = 0; G.ground = true;
  if (x.t > 1.25 && G.state === 'run') endRun('won');
}
function safeToFumble() {      // the keys take about 1.7 s to arc over to her: only throw them when nothing else needs a jump (or a non-jump) in that time
  const b = bethX(), v = G.speed, far = v * 2.2;
  for (const e of G.ents) {
    const d = e.x - b;
    if (e.type === 'simba' && !e.gone && d > -100 && d < far + 0.6 * v) return false;
    if (e.type === 'saki' && (e.st === 'lurk' || e.st === 'pounce') && d > -200 && d < far + 1150) return false;
    if (e.type === 'floppy' && e.st !== 'box' && d > -200 && d < far + 200) return false;
    if (e.type === 'macy' && (e.st === 'yowl' || (e.st === 'wait' && d < far))) return false;
    if ((e.type === 'doorway' || e.type === 'finale') && d > 0 && d < v * 3.2 + 1200) return false;
  }
  return true;
}
function updateCali(dt) {
  const c = G.cali; if (!c) return; c.t += dt;
  const b = bethX(), lead = () => { const target = G.camX + WV * 0.74; c.x += (G.speed + clamp((target - c.x) * 2.4, -320, 560)) * dt; };
  if (c.st === 'in') {
    c.x += (G.speed + 620) * dt;
    if (c.x > b + 30) {
      if (G.gear.decoy > 0) { c.st = 'fooled'; c.t = 0; G.gear.decoy = 0; G.treats += 5; setBanner('NICE TRY, CALI', 'THOSE WERE DECOYS', 'それは、おとりよ', 2.2); Sound.play('good'); }
      else { c.st = 'lead'; c.t = 0; G.hasKeys = false; setBanner('CALI STOLE THE KEYS!', 'JUMP TO GRAB THEM BACK', 'カギを取り返せ!', 2.4); Sound.play('steal'); }
    }
  } else if (c.st === 'lead') {
    lead();
    if (c.t > 1.5 && safeToFumble()) {
      c.st = 'fumble'; c.t = 0; c.tries++; Sound.play('meow');
      const high = c.tries < 3, v0 = high ? 1640 : 620, g = 3000, h0 = 110;
      const t1 = (v0 + Math.sqrt(v0 * v0 + 2 * g * h0)) / g, v1 = Math.sqrt(v0 * v0 + 2 * g * h0) * 0.94, T = t1 + v1 / g;   // lands once, then peaks right over her
      c.keys = { s: sx(c.x) - 60, h: h0, vh: v0, g, vs: (sx(c.x) - 60 - BX) / T, high };
    }
  } else if (c.st === 'fumble') {
    lead(); const k = c.keys; k.s -= k.vs * dt; k.vh -= k.g * dt; k.h += k.vh * dt;
    if (k.h < 30 && k.vh < 0) { k.h = 30; k.vh = -k.vh * 0.94; Sound.play('tick'); }
    if (Math.abs(k.s - BX) < 78 && k.h > G.by - 40 && k.h < G.by + 420) {
      c.st = 'out'; c.t = 0; c.keys = null; G.hasKeys = true; G.treats += 3; Sound.play('good'); burst(bethX(), GY - 300 - G.by, 12, '#ffc933');
      setBanner('GOT THEM BACK!', c.tries === 1 ? 'FIRST TRY' : 'KEYS SECURED', 'カギ、確保', 1.6);
    } else if (k.s < -120) { c.st = 'lead'; c.t = 1.2; c.keys = null; }
  } else if (c.st === 'out' || c.st === 'fooled') {
    c.x += (c.st === 'out' ? G.speed * 0.45 : 0) * dt;
    if (sx(c.x) < -300) G.cali = null;
  }
}


// ===== g_draw =====
// ---- drawing the run ----
const CATS5 = ['simba', 'saki', 'macy', 'cali', 'floppy'];
function drawRoom(r, a, b) {
  if (b <= a) return; const R = ROOMS[r.type], w = b - a;
  ctx.fillStyle = R.wall; ctx.fillRect(a, WTOP, w, FY - WTOP);
  ctx.fillStyle = R.band; ctx.fillRect(a, FY - 162, w, 162); ctx.fillStyle = R.strip; ctx.fillRect(a, FY - 169, w, 13);
  ctx.fillStyle = R.floor; ctx.fillRect(a, FY, w, WBOT - FY);
  ctx.fillStyle = R.base; ctx.fillRect(a, FY - 16, w, 16); ctx.fillStyle = 'rgba(60,40,50,0.22)'; ctx.fillRect(a, FY - 2, w, 4);
  ctx.strokeStyle = R.ln; ctx.lineWidth = 4; ctx.beginPath();
  const ys = [FY + 56, FY + 115, FY + 178, FY + 240], rows = [FY, ys[0], ys[1], ys[2], ys[3], WBOT];
  for (const y of ys) { ctx.moveTo(a, y); ctx.lineTo(b, y); }
  for (let i = 0; i < 5; i++) { const per = 414, off = i * 171; let wx = Math.floor((G.camX + a - off) / per) * per + off; for (; wx - G.camX < b; wx += per) { const s = wx - G.camX; if (s > a) { ctx.moveTo(s, rows[i]); ctx.lineTo(s, rows[i + 1]); } } }
  ctx.stroke();
}
const floorSpr = (key, w, h, ox, oy, fn) => drawSpr(key, w, h, ox, oy, x => { x.translate(0, -820); fn(x); });
function decorSprite(kind) {
  switch (kind) {
    case 'pic': return [drawSpr('pic', 210, 180, 105, 90, x => S.picture(x, 0, 0, 0)), 117];
    case 'plant': return [drawSpr('plant', 340, 300, 170, 290, x => S.plant(x, 0, 0, 1, 0)), FY + 41];
    case 'window': return [drawSpr('window', 340, 340, 170, 170, x => S.windowFrame(x, -150, -140, 300, 280, (wx, wy, ww, wh) => {
      const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#9fd8ff'); g.addColorStop(1, '#fff3c9'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
    })), 190];
    case 'bed': return [floorSpr('bed', 880, 280, 14, 236, x => S.bed(x, 0, { lump: 0.25 })), FY];
    case 'desk': return [floorSpr('desk', 420, 340, 14, 290, x => {
      rr(x, 20, 716, 22, 146, 6); fs(x, '#a86c45', 6); rr(x, 378, 716, 22, 146, 6); fs(x, '#a86c45', 6); rr(x, 0, 690, 420, 34, 12); fs(x, '#b47748', 6);
      L.laptop(x, 200, 690, 1); L.mug(x, 362, 690, 1);
    }), FY];
    case 'table': return [floorSpr('table', 330, 300, 14, 250, x => S.sideTable(x, 0, false, false)), FY];
    case 'darkdoor': return [floorSpr('darkdoor', 300, 610, 14, 590, x => S.darkDoor(x, 0)), FY];
    case 'fdoor0': return [floorSpr('fdoor0', 300, 640, 14, 590, x => S.door(x, 0, 0)), FY];
    case 'fdoor1': return [floorSpr('fdoor1', 300, 640, 14, 590, x => S.door(x, 0, 1)), FY];
  }
}
const treatSpr = () => sprite('treat', 80, 50, 34, 25, x => { x.beginPath(); x.moveTo(14, 0); x.lineTo(31, -12); x.lineTo(31, 12); x.closePath(); fs(x, '#ff9a3c', 5); ell(x, 0, 0, 20, 12); fs(x, '#ff9a3c', 5); ell(x, -8, -3, 3, 3); x.fillStyle = OL; x.fill(); });
function gearIcon(x, kind, s) {   // drawn around 0,0 at roughly 60px
  x.save(); x.scale(s || 1, s || 1);
  if (kind === 'boots') { rr(x, -16, -34, 30, 50, 7); fs(x, '#ffd23f', 5); ell(x, 4, 20, 30, 15); fs(x, '#ffd23f', 5); x.fillStyle = '#ffd23f'; x.fillRect(-13, 2, 24, 16); rr(x, -20, -40, 38, 14, 5); fs(x, '#ffb703', 5); }
  else if (kind === 'phones') { x.beginPath(); x.arc(0, 4, 28, Math.PI, 0); x.strokeStyle = OL; x.lineWidth = 15; x.lineCap = 'round'; x.stroke(); x.strokeStyle = '#2ec4b6'; x.lineWidth = 7; x.stroke(); for (const d of [-1, 1]) { rr(x, d * 28 - 10, 0, 20, 34, 8); fs(x, '#2ec4b6', 5); } }
  else if (kind === 'shades') { for (const d of [-1, 1]) { ell(x, d * 20, 0, 17, 16); fs(x, '#1e1830', 6, '#3b2f4a'); line(x, d * 20 - 9, 6, d * 20 + 3, -9, 4, 'rgba(255,255,255,0.85)'); } line(x, -4, -2, 4, -2, 6, '#3b2f4a'); }
  else if (kind === 'treats') L.treatBag(x, 0, 2, 0.72, 0.1);
  else if (kind === 'box') { x.translate(0, 30); L.box(x, 0, 0, 0.36); }
  else if (kind === 'decoy') L.keys(x, -10, -6, 1.1, 0.5);
  x.restore();
}
const gearSpr = kind => sprite('gear|' + kind, 190, 190, 95, 95, x => {
  ell(x, 0, 0, 78, 78); x.fillStyle = 'rgba(255,255,255,0.72)'; x.fill(); x.strokeStyle = GEAR[kind].col; x.lineWidth = 9; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
  gearIcon(x, kind, 1.25); star4(x, 56, -58, 20, '#fff', 0.3, 4);
});
const floppyBoxSpr = () => sprite('floppybox', 380, 420, 190, 400, x => { x.scale(SS, SS); L.box(x, 0, 0, 1.15); C.cat(x, 'floppy', 0, -34, 0.78, { pose: 'sit', noShadow: true }); L.boxFront(x, 0, 0, 1.15); });
const helmetSpr = () => sprite('helmet', 220, 140, 110, 120, x => { x.scale(SS, SS); C.looseHelmet(x, 0, -6, 0.9, 0.6, true); });

function drawWorld() {
  const rs = G.rooms;
  for (let i = 0; i < rs.length; i++) { const r = rs[i], a = i === 0 ? 0 : Math.max(0, sx(r.x0)), b = i === rs.length - 1 ? WV : Math.min(WV, sx(r.x1)); drawRoom(r, a, b); }
  for (const d of G.decor) { const s = sx(d.x); if (s < -900 || s > WV + 400) continue; const p = decorSprite(d.kind); blit(p[0], s, p[1], d.kind === 'pic' ? { rot: d.tilt } : null); }
  // things on the back wall
  for (const e of G.ents) {
    const s = sx(e.x); if (s < -1300 || s > WV + 900) continue;
    if (e.type === 'doorway') { rr(ctx, s - 34, WTOP - 20, 68, FY - WTOP + 30, 10); fs(ctx, '#fff', 6); ctx.fillStyle = 'rgba(43,35,66,0.12)'; ctx.fillRect(s + 22, WTOP, 8, FY - WTOP + 6); }
    else if (e.type === 'saki') {
      const p = decorSprite('darkdoor'); blit(p[0], s - 135, p[1]);
      if (e.st === 'lurk') { const bl = Math.sin(G.t * 2.4) > 0.93 ? 0.15 : 1; for (const d of [-1, 1]) { ell(ctx, s + d * 24, FY - 108, 13, 15 * bl); ctx.fillStyle = '#ffd92e'; ctx.fill(); ell(ctx, s + d * 24, FY - 108, 3.5, 11 * bl); ctx.fillStyle = '#17132e'; ctx.fill(); }
        if (s < WV - 60) txt(ctx, '!', s + 70, FY - 150, { size: 70, fill: '#ffd23f', lw: 14, rot: 0.12, scale: 1 + 0.12 * Math.sin(G.t * 12) }); }
    } else if (e.type === 'floppy' && e.st === 'box') {
      const k = clamp(e.t / 0.3), bx2 = s, by2 = FY + 46;
      if (k < 1) blit(catSpr('floppy', { pose: 'sit', s: 0.86 }), s, lerp(GY + e.y0, by2 - 30, k), { sx: lerp(1, 0.8, k) });
      else blit(floppyBoxSpr(), bx2, by2, { sx: 1 + 0.08 * Math.sin(clamp((e.t - 0.3) / 0.3) * Math.PI), sy: 1 - 0.1 * Math.sin(clamp((e.t - 0.3) / 0.3) * Math.PI) });
      if (e.t > 0.5) for (let i = 0; i < 2; i++) { const ph = ((e.t * 0.6) + i / 2) % 1; heart(ctx, bx2 + 40 + i * 50 + Math.sin(ph * 6) * 10, by2 - 260 - ph * 110, 22, '#ff4f8b', 0, 4); }
    } else if (e.type === 'finale') drawFinale(e, s);
  }
  // on the floor
  const ts = treatSpr();
  for (const e of G.ents) {
    const s = sx(e.x); if (s < -500 || s > WV + 500) { if (e.type !== 'macy' && e.type !== 'saki') continue; }
    if (e.type === 'treat') { if (!e.got) blit(ts, s, GY - e.h + Math.sin(G.t * 5 + e.x * 0.01) * 5, { sx: 1.35, rot: Math.sin(G.t * 3 + e.x) * 0.15 }); }
    else if (e.type === 'gear') { if (!e.got) blit(gearSpr(e.kind), s, GY - e.h + Math.sin(G.t * 3.2 + e.x * 0.01) * 9, { sx: 1 + 0.04 * Math.sin(G.t * 6) }); }
    else if (e.type === 'simba') {
      if (e.gone) { shadowAt(s, GY + 4, 120); blit(catSpr('simba', { pose: 'quad', run: (Math.floor(G.t * 16) % 4) / 4, eyes: 'plead', mouth: 'open' }), s, GY); }
      else if (e.rolling) { const hop = Math.abs(Math.sin(G.t * 13 + e.x)) * 16; shadowAt(s + 30, GY + 6, 130);
        for (let i = 0; i < 3; i++) line(ctx, s + 190 + i * 30, GY - 30 - i * 34, s + 290 + i * 46, GY - 30 - i * 34, 7, 'rgba(255,255,255,0.8)');
        blit(catSpr('simba', { pose: 'dead', eyes: 'dizzy', mouth: 'open' }), s - 36, GY + 4 - hop, { rot: Math.sin(G.t * 11 + e.x) * 0.16 }); blit(helmetSpr(), s - 150, GY + 2 - hop * 0.6, { rot: -G.t * 9 }); }
      else { shadowAt(s + 30, GY + 6, 130); blit(catSpr('simba', { pose: 'dead', eyes: 'x', mouth: 'open' }), s - 36, GY + 4); blit(helmetSpr(), s - 150, GY + 2);
        L.ghost(ctx, s + 70, GY - 250 + Math.sin(G.t * 3 + e.x) * 12, 1.15, 0.92);
        if (G.gear.treats > 0 && e.x - bethX() < 1100) txt(ctx, '!', s + 120, GY - 210, { size: 80, fill: '#ffd23f', lw: 15, rot: 0.12 }); }
    } else if (e.type === 'saki') {
      if (e.st === 'pounce' && e.fake && e.ph === 1) { const ps = sx(e.px); shadowAt(ps, GY + 4, 110); blit(catSpr('saki', { pose: 'crouch', eyes: 'angry', flip: true }), ps, GY + Math.sin(G.t * 40) * 2); txt(ctx, '. . .', ps + 10, GY - 200 + Math.sin(G.t * 9) * 5, { size: 110, lw: 20, fill: '#fff' }); }
      else if (e.st === 'pounce') { const ps = sx(e.px); if (e.fake && e.ph === 2) txt(ctx, '!', ps + 20, GY - 190, { size: 90, fill: '#ff4d5e', lw: 16, rot: -0.1 }); for (let i = 0; i < 4; i++) line(ctx, ps + 150 + i * 26, GY - 120 + i * 28, ps + 260 + i * 44, GY - 120 + i * 28, 7, 'rgba(255,255,255,0.8)'); shadowAt(ps, GY + 4, 120); blit(catSpr('saki', { pose: 'quad', run: (Math.floor(G.t * 18) % 4) / 4, eyes: 'angry', mouth: 'open', flip: true }), ps, GY - 8 - Math.abs(Math.sin(G.t * 14)) * 14); }
      else if (e.st === 'bonk') { const k = clamp(e.t / 0.7), ps = sx(e.px) + k * 260, py = FY + 70 - Math.sin(k * Math.PI) * 240; blit(catSpr('saki', { pose: 'flat', eyes: 'dizzy', mouth: 'frown' }), ps, py, { rot: k < 1 ? k * Math.PI * 2 : 0, sx: 0.9 });
        if (k >= 1) for (let i = 0; i < 3; i++) { const a = G.t * 4 + i * 2.1; star4(ctx, ps - 40 + Math.cos(a) * 60, py - 120 + Math.sin(a) * 14, 13, '#ffd23f', a, 3); } }
    } else if (e.type === 'macy') {
      for (const w of e.waves) { const ws = sx(w.x); if (ws < -120 || ws > WV + 120) continue; ctx.save(); ctx.globalAlpha = (w.dead ? 0.25 : 1) * clamp(w.t / 0.15); ctx.lineCap = 'round';
        const wy = w.high ? GY - 490 : GY - 52, a0 = w.high ? 0.42 : 0.5, a1 = w.high ? 0.42 : 0.34;
        for (let i = 2; i >= 0; i--) { ctx.beginPath(); ctx.arc(ws + 150 + i * 42, wy, 152 + i * 8, Math.PI - a0, Math.PI + a1); ctx.strokeStyle = OL; ctx.lineWidth = 28 - i * 5; ctx.stroke(); ctx.strokeStyle = w.high ? (i === 0 ? '#ffb020' : i === 1 ? '#ffe08a' : '#fff') : (i === 0 ? '#ff5c9a' : i === 1 ? '#ffb3d0' : '#fff'); ctx.lineWidth = 16 - i * 4; ctx.stroke(); }
        if (w.high) L.note(ctx, ws - 40, wy + Math.sin(G.t * 8 + w.x) * 10, 1.5, '#ffb020');
        ctx.restore(); }
    }
  }
  drawCali();
}
function drawFinale(e, s) {
  const door = decorSprite(e.door && G.exit ? 'fdoor1' : 'fdoor0'); if (e.door) blit(door[0], s + 760 - 135, door[1]);
  const st = e.st, t = e.t;
  CATS5.forEach((w, i) => {
    const cx = s + i * 108, cy = FY + 62 + (i % 2) * 12, sc = w === 'cali' ? 0.95 : w === 'floppy' ? 0.62 : 0.72;
    if (st === 'reflect' && t > 0.25 + i * 0.05) blit(catSpr(w, { pose: 'flat', eyes: i % 2 ? 'x' : 'dizzy', mouth: 'frown', s: sc }), cx - 30, cy);
    else if (st === 'beam' && t > 0.5) { const run = (t - 0.5) * (900 + i * 60); blit(catSpr(w, { pose: 'quad', run: (Math.floor(G.t * 16 + i) % 4) / 4, eyes: 'happy', s: sc }), cx + run, cy); }
    else blit(catSpr(w, { pose: 'sit', eyes: w === 'floppy' ? 'happy' : 'plead', s: sc }), cx, cy);
  });
  if (st === 'warn' || (st === 'beam' && t < 0.5)) {   // the beam of hearts
    const bs = BX + 40, by = GY - 330 - G.by, from = s - 30;
    for (let i = 0; i < 9; i++) { const ph = (G.t * 0.9 + i / 9) % 1, hx = lerp(from, bs, ph), hy = lerp(FY - 60, by, ph) + Math.sin(ph * 10 + i) * 26; if (hx < WV + 40 && hx > bs - 20) heart(ctx, hx, hy, 22 + (i % 3) * 7, '#ff4f8b', Math.sin(ph * 8 + i) * 0.3, 4); }
  }
  if (st === 'reflect' && t < 1.2) { const bs = BX + 40, by = GY - 330; for (let i = 0; i < 9; i++) { const ph = clamp(t / 0.9) * ((i + 1) / 9), hx = lerp(bs, s + 200, ph), hy = lerp(by, FY - 40, ph) - Math.sin(ph * Math.PI) * 90; heart(ctx, hx, hy, 24, '#7fd4ff', i, 4); }
    if (t > 0.3) { burstStar(ctx, s + 220, FY - 250, 150 * clamp((t - 0.3) / 0.2), '#ffd23f', 12, 0.1); txt(ctx, 'K.O.', s + 220, FY - 210, { size: 110, fill: '#e02b45', lw: 20, rot: -0.12, scale: clamp((t - 0.3) / 0.2) }); } }
}
function drawCali() {
  const c = G.cali; if (!c) return; const s = sx(c.x), holding = (c.st === 'lead' || (c.st === 'in' && false));
  if (c.st === 'fooled') { blit(catSpr('cali', { pose: 'sit', eyes: 'wide', mouth: 'o', s: 1.15 }), s, GY); L.keys(ctx, s - 70, GY - 20, 1, 1.3, 'DECOY'); txt(ctx, '!?', s + 90, GY - 240, { size: 84, fill: '#ffd23f', lw: 16, rot: 0.1 }); return; }
  shadowAt(s - 60, GY + 4, 100);
  blit(catSpr('cali', { pose: 'quad', run: (Math.floor(G.t * 18) % 4) / 4, eyes: c.st === 'out' ? 'wide' : 'happy', s: 1.15 }), s, GY);
  if (holding) L.keys(ctx, s + 20, GY - 56, 0.9, 0.9 + Math.sin(G.t * 30) * 0.2);
  if (c.st === 'out') txt(ctx, '!?', s + 60, GY - 190, { size: 70, fill: '#ffd23f', lw: 14, rot: 0.1 });
  const k = c.keys;
  if (k) { const ky = GY - k.h; L.keys(ctx, k.s, ky, 1.5, G.t * 9); star4(ctx, k.s + 34, ky - 34, 16 + 6 * Math.sin(G.t * 14), '#fff', G.t * 3, 3);
    if (k.high) { const eta = (k.s - BX) / k.vs; if (eta < 0.75 && eta > 0.1) txt(ctx, 'JUMP!', BX + 20, GY - 520, { size: 70, fill: '#ffc933', lw: 14, scale: 1 + 0.1 * Math.sin(G.t * 20) }); } }
}
function drawBeth() {
  const ex = G.exit; let x = BX, y = GY - G.by, a = 1, sc = 1;
  if (ex) { const k = ease.io(clamp(ex.t / 0.9)); x = lerp(BX, sx(ex.door), k); y = lerp(GY, FY + 14, k); sc = lerp(1, 0.78, k); a = 1 - clamp((ex.t - 0.8) / 0.4); }
  let o;
  if (G.hitT > 0) o = { walk: 0.25, eyes: 'squint', mouth: 'wavy', sweatA: 1 };
  else if (!G.ground) o = { walk: 0.25, eyes: 'happy', mouth: 'o', armR: 2.4, armL: 0.9 };
  else o = { walk: (Math.floor(G.runT * 12) % 6) / 6, eyes: 'happy', mouth: 'smile' };
  o.bagHand = 'L'; if (G.gear.boots > 0) o.boots = true; if (G.gear.phones > 0) o.phones = 'on'; if (G.hasKeys) o.lanyard = true;
  if (G.gear.shades > 0) { o.shades = true; delete o.eyes; }
  if (G.inv > 0 && !(G.grace > 0) && Math.floor(G.t * 18) % 2 && G.state === 'run') a *= 0.4;
  shadowAt(x, (ex ? y : GY) + 5, 104 * sc * (1 - G.by / 520), 0.2 * a);
  blit(bethSpr(o), x, y, { a, sx: sc });
  if (G.gear.phones > 0) { ctx.save(); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(x, y - 300, 215, -0.95, 0.95); ctx.strokeStyle = '#2ec4b6'; ctx.lineWidth = 9; ctx.setLineDash([24, 18]); ctx.lineDashOffset = -G.t * 70; ctx.stroke(); ctx.restore(); }
  // floating cats go over her
  for (const e of G.ents) if (e.type === 'floppy' && e.st === 'floor') { const s = sx(e.x); if (s < -400 || s > WV + 400) continue; shadowAt(s, GY + 6, 150); blit(catSpr('floppy', { pose: 'flat', eyes: 'happy', mouth: 'smug', s: 0.86 }), s, GY + 6); }
  for (const e of G.ents) if (e.type === 'floppy' && (e.st === 'down' || e.st === 'hover')) {
    const s = sx(e.x); if (s < -300 || s > WV + 300) continue;
    shadowAt(s, GY + 6, 70, 0.14); blit(catSpr('floppy', { pose: 'sit', s: 0.86 }), s, GY + e.y + Math.sin(G.t * 3 + e.x) * 7);
    if (e.st === 'down') txt(ctx, 'ふわ〜', s + 130, GY + e.y - 190, { font: JP, weight: 900, size: 44, lw: 10, rot: 0.08 });
  }
}
function drawFx() {
  for (const p of G.parts) {
    const k = p.t / p.dur; if (k >= 1) continue;
    if (p.puff) puff(ctx, sx(p.x) - k * 30, p.y - k * 20, 16 + k * 16, 1 - k);
    else if (p.spark) star4(ctx, sx(p.x), p.y - k * 40, 26 * (1 - k) + 6, '#fff', k * 2, 3);
    else { ctx.globalAlpha = 1 - k; star4(ctx, sx(p.x), p.y, p.r, p.col, k * 5, 3); ctx.globalAlpha = 1; }
  }
  for (const p of G.pops) {
    const k = p.t / p.dur; if (k >= 1) continue;
    const x = sx(p.x), sc = Math.min(1, ease.back(clamp(p.t / 0.16))) * (1 - ease.in(clamp((k - 0.82) / 0.18))), al = 1; if (sc < 0.03) continue;
    if (p.latin) txt(ctx, p.s, x, p.y - k * 24, { size: p.size, fill: p.fill || '#fff', lw: p.size * 0.2, scale: sc, alpha: al, rot: -0.05 });
    else L.sfx(ctx, p.s, x, p.y - k * 24, { size: p.size, p: sc, alpha: al, fill: p.fill || '#fff', rot: -0.1 });
  }
}


// ===== g_ui =====
// ---- scores, HUD, doorway mini-games, screens ----
const Scores = {
  online: false, busy: false,
  save() { store.set('dash.save', SAVE); },
  finish(result) {
    const dist = Math.floor(G.dist); SAVE.runs++; SAVE.treats += G.treats;
    if (dist > SAVE.best) { SAVE.best = dist; G.newBest = true; }
    if (G.mode === 'day') { if (result === 'won') SAVE.beth++; else SAVE.cats++; SAVE.day++; }
    if (CFG.scoreUrl) SAVE.pending.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), mode: G.mode, result, day: G.dayPlayed, dist, treats: G.treats });
    this.save(); this.sync();
  },
  call(p) {
    const q = Object.keys(p).map(k => k + '=' + encodeURIComponent(p[k])).join('&');
    return fetch(CFG.scoreUrl + (CFG.scoreUrl.indexOf('?') < 0 ? '?' : '&') + q + '&_=' + Date.now(), { method: 'GET', redirect: 'follow', cache: 'no-store' }).then(r => r.json());
  },
  adopt(s) { if (!s || !s.ok) throw new Error('bad reply'); SAVE.cats = +s.cats; SAVE.beth = +s.bethany; SAVE.day = +s.day; SAVE.best = Math.max(SAVE.best, +s.best || 0); SAVE.treats = Math.max(SAVE.treats, +s.treats || 0); },
  async sync() {
    if (!CFG.scoreUrl || this.busy) return; this.busy = true;
    try {
      let s = await this.call({ a: 'state' });
      if (s && s.ok && +s.runs === 0 && SAVE.runs > SAVE.pending.length) {   // games played before the sheet existed: start the sheet from them, without the runs still waiting to be sent
        const pd = SAVE.pending.filter(r => r.mode === 'day'), pw = pd.filter(r => r.result === 'won').length;
        s = await this.call({ a: 'seed', cats: SAVE.cats - (pd.length - pw), bethany: SAVE.beth - pw, day: SAVE.day - pd.length, best: SAVE.best, treats: SAVE.treats - SAVE.pending.reduce((n, r) => n + r.treats, 0), runs: SAVE.runs - SAVE.pending.length });
      }
      while (SAVE.pending.length) { const r = SAVE.pending[0]; s = await this.call(Object.assign({ a: 'run' }, r)); if (!s || !s.ok) throw new Error('rejected'); SAVE.pending.shift(); this.save(); }
      this.adopt(s); this.save(); this.online = true;
    } catch (e) { this.online = false; }
    this.busy = false;
  },
};

// ---------- HUD ----------
const btn = {};
function hearts(x, y, n, s) { for (let i = 0; i < 3; i++) heart(ctx, x + i * s * 2.25, y, s, i < n ? '#ff4d5e' : '#5a5270', 0, 5); }
function courseEnd() { return (LEN.bedroom + LEN.hallway + LEN.office + LEN.front) - 14; }
function drawHUD() {
  const l = 30 + inset.l, r = VW - 30 - inset.r, t = 10 + inset.t;
  const g = ctx.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, 'rgba(31,24,54,0.5)'); g.addColorStop(1, 'rgba(31,24,54,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, 170);
  txt(ctx, Math.floor(G.dist) + ' m', l, t + 76, { size: 80, align: 'left', lw: 16 });
  if (!G.hasKeys) tag(ctx, 'KEYS STOLEN!', l + 10, t + 112, { size: 26, bg: Math.floor(G.t * 4) % 2 ? '#e02b45' : '#8a1630', ls: 3, lw: 4 });
  else txt(ctx, G.mode === 'day' ? 'DOOR IN ' + Math.max(0, Math.ceil(courseEnd() - G.dist)) + ' m' : 'BEST ' + SAVE.best + ' m', l + 4, t + 116, { size: 28, fill: '#ffd23f', lw: 8, align: 'left', ls: 2 });
  const ts = '× ' + G.treats; txt(ctx, ts, r - 136, t + 134, { size: 44, align: 'right', lw: 10 }); blit(treatSpr(), r - 136 - measure(ctx, ts, 44) - 46, t + 118, { sx: 1.4 });
  hearts(r - 320, t + 46, G.hearts, 34);
  ell(ctx, r - 44, t + 46, 38, 38); fs(ctx, 'rgba(31,24,54,0.75)', 5, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(r - 58, t + 30, 10, 32); ctx.fillRect(r - 40, t + 30, 10, 32);
  btn.pause = { x: r - 96, y: t - 6, w: 110, h: 110 };
  // active gear
  const act = Object.keys(G.gear).filter(k => G.gear[k] > 0), gap = 18, ws = act.map(k => measure(ctx, GEAR[k].name, 34, 'Anton', '', 1) + 150); let gx = VW / 2 - (ws.reduce((a, b) => a + b, 0) + (act.length - 1) * gap) / 2;
  act.forEach((k, i) => {
    const bw = ws[i], x = gx, y = VH - 92 - inset.b, v = G.gear[k]; gx += bw + gap;
    if (v < 2 && Math.floor(G.t * 10) % 2) ctx.globalAlpha = 0.5;
    rr(ctx, x, y, bw, 68, 34); fs(ctx, GEAR[k].col, 6); ctx.save(); ctx.translate(x + 40, y + 34); gearIcon(ctx, k, 0.62); ctx.restore();
    txt(ctx, GEAR[k].name, x + 72, y + 47, { size: 34, fill: OL, lw: 0, align: 'left', ls: 1 });
    ell(ctx, x + bw - 36, y + 34, 24, 24); fs(ctx, '#fff', 4);
    if (v > 900) { ctx.beginPath(); ctx.moveTo(x + bw - 47, y + 34); ctx.lineTo(x + bw - 39, y + 43); ctx.lineTo(x + bw - 25, y + 25); ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
    else txt(ctx, String(Math.ceil(v)), x + bw - 36, y + 46, { size: 30, fill: OL, lw: 0 });
    ctx.globalAlpha = 1;
  });
}
function drawBanner() {
  const b = G.banner; if (!b) return;
  const a = Math.min(ease.out(clamp(b.t / 0.25)), 1 - ease.in(clamp((b.t - b.dur + 0.25) / 0.25))), w = 760, x = -w / 2, y = 0;
  const lft = 30 + inset.l + Math.max(260, measure(ctx, Math.floor(G.dist) + ' m', 80) + 44), rgt = VW - 30 - inset.r - 384, sc = clamp((rgt - lft) / (w + 60), 0.5, 1);
  ctx.save(); ctx.translate((lft + rgt) / 2, 16 - (1 - a) * 240 + inset.t); ctx.scale(sc, sc);
  ctx.beginPath(); ctx.moveTo(x + 26, y); ctx.lineTo(x + w + 26, y); ctx.lineTo(x + w - 26, y + 178); ctx.lineTo(x - 26, y + 178); ctx.closePath(); ctx.fillStyle = 'rgba(31,24,54,0.94)'; ctx.fill();
  tag(ctx, b.a, 0, y + 36, { size: 30, bg: '#ff3d7f', ls: 4, align: 'center', lw: 0, pad: 20 });
  fit(b.b, 0, y + 116, w - 80, { size: 68, lw: 0 });
  const jp = /[　-鿿]/.test(b.c);
  txt(ctx, b.c, 0, y + 158, jp ? { font: JP, weight: 900, size: 28, fill: '#ffd23f', lw: 0 } : { size: 28, fill: '#ffd23f', lw: 0, ls: 3 });
  ctx.restore();
}
function drawMacy() {
  for (const e of G.ents) if (e.type === 'macy' && e.st === 'yowl') {
    const k = ease.out(clamp(e.t / 0.3)), x = VW + 220 - 350 * k - inset.r, y = 330, deaf = G.gear.phones > 0;
    blit(headSpr('macy', { eyes: deaf ? 'wide' : 'happy', mouth: deaf ? 'o' : 'big', s: 1.5 }), x, y, { rot: -0.1 + Math.sin(G.t * 30) * (deaf ? 0 : 0.03) });
    if (!deaf) L.sfx(ctx, 'ニャアア!!', x - 250, y - 90, { size: 72, rot: -0.1, shake: 4, t: G.t });
    tag(ctx, deaf ? "SHE CAN'T HEAR YOU" : e.highs ? 'JUMP LOW · STAY DOWN FOR HIGH' : 'MACY · JUMP THE WAVES', VW - 36 - inset.r, y + 150, { size: 26, bg: deaf ? '#2ec4b6' : '#8a45e6', fg: deaf ? OL : '#fff', ls: 2, align: 'right', lw: 4 });
  }
}

// ---------- doorway mini-games ----------
const MINIS = ['keys', 'box', 'treats', 'phones', 'boots'];
const MINI_GEAR = { keys: 'decoy', box: 'box', treats: 'treats', phones: 'phones', boots: 'boots' };
const MINI_TEXT = { keys: ['TAP THE REAL KEYS!', '本物のカギをタップ!'], box: ['SLIDE FLOPPY THE BOX!', '箱をスライド!'], treats: ['TAP FAST! SHAKE THE TREATS!', 'おやつを振って!'], phones: ['TAP IN THE GREEN!', '緑でタップ!'], boots: ['TAP BOTH BOOTS!', '長靴をはいて!'] };
function startMini() {
  let pool = MINIS.filter(k => G.minis.indexOf(k) < 0); if (!pool.length) { G.minis = []; pool = MINIS.slice(); }
  const kind = (TEST && window.__mini) || pick(pool); G.minis.push(kind);
  const m = G.mini = { kind, t: 0, phase: 'intro', ok: null, dur: 3.4 }, quick = Math.max(0.75, 1 - 0.04 * lapOf(G.room ? G.room.i : 0));    // doorway games get a little shorter each lap of an endless run
  if (kind === 'keys') m.real = Math.floor(rand() * 3);
  if (kind === 'box') { m.fx = UW * (0.32 + rand() * 0.36); m.bx = m.fx > UW / 2 ? UW * 0.2 : UW * 0.8; m.tx = m.bx; m.dur = 3.0; }
  if (kind === 'treats') { m.n = 0; m.need = 8; m.dur = 3.6; }
  if (kind === 'phones') { m.pos = rand() * 0.3; m.dir = 1; m.zone = 0.3 + rand() * 0.45; m.zw = 0.22; m.dur = 4.2; }
  if (kind === 'boots') m.on = [false, false];
  if (kind !== 'box') m.dur *= quick;
  G.state = 'mini'; G.banner = null; Sound.music(false); Sound.play('pop'); input.taps.length = 0;
}
function miniTap(x, y) { const p = uiPt(x, y); miniHit(p[0], p[1]); }
function miniHit(x, y) {
  const m = G.mini, cx = UW / 2; if (!m || m.phase !== 'play' || m.ok !== null) return;
  Sound.play('tap');
  if (m.kind === 'keys') { for (let i = 0; i < 3; i++) if (Math.hypot(x - (cx + (i - 1) * 310), y - 470) < 150) { m.ok = i === m.real; m.why = 'DECOY!'; } }
  else if (m.kind === 'box') m.tx = x;
  else if (m.kind === 'treats') { m.n++; m.shake = 0.18; if (m.n >= m.need) m.ok = true; }
  else if (m.kind === 'phones') { m.ok = Math.abs(m.pos - m.zone) < m.zw / 2 + 0.012; m.why = 'MISSED!'; }
  else if (m.kind === 'boots') { for (let i = 0; i < 2; i++) if (Math.hypot(x - (cx + (i ? 240 : -240)), y - 470) < 170) m.on[i] = true; if (m.on[0] && m.on[1]) m.ok = true; }
}
function updateMini(dt) {
  const m = G.mini; m.t += dt;
  if (m.phase === 'intro') { if (m.t > 0.8) { m.phase = 'play'; m.t = 0; input.taps.length = 0; } return; }
  if (m.phase === 'play') {
    if (m.kind === 'box') { if (input.down) m.tx = uiPt(input.x, 0)[0]; m.bx += clamp(m.tx - m.bx, -2400 * dt, 2400 * dt); m.cat = m.fx + Math.sin(m.t * 3) * 34; if (m.t >= 2.5) { m.ok = Math.abs(m.bx - m.cat) < 125; m.why = 'MISSED!'; } }
    if (m.kind === 'phones') { m.pos += m.dir * 1.2 * dt; if (m.pos > 1) { m.pos = 1; m.dir = -1; } if (m.pos < 0) { m.pos = 0; m.dir = 1; } }
    if (m.kind === 'treats') m.shake = Math.max(0, (m.shake || 0) - dt);
    if (m.ok === null && m.t > m.dur) m.ok = false;
    if (m.ok !== null) { m.phase = 'done'; m.t = 0; Sound.play(m.ok ? 'good' : 'bad'); }
  } else if (m.t > 1.05) endMini();
}
function endMini() {
  const m = G.mini, gk = MINI_GEAR[m.kind]; G.mini = null; G.state = 'run'; input.taps.length = 0; G.buf = 0;
  const r = roomAt(bethX() + 60); G.room = r;
  const lap = lapOf(r.i), pw = POWERS[Math.min(lap, POWERS.length) - 1];
  if (lap > 0 && r.i % 4 === 0) setBanner('LAP ' + (lap + 1) + (lap <= POWERS.length ? ' · NEW CAT POWER' : ''), lap <= POWERS.length ? pw.name : 'EVEN FASTER', lap <= POWERS.length ? pw.jp : 'もっと速く', 3);
  else setBanner(ROOMS[r.type].name, m.ok ? GEAR[gk].name + ' READY' : 'NO GEAR THIS TIME', ROOMS[r.type].jp, 2);
  if (m.ok) { giveGear(gk, gk === 'decoy' ? 999 : 10); G.treats += 3; }      // gear and treats only: the three hearts are for the whole run
  G.inv = Math.max(G.inv, 0.9); G.grace = 0.9; Sound.music(true);
}
function drawMini() {
  const m = G.mini, cx = UW / 2, intro = m.phase === 'intro', done = m.phase === 'done', it = inset.t / UF;
  ctx.fillStyle = 'rgba(31,24,54,0.8)'; ctx.fillRect(0, 0, VW, VH); uiOn();
  const p = intro ? L.ease.back(clamp(m.t / 0.3)) : 1, T = MINI_TEXT[m.kind];
  tag(ctx, 'DOORWAY CHALLENGE', cx, 62 + it, { size: 30, bg: '#ff3d7f', ls: 5, align: 'center', lw: 0 });
  ctx.save(); ctx.translate(cx, 168 + it); ctx.scale(p, p); fit(T[0], 0, 0, UW - 240 - (inset.l + inset.r) / UF, { size: 96, lw: 18, shadow: '#ff3d7f', sdx: 6, sdy: 6, rot: -0.02 }); ctx.restore();
  txt(ctx, T[1], cx, 222 + it, { font: JP, weight: 900, size: 32, fill: '#ffd23f', lw: 8 });
  // timer
  const frac = intro ? 1 : done ? 0 : clamp(1 - m.t / m.dur), tw = 620;
  rr(ctx, cx - tw / 2, 246 + it, tw, 22, 11); ctx.fillStyle = '#3a3052'; ctx.fill(); if (frac > 0.01) { rr(ctx, cx - tw / 2, 246 + it, tw * frac, 22, 11); ctx.fillStyle = frac > 0.35 ? '#ffd23f' : '#ff4d5e'; ctx.fill(); }
  rr(ctx, cx - tw / 2, 246 + it, tw, 22, 11); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
  const t = G.t;
  if (m.kind === 'keys') {
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * 310, y = 470, shown = done && i === m.real;
      ell(ctx, x, y + 12, 124, 124); ctx.fillStyle = OL; ctx.fill(); ell(ctx, x, y, 124, 124); fs(ctx, shown ? '#d6ffe4' : '#fffdf6', 8, shown ? '#22a565' : OL);
      L.keys(ctx, x - 28, y - 16, 2.5, 0.4 + i * 0.3, (done && i !== m.real) ? 'DECOY' : null);
      if (i === m.real && !done && ((t * 1.5 + 0.2) % 1) < 0.5) { const k = Math.sin((((t * 1.5 + 0.2) % 1) / 0.5) * Math.PI); star4(ctx, x + 52, y - 62, 40 * k, '#ffd23f', t, 5); star4(ctx, x + 84, y - 22, 18 * k, '#fff', -t, 4); }
    }
    blit(catSpr('cali', { pose: 'head', eyes: done ? (m.ok ? 'wide' : 'happy') : 'wide', mouth: done && !m.ok ? 'smug' : 'w', s: 1.1 }), cx + 560, 640, { rot: -0.15 });
  } else if (m.kind === 'box') {
    const cat = m.cat === undefined ? m.fx : m.cat, fy = done ? 640 : lerp(470, 630, clamp((intro ? 0 : m.t) / 2.5));
    line(ctx, 80, 700, UW - 80, 700, 8, 'rgba(255,255,255,0.35)');
    if (done && m.ok) blit(floppyBoxSpr(), m.bx, 706, { sx: 1.05 });
    else { ctx.save(); ctx.translate(m.bx, 706); ctx.scale(SS, SS); L.box(ctx, 0, 0, 1.2); ctx.restore(); blit(catSpr('floppy', { pose: 'sit', s: 0.6, eyes: done ? 'open' : 'happy' }), cat, done ? 704 : fy); if (!done) { ctx.save(); ctx.setLineDash([14, 14]); line(ctx, cat, fy + 14, cat, 690, 6, 'rgba(255,255,255,0.5)'); ctx.restore(); } }
    if (!done) { for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(m.bx + d * 190, 630); ctx.lineTo(m.bx + d * 150, 606); ctx.lineTo(m.bx + d * 150, 654); ctx.closePath(); fs(ctx, '#fff', 5); } }
  } else if (m.kind === 'treats') {
    const sh = (m.shake || 0) > 0 ? Math.sin(t * 90) * 0.3 : Math.sin(t * 6) * 0.05, woke = m.n >= m.need;
    blit(catSpr('simba', woke ? { pose: 'sit', eyes: 'plead', mouth: 'open' } : { pose: 'dead', eyes: m.n > m.need * 0.6 ? 'half' : 'x', mouth: 'open' }), cx + 260, 690);
    ctx.save(); ctx.translate(cx - 220, 500); ctx.rotate(sh); L.treatBag(ctx, 0, 0, 2.6, 0); ctx.restore();
    for (let i = 0; i < m.need; i++) { ell(ctx, cx - (m.need - 1) * 26 + i * 52, 300 + it, 17, 17); fs(ctx, i < m.n ? '#ffd23f' : '#3a3052', 5, '#fff'); }
    if ((m.shake || 0) > 0) L.sfx(ctx, 'シャカ', cx - 40, 430, { size: 64, rot: 0.1, shake: 4, t });
  } else if (m.kind === 'phones') {
    const bw = 860, bx = cx - bw / 2, by = 620;
    blit(catSpr('macy', { pose: 'sit', eyes: done && !m.ok ? 'happy' : 'open', mouth: done && !m.ok ? 'big' : 'o', squash: 1 + 0.05 * Math.sin(t * 9) }), cx + 420, 560);
    ctx.save(); ctx.translate(cx - 420, 470); gearIcon(ctx, 'phones', 3.2); ctx.restore();
    rr(ctx, bx, by, bw, 54, 27); ctx.fillStyle = '#3a3052'; ctx.fill();
    rr(ctx, bx + (m.zone - m.zw / 2) * bw, by, m.zw * bw, 54, 14); ctx.fillStyle = '#55d67c'; ctx.fill();
    rr(ctx, bx, by, bw, 54, 27); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
    const mx = bx + m.pos * bw; rr(ctx, mx - 13, by - 20, 26, 94, 12); fs(ctx, '#ffd23f', 6);
  } else if (m.kind === 'boots') {
    for (let i = 0; i < 2; i++) { const x = cx + (i ? 240 : -240), y = 470, on = m.on[i];
      ell(ctx, x, y + 12, 140, 140); ctx.fillStyle = OL; ctx.fill(); ell(ctx, x, y, 140, 140); fs(ctx, on ? '#d6ffe4' : '#fffdf6', 8, on ? '#22a565' : OL);
      ctx.save(); ctx.translate(x, y); ctx.scale(i ? -1 : 1, 1); gearIcon(ctx, 'boots', on ? 3.3 : 2.9 + 0.12 * Math.sin(t * 8 + i)); ctx.restore(); }
    blit(catSpr('saki', { pose: 'head', eyes: 'angry', s: 1.0 }), cx, 640);
  }
  if (done) {
    const k = L.ease.back(clamp(m.t / 0.25));
    burstStar(ctx, cx, 420, 250 * k, m.ok ? '#55d67c' : '#5a5270', 14, 0.1);
    txt(ctx, m.ok ? 'NICE!' : (m.why || 'TOO SLOW!'), cx, 446, { size: 120, lw: 22, scale: k, rot: -0.06 });
    txt(ctx, m.ok ? GEAR[MINI_GEAR[m.kind]].name + ' READY  ·  +3 TREATS' : 'NO GEAR THIS TIME', cx, 520, { size: 34, lw: 9, fill: '#ffd23f', ls: 3, scale: k });
  }
  ctx.restore();
}

// ---------- screens ----------
function coverBurst(kind) { const k = Math.max(VW / 1920, VH / 1080); ctx.save(); ctx.translate(VW / 2 - 960 * k, VH / 2 - 540 * k); ctx.scale(k, k); S.burstBG(ctx, G.t, kind); ctx.restore(); }
function small(s, x, y, o) { txt(ctx, s, x, y, Object.assign({ font: 'Poppins', weight: 500, size: 24, lw: 0, fill: OL }, o || {})); }
function drawTitle() {
  coverBurst('title'); uiOn();
  const il = inset.l / UF, ir = inset.r / UF, ib = inset.b / UF, it = inset.t / UF, uw = UW - il - ir;
  const lx = il + uw * 0.28 + 20, rx = UW - ir - uw * 0.24;
  tag(ctx, "A  BETHANY'S  CAT  ARMY  GAME", lx, 70 + it, { size: 28, bg: OL, fg: '#ffd23f', ls: 4, align: 'center', lw: 0 });
  txt(ctx, 'DASH FOR', lx, 216, { size: 136, lw: 24, shadow: '#ff3d7f', sdx: 8, sdy: 8, rot: -0.04 });
  txt(ctx, 'THE DOOR!', lx + 6, 370, { size: 176, lw: 30, shadow: '#ff3d7f', sdx: 10, sdy: 10, rot: -0.04 });
  ctx.save(); ctx.translate(lx, 430); ctx.rotate(-0.04); tag(ctx, '玄関までダッシュ!', 0, 0, { size: 40, font: JP, weight: 900, bg: '#ff3d7f', align: 'center', pad: 30, slant: 14, ls: 3 }); ctx.restore();
  btn.play = uiBox(button('PLAY  ' + dayName(SAVE.day) + ' · DAY ' + SAVE.day, lx, 540, 600, 104, '#ffd23f', OL, false));
  btn.endless = uiBox(button('ENDLESS RUN', lx - 155, 652, 290, 72, '#fff'));
  btn.sound = uiBox(button(Sound.on ? 'SOUND ON' : 'SOUND OFF', lx + 155, 652, 290, 72, Sound.on ? '#fff' : '#cfc8e6'));
  if (rotated) tag(ctx, 'TURN YOUR PHONE SIDEWAYS', lx, 738 - Math.max(0, ib - 24), { size: 22, bg: OL, fg: '#fff', ls: 2, align: 'center', lw: 0 });
  else if (isIOS && !standalone) small('For full screen: Share, then Add to Home Screen', lx, 746 - Math.max(0, ib - 20), { size: 22 });
  // right side: the score and the cast
  L.scoreboard(ctx, rx, 170 + it, 0.92, SAVE.cats, SAVE.beth);
  txt(ctx, 'BEST RUN ' + SAVE.best + ' m   ·   TREATS ' + SAVE.treats, rx, 316 + it, { size: 28, lw: 8, ls: 2 });
  const msg = CFG.scoreUrl ? (Scores.online ? 'Scores are saved online' : Scores.busy ? 'Connecting to the scoreboard...' : 'Offline: scores are kept on this device for now') : 'Scores are kept on this device';
  small(msg, rx, 352 + it, { size: 21 });
  const fy = 742 - Math.max(0, ib - 30);
  blit(catSpr('floppy', { pose: 'sit', eyes: 'happy', s: 0.82 }), rx + 214, fy - Math.abs(Math.sin(G.t * 2.2)) * 5);
  blit(bethSpr({ shades: true, mouth: 'grin', boots: true, phones: 'neck', lanyard: true, armR: 2.5, bagHand: 'L' }), rx - 250, fy - 12 - Math.abs(Math.sin(G.t * 3)) * 10, { sx: 0.92 });
  ['simba', 'saki', 'macy', 'cali'].forEach((w, i) => blit(catSpr(w, { pose: 'stand', helmet: true, eyes: 'angry', s: w === 'cali' ? 0.95 : 0.74, armL: 0.2, armR: 0.2 }), rx - 120 + i * 84, fy - 6 - Math.abs(Math.sin(G.t * 5 + i * 1.3)) * 9));
  ctx.restore();
}
function drawResult() {
  const won = G.result === 'won', day = G.mode === 'day', k = L.ease.back(clamp(G.endT / 0.3)), cx = UW / 2, it = inset.t / UF;
  if (won) coverBurst('teal'); else { ctx.fillStyle = 'rgba(25,18,55,0.62)'; ctx.fillRect(0, 0, VW, VH); }
  uiOn();
  if (won) {
    tag(ctx, dayName(G.dayPlayed) + ' · DAY ' + G.dayPlayed, cx, 52 + it, { size: 30, bg: OL, fg: '#ffd23f', ls: 5, align: 'center', lw: 0 });
    txt(ctx, 'DAY WON!', cx, 236, { size: 150, lw: 27, shadow: '#1f9d77', sdx: 9, sdy: 9, rot: -0.03, scale: k });
    L.scoreboard(ctx, cx, 400, 0.92, SAVE.cats, SAVE.beth, { popB: 1 + 0.25 * clamp(1 - (G.endT - 0.5) / 0.5) * (G.endT > 0.5 ? 1 : 0) });
    tag(ctx, 'BETHANY +1', cx + 250, 300, { size: 34, bg: '#ffd23f', fg: OL, ls: 3, align: 'center', scale: L.ease.back(clamp((G.endT - 0.5) / 0.25)) });
    blit(bethSpr({ shades: true, mouth: 'grin', boots: true, phones: 'neck', lanyard: true, armL: 2.5, armR: 2.5 }), cx - 520, 720 - Math.abs(Math.sin(G.t * 5)) * 22, { sx: 0.95 });
    blit(catSpr('simba', { pose: 'flat', eyes: 'x', mouth: 'frown', s: 0.66 }), cx + 520, 492); blit(catSpr('saki', { pose: 'flat', eyes: 'dizzy', mouth: 'frown', s: 0.6 }), cx + 552, 436);
  } else {
    rr(ctx, cx - 430, 44 + it * 0.5, 860, 470, 36); fs(ctx, '#1f1836', 8, '#fff');
    txt(ctx, 'CAUGHT!', cx, 176 + it * 0.5, { size: 140, lw: 24, shadow: '#ff3d7f', sdx: 8, sdy: 8, rot: -0.03, scale: k });
    txt(ctx, '"Working from home today."', cx, 240 + it * 0.5, { font: 'Poppins', weight: 700, italic: true, size: 36, fill: '#ffd23f', lw: 0 });
    if (day) { L.scoreboard(ctx, cx, 380 + it * 0.5, 0.8, SAVE.cats, SAVE.beth, { popC: 1 + 0.25 * clamp(1 - (G.endT - 0.5) / 0.5) * (G.endT > 0.5 ? 1 : 0) }); }
    else { txt(ctx, Math.floor(G.dist) + ' m', cx, 392 + it * 0.5, { size: 120, lw: 0 }); txt(ctx, G.newBest ? 'NEW BEST!' : 'BEST ' + SAVE.best + ' m', cx, 448 + it * 0.5, { size: 34, lw: 0, fill: G.newBest ? '#55d67c' : '#8f86b5', ls: 4 }); }
  }
  if (won || day) txt(ctx, Math.floor(G.dist) + ' m   ·   ' + G.treats + ' TREATS' + (G.newBest ? '   ·   NEW BEST!' : ''), cx, 566, { size: 34, lw: 9, ls: 3 });
  else txt(ctx, 'LAP ' + (lapOf(G.room ? G.room.i : 0) + 1) + '   ·   ' + G.treats + ' TREATS', cx, 566, { size: 34, lw: 9, ls: 3 });
  const ready = G.endT > 0.7;
  btn.next = uiBox(button(day ? 'NEXT DAY' : 'RUN AGAIN', cx - 190, 660, 400, 96, ready ? '#ffd23f' : '#cdbb6a'));
  btn.alt = uiBox(button(day ? 'ENDLESS RUN' : 'HOME', cx + 230, 660, 320, 80, '#fff'));
  btn.home = day ? uiBox(button('HOME', cx + 500, 660, 160, 64, '#fff')) : null;
  ctx.restore();
}
function drawPause() {
  const cx = UW / 2; ctx.fillStyle = 'rgba(31,24,54,0.8)'; ctx.fillRect(0, 0, VW, VH); uiOn();
  txt(ctx, 'PAUSED', cx, 210, { size: 130, lw: 24, shadow: '#ff3d7f', sdx: 8, sdy: 8 });
  btn.resume = uiBox(button('RESUME', cx, 360, 460, 100));
  btn.psound = uiBox(button(Sound.on ? 'SOUND ON' : 'SOUND OFF', cx, 486, 360, 76, '#fff'));
  btn.quit = uiBox(button('QUIT TO TITLE', cx, 590, 360, 76, '#fff'));
  ctx.restore();
}


// ===== g_main =====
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

})();
