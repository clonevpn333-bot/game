// The sculpted hero on the shared skeleton: same walk, springs and poses, with a sculpted face.
import * as THREE from 'three'; import { Actor, B, POSE, pz } from './rig.js'; import { LOOK } from './looks.js'; import { loadHero, heroMat } from './hero.js'; import { clamp } from './core.js';
const FILES = {}; export const heroFile = url => FILES[url] ||= loadHero(url);
LOOK.hero = { hs: 1.06 };
POSE.hero = pz({ hp: [.022, -.014, 0], hr: [0, .16, .045], sp: [0, -.03, -.03], ch: [-.05, -.08, -.035], hd: [.02, -.07, .035], R: [.10, .30, .27, -.62], L: [.02, .12, .20, -.34], gR: .95, gL: .55, fR: [-.165, 0, .02, 0], fL: [.15, 0, .12, 0] });
export class Hero extends Actor {
  static async make(o = {}) { const d = await heroFile(o.url || 'assets/hero.bin'); return new Hero({ id: 'hero', look: 'hero', name: 'Hero', stand: 'hero', sh: 1.1236, hi: 1.083, data: d, ...o }); }
  buildPoly(o, L, bones) {
    const { g, tex, tris } = o.data, b = this.b; for (const [R, s] of [['R', -1], ['L', 1]]) b['ey' + R].position.set(s * .0360, .1069, .0745);
    this.mat = heroMat(tex); const m = this.mesh = new THREE.SkinnedMesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.in.add(b.hips, m); this.in.updateMatrixWorld(true); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld); this.g.scale.setScalar(o.H); this.cloth = []; this.tris = tris;
  }
  apply(C, dt) {
    super.apply(C, dt); const F = this.fc, b = this.b, D = this.mesh.morphTargetDictionary, I = this.mesh.morphTargetInfluences; if (!F) return; const q = F.c, blink = F.b > 0 ? Math.sin((1 - F.b / .15) * Math.PI) * 1.1 : 0;
    I[D.blink] = this.dead || this.shut ? 1 : clamp(Math.max(this.stare ? 0 : blink, q[2])); I[D.smile] = clamp(q[4]) * .9; I[D.frown] = clamp(-q[4]); I[D.open] = clamp(q[5] + (this._jaw || 0) * 5); I[D.narrow] = clamp(-q[3] * 1.2 + (this.squint || 0)) * (1 - I[D.blink]);
    for (const R of ['R', 'L']) { const e = b['ey' + R]; e.scale.y = 1; e.rotation.set(-F.gy * .16, F.gx * .30, 0); }
  }
}
