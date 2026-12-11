// The town in 3D: real buildings on the street grid of map.js, built from the same blocks as her flat and the old street.
// map.js keeps the rules (where the streets are, where each door is, how the car finds its way). This file only builds what you see.
import { THREE, ctex, mat } from './engine.js';
import { car } from './sets3.js';
import * as M from './map.js';
export const K = 1.3, wx = x => (x - M.SIZE[0] / 2) * K, wz = y => (y - M.SIZE[1] / 2) * K, mapX = X => X / K + M.SIZE[0] / 2, mapY = Z => Z / K + M.SIZE[1] / 2;
const PI = Math.PI, DK = '#2b2342', WOOD = '#9a6a43', PAVE = '#e3ddd0', GRASS = '#a7d49a', RWV = 2.2;   // RWV: half the width of a street as drawn
const WORKSIGN = { nurse: 'ST ANNE\'S WARD', baker: 'MARCO\'S BAKERY', sports: 'CITY GROUND', tech: 'LANTERN LABS' };
const STYLE = {
  home: { wall: '#f6e7d3', trim: '#5aa6a0', house: 1 }, tanmay: { wall: '#d9c7a3', trim: '#77703d', house: 1 },
  grocery: { wall: '#e2efc8', trim: '#4f9a5b', sign: 'BANERJEE\'S' }, cafe: { wall: '#f4c9b8', trim: '#8a5a44', sign: 'CAFÉ NOOR' }, clothes: { wall: '#e4dcf3', trim: '#7b5ea7', sign: 'IMANI & CO' },
  rest: { wall: '#f6d2a2', trim: '#d2552f', sign: 'CASA LUPITA' }, vet: { wall: '#dff0ee', trim: '#3f8fb5', sign: 'VET' }, work: { wall: '#e9edf2', trim: '#566d9d', h: 6 },
  bakery: { wall: '#f7e3c0', trim: '#c98a44', sign: 'OKAFOR\'S BAKERY' }, library: { wall: '#ece4f5', trim: '#7d62a8', sign: 'LIBRARY', h: 5 }, icecream: { wall: '#ffe1e8', trim: '#e0708a', sign: 'GIO\'S ICES' },
  cinema: { wall: '#4a4266', trim: '#d9a53a', sign: 'THE REX', h: 5.4 }, arcade: { wall: '#34446e', trim: '#3f8fb5', sign: 'ARCADE' }, petshop: { wall: '#dff0e6', trim: '#3f9a6b', sign: 'HALIMA\'S PETS' },
  gym: { wall: '#dfe3e5', trim: '#5c6b6e', sign: 'THE GYM' }, hospital: { wall: '#f4f7f8', trim: '#c9566a', sign: 'HOSPITAL', h: 6.4 }, police: { wall: '#dfe5ee', trim: '#2f4a7a', sign: 'POLICE' },
  hall: { wall: '#efe6d2', trim: '#8f7040', sign: 'TOWN HALL', h: 5.2 } };
const hitBox = (g, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, y, z); g.add(m); return m; };
// a pitched roof: W along the street, D deep, h high at the ridge
function gable(W, D, h) { const a = [-W / 2, 0, D / 2], b = [W / 2, 0, D / 2], c = [W / 2, 0, -D / 2], d = [-W / 2, 0, -D / 2], e = [-W / 2, h, 0], f = [W / 2, h, 0], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, f, a, f, e, c, d, e, c, e, f, d, a, e, b, c, f].flat(), 3)); g.computeVertexNormals(); return g; }
const tree = (q, x, z, s = 1) => { q.cyl(0.12 * s, 0.15 * s, 1.2 * s, '#8f6442', x, 0.6 * s, z, {}, 8); q.ball(0.8 * s, '#58b583', x, 1.75 * s, z); q.ball(0.55 * s, '#6cc795', x + 0.35 * s, 2.25 * s, z + 0.1); };
// a board that leans back, so it can be read from above
const board = (q, text, w, x, y, z, col, size = 132, tilt = -0.5) => { const g = q.grp(x, y, z); g.g.rotation.x = tilt; g.box(w + 0.22, 1.32, 0.08, col, 0, 0, -0.05, 0.03); g.text(text, w, 1.1, 0, 0, 0, { bg: '#fffaf0', fg: DK, size }); return g.g; };
const post = (q, text, w, x, z, bg) => { for (const s of [-1, 1]) q.cyl(0.05, 0.05, 1.5, DK, x + s * (w / 2 - 0.2), 0.75, z - 0.2, {}, 6); return board(q, text, w, x, 1.75, z, bg); };

