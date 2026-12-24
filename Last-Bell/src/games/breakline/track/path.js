// A road is a sampled spline with a surface frame. Everything (physics, AI, meshes, minimap) reads the same samples.
import { clamp, lerp, mod, smooth } from '../../../core/math.js';

const STEP = 2;

function catmull(p0, p1, p2, p3, t, key) {
  // centripetal-ish cardinal spline, tension .5
  const a = p0[key], b = p1[key], c = p2[key], d = p3[key];
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}
// Barry-Goldman centripetal, for plan coordinates only (no overshoot loops)
function centripetal(p0, p1, p2, p3, u) {
  const d = (a, b) => Math.max(1e-3, Math.pow((b.x - a.x) ** 2 + (b.z - a.z) ** 2, .25));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), t = lerp(t1, t2, u);
  const L = (a, b, ta, tb) => ({ x: ((tb - t) * a.x + (t - ta) * b.x) / (tb - ta), z: ((tb - t) * a.z + (t - ta) * b.z) / (tb - ta) });
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}

export class Path {
  constructor(pts, { closed = false, bankK = 2.6, maxBank = .1, smoothY = 7, name = 'main' } = {}) {
    this.closed = closed; this.name = name;
    pts = pts.map(p => Array.isArray(p) ? { x: p[0], z: p[1], y: p[2], w: p[3] ?? 7.5, o: p[4] || {} } : p);
    this.ctrl = pts;
    const N = pts.length, segs = closed ? N : N - 1, dense = [];
    const at = i => closed ? pts[mod(i, N)] : pts[clamp(i, 0, N - 1)];
    const ext = (a, b) => ({ x: 2 * a.x - b.x, z: 2 * a.z - b.z, y: a.y, w: a.w });
    for (let i = 0; i < segs; i++) {
      const p1 = at(i), p2 = at(i + 1);
      const p0 = !closed && i === 0 ? ext(p1, p2) : at(i - 1), p3 = !closed && i === N - 2 ? ext(p2, p1) : at(i + 2);
      const n = Math.max(6, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) / .5));
      for (let k = 0; k < n; k++) {
        const t = k / n, c = centripetal(p0, p1, p2, p3, t);
        dense.push({ x: c.x, z: c.z, y: catmull(p0, p1, p2, p3, t, 'y'), w: lerp(p1.w, p2.w, t * t * (3 - 2 * t)) });
      }
    }
    dense.push(closed ? { ...dense[0] } : { x: at(N - 1).x, z: at(N - 1).z, y: at(N - 1).y, w: at(N - 1).w });
    let len = 0; const acc = [0];
    for (let i = 1; i < dense.length; i++) { len += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z); acc.push(len); }
    const n = this.n = Math.round(len / STEP) + (closed ? 0 : 1);
    this.ds = closed ? len / n : len / (n - 1); this.len = len;
    const F = () => new Float32Array(n);
    this.X = F(); this.Z = F(); this.Y = F(); this.TX = F(); this.TZ = F(); this.K = F(); this.HL = F(); this.HR = F(); this.B = F(); this.G = F();
    let j = 0;
    for (let i = 0; i < n; i++) {
      const s = i * this.ds; while (j < acc.length - 2 && acc[j + 1] < s) j++;
      const t = clamp((s - acc[j]) / (acc[j + 1] - acc[j] || 1), 0, 1), a = dense[j], b = dense[j + 1];
      this.X[i] = lerp(a.x, b.x, t); this.Z[i] = lerp(a.z, b.z, t); this.Y[i] = lerp(a.y, b.y, t); this.HL[i] = this.HR[i] = lerp(a.w, b.w, t);
    }
    this.smoothArr(this.X, 2); this.smoothArr(this.Z, 2); this.smoothArr(this.Y, smoothY);
    this.frames();
    for (let i = 0; i < n; i++) this.B[i] = clamp(this.K[i] * bankK * 2.2, -maxBank, maxBank);
    this.smoothArr(this.B, 14);
    // per-sample flags
    this.gap = new Uint8Array(n); this.surf = new Uint8Array(n); this.tag = new Array(n).fill(null);
  }
  frames() {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      const a = this.ix(i - 1), b = this.ix(i + 1);
      let dx = this.X[b] - this.X[a], dz = this.Z[b] - this.Z[a]; const l = Math.hypot(dx, dz) || 1;
      this.TX[i] = dx / l; this.TZ[i] = dz / l;
    }
    for (let i = 0; i < n; i++) {
      const a = this.ix(i - 1), b = this.ix(i + 1), ds = this.ds * (this.closed || (i > 0 && i < n - 1) ? 2 : 1);
      // + = right turn. right = (-tz, tx)
      const cr = this.TX[a] * this.TZ[b] - this.TZ[a] * this.TX[b];
      this.K[i] = Math.asin(clamp(cr, -1, 1)) / ds;
      this.G[i] = (this.Y[b] - this.Y[a]) / ds;
    }
    this.smoothArr(this.K, 3);
  }
  smoothArr(A, passes) {
    const n = this.n, T = new Float32Array(n);
    for (let p = 0; p < passes; p++) {
      for (let i = 0; i < n; i++) { const a = this.ix(i - 1), b = this.ix(i + 1); T[i] = (!this.closed && (i === 0 || i === n - 1)) ? A[i] : A[a] * .25 + A[i] * .5 + A[b] * .25; }
      A.set(T);
    }
  }
  ix(i) { return this.closed ? mod(i, this.n) : clamp(i, 0, this.n - 1); }
  wrap(s) { return this.closed ? mod(s, this.len) : clamp(s, 0, this.len); }
  idx(s) { return this.ix(Math.round(s / this.ds)); }
  val(A, s) { const f = this.wrap(s) / this.ds, i = Math.floor(f), t = f - i; return lerp(A[this.ix(i)], A[this.ix(i + 1)], t); }
  // World pose on the road: {x,y,z,tx,tz}
  pose(s, lat = 0, out = {}) {
    const f = this.wrap(s) / this.ds, i0 = this.ix(Math.floor(f)), i1 = this.ix(Math.floor(f) + 1), t = f - Math.floor(f);
    let tx = lerp(this.TX[i0], this.TX[i1], t), tz = lerp(this.TZ[i0], this.TZ[i1], t); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const b = lerp(this.B[i0], this.B[i1], t);
    out.tx = tx; out.tz = tz; out.bank = b;
    out.x = lerp(this.X[i0], this.X[i1], t) - tz * lat; out.z = lerp(this.Z[i0], this.Z[i1], t) + tx * lat;
    out.y = lerp(this.Y[i0], this.Y[i1], t) - lat * b;
    out.h = Math.atan2(tx, tz);
    return out;
  }
  // Closest point on the centreline near a hint (metres). Returns into out: s, lat
  project(x, z, hint, out, win = 12) {
    const n = this.n, ds = this.ds; let bi = -1, bd = 1e18, c = Math.round(hint / ds);
    for (let k = -win; k <= win; k++) { const i = this.ix(c + k), dx = x - this.X[i], dz = z - this.Z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
    const tx = this.TX[bi], tz = this.TZ[bi], dx = x - this.X[bi], dz = z - this.Z[bi];
    let al = dx * tx + dz * tz, lat = -dx * tz + dz * tx;
    // curvature-correct along distance
    al /= Math.max(.25, 1 - lat * this.K[bi]);
    let s = bi * ds + clamp(al, -ds * 1.5, ds * 1.5);
    if (this.closed) s = mod(s, this.len);
    const p = this._t || (this._t = {}); this.pose(s, 0, p);
    out.s = this.closed ? s : clamp(s, 0, this.len); out.lat = -(x - p.x) * p.tz + (z - p.z) * p.tx; out.over = this.closed ? 0 : (s < 0 ? s : s > this.len ? s - this.len : 0);
    out.d2 = bd;
    return out;
  }
  nearest(x, z) { let bi = 0, bd = 1e18; for (let i = 0; i < this.n; i++) { const d = (x - this.X[i]) ** 2 + (z - this.Z[i]) ** 2; if (d < bd) { bd = d; bi = i; } } return { i: bi, s: bi * this.ds, d: Math.sqrt(bd) }; }

  // Minimum-curvature line inside the corridor, then a braking-limited speed profile
  racingLine(margin = 1.7, iters = 500) {
    const n = this.n, o = this.O = new Float32Array(n), ds = this.ds;
    for (const st of [10, 5, 2, 1]) for (let k = 0; k < iters / 2; k++) for (let i = 0; i < n; i++) {
      if (!this.closed && (i < 12 || i > n - 13)) continue;
      const a = this.ix(i - st), b = this.ix(i + st);
      const ax = this.X[a] - this.TZ[a] * o[a], az = this.Z[a] + this.TX[a] * o[a], bx = this.X[b] - this.TZ[b] * o[b], bz = this.Z[b] + this.TX[b] * o[b];
      const px = this.X[i] - this.TZ[i] * o[i], pz = this.Z[i] + this.TX[i] * o[i];
      const ex = (ax + bx) / 2 - px, ez = (az + bz) / 2 - pz;
      o[i] = clamp(o[i] + (-ex * this.TZ[i] + ez * this.TX[i]) * .6, -(this.HL[i] - margin), this.HR[i] - margin);
    }
    this.smoothArr(o, 4);
    const kk = this.LK = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = this.ix(i - 2), b = this.ix(i + 2);
      const P = j => [this.X[j] - this.TZ[j] * o[j], this.Z[j] + this.TX[j] * o[j]], A = P(a), M = P(i), B = P(b);
      const x1 = M[0] - A[0], z1 = M[1] - A[1], x2 = B[0] - M[0], z2 = B[1] - M[1], l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1;
      kk[i] = Math.asin(clamp((x1 * z2 - z1 * x2) / (l1 * l2), -1, 1)) / ((l1 + l2) / 2);
    }
    this.smoothArr(kk, 3);
  }
  speedProfile(grip, brake, vmax) {
    const n = this.n, V = new Float32Array(n);
    for (let i = 0; i < n; i++) V[i] = Math.min(vmax, Math.sqrt(grip * (1 + Math.sign(this.LK[i]) * this.B[i]) / Math.max(1e-4, Math.abs(this.LK[i]))));
    for (let p = 0; p < 2; p++) for (let i = n - 1; i >= 0; i--) { if (!this.closed && i === n - 1) continue; const j = this.ix(i + 1); V[i] = Math.min(V[i], Math.sqrt(V[j] * V[j] + 2 * brake * this.ds)); }
    return V;
  }
}

