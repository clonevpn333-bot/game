// The cat's skin and coat. The skin is one mesh; the coat is thousands of separate locks of hair that grow out of it, lie the way hair lies, and stick together in points when wet.
import * as THREE from 'three'; import { surface } from '../render/shade.js'; import { HERO, LIBV, GATHER } from '../rat/coat.js'; import { rng, clamp } from '../math.js';
const HEAD = LIBV + GATHER.replace('return E; }', 'return E; }\nvec3 lead(vec3 p, vec3 n, out vec3 d){ vec3 c = vec3(0.); d = vec3(0.); float b = 0.; for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 l, s = spotL(i, p, l); s *= shadow(i, p+n*.3+l*.4, n, 2.5); float k = s.r+s.g+s.b; if (k > b) { b = k; c = s; d = l; } } return c; }') + /* glsl */`
#undef PI
#include <common>
#include <skinning_pars_vertex>
varying vec3 vE, vL0, vN, vW, vC, vR, vT, vSD, vSC; varying vec4 vA; varying vec3 vQ; uniform vec3 uTint; uniform float uWet;`;
const VSKIN = HEAD + /* glsl */`
attribute vec4 aux, fur; attribute vec3 tint;
void main(){ vec3 objectNormal = normal, transformed = position, g = fur.xyz*2.-1.;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
  g = (skinMatrix*vec4(g, 0.)).xyz; vec3 n = normalize(mat3(modelMatrix)*objectNormal+1e-6), p = (modelMatrix*vec4(transformed, 1.)).xyz; vT = normalize(mat3(modelMatrix)*g+1e-5); vR = position; vQ = vec3(fur.xyz*2.-1.); vA = vec4(aux.xyz, aux.w); vC = tint*tint*uTint; vA.x = smoothstep(.004, .26, fur.w); vN = n; vW = p; vE = gather(p, n, vL0); vSC = lead(p, n, vSD); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`;
// one lock: a pointed strip that leaves the skin at a slant, bends with its own weight and trails behind when the body moves
const VLOCK = HEAD + /* glsl */`
attribute vec3 iP, iN, iG, iC; attribute vec4 iL; uniform vec3 uDrag; uniform float uPuff;
void main(){ float v = position.y, u = position.x, L = iL.x, W = iL.y, sd = iL.z; vec3 objectNormal = iN, transformed = iP;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
  mat3 M = mat3(modelMatrix); vec3 n = normalize(M*objectNormal), g = normalize(M*(skinMatrix*vec4(iG, 0.)).xyz), p = (modelMatrix*vec4(transformed, 1.)).xyz; float sc = length(modelMatrix[1].xyz); g = normalize(g-n*dot(g, n)+1e-5); vec3 s = normalize(cross(g, n)); float r1 = fract(sd*7.13), r2 = fract(sd*13.7); g = normalize(g+s*(r1-.5)*mix(.55, .9, uWet)); s = normalize(cross(g, n));
  float up = mix(.42, .13, uWet)*(.5+r2)+uPuff*.8; vec3 q = g*v+n*(up*v*(1.35-.6*v)+.05)+s*(r2-.5)*.35*v*v+vec3(0., -1., 0.)*v*v*mix(.12, .30, uWet); q += uDrag*v*v*(.6+.8*r1); p += q*L*sc*mix(1., .92, uWet); vec3 T = normalize(g+n*up*(1.35-1.2*v)+s*(r2-.5)*.7*v-vec3(0., 1., 0.)*v*mix(.24, .60, uWet)+uDrag*2.*v);
  float w = W*sc*mix(1.15, .80, uWet)*(v < .01 ? .55 : v < .5 ? 1. : v < .9 ? .62 : .0); p += s*u*w; n = normalize(n*1.1+s*u*.75+T*-.15); vT = T; vN = n; vW = p; vR = iP; vQ = vec3(u, v, sd); vC = iC*iC*uTint; vA = vec4(1., 0., .45, 0.); vE = gather(p, n, vL0); vSC = lead(p, n, vSD); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`;
