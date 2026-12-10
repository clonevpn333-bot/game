// THE RUN. Mission 2, after the cave: Nick drives the rover, Kai and Fair in the back, Mateo's pod on the sled.
// A winding forest road (it banks and climbs), a frozen river that melts behind you, then the rover floats and
// you sail across the black sea to the lander. The Mother comes up out of the hole behind you, and she is huge.
// First person the whole way: you're at the wheel, your camcorder on the dash.
import { THREE, G, rand, clamp, wait, waitFor } from './core.js';
import { HUD } from './hud.js';
import { A } from './audio.js';
import { forest, sea, terrain, fbm, sstep, forestGround, litter } from './m2world.js';
import { photoOn, photoTex } from './phototex.js';
import { makeMother } from './m2mother.js';
import * as TX from './textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const HALF = 6.5;                    // half the road's width you can steer across
const ICE = 0.6, WATER = 0.76;       // where the forest gives way to the frozen river, then open water

function buildTrack() {
  // forward is -z. Twists left and right, up and down hills, then flat out onto the ice and the sea.
  const pts = []; let x = 0, y = 0;
  for (let i = 0; i <= 30; i++) {
    const u = i / 30, z = -i * 40;
    if (u < ICE) { x += (i % 2 ? 1 : -1) * rand(14, 26) + Math.sin(i * 1.7) * 6; y = 0.25 + Math.max(0, Math.sin(i * 0.9) * 3.2 + Math.sin(i * 0.37) * 1.6); }
    else { x += Math.sin(i * 0.8) * 10; y += (0 - y) * 0.6; }
    pts.push(V(x, Math.max(u < ICE ? 0.25 : 0, y), z));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  const len = curve.getLength(), N = 900, S = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const r = V(t.z, 0, -t.x).normalize().negate();   // to the right of travel
    S.push({ u, p, t, r, bank: 0 });
  }
  // bank into the turns: the road leans with how hard it's curving
  for (let i = 1; i < N; i++) { const a = S[i - 1].t, b = S[i + 1].t; const turn = a.x * b.z - a.z * b.x; S[i].bank = clamp(turn * 18, -0.32, 0.32) * (S[i].u < ICE ? 1 : 0.2); }
  return { curve, len, S, N };
}
function frameAt(T, s) {
  const u = clamp(s / T.len, 0, 1), f = u * T.N, i = Math.min(T.N - 1, Math.floor(f)), k = f - i, A0 = T.S[i], B = T.S[i + 1];
  return { u, p: A0.p.clone().lerp(B.p, k), t: A0.t.clone().lerp(B.t, k).normalize(), r: A0.r.clone().lerp(B.r, k).normalize(), bank: A0.bank + (B.bank - A0.bank) * k };
}

function roadMesh(T, set) {
  const pos = [], col = [], idx = [], uv = [], W = HALF + 2.5, ph = !!photoTex('fo_mud');
  const dirt = new THREE.Color(ph ? 0xd8c8b0 : 0x3a2e20), moss = new THREE.Color(ph ? 0xb8c8a0 : 0x2a3a1c), ice = new THREE.Color(0xc8dce8), iceD = new THREE.Color(0x8aaabb);
  const end = Math.floor(T.N * WATER);
  for (let i = 0; i <= end; i++) {
    const s = T.S[i], lift = Math.sin(s.bank) * W;
    for (const side of [-1, 1]) {
      const q = s.p.clone().addScaledVector(s.r, side * W); q.y += side * lift + 0.02;
      pos.push(q.x, q.y, q.z); uv.push(side < 0 ? 0 : 2, i * T.len / T.N / 8);
      const c = s.u < ICE ? (Math.random() < 0.5 ? dirt : moss) : (Math.random() < 0.5 ? ice : iceD); col.push(c.r, c.g, c.b);
    }
    if (i < end) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); photoOn(rm, 'fo_mud', 1, 1, { normal: 1.4 });
  const m = new THREE.Mesh(g, rm);
  m.receiveShadow = true; set.add(m);
  // the ice, in slabs, so it can melt away slab by slab behind you
  const slabs = [], iceM = new THREE.MeshStandardMaterial({ color: 0xd8ecf4, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.92 }), thinM = iceM.clone();
  if (photoOn(iceM, 'fo_ice', 2.6, 1, { normal: 1.2 })) iceM.color.setHex(0xc8dce8);
  if (photoOn(thinM, 'fo_ice_thin', 2.6, 1, { normal: 1.4 })) thinM.color.setHex(0xc8dce8);
  for (let i = Math.floor(T.N * ICE); i < end; i += 6) {
    const s = T.S[i], sl = new THREE.Mesh(new THREE.BoxGeometry(W * 2.2, 0.5, 8.2), s.u > (ICE + WATER) / 2 ? thinM : iceM);
    sl.position.copy(s.p).setY(s.p.y - 0.22); sl.rotation.y = Math.atan2(s.t.x, s.t.z); set.add(sl); slabs.push({ m: sl, s: s.u * T.len, gone: false });
  }
  return { slabs };
}

