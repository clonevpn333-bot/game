// Lived-in set dressing for the Odyssey 9: 168 days of six (well, four) people
// living in a tin can. Food, laptops, cables, laundry, photos, vlog gear...
// All static props are baked into one mesh per material so it stays cheap.
import { THREE, rand, pick } from './core.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const cache = {};
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- printed textures ----------
function labelTex(title, sub, bg, fg) {
  const k = 'lbl' + title + sub + bg; if (cache[k]) return cache[k];
  const c = canvas(128, 96), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 128, 96);
  x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(8, 26, 112, 44);
  x.fillStyle = fg; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText(title, 64, 46);
  x.font = '10px Arial'; x.fillText(sub, 64, 62);
  x.fillStyle = 'rgba(0,0,0,0.5)'; x.font = '9px Arial'; x.fillText('BLACK BOX · FOOD SYSTEM', 64, 16);
  for (let i = 0; i < 12; i++) { x.fillStyle = '#000'; x.fillRect(14 + i * 3, 78, i % 3 ? 1 : 2, 12); }
  return (cache[k] = tex(c));
}
function screenTex(kind) {
  const k = 'scr' + kind; if (cache[k]) return cache[k];
  const c = canvas(256, 160), x = c.getContext('2d');
  if (kind === 'blocks') { // a blocky building game on Forrest's laptop
    x.fillStyle = '#7ec8ff'; x.fillRect(0, 0, 256, 160);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) { x.fillStyle = j < 2 ? '#5aa83c' : pick(['#8a5a34', '#7a7a7a', '#9a6a40']); x.fillRect(i * 16, 64 + j * 16, 16, 16); x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeRect(i * 16, 64 + j * 16, 16, 16); }
    x.fillStyle = '#ddd'; x.fillRect(96, 30, 64, 34); x.fillStyle = '#c33'; x.fillRect(118, 44, 18, 20);
    x.fillStyle = '#fff'; x.font = 'bold 12px Arial'; x.fillText('BLACK BOX (BUILD MODE)', 8, 16);
  } else if (kind === 'edit') { // video editor: Darren's vlog
    x.fillStyle = '#16181d'; x.fillRect(0, 0, 256, 160);
    x.fillStyle = '#2a2f3a'; x.fillRect(8, 8, 150, 90); x.fillStyle = '#f2c14e'; x.fillRect(40, 30, 50, 50);
    x.fillStyle = '#fff'; x.font = 'bold 14px Arial'; x.fillText('DAY 43 IN SPACE!!', 16, 28);
    for (let i = 0; i < 4; i++) { x.fillStyle = ['#e74c3c', '#3498db', '#2ecc71', '#9b59b6'][i]; x.fillRect(8 + i * 34, 110, 30 + (i % 2) * 20, 10); x.fillRect(20 + i * 40, 126, 36, 10); }
    x.fillStyle = '#e74c3c'; x.fillRect(120, 104, 2, 40);
    x.fillStyle = '#aaa'; x.font = '10px Arial'; x.fillText('EXPORT · 1080p · UPLOAD WHEN HOME', 8, 154);
  } else if (kind === 'family') {
    x.fillStyle = '#1b2433'; x.fillRect(0, 0, 256, 160);
    x.fillStyle = '#e0e6ee'; x.font = '12px monospace'; ['FROM: HOUSTON', 'SUBJ: video from home', '', 'Case - the dog misses you.', 'Saved you a plate. -Mom', ''].forEach((l, i) => x.fillText(l, 12, 22 + i * 18));
  } else { // telemetry
    x.fillStyle = '#04140a'; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = '#59ff9c'; x.beginPath(); for (let i = 0; i < 256; i++) x.lineTo(i, 80 + Math.sin(i * 0.08) * 30 + Math.sin(i * 0.31) * 8); x.stroke();
    x.fillStyle = '#59ff9c'; x.font = '11px monospace'; x.fillText('COOLANT LOOP B  · PRESSURE', 8, 16); x.fillText('ANOMALY 03:00 (AGAIN)', 8, 150);
  }
  return (cache[k] = tex(c));
}
function photoTex(seed) {
  const k = 'ph' + seed; if (cache[k]) return cache[k];
  const c = canvas(96, 120), x = c.getContext('2d');
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 96, 120);
  const sky = pick(['#8fb8de', '#f0b27a', '#a9cce3', '#d7bde2']); x.fillStyle = sky; x.fillRect(6, 6, 84, 84);
  x.fillStyle = pick(['#5d8a3a', '#c2a26b', '#6c7a89']); x.fillRect(6, 62, 84, 28);
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) { const px = 22 + i * 26 + rand(-4, 4); x.fillStyle = pick(['#6b4a35', '#e2b48c', '#3b2a20', '#c68e67']); x.beginPath(); x.arc(px, 44, 7, 0, PI * 2); x.fill(); x.fillStyle = pick(['#c0392b', '#2471a3', '#f1c40f', '#27ae60', '#333']); x.fillRect(px - 9, 52, 18, 30); }
  x.fillStyle = '#555'; x.font = '9px cursive'; x.fillText(pick(['home', 'mom & dad', 'miss u', 'summer', 'the crew']), 10, 108);
  return (cache[k] = tex(c));
}
function noteTex(text, col) {
  const k = 'nt' + text + col; if (cache[k]) return cache[k];
  const c = canvas(64, 64), x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#222'; x.font = '10px cursive'; x.textAlign = 'center';
  const words = text.split(' '); let line = '', y = 18;
  for (const w of words) { if ((line + w).length > 10) { x.fillText(line, 32, y); line = ''; y += 12; } line += w + ' '; }
  x.fillText(line, 32, y);
  return (cache[k] = tex(c));
}
function boardTex() {
  if (cache.board) return cache.board;
  const c = canvas(512, 256), x = c.getContext('2d');
  x.fillStyle = '#f5f6f2'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = '#1a3d8f'; x.fillStyle = '#1a3d8f'; x.lineWidth = 2;
  x.font = 'bold 30px cursive'; x.fillText('DAY 168', 24, 44);
  x.font = '18px cursive'; x.fillText('JUPITER OR BUST', 24, 72);
  // tally marks
  for (let g = 0; g < 18; g++) { const gx = 210 + (g % 9) * 32, gy = 20 + Math.floor(g / 9) * 44; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(gx + i * 6, gy); x.lineTo(gx + i * 6, gy + 30); x.stroke(); } x.beginPath(); x.moveTo(gx - 3, gy + 26); x.lineTo(gx + 22, gy + 4); x.stroke(); }
  x.fillStyle = '#c0392b'; x.font = '16px cursive';
  ['CHORES:', 'Mon  - Darren (galley)', 'Tue  - Forrest (filters)', 'Wed  - Mateo (cargo)', 'Thu  - Case (NOT the snacks)'].forEach((l, i) => x.fillText(l, 24, 112 + i * 24));
  x.fillStyle = '#1e8449'; x.fillText('pudding left: 3  :(', 300, 150);
  x.fillStyle = '#7d3c98'; x.fillText('who keeps hearing', 300, 186); x.fillText('jingling?? -D', 300, 208);
  return (cache.board = tex(c));
}
function posterTex() {
  if (cache.poster) return cache.poster;
  const c = canvas(256, 360), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#0c1230'); g.addColorStop(1, '#3a1d12'); x.fillStyle = g; x.fillRect(0, 0, 256, 360);
  const pg = x.createRadialGradient(128, 230, 10, 128, 230, 110); pg.addColorStop(0, '#f2d0a4'); pg.addColorStop(0.6, '#c98a52'); pg.addColorStop(1, 'rgba(120,60,30,0)');
  x.fillStyle = pg; x.beginPath(); x.arc(128, 230, 100, 0, PI * 2); x.fill();
  x.strokeStyle = 'rgba(120,60,30,.5)'; x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(128, 200 + i * 14, 98, 8, 0, 0, PI); x.stroke(); }
  x.fillStyle = '#f4efe6'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText('BLACK BOX', 128, 52);
  x.font = '14px Arial'; x.fillText('FIRST CREW TO JUPITER · 2011', 128, 76);
  x.font = '11px Arial'; x.fillText('BAKER · WATKINS · WALDRON · ALGO', 128, 100);
  return (cache.poster = tex(c));
}
function ballTex() {
  if (cache.ball) return cache.ball;
  const c = canvas(256, 128), x = c.getContext('2d');
  x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#151515';
  for (let i = 0; i < 10; i++) { const px = (i % 5) * 52 + (i > 4 ? 26 : 0) + 12, py = i > 4 ? 88 : 36; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 - PI / 2; x.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); } x.fill(); }
  return (cache.ball = tex(c));
}

