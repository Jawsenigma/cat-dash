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
