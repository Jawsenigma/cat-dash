// The town: one main street with eight buildings, and a small room behind each door. Built from the same blocks as her flat.
import { THREE, ctex, mat } from './engine.js';
import { car } from './sets3.js';
const PI = Math.PI, BZ = -2.6, DK = '#2b2342', WOOD = '#9a6a43';
// where each building stands along the street, left to right
export const SHOPS = [
  { id: 'tanmay', name: 'Tanmay\'s place', x: -31.5, wall: '#d9c7a3', trim: '#77703d', sign: 'No. 12' },
  { id: 'vet', name: 'Vet', x: -22.5, wall: '#dff0ee', trim: '#3f8fb5', sign: 'VET' },
  { id: 'rest', name: 'Casa Lupita', x: -13.5, wall: '#f6d2a2', trim: '#d2552f', sign: 'CASA LUPITA' },
  { id: 'home', name: 'Home', x: -4.5, wall: '#f6e7d3', trim: '#5aa6a0', sign: 'No. 4' },
  { id: 'grocery', name: 'Grocery', x: 4.5, wall: '#e2efc8', trim: '#4f9a5b', sign: 'BANERJEE\'S' },
  { id: 'cafe', name: 'Café', x: 13.5, wall: '#f4c9b8', trim: '#8a5a44', sign: 'CAFÉ NOOR' },
  { id: 'clothes', name: 'Clothes shop', x: 22.5, wall: '#e4dcf3', trim: '#7b5ea7', sign: 'IMANI & CO' },
  { id: 'work', name: 'Work', x: 31.5, wall: '#e9edf2', trim: '#566d9d', sign: 'WORK' } ];
const WORKSIGN = { nurse: 'ST ANNE\'S WARD', baker: 'MARCO\'S BAKERY', sports: 'CITY GROUND', tech: 'LANTERN LABS' };
const hitBox = (g, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, y, z); g.add(m); return m; };

