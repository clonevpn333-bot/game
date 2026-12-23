// Renderer core: shared world uniforms, material patches, far shadow map, planar reflection, post.
import * as THREE from 'three';

export const U = { // shared by reference across every world material
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(.5, .6, .3) }, uFogCol: { value: new THREE.Color('#9cc4e8') }, uFogSun: { value: new THREE.Color('#ffe2b0') }, uFog: { value: new THREE.Vector4(.0011, 0, .012, 1) }, // density, base height, height falloff, max
  uFarSh: { value: null }, uFarM: { value: new THREE.Matrix4() }, uFarOn: { value: 0 }, uNearC: { value: new THREE.Vector4(0, 0, 0, 0) }, uRefl: { value: null }, uReflOn: { value: 0 }, uWet: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uVP: { value: new THREE.Vector4(0, 0, 1, 1) }, uDust: { value: 0 }, uShTint: { value: new THREE.Color(1, 1, 1) }, uDetail: { value: null }, uFlash: { value: 0 }
};
// soft tiling brush-stroke noise: rg = strokes in two directions, b = blotches, a = fine grain
export function makeDetail() {
  const N = 256, d = new Uint8Array(N * N * 4), L = (sx, sy, seed) => { const g = new Float32Array(sx * sy); let s = seed; for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; } return (x, y) => { const fx = x / N * sx, fy = y / N * sy, ix = Math.floor(fx), iy = Math.floor(fy); let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[(iy % sy) * sx + ix % sx], b = g[(iy % sy) * sx + (ix + 1) % sx], c = g[((iy + 1) % sy) * sx + ix % sx], e = g[((iy + 1) % sy) * sx + (ix + 1) % sx]; return (a + (b - a) * u) * (1 - v) + (c + (e - c) * u) * v; }; };
  const a1 = L(8, 64, 11), a2 = L(20, 128, 23), b1 = L(64, 8, 31), b2 = L(128, 20, 47), c1 = L(5, 5, 51), c2 = L(13, 13, 67), c3 = L(29, 29, 71), f = L(128, 128, 83);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 255 * (a1(x, y) * .6 + a2(x, y) * .4); d[i + 1] = 255 * (b1(x, y) * .6 + b2(x, y) * .4); d[i + 2] = 255 * (c1(x, y) * .5 + c2(x, y) * .3 + c3(x, y) * .2); d[i + 3] = 255 * f(x, y); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const FOG = `
uniform vec3 uSunDir, uFogCol, uFogSun; uniform vec4 uFog; uniform float uTime, uDust;
vec3 applyFog(vec3 c, vec3 wp){ vec3 v = wp - cameraPosition; float d = length(v); vec3 r = v / max(d, .001); float hf = exp(-max(0., wp.y - uFog.y) * uFog.z); float f = 1. - exp(-d * uFog.x * mix(.35, 1., hf)); f = min(f * f * (2. - f) , uFog.w); vec3 fc = mix(uFogCol, uFogSun, pow(max(dot(r, uSunDir), 0.), 6.) * .75); return mix(c, fc, f); }`;
const FARSH = `
uniform sampler2D uFarSh; uniform mat4 uFarM; uniform float uFarOn; uniform vec4 uNearC;
float farShadow(vec3 wp, vec3 wn){ if(uFarOn < .5) return 1.; vec4 q = uFarM * vec4(wp + wn * .35, 1.); vec3 p = q.xyz * .5 + .5; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) return 1.; vec2 ts = vec2(textureSize(uFarSh, 0)); vec2 uv = p.xy * ts - .5; vec2 b = floor(uv), f = uv - b; float s = 0.; float z = p.z - .0009;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o = vec2(float(i), float(j)); vec4 g = textureGather(uFarSh, (b + o + 1.) / ts); vec4 t = step(z, g); s += mix(mix(t.w, t.z, f.x), mix(t.x, t.y, f.x), f.y); }
 s /= 9.; float nd = length(wp.xz - uNearC.xy); return mix(1., s, uNearC.w > .5 ? smoothstep(uNearC.z * .8, uNearC.z, nd) : 1.); }`;
