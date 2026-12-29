// Dressing that is not baked: the nest at the start of the story, and the places in the car where you could look out of the world.
import * as THREE from 'three'; import { Geo } from './geo.js'; import { toBuf } from './render/engine.js'; import { V, Curve, lerp, noise } from './math.js'; import { dressNest } from './nest.js';
const P = (r, m = 0, w = 0, g = 0) => [w, g, r, m], R = Math.random;
const put = (E, pg, keep, near = 60) => { for (const n in pg) if (pg[n].count) { const m = new THREE.Mesh(toBuf(pg[n]), E.mats[n] || E.mats.plain); m.geometry.computeBoundingSphere(); m.userData.r = near; m.userData.shadow = false; E.scene.add(m); keep.push(m); } };
export class Nook {
  constructor(G) { this.G = G; this.keep = []; const E = G.E, L = G.L; if (L.name === 'sewer') { dressNest(E, this.keep); this.motes = 1; } else this.car(E); (G.mine ||= []).push(...this.keep); }
  car(E) { const pg = {}, g = n => pg[n] ||= new Geo();
    // cabin roof: pressed cloth, a stitched seam every so often, bowed like a real one
    for (const f of [0, 1]) g('plain').grid(40, 40, (u, v) => { const x = lerp(-46, 46, u), z = lerp(70, 169, v), s = Math.abs(((x + 60) % 11.5) - 5.75); return { p: [x, 60 - 9 * (x / 46) ** 4 - 5 * v ** 6 + .5 * Math.min(1, s * 2), z], c: V.mul([.115, .105, .092], (s < .25 ? .5 : 1) * (.85 + .25 * noise(x * .22, z * .22))), a: P(.95) }; }, { flip: !!f });
    // under the hood: a padded mat held by clips, and the pressed frame round it
    const hood = (x, z) => 56 - 7 * ((x + 4) / 44) ** 2 - 6 * ((z - 172) / 110) ** 2;
    for (const f of [0, 1]) g('plain').grid(46, 60, (u, v) => { const x = lerp(-46, 44, u), z = lerp(172, 284, v), q = Math.sin(x * .55) * Math.sin(z * .55); return { p: [x, hood(x, z) + .7 * q, z], c: V.mul([.060, .056, .052], .7 + .5 * noise(x * .15, z * .15) + .25 * q), a: P(.94) }; }, { flip: !!f });
    for (const x of [-28, -8, 12, 32]) g('plain').tube(new Curve([174, 196, 218, 240, 262, 282].map(z => [x, hood(x, z) - .5, z]), 60), 1.5, 8, { n: 50, c: [.10, .095, .09], a: P(.5, .6) });
    for (const x of [-18, 2, 22]) for (const z of [190, 212, 234, 256]) g('plain').lathe([[0, 0], [.9, .05], [1.0, .3], [0, .5]], 14, { at: p => [x + p[0], hood(x, z) - 1.0 - p[1], z + p[2]], c: [.02, .02, .022], a: P(.4) });
    // the two front seats from the back of the dashboard, and daylight in the rear window behind them
    for (const x of [-15, 15]) { g('plain').box(22, 30, 7, p => [x + p[0] * (1 - .10 * Math.max(0, p[1] / 15)), 34 + p[1], 90 + p[2] - .10 * p[1]], { r: 2.6, n: 14, c: [.058, .046, .036], a: P(.85) }); g('plain').box(11, 7, 4, p => [x + p[0], 53.5 + p[1], 87 + p[2]], { r: 1.8, n: 8, c: [.054, .042, .033], a: P(.85) }); for (const e of [-2.6, 2.6]) g('steel').tube(new Curve([[x + e, 48, 87.6], [x + e, 51, 87.2]], 4), .35, 8, { n: 3, c: [.5, .49, .47], a: P(.25, .95) }); }
    for (const f of [0, 1]) g('plain').grid(30, 14, (u, v) => { const x = lerp(-46, 46, u), y = lerp(18, 62, v), w = Math.abs(x) < 33 && y > 36 && y < 54; return { p: [x, y, 71 - (w ? .4 : 0)], c: w ? [.55, .44, .31] : [.05, .044, .038], a: P(.9) }; }, { flip: !!f });
    // inner wings either side of the engine, with a rolled lip that holds the hood
    for (const e of [-1, 1]) { const X = e < 0 ? -45 : 43; for (const f of [0, 1]) g('plain').grid(50, 12, (u, v) => { const z = lerp(171, 284, u), y = lerp(36, 53, v); return { p: [X - e * (1.2 * Math.sin(v * 9) + 1.6 * v * v), y, z], c: V.mul([.10, .035, .028], .7 + .5 * noise(z * .1, y * .3)), a: P(.45, .3) }; }, { flip: !!f }); }
    for (const f of [0, 1]) g('plain').grid(40, 12, (u, v) => { const x = lerp(-74, 60, u), y = lerp(30, 58, v); return { p: [x, y, 171 + .8 * Math.sin(x * .4) + (Math.abs(y - 44) < 2 ? 1.2 : 0)], c: V.mul([.075, .068, .062], .7 + .5 * noise(x * .1, y * .2)), a: P(.7, .2) }; }, { flip: !!f });
    // the wire mat the seat springs carry
    for (let i = 0; i < 4; i++) g('steel').tube(new Curve([[2.5 + i * 7, 10.8, 97], [2.5 + i * 7, 10.55, 105], [2.5 + i * 7, 10.55, 119], [2.5 + i * 7, 10.8, 127]], 20), .16, 6, { n: 24, c: [.34, .33, .32], a: P(.35, .9) });
    for (let j = 0; j < 4; j++) g('steel').tube(new Curve([[-2, 11.0, 101 + j * 7.4], [2.5, 10.8, 101 + j * 7.4], [9.5, 10.6, 101 + j * 7.4], [16.5, 10.6, 101 + j * 7.4], [23.5, 10.8, 101 + j * 7.4], [25.6, 11.0, 101 + j * 7.4]], 30), .13, 6, { n: 30, c: [.34, .33, .32], a: P(.35, .9) });
    put(E, pg, this.keep, 160); }
  update() { const c = this.G.E.cam.position; for (const m of this.keep) { const b = m.geometry.boundingSphere; m.visible = b.center.distanceTo(c) < b.radius + m.userData.r; } if (this.motes && c.x < -14 && c.z < 30 && R() < .5) this.G.fx.add([-25.6 + R() * 3.4, .6 + R() * 3.6, 21.6 - R() * 2.6], [(R() - .5) * .10, (R() - .6) * .05, (R() - .5) * .10], { kind: 0, size: .012 + R() * .014, grow: 0, life: 4 + R() * 3, g: 0, a: .5, c: [.42, .60, .9] }); }
}
