import { THREE, rand } from './core.js';

const cache = {};
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function T(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function grain(x, w, h, amt) {
  const im = x.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  x.putImageData(im, 0, 0);
}
function grime(x, w, h, n, col, rmax = 80) {
  for (let i = 0; i < n; i++) {
    const px = Math.random() * w, py = Math.random() * h, r = 8 + Math.random() * rmax;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
}
function seam(x, x0, y0, x1, y1) {
  x.strokeStyle = 'rgba(20,22,26,0.85)'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 1;
  x.beginPath(); x.moveTo(x0 + 2, y0 + 2); x.lineTo(x1 + 2, y1 + 2); x.stroke();
}
function rivet(x, px, py, r = 3) {
  const g = x.createRadialGradient(px - 1, py - 1, 0, px, py, r);
  g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(0.6, 'rgba(120,125,130,0.9)'); g.addColorStop(1, 'rgba(20,20,20,0.8)');
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
}
function stripes(x, X, Y, W, H, a = '#e8b41c', b = '#1b1b1b', s = 22) {
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
  x.fillStyle = a; x.fillRect(X, Y, W, H); x.fillStyle = b;
  for (let i = -H; i < W + H; i += s * 2) {
    x.beginPath(); x.moveTo(X + i, Y + H); x.lineTo(X + i + s, Y + H); x.lineTo(X + i + s + H, Y); x.lineTo(X + i + H, Y); x.fill();
  }
  x.restore();
}

// Interior wall panel (maps onto one 4m x 3.6m wall quad)
export function panelTex() {
  if (cache.panel) return cache.panel;
  const w = 512, h = 512, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#8d939b'; x.fillRect(0, 0, w, h);
  // top trim
  x.fillStyle = '#5d636b'; x.fillRect(0, 0, w, 58);
  // main panels
  const shades = ['#9aa0a8', '#949aa2', '#a1a7ae', '#90969e'];
  for (let i = 0; i < 2; i++) {
    x.fillStyle = shades[i]; x.fillRect(i * 256 + 4, 62, 248, 236);
    x.fillStyle = shades[i + 2]; x.fillRect(i * 256 + 4, 302, 248, 150);
  }
  // inset window detail on main panel
  for (let i = 0; i < 2; i++) {
    const gx = i * 256 + 40, gy = 100;
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(gx, gy, 176, 150);
    x.strokeStyle = 'rgba(255,255,255,0.15)'; x.lineWidth = 2; x.strokeRect(gx + 1, gy + 1, 176, 150);
  }
  // vent slots on lower panel
  x.fillStyle = 'rgba(25,28,32,0.8)';
  for (let k = 0; k < 7; k++) x.fillRect(296, 330 + k * 14, 180, 6);
  // kick plate
  x.fillStyle = '#3e434a'; x.fillRect(0, 456, w, 56);
  stripes(x, 0, 470, w, 26);
  // seams
  seam(x, 0, 58, w, 58); seam(x, 0, 300, w, 300); seam(x, 0, 454, w, 454);
  seam(x, 256, 58, 256, 454); seam(x, 2, 0, 2, h); seam(x, w - 3, 0, w - 3, h);
  for (let i = 0; i < 2; i++) for (const yy of [70, 288, 312, 442]) { rivet(x, i * 256 + 14, yy); rivet(x, i * 256 + 242, yy); }
  // stencil
  x.fillStyle = 'rgba(30,30,30,0.55)'; x.font = 'bold 18px monospace';
  x.fillText('O9-DECK', 60, 280); x.fillText('NO STEP', 330, 440);
  grime(x, w, h, 40, 'rgba(40,35,30,0.10)');
  grime(x, w, h, 8, 'rgba(255,255,255,0.05)', 140);
  grain(x, w, h, 18);
  return (cache.panel = T(c));
}

export function floorTex() {
  if (cache.floor) return cache.floor;
  const w = 256, h = 256, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#4a5058'; x.fillRect(0, 0, w, h);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const cx = i * 16 + 8, cy = j * 16 + 8, rot = ((i + j) % 2) ? 0.6 : -0.6;
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.fillStyle = 'rgba(160,168,176,0.55)'; x.fillRect(-5, -1.5, 10, 3);
    x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(-5, 1.5, 10, 1);
    x.restore();
  }
  seam(x, 0, 1, w, 1); seam(x, 1, 0, 1, h);
  grime(x, w, h, 30, 'rgba(20,18,15,0.18)', 50);
  grain(x, w, h, 14);
  return (cache.floor = T(c, 2, 2));
}

export function ceilTex() {
  if (cache.ceil) return cache.ceil;
  const w = 256, h = 256, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#62686f'; x.fillRect(0, 0, w, h);
  seam(x, 0, 128, w, 128); seam(x, 128, 0, 128, h); seam(x, 1, 0, 1, h); seam(x, 0, 1, w, 1);
  x.fillStyle = 'rgba(20,22,26,0.7)';
  for (let k = 0; k < 6; k++) x.fillRect(150, 150 + k * 14, 90, 5);
  for (const [a, b] of [[10, 10], [118, 10], [10, 118], [118, 118], [138, 138], [246, 246]]) rivet(x, a, b);
  grain(x, w, h, 16);
  return (cache.ceil = T(c, 1, 1));
}

export function iceTex() {
  if (cache.ice) return cache.ice;
  const w = 1024, h = 1024, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#c9dde8'; x.fillRect(0, 0, w, h);
  grime(x, w, h, 120, 'rgba(120,160,190,0.25)', 160);
  grime(x, w, h, 80, 'rgba(255,255,255,0.35)', 120);
  grime(x, w, h, 40, 'rgba(150,110,80,0.10)', 120);
  // cracks / lineae
  for (let i = 0; i < 70; i++) {
    let px = Math.random() * w, py = Math.random() * h, a = Math.random() * Math.PI * 2;
    const len = 20 + Math.random() * 90;
    x.strokeStyle = Math.random() < 0.3 ? 'rgba(120,80,60,0.35)' : 'rgba(70,120,160,0.45)';
    x.lineWidth = Math.random() * 2 + 0.5;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < len; k++) { a += (Math.random() - 0.5) * 0.5; px += Math.cos(a) * 4; py += Math.sin(a) * 4; x.lineTo(px, py); }
    x.stroke();
  }
  grain(x, w, h, 22);
  return (cache.ice = T(c, 14, 14));
}

