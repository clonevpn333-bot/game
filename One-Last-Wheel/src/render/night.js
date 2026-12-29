// The sky over the roofs, and the rest of the city standing about in the dark. Two pictures drawn by arithmetic: nothing to download.
import * as THREE from 'three'; import { Geo } from '../geo.js'; import { surface } from './shade.js'; import { rng, lerp } from '../math.js';
const VARY = 'varying vec3 vW, vN, vC, vL; varying vec2 vUv; varying vec4 vA; uniform vec4 uNight; ';
export const NIGHT = { uNight: { value: new THREE.Vector4(0, 0, 0, 0) } }; // x: how bright the far lightning is, yz: where it stands
const AIR = `vec3 glowAt(vec3 d){ float h = max(d.y, 0.); return mix(vec3(.105,.075,.058), vec3(.016,.022,.038), smoothstep(0., .34, h)); }`;
const toMesh = (g, mat) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.p), 3)); b.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.u), 2)); b.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(g.c), 3)); b.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(g.a), 4)); b.setIndex(g.i); const m = new THREE.Mesh(b, mat); m.frustumCulled = false; m.userData.shadow = false; m.matrixAutoUpdate = false; return m; };
export function night(moon) {
  const G = new THREE.Group(), M = moon.map(v => v.toFixed(4)).join();
  { const g = new Geo(); g.ball([0, -200, 900], 3600, { nu: 40, nv: 20, c: [1, 1, 1] }); const m = surface({ name: 'nsky', raw: 0, side: THREE.DoubleSide, u: NIGHT, pars: '', frag: VARY + AIR + `
void main(){ vec3 d = normalize(vW-uCam), M = normalize(vec3(${M})); vec3 c = glowAt(d); float h = max(d.y, .02);
  vec2 p = d.xz/(h+.16); float t = uTime*.012; float n = vn(vec3(p*1.1+t, 1.))*.52+vn(vec3(p*2.6+t*1.6, 4.))*.27+vn(vec3(p*6.1+t*2.2, 9.))*.14+vn(vec3(p*14.+t*3., 2.))*.07;
  float cl = smoothstep(.40, .74, n), md = dot(d, M); float veil = pow(max(md, 0.), 26.)*.16+pow(max(md, 0.), 300.)*.55;
  // the clouds are lit from underneath by a town that never quite goes out
  c = mix(c, mix(vec3(.060,.047,.044), vec3(.020,.024,.034), smoothstep(.0, .5, h)), cl*.85); c += vec3(.62,.72,.86)*veil*mix(1., .32+.9*smoothstep(.8,.45,n), cl);
  float disc = smoothstep(.99934, .99950, md); vec3 mk = vec3(1.,.95,.84)*(2.6-1.2*vn(d*62.)-.5*vn(d*150.)); c = mix(c, mk, disc*(1.-.82*cl));
  // stars only where the cloud is open
  { vec3 q = floor(d*330.); float s = fract(sin(dot(q, vec3(12.99,78.23,37.72)))*43758.5); c += vec3(.8,.9,1.)*step(.9984, s)*(1.-cl)*smoothstep(.12,.5,d.y)*.55*(1.-disc); }
  // lightning a long way off: it lights the cloud from inside
  float a = atan(d.x, d.z)-uNight.y; c += vec3(.50,.58,.85)*uNight.x*exp(-a*a*1.6)*(.18+1.25*cl*vn(vec3(p*3., 7.)))*smoothstep(.75,.0,d.y);
  gl_FragColor = vec4(c, 1.); }` }); m.depthWrite = false; const o = toMesh(g, m); o.renderOrder = -20; G.add(o); }
  // blocks round about. Whoever lived here has gone; a window here and there has not been told
  { const g = new Geo(), r = rng(4711), box = (x, z, w, d, y1, lit, sd) => { const y0 = -430, c = [lit, sd, .5 + .5 * r()], S = [[[x - w, z - d], [x + w, z - d]], [[x + w, z - d], [x + w, z + d]], [[x + w, z + d], [x - w, z + d]], [[x - w, z + d], [x - w, z - d]]]; for (const [a, b] of S) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); g.grid(1, 1, (u, v) => ({ p: [lerp(a[0], b[0], u), lerp(y0, y1, v), lerp(a[1], b[1], u)], n: [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], uv: [u * l, lerp(y0, y1, v)], c, a: [0, y1, 1, 0] })); } g.grid(1, 1, (u, v) => ({ p: [x + (u * 2 - 1) * w, y1, z + (v * 2 - 1) * d], n: [0, 1, 0], uv: [0, 0], c, a: [1, y1, 1, 0] })); return y1; };
    const free = (x, z, w, d) => { if (z - d > 780) return Math.abs(x) - w > 60 + (z - 780) * .10; return z + d < -190 || Math.abs(x) - w > 200; };
    for (let i = 0; i < 420; i++) { const far = r() < .6, w = r.r(70, 170), d = r.r(70, 170), x = r.r(-1, 1) * (far ? 2300 : 900), z = far ? r.r(-1100, 3000) : r.r(-500, 1500); if (!free(x, z, w, d)) continue; const D = Math.hypot(x, z - 350), tall = r() < .16; const y1 = Math.abs(x) < 520 && z > -60 && z < 900 ? r.r(-210, 60) : (tall ? r.r(200, 620) : r.r(-190, 190)) * Math.min(1, D / 900 + .3); box(x, z, w, d, y1, D < 700 ? .02 : .10 + .12 * r(), r()); if (r() < .5) box(x + r.r(-.4, .4) * w, z + r.r(-.4, .4) * d, w * .18, d * .18, y1 + r.r(18, 60), 0, r()); if (r() < .35) box(x + r.r(-.6, .6) * w, z, 1.4, 1.4, y1 + r.r(60, 150), 0, r()); }
    const m = surface({ name: 'nbuild', u: NIGHT, side: THREE.DoubleSide, frag: VARY + AIR + `
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*45758.5); }
void main(){ vec3 V = vW-uCam; float l = length(V); vec3 d = V/l, M = normalize(vec3(${M})); vec3 N = normalize(vN); vec3 base = mix(vec3(.050,.043,.040), vec3(.036,.038,.046), vC.g); vec3 c = base*(.10+.55*max(0., dot(N, M)))*vec3(.62,.78,1.05);
  c += base*vec3(1.,.55,.26)*.9*smoothstep(-120., -420., vW.y); if (vA.x > .5) c = base*vec3(.42,.54,.78)*(.6+.5*vn(vW*.06));
  if (vA.x < .5) { vec2 q = vec2(vUv.x/17., (vUv.y+430.)/38.), i = floor(q), f = fract(q); float in_ = step(.24, f.x)*step(f.x, .76)*step(.24, f.y)*step(f.y, .80)*step(vUv.y, vA.y-16.); float r = h1(i+floor(vC.g*97.)), lit = step(1.-vC.r*.55, r); vec3 w = mix(vec3(1.0,.56,.22), vec3(.55,.74,1.), step(.78, fract(r*57.)))*(.25+.75*fract(r*91.)); float aa = clamp(1.4-l/2600., .25, 1.); w *= step(.06, abs(f.x-.5))*.8+.2; c = mix(c, mix(vec3(.004,.006,.010), w*.26, lit), in_*aa); }
  c += vec3(.30,.36,.55)*uNight.x*.10*max(0., N.y*.5+.5); vec3 fogc = glowAt(vec3(d.x, max(d.y, 0.)+.02, d.z))*.92; fogc = mix(fogc, vec3(.10,.066,.040), smoothstep(-150., -420., vW.y)*.6); c = mix(c, fogc, 1.-exp(-l*.00062)); gl_FragColor = vec4(c, 1.); }` }); G.add(toMesh(g, m)); }
  // the streets, a very long way down
  { const g = new Geo(); g.grid(1, 1, (u, v) => ({ p: [lerp(-2600, 2600, u), -428, lerp(-1400, 3300, v)], n: [0, 1, 0], uv: [0, 0], c: [1, 1, 1], a: [0, 0, 1, 0] })); const m = surface({ name: 'nstreet', u: NIGHT, side: THREE.DoubleSide, frag: VARY + `
void main(){ float l = length(vW-uCam); vec2 q = vec2(vW.x/150., vW.z/210.), f = fract(q)-.5; float k = exp(-dot(f*vec2(150.,210.), f*vec2(150.,210.))/2600.); float r = fract(sin(dot(floor(q), vec2(12.9,78.2)))*43758.5); vec3 c = vec3(.020,.021,.026)*(.6+.8*vn(vW*.05))+vec3(1.,.54,.20)*.42*k*step(.42, r); gl_FragColor = vec4(mix(c, vec3(.085,.056,.036), 1.-exp(-l*.0011)), 1.); }` }); G.add(toMesh(g, m)); }
  return G;
}