export function buildStreet(B, career, his) { const out = { hits: {}, lamps: [] };
  B.plane(130, 30, '#a7d49a', 0, -0.03, 6, { floor: true }); B.plane(130, 2.3, '#e3ddd0', 0, 0.02, BZ + 1.15, { floor: true, m: { roughness: 0.9 } }); B.box(130, 0.12, 0.16, '#cfc8b8', 0, 0.02, BZ + 2.36, 0.03);
  const roadT = ctex(512, 256, (g, w, h) => { g.fillStyle = '#7d8290'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6f1e0'; g.fillRect(60, h / 2 - 6, 220, 12); }); roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(26, 1);
  B.plane(130, 5.4, roadT, 0, 0.005, BZ + 5.1, { floor: true, m: { roughness: 0.95 } }); B.plane(130, 3, '#e3ddd0', 0, 0.02, BZ + 9.3, { floor: true });
  for (const s of SHOPS) { const q = B.grp(s.x, 0, 0), sign = s.id === 'work' ? WORKSIGN[career] || s.sign : s.id === 'home' ? (his ? 'BETHANY\'S FLAT' : 'HOME') : s.id === 'tanmay' ? (his ? 'HOME' : 'TANMAY\'S PLACE') : s.sign, house = s.id === 'home' || s.id === 'tanmay';
    q.box(7.4, 4.4, 3, s.wall, 0, 2.2, BZ - 1.5, 0.05); q.box(7.6, 0.3, 3.2, s.trim, 0, 4.5, BZ - 1.5, 0.06);
    q.box(1.25, 2.2, 0.1, '#ffffff', -1.9, 1.1, BZ + 0.03, 0.03); q.box(1.05, 2.05, 0.1, s.trim, -1.9, 1.03, BZ + 0.06, 0.03); q.ball(0.045, '#f2d08a', -1.52, 1.05, BZ + 0.13, { metalness: 0.4, roughness: 0.4 });
    q.box(3.3, 1.7, 0.1, '#ffffff', 1.35, 1.75, BZ + 0.03, 0.03); const win = q.plane(3.1, 1.5, '#cfeeff', 1.35, 1.75, BZ + 0.09, { basic: true }); out.lamps.push(win);
    if (house) { q.box(0.05, 1.5, 0.05, '#ffffff', 1.35, 1.75, BZ + 0.1, 0.01); q.box(3.5, 0.3, 0.5, s.trim, 1.35, 0.72, BZ + 0.26, 0.05); for (let i = 0; i < 5; i++) q.ball(0.16, i % 2 ? '#ff8fb0' : '#ffd23f', 0.1 + i * 0.62, 0.95, BZ + 0.3); }
    else { const aw = q.box(3.7, 0.08, 1.1, s.trim, 1.35, 2.85, BZ + 0.5, 0.03); aw.rotation.x = 0.35; for (let i = 0; i < 4; i++) { const st = q.box(0.46, 0.085, 1.1, '#ffffff', 0.2 + i * 0.92 - 0.23, 2.852, BZ + 0.5, 0.02); st.rotation.x = 0.35; } }
    q.text(sign, 3.6, 0.5, 0.3, 3.75, BZ + 0.03, { bg: s.trim, fg: '#ffffff', size: 130 });
    q.box(1.5, 0.1, 0.5, '#cfc8b8', -1.9, 0.05, BZ + 0.3, 0.02); out.hits[s.id] = hitBox(B.g, 7.2, 4.6, 0.6, s.x, 2.3, BZ + 0.1); }
  // what makes each one easy to tell apart from the car
  const P = id => SHOPS.find(s => s.id === id).x;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) B.box(0.34, 0.3, 0.34, ['#e8443a', '#f2b84b', '#58b583'][(i + j) % 3], P('grocery') + 0.4 + i * 0.4, 0.45 + j * 0.02, BZ + 0.75 + j * 0.0, 0.05); B.box(1.5, 0.3, 0.6, WOOD, P('grocery') + 0.8, 0.15, BZ + 0.75, 0.03);
  for (const dx of [0.5, 2.3]) { B.cyl(0.3, 0.3, 0.04, '#ffffff', P('cafe') + dx, 0.74, BZ + 1.0); B.cyl(0.03, 0.03, 0.74, DK, P('cafe') + dx, 0.37, BZ + 1.0, {}, 8); B.box(0.34, 0.05, 0.34, '#8a5a44', P('cafe') + dx + 0.55, 0.45, BZ + 1.0, 0.02); }
  for (let i = 0; i < 7; i++) B.box(0.34, 0.26, 0.02, ['#ff5d8f', '#ffd23f', '#3fb5a3', '#7b5ea7', '#ff8a3d'][i % 5], P('rest') - 0.1 + i * 0.5, 3.18 - Math.sin(i / 6 * PI) * 0.16, BZ + 0.1, 0.01);
  B.box(0.5, 0.16, 0.05, '#ffffff', P('vet') - 0.6, 2.75, BZ + 0.08, 0.02); B.box(0.16, 0.5, 0.05, '#ffffff', P('vet') - 0.6, 2.75, BZ + 0.08, 0.02);
  const mq = B.grp(P('clothes') + 1.35, 0, BZ + 0.3); mq.cyl(0.03, 0.03, 1.2, DK, 0, 0.6, 0, {}, 8); mq.box(0.5, 0.7, 0.2, '#e9a23b', 0, 1.35, 0, 0.1); mq.ball(0.12, '#f1e4d1', 0, 1.85, 0);
  for (const s of [-0.5, 0.5]) { B.box(0.5, 0.36, 0.7, '#6f5238', P('tanmay') + 1.35 + s * 1.6, 0.18, BZ + 1.0, 0.08); B.ball(0.05, '#e23b4a', P('tanmay') + 1.35 + s * 1.6, 0.4, BZ + 1.2); }
  for (let i = 0; i < 8; i++) { const x = -36 + i * 9; B.cyl(0.12, 0.15, 1.5, '#8f6442', x, 0.75, BZ + 1.9, {}, 10); B.ball(0.85, i % 2 ? '#58b583' : '#4fae7b', x, 2.2, BZ + 1.9); B.ball(0.6, '#6cc795', x + 0.4, 2.75, BZ + 2.0); }
  for (let i = 0; i < 7; i++) { const x = -27 + i * 9; B.cyl(0.05, 0.07, 3.3, '#4a4458', x, 1.65, BZ + 2.1, {}, 8); const bl = B.ball(0.14, '#fff3c4', x, 3.35, BZ + 2.1, { emissive: '#ffe9a0', emissiveIntensity: 0.4 }); bl.castShadow = false; out.lamps.push(bl); }
  for (const x of [-40, 40]) for (let i = 0; i < 3; i++) { B.cyl(0.14, 0.18, 1.6, '#8f6442', x + i * 2.2 * Math.sign(x), 0.8, BZ - 0.5 + i, {}, 10); B.ball(1.1, '#4fae7b', x + i * 2.2 * Math.sign(x), 2.4, BZ - 0.5 + i); }
  const c = car(B, his ? '#3d5a4c' : '#f2b84b', his ? { seat: '#2b2342' } : {}); c.position.set(P('home') + 1.5, 0, 1.3); out.car = c;
  if (his) { for (const [w, h, d, col, y] of [[1.5, 0.05, 1.0, '#1c2426', 1.56], [1.0, 0.24, 0.7, '#2b2342', 1.72]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col, { roughness: 0.6 })); m.position.set(-0.3, y, 0); m.castShadow = true; c.add(m); } }   // his has a roof box, for the dogs' things
  return out; }

