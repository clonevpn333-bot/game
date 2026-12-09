// The Waldron garage, the old capsules and Cook's control room: textures and props.
// Everything is drawn on canvases at load, so it ships inside the one HTML file.
import { THREE } from './core.js';
import { P as PROP } from './clutter.js';

const PI2 = Math.PI * 2;
const cache = {};
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function T(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
// small seeded random, so the garage looks the same every time
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
// per-pixel noise: grit in concrete, pores in block, weave in fabric
function grain(x, w, h, amt, r, mono = true) {
  const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; if (mono) { d[i] += n; d[i + 1] += n; d[i + 2] += n; } else { d[i] += n; d[i + 1] += (r() - 0.5) * amt; d[i + 2] += (r() - 0.5) * amt; } }
  x.putImageData(id, 0, 0);
}
// soft round stains
function blot(x, w, h, n, col, rMin, rMax, aMax, r) {
  for (let i = 0; i < n; i++) {
    const px = r() * w, py = r() * h, rad = rMin + r() * (rMax - rMin), a = r() * aMax;
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.fillRect(px + ox - rad, py + oy - rad, rad * 2, rad * 2);
    }
  }
}
function crack(x, x0, y0, len, r, col = 'rgba(30,28,24,0.55)') {
  x.strokeStyle = col; x.lineWidth = 1; x.beginPath(); x.moveTo(x0, y0);
  let a = r() * PI2, px = x0, py = y0;
  for (let i = 0; i < len; i++) { a += (r() - 0.5) * 0.9; px += Math.cos(a) * 4; py += Math.sin(a) * 4; x.lineTo(px, py); }
  x.stroke();
}

