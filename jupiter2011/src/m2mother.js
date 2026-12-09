// THE MOTHER. What makes the kies. Built for this game.
// A gaunt, hunched, digitigrade thing: dead-plant sinew over bone, a crest of spines down her back,
// a long whip of a tail, long arms with long fingers, and more, smaller arms folded against her ribs.
// Her head is a dead horse's skull, gone strange: roots growing out of the eye sockets, gold pinpoints
// deep inside, curved prongs off the jaw. The faces of everyone she ever copied push out of her chest.
// She can fold down to the size of a person and run on all fours, or unfold until she fills a cavern.
import { THREE, G, rand, clamp } from './core.js';
import * as M from './models.js';
import { blockHead } from './blockhead.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
let MATS = null;
function mats() {
  if (MATS) return MATS;
  // sinew: long fibres like a dead vine, dark grey-brown, a little gold running in the grooves
  const fib = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#2c2723'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const xx = rand(0, w), ww = rand(1, 5); x.fillStyle = `rgba(${rand(20, 90) | 0},${rand(18, 74) | 0},${rand(14, 60) | 0},${rand(0.25, 0.7)})`; x.fillRect(xx, 0, ww, h); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${rand(0.2, 0.5)})`; x.fillRect(rand(0, w), 0, 1, h); }
    for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(200,180,150,0.12)'; x.fillRect(0, rand(0, h), w, rand(1, 3)); }   // cross-cracks
  });
  fib.colorSpace = THREE.SRGBColorSpace; fib.repeat.set(2, 2);
  const vein = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffb040'; for (let i = 0; i < 9; i++) { x.lineWidth = rand(1, 2.2); x.beginPath(); let xx = rand(0, w); x.moveTo(xx, 0); for (let y = 0; y <= h; y += 16) { xx += rand(-6, 6); x.lineTo(xx, y); } x.stroke(); } });
  vein.repeat.set(2, 2);
  const dirt = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#d8cdb4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${rand(60, 120) | 0},${rand(50, 100) | 0},${rand(30, 70) | 0},${rand(0.05, 0.3)})`; x.fillRect(rand(0, w), rand(0, h), rand(1, 6), rand(1, 6)); } x.strokeStyle = 'rgba(40,30,20,0.6)'; for (let i = 0; i < 10; i++) { x.lineWidth = rand(0.5, 1.5); x.beginPath(); let a = rand(0, w), b = rand(0, h); x.moveTo(a, b); for (let k = 0; k < 6; k++) { a += rand(-14, 14); b += rand(-14, 14); x.lineTo(a, b); } x.stroke(); } });
  dirt.colorSpace = THREE.SRGBColorSpace;
  MATS = {
    skin: new THREE.MeshStandardMaterial({ map: fib, roughness: 0.62, metalness: 0.08, emissive: 0xffa030, emissiveMap: vein, emissiveIntensity: 0.12 }),
    bone: new THREE.MeshStandardMaterial({ map: dirt, roughness: 0.78 }),
    claw: new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.3, metalness: 0.2 }),
    hole: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    gold: new THREE.MeshBasicMaterial({ color: 0xffc040, toneMapped: false }),
    root: new THREE.MeshStandardMaterial({ color: 0x4a3c2c, roughness: 0.9 }),
    membrane: new THREE.MeshStandardMaterial({ color: 0x3a2e2a, roughness: 0.5, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  };
  return MATS;
}
// a limb segment: lathe profile from the joint (y=0) along -y, muscle bulge near the top
const SEG = new Map();
function seg(len, r0, r1, bulge = 1.25, up = false) {
  const k = [len, r0, r1, bulge, up].join(); if (SEG.has(k)) return SEG.get(k);
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, r = (r0 + (r1 - r0) * t) * (1 + (bulge - 1) * Math.sin(Math.min(1, t * 1.6) * PI)); pts.push(new THREE.Vector2(Math.max(0.004, r), (up ? 1 : -1) * t * len)); }
  if (!up) pts.reverse();
  const g = new THREE.LatheGeometry(pts, 9); SEG.set(k, g); return g;
}
const mesh = (g, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
const grp = (par, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); par.add(g); return g; };
const tube = (pts, r, m, par) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 5), m, par);