// ---------- materials ----------
const MM = {};
function mat(key, make) { return MM[key] || (MM[key] = make()); }
const std = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const M = {
  white: () => mat('white', () => std(0xe8e6e0, 0.6)),
  grey: () => mat('grey', () => std(0x6c7178, 0.5, 0.4)),
  dark: () => mat('dark', () => std(0x1c1e22, 0.5, 0.3)),
  black: () => mat('black', () => std(0x0e0f11, 0.4, 0.2)),
  alu: () => mat('alu', () => std(0xb8bcc2, 0.35, 0.9)),
  foil: () => mat('foil', () => std(0xd8d8d0, 0.25, 0.9)),
  fabricBlue: () => mat('fb', () => std(0x2c4a7a, 0.95)),
  fabricRed: () => mat('fr', () => std(0x8a2a22, 0.95)),
  fabricGrey: () => mat('fg', () => std(0x5a5e63, 0.95)),
  fabricGreen: () => mat('fgr', () => std(0x4a5a3a, 0.95)),
  orange: () => mat('or', () => std(0xd8641c, 0.6)),
  cable: () => mat('cable', () => std(0x22252a, 0.6, 0.1)),
  cableY: () => mat('cabley', () => std(0xc8a020, 0.6, 0.1)),
  tape: () => mat('tape', () => std(0x9a9a96, 0.8)),
  pudding: () => mat('pud', () => std(0x6b4226, 0.45)),
  cup: () => mat('cup', () => new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.35, transparent: true, opacity: 0.9 })),
  leaf: () => mat('leaf', () => new THREE.MeshStandardMaterial({ color: 0x3d8a3a, roughness: 0.7, side: THREE.DoubleSide })),
  led: () => mat('led', () => new THREE.MeshStandardMaterial({ color: 0x220022, emissive: 0xd040ff, emissiveIntensity: 2 })),
  ring: () => mat('ringl', () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2e0, emissiveIntensity: 2.2 })),
  net: () => mat('net', () => new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.9, wireframe: true })),
  trash: () => mat('trash', () => std(0x1a1a1a, 0.35, 0.1)),
  mug: () => mat('mug', () => std(0x2a5d8a, 0.35)),
  paper: () => mat('paper', () => std(0xf0eee6, 0.9)),
};
function printed(t, emissive = false) {
  const k = 'p' + t.uuid; if (MM[k]) return MM[k];
  return (MM[k] = emissive ? new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3 }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
}

// ---------- prop builders (each returns a Group, origin on the floor/surface) ----------
const RB = (x, y, z, r) => new RoundedBoxGeometry(x, y, z, 2, r ?? Math.min(x, y, z) * 0.2);
function add(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }

