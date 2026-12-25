// Shared uniforms, texture arrays and the one uber-material the whole game uses.
import * as THREE from 'three';
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(.45, .72, .53).normalize() }, uSunCol: { value: new THREE.Color(1.62, 1.42, 1.08) },
  uSkyA: { value: new THREE.Color(.13, .33, .85) }, uSkyH: { value: new THREE.Color(.42, .66, .96) }, uGnd: { value: new THREE.Color(.26, .25, .20) }, uAmb: { value: 1 },
  uFog: { value: new THREE.Color(.55, .76, .98) }, uFogD: { value: new THREE.Vector2(.0011, .012) }, uExp: { value: 1 },
  uDet: { value: null }, uFaces: { value: null }, uAtlas: { value: null }, uBones: { value: null },
  uShM: { value: new THREE.Matrix4() }, uShT: { value: null }, uShP: { value: new THREE.Vector4(1 / 2048, 70, 0, 0) }, uEye: { value: new THREE.Vector3() }, uStorm: { value: new THREE.Vector4(0, 0, 1e5, 0) }, uWind: { value: 1 }
};
export const LIGHT = /* glsl */`
uniform float uTime, uAmb, uExp; uniform vec3 uSun, uSunCol, uSkyA, uSkyH, uGnd, uFog, uEye; uniform vec2 uFogD; uniform vec4 uStorm;
uniform mat4 uShM; uniform highp sampler2DShadow uShT; uniform vec4 uShP;
float shadowAt(vec3 wp, vec3 n){
#ifdef NOSHADOW
  return 1.;
#else
  float d = distance(wp, uEye); if (d > uShP.y) return 1.;
  vec4 q = uShM * vec4(wp + n * (.035 + d * .0012), 1.); vec3 s = q.xyz * .5 + .5; if (s.x < .0 || s.y < .0 || s.x > 1. || s.y > 1. || s.z > 1.) return 1.;
  float e = uShP.x; s.z -= .0006; float r = textureLod(uShT, vec3(s.xy + vec2(-.4, -.9) * e, s.z), 0.) + textureLod(uShT, vec3(s.xy + vec2(.9, -.4) * e, s.z), 0.) + textureLod(uShT, vec3(s.xy + vec2(.4, .9) * e, s.z), 0.) + textureLod(uShT, vec3(s.xy + vec2(-.9, .4) * e, s.z), 0.);
  return mix(r * .25, 1., smoothstep(uShP.y * .8, uShP.y, d));
#endif
}
vec3 skyCol(vec3 d){ return mix(uSkyH, uSkyA, smoothstep(-.05, .75, d.y)); }
vec3 applyFog(vec3 c, vec3 wp){ vec3 v = wp - uEye; float d = length(v); vec3 dir = v / max(d, 1e-3); float h = exp(-max(0., wp.y) * uFogD.y); float f = 1. - exp(-d * uFogD.x * mix(.55, 1.5, h)); f = min(f * f * 1.4, .93); vec3 fc = mix(uFog, uSunCol * .42, pow(max(0., dot(dir, uSun)), 6.) * .35);
  c = mix(c, fc, f); float ds = distance(wp.xz, uStorm.xy) - uStorm.z; if (ds > 0.) c = mix(c, vec3(.34, .12, .62) * (.35 + dot(c, vec3(.4))), min(.72, .35 + ds * .01)); return c; }
vec3 tone(vec3 c){ c *= uExp * 1.42; float l = dot(c, vec3(.3, .55, .15)); c = max(mix(vec3(l), c, 1.1), 0.); vec3 k = c * (1. + c * .22) / (1. + c * .62); return sqrt(clamp(k, 0., 1.)); }
vec3 shade(vec3 alb, vec3 n, vec3 wp, float ao, float rough, float metal, float emis, float rim, float sh){
  vec3 v = normalize(uEye - wp); float nl = dot(n, uSun); float dif = smoothstep(-.12, 1., nl) * sh * smoothstep(-.25, .12, nl);
  vec3 amb = mix(uGnd, mix(uSkyH, uSkyA, .25) * .82, smoothstep(-1., 1., n.y)) * uAmb * (.42 + .58 * ao);
  vec3 dcol = alb * (1. - metal * .55); vec3 c = dcol * (amb * .92 + uSunCol * dif * mix(.75, 1., ao));
  float g = 1. - rough; vec3 h = normalize(v + uSun); float sp = pow(max(0., dot(n, h)), mix(8., 180., g * g)) * g * g * 1.6 * sh; float fr = pow(1. - max(0., dot(n, v)), 4.);
  vec3 r = reflect(-v, n); vec3 env = mix(uGnd * .8, skyCol(r), smoothstep(-.25, .3, r.y)) * (.5 + .5 * sh); vec3 F = mix(vec3(.045 + .3 * fr * g), alb * 1.3, metal);
  c += F * env * (g * .9 + metal * .25) * ao + mix(vec3(1.), alb * 1.6, metal) * uSunCol * sp;
  c += rim * fr * (.25 + .75 * max(0., n.y * .5 + .5)) * uSkyH * .7 * ao;
  return mix(c, alb * (1.6 + emis), step(.02, emis)); }`;