// a small room behind a door. Returns hit boxes: exit, counter, plus one or two extras by place.
export function buildRoom(B, id, career) { const out = { hits: {} }, S = SHOPS.find(s => s.id === id), hit = (k, ...a) => { out.hits[k] = hitBox(B.g, ...a); };
  const floorC = { grocery: '#e9e2d0', cafe: '#b98556', clothes: '#d8c3a5', rest: '#c9634a', vet: '#dfe9ea', work: '#cfd6dd', tanmay: '#b98556' }[id], wall = { rest: '#fbe3b9', tanmay: '#e8dcc0' }[id] || S.wall;
  B.plane(16, 12, floorC, 0, 0, BZ + 5, { floor: true, m: { roughness: 0.7 } }); B.plane(16, 3.8, wall, 0, 1.9, BZ, { m: { roughness: 0.95 } }); B.box(16, 0.14, 0.07, '#ffffff', 0, 0.07, BZ + 0.035, 0.02);
  for (const s of [-1, 1]) B.plane(12, 3.8, wall, s * 6.2, 1.9, BZ + 6, { ry: -s * PI / 2, m: { roughness: 0.95, emissive: wall, emissiveIntensity: 0.35 } });
  B.box(1.2, 2.15, 0.08, '#ffffff', -5.0, 1.07, BZ + 0.03, 0.02); B.box(1.0, 2.02, 0.08, S.trim, -5.0, 1.01, BZ + 0.06, 0.02); B.ball(0.04, '#f2d08a', -4.62, 1.02, BZ + 0.12); B.text('WAY OUT', 0.9, 0.2, -5.0, 2.33, BZ + 0.04, { bg: DK, fg: '#ffffff', size: 120 }); hit('exit', 1.3, 2.3, 0.4, -5.0, 1.1, BZ + 0.15);
  const counter = (x, w, c = WOOD) => { B.box(w, 0.95, 0.6, '#efe2cb', x, 0.475, BZ + 1.15, 0.03); B.box(w + 0.1, 0.06, 0.7, c, x, 0.98, BZ + 1.15, 0.02, { roughness: 0.5 }); hit('counter', w + 0.4, 2.3, 1.2, x, 1.15, BZ + 0.85); };
  const shelf = (x, w, cols, n = 3) => { B.box(w, 2.1, 0.08, '#f3ead8', x, 1.05, BZ + 0.05, 0.02); for (const sx of [-1, 1]) B.box(0.06, 2.1, 0.36, '#e6dcc6', x + sx * (w / 2 - 0.03), 1.05, BZ + 0.2, 0.01); for (let j = 0; j < n; j++) { B.box(w - 0.1, 0.04, 0.34, '#cdbf9f', x, 0.4 + j * 0.56, BZ + 0.22, 0.01); for (let i = 0; i < Math.floor(w / 0.26); i++) B.box(0.2, 0.26 + ((i * 7 + j * 3) % 4) * 0.04, 0.2, cols[(i + j * 2) % cols.length], x - w / 2 + 0.2 + i * 0.26, 0.56 + j * 0.56, BZ + 0.25, 0.02); } };
  const table = (x, z, c = '#ffffff') => { B.cyl(0.42, 0.42, 0.05, c, x, 0.75, z); B.cyl(0.04, 0.04, 0.75, DK, x, 0.375, z, {}, 8); for (const s of [-1, 1]) { B.box(0.36, 0.05, 0.36, WOOD, x + s * 0.72, 0.46, z, 0.02); B.box(0.36, 0.4, 0.05, WOOD, x + s * 0.88, 0.68, z, 0.02); } };
  if (id === 'grocery') { shelf(-2.6, 2.4, ['#e8443a', '#f2b84b', '#58b583', '#7fb7c9']); shelf(0.2, 2.4, ['#ff8fb0', '#fff3c4', '#8a5a3a', '#b497d6']); counter(3.6, 2.2); B.box(0.4, 0.3, 0.36, DK, 3.9, 1.16, BZ + 1.15, 0.04); B.box(1.1, 1.0, 0.7, '#dcecea', 5.3, 0.5, BZ + 0.5, 0.05, { roughness: 0.3 }); }
  if (id === 'cafe') { counter(3.0, 3.0, '#6f4a2f'); B.box(0.6, 0.5, 0.4, '#c9d3d6', 2.3, 1.26, BZ + 1.1, 0.05, { metalness: 0.5, roughness: 0.3 }); B.box(0.9, 0.36, 0.44, '#cfeeff', 3.7, 1.19, BZ + 1.15, 0.04, { transparent: true, opacity: 0.5 }); for (let i = 0; i < 3; i++) B.cyl(0.09, 0.09, 0.05, ['#e9a23b', '#8a5a3a', '#ffd9a0'][i], 3.45 + i * 0.25, 1.06, BZ + 1.15); table(-2.4, 0.6); table(-0.4, 1.9); hit('table', 2.2, 1.2, 1.2, -2.4, 0.6, 0.6); B.text(['coffee 4', 'with a pastry 7'], 1.6, 0.7, 0.9, 2.05, BZ + 0.03, { bg: DK, fg: '#fff3c4', size: 64 }); }
  if (id === 'clothes') { counter(4.0, 1.8); for (const x of [-2.6, 0.2]) { B.cyl(0.025, 0.025, 2.4, '#8f96a3', x, 1.65, BZ + 0.6, { metalness: 0.5 }, 8).rotation.z = PI / 2; for (const sx of [-1.15, 1.15]) B.cyl(0.025, 0.025, 1.65, '#8f96a3', x + sx, 0.82, BZ + 0.6, { metalness: 0.5 }, 8); for (let i = 0; i < 8; i++) B.box(0.22, 0.85, 0.06, ['#e3a9b3', '#7fb7c9', '#e9a23b', '#8fc19a', '#b497d6', '#f1e4d1', '#566d9d', '#7d5234'][(i + (x > 0 ? 3 : 0)) % 8], x - 0.95 + i * 0.27, 1.18, BZ + 0.6, 0.03); } B.box(0.8, 1.9, 0.06, '#cfeeff', 2.2, 1.05, BZ + 0.05, 0.03, { metalness: 0.6, roughness: 0.15 }); hit('rail', 5.4, 2.0, 0.9, -1.2, 1.0, BZ + 0.6); }
  if (id === 'rest') { counter(4.2, 1.6, '#d2552f'); for (const [x, z] of [[-2.4, 0.4], [0.4, 0.4], [-1.0, 2.0]]) table(x, z, '#e8443a'); hit('table', 5.4, 1.2, 2.6, -1.0, 0.6, 1.1); for (let i = 0; i < 16; i++) B.box(0.4, 0.3, 0.02, ['#ff5d8f', '#ffd23f', '#3fb5a3', '#7b5ea7', '#ff8a3d'][i % 5], -6 + i * 0.8, 3.2 - Math.abs(Math.sin(i * 0.8)) * 0.2, BZ + 0.06, 0.01); }
  if (id === 'vet') { counter(3.8, 2.0, '#3f8fb5'); B.box(1.5, 0.08, 0.7, '#c9d3d6', -1.0, 0.9, BZ + 0.9, 0.03, { metalness: 0.4, roughness: 0.3 }); for (const sx of [-0.6, 0.6]) B.cyl(0.03, 0.03, 0.9, '#8f96a3', -1.0 + sx, 0.45, BZ + 0.9, {}, 8); B.box(0.5, 0.06, 0.5, '#e9edf2', -3.0, 0.06, BZ + 0.8, 0.02); B.text(['CATS', 'weigh in', 'every 4 weeks'], 1.3, 1.0, -1.0, 2.3, BZ + 0.03, { bg: '#ffffff', fg: '#3f8fb5', size: 58 }); }
  if (id === 'work') { counter(2.6, 3.4, '#566d9d'); B.text(WORKSIGN[career] || 'WORK', 3.2, 0.5, 2.6, 2.7, BZ + 0.03, { bg: '#566d9d', fg: '#ffffff', size: 120 });
    if (career === 'baker') { B.box(1.6, 1.9, 0.8, '#5c6b6e', -2.2, 0.95, BZ + 0.45, 0.05); for (let i = 0; i < 2; i++) B.box(1.3, 0.6, 0.05, DK, -2.2, 0.55 + i * 0.8, BZ + 0.86, 0.02); for (let i = 0; i < 4; i++) B.box(0.34, 0.14, 0.18, '#d9a05b', 1.5 + i * 0.5, 1.09, BZ + 1.15, 0.07); }
    else if (career === 'sports') { for (let i = 0; i < 4; i++) B.box(0.6, 1.9, 0.5, i % 2 ? '#3f6fd1' : '#e23b4a', -3.2 + i * 0.66, 0.95, BZ + 0.3, 0.03); B.box(2.4, 0.08, 0.4, WOOD, -2.2, 0.45, BZ + 1.4, 0.02); B.ball(0.16, '#ffffff', 0.4, 0.16, 0.6); }
    else if (career === 'tech') { for (const x of [-3.0, -1.0]) { B.box(1.5, 0.06, 0.7, '#e9edf2', x, 0.74, BZ + 0.9, 0.02); B.box(0.6, 0.4, 0.04, DK, x, 1.05, BZ + 0.8, 0.02); for (const sx of [-0.65, 0.65]) B.cyl(0.03, 0.03, 0.74, '#8f96a3', x + sx, 0.37, BZ + 0.9, {}, 8); } }
    else { for (const x of [-3.2, -1.2]) { B.box(1.7, 0.3, 0.8, '#ffffff', x, 0.55, BZ + 0.6, 0.06); B.box(1.7, 0.08, 0.84, '#8f96a3', x, 0.36, BZ + 0.6, 0.02); B.box(0.4, 0.12, 0.6, '#cfeeff', x - 0.55, 0.76, BZ + 0.6, 0.05); } } }
  if (id === 'tanmay') { B.box(2.4, 0.42, 0.95, '#77703d', -0.8, 0.36, BZ + 0.75, 0.12); B.box(2.4, 0.75, 0.3, '#77703d', -0.8, 0.78, BZ + 0.37, 0.14); for (const s of [-1, 1]) B.box(0.3, 0.62, 0.98, '#655f33', -0.8 + s * 1.22, 0.5, BZ + 0.75, 0.13); hit('sofa', 2.8, 1.0, 1.1, -0.8, 0.55, BZ + 0.75);
    B.box(2.2, 0.9, 0.62, '#efe2cb', 4.2, 0.45, BZ + 0.36, 0.02); B.box(2.26, 0.06, 0.68, WOOD, 4.2, 0.93, BZ + 0.37, 0.02); B.box(0.6, 0.03, 0.5, DK, 4.4, 0.965, BZ + 0.37, 0.01); B.cyl(0.12, 0.11, 0.07, '#e9a23b', 4.4, 1.02, BZ + 0.37); hit('counter', 2.5, 1.6, 0.9, 4.2, 0.8, BZ + 0.45);
    B.plane(1.2, 0, '#c96a4a', -0.8, 0.012, 0.9, { floor: true, circle: true }); for (const [x, c] of [[2.3, '#e23b4a'], [3.6, '#3f6fd1']]) { B.cyl(0.5, 0.55, 0.14, c, x, 0.07, 1.95, {}, 24); B.cyl(0.38, 0.38, 0.15, '#f1e4d1', x, 0.08, 1.95, {}, 24); } B.ball(0.09, '#c6e04a', 0.3, 0.09, 1.3);
    out.desk = desk(B, -3.2, { chair: '#77703d', mug: '#3f6fd1' }); out.hits.desk = out.desk.hit; B.box(1.5, 0.05, 0.26, WOOD, -3.2, 2.1, BZ + 0.15, 0.01); for (let i = 0; i < 8; i++) B.box(0.12, 0.3, 0.2, ['#77703d', '#e9a23b', '#566d9d', '#c96a4a'][i % 4], -3.8 + i * 0.16, 2.28, BZ + 0.15, 0.01);
    B.box(1.2, 2.15, 0.08, '#ffffff', 1.9, 1.07, BZ + 0.03, 0.02); B.box(1.0, 2.02, 0.08, '#77703d', 1.9, 1.01, BZ + 0.06, 0.02); B.plane(0.7, 0.9, '#bfe6ff', 1.9, 1.45, BZ + 0.105, { basic: true }); B.box(0.04, 0.9, 0.02, '#ffffff', 1.9, 1.45, BZ + 0.11, 0.005); B.ball(0.04, '#f2d08a', 2.28, 1.02, BZ + 0.12); B.text('YARD', 0.8, 0.2, 1.9, 2.33, BZ + 0.04, { bg: DK, fg: '#ffffff', size: 120 }); hit('yard', 1.3, 2.3, 0.4, 1.9, 1.1, BZ + 0.15);
    B.cyl(0.2, 0.16, 0.09, '#c9d3d6', 3.2, 0.045, BZ + 1.5, { metalness: 0.6, roughness: 0.3 }, 20); const rp = B.torus(0.13, 0.035, '#e9a23b', 0.9, 0.04, 1.9); rp.rotation.x = PI / 2; }
  out.bg = wall; return out; }