export function jupiterTex() {
  if (cache.jup) return cache.jup;
  const w = 1024, h = 512, c = cv(w, h), x = c.getContext('2d');
  const im = x.createImageData(w, h), d = im.data;
  const pal = [[238, 226, 205], [205, 160, 115], [228, 205, 170], [170, 112, 78], [242, 232, 214], [196, 142, 98], [222, 190, 150], [150, 100, 70], [236, 222, 196], [210, 175, 135]];
  // tileable value noise so the clouds wrap round the planet without a seam
  const G0 = 64, grid = new Float32Array(G0 * G0); for (let i = 0; i < grid.length; i++) grid[i] = Math.random();
  const vn = (u, v, f) => {
    const X = u * f, Y = v * f, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), g = (a, b) => grid[((b % G0 + G0) % G0) * G0 + ((a % f) + f) % f % G0];
    return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy;
  };
  const fbm = (u, v) => vn(u, v, 8) * 0.5 + vn(u, v, 16) * 0.28 + vn(u, v, 32) * 0.15 + vn(u, v, 64) * 0.07;
  const seeds = Array.from({ length: 8 }, () => [Math.random() * 6, Math.random() * 6]);
  const ovals = Array.from({ length: 7 }, (_, i) => [Math.random(), 0.7 + (i % 3) * 0.012, 0.012 + Math.random() * 0.008]);
  for (let y = 0; y < h; y++) {
    const v = y / h, lat = Math.abs(v - 0.5) * 2;
    for (let X = 0; X < w; X++) {
      const u = X / w;
      let warp = 0;
      for (let k = 0; k < 4; k++) warp += Math.sin(u * Math.PI * 2 * (k + 2) + seeds[k][0] + v * 30) * (0.006 / (k + 1));
      const n = fbm(u, v * 2);
      warp += (n - 0.5) * 0.022 * (1 - lat * 0.5);
      let vv = v + warp;
      // great red spot: a swirling oval with a pale collar, dragging the bands round it
      const gx = (u - 0.66) / 0.075, gy = (v - 0.63) / 0.036, gr = Math.sqrt(gx * gx + gy * gy);
      let spot = 0, collar = 0;
      if (gr < 2) {
        const ang = Math.atan2(gy, gx) + (2 - gr) * 2.6;
        vv += Math.sin(ang) * 0.014 * (2 - gr);
        spot = Math.max(0, 1 - gr) * (0.75 + 0.5 * vn(Math.cos(ang) * gr * 0.1 + 0.5, Math.sin(ang) * gr * 0.1 + 0.5, 16));
        collar = Math.max(0, 1 - Math.abs(gr - 1.15) * 5);
      }
      const bf = vv * pal.length * 2.2;
      const i0 = ((Math.floor(bf) % pal.length) + pal.length) % pal.length, i1 = (i0 + 1) % pal.length, f = bf - Math.floor(bf);
      const s = f * f * (3 - 2 * f);
      let r = pal[i0][0] * (1 - s) + pal[i1][0] * s;
      let g = pal[i0][1] * (1 - s) + pal[i1][1] * s;
      let b = pal[i0][2] * (1 - s) + pal[i1][2] * s;
      // cloud texture: brighter puffs, darker lanes, blue-grey festoons near the equator
      const cl = (n - 0.5) * 46; r += cl; g += cl * 0.9; b += cl * 0.75;
      const eq = Math.max(0, 1 - Math.abs(v - 0.47) * 22), fest = eq * Math.max(0, vn(u, v, 24) - 0.62) * 3;
      r -= fest * 60; g -= fest * 40; b -= fest * 10;
      if (collar > 0) { r += collar * 22; g += collar * 20; b += collar * 16; }
      if (spot > 0) { const t = Math.min(1, spot * 1.7); r = r * (1 - t) + 190 * t; g = g * (1 - t) + 84 * t; b = b * (1 - t) + 54 * t; }
      for (const [ou, ov, orad] of ovals) { let du = Math.abs(u - ou); du = Math.min(du, 1 - du); const od = Math.hypot(du / 1.6, v - ov) / orad; if (od < 1) { const t = (1 - od) * 0.8; r += (250 - r) * t; g += (246 - g) * t; b += (238 - b) * t; } }
      // the poles go dusky blue-brown
      const pole = Math.max(0, lat - 0.72) * 2.6; r -= pole * 70; g -= pole * 62; b -= pole * 40;
      const gr2 = (Math.random() - 0.5) * 6;
      const p = (y * w + X) * 4;
      d[p] = r + gr2; d[p + 1] = g + gr2; d[p + 2] = b + gr2; d[p + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  const t = T(c, 1, 1); t.wrapT = THREE.ClampToEdgeWrapping;
  return (cache.jup = t);
}

export function europaTex() {
  if (cache.eur) return cache.eur;
  const w = 1024, h = 512, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#e9e2d6'; x.fillRect(0, 0, w, h);
  grime(x, w, h, 60, 'rgba(170,130,95,0.25)', 120);
  for (let i = 0; i < 120; i++) {
    let px = Math.random() * w, py = Math.random() * h, a = Math.random() * Math.PI * 2;
    x.strokeStyle = 'rgba(140,90,60,0.5)'; x.lineWidth = 1 + Math.random() * 2;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 60; k++) { a += (Math.random() - 0.5) * 0.15; px += Math.cos(a) * 6; py += Math.sin(a) * 3; x.lineTo(px, py); }
    x.stroke();
  }
  grain(x, w, h, 14);
  return (cache.eur = T(c));
}

export function patchTex() {
  if (cache.patch) return cache.patch;
  const s = 256, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = '#0b2d6b'; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) { x.globalAlpha = Math.random(); x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  x.globalAlpha = 1;
  // jupiter
  const g = x.createLinearGradient(0, 90, 0, 170);
  g.addColorStop(0, '#f0d9b5'); g.addColorStop(0.3, '#c98d5a'); g.addColorStop(0.5, '#efe0c6'); g.addColorStop(0.7, '#b3764a'); g.addColorStop(1, '#ecd8b8');
  x.fillStyle = g; x.beginPath(); x.arc(150, 135, 42, 0, Math.PI * 2); x.fill();
  // swoosh
  x.strokeStyle = '#ff3b2f'; x.lineWidth = 9; x.beginPath(); x.ellipse(128, 132, 108, 34, -0.35, Math.PI * 0.95, Math.PI * 2.1); x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.fillText('BLACK BOX', 120, 100);
  x.font = 'bold 22px Arial'; x.fillText('JUPITER 2011', 118, 205);
  x.strokeStyle = '#d9d9d9'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 122, 0, Math.PI * 2); x.stroke();
  return (cache.patch = T(c));
}

