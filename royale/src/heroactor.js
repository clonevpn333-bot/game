// The sculpted hero on the shared skeleton: same walk, springs and poses, with a sculpted face.
import * as THREE from 'three'; import { Actor, B, POSE, pz } from './rig.js'; import { LOOK } from './looks.js'; import { make } from './gen.js'; import { loadHero, heroMat } from './hero.js'; import { clamp } from './core.js'; import { PAL } from './castlist.js';
const FILES = {}; export const heroFile = (name, lod = 0, p) => { if (p !== undefined) make('c:' + name, p); return FILES[name + lod] ||= loadHero(name, lod, p); };
LOOK.hero = { hs: 1.10 };
// anyone in the cast, in full, game or far detail (0, 1, 2)
export async function person(name, lod = 0, o = {}) { const d = await heroFile(name, lod, 2), m = d.meta || {}; return new Hero({ id: name, look: 'hero', name, stand: 'hero', sh: m.sh ?? 1.044, hi: m.hi ?? 1.083, H: m.H || 1, eye: m.eye, pal: PAL[name], data: d, ...o }); }
POSE.hero = pz({ hp: [.022, -.014, 0], hr: [0, .16, .045], sp: [0, -.03, -.03], ch: [-.05, -.08, -.035], hd: [.02, -.07, .035], R: [.10, .30, .27, -.62], L: [.02, .12, .20, -.34], gR: .95, gL: .55, fR: [-.165, 0, .02, 0], fL: [.15, 0, .12, 0] });
export class Hero extends Actor {
  static async make(o = {}) { const d = await heroFile('hero', 0, 2); return new Hero({ id: 'hero', look: 'hero', name: 'Hero', stand: 'hero', sh: 1.044, hi: 1.083, data: d, ...o }); }
  buildPoly(o, L, bones) {
    const { g, tex, tris } = o.data, b = this.b; for (const [R, s] of [['R', -1], ['L', 1]]) b['ey' + R].position.set(...(o.eye ? [s * o.eye[0] * 1.10, o.eye[1] * 1.10 - .015, o.eye[2] * 1.10 + .012 - .0] : [s * .0385, .1115, .0736]));
    this.mat = heroMat(tex, o.pal); const m = this.mesh = new THREE.SkinnedMesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.in.add(b.hips, m); this.in.updateMatrixWorld(true); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld); this.g.scale.setScalar(o.H); this.cloth = []; this.tris = tris;
  }
  apply(C, dt) {
    super.apply(C, dt); const F = this.fc, b = this.b, D = this.mesh.morphTargetDictionary, I = this.mesh.morphTargetInfluences; if (!F || !D) return; const q = F.c, blink = F.b > 0 ? Math.sin((1 - F.b / .15) * Math.PI) * 1.1 : 0;
    I[D.blink] = this.dead || this.shut ? 1 : clamp(Math.max(this.stare ? 0 : blink, q[2])); I[D.smile] = clamp(q[4]) * .9; I[D.frown] = clamp(-q[4]); I[D.open] = clamp(q[5] + (this._jaw || 0) * 5); I[D.narrow] = clamp(-q[3] * 1.2 + (this.squint || 0)) * (1 - I[D.blink]);
    for (const R of ['R', 'L']) { const e = b['ey' + R]; e.scale.y = 1; e.rotation.set(-F.gy * .16, F.gx * .30, 0); }
  }
}