// a desk to work at: a lit screen, keyboard, mug, lamp, drawers and a chair. It stands against the back wall.
export function desk(B, x, o = {}) { const z = BZ + 0.42, q = B.grp(x, 0, 0), ch = o.chair || '#566d9d';
  q.box(1.6, 0.06, 0.72, o.top || WOOD, 0, 0.76, z, 0.02, { roughness: 0.5 }); for (const sx of [-0.72, 0.72]) for (const sz of [-0.28, 0.28]) q.box(0.06, 0.74, 0.06, '#4a4458', sx, 0.37, z + sz, 0.01);
  q.box(0.46, 0.5, 0.6, '#efe2cb', 0.5, 0.48, z, 0.03); for (let i = 0; i < 2; i++) { q.box(0.4, 0.19, 0.02, '#fbf3e4', 0.5, 0.36 + i * 0.24, z + 0.31, 0.01); q.ball(0.02, '#c98f3d', 0.5, 0.36 + i * 0.24, z + 0.33); }
  q.box(0.92, 0.56, 0.05, DK, -0.12, 1.25, z - 0.2, 0.03); q.box(0.08, 0.2, 0.06, DK, -0.12, 0.9, z - 0.22, 0.01); q.box(0.34, 0.03, 0.2, DK, -0.12, 0.805, z - 0.2, 0.01);
  const scr = q.plane(0.84, 0.48, ctex(336, 192, (g, w, h) => { g.fillStyle = '#1d2a3a'; g.fillRect(0, 0, w, h); const cols = ['#7fd0e0', '#ffd23f', '#ff9fb0', '#8fc19a']; for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 4]; g.fillRect(16 + (i % 3) * 14, 16 + i * 18, 60 + (i * 37) % 150, 8); } g.fillStyle = '#31455c'; g.fillRect(252, 12, 70, 168); }), -0.12, 1.25, z - 0.17, { basic: true });
  q.box(0.5, 0.025, 0.17, '#e9edf2', -0.14, 0.805, z + 0.12, 0.01); q.box(0.08, 0.03, 0.12, '#e9edf2', 0.24, 0.805, z + 0.12, 0.02); q.cyl(0.05, 0.045, 0.1, o.mug || '#e98f7f', -0.6, 0.84, z + 0.1, {}, 14);
  q.cyl(0.07, 0.09, 0.03, DK, 0.62, 0.805, z - 0.15); const arm = q.cyl(0.012, 0.012, 0.42, DK, 0.58, 1.0, z - 0.15, {}, 6); arm.rotation.z = 0.2; q.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 0.13, 20, 1, true), mat('#ffe2a6', { side: THREE.DoubleSide, emissive: '#ffc970', emissiveIntensity: 0.5 })), 0.52, 1.22, z - 0.15);
  q.cyl(0.26, 0.26, 0.07, ch, -0.12, 0.48, z + 0.85, {}, 20); q.cyl(0.03, 0.03, 0.44, DK, -0.12, 0.24, z + 0.85, {}, 8); q.cyl(0.24, 0.24, 0.03, DK, -0.12, 0.03, z + 0.85, {}, 5); q.box(0.46, 0.5, 0.06, ch, -0.12, 0.88, z + 1.08, 0.05);
  return { screen: scr, hit: hitBox(B.g, 1.8, 1.6, 1.5, x, 0.8, z + 0.3) }; }
