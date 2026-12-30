import { THREE, G } from './core.js'; import { unpack, Geo, P } from './geo.js'; import { uber } from './mat.js'; import { LOC, M0 } from './city.js'; import { SECT, solids, drawSection, farSection, initTown } from './town.js';
/* The city beyond Mercer. Collision for all of it exists from the start; what you see is built on another thread as you get near and thrown away behind you. */
export class Town {
  constructor(scene) {
    this.scene = scene; initTown(); solids(); this.S = SECT.map((s, i) => ({ i, r: s.r, st: 0, far: null, g: null, d: null })); this.q = []; this.busy = 0; this.t = 0; this.left = SECT.length;
    try { const u = URL.createObjectURL(new Blob([TOWN_WORKER], { type: 'text/javascript' })); this.w = new Worker(u); this.w.onmessage = e => { this.busy--; this.take(e.data); }; this.w.onerror = e => { console.warn('city thread failed, building here', e.message); this.w = null; this.busy = 0; for (const s of this.S) { if (!s.far) this.q.push([s.i, 1]); if (s.st === 1) s.st = 0; } }; } catch { this.w = null; }
    for (const s of this.S) this.q.push([s.i, 1]); /* Mercer seen from far away */ const f = new Geo(); for (const [x0, x1, z0, z1, h, c] of M0.core) f.bx(x0, 0, z0, x1, h, z1, c, { p: P.facade, r: .8, f: 'tnsew' }); this.coreFar = this.mesh(f.build(), 0); this.coreFar.visible = false; this.box = LOC.chunks.map(m => m.geometry.boundingBox);
  }
  mesh(g, sh) { const m = new THREE.Mesh(g, uber); m.castShadow = m.receiveShadow = !!sh; m.layers.enableAll(); m.matrixAutoUpdate = false; this.scene.add(m); return m; }
  kill(m) { if (m) { m.removeFromParent(); m.geometry.dispose(); } return null; }
  take(o) { const s = this.S[o.i]; if (o.far) { this.left--; if (o.g) { s.far = this.mesh(unpack(o.g), 0); s.far.visible = s.st !== 2; } return; } if (s.st !== 1) return; s.g = o.g ? this.mesh(unpack(o.g), 1) : null; s.d = o.d ? this.mesh(unpack(o.d), 1) : null; s.st = 2; if (s.far) s.far.visible = false; }
  drop(s) { s.g = this.kill(s.g); s.d = this.kill(s.d); s.st = 0; if (s.far) s.far.visible = true; }
  /* P: where the cameras are */
  step(P, force) {
    if (!force && (this.t = (this.t + 1) % (this.film ? 3 : 12))) return; if (this.film) P = [...this.film, ...P]; const R = this.film ? (G.cfg.low ? 40 : 75) : G.cfg.low ? 58 : 92, D = (r, p) => Math.hypot(Math.max(r[0] - p.x, 0, p.x - r[2]), Math.max(r[1] - p.z, 0, p.z - r[3])); let near = null, nd = 1e9;
    for (const s of this.S) { let d = 1e9; for (const p of P) d = Math.min(d, D(s.r, p)); s.dist = d; s.k = this.film ? D(s.r, this.film[0]) : d; if (s.st === 2 && d > R + 45) this.drop(s); else if (s.st === 0 && d < R && s.k < nd) { nd = s.k; near = s; } if (s.d) s.d.visible = this.film ? !G.cfg.low && s.k < 150 : d < (G.cfg.low ? 26 : 48); }
    if (near && this.busy < 2) { near.st = 1; this.ask(near.i, 0); } else if (this.q.length && this.busy < 2) this.ask(...this.q.shift());
    const cd = Math.min(...P.map(p => D([-90, -58, 81, 58], p))); for (let i = 0; i < LOC.chunks.length; i++) { const m = LOC.chunks[i], b = this.box[i]; let d = 1e9; for (const p of P) d = Math.min(d, D([b.min.x, b.min.z, b.max.x, b.max.z], p)); m.visible = m.userData.small ? d < (G.cfg.low ? 24 : 40) : cd < 110; } this.coreFar.visible = cd >= 110;
  }
  ask(i, far) { this.busy++; if (this.w) this.w.postMessage({ i, far }); else { const o = far ? farSection(i) : drawSection(i); this.busy--; this.take({ i, far, ...o }); } }
  /* for tests and the title screen: is everything around here in place */
  ready(P) { return !this.q.length && !this.busy && this.S.every(s => !(s.dist < (G.cfg.low ? 58 : 92)) || s.st === 2); }
}
