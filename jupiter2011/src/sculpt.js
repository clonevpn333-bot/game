// SDF sculpting: build an organic body out of smooth-blended round cones and ellipsoids (and carve with subtractions),
// polygonize it once with surface nets, bake colour + occlusion + a glow channel into the vertices, and weight every
// vertex to the bones its shapes hang from, so the result is a single SkinnedMesh that still animates.
// Runs once at load; the geometry is cached by the caller.
import { THREE } from './core.js';

// ---- noise
function hash3(i, j, k) { let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(k, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) & 0xffff) / 65535; }
export function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const a = hash3(xi, yi, zi), b = hash3(xi + 1, yi, zi), c = hash3(xi, yi + 1, zi), d = hash3(xi + 1, yi + 1, zi);
  const e = hash3(xi, yi, zi + 1), f = hash3(xi + 1, yi, zi + 1), g = hash3(xi, yi + 1, zi + 1), h = hash3(xi + 1, yi + 1, zi + 1);
  const x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (h - g) * u;
  const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
  return y1 + (y2 - y1) * w;
}
export const fbm = (x, y, z) => vnoise(x, y, z) * 0.62 + vnoise(x * 2.1 + 5.3, y * 2.1, z * 2.1) * 0.38;

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ---- primitives, compiled into root space
function compile(p) {
  const W = p.b.matrixWorld;
  if (p.t === 'rc') {
    const a = new THREE.Vector3(...p.a).applyMatrix4(W), b = new THREE.Vector3(...p.c).applyMatrix4(W);
    const ba = b.clone().sub(a), l2 = Math.max(1e-8, ba.lengthSq()), rr = p.r1 - p.r2;
    const o = { ...p, ax: a.x, ay: a.y, az: a.z, bx: ba.x, by: ba.y, bz: ba.z, l2, rr, a2: l2 - rr * rr, il2: 1 / l2 };
    const r = Math.max(p.r1, p.r2);
    o.min = [Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.min(a.z, b.z) - r]; o.max = [Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, Math.max(a.z, b.z) + r];
    return o;
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p.c), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot || [0, 0, 0]))), new THREE.Vector3(1, 1, 1));
  const full = W.clone().multiply(m), inv = full.clone().invert(), e = inv.elements, c = new THREE.Vector3().setFromMatrixPosition(full), r = Math.max(...p.rad);
  return { ...p, e: Float64Array.from(e), rx: p.rad[0], ry: p.rad[1], rz: p.rad[2], min: [c.x - r, c.y - r, c.z - r], max: [c.x + r, c.y + r, c.z + r] };
}
function dist(o, x, y, z) {
  if (o.t === 'rc') {
    const px = x - o.ax, py = y - o.ay, pz = z - o.az, Y = px * o.bx + py * o.by + pz * o.bz, Z = Y - o.l2;
    const qx = px * o.l2 - o.bx * Y, qy = py * o.l2 - o.by * Y, qz = pz * o.l2 - o.bz * Y, x2 = qx * qx + qy * qy + qz * qz, y2 = Y * Y * o.l2, z2 = Z * Z * o.l2;
    const k = Math.sign(o.rr) * o.rr * o.rr * x2;
    if (Math.sign(Z) * o.a2 * z2 > k) return Math.sqrt(x2 + z2) * o.il2 - o.r2;
    if (Math.sign(Y) * o.a2 * y2 < k) return Math.sqrt(x2 + y2) * o.il2 - o.r1;
    return (Math.sqrt(x2 * o.a2 * o.il2) + Y * o.rr) * o.il2 - o.r1;
  }
  const e = o.e, lx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / o.rx, ly = (e[1] * x + e[5] * y + e[9] * z + e[13]) / o.ry, lz = (e[2] * x + e[6] * y + e[10] * z + e[14]) / o.rz;
  const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz), k1 = Math.sqrt(lx * lx / (o.rx * o.rx) + ly * ly / (o.ry * o.ry) + lz * lz / (o.rz * o.rz));
  return k1 < 1e-9 ? -Math.min(o.rx, o.ry, o.rz) : k0 * (k0 - 1) / k1;
}
function field(list, x, y, z, amp, freq) {
  let d = 1e9;
  for (let i = 0; i < list.length; i++) { const o = list[i]; if (!o.sub) d = smin(d, dist(o, x, y, z), o.k); }
  for (let i = 0; i < list.length; i++) { const o = list[i]; if (o.sub) d = -smin(-d, dist(o, x, y, z), o.k); }
  if (amp && d < amp * 6) d += (fbm(x * freq, y * freq, z * freq) - 0.5) * amp;
  return d;
}