function obstacles(T, set) {
  const photo = (m, k, r) => { photoOn(m, k, r, r, { normal: 1.6, keepColor: true }); m.color.multiplyScalar(2.2); return m; };
  const list = [], logM = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 }), rockM = new THREE.MeshStandardMaterial({ color: 0x4a4a48, roughness: 0.9, flatShading: true }), chunkM = new THREE.MeshStandardMaterial({ color: 0xe8f4fa, roughness: 0.15, flatShading: true });
  if (photoTex('fo_bark')) { photo(logM, 'fo_bark', 1); photo(rockM, 'fo_rock2', 1); rockM.flatShading = false; photo(chunkM, 'fo_ice', 1); chunkM.color.setHex(0xd8e8f0); }
  for (let s = 90; s < T.len * WATER - 20; s += rand(26, 40)) {
    const f = frameAt(T, s), lat = rand(-HALF + 1.2, HALF - 1.2), onIce = f.u > ICE;
    let m, w;
    if (onIce) { m = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.9, 1.4), 0), chunkM); w = 2.4; }
    else if (Math.random() < 0.55) { w = rand(3.2, 5.5); m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, w, 8), logM); m.rotation.z = PI / 2; }
    else { m = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.9, 1.4), 0), rockM); w = 2.4; }
    const g = new THREE.Group(); g.add(m); m.position.y = 0.5;
    g.position.copy(f.p).addScaledVector(f.r, lat); g.position.y += Math.sin(f.bank) * lat; g.rotation.y = Math.atan2(f.t.x, f.t.z);
    m.castShadow = true; set.add(g); list.push({ s, lat, w, g, hit: false });
  }
  return list;
}

// the rover: what you see from the driver's seat. A dash, a wheel, the hood, two roll bars.
function roverModel() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.6, metalness: 0.3 }), dk = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.6, metalness: 0.5 }), org = new THREE.MeshStandardMaterial({ color: 0xe86a20, roughness: 0.6 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  add(new THREE.BoxGeometry(2.6, 0.5, 4.2), body, 0, 0.75, -0.2);                 // chassis
  add(new THREE.BoxGeometry(2.4, 0.3, 1.6), body, 0, 1.0, -2.0, -0.18);           // hood
  add(new THREE.BoxGeometry(2.3, 0.35, 0.35), dk, 0, 1.2, -0.9);                  // dash
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 64; const sx = sc.getContext('2d');
  const scT = new THREE.CanvasTexture(sc); scT.colorSpace = THREE.SRGBColorSpace;
  const screen = add(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: scT }), 0.55, 1.4, -0.72, -0.5);
  const wheel = add(new THREE.TorusGeometry(0.22, 0.03, 6, 18), dk, -0.45, 1.38, -0.62, -0.9);
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), org, -1.2, 1.8, 0.4); add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), org, 1.2, 1.8, 0.4);
  add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), org, 0, 2.6, 0.4, 0, 0, PI / 2);
  for (const [x, z] of [[-1.35, -1.7], [1.35, -1.7], [-1.35, 1.3], [1.35, 1.3]]) add(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 12), dk, x, 0.55, z, 0, 0, PI / 2);
  const hl = new THREE.SpotLight(0xfff0d0, 600, 70, 0.6, 0.5, 1.2); hl.position.set(0, 1.3, -2.6); hl.target.position.set(0, 0, -30); g.add(hl, hl.target);
  // the sled with Mateo's pod, on a cable behind
  const sled = new THREE.Group(); sled.position.set(0, 0, 6); g.add(sled);
  const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 2.2, 4, 10), new THREE.MeshStandardMaterial({ color: 0xc8c4b8, roughness: 0.5, metalness: 0.4 })); pod.rotation.x = PI / 2; pod.position.y = 0.9; sled.add(pod);
  const bl = new THREE.PointLight(0xff3020, 6, 8, 1.4); bl.position.set(0, 1.8, 0); sled.add(bl);
  return { g, wheel, screen: { c: sc, x: sx, t: scT }, sled, beacon: bl };
}

