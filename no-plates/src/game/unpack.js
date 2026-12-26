import { BufferGeometry, BufferAttribute } from 'three';
// Reads the binary container written by tools/pack.mjs. Positions are widened to float so panels can be bent at runtime.
export function unpack(buf) {
  const len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), base = 4 + len, out = {}; head.list = [];
  for (const m of head.meshes) {
    const g = new BufferGeometry(), P = new Int16Array(buf, base + m.p, m.n * 4), pos = new Float32Array(m.n * 3), k = m.s / 32767;
    for (let i = 0; i < m.n; i++) { pos[i * 3] = P[i * 4] * k + m.c[0]; pos[i * 3 + 1] = P[i * 4 + 1] * k + m.c[1]; pos[i * 3 + 2] = P[i * 4 + 2] * k + m.c[2]; }
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(head.normals16 ? new Int16Array(buf, base + m.nr, m.n * 4) : new Int8Array(buf, base + m.nr, m.n * 4), 4, true));
    if (m.a !== undefined) g.setAttribute('aux', new BufferAttribute(new Uint8Array(buf, base + m.a, m.n * 4), 4, true));
    if (m.cl !== undefined) g.setAttribute('tint', new BufferAttribute(new Uint8Array(buf, base + m.cl, m.n * 4), 4, true));
    if (m.uv !== undefined) g.setAttribute('uv', new BufferAttribute(new Float32Array(buf, base + m.uv, m.n * 2), 2));
    if (m.uv2 !== undefined) g.setAttribute('uv1', new BufferAttribute(new Uint16Array(buf, base + m.uv2, m.n * 2), 2, true));
    g.setIndex(new BufferAttribute(m.i32 ? new Uint32Array(buf, base + m.i, m.ni) : new Uint16Array(buf, base + m.i, m.ni), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const o = { ...m, geometry: g }; out[m.name] = o; head.list.push(o);
  }
  head.byName = out; return head;
}