// the yard behind Tanmay's place, laid out for two big dogs: a ramp, a tunnel, a hoop, a hurdle, a paddling pool, a sandpit, a rope and a basket of balls
export function buildYard(B) { const out = { hits: {}, bg: '#bfe6ff' }, hit = (k, ...a) => { out.hits[k] = hitBox(B.g, ...a); };
  B.plane(40, 24, '#8fcf86', 0, 0, 4, { floor: true, m: { roughness: 1 } }); for (let i = -13; i <= 13; i++) B.box(0.5, 1.5, 0.06, i % 2 ? '#efe2cb' : '#e6d6ba', i * 0.56, 0.75, BZ + 0.05, 0.02); for (const y of [0.45, 1.15]) B.box(15, 0.1, 0.05, '#cdb38f', 0, y, BZ + 0.1, 0.02);
  B.box(2.6, 3.4, 0.4, '#d9c7a3', -5.0, 1.7, BZ + 0.2, 0.04); B.box(1.15, 2.15, 0.08, '#ffffff', -5.0, 1.07, BZ + 0.42, 0.02); B.box(0.95, 2.0, 0.08, '#77703d', -5.0, 1.0, BZ + 0.45, 0.02); B.ball(0.04, '#f2d08a', -4.65, 1.0, BZ + 0.52); hit('exit', 1.3, 2.3, 0.5, -5.0, 1.1, BZ + 0.5);
  B.box(1.7, 0.18, 0.7, '#cfc8b8', -5.0, 0.09, BZ + 0.85, 0.03); hit('step', 1.8, 0.5, 0.9, -5.0, 0.25, BZ + 0.95);
  // tap and water bowl
  B.cyl(0.03, 0.03, 0.8, '#8f96a3', -3.5, 0.4, BZ + 0.3, { metalness: 0.5 }, 8); B.box(0.16, 0.05, 0.05, '#8f96a3', -3.5, 0.78, BZ + 0.38, 0.01); B.cyl(0.24, 0.19, 0.1, '#c9d3d6', -3.5, 0.05, BZ + 0.85, { metalness: 0.6, roughness: 0.3 }, 20); out.bowlWater = B.plane(0.2, 0, '#7fd0e0', -3.5, 0.105, BZ + 0.85, { floor: true, circle: true }); out.bowlWater.visible = false; hit('bowl', 0.8, 0.9, 0.9, -3.5, 0.45, BZ + 0.7);
  // the ramp: two boards meeting at the top
  for (const s of [-1, 1]) { const p = B.box(1.0, 0.07, 0.8, '#3f8fb5', -1.6 + s * 0.42, 0.42, -0.6, 0.02); p.rotation.z = -s * 0.76; const y = B.box(0.3, 0.075, 0.82, '#ffd23f', -1.6 + s * 0.72, 0.13, -0.6, 0.02); y.rotation.z = -s * 0.76; } hit('ramp', 1.9, 1.0, 0.9, -1.6, 0.5, -0.6);
  // the tunnel
  const tn = B.add(new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.7, 22, 1, true), mat('#e85d4a', { side: THREE.DoubleSide })), 0.9, 0.48, -1.5); tn.rotation.z = PI / 2; for (const s of [-1, 1]) { const r = B.torus(0.48, 0.04, '#ffd23f', 0.9 + s * 0.85, 0.48, -1.5); r.rotation.y = PI / 2; } hit('tunnel', 1.9, 1.0, 1.0, 0.9, 0.5, -1.5);
  // the hoop and the hurdle
  for (const s of [-1, 1]) B.cyl(0.035, 0.035, 1.5, '#ffffff', 2.9, 0.75, -0.5 + s * 0.6, {}, 8); const hp = B.torus(0.46, 0.07, '#2b2342', 2.9, 0.95, -0.5); hp.rotation.y = PI / 2; hit('hoop', 0.5, 1.6, 1.3, 2.9, 0.8, -0.5);
  for (const s of [-1, 1]) B.cyl(0.035, 0.035, 0.7, '#ffffff', 4.3, 0.35, -1.4 + s * 0.6, {}, 8); const bar = B.cyl(0.03, 0.03, 1.2, '#e85d4a', 4.3, 0.45, -1.4, {}, 8); bar.rotation.x = PI / 2; hit('hurdle', 0.5, 0.8, 1.3, 4.3, 0.4, -1.4);
  // paddling pool, sandpit
  B.cyl(0.95, 0.95, 0.24, '#3f8fb5', 3.9, 0.12, 1.2, {}, 30); B.cyl(0.86, 0.86, 0.25, '#bfe0ea', 3.9, 0.125, 1.2, {}, 30); out.pool = B.plane(0.84, 0, '#4fb3d9', 3.9, 0.255, 1.2, { floor: true, circle: true, m: { roughness: 0.15 } }); out.pool.visible = false; hit('pool', 2.0, 0.6, 2.0, 3.9, 0.3, 1.2);
  B.box(1.9, 0.2, 1.3, WOOD, -2.9, 0.1, 1.7, 0.03); B.box(1.74, 0.06, 1.14, '#e6cf9a', -2.9, 0.2, 1.7, 0.02); for (const [x, z] of [[-3.3, 1.5], [-2.5, 1.95]]) { const m = B.ball(0.22, '#d9bf86', x, 0.2, z); m.scale.y = 0.45; } B.box(0.06, 0.03, 0.3, '#e85d4a', -2.4, 0.25, 1.45, 0.01).rotation.y = 0.6; hit('sand', 2.0, 0.5, 1.4, -2.9, 0.25, 1.7);
  // a rope on a post, a basket of balls, a kennel
  B.cyl(0.05, 0.06, 1.1, '#8f6442', 1.2, 0.55, 1.8, {}, 8); const rope = B.cyl(0.035, 0.035, 0.7, '#e9a23b', 1.38, 0.72, 1.8, {}, 8); rope.rotation.z = 0.5; B.ball(0.07, '#e9a23b', 1.56, 0.42, 1.8); hit('rope', 0.8, 1.2, 0.5, 1.3, 0.6, 1.8);
  out.ball = B.ball(0.1, '#c6e04a', -3.7, 0.1, 0.9); B.box(0.6, 0.3, 0.45, '#b98556', -4.1, 0.15, 0.7, 0.04); for (let i = 0; i < 3; i++) B.ball(0.1, '#c6e04a', -4.25 + i * 0.16, 0.36, 0.7 + (i % 2) * 0.08); hit('basket', 0.8, 0.6, 0.6, -4.1, 0.3, 0.7);
  B.box(1.2, 0.9, 1.0, '#6f5238', 5.6, 0.45, -1.9, 0.05); B.box(0.5, 0.6, 0.04, '#2b2342', 5.6, 0.32, -1.39, 0.02); { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0001, 0.95, 0.55, 4), mat('#77703d')); r.rotation.y = PI / 4; B.add(r, 5.6, 1.17, -1.9); }
  for (const x of [-9.5, 8.6]) { B.cyl(0.16, 0.2, 1.8, '#8f6442', x, 0.9, BZ - 1.5, {}, 10); B.ball(1.4, '#4fae7b', x, 2.9, BZ - 1.5); } return out; }