export const P = {
  pudding() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(0.035, 0.028, 0.055, 14), M.cup(), 0, 0.028); add(g, new THREE.CylinderGeometry(0.031, 0.031, 0.04, 14), M.pudding(), 0, 0.03); add(g, new THREE.CylinderGeometry(0.037, 0.037, 0.003, 14), M.foil(), 0.01, 0.058, 0, 0.5, 0, 0.3); return g; },
  pouch(kind) {
    const g = new THREE.Group();
    const L = pick([['BEEF STEW', 'thermostabilized', '#7a4a2a'], ['MAC & CHEESE', 'rehydratable', '#d89a2a'], ['SHRIMP COCKTAIL', 'rehydratable', '#c0392b'], ['SCRAMBLED EGGS', 'rehydratable', '#e8c34a'], ['TORTILLAS', 'x8', '#b08a5a'], ['LEMONADE', 'beverage', '#e8d84a'], ['COFFEE BLACK', 'beverage', '#4a3a2a']]);
    const t = labelTex(kind || L[0], L[1], L[2], '#111');
    add(g, RB(0.13, 0.018, 0.17, 0.008), printed(t), 0, 0.009, 0, 0, 0, 0);
    return g;
  },
  drink() { const g = new THREE.Group(); add(g, RB(0.09, 0.14, 0.02, 0.008), M.foil(), 0, 0.07); add(g, new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), M.orange(), 0.02, 0.17, 0, 0, 0, 0.2); return g; },
  laptop(kind = 'edit', open = 1.9) {
    const g = new THREE.Group();
    add(g, RB(0.34, 0.018, 0.24, 0.006), M.dark(), 0, 0.009);
    add(g, new THREE.PlaneGeometry(0.3, 0.12), M.black(), 0, 0.0185, 0.01, -PI / 2);
    const lid = new THREE.Group(); lid.position.set(0, 0.018, -0.12); lid.rotation.x = -(PI - open); g.add(lid);
    add(lid, RB(0.34, 0.012, 0.23, 0.005), M.dark(), 0, 0.006, 0.115);
    add(lid, new THREE.PlaneGeometry(0.3, 0.19), printed(screenTex(kind), true), 0, -0.0005, 0.115, PI / 2, 0, PI);
    return g;
  },
  tablet() { const g = new THREE.Group(); add(g, RB(0.2, 0.01, 0.27, 0.01), M.black(), 0, 0.005); add(g, new THREE.PlaneGeometry(0.18, 0.25), printed(screenTex('family'), true), 0, 0.0105, 0, -PI / 2); return g; },
  camcorder() {
    const g = new THREE.Group();
    add(g, RB(0.07, 0.07, 0.13, 0.015), M.dark(), 0, 0, 0);
    add(g, new THREE.CylinderGeometry(0.025, 0.028, 0.05, 16), M.black(), 0, 0.005, -0.085, PI / 2);
    add(g, new THREE.CircleGeometry(0.02, 16), mat('lens', () => new THREE.MeshStandardMaterial({ color: 0x0a1020, roughness: 0.05, metalness: 0.9 })), 0, 0.005, -0.111, 0, PI);
    add(g, RB(0.008, 0.05, 0.07, 0.003), M.dark(), -0.042, 0.0, 0.0);
    add(g, new THREE.SphereGeometry(0.005, 6, 6), mat('recled', () => new THREE.MeshBasicMaterial({ color: 0xff2020 })), 0.03, 0.04, -0.05);
    return g;
  },
  tripod(h = 1.4) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; const l = add(g, new THREE.CylinderGeometry(0.008, 0.01, h * 0.75, 6), M.black(), Math.cos(a) * 0.16, h * 0.35, Math.sin(a) * 0.16); l.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); }
    add(g, new THREE.CylinderGeometry(0.012, 0.012, h * 0.3, 8), M.black(), 0, h * 0.82);
    const cam = P.camcorder(); cam.position.y = h; g.add(cam);
    return g;
  },
  ringLight(h = 1.55) {
    const g = P.tripod(h); g.remove(g.children[g.children.length - 1]);
    add(g, new THREE.TorusGeometry(0.2, 0.02, 8, 32), M.ring(), 0, h + 0.08, 0);
    const ph = add(g, RB(0.07, 0.14, 0.008, 0.008), M.black(), 0, h + 0.08, 0);
    return g;
  },
  headphones() { const g = new THREE.Group(); add(g, new THREE.TorusGeometry(0.08, 0.008, 6, 16, PI), M.black(), 0, 0.02, 0, -PI / 2 + 0.2); for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), M.dark(), s * 0.08, 0.02, 0, 0, 0, PI / 2); return g; },
  controller() { const g = new THREE.Group(); add(g, RB(0.15, 0.03, 0.08, 0.02), M.dark(), 0, 0.015); for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.03, 10, 8), M.dark(), s * 0.06, 0.012, 0.025); return g; },
  mug() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(0.04, 0.036, 0.1, 14), M.mug(), 0, 0.05); add(g, new THREE.TorusGeometry(0.025, 0.007, 6, 10), M.mug(), 0.045, 0.05, 0, 0, 0, 0); return g; },
  ball() { const g = new THREE.Group(); add(g, new THREE.IcosahedronGeometry(0.11, 3), printed(ballTex()), 0, 0.11); return g; },
  toolbox() {
    const g = new THREE.Group();
    add(g, RB(0.5, 0.22, 0.25, 0.02), mat('tbx', () => std(0xb3261e, 0.45, 0.3)), 0, 0.11);
    add(g, RB(0.5, 0.03, 0.25, 0.01), mat('tbx', () => std(0xb3261e, 0.45, 0.3)), 0, 0.3, -0.16, -1.1);
    add(g, RB(0.22, 0.02, 0.03, 0.008), M.alu(), 0.1, 0.24, 0.02, 0, 0.4, 0); // wrench
    add(g, new THREE.TorusGeometry(0.045, 0.02, 8, 16), M.tape(), -0.32, 0.02, 0.1, PI / 2);
    return g;
  },
  wrench() { const g = new THREE.Group(); add(g, RB(0.22, 0.012, 0.03, 0.005), M.alu(), 0, 0); add(g, new THREE.TorusGeometry(0.022, 0.008, 6, 10, PI * 1.4), M.alu(), 0.12, 0, 0, PI / 2); return g; },
  laundry(col) { // crumpled clothes
    const g = new THREE.Group(); const geo = new THREE.IcosahedronGeometry(0.22, 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 0.7 + Math.random() * 0.5; p.setXYZ(i, p.getX(i) * k * 1.3, p.getY(i) * k * 0.45, p.getZ(i) * k); }
    geo.computeVertexNormals(); add(g, geo, col || M.fabricGrey(), 0, 0.08); return g;
  },
  sleepingBag(col) { const g = new THREE.Group(); add(g, new THREE.CapsuleGeometry(0.32, 1.3, 6, 12), col || M.fabricBlue(), 0, 0.97); add(g, RB(0.5, 0.04, 0.04, 0.01), M.dark(), 0, 1.9, 0.15); return g; },
  bike() {
    const g = new THREE.Group();
    add(g, RB(0.8, 0.06, 0.4, 0.02), M.dark(), 0, 0.03);
    add(g, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 24), M.grey(), 0.25, 0.35, 0, PI / 2, 0, 0).rotation.set(0, 0, PI / 2);
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), M.alu(), -0.15, 0.4, 0, 0, 0, 0.4);
    add(g, RB(0.24, 0.06, 0.18, 0.03), M.black(), -0.28, 0.76, 0);
    add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), M.alu(), 0.32, 0.55, 0, 0, 0, -0.25);
    add(g, RB(0.06, 0.04, 0.5, 0.015), M.black(), 0.42, 0.9, 0);
    add(g, RB(0.14, 0.1, 0.02, 0.01), printed(screenTex('telemetry'), true), 0.38, 0.98, 0, 0, -PI / 2, 0);
    return g;
  },
  growBox() {
    const g = new THREE.Group();
    add(g, RB(0.9, 0.3, 0.45, 0.02), M.white(), 0, 0.15);
    add(g, RB(0.85, 0.04, 0.4, 0.01), mat('soil', () => std(0x3a2a1e, 1)), 0, 0.3);
    for (let i = 0; i < 14; i++) { const px = rand(-0.38, 0.38), pz = rand(-0.16, 0.16); for (let k = 0; k < 3; k++) add(g, new THREE.PlaneGeometry(0.06, 0.12), M.leaf(), px, 0.38 + k * 0.02, pz, rand(-0.6, 0.6), rand(0, PI), rand(-0.4, 0.4)); }
    add(g, RB(0.9, 0.03, 0.08, 0.01), M.led(), 0, 0.75, 0);
    for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.01, 0.01, 0.45, 6), M.alu(), s * 0.43, 0.52, 0);
    return g;
  },
  cargoNet() { // wall-mounted net bag stuffed with soft packs
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) add(g, RB(rand(0.25, 0.4), rand(0.18, 0.3), rand(0.12, 0.2), 0.05), pick([M.fabricGrey(), M.white(), M.fabricGreen(), M.paper()]), rand(-0.35, 0.35), rand(0.2, 0.7), rand(0.05, 0.12), 0, 0, rand(-0.3, 0.3));
    add(g, new THREE.PlaneGeometry(1.0, 0.9, 10, 9), M.net(), 0, 0.45, 0.22);
    return g;
  },
  trashBag() { const g = new THREE.Group(); const geo = new THREE.SphereGeometry(0.25, 12, 10); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.85 + Math.random() * 0.25; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * (p.getY(i) > 0 ? 1.2 : 0.8), p.getZ(i) * k); } geo.computeVertexNormals(); add(g, geo, M.trash(), 0, 0.22); add(g, new THREE.ConeGeometry(0.05, 0.12, 8), M.trash(), 0, 0.5); return g; },
  photo(seed) { const g = new THREE.Group(); add(g, new THREE.PlaneGeometry(0.12, 0.15), printed(photoTex(seed)), 0, 0, 0, 0, 0, rand(-0.12, 0.12)); add(g, new THREE.PlaneGeometry(0.05, 0.015), M.tape(), 0, 0.072, 0.001, 0, 0, rand(-0.3, 0.3)); return g; },
  note(text, col) { const g = new THREE.Group(); add(g, new THREE.PlaneGeometry(0.08, 0.08), printed(noteTex(text, col || '#f7e463')), 0, 0, 0, 0, 0, rand(-0.15, 0.15)); return g; },
  board() { const g = new THREE.Group(); add(g, RB(1.6, 0.8, 0.03, 0.01), M.alu(), 0, 0, -0.016); add(g, new THREE.PlaneGeometry(1.52, 0.74), printed(boardTex()), 0, 0, 0.001); return g; },
  poster() { const g = new THREE.Group(); add(g, new THREE.PlaneGeometry(0.6, 0.84), printed(posterTex()), 0, 0, 0); return g; },
  keyDrawings() { // Mateo's drawings: pages covered in keys
    const g = new THREE.Group();
    const k = 'keys'; if (!cache[k]) { const c = canvas(96, 120), x = c.getContext('2d'); x.fillStyle = '#efece2'; x.fillRect(0, 0, 96, 120); x.strokeStyle = '#333'; x.lineWidth = 2; for (let i = 0; i < 7; i++) { const px = rand(14, 82), py = rand(14, 100), s = rand(6, 12); x.beginPath(); x.arc(px, py, s, 0, PI * 2); x.moveTo(px + s, py); x.lineTo(px + s * 3, py); x.lineTo(px + s * 3, py + s * 0.8); x.stroke(); x.fillStyle = '#333'; x.fillRect(px - 3, py - 2, 2, 2); x.fillRect(px + 1, py - 2, 2, 2); } x.fillStyle = '#a00'; x.font = 'bold 13px cursive'; x.fillText('THEY FOLLOW', 8, 114); cache[k] = tex(c); }
    for (let i = 0; i < 4; i++) add(g, new THREE.PlaneGeometry(0.2, 0.25), printed(cache[k]), (i % 2) * 0.22, Math.floor(i / 2) * -0.27, 0, 0, 0, rand(-0.15, 0.15));
    return g;
  },