const lightsBegin = THREE.ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/, '$1');
// Patch any lit material into the world: far shadows, aerial perspective, brushwork
export function W(m, { brush = .22, scale = .22, fog = true, extraV = '', extraF = '', color = '', emis = '', pars = '', parsV = '', far = true, key = '', uniforms, out = '', normal = '' } = {}) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); for (const k in U) s.uniforms[k] = U[k]; if (uniforms) Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uTime;\n' + parsV).replace('#include <project_vertex>', `${extraV}\n#include <project_vertex>\n vec4 wpP = vec4(transformed, 1.);\n #ifdef USE_INSTANCING\n wpP = instanceMatrix * wpP;\n #endif\n vWP = (modelMatrix * wpP).xyz; vec3 wnN = normal;\n #ifdef USE_INSTANCING\n wnN = mat3(instanceMatrix) * wnN;\n #endif\n vWN = normalize(mat3(modelMatrix) * wnN);`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D uDetail;' + FOG + (far ? FARSH : '') + pars);
    if (far && f.includes('#include <lights_fragment_begin>')) f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= farShadow(vWP, vWN);'));
    let c = ''; if (brush) c += `{ vec3 an = abs(vWN); vec2 bu = an.y > .6 ? vWP.xz : (an.x > an.z ? vWP.zy : vWP.xy); vec4 bt = texture2D(uDetail, bu * ${scale.toFixed(3)}); vec4 b2 = texture2D(uDetail, bu.yx * ${(scale * .23).toFixed(3)} + .37); float br = (bt.r * .5 + bt.b * .5 - .5) + (b2.b - .5) * .9; diffuseColor.rgb *= 1. + br * ${brush.toFixed(3)} * 1.6; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.86, .94, 1.14), clamp(-br * ${(brush * 2.2).toFixed(3)}, 0., .6)); }`; f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + color + '\n' + c + '\n' + extraF); if (emis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emis); if (normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal);
    f = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + out + (fog ? '\n gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vWP);' : '')).replace('#include <fog_fragment>', '');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'W' + brush + scale + fog + far + key + (prev ? prev.toString().length + m.type : ''); return m;
}