export function flagTex() {
  if (cache.flag) return cache.flag;
  const w = 190, h = 100, c = cv(w, h), x = c.getContext('2d');
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f4f4f4' : '#b22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); }
  x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, 76, 54);
  x.fillStyle = '#fff';
  for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) x.fillRect(5 + i * 12, 5 + j * 10, 3, 3);
  return (cache.flag = T(c));
}

export function signTex(text, col = '#e8b41c') {
  const k = 'sign' + text + col;
  if (cache[k]) return cache[k];
  const w = 512, h = 112, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#23272d'; x.fillRect(0, 0, w, h);
  stripes(x, 0, 0, w, 10, col); stripes(x, 0, h - 10, w, 10, col);
  x.fillStyle = col; x.font = 'bold 54px Arial Narrow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2 + 2);
  grain(x, w, h, 12);
  return (cache[k] = T(c));
}

export function screenTex(lines, col = '#59ff9c', bg = '#04140c', title = '') {
  const w = 256, h = 160, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = col; x.font = 'bold 14px monospace';
  if (title) { x.fillRect(0, 0, w, 20); x.fillStyle = bg; x.fillText(title, 6, 15); x.fillStyle = col; }
  lines.forEach((l, i) => x.fillText(l, 8, 40 + i * 18));
  // graph
  x.strokeStyle = col; x.globalAlpha = 0.6; x.beginPath();
  for (let i = 0; i < 60; i++) x.lineTo(130 + i * 2, 130 - Math.abs(Math.sin(i * 0.4) * 18 + Math.random() * 6));
  x.stroke(); x.globalAlpha = 1;
  for (let y = 0; y < h; y += 3) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, y, w, 1); }
  return T(c);
}