// ---------- textures ----------
// painted concrete block (CMU), 16" x 8" in running bond. One tile = 4 blocks x 8 courses = 1.6 m square.
export function cmuTex() {
  if (cache.cmu) return cache.cmu;
  const r = rng(11), c = cv(512, 512), b = cv(512, 512), x = c.getContext('2d'), y = b.getContext('2d');
  x.fillStyle = '#8f897e'; x.fillRect(0, 0, 512, 512); y.fillStyle = '#2a2a2a'; y.fillRect(0, 0, 512, 512);   // painted mortar: same paint, just sunk in shadow
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 64 : 0;
    for (let k = -1; k < 5; k++) {
      const bx = k * 128 + off, by = row * 64, v = 170 + (r() - 0.5) * 16;
      x.fillStyle = `rgb(${v | 0},${(v - 4) | 0},${(v - 12) | 0})`; x.fillRect(bx + 3, by + 3, 122, 58);
      y.fillStyle = '#c0c0c0'; y.fillRect(bx + 4, by + 4, 120, 56); y.fillStyle = '#9a9a9a'; y.fillRect(bx + 3, by + 3, 122, 58); y.fillStyle = '#c4c4c4'; y.fillRect(bx + 5, by + 5, 118, 54);
      // the paint pools a little at the edges of each block
      x.fillStyle = 'rgba(255,255,250,0.10)'; x.fillRect(bx + 3, by + 3, 122, 2); x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(bx + 3, by + 58, 122, 3); x.fillRect(bx + 122, by + 3, 3, 58);
    }
  }
  grain(x, 512, 512, 20, r); grain(y, 512, 512, 70, r);
  // pores in the block: little pits that the paint didn't fill
  for (let i = 0; i < 3200; i++) { const px = r() * 512, py = r() * 512, s = 1 + r() * 2.2; x.fillStyle = `rgba(60,55,48,${0.25 + r() * 0.4})`; x.fillRect(px, py, s, s); y.fillStyle = '#202020'; y.fillRect(px, py, s, s); }
  blot(x, 512, 512, 26, '90,80,64', 20, 110, 0.16, r);    // old water marks and hand smudges
  blot(x, 512, 512, 10, '230,226,214', 30, 90, 0.08, r);   // touch-up paint that never matched
  const map = T(c), bump = T(b, 1, 1, false);
  return (cache.cmu = { map, bump });
}
// grime along the base of a wall: the darkest at the floor, with drips going up
export function grimeTex() {
  if (cache.grime) return cache.grime;
  const r = rng(5), c = cv(256, 128), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(40,32,24,0)'); g.addColorStop(0.65, 'rgba(40,32,24,0.18)'); g.addColorStop(1, 'rgba(30,24,18,0.62)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 26; i++) { const px = r() * 256, hh = 20 + r() * 70; const g2 = x.createLinearGradient(0, 128 - hh, 0, 128); g2.addColorStop(0, 'rgba(50,40,30,0)'); g2.addColorStop(1, `rgba(50,40,30,${0.1 + r() * 0.25})`); x.fillStyle = g2; x.fillRect(px, 128 - hh, 2 + r() * 6, hh); }
  return (cache.grime = T(c));
}
// poured garage slab: grit, blotches, hairline cracks, a saw-cut joint every 4 m
export function slabTex() {
  if (cache.slab) return cache.slab;
  const r = rng(3), c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = '#8b877e'; x.fillRect(0, 0, 512, 512);
  blot(x, 512, 512, 40, '60,56,50', 30, 160, 0.13, r); blot(x, 512, 512, 30, '200,196,186', 30, 120, 0.1, r);
  grain(x, 512, 512, 26, r);
  for (let i = 0; i < 1800; i++) { x.fillStyle = r() < 0.5 ? 'rgba(40,38,34,0.35)' : 'rgba(220,216,206,0.3)'; x.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  for (let i = 0; i < 7; i++) crack(x, r() * 512, r() * 512, 18 + r() * 40, r);
  x.fillStyle = 'rgba(30,28,24,0.7)'; x.fillRect(0, 0, 512, 3); x.fillRect(0, 0, 3, 512);
  const map = T(c, 2, 2), bump = T(c, 2, 2, false);
  return (cache.slab = { map, bump });
}
export function oilTex() {
  if (cache.oil) return cache.oil;
  const r = rng(17), c = cv(256, 256), x = c.getContext('2d');
  blot(x, 256, 256, 0, '0,0,0', 1, 2, 0, r);
  for (let i = 0; i < 14; i++) { const px = 128 + (r() - 0.5) * 120, py = 128 + (r() - 0.5) * 120, rad = 20 + r() * 60; const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(18,16,14,${0.3 + r() * 0.3})`); g.addColorStop(0.7, 'rgba(18,16,14,0.12)'); g.addColorStop(1, 'rgba(18,16,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  return (cache.oil = T(c));
}
// a white steel sectional door, four sections of raised panels, windows in the top row
export function doorTex() {
  if (cache.door) return cache.door;
  const r = rng(23), c = cv(1024, 512), b = cv(1024, 512), x = c.getContext('2d'), y = b.getContext('2d');
  x.fillStyle = '#d8d4c8'; x.fillRect(0, 0, 1024, 512); y.fillStyle = '#808080'; y.fillRect(0, 0, 1024, 512);
  for (let s = 0; s < 4; s++) {
    const sy = s * 128;
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, sy + 124, 1024, 4); y.fillStyle = '#202020'; y.fillRect(0, sy + 124, 1024, 4);
    for (let p = 0; p < 8; p++) {
      const px = p * 128 + 12, py = sy + 18;
      if (s === 0) { x.fillStyle = '#1a2436'; x.fillRect(px + 8, py + 8, 88, 72); x.fillStyle = 'rgba(120,150,200,0.25)'; x.fillRect(px + 12, py + 12, 30, 64); y.fillStyle = '#404040'; y.fillRect(px + 8, py + 8, 88, 72); continue; }
      x.fillStyle = '#e2ded2'; x.fillRect(px, py, 104, 88);
      x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(px, py, 104, 3); x.fillRect(px, py, 3, 88);
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(px, py + 85, 104, 3); x.fillRect(px + 101, py, 3, 88);
      y.fillStyle = '#d0d0d0'; y.fillRect(px + 3, py + 3, 98, 82);
    }
  }
  grain(x, 1024, 512, 8, r);
  const g = x.createLinearGradient(0, 380, 0, 512); g.addColorStop(0, 'rgba(70,60,45,0)'); g.addColorStop(1, 'rgba(70,60,45,0.45)'); x.fillStyle = g; x.fillRect(0, 380, 1024, 132);
  x.fillStyle = '#151515'; x.fillRect(0, 502, 1024, 10);
  const map = T(c), bump = T(b, 1, 1, false);
  return (cache.door = { map, bump });
}
// planks with grain and a couple of knots
export function woodTex(base = [150, 112, 70], seed = 7) {
  const key = 'wood' + base.join() + seed; if (cache[key]) return cache[key];
  const r = rng(seed), c = cv(256, 512), x = c.getContext('2d');
  for (let p = 0; p < 3; p++) {
    const x0 = p * 86, k = 0.85 + r() * 0.25;
    x.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; x.fillRect(x0, 0, 86, 512);
    for (let i = 0; i < 26; i++) {
      const lx = x0 + r() * 86, amp = 2 + r() * 5, f = 0.01 + r() * 0.02, ph = r() * 6;
      x.strokeStyle = `rgba(60,36,18,${0.12 + r() * 0.22})`; x.lineWidth = 0.6 + r() * 1.4; x.beginPath();
      for (let yy = 0; yy <= 512; yy += 8) { const xx = lx + Math.sin(yy * f + ph) * amp; if (yy) x.lineTo(xx, yy); else x.moveTo(xx, yy); }
      x.stroke();
    }
    if (r() < 0.8) { const kx = x0 + 20 + r() * 46, ky = r() * 512; x.fillStyle = 'rgba(70,40,20,0.6)'; x.beginPath(); x.ellipse(kx, ky, 4 + r() * 4, 9 + r() * 8, 0, 0, PI2); x.fill(); x.strokeStyle = 'rgba(70,40,20,0.35)'; x.beginPath(); x.ellipse(kx, ky, 9, 18, 0, 0, PI2); x.stroke(); }
    x.fillStyle = 'rgba(30,18,8,0.6)'; x.fillRect(x0 + 84, 0, 2, 512);
  }
  grain(x, 256, 512, 12, r);
  return (cache[key] = T(c));
}
export function pegboardTex() {
  if (cache.peg) return cache.peg;
  const r = rng(29), c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#8c6c4a'; x.fillRect(0, 0, 256, 256); grain(x, 256, 256, 14, r); blot(x, 256, 256, 8, '60,40,24', 20, 70, 0.15, r);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = '#24180e'; x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 2.4, 0, PI2); x.fill(); }
  return (cache.peg = T(c));
}
// a cardboard box side with packing tape and a marker label
export function boxTex(label, seed = 1) {
  const key = 'box' + label + seed; if (cache[key]) return cache[key];
  const r = rng(seed * 31 + label.length), c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#ad8656'; x.fillRect(0, 0, 256, 256); grain(x, 256, 256, 16, r);
  for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(80,56,30,0.12)'; x.fillRect(0, r() * 256, 256, 1); }
  blot(x, 256, 256, 6, '70,50,30', 20, 70, 0.2, r);
  x.fillStyle = 'rgba(214,190,140,0.75)'; x.fillRect(0, 0, 256, 34); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(0, 4, 256, 3);
  x.save(); x.translate(128, 140); x.rotate((r() - 0.5) * 0.12);
  x.fillStyle = '#141414'; x.font = 'bold 40px "Comic Sans MS", "Marker Felt", "Segoe Print", cursive'; x.textAlign = 'center'; x.fillText(label, 0, 0);
  x.restore();
  return (cache[key] = T(c));
}
function vcrTex() {
  if (cache.vcr) return cache.vcr;
  const c = cv(512, 96), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#3a3a3e'); g.addColorStop(1, '#1c1c1f'); x.fillStyle = g; x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#0a0a0a'; x.fillRect(40, 24, 220, 30); x.fillStyle = '#2a2a2c'; x.fillRect(44, 28, 212, 22);
  x.fillStyle = '#050805'; x.fillRect(300, 22, 110, 34); x.fillStyle = '#5dff7a'; x.font = 'bold 24px monospace'; x.fillText('12:00', 318, 48);
  x.fillStyle = '#d8d8d8'; x.font = 'bold 12px Arial'; x.fillText('VIDEOSTAR  HQ', 40, 80); x.font = '9px Arial'; x.fillText('4 HEAD · VHS', 160, 80);
  for (let i = 0; i < 5; i++) { x.fillStyle = '#56565a'; x.fillRect(426 + (i % 3) * 26, 26 + Math.floor(i / 3) * 26, 20, 12); }
  x.fillStyle = '#ff3a20'; x.beginPath(); x.arc(470, 78, 3, 0, PI2); x.fill();
  return (cache.vcr = T(c));
}
function tvBezelTex() {
  if (cache.bezel) return cache.bezel;
  const r = rng(41), c = cv(256, 220), x = c.getContext('2d');
  x.fillStyle = '#2b2824'; x.fillRect(0, 0, 256, 220); grain(x, 256, 220, 10, r);
  x.fillStyle = '#0c0c0c'; x.beginPath(); x.roundRect(12, 12, 190, 158, 18); x.fill();
  for (let i = 0; i < 9; i++) { x.fillStyle = '#151311'; x.fillRect(214, 20 + i * 9, 30, 4); }
  for (let i = 0; i < 4; i++) { x.fillStyle = '#4a4640'; x.beginPath(); x.arc(229, 130 + i * 20, 6, 0, PI2); x.fill(); }
  x.fillStyle = '#b8b2a6'; x.font = 'bold 13px Arial'; x.fillText('SONORA', 20, 196); x.font = '9px Arial'; x.fillText('TRINITONE  19"', 100, 196);
  return (cache.bezel = T(c));
}
function tarpTex() {
  if (cache.tarp) return cache.tarp;
  const r = rng(53), c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = '#5d6a72'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 4) { x.fillStyle = 'rgba(0,0,0,0.05)'; x.fillRect(i, 0, 2, 512); x.fillRect(0, i, 512, 2); }
  blot(x, 512, 512, 30, '30,34,38', 30, 120, 0.2, r); blot(x, 512, 512, 14, '150,140,120', 20, 80, 0.15, r);
  for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(20,24,28,${0.04 + r() * 0.08})`; x.lineWidth = 6 + r() * 14; x.beginPath(); const sx = r() * 512; x.moveTo(sx, 0); x.bezierCurveTo(sx + (r() - 0.5) * 80, 170, sx + (r() - 0.5) * 80, 340, sx + (r() - 0.5) * 60, 512); x.stroke(); }
  grain(x, 512, 512, 12, r);
  return (cache.tarp = T(c, 2, 1));
}
// quilted capsule insulation, diamond stitching
export function quiltTex() {
  if (cache.quilt) return cache.quilt;
  const r = rng(61), c = cv(256, 256), b = cv(256, 256), x = c.getContext('2d'), y = b.getContext('2d');
  x.fillStyle = '#cbc3ad'; x.fillRect(0, 0, 256, 256); y.fillStyle = '#909090'; y.fillRect(0, 0, 256, 256);
  for (let i = -4; i < 8; i++) for (let j = -4; j < 8; j++) {
    const cx = i * 64 + (j % 2 ? 32 : 0), cy = j * 32;
    const g = y.createRadialGradient(cx, cy, 2, cx, cy, 34); g.addColorStop(0, '#e0e0e0'); g.addColorStop(1, '#505050'); y.fillStyle = g;
    y.beginPath(); y.moveTo(cx, cy - 32); y.lineTo(cx + 32, cy); y.lineTo(cx, cy + 32); y.lineTo(cx - 32, cy); y.closePath(); y.fill();
    const g2 = x.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 34); g2.addColorStop(0, 'rgba(255,250,235,0.35)'); g2.addColorStop(1, 'rgba(60,50,30,0.25)'); x.fillStyle = g2;
    x.beginPath(); x.moveTo(cx, cy - 32); x.lineTo(cx + 32, cy); x.lineTo(cx, cy + 32); x.lineTo(cx - 32, cy); x.closePath(); x.fill();
  }
  x.strokeStyle = 'rgba(80,70,50,0.6)'; x.setLineDash([3, 3]); x.lineWidth = 1;
  for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 256, 256); x.stroke(); x.beginPath(); x.moveTo(i * 32, 256); x.lineTo(i * 32 + 256, 0); x.stroke(); }
  grain(x, 256, 256, 10, r); blot(x, 256, 256, 6, '100,80,50', 20, 60, 0.2, r);
  return (cache.quilt = { map: T(c, 6, 3), bump: T(b, 6, 3, false) });
}
export function gratingTex() {
  if (cache.grate) return cache.grate;
  const c = cv(128, 128), x = c.getContext('2d');
  x.fillStyle = '#2e2d2a'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = '#5c5a54'; x.fillRect(i * 16 + 2, j * 16 + 2, 12, 12); x.fillStyle = '#76736a'; x.fillRect(i * 16 + 2, j * 16 + 2, 12, 2); }
  return (cache.grate = T(c, 3, 4));
}
export function drywallTex(base = '#bcbfb6') {
  const key = 'dry' + base; if (cache[key]) return cache[key];
  const r = rng(71), c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256); grain(x, 256, 256, 8, r); blot(x, 256, 256, 10, '90,90,84', 20, 90, 0.08, r);
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(40,40,40,0.15)'; x.fillRect(r() * 256, 200 + r() * 50, 6 + r() * 30, 1.5); }   // chair scuffs
  return (cache[key] = T(c, 3, 1));
}
export function ceilTileTex() {
  if (cache.ctile) return cache.ctile;
  const r = rng(73), c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#d6d4cc'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) { x.fillStyle = 'rgba(90,86,80,0.35)'; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1); }
  blot(x, 256, 256, 3, '150,120,70', 20, 50, 0.25, r);    // a water stain, every office has one
  x.fillStyle = '#9a9890'; x.fillRect(0, 0, 256, 5); x.fillRect(0, 0, 5, 256);
  return (cache.ctile = T(c, 6, 4));
}
export function linoTex() {
  if (cache.lino) return cache.lino;
  const r = rng(79), c = cv(256, 256), x = c.getContext('2d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#a8a69a' : '#c8c4b4'; x.fillRect(i * 64, j * 64, 64, 64); }
  grain(x, 256, 256, 14, r); blot(x, 256, 256, 12, '60,60,50', 10, 50, 0.12, r);
  for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(i * 64, 0, 1, 256); x.fillRect(0, i * 64, 256, 1); }
  return (cache.lino = T(c, 6, 4));
}
function labelTex(text, bg = '#f2eee0', fg = '#202020', w = 256, h = 48) {
  const key = 'lab' + text + bg; if (cache[key]) return cache[key];
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `bold ${h * 0.5 | 0}px "Comic Sans MS", "Marker Felt", cursive`; x.textAlign = 'center'; x.fillText(text, w / 2, h * 0.68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (cache[key] = t);
}

// ---------- helpers ----------
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
function box(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function cyl(parent, rt, rb, h, mat, x, y, z, seg = 12, rx = 0, rz = 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; parent.add(m); return m; }
function plane(parent, w, h, mat, x, y, z, ry = 0, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; parent.add(m); return m; }
// a wall from (x0,z0) to (x1,z1), facing the side the room is on; uv scaled so the texture keeps real size
function wall(parent, tex, x0, z0, x1, z1, h, y0 = 0, tileM = 1.6, extra = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.PlaneGeometry(len, h); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / tileM, (uv.getY(i) * h + y0) / tileM);
  const m = new THREE.Mesh(g, std({ map: tex.map, bumpMap: tex.bump, bumpScale: 2.2, roughness: 0.92, side: THREE.DoubleSide, ...extra }));
  m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.receiveShadow = true; parent.add(m);
  return m;
}
function grimeStrip(parent, x0, z0, x1, z1, h = 0.75, inset = 0.01, nx = 0, nz = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0); const t = grimeTex().clone(); t.repeat.set(len / 2, 1); t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set((x0 + x1) / 2 + nx * inset, h / 2, (z0 + z1) / 2 + nz * inset); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.renderOrder = 1; parent.add(m); return m;
}

