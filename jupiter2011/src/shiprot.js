// The Cradle, rotting. rot 0 = day one (clean, warm), 1 = day 216 (grime, rust, foam insulation bursting out of the
// seams, cables hanging out of the ceiling, panels down, trash everywhere, sick yellow-green light that won't hold still).
// Everything is merged into a handful of meshes, so it costs a few draw calls whatever the rot.
import { THREE, G, rand } from './core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ROT = { value: 0 };   // one uniform shared by every grimed material (programs are cached by source, so share it)
const NOISE = `
float rh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(rh(i), rh(i + vec3(1,0,0)), f.x), mix(rh(i + vec3(0,1,0)), rh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(rh(i + vec3(0,0,1)), rh(i + vec3(1,0,1)), f.x), mix(rh(i + vec3(0,1,1)), rh(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// grime that gathers low and in streaks, rust blooms, all from world position: no textures, no UVs
export function grime(m) {
  if (m.userData.grimed) return m; m.userData.grimed = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey();   // stack on top of a painted-grime hook, if there is one
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.uniforms.uRot = ROT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP;').replace('#include <project_vertex>', '#include <project_vertex>\nvRP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP;\nuniform float uRot;' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
      { float gn = rn(vRP * 1.3) * 0.6 + rn(vRP * 4.7) * 0.4;
        float low = 1.0 - smoothstep(0.0, 1.3, vRP.y);
        float drip = smoothstep(0.58, 0.92, rn(vec3(vRP.x * 7.0, vRP.y * 0.3, vRP.z * 7.0))) * smoothstep(3.6, 1.0, vRP.y);
        float g = clamp(uRot * (0.9 * gn + 0.6 * low + 0.75 * drip) - 0.05, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.34, 0.34, 0.22), g);
        vec3 wp = vRP + vec3(rn(vRP * 3.0), rn(vRP * 3.0 + 4.0), rn(vRP * 3.0 + 9.0)) * 1.6;   // warped, so it isn't polka dots
        float floorK = vRP.y < 0.06 ? 0.3 : 1.0;
        float r = smoothstep(0.64, 0.86, rn(wp * 1.7 + 7.0) * 0.7 + rn(vRP * 11.0) * 0.3) * uRot * (0.35 + 0.65 * low + drip) * floorK;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.095, 0.04) * (0.6 + rn(vRP * 23.0) * 0.6), clamp(r, 0.0, 0.85)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = min(1.0, roughnessFactor + uRot * 0.3);');
  };
  m.customProgramCacheKey = () => 'rot|' + prevKey;
  m.needsUpdate = true;
  return m;
}

const lump = (r, n = 0.35) => { const g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + rand(-n, n); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; };
function stainTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 14; i++) { const r = rand(10, 40), px = 64 + rand(-28, 28), py = 64 + rand(-28, 28), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(30,24,10,0.5)'); g.addColorStop(1, 'rgba(30,24,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// L: the Level (4 m cells, '#' wall), set: where props go, ref.lamps: lights to sicken. mats: materials to grime.
export function shipRot(L, set, rot, ref, mats, track) {
  ROT.value = rot;
  for (const m of mats) grime(m);
  const H = L.H, S = L.S, open = [];
  for (let cz = 0; cz < L.D; cz++) for (let cx = 0; cx < L.W; cx++) if (L.type(cx, cz) !== '#') open.push([cx, cz]);
  const C = (cx) => cx * S + S / 2;
  // ---- light: amber going sick and green-yellow, dimmer, and some of it won't hold still
  const sick = new THREE.Color(0xb8c870);
  for (const l of ref.lamps || []) { l.color.lerp(sick, rot * 0.85); l.intensity *= 1 - rot * 0.5; }
  if (L.stripMat) { L.stripMat.emissive.lerp(new THREE.Color(0xa8b860), rot * 0.8); L.stripMat.emissiveIntensity *= 1 - rot * 0.55; }
  set.parent && set.parent.traverse((o) => { if (o.isHemisphereLight) { o.intensity *= 1 - rot * 0.55; o.color.lerp(sick, rot * 0.6); } });
  if (G.scene.fog) { G.scene.fog.color.lerp(new THREE.Color(0x12140c), rot); G.scene.fog.near = 30 - rot * 22; G.scene.fog.far = 120 - rot * 82; }
  const flick = (ref.lamps || []).filter((l) => !l.userData.dying && Math.random() < rot * 0.45).map((l) => ({ l, base: l.intensity, t: rand(0, 5), next: rand(0.5, 4) }));
  if (flick.length && track) track((dt) => { for (const f of flick) { f.t += dt; if (f.t > f.next) { f.t = 0; f.next = rand(0.05, Math.random() < 0.3 ? 0.25 : 3.5); f.on = Math.random() < 0.7; } f.l.intensity = f.on === false ? f.base * 0.06 : f.base * (0.85 + Math.random() * 0.15); } });
  if (rot < 0.05) return;
  // ---- foam insulation bursting out where the walls meet the ceiling, and through cracks
  const foam = [];
  const blob = (x, y, z, n, sz) => { for (let i = 0; i < n; i++) { const g = lump(rand(0.05, 0.16) * sz); g.translate(x + rand(-0.25, 0.25) * sz, y + rand(-0.18, 0.12) * sz, z + rand(-0.25, 0.25) * sz); foam.push(g); } };
  for (const [cx, cz] of open) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (L.type(cx + dx, cz + dz) !== '#' || Math.random() > rot * 0.55) continue;
    const wx = C(cx) + dx * (S / 2 - 0.05), wz = C(cz) + dz * (S / 2 - 0.05), along = rand(-1.4, 1.4);
    const x = wx + (dz ? along : 0), z = wz + (dx ? along : 0);
    if (Math.random() < 0.6) blob(x, H - 0.12, z, 5 + (rand(0, 8) | 0), 1 + rot * 0.6); else blob(x, rand(0.9, 2.6), z, 3 + (rand(0, 5) | 0), 0.8);
  }
  if (foam.length) { const m = new THREE.Mesh(mergeGeometries(foam.map(flat)), new THREE.MeshStandardMaterial({ color: 0xd4b048, roughness: 0.95, metalness: 0 })); m.castShadow = true; set.add(m); }
  // ---- cables down out of the ceiling: sagging loops, and loose ends hanging into your face
  const cab = [];
  for (let i = 0; i < Math.round(rot * 34); i++) {
    const [cx, cz] = open[(rand(0, open.length) | 0)], x = C(cx) + rand(-1.6, 1.6), z = C(cz) + rand(-1.6, 1.6);
    if (Math.random() < 0.55) { const x2 = x + rand(-1.8, 1.8), z2 = z + rand(-1.8, 1.8), sag = rand(0.4, 1.4); const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(new THREE.Vector3(x + (x2 - x) * t, H - 0.05 - Math.sin(t * Math.PI) * sag, z + (z2 - z) * t)); } cab.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, rand(0.01, 0.022), 5)); }
    else { const len = rand(0.6, 1.7), pts = [new THREE.Vector3(x, H, z), new THREE.Vector3(x + rand(-0.1, 0.1), H - len * 0.5, z + rand(-0.1, 0.1)), new THREE.Vector3(x + rand(-0.25, 0.25), H - len, z + rand(-0.25, 0.25))]; cab.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, rand(0.008, 0.016), 5)); }
  }
  if (cab.length) set.add(new THREE.Mesh(mergeGeometries(cab.map(flat)), new THREE.MeshStandardMaterial({ color: 0x18161a, roughness: 0.6 })));
  // ---- ceiling panels: some gone (a black hole, wiring), some hanging by one edge
  const holes = [], panels = [];
  for (let i = 0; i < Math.round(rot * 9); i++) {
    const [cx, cz] = open[(rand(0, open.length) | 0)], x = C(cx) + rand(-1.2, 1.2), z = C(cz) + rand(-1.2, 1.2);
    const h = new THREE.PlaneGeometry(1.1, 1.1); h.rotateX(Math.PI / 2); h.translate(x, H - 0.02, z); holes.push(h);
    if (Math.random() < 0.6) { const p = new THREE.BoxGeometry(1.1, 0.025, 1.1); p.translate(0.55, 0, 0); p.rotateZ(-rand(0.6, 1.3)); p.rotateY(rand(0, 6.3)); p.translate(x - 0.55, H - 0.04, z); panels.push(p); }
  }
  if (holes.length) set.add(new THREE.Mesh(mergeGeometries(holes.map(flat)), new THREE.MeshBasicMaterial({ color: 0x040404, side: THREE.DoubleSide })));
  if (panels.length) set.add(new THREE.Mesh(mergeGeometries(panels.map(flat)), grime(new THREE.MeshStandardMaterial({ color: 0xd8cfbc, roughness: 0.8, metalness: 0.2 }))));
  // ---- trash: crumpled paper, cans, ration pouches, wrappers. It drifts to the walls.
  const paper = [], cans = [], pouch = [];
  for (let i = 0; i < Math.round(rot * 150); i++) {
    const [cx, cz] = open[(rand(0, open.length) | 0)]; let x = C(cx) + rand(-1.9, 1.9), z = C(cz) + rand(-1.9, 1.9);
    if (Math.random() < 0.6) { if (Math.random() < 0.5) x = C(cx) + Math.sign(x - C(cx)) * rand(1.4, 1.9); else z = C(cz) + Math.sign(z - C(cz)) * rand(1.4, 1.9); }
    const k = Math.random();
    if (k < 0.45) { const g = lump(rand(0.035, 0.07), 0.45); g.translate(x, 0.04, z); paper.push(g); }
    else if (k < 0.7) { const g = new THREE.CylinderGeometry(0.033, 0.033, 0.12, 8); g.rotateZ(Math.PI / 2); g.rotateY(rand(0, 6.3)); g.translate(x, 0.034, z); cans.push(g); }
    else { const g = new THREE.BoxGeometry(0.13, 0.015, 0.19); g.rotateY(rand(0, 6.3)); g.rotateX(rand(-0.15, 0.15)); g.translate(x, 0.012, z); pouch.push(g); }
  }
  const add = (gs, mat) => { if (gs.length) { const m = new THREE.Mesh(mergeGeometries(gs.map(flat)), mat); m.receiveShadow = true; set.add(m); } };
  add(paper, new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.95 }));
  add(cans, new THREE.MeshStandardMaterial({ color: 0xa83228, roughness: 0.35, metalness: 0.7 }));
  add(pouch, new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.8 }));
  // ---- stains on the floor
  const st = [];
  for (let i = 0; i < Math.round(rot * 30); i++) { const [cx, cz] = open[(rand(0, open.length) | 0)], g = new THREE.PlaneGeometry(rand(0.6, 1.6), rand(0.6, 1.6)); g.rotateX(-Math.PI / 2); g.rotateY(rand(0, 6.3)); g.translate(C(cx) + rand(-1.5, 1.5), 0.012 + i * 0.0003, C(cz) + rand(-1.5, 1.5)); st.push(g); }
  if (st.length) set.add(new THREE.Mesh(mergeGeometries(st.map(flat)), new THREE.MeshBasicMaterial({ map: stainTex(), transparent: true, depthWrite: false })));
}
