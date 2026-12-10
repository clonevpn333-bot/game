// Ship interior kit: a modelled wall module (kick plate, pilasters, framed panels, handrail, slanted
// cove to the ceiling) whose painted texture lines up with its relief, plus floor and ceiling sets.
// Every surface gets albedo + normal (derived from a painted height map) + roughness.
import { THREE, G } from './core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { grime } from './phototex.js';

const R = Math.random;
function cv(n) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
// height canvas -> tangent-space normal map
function normalFrom(hc, strength = 3) {
  const n = hc.width, src = hc.getContext('2d').getImageData(0, 0, n, n).data;
  const [c, x] = cv(n), out = x.createImageData(n, n), d = out.data;
  const h = (i, j) => src[(((j + n) % n) * n + ((i + n) % n)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (h(i + 1, j) - h(i - 1, j)) * strength, dy = (h(i, j + 1) - h(i, j - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  x.putImageData(out, 0, 0); return tex(c, false);
}
function noise(x, n, amt, alpha = 1) {
  const im = x.getImageData(0, 0, n, n), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = (R() - 0.5) * amt; d[i] += v; d[i + 1] += v; d[i + 2] += v; if (alpha !== 1) d[i + 3] *= alpha; }
  x.putImageData(im, 0, 0);
}
function blob(x, px, py, r, col) { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
function stripes(x, X, Y, W, H, s = 18) {
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.fillStyle = '#d6a21a'; x.fillRect(X, Y, W, H); x.fillStyle = '#1d1d1d';
  for (let i = -H; i < W + H; i += s * 2) { x.beginPath(); x.moveTo(X + i, Y + H); x.lineTo(X + i + s, Y + H); x.lineTo(X + i + s + H, Y); x.lineTo(X + i + H, Y); x.fill(); }
  x.restore();
}
function scratches(x, n, X, Y, W, H, col) { x.strokeStyle = col; for (let i = 0; i < n; i++) { x.lineWidth = 0.6 + R(); const px = X + R() * W, py = Y + R() * H, a = (R() - 0.5) * 0.6, l = 6 + R() * 40; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } }

// ---------------- wall module ----------------
// local space: x in [-S/2, S/2], y in [0, H], +z faces into the room. UV = (x/S + .5, y/H)
export const WALL = { kick: 0.32, rail1: 1.0, hand: 1.1, rail2: 2.3, cove: 2.85, stile: 0.24 };
let WALLSET = null;
export function wallSet(S, H) {
  if (WALLSET && WALLSET.H === H) return WALLSET;   // cached per height: the Cradle is taller than the Odysseys
  const N = G.quality === 'low' ? 512 : 1024, W = WALL;
  const px = (m) => (m / S + 0.5) * N, py = (m) => (1 - m / H) * N;            // metres -> pixels
  const rect = (x0, x1, y0, y1) => [px(x0), py(y1), px(x1) - px(x0), py(y0) - py(y1)];
  // ---- height map (0 = deep, 255 = proud)
  const [hc, h] = cv(N);
  h.fillStyle = '#6a6a6a'; h.fillRect(0, 0, N, N);
  const panels = [];
  for (const side of [-1, 1]) {
    const xa = side < 0 ? -S / 2 + W.stile : 0.05, xb = side < 0 ? -0.05 : S / 2 - W.stile;
    panels.push([xa, xb, W.kick, W.rail1], [xa, xb, W.rail1 + 0.03, W.rail2], [xa, xb, W.rail2 + 0.03, W.cove]);
  }
  for (const [x0, x1, y0, y1] of panels) {
    h.fillStyle = '#5a5a5a'; h.fillRect(...rect(x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03));   // recessed field
    h.strokeStyle = '#202020'; h.lineWidth = N / 400; h.strokeRect(...rect(x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03));
    h.strokeStyle = '#9a9a9a'; h.lineWidth = N / 260; h.strokeRect(...rect(x0 + 0.06, x1 - 0.06, y0 + 0.06, y1 - 0.06)); // raised lip
    for (const [rx, ry] of [[x0 + 0.08, y0 + 0.08], [x1 - 0.08, y0 + 0.08], [x0 + 0.08, y1 - 0.08], [x1 - 0.08, y1 - 0.08]]) { h.fillStyle = '#d0d0d0'; h.beginPath(); h.arc(px(rx), py(ry), N / 220, 0, 7); h.fill(); }
  }
  // inset access hatch with a handle on the left mid panel; vent grille on the right lower panel
  h.fillStyle = '#3a3a3a'; h.fillRect(...rect(-1.4, -0.5, 1.35, 2.05)); h.fillStyle = '#585858'; h.fillRect(...rect(-1.37, -0.53, 1.38, 2.02));
  h.fillStyle = '#c8c8c8'; h.fillRect(...rect(-0.68, -0.6, 1.55, 1.85));
  for (let k = 0; k < 9; k++) { h.fillStyle = '#151515'; h.fillRect(...rect(0.35, 1.55, 0.45 + k * 0.055, 0.475 + k * 0.055)); }
  // control box on the right mid panel
  h.fillStyle = '#b5b5b5'; h.fillRect(...rect(0.9, 1.45, 1.4, 1.95)); h.fillStyle = '#909090'; h.fillRect(...rect(0.95, 1.4, 1.45, 1.9));
  // seams between modules and at the cove
  h.fillStyle = '#101010'; h.fillRect(0, py(W.cove) - 2, N, 4); h.fillRect(0, py(W.kick) - 2, N, 3);
  noise(h, N, 10);
  // ---- albedo
  const [ac, a] = cv(N);
  a.fillStyle = '#9ba2ab'; a.fillRect(0, 0, N, N);
  const tones = ['#a3aab3', '#959ca6', '#a9afb6', '#8f969f', '#9fa6ae', '#98a0a8'];
  panels.forEach((p, i) => { a.fillStyle = tones[i % tones.length]; a.fillRect(...rect(p[0] + 0.03, p[1] - 0.03, p[2] + 0.03, p[3] - 0.03)); });
  // pilasters + rails darker, a coloured deck band
  a.fillStyle = '#6d747d'; a.fillRect(...rect(-S / 2, -S / 2 + W.stile, W.kick, W.cove)); a.fillRect(...rect(S / 2 - W.stile, S / 2, W.kick, W.cove)); a.fillRect(...rect(-0.05, 0.05, W.kick, W.cove));
  a.fillStyle = '#5f666f'; a.fillRect(...rect(-S / 2, S / 2, W.rail1, W.rail1 + 0.03)); a.fillRect(...rect(-S / 2, S / 2, W.rail2, W.rail2 + 0.03));
  a.fillStyle = '#2f6f9a'; a.fillRect(...rect(-S / 2, S / 2, W.rail2 - 0.12, W.rail2 - 0.04));
  // kick plate with hazard band
  a.fillStyle = '#3b4047'; a.fillRect(...rect(-S / 2, S / 2, 0, W.kick)); stripes(a, ...rect(-S / 2, S / 2, W.kick - 0.09, W.kick - 0.02), N / 60);
  // hatch, vent, control box
  a.fillStyle = '#7d848d'; a.fillRect(...rect(-1.37, -0.53, 1.38, 2.02)); a.fillStyle = '#c33'; a.fillRect(...rect(-0.68, -0.6, 1.55, 1.85));
  a.fillStyle = '#23272c'; for (let k = 0; k < 9; k++) a.fillRect(...rect(0.35, 1.55, 0.45 + k * 0.055, 0.475 + k * 0.055));
  a.fillStyle = '#4a5058'; a.fillRect(...rect(0.95, 1.4, 1.45, 1.9));
  for (let k = 0; k < 3; k++) { a.fillStyle = ['#3f3', '#fc3', '#f43'][k]; a.beginPath(); a.arc(px(1.05 + k * 0.12), py(1.8), N / 220, 0, 7); a.fill(); }
  a.fillStyle = '#20242a'; a.fillRect(...rect(1.0, 1.35, 1.5, 1.68));
  // cove (slanted top) lighter
  a.fillStyle = '#b4bac1'; a.fillRect(...rect(-S / 2, S / 2, W.cove, H));
  // stencils
  a.fillStyle = 'rgba(30,32,36,0.8)'; a.font = `bold ${N / 34}px monospace`;
  a.fillText('O9 · DECK', px(-1.62), py(2.55)); a.fillText('ACCESS 12-B', px(-1.36), py(2.2));
  a.font = `bold ${N / 48}px monospace`; a.fillText('PRESSURE VESSEL · DO NOT DRILL', px(0.22), py(2.55));
  a.fillText('LIFE SUPPORT LOOP C', px(0.35), py(1.12) + N / 60);
  // wear: grime low down, streaks under the vent, scuffs at hand height, edge wear
  for (let i = 0; i < 26; i++) blob(a, R() * N, py(R() * 0.9), 20 + R() * 70, 'rgba(45,40,32,0.16)');
  for (let i = 0; i < 18; i++) { const sx = px(0.35 + R() * 1.2); a.fillStyle = 'rgba(40,36,30,0.12)'; a.fillRect(sx, py(0.45), 1 + R() * 3, N * (0.05 + R() * 0.08)); }
  scratches(a, 160, 0, py(1.45), N, py(0.8) - py(1.45), 'rgba(235,238,240,0.22)');
  scratches(a, 60, 0, 0, N, N, 'rgba(20,20,20,0.18)');
  for (let i = 0; i < 40; i++) blob(a, R() * N, R() * N, 10 + R() * 40, 'rgba(255,255,255,0.04)');
  noise(a, N, 14);
  // ---- roughness (painted from grime + scratches)
  const [rc, r] = cv(N);
  r.fillStyle = '#7a7a7a'; r.fillRect(0, 0, N, N);
  r.fillStyle = '#9c9c9c'; r.fillRect(...rect(-S / 2, S / 2, 0, W.kick));
  r.fillStyle = '#505050'; r.fillRect(...rect(-S / 2, S / 2, W.cove, H));
  for (let i = 0; i < 30; i++) blob(r, R() * N, py(R() * 1.2), 30 + R() * 80, 'rgba(200,200,200,0.25)');
  scratches(r, 120, 0, py(1.45), N, py(0.8) - py(1.45), 'rgba(40,40,40,0.5)');
  noise(r, N, 30);

  const map = tex(ac, true), normalMap = normalFrom(hc, 6), roughnessMap = tex(rc, false);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0.45, normalScale: new THREE.Vector2(1.4, 1.4) });
  grime(mat, 'bb_wall', { scale: 1 / 2.4, amt: 1 });   // painted rust, peel and handprints over the modelled panels

  // ---- geometry, with UVs projected from (x, y) so the paint lines up with the relief
  const parts = [];
  const box = (w, hh, d, x, y, z) => { const g = new THREE.BoxGeometry(w, hh, d); g.translate(x, y, z); parts.push(g); };
  parts.push(new THREE.PlaneGeometry(S, H).translate(0, H / 2, 0));
  box(S, W.kick, 0.1, 0, W.kick / 2, 0.05);                                       // kick plate
  const sh = W.cove - W.kick;
  box(W.stile, sh, 0.08, -S / 2 + W.stile / 2, W.kick + sh / 2, 0.04);             // pilasters (half on each module)
  box(W.stile, sh, 0.08, S / 2 - W.stile / 2, W.kick + sh / 2, 0.04);
  box(0.1, sh, 0.04, 0, W.kick + sh / 2, 0.02);
  box(S, 0.03, 0.05, 0, W.rail1 + 0.015, 0.025); box(S, 0.03, 0.05, 0, W.rail2 + 0.015, 0.025);   // rails
  box(0.55, 0.55, 0.06, 1.175, 1.675, 0.03);                                       // control box
  // cove: a slanted plate from the top of the wall to the ceiling
  // on a tall wall the cove stays a strip at the very top, with a plain upper wall and a second rail between
  const cv0 = new THREE.BufferGeometry(), y0 = Math.max(W.cove, H - 0.7), z0 = 0.06, y1 = H, z1 = 0.5;
  if (y0 > W.cove + 0.2) { box(S, 0.05, 0.08, 0, W.cove + 0.025, 0.04); box(S, 0.05, 0.08, 0, y0 - 0.025, 0.04); for (const sx of [-1, 1]) box(W.stile, y0 - W.cove, 0.08, sx * (S / 2 - W.stile / 2), (W.cove + y0) / 2, 0.04); }
  cv0.setAttribute('position', new THREE.Float32BufferAttribute([-S / 2, y0, z0, S / 2, y0, z0, S / 2, y1, z1, -S / 2, y0, z0, S / 2, y1, z1, -S / 2, y1, z1], 3));
  cv0.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); cv0.computeVertexNormals(); parts.push(cv0);
  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / S + 0.5; uv[i * 2 + 1] = p.getY(i) / H; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  // handrail + brackets (separate, plain metal)
  const rail = mergeGeometries([
    new THREE.CylinderGeometry(0.028, 0.028, S * 0.92, 10).rotateZ(Math.PI / 2).translate(0, W.hand, 0.15),
    new THREE.BoxGeometry(0.05, 0.05, 0.15).translate(-1.3, W.hand, 0.075), new THREE.BoxGeometry(0.05, 0.05, 0.15).translate(1.3, W.hand, 0.075),
  ].map((g) => g.toNonIndexed()));
  // cable tray under the cove
  // cable tray under the cove: three runs of conduit, held off the wall on brackets, with clamps and junction boxes
  const tg = [0, 1, 2].map((k) => new THREE.CylinderGeometry(0.035 - k * 0.008, 0.035 - k * 0.008, S, 8).rotateZ(Math.PI / 2).translate(0, W.cove - 0.12 - k * 0.07, 0.2 + k * 0.03).toNonIndexed());
  for (const bx of [-1.2, 1.2]) {
    tg.push(new THREE.BoxGeometry(0.04, 0.26, 0.03).translate(bx, W.cove - 0.19, 0.015).toNonIndexed());                        // wall strap
    for (let k = 0; k < 3; k++) tg.push(new THREE.BoxGeometry(0.03, 0.02, 0.24 + k * 0.03).translate(bx, W.cove - 0.12 - k * 0.07 - 0.04 + k * 0.008, 0.12 + k * 0.015).toNonIndexed());   // arms
    for (let k = 0; k < 3; k++) tg.push(new THREE.CylinderGeometry(0.045 - k * 0.008, 0.045 - k * 0.008, 0.035, 8).rotateZ(Math.PI / 2).translate(bx, W.cove - 0.12 - k * 0.07, 0.2 + k * 0.03).toNonIndexed());   // clamps
  }
  tg.push(new THREE.BoxGeometry(0.16, 0.14, 0.08).translate(0.35, W.cove - 0.2, 0.26).toNonIndexed());                              // junction box
  const tray = mergeGeometries(tg);
  return (WALLSET = { geo, mat, rail, tray, H });
}

// ---------------- floor: four worn tread plates per cell, bolted seams ----------------
let FLOOR = null;
export function floorSet() {
  if (FLOOR) return FLOOR;
  const N = G.quality === 'low' ? 512 : 1024, q = N / 2;
  const [hc, h] = cv(N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N);
  const [ac, a] = cv(N); a.fillStyle = '#5b6168'; a.fillRect(0, 0, N, N);
  const [rc, r] = cv(N); r.fillStyle = '#6a6a6a'; r.fillRect(0, 0, N, N);
  const step = N / 36;
  for (let j = 0; j < 36; j++) for (let i = 0; i < 36; i++) {
    const cx = (i + 0.5) * step, cy = (j + 0.5) * step, rot = (i + j) % 2 ? 0.75 : -0.75;
    for (const [ctx, col] of [[h, '#c8c8c8'], [a, 'rgba(150,158,166,0.55)']]) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, step * 0.38, step * 0.1, 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  for (const ctx of [h, a]) { ctx.fillStyle = ctx === h ? '#141414' : '#22262b'; ctx.fillRect(q - 3, 0, 6, N); ctx.fillRect(0, q - 3, N, 6); ctx.fillRect(0, 0, N, 3); ctx.fillRect(0, 0, 3, N); }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (const [bx, by] of [[0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94], [0.5, 0.06], [0.5, 0.94]]) {
    const X = (i + bx) * q, Y = (j + by) * q; h.fillStyle = '#e0e0e0'; h.beginPath(); h.arc(X, Y, N / 160, 0, 7); h.fill(); a.fillStyle = '#8a9097'; a.beginPath(); a.arc(X, Y, N / 160, 0, 7); a.fill();
  }
  // worn walking path down the middle, dirt in the corners
  const g = a.createLinearGradient(0, 0, N, 0); g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(0.3, 'rgba(255,255,255,0.05)'); g.addColorStop(0.7, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
  a.fillStyle = g; a.fillRect(0, 0, N, N);
  for (let i = 0; i < 30; i++) blob(a, R() * N, R() * N, 20 + R() * 90, 'rgba(30,26,20,0.14)');
  scratches(a, 220, 0, 0, N, N, 'rgba(220,225,230,0.12)');
  for (let i = 0; i < 30; i++) blob(r, R() * N, R() * N, 30 + R() * 90, 'rgba(30,30,30,0.3)');
  scratches(r, 200, 0, 0, N, N, 'rgba(20,20,20,0.5)');
  noise(h, N, 8); noise(a, N, 16); noise(r, N, 30);
  const mat = new THREE.MeshStandardMaterial({ map: tex(ac, true), normalMap: normalFrom(hc, 5), roughnessMap: tex(rc, false), roughness: 1, metalness: 0.6, normalScale: new THREE.Vector2(1.2, 1.2) });
  return (FLOOR = { mat });
}

// ---------------- ceiling: coffered panels around a recessed light trough ----------------
let CEIL = null;
export function ceilSet() {
  if (CEIL) return CEIL;
  const N = G.quality === 'low' ? 256 : 512;
  const [hc, h] = cv(N); h.fillStyle = '#7a7a7a'; h.fillRect(0, 0, N, N);
  const [ac, a] = cv(N); a.fillStyle = '#4f555d'; a.fillRect(0, 0, N, N);
  const cell = N / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    h.fillStyle = '#5c5c5c'; h.fillRect(i * cell + 6, j * cell + 6, cell - 12, cell - 12);
    h.strokeStyle = '#a0a0a0'; h.lineWidth = 3; h.strokeRect(i * cell + 12, j * cell + 12, cell - 24, cell - 24);
    a.fillStyle = (i + j) % 2 ? '#585e66' : '#535961'; a.fillRect(i * cell + 6, j * cell + 6, cell - 12, cell - 12);
  }
  for (let k = 0; k < 10; k++) { h.fillStyle = '#202020'; h.fillRect(N * 0.06, N * 0.06 + k * 6, cell * 0.8, 3); a.fillStyle = '#25292e'; a.fillRect(N * 0.06, N * 0.06 + k * 6, cell * 0.8, 3); }
  for (let i = 0; i < 20; i++) blob(a, R() * N, R() * N, 10 + R() * 40, 'rgba(20,18,15,0.2)');
  noise(h, N, 8); noise(a, N, 14);
  const mat = new THREE.MeshStandardMaterial({ map: tex(ac, true), normalMap: normalFrom(hc, 4), roughness: 0.75, metalness: 0.35 });
  grime(mat, 'bb_ceiling', { scale: 1 / 3, amt: 0.7 });
  return (CEIL = { mat });
}

// structural ribs: painted steel with rivet rows, plate seams, chipped paint and rust run-off, bolted collars
// up the height and a base plate, so the tall columns between wall panels read as heavy structure, not blank boxes
let RIBSET = null;
export function ribSet(H) {
  if (RIBSET && RIBSET.H === H) return RIBSET;
  const w = 64, h = 160, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#6a6c6a'; x.fillRect(0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(im, 0, 0);
  x.fillStyle = 'rgba(30,30,30,0.55)'; x.fillRect(0, 0, 3, h); x.fillRect(w - 3, 0, 3, h); x.fillRect(0, 78, w, 3);   // edges, a plate seam
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(3, 0, 2, h); x.fillRect(0, 81, w, 1);
  for (let y = 6; y < h; y += 12) for (const rx of [8, w - 10]) {   // rivets
    x.fillStyle = 'rgba(20,20,20,0.6)'; x.fillRect(rx + 1, y + 1, 3, 3); x.fillStyle = 'rgba(200,200,190,0.5)'; x.fillRect(rx, y, 3, 3);
  }
  for (let i = 0; i < 9; i++) {   // chipped paint
    x.fillStyle = `rgba(${60 + Math.random() * 40},${40 + Math.random() * 20},30,0.5)`; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 4);
  }
  for (let i = 0; i < 5; i++) {   // rust running down from the rivets and the seam
    const sx = 6 + Math.random() * (w - 12), sy = Math.random() * h, g = x.createLinearGradient(0, sy, 0, sy + 40);
    g.addColorStop(0, 'rgba(120,60,30,0.45)'); g.addColorStop(1, 'rgba(120,60,30,0)'); x.fillStyle = g; x.fillRect(sx, sy, 2 + Math.random() * 3, 40);
  }
  const map = tex(c, true); map.magFilter = THREE.NearestFilter; map.repeat.set(1, Math.max(1, Math.round(H / 1.6)));
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.25, color: 0xffffff });
  const parts = [new THREE.BoxGeometry(0.42, H, 0.42).translate(0, H / 2, 0), new THREE.BoxGeometry(0.54, 0.12, 0.54).translate(0, 0.06, 0)];   // the column, a base plate
  for (let y = 1.6; y < H - 0.3; y += 1.6) parts.push(new THREE.BoxGeometry(0.47, 0.07, 0.47).translate(0, y, 0));   // bolted collars
  parts.push(new THREE.BoxGeometry(0.5, 0.18, 0.5).translate(0, H - 0.09, 0));   // the cap where it meets the ceiling
  const geo = mergeGeometries(parts.map((g) => g.toNonIndexed()));
  grime(mat, 'bb_wall', { scale: 1 / 1.8, amt: 0.7 });
  return (RIBSET = { geo, mat, H });
}