// Resolves when you reach the lander. `line(who, text)` shows a timed line without stopping the drive.
export async function roverRun({ line = () => {} } = {}) {
  G.outside = true;
  G.scene.background = new THREE.Color(0x0a1612); G.scene.fog = new THREE.FogExp2(0x0c1a14, 0.012);
  const set = new THREE.Group(); G.world.add(set);
  set.add(TX.starField(1800, 700));
  set.add(new THREE.HemisphereLight(0x5a8a7a, 0x10140a, 0.75));
  const moon = new THREE.DirectionalLight(0xa0c0b0, 0.8); moon.position.set(-60, 120, 40); set.add(moon);
  const T = buildTrack();
  const { slabs } = roadMesh(T, set);
  // the forest crowds the road: nothing within 12 m of it
  const far = (x, z, d) => { for (let i = 0; i <= Math.floor(T.N * ICE); i += 6) { const p = T.S[i].p; if ((p.x - x) ** 2 + (p.z - z) ** 2 < d * d) return true; } return false; };
  let minX = 1e9, maxX = -1e9; T.S.forEach((s) => { minX = Math.min(minX, s.p.x); maxX = Math.max(maxX, s.p.x); });
  const zIce = T.S[Math.floor(T.N * ICE)].p.z;
  // the valley: the road runs along its floor, wooded slopes climb away on both sides
  const RS = []; for (let i = 0; i <= Math.min(T.N, Math.floor(T.N * ICE) + 30); i += 5) RS.push(T.S[i].p);
  const hgt = (x, z) => { let bd = 1e9, by = 0; for (const p of RS) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; by = p.y; } }
    const d = Math.sqrt(bd), wall = sstep(9, 70, d); return by - 0.4 + wall * (fbm(x * 0.016, z * 0.016) * 30 + 8) + Math.max(0, d - 9) * 0.12 + fbm(x * 0.25, z * 0.25, 2) * 0.3 * sstep(8, 14, d); };
  forest(set, null, { x0: minX - 90, x1: maxX + 90, z0: zIce + 10, z1: 40, n: 300, fill: 420, young: 260, path: (x, z) => far(x, z, 12), hgt });
  litter(set, { x0: minX - 70, x1: maxX + 70, z0: zIce + 10, z1: 40, n: 420, hgt, keep: (x, z) => !far(x, z, 8.5), big: (x, z) => !far(x, z, 11) });
  const gl = 200 - zIce;   // the forest floor, from behind the start to the riverbank
  const mossC = document.createElement('canvas'); mossC.width = mossC.height = 256; { const m = mossC.getContext('2d'); m.fillStyle = '#1c2a16'; m.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const g = rand(0, 1); m.fillStyle = g < 0.5 ? `rgba(${40 + rand(0, 30) | 0},${70 + rand(0, 50) | 0},${30 + rand(0, 20) | 0},0.5)` : `rgba(${20 + rand(0, 20) | 0},${22 + rand(0, 16) | 0},${14 + rand(0, 10) | 0},0.6)`; m.fillRect(rand(0, 256), rand(0, 256), rand(1, 4), rand(1, 4)); } }
  const mossT = new THREE.CanvasTexture(mossC); mossT.wrapS = mossT.wrapT = THREE.RepeatWrapping; mossT.colorSpace = THREE.SRGBColorSpace;
  const gM = new THREE.MeshStandardMaterial({ map: mossT, roughness: 1 }); forestGround(gM, { roots: 0.5 });
  terrain(set, gM, { cx: (minX + maxX) / 2, cz: 200 - gl / 2, w: maxX - minX + 260, d: gl, seg: G.quality === 'low' ? 60 : 90, h: hgt });
  // water from the river onward; the lander on the far shore
  const wEnd = T.S[T.N].p;
  sea(set, V((minX + maxX) / 2, -0.35, (zIce + wEnd.z) / 2 - 130), 900, Math.abs(wEnd.z - zIce) + 260);
  const shoreM = new THREE.MeshStandardMaterial({ color: 0x2a3220, roughness: 1 }); if (photoOn(shoreM, 'fo_stones', 10, 10, { normal: 1.6 })) shoreM.color.setHex(0xb0b0a8);
  const shore = new THREE.Mesh(new THREE.CylinderGeometry(40, 46, 4, 24), shoreM); shore.position.set(wEnd.x, -1.6, wEnd.z - 34); set.add(shore);
  const lander = new THREE.Group(); lander.position.set(wEnd.x, 0.4, wEnd.z - 30); set.add(lander);
  { const hull = new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: 0.5, metalness: 0.3 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 3.2, 12), hull); b.position.y = 3.4; lander.add(b);
    const tp = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 12), hull); tp.position.y = 5.9; lander.add(tp);
    const fl = new THREE.PointLight(0xfff0d8, 80, 60, 1.3); fl.position.set(0, 7, 4); lander.add(fl); }
  const obs = obstacles(T, set);
  // the rover
  const R = roverModel(); set.add(R.g);
  // her. Supersized.
  const mo = makeMother(); mo.size = 30; mo.root.scale.setScalar(30); set.add(mo.root); mo.wake = 1; mo.sing = 0; mo.noGround = true;
  const eyeL = new THREE.PointLight(0xffb020, 200, 120, 1.2); set.add(eyeL);
  // ===== water: spray and sheets pouring off her, foam rings, and the sea on your lens =====
  const wfx = (() => {
    const N = G.quality === 'low' ? 1500 : 3000, pos = new Float32Array(N * 3).fill(-999), vel = new Float32Array(N * 3), life = new Float32Array(N);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(225,238,242,0.55)'); gr.addColorStop(1, 'rgba(200,220,230,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: 0xcfe2ea, size: 9, transparent: true, opacity: 0.5, depthWrite: false })); pts.frustumCulled = false; set.add(pts);
    const ringM = new THREE.MeshBasicMaterial({ color: 0xe8f2f4, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const rings = []; let h = 0;
    return {
      emit(p, n, spread, vy = 0, vs = 4) { for (let k = 0; k < n; k++) { const i = h = (h + 1) % N; pos[i * 3] = p.x + rand(-spread, spread); pos[i * 3 + 1] = p.y + rand(-spread, spread) * 0.4; pos[i * 3 + 2] = p.z + rand(-spread, spread); vel[i * 3] = rand(-vs, vs); vel[i * 3 + 1] = vy + rand(-vs, vs) * 0.5; vel[i * 3 + 2] = rand(-vs, vs); life[i] = rand(2.5, 5); } },
      ring(p, r0, grow) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r0 * 1.12, 48), ringM.clone()); m.rotation.x = -PI / 2; m.position.set(p.x, -0.25, p.z); set.add(m); rings.push({ m, t: 0, grow }); },
      update(dt) {
        for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; vel[i * 3 + 1] -= 22 * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; if (pos[i * 3 + 1] < -0.4 || life[i] <= 0) { life[i] = 0; pos[i * 3 + 1] = -999; } }
        geo.attributes.position.needsUpdate = true;
        for (let k = rings.length - 1; k >= 0; k--) { const r = rings[k]; r.t += dt; r.m.scale.setScalar(1 + r.t * r.grow); r.m.material.opacity = Math.max(0, 0.6 - r.t * 0.12); if (r.t > 5) { r.m.removeFromParent(); r.m.geometry.dispose(); rings.splice(k, 1); } }
      },
    };
  })();
  const lens = document.createElement('div'); lens.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;opacity:0;transition:opacity 3s';
  for (let i = 0; i < 34; i++) { const d = document.createElement('div'), r = rand(14, 70); d.style.cssText = `position:absolute;left:${rand(0, 100)}%;top:${rand(0, 100)}%;width:${r}px;height:${r * rand(0.8, 1.3)}px;border-radius:50%;backdrop-filter:blur(3px) brightness(1.15);-webkit-backdrop-filter:blur(3px);background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.35),rgba(255,255,255,.04) 45%,rgba(0,0,0,.12));`; lens.appendChild(d); }
  document.body.appendChild(lens);
  const splashLens = () => { lens.style.transition = 'none'; lens.style.opacity = '1'; requestAnimationFrame(() => { lens.style.transition = 'opacity 4s'; lens.style.opacity = '0'; }); };
  // lightning over the sea, and a cold light on her, so you see every bit of her
  const flash = new THREE.DirectionalLight(0xdfe8ff, 0); flash.position.set(0, 200, 100); set.add(flash, flash.target);
  const onHer = new THREE.PointLight(0x9fb8d0, 0, 500, 1); set.add(onHer);
  // waterfalls: sheets of water pouring off her skull and jaw, streaks running down them
  const sheetT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.clearRect(0, 0, 64, 256);
    for (let i = 0; i < 90; i++) { const xx = rand(0, 64), w = rand(1, 4); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(230,240,245,0)'); g.addColorStop(rand(0.2, 0.6), `rgba(230,240,245,${rand(0.2, 0.7)})`); g.addColorStop(1, 'rgba(230,240,245,0)'); x.fillStyle = g; x.fillRect(xx, rand(-100, 100), w, rand(120, 256)); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const sheets = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sheetT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, color: 0xd8e6ec })); m.userData = { dx: rand(-1, 1), dz: rand(-1, 1), w: rand(6, 16), a: rand(0, PI) }; m.visible = false; set.add(m); sheets.push(m); }
  // ===== THE RISE: halfway across the sea her head comes up in front of you. She was never chasing. She was waiting. =====
  let lev = null; const LEV0 = T.len * WATER + 26, hw = V(), hOff = V();
  const levUp = (dt, P, cam, f0) => {
    const t = (lev.t += dt), fw = V(-Math.sin(R.g.rotation.y), 0, -Math.cos(R.g.rotation.y)), rt = V(-fw.z, 0, fw.x), HS = 70;
    if (!lev.at) { lev.at = P.clone().addScaledVector(fw, 170).addScaledVector(rt, -35); lev.at.y = 0; mo.size = HS; mo.root.scale.setScalar(HS); mo.target = null; mo.sweep.on = false; mo.stutter = 0; }
    const rise = clamp(t / 5.5, 0, 1), re = 1 - (1 - rise) ** 3, dive = clamp((t - 8) / 2.4, 0, 1), de = dive * dive, sink = clamp((t - 11) / 3.5, 0, 1);
    if (t < 10.3) lev.diveP = P.clone().addScaledVector(fw, 6 + v * 0.25);
    const up = lev.at.clone(); up.y = -60 + 120 * re;
    const Hd = up.lerp(V(lev.diveP.x, 5, lev.diveP.z), de); Hd.y -= sink * 130;
    mo.mode = t > 8 && t < 10.4 ? 'scream' : 'idle'; mo.lookTarget = cam.position; mo.wake = 1;
    mo.root.rotation.y = Math.atan2(P.x - mo.root.position.x, P.z - mo.root.position.z);
    mo.update(dt); mo.head.getWorldPosition(hw); hOff.subVectors(hw, mo.root.position); mo.root.position.copy(Hd).sub(hOff);
    // light her: the cold light, the eyes, and lightning every few seconds
    onHer.position.copy(hw).add(V(0, 40, 0)).addScaledVector(fw, -60); onHer.intensity = 9000 * (1 - sink);
    eyeL.position.copy(hw).addScaledVector(fw, -8); eyeL.intensity = 4000 * (1 - sink);
    if ((lev.fT = (lev.fT ?? 1.2) - dt) <= 0) { lev.fT = rand(1.4, 3.2); lev.fl = 1; A.play('boom', 0.25); }
    lev.fl = Math.max(0, (lev.fl || 0) - dt * 3.5); flash.intensity = (lev.fl > 0.6 || (lev.fl > 0.2 && lev.fl < 0.35) ? 6 : 0) * (1 - sink); flash.position.copy(P).add(V(-80, 200, -40)); flash.target.position.copy(hw);
    sheets.forEach((m, i) => { const u = m.userData, on = t < 10.4 && rise > 0.2 && sink < 0.05; m.visible = on || m.material.opacity > 0.02; m.material.opacity += ((on ? 0.6 : 0) - m.material.opacity) * Math.min(1, dt * 3);
      const top = hw.y - 2; m.position.set(hw.x + u.dx * HS * 0.12, Math.max(1, top / 2), hw.z + u.dz * HS * 0.12); m.scale.set(u.w, Math.max(1, top), 1); m.rotation.y = u.a + i; });
    sheetT.offset.y += dt * 1.6;
    // the water: pouring off her the whole way up, a skirt of spray where she breaks the surface, rings running out
    if (t < 10.4 && sink < 0.1) {
      wfx.emit(hw, Math.round(dt * 500), HS * 0.12, -2, 5);
      const wl = V(mo.root.position.x + hOff.x * 0.4, 0, mo.root.position.z + hOff.z * 0.4); if (rise < 1) wfx.emit(wl, Math.round(dt * 700), HS * 0.35, 26, 9);
      if ((lev.rT = (lev.rT || 0) - dt) <= 0) { lev.rT = 0.8; wfx.ring(wl, HS * 0.3, 0.9); }
    }
    if (t >= 10.4 && !lev.slam) { lev.slam = 1; wfx.emit(hw, 900, 9, 28, 12); wfx.ring(hw, 8, 3); splashLens(); G.shake = 1.8; A.play('boom', 1); A.monster('roar2', 1); v = 40; HUD.caption('the jaws SLAM shut right behind you · a wall of water comes down over the rover'); }
    if (t > 3 && !lev.c1) { lev.c1 = 1; HUD.caption('her head comes up out of the sea · the size of a mountain · water pouring off the antlers in sheets'); A.monster('growl', 1, 4); }
    if (t > 1.5 && !lev.l1) { lev.l1 = 1; line('KAI', 'What is that. Nick. What IS that—'); }
    if (t > 6 && !lev.l2) { lev.l2 = 1; line('FAIR', '...She wasn\'t chasing us. She was WAITING for us.'); }
    if (t > 8 && !lev.c2) { lev.c2 = 1; HUD.caption('she bends down toward you · the jaw drops open · you could drive the rover into it'); A.monster('roar', 1); G.shake = 0.8; }
    if (t > 8.5 && !lev.l3) { lev.l3 = 1; line('KAI', 'FLOOR IT! NICK, FLOOR IT!!'); }
    if (t > 12 && !lev.l4) { lev.l4 = 1; line('KAI', '(crying, laughing) GO GO GO GO GO'); }
    if (t < 10.4) v = Math.min(v, 14); G.shake = Math.max(G.shake, 0.25 * rise * (1 - sink));
    // you can't look away: the camera finds her
    const hl = hw.clone(); R.g.worldToLocal(hl); const wy = Math.atan2(-hl.x, -hl.z), wp = clamp(Math.atan2(hl.y - 1.75, Math.hypot(hl.x, hl.z)), -0.5, 0.95);
    let dy = wy - look; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); look += dy * Math.min(1, dt * 2.2); lookP += (wp - lookP) * Math.min(1, dt * 2.2);
    if (t > 14.5) { lev.done = true; onHer.intensity = 0; flash.intensity = 0; sheets.forEach((m) => { m.visible = false; }); mo.size = 30; mo.root.scale.setScalar(30); mo.lookTarget = null; mo.mode = 'idle'; sb = s - 90; }
  };
  // HUD: her distance on the bar, controls once
  const nm = document.querySelector('#boss .nm'); const nm0 = nm ? nm.textContent : ''; if (nm) nm.textContent = 'THE MOTHER · DISTANCE';
  HUD.boss(true, 0); HUD.caption(G.touch ? 'left stick: steer · push up: floor it' : 'W / ↑ floor it · A D steer · S brake', 0, 'hint');
  A.loop('rumble', true); A.loop('wind', true); A.musicIntensity(1);
  G.mode = 'cut'; G.canSkip = false; HUD.skip(false); HUD.letterbox(false); HUD.show(false); G.player.controls = false; HUD.fade(0);
  let s = 4, lat = 0, v = 10, latV = 0, sb = -70, vb = 18, look = 0, lookP = 0, bob = 0, hitT = 0, cp = 0, caught = false, done = false, said = {};
  if (G.roverFrom) { s = T.len * G.roverFrom; sb = s - 90; cp = 2; v = 16; G.roverFrom = 0; }   // test build: start out on the water
  const checkpoints = [0, T.len * ICE - 10, T.len * WATER + 4];
  const say1 = (k, who, text) => { if (said[k]) return; said[k] = 1; line(who, text); };
  const up = (dt) => {
    if (G.paused || done) return;
    const I = G.input, d = I.down;
    const gas = d.has('KeyW') || d.has('ArrowUp') || I.stick.y > 0.3 || I.mouseL, brake = d.has('KeyS') || d.has('ArrowDown') || I.stick.y < -0.4;
    const steer = (d.has('KeyD') || d.has('ArrowRight') ? 1 : 0) - (d.has('KeyA') || d.has('ArrowLeft') ? 1 : 0) + (Math.abs(I.stick.x) > 0.2 ? I.stick.x : 0);
    const onWater = s > T.len * WATER, vmax = onWater ? 19 : 31;
    v += ((brake ? 5 : gas ? vmax : vmax * 0.55) - v) * Math.min(1, dt * (gas ? 0.9 : 1.6));
    latV += (clamp(steer, -1, 1) * (onWater ? 6 : 9.5) - latV) * Math.min(1, dt * (onWater ? 2.5 : 6));
    lat += latV * dt;
    if (Math.abs(lat) > HALF) { lat = Math.sign(lat) * HALF; if (!onWater && v > 12) { v *= 0.97; G.shake = Math.max(G.shake, 0.25); if (Math.random() < dt * 6) A.play('hit', 0.25); } }
    s += v * dt;
    // logs, rocks, ice: hit one and you lose most of your speed
    for (const o of obs) if (!o.hit && Math.abs(o.s - s) < 1.6 && Math.abs(o.lat - lat) < o.w / 2 + 1.1) { o.hit = true; v *= 0.35; G.shake = 1; hitT = 0.4; A.play('boom', 0.6); A.play('hit', 0.8); o.g.visible = false; HUD.caption('CRUNCH · the rover bucks'); }
    // the ice melts away behind you: a slab sinks a moment after you cross it, or the second she's on it
    for (const sl of slabs) if (!sl.gone && (sl.s < s - 14 || sl.s < sb + 20)) { sl.gone = true; const m = sl.m, y0 = m.position.y; let t = 0; const k = (dt2) => { t += dt2; m.position.y = y0 - t * 1.2; m.rotation.z = Math.sin(t * 3) * 0.1; if (t > 2.5) { m.visible = false; G.updaters.splice(G.updaters.indexOf(k), 1); } }; G.updaters.push(k); if (Math.random() < 0.4) A.play('shatter', 0.25); }
    // her: always gaining unless you keep your foot down and your line clean
    const gap = s - sb;
    vb = gap > 110 ? 34 : gap > 60 ? v * 0.98 + 2.5 : v * 0.9 + 3.2;
    sb += vb * dt;
    HUD.boss(true, clamp(1 - (gap - 10) / 100, 0, 1));
    if (gap < 12 && !caught && !(lev && !lev.done)) { caught = true; }
    if (!lev && onWater && s > LEV0) lev = { t: 0 };
    // place the rover
    const f = frameAt(T, s);
    bob += dt * (onWater ? 1.6 : 9);
    const P = f.p.clone().addScaledVector(f.r, lat); P.y += Math.sin(f.bank) * lat + (onWater ? -0.55 + Math.sin(bob) * 0.18 : Math.sin(bob) * 0.03 * v / 20);
    R.g.position.copy(P); R.g.rotation.set(0, Math.atan2(-f.t.x, -f.t.z), 0); R.g.rotateZ(f.bank * 0.9 + (onWater ? Math.sin(bob * 0.7) * 0.06 : 0)); R.g.rotateX(Math.asin(clamp(f.t.y, -1, 1)) + (onWater ? Math.sin(bob) * 0.04 : 0));
    R.wheel.rotation.z = -steer * 0.8;
    // the sled swings behind
    R.sled.position.x = Math.sin(G.time * 1.3) * 0.4 - latV * 0.08;
    // her, behind, on the road
    if (!lev || lev.done) {
    const fb = frameAt(T, Math.max(0, sb)), M0 = fb.p.clone(); M0.y = onWater && sb > T.len * WATER ? -10 + Math.sin(G.time) * 1.5 : fb.p.y - 2;
    mo.root.position.copy(M0); mo.root.rotation.y = Math.atan2(fb.t.x, fb.t.z) + PI * 0;
    mo.target = M0.clone().addScaledVector(fb.t, 40); mo.speed = vb; mo.mode = gap < 35 ? 'scream' : 'idle';
    mo.update(dt); mo.root.position.copy(M0);
    eyeL.position.copy(M0).add(V(0, 60, 0)).addScaledVector(fb.t, 10);
    if (gap < 45 && Math.random() < dt * 0.8) { A.monster(Math.random() < 0.5 ? 'roar' : 'roar2', 0.7); G.shake = Math.max(G.shake, 0.5); }
    }
    // your eyes: the driver's seat, mouse looks around (back over your shoulder, if you dare)
    look += (I.dx || 0) * -0.0022; lookP += (I.dy || 0) * -0.0018; I.dx = 0; I.dy = 0;
    if (G.touch) look += (I.lookX || 0) * 0;   // touch: the right side drags the view as usual
    look = clamp(look, -2.6, 2.6); lookP = clamp(lookP, -0.6, 0.5);
    if (!(I.mouseR)) { look *= 1 - Math.min(1, dt * 0.6); lookP *= 1 - Math.min(1, dt * 0.6); }
    if (lev && !lev.done) levUp(dt, P, G.camera, f);
    wfx.update(dt);
    const cam = G.camera; cam.position.copy(P).add(V(0, 1.75, 0).applyQuaternion(R.g.quaternion)).add(V(-0.45, 0, -0.3).applyQuaternion(R.g.quaternion));
    cam.quaternion.copy(R.g.quaternion); cam.rotateY(look); cam.rotateX(lookP);
    if (hitT > 0) { hitT -= dt; cam.rotateZ(Math.sin(hitT * 40) * 0.03); }
    cam.position.x += rand(-1, 1) * 0.012 * v / 20; cam.position.y += rand(-1, 1) * 0.01 * v / 20;
    // the dash screen: speed and her distance
    const x = R.screen.x; x.fillStyle = '#050a08'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#5df08a'; x.font = 'bold 18px monospace'; x.fillText(`${Math.round(v * 3.6)} KM/H`, 6, 24);
    x.fillStyle = gap < 40 ? '#ff4030' : '#ffb347'; x.font = '12px monospace'; x.fillText(`BEHIND: ${Math.max(0, Math.round(gap))} M`, 6, 46); R.screen.t.needsUpdate = true;
    // checkpoints and story beats
    if (s > checkpoints[1] && cp < 1) cp = 1; if (s > checkpoints[2] && cp < 2) cp = 2;
    if (s > 40) say1('a', 'KAI', '(in the back) DRIVE! Nick, DRIVE! She\'s coming up out of the hole!');
    if (s > T.len * 0.25) say1('b', 'KAI', 'Left! LEFT! Trees, logs, everything, don\'t hit nothing!');
    if (s > T.len * ICE - 30) say1('c', 'KAI', 'River\'s frozen! Stay on the ice, stay on it!');
    if (s > T.len * ICE + 40) say1('d', 'KAI', 'It\'s MELTING behind us! It\'s melting where she walks!');
    if (s > T.len * WATER - 6) say1('e', 'KAI', 'WATER! Nick, we\'re in the— it floats! IT FLOATS! Go, go, go!');
    if (s > T.len * WATER + 80 && (!lev || lev.done)) say1('f', 'KAI', 'The lander! Lights on the shore! Fair, hold the pod!');
    if (s >= T.len - 2) done = true;
  };
  G.updaters.push(up);
  for (;;) {
    await waitFor(() => done || caught);
    if (done) break;
    // caught: back to the last checkpoint
    caught = false; G.updaters.splice(G.updaters.indexOf(up), 1);
    A.monster('roar', 1); G.shake = 1.4; HUD.fade(1); HUD.caption('she\'s on you · everything goes dark');
    await wait(1.4);
    s = checkpoints[cp] + 4; sb = s - 75; v = 12; lat = 0; latV = 0;
    for (const o of obs) if (o.s > s) { o.hit = false; o.g.visible = true; }
    HUD.fade(0); HUD.caption('again · floor it'); G.updaters.push(up);
  }
  G.updaters.splice(G.updaters.indexOf(up), 1);
  lens.remove();
  HUD.boss(false); if (nm) nm.textContent = nm0; A.loop('rumble', false); A.loop('wind', false); A.musicIntensity(0.3);
}
