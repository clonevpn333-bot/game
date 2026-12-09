// Key swarms: clouds of real 3D gold keys, tumbling, each bow wearing a stretched dead grin.
// Two InstancedMeshes per cloud (gold body + face) so even hundreds of keys stay cheap.
import { THREE, G, rand } from './core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let GEO = null, FACETEX = null, GLOWTEX = null;
function keyGeo() {
  if (GEO) return GEO;
  const parts = [];
  const add = (g, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); parts.push(g.index ? g.toNonIndexed() : g); };
  add(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 14), 0, 0, 0, Math.PI / 2);   // bow
  add(new THREE.TorusGeometry(0.5, 0.06, 5, 14));                              // rim
  add(new THREE.TorusGeometry(0.14, 0.05, 4, 10), 0, 0.5, 0);                  // ring loop on top
  add(new THREE.BoxGeometry(1.15, 0.17, 0.12), 1.02, 0, 0);                    // shaft
  add(new THREE.BoxGeometry(0.13, 0.26, 0.1), 1.3, -0.18, 0);                  // teeth
  add(new THREE.BoxGeometry(0.13, 0.18, 0.1), 1.5, -0.14, 0);
  add(new THREE.BoxGeometry(0.1, 0.3, 0.1), 1.62, -0.06, 0);
  for (const p of parts) p.deleteAttribute('uv');
  const body = mergeGeometries(parts);
  const face = new THREE.CircleGeometry(0.44, 18); face.translate(0, 0, 0.083);
  const back = new THREE.CircleGeometry(0.44, 18); back.rotateY(Math.PI); back.translate(0, 0, -0.083);
  GEO = { body, face: mergeGeometries([face, back]) };
  return GEO;
}
// a gold face with the eyes gone: two hollow sockets with a pinprick of light, and a grin that doesn't stop
function faceCanvas(glow) {
  const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d');
  if (!glow) {
    const g = x.createRadialGradient(54, 48, 8, 64, 64, 64);
    g.addColorStop(0, '#fff0a0'); g.addColorStop(0.55, '#e2a83a'); g.addColorStop(1, '#7a4a10');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    // brow ridge and cheek shadow
    x.fillStyle = 'rgba(90,50,0,0.45)'; x.beginPath(); x.ellipse(64, 84, 46, 22, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,240,170,0.5)'; x.fillRect(26, 30, 76, 6);
  } else { x.fillStyle = '#000'; x.fillRect(0, 0, S, S); }
  // sockets, slanted down toward the nose
  for (const s of [-1, 1]) {
    x.save(); x.translate(64 + s * 22, 48); x.rotate(s * 0.35);
    if (!glow) { x.fillStyle = '#120600'; x.beginPath(); x.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = glow ? '#ffb040' : '#ff9a30'; x.beginPath(); x.arc(s * -2, 2, 2.6, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  if (!glow) {
    // the grin: far too wide, pulled up at the corners, rows of small square teeth
    x.fillStyle = '#140500'; x.beginPath(); x.moveTo(14, 70); x.quadraticCurveTo(64, 120, 114, 70); x.quadraticCurveTo(64, 92, 14, 70); x.fill();
    x.fillStyle = '#f6edd0';
    for (let i = 0; i < 11; i++) { const t = i / 10, px = 22 + t * 84, py = 76 + Math.sin(t * Math.PI) * 9; x.fillRect(px - 3, py, 6, 6); x.fillRect(px - 3, py + 7 + Math.sin(t * Math.PI) * 4, 6, 4); }
    // hairline cracks
    x.strokeStyle = 'rgba(60,25,0,0.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(84, 10); x.lineTo(78, 30); x.lineTo(86, 40); x.moveTo(30, 96); x.lineTo(40, 110); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let MATS = null;
function mats() {
  if (MATS) return MATS;
  FACETEX = faceCanvas(false); GLOWTEX = faceCanvas(true);
  MATS = {
    body: new THREE.MeshStandardMaterial({ color: 0xe6b04a, metalness: 1, roughness: 0.3 }),
    face: new THREE.MeshStandardMaterial({ map: FACETEX, metalness: 0.55, roughness: 0.4, emissive: 0xffffff, emissiveMap: GLOWTEX, emissiveIntensity: 1.6 }),
  };
  return MATS;
}
export function keySwarmTex() { mats(); return FACETEX; }

const dummy = new THREE.Object3D();
// a pool of tumbling 3D keys; the caller moves them, this keeps the spin and the matrices
export class KeyCloud {
  constructor(n, size = 0.42) {
    const g = keyGeo(), m = mats();
    this.n = n; this.size = size;
    this.body = new THREE.InstancedMesh(g.body, m.body, n); this.face = new THREE.InstancedMesh(g.face, m.face, n);
    for (const im of [this.body, this.face]) { im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; }
    this.rot = new Float32Array(n * 3); this.spin = new Float32Array(n * 3); this.sc = new Float32Array(n);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { this.rot[i * 3 + k] = rand(0, 6.3); this.spin[i * 3 + k] = rand(-5, 5); } this.sc[i] = size * rand(0.35, 0.6); this.hide(i); }
    this.group = new THREE.Group(); this.group.add(this.body, this.face);
    (G.world || G.scene).add(this.group);
  }
  set(i, x, y, z, dt) {
    const r = this.rot, s = this.spin, j = i * 3;
    r[j] += s[j] * dt; r[j + 1] += s[j + 1] * dt; r[j + 2] += s[j + 2] * dt;
    dummy.position.set(x, y, z); dummy.rotation.set(r[j], r[j + 1], r[j + 2]); dummy.scale.setScalar(this.sc[i]); dummy.updateMatrix();
    this.body.setMatrixAt(i, dummy.matrix); this.face.setMatrixAt(i, dummy.matrix);
  }
  hide(i) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); this.body.setMatrixAt(i, dummy.matrix); this.face.setMatrixAt(i, dummy.matrix); }
  commit() { this.body.instanceMatrix.needsUpdate = true; this.face.instanceMatrix.needsUpdate = true; }
  get alive() { return !!this.group.parent; }
  dispose() { this.group.removeFromParent(); this.body.dispose(); this.face.dispose(); }
}

const tmp = new THREE.Vector3();
// from: world point; dir: rough direction to pour; n keys emitted over `emit` seconds; each lives `life`
export function keySwarm(from, dir, { n = 40, emit = 1.2, life = 1.6, speed = [4, 9], spread = 0.6, size = 0.42, swirl = 1, gravity = 1.2, floor = 0.1, ceil = 3.3 } = {}) {
  if (G.quality === 'low') n = Math.ceil(n * 0.5);
  const cloud = new KeyCloud(n, size);
  const pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), age = new Float32Array(n);
  for (let i = 0; i < n; i++) age[i] = -rand(0, emit);
  const d = dir.clone().normalize();
  let t = 0;
  return new Promise((res) => {
    const up = (dt) => {
      t += dt; let alive = 0;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        if (age[i] < 0) {
          age[i] += dt; alive++;
          if (age[i] >= 0) {
            pos[j] = from.x + rand(-0.25, 0.25); pos[j + 1] = from.y + rand(-0.2, 0.2); pos[j + 2] = from.z + rand(-0.25, 0.25);
            tmp.set(d.x + rand(-spread, spread), d.y + rand(-spread * 0.6, spread * 0.6), d.z + rand(-spread, spread)).normalize().multiplyScalar(rand(speed[0], speed[1]));
            vel[j] = tmp.x; vel[j + 1] = tmp.y; vel[j + 2] = tmp.z;
          }
          continue;
        }
        if (age[i] > life) continue;
        age[i] += dt; alive++;
        const s = Math.sin(t * 4 + i * 1.7) * 3 * swirl;
        vel[j] += -vel[j + 2] * 0.5 * swirl * dt + s * dt; vel[j + 2] += vel[j] * 0.5 * swirl * dt; vel[j + 1] -= gravity * dt;
        const k = 1 - dt * 0.6; vel[j] *= k; vel[j + 1] *= k; vel[j + 2] *= k;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        if (pos[j + 1] < floor) { pos[j + 1] = floor; vel[j + 1] = Math.abs(vel[j + 1]) * 0.5; }
        if (pos[j + 1] > ceil) { pos[j + 1] = ceil; vel[j + 1] = -Math.abs(vel[j + 1]) * 0.5; }
        if (age[i] > life) cloud.hide(i); else cloud.set(i, pos[j], pos[j + 1], pos[j + 2], dt);
      }
      cloud.commit();
      if (!alive || !cloud.alive) {
        const ix = G.updaters.indexOf(up); if (ix >= 0) G.updaters.splice(ix, 1);
        cloud.dispose(); res();
      }
    };
    G.updaters.push(up);
  });
}
