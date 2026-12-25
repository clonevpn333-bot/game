// How the mouse is lit and drawn. Room light is gathered at every vertex; on top of that he carries his own three film lights: a soft key, a rim along the fur and a warm bounce.
import * as THREE from 'three'; import { surface, LIB, U } from '../render/shade.js'; import { rng } from '../math.js';
export const HERO = { uKey: { value: new THREE.Vector3(-.5, .7, .5) }, uRim: { value: new THREE.Vector3(.4, .6, -.7) }, uHero: { value: new THREE.Vector4(1, 1, 1, 0) }, uTuft: { value: null } };
// one little block of random hair heights, looked up in three dimensions so there are no seams
export const tuft = () => { if (HERO.uTuft.value) return; const n = 64, r = rng(3), d = new Uint8Array(n * n * n * 2); for (let i = 0; i < d.length; i++) d[i] = r() * 256; const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; HERO.uTuft.value = t; };
export const LIBV = LIB.replaceAll('gl_FragCoord', 'vec4(0.)');
export const GATHER = /* glsl */`
vec3 gather(vec3 p, vec3 n, out vec3 L0){ vec3 a, b, c; giRaw(p+n*.25, L0, a, b, c); vec3 E = vec3(giCh(L0.r, a, n), giCh(L0.g, b, n), giCh(L0.b, c, n)); float up = 1.+1.9*exp(-max(E.r, E.g)*4.5); E *= up; L0 *= up; vec3 V = normalize(uCam-p);
  for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 l, s = spotL(i, p, l); if (s.r+s.b < 1e-4) continue; s *= shadow(i, p+n*.08+l*.25, n, 2.5)/PI; vec3 w = clamp((dot(n, l)+vec3(.50, .36, .30))/vec3(1.50, 1.36, 1.30), 0., 1.); E += s*w*w*1.25; L0 += s*.35; } return E; }`;
const VERTR = LIBV + GATHER + /* glsl */`
attribute vec4 aux, fur; attribute vec3 tint; varying vec3 vE, vL0, vN, vW, vC, vR, vG; varying vec4 vA; varying float vH; uniform float uLen, uShN; uniform vec3 uWind, uTint;
#undef PI
#include <common>
#include <skinning_pars_vertex>
void main(){ vec3 objectNormal = normal, transformed = position, g = fur.xyz*2.-1.;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
#ifdef USE_SKINNING
  g = (skinMatrix*vec4(g, 0.)).xyz;
#endif
  vec3 n = normalize(mat3(modelMatrix)*objectNormal+1e-6), p = (modelMatrix*vec4(transformed, 1.)).xyz; g = normalize(mat3(modelMatrix)*g+1e-6); float sc = length(modelMatrix[1].xyz); vR = position; vG = fur.xyz*2.-1.; vA = aux; vC = tint*tint*uTint; vH = 0.;
#ifdef SHELL
  vH = (float(gl_InstanceID)+1.)/uShN; p += normalize(n*(1.25-.55*vH)+g*(.25+1.05*vH)+uWind*vH-vec3(0., .22*vH, 0.))*fur.w*.1*uLen*sc*vH;
#endif
  vN = n; vW = p; vE = gather(p, n, vL0); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`;
