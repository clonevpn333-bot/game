// Hand-painted surfaces for everything that doesn't have a photo texture.
// The faces are painted; so is the rest of the world now: brush strokes, worn edges, grain, weave, scratches.
// Grey-scale sheets multiplied by each material's own colour (so colours and lighting stay what they were),
// plus the same sheet as a faint bump so the strokes catch the light.
import { THREE, G } from './core.js';

const SZ = 256;
function sheet(draw) {
  const c = document.createElement('canvas'); c.width = c.height = SZ; const x = c.getContext('2d');
  draw(x);
  // keep the average bright so nothing gets darker than it was, and make it tile (wrap the edges)
  const im = x.getImageData(0, 0, SZ, SZ), d = im.data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i];
  const k = 238 / (sum / (d.length / 4));
  for (let i = 0; i < d.length; i += 4) { const v = Math.min(255, d[i] * k); d[i] = d[i + 1] = d[i + 2] = v; }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return t;
}
let seed = 9;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// a stroke that wraps around the tile edges
function stroke(x, px, py, len, w, ang, shade, a) {
  for (const ox of [-SZ, 0, SZ]) for (const oy of [-SZ, 0, SZ]) {
    x.save(); x.translate(px + ox, py + oy); x.rotate(ang); x.globalAlpha = a; x.fillStyle = `rgb(${shade},${shade},${shade})`;
    x.beginPath(); x.ellipse(0, 0, len / 2, w / 2, 0, 0, Math.PI * 2); x.fill(); x.restore();
  }
}
const KINDS = {
  // painted plaster, plastic, panels: soft loaded-brush strokes in two directions, a little mottling
  paint: () => sheet((x) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, SZ, SZ);
    for (let i = 0; i < 260; i++) stroke(x, rnd() * SZ, rnd() * SZ, 30 + rnd() * 70, 6 + rnd() * 14, (rnd() < 0.7 ? 0.15 : 1.6) + (rnd() - 0.5) * 0.4, 180 + rnd() * 75 | 0, 0.18);
    for (let i = 0; i < 400; i++) stroke(x, rnd() * SZ, rnd() * SZ, 3 + rnd() * 6, 2 + rnd() * 3, rnd() * 3, 150 + rnd() * 60 | 0, 0.12); }),
  // metal: brushed streaks, scratches, darker grime in patches
  metal: () => sheet((x) => { x.fillStyle = '#d0d0d0'; x.fillRect(0, 0, SZ, SZ);
    for (let i = 0; i < 500; i++) stroke(x, rnd() * SZ, rnd() * SZ, 40 + rnd() * 120, 1 + rnd() * 2, 0.02 * (rnd() - 0.5), 170 + rnd() * 85 | 0, 0.2);
    for (let i = 0; i < 40; i++) stroke(x, rnd() * SZ, rnd() * SZ, 8 + rnd() * 30, 1, rnd() * 3, 255, 0.5);
    for (let i = 0; i < 30; i++) stroke(x, rnd() * SZ, rnd() * SZ, 30 + rnd() * 60, 20 + rnd() * 40, rnd() * 3, 120, 0.06); }),
  // cloth: a weave under loose strokes
  fabric: () => sheet((x) => { x.fillStyle = '#d4d4d4'; x.fillRect(0, 0, SZ, SZ);
    for (let y = 0; y < SZ; y += 4) { x.fillStyle = `rgba(255,255,255,${0.12 + rnd() * 0.08})`; x.fillRect(0, y, SZ, 2); }
    for (let xx = 0; xx < SZ; xx += 4) { x.fillStyle = `rgba(0,0,0,${0.06 + rnd() * 0.05})`; x.fillRect(xx, 0, 2, SZ); }
    for (let i = 0; i < 160; i++) stroke(x, rnd() * SZ, rnd() * SZ, 30 + rnd() * 60, 10 + rnd() * 20, rnd() * 3, 150 + rnd() * 100 | 0, 0.1); }),
  // wood: long grain lines, knots
  wood: () => sheet((x) => { x.fillStyle = '#cccccc'; x.fillRect(0, 0, SZ, SZ);
    for (let i = 0; i < 90; i++) { const y = rnd() * SZ, sh = 130 + rnd() * 110 | 0; x.strokeStyle = `rgba(${sh},${sh},${sh},0.35)`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= SZ; xx += 16) x.lineTo(xx, y + Math.sin(xx * 0.03 + i) * 3); x.stroke(); }
    for (let i = 0; i < 4; i++) stroke(x, rnd() * SZ, rnd() * SZ, 14, 8, 0, 110, 0.4); }),
  // skin and soft things: gentle blotches, no lines
  soft: () => sheet((x) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, SZ, SZ);
    for (let i = 0; i < 160; i++) stroke(x, rnd() * SZ, rnd() * SZ, 20 + rnd() * 50, 20 + rnd() * 50, rnd() * 3, 175 + rnd() * 80 | 0, 0.1); }),
};
// box faces: the same strokes framed by a worn, darker edge and a light bevel line, like a painted prop
function framed(kind) {
  const src = (cache[kind] || (cache[kind] = KINDS[kind]())).image;
  const c = document.createElement('canvas'); c.width = c.height = SZ; const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const e = SZ * 0.07;
  for (const [x0, y0, w, h, gx0, gy0, gx1, gy1] of [[0, 0, SZ, e, 0, 0, 0, e], [0, SZ - e, SZ, e, 0, SZ, 0, SZ - e], [0, 0, e, SZ, 0, 0, e, 0], [SZ - e, 0, e, SZ, SZ, 0, SZ - e, 0]]) {
    const g = x.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, 'rgba(40,40,40,0.55)'); g.addColorStop(1, 'rgba(40,40,40,0)'); x.fillStyle = g; x.fillRect(x0, y0, w, h);
  }
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 3; x.strokeRect(e * 0.55, e * 0.55, SZ - e * 1.1, SZ - e * 1.1);
  for (let i = 0; i < 40; i++) { const side = i % 4, k = rnd() * SZ, len = 6 + rnd() * 20; x.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.25})`; if (side === 0) x.fillRect(k, 1, len, 2); else if (side === 1) x.fillRect(k, SZ - 3, len, 2); else if (side === 2) x.fillRect(1, k, 2, len); else x.fillRect(SZ - 3, k, 2, len); }   // chipped edges
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
}
const cache = {};
function tex(kind, rep, isBox) {
  if (isBox) { const k = 'F' + kind; return cache[k] || (cache[k] = framed(kind)); }
  const key = kind + rep; if (cache[key]) return cache[key];
  const base = cache[kind] || (cache[kind] = KINDS[kind]());
  const t = rep === 1 ? base : base.clone(); t.repeat.set(rep, rep); t.needsUpdate = true;
  return (cache[key] = t);
}
const hsl = {};
function kindOf(m, mesh) {
  if (m.userData.paintKind) return m.userData.paintKind;
  if (mesh.userData.skin || /skin|hand|neck|ear/i.test(mesh.name)) return 'soft';
  if (m.metalness > 0.4) return 'metal';
  m.color.getHSL(hsl);
  if (hsl.h > 0.04 && hsl.h < 0.12 && hsl.s > 0.25 && hsl.l < 0.55) return 'wood';
  if (m.roughness > 0.88) return 'fabric';
  return 'paint';
}
const box = new THREE.Box3(), size = new THREE.Vector3();
function paintMesh(o) {
  const list = Array.isArray(o.material) ? o.material : [o.material];
  for (const m of list) {
    if (!m || m.userData.painted || m.map || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) continue;
    m.userData.painted = true;
    if (m.transparent || m.userData.noPaint || m.vertexColors || (m.emissive && m.emissiveIntensity > 0.3 && m.emissive.getHex() !== 0)) continue;
    // repeat by size so a wall isn't one giant smear and a cup isn't one dot
    let rep = 1;
    if (o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).getSize(size); size.multiply(o.scale); const s = Math.max(size.x, size.y, size.z); rep = s > 6 ? 4 : s > 2.5 ? 2 : 1; }
    // a plain box with 0-1 UVs per face (props, furniture, panels) gets framed edges; big ones (walls, floors) don't
    const gt = o.geometry && o.geometry.type, isBox = (gt === 'BoxGeometry' || gt === 'RoundedBoxGeometry') && rep <= 2;
    const k = kindOf(m, o), t = tex(k, rep, isBox);
    m.map = t;
    if (m.isMeshStandardMaterial || m.isMeshPhongMaterial) { m.bumpMap = t; m.bumpScale = k === 'metal' ? 0.6 : 1.2; }
    m.needsUpdate = true;
  }
}
// paints whatever is new in the world (cheap: each material is only looked at once)
export function paintWorld(root = G.world) {
  if (!root) return;
  root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.noPaint) paintMesh(o); });
}
let acc = 0, lastN = -1;
export function paintTick(dt) {
  acc += dt; const n = G.world ? G.world.children.length : 0;
  if (acc > 1.5 || n !== lastN) { acc = 0; lastN = n; paintWorld(); if (G.vmScene) paintWorld(G.vmScene); }
}