// an ordinary building: a house or a shop. Local space: the origin is the middle of the front of the lot, and -z goes back into it.
function shop(q, id, W, Dl, out, career, his) { const st = STYLE[id], H = st.h || 4.2, D = 4.6, bw = W - 0.5, dx = -bw * 0.27, wc = bw * 0.2, ww = Math.min(3.3, bw * 0.42);
  const sign = id === 'work' ? WORKSIGN[career] || 'WORK' : id === 'home' ? (his ? 'BETHANY\'S FLAT' : 'HOME') : id === 'tanmay' ? (his ? 'HOME' : 'TANMAY\'S PLACE') : st.sign;
  q.box(bw, H, D, st.wall, 0, H / 2, -D / 2, 0.05);
  if (st.house) q.add(new THREE.Mesh(gable(bw + 0.5, D + 0.5, 1.7), mat(st.trim)), 0, H, -D / 2); else q.box(bw + 0.2, 0.3, D + 0.2, st.trim, 0, H + 0.1, -D / 2, 0.06);
  q.box(1.25, 2.2, 0.1, '#ffffff', dx, 1.1, 0.03, 0.03); q.box(1.05, 2.05, 0.1, st.trim, dx, 1.03, 0.06, 0.03); q.ball(0.045, '#f2d08a', dx + 0.38, 1.05, 0.13, { metalness: 0.4, roughness: 0.4 }); q.box(1.5, 0.1, 0.5, '#cfc8b8', dx, 0.05, 0.3, 0.02);
  q.box(ww, 1.7, 0.1, '#ffffff', wc, 1.75, 0.03, 0.03); out.lamps.push(q.plane(ww - 0.2, 1.5, '#cfeeff', wc, 1.75, 0.09, { basic: true }));
  if (st.house) { q.box(0.05, 1.5, 0.05, '#ffffff', wc, 1.75, 0.1, 0.01); q.box(ww + 0.2, 0.3, 0.5, st.trim, wc, 0.72, 0.26, 0.05); for (let i = 0; i < 5; i++) q.ball(0.16, i % 2 ? '#ff8fb0' : '#ffd23f', wc - ww / 2 + 0.25 + i * (ww - 0.5) / 4, 0.95, 0.3); board(q, sign, Math.min(bw - 1.2, 5.4), 0, H + 0.95, -D / 2 + 1.38, DK, 132, -0.983); }
  else { const aw = q.box(ww + 0.4, 0.08, 1.1, st.trim, wc, 2.85, 0.5, 0.03); aw.rotation.x = 0.35; for (let i = 0; i < 3; i++) { const s2 = q.box((ww + 0.4) / 7, 0.085, 1.1, '#ffffff', wc - (ww + 0.4) / 2 + (ww + 0.4) / 7 * (1.5 + i * 2), 2.852, 0.5, 0.02); s2.rotation.x = 0.35; }
    board(q, sign, Math.min(bw - 0.6, 6.4), 0, H + 0.86, -0.25, DK); }
  if (H >= 5) for (let k = 0; k * 1.5 < bw - 1.6; k++) out.lamps.push(q.plane(0.9, 0.9, '#cfeeff', -bw / 2 + 1.1 + k * 1.5, H - 1.15, 0.06, { basic: true }));
  const sh = q.text('SHUT', 0.95, 0.4, dx, 1.45, 0.125, { bg: '#c9483a', fg: '#ffffff', size: 150 }); sh.visible = false; out.shut[id] = sh;
  // the yard behind
  const yd = Dl - D - 0.9; q.plane(bw, yd, GRASS, 0, 0.03, -D - 0.2 - yd / 2, { floor: true });
  extras(q, id, bw, H, D, yd, out); }