const FRAGR = /* glsl */`
#ifndef LIDK
#define LIDK .52
#endif
varying vec3 vE, vL0, vN, vW, vC, vR, vG; varying vec4 vA; varying float vH; uniform vec3 uKey, uRim; uniform vec4 uHero; uniform mediump sampler3D uTuft; uniform float uBlush, uFine, uWet; uniform vec4 uVeil, uLit;
void main(){ vec3 V = normalize(uCam-vW), N = normalize(vN); vec3 base = vC, G = normalize(vG); if (vA.w > .6) base = min(vec3(.9), base*vec3(.86, 1.75, 1.95)); float al = 1., nv = clamp(dot(N, V), 0., 1.);
  float bl = uBlush*(.30+.70*vA.x)*step(.70, vR.y); base = mix(base, vec3(.62, .085, .055)*(.35+1.1*dot(base, vec3(.4, .4, .2))), clamp(bl, 0., 1.)*.80);
  #ifdef GAUNT
  // bare hide: fine creases crossing each other, veins underneath, pores
  float bs = smoothstep(.35, .9, vA.y)*(1.-.88*smoothstep(.10, .20, vA.w)); if (bs > .01) { vec3 q = vR*62.; q.y *= .62; float w0 = vn(q*vec3(1., 1.5, .8)+3.*vn(q*.22)), w1 = vn(q*2.7+9.), cr = 1.-smoothstep(.0, .13, abs(w0-.5)), c2 = 1.-smoothstep(.0, .10, abs(w1-.5)); float vv = 1.-smoothstep(.0, .035, abs(vn(vR*13.+.35*vn(vR*40.))-.5)); base *= mix(1., (1.-.42*cr)*(1.-.24*c2)*(.86+.30*vn(vR*300.)), bs); base = mix(base, base*vec3(.62, .60, .82), bs*vv*.55); vec3 gd = vec3(dFdx(cr*.7+c2*.35), dFdy(cr*.7+c2*.35), 0.); N = normalize(N-(normalize(dFdx(vW))*gd.x+normalize(dFdy(vW))*gd.y)*.55*bs); nv = clamp(dot(N, V), 0., 1.); }
#endif
  float fr = pow(1.-nv, 2.2), shade = 1.;
#ifndef BARE
  // hairs: long thin cells combed along the coat, each with its own height
  vec3 q = vR-G*dot(vR, G)*.74; vec4 t = texture(uTuft, q*uFine).xyxy, k = texture(uTuft, q*uFine*.21+.37).xyxy; float hair = smoothstep(.22, .78, t.x), lock = k.x*.6+k.y*.4;
#ifdef SHELL
  float top = hair*.72+lock*.55-.06; al = smoothstep(vH-.13, vH+.09, top); if (al < .06) discard; shade = mix(.40, 1.12, vH*vH*.5+vH*.5)*(.74+.52*lock)*(.86+.28*t.y);
#else
  shade = mix(1., (LIDK)*(.72+.42*lock+.22*hair), step(vA.y, .5)*step(.0001, vA.z));
#endif
#endif
  vec3 vL = vL0/(1.+1.4*max(vE.r, vL0.r)); vec3 kd = clamp((dot(N, uKey)+vec3(.45, .32, .26))/vec3(1.45, 1.32, 1.26), 0., 1.), key = vL*uHero.x*kd*kd*vec3(1.10, .98, .84), bounce = vL*uHero.z*max(0., -N.y)*vec3(.55, .36, .22); float sky = .5+.5*N.y; vec3 amb = vE*mix(.42, 1.12, sky*sky*(3.-2.*sky))*mix(.80, 1., nv); vec3 col = base*(amb+key*mix(.35, 1., sky)+bounce)*shade;
  float rim = smoothstep(-.10, .70, dot(N, uRim))*fr; col += vL*uHero.y*rim*(base*2.2+vec3(.16, .14, .12))*shade;
  if (vA.y < .5) col += base*vE*fr*.45*shade; else { float ro = mix(vA.z, vA.z*.5, uWet); vec3 h = normalize(uKey+V); float s = pow(max(0., dot(N, h)), 2./(ro*ro*ro*ro+.0008)*.5)*(.05+.10/(ro*ro)); col += vL*uHero.x*min(s, 9.)*.10; vec3 R = reflect(-V, N); col += vE*(.03+.30*pow(1.-nv, 4.))*(1.-ro)*.8; }
  // light coming through the thin parts
  if (vA.w > .01) col += vA.w*base*sqrt(base)*(vL0*uHero.y*pow(max(0., dot(-V, uRim)), 2.)*.75+giE(vW, -N)*.32);
  // only a shape in the dark, with the light behind it running along its edge
  if (uVeil.w > .001) { float k = uVeil.w*smoothstep(uLit.w*.55, uLit.w+.01, distance(vW, uLit.xyz)); col = mix(col, base*col*.02+uVeil.rgb*pow(1.-nv, 4.)*(.25+.75*clamp(dot(N, uRim)*.7+.3, 0., 1.))*shade+vL0*pow(1.-nv, 5.)*.05, k); }
  col = CLEAN(col); gl_FragColor = vec4(fogIt(col, vW), clamp(al, 0., 1.)); }`;
