// One surface shader for the whole world: scanned textures with depth, wetness and moss, baked bounce light, soft-shadowed spots, reflections.
import * as THREE from 'three'; 
export const NS = 3;
const v4 = () => new THREE.Vector4(), v3 = () => new THREE.Vector3();
export const U = { uTime: { value: 0 }, uPx: { value: .001 }, uGI: { value: null }, uGIo: { value: new THREE.Vector3() }, uGIs: { value: 0 }, uGIn: { value: new THREE.Vector3(1, 1, 1) }, uGIc: { value: 2 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uFogC: { value: new THREE.Vector4() }, uGIk: { value: 1.7 },
  uSp: { value: [...Array(NS)].map(v4) }, uSd: { value: [...Array(NS)].map(v4) }, uSc: { value: [...Array(NS)].map(v4) }, uSm: { value: [...Array(NS)].map(() => new THREE.Matrix4()) }, uS0: { value: null }, uS1: { value: null }, uS2: { value: null },
  uPrev: { value: null }, uPV: { value: new THREE.Matrix4() }, uHas: { value: 0 }, uEnv: { value: null }, uEnvK: { value: 0 }, uEnvC: { value: 999 }, uBolt: { value: new THREE.Vector4(0, 0, 0, 0) }, uOcc: { value: [...Array(4)].map(v4) }, uBig: { value: [...Array(10)].map(v4) }, uBigN: { value: 0 }, uFog: { value: new THREE.Vector4(.012, 0, 0, 0) }, uRes: { value: new THREE.Vector2() }, uDamp: { value: 0 }, uDay: { value: new THREE.Vector4(0, 0, 0, 0) }, uCam: { value: v3() }, uNear: { value: 0 }, uFlat: { value: 0 }, uEyes: { value: 0 } };
export const LIB = /* glsl */`
precision highp float; precision highp sampler3D;
#define CLEAN(c) (((c).r+(c).g+(c).b >= 0. && (c).r+(c).g+(c).b < 1e5) ? max(c, vec3(0.)) : vec3(0.))
#ifndef NOCC
#define NOCC 4
#endif
#ifndef OC0
#define OC0 0
#endif
 precision highp sampler2DShadow; precision highp samplerCube;
uniform float uNear, uFlat, uEyes, uTime, uDamp, uGIs, uGIc, uGIk, uHas, uEnvK, uEnvC; uniform sampler3D uGI; uniform vec3 uGIo, uGIn, uCam; uniform vec4 uSp[${NS}], uSd[${NS}], uSc[${NS}]; uniform mat4 uSm[${NS}]; uniform sampler2DShadow uS0, uS1, uS2; uniform sampler2D uPrev; uniform mat4 uPV; uniform samplerCube uEnv; uniform vec4 uOcc[4], uBig[10]; uniform int uBigN; uniform vec4 uFog, uFogC; uniform vec3 uSun; uniform vec4 uBolt; uniform vec2 uRes;
#define PI 3.14159265
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 n = vec4(0.,57.,113.,170.); float h = dot(i, vec3(1.,57.,113.)); vec4 a = fract(sin(mod(vec4(h, h+57., h+113., h+170.), 6283.))*4375.85), b = fract(sin(mod(vec4(h+1., h+58., h+114., h+171.), 6283.))*4375.85); vec4 m = mix(a, b, f.x); vec2 k = mix(m.xz, m.yw, f.y); return mix(k.x, k.y, f.z); }
void giRaw(vec3 p, out vec3 L, out vec3 a, out vec3 b, out vec3 c){ p.y += uGIs*p.z; vec3 q = (p-uGIo)/uGIc/uGIn; q = clamp(q, .5/uGIn, 1.-.5/uGIn); float z = q.z*.25; L = texture(uGI, vec3(q.xy, z)).rgb*uGIk*(1.-uBolt.w)+uBolt.rgb; a = texture(uGI, vec3(q.xy, z+.25)).rgb; b = texture(uGI, vec3(q.xy, z+.5)).rgb; c = texture(uGI, vec3(q.xy, z+.75)).rgb; }
float giCh(float L, vec3 r, vec3 n){ float m = min(length(r), .98), q = .5+.5*dot(n, r)/max(m, 1e-4), a = (1.-m)/(1.+m), p = 1.+2.*m; return L*(a+(1.-a)*(p+1.)*pow(max(q, 1e-3), p)); }
vec3 giE(vec3 p, vec3 n){ vec3 L, a, b, c; giRaw(p, L, a, b, c); return vec3(giCh(L.r, a, n), giCh(L.g, b, n), giCh(L.b, c, n)); }
vec3 giDir(vec3 p, out vec3 L){ vec3 a, b, c; giRaw(p, L, a, b, c); return a*L.r+b*L.g+c*L.b; }
float shTap(int i, vec3 c){ return i == 0 ? texture(uS0, c) : i == 1 ? texture(uS1, c) : texture(uS2, c); }
float shadow(int i, vec3 p, vec3 n, float sz){ vec4 c = uSm[i]*vec4(p+n*(uSd[i].w < -5. ? uSp[i].w : .05+.004*distance(p, uSp[i].xyz)), 1.); if (c.w <= 0.) return 0.; vec3 q = c.xyz/c.w*.5+.5; if (any(lessThan(q.xy, vec2(0.))) || any(greaterThan(q.xy, vec2(1.)))) return 1.; q.z -= .00012; float r = sz*uSc[i].w/c.w, s = 0., a = SHT > 2 ? 0. : ign(gl_FragCoord.xy)*6.283; 
  for (int k = 0; k < SHT; k++) { float f = (float(k)+.5)/float(SHT), t = a+float(k)*2.39996; s += shTap(i, vec3(q.xy+vec2(cos(t), sin(t))*sqrt(f)*r, q.z)); } return s/float(SHT); }
// Incoming light from spot i: colour in rgb, direction out
vec3 spotL(int i, vec3 p, out vec3 l){
  // the sun: three nested maps, each one takes over where the smaller one ends
  if (uSd[i].w < -5.) { l = -uSd[i].xyz; float k = 1.; if (uSp[i].x < .5) { vec2 q = abs((uSm[i]*vec4(p, 1.)).xy); k = 1.-smoothstep(.82, .97, max(q.x, q.y)); } if (i > 0) { vec2 q = abs((uSm[i-1]*vec4(p, 1.)).xy); k *= smoothstep(.82, .97, max(q.x, q.y)); } return uSc[i].rgb*k; }
  vec3 v = uSp[i].xyz-p; float d2 = dot(v, v), d = sqrt(d2); l = v/d; float c = -dot(l, uSd[i].xyz), t = clamp((c-uSd[i].w)/max(1e-3, uSp[i].w-uSd[i].w), 0., 1.); float w = max(0., 1.-pow(d/uFog.w, 4.)); if (i == 0 && uEyes > 0.) { vec4 h = uSm[0]*vec4(p, 1.); vec2 q = h.xy/max(1e-3, h.w); q.x = abs(q.x)-.47; float r = length(q*vec2(2.25, 1.75-.35*uEyes)); t = (1.-smoothstep(.62, 1.04, r))*(1.-.62*(1.-smoothstep(.05, .13, abs(q.x)+q.y*q.y*.16))) + .10*(1.-smoothstep(.5, 1.7, r)); return uSc[i].rgb*t*smoothstep(uFlat, uFlat-4., d); }
  if (i == 0 && uFlat > 0.) return uSc[i].rgb*(t*t*(3.-2.*t))*smoothstep(uFlat, uFlat-4., d); return uSc[i].rgb*(t*t*(3.-2.*t)/max(1.5, d2)); }
// Soft contact darkening from the rat and its wheel, thrown away from the brightest bounce light
// and from whoever is big enough to stand in a room: boots, coat, what they carry
float occB(vec3 p, vec3 n){ if (uBigN < 1) return 1.; float o = 1.; for (int i = 0; i < 10; i++) { if (i >= uBigN) break; vec4 s = uBig[i]; vec3 v = s.xyz-p; float l2 = dot(v, v), r2 = s.w*s.w; if (l2 > 30.*r2) continue; o *= 1.-min(.86, max(0., dot(n, v))/sqrt(l2)*r2/l2)*smoothstep(30., 16., l2/r2); } return o; }
float occl(vec3 p, vec3 n, vec3 D){ float o = occB(p, n); vec3 d = normalize(D+vec3(0.,1e-3,0.)); d = normalize(mix(vec3(0.,1.,0.), d, .75)); for (int i = OC0; i < NOCC; i++) { vec4 s = uOcc[i]; if (s.w <= 0.) continue; vec3 v = s.xyz-p; float l2 = dot(v, v); if (l2 > 40.*s.w*s.w) continue; float l = sqrt(l2), nl = max(0., dot(n, v)/l), a = nl*s.w*s.w/l2; float t = max(0., dot(v, d)), m = length(v-d*t)/s.w, dir = (1.-smoothstep(.55, 1.55+t*.35/s.w, m))*smoothstep(0., .4, t/s.w)*.75/(1.+.10*l2/(s.w*s.w)); o *= (1.-min(.9, a))*(1.-dir); } return o; }
float ggxV(float nl, float nv, float a){ float k = a*.5+.0001; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
vec3 spec(vec3 n, vec3 v, vec3 l, float ro, vec3 f0){ vec3 h = normalize(v+l+vec3(1e-5)); float a = max(.0025, ro*ro), nh = max(0., dot(n, h)), d = nh*nh*(a*a-1.)+1., D = a*a/(PI*d*d), vh = max(0., dot(v, h)); return min(vec3(60.), (f0+(1.-f0)*pow(1.-vh, 5.))*D*ggxV(max(0., dot(n, l)), max(1e-3, dot(n, v)), ro*ro)); }
vec3 envB(vec3 f0, float ro, float nv){ vec4 c0 = vec4(-1.,-.0275,-.572,.022), c1 = vec4(1.,.0425,1.04,-.04), r = ro*c0+c1; float a = min(r.x*r.x, exp2(-9.28*nv))*r.x+r.y; vec2 ab = vec2(-1.04,1.04)*a+r.zw; return f0*ab.x+ab.y; }
float pDepth(vec2 uv){ return -texelFetch(uPrev, ivec2(uv*vec2(textureSize(uPrev, 0))), 0).a; }
// Reflection found by walking last frame's picture
vec4 ssr(vec3 p, vec3 r, float ro){
#if SSRN > 0
  if (uHas < .5) return vec4(0.); vec3 vp = (uPV*vec4(p, 1.)).xyz, vr = mat3(uPV)*r; float st = .12+.012*length(vp), j = SSRN > 18 ? .5 : ign(gl_FragCoord.xy+fract(uTime*7.)*61.), t = st*(j+.35), pt = 0.; bool fr = true; vec4 hid = vec4(0.); for (int i = 0; i < SSRN; i++) { vec3 q = vp+vr*t; vec4 c = uPIPc()*vec4(q, 1.); vec2 uv = c.xy/c.w*.5+.5; if (c.w <= 0. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) break; float dz = pDepth(uv)-q.z; if (dz <= 0.) fr = true; else if (fr) { fr = false; float a = pt, b = t; for (int k = 0; k < 5; k++) { float m = (a+b)*.5; vec3 s = vp+vr*m; vec4 e = uPIPc()*vec4(s, 1.); uv = e.xy/e.w*.5+.5; if (pDepth(uv) > s.z) b = m; else a = m; } vec4 fe = uPIPc()*vec4(vp+vr*b, 1.); uv = fe.xy/fe.w*.5+.5; float er = pDepth(uv)-(vp.z+vr.z*b), tl = .06+b*.022; vec2 ed = smoothstep(vec2(0.), vec2(.10), uv)*smoothstep(vec2(0.), vec2(.10), 1.-uv); vec3 pv = textureLod(uPrev, uv, ro*7.).rgb; vec4 hc = vec4(min(vec3(30.), CLEAN(pv)), ed.x*ed.y*smoothstep(1., .8, float(i)/float(SSRN))); if (er < tl) return hc; hid = hc; } pt = t; t += st; st *= 1.17; }
  // slipped behind something we cannot see round: its own colour is the best guess
  return hid;
#endif
  return vec4(0.); }
vec3 envR(vec3 p, vec3 r, float ro, vec3 n){ vec3 L, a, b, c; giRaw(p, L, a, b, c); vec3 s = vec3(giCh(L.r, a, r), giCh(L.g, b, r), giCh(L.b, c, r)); if (uEnvK > 0.) { vec3 e = textureLod(uEnv, r, 1.+ro*6.).rgb, m = textureLod(uEnv, r, 7.).rgb; s = mix(s, min(vec3(12.), min(e/max(vec3(.004), m), vec3(uEnvC))*s), uEnvK*(1.-ro*.5)); } return s; }
// very tall things: sharp by the ground, then a dark shape against the light whose edges melt into it
vec3 loom(vec3 c, vec3 p, float nv, float lo, float hi, float far){ vec3 d = normalize(p-uCam); float s = pow(max(0., .5+.5*dot(d, uSun)), 6.), y = p.y-max(0., uCam.y-3.)*.9, h = smoothstep(lo, hi, y); vec3 hz = uFogC.rgb*mix(vec3(.72,.86,1.05), vec3(1.7,1.3,.85), s); c = mix(c, hz*vec3(.030,.037,.060)+c*.07, h*.95); c = mix(c, hz*.62, smoothstep(hi, hi*far, y)*.60); return mix(c, hz*.85, h*pow(max(0., 1.-nv), 3.)*.26); }
vec3 fogIt(vec3 c, vec3 p){ float d = distance(p, uCam), k = 1.-exp(-d*uFog.x); if (uFogC.a > 0.) { float s = pow(max(0., .5+.5*dot((p-uCam)/d, uSun)), 6.); return mix(c, uFogC.rgb*mix(vec3(.62,.80,1.05), vec3(1.7,1.3,.85), s), k); } vec3 L, a, b, e; giRaw(mix(uCam, p, .6), L, a, b, e); return mix(c, L*.85, k); }
`.replaceAll('uPIPc()', 'uPP').replace('uniform vec2 uRes;', 'uniform vec2 uRes; uniform mat4 uPP;');
U.uPP = { value: new THREE.Matrix4() };
export const VERT = /* glsl */`
attribute vec4 aux; attribute vec3 tint; varying vec3 vW, vN, vC, vL; varying vec2 vUv; varying vec4 vA;
#include <common>
#include <skinning_pars_vertex>
void main(){ vec3 objectNormal = normal, transformed = position; vUv = uv; vA = aux; vC = tint; vL = position;
#ifdef INSTC
  vC *= instanceColor;
#endif
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
  vec4 w = vec4(transformed, 1.); vec3 n = objectNormal;
#ifdef USE_INSTANCING
  w = instanceMatrix*w; n = mat3(instanceMatrix)*n;
#endif
  w = modelMatrix*w; n = normalize(mat3(modelMatrix)*n+vec3(1e-6, 2e-6, 1e-6));
  vW = w.xyz; vN = n; gl_Position = projectionMatrix*viewMatrix*w; }`;
export const FRAG = /* glsl */`
varying vec3 vW, vN, vC, vL; varying vec2 vUv; varying vec4 vA; uniform sampler2D tC, tN, tO; uniform vec4 uTex; uniform vec3 uTint; uniform float uPor, uFlash; uniform vec2 uK;
void main(){
  vec3 V = normalize(uCam-vW), N = normalize(vN), base = vC*uTint; float ro = vA.z, me = vA.w, ao = 1., wet = vA.x < 1.01 ? max(vA.x, uDamp) : vA.x; if (!gl_FrontFacing) N = -N; vec3 G = N; float dist = distance(uCam, vW), H = .5, puddle = 0.;
#ifdef NEARF
  if (dist < uNear && distance(vW, uOcc[0].xyz) > 1.9 && fract(52.98*fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) > smoothstep(.45, 1., dist/uNear)) discard; // chains step out of the way of the camera
#endif

#ifdef FURSKIN_OLD
  // skin under a coat is lit exactly like the hairs above it, so gaps never show as specks
  if (vA.y <= .3) { base = pow(max(vC, vec3(0.)), vec3(1., 1.05, 1.13))*uTint*.95*(.94+.14*vn(vL*46.)); vec3 E = giE(vW+N*.25, N); E *= 1.+1.9*exp(-max(E.r, E.g)*4.5); vec3 col = base*E*1.28; for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 l, c = spotL(i, vW, l); if (c.r+c.b < 1e-4) continue; float wr = clamp((dot(N, l)+.42)/1.42, 0., 1.); col += c*shadow(i, vW+N*.10+l*.30, N, 2.)/PI*base*mix(wr*wr*1.15, wr*.85, .55)*1.10; } gl_FragColor = vec4(fogIt(col, vW), 1.); if (!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b < 1e6 && gl_FragColor.r+gl_FragColor.g+gl_FragColor.b > -1e3)) gl_FragColor.rgb = vec3(0.); return; }
#endif
#ifdef TEXD
  vec2 uv = vUv/uTex.x; vec3 dp1 = dFdx(vW), dp2 = dFdy(vW); vec2 du1 = dFdx(uv), du2 = dFdy(uv); vec3 p2 = cross(dp2, N), p1 = cross(N, dp1), T = p2*du1.x+p1*du2.x, B = p2*du1.y+p1*du2.y; float im = inversesqrt(max(1e-12, max(dot(T,T), dot(B,B)))); T *= im; B *= im;
#if POM > 0 && !defined(FAR)
  if (uTex.y > 0. && dist < 34.) { vec3 vt = vec3(dot(V, T), dot(V, B), dot(V, N)); float fade = smoothstep(34., 20., dist); vec2 mx = vt.xy/max(.22, vt.z)*uTex.y/uTex.x*fade; float n = mix(float(POM), float(POM)*.5, vt.z), ds = 1./n, h = 0., ph; vec2 d = mx*ds, q = uv; float s = 1.-textureGrad(tN, q, du1, du2).b; for (int i = 0; i < POM; i++) { if (h >= s) break; ph = s-h; q -= d; h += ds; s = 1.-textureGrad(tN, q, du1, du2).b; } float a = h-s, b = max(1e-4, ph); uv = q+d*(a/max(1e-4, a+b)); }
#endif
  vec4 c = textureGrad(tC, uv, du1, du2); vec3 nm = textureGrad(tN, uv, du1, du2).rgb, om = textureGrad(tO, uv, du1, du2).rgb; H = nm.b; vec2 nn = (nm.rg*2.-1.)*uTex.z;
  // finer grain up close, from the same scan
#ifdef FAR
  float cl = 0.; vec3 fn = nm;
#else
  float cl = smoothstep(16., 3., dist); vec2 uf = uv*5.3+.37; vec3 fn = texture2D(tN, uf).rgb;
#endif
  nn += (fn.rg*2.-1.)*uTex.z*.45*cl; c.rgb *= mix(1., .55+.9*fn.b, .55*cl); H = mix(H, H*.75+fn.b*.25, cl);
  
#ifdef FAR
  float big = vn(vW*.15), mt = .5;
#else
  float big = vn(vW*.11)*.6+vn(vW*.37)*.4, mt = vn(vW*3.1);
#endif
#ifdef LOCAL
  big = .5+.5*(vn(vL*.7+3.)-.5); mt = vn(vL*3.1); wet = max(0., vA.x); // a thing that moves keeps its own stains
#endif
#ifdef SILK
  big = mix(.5, big, .45); c.rgb = mix(vec3(.90), c.rgb, .6); nn *= .5; om.g = mix(.41, om.g, .5); // nearly smooth: the stains and scratches only just there
#endif
  c.rgb *= .72+.56*big; base *= c.rgb; ro = om.g; ao = mix(1., om.r, .85); me = om.b*uK.x; 
  // moss and slime where it is damp
  float ms = smoothstep(.25, .62, vA.y*(.55+.75*big)+(H-.5)*.35*vA.y); vec3 mc = mix(vec3(.045,.050,.018), vec3(.13,.15,.045), mt*fn.b*1.6); base = mix(base, mc, ms*.82); ro = mix(ro, .92, ms); nn = mix(nn, nn*.5+(fn.rg-.5)*1.4, ms); me *= 1.-ms;
  
#ifdef LITE
  float pn = vn(vW*.23+7.)*.62+big*.38;
#else
  float pn = vn(vW*.23+7.)*.62+vn(vW*.9)*.25+vn(vW*2.7)*.13;
#endif
  float up = smoothstep(.80, .97, G.y); puddle = up*smoothstep(.05, .22, wet*.98+pn*.62-.78-(H-.45)*.42); float damp = clamp(wet*1.15-.12+pn*.25, 0., 1.);
  base *= mix(1., .46, max(damp*uPor, puddle)); ro = mix(ro, ro*.50, damp*(1.-ms*.5)); ro = mix(ro, .045, puddle); nn *= 1.-puddle; 
  vec2 rp = vec2(sin(vW.x*2.1+uTime*1.3+sin(vW.z*1.7)), cos(vW.z*2.3-uTime*1.1+sin(vW.x*1.3)))*.010; N = normalize(N+(T*nn.x+B*nn.y)+vec3(rp.x, 0., rp.y)*puddle);
#endif
#ifdef TURF
  // from further off the ground takes the colour of the grass that grows on it
  { vec4 f = texture2D(uField, (vW.xz-uFbox.xy)*uFbox.zw); float k = smoothstep(.05, .7, f.y)*mix(.45, 1., smoothstep(TURF, TURF*3.2, dist)); vec3 gc = mix(vec3(.21,.215,.06), vec3(.105,.175,.030), f.w)*(.62+.75*vn(vW*vec3(.9,.3,.9))); gc *= mix(1., .72+.55*vn(vW*vec3(.10,.1,.10)), .8); base = mix(base, gc, k); ro = mix(ro, .95, k); }
#endif
#ifdef LABEL
  { vec4 c = texture2D(tC, vUv); vec3 pc = c.rgb/max(c.a, .3); float ed = smoothstep(.97, .75, c.a), tn = step(c.a, .5); base *= mix(mix(pc, vec3(.62, .55, .44), ed), vec3(.50, .47, .42)*(.6+.6*vn(vL*7.)), tn); me = tn*.9; ro = mix(ro, .34, tn); }
#endif
#ifdef CAPM
  { 
#ifdef CAPX
 vec3 q = vec3(vL.y, vL.x+.045, vL.z);
#else
 vec3 q = vL;
#endif
 float r = length(q.xz); if (q.y > .055 && r < .31) { vec4 c = texture2D(tC, vec2(.875+q.x*.39, .125+q.z*.39)); base = mix(base, c.rgb, 1.); ro = mix(.26, .55, c.a < .9 ? 1. : 0.); me = .15; } }
#endif
#ifdef PLAINN
  { float s = vn(vL*9.), t = vn(vL*31.); 
#ifdef SOFT
 s = mix(.5, s, .22); t = mix(.5, t, .4);
#endif
 base *= .84+.30*s; ro = clamp(ro+(t-.5)*.22+(s-.5)*.2, .04, 1.); ro = mix(ro, ro*.45, wet); base *= 1.-.35*wet; }
#endif
  float nv = clamp(dot(N, V), 0., 1.); 
#ifdef FURN
  FURN
#endif
  vec3 f0 = mix(vec3(.04), base, me), dif = base*(1.-me); 
#ifdef LITE
  vec3 gL, gA, gB, gC; giRaw(vW+G*uGIc*.5, gL, gA, gB, gC);
#ifdef FAR
  float oc = 1.;
#else
  float oc = occl(vW, G, gA*gL.r+gB*gL.g+gC*gL.b);
#endif
  vec3 E = vec3(giCh(gL.r, gA, N), giCh(gL.g, gB, N), giCh(gL.b, gC, N))*oc;
#else
  vec3 L0, D = giDir(vW+G*uGIc*.45, L0); float oc = occl(vW, G, D); vec3 E = giE(vW+G*uGIc*.55, N)*oc;
#endif
  vec3 col = dif*E*ao; float so = clamp(pow(nv+ao, exp2(-16.*ro-1.))-1.+ao, 0., 1.); 
  for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 l, c = spotL(i, vW, l); float nl = dot(N, l);  if (nl <= 0. || c.r+c.b < 1e-4) continue; c *= shadow(i, vW, G, 1.); col += c*nl*(dif/PI*mix(1., ao, .5)+spec(N, V, l, max(ro, .06), f0)*so); }
  vec3 R = reflect(-V, N); R = normalize(mix(R, N, ro*ro*.6)); if (dot(R, G) < 0.) R = normalize(R-G*dot(R, G)*1.02); 
#ifdef LITE
  vec3 rad = vec3(giCh(gL.r, gA, R), giCh(gL.g, gB, R), giCh(gL.b, gC, R))*mix(1., oc, .7);
#ifndef FAR
  if (uEnvK > 0. && ro < .55) rad *= mix(vec3(1.), textureLod(uEnv, R, 1.+ro*6.).rgb/max(vec3(.004), textureLod(uEnv, R, 7.).rgb), uEnvK*(1.-ro*.5));
#endif
#else
  vec3 rad = envR(vW+G*uGIc*.5, R, ro, N)*mix(1., oc, .7);
#endif
 
#if SSRN > 0 && !defined(NOSSR) && !defined(FAR)
  if (ro < .42) { vec4 s = ssr(vW+G*.02, R, ro); rad = mix(rad, s.rgb, s.a*smoothstep(.42, .25, ro)); }
#endif
  col += rad*envB(f0, ro, nv)*so;
#ifdef GLOWTHRU
  { col += base*sqrt(base)*giE(vW, -N)*.55; for (int i = 0; i < SPOTS; i++) { if (uSc[i].r+uSc[i].b <= 0.) continue; vec3 l, c = spotL(i, vW, l); float w = max(0., dot(-N, l)*.6+.4); col += c*base*sqrt(base)*(.22*w+.6*pow(max(0., dot(-V, l)), 6.))*shadow(i, vW+l*.12, l, 3.)/PI; } }
#endif
#ifdef GLOW
  col += vC*uFlash*(.5+.5*nv)*7.;
#endif
#ifdef POSTF
  POSTF
#endif
  if (!(col.r+col.g+col.b >= 0.)) col = vec3(0.); 
  float sf = 1.;
#ifdef LOOM
  { float gv = abs(dot(G, V)); col = loom(col, vW, gv, LOOM);
#ifdef SOFT
  sf = mix(1., smoothstep(.02, .62, gv), smoothstep(10., 21., vW.y));
#endif
  }
#endif
#if defined(LITE) && !defined(FOGR)
  gl_FragColor = vec4(uFogC.a > 0. ? fogIt(col, vW) : mix(col, gL*.85, 1.-exp(-dist*uFog.x)), sf); if (!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b < 1e6 && gl_FragColor.r+gl_FragColor.g+gl_FragColor.b > -1e3)) gl_FragColor.rgb = vec3(0.); }
#else
  gl_FragColor = vec4(fogIt(col, vW), sf); if (!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b < 1e6 && gl_FragColor.r+gl_FragColor.g+gl_FragColor.b > -1e3)) gl_FragColor.rgb = vec3(0.); }
#endif
`;
export const Q = { SHT: 6, SSRN: 20, POM: 12, SPOTS: 3 };
export const HOOK = { fs: null };
export function surface(o = {}) {
  const t = o.tex, d = { NOCC: 4, ...Q, ...(Q.LITE || o.far || o.baked ? { LITE: 1 } : {}), ...(o.far ? { FAR: 1 } : {}), ...(Q.LITE ? {} : { FOGR: 1 }), ...(t ? { TEXD: 1 } : {}), ...(/^steel/.test(o.name) ? { NEARF: 1 } : {}), ...(o.def || {}), ...(o.far ? { SHT: 1 } : {}) }, m = new THREE.ShaderMaterial({ defines: d, uniforms: { ...U, tC: { value: t?.c || o.map || null }, tN: { value: t?.n || null }, tO: { value: t?.o || null }, uTex: { value: new THREE.Vector4(o.s || 8, o.pom || 0, o.nrm ?? 1, 0) }, uTint: { value: new THREE.Color(...(o.tint || [1, 1, 1])) }, uPor: { value: o.porous ?? 1 }, uK: { value: new THREE.Vector2(o.metalK ?? 1, 0) }, uFlash: { value: o.flash ?? 1 }, ...(o.u || {}) }, vertexShader: o.vert || VERT, fragmentShader: (HOOK.fs && !o.raw ? HOOK.fs : s => s)(LIB + (o.pars || '') + (o.frag || FRAG)), side: o.side ?? THREE.FrontSide }); m.name = o.name || 'surf'; return m;
}