couch(col) {
    const g = new THREE.Group(), m = col || mat('couch', () => std(0x3b4a5c, 0.95));
    add(g, RB(2.0, 0.42, 0.85, 0.08), m, 0, 0.21, 0);
    add(g, RB(2.0, 0.55, 0.22, 0.08), m, 0, 0.62, 0.33);
    for (const sx of [-1, 1]) add(g, RB(0.2, 0.62, 0.85, 0.06), m, sx * 1.0, 0.31, 0);
    for (let i = 0; i < 3; i++) add(g, RB(0.62, 0.14, 0.62, 0.06), m, -0.66 + i * 0.66, 0.48, -0.05);
    add(g, new THREE.CapsuleGeometry(0.12, 0.25, 4, 8), M.fabricRed(), -0.6, 0.62, 0.05, 0, 0, PI / 2);
    return g;
  },
  rug() { const g = new THREE.Group(); add(g, new THREE.PlaneGeometry(3, 2), mat('rug', () => std(0x5a3d2e, 1)), 0, 0.012, 0, -PI / 2); return g; },
  cardTable() {
    const g = new THREE.Group();
    add(g, RB(1.0, 0.04, 1.0, 0.01), M.dark(), 0, 0.72, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), M.alu(), sx * 0.45, 0.36, sz * 0.45);
    for (let i = 0; i < 10; i++) add(g, new THREE.PlaneGeometry(0.06, 0.09), M.paper(), rand(-0.3, 0.3), 0.745, rand(-0.3, 0.3), -PI / 2, 0, rand(0, PI));
    return g;
  },
  chair() {
    const g = new THREE.Group();
    add(g, RB(0.45, 0.05, 0.45, 0.02), M.dark(), 0, 0.46, 0); add(g, RB(0.45, 0.45, 0.04, 0.02), M.dark(), 0, 0.72, 0.21);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6), M.alu(), sx * 0.2, 0.23, sz * 0.2);
    return g;
  },
  pallet() {
    const g = new THREE.Group();
    add(g, RB(1.2, 0.12, 1.0, 0.01), mat('plt', () => std(0x6a6a62, 0.8, 0.3)), 0, 0.06, 0);
    let y = 0.12;
    for (let k = 0; k < 2 + Math.floor(Math.random() * 2); k++) { const h = rand(0.35, 0.6); add(g, RB(rand(0.8, 1.15), h, rand(0.7, 0.95), 0.04), Math.random() < 0.6 ? printed(ctbTex(pick(CTB))) : M.white(), rand(-0.05, 0.05), y + h / 2, rand(-0.05, 0.05), 0, rand(-0.1, 0.1), 0); y += h; }
    add(g, new THREE.BoxGeometry(0.03, y, 1.02), M.orange(), 0, y / 2, 0);
    return g;
  },
  spool() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(0.45, 0.45, 0.06, 20), mat('wood', () => std(0x8a6a44, 0.9)), 0, 0.03, 0); add(g, new THREE.CylinderGeometry(0.3, 0.3, 0.5, 20), M.cable(), 0, 0.3, 0); add(g, new THREE.CylinderGeometry(0.45, 0.45, 0.06, 20), mat('wood', () => std(0x8a6a44, 0.9)), 0, 0.58, 0); return g; },
};

