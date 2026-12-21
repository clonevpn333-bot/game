// People. One skinned low-poly figure each, cloth, painted poses, and legs that plant.
import { capeMat } from './paint.js';
import { THREE, V, clamp, lerp, smooth, damp, TAU } from './core.js';
import { figure, polyMat } from './poly.js';
import { LOOK } from './looks.js';
/* ---------- skeleton ---------- */
const B = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'uR', 'fR', 'hR', 'g1R', 'g2R', 'uL', 'fL', 'hL', 'g1L', 'g2L', 'tR', 'sR', 'ftR', 'tL', 'sL', 'ftL'];
const bi = Object.fromEntries(B.map((b, i) => [b, i]));
const J = o => { const s = .182 * o.sh, h = .096 * o.hi; return { hips: [0, .95, 0], spine: [0, 1.07, 0], chest: [0, 1.24, 0], neck: [0, 1.475, -.012], head: [0, 1.548, .0], jaw: [0, 1.593, .01], uR: [-s, 1.43, -.01], fR: [-s, 1.145, -.01], hR: [-s, .885, -.01], g1R: [-s, .795, -.01], g2R: [-s, .752, -.01], uL: [s, 1.43, -.01], fL: [s, 1.145, -.01], hL: [s, .885, -.01], g1L: [s, .795, -.01], g2L: [s, .752, -.01], tR: [-h, .93, 0], sR: [-h, .5, .005], ftR: [-h, .085, -.01], tL: [h, .93, 0], sL: [h, .5, .005], ftL: [h, .085, -.01] }; };
const PAR = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', uR: 'chest', fR: 'uR', hR: 'fR', g1R: 'hR', g2R: 'g1R', uL: 'chest', fL: 'uL', hL: 'fL', g1L: 'hL', g2L: 'g1L', tR: 'hips', sR: 'tR', ftR: 'sR', tL: 'hips', sL: 'tL', ftL: 'sL' };
/* ---------- cloth ---------- */
export class Cloth {
  constructor(a, o) { // o: w top width, wb bottom width, len, bone offsets
    this.a = a; this.o = o; const X = this.X = o.nx || 8, Y = this.Y = o.ny || 10; this.p = []; this.q = []; const g = this.g = new THREE.PlaneGeometry(1, 1, X - 1, Y - 1); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * o.w * 3, uv.getY(i) * o.len * 1.6); this.m = new THREE.Mesh(g, o.mat); this.m.castShadow = true; this.m.frustumCulled = false; for (let i = 0; i < X * Y; i++) { this.p.push(V()); this.q.push(V()); } this.init = false;
  }
  anchor(i, out) { const o = this.o, t = i / (this.X - 1) * 2 - 1; const an = t * (o.arc ?? 1.15), r = o.w * .5; out.set(Math.sin(an) / Math.sin(o.arc ?? 1.15) * r, (o.y ?? .2) - Math.abs(t) * (o.drop ?? .025), (o.z ?? -.085) - (Math.cos(an) - Math.cos(o.arc ?? 1.15)) * (o.dz ?? .075)); this.a.b[o.bone || 'chest'].localToWorld(out); return out; }
  step(dt) {
    const { X, Y, p, q, o, a } = this, s = a.g.scale.y; if (!a.g.visible) { this.init = false; return; } const seg = o.len / (Y - 1) * s, tw = (i, j) => lerp(o.w, o.wb || o.w * 1.5, j / (Y - 1)) / (X - 1) * s, t = V(), far = this.init && p[0].distanceTo(this.anchor(0, t)) > 3; if (!this.init || far) { for (let j = 0; j < Y; j++)for (let i = 0; i < X; i++) { this.anchor(i, p[j * X + i]); p[j * X + i].y -= seg * j; q[j * X + i].copy(p[j * X + i]); } this.init = true; } const wd = a.stage?.wind || 0, tm = a.T, gy = o.float ? -1 : -9.5; const bodyC = V(); a.b.hips.getWorldPosition(bodyC); const back = V(0, 0, 1).applyQuaternion(a.b.hips.getWorldQuaternion(new THREE.Quaternion())); const fl = a.g.position.y - .02; const h = Math.min(dt, 1 / 40), f2 = .965;
    for (let j = 1; j < Y; j++)for (let i = 0; i < X; i++) { const k = j * X + i, c = p[k], l = q[k], vx = (c.x - l.x) * f2, vy = (c.y - l.y) * f2, vz = (c.z - l.z) * f2; l.copy(c); const g1 = Math.sin(tm * 2.1 + i * .5 + j * .3) * .7 + Math.sin(tm * 3.7 + i) * .4; c.x += vx + (g1 * .5 + wd * (.7 + g1 * .5)) * h * h * 6; c.y += vy + gy * h * h; c.z += vz + (g1 * .4 + wd * .3) * h * h * 6; }
    for (let i = 0; i < X; i++) { this.anchor(i, p[i]); q[i].copy(p[i]); }
    for (let it = 0; it < 3; it++) { for (let j = 0; j < Y; j++)for (let i = 0; i < X; i++) { const k = j * X + i; if (j) this.con(p[k - X], p[k], seg, j === 1); if (i) this.con(p[k - 1], p[k], tw(i, j), j === 0); } for (let k = X; k < X * Y; k++) { const c = p[k], dx = c.x - bodyC.x, dz = c.z - bodyC.z, r = .19 * s * (c.y > bodyC.y ? 1 : 1.05), side = dx * back.x + dz * back.z; if (c.y < bodyC.y + .55 * s && c.y > bodyC.y - 1 * s && side > -.13 * s && Math.hypot(dx, dz) < .5) { const pu = (side + .13 * s) * .5; c.x -= back.x * pu; c.z -= back.z * pu; } if (c.y < fl + .03) c.y = fl + .03; } }
    const pos = this.g.attributes.position; for (let i = 0; i < p.length; i++) pos.setXYZ(i, p[i].x, p[i].y, p[i].z); pos.needsUpdate = true; if (((this.fr = (this.fr | 0) + 1) & 1) || !this.nrm) { this.g.computeVertexNormals(); this.nrm = 1; }
  }
  con(a, b, d, pin) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.sqrt(x * x + y * y + z * z) || 1e-5, e = (l - d) / l * (pin ? 1 : .5); if (!pin) { a.x += x * e; a.y += y * e; a.z += z * e; } b.x -= x * e; b.y -= y * e; b.z -= z * e; }
}
/* ---------- poses ---------- */
const IX = { hp: [0, 3], hr: [3, 3], sp: [6, 3], ch: [9, 3], hd: [12, 3], R: [15, 4], L: [19, 4], hR: [23, 3], hL: [26, 3], gR: [29, 1], gL: [30, 1], fR: [31, 4], fL: [35, 4] }; const PN = 39;
export const P0 = new Float32Array(PN);
export function pz(o, base = P0) { const p = Float32Array.from(base); for (const k in o) { const [i, n] = IX[k], v = o[k]; if (typeof v === 'number') p[i] = v; else for (let j = 0; j < n; j++) if (v[j] !== undefined && v[j] !== null) p[i + j] = v[j]; } return p; }
const setP = (p, o) => { const q = pz(o, p); p.set(q); };
setP(P0, { R: [.06, .1, .12, -.22], L: [.06, .1, .12, -.22], gR: .45, gL: .45, fR: [-.11, 0, 0, 0], fL: [.11, 0, 0, 0] });
// R/L arms: [pitch(-up front), twist, out, elbow(-bend)], feet: [x,y,z,pitch]
export const POSE = {
  idle: P0,
  guard: pz({ hp: [0, -.07, 0], hr: [.05, -.35, 0], ch: [.1, -.12, 0], hd: [0, .42, 0], R: [-.55, -.35, .25, -1.9], L: [-1.0, -.4, .2, -1.5], gR: 1.7, gL: 1.7, fR: [-.17, 0, -.2, 0], fL: [.13, 0, .24, 0] }),
  low: pz({ hp: [0, -.26, .02], hr: [.35, -.3, 0], ch: [.2, -.1, 0], hd: [-.35, .3, 0], R: [-.1, -.3, .55, -1.2], L: [-.7, -.3, .4, -1.2], gR: 1.2, gL: 1.2, fR: [-.24, 0, -.34, 0], fL: [.2, 0, .3, 0] }),
  proud: pz({ hr: [-.03, 0, 0], ch: [-.1, 0, 0], hd: [.06, 0, 0], R: [.1, .3, .24, -.35], L: [.1, .3, .24, -.35], gR: 1, gL: 1, fR: [-.15, 0, 0, 0], fL: [.15, 0, .03, 0] }),
  folded: pz({ ch: [-.04, 0, 0], R: [-.72, -1.1, .12, -1.75], L: [-.82, -1.1, .1, -1.8], fR: [-.13, 0, 0, 0], fL: [.13, 0, .04, 0] }),
  think: pz({ ch: [.04, .1, 0], hd: [.12, .05, .04], R: [-.75, -.75, .08, -2.3], L: [-.6, -1.1, .1, -1.7], gR: 1 }),
  aim: pz({ hp: [0, -.05, 0], hr: [0, .55, 0], ch: [0, .25, 0], hd: [0, -.75, 0], R: [-1.5, 0, -.1, -.06], L: [-.5, -.3, .2, -1.4], gR: 1.5, fR: [-.13, 0, .22, 0], fL: [.15, 0, -.18, 0] }),
  aim2: pz({ hp: [0, -.06, 0], R: [-1.5, 0, .02, -.1], L: [-1.5, 0, .02, -.1], gR: 1.5, gL: 1.5, fR: [-.16, 0, -.14, 0], fL: [.15, 0, .16, 0] }),
  cast: pz({ hp: [0, -.04, 0], ch: [-.08, 0, 0], R: [-1.35, -.4, .3, -.5], L: [-1.35, -.4, .3, -.5], gR: .1, gL: .1, hR: [-.6, 0, 0], hL: [-.6, 0, 0], fR: [-.17, 0, -.12, 0], fL: [.17, 0, .14, 0] }),
  spread: pz({ ch: [-.22, 0, 0], hd: [-.12, 0, 0], R: [-.25, -.8, 1.15, -.3], L: [-.25, -.8, 1.15, -.3], gR: .1, gL: .1, fR: [-.18, 0, 0, 0], fL: [.18, 0, .05, 0] }),
  point: pz({ hr: [0, .3, 0], ch: [0, .15, 0], hd: [0, -.4, 0], R: [-1.45, 0, .05, -.05], gR: .1, hR: [0, 0, 0] }),
  up: pz({ hp: [0, .02, 0], ch: [-.2, 0, 0], hd: [-.45, 0, 0], R: [-2.9, 0, .25, -.1], L: [-2.9, 0, .25, -.1], gR: .4, gL: .4 }),
  visor: pz({ hp: [0, -.08, 0], hr: [0, .25, 0], hd: [.02, -.25, 0], R: [-1.55, -1.25, .25, -2.25], L: [-.1, 0, .35, -.5], gR: .3, gL: 1.3, fR: [-.18, 0, .06, 0], fL: [.18, 0, -.1, 0] }),
  kneel: pz({ hp: [0, -.44, 0], hr: [.12, 0, 0], ch: [.2, 0, 0], hd: [.15, 0, 0], R: [-.6, -.3, .15, -.8], L: [-.7, -.2, .1, -.6], fR: [-.13, .02, -.42, 1.1], fL: [.14, 0, .2, 0] }),
  slump: pz({ hp: [0, -.62, -.1], hr: [-.25, 0, 0], ch: [.3, 0, .1], hd: [.5, 0, .2], R: [-.3, 0, .3, -.3], L: [-.35, 0, .3, -.3], fR: [-.14, 0, .62, -.3], fL: [.2, 0, .55, -.2] }),
  ko: pz({ hp: [0, -.8, 0], hr: [-1.5, .1, 0], ch: [.02, 0, .08], hd: [.05, .5, 0], R: [-.2, 0, .7, -.4], L: [-.5, 0, .5, -.6], fR: [-.16, .06, .82, -1.2], fL: [.2, .06, .76, -1.2] }),
  prone: pz({ hp: [0, -.8, 0], hr: [1.45, 0, .1], hd: [-.1, .7, 0], R: [-2.2, 0, .6, -.8], L: [-.3, 0, .4, -.3], fR: [-.14, .08, -.82, 1.4], fL: [.18, .08, -.76, 1.4] }),
  jump: pz({ hr: [.12, 0, 0], ch: [.05, 0, 0], R: [-.5, 0, .7, -.7], L: [-.3, 0, .8, -.6], gR: 1, gL: 1, fR: [-.11, .28, -.14, .5], fL: [.12, .4, .16, .2] }),
  fall: pz({ hr: [.05, 0, 0], R: [-.8, 0, 1.2, -.4], L: [-.7, 0, 1.2, -.4], fR: [-.14, .16, -.1, .5], fL: [.15, .26, .1, .3] }),
  fly: pz({ hr: [1.2, 0, 0], ch: [-.15, 0, 0], hd: [-.75, 0, 0], R: [.35, 0, .28, -.15], L: [.35, 0, .28, -.15], gR: 1.6, gL: 1.6, fR: [-.09, .55, -.82, 1.3], fL: [.09, .6, -.8, 1.3] }),
  hover: pz({ hr: [.06, 0, 0], ch: [-.06, 0, 0], R: [.1, 0, .45, -.45], L: [.1, 0, .45, -.45], gR: .4, gL: .4, fR: [-.09, .1, -.05, .75], fL: [.1, .2, .04, .7] }),
  swim: pz({ hr: [.9, 0, 0], ch: [-.1, 0, 0], hd: [-.6, 0, 0], R: [-.1, 0, .5, -.3], L: [-.1, 0, .5, -.3], fR: [-.1, .4, -.7, 1.2], fL: [.1, .5, -.6, 1.2] }),
  swing: pz({ hr: [-.35, 0, 0], ch: [-.1, 0, 0], hd: [.3, 0, 0], R: [-2.9, 0, .1, -.25], L: [-.4, 0, .5, -.7], gR: 1.7, fR: [-.1, .36, .3, -.2], fL: [.12, .24, .42, -.2] }),
  held: pz({ hr: [.1, 0, .12], ch: [-.2, 0, -.1], hd: [-.35, .2, 0], R: [-.5, 0, 1.2, -.9], L: [-2.2, 0, .5, -.9], gR: 1.6, gL: 1.5, fR: [-.14, .05, -.1, .4], fL: [.16, .18, .08, .5] }),
  sit: pz({ hp: [0, -.5, 0], hr: [-.05, 0, 0], ch: [.02, 0, 0], R: [-.75, .1, .22, -.95], L: [-.75, .1, .22, -.95], gR: .6, gL: .6, fR: [-.13, 0, .5, 0], fL: [.13, 0, .5, 0] }),
  stasis: pz({ hr: [-.05, 0, 0], ch: [-.12, 0, 0], hd: [.35, .1, .08], R: [.12, 0, .3, -.2], L: [.12, 0, .3, -.2], gR: .3, gL: .3, fR: [-.08, .12, -.03, .8], fL: [.09, .12, .02, .8] }),
  call: pz({ hd: [.1, -.12, -.12], ch: [.05, 0, 0], R: [-.9, -.9, .1, -2.45], gR: 1.1 }),
  tired: pz({ hp: [0, -.12, 0], hr: [.3, 0, .06], ch: [.25, 0, 0], hd: [-.1, 0, 0], R: [-.5, -.2, .1, -.5], L: [-.75, -.7, .05, -1.6], fR: [-.16, 0, -.1, 0], fL: [.15, 0, .13, 0] }),
};
const g_ = POSE.guard;
// clips: [time, pose] — swings read as wind-up, strike, settle
const cl = (...k) => k;
export const CLIP = {
  slashR: cl([.1, pz({ hr: [.05, .55, 0], ch: [0, .45, 0], hd: [0, -.6, 0], R: [-2.1, 0, .9, -1.2], L: [-.7, -.4, .3, -1.6] }, g_)], [.2, pz({ hp: [0, -.12, .06], hr: [.12, -.6, 0], ch: [.15, -.55, 0], hd: [0, .7, 0], R: [-1.0, -.7, -.5, -.25], L: [-.2, 0, .5, -1.5], fL: [.14, 0, .42, 0], fR: [-.16, 0, -.34, .4] }, g_)], [.42, g_]),
  slashL: cl([.1, pz({ hr: [.05, -.6, 0], ch: [0, -.5, 0], hd: [0, .7, 0], L: [-2.1, 0, .9, -1.2], R: [-.7, -.4, .3, -1.6] }, g_)], [.2, pz({ hp: [0, -.12, .06], hr: [.12, .6, 0], ch: [.15, .55, 0], hd: [0, -.7, 0], L: [-1.0, -.7, -.5, -.25], R: [-.2, 0, .5, -1.5], fR: [-.14, 0, .42, 0], fL: [.16, 0, -.34, .4] }, g_)], [.44, g_]),
  jab: cl([.07, pz({ hr: [.05, .1, 0], ch: [0, .25, 0], L: [-.7, -.4, .2, -2.1] }, g_)], [.14, pz({ hp: [0, -.09, .07], hr: [.08, -.6, 0], ch: [.1, -.45, 0], hd: [0, .85, 0], L: [-1.5, 0, 0, -.08], fL: [.13, 0, .36, 0] }, g_)], [.34, g_]),
  cross: cl([.09, pz({ hr: [.05, -.75, 0], ch: [0, -.4, 0], hd: [0, .8, 0], R: [-.4, -.3, .3, -2.3] }, g_)], [.18, pz({ hp: [0, -.12, .1], hr: [.12, .5, 0], ch: [.12, .5, 0], hd: [0, -.65, 0], R: [-1.5, 0, -.12, -.08], L: [-.6, -.5, .2, -2], fL: [.14, 0, .4, 0], fR: [-.16, 0, -.32, .5] }, g_)], [.44, g_]),
  kick: cl([.13, pz({ hp: [0, .02, 0], hr: [-.1, -.7, 0], fR: [-.1, .45, .1, .2], ch: [.1, .2, 0] }, g_)], [.24, pz({ hp: [0, .02, .06], hr: [-.5, .2, 0], ch: [.25, -.2, 0], fR: [-.05, .95, .85, -.6], R: [.2, 0, .6, -1] }, g_)], [.36, pz({ hr: [-.2, 0, 0], fR: [-.1, .4, .3, 0] }, g_)], [.52, g_]),
  smash: cl([.24, pz({ hp: [0, .03, -.04], hr: [-.22, 0, 0], ch: [-.35, 0, 0], hd: [.1, 0, 0], R: [-3.0, 0, .2, -.9], L: [-3.0, 0, .2, -.9] }, g_)], [.36, pz({ hp: [0, -.3, .1], hr: [.6, 0, 0], ch: [.45, 0, 0], hd: [-.5, 0, 0], R: [-.9, 0, -.1, -.1], L: [-.9, 0, -.1, -.1], fL: [.18, 0, .4, 0], fR: [-.2, 0, -.3, .4] }, g_)], [.56, pz({ hp: [0, -.24, .08], hr: [.5, 0, 0], ch: [.3, 0, 0], R: [-.7, 0, 0, -.3], L: [-.7, 0, 0, -.3] }, g_)], [.85, g_]),
  lunge: cl([.16, pz({ hp: [0, -.26, -.1], hr: [.4, -.7, 0], ch: [.1, -.3, 0], hd: [-.3, .8, 0], R: [.5, 0, .4, -1.6], L: [-1.2, 0, 0, -.8] }, g_)], [.3, pz({ hp: [0, -.24, .2], hr: [.55, .5, 0], ch: [.1, .4, 0], hd: [-.5, -.6, 0], R: [-1.7, 0, -.1, -.05], L: [.5, 0, .5, -.6], fL: [.13, 0, .6, 0], fR: [-.15, 0, -.52, .8] }, g_)], [.46, pz({ hp: [0, -.22, .16], hr: [.4, .3, 0], R: [-1.3, 0, 0, -.4], fL: [.13, 0, .5, 0], fR: [-.15, 0, -.4, .6] }, g_)], [.75, g_]),
  spin: cl([.12, pz({ hr: [.1, 1, 0], R: [-1.2, 0, 1, -.6], L: [-1.2, 0, .8, -.6] }, g_)], [.28, pz({ hr: [.15, -2.6, 0], R: [-1.4, 0, 1.2, -.1], L: [-1.4, 0, 1.2, -.1], hp: [0, -.15, 0] }, g_)], [.42, pz({ hr: [.15, -5.6, 0], R: [-1.4, 0, 1.2, -.1], L: [-1.4, 0, 1.2, -.1], hp: [0, -.12, 0] }, g_)], [.43, pz({ hr: [.1, .68, 0], R: [-1.2, 0, .8, -.6], L: [-1.2, 0, .8, -.6] }, g_)], [.65, g_]),
  throwR: cl([.12, pz({ hr: [0, -.7, 0], ch: [0, -.4, 0], hd: [0, .9, 0], R: [-1.9, 0, 1.1, -1.9], gR: .8 }, g_)], [.22, pz({ hr: [.12, .45, 0], ch: [.15, .4, 0], hd: [0, -.6, 0], R: [-1.45, 0, -.1, -.1], gR: .1, fL: [.14, 0, .36, 0] }, g_)], [.45, g_]),
  throwL: cl([.12, pz({ hr: [0, .7, 0], ch: [0, .4, 0], hd: [0, -.9, 0], L: [-1.9, 0, 1.1, -1.9], gL: .8 }, g_)], [.22, pz({ hr: [.12, -.45, 0], ch: [.15, -.4, 0], hd: [0, .6, 0], L: [-1.45, 0, -.1, -.1], gL: .1, fR: [-.14, 0, .3, 0] }, g_)], [.45, g_]),
  hit: cl([.07, pz({ hr: [-.2, .3, .1], ch: [-.35, .2, 0], hd: [-.4, .3, .2], R: [-.5, 0, .7, -1], L: [-.4, 0, .8, -.9] }, g_)], [.34, g_]),
  hitB: cl([.09, pz({ hr: [.3, -.3, -.1], ch: [.5, -.2, 0], hd: [.4, -.2, 0], R: [-.9, 0, .4, -1.6], L: [-.9, 0, .4, -1.6], hp: [0, -.12, -.05] }, g_)], [.4, g_]),
  knock: cl([.14, pz({ hp: [0, .05, 0], hr: [-.6, 0, 0], ch: [-.3, 0, 0], R: [-1.4, 0, .9, -.4], L: [-1.4, 0, .9, -.4], fR: [-.13, .3, .3, 0], fL: [.13, .4, .35, 0] })], [.38, POSE.ko], [.8, POSE.ko], [1.15, POSE.kneel], [1.45, g_]),
  roll: cl([.08, pz({ hp: [0, -.45, 0], hr: [.8, 0, 0], ch: [.6, 0, 0], hd: [.5, 0, 0], R: [-1.2, 0, .2, -1.8], L: [-1.2, 0, .2, -1.8], fR: [-.12, .1, -.1, .5], fL: [.12, .1, .1, .3] })], [.34, pz({ hp: [0, -.45, 0], hr: [6.4, 0, 0], ch: [.6, 0, 0], hd: [.5, 0, 0], R: [-1.2, 0, .2, -1.8], L: [-1.2, 0, .2, -1.8], fR: [-.12, .12, 0, .5], fL: [.12, .12, .1, .3] })], [.35, pz({ hp: [0, -.4, 0], hr: [.12, 0, 0], ch: [.6, 0, 0], R: [-1.2, 0, .2, -1.8], L: [-1.2, 0, .2, -1.8] })], [.5, g_]),
  dash: cl([.06, pz({ hp: [0, -.16, 0], hr: [.45, 0, 0], R: [.5, 0, .3, -.9], L: [.5, 0, .3, -.9], hd: [-.4, 0, 0], fR: [-.12, .08, -.35, .6], fL: [.13, .04, .3, 0] })], [.24, pz({ hp: [0, -.16, 0], hr: [.4, 0, 0], R: [.5, 0, .3, -.9], L: [.5, 0, .3, -.9], hd: [-.4, 0, 0], fR: [-.12, .08, -.35, .6], fL: [.13, .04, .3, 0] })], [.4, g_]),
  sweep: cl([.2, pz({ hr: [0, -.9, 0], ch: [0, -.4, 0], hd: [0, 1, 0], R: [-1.3, 0, 1.1, -.8], L: [-1.6, -.5, -.3, -.8] }, g_)], [.36, pz({ hp: [0, -.14, .08], hr: [.1, .9, 0], ch: [.1, .5, 0], hd: [0, -1.1, 0], R: [-1.5, 0, -.5, -.1], L: [-.6, 0, .9, -.4], fL: [.16, 0, .4, 0] }, g_)], [.6, g_]),
  push: cl([.13, pz({ ch: [-.1, 0, 0], R: [-.9, -.4, .2, -2.1], L: [-.9, -.4, .2, -2.1], gR: .2, gL: .2 }, g_)], [.24, pz({ hp: [0, -.1, .1], ch: [.15, 0, 0], hr: [.15, 0, 0], R: [-1.5, 0, .1, -.1], L: [-1.5, 0, .1, -.1], hR: [-1.1, 0, 0], hL: [-1.1, 0, 0], gR: .05, gL: .05, fL: [.14, 0, .38, 0] }, g_)], [.5, g_]),
  lift: cl([.3, POSE.cast], [.9, POSE.up], [1.4, POSE.cast], [1.8, P0]),
};
const TMP = new Float32Array(PN), LOCO = new Float32Array(PN), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), EU = new THREE.Euler(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), M4 = new THREE.Matrix4();
/* ---------- actor ---------- */
export class Actor {
  constructor(o) {
    o = this.o = Object.assign({ sh: 1, ch: 1, wa: 1, hi: 1, ar: 1, lg: 1, H: 1, boot: 1, face: {} }, o); this.id = o.id; this.name = o.name; this.g = new THREE.Group(); this.in = new THREE.Group(); this.g.add(this.in); const j = J(o); this.b = {}; const bones = B.map(n => { const b = new THREE.Bone(); b.name = n; this.b[n] = b; return b; }); for (const n of B) { const p = PAR[n], a = j[n]; if (p) { const q = j[p]; this.b[n].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); this.b[p].add(this.b[n]); } else this.b[n].position.set(...a); this.b[n].rotation.order = 'YXZ'; }
    for (const k of ['uR', 'uL']) this.b[k].rotation.order = 'XZY'; this.buildPoly(o, LOOK[o.look || o.id], bones); const j_ = j;
    this.cur = Float32Array.from(P0); this.base = o.stand ? POSE[o.stand] : P0; this.pos = this.g.position; this.yaw = 0; this.vel = V(); this.ph = Math.random(); this.T = Math.random() * 20; this.clip = null; this.over = null; this.look = null; this.air = false; this.talk = 0; this.walkS = 0; this.tilt = V(); this.breath = 1; this.J = j_; this.legLen = [.43, .415]; this.lean = 0; this.hp = o.hp || 100; this.hpM = this.hp;
  }
  buildPoly(o, L, bones) { this.mat = polyMat(); const m = this.mesh = new THREE.SkinnedMesh(figure(Object.assign({}, o, L.o), B, L).geo(), this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.in.add(this.b.hips, m); this.in.updateMatrixWorld(true); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld); this.g.scale.setScalar(o.H); this.cloth = []; this.tris = m.geometry.attributes.position.count / 3; if (L.cape) this.cape({ nx: 7, ny: 8, ...L.cape, mat: capeMat(L.cape.col) }); if (L.on) L.on(this); }
  on(bone, m, x, y, z, rx, ry, rz) { if (x !== undefined) m.position.set(x, y, z); if (rx !== undefined) m.rotation.set(rx, ry, rz); this.b[bone].add(m); m.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); return m; }
  cape(o) { const c = new Cloth(this, o); this.cloth.push(c); return c; }
  play(n, o = {}) { const k = typeof n === 'string' ? CLIP[n] : n; if (!k) throw Error('clip ' + n); this.clip = { k, t: 0, s: o.speed || 1, up: o.upper, from: Float32Array.from(this.cur), hold: o.hold, n }; return k[k.length - 1][0] / (o.speed || 1); }
  get dur() { return this.clip ? this.clip.k[this.clip.k.length - 1][0] / this.clip.s : 0; }
  pose(n) { this.base = typeof n === 'string' ? POSE[n] : n || P0; return this; }
  face(p, k = 1) { const a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); let d = a - this.yaw; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; this.yaw += d * k; return Math.abs(d); }
  // animate one step. vx,vz: ground velocity in world units
  tick(dt) {
    this.T += dt; if (this.long) { const L = this.long, q = L._u = damp(L._u ?? 1, this.clip || this.guard || this.o.stand === 'folded' ? 0 : 1, 9, dt); L.rotation.x = -1.53 * q; L.position.y = -.09 + .19 * q; } const s = this.o.H, cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), wx = this.vel.x, wz = this.vel.z, lx = (wx * cs - wz * sn) / s, lz = (wx * sn + wz * cs) / s, sp = Math.hypot(lx, lz); const T = TMP; let k = 13;
    if (this.air) { T.set(this.air === true ? (this.vel.y > 0 ? POSE.jump : POSE.fall) : POSE[this.air] || this.air); k = 9; }
    else {
      T.set(this.base); if (sp > .15) {
        const run = smooth(2.2, 4.6, sp), st = lerp(.62, 1.75, clamp(sp / 6.5)) * (1 + clamp((sp - 6.5) / 8) * .6), duty = lerp(.6, .34, run); this.ph = (this.ph + sp * dt / st * duty) % 1; const L = LOCO; L.set(P0); if (this.base !== P0) for (let i = 6; i < 31; i++) L[i] = lerp(P0[i], this.base[i], run > .5 && !this.guard ? .25 : 1); const dx = lx / sp, dz = lz / sp;
        for (const [o, off, sd] of [[31, 0, -1], [35, .5, 1]]) { const f = (this.ph + off) % 1; let a, h = 0, pt = 0; if (f < duty) { a = .5 - f / duty; pt = a > .3 ? -(a - .3) * 1.2 * (1 - run) : a < -.25 ? (-.25 - a) * 2.6 : 0; } else { const w = (f - duty) / (1 - duty); a = -.5 + smooth(0, 1, w); h = Math.sin(w * Math.PI) * lerp(.09, .3, run) * (1 - .2 * w); pt = lerp(.8 + run * .7, -.35, smooth(0, .85, w)); } L[o] = sd * lerp(.085, .06, run) + dx * a * st; L[o + 1] = h; L[o + 2] = dz * a * st + (run * -.02); L[o + 3] = pt * dz; }
        const c = Math.cos(this.ph * TAU), c2 = Math.cos(this.ph * TAU * 2 - .6), am = lerp(.38, .95, run); L[1] = -.03 - run * .05 + c2 * lerp(.012, .035, run); L[3] = run * .2 * dz + .02 + Math.max(0, sp - 6.5) * .02; L[4] = -c * .1 * dz; L[5] = -dx * run * .12; L[9] = .03 + run * .1; L[10] = c * .16 * dz; L[12] = -run * .22; if (!this.guard && !this.carry) { L[15] = lerp(L[15], c * am * dz * .9, .9); L[19] = lerp(L[19], -c * am * dz * .9, .9); L[18] = lerp(L[18], -.3 - run * 1.25, .9); L[22] = lerp(L[22], -.3 - run * 1.25, .9); L[17] = lerp(L[17], .14 + run * .05, .8); L[21] = lerp(L[21], .14 + run * .05, .8); L[29] = L[30] = .5 + run * .9; }
        const w = smooth(.15, .9, sp); for (let i = 0; i < PN; i++) T[i] = lerp(T[i], L[i], w); k = 18; const ff = this.ph < .5 ? 0 : 1; if (ff !== this._ff) { this._ff = ff; this.onStep && this.onStep(sp); }
      } else if (this.breath) { const b = Math.sin(this.T * 1.6 * this.breath) * .012 * this.breath; T[9] -= b * 1.6; T[1] += b * .3; T[17] += b; T[21] += b; }
    }
    if (this.over) for (let i = 6; i < 31; i++) T[i] = this.over[i]; const c = this.clip; if (c) { c.t += dt * c.s; const K = c.k; let i = 0; while (i < K.length && K[i][0] < c.t) i++; if (i >= K.length) { if (c.hold) T.set(K[K.length - 1][1]); else this.clip = null; } else { const t0 = i ? K[i - 1][0] : 0, a = i ? K[i - 1][1] : c.from, b = K[i][1], w = (c.t - t0) / (K[i][0] - t0), e = i ? smooth(0, 1, w) : w * (2 - w); const lo = c.up ? 6 : 0, hi = c.up ? 31 : PN; for (let q = lo; q < hi; q++) T[q] = lerp(a[q], b[q], e); if (Math.abs(this.cur[3]) > 4.5 || Math.abs(this.cur[4]) > 4.5) { this.cur[3] = T[3]; this.cur[4] = T[4]; } } k = 34; }
    const C = this.cur; for (let i = 0; i < PN; i++) C[i] = damp(C[i], T[i], k, dt); this.apply(C, dt);
  }
  apply(C, dt) {
    const b = this.b, g = this.g; g.rotation.y = this.yaw; this.in.rotation.set(this.tilt.x, 0, this.tilt.z); const j = this.J; b.hips.position.set(C[0], j.hips[1] + C[1], C[2]); b.hips.rotation.set(C[3], C[4], C[5]); b.spine.rotation.set(C[6] * 1 + C[9] * .35, C[7] + C[10] * .35, C[8]); b.chest.rotation.set(C[9] * .65, C[10] * .65, C[11]);
    let hx = C[12], hy = C[13]; if (this.look && dt) { v1.copy(this.look.isVector3 ? this.look : this.look.pos || this.look.position); if (this.look.b) { this.look.b.head.getWorldPosition(v1); v1.y += .1; } const h = b.head.getWorldPosition(v2); const dx = v1.x - h.x, dy = v1.y - h.y, dz = v1.z - h.z; let y = Math.atan2(dx, dz) - this.yaw - C[4] - C[10]; y = ((y + Math.PI) % TAU + TAU) % TAU - Math.PI; if (Math.abs(y) < 1.9) { hy = clamp(y, -1.15, 1.15); hx = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -.6, .6); } } this._hx = damp(this._hx ?? hx, hx, 7, dt || 1); this._hy = damp(this._hy ?? hy, hy, 7, dt || 1); const tk = this.talk, tt = this.T; const nx = tk ? Math.sin(tt * 5.3) * .035 * tk + Math.sin(tt * 2.1) * .03 : 0, ny = tk ? Math.sin(tt * 1.7) * .06 : 0;
    b.neck.rotation.set(this._hx * .4, this._hy * .4, 0); b.head.rotation.set(this._hx * .6 + nx, this._hy * .6 + ny, C[14]); b.jaw.rotation.x = this._jaw = damp(this._jaw || 0, tk * (.05 + .13 * Math.abs(Math.sin(tt * 11) * Math.sin(tt * 7.3 + 1))), 30, dt || .016);
    b.uR.rotation.set(C[15], -C[16], -C[17]); b.fR.rotation.set(C[18], 0, 0); b.uL.rotation.set(C[19], C[20], C[21]); b.fL.rotation.set(C[22], 0, 0); b.hR.rotation.set(C[23], C[24], C[25]); b.hL.rotation.set(C[26], -C[27], -C[28]); b.g1R.rotation.z = C[29] * .9; b.g2R.rotation.z = C[29]; b.g1L.rotation.z = -C[30] * .9; b.g2L.rotation.z = -C[30];
    this.leg('R', C, 31); this.leg('L', C, 35);
  }
  leg(R, C, i) { // two-bone solve in body space
    const b = this.b, H = b.hips, t = b['t' + R], s = b['s' + R], f = b['ft' + R], sg = R === 'R' ? -1 : 1; Q.setFromEuler(H.rotation); v1.copy(t.position).applyQuaternion(Q).add(H.position); v2.set(C[i], C[i + 1] + .085, C[i + 2] - .01 + Math.sin(C[i + 3]) * -.05); if (C[i + 3] > 0) v2.y += Math.sin(Math.min(C[i + 3], 1.4)) * .1; v3.subVectors(v2, v1); const [A, Bn] = this.legLen; let d = v3.length(); const D = clamp(d, .12, (A + Bn) * .998); v3.multiplyScalar(1 / (d || 1)); const ca = clamp((A * A + D * D - Bn * Bn) / (2 * A * D), -1, 1), a = Math.acos(ca), kn = Math.PI - Math.acos(clamp((A * A + Bn * Bn - D * D) / (2 * A * Bn), -1, 1));
    v4.set(sg * .12 + Math.sin(C[4]) * .5, 0, 1).normalize(); if (C[3] > .8 || C[3] < -.8) v4.applyQuaternion(Q); const y = v3.clone().negate(), x = V().crossVectors(y, v4); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const z = V().crossVectors(x, y); M4.makeBasis(x, y, z); Q2.setFromRotationMatrix(M4); const qa = new THREE.Quaternion().setFromAxisAngle(XA, -a); Q2.multiply(qa); t.quaternion.copy(Q.clone().invert().multiply(Q2)); s.quaternion.setFromAxisAngle(XA, kn); const sw = Q2.multiply(s.quaternion); EU.set(C[i + 3], sg * .12 + C[4] * .4, 0, 'YXZ'); f.quaternion.copy(sw.invert().multiply(new THREE.Quaternion().setFromEuler(EU)));
  }
  clothTick(dt) { for (const c of this.cloth) c.step(dt); }
  bone(n, off) { const p = off ? off.clone() : V(); return this.b[n].localToWorld(p); }
  get chest() { return this.bone('chest', V(0, .08, 0)); }
  get mid() { return V(this.pos.x, this.pos.y + 1.05 * this.o.H, this.pos.z); }
  fwd(d = 1) { return V(Math.sin(this.yaw) * d, 0, Math.cos(this.yaw) * d); }
}
const XA = V(1, 0, 0);