// a clawed hand: palm, n long fingers of three joints, black claws
function hand(par, n, fl, m) {
  const fingers = [];
  mesh(new THREE.BoxGeometry(0.09, 0.12, 0.04), m.skin, par, 0, -0.06, 0);
  for (let f = 0; f < n; f++) {
    let p = grp(par, (f - (n - 1) / 2) * 0.03, -0.11, 0, 0.2, 0, (f - (n - 1) / 2) * 0.12); const fj = [p];
    for (let k = 0; k < 3; k++) { const L = fl * (1 - k * 0.2); mesh(seg(L, 0.012 - k * 0.002, 0.009 - k * 0.002, 1.1), m.skin, p); const nx = grp(p, 0, -L, 0, 0.35); fj.push(nx); p = nx; }
    const cl = mesh(new THREE.ConeGeometry(0.008, 0.07, 5), m.claw, p, 0, -0.03, 0.006); cl.rotation.x = PI + 0.4;
    fingers.push(fj);
  }
  return fingers;
}

export function makeMother({ faces = ['rakai', 'darren', 'forest', 'joe'] } = {}) {
  const m = mats();
  const root = new THREE.Group();
  const mo = { root, t: 0, faces: [], arms: [], extra: [], wake: 0.4, sing: 1, mode: 'idle', ph: 0, g: 0, speed: 0, target: null, gazeYaw: 0, eyes: [], cords: [] };
  // ---- skeleton
  const hips = grp(root, 0, 1.12, 0);
  mesh(new THREE.SphereGeometry(0.15, 10, 8).scale(1, 0.75, 0.9), m.skin, hips);
  const waist = grp(hips, 0, 0.02, 0, 0.75);
  mesh(seg(0.36, 0.085, 0.13, 0.85, true), m.skin, waist);                         // starved waist
  const chest = grp(waist, 0, 0.34, 0, 0.4);
  const cage = mesh(new THREE.SphereGeometry(1, 14, 12).scale(0.24, 0.34, 0.2), m.skin, chest, 0, 0.26, 0);
  { const rg = []; for (let i = 0; i < 7; i++) { const r = new THREE.TorusGeometry(1, 0.05, 5, 16, PI * 1.2); r.rotateZ(-PI * 0.1); r.rotateY(PI / 2); r.scale(0.25, 0.25, 0.215); r.translate(0, 0.08 + i * 0.065, 0.01); rg.push(r); } mesh(mergeGeometries(rg), m.bone, chest); }   // ribs showing through
  mesh(new THREE.SphereGeometry(1, 10, 8).scale(0.3, 0.1, 0.17), m.skin, chest, 0, 0.5, -0.02);   // shoulder yoke
  // neck: three vertebrae forward and up, head on the end
  const neck = []; let np = grp(chest, 0, 0.56, 0.04, 0.55);
  for (let i = 0; i < 3; i++) { mesh(seg(0.13, 0.05, 0.045, 1.2, true), m.skin, np); mesh(new THREE.BoxGeometry(0.05, 0.04, 0.09), m.bone, np, 0, 0.07, -0.05); neck.push(np); np = grp(np, 0, 0.13, 0, 0.25); }
  const head = grp(np, 0, 0.02, 0); mo.head = head;
  // ---- the skull: long, a horse's, dead a long time
  {
    const cr = mesh(new THREE.SphereGeometry(0.12, 12, 10).scale(1, 0.85, 1.2), m.bone, head, 0, 0.02, -0.02);
    const sn = new THREE.BoxGeometry(0.15, 0.12, 0.44, 2, 2, 6); { const p = sn.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 0.22, k = 1 - 0.55 * (z / 0.44); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * (0.6 + 0.4 * k) + (p.getY(i) > 0 ? -z * 0.06 : 0)); } sn.computeVertexNormals(); }
    mesh(sn, m.bone, head, 0, -0.02, 0.24);
    for (const s of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.042, 10, 8), m.hole, head, s * 0.085, 0.045, 0.085);                       // socket
      const pin = mesh(new THREE.SphereGeometry(0.009, 6, 5), m.gold, head, s * 0.085, 0.045, 0.11); mo.eyes.push(pin);
      mesh(new THREE.BoxGeometry(0.06, 0.025, 0.07), m.bone, head, s * 0.085, 0.085, 0.09).rotation.z = s * 0.25;    // brow
      // roots growing out of the sockets
      tube([V(s * 0.085, 0.045, 0.1), V(s * 0.15, 0.09, 0.16), V(s * 0.22, 0.05, 0.12), V(s * 0.28, 0.1, 0.04)], 0.008, m.root, head);
      tube([V(s * 0.08, 0.03, 0.1), V(s * 0.12, -0.04, 0.18), V(s * 0.1, -0.12, 0.2)], 0.006, m.root, head);
      // crown prongs: curved, forward and out
      tube([V(s * 0.08, 0.06, -0.06), V(s * 0.24, 0.16, -0.02), V(s * 0.34, 0.12, 0.12), V(s * 0.36, 0.02, 0.24)], 0.014, m.bone, head);
    }
    mesh(new THREE.BoxGeometry(0.04, 0.012, 0.1), m.hole, head, 0, 0.035, 0.34);    // nasal slit
    // jaw, with prongs off the sides like mandibles
    const jaw = grp(head, 0, -0.06, 0.0); mo.jaw = jaw;
    const jg = new THREE.BoxGeometry(0.12, 0.04, 0.4, 2, 1, 5); { const p = jg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 0.2; p.setX(i, p.getX(i) * (1 - 0.5 * z / 0.4)); } jg.computeVertexNormals(); }
    mesh(jg, m.bone, jaw, 0, -0.02, 0.21);
    for (const s of [-1, 1]) tube([V(s * 0.06, -0.03, 0.08), V(s * 0.17, -0.06, 0.16), V(s * 0.22, -0.16, 0.3), V(s * 0.18, -0.24, 0.38)], 0.012, m.bone, jaw);
    const tg = [], tg2 = [];
    for (let i = 0; i < 9; i++) { const z = 0.1 + i * 0.035, w = 0.06 * (1 - i / 14); for (const s of [-1, 1]) { const a = new THREE.ConeGeometry(0.008, 0.035, 4); a.rotateX(PI); a.translate(s * w, -0.08, z); tg.push(a); const b = new THREE.ConeGeometry(0.007, 0.03, 4); b.translate(s * w * 0.95, 0.01, z + 0.01); tg2.push(b); } }
    mesh(mergeGeometries(tg), m.bone, head); mesh(mergeGeometries(tg2), m.bone, jaw);
  }
  // ---- a crest of spines down her back, neck to tail
  const spine = (par, n, y0, y1, z, s0, s1) => { const gs = []; for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), h = s0 + (s1 - s0) * t; const c = new THREE.ConeGeometry(h * 0.18, h, 5); c.translate(0, h / 2, 0); c.rotateX(-PI * 0.62 + rand(-0.1, 0.1)); c.translate(rand(-0.01, 0.01), y0 + (y1 - y0) * t, z); gs.push(c); } mesh(mergeGeometries(gs), m.bone, par); };
  spine(chest, 7, 0.1, 0.55, -0.17, 0.12, 0.2); spine(waist, 4, 0.02, 0.32, -0.1, 0.06, 0.1); neck.forEach((n2) => spine(n2, 2, 0.02, 0.1, -0.05, 0.14, 0.11));
  // kies nesting in the spines
  for (let i = 0; i < 3; i++) { const k = M.makeKey('key'); k.group.scale.setScalar(0.05); k.group.position.set(rand(-0.06, 0.06), 0.2 + i * 0.12, -0.22); k.group.rotation.set(rand(-1, 1), rand(0, 6), rand(-1, 1)); chest.add(k.group); k.glow = 0.4; mo.cords.push({ k }); }
  // ---- legs: digitigrade, long, wrong
  const legs = [];
  for (const s of [-1, 1]) {
    const th = grp(hips, s * 0.12, -0.02, 0, -0.55, 0, s * 0.06); mesh(seg(0.5, 0.075, 0.05, 1.3), m.skin, th);
    const sh = grp(th, 0, -0.5, 0, 1.35); mesh(seg(0.5, 0.05, 0.03, 1.2), m.skin, sh);
    const mt = grp(sh, 0, -0.5, 0, -1.0); mesh(seg(0.36, 0.03, 0.025, 1.05), m.skin, mt);
    const ft = grp(mt, 0, -0.36, 0, 0.2);
    for (let f = 0; f < 3; f++) { const tg = grp(ft, (f - 1) * 0.03, 0, 0, -1.25, (f - 1) * 0.3); mesh(seg(0.12, 0.014, 0.008, 1.1), m.skin, tg); mesh(new THREE.ConeGeometry(0.01, 0.06, 5), m.claw, tg, 0, -0.14, 0).rotation.x = PI; }
    legs.push({ th, sh, mt, ft, s, b: [th.rotation.x, sh.rotation.x, mt.rotation.x] });
  }
  // ---- arms: two long ones from the shoulders, four small ones folded against the ribs
  const arm = (par, x, y, z, rx, rz, L, r, fingers, fl) => {
    const sh = grp(par, x, y, z, rx, 0, rz); mesh(new THREE.SphereGeometry(r * 1.2, 8, 6), m.skin, sh);
    mesh(seg(L * 0.48, r, r * 0.7, 1.3), m.skin, sh);
    const el = grp(sh, 0, -L * 0.48, 0, -0.5); mesh(seg(L * 0.52, r * 0.75, r * 0.45, 1.15), m.skin, el);
    const wr = grp(el, 0, -L * 0.52, 0, 0.2); const fj = hand(wr, fingers, fl, m);
    return { sh, el, wr, fj, b: [rx, rz, -0.5], ph: rand(0, 6) };
  };
  for (const s of [-1, 1]) mo.arms.push(Object.assign(arm(chest, s * 0.27, 0.48, 0.03, -1.0, s * 0.25, 1.05, 0.045, 4, 0.1), { s }));
  for (const s of [-1, 1]) for (const [y, L] of [[0.25, 0.5], [0.08, 0.42]]) mo.extra.push(Object.assign(arm(chest, s * 0.2, y, 0.08, -0.4, s * 1.1, L, 0.025, 3, 0.05), { s }));
  // ---- tail: a long whip
  const tail = []; let tp = grp(hips, 0, -0.02, -0.12, 1.15);
  for (let i = 0; i < 16; i++) { const L = 0.13, r = 0.055 * (1 - i / 17) + 0.006; mesh(seg(L, r, r * 0.92, 1.05), m.skin, tp); if (i % 2 === 0) mesh(new THREE.ConeGeometry(r * 0.5, r * 2, 4), m.bone, tp, 0, -L * 0.4, -r).rotation.x = -PI * 0.55; tail.push(tp); tp = grp(tp, 0, -L, 0, 0.06); }
  // ---- stolen faces pushing out through her chest
  mo.addFace = (key, dir, { scale = 0.3, emerge = 0 } = {}) => {
    const d = dir.clone().normalize(); const p = V(d.x * 0.24, 0.26 + d.y * 0.34, d.z * 0.2);
    const holder = new THREE.Group(); holder.position.copy(p); chest.add(holder); holder.lookAt(chest.localToWorld(p.clone().add(d)));
    holder.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d));
    const hd = new THREE.Group(); hd.scale.setScalar(scale); holder.add(hd);
    const VH = blockHead({ ...M.CREW[key] }, hd, new THREE.MeshBasicMaterial({ color: 0x050505 }));
    hd.traverse((o) => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(0x8a8078), 0.45); } });   // drained grey
    mesh(new THREE.TorusGeometry(scale * 0.17, scale * 0.05, 6, 16), m.membrane, holder, 0, 0, -scale * 0.02);
    const f = { key, holder, head: hd, VH, out: emerge, t: rand(0, 5), scale };
    hd.position.z = -scale * 0.25 * (1 - emerge); mo.faces.push(f); return f;
  };
  mo.spots = [V(0.35, 0.3, 1), V(-0.35, 0.25, 1), V(0, -0.15, 1), V(0.55, -0.25, 0.8), V(-0.55, -0.3, 0.8), V(0.15, 0.6, 0.9), V(-0.2, 0.62, 0.85), V(0.8, 0.1, 0.4)];
  mo.nextSpot = 0;
  faces.forEach((k) => mo.addFace(k, mo.spots[mo.nextSpot++], { emerge: 1 }));
  // ---- the gaze: a cone of gold light out of the sockets when she's big. stealth() reads mo.gaze (a fake actor).
  const gazeL = new THREE.SpotLight(0xffc860, 0, 90, 0.22, 0.5, 1.2); root.add(gazeL, gazeL.target); mo.gazeL = gazeL;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); G.world.add(beam); mo.beam = beam;
  mo.gaze = { root: new THREE.Object3D(), state: 'idle', name: 'THE MOTHER', update() {} };
  mo.sweep = { center: 0, amp: 0.7, period: 9, on: true };
  // ---- size: human (1) .. leviathan (12+)
  mo.size = 1;
  mo.setSize = (s, dur = 2.5) => new Promise((res) => { const s0 = mo.size; let t = 0; const step = (dt) => { t += dt; const k = Math.min(1, t / dur), e = k * k * (3 - 2 * k); mo.size = s0 + (s - s0) * e; root.scale.setScalar(mo.size); if (k >= 1) { G.updaters.splice(G.updaters.indexOf(step), 1); res(); } }; G.updaters.push(step); });
  // ---- moving: walk or run (on all fours) to a point
  mo.moveTo = (p, speed = 5) => new Promise((res) => { mo.target = p.clone(); mo.speed = speed; mo.sweep.on = false; mo._res = res; });
  mo.stop = () => { mo.target = null; mo.speed = 0; if (mo._res) { const r = mo._res; mo._res = null; r(); } };
  const hw = V(), tgt = V();
  mo.update = (dt) => {
    mo.t += dt; const t = mo.t, S = mo.size;
    // locomotion
    if (mo.target) {
      const P = root.position, dx = mo.target.x - P.x, dz = mo.target.z - P.z, d = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz); let dy = want - root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); root.rotation.y += dy * Math.min(1, dt * 8);
      const st = Math.min(d, mo.speed * dt); P.x += dx / (d || 1) * st; P.z += dz / (d || 1) * st;
      if (d < 0.15 * S + 0.05) mo.stop();
    }
    const run = clamp(mo.target ? mo.speed / (2.2 * S) : 0, 0, 1);
    mo.g += ((mo.target ? 1 : 0) - mo.g) * Math.min(1, dt * 6);
    mo.ph += dt * (mo.target ? mo.speed / (0.55 * S) : 0);
    const g = mo.g, ph = mo.ph, br = Math.sin(t * 1.3);
    // posture: hunched; drops onto all fours to run
    hips.position.y = 1.12 - run * 0.38 + Math.abs(Math.sin(ph)) * 0.05 * g;
    waist.rotation.x = 0.75 + run * 0.55 + br * 0.03;
    chest.rotation.x = 0.4 + run * 0.15 + br * 0.04;
    cage.scale.set(0.24 * (1 + br * 0.03), 0.34, 0.2 * (1 + br * 0.05));
    legs.forEach((L, i) => { const p = ph + i * PI; L.th.rotation.x = L.b[0] + Math.sin(p) * 0.55 * g - run * 0.25; L.sh.rotation.x = L.b[1] + Math.max(0, Math.sin(p + 1.2)) * 0.7 * g + run * 0.3; L.mt.rotation.x = L.b[2] - Math.max(0, Math.sin(p + 0.4)) * 0.4 * g; });
    mo.arms.forEach((a, i) => {
      const p = ph + (i ? 0 : PI) + 0.6;
      if (mo.mode === 'scream') { a.sh.rotation.x += (-1.9 - a.sh.rotation.x) * Math.min(1, dt * 8); a.sh.rotation.z += (a.s * 1.0 - a.sh.rotation.z) * Math.min(1, dt * 8); a.el.rotation.x = -0.2; }
      else { a.sh.rotation.x = a.b[0] - run * 0.9 + Math.sin(p) * 0.7 * g * (0.4 + run) + Math.sin(t * 0.7 + a.ph) * 0.06; a.sh.rotation.z = a.b[1] + Math.sin(t * 0.5 + a.ph) * 0.05; a.el.rotation.x = a.b[2] - Math.max(0, Math.sin(p + 1)) * 0.6 * g; }
      a.fj.forEach((f, k) => f.forEach((j, n) => { if (n) j.rotation.x = 0.3 + (mo.mode === 'scream' ? -0.2 : Math.sin(t * 2 + k + a.ph) * 0.12); }));
    });
    mo.extra.forEach((a, i) => { const tw = Math.sin(t * (3 + i) + a.ph) > 0.85 ? Math.sin(t * 40) * 0.25 : 0; a.sh.rotation.x = a.b[0] + Math.sin(t * 0.9 + a.ph) * 0.2 + tw; a.el.rotation.x = -1.6 + Math.sin(t * 1.3 + a.ph) * 0.25; });
    tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 1.7 - i * 0.45) * (0.08 + g * 0.06); if (i) s.rotation.x = 0.06 - run * 0.04 + Math.sin(t * 0.9 - i * 0.3) * 0.03; });
    // head: twitches; the jaw sings or screams
    const tw = Math.sin(t * 0.73) > 0.92 ? Math.sin(t * 31) * 0.12 : 0;
    head.rotation.set(-0.9 - run * 0.2 + tw * 0.5, Math.sin(t * 0.31) * 0.25 + tw, Math.sin(t * 0.43) * 0.12);
    mo.jaw.rotation.x = mo.mode === 'scream' ? 0.75 + Math.sin(t * 40) * 0.05 : 0.05 + (0.5 + Math.sin(t * 2.4) * 0.5) * 0.28 * mo.sing;
    for (const e of mo.eyes) e.scale.setScalar(0.6 + mo.wake * 0.9 + Math.sin(t * 6) * 0.08);
    m.skin.emissiveIntensity = 0.06 + mo.wake * 0.3 + Math.max(0, Math.sin(t * 1.4)) * 0.08;
    for (const c of mo.cords) c.k.update(dt, 0.2);
    for (const f of mo.faces) { f.t += dt; const mm = f.VH.mouth; if (mm) mm.scale.y = mm.userData.base.y * (1 + (0.5 + Math.sin(f.t * 2.4) * 0.5) * 3 * mo.sing); if (f.VH.eyes) f.VH.eyes.scale.y = Math.sin(f.t * 0.5) > 0.97 ? 0.1 : 1; f.head.position.z += (-f.scale * 0.25 * (1 - f.out) - f.head.position.z) * Math.min(1, dt * 0.6); }
    // gaze: big and standing still, she turns her whole body to look; small, she looks where she goes
    const sw = mo.sweep;
    if (!mo.target && sw.on) { mo.gazeYaw = sw.target != null ? sw.target : sw.center + Math.sin(t * PI * 2 / sw.period) * sw.amp; root.rotation.y += (mo.gazeYaw - root.rotation.y) * Math.min(1, dt * 1.5); }
    head.getWorldPosition(hw);
    const yaw = root.rotation.y + head.rotation.y;
    mo.gaze.root.position.set(hw.x, 0, Math.max(hw.z, mo.gazeMinZ ?? -1e9)); mo.gaze.root.rotation.y = yaw;
    const big = S > 3;
    gazeL.intensity = big ? 900 + mo.wake * 600 : 0; beam.visible = big;
    if (big) {
      tgt.set(hw.x + Math.sin(yaw) * 70, 0, hw.z + Math.cos(yaw) * 70);
      root.worldToLocal(gazeL.position.copy(hw)); root.worldToLocal(gazeL.target.position.copy(tgt));
      beam.position.copy(hw).add(tgt).multiplyScalar(0.5); beam.lookAt(tgt); beam.rotateX(-PI / 2); beam.scale.set(1, hw.distanceTo(tgt), 1);
    }
  };
  return mo;
}