// ---- surface nets over one region
function polygonize(prims, h, amp, freq) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const o of prims) if (!o.sub) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], o.min[a] - o.k); hi[a] = Math.max(hi[a], o.max[a] + o.k); }
  for (let a = 0; a < 3; a++) { lo[a] -= h * 3; hi[a] += h * 3; }
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const N = nx * ny * nz, f = new Float32Array(N).fill(h * 4), id = (i, j, k) => i + nx * (j + ny * k);
  const BS = 8, bx = Math.ceil(nx / BS), by = Math.ceil(ny / BS), bz = Math.ceil(nz / BS), blists = new Array(bx * by * bz);
  const pad = h * 2 + amp;
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    const x0 = lo[0] + I * BS * h, y0 = lo[1] + J * BS * h, z0 = lo[2] + K * BS * h, x1 = x0 + BS * h, y1 = y0 + BS * h, z1 = z0 + BS * h;
    const list = prims.filter((o) => o.min[0] - o.k - pad < x1 && o.max[0] + o.k + pad > x0 && o.min[1] - o.k - pad < y1 && o.max[1] + o.k + pad > y0 && o.min[2] - o.k - pad < z1 && o.max[2] + o.k + pad > z0);
    if (!list.some((o) => !o.sub)) continue;
    blists[I + bx * (J + by * K)] = list;
    for (let k = K * BS; k < Math.min(nz, K * BS + BS + 1); k++) for (let j = J * BS; j < Math.min(ny, J * BS + BS + 1); j++) for (let i = I * BS; i < Math.min(nx, I * BS + BS + 1); i++) {
      const v = field(list, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, amp, freq), q = id(i, j, k);
      f[q] = Math.min(f[q], v);
    }
  }
  const listAt = (x, y, z) => { const I = Math.min(bx - 1, Math.max(0, Math.floor((x - lo[0]) / h / BS))), J = Math.min(by - 1, Math.max(0, Math.floor((y - lo[1]) / h / BS))), K = Math.min(bz - 1, Math.max(0, Math.floor((z - lo[2]) / h / BS))); return blists[I + bx * (J + by * K)] || prims; };
  // one vertex per sign-changing cell, at the mean of its edge crossings
  const cv = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cid = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k);
  const pos = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cx = [0, 1, 0, 1, 0, 1, 0, 1], cy = [0, 0, 1, 1, 0, 0, 1, 1], cz = [0, 0, 0, 0, 1, 1, 1, 1], val = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { val[c] = f[id(i + cx[c], j + cy[c], k + cz[c])]; if (val[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) { const va = val[a], vb = val[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += cx[a] + (cx[b] - cx[a]) * t; sy += cy[a] + (cy[b] - cy[a]) * t; sz += cz[a] + (cz[b] - cz[a]) * t; n++; }
    cv[cid(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const idx = [];
  const quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s0 = f[id(i, j, k)] < 0;
    if (s0 !== (f[id(i + 1, j, k)] < 0) && i < nx - 1) quad(cv[cid(i, j - 1, k - 1)], cv[cid(i, j, k - 1)], cv[cid(i, j, k)], cv[cid(i, j - 1, k)]);
    if (s0 !== (f[id(i, j + 1, k)] < 0) && j < ny - 1) quad(cv[cid(i - 1, j, k - 1)], cv[cid(i - 1, j, k)], cv[cid(i, j, k)], cv[cid(i, j, k - 1)]);
    if (s0 !== (f[id(i, j, k + 1)] < 0) && k < nz - 1) quad(cv[cid(i - 1, j - 1, k)], cv[cid(i, j - 1, k)], cv[cid(i, j, k)], cv[cid(i - 1, j, k)]);
  }
  // project onto the surface and take the gradient as the normal
  const nrm = new Float32Array(pos.length), e = h * 0.5;
  for (let v = 0; v < pos.length; v += 3) {
    let x = pos[v], y = pos[v + 1], z = pos[v + 2];
    const L = listAt(x, y, z);
    const d = field(L, x, y, z, amp, freq);
    let gx = field(L, x + e, y, z, amp, freq) - d, gy = field(L, x, y + e, z, amp, freq) - d, gz = field(L, x, y, z + e, amp, freq) - d;   // forward differences: half the cost
    const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    const st = Math.max(-h, Math.min(h, d)); x -= gx * st; y -= gy * st; z -= gz * st;
    nrm[v] = gx; nrm[v + 1] = gy; nrm[v + 2] = gz;
    pos[v] = x; pos[v + 1] = y; pos[v + 2] = z;
  }
  // wind every triangle to face along the field gradient
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    if (fx * (nrm[a] + nrm[b] + nrm[c]) + fy * (nrm[a + 1] + nrm[b + 1] + nrm[c + 1]) + fz * (nrm[a + 2] + nrm[b + 2] + nrm[c + 2]) < 0) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp; }
  }
  return { pos, nrm, idx, listAt };
}

// Sculpt: prims = [{ b: Bone, reg, t: 'rc'|'el', ..., k, mat, sub }], regions = { name: { h, amp, freq } },
// bones = skeleton bone list, shade(mat, x, y, z) -> [r, g, b, glow]
export function sculpt(prims, regions, bones, shade) {
  const C = prims.map(compile);
  const boneIx = new Map(bones.map((b, i) => [b, i]));
  const P = [], Nn = [], Cc = [], Gl = [], SI = [], SW = [], I = [];
  for (const [name, R] of Object.entries(regions)) {
    const list = C.filter((o) => o.reg === name); if (!list.length) continue;
    const amp = R.amp || 0, freq = R.freq || 40;
    const { pos, nrm, idx, listAt } = polygonize(list, R.h, amp, freq);
    const base = P.length / 3;
    for (let v = 0; v < pos.length; v += 3) {
      const x = pos[v], y = pos[v + 1], z = pos[v + 2], nx = nrm[v], ny = nrm[v + 1], nz = nrm[v + 2], L = listAt(x, y, z);
      // bones + materials, by how close each shape is
      const bd = new Map(), md = new Map(); let dmin = 1e9;
      for (const o of L) { if (o.sub) continue; const d = dist(o, x, y, z); dmin = Math.min(dmin, d); const bi = boneIx.get(o.b); if (!bd.has(bi) || bd.get(bi) > d) bd.set(bi, d); if (!md.has(o.mat) || md.get(o.mat) > d) md.set(o.mat, d); }
      const kw = R.wfall || R.h * 2.5;
      const top = [...bd.entries()].sort((a, b) => a[1] - b[1]).slice(0, 4).map(([b, d]) => [b, Math.exp(-(d - dmin) / kw)]);
      const ws = top.reduce((s, t) => s + t[1], 0);
      for (let q = 0; q < 4; q++) { SI.push(top[q] ? top[q][0] : 0); SW.push(top[q] ? top[q][1] / ws : 0); }
      let r = 0, g = 0, b = 0, gl = 0, mw = 0;
      for (const [mat, d] of md) { const w = Math.exp(-(d - dmin) / (R.h * 1.5)); const c = shade(mat, x, y, z); r += c[0] * w; g += c[1] * w; b += c[2] * w; gl += (c[3] || 0) * w; mw += w; }
      // occlusion: how open is the space just outside the surface
      const o1 = field(L, x + nx * R.h * 2, y + ny * R.h * 2, z + nz * R.h * 2, 0, 0) / (R.h * 2), o2 = field(L, x + nx * R.h * 6, y + ny * R.h * 6, z + nz * R.h * 6, 0, 0) / (R.h * 6);
      const ao = Math.max(0.22, Math.min(1, 0.25 + Math.max(0, o1) * 0.35 + Math.max(0, o2) * 0.4));
      Cc.push(r / mw * ao, g / mw * ao, b / mw * ao); Gl.push(gl / mw);
    }
    for (const v of pos) P.push(v); for (const v of nrm) Nn.push(v); for (const i of idx) I.push(i + base);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  g.setAttribute('glow', new THREE.Float32BufferAttribute(Gl, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  g.setIndex(I.length > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return g;
}

// a standard material that reads the baked glow channel (dead-gold sap in the cracks)
export function glowMaterial(params, color = [1.0, 0.62, 0.18]) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...params });
  const u = { uGlow: { value: 0 } }; m.userData.glow = u.uGlow;
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = u.uGlow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;\nuniform float uGlow;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${color.join(',')}) * vGlow * uGlow;`);
  };
  return m;
}
