// Soft furniture that doesn't look like boxes: puffed, rounded cushions with seams, woven fabric with wear and stains,
// turned wooden legs, wood-grain tops. Each piece is merged per material, so a couch is three draw calls.
import { THREE, rand } from './core.js';
import { grime } from './shiprot.js';
import { photoOn } from './phototex.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const FAB = new Map();
// woven upholstery: warp and weft threads, a heathered colour, then wear and stains as the trip goes on
export function fabricMat(hex, rot = 0) {
  const k = hex + ':' + Math.round(rot * 4); if (FAB.has(k)) return FAB.get(k);
  const col = new THREE.Color(hex), css = (c, a = 1) => `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${a})`;
  const map = cv(256, 256, (x, w, h) => {
    x.fillStyle = css(col); x.fillRect(0, 0, w, h);
    const lt = col.clone().offsetHSL(0, -0.05, 0.07), dk = col.clone().offsetHSL(0, 0.02, -0.09);
    for (let y = 0; y < h; y += 2) { x.fillStyle = css(y % 4 ? lt : dk, 0.45); x.fillRect(0, y, w, 1); }
    for (let xx = 0; xx < w; xx += 2) { x.fillStyle = css(xx % 4 ? dk : lt, 0.3); x.fillRect(xx, 0, 1, h); }
    for (let i = 0; i < 2500; i++) { x.fillStyle = css(Math.random() < 0.5 ? lt : dk, 0.35); x.fillRect(rand(0, w), rand(0, h), rand(1, 3), 1); }   // slubs
    for (let i = 0; i < 6 + rot * 14; i++) { const r = rand(8, 26 + rot * 30), px = rand(0, w), py = rand(0, h), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,250,235,${0.08 + rot * 0.06})`); g.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }   // worn shiny patches
    for (let i = 0; i < rot * 12; i++) { const r = rand(6, 22), px = rand(0, w), py = rand(0, h), g = x.createRadialGradient(px, py, r * 0.2, px, py, r); g.addColorStop(0, 'rgba(40,30,14,0.55)'); g.addColorStop(0.8, 'rgba(60,44,20,0.25)'); g.addColorStop(1, 'rgba(60,44,20,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }   // stains, with the ring
  });
  const bump = cv(128, 128, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { x.fillStyle = y % 4 ? '#a0a0a0' : '#606060'; x.fillRect(0, y, w, 1); } for (let xx = 0; xx < w; xx += 4) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(xx, 0, 1, h); } });
  const t = new THREE.CanvasTexture(map); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 4;
  const b = new THREE.CanvasTexture(bump); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.repeat.set(6, 6);
  const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 0.6, roughness: 0.92, metalness: 0, color: 0xffffff });
  if (photoOn(m, 'cr_couch', 2, 2, { normal: 1.2 })) m.color.copy(col).lerp(new THREE.Color(0xffffff), 0.6);   // the tweed, tinted to the couch's colour
  grime(m); FAB.set(k, m); return m;
}
let WOOD = null, STEEL = null;
export function woodMat() {
  if (WOOD) return WOOD;
  const c = cv(256, 256, (x, w, h) => {
    x.fillStyle = '#7a5434'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${rand(40, 80) | 0},${rand(24, 48) | 0},${rand(10, 24) | 0},${rand(0.15, 0.4)})`; x.lineWidth = rand(0.5, 2.5); x.beginPath(); let y = rand(0, h); x.moveTo(0, y); for (let xx = 0; xx <= w; xx += 16) { y += rand(-1.5, 1.5); x.lineTo(xx, y); } x.stroke(); }
    for (let i = 0; i < 3; i++) { const px = rand(20, w - 20), py = rand(20, h - 20); x.strokeStyle = 'rgba(50,30,14,0.4)'; for (let r = 3; r < 14; r += 2.5) { x.beginPath(); x.ellipse(px, py, r * 2.2, r, 0, 0, 6.3); x.stroke(); } }   // knots
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0 }); photoOn(m, 'wood', 1, 1, { normal: 0.8 });   // scratched walnut, mug rings
  return (WOOD = grime(m));
}
export function steelMat() { return STEEL || (STEEL = new THREE.MeshStandardMaterial({ color: 0x9ea4aa, roughness: 0.35, metalness: 0.75 })); }

// a cushion: rounded box, top and bottom puffed up in the middle, sides pinched in a little
export function cushion(w, h, d, puff = 0.35, r = 0.05) {
  const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, h * 0.45, w * 0.45, d * 0.45)); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2), z = p.getZ(i) / (d / 2), cx = 1 - Math.min(1, x * x), cz = 1 - Math.min(1, z * z);
    p.setY(i, p.getY(i) + Math.sign(y) * Math.abs(y) * h * puff * 0.5 * cx * cz);
    const side = 1 - Math.abs(y) * 0.5; p.setX(i, p.getX(i) * (1 - 0.04 * side * puff)); p.setZ(i, p.getZ(i) * (1 - 0.04 * side * puff));
  }
  g.computeVertexNormals(); return g;
}
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const meshOf = (gs, m) => { const o = new THREE.Mesh(mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g))), m); o.castShadow = true; o.receiveShadow = true; return o; };

