// What he is after right now, where it is, and a thread of scent that drifts along the way there.
import * as THREE from 'three'; import { V, sat, lerp, damp, smooth } from './math.js'; import { snd } from './audio/audio.js'; import { ui } from './ui.js'; import { set } from './save.js';
const v3 = new THREE.Vector3(), R = Math.random;
export class Goals {
  constructor(G) { this.G = G; this.i = -1; this.stuck = 0; this.best = 1e9; this.k = 0; this.near = 0; this.em = 0; }
  // which goal is open: the first whose end has not come yet
  now() { const G = this.G, l = G.L.goals || [], c = G.L.cps.indexOf(G.cp); for (let i = 0; i < l.length; i++) { const g = l[i]; if (g.foot ? G.rider.id !== 'foot' : g.till === undefined ? false : c >= G.L.cps.findIndex(q => q.name === g.till)) continue; return i; } return -1; }
  target(g) { const G = this.G; if (typeof g.at === 'function') return g.at(G); if (g.via) { const c = G.L.cps.indexOf(G.cp); for (const [n, p] of g.via) if (c < G.L.cps.findIndex(q => q.name === n)) return p; } return g.at; }
  update(dt) { if (this.L !== this.G.L) { this.L = this.G.L; this.i = -1; }
    const G = this.G, live = G.state === 'play' && !G.scene && !G.falling && !G.freeze, i = G.state === 'play' ? this.now() : -1, g = G.L.goals?.[i]; if (G.state !== 'play') { if (G.state !== 'pause') { this.tell(null); this.i = -1; } else this.tell(G.L.goals?.[this.now()]?.t); ui.mark(null); return; }
    // said once, then he is on his own. It is there again while the game is paused
    if (i > this.i && live) { this.i = i; this.said = 0; this.best = 1e9; this.stuck = 0; } if (live) this.said += dt; this.tell(live && this.said < 6.5 && i === this.i ? g?.t : null);
    if (!g || !live) { ui.mark(null); return; } const p = G.rider.pos, a = this.target(g); if (!a) { ui.mark(null); return; }
    const d = V.len(V.sub(a, p)); if (d < this.best - .8 || G.cp !== this.cp) { this.best = d; this.stuck = 0; this.cp = G.cp; } else this.stuck += dt; const lost = smooth(9, 18, this.stuck), sos = smooth(80, 84, this.stuck);
    if (set.trail || sos > 0) this.point(a, d, lost, dt, g, set.trail ? 1 : sos); else ui.mark(null); this.scent(dt, p, lost);
  }
  tell(t) { t ||= null; if (t !== this.on) { this.on = t; ui.goal(t); ui.goalOn(true); } }
  point(a, d, lost, dt, g, k0) { const E = this.G.E, c = E.cam, w = innerWidth, h = innerHeight; v3.set(a[0], a[1] + (g.up ?? 1.6), a[2]).applyMatrix4(c.matrixWorldInverse); const back = v3.z > -.1; let x, y; if (back) { x = v3.x < 0 ? -1e4 : 1e4; y = h * .5; } else { v3.applyMatrix4(c.projectionMatrix); x = (v3.x * .5 + .5) * w; y = (-v3.y * .5 + .5) * h; } const mx = w * .06, my = h * .13, cx = Math.min(w - mx, Math.max(mx, x)), cy = Math.min(h * .80, Math.max(my, y)), off = cx !== x || cy !== y; const k = lerp(off ? .85 : .62, 1, lost) * smooth(3.5, 9, d); ui.mark(k * k0, cx, cy, off ? Math.atan2(y - cy, x - cx) : null); }
  // golden breath flowing along the route, a little ahead of him
  scent(dt, p, lost) { const W = this.G.L.way; if (!W?.length || !set.trail) return; let b = 1e9, bi = 0; for (let i = 0; i < W.length; i++) { const q = W[i].p, e = (q[0] - p[0]) ** 2 + 2.5 * (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (e < b) { b = e; bi = i; } } { const n = W[bi + 1]?.p, q = W[bi].p; if (n && V.dot(V.sub(p, q), V.sub(n, q)) > 0) bi++; }
    this.em += dt * lerp(5.5, 15, lost); while (this.em > 1) { this.em--; let s = 2.2 + R() * lerp(11, 17, lost), i = bi, q = p; while (i < W.length) { const n = W[i].p, l = V.len(V.sub(n, q)); if (l > s) { const t = V.mul(V.sub(n, q), 1 / l), a = V.mad(q, t, s), up = .55 + .35 * Math.sin(this.G.E.time * 1.7 + s * .6); this.G.fx.add([a[0] + (R() - .5) * .5, a[1] + up + (R() - .5) * .25, a[2] + (R() - .5) * .5], [t[0] * 3 + (R() - .5) * .4, t[1] * 3 + .25, t[2] * 3 + (R() - .5) * .4], { kind: 2, size: .020 + R() * .022, life: .9 + R() * .6, g: -.15, drag: .5, c: [1, .66, .20] }); break; } s -= l; q = n; i++; } } }
}