// what makes each one easy to tell apart from the car
function extras(q, id, bw, H, D, yd, out) { const st = STYLE[id], roofY = H + 0.25, by = -D - 0.2 - yd / 2;
  if (id === 'home') { for (let i = 0; i < 3; i++) { q.box(1.3, 0.3, 0.8, '#6f5238', -bw * 0.3 + i * 1.7, 0.15, by, 0.05); q.ball(0.2, ['#58b583', '#e85d4a', '#ffd23f'][i], -bw * 0.3 + i * 1.7, 0.42, by); } }
  if (id === 'tanmay') { for (const s of [-1, 1]) { q.box(0.9, 0.6, 0.9, '#6f5238', bw * 0.2 + s * 0.7, 0.3, 0.9, 0.08); q.add(new THREE.Mesh(gable(1.0, 1.0, 0.4), mat('#77703d')), bw * 0.2 + s * 0.7, 0.6, 0.9); } q.ball(0.14, '#e23b4a', bw * 0.2, 0.14, 1.5);
    for (const s of [-1, 1]) q.box(0.08, 0.7, yd, '#f4ecd9', s * (bw / 2 - 0.05), 0.35, by, 0.02); q.box(bw, 0.7, 0.08, '#f4ecd9', 0, 0.35, by - yd / 2 + 0.05, 0.02);   // the fence round the dogs' yard
    const rp = q.box(1.6, 0.08, 0.7, '#e9a23b', -bw * 0.2, 0.38, by, 0.02); rp.rotation.z = 0.32; q.torus(0.42, 0.05, '#3f8fb5', bw * 0.22, 0.6, by, {}); q.cyl(0.04, 0.04, 0.3, DK, bw * 0.22, 0.15, by, {}, 6); }
  if (id === 'grocery') { q.box(1.5, 0.3, 0.6, WOOD, wcOf(bw), 0.15, 0.75, 0.03); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) q.box(0.34, 0.3, 0.26, ['#e8443a', '#f2b84b', '#58b583'][(i + j) % 3], wcOf(bw) - 0.4 + i * 0.4, 0.45, 0.62 + j * 0.28, 0.05); }
  if (id === 'cafe') for (const s of [-0.8, 0.9]) { q.cyl(0.3, 0.3, 0.04, '#ffffff', wcOf(bw) + s, 0.74, 1.0); q.cyl(0.03, 0.03, 0.74, DK, wcOf(bw) + s, 0.37, 1.0, {}, 8); q.box(0.34, 0.05, 0.34, '#8a5a44', wcOf(bw) + s + 0.55, 0.45, 1.0, 0.02); }
  if (id === 'rest') for (let i = 0; i < 7; i++) q.box(0.34, 0.26, 0.02, ['#ff5d8f', '#ffd23f', '#3fb5a3', '#7b5ea7', '#ff8a3d'][i % 5], -1.5 + i * 0.5, 3.6 - Math.sin(i / 6 * PI) * 0.16, 0.1, 0.01);
  if (id === 'vet' || id === 'hospital') { const y = id === 'vet' ? 3.5 : H - 1.3, x = id === 'vet' ? -bw * 0.27 : 0, c = id === 'vet' ? '#3f8fb5' : '#e23b4a', k = id === 'vet' ? 1 : 1.9; q.box(0.5 * k, 0.16 * k, 0.05, c, x, y, 0.08, 0.02); q.box(0.16 * k, 0.5 * k, 0.05, c, x, y, 0.08, 0.02); }
  if (id === 'hospital') { q.plane(1.5, 1.5, '#ffffff', 0, roofY + 0.02, -D / 2, { circle: true, floor: true }); q.box(1.6, 0.04, 0.45, '#e23b4a', 0, roofY + 0.04, -D / 2, 0.01); q.box(0.45, 0.04, 1.6, '#e23b4a', 0, roofY + 0.04, -D / 2, 0.01); }
  if (id === 'clothes') { const m = q.grp(wcOf(bw) + 1.9, 0, 0.6); m.cyl(0.03, 0.03, 1.2, DK, 0, 0.6, 0, {}, 8); m.box(0.5, 0.7, 0.2, '#e9a23b', 0, 1.35, 0, 0.1); m.ball(0.12, '#f1e4d1', 0, 1.85, 0); }
  if (id === 'bakery') { q.box(0.7, 1.3, 0.7, '#b98556', bw * 0.3, roofY + 0.6, -D * 0.6, 0.05); q.box(1.4, 0.3, 0.6, WOOD, wcOf(bw), 0.15, 0.75, 0.03); for (let i = 0; i < 4; i++) { const l = q.ball(0.2, '#d9a05a', wcOf(bw) - 0.5 + i * 0.33, 0.42, 0.75); l.scale.set(1, 0.7, 1.4); } }
  if (id === 'library' || id === 'hall') { const n = id === 'hall' ? 6 : 2, span = id === 'hall' ? bw * 0.5 : 2.2, cx = id === 'hall' ? 0 : -bw * 0.27; q.box(span + 1.4, 0.2, 1.5, '#cfc8b8', cx, 0.1, 0.7, 0.03); for (let i = 0; i < n; i++) q.cyl(0.2, 0.24, 3.3, '#ffffff', cx - span / 2 + i * span / (n - 1), 1.75, 1.1, {}, 12);
    q.box(span + 1.2, 0.3, 1.5, '#ffffff', cx, 3.55, 0.6, 0.04); q.add(new THREE.Mesh(gable(span + 1.2, 1.5, id === 'hall' ? 1.3 : 0.9), mat(st.trim)), cx, 3.7, 0.6); }
  if (id === 'hall') { const ck = q.cyl(0.7, 0.7, 0.12, '#ffffff', 0, H + 1.5, -D / 2, {}, 24); ck.rotation.x = PI / 2; q.box(1.9, 1.9, 0.5, st.trim, 0, H + 1.5, -D / 2 - 0.3, 0.06); q.box(0.07, 0.5, 0.03, DK, 0, H + 1.7, -D / 2 + 0.08, 0.01); q.box(0.4, 0.07, 0.03, DK, 0.18, H + 1.5, -D / 2 + 0.08, 0.01);
    q.cyl(0.04, 0.04, 2.6, '#d9dde3', bw * 0.4, roofY + 1.3, -D / 2, {}, 6); q.box(0.9, 0.55, 0.03, '#e85d4a', bw * 0.4 + 0.47, roofY + 2.25, -D / 2, 0.01); }
  if (id === 'icecream') { const c = q.cone(0.55, 1.5, '#e9a23b', bw * 0.25, roofY + 0.75, -D / 2, {}, 14); c.rotation.x = PI; q.ball(0.6, '#ff9fb0', bw * 0.25, roofY + 1.75, -D / 2); q.ball(0.45, '#f1e4d1', bw * 0.25, roofY + 2.4, -D / 2); }
  if (id === 'cinema') { q.box(bw * 0.7, 0.7, 1.3, st.trim, 0, 3.1, 0.6, 0.06); for (let i = 0; i < 7; i++) { const b = q.ball(0.11, '#fff3c4', -bw * 0.3 + i * bw * 0.1, 2.7, 1.2, { emissive: '#ffe9a0', emissiveIntensity: 0.6 }); b.castShadow = false; out.lamps.push(b); } }
  if (id === 'arcade') { q.box(1.3, 0.4, 1.3, '#e85d4a', bw * 0.22, roofY + 0.2, -D / 2, 0.08); const s = q.cyl(0.07, 0.07, 1.2, '#d9dde3', bw * 0.22, roofY + 1.0, -D / 2, {}, 8); s.rotation.z = 0.25; q.ball(0.3, '#ffd23f', bw * 0.22 - 0.16, roofY + 1.65, -D / 2); }
  if (id === 'petshop') { const b = q.cyl(0.16, 0.16, 1.5, '#ffffff', bw * 0.2, roofY + 0.5, -D / 2, {}, 10); b.rotation.z = PI / 2; for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.ball(0.27, '#ffffff', bw * 0.2 + sx * 0.78, roofY + 0.5, -D / 2 + sz * 0.2); }
  if (id === 'gym') { const b = q.cyl(0.09, 0.09, 1.9, '#5c6b6e', bw * 0.2, roofY + 0.55, -D / 2, {}, 10); b.rotation.z = PI / 2; for (const sx of [-1, 1]) { const w = q.cyl(0.5, 0.5, 0.3, '#2b2342', bw * 0.2 + sx * 0.85, roofY + 0.55, -D / 2, {}, 16); w.rotation.z = PI / 2; } }
  if (id === 'police') { q.cyl(0.04, 0.04, 0.5, DK, -bw * 0.27, 2.55, 0.14, {}, 6); const l = q.ball(0.2, '#3f6fd1', -bw * 0.27, 2.9, 0.14, { emissive: '#3f6fd1', emissiveIntensity: 0.6 }); l.castShadow = false; out.lamps.push(l); for (let i = 0; i < 6; i++) q.box(bw / 12, 0.3, 0.04, i % 2 ? '#ffffff' : '#2f4a7a', -bw / 2 + bw / 24 + (i * 2 + 0.5) * bw / 12, 3.5, 0.04, 0.01); }
  if (id === 'work') { for (let r = 0; r < 2; r++) for (let k = 0; k * 1.5 < bw - 1.6; k++) if (r) out.lamps.push(q.plane(0.9, 0.9, '#cfeeff', -bw / 2 + 1.1 + k * 1.5, H - 2.6, 0.06, { basic: true })); }
  if (yd > 2 && !['tanmay', 'home'].includes(id)) tree(q, (id.length % 2 ? 1 : -1) * bw * 0.3, by - 0.3, 0.85); }