// ---------- the garage: x 4..12, z 4..12 ----------
export function buildGarage(set, L) {
  const ref = {};
  const r = rng(97);
  // the slab, and oil where Dad's car has been parked since 1980
  const slab = slabTex();
  plane(set, 8, 8, std({ map: slab.map, bumpMap: slab.bump, bumpScale: 1.2, roughness: 0.88 }), 8, 0, 8, 0, -Math.PI / 2);
  for (const [ox, oz, s] of [[6.4, 10.6, 1.4], [8.9, 10.2, 1.1], [7.6, 8.6, 0.9]]) { const o = plane(set, s, s, new THREE.MeshBasicMaterial({ map: oilTex(), transparent: true, depthWrite: false }), ox, 0.004, oz, r() * 3, -Math.PI / 2); o.rotation.z = r() * 6; o.receiveShadow = false; }
  // exposed joists under plywood
  const ply = woodTex([170, 140, 100], 3);
  const ceil = plane(set, 8, 8, std({ map: ply, roughness: 0.9 }), 8, 2.8, 8, 0, Math.PI / 2); ceil.material.map.repeat.set(3, 2);
  const joistM = std({ map: woodTex([160, 124, 80], 9), roughness: 0.85 });
  for (let i = 0; i < 13; i++) box(set, 0.05, 0.22, 8, joistM, 4.3 + i * 0.6, 2.69, 8).castShadow = false;
  // walls: painted block on three sides, the door wall around a sectional door
  const cmu = cmuTex();
  wall(set, cmu, 4, 4, 12, 4, 2.8); wall(set, cmu, 4, 4, 4, 12, 2.8); wall(set, cmu, 12, 4, 12, 12, 2.8);
  wall(set, cmu, 4, 12, 5.6, 12, 2.8); wall(set, cmu, 10.4, 12, 12, 12, 2.8); wall(set, cmu, 5.6, 12, 10.4, 12, 0.5, 2.3);
  grimeStrip(set, 4, 4, 12, 4, 0.8, 0.01, 0, 1); grimeStrip(set, 4, 4, 4, 12, 0.8, 0.01, 1, 0); grimeStrip(set, 12, 4, 12, 12, 0.8, 0.01, -1, 0);
  grimeStrip(set, 4, 12, 5.6, 12, 0.8, 0.01, 0, -1); grimeStrip(set, 10.4, 12, 12, 12, 0.8, 0.01, 0, -1);
  // block-to-slab: a dark cove where dirt collects
  const cove = std({ color: 0x3a342c, roughness: 1 });
  box(set, 8, 0.04, 0.05, cove, 8, 0.02, 4.03); box(set, 0.05, 0.04, 8, cove, 4.03, 0.02, 8); box(set, 0.05, 0.04, 8, cove, 11.97, 0.02, 8);
  const dt = doorTex();
  const door = plane(set, 4.8, 2.3, std({ map: dt.map, bumpMap: dt.bump, bumpScale: 2.5, roughness: 0.5, metalness: 0.15 }), 8, 1.15, 11.97, Math.PI);
  door.material.emissive = new THREE.Color(0x0a1020);
  const steel = std({ color: 0x8a8c90, metalness: 0.75, roughness: 0.4 });
  for (const sx of [5.5, 10.5]) { box(set, 0.06, 2.4, 0.1, steel, sx, 1.2, 11.9); box(set, 0.06, 0.06, 2.8, steel, sx, 2.42, 10.5); }
  box(set, 0.4, 0.2, 0.55, std({ color: 0xcfcbc0, roughness: 0.5 }), 8, 2.48, 8.2);              // the opener
  box(set, 0.05, 0.05, 3.6, steel, 8, 2.58, 10.1); cyl(set, 0.01, 0.01, 0.15, steel, 8, 2.48, 11.85);
  plane(set, 0.18, 0.08, new THREE.MeshBasicMaterial({ color: 0xd8d0b0 }), 8, 2.37, 8.2, 0, Math.PI / 2);
  // the door into the house
  const frameM = std({ color: 0xdedad0, roughness: 0.6 });
  const hd = new THREE.Group(); hd.position.set(6, 0, 4.03); set.add(hd);
  box(hd, 0.86, 2.02, 0.04, std({ map: woodTex([120, 92, 60], 13), roughness: 0.6 }), 0, 1.01, 0.02);
  for (const [w, h, x, y] of [[0.3, 0.75, -0.2, 1.5], [0.3, 0.75, 0.2, 1.5], [0.3, 0.6, -0.2, 0.55], [0.3, 0.6, 0.2, 0.55]]) box(hd, w, h, 0.02, std({ map: woodTex([130, 100, 66], 13), roughness: 0.55 }), x, y, 0.05);
  box(hd, 0.06, 2.1, 0.08, frameM, -0.46, 1.05, 0.03); box(hd, 0.06, 2.1, 0.08, frameM, 0.46, 1.05, 0.03); box(hd, 0.98, 0.06, 0.08, frameM, 0, 2.08, 0.03);
  const brass = std({ color: 0xc8a860, metalness: 0.9, roughness: 0.3 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), brass); knob.position.set(0.33, 0.98, 0.09); hd.add(knob);
  box(set, 1.2, 0.18, 0.5, std({ map: slab.map, roughness: 0.9 }), 6, 0.09, 4.28);
  L.addCollider(5.4, 6.6, 4, 4.55, 0.2);
  // the fridge in the corner, with a calendar still on August
  const fr = new THREE.Group(); fr.position.set(4.45, 0, 4.5); set.add(fr);
  const enamel = std({ color: 0xe6e0cc, roughness: 0.35, metalness: 0.1 });
  box(fr, 0.75, 1.7, 0.7, enamel, 0, 0.85, 0); box(fr, 0.74, 0.02, 0.02, std({ color: 0x8a8678 }), 0, 1.15, 0.36);
  box(fr, 0.03, 0.4, 0.04, steel, 0.3, 1.4, 0.37); box(fr, 0.03, 0.3, 0.04, steel, 0.3, 0.9, 0.37);
  plane(fr, 0.26, 0.34, new THREE.MeshBasicMaterial({ map: (() => { const c = cv(128, 168), x = c.getContext('2d'); x.fillStyle = '#f4f0e4'; x.fillRect(0, 0, 128, 168); x.fillStyle = '#b02a20'; x.fillRect(0, 0, 128, 30); x.fillStyle = '#fff'; x.font = 'bold 16px Arial'; x.fillText('AUGUST 2011', 10, 21); x.fillStyle = '#333'; x.font = '10px Arial'; for (let d = 1; d <= 31; d++) { const cx = 8 + ((d + 0) % 7) * 17, cy = 50 + Math.floor((d + 0) / 7) * 22; x.fillText(String(d), cx, cy); if (d === 26) { x.strokeStyle = '#d02020'; x.lineWidth = 2; x.beginPath(); x.arc(cx + 5, cy - 4, 9, 0, PI2); x.stroke(); } } return T(c, 1, 1); })() }), -0.1, 1.45, 0.362);
  L.addCollider(4, 4.85, 4, 4.9, 1.8);
  // the workbench along the east wall
  const top = std({ map: woodTex([150, 112, 70], 7), roughness: 0.7 });
  const post = std({ map: woodTex([170, 132, 88], 21), roughness: 0.8 });
  box(set, 0.8, 0.06, 3.2, top, 11.55, 0.9, 8); box(set, 0.03, 0.12, 3.2, post, 11.16, 0.82, 8);
  for (const z of [6.5, 9.5]) for (const xx of [11.2, 11.88]) box(set, 0.09, 0.87, 0.09, post, xx, 0.43, z);
  box(set, 0.72, 0.03, 3.1, post, 11.55, 0.22, 8);
  L.addCollider(10.95, 12, 6.3, 9.7, 1.1);
  // under the bench: paint cans, a gas can, a toolbox
  const canLab = ['EXT. WHITE', 'BARN RED', 'PRIMER'];
  for (let i = 0; i < 3; i++) { const can = cyl(set, 0.085, 0.085, 0.2, std({ color: 0xb8b8b4, metalness: 0.7, roughness: 0.4 }), 11.45, 0.34, 6.9 + i * 0.22, 16); const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.087, 0.11, 16, 1, true), new THREE.MeshStandardMaterial({ map: labelTex(canLab[i], ['#f0ece0', '#8a2018', '#c8c0b0'][i], i === 1 ? '#fff' : '#222'), roughness: 0.6 })); lab.position.copy(can.position); set.add(lab); }
  box(set, 0.5, 0.24, 0.24, std({ color: 0xa81c18, metalness: 0.5, roughness: 0.4 }), 11.55, 0.37, 8.9);
  box(set, 0.24, 0.3, 0.2, std({ color: 0xc0281e, roughness: 0.5 }), 11.5, 0.39, 9.35); cyl(set, 0.02, 0.02, 0.1, std({ color: 0x202020 }), 11.5, 0.58, 9.3, 8, 0.6);
  // pegboard and tools
  plane(set, 3, 1.15, std({ map: pegboardTex(), roughness: 0.85 }), 11.975, 1.6, 8, -Math.PI / 2).material.map.repeat.set(3, 1.15);
  const toolM = std({ color: 0x9a9ca0, metalness: 0.85, roughness: 0.35 });
  const red = std({ color: 0xb02a1e, roughness: 0.5 }), yel = std({ color: 0xd8a820, roughness: 0.5 }), blk = std({ color: 0x1a1a1a, roughness: 0.6 });
  const pg = new THREE.Group(); pg.position.set(11.94, 0, 8); pg.rotation.y = -Math.PI / 2; set.add(pg);
  for (let i = 0; i < 6; i++) box(pg, 0.03 + i * 0.004, 0.16 + i * 0.03, 0.012, toolM, -1.25 + i * 0.07, 1.55, 0.02);                    // wrenches, small to big
  for (let i = 0; i < 4; i++) { cyl(pg, 0.004, 0.004, 0.12, toolM, -0.7 + i * 0.06, 1.83, 0.02); cyl(pg, 0.014, 0.014, 0.1, [red, yel, blk, red][i], -0.7 + i * 0.06, 1.72, 0.02); }
  box(pg, 0.03, 0.3, 0.025, std({ map: woodTex([160, 120, 80], 5) }), -0.3, 1.5, 0.03); box(pg, 0.12, 0.04, 0.04, toolM, -0.3, 1.66, 0.03);   // hammer
  const saw = box(pg, 0.5, 0.14, 0.004, toolM, 0.2, 1.62, 0.02); saw.rotation.z = 0.04; box(pg, 0.12, 0.12, 0.025, std({ map: woodTex([150, 100, 60], 6) }), -0.1, 1.64, 0.03);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), std({ color: 0xd86818, roughness: 0.6 })); cord.position.set(0.85, 1.45, 0.06); pg.add(cord);
  const cord2 = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), std({ color: 0xd86818, roughness: 0.6 })); cord2.position.set(0.88, 1.42, 0.08); cord2.rotation.z = 0.5; pg.add(cord2);
  box(pg, 0.12, 0.12, 0.05, yel, 1.25, 1.75, 0.03);   // a tape measure
  // a clamp lamp on the bench, off
  cyl(set, 0.006, 0.006, 0.4, steel, 11.75, 1.12, 6.55, 6, 0, 0.3); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 14, 1, true), std({ color: 0x9a9a98, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); shade.position.set(11.64, 1.33, 6.55); shade.rotation.z = -0.9; set.add(shade);
  // ---- the CRT and the VCR
  const tv = new THREE.Group(); tv.position.set(11.58, 0.93, 8.45); tv.rotation.y = -Math.PI / 2; set.add(tv);
  const shell = std({ color: 0x2b2824, roughness: 0.55 });
  box(tv, 0.6, 0.5, 0.16, shell, 0, 0.27, 0.0);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.34, 4, 1).rotateY(Math.PI / 4), shell); back.rotation.set(-Math.PI / 2, 0, 0); back.position.set(0, 0.27, -0.24); back.scale.set(1.1, 1, 0.85); back.castShadow = true; tv.add(back);
  plane(tv, 0.6, 0.5, new THREE.MeshStandardMaterial({ map: tvBezelTex(), roughness: 0.5 }), 0, 0.27, 0.081);
  ref.tvCanvas = cv(160, 120); ref.tvTex = new THREE.CanvasTexture(ref.tvCanvas); ref.tvTex.colorSpace = THREE.SRGBColorSpace;
  // the tube bulges out a little
  const tubeG = new THREE.SphereGeometry(0.9, 16, 12, Math.PI / 2 - 0.25, 0.5, Math.PI / 2 - 0.19, 0.38);
  const tube = new THREE.Mesh(tubeG, new THREE.MeshBasicMaterial({ map: ref.tvTex })); tube.position.set(-0.049, 0.313, -0.785); tv.add(tube);
  const glare = new THREE.Mesh(tubeG, new THREE.MeshBasicMaterial({ map: (() => { const c = cv(64, 64), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.35, 'rgba(255,255,255,0.03)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return T(c); })(), transparent: true, depthWrite: false }));
  glare.position.copy(tube.position); glare.position.z += 0.004; tv.add(glare);
  for (const s of [-1, 1]) { cyl(tv, 0.004, 0.004, 0.5, steel, s * 0.1, 0.72, -0.2, 6, -0.3 * 0, s * 0.45); }
  box(tv, 0.14, 0.04, 0.1, shell, 0, 0.54, -0.2);
  ref.tv = (mode) => {
    const x = ref.tvCanvas.getContext('2d'), W = 160, H = 120;
    if (mode === 'blue') { x.fillStyle = '#1a3ad0'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = 'bold 14px monospace'; x.fillText('VIDEO 1', 10, 22); x.fillText('CH 03', 104, 22); }
    else if (mode === 'play') { x.fillStyle = '#111'; x.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { const v = Math.random() * 210; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(Math.random() * W, Math.random() * H, 3, 1); } x.fillStyle = '#fff'; x.font = 'bold 14px monospace'; x.fillText('PLAY ▶', 10, 22); }
    else { x.fillStyle = '#050505'; x.fillRect(0, 0, W, H); }
    for (let yy = 0; yy < H; yy += 2) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, yy, W, 1); }
    ref.tvTex.needsUpdate = true; ref.tvLight.intensity = mode === 'off' ? 0 : 2.4;
  };
  ref.tvLight = new THREE.PointLight(0x7f9cff, 2.4, 5, 1.6); ref.tvLight.position.set(11.0, 1.3, 8.45); set.add(ref.tvLight);
  const vcr = new THREE.Group(); vcr.position.set(11.55, 0.93, 7.55); vcr.rotation.y = -Math.PI / 2; set.add(vcr);
  box(vcr, 0.43, 0.09, 0.32, std({ color: 0x232326, roughness: 0.35, metalness: 0.3 }), 0, 0.045, 0);
  plane(vcr, 0.43, 0.085, new THREE.MeshBasicMaterial({ map: vcrTex() }), 0, 0.045, 0.161);
  const vled = new THREE.PointLight(0x40ff60, 0.15, 0.8); vled.position.set(0.05, 0.05, 0.2); vcr.add(vled);
  ref.vcr = new THREE.Vector3(11.1, 0, 7.6);
  // the four tapes, labelled in Mom's handwriting
  const tapeM = std({ color: 0x141414, roughness: 0.4 });
  ref.tapes = [];
  const tl = ['CORDELIA 77', 'MREEK 78', 'SATURN 80'];
  for (let i = 0; i < 3; i++) { const t = box(set, 0.1, 0.025, 0.19, tapeM, 11.5, 0.945 + i * 0.026, 9.25, 0, (i - 1) * 0.06); plane(t, 0.15, 0.019, new THREE.MeshBasicMaterial({ map: labelTex(tl[i]) }), -0.0505, 0, 0, -Math.PI / 2); ref.tapes.push(t); }
  ref.envelope = box(set, 0.24, 0.008, 0.32, std({ color: 0xd8c49a, roughness: 0.9 }), 11.4, 0.935, 6.75, 0, 0.3);
  plane(ref.envelope, 0.2, 0.06, new THREE.MeshBasicMaterial({ map: labelTex('WALDRON FAMILY', '#d8c49a', '#1a1a60') }), 0, 0.005, 0.03, 0, -Math.PI / 2);
  // ---- metal shelving on the north wall, full of the family
  const shelfM = std({ color: 0x6a6e72, metalness: 0.6, roughness: 0.5 });
  for (const sx of [9.6, 11.8]) for (const sz of [4.08, 4.58]) box(set, 0.035, 2, 0.035, shelfM, sx, 1, sz);
  for (const hh of [0.15, 0.7, 1.25, 1.8]) box(set, 2.24, 0.025, 0.52, shelfM, 10.7, hh, 4.33);
  L.addCollider(9.5, 11.9, 4, 4.7, 2);
  const boxes = [['XMAS', 10.1, 0.16, 0.5, 0.42, 0.44], ['DAD\'S TAPES', 10.95, 0.16, 0.6, 0.34, 0.42], ['TAXES 98', 11.5, 0.16, 0.4, 0.3, 0.4], ['RAY', 10.05, 0.71, 0.5, 0.38, 0.44], ['CAMPING', 10.7, 0.71, 0.55, 0.4, 0.42], ['STAR\'S', 11.4, 0.71, 0.42, 0.3, 0.38], ['PHOTOS', 10.3, 1.26, 0.7, 0.3, 0.44], ['GRANDPA', 11.25, 1.26, 0.6, 0.36, 0.44]];
  boxes.forEach(([lab, bx, by, w, h, d], i) => {
    const m = boxTex(lab, i + 1), plain = boxTex('', i + 9);
    const mat = [std({ map: plain }), std({ map: plain }), std({ map: plain }), std({ map: plain }), std({ map: m }), std({ map: plain })];
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(bx, by + h / 2 + 0.012, 4.35); b.rotation.y = (r() - 0.5) * 0.1; b.castShadow = b.receiveShadow = true; set.add(b);
  });
  const cooler = new THREE.Group(); cooler.position.set(10.2, 1.83, 4.33); set.add(cooler);
  box(cooler, 0.55, 0.3, 0.36, std({ color: 0xa82418, roughness: 0.45 }), 0, 0.15, 0); box(cooler, 0.57, 0.06, 0.38, std({ color: 0xece6da, roughness: 0.4 }), 0, 0.32, 0);
  // ---- Dad's car under a tarp, parked against the door since 1980
  const car = new THREE.Group(); car.position.set(7.6, 0, 10.45); set.add(car);
  const cg = new THREE.BoxGeometry(4.4, 1.3, 1.9, 28, 8, 12), pos = cg.attributes.position, vv = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    vv.fromBufferAttribute(pos, i);
    const u = vv.x / 2.2, h01 = (vv.y + 0.65) / 1.3, side = Math.abs(vv.z) / 0.95;
    const roof = Math.abs(u) < 0.32 ? 1.32 : Math.abs(u) < 0.55 ? 1.32 - (Math.abs(u) - 0.32) / 0.23 * 0.42 : 0.9 - Math.max(0, Math.abs(u) - 0.85) * 0.9;
    const width = 0.95 - (h01 > 0.7 && Math.abs(u) < 0.55 ? (h01 - 0.7) * 0.5 : 0);
    let y = h01 * roof, z = Math.sign(vv.z) * Math.min(Math.abs(vv.z), width);
    if (side > 0.98) z *= 1 + (1 - h01) * 0.06;                                        // the tarp flares out at the hem
    const n = Math.sin(vv.x * 7.1 + vv.z * 3.3) * Math.sin(vv.y * 5.7 + vv.x * 2.1) * 0.035 + Math.sin(vv.x * 19 + vv.y * 11) * 0.01;
    y += n * (h01 > 0.2 ? 1 : 0.3); z += n * Math.sign(vv.z) * 0.8;
    const x = vv.x * (1 - (1 - h01) * 0.02);
    pos.setXYZ(i, x, Math.max(0.1, y), z);
  }
  cg.computeVertexNormals();
  const tarp = new THREE.Mesh(cg, std({ map: tarpTex(), roughness: 0.75, side: THREE.DoubleSide })); tarp.castShadow = tarp.receiveShadow = true; car.add(tarp);
  const tyre = std({ color: 0x121212, roughness: 0.9 }), hub = std({ color: 0xa8aaae, metalness: 0.9, roughness: 0.3 });
  for (const [wx, wz] of [[-1.45, 0.78], [1.45, 0.78], [-1.45, -0.78], [1.45, -0.78]]) { cyl(car, 0.3, 0.3, 0.2, tyre, wx, 0.3, wz, 18, Math.PI / 2); cyl(car, 0.15, 0.15, 0.21, hub, wx, 0.3, wz, 12, Math.PI / 2); }
  box(car, 0.12, 0.09, 0.02, std({ color: 0xe8e0c0, emissive: 0x000000 }), 2.2, 0.36, 0.4); box(car, 0.32, 0.1, 0.02, std({ map: labelTex('WALDRN 1', '#e8e4d8', '#1a2a6a', 128, 40), roughness: 0.4 }), -2.21, 0.42, 0, 0, Math.PI / 2);
  L.addCollider(5.3, 9.9, 9.45, 11.45, 1.4);
  // garden hose and a broom by the door
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 30), std({ color: 0x2a7a2a, roughness: 0.5 })); hose.position.set(4.05, 1.3, 11.2); hose.rotation.y = Math.PI / 2; set.add(hose);
  const hose2 = hose.clone(); hose2.scale.setScalar(0.9); hose2.position.x += 0.02; set.add(hose2);
  cyl(set, 0.014, 0.014, 1.4, std({ map: woodTex([170, 130, 80], 8) }), 11.75, 0.7, 10.9, 8, 0, 0.12); box(set, 0.3, 0.12, 0.06, std({ color: 0x8a2a1a }), 11.83, 0.06, 10.9, 0, Math.PI / 2, 0);
  // ---- the vest, on a wire hanger on a nail, under the family motto
  const vest = new THREE.Group(); vest.position.set(4.18, 1.3, 8); vest.rotation.y = Math.PI / 2; vest.scale.setScalar(1.2); set.add(vest); ref.vest = vest;
  const olive = std({ color: 0x4f5435, roughness: 0.95 }), olive2 = std({ color: 0x434829, roughness: 0.95 }), web = std({ color: 0x2e3020, roughness: 0.9 });
  box(vest, 0.5, 0.6, 0.06, olive2, 0, 0, -0.02);                                     // back panel
  box(vest, 0.22, 0.56, 0.05, olive, -0.13, -0.02, 0.04, 0, 0.08); box(vest, 0.22, 0.56, 0.05, olive, 0.13, -0.02, 0.04, 0, -0.08);   // front panels
  for (const s of [-1, 1]) { box(vest, 0.08, 0.04, 0.12, web, s * 0.12, 0.31, 0.01); box(vest, 0.15, 0.13, 0.05, olive2, s * 0.13, -0.19, 0.08); box(vest, 0.16, 0.04, 0.06, olive, s * 0.13, -0.11, 0.085); }
  box(vest, 0.01, 0.5, 0.01, std({ color: 0x777760, metalness: 0.6 }), 0, -0.03, 0.068);   // the zip
  plane(vest, 0.14, 0.035, new THREE.MeshBasicMaterial({ map: labelTex('WALDRON', '#3c4026', '#e8e2c8', 160, 40) }), 0.13, 0.12, 0.067);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ map: (() => { const c = cv(96, 96), x = c.getContext('2d'); x.fillStyle = '#16244a'; x.beginPath(); x.arc(48, 48, 46, 0, PI2); x.fill(); x.strokeStyle = '#d8c070'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#e8d890'; x.beginPath(); x.arc(48, 48, 14, 0, PI2); x.fill(); x.strokeStyle = '#e8e8e8'; x.lineWidth = 2; x.beginPath(); x.ellipse(48, 48, 30, 9, -0.4, 0, PI2); x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 10px Arial'; x.textAlign = 'center'; x.fillText('WALDRON', 48, 86); return T(c); })() }));
  patch.position.set(-0.13, 0.14, 0.068); vest.add(patch);
  const vc = PROP.camcorder(); vc.scale.setScalar(0.85); vc.position.set(-0.12, -0.02, 0.1); vest.add(vc);
  box(vest, 0.05, 0.2, 0.012, web, -0.12, 0.02, 0.07);
  const wire = std({ color: 0x9a9a9a, metalness: 0.9, roughness: 0.3 });
  for (const s of [-1, 1]) cyl(vest, 0.004, 0.004, 0.3, wire, s * 0.13, 0.37, 0.0, 6, 0, s * 1.15);
  cyl(vest, 0.004, 0.004, 0.5, wire, 0, 0.32, 0, 6, 0, Math.PI / 2); cyl(vest, 0.004, 0.004, 0.1, wire, 0, 0.47, -0.01, 6);
  box(set, 0.03, 0.03, 0.03, steel, 4.02, 1.8, 8);
  // the motto, hand-painted on a board, and the three of them in a frame
  const motto = plane(set, 3.2, 0.4, std({ map: (() => { const c = cv(1024, 128), x = c.getContext('2d'); const w = woodTex([200, 170, 120], 31).image; x.drawImage(w, 0, 0, 1024, 128); x.fillStyle = 'rgba(240,230,205,0.82)'; x.fillRect(0, 0, 1024, 128); x.strokeStyle = '#7a1c14'; x.lineWidth = 6; x.strokeRect(8, 8, 1008, 112); x.fillStyle = '#7a1c14'; x.font = 'bold 46px Georgia, serif'; x.textAlign = 'center'; const msg = 'THE WALDRONS WILL CONQUER SPACE AND SUCCEED', mw = x.measureText(msg).width; x.save(); x.translate(512, 80); x.scale(Math.min(1, 960 / mw), 1); x.fillText(msg, 0, 0); x.restore(); return T(c); })(), roughness: 0.8 }), 4.03, 2.28, 8, Math.PI / 2);
  motto.castShadow = false;
  const frame = new THREE.Group(); frame.position.set(4.03, 1.55, 9.5); frame.rotation.y = Math.PI / 2; set.add(frame);
  box(frame, 0.66, 0.5, 0.03, std({ map: woodTex([90, 60, 36], 12), roughness: 0.5 }), 0, 0, 0);
  plane(frame, 0.56, 0.4, new THREE.MeshStandardMaterial({ roughness: 0.2, map: (() => { const c = cv(280, 200), x = c.getContext('2d'); x.fillStyle = '#c6b48e'; x.fillRect(0, 0, 280, 200); const g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#8aa0b8'); g.addColorStop(1, '#c8b890'); x.fillStyle = g; x.fillRect(10, 10, 260, 150);
    for (let i = 0; i < 3; i++) { const cx = 60 + i * 80; x.fillStyle = '#efeadc'; x.fillRect(cx - 24, 70, 48, 90); x.beginPath(); x.arc(cx, 60, 22, 0, PI2); x.fill(); x.fillStyle = '#e8c8a0'; x.beginPath(); x.arc(cx, 62, 12, 0, PI2); x.fill(); x.fillStyle = '#b02a20'; x.fillRect(cx - 24, 96, 48, 5); }
    x.fillStyle = '#2a2016'; x.font = 'italic 15px Georgia, serif'; x.textAlign = 'center'; x.fillText('Tucker · Ray · Lewis', 140, 186); return T(c); })() }), 0, 0, 0.017);
  // the bulb on its chain: the only light out here
  cyl(set, 0.04, 0.05, 0.08, std({ color: 0xdedad0 }), 8, 2.76, 7.6);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bulb.position.set(8, 2.66, 7.6); set.add(bulb);
  cyl(set, 0.002, 0.002, 0.5, steel, 8.04, 2.46, 7.6, 4);
  const bl = new THREE.PointLight(0xffcf94, 16, 14, 1.9); bl.position.set(8, 2.52, 7.6); set.add(bl); ref.bulb = bl;
  const fill = new THREE.PointLight(0xffd8a8, 2.5, 6, 1.6); fill.position.set(5, 1.6, 8); set.add(fill);   // bounce off the west wall, so the vest isn't lost
  const moon = new THREE.PointLight(0x5070b0, 1.2, 4, 1.5); moon.position.set(8, 2.1, 11.6); set.add(moon);   // the door windows
  set.add(new THREE.HemisphereLight(0x4a4c58, 0x241a12, 0.22));
  return ref;
}

// ---------- Cook's control room: dressing on top of the shell story.js builds ----------
export function obsMats() {
  return {
    wall: std({ map: drywallTex(), roughness: 0.9, side: THREE.DoubleSide }),
    ceil: std({ map: ceilTileTex(), roughness: 0.95, side: THREE.DoubleSide }),
    floor: std({ map: linoTex(), roughness: 0.45 }),
  };
}