// sagging cable bundle between two points
function cable(g, a, b, sag = 0.25, m = M.cable(), r = 0.012) {
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  add(g, new THREE.TubeGeometry(curve, 16, r, 5, false), m);
}

// ---------- baking: merge all static meshes per material ----------
function bake(root) {
  root.updateMatrixWorld(true);
  const byMat = new Map();
  const keep = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.dynamic) { keep.push(o); return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    const list = byMat.get(o.material) || []; list.push(g); byMat.set(o.material, list);
  });
  const out = new THREE.Group();
  for (const [m, list] of byMat) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = false; mesh.receiveShadow = true; out.add(mesh); }
  return out;
}


// ---------- wall units: make the big rooms feel packed ----------
function ctbTex(label) {
  const k = 'ctb' + label; if (cache[k]) return cache[k];
  const c = canvas(64, 48), x = c.getContext('2d');
  x.fillStyle = '#e4ddcc'; x.fillRect(0, 0, 64, 48);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; x.fillRect(Math.random() * 64, Math.random() * 48, 2, 2); }
  x.fillStyle = '#ffffff'; x.fillRect(8, 16, 48, 14); x.fillStyle = '#1b2f6b'; x.font = 'bold 8px Arial'; x.textAlign = 'center'; x.fillText(label, 32, 26);
  x.fillStyle = '#7a705c'; x.fillRect(0, 4, 64, 3); x.fillRect(0, 41, 64, 3);
  return (cache[k] = tex(c));
}
const CTB = ['FOOD 01', 'FOOD 07', 'CLOTHING', 'HYGIENE', 'SPARES', 'FILTERS', 'MED KIT', 'SNACKS', 'TOOLS', 'CABLES', 'CREW PREF', 'LAUNDRY'];
function rackUnit(w) {
  const g = new THREE.Group(), d = 0.62, h = 2.45;
  for (const sx of [-1, 1]) for (const sz of [0, 1]) add(g, new THREE.BoxGeometry(0.05, h, 0.05), M.alu(), sx * (w / 2 - 0.03), h / 2, 0.03 + sz * (d - 0.06));
  const shelves = [0.08, 0.66, 1.26, 1.86];
  for (const y of shelves) add(g, new THREE.BoxGeometry(w, 0.03, d), M.grey(), 0, y, d / 2);
  add(g, new THREE.BoxGeometry(w, 0.03, d), M.grey(), 0, h, d / 2);
  for (const y of shelves) {
    let x0 = -w / 2 + 0.06;
    while (x0 < w / 2 - 0.3) {
      const bw = rand(0.32, 0.6), bh = rand(0.25, 0.5), bd = rand(0.35, d - 0.05);
      if (x0 + bw > w / 2 - 0.05) break;
      if (Math.random() < 0.85) {
        const r = Math.random();
        const m = r < 0.6 ? printed(ctbTex(pick(CTB))) : r < 0.8 ? pick([M.fabricGrey(), M.white(), M.paper()]) : M.dark();
        add(g, RB(bw, bh, bd, 0.04), m, x0 + bw / 2, y + 0.015 + bh / 2, d / 2 + rand(-0.04, 0.04), 0, rand(-0.05, 0.05), 0);
      }
      x0 += bw + rand(0.02, 0.12);
    }
  }
  // bungee straps across each shelf
  for (const y of shelves) add(g, new THREE.BoxGeometry(w, 0.02, 0.015), M.orange(), 0, y + 0.32, d + 0.01);
  return g;
}
function lockerBank(w) {
  const g = new THREE.Group(), n = Math.max(2, Math.round(w / 0.8)), lw = w / n, h = 2.3, d = 0.55;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + lw * (i + 0.5);
    add(g, RB(lw - 0.03, h, d, 0.02), M.grey(), x, h / 2, d / 2);
    add(g, new THREE.BoxGeometry(0.02, 0.18, 0.03), M.alu(), x + lw / 2 - 0.12, 1.1, d + 0.01);
    for (let v = 0; v < 5; v++) add(g, new THREE.BoxGeometry(lw * 0.55, 0.012, 0.01), M.dark(), x, 1.85 + v * 0.04, d + 0.005);
    if (Math.random() < 0.6) { const ph = P.photo(Math.floor(rand(0, 99))); ph.position.set(x + rand(-0.1, 0.1), 1.45, d + 0.006); g.add(ph); }
    if (Math.random() < 0.4) { const nt = P.note(pick(['DO NOT OPEN', 'mine', 'CASE', 'DARREN', 'FORREST', 'MATEO', 'spare socks', 'lol']), pick(['#f7e463', '#9fe0ff', '#ffb0c8'])); nt.position.set(x + rand(-0.12, 0.12), 1.25, d + 0.007); g.add(nt); }
  }
  return g;
}
function equipRack(w) {
  const g = new THREE.Group(), h = 2.4, d = 0.7;
  add(g, RB(w, h, d, 0.02), M.dark(), 0, h / 2, d / 2);
  const ledOn = mat('ledg', () => new THREE.MeshStandardMaterial({ color: 0x002200, emissive: 0x30ff70, emissiveIntensity: 2.4 }));
  const ledA = mat('leda', () => new THREE.MeshStandardMaterial({ color: 0x221100, emissive: 0xffa020, emissiveIntensity: 2.4 }));
  for (let y = 0.25; y < h - 0.2; y += rand(0.18, 0.34)) {
    const uh = rand(0.08, 0.16);
    add(g, RB(w - 0.1, uh, 0.04, 0.006), pick([M.grey(), M.alu(), M.black()]), 0, y, d + 0.01);
    for (let i = 0; i < 6; i++) if (Math.random() < 0.6) add(g, new THREE.BoxGeometry(0.018, 0.018, 0.012), Math.random() < 0.8 ? ledOn : ledA, -w / 2 + 0.15 + i * 0.05, y, d + 0.035);
  }
  for (let i = 0; i < 3; i++) cable(g, new THREE.Vector3(rand(-w / 3, w / 3), h - 0.1, d + 0.03), new THREE.Vector3(rand(-w / 2, w / 2), rand(0.4, 1.4), d + 0.05), 0.05, pick([M.cable(), M.cableY()]), 0.01);
  return g;
}
function stowWall(w) {
  const g = new THREE.Group();
  const n = Math.floor(w / 0.5);
  for (let i = 0; i < n * 3; i++) {
    const m = Math.random() < 0.6 ? printed(ctbTex(pick(CTB))) : pick([M.white(), M.fabricGrey(), M.paper()]);
    add(g, RB(rand(0.4, 0.55), rand(0.3, 0.45), rand(0.25, 0.4), 0.06), m, -w / 2 + 0.3 + (i % n) * 0.5 + rand(-0.04, 0.04), 0.3 + Math.floor(i / n) * 0.5 + rand(-0.03, 0.03), 0.2, 0, 0, rand(-0.15, 0.15));
  }
  add(g, new THREE.PlaneGeometry(w, 1.7, 14, 8), M.net(), 0, 0.9, 0.42);
  for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(w, 0.03, 0.02), M.orange(), 0, 0.35 + i * 0.55, 0.44);
  return g;
}