// the garden behind her flat: six raised beds along the fence, a tap and a shed. Returns the bed groups so plants can be drawn in them.
export function buildGarden(B) { const out = { hits: {}, beds: [], bg: '#bfe6ff' }, hit = (k, ...a) => { out.hits[k] = hitBox(B.g, ...a); };
  B.plane(40, 24, '#8fcf86', 0, 0, 4, { floor: true, m: { roughness: 1 } }); B.plane(13, 1.6, '#d9c7a3', 0, 0.01, -0.2, { floor: true, m: { roughness: 1 } });
  for (let i = -11; i <= 11; i++) B.box(0.5, 1.5, 0.06, i % 2 ? '#efe2cb' : '#e6d6ba', i * 0.56, 0.75, BZ + 0.05, 0.02); for (const y of [0.45, 1.15]) B.box(13, 0.1, 0.05, '#cdb38f', 0, y, BZ + 0.1, 0.02);
  B.box(2.4, 3.4, 0.4, '#f6e7d3', -5.6, 1.7, BZ + 0.2, 0.04); B.box(1.15, 2.15, 0.08, '#ffffff', -5.6, 1.07, BZ + 0.42, 0.02); B.box(0.95, 2.0, 0.08, '#5aa6a0', -5.6, 1.0, BZ + 0.45, 0.02); B.ball(0.04, '#f2d08a', -5.25, 1.0, BZ + 0.52); hit('exit', 1.3, 2.3, 0.5, -5.6, 1.1, BZ + 0.5);
  for (let i = 0; i < 6; i++) { const x = -3.6 + i * 1.5; B.box(1.3, 0.3, 1.15, '#9a6a43', x, 0.15, -1.75, 0.04); B.box(1.14, 0.06, 0.98, '#5e4232', x, 0.31, -1.75, 0.02); const g = B.grp(x, 0.34, -1.75); out.beds.push(g.g); hit('bed' + i, 1.35, 1.3, 1.2, x, 0.65, -1.75); }
  B.cyl(0.36, 0.32, 0.95, '#3f8fb5', 5.4, 0.475, -1.9, { roughness: 0.5 }, 20); B.cyl(0.02, 0.02, 0.5, '#8f96a3', 5.4, 1.15, -2.2, {}, 8); B.box(0.34, 0.26, 0.2, '#58b583', 4.75, 0.13, -1.5, 0.06); hit('tap', 1.4, 1.4, 1.0, 5.2, 0.7, -1.8);
  for (const x of [-9, 9]) { B.cyl(0.16, 0.2, 1.8, '#8f6442', x, 0.9, BZ - 1.5, {}, 10); B.ball(1.4, '#4fae7b', x, 2.9, BZ - 1.5); } return out; }
