// Green floor chevrons that lead along the corridors to the current objective.
// A small BFS over the level grid a couple of times a second; one InstancedMesh draw call.
import { THREE, G } from './core.js';
import { HUD } from './hud.js';

const N = 12, STEP = 1.5;
let mesh = null, path = [], pathT = 0, lastKey = '';
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p3 = new THREE.Vector3(), col = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);

export function initGuide(scene) {
  const s = new THREE.Shape();
  // a chunky chevron pointing along +z, lying flat
  s.moveTo(-0.42, -0.18); s.lineTo(0, 0.2); s.lineTo(0.42, -0.18); s.lineTo(0.42, 0.04); s.lineTo(0, 0.42); s.lineTo(-0.42, 0.04); s.closePath();
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(Math.PI / 2);   // tip ends up at +z (no mirror: that flipped them backwards)
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 2;
  scene.add(mesh);
}

// cells from the player to the goal, or null
function bfs(L, sx, sz, gx, gz) {
  const W = L.W, D = L.D, prev = new Int32Array(W * D).fill(-1), start = sz * W + sx;
  const goalOk = (x, z) => Math.abs(x - gx) + Math.abs(z - gz) <= (L.passable(gx, gz) ? 0 : 1);
  const qu = [start]; prev[start] = start;
  for (let h = 0; h < qu.length; h++) {
    const c = qu[h], x = c % W, z = (c / W) | 0;
    if (goalOk(x, z)) { const out = []; for (let k = c; k !== start; k = prev[k]) out.push(k); out.push(start); return out.reverse(); }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const n = nz * W + nx; if (prev[n] >= 0 || !L.passable(nx, nz)) continue;
      prev[n] = c; qu.push(n);
    }
  }
  return null;
}

export function updateGuide(dt) {
  if (!mesh) return;
  const L = G.level, P = G.player, goal = HUD.wpPos;
  const on = L && P && goal && G.mode === 'play' && G.settings.guide !== false && !G.forceLook;
  if (!on || Math.hypot(goal.x - P.pos.x, goal.z - P.pos.z) < 6) { mesh.count = 0; path = []; return; }
  pathT -= dt;
  const sx = L.cellX(P.pos.x), sz = L.cellX(P.pos.z), gx = L.cellX(goal.x), gz = L.cellX(goal.z), key = `${sx},${sz},${gx},${gz}`;
  if (pathT < 0 || key !== lastKey) {
    pathT = 0.4; lastKey = key;
    const cells = L.passable(sx, sz) ? bfs(L, sx, sz, gx, gz) : null;
    path = cells ? cells.map((c) => [((c % L.W) + 0.5) * L.S, (((c / L.W) | 0) + 0.5) * L.S]) : [];
    if (path.length) { path[0] = [P.pos.x, P.pos.z]; if (L.passable(gx, gz)) path[path.length - 1] = [goal.x, goal.z]; }
  }
  if (path.length < 2) { mesh.count = 0; return; }
  // walk the polyline, dropping a chevron every STEP metres after the first 1.6
  let k = 0, along = 0, next = 1.6;
  for (let i = 0; i < path.length - 1 && k < N; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1], len = Math.hypot(bx - ax, bz - az);
    if (len < 0.01) continue;
    while (next <= along + len && k < N) {
      const f = (next - along) / len;
      p3.set(ax + (bx - ax) * f, 0.03, az + (bz - az) * f);
      q.setFromAxisAngle(UP, Math.atan2(bx - ax, bz - az));
      m4.compose(p3, q, sc); mesh.setMatrixAt(k, m4);
      // a pulse runs away from you down the line
      const w = 0.5 + 0.5 * Math.sin(G.time * 6 - k * 0.9), fade = 1 - k / N;
      col.setRGB(0.15 + 0.25 * w, 0.75 + 0.25 * w, 0.3 + 0.2 * w).multiplyScalar(0.35 + 0.65 * fade);
      mesh.setColorAt(k, col);
      k++; next += STEP;
    }
    along += len;
  }
  mesh.count = k;
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