export function lineWalls(ref, reserved = []) {
  const L = ref.level, S = L.S, R = new THREE.Group();
  const isDoor = (x, z) => L.type(x, z) === 'd';
  const isWall = (x, z) => L.type(x, z) === '#';
  const isFloor = (x, z) => L.type(x, z) === '.';
  const free = (x0, x1, z0, z1) => {
    for (const c of L.props) if (c.on !== false && x0 < c.maxX && x1 > c.minX && z0 < c.maxZ && z1 > c.minZ) return false;
    for (const r of reserved) if (r.x > x0 - r.r && r.x < x1 + r.r && r.z > z0 - r.r && r.z < z1 + r.r) return false;
    return true;
  };
  const makers = [rackUnit, rackUnit, lockerBank, equipRack, stowWall];
  for (let z = 0; z < L.D; z++) for (let x = 0; x < L.W; x++) {
    if (!isFloor(x, z)) continue;
    let nearDoor = false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (isDoor(x + dx, z + dz)) nearDoor = true;
    if (nearDoor) continue;
    for (const [dx, dz, ry] of [[0, -1, 0], [0, 1, PI], [-1, 0, PI / 2], [1, 0, -PI / 2]]) {
      if (!isWall(x + dx, z + dz) || Math.random() < 0.3) continue;
      const w = 3.3, depth = 0.75;
      const cx = (x + 0.5) * S, cz = (z + 0.5) * S;
      const wx = cx + dx * S / 2, wz = cz + dz * S / 2; // wall face centre
      const px = wx - dx * 0.02, pz = wz - dz * 0.02;
      const bx0 = dx ? Math.min(px, px - dx * depth) : cx - w / 2, bx1 = dx ? Math.max(px, px - dx * depth) : cx + w / 2;
      const bz0 = dz ? Math.min(pz, pz - dz * depth) : cz - w / 2, bz1 = dz ? Math.max(pz, pz - dz * depth) : cz + w / 2;
      if (!free(bx0 - 0.3, bx1 + 0.3, bz0 - 0.3, bz1 + 0.3)) continue;
      const u = pick(makers)(w);
      u.position.set(px, 0, pz); u.rotation.y = ry; R.add(u);
      L.addCollider(bx0, bx1, bz0, bz1, 2.4);
    }
  }
  // overhead cable trays through every room
  const baked = bake(R); L.root.add(baked); return baked;
}