// draw what is growing in one bed. stage: 0 just sown, 1 growing, 2 ready
const CROPLOOK = { mint: ['#3f9d68', null], coriander: ['#6cc795', null], tomato: ['#3f9d68', '#e8443a'], chilli: ['#3f9d68', '#d2372c'], catnip: ['#9fd6a0', '#b497d6'], marigold: ['#58b583', '#ff9d2e'], strawberry: ['#4fae7b', '#e23b4a'], ginger: ['#8fc19a', null] };
export function drawBed(group, B, bed) { group.clear(); if (!bed.crop) return; const [leaf, fruit] = CROPLOOK[bed.crop], st = bed.stage, q = B(group), tall = bed.crop === 'tomato' || bed.crop === 'chilli' || bed.crop === 'ginger' ? 1 : 0.55;
  for (let i = 0; i < 6; i++) { const x = -0.4 + (i % 3) * 0.4, z = i < 3 ? -0.22 : 0.22, h = (0.1 + st * 0.2) * tall + 0.04; if (st === 0) { q.cone(0.035, 0.1, leaf, x, 0.05, z, {}, 5); continue; } q.cyl(0.015, 0.02, h, '#3f7d4f', x, h / 2, z, {}, 6); const b = q.ball(0.1 + st * 0.035, leaf, x, h + 0.03, z); b.scale.y = 0.8; if (st === 2 && fruit) for (const [dx, dy] of [[0.07, 0.03], [-0.06, 0.06]]) q.ball(0.04, fruit, x + dx, h + dy, z + 0.07); }
  if (bed.weeds) for (const x of [-0.5, 0.15, 0.5]) q.cone(0.03, 0.16, '#b9c46a', x, 0.08, 0.4, {}, 4); if (bed.wet) { const w = q.plane(1.1, 0.95, '#3a2a20', 0, -0.025, 0, { floor: true, opacity: 0.45 }); } }