export function crateTex(label = 'BLACK BOX') {
  const k = 'crate' + label;
  if (cache[k]) return cache[k];
  const s = 256, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = '#c7c9c4'; x.fillRect(0, 0, s, s);
  x.fillStyle = '#9fa29d'; x.fillRect(14, 14, s - 28, s - 28);
  x.fillStyle = '#c7c9c4'; x.fillRect(24, 24, s - 48, s - 48);
  stripes(x, 24, 190, s - 48, 26);
  x.fillStyle = '#2b2f36'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText(label, 128, 110);
  x.font = '14px monospace'; x.fillText('HANDLE IN 0G', 128, 140);
  grime(x, s, s, 20, 'rgba(60,50,40,0.15)', 50);
  grain(x, s, s, 14);
  return (cache[k] = T(c));
}

export function dotTex() {
  if (cache.dot) return cache.dot;
  const s = 64, c = cv(s, s), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  return (cache.dot = T(c));
}

export function holeTex() {
  if (cache.hole) return cache.hole;
  const s = 64, c = cv(s, s), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(5,5,5,1)'); g.addColorStop(0.25, 'rgba(25,22,20,0.95)'); g.addColorStop(0.5, 'rgba(60,55,50,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  return (cache.hole = T(c));
}

export function flashTex() {
  if (cache.flash) return cache.flash;
  const s = 128, c = cv(s, s), x = c.getContext('2d');
  x.translate(64, 64);
  for (let i = 0; i < 7; i++) {
    x.rotate(Math.PI * 2 / 7 + rand(-0.2, 0.2));
    const g = x.createLinearGradient(0, 0, 60, 0);
    g.addColorStop(0, 'rgba(255,245,200,1)'); g.addColorStop(1, 'rgba(255,140,30,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -6); x.lineTo(rand(40, 62), 0); x.lineTo(0, 6); x.fill();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 30);
  g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,170,60,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 30, 0, Math.PI * 2); x.fill();
  const t = T(c); return (cache.flash = t);
}

export function glowTex(inner = 'rgba(255,240,210,1)', outer = 'rgba(255,200,120,0)') {
  const k = 'glow' + inner + outer;
  if (cache[k]) return cache[k];
  const s = 128, c = cv(s, s), x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.2, inner.replace(/[\d.]+\)$/, '0.5)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  return (cache[k] = T(c));
}

export function concreteTex() {
  if (cache.conc) return cache.conc;
  const s = 512, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = '#5a5c5e'; x.fillRect(0, 0, s, s);
  grime(x, s, s, 80, 'rgba(30,30,30,0.2)', 90);
  grime(x, s, s, 40, 'rgba(160,160,160,0.12)', 90);
  x.strokeStyle = 'rgba(25,25,25,0.6)'; x.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, s); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(s, i * 128); x.stroke(); }
  grain(x, s, s, 20);
  return (cache.conc = T(c, 30, 30));
}