// Main loop + branches. main covers [0,len); a branch leaves at s0 and rejoins at s1.
export class Network {
  constructor(spec) {
    this.spec = spec;
    const main = this.main = new Path(spec.main, { closed: true, ...(spec.mainOpts || {}) });
    this.paths = [main]; this.branches = [];
    for (const b of spec.branches || []) this.addBranch(b);
    this.drops = []; for (const b of spec.drops || []) this.addDrop(b);
    if (spec.shape) spec.shape(this);
    this.waves = (spec.waves || []).map(w => { const p = this.paths[w.pid || 0], a = p.nearest(...w.from).s, b = p.nearest(...w.to).s; return { p, a, b, amp: w.amp, len: w.len }; });
    for (const p of this.paths) if (this.waves.some(w => w.p === p)) { p.wamp = new Float32Array(p.n); for (let i = 0; i < p.n; i++) p.wamp[i] = this.waveAt(p, i)[0]; }
    for (const c of spec.caves || []) { const p = this.paths[c.pid || 0], a = c.whole ? 0 : p.nearest(...c.from).s, L = c.whole ? p.len + 1 : mod(p.nearest(...c.to).s - a, p.len); p.cave ||= new Uint8Array(p.n); for (let i = 0; i < p.n; i++) if (mod(i * p.ds - a, p.len) < L) p.cave[i] = 1; }
    for (const p of this.paths) p.racingLine(p === main ? 1.8 : 1.6);
    this.zones();
  }
  addBranch(b) {
    const m = this.main, a = m.nearest(...b.from).s, c = m.nearest(...b.to).s, w = b.w ?? 5.5;
    const sideA = b.side, sideB = b.sideTo ?? b.side, ln = b.lead ?? 26;
    const pt = (s, side) => { const i = m.idx(s), hw = side < 0 ? m.HL[i] : m.HR[i], p = m.pose(s, side * (hw - w)); return { x: p.x, z: p.z, y: p.y, w }; };
    const pts = [pt(a, sideA), pt(a + ln * .5, sideA), pt(a + ln, sideA), ...b.pts.map(p => ({ x: p[0], z: p[1], y: p[2], w: p[3] ?? w })), pt(c - ln, sideB), pt(c - ln * .5, sideB), pt(c, sideB)];
    const path = new Path(pts, { closed: false, name: b.id, smoothY: b.smoothY ?? 5, maxBank: b.maxBank ?? .07 });
    path.s0 = a; path.s1 = c; path.span = mod(c - a, m.len); path.def = b; path.id = this.paths.length;
    // Heights (and camber) match the main road wherever the two overlap
    const q = {};
    let endA = 0, endB = path.n - 1;
    for (let i = 0; i < path.n; i++) { m.project(path.X[i], path.Z[i], a + i * path.ds, q, 20); const hw = q.lat < 0 ? m.HL[m.idx(q.s)] : m.HR[m.idx(q.s)]; if (Math.abs(q.lat) - w > hw + .5) { endA = i; break; } }
    for (let i = path.n - 1; i > 0; i--) { m.project(path.X[i], path.Z[i], c - (path.n - 1 - i) * path.ds, q, 20); const hw = q.lat < 0 ? m.HL[m.idx(q.s)] : m.HR[m.idx(q.s)]; if (Math.abs(q.lat) - w > hw + .5) { endB = i; break; } }
    const bl = 14;
    for (let i = 0; i < path.n; i++) {
      const kA = i < endA + bl ? 1 - smooth(endA - 2, endA + bl, i) : 0, kB = i > endB - bl ? smooth(endB - bl, endB + 2, i) : 0;
      const k = Math.max(kA, kB); if (k <= 0) continue;
      m.project(path.X[i], path.Z[i], kA >= kB ? a + i * path.ds : c - (path.n - 1 - i) * path.ds, q, 20);
      const p = m.pose(q.s, q.lat); path.Y[i] = lerp(path.Y[i], p.y, k); path.B[i] = lerp(path.B[i], p.bank, k);
    }
    path.leadA = endA * path.ds; path.leadB = endB * path.ds; // where the corridors truly separate / rejoin
    path.frames();
    this.paths.push(path); this.branches.push(path);
    return path;
  }
  // The road under a weak floor. Starts below the main road, follows it while cars fall, then finds its own way back
  addDrop(b) {
    const m = this.main, h = m.nearest(...b.at).s, a = h - 18, c = m.nearest(...b.to).s, w = b.w ?? 6.5, D = b.depth ?? 11, pts = [], ln = b.lead ?? 26;
    for (let k = 0; k <= Math.round((18 + b.len + 34) / 12); k++) { const p = m.pose(a + k * 12, 0); pts.push({ x: p.x, z: p.z, y: p.y - D, w }); }
    b.pts.forEach(p => pts.push({ x: p[0], z: p[1], y: p[2], w: p[3] ?? w })); const pt = s => { const i = m.idx(s), hw = b.side < 0 ? m.HL[i] : m.HR[i], p = m.pose(s, b.side * (hw - w)); return { x: p.x, z: p.z, y: p.y, w }; }; pts.push(pt(c - ln), pt(c - ln / 2), pt(c));
    const path = new Path(pts, { name: b.id, smoothY: 5, maxBank: .08 }), q = {}; path.s0 = a; path.s1 = c; path.span = mod(c - a, m.len); path.def = { ...b, kind: 'drop' }; path.id = this.paths.length; path.under = new Uint8Array(path.n).fill(1);
    let e = path.n - 1; for (let i = path.n - 1; i > 0; i--) { m.project(path.X[i], path.Z[i], c - (path.n - 1 - i) * path.ds, q, 20); const hw = q.lat < 0 ? m.HL[m.idx(q.s)] : m.HR[m.idx(q.s)]; if (Math.abs(q.lat) - w > hw + .5) { e = i; break; } }
    for (let i = 0; i < path.n; i++) { const k = smooth(e - 14, e + 2, i); if (k <= 0) continue; m.project(path.X[i], path.Z[i], c - (path.n - 1 - i) * path.ds, q, 20); const p = m.pose(q.s, q.lat); path.Y[i] = lerp(path.Y[i], p.y, k); path.B[i] = lerp(path.B[i], p.bank, k); }
    path.leadA = -1e6; path.leadB = e * path.ds; path.frames(); this.paths.push(path); this.drops.push(path);
  }
  zones() { // main-road s at which each branch physically separates / rejoins
    const q = {};
    for (const b of this.branches) {
      b.sepS = this.main.project(b.X[b.idx(b.leadA)], b.Z[b.idx(b.leadA)], b.s0 + b.leadA, q, 30).s;
      b.joinS = this.main.project(b.X[b.idx(b.leadB)], b.Z[b.idx(b.leadB)], mod(b.s1 - (b.len - b.leadB), this.main.len), q, 30).s;
    }
  }
  // Beat road: [height of the swell, phase in wavelengths] at a sample. The surface is amp*sin(2pi(phase - beats))
  waveAt(p, k) { for (const w of this.waves) if (w.p === p) { const L = mod(w.b - w.a, p.len), d = mod(k * p.ds - w.a, p.len); if (d < L) return [w.amp * smooth(0, 30, d) * smooth(L, L - 30, d), d / w.len]; } return [0, 0]; }
  // Fraction-of-lap metres for a (path, s) pair
  progress(pid, s) { if (!pid) return s; const b = this.paths[pid]; return mod(b.s0 + (s / b.len) * b.span, this.main.len); }
  // Is main-road s inside [a,b] (wrapping)?
  within(s, a, b) { const L = this.main.len; return mod(s - a, L) <= mod(b - a, L); }
  // Paths that could own a point near (pid, s), with a hint for each
  candidates(pid, s, out) {
    out.length = 0; const m = this.main;
    if (!pid) {
      out.push(0, s);
      for (const b of this.branches) {
        const d = mod(s - b.s0, m.len); if (d <= b.leadA + 16) out.push(b.id, d);
        const e = mod(b.s1 - s, m.len); if (e <= b.len - b.leadB + 16) out.push(b.id, b.len - e);
      }
      for (const b of this.drops) { const e = mod(b.s1 - s, m.len); if (e <= b.len - b.leadB + 16) out.push(b.id, b.len - e); }
    } else {
      const b = this.paths[pid]; out.push(pid, s);
      if (s < b.leadA + 16) { const ms = mod(b.s0 + s, m.len); out.push(0, ms); for (const c of this.branches) if (c !== b) { const d = mod(ms - c.s0, m.len); if (d <= c.leadA + 16) out.push(c.id, d); } }
      if (s > b.leadB - 16) { const ms = mod(b.s1 - (b.len - s), m.len); out.push(0, ms); for (const c of this.branches) if (c !== b) { const e = mod(c.s1 - ms, m.len); if (e <= c.len - c.leadB + 16) out.push(c.id, c.len - e); } }
    }
    return out;
  }
  // Is a world point inside some *other* corridor? Used to open barriers at junctions.
  insideOther(x, z, pid, s, pad = 0) {
    const c = this.candidates(pid, s, this._c || (this._c = [])), q = this._q || (this._q = {});
    for (let i = 2; i < c.length; i += 2) {
      const p = this.paths[c[i]]; p.project(x, z, c[i + 1], q, 14); if (q.over && Math.abs(q.over) > .5) continue;
      const k = p.idx(q.s); if (q.lat > -p.HL[k] - pad && q.lat < p.HR[k] + pad) return true;
    }
    return false;
  }
}