const VS = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray;
#ifdef INST
in vec4 iA, iB, iC, iT;
#endif
#ifdef SKIN
in vec4 bi, bw; in vec4 iT; uniform highp sampler2D uBones;
#endif
in vec4 color, amat; uniform float uTime, uWind; uniform mat4 uObj;
out vec3 vW, vN; out vec4 vC, vMt; out vec2 vUv; flat out float vL; flat out vec4 vT;
vec3 unp(float f){ return vec3(floor(f / 65536.), mod(floor(f / 256.), 256.), mod(f, 256.)) / 255.; }
void main(){
  vec3 p = position, n = normal; vT = vec4(0.);
#ifdef SKIN
  int row = int(iT.x + .5); vec4 r0 = vec4(0.), r1 = r0, r2 = r0;
  for (int k = 0; k < 4; k++) { float w = bw[k]; if (w <= 0.) continue; int b = int(bi[k] + .5) * 3; r0 += texelFetch(uBones, ivec2(b, row), 0) * w; r1 += texelFetch(uBones, ivec2(b + 1, row), 0) * w; r2 += texelFetch(uBones, ivec2(b + 2, row), 0) * w; }
  vec4 q = vec4(p, 1.); p = vec3(dot(r0, q), dot(r1, q), dot(r2, q)); n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); vT = iT;
#elif defined(INST)
  #ifdef FOLIAGE
    float sw = color.a; 
  #endif
  vec4 q = vec4(p, 1.); p = vec3(dot(iA, q), dot(iB, q), dot(iC, q)); n = vec3(dot(iA.xyz, n), dot(iB.xyz, n), dot(iC.xyz, n)); vT = iT;
  #ifdef FOLIAGE
    float ph = dot(vec2(iA.w, iC.w), vec2(.13, .17)); p += (vec3(sin(uTime * 1.3 + ph + p.y * .35), .25 * sin(uTime * 2.1 + ph + p.x), cos(uTime * 1.1 + ph * 1.3 + p.y * .3)) * .085 + vec3(sin(uTime * 4.7 + p.x * 2.3 + p.z * 1.9)) * .018) * sw * uWind + vec3(sin(uTime * 38.), 0., cos(uTime * 33.)) * iT.z * .06 * sw;
  #else
    p += vec3(sin(uTime * 45.), sin(uTime * 51.) * .4, cos(uTime * 41.)) * iT.z * .035;
  #endif
#else
  p = (uObj * vec4(p, 1.)).xyz; n = mat3(uObj) * n;
#endif
  vW = p; vN = n; vC = color; vMt = amat; vUv = uv; float L = amat.x;
#ifdef INST
  if (iT.w >= 1.) { float tc = floor(L / 64.); if (tc == 1.) L = 64. + mod(iT.w - 1., 32.); else if (tc == 2.) L = 128. + floor((iT.w - 1.) / 32.); }
#endif
  vL = L;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FS = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray;
