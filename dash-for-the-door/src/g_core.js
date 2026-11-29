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