// ---------- dress the Odyssey 9 ----------
// place(prop, x, y, z, ry): y is the surface height (floor 0, tables 0.76, crates etc.)
export function dressShip(ref) {
  const L = ref.level, R = new THREE.Group();
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; R.add(o); return o; };
  const wallN = (o, x, y, z) => put(o, x, y, z, 0); // on a wall facing +z
  const col = (x0, x1, z0, z1, h = 1) => L.addCollider(x0, x1, z0, z1, h);
  const TABLE = 0.76;

  // ===== cockpit: Forrest's corner and a lot of coffee =====
  put(P.laptop('blocks'), 33.4, 1.06, 9.2, PI / 2);
  put(P.mug(), 39.0, 1.02, 5.7); put(P.mug(), 52.8, 1.02, 5.8, 1); put(P.drink(), 47.2, 1.02, 5.8, 0.4);
  put(P.headphones(), 44.6, 1.02, 5.9, 0.6);
  for (let i = 0; i < 5; i++) put(P.note(pick(['CHECK O2', 'pitch -1.3!!', 'Forrest pls stop', 'DSN @ 04:00', 'SIUUU', 'buy milk']), pick(['#f7e463', '#9fe0ff', '#ffb0c8'])), 36.8 + i * 1.1, 1.75 + (i % 2) * 0.12, 4.15);
  put(P.photo(1), 50.8, 1.8, 4.15); put(P.photo(2), 51.0, 1.62, 4.15);
  cable(R, new THREE.Vector3(33, 3.4, 6), new THREE.Vector3(38, 3.4, 4.3), 0.4);
  cable(R, new THREE.Vector3(54, 3.4, 4.3), new THREE.Vector3(59, 3.4, 8), 0.35, M.cableY());
  put(P.camcorder(), 57.6, 1.02, 9.6, -2.2);
  put(P.trashBag(), 58.6, 0, 14.6);

  // ===== crew quarters: lived in =====
  [[M.fabricBlue(), 25.3], [M.fabricRed(), 33.4], [M.fabricGreen(), 35.9]].forEach(([m, z]) => put(P.sleepingBag(m), 27.6, 0, z, -PI / 2));
  col(27.1, 28, 24.6, 26, 2); col(27.1, 28, 32.7, 36.6, 2);
  put(P.laundry(M.fabricGrey()), 15.2, 0, 34.2, 0.4); put(P.laundry(M.fabricRed()), 22.5, 0, 26.1, 1.6); put(P.laundry(M.fabricBlue()), 14.6, 0.66, 31.2, 0.2);
  put(P.tablet(), 26.0, 0.81, 38.4, 0.4); put(P.pudding(), 25.7, 0.8, 38.8); put(P.pudding(), 26.3, 0.8, 38.7);
  for (let i = 0; i < 8; i++) put(P.photo(10 + i), 12.2, 1.4 + (i % 3) * 0.17, 25.5 + i * 0.32, PI / 2);
  put(P.poster(), 20, 1.8, 24.1);
  put(P.cargoNet(), 20.5, 0.2, 39.6, PI);
  put(P.headphones(), 14.4, 0.69, 37.6, 0.5); put(P.controller(), 14.6, 0.69, 26.8, 1.2);
  put(P.trashBag(), 23.5, 0, 39.2); put(P.trashBag(), 24.2, 0, 39.4);

  // ===== armory: tidy but not that tidy =====
  put(P.toolbox(), 66.5, 0, 38.9, 0.1); col(66.2, 66.8, 38.7, 39.1, 0.4);
  put(P.drink(), 76.5, 1.0, 38.9, 0.3);

  // ===== corridor: cables, notes, cargo nets =====
  for (let z = 22; z < 42; z += 5) cable(R, new THREE.Vector3(44.2, 3.3, z), new THREE.Vector3(44.2, 3.3, z + 5), 0.18);
  put(P.cargoNet(), 47.75, 0.6, 30, -PI / 2);
  put(P.note('NO RUNNING IN THE HALLWAY -C', '#f7e463'), 44.05, 1.6, 26, PI / 2);

  // ===== commons: the heart of the ship =====
  // dinner on the tables
  const tbl = (x, z) => {
    put(P.pouch(), x - 0.5, TABLE, z - 0.2, rand(-0.6, 0.6)); put(P.pouch(), x + 0.3, TABLE, z + 0.25, rand(-0.6, 0.6));
    put(P.pudding(), x + 0.6, TABLE, z - 0.25); put(P.pudding(), x - 0.1, TABLE, z + 0.3); put(P.drink(), x - 0.75, TABLE, z + 0.2, 0.3);
    put(P.mug(), x + 0.05, TABLE, z - 0.3);
  };
  tbl(50, 50.5); tbl(50, 58.5);
  put(P.laptop('edit'), 50.2, TABLE, 58.7, 0.3);
  put(P.board(), 54, 1.75, 44.1);
  put(P.ringLight(), 56.2, 0, 61.5, -2.4); col(55.9, 56.5, 61.2, 61.8, 1.8);
  put(P.tripod(1.35), 40.2, 0, 61.2, 2.5); col(39.9, 40.5, 60.9, 61.5, 1.5);
  put(P.ball(), 41.2, 0, 56.4);
  put(P.bike(), 61.6, 0, 60.4, PI / 2); col(61.2, 62, 59.8, 61, 1);
  put(P.growBox(), 63.4, 0.0, 49.2, -PI / 2); col(63.1, 64, 48.7, 49.7, 0.8);
  put(P.note("CASE'S SNACKS - DO NOT TOUCH", '#ffb0c8'), 38.6, 1.6, 46.47);
  for (let i = 0; i < 6; i++) put(P.pudding(), 60.4 + i * 0.22, 1.0, 45.9);
  put(P.pouch('COFFEE BLACK'), 62.6, 1.0, 45.9, 0.3); put(P.mug(), 63.2, 1.0, 46.0);
  put(P.trashBag(), 63.3, 0, 47.1); put(P.trashBag(), 37.4, 0, 63.3); put(P.trashBag(), 38.2, 0, 63.5);
  put(P.laundry(M.fabricBlue()), 42.5, 0, 63, 0.8);
  for (let x = 37; x < 63; x += 6) cable(R, new THREE.Vector3(x, 3.35, 44.3), new THREE.Vector3(x + 6, 3.35, 44.3), 0.22, x % 12 ? M.cable() : M.cableY());

  // ===== engineering: Darren's workshop =====
  put(P.toolbox(), 36.4, 0, 72.2, 0.2); col(36.1, 36.7, 72, 72.4, 0.4);
  put(P.laptop('telemetry'), 33.2, 1.02, 70.3, 0.1);
  put(P.mug(), 35.0, 1.02, 70.3);
  put(P.camcorder(), 36.5, 0.26, 72.1, 2.6);
  for (let i = 0; i < 4; i++) put(P.note(pick(['JINGLE @ 3AM', 'not a bolt.', 'chat is this real', 'pump B again', 'D.W. was here']), pick(['#f7e463', '#9fe0ff'])), 31.4 + i * 0.7, 1.75, 68.03 + 0.01 * i);
  cable(R, new THREE.Vector3(39, 0.05, 74), new THREE.Vector3(30, 0.05, 76), 0, M.cableY(), 0.02);
  cable(R, new THREE.Vector3(45, 3.3, 82), new THREE.Vector3(55, 3.3, 82), 0.5);
  put(P.trashBag(), 25.2, 0, 71);
  put(P.drink(), 26.3, 1.4, 85.2);

  // ===== cargo: Mateo's nest =====
  put(P.sleepingBag(M.fabricGrey()), 90.6, 0, 85, -PI / 2);
  put(P.keyDrawings(), 70.5, 1.25, 75.83);
  put(P.laundry(M.fabricGreen()), 88.6, 0, 90.2, 0.4);
  put(P.pudding(), 71.3, 1.2, 89.6); put(P.pouch('TORTILLAS'), 70.7, 1.2, 89.3, 0.4);
  put(P.cargoNet(), 91.75, 0.5, 79, -PI / 2);
  put(P.trashBag(), 87.5, 0, 72.8);


  // ===== mid-room furniture =====
  put(P.rug(), 41.5, 0, 54, PI / 2); put(P.couch(), 41.2, 0, 54, -PI / 2); L.addCollider(40.7, 41.7, 52.9, 55.1, 0.9);
  put(P.chair(), 54.2, 0, 52.2, 2.6); put(P.chair(), 46.2, 0, 56.8, -0.4);
  put(P.cardTable(), 21, 0, 31, 0.2); L.addCollider(20.4, 21.6, 30.4, 31.6, 0.8); put(P.chair(), 21, 0, 32.1, PI); put(P.chair(), 21.1, 0, 29.9, 0.3);
  put(P.mug(), 21.3, 0.74, 30.8); put(P.pudding(), 20.7, 0.74, 31.2);
  put(P.spool(), 52, 0, 80.5); L.addCollider(51.5, 52.5, 80, 81, 0.6);
  for (const [x, z] of [[76, 81], [77.4, 81.2], [75.9, 82.4], [86.5, 82]]) { put(P.pallet(), x, 0, z, rand(-0.2, 0.2)); L.addCollider(x - 0.65, x + 0.65, z - 0.55, z + 0.55, 1.6); }
  const baked = bake(R);
  L.root.add(baked);
  const reserved = [
    ...ref.breakers.map((b) => ({ x: b.root.position.x, z: b.root.position.z, r: 1.6 })),
    { x: 78.6, z: 31.5, r: 7 }, // holo range
    { x: 82.5, z: 87.5, r: 2 }, { x: 80, z: 85, r: 2 }, { x: 34, z: 71.6, r: 1.5 }, { x: 50, z: 71, r: 2.2 },
  ];
  lineWalls(ref, reserved);
  return baked;
}