uniform sampler2DArray uDet; uniform float uFlash; uniform vec4 uTintA;
#ifdef FACES
uniform sampler2DArray uFaces;
#endif
#ifdef PAINT
uniform sampler2DArray uAtlas;
#endif
in vec3 vW, vN; in vec4 vC, vMt; in vec2 vUv; flat in float vL; flat in vec4 vT; out vec4 o;
${LIGHT}
vec3 unp(float f){ return vec3(floor(f / 65536.), mod(floor(f / 256.), 256.), mod(f, 256.)) / 255.; }
void main(){
  float tc = floor(vL / 64.), L = vL - tc * 64.; vec3 n = normalize(vN); vec3 c = vC.rgb; float ao = vC.a; float rough = vMt.z / 255., metal = vMt.y / 255., emis = vMt.w / 255.;
#ifdef FOLIAGE
  ao = 1.;
#endif
#ifdef PAINT
  vec4 pt = texture(uAtlas, vec3(vUv, vC.a * 255.)); c = pt.rgb; ao = 1.; emis = max(emis, (1. - pt.a) * 1.02); if (L > 31.5) L = 27.;
  float dl = L < 23.5 ? L : L < 24.5 ? 1. : L < 25.5 ? 12. : L < 26.5 ? 0. : L < 27.5 ? 0. : L < 29.5 ? 1. : 0.; vec2 du = vUv * (L > 24.5 && L < 25.5 ? 26. : L < 2.5 && L > 1.5 ? 11. : 15.);
#if defined(INST)
  if (tc > .5) c *= tc > 1.5 ? unp(vT.y) : unp(vT.x);
#endif
#ifndef LOWQ
  { vec4 d = texture(uDet, vec3(du, dl)); float ds = L > 25.5 && L < 27.5 ? .25 : 1.; c *= mix(1., d.r * 2., .34 * ds * step(emis, .02)); vec2 b = (d.gb * 2. - 1.) * .55 * ds; float lum = dot(c, vec3(.33)); vec2 lg = vec2(0.);
    vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 t = dx * uy.y - dy * ux.y, bt = dy * ux.x - dx * uy.x; float il = inversesqrt(max(dot(t, t), dot(bt, bt)) + 1e-20); il *= ux.x * uy.y - ux.y * uy.x < 0. ? -1. : 1.; n = normalize(n - (t * il * b.x + bt * il * b.y)); rough = clamp(rough + (.5 - lum) * .22, .05, 1.); }
#endif
#else
#ifdef FACES
  if (L > 31.5) { vec4 f = texture(uFaces, vec3(vUv, L - 32.)); c *= f.rgb; emis = max(emis, (1. - f.a) * 1.02); } else {
#endif
  vec4 d = texture(uDet, vec3(vUv, min(L, 23.))); 
#if defined(INST) || defined(SKIN)
  if (tc > 2.5) c *= mix(vec3(.95, .92, .86), unp(vT.x), .28); else if (tc > .5) c *= tc > 1.5 ? unp(vT.y) : unp(vT.x);
#else
  if (tc > .5) c *= uTintA.rgb;
#endif
  c *= mix(1., d.r * 2., emis > .02 ? 0. : 1.);
#ifndef LOWQ
  vec2 b = d.gb * 2. - 1.; vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 t = dx * uy.y - dy * ux.y, bt = dy * ux.x - dx * uy.x; float il = inversesqrt(max(dot(t, t), dot(bt, bt)) + 1e-20); float dt = ux.x * uy.y - ux.y * uy.x; il *= dt < 0. ? -1. : 1.;
  n = normalize(n - (t * il * b.x + bt * il * b.y) * 1.0); 
#endif
  rough = clamp(rough + (.5 - d.r) * .5, .04, 1.);
#ifdef FACES
  }
#endif
#endif
  c *= c;
#ifdef GHOST
  float fr = pow(1. - abs(dot(n, normalize(uEye - vW))), 1.5); o = vec4(tone(uTintA.rgb * (.5 + fr * 1.5)), (.22 + fr * .5) * uTintA.a); return;
#endif
  float sh = shadowAt(vW, n);
#ifdef SKIN
  vec3 col = shade(c, n, vW, ao, rough, metal, emis, 1., sh); col = mix(col, vec3(2.2, .35, .25), vT.z * .6); col = mix(col, vec3(.35, 1.1, 2.), vT.w * (.25 + .6 * pow(1. - max(0., dot(n, normalize(uEye - vW))), 2.)));
#else
  vec3 col = shade(c, n, vW, ao, rough, metal, emis, .25, sh);
  #ifdef INST
   
  #endif
   col += uFlash * c * 1.2;
#endif
  o = vec4(tone(applyFog(col, vW)), 1.);
}`;
const DFS = `precision highp float; void main(){}`;
const ID = new THREE.Matrix4();
export function uber(defs = {}, extra = {}) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, defines: { ...defs }, uniforms: { ...U, uObj: { value: ID }, uFlash: { value: 0 }, uTintA: { value: new THREE.Vector4(1, 1, 1, 1) } }, ...extra });
  const d = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: DFS, defines: { ...defs }, uniforms: m.uniforms, side: extra.side ?? THREE.FrontSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  m.userData.depth = d; return m; }
export const mats = {}; 
export function initMats(lowq) { const q = lowq ? { LOWQ: 1 } : {}; mats.lowq = !!lowq;
  mats.inst = uber({ INST: 1, ...q }); mats.instD = uber({ INST: 1, ...q }, { side: THREE.DoubleSide }); mats.skin = uber({ SKIN: 1, FACES: 1, ...q }); mats.pskin = uber({ SKIN: 1, PAINT: 1, ...q }); mats.pinst = uber({ INST: 1, PAINT: 1, ...q }); mats.fol = uber({ INST: 1, FOLIAGE: 1, LOWQ: 1 }, { side: THREE.DoubleSide }); return mats; }
export const objMat = (o = {}, d = {}) => { const m = uber({ ...(mats.lowq ? { LOWQ: 1 } : {}), FACES: 1, ...d }, o); m.uniforms = { ...m.uniforms, uObj: { value: new THREE.Matrix4() } }; m.userData.depth.uniforms = m.uniforms; return m; };
// ---- detail array from the two grey sheets
export async function loadDetail(lumURL, hgtURL, size = 512) {
  const get = async u => { const b = await createImageBitmap(await (await fetch(u)).blob()); const c = new OffscreenCanvas(size * 6, size * 4), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, size * 6, size * 4); return x.getImageData(0, 0, size * 6, size * 4).data; };
  const [A, H] = await Promise.all([get(lumURL), get(hgtURL)]); const S = size, W = S * 6, out = new Uint8Array(S * S * 4 * 24), amp = [.8, .8, .9, 1.2, 2.2, 3.2, 3, 3.4, 1.8, 3.4, 1.6, 2, 1.5, 3.4, 1.8, 3.2, 3.4, 2, .6, 2.6, 2.6, 1.4, 2, 1.8];
  for (let l = 0; l < 24; l++) { const ox = (l % 6) * S, oy = (l / 6 | 0) * S, k = amp[l] * S / 512 * .55; const h = (x, y) => H[((oy + (y & (S - 1))) * W + ox + (x & (S - 1))) * 4];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (l * S * S + (S - 1 - y) * S + x) * 4; out[o] = A[((oy + y) * W + ox + x) * 4]; const dx = (h(x + 1, y) - h(x - 1, y)) * k, dy = (h(x, y - 1) - h(x, y + 1)) * k; out[o + 1] = Math.max(0, Math.min(255, 127.5 + dx)); out[o + 2] = Math.max(0, Math.min(255, 127.5 + dy)); out[o + 3] = h(x, y); } }
  const t = new THREE.DataArrayTexture(out, S, S, 24); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.uDet.value = t; return t; }
export function canvasArray(cans) { const S = cans[0].width, d = new Uint8Array(S * S * 4 * cans.length); cans.forEach((c, i) => { const a = c.getContext('2d').getImageData(0, 0, S, S).data; for (let y = 0; y < S; y++) d.set(a.subarray(y * S * 4, y * S * 4 + S * 4), (i * S * S + (S - 1 - y) * S) * 4); }); const t = new THREE.DataArrayTexture(d, S, S, cans.length); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// ---- shadow map
export class Shadow { constructor(size) { this.size = size; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) }); const d = this.rt.depthTexture; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; U.uShT.value = d; U.uShP.value.x = 1 / size; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400); this.cam.matrixAutoUpdate = false; }
  render(gl, scene, center, range) { const c = this.cam, R = range, s = U.uSun.value, t = 2 * R / this.size; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix();
    const z = s.clone(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); const u = Math.round(center.dot(x) / t) * t, v = Math.round(center.dot(y) / t) * t, w = center.dot(z); const p = x.clone().multiplyScalar(u).addScaledVector(y, v).addScaledVector(z, w + 180); c.matrix.makeBasis(x, y, z).setPosition(p); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert(); c.matrixWorldNeedsUpdate = false;
    U.uShM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uShP.value.y = R * .97;
    const swap = []; scene.traverseVisible(o => { if (!o.isMesh) return; const d = o.material.userData && o.material.userData.depth; if (o.userData.cast && d) { swap.push(o, o.material); o.material = d; } else { swap.push(o, null); o.visible = false; } });
    const old = gl.getRenderTarget(), cl = gl.autoClear; const keep = U.uShT.value; U.uShT.value = null; gl.setRenderTarget(this.rt); gl.autoClear = true; gl.clear(); gl.render(scene, c); gl.setRenderTarget(old); gl.autoClear = cl; U.uShT.value = keep;
    for (let i = 0; i < swap.length; i += 2) if (swap[i + 1]) swap[i].material = swap[i + 1]; else swap[i].visible = true; } }