const wcOf = bw => bw * 0.2;

function park(q, W, Dl, out) { const zc = -Dl / 2 + 0.35, lake = q.plane(1, 1, '#7fb7c9', -W * 0.17, 0.03, zc, { circle: true, floor: true, m: { roughness: 0.25 } }); lake.scale.set(W * 0.24, Dl * 0.3, 1);
  q.plane(W * 0.24, Dl * 0.62, '#b6dd9a', W * 0.3, 0.03, zc, { floor: true }); for (const s of [-1, 1]) q.box(0.08, 0.9, 0.08, '#ffffff', W * 0.3 + s * 0.9, 0.45, zc - Dl * 0.29, 0.02); q.box(1.9, 0.08, 0.08, '#ffffff', W * 0.3, 0.9, zc - Dl * 0.29, 0.02);
  for (const [fx, fz, s] of [[-0.46, -0.86, 1.1], [-0.03, -0.86, 0.95], [0.46, -0.84, 1.05], [-0.46, -0.1, 0.9], [0.05, -0.12, 1.0], [0.46, -0.14, 0.9]]) tree(q, fx * W, fz * Dl + 0.35, s);
  for (const [bx, bz] of [[-W * 0.17, zc + Dl * 0.36], [W * 0.06, zc - 0.4], [-W * 0.36, zc + 0.6]]) { q.box(1.3, 0.08, 0.42, WOOD, bx, 0.42, bz, 0.02); q.box(1.3, 0.4, 0.07, WOOD, bx, 0.68, bz - 0.2, 0.02); for (const s of [-1, 1]) q.box(0.08, 0.4, 0.4, '#6f4a2c', bx + s * 0.55, 0.2, bz, 0.02); }
  for (let i = 0; i < 3; i++) { const dx = -W * 0.17 - 1.2 + i * 1.1, dz = zc - 0.4 + (i % 2) * 0.8; q.ball(0.2, i ? '#8a6a4a' : '#ffffff', dx, 0.16, dz).scale.set(1.3, 0.8, 1); q.ball(0.11, i ? '#8a6a4a' : '#ffffff', dx + 0.24, 0.34, dz); }
  post(q, 'THE PARK', 3.4, -W * 0.3, 0.1, '#4f9a5b'); }
