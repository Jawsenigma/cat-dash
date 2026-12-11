// The rest of her flat: a kitchen to the left of the living room and a bedroom to the right, built from the same blocks.
import { THREE, ctex, mat } from './engine.js';
import { desk } from './town.js';
const PI = Math.PI, BZ = -2.6, WOOD = '#9a6a43', DK = '#2b2342';
export const BOWLS = { simba: '#f6953b', macy: '#fffaf2', saki: '#5d5b68', floppy: '#f8ba68', cali: '#2c2733' };
export function extendHome(B) { const out = { food: [], hits: {} };
  const hit = (id, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, y, z); B.g.add(m); out.hits[id] = m; return m; };
  // side walls, and a stub of wall between the rooms
  out.side = [B.plane(14, 3.8, '#efdcc4', -9.75, 1.9, BZ + 7, { ry: PI / 2, m: { roughness: 0.95, emissive: '#efdcc4', emissiveIntensity: 0.5 } }), B.plane(14, 3.8, '#efdcc4', 9.75, 1.9, BZ + 7, { ry: -PI / 2, m: { roughness: 0.95, emissive: '#efdcc4', emissiveIntensity: 0.5 } })];
  for (const x of [-6.0, 6.15]) B.box(0.14, 3.8, 1.05, '#f1e0c8', x, 1.9, BZ + 0.52, 0.02);
  // ---- kitchen ----
  const tile = ctex(256, 256, (g, w) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#f4ead9' : '#cfe3df'; g.fillRect(i * 128, j * 128, 128, 128); } g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(3.4, 7); B.plane(3.75, 7.7, tile, -7.875, 0.006, BZ + 3.85, { floor: true, m: { roughness: 0.45 } });
  B.box(0.82, 1.95, 0.72, '#dcecea', -9.2, 0.975, BZ + 0.4, 0.05, { roughness: 0.35 }); B.box(0.8, 0.014, 0.02, '#a9bdbd', -9.2, 0.72, BZ + 0.765, 0.004); B.box(0.04, 0.3, 0.045, '#8fa1a4', -8.9, 0.42, BZ + 0.785, 0.015, { metalness: 0.4, roughness: 0.4 });
  // the top door hangs on a hinge at its left edge. Behind it is a lit picture of the shelves, redrawn from what is in stock.
  const fd = B.grp(-9.6, 0, BZ + 0.762); fd.box(0.8, 1.2, 0.05, '#dcecea', 0.4, 1.34, 0.025, 0.02, { roughness: 0.35 }); fd.box(0.04, 0.42, 0.045, '#8fa1a4', 0.7, 1.3, 0.07, 0.015, { metalness: 0.4, roughness: 0.4 });
  fd.box(0.62, 0.04, 0.1, '#bcd3d2', 0.4, 1.0, -0.05, 0.01); fd.box(0.62, 0.04, 0.1, '#bcd3d2', 0.4, 1.45, -0.05, 0.01); fd.cyl(0.04, 0.04, 0.22, '#f4f8f8', 0.25, 1.13, -0.05, {}, 12); fd.cyl(0.035, 0.035, 0.17, '#e9a23b', 0.42, 1.1, -0.05, {}, 12); fd.cyl(0.035, 0.035, 0.14, '#e85d4a', 0.56, 1.54, -0.05, {}, 12);
  for (const [x, y, c] of [[0.22, 1.55, '#e98f7f'], [0.4, 1.42, '#ffd23f'], [0.3, 1.2, '#7fb7c9']]) fd.box(0.1, 0.1, 0.02, c, x, y, 0.055, 0.008);
  const drawIn = (g, st) => { const W = 296, H = 456, n = k => Math.max(0, Math.min(6, Math.floor((st && st[k]) || 0))); g.fillStyle = '#f7fdfc'; g.fillRect(0, 0, W, H); const sh = g.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, 'rgba(60,90,100,0.28)'); sh.addColorStop(0.12, 'rgba(60,90,100,0)'); sh.addColorStop(0.88, 'rgba(60,90,100,0)'); sh.addColorStop(1, 'rgba(60,90,100,0.28)'); g.fillStyle = sh; g.fillRect(0, 0, W, H); g.fillStyle = '#fff7c9'; g.fillRect(90, 6, 116, 12);
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.strokeStyle = DK; g.lineWidth = 4; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill(); g.stroke(); };
    for (const y of [150, 292, 430]) { g.fillStyle = '#b9d6d6'; g.fillRect(0, y, W, 10); }
    for (let i = 0; i < n('meals'); i++) { const x = 22 + (i % 3) * 84, y = 108 - Math.floor(i / 3) * 46; box(x, y, 72, 40, '#fff'); box(x - 3, y - 4, 78, 12, ['#e98f7f', '#7fb7c9', '#ffd23f'][i % 3]); }
    for (let i = 0; i < Math.min(3, n('chai')); i++) { const x = 24 + i * 44; box(x, 196, 34, 94, '#fff'); box(x + 8, 180, 18, 18, '#7fb7c9'); g.fillStyle = '#7fb7c9'; g.fillRect(x + 3, 226, 28, 26); }
    for (let i = 0; i < n('catFood'); i++) box(166 + (i % 3) * 40, 256 - Math.floor(i / 3) * 38, 36, 34, i % 2 ? '#f6953b' : '#58b583');
    if (n('treats')) box(20, 354, 60, 74, '#b497d6'); if (n('berries')) { box(96, 392, 80, 36, '#fff'); g.fillStyle = '#e85d4a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(110 + i * 14, 392, 9, 0, 7); g.fill(); } }
    if (n('herbs') + n('mint')) { g.fillStyle = '#58b583'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(200 + i * 9, 404 - (i % 2) * 14, 9, 22, (i - 3) * 0.2, 0, 7); g.fill(); } } if (n('chilli')) { g.strokeStyle = '#e85d4a'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(246 + i * 12, 424); g.lineTo(256 + i * 12, 390); g.stroke(); } } };
  const ftex = ctex(296, 456, g => drawIn(g, null)), fin = B.plane(0.74, 1.14, ftex, -9.2, 1.34, BZ + 0.7612, { basic: true }); fin.visible = false;
  out.fridge = { door: fd.g, inside: fin, draw(st) { drawIn(ftex.image.getContext('2d'), st); ftex.needsUpdate = true; } };
  B.box(2.3, 0.86, 0.62, '#efe2cb', -7.5, 0.43, BZ + 0.36, 0.02); B.box(2.36, 0.06, 0.68, WOOD, -7.5, 0.89, BZ + 0.37, 0.02, { roughness: 0.5 });
  for (let i = 0; i < 4; i++) { B.box(0.5, 0.66, 0.02, '#fbf3e4', -8.36 + i * 0.575, 0.43, BZ + 0.675, 0.01); B.ball(0.022, '#c98f3d', -8.2 + i * 0.575, 0.66, BZ + 0.695, { metalness: 0.3, roughness: 0.4 }); }
  B.box(0.5, 0.03, 0.4, '#c9d3d6', -8.3, 0.925, BZ + 0.37, 0.01, { metalness: 0.4, roughness: 0.3 }); B.cyl(0.018, 0.018, 0.26, '#9aa7ad', -8.3, 1.05, BZ + 0.14, { metalness: 0.5, roughness: 0.3 }, 8); B.box(0.03, 0.03, 0.2, '#9aa7ad', -8.3, 1.17, BZ + 0.23, 0.01, { metalness: 0.5, roughness: 0.3 });
  B.box(0.62, 0.03, 0.5, DK, -7.5, 0.925, BZ + 0.37, 0.01); for (const x of [-7.65, -7.35]) B.torus(0.09, 0.012, '#6a6384', x, 0.945, BZ + 0.37).rotation.x = PI / 2;
  B.cyl(0.12, 0.11, 0.07, '#e9a23b', -7.65, 0.98, BZ + 0.37, { roughness: 0.4 }); B.box(0.2, 0.025, 0.035, DK, -7.85, 0.99, BZ + 0.47, 0.01).rotation.y = 0.5;
  B.cyl(0.085, 0.11, 0.19, '#e98f7f', -6.72, 1.015, BZ + 0.4, { roughness: 0.35 }); B.ball(0.03, DK, -6.72, 1.13, BZ + 0.4); const sp = B.cyl(0.018, 0.026, 0.12, '#e98f7f', -6.6, 1.05, BZ + 0.4, {}, 8); sp.rotation.z = -0.9; const hd = B.torus(0.07, 0.012, DK, -6.83, 1.03, BZ + 0.4, {}, PI); hd.rotation.z = PI / 2;
  B.box(2.3, 0.62, 0.34, '#fbf3e4', -7.5, 2.25, BZ + 0.19, 0.02); for (const x of [-8.08, -7.5, -6.92]) { B.box(0.54, 0.54, 0.02, '#f3e7d2', x, 2.25, BZ + 0.365, 0.01); B.ball(0.02, '#c98f3d', x + 0.2, 2.05, BZ + 0.385); }
  B.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.3, 0.24, 32, 1, true), mat('#7fb7c9', { side: THREE.DoubleSide, emissive: '#bfe0ea', emissiveIntensity: 0.3 })), -7.6, 2.75, BZ + 1.5); B.cyl(0.008, 0.008, 1.0, DK, -7.6, 3.3, BZ + 1.5, {}, 6).castShadow = false; out.kLamp = B.lamp('#ffd9a0', 0, -7.6, 2.5, BZ + 1.5, 7);
  B.plane(1.5, 0.42, '#7fb7c9', -7.7, 0.012, -1.42, { floor: true });
  Object.keys(BOWLS).forEach((c, i) => { const x = -8.3 + i * 0.3; B.cyl(0.095, 0.07, 0.06, BOWLS[c], x, 0.045, -1.42, { roughness: 0.5 }, 20); const f = B.cyl(0.075, 0.075, 0.02, '#8a5a3a', x, 0.078, -1.42, {}, 16); f.castShadow = false; f.visible = false; out.food.push(f); });
  hit('fridge', 0.9, 2.0, 0.8, -9.2, 1.0, BZ + 0.45); hit('counter', 2.4, 1.5, 0.8, -7.5, 0.75, BZ + 0.4); hit('bowls', 1.7, 0.3, 0.6, -7.7, 0.15, -1.42);
  // ---- bedroom ----
  B.plane(1.05, 0, '#b497d6', 7.7, 0.012, 0.4, { floor: true, circle: true, m: { roughness: 1 } });
  B.box(2.2, 0.3, 1.5, '#b98556', 7.75, 0.2, BZ + 0.8, 0.04); B.box(2.1, 0.22, 1.42, '#fbf5e8', 7.75, 0.44, BZ + 0.8, 0.08); B.box(1.4, 0.1, 1.46, '#7fb7c9', 7.42, 0.56, BZ + 0.8, 0.05); B.box(0.16, 0.1, 1.46, '#a9d3df', 8.2, 0.565, BZ + 0.8, 0.04);
  B.box(0.42, 0.14, 0.9, '#ffffff', 8.52, 0.61, BZ + 0.8, 0.06); B.box(0.1, 0.95, 1.5, WOOD, 8.84, 0.6, BZ + 0.8, 0.03);
  B.box(0.42, 0.5, 0.4, '#b98556', 6.45, 0.25, BZ + 0.3, 0.03); B.cyl(0.07, 0.09, 0.03, DK, 6.45, 0.52, BZ + 0.3); B.cyl(0.012, 0.012, 0.22, DK, 6.45, 0.63, BZ + 0.3, {}, 6); B.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.18, 24, 1, true), mat('#ffe2a6', { side: THREE.DoubleSide, emissive: '#ffc970', emissiveIntensity: 0.5 })), 6.45, 0.8, BZ + 0.3); out.bLamp = B.lamp('#ffcf8a', 0, 6.45, 0.85, BZ + 0.5, 6);
  B.box(0.8, 2.1, 0.56, '#d8c3a5', 9.3, 1.05, BZ + 0.3, 0.03); for (const s of [-1, 1]) { B.box(0.36, 1.9, 0.02, '#e9dcc3', 9.3 + s * 0.195, 1.07, BZ + 0.585, 0.01); B.ball(0.022, '#c98f3d', 9.3 + s * 0.05, 1.05, BZ + 0.605); }
  B.box(1.7, 1.3, 0.1, '#ffffff', 7.6, 2.05, BZ + 0.03, 0.03); out.sky2 = B.plane(1.5, 1.1, '#ffffff', 7.6, 2.05, BZ + 0.085, { basic: true }); B.box(0.05, 1.1, 0.05, '#ffffff', 7.6, 2.05, BZ + 0.09, 0.01); B.box(1.8, 0.06, 0.2, '#ffffff', 7.6, 1.36, BZ + 0.1, 0.02);
  hit('bed', 2.3, 0.9, 1.6, 7.75, 0.45, BZ + 0.8); hit('wardrobe', 0.9, 2.15, 0.7, 9.3, 1.07, BZ + 0.35);
  // ---- living room things that can be clicked ----
  hit('sofa', 2.9, 1.0, 1.1, -0.7, 0.55, BZ + 0.75); hit('door', 1.2, 2.15, 0.4, 4.3, 1.07, BZ + 0.15);
  // ---- a TV on a low stand, facing the sofa, seen from behind ----
  B.box(1.5, 0.4, 0.4, '#b98556', -0.7, 0.2, 3.0, 0.03); B.box(1.3, 0.75, 0.06, '#1c2426', -0.7, 0.82, 3.0, 0.02); B.box(0.3, 0.08, 0.2, '#1c2426', -0.7, 0.42, 3.0, 0.02); hit('tv', 1.6, 1.3, 0.5, -0.7, 0.65, 3.0);
  // ---- the first case: the treat bag on the top shelf, the same bag on the floor, and a lizard on the wall ----
  const bag = B.grp(2.2, 2.12, BZ + 0.24); bag.box(0.17, 0.24, 0.08, '#ff8fb0', 0, 0, 0, 0.02); bag.box(0.12, 0.07, 0.085, '#fff3c4', 0, 0.02, 0, 0.01); out.bagTop = bag.g;
  const fl = B.grp(2.25, 0.03, -1.75); fl.g.rotation.y = 0.5; fl.box(0.24, 0.035, 0.17, '#ff8fb0', 0, 0, 0, 0.012); fl.box(0.07, 0.04, 0.12, '#fff3c4', 0.02, 0, 0, 0.01); for (const [x, z] of [[0.2, 0.12], [0.26, -0.05], [0.14, -0.16]]) fl.ball(0.012, '#8a5a3a', x, -0.015, z); out.bagFloor = fl.g; fl.g.visible = false;
  const lz = B.grp(2.72, 2.42, BZ + 0.015); lz.g.rotation.z = 0.5; const body = lz.ball(0.05, '#8a6a4a', 0, 0, 0); body.scale.set(1.5, 0.55, 0.25); const head = lz.ball(0.028, '#8a6a4a', 0.085, 0, 0); head.scale.z = 0.35; for (const [x, y] of [[0.04, 0.04], [0.04, -0.04], [-0.04, 0.045], [-0.04, -0.045]]) lz.box(0.012, 0.045, 0.008, '#6f5238', x, y, 0, 0.003).rotation.z = y > 0 ? 0.5 : -0.5; lz.g.traverse(m => { if (m.isMesh) m.castShadow = false; }); out.lizard = lz.g; lz.g.visible = false;
  out.desk = desk(B, -3.15, { chair: '#e98f7f', top: '#d9a86c' }); out.hits.desk = out.desk.hit;
  hit('shelf', 1.35, 2.3, 0.5, 1.75, 1.15, BZ + 0.25); hit('bag', 0.6, 0.3, 0.5, 2.25, 0.15, -1.75); hit('lizard', 0.5, 0.4, 0.12, 2.72, 2.42, BZ + 0.06);
  return out; }
