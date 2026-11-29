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