function hill(q, W, Dl, out) { const zc = -Dl / 2 + 0.35, m1 = q.ball(1, '#86bd84', 0, 0, zc), m2 = q.ball(1, '#9ccc8e', W * 0.04, 1.2, zc - 0.3); m1.scale.set(W * 0.46, 2.5, Dl * 0.44); m2.scale.set(W * 0.25, 2.3, Dl * 0.27);
  q.box(1.3, 0.08, 0.42, WOOD, W * 0.04, 3.72, zc - 0.3, 0.02); q.box(1.3, 0.4, 0.07, WOOD, W * 0.04, 3.98, zc - 0.5, 0.02); for (const s of [-1, 1]) q.box(0.08, 0.3, 0.4, '#6f4a2c', W * 0.04 + s * 0.55, 3.55, zc - 0.3, 0.02);
  const v = q.grp(W * 0.3, 0, -0.8); v.box(2.5, 1.25, 1.3, '#f1e4d1', 0, 0.95, 0, 0.12); v.box(2.52, 0.22, 1.32, '#e85d4a', 0, 0.75, 0, 0.02); v.box(1.1, 0.5, 0.06, '#3b3550', -0.4, 1.2, 0.66, 0.02); const aw = v.box(1.4, 0.06, 0.7, '#e85d4a', -0.4, 1.62, 0.95, 0.02); aw.rotation.x = 0.3; for (const sx of [-0.8, 0.8]) for (const sz of [-0.62, 0.62]) { const wl = v.cyl(0.26, 0.26, 0.14, DK, sx, 0.26, sz, {}, 14); wl.rotation.x = PI / 2; }
  for (const [fx, fz, s] of [[-0.45, -0.88, 0.9], [0.45, -0.9, 0.95], [-0.46, -0.12, 0.8]]) tree(q, fx * W, fz * Dl + 0.35, s);
  post(q, 'LOOKOUT HILL', 4.4, -W * 0.22, 0.1, '#4f9a5b'); }