const FRAG = /* glsl */`
varying vec3 vE, vL0, vN, vW, vC, vR, vT, vSD, vSC; varying vec4 vA; varying vec3 vQ; uniform vec3 uKey, uRim; uniform vec4 uHero, uVeil, uLit; uniform mediump sampler3D uTuft; uniform float uWet, uOnly;
// hair shines across itself, not along: two bands, the second one coloured by the hair
vec2 band(vec3 T, vec3 L, vec3 V, float j){ vec3 h = normalize(L+V+1e-5); float a = dot(T, h)+j*.10, b = a+.16; return vec2(pow(max(0., 1.-(a-.05)*(a-.05)), mix(38., 90., uWet)), pow(max(0., 1.-b*b), 26.)); }
void main(){ if (uOnly > .5 && (uOnly < 1.5 ? vR.z > -.73 || vR.y < .30 : vR.y > .60 || vR.z < .12)) discard; vec3 V = normalize(uCam-vW), N = normalize(vN), T = normalize(vT); vec3 base = vC; float hairy = 1., ao = 1., j = 0., tip = 0.;
#ifdef LOCK
  if (dot(N, V) < 0.) N = normalize(N-V*dot(N, V)*1.4); float u = vQ.x, v = vQ.y, sd = vQ.z, st = vn(vec3(u*3.0+sd*91., v*1.1, sd*37.)), cut = hash(vec2(floor((u+1.)*2.5+.35*sin(v*5.+sd*20.)), sd*517.)); if (v > .50+.62*cut+uWet*.10) discard; float fi = vn(vec3(u*13.+sd*61., v*2.2, 4.)); j = st-.5; ao = mix(.26, 1.10, smoothstep(.0, .62, v))*(.62+.62*st)*(.80+.36*fi); base *= mix(.80, 1.30, fract(sd*3.7))*mix(.72, 1.18, v); tip = v;
#else
  hairy = step(.02, vA.x)*step(vA.y, .5); if (hairy > .5) { vec3 G = normalize(vQ), q = vR-G*dot(vR, G)*.80; vec4 t = texture(uTuft, q*2.6).xyxy, k = texture(uTuft, q*.72+.37).xyxy; float h = smoothstep(.25, .8, t.x), lo = k.x*.6+k.y*.4; j = t.y-.5; ao = (.44+.60*lo+.30*h)*.95; vec3 d = vec3(dFdx(h*.6+lo), dFdy(h*.6+lo), 0.); N = normalize(N-(normalize(dFdx(vW)+1e-6)*d.x+normalize(dFdy(vW)+1e-6)*d.y)*.35); }
  else if (vA.y > .5) { vec3 q = vR*62.; float w0 = vn(q+3.*vn(q*.22)), w1 = vn(q*2.7+9.), cr = 1.-smoothstep(.0, .13, abs(w0-.5)); base *= (1.-.25*cr)*(.88+.24*vn(vR*300.)); vec3 d = vec3(dFdx(w0+w1*.5), dFdy(w0+w1*.5), 0.); N = normalize(N-(normalize(dFdx(vW)+1e-6)*d.x+normalize(dFdy(vW)+1e-6)*d.y)*.30); }
#endif
  float nv = clamp(dot(N, V), 0., 1.), fr = pow(1.-nv, 3.), sky = .5+.5*N.y; vec3 wb = mix(base, base*base*.55+base*.24, uWet*hairy*vA.x);
  vec3 L0 = vL0/(1.+1.2*max(vE.r, vL0.r)), kd = clamp((dot(N, uKey)+vec3(.35, .28, .24))/vec3(1.35, 1.28, 1.24), 0., 1.), key = L0*uHero.x*kd*kd; vec3 col = wb*(vE*mix(.45, 1.08, sky*sky*(3.-2.*sky))+key*.9+L0*uHero.z*max(0., -N.y)*.5)*ao;
  if (hairy > .5) { vec2 a = band(T, uKey, V, j), b = band(T, normalize(vSD+1e-5), V, j), c = band(T, uRim, V, j); vec3 s2 = sqrt(max(wb, vec3(0.)))*.5; float g1 = mix(.030, .30, uWet), g2 = mix(.10, .10, uWet), wr = clamp(dot(N, vSD)*1.3+.35, 0., 1.); col += (L0*uHero.x*(a.x*g1+a.y*g2*s2)*kd.x+vSC*(b.x*g1+b.y*g2*s2)*wr*.5+L0*uHero.y*(c.x*g1*.5+c.y*g2*s2)*smoothstep(-.25, .5, dot(N, uRim))*(.35+fr))*mix(ao, 1., .3); col += L0*uHero.y*smoothstep(-.10, .75, dot(N, uRim))*fr*(wb*1.6+vec3(.05)*uWet+.03)*ao; }
  else { float ro = mix(vA.z, vA.z*.45, uWet), a2 = ro*ro*ro*ro+.0008; for (int i = 0; i < 2; i++) { vec3 l = i == 0 ? uKey : normalize(vSD+1e-5), c = i == 0 ? L0*uHero.x*.5 : vSC*.32, h = normalize(l+V); float s = pow(max(0., dot(N, h)), 1./a2)*(.05+.08/(ro*ro)); col += c*min(s, 9.)*.12*step(0., dot(N, l)); } vec3 R = reflect(-V, N); col += giE(vW+N*.3, R)*(.035+.5*fr)*(1.-ro)*.9; }
  if (vA.w > .01) col += vA.w*base*sqrt(base)*(L0*uHero.y*pow(max(0., dot(-V, uRim)), 2.)*.6+giE(vW, -N)*.35+vSC*max(0., dot(-N, vSD))*.25);
  // in the dark: next to nothing, but a hair of light along the edge
  if (uVeil.w > .001) { float k = uVeil.w*smoothstep(uLit.w*.55, uLit.w+.01, distance(vW, uLit.xyz)); col = mix(col, col*.012+uVeil.rgb*pow(1.-nv, 4.)*(.25+.75*clamp(dot(N, uRim)*.7+.3, 0., 1.))*ao, k); }
  gl_FragColor = vec4(fogIt(CLEAN(col), vW), 1.); }`;