// ------------------------------------------------------------------ post
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const sm = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vUv;\n' + frag });
export class Post {
  constructor(r) {
    this.r = r; this.w = this.h = 0; this.samples = 4; this.bloomOn = true;
    this.down = sm(`uniform sampler2D t; uniform vec2 px; uniform float first, thr; void main(){ vec3 a = texture2D(t, vUv + px*vec2(-1.,-1.)).rgb, b = texture2D(t, vUv + px*vec2(1.,-1.)).rgb, c = texture2D(t, vUv + px*vec2(-1.,1.)).rgb, d = texture2D(t, vUv + px*vec2(1.,1.)).rgb, e = texture2D(t, vUv).rgb; if(first>.5){ a/=1.+max(a.r,max(a.g,a.b)); b/=1.+max(b.r,max(b.g,b.b)); c/=1.+max(c.r,max(c.g,c.b)); d/=1.+max(d.r,max(d.g,d.b)); e/=1.+max(e.r,max(e.g,e.b)); vec3 s=(a+b+c+d)*.2+e*.2; s = s/max(.0001,1.-max(s.r,max(s.g,s.b))); float l = max(s.r,max(s.g,s.b)); s *= clamp((l-thr)/max(l,.001),0.,1.); gl_FragColor = vec4(min(s, vec3(12.)),1.); } else gl_FragColor = vec4((a+b+c+d)*.2+e*.2,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, thr: { value: 1. } });
    this.up = sm(`uniform sampler2D t, b; uniform vec2 px; uniform float k; void main(){ vec3 s = vec3(0.); s += texture2D(t, vUv + px*vec2(-1.,0.)).rgb*2.; s += texture2D(t, vUv + px*vec2(1.,0.)).rgb*2.; s += texture2D(t, vUv + px*vec2(0.,1.)).rgb*2.; s += texture2D(t, vUv + px*vec2(0.,-1.)).rgb*2.; s += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px*vec2(1.,-1.)).rgb + texture2D(t, vUv + px*vec2(-1.,1.)).rgb; gl_FragColor = vec4(s/12.*k + texture2D(b, vUv).rgb, 1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .8 } });
    this.final = sm(`uniform sampler2D t, bl; uniform float bloom, expo, sat, vig, contrast, fxaa, uT; uniform vec3 lift, gain; uniform vec2 px; uniform vec4 v0, v1; uniform vec4 s0, s1;
      vec3 tone(vec3 x){ x *= expo; vec3 a = x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); vec3 b = x/(1.+max(x.r,max(x.g,x.b))*.62); b = b*1.12; return clamp(mix(a, b, .55), 0., 1.); }
      vec3 smp(vec2 uv){ return texture2D(t, uv).rgb; }
      vec3 aa(vec2 uv){ vec3 c = smp(uv); if(fxaa<.5) return c; vec3 L = vec3(.3,.59,.11); vec3 nw=smp(uv+px*vec2(-1.,-1.)), ne=smp(uv+px*vec2(1.,-1.)), sw=smp(uv+px*vec2(-1.,1.)), se=smp(uv+px*vec2(1.,1.)); float a=dot(min(nw,vec3(4.)),L), b=dot(min(ne,vec3(4.)),L), d=dot(min(sw,vec3(4.)),L), e=dot(min(se,vec3(4.)),L), m=dot(min(c,vec3(4.)),L); float mn=min(m,min(min(a,b),min(d,e))), mx=max(m,max(max(a,b),max(d,e))); if(mx-mn < max(.05, mx*.12)) return c; vec2 dir = vec2(-((a+b)-(d+e)), (a+d)-(b+e)); float rd = max((a+b+d+e)*.03, .008), rc = 1./(min(abs(dir.x),abs(dir.y))+rd); dir = clamp(dir*rc, -6., 6.)*px; return .5*(smp(uv+dir*(1./3.-.5))+smp(uv+dir*(2./3.-.5))); }
      void main(){ vec4 vp = (vUv.x >= v1.x && vUv.y >= v1.y && vUv.x < v1.x+v1.z && vUv.y < v1.y+v1.w && v1.z > 0.) ? v1 : v0; vec4 s = vp == v1 && v1.z > 0. ? s1 : s0; vec2 q = (vUv - vp.xy)/vp.zw; vec2 d = q - vec2(.5, s.w); float asp = vp.z/vp.w; float r2 = dot(d*vec2(1.,.8), d*vec2(1.,.8)); vec3 c;
        float amt = s.x * smoothstep(.055, .34, r2); if(amt > .002){ c = vec3(0.); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<7;i++){ float k = (float(i)+n)/7.; vec2 u = vec2(.5, s.w) + d*(1. - k*amt); c += min(smp(clamp(vp.xy + u*vp.zw, vp.xy+.001, vp.xy+vp.zw-.001)), vec3(8.)); } c /= 7.; } else c = aa(vUv);
        c += texture2D(bl, vUv).rgb * bloom; c += vec3(1.,.72,.36)*s.y*smoothstep(.10,.42,r2)*.35; c = tone(c); float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat); c = c*gain + lift*(1.-c); c = mix(c, c*c*(3.-2.*c), contrast); c *= 1. - vig*smoothstep(.12,.62,r2); c = mix(c, vec3(dot(c, vec3(.33)))*.8, s.z);
        c = mix(12.92*c, 1.055*pow(max(c, vec3(.0)), vec3(1./2.4)) - .055, step(.0031308, c)); float g = fract(sin(dot(gl_FragCoord.xy + uT, vec2(41.3,289.1)))*45758.5453)-.5; gl_FragColor = vec4(c + g*.012, 1.); }`, { t: { value: null }, bl: { value: null }, bloom: { value: .5 }, expo: { value: 1 }, sat: { value: 1.08 }, vig: { value: .28 }, contrast: { value: .25 }, fxaa: { value: 0 }, uT: { value: 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, px: { value: new THREE.Vector2() }, v0: { value: new THREE.Vector4(0, 0, 1, 1) }, v1: { value: new THREE.Vector4(0, 0, 0, 0) }, s0: { value: new THREE.Vector4(0, 0, 0, .52) }, s1: { value: new THREE.Vector4(0, 0, 0, .52) } });
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
  }
  size(w, h, samples, bloom) {
    if (w === this.w && h === this.h && samples === this.samples && bloom === this.bloomOn && this.rt) return; this.dispose(true); this.w = w; this.h = h; this.samples = samples; this.bloomOn = bloom;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthBuffer: true }); this.mips = []; if (bloom) { let a = w >> 1, b = h >> 1; for (let i = 0; i < 5 && a > 8 && b > 8; i++) { const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.mips.push({ d: new THREE.WebGLRenderTarget(a, b, o), u: new THREE.WebGLRenderTarget(a, b, o), w: a, h: b }); a >>= 1; b >>= 1; } }
  }
  pass(m, target) { quad.material = m; this.r.setRenderTarget(target); this.r.render(qScene, qCam); }
  finish(time) {
    const f = this.final.uniforms, r = this.r; r.setScissorTest(false); r.setViewport(0, 0, this.outW, this.outH);
    if (this.bloomOn && this.mips.length) { let src = this.rt.texture, sw = this.w, sh = this.h; const d = this.down.uniforms, u = this.up.uniforms; this.mips.forEach((m, i) => { d.t.value = src; d.px.value.set(1 / sw, 1 / sh); d.first.value = i ? 0 : 1; this.pass(this.down, m.d); src = m.d.texture; sw = m.w; sh = m.h; }); let last = this.mips[this.mips.length - 1].d; for (let i = this.mips.length - 2; i >= 0; i--) { const m = this.mips[i]; u.t.value = last.texture; u.b.value = m.d.texture; u.px.value.set(1 / this.mips[i + 1].w, 1 / this.mips[i + 1].h); this.pass(this.up, m.u); last = m.u; } f.bl.value = last.texture; } else f.bl.value = this.black;
    f.t.value = this.rt.texture; f.px.value.set(1 / this.w, 1 / this.h); f.fxaa.value = this.samples ? 0 : 1; f.uT.value = (time * 60 | 0) % 97; r.setRenderTarget(null); quad.material = this.final; r.render(qScene, qCam);
  }
  dispose(keep) { this.rt?.dispose(); this.mips?.forEach(m => { m.d.dispose(); m.u.dispose(); }); this.rt = null; this.mips = []; if (!keep) { this.down.dispose(); this.up.dispose(); this.final.dispose(); } }
}

