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
