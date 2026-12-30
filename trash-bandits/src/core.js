import * as THREE from 'three';
export { THREE };
export const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
export const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; return f; }
export const R = Math.random, rr = (a, b) => a + (b - a) * Math.random();
export class Spring {
  constructor(k = 120, d = 14, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; this.t = x; }
  step(dt) { let n = Math.ceil(dt / 0.008); const h = dt / n; while (n--) { this.v += ((this.t - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; }
}
export const UP = v3(0, 1, 0);
/* two-axis basis -> quaternion : dir is where the bone points, pole is the side it bends to */
const _x = v3(), _y = v3(), _z = v3(), _m = new M4();
export function basisQ(dir, pole, out = new Q4()) {
  _y.copy(dir).normalize(); _x.crossVectors(_y, pole);
  if (_x.lengthSq() < 1e-8) _x.crossVectors(_y, Math.abs(_y.y) < .9 ? UP : _z.set(1, 0, 0));
  _x.normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_m);
}
/* game-wide bag. everything that has to find everything else hangs here */
export const G = { players: [], items: [], npcs: [], panes: [], props: [], zones: [], uses: [], t: 0, dt: 0, paused: false, cfg: {}, deco: [] };
/* small things left lying about that a friend's computer has to be told about */
G.addDeco = (k, a, m) => { if (G.deco.length > 80) G.deco = G.deco.filter(d => d.m.parent); G.deco.push({ k, a, m }); };