const mat = (name, vert, def, u, side) => { const m = surface({ name, vert, frag: FRAG, side, def, u: { ...HERO, ...u } }); if (m.defines.SHT < 4) m.defines.SHT = 4; return m; };
export const skinMat = u => mat('pelt', VSKIN, {}, u, THREE.DoubleSide), lockMat = u => mat('locks', VLOCK, { LOCK: 1 }, u, THREE.DoubleSide);
// where the locks grow: scattered over the skin, small and close together on the face, long and loose on the body. d is the unpacked skin
export function locks(d, N) { const T = d.i.length / 3, R = rng(17), w = new Float32Array(T), P = (i, e) => d.p[i * 3 + e], sz = i => d.f[i * 4 + 3] / 255 * .1; let sum = 0; for (let t = 0; t < T; t++) { const [a, b, c] = [d.i[t * 3], d.i[t * 3 + 1], d.i[t * 3 + 2]], l = (sz(a) + sz(b) + sz(c)) / 3; if (l < .0055) continue; const x = [0, 1, 2].map(e => P(b, e) - P(a, e)), y = [0, 1, 2].map(e => P(c, e) - P(a, e)), A = Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]) / 2; w[t] = A / Math.pow(l, 1.35); sum += w[t]; }
  const g = new THREE.InstancedBufferGeometry(), F = (n, a, k, nm) => g.setAttribute(n, new THREE.InstancedBufferAttribute(a, k, nm)), p = new Float32Array(N * 3), n = new Int8Array(N * 3), gd = new Int8Array(N * 3), c = new Uint8Array(N * 3), l = new Float32Array(N * 4), si = new Uint8Array(N * 4), sw = new Uint8Array(N * 4), order = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
  let acc = 0, m = 0; for (let t = 0; t < T; t++) { acc += w[t] / sum * N; while (acc > m + .5 && m < N) { const o = order[m++]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const q = [d.i[t * 3], d.i[t * 3 + 1], d.i[t * 3 + 2]], k = [1 - u - v, u, v], mx = q[k.indexOf(Math.max(...k))], mixv = (a, s, e, f = x => x) => k.reduce((r, z, h) => r + z * f(a[q[h] * s + e]), 0); for (let e = 0; e < 3; e++) { p[o * 3 + e] = mixv(d.p, 3, e); n[o * 3 + e] = mixv(d.n, 3, e); gd[o * 3 + e] = clamp(mixv(d.f, 4, e) - 127.5, -127, 127); c[o * 3 + e] = mixv(d.c, 3, e); } const L = mixv(d.f, 4, 3) / 255 * .1 * (.75 + .6 * R()) * (R() < .06 ? 1.5 : 1); l[o * 4] = L; l[o * 4 + 1] = Math.pow(L, .75) * .0310 * (.6 + .8 * R()); l[o * 4 + 2] = R(); for (let e = 0; e < 4; e++) { si[o * 4 + e] = d.si[mx * 4 + e]; sw[o * 4 + e] = d.sw[mx * 4 + e]; } } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, .38, 0, 1, .38, 0, -1, .74, 0, 1, .74, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); F('iP', p, 3); F('iN', n, 3, true); F('iG', gd, 3, true); F('iC', c, 3, true); F('iL', l, 4); F('skinIndex', si, 4); F('skinWeight', sw, 4, true); g.instanceCount = N; return g; }