// ---- zero-g: the loose stuff of five months in space, drifting and tumbling through the rooms ----
export function floaters(level, n = 40) {
  const root = new THREE.Group(); root.name = 'floaters';
  const water = new THREE.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.02, metalness: 0.2, transparent: true, opacity: 0.5 });
  const makers = [() => P.pudding(), () => P.pudding(), () => P.pudding(), () => P.mug(), () => P.drink(), () => P.wrench(), () => P.tablet(), () => P.headphones(), () => P.controller(),
    () => P.photo((Math.random() * 9) | 0), () => P.note(pick(['DON\'T EAT MY PUDDING', 'chat says hi', 'SIUUU', 'day 120??', 'who keeps jingling']), pick(['#f7e463', '#8ef0c4', '#ffb3c7'])),
    () => { const g = new THREE.Group(); add(g, new THREE.SphereGeometry(rand(0.03, 0.07), 12, 10), water); return g; }];
  const items = [], cells = [];
  for (let z = 0; z < level.D; z++) for (let x = 0; x < level.W; x++) if (level.type(x, z) === '.') cells.push([x, z]);
  for (let i = 0; i < n && cells.length; i++) {
    const [cx, cz] = cells[(Math.random() * cells.length) | 0];
    const o = pick(makers)(); o.scale.multiplyScalar(rand(1, 1.25));
    const a = new THREE.Vector3((cx + rand(0.2, 0.8)) * level.S, rand(0.9, 2.7), (cz + rand(0.2, 0.8)) * level.S);
    o.position.copy(a); o.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    o.traverse((m) => { m.castShadow = false; });
    root.add(o);
    items.push({ o, a, ph: rand(0, 6.3), amp: new THREE.Vector3(rand(0.15, 0.5), rand(0.1, 0.3), rand(0.15, 0.5)), sp: rand(0.12, 0.3), spin: new THREE.Vector3(rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.6, 0.6)) });
  }
  let t = 0;
  const update = (dt) => {
    t += dt;
    for (const f of items) {
      if (f.flung) { f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += f.spin.x * dt * 6; f.o.rotation.z += f.spin.z * dt * 6; continue; }
      const k = t * f.sp + f.ph;
      f.o.position.set(f.a.x + Math.sin(k) * f.amp.x, f.a.y + Math.sin(k * 1.37) * f.amp.y, f.a.z + Math.cos(k * 0.83) * f.amp.z);
      f.o.rotation.x += f.spin.x * dt; f.o.rotation.y += f.spin.y * dt; f.o.rotation.z += f.spin.z * dt;
    }
  };
  // when the hull goes, everything loose gets sucked toward the breach
  const fling = (to, speed = 14) => { for (const f of items) { if (f.flung) continue; f.flung = true; f.v = to.clone().sub(f.o.position).normalize().multiplyScalar(speed * rand(0.6, 1.3)); } };
  return { root, items, update, fling };
}