// one of the townspeople, drawn in the same flat style as the series. Origin at the feet.
export const NPC = {
  okafor: { name: 'Mrs Okafor', skin: '#7a4f33', hair: '#d9dbe3', top: '#e9a23b', apron: '#ffffff', style: 'bun' }, lindqvist: { name: 'Mr Lindqvist', skin: '#f0c9a8', hair: '#d9dbe3', top: '#5c6b6e', style: 'short', glasses: 1 }, farid: { name: 'Farid', skin: '#c99a6b', hair: '#1e1830', top: '#e85d4a', apron: '#2b2342', style: 'short' },
  gio: { name: 'Gio', skin: '#e8b890', hair: '#3b2a20', top: '#ffffff', apron: '#ff9fb0', style: 'short' }, sam: { name: 'Old Sam', skin: '#d9b08a', hair: '#f1f1f1', top: '#8a8f98', style: 'short' }, wren: { name: 'Wren', skin: '#f0c9a8', hair: '#b0306a', top: '#2b2342', style: 'puff' },
  agnes: { name: 'Sister Agnes', skin: '#8a5a3c', hair: '#2b2342', top: '#7fb7c9', apron: '#ffffff', style: 'bun' }, malik: { name: 'Sergeant Malik', skin: '#c99a6b', hair: '#1e1830', top: '#2f4a7a', style: 'short' }, dunn: { name: 'Mr Dunn', skin: '#f0c9a8', hair: '#b9b3bf', top: '#b98556', apron: '#3b3550', style: 'short' }, petrov: { name: 'Ms Petrov', skin: '#f0d0b8', hair: '#c9862f', top: '#7b5ea7', style: 'bun', glasses: 1 },
  pike: { name: 'Mr Pike', skin: '#e8b890', hair: '#5c6b6e', top: '#3f6fd1', style: 'short' }, keiko: { name: 'Keiko', skin: '#f0d0b0', hair: '#1e1830', top: '#f6953b', style: 'long' },
  jun: { name: 'Jun', skin: '#e8c39a', hair: '#1e1830', top: '#3f8fb5', style: 'short', glasses: 1 }, halima: { name: 'Halima', skin: '#b98556', hair: '#2b2342', top: '#58b583', style: 'long' }, bo: { name: 'Bo', skin: '#6a4630', hair: '#1e1830', top: '#1c2426', style: 'short' },
  banerjee: { name: 'Mr Banerjee', skin: '#b98556', hair: '#d9dbe3', top: '#4f9a5b', apron: '#f3ead8', style: 'short', glasses: 1 },
  noor: { name: 'Noor', skin: '#c99a6b', hair: '#3b2a20', top: '#8a5a44', apron: '#2b2342', style: 'bun' },
  imani: { name: 'Imani', skin: '#7a4f33', hair: '#1e1830', top: '#7b5ea7', style: 'puff' },
  lupita: { name: 'Lupita', skin: '#d2a273', hair: '#2b2342', top: '#d2552f', apron: '#ffffff', style: 'long' },
  osei: { name: 'Dr Osei', skin: '#6a4630', hair: '#1e1830', top: '#ffffff', style: 'short', glasses: 1, coat: 1 },
  dana: { name: 'Dana', skin: '#f0c9a8', hair: '#c9634a', top: '#3f8fb5', style: 'bun' }, marco: { name: 'Marco', skin: '#e2b48a', hair: '#3b2a20', top: '#ffffff', apron: '#ffffff', style: 'cap' },
  reyes: { name: 'Coach Reyes', skin: '#c99a6b', hair: '#5c6b6e', top: '#e23b4a', style: 'cap' }, priya: { name: 'Priya', skin: '#a8754f', hair: '#1e1830', top: '#e9a23b', style: 'long' },
  alvarez: { name: 'Mrs Alvarez', skin: '#d9ab82', hair: '#b9b3bf', top: '#58b583', style: 'bun', glasses: 1 } };
export function drawNPC(ctx, who) { const o = NPC[who], OL = '#2b2342', F = (c, lw = 6) => { ctx.fillStyle = c; ctx.fill(); if (lw) { ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); } }, rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }, el = (x, y, a, b) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, 7); };
  for (const s of [-1, 1]) { rr(s * 34 - 25, -330, 50, 318, 16); F('#3b3550'); el(s * 38, -8, 42, 17); F('#2b2342', 5); }
  ctx.beginPath(); ctx.moveTo(-104, -575); ctx.quadraticCurveTo(0, -610, 104, -575); ctx.lineTo(116, -300); ctx.lineTo(-116, -300); ctx.closePath(); F(o.top);
  for (const s of [-1, 1]) { rr(s * 128 - 24, -560, 48, 250, 22); F(o.coat ? '#ffffff' : o.top); el(s * 128, -300, 24, 24); F(o.skin, 5); }
  if (o.coat) { rr(-112, -572, 224, 330, 30); F('#ffffff'); ctx.beginPath(); ctx.moveTo(0, -560); ctx.lineTo(0, -250); ctx.strokeStyle = '#cfc8b8'; ctx.lineWidth = 5; ctx.stroke(); }
  if (o.apron) { rr(-78, -500, 156, 250, 16); F(o.apron); ctx.beginPath(); ctx.moveTo(-60, -500); ctx.lineTo(-40, -585); ctx.moveTo(60, -500); ctx.lineTo(40, -585); ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.stroke(); }
  rr(-28, -640, 56, 70, 20); F(o.skin); el(0, -730, 112, 108); F(o.skin);
  ctx.beginPath(); if (o.style === 'long') { ctx.moveTo(-116, -690); ctx.bezierCurveTo(-130, -880, 130, -880, 116, -690); ctx.lineTo(128, -560); ctx.quadraticCurveTo(96, -600, 92, -720); ctx.bezierCurveTo(50, -790, -50, -790, -92, -720); ctx.quadraticCurveTo(-96, -600, -128, -560); ctx.closePath(); F(o.hair); }
  else { ctx.moveTo(-114, -730); ctx.bezierCurveTo(-126, -880, 126, -880, 114, -730); ctx.bezierCurveTo(70, -810, -70, -810, -114, -730); ctx.closePath(); F(o.style === 'cap' ? o.top === '#ffffff' ? '#e9edf2' : o.top : o.hair); if (o.style === 'bun') { el(0, -858, 46, 40); F(o.hair); } if (o.style === 'puff') { el(0, -850, 104, 70); F(o.hair); } if (o.style === 'cap') { rr(-20, -800, 150, 24, 12); F(o.top === '#ffffff' ? '#cfc8b8' : '#2b2342', 5); } }
  for (const s of [-1, 1]) { el(s * 44, -722, 11, 15); ctx.fillStyle = OL; ctx.fill(); el(s * 44 - 3, -728, 4, 4); ctx.fillStyle = '#fff'; ctx.fill(); el(s * 72, -690, 17, 10); ctx.fillStyle = 'rgba(255,140,150,0.45)'; ctx.fill(); if (o.glasses) { rr(s * 44 - 30, -748, 60, 48, 14); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke(); } }
  ctx.beginPath(); ctx.moveTo(-22, -680); ctx.quadraticCurveTo(0, -660, 22, -680); ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke(); }