const NOVEIL = new THREE.Vector4(0, 0, 0, 0), NOLIT = new THREE.Vector4(0, -999, 0, 1);
export function coat(o = {}) { tuft(); const m = surface({ name: o.name || 'mouse', side: o.side, vert: VERTR, frag: FRAGR, tint: o.tint, def: { ...(o.shell ? { SHELL: o.shell } : {}), ...(o.bare ? { BARE: 1 } : {}), ...(o.gaunt ? { GAUNT: 1 } : {}), ...(o.lid ? { LIDK: '.92' } : {}) }, u: { ...HERO, uShN: { value: o.shell || 1 }, uLen: { value: o.len || 1 }, uWind: { value: new THREE.Vector3() }, uBlush: o.blush || { value: 0 }, uFine: { value: o.fine || 1.9 }, uWet: { value: 0 }, uVeil: o.veil || { value: NOVEIL }, uLit: o.lit || { value: NOLIT } } }); if (m.defines.SHT < 4) m.defines.SHT = 4; if (o.shell) { m.transparent = true; m.depthWrite = true; } return m; }
// follows the camera so his face and outline always read
export function heroLight(cam, at, s = 1) { const e = cam.matrixWorld.elements, X = [e[0], e[1], e[2]], Z = [e[8], 0, e[10]], l = Math.hypot(Z[0], Z[2]) || 1; HERO.uKey.value.set(-X[0] * .80 + Z[0] / l * .30, .72, -X[2] * .80 + Z[2] / l * .30).normalize(); HERO.uRim.value.set(X[0] * .55 - Z[0] / l * .75, .62, X[2] * .55 - Z[2] / l * .75).normalize(); HERO.uHero.value.set(1.05 * s, 3.4 * s, .45 * s, 0); }
// ---- eyes: a dark wet ball with an iris that sits deep behind the cornea
export const EYEF = /* glsl */`varying vec3 vW, vN, vC, vL; varying vec2 vUv; varying vec4 vA; uniform vec3 uIrisC, uKey; uniform vec4 uHero; uniform float uPup, uLid;
void main(){ vec3 V = normalize(uCam-vW), N = normalize(vN), l = normalize(vL); 
  // look down through the cornea: the iris is a flat disc further in, so it slides behind the highlight as he turns
  vec3 v = normalize(vEyeV); float dn = max(.25, v.z), dep = .30*max(0., l.z-.55); vec2 q = l.xy-v.xy/dn*dep*.55; float r = length(q), an = atan(q.y, q.x); float iris = .80, fib = vn(vec3(cos(an)*6., sin(an)*6., r*3.))*.55+vn(vec3(cos(an)*17., sin(an)*17., r*5.))*.45;
  vec3 ic = uIrisC*.42*(.30+1.25*fib)*mix(.35, 1., smoothstep(uPup, iris, r)); ic += uIrisC*vec3(1.9, 1.35, .8)*smoothstep(.05, -.75, q.y)*smoothstep(uPup*.8, iris*.9, r)*(1.-smoothstep(iris*.85, iris, r)); ic *= 1.-.85*smoothstep(iris*.80, iris*1.02, r); ic = mix(vec3(.0035, .0025, .002), ic, smoothstep(uPup-.05, uPup+.07, r)); if (l.z < 0.) ic = vec3(.01);
  vec3 L0, D = giDir(vW+N*.4, L0); float up = 1.+1.9*exp(-max(L0.r, L0.g)*4.5); L0 *= up; vec3 col = ic*(giE(vW+N*.4, N)*up*1.4+L0*uHero.x*1.6*max(0., .35+.65*dot(N, uKey)));
  float nv = max(0., dot(N, V)), F = .035+.965*pow(1.-nv, 5.); vec3 R = reflect(-V, N); 
  for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 L, c = spotL(i, vW, L); float nl = dot(N, L); if (nl <= 0.) continue; col += c*nl*spec(N, V, L, .11, vec3(.05))*shadow(i, vW+N*.05, N, 1.); }
  vec3 e = giE(vW+N*.4, R)*up; col += min(e, L0*2.5+.2)*(F*.55+.004)*(.35+.65*smoothstep(-.3, .6, R.y));
  // the shadow of the upper lid lies across the top of the ball
  col *= mix(1., .28, smoothstep(.28, .86, l.y+uLid*.9));
  vec3 n2 = (viewMatrix*vec4(N, 0.)).xyz; vec2 c = n2.xy-vec2(-.27, .37); c = vec2(c.x*.94+c.y*.34, c.y*.94-c.x*.34); float win = 1.-smoothstep(.10, .155, length(max(abs(c)-vec2(.040, .062), 0.))+.055); float dot2 = 1.-smoothstep(.045, .095, length(n2.xy-vec2(.27, -.26))); float moon = smoothstep(.45, .85, length(n2.xy-vec2(-.05, .16)))*smoothstep(.98, .80, length(n2.xy))*smoothstep(.1, -.5, n2.y);
  col += (win*1.25+dot2*.42+moon*.018)*(L0*2.4+.20)*vec3(1., .97, .92)*(1.-smoothstep(.55, .95, uLid)); gl_FragColor = vec4(fogIt(col, vW), 1.); }`.replace('vEyeV', '(uEyeI*(uCam-vW))').replace('uniform float uPup', 'uniform mat3 uEyeI; uniform float uPup');