function market(q, W, Dl, out) { for (let k = 0; k < 3; k++) { const x = (k - 1) * (W * 0.31), z = -2.0 - (k % 2) * 1.5, col = ['#e85d4a', '#58b583', '#e9a23b'][k];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.cyl(0.04, 0.04, 2.1, WOOD, x + sx * 0.95, 1.05, z + sz * 0.6, {}, 6);
    for (let i = 0; i < 4; i++) { const c = q.box(0.52, 0.07, 1.6, i % 2 ? '#ffffff' : col, x - 0.78 + i * 0.52, 2.15, z, 0.02); c.rotation.x = 0.2; }
    q.box(1.9, 0.7, 0.9, '#b98556', x, 0.35, z, 0.04); for (let i = 0; i < 6; i++) q.ball(0.17, [col, '#ffd23f', '#8fc19a'][i % 3], x - 0.6 + (i % 3) * 0.6, 0.84, z - 0.2 + Math.floor(i / 3) * 0.4); }
  post(q, 'MARKET', 3.0, 0, 0.1, '#e85d4a'); }

export function buildCity(B, career, his) { const out = { hits: {}, lamps: [], shut: {} }, X0 = M.RX[0], XN = M.RX[M.RX.length - 1], Y0 = M.RY[0], YN = M.RY[M.RY.length - 1];
  B.plane(460, 340, GRASS, 0, -0.03, 0, { floor: true });
  const roadT = rep => { const t = ctex(256, 128, (g, w, h) => { g.fillStyle = '#7d8290'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6f1e0'; g.fillRect(40, h / 2 - 5, 120, 10); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(rep, 1); return t; };
  const Lh = (XN - X0) * K + RWV * 2, Lv = (YN - Y0) * K + RWV * 2, cxm = wx((X0 + XN) / 2), czm = wz((Y0 + YN) / 2), th = roadT(Math.round(Lh / 5)), tv = roadT(Math.round(Lv / 5));
  for (const y of M.RY) B.plane(Lh, RWV * 2, th, cxm, 0.01, wz(y), { floor: true, m: { roughness: 0.95 } });
  for (const x of M.RX) { const p = B.plane(Lv, RWV * 2, tv, wx(x), 0.016, czm, { floor: true, m: { roughness: 0.95 } }); p.rotation.z = PI / 2; }
  for (const x of M.RX) for (const y of M.RY) B.plane(RWV * 2, RWV * 2, '#7d8290', wx(x), 0.022, wz(y), { floor: true, m: { roughness: 0.95 } });
  // the blocks: a slab of pavement each, grass for the park and the hill, and a lamp at the two corners nearest the street in front
  for (let i = 0; i < M.RX.length - 1; i++) for (let j = 0; j < M.RY.length - 1; j++) { const x0 = wx(M.RX[i]) + RWV + 0.25, x1 = wx(M.RX[i + 1]) - RWV - 0.25, z0 = wz(M.RY[j]) + RWV + 0.25, z1 = wz(M.RY[j + 1]) - RWV - 0.25, green = j === 1 && (i === 1 || i === 3);
    B.box(x1 - x0, 0.14, z1 - z0, green ? '#9fd0a6' : PAVE, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, 0.05);
    for (const x of [x0 + 0.45, x1 - 0.45]) { B.cyl(0.05, 0.07, 3.0, '#4a4458', x, 1.6, z1 - 0.45, {}, 8).castShadow = false; const bl = B.ball(0.17, '#fff3c4', x, 3.15, z1 - 0.45, { emissive: '#ffe9a0', emissiveIntensity: 0.4 }); bl.castShadow = false; out.lamps.push(bl); } }
  for (const s of M.SITES) { const [rx, ry, rw, rh] = s.r, W = rw * K, Dl = rh * K, cx = wx(rx + rw / 2); const flat = s.id === 'park' || s.id === 'market', zf = wz(ry + rh) - 0.35, st = STYLE[s.id], hh = flat ? 1.4 : s.id === 'hill' ? 3 : (st.h || 4.2) + 1.6; out.hits[s.id] = flat || s.id === 'hill' ? hitBox(B.g, W - 1, hh, Dl - 1, cx, hh / 2, wz(ry + rh / 2)) : hitBox(B.g, W - 0.3, hh, 5.6, cx, hh / 2, zf - 2.1); const q = B.grp(cx, 0.12, zf);
    if (s.id === 'park') park(q, W, Dl, out); else if (s.id === 'hill') hill(q, W, Dl, out); else if (s.id === 'market') market(q, W, Dl, out); else shop(q, s.id, W, Dl, out, career, his); }
  // a ring on the road at the door you are next to
  out.ring = B.torus(1.5, 0.09, '#ffd23f', 0, 0.06, 0, { emissive: '#ffd23f', emissiveIntensity: 0.6 }); out.ring.rotation.x = PI / 2; out.ring.castShadow = false; out.ring.visible = false;
  // the two cars. They carry a soft dark patch instead of a real shadow, so the town's shadows only have to be worked out once.
  const mk = (col, roof) => { const c = car(B, col, roof ? { seat: '#2b2342' } : {}); if (roof) for (const [w, h, d, cl, y] of [[1.5, 0.05, 1.0, '#1c2426', 1.56], [1.0, 0.24, 0.7, '#2b2342', 1.72]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(cl, { roughness: 0.6 })); m.position.set(-0.3, y, 0); c.add(m); }
    c.traverse(o => { if (o.isMesh) o.castShadow = false; }); const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.3), new THREE.MeshBasicMaterial({ color: '#1c2426', transparent: true, opacity: 0.22, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.035; c.add(sh); return c; };
  out.car = mk(his ? '#3d5a4c' : '#f2b84b', his); out.other = mk(his ? '#f2b84b' : '#3d5a4c', !his); out.other.visible = false;
  return out; }