export function starField(count = 3000, radius = 900) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(a) * r * radius; pos[i * 3 + 1] = u * radius; pos[i * 3 + 2] = Math.sin(a) * r * radius;
    const b = 0.5 + Math.random() * 0.5, tint = Math.random();
    col[i * 3] = b * (tint > 0.8 ? 1 : 0.85); col[i * 3 + 1] = b * 0.9; col[i * 3 + 2] = b * (tint < 0.2 ? 0.8 : 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, map: dotTex(), transparent: true, depthWrite: false, fog: false });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = -10;
  return p;
}

// ---------- character materials ----------
export function fabricTex() {
  if (cache.fabric) return cache.fabric;
  const s = 512, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = '#e9e6de'; x.fillRect(0, 0, s, s);
  // ortho-fabric weave
  for (let y = 0; y < s; y += 4) { x.fillStyle = `rgba(0,0,0,${0.035 + Math.random() * 0.02})`; x.fillRect(0, y, s, 1); }
  for (let X = 0; X < s; X += 4) { x.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.02})`; x.fillRect(X, 0, 1, s); }
  // quilted panel stitching
  x.strokeStyle = 'rgba(90,85,75,0.55)'; x.lineWidth = 2; x.setLineDash([6, 5]);
  for (const y of [128, 384]) { x.beginPath(); x.moveTo(0, y); x.lineTo(s, y); x.stroke(); }
  for (const X of [0, 256]) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, s); x.stroke(); }
  x.setLineDash([]);
  // soft folds
  for (let i = 0; i < 26; i++) {
    const y = Math.random() * s, g = x.createLinearGradient(0, y - 14, 0, y + 14);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(60,55,50,0.09)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, y - 14, s, 28);
  }
  grime(x, s, s, 30, 'rgba(110,95,75,0.10)', 70);
  grime(x, s, s, 12, 'rgba(70,70,70,0.08)', 40);
  grain(x, s, s, 10);
  return (cache.fabric = T(c, 2, 2));
}
export function skinTex(base = '#f0c4a2') {
  const k = 'skin' + base; if (cache[k]) return cache[k];
  const s = 256, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  grime(x, s, s, 60, 'rgba(190,80,70,0.06)', 30);
  grime(x, s, s, 40, 'rgba(120,70,40,0.06)', 18);
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(90,50,30,${Math.random() * 0.06})`; x.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5); }
  // cheek flush at the front (u≈0.75 is +z on a sphere)
  const g = x.createRadialGradient(s * 0.75, s * 0.55, 4, s * 0.75, s * 0.55, s * 0.2);
  g.addColorStop(0, 'rgba(220,90,80,0.16)'); g.addColorStop(1, 'rgba(220,90,80,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
  grain(x, s, s, 8);
  return (cache[k] = T(c));
}
export function hairTex(base = '#4b2e1c') {
  const k = 'hair' + base; if (cache[k]) return cache[k];
  const s = 256, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    const X = Math.random() * s, y = Math.random() * s, l = 6 + Math.random() * 18;
    x.strokeStyle = Math.random() < 0.5 ? 'rgba(255,240,220,0.10)' : 'rgba(0,0,0,0.22)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(X, y); x.quadraticCurveTo(X + Math.random() * 4 - 2, y + l / 2, X + Math.random() * 6 - 3, y + l); x.stroke();
  }
  return (cache[k] = T(c, 2, 2));
}
export function knitTex() {
  if (cache.knit) return cache.knit;
  const s = 128, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = '#5d6168'; x.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 8) for (let X = 0; X < s; X += 8) {
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.ellipse(X + 2, y + 4, 2, 4, 0.4, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(X + 6, y + 4, 2, 4, -0.4, 0, Math.PI * 2); x.fill();
  }
  return (cache.knit = T(c, 6, 3));
}
export function rubberTex(base = '#9a9da2') {
  const k = 'rub' + base; if (cache[k]) return cache[k];
  const s = 128, c = cv(s, s), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 10) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, y, s, 3); x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(0, y + 3, s, 1); }
  grime(x, s, s, 12, 'rgba(60,50,40,0.18)', 30);
  grain(x, s, s, 12);
  return (cache[k] = T(c, 1, 2));
}
