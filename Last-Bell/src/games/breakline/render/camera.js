import * as THREE from 'three'; import { clamp, damp, lerp, sat, wrapAng } from '../../../core/math.js'; import { settings } from '../../../core/save.js';
// dist, height, look-ahead, look height, fov
export const CAMS = [{ n: 'Chase', d: 5.9, h: 2.0, a: 9, lh: .95, f: 62 }, { n: 'Close', d: 4.5, h: 1.55, a: 9, lh: .95, f: 66 }, { n: 'Far', d: 8.2, h: 3.1, a: 10, lh: .8, f: 58 }, { n: 'Hood', hood: 1, f: 70 }];
export class ChaseCam {
  constructor() { this.cam = new THREE.PerspectiveCamera(62, 16 / 9, .12, 4500); this.h = null; this.y = 0; this.fov = 62; this.sh = 0; this.t = 0; this.side = 0; this.focus = new THREE.Vector3(); this.kick = 0; this.lag = 0; }
  bump(v) { if (settings.shake) this.sh = Math.min(1, this.sh + v); }
  // o: interpolated pose, c: Vehicle
  update(o, c, dt, { mode = settings.cam, back = false, wide = 0, net } = {}) {
    const M = CAMS[mode] || CAMS[0], cam = this.cam, sp = Math.hypot(c.vx, c.vz), still = !settings.motion; this.t += dt; const vh = sp > 6 ? Math.atan2(c.vx, c.vz) : o.h, sl = wrapAng(vh - o.h); let th = o.h + clamp(sl, -.9, .9) * (c.drift ? .62 : .45); if (c.u < -1) th = o.h; if (this.h == null) { this.h = th; this.y = o.y; } this.h += wrapAng(th - this.h) * (1 - Math.exp(-(still ? 11 : 7.2) * dt)); this.y = damp(this.y, o.y, c.air > .05 ? 9 : 16, dt); this.lag = damp(this.lag, still ? 0 : clamp(c.ax * .028, -.35, .42) + (c.boostT > 0 ? .38 : 0), 3.6, dt);
    const boost = c.boostT > 0 ? 1 : 0, f = M.f + (still ? 3 : 13 * sat((sp - 12) / 50) ** 1.3 + boost * 5) + wide; this.fov = damp(this.fov, f, 4, dt); cam.fov = this.fov; this.focus.set(o.x, o.y + .6, o.z);
    if (M.hood) { const sh = Math.sin(o.h), ch = Math.cos(o.h), b = back ? -1 : 1; cam.position.set(o.x + sh * .55 * b, o.y + 1.12, o.z + ch * .55 * b); cam.lookAt(o.x + sh * 20 * b, o.y + 1.0 - Math.sin(o.pitch * .6) * 20 * b, o.z + ch * 20 * b); cam.rotateZ(-o.roll * .4); }
    else { const h = back ? o.h + Math.PI : this.h, s = Math.sin(h), k = Math.cos(h), D = M.d + this.lag + wide * .05, look = back ? 0 : c.steer * clamp(sp / 40, 0, 1) * 1.6; let x = o.x - s * D, z = o.z - k * D, y = this.y + M.h; if (net) { const p = net.paths[c.pid], q = this.q || (this.q = {}); p.project(x, z, c.s - D * .8, q, 12); const i = p.idx(q.s), hw = (q.lat < 0 ? p.HL[i] : p.HR[i]) + .9, ex = Math.abs(q.lat) - hw; if (ex > 0 && ex < 6) { x += p.TZ[i] * Math.sign(q.lat) * ex; z -= p.TX[i] * Math.sign(q.lat) * ex; } y = Math.max(y, p.Y[i] - q.lat * p.B[i] + 1.15); } cam.position.set(x, y, z); this.side = damp(this.side, look, 5, dt); const gu = Math.atan(c.gradU || 0) * .55; cam.lookAt(o.x + s * M.a - k * this.side, this.y + M.lh + Math.sin(gu) * M.a, o.z + k * M.a + s * this.side); if (!still) cam.rotateZ(clamp(-(c.ay || 0) * .0011, -.03, .03)); }
    this.sh = Math.max(0, this.sh - dt * 2.6); if (this.sh > .01 && settings.shake) { const a = this.sh * this.sh * .05, t = this.t * 38; cam.rotateX(Math.sin(t) * a * .6); cam.rotateY(Math.sin(t * 1.3 + 2) * a * .5); cam.position.y += Math.sin(t * 1.7) * a * .8; }
    return this;
  }
}
