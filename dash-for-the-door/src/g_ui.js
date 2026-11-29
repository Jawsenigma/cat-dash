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
