// Small real-time engine for the game: the same building blocks and drawn cut-outs as the series, without the film pipeline.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const scene = new THREE.Scene(), SETS = {};
export function defSet(name, fn) { SETS[name] = fn; }
export function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, c && c.isTexture ? { map: c } : { color: c }, o));
export function builder(g) {
  const B = { g,
    add(m, x = 0, y = 0, z = 0, sh = true) { m.position.set(x, y, z); m.traverse(q => { if (q.isMesh) { q.castShadow = sh && !q.material.transparent; q.receiveShadow = true; } }); g.add(m); return m; },
    box(w, h, d, c, x, y, z, r = 0.03, o) { return B.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat(c, o)), x, y, z); },
    cyl(r0, r1, h, c, x, y, z, o, sg = 20) { return B.add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, sg), mat(c, o)), x, y, z); },
    ball(r, c, x, y, z, o) { return B.add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat(c, o)), x, y, z); },
    cone(r, h, c, x, y, z, o, sg = 4) { return B.add(new THREE.Mesh(new THREE.ConeGeometry(r, h, sg), mat(c, o)), x, y, z); },
    torus(r, tr, c, x, y, z, o, arc = Math.PI * 2) { return B.add(new THREE.Mesh(new THREE.TorusGeometry(r, tr, 10, 36, arc), mat(c, o)), x, y, z); },
    plane(w, h, c, x, y, z, o = {}) { const m = o.basic ? new THREE.MeshBasicMaterial(Object.assign(c && c.isTexture ? { map: c } : { color: c }, { toneMapped: false, transparent: !!o.alpha, opacity: o.opacity ?? 1 })) : mat(c, Object.assign({ transparent: !!(o.alpha || o.opacity !== undefined), opacity: o.opacity ?? 1, side: o.two ? THREE.DoubleSide : THREE.FrontSide }, o.m)); if (o.opacity !== undefined) m.depthWrite = false;
      const p = B.add(new THREE.Mesh(o.circle ? new THREE.CircleGeometry(w, 48) : new THREE.PlaneGeometry(w, h), m), x, y, z, false); if (o.floor) p.rotation.x = -Math.PI / 2; if (o.ry) p.rotation.y = o.ry; if (o.rx) p.rotation.x = o.rx; return p; },
    text(s, w, h, x, y, z, o = {}) { const k = 256 / h; return B.plane(w, h, ctex(Math.round(w * k), 256, (q, cw, ch) => { if (o.bg) { q.fillStyle = o.bg; q.fillRect(0, 0, cw, ch); } q.fillStyle = o.fg || '#2b2342'; q.font = `${o.weight || 800} ${o.size || 150}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; [].concat(s).forEach((ln, i, a) => q.fillText(ln, cw / 2, ch / 2 + 8 + (i - (a.length - 1) / 2) * (o.size || 150) * 1.1, cw - 30)); }), x, y, z, Object.assign({ alpha: !o.bg }, o)); },
    lamp(c, int, x, y, z, dist = 7, decay = 1.7) { const p = new THREE.PointLight(c, int, dist, decay); p.position.set(x, y, z); g.add(p); return p; },
    grp(x = 0, y = 0, z = 0) { const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); return builder(q); },
  }; return B; }
// A drawing on a card that faces the camera, takes light and casts a shadow.
export class Card {
  constructor(w, h, ox, oy, m, k = 1.5, o = {}) { Object.assign(this, { w, h, ox, oy, m, k });
    const c = this.cv = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); this.x = c.getContext('2d', { willReadFrequently: true });
    const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const g = new THREE.PlaneGeometry(w * m, h * m); g.translate((w / 2 - ox) * m, (oy - h / 2) * m, 0);
    const me = this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, alphaToCoverage: true, roughness: 1, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: o.glow ?? 0.3 }));
    me.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 }); me.castShadow = me.receiveShadow = true; me.rotation.order = 'YXZ'; me.userData.card = this; scene.add(me); }
  paint(fn) { const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.cv.width, this.cv.height); x.setTransform(this.k, 0, 0, this.k, this.ox * this.k, this.oy * this.k); x.globalAlpha = 1; fn(x); this.tex.needsUpdate = true; return this; }
  put(x, y, z) { this.mesh.position.set(x, y, z); return this; }
  // is the drawing solid at this point of the card (uv from a ray hit)?
  solid(uv) { const px = Math.floor(uv.x * this.cv.width), py = Math.floor((1 - uv.y) * this.cv.height); try { return this.x.getImageData(px, py, 1, 1).data[3] > 40; } catch (e) { return true; } }
}