// a couch, seats facing +z. n seats; rot sags it and knocks a cushion askew
export function couch(fabric, { n = 3, w = 2.5, d = 0.95, rot = 0, pillow = null } = {}) {
  if (typeof fabric === "number") fabric = fabricMat(fabric);   // a colour was passed: make the fabric (a bare number drew nothing)
  const g = new THREE.Group(), soft = [], hard = [], sw = (w - 0.4) / n;
  soft.push(place(cushion(w, 0.24, d, 0.15, 0.06), 0, 0.22, 0));                                                       // base
  for (const s of [-1, 1]) soft.push(place(cushion(0.2, 0.42, d, 0.25, 0.09), s * (w / 2 - 0.1), 0.45, 0));             // arms
  soft.push(place(cushion(w - 0.04, 0.6, 0.2, 0.2, 0.08), 0, 0.62, -d / 2 + 0.1, -0.08));                               // back frame
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.2 + sw * (i + 0.5), sag = rot > 0.4 && i === 1 ? -0.035 : 0, ask = rot > 0.6 && i === n - 1 ? rand(0.08, 0.2) : 0;
    soft.push(place(cushion(sw - 0.025, 0.17, d - 0.24, 0.5, 0.05), x, 0.42 + sag, 0.08, 0, ask, ask * 0.3));       // seat
    soft.push(place(cushion(sw - 0.04, 0.5, 0.17, 0.45, 0.06), x, 0.74, -d / 2 + 0.26, -0.2 - ask * 0.6, 0, 0));     // back cushion
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) hard.push(place(new THREE.CylinderGeometry(0.028, 0.018, 0.1, 8), sx * (w / 2 - 0.08), 0.05, sz * (d / 2 - 0.08)));
  g.add(meshOf(soft, fabric), meshOf(hard, woodMat()));
  if (pillow) { const p = new THREE.Mesh(cushion(0.42, 0.13, 0.42, 0.9, 0.05), pillow); p.position.set(-w / 2 + 0.38, 0.66, -d / 2 + 0.42); p.rotation.set(-1.2, 0.3, 0.2); p.castShadow = true; g.add(p); }
  return g;
}
// a coffee or dining table: wood-grain top with rounded edges, tapered legs
export function table(w, d, h, { legs = 'wood' } = {}) {
  const g = new THREE.Group(), top = new THREE.Mesh(new RoundedBoxGeometry(w, 0.05, d, 2, 0.02), woodMat()); top.position.y = h - 0.025; top.castShadow = top.receiveShadow = true; g.add(top);
  const L = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(place(new THREE.CylinderGeometry(0.03, 0.02, h - 0.05, 8), sx * (w / 2 - 0.08), (h - 0.05) / 2, sz * (d / 2 - 0.08)));
  g.add(meshOf(L, legs === 'steel' ? steelMat() : woodMat()));
  return g;
}
// a moulded chair: shell seat and back on four steel legs
const CHAIRM = new Map();
export function chair(hex) {
  const m = CHAIRM.get(hex) || CHAIRM.set(hex, grime(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, metalness: 0.05 }))).get(hex);
  const g = new THREE.Group();
  g.add(meshOf([place(cushion(0.44, 0.045, 0.42, 0.6, 0.02), 0, 0.46, 0), place(cushion(0.42, 0.36, 0.04, 0.6, 0.02), 0, 0.72, -0.2, -0.14)], m));
  const L = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(place(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6), sx * 0.18, 0.23, sz * 0.17, sz * 0.06, 0, -sx * 0.06));
  g.add(meshOf(L, steelMat()));
  return g;
}
// a made (or unmade) bunk mattress with a pillow and a rumpled blanket
export function mattress(w, d, blanketHex, rot = 0) {
  const g = new THREE.Group();
  g.add(meshOf([cushion(w, 0.16, d, 0.3, 0.05)], fabricMat(0xe8e4da, rot)));
  const pl = new THREE.Mesh(cushion(0.5, 0.1, 0.34, 1.0, 0.04), fabricMat(0xf0ece4, rot)); pl.position.set(0, 0.11, -d / 2 + 0.24); g.add(pl);
  const bl = cushion(w + 0.04, 0.05, d * 0.62, 0.9, 0.02); { const p = bl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 9 + p.getZ(i) * 4) * 0.02 * (0.5 + rot)); bl.computeVertexNormals(); }
  const b = new THREE.Mesh(bl, fabricMat(blanketHex, rot)); b.position.set(0, 0.1, d * 0.17); g.add(b);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
