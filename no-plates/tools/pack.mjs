// Compact binary mesh container: [u32 headerLen][JSON header][aligned buffers]
export function pack(meshes, extra = {}) {
  const head = { ...extra, meshes: [] }, bufs = []; let off = 0;
  const put = ta => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - b.length % 4) % 4, at = off; bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; return at; };
  for (const m of meshes) {
    const n = m.count; let mx = 1e-6; for (const v of m.p) mx = Math.max(mx, Math.abs(v)); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], m.p[i]); hi[i % 3] = Math.max(hi[i % 3], m.p[i]); }
    const c = lo.map((v, i) => (v + hi[i]) / 2), s = Math.max(1e-5, ...hi.map((v, i) => (v - lo[i]) / 2)), P = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 4 + k] = Math.round((m.p[i * 3 + k] - c[k]) / s * 32767);
    const hq = !!extra.normals16, N = hq ? new Int16Array(n * 4) : new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, m.n[i * 3 + k])) * (hq ? 32767 : 127));
    const e = { name: m.name, mat: m.mat, n, c: c.map(v => +v.toFixed(5)), s: +s.toFixed(6), p: put(P), nr: put(N), tris: m.i.length / 3 }; if (m.pivot) e.pivot = m.pivot; if (m.meta) e.meta = m.meta;
    if (m.a) { const A = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) A[i] = Math.round(Math.max(0, Math.min(1, m.a[i])) * 255); e.a = put(A); }
    if (m.c) { const C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) C[i * 4 + k] = Math.round(Math.sqrt(Math.max(0, Math.min(1, m.c[i * 3 + k]))) * 255); e.cl = put(C); }
    if (m.keepUV) { const U = new Float32Array(m.uv); e.uv = put(U); }
    if (m.uv2) e.uv2 = put(new Uint16Array(m.uv2.map(v => Math.round(Math.max(0, Math.min(1, v)) * 65535))));
    const I = n > 65535 ? new Uint32Array(m.i) : new Uint16Array(m.i); e.i = put(I); e.ni = I.length; e.i32 = n > 65535 ? 1 : 0; head.meshes.push(e);
  }
  let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length); return Buffer.concat([l, h, ...bufs]);
}
