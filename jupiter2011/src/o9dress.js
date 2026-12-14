// Dressing ODYSSEY-9. Launch day it's a clean new ship: rails, pipes, extinguishers, labels, stowage.
// Every chapter after that it fills up with five people living in it: mugs, pouches, notes, laundry, photos,
// paper chains Darren never took down, cards, games, tools left out, sleeping bags, trash. `lived` goes 0 → 1.
import { THREE } from './core.js';
import * as M from './models.js';
import { P } from './clutter.js';
import { canvasTex } from './story.js';
import { box, cyl, stdM } from './odyssey.js';
import { fabricMat } from './furniture.js';

const PI = Math.PI;
// spots in metres (cell c spans 3c..3c+3): spine x39-42 z15-57 · commons x9-36 z15-39 · quarters corridor z27-30 x42-84
// rooms north z18-24 (case x45-54, darren x57-66, forest x69-78) · south z33-39 (matteo x45-54, joe x57-66)
// comms x69-84 z33-42 · cameras x45-60 z45-54 · medical x21-36 z42-54 · research x6-18 z42-54 · pod bay x24-57 z60-72 · cockpit x33-48 z3-12
export function dressShip(R, L, lived = 0) {
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; R.add(o); return o; };
  const col = (x0, x1, z0, z1, h = 1) => L.addCollider(x0, x1, z0, z1, h);
  const steel = stdM(0x9a9ea4, { metalness: 0.7, roughness: 0.35 }), dark = stdM(0x2a2c30, { roughness: 0.5 }), yel = stdM(0xe8b020, { roughness: 0.6 });
  const label = (text, w = 0.5, bg = '#e8e4d8', fg = '#1a1a1a') => { const t = canvasTex(256, 64, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(4, 4, W - 8, H - 8); x.fillStyle = fg; x.font = 'bold 30px monospace'; x.textAlign = 'center'; x.fillText(text, W / 2, 43); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); };
  // which way a wall item faces: walls at x = const face ±x, walls at z = const face ±z
  const onWall = (o, x, y, z, face) => { const ry = { '+x': PI / 2, '-x': -PI / 2, '+z': 0, '-z': PI }[face]; return put(o, x, y, z, ry); };

  // ================= ALWAYS: what the ship came with
  // handrails along the spine (broken at the doors)
  const rail = (x, z0, z1) => { const r = cyl(R, 0.025, 0.025, z1 - z0, steel, x, 1.05, (z0 + z1) / 2, 8); r.rotation.x = PI / 2; for (const z of [z0 + 0.1, z1 - 0.1]) { const b = box(R, 0.08, 0.04, 0.04, steel, x + (x < 40 ? -0.04 : 0.04), 1.05, z); void b; } };
  for (const [a, b] of [[15.5, 23.6], [27.4, 32.6], [36.4, 44.6], [48.4, 56.5]]) rail(39.12, a, b);
  for (const [a, b] of [[15.5, 26.6], [30.4, 47.6], [51.4, 56.5]]) rail(41.88, a, b);
  for (const [a, b] of [[43, 44.6], [49.4, 56.6], [61.4, 68.6], [73.4, 83.5]]) { const r = cyl(R, 0.025, 0.025, b - a, steel, (a + b) / 2, 1.05, 29.88, 8); r.rotation.z = PI / 2; }
  // conduit along the spine ceiling, with brackets
  for (const x of [39.5, 41.5]) { const p = cyl(R, 0.06, 0.06, 42, stdM(0x7a7e84, { metalness: 0.5, roughness: 0.4 }), x, 2.62, 36, 8); p.rotation.x = PI / 2; }
  for (let z = 17; z < 57; z += 4) box(R, 2.4, 0.04, 0.06, steel, 40.5, 2.69, z);
  { const p = cyl(R, 0.05, 0.05, 40, stdM(0xb8a060, { metalness: 0.4, roughness: 0.5 }), 63, 2.62, 28.4, 8); p.rotation.z = PI / 2; }
  // fire extinguishers + their placards
  for (const [x, z, f] of [[39.12, 20, '+x'], [41.88, 40, '-x'], [35.85, 17.5, '-x'], [24.15, 62, '+x'], [60, 27.12, '+z'], [36, 3.12, '+z'], [21.15, 44, '+x']]) {
    const g = new THREE.Group(); cyl(g, 0.08, 0.08, 0.5, stdM(0xc8201a, { roughness: 0.4 }), 0, 0.25, 0.1, 12); cyl(g, 0.03, 0.03, 0.08, dark, 0, 0.53, 0.1, 8); box(g, 0.2, 0.05, 0.06, steel, 0, 0.2, 0.03);
    const l = label('FIRE', 0.28, '#c8201a', '#fff'); l.position.set(0, 0.85, 0.005); g.add(l); onWall(g, x, 0.5, z, f);
  }
  // stencil labels on things
  for (const [t, x, y, z, f, w] of [['O2 SHUTOFF', 39.02, 1.6, 30, '+x', 0.6], ['NO STOWAGE', 41.98, 1.7, 22, '-x', 0.6], ['GALLEY', 22.5, 2.35, 15.05, '+z', 0.7], ['WATER', 15.3, 1.45, 15.05, '+z', 0.4],
    ['POD BAY · SUITS ON', 40.5, 2.3, 59.05, '-z', 0.9], ['MED', 28.5, 2.2, 42.05, '+z', 0.4], ['LAB', 12, 2.2, 42.05, '+z', 0.4], ['EVA', 15, 2.2, 60.05, '+z', 0.4]]) { const l = label(t, w); onWall(l, x, y, z, f); }
  // the galley: upper cabinets, a water dispenser, an oven, labelled drawers
  for (let x = 16; x < 29.6; x += 0.9) { if (x > 21.4 && x < 23.6) continue; box(R, 0.86, 0.6, 0.36, stdM(0xd8d2c4, { roughness: 0.5 }), x, 2.0, 15.2); box(R, 0.04, 0.12, 0.02, steel, x + 0.3, 1.8, 15.39); }
  box(R, 0.5, 0.6, 0.45, steel, 15.3, 1.25, 15.4); box(R, 0.15, 0.06, 0.1, dark, 15.3, 1.0, 15.65);
  box(R, 0.6, 0.38, 0.45, stdM(0x3a3c40, { metalness: 0.4 }), 27.5, 1.15, 15.35); box(R, 0.4, 0.25, 0.02, stdM(0x101418, { roughness: 0.1 }), 27.45, 1.15, 15.58);
  for (const [i, t] of ['SOUP', 'SNACK', 'BFAST', 'MEAT', 'DRINK', 'MISC'].entries()) { const l = label(t, 0.36); onWall(l, 16.5 + i * 2.1, 0.7, 15.73, '+z'); }
  // medical: a cabinet with the cross, an IV stand, bins
  { const g = new THREE.Group(); box(g, 1.2, 1.0, 0.3, stdM(0xe8ecee, { roughness: 0.4 }), 0, 0, 0.15); const t = canvasTex(64, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#c8201a'; x.fillRect(24, 8, 16, 48); x.fillRect(8, 24, 48, 16); }); const c = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: t })); c.position.set(0, 0, 0.31); g.add(c); onWall(g, 33.5, 1.7, 42.0, '+z'); }
  { const iv = new THREE.Group(); cyl(iv, 0.2, 0.2, 0.03, steel, 0, 0.02, 0, 10); cyl(iv, 0.015, 0.015, 1.8, steel, 0, 0.9, 0, 6); box(iv, 0.14, 0.2, 0.05, stdM(0xd8e8f0, { transparent: true, opacity: 0.7 }), 0.12, 1.65, 0); put(iv, 24.5, 0, 44.5); }
  for (let i = 0; i < 3; i++) box(R, 0.4, 0.25, 0.3, stdM([0x3a7ac8, 0xe8e0c8, 0x3aa86a][i]), 22.2 + i * 0.5, 0.125, 53.6);
  // research: a bench, a microscope, sample racks
  box(R, 3.0, 0.06, 0.7, stdM(0xe0e4e6, { roughness: 0.3 }), 12, 0.92, 53.5); box(R, 2.9, 0.9, 0.62, stdM(0x6a6e72), 12, 0.45, 53.5); col(10.5, 13.5, 53.1, 54, 1);
  { const ms = new THREE.Group(); box(ms, 0.2, 0.04, 0.25, dark, 0, 0.02, 0); cyl(ms, 0.025, 0.025, 0.35, dark, 0, 0.2, -0.08, 8); const tb = cyl(ms, 0.03, 0.03, 0.2, steel, 0, 0.33, 0, 8); tb.rotation.x = 0.5; put(ms, 11.2, 0.95, 53.4); }
  for (let i = 0; i < 8; i++) cyl(R, 0.012, 0.012, 0.1, stdM([0x9fe8ff, 0xe8f0ff, 0xb8f0e0][i % 3], { transparent: true, opacity: 0.8 }), 12.6 + (i % 4) * 0.05, 1.0, 53.4 + Math.floor(i / 4) * 0.06, 6);
  // pod bay: hazard stripes in front of the pods, a tool board
  { const t = canvasTex(128, 32, (x, w, h) => { x.fillStyle = '#e8b020'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1a'; for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * 16, h); x.lineTo(i * 16 + 8, h); x.lineTo(i * 16 + 24, 0); x.lineTo(i * 16 + 16, 0); x.fill(); } });
    for (const x of [30, 48]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); s.rotation.x = -PI / 2; s.position.set(x, 0.012, 65.2); R.add(s); } }
  { const tb = new THREE.Group(); box(tb, 1.6, 1.0, 0.04, stdM(0x6a6e64), 0, 0, 0); for (let i = 0; i < 6; i++) { const w = P.wrench(); w.position.set(-0.6 + i * 0.24, 0.1, 0.04); w.rotation.set(PI / 2, 0, PI / 2); tb.add(w); } onWall(tb, 56.9, 1.6, 66, '-x'); }
  // cockpit: a checklist binder on the console, a mug holder
  { const b = box(R, 0.3, 0.05, 0.24, stdM(0x2a4a8a), 37.5, 0.93, 3.5); b.rotation.y = 0.2; const l = label('FLT CHKLST', 0.26); l.rotation.x = -PI / 2; l.position.set(37.5, 0.96, 3.5); R.add(l); }

  // the commons is a big room: give it its furniture. Lockers on the south wall, a second table by the window, a treadmill, a wall screen
  for (let i = 0; i < 6; i++) { const lk = M.makeLocker(false).root; put(lk, 10.6 + i * 0.95, 0, 38.55, PI); }
  col(10.1, 16.1, 38.1, 39, 2);
  { const t = new THREE.Group(); cyl(t, 0.75, 0.75, 0.05, stdM(0xd8d0c0, { roughness: 0.4 }), 0, 0.76, 0, 20); cyl(t, 0.08, 0.12, 0.74, dark, 0, 0.37, 0, 10); put(t, 14, 0, 22); col(13.3, 14.7, 21.3, 22.7, 0.8);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4, ch = M.makeSeat(); ch.scale.setScalar(0.8); put(ch, 14 + Math.sin(a) * 1.15, 0, 22 + Math.cos(a) * 1.15, a + PI); } }
  { const tm = new THREE.Group(); box(tm, 0.8, 0.18, 1.9, dark, 0, 0.09, 0); box(tm, 0.6, 0.02, 1.6, stdM(0x1a1a1a), 0, 0.19, 0); for (const s2 of [-1, 1]) box(tm, 0.05, 1.1, 0.05, steel, s2 * 0.38, 0.65, -0.8); box(tm, 0.8, 0.3, 0.1, dark, 0, 1.25, -0.82); put(tm, 33.5, 0, 37.6); col(33.1, 33.9, 36.65, 38.55, 1.3); }
  { const sc = new THREE.Group(); box(sc, 2.4, 1.3, 0.08, dark, 0, 0, 0); box(sc, 2.26, 1.16, 0.01, stdM(0x10161c, { roughness: 0.15, metalness: 0.4 }), 0, 0, 0.045); onWall(sc, 35.92, 1.7, 30.5, '-x'); }
  // metal shelf racks with labelled bins (they get fuller and messier as the years go)
  const binCols = [0x3a6ab8, 0xe8e0c8, 0xc8582a, 0x4a8a4a, 0x8a8a8a, 0xe8b020];
  const rack = (x, z, face, w = 1.6, tiers = 4) => {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) for (const sz of [0, 1]) box(g, 0.04, 2.1, 0.04, steel, sx * (w / 2 - 0.02), 1.05, sz * 0.45);
    for (let t = 0; t < tiers; t++) {
      const y = 0.15 + t * 0.55; box(g, w, 0.03, 0.5, steel, 0, y, 0.225);
      let xx = -w / 2 + 0.05; while (xx < w / 2 - 0.3) { const bw = 0.26 + ((xx * 13 + t) % 0.2); if (((xx * 7 + t * 3) % 1) < 0.15 + 0.35 * (1 - lived)) { xx += bw + 0.03; continue; }
        const bh = 0.2 + ((xx * 5 + t) % 0.15), bin = box(g, bw, bh, 0.4, stdM(binCols[Math.abs(Math.round(xx * 10 + t)) % binCols.length], { roughness: 0.6 }), xx + bw / 2, y + bh / 2 + 0.015, 0.225); bin.rotation.y = (lived - 0.5) * 0.15 * Math.sin(xx * 9);
        xx += bw + 0.03; }
    }
    onWall(g, x, 0, z, face); return g;
  };
  rack(35.45, 17.6, '-x'); rack(35.45, 19.4, '-x');                        // commons, by the galley
  rack(45, 60.05, '+z', 2.0); rack(50, 60.05, '+z', 2.0);                   // pod bay
  rack(21.05, 50.5, '+x', 1.4); rack(78, 42.0 - 0.05, '-z', 1.4);          // medical, comms
  col(34.9, 36, 16.7, 20.3, 2.2); col(44, 51, 60, 60.6, 2.2); col(21, 21.6, 49.7, 51.3, 2.2); col(77.3, 78.7, 41.4, 42, 2.2);
  // hydroponics racks along the north wall: three tiers of grow boxes under LED bars
  for (const x of [11.2, 13.2]) { const g = new THREE.Group(); for (const sx of [-1, 1]) box(g, 0.04, 2.0, 0.04, steel, sx * 0.48, 1.0, 0.25); for (let t = 0; t < 3; t++) { const gb = P.growBox(); gb.position.set(0, 0.05 + t * 0.65, 0.25); g.add(gb); } onWall(g, x, 0, 15.02, '+z'); }
  col(10.6, 13.8, 15, 15.6, 2.1);
  // the galley sink
  { const g = new THREE.Group(); box(g, 0.6, 0.02, 0.45, steel, 0, 0, 0); box(g, 0.5, 0.18, 0.36, stdM(0x6a6e72, { metalness: 0.8, roughness: 0.2 }), 0, -0.09, 0); const f = cyl(g, 0.015, 0.015, 0.3, steel, 0, 0.15, -0.18, 8); void f; const sp = cyl(g, 0.012, 0.012, 0.18, steel, 0, 0.3, -0.1, 8); sp.rotation.x = PI / 2; put(g, 19.2, 0.955, 15.45); }
  // a kitchen island with stools, in front of the galley
  { const g = new THREE.Group(); box(g, 3.0, 0.9, 0.9, stdM(0x8a8070), 0, 0.45, 0); box(g, 3.1, 0.05, 1.0, stdM(0xe8e2d4, { roughness: 0.4 }), 0, 0.925, 0); put(g, 28, 0, 21.5); col(26.45, 29.55, 21, 22, 1);
    for (const dx of [-1, 0, 1]) { const st = new THREE.Group(); cyl(st, 0.17, 0.17, 0.05, fabricMat(0x3a4250), 0, 0.7, 0, 12); cyl(st, 0.025, 0.025, 0.68, steel, 0, 0.34, 0, 6); cyl(st, 0.16, 0.16, 0.02, steel, 0, 0.01, 0, 12); put(st, 28 + dx, 0, 22.4); } }
  if (lived <= 0) return;
  const at = (th) => lived >= th;
  // ================= LIVED IN
  // the commons table: mugs, pouches, cards
  if (at(0.2)) { put(P.mug(), 21.2, 0.8, 31.3, 0.3); put(P.pouch(), 23.6, 0.8, 31.8, 1); put(P.drink(), 24.3, 0.8, 31.2, 0.2); }
  if (at(0.35)) {
    // paper chains Darren hung for Christmas, and never took down
    const chain = (a, b, sag, colA) => { const n = 26; for (let i = 0; i <= n; i++) { const k = i / n, p = a.clone().lerp(b, k); p.y -= Math.sin(k * PI) * sag; const r = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 4, 8), stdM(colA[i % colA.length], { roughness: 0.9 })); r.position.copy(p); r.rotation.set(i % 2 ? PI / 2 : 0, (b.x - a.x) ? PI / 2 : 0, 0); R.add(r); } };
    chain(new THREE.Vector3(10, 2.55, 16), new THREE.Vector3(35, 2.55, 16), 0.35, [0xc8201a, 0x2a8a3a, 0xe8c030]);
    chain(new THREE.Vector3(10, 2.55, 38), new THREE.Vector3(35, 2.55, 38), 0.35, [0xc8201a, 0x2a8a3a, 0xffffff]);
    put(P.controller(), 22.0, 0.48, 36.0, 0.5); put(P.headphones(), 23.9, 0.5, 35.9, 1.1);
    put(P.cargoNet(), 9.2, 0.4, 16.5, PI / 2);
    for (const [x, z] of [[22.6, 31.6], [22.4, 31.7], [22.8, 31.5]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.09), stdM(0xf4f0e8)); c.position.set(x, 0.795, z); c.rotation.y = x * 7; R.add(c); }
    put(P.note('MOVIE NIGHT FRI', '#f7e463'), 35.93, 1.45, 23.4, -PI / 2);
  }
  if (at(0.35)) {
    // Case planted the sunflower seeds: a grow box by the window, taller every chapter
    const gb = P.growBox(); put(gb, 9.8, 0, 19.5, PI / 2); col(9.5, 10.1, 19, 20, 0.8);
    const h = 0.3 + lived * 1.1, stem = cyl(R, 0.015, 0.02, h, stdM(0x4a8a2a), 9.8, 0.32 + h / 2, 19.5, 6); void stem;
    if (lived >= 0.6) { const fl = new THREE.Group(); cyl(fl, 0.07, 0.07, 0.03, stdM(0x4a2a10), 0, 0, 0, 12).rotation.x = PI / 2; for (let i = 0; i < 12; i++) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), stdM(0xf0b020)); pt.scale.set(1, 0.35, 0.5); const a = i / 12 * PI * 2; pt.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0); pt.rotation.z = a; fl.add(pt); } put(fl, 10.1, 0.32 + h, 19.5, PI / 2); }
    for (let i = 0; i < 3; i++) { const bb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), fabricMat([0x8a3a2a, 0x2a5a8a, 0x5a7a3a][i])); bb.scale.set(1, 0.6, 1); put(bb, 19.6 + i * 2.4, 0.25, 37.2); }
    { const rg = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), fabricMat(0x7a5a4a)); rg.rotation.x = -PI / 2; rg.position.set(22.5, 0.012, 36.6); R.add(rg); }
    for (let i = 0; i < 9; i++) { const ph = P.photo(i + 3); put(ph, 35.93, 1.3 + (i % 3) * 0.2, 25.2 + Math.floor(i / 3) * 0.18 + (i % 2) * 0.05, -PI / 2); }
    if (lived < 0.5) {   // Day 112 is the middle of December: a foil tree on the end of the table
      const tr = new THREE.Group(); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28 - i * 0.07, 0.3, 8), stdM(0x2a8a3a, { metalness: 0.6, roughness: 0.3 })); c.position.y = 0.2 + i * 0.18; tr.add(c); }
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffe060 })); st.position.y = 0.72; tr.add(st); put(tr, 20.4, 0.79, 31.5);
    }
  }
  if (at(0.6)) {
    // a laundry line strung across the corner, shirts drying
    { const ln = cyl(R, 0.005, 0.005, 6, stdM(0xdddddd), 31.5, 2.2, 18, 4); ln.rotation.z = PI / 2; for (let i = 0; i < 5; i++) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshStandardMaterial({ color: [0x8a2a22, 0x2a4a6a, 0xe8e4d8, 0x3a5a3a, 0xb8a040][i], side: THREE.DoubleSide, roughness: 0.95 })); sh.position.set(29.2 + i * 1.1, 1.88, 18); sh.rotation.z = (i % 2 - 0.5) * 0.08; R.add(sh); } }
    put(P.ball(), 25, 0, 37); put(P.cardTable ? P.cardTable() : P.ball(), 30, 0, 24); col(29.4, 30.6, 23.4, 24.6, 0.8);
  }
  if (at(0.85)) {
    // a blanket fort behind the couches: they've been sleeping out here together
    { const ft = new THREE.Group(); const bl = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.4, 4, 1, true), new THREE.MeshStandardMaterial({ color: 0x6a5a8a, side: THREE.DoubleSide, roughness: 0.95 })); bl.position.y = 0.7; bl.rotation.y = PI / 4; ft.add(bl); put(ft, 29, 0, 36.6); col(28, 30, 35.6, 37.6, 1.4); }
    for (let i = 0; i < 6; i++) put(P.pouch(), 22 + i * 0.3, 0.8, 30.9 + (i % 2) * 0.2, i);
  }
  if (at(0.6)) {
    put(P.trashBag(), 29.9, 0, 16.0); put(P.laundry(fabricMat(0x5a5a62)), 44.0, 0, 28.0, 0.7);
    put(P.toolbox(), 41.5, 0, 45.5, 0.2); col(41.2, 41.85, 45.2, 45.8, 0.4); put(P.wrench(), 41.3, 0.01, 46.2, 1.2);
    for (const [t, z, c] of [['DON\'T TOUCH CLAMP B -C', 35, '#f7e463'], ['WHO TOOK MY TAPES -D', 40, '#ff9fb0'], ['scrubber filter tues', 44, '#9fd0ff'], ['LIGHTS OUT 23:00', 25, '#b0f0a0']]) put(P.note(t, c), 41.97, 1.5, z, -PI / 2);
    put(P.spool(), 25.5, 0, 70.5); col(25.05, 25.95, 70.05, 70.95, 0.6); put(P.bike(), 55.5, 0, 61.5, PI / 2); col(54.9, 56.1, 61, 62, 1);
    put(P.laptop('edit'), 51.6, 0.79, 49.2, PI); put(P.drink(), 52.4, 0.79, 49.4); put(P.mug(), 53.3, 0.79, 49.4);
    put(P.poster(), 45.05, 1.7, 21, PI / 2); put(P.poster(), 57.05, 1.7, 21, PI / 2);
    for (const [x, z] of [[46, 18.1], [58.3, 18.1], [70.5, 18.1]]) { put(P.photo(Math.round(x)), x, 1.6, z); put(P.photo(Math.round(x) + 1), x + 0.18, 1.45, z); }
    put(P.board(), 39.04, 1.75, 40.5, PI / 2);
  }
  if (at(0.85)) {
    put(P.sleepingBag(fabricMat(0x3a5a8a)), 12, 0, 38.6, PI);   // somebody's been sleeping out here by the window
    put(P.trashBag(), 30.6, 0, 16.2); put(P.trashBag(), 41.6, 0, 56.0);
    for (let i = 0; i < 7; i++) put(P.drink(), 15.8 + i * 1.7, 0.95, 15.6 + (i % 2) * 0.1, i);
    for (const [x, z] of [[66, 29.5], [80, 27.5]]) { const c = M.makeCrate(0.8, 0.8, 0.8, 'SPARES'); put(c, x, 0, z, 0.3); col(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.8); }
    put(P.laundry(fabricMat(0x8a2a22)), 25, 0, 37.4, 1.3); put(P.mug(), 9.6, 0.46, 30.5);
    for (const [t, z] of [['DAY 431', 52], ['STAY TOGETHER', 20], ['COUNT YOURSELVES', 32]]) put(P.note(t, '#ffffff'), 39.03, 1.4, z, PI / 2);
  }
  if (at(1)) {
    put(P.keyDrawings(), 45.05, 1.5, 36, PI / 2);   // Mateo's walls: pages of keys
    for (const [x, z] of [[47, 38.9], [50, 38.9]]) put(P.note('KEYS', '#ffffff'), x, 1.3, z, PI);
  }
}