// ------------------------------------------------------------------ whole-level static shadow
export function bakeFarShadow(r, scene, sunDir, bounds, size) {
  const c = new THREE.Vector3((bounds.x0 + bounds.x1) / 2, 0, (bounds.z0 + bounds.z1) / 2), R = Math.max(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0) * .56; const cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, 2600); cam.position.copy(c).addScaledVector(sunDir, 1300); cam.up.set(0, 0, 1); cam.lookAt(c); cam.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType), depthBuffer: true, format: THREE.RedFormat }); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), cut = new Map(), hid = []; const swap = [];
  scene.traverse(o => { if (!o.isMesh && !o.isInstancedMesh || !o.visible) { if (o.isSprite || o.isPoints || o.isLine) { hid.push(o); } return; } if (!o.userData.static || o.userData.noShadow) { hid.push(o); return; } let m = mat; if (o.material.alphaTest > 0 && o.material.map) { m = cut.get(o.material.map); if (!m) cut.set(o.material.map, m = new THREE.MeshBasicMaterial({ map: o.material.map, alphaTest: o.material.alphaTest, side: THREE.DoubleSide, colorWrite: false })); } swap.push([o, o.material]); o.material = m; });
  const vis = hid.map(o => o.visible); hid.forEach(o => o.visible = false); const old = r.shadowMap.enabled; r.shadowMap.enabled = false; const bg = scene.background; scene.background = null; r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(null); scene.background = bg; r.shadowMap.enabled = old; swap.forEach(([o, m]) => o.material = m); hid.forEach((o, i) => o.visible = vis[i]); mat.dispose(); cut.forEach(m => m.dispose());
  U.uFarSh.value = rt.depthTexture; U.uFarM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uFarOn.value = 1; return rt;
}

// ------------------------------------------------------------------ planar mirror (sea, wet road)
export class Mirror {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.rt = null; this.n = new THREE.Vector3(0, 1, 0); this.p = new THREE.Vector3(); this.plane = new THREE.Plane(); }
  size(w, h) { w = Math.max(64, w | 0); h = Math.max(64, h | 0); if (this.rt && this.rt.width === w && this.rt.height === h) return; this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); }
  render(r, scene, cam, n, p, hide) {
    const M = this.cam, refl = (v, d) => v.addScaledVector(n, -2 * (v.dot(n) - d)); const D = n.dot(p); const pos = cam.position.clone(), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); if (pos.dot(n) - D < .05) return false;
    refl(pos, D); refl(fwd, 0); refl(up, 0); M.position.copy(pos); M.up.copy(up); M.lookAt(pos.clone().add(fwd)); M.projectionMatrix.copy(cam.projectionMatrix); M.updateMatrixWorld(); 
    // oblique near plane so nothing under the surface leaks in
    const pl = this.plane.setFromNormalAndCoplanarPoint(n, p); pl.applyMatrix4(M.matrixWorldInverse); const c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = M.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; M.projectionMatrixInverse.copy(M.projectionMatrix).invert();
    const v = hide.map(o => o.visible); hide.forEach(o => o.visible = false); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const old = U.uReflOn.value; U.uReflOn.value = 0; r.setRenderTarget(this.rt); r.clear(); r.render(scene, M); r.setRenderTarget(null); U.uReflOn.value = old; r.shadowMap.autoUpdate = au; hide.forEach((o, i) => o.visible = v[i]); U.uRefl.value = this.rt.texture; return true;
  }
  dispose() { this.rt?.dispose(); this.rt = null; }
}
