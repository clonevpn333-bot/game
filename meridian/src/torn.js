// A piece of a place, torn out of the ground with whatever was standing on it. Made at its real size: a plate of paving or lawn, the layers under it broken off sheer,
// then clay and rock hanging in lumps where it let go, with pipes and roots out of the side.
import { THREE, V, lerp, clamp, TAU } from './core.js'; import { Solid } from './solid.js'; import { M } from './mats.js'; import * as P from './props.js'; import * as K from './kit.js'; import * as Y from './veyr.js'; import { tree, shrub } from './flora.js';
const hot = new Map();
// the same material, lit from underneath by whatever is burning down there
const under = (m0, key, u) => { const id = m0.uuid + key; if (hot.has(id)) return hot.get(id); const m = m0.clone(); m.onBeforeCompile = (s, r) => { m0.onBeforeCompile?.(s, r); s.uniforms.uUp = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUpN;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vUpN=mat3(modelMatrix)*(${'\n#ifdef USE_INSTANCING\n'}mat3(instanceMatrix)*${'\n#endif\n'}objectNormal);`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUpN;uniform vec3 uUp;').replace('#include <lights_physical_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uUp*(pow(clamp(.3-normalize(vUpN).y*.75,0.,1.),2.6));\n#include <lights_physical_fragment>'); }; const k0 = m0.customProgramCacheKey?.bind(m0); m.customProgramCacheKey = () => 'up' + (k0 ? k0() : ''); hot.set(id, m); return m; };
export function plate(S, R, dep, o) {
  const N = 30, out = [], sd = S.r(99); let r = S.r(.8, 1.05); for (let a = 0; a < N; a++) { r = clamp(r + S.r(-.24, .24), .62, 1.26); out.push(r * R * (S.r() < .2 ? S.r(.7, .86) : S.r(.95, 1.05))); } out[N - 1] = (out[N - 2] + out[0]) / 2;
  const lob = Array.from({ length: 5 }, (_, i) => { const a = i * 2.4 + sd, q = i ? S.r(.25, .62) * R : .1 * R; return [Math.sin(a) * q, Math.cos(a) * q, S.r(.55, 1) * (i ? .8 : 1), S.r(.26, .42) * R]; });
  const down = (x, z, e) => { let d = 0; for (const [a, b, h, w] of lob) d = Math.max(d, h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * w * w))); d = d * .8 + .2 * (.5 + .5 * Math.sin(x * 1.3 + sd) * Math.cos(z * 1.7 - sd)); const y = dep * d * (1 - e ** 3) + S.r(-.42, .42); return lerp(y, Math.round(y / .95) * .95, .7); };
  const T = o.lay, at = (a, k, y) => { const t = a / N * TAU; return [Math.sin(t) * out[a] * k, y, Math.cos(t) * out[a] * k]; }; const G = [out.map((_, a) => at(a, 1, 0)), out.map((_, a) => at(a, 1, -.24)), out.map((_, a) => at(a, S.r(.95, .99), -.27)), out.map((_, a) => at(a, S.r(.8, 1), -S.r(.7, 1.6)))];
  for (const f of [.8, .6, .4, .2]) G.push(out.map((_, a) => { const p = at(a, f * S.r(.86, 1.14), 0); p[1] = -1.05 - down(p[0], p[2], f); return p; })); const c = [0, -1.05 - down(0, 0, 0), 0], q4 = (k, a, b, c1, d) => { S.tri(k, a, d, b); S.tri(k, b, d, c1); };
  S.tint(o.top[1], () => { for (let a = 0; a < N; a++) S.tri(o.top[0], [0, 0, 0], G[0][a], G[0][(a + 1) % N]); });
  for (let q = 0; q < G.length - 1; q++) { const L = q === 0 ? T[0] : q < 3 ? T[1] : T[2]; for (let a = 0; a < N; a++) { const b = (a + 1) % N; S.tint(L[1], () => S.shade((q < 3 ? S.r(.7, 1.1) : S.r(.42, 1.12)) * (q > 4 ? .85 : 1), () => q4(L[0], G[q][a], G[q][b], G[q + 1][b], G[q + 1][a]))); } }
  S.tint(T[2][1], () => { for (let a = 0; a < N; a++) { const g = G[G.length - 1]; S.tri(T[2][0], c, g[(a + 1) % N], g[a]); } });
  // what used to run under the street
  for (let i = 0; i < 7; i++) { const a = S.r(TAU), k = Math.floor(a / TAU * N) % N, rr = out[k] * .93, l = S.r(.7, 2.2), root = o.roots, y = -S.r(.35, .95), d = V(Math.sin(k / N * TAU), 0, Math.cos(k / N * TAU)), p = d.clone().multiplyScalar(rr).setY(y), e = p.clone().addScaledVector(d, l * (root ? .35 : .7)).add(V(S.r(-.3, .3), -l * (root ? 1 : .35), S.r(-.3, .3))), m = p.clone().lerp(e, .5).add(V(0, .16 * l, 0)); S.tint(root ? '#4d3a29' : i % 2 ? '#6a4632' : '#4a5054', () => S.tube(root ? 'wood' : 'iron', [p.toArray(), m.toArray(), e.toArray()], root ? t => .075 * (1 - t * .8) : i % 2 ? .035 : .11, 6)); }
  return { R: Math.min(...out), out };
}
// a wall that ends where it broke
const wall = (S, k, c, w, h, win) => S.tint(c, () => { const top = [], n = 9; for (let i = 0; i <= n; i++) top.push([w / 2 - w * i / n, h * (i > n * .55 ? S.r(.3, .55) : S.r(.8, 1))]); for (const [z, a] of [[.17, 0], [-.17, Math.PI]]) S.at(0, 0, z, () => S.wall(k, [[-w / 2, 0], [w / 2, 0], ...(a ? top.map(p => [-p[0], p[1]]).reverse() : top)], win ? [[[-w * .1, .9], [w * .16, .9], [w * .16, 2.3], [-w * .1, 2.3]].map(p => a ? [-p[0], p[1]] : p)].map(q => a ? q.reverse() : q) : [], win ? .17 : 0), a); for (let i = 0; i < n; i++) { const a = top[i], b = top[i + 1]; S.quad(k, [b[0], b[1], .17], [a[0], a[1], .17], [a[0], a[1], -.17], [b[0], b[1], -.17]); } for (const s of [-1, 1]) { const y = s > 0 ? top[0][1] : top[n][1]; S.box(k, s * (w / 2 - .02), 0, 0, .06, y, .34, 0); } });
const rub = (S, n, r, c, k = 'concrete') => { for (let i = 0; i < n; i++) { const a = S.r(TAU), q = S.r(.2, .85) * r, s = S.r(.14, .5); S.at(Math.sin(a) * q, -.04, Math.cos(a) * q, () => S.tint(c, () => S.box(k, 0, 0, 0, s * 1.4, s * .7, s, .02)), S.r(TAU), S.r(-.4, .4), S.r(-.3, .3)); } };
const EARTH = [['concrete', '#8f8a80'], ['dirt', '#7a5c40'], ['rock', '#8d847a']];
export const KIND = {
  veyr: { top: ['cobble', '#9aa0ac'], lay: [['ashlar', '#7c8494'], ['dirt', '#5c5148'], ['rock', '#858b98']], on: [
    S => { S.at(0, 0, -1.4, () => wall(S, 'ashlar', '#7f8798', 6.4, 4.6, 1)); S.at(2.6, 0, .9, () => Y.brazier(S, 3.6), .4, .1); rub(S, 9, 5, '#7f8798', 'ashlar'); },
    S => { S.at(-1.2, 0, 0, () => Y.pinnacle(S, 1.3, 6.5), .3, .05, .07); S.at(2.2, 0, 1.4, () => P.lampOld(S, { h: 3.6, on: 1 }), 0, .16); rub(S, 7, 5, '#7f8798', 'ashlar'); },
    S => { S.at(.6, 0, -.6, () => wall(S, 'castle', '#8a90a0', 5, 2.6, 0), .9); rub(S, 12, 5, '#6f7788', 'ashlar'); }] },
  school: { roots: 1, top: ['turf', '#6f8a4a'], lay: [['turf', '#4f5a34'], ['dirt', '#6e4d33'], ['rock', '#8a7766']], on: [
    S => { S.at(-.6, -.05, .3, () => tree(S, 'plane', 7, 1), 0, .08, -.07, .72); S.at(2.6, 0, 1.6, () => shrub(S, .8, .8, 3)); },
    S => { S.at(1.6, 0, -.6, () => P.lampOld(S, { h: 3.6, on: 1 }), 0, .1, .1); S.at(-1.6, 0, .8, () => P.bench(S), .7); S.at(-2, 0, -2, () => shrub(S, 1, .9, 5)); },
    S => { S.at(0, 0, -.8, () => wall(S, 'ashlar', '#b9a888', 6, 4.2, 1), .3); rub(S, 10, 5, '#a89878', 'ashlar'); }] },
  burnt: { top: ['asphalt', '#4e4844'], lay: [['concrete', '#6a5f58'], ['dirt', '#4a372c'], ['rock', '#6a5c52']], on: [
    S => { S.at(-1, 0, -1.6, () => wall(S, 'brick', '#6e4638', 7, 7.5, 1), .2); S.at(2.4, 0, .4, () => wall(S, 'brick', '#64402f', 4.4, 4.6, 1), 1.7); rub(S, 14, 5, '#5a4238', 'brick'); },
    S => { S.at(0, 0, -1, () => wall(S, 'concrete', '#6c645e', 6.4, 6, 1), .5); S.at(1.8, 0, 1.6, () => P.lamp(S, { h: 6, bent: .8, on: 0 }), .8, .2, -.2); rub(S, 12, 5, '#645a52'); },
    S => { S.at(.4, 0, .4, () => P.signal(S), .5, .22, .2); S.at(-2, 0, -1.4, () => wall(S, 'cracked', '#746a62', 4, 3, 0), .9); rub(S, 15, 5, '#5e544c'); }] },
  street: { top: ['asphalt', '#7c8084'], lay: [['concrete', '#8a8780'], ['dirt', '#6a5442'], ['rock', '#82796f']], on: [
    S => { S.at(1.2, 0, -.8, () => P.lamp(S, { h: 7, bent: .5, on: 1 }), .8, .08, -.06); S.at(-1.6, 0, 1.4, () => P.hydrant(S)); P.stripe(S, -.4, 1.5, .16, 5); },
    S => { S.at(0, 0, -1.2, () => wall(S, 'brick', '#94604a', 6.6, 5.4, 1), .2); S.at(1.8, 0, 1.6, () => P.newsbox(S), 1); rub(S, 12, 5, '#94604a', 'brick'); },
    S => { S.at(-.6, 0, .4, () => P.signal(S), .5, .1, .12); S.at(1.8, 0, 1.2, () => P.barrier(S), .8); rub(S, 8, 5, '#8a8780'); }] },
};
// { sets of [geometry, material] for the big pieces, and one loose stone }
export const pieces = (kind, u) => { const o = KIND[kind], parts = (S, up) => { const L = [], m = S.mesh(M, { cast: false }); m.updateMatrixWorld(true); m.traverse(q => { if (q.isMesh) L.push([q.geometry, up && q.material.isMeshStandardMaterial ? under(q.material, kind, u) : q.material]); }); return L; };
  const big = o.on.map((f, i) => { const S = new Solid(910 + i * 13); plate(S, 5.6, [4.6, 3.4, 4][i], { ...o, roots: o.roots }); f(S); return parts(S, 1); }), st = [0, 1].map(i => { const S = new Solid(950 + i); S.tint(o.lay[2][1], () => K.boulder(S, 1, { k: 'rock', n: 7, sq: i ? .6 : .85 })); return parts(S, 1); }); return { big, st }; };
void EARTH; void THREE;
