// Procedurally sculpted face: a dense sphere pushed and pulled by soft feature "brushes".
import { THREE } from './core.js';

const g2 = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) ** 2) / (rx * rx) + ((y - cy) ** 2) / (ry * ry)));
export const FACES = {
  // the O. Algo face (Matteo + every Key): heavy lids, broad nose, big lips, round cheeks
  algo: { lid: 0.1, bags: 0.05, brow: 0.05, nose: 0.32, noseW: 1.45, lips: 0.26, lipW: 1.25, cheeks: 0.13, chin: 0.06, jaw: 0.07, socket: 0.07 },
  algoKey: { lid: 0.13, bags: 0.07, brow: 0.07, nose: 0.42, noseW: 1.5, lips: 0.36, lipW: 1.3, cheeks: 0.17, chin: 0.08, jaw: 0.08, socket: 0.09 },
  case: { lid: 0.03, bags: 0.02, brow: 0.04, nose: 0.22, noseW: 1.1, lips: 0.15, lipW: 1.0, cheeks: 0.1, chin: 0.03, jaw: 0.08, socket: 0.06 },
  darren: { lid: 0.035, bags: 0.02, brow: 0.05, nose: 0.24, noseW: 1.4, lips: 0.22, lipW: 1.1, cheeks: 0.05, chin: 0.06, jaw: 0.02, socket: 0.07 },
  forest: { lid: 0.03, bags: 0.015, brow: 0.035, nose: 0.26, noseW: 0.9, lips: 0.13, lipW: 0.9, cheeks: 0.03, chin: 0.07, jaw: -0.02, socket: 0.06 },
  joe: { lid: 0.03, bags: 0.02, brow: 0.045, nose: 0.26, noseW: 1.0, lips: 0.14, lipW: 1.0, cheeks: 0.04, chin: 0.06, jaw: 0.0, socket: 0.065 },
  nick: { lid: 0.035, bags: 0.02, brow: 0.05, nose: 0.26, noseW: 1.05, lips: 0.14, lipW: 1.0, cheeks: 0.05, chin: 0.05, jaw: 0.02, socket: 0.07 },
};

function disp(x, y, p) {
  const nw = p.noseW, lw = p.lipW;
  let d = 0, lip = 0;
  for (const s of [-1, 1]) {
    d -= p.socket * g2(x, y, s * 0.31, 0.12, 0.16, 0.12);          // eye socket
    d += p.lid * g2(x, y, s * 0.31, 0.19, 0.19, 0.075);              // heavy upper lid
    d += p.bags * g2(x, y, s * 0.3, -0.02, 0.15, 0.045);             // under-eye bag
    d += p.brow * g2(x, y, s * 0.3, 0.32, 0.24, 0.07);               // brow ridge
    d += p.cheeks * g2(x, y, s * 0.42, -0.16, 0.2, 0.2);             // cheek
    d += p.nose * 0.5 * g2(x, y, s * 0.12 * nw, -0.17, 0.08 * nw, 0.07); // nostril wing
    d -= 0.05 * g2(x, y, s * 0.08 * nw, -0.23, 0.035 * nw, 0.03);    // nostril
    d -= 0.025 * g2(x, y, s * 0.24 * nw, -0.3, 0.035, 0.12);         // smile fold
    d += p.jaw * g2(x, y, s * 0.45, -0.5, 0.2, 0.2);                 // jowl
  }
  d += p.nose * 0.45 * g2(x, y, 0, 0.08, 0.07, 0.17);                // bridge
  d += p.nose * g2(x, y, 0, -0.12, 0.12 * nw, 0.1);                  // tip
  const ul = g2(x, y, 0, -0.355, 0.22 * lw, 0.06), ll = g2(x, y, 0, -0.47, 0.21 * lw, 0.075);
  d += p.lips * 0.8 * ul + p.lips * ll;
  d -= 0.05 * g2(x, y, 0, -0.415, 0.24 * lw, 0.018);                 // mouth line
  d -= 0.02 * g2(x, y, 0, -0.28, 0.05, 0.04);                        // philtrum
  d += p.chin * g2(x, y, 0, -0.68, 0.17, 0.1);
  lip = Math.min(1, (ul + ll) * 1.3);
  return [d, lip];
}

const cache = {};
export function faceGeometry(kind = 'joe', seg = 72) {
  const key = kind + seg; if (cache[key]) return cache[key];
  const p = FACES[kind];
  const geo = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let lip = 0;
    if (z > 0) {
      const w = Math.min(1, z / 0.35);
      const [d, l] = disp(x, y, p);
      const k = 1 + d * w * w; x *= k; y *= k; z *= k; lip = l * w;
    }
    pos.setXYZ(i, x, y, z);
    col[i * 3] = 1 - lip * 0.08; col[i * 3 + 1] = 1 - lip * 0.28; col[i * 3 + 2] = 1 - lip * 0.3;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  // eye centres (unit space), sunk into the sockets
  const eye = (s) => {
    const x = s * 0.31, y = 0.1, z = Math.sqrt(1 - x * x - y * y);
    const [d] = disp(x, y, p);
    return new THREE.Vector3(x, y, z).multiplyScalar(1 + d - 0.075);
  };
  const [dm] = disp(0, -0.415, p);
  const info = { geo, eyes: [eye(-1), eye(1)], eyeR: 0.165, mouth: new THREE.Vector3(0, -0.415, Math.sqrt(1 - 0.415 * 0.415) * (1 + dm) - 0.01) };
  return (cache[key] = info);
}