// ---- wool: rows of little V stitches
export const WOOLF = /* glsl */`varying vec3 vW, vN, vC, vL; varying vec2 vUv; varying vec4 vA; uniform vec3 uKey, uRim; uniform vec4 uHero;
void main(){ vec3 V = normalize(uCam-vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; vec2 u = vUv; float cx = fract(u.x)-.5, y = u.y+abs(cx)*1.1, st = fract(y)-.5; float h = (1.-smoothstep(.10, .50, abs(st)))*(1.-smoothstep(.28, .50, abs(cx))*.75)*smoothstep(.0, .10, abs(cx)); float fz = vn(vec3(u*9., 1.)); vec3 vc = vC; if (vA.x > .9) { float t = vA.x-1.; if (t > .95 && fract(vUv.x*1.34+.1) < .34) discard; float b = step(abs(t-.66), .032)+step(abs(t-.79), .032)+step(.945, t); vc = mix(vc, vec3(.70,.60,.42), min(1., b)); } vec3 base = vc*(.42+.80*h)*(.80+.40*fz); vec3 L0, D = giDir(vW+N*.3, L0); float up = 1.+1.9*exp(-max(L0.r, L0.g)*4.5); L0 *= up; vec3 E = giE(vW+N*.3, N)*up; for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 l, c = spotL(i, vW, l); float w = clamp((dot(N, l)+.35)/1.35, 0., 1.); if (c.r+c.b > 1e-4 && w > 0.) E += c*w*w*shadow(i, vW+N*.08+l*.2, N, 2.)/PI*1.2; } float k = clamp((dot(N, uKey)+.35)/1.35, 0., 1.), fr = pow(1.-max(0., dot(N, V)), 2.2); vec3 col = base*(E+L0*uHero.x*k*k)+base*L0*uHero.y*fr*2.2*smoothstep(-.2, .7, dot(N, uRim))+base*E*fr*.5; gl_FragColor = vec4(fogIt(col, vW), 1.); }`;
