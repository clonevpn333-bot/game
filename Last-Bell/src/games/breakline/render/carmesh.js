// Turns a body description into draw calls, and keeps wheels, lamps and livery alive.
import * as THREE from 'three';
import { buildBody, buildWheel, buildCaliper, WHEEL_STYLE, CALIPER } from '../cars/bodies.js';
import { carById } from '../cars/specs.js';
import { liveryTexture, NUMPOS } from './livery.js';
import { geoKey } from '../cars/mods.js';
import { W, U } from './gfx.js';

const cache = new Map();
const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('mr', new THREE.BufferAttribute(new Float32Array(b.m), 3)); g.setIndex(b.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(b.i), 1) : new THREE.BufferAttribute(new Uint16Array(b.i), 1)); g.computeBoundingSphere(); return g; };
export function carGeometry(id, q, mods) {
  const k = id + q + geoKey(mods); let c = cache.get(k); if (c) { cache.delete(k); cache.set(k, c); return c; } const body = buildBody(id, q, mods), st = WHEEL_STYLE[mods?.rim && mods.rim !== 'stock' ? mods.rim : id], A = body.wheel;
  if (cache.size > 26) { const [ok, ov] = cache.entries().next().value; if (!ov.used) { for (const n in ov) ov[n]?.dispose?.(); cache.delete(ok); } }
  c = { paint: geo(body.bag.paint), trim: geo(body.bag.trim), glass: geo(body.bag.glass), lamp: geo(body.bag.lamp), wheelF: geo(buildWheel(st, A.r, A.w, q === 0)), wheelR: A.wr ? geo(buildWheel(st, A.rr || A.r, A.wr, q === 0)) : null, cal: q ? geo(buildCaliper(A.r, CALIPER[id])) : null, A, meta: body.meta };
  cache.set(k, c); return c;
}
export function disposeCars() { for (const c of cache.values()) for (const k in c) c[k]?.dispose?.(); cache.clear(); }

// ---- shared shader patches
const MR = { vertex: s => s.replace('#include <common>', '#include <common>\nattribute vec3 mr; varying vec3 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR = mr;') };
export function trimMaterial(env) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1 }); m.userData.heat = { value: 0 }; m.userData.wheelCol = { value: new THREE.Vector4(0, 0, 0, 0) }; m.userData.tyre = { value: new THREE.Color(0, 0, 0) };
  m.onBeforeCompile = s => { s.uniforms.uHeat = m.userData.heat; s.uniforms.uWheel = m.userData.wheelCol; s.uniforms.uTyre = m.userData.tyre; s.vertexShader = MR.vertex(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; uniform float uHeat; uniform vec4 uWheel; uniform vec3 uTyre;').replace('#include <color_fragment>', '#include <color_fragment>\n if(uWheel.a>.5 && vMR.x>.05 && vMR.z<1.5) diffuseColor.rgb = uWheel.rgb * mix(1., .9, vMR.y); if(vMR.x<.01 && abs(vMR.y-.8)<.004) diffuseColor.rgb = max(diffuseColor.rgb, uTyre);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.x;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(vMR.z>1.5) totalEmissiveRadiance += vec3(1.6,.28,.05)*uHeat*uHeat;'); }; return m;
}
export function glassMaterial(tint) {
  const T = new THREE.Vector4(0, 0, 0, 0); if (tint) { const c = new THREE.Color(tint[0]); T.set(c.r, c.g, c.b, tint[1]); }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .03, transparent: true, depthWrite: false, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => { s.uniforms.uTint = { value: T }; s.vertexShader = MR.vertex(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; uniform vec4 uTint;').replace('#include <opaque_fragment>', `float gA = vMR.z; if(uTint.a>.01 && gA>.3){ diffuseColor.rgb = uTint.rgb; gA = uTint.a; } vec3 refl = reflectedLight.indirectSpecular + reflectedLight.directSpecular; float fz = pow(1.-abs(dot(normalize(vViewPosition), normal)), 4.); vec3 g = diffuseColor.rgb*.35*gA + refl*(1.2+2.2*fz); float a = clamp(gA*.9 + fz*.35 + dot(refl, vec3(.4))*.9, 0., .97); gl_FragColor = vec4(g / max(a, .001), a);`); }; return m;
}
export function lampMaterial(head) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }); m.userData.lv = { value: [.9, .55, .35, .55, .8] }; const hc = { value: new THREE.Color(head || '#ffffff') };
  m.onBeforeCompile = s => { s.uniforms.uLv = m.userData.lv; s.uniforms.uHead = hc; s.vertexShader = MR.vertex(s.vertexShader).replace('varying vec3 vMR;', 'varying vec3 vMR; varying vec3 vP;').replace('vMR = mr;', 'vMR = mr; vP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; varying vec3 vP; uniform float uLv[5]; uniform vec3 uHead;').replace('#include <opaque_fragment>', `int id = int(vMR.z+.5); float lv = uLv[0]; if(id==1) lv=uLv[1]; if(id==2) lv=uLv[2]; if(id==3) lv=uLv[3]; if(id==4) lv=uLv[4];
    vec2 q = fract(vec2(vP.x*(id==0?0.:1.)+vP.z, vP.y)*46.)-.5; float facet = id==0||id==4 ? 1. : .72+.5*smoothstep(.5,.0,length(q)); outgoingLight = diffuseColor.rgb*facet*lv; if(id==0||id==4) outgoingLight *= uHead; outgoingLight += vec3(1.,.75,.55)*max(0., lv-1.6)*.22*diffuseColor.r; gl_FragColor = vec4(outgoingLight, 1.);`); }; return m;
}
const FIN = { gloss: [.0, .42, 1, .03], metal: [.6, .34, 1, .04], pearl: [.25, .36, 1, .03], candy: [.8, .22, 1, .02], satin: [.35, .46, .25, .4], matte: [.05, .78, 0, .5], chrome: [1, .04, 1, .02], flip: [.55, .30, 1, .03], hammer: [.95, .42, 0, .3], flake: [.5, .34, 1, .03], glow: [.1, .45, 1, .05] };
export function paintMaterial(hex, livery, id, finish) {
  const met = { alder: .45, pip: .05, marshal: .55, kestrel: .12, vela: .85, comet: .30 }[id] ?? .3, F = FIN[finish] || [met, .36, 1, .035];
  const m = new THREE.MeshPhysicalMaterial({ color: hex, metalness: F[0], roughness: F[1], clearcoat: F[2], clearcoatRoughness: F[3], envMapIntensity: 1.0 }); m.userData.u = { uLiv: { value: livery }, uNum: { value: new THREE.Vector3(...NUMPOS[id]) }, uFin: { value: { pearl: 1, candy: 2, flip: 3, hammer: 4, flake: 5, glow: 6 }[finish] || 0 }, uEdge: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLP; varying vec3 vLN; uniform sampler2D uLiv; uniform vec3 uNum; uniform float uEdge; uniform int uFin;
      float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yzx+33.33); return fract((p.x+p.y)*p.z); }`).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 uvS = vec2(.5 + vLP.z/5.2, .5 + vLP.y/3.2); vec2 uvT = vec2(.5 - vLP.z/5.2, .5*(.5 + vLP.x/2.2)); vec3 an = abs(vLN); float facing = abs(dot(normalize(vViewPosition), normalize(vNormal)));
      if(uFin==1) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.86,.96), .45*pow(1.-facing, 1.6)); if(uFin==2) diffuseColor.rgb *= mix(.55, 1.35, facing); if(uFin==3) { vec3 a = diffuseColor.rgb; vec3 b = a.brg*1.1+.03; vec3 c2 = a.gbr*1.1+.03; diffuseColor.rgb = mix(c2, mix(b, a, smoothstep(.45,.95,facing)), smoothstep(.12,.55,facing)); }
      if(uFin==4) { float n = h31(floor(vLP*vec3(34.,34.,34.))); diffuseColor.rgb = mix(vec3(.42,.43,.45), diffuseColor.rgb, .25) * (.78+.4*n); } if(uFin==5) { float n = h31(floor(vLP*260.)); diffuseColor.rgb += step(.93, n)*vec3(.55)*(.4+facing); }
      vec4 dec = an.y > .62 ? texture2D(uLiv, uvT) : (an.z > .75 && an.x < .45 ? vec4(0.) : texture2D(uLiv, uvS));
      if (vLP.y > 1.14 && an.y <= .62) dec = vec4(0.); vec2 nq = vec2(-sign(vLP.x)*(vLP.z-uNum.x), vLP.y-uNum.y)/uNum.z; if (an.x > .5 && abs(nq.x) < .5 && abs(nq.y) < .29) { vec4 nn = texture2D(uLiv, vec2(.125 + nq.x*.25, 1. - .0723 + nq.y*.25)); dec = mix(dec, vec4(nn.rgb, 1.), nn.a); }
      diffuseColor.rgb = mix(diffuseColor.rgb, dec.rgb, dec.a);`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1. - dec.a*.85;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(uFin==6) totalEmissiveRadiance += diffuseColor.rgb*(.55+.8*dec.a); totalEmissiveRadiance += vec3(1.,.85,.5)*uEdge*pow(1.-facing, 3.);'); }; return m;
}
const TINT = { clear: ['#c9d6dc', .16], dark: ['#020303', .93], blue: ['#1d5fae', .55], green: ['#2f6b4e', .5], amber: ['#b5701a', .55], rose: ['#c0466e', .5], violet: ['#5b2fa8', .6], mirror: ['#aab4be', .97] };

export class CarMesh {
  constructor({ id, paint, num, wheel, mods, q = 1, world = false }) {
    mods = mods || {}; this.id = id; this.mods = mods; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); const spec = carById(id), G = carGeometry(id, q, mods); this.G = G; G.used = (G.used || 0) + 1; this.spec = spec; this.q = q; this.world = world;
    const col = this.col = mods.paint || paint || spec.color; this.liv = liveryTexture(id, col, mods.num ?? num ?? spec.num, mods.livery, mods.livCol, q > 0);
    const w8 = m => world ? W(m, { brush: 0, key: 'car' }) : m; this.mats = { paint: w8(paintMaterial(col, this.liv, id, mods.finish)), trim: w8(trimMaterial()), glass: w8(glassMaterial(TINT[mods.tint])), lamp: lampMaterial(mods.head) }; this.heat = this.mats.trim.userData.heat; this.lv = this.mats.lamp.userData.lv;
    const rc = mods.rimCol || wheel; this.mats.wheel = w8(trimMaterial()); this.mats.wheel.userData.heat = this.heat; if (rc) { const c = new THREE.Color(rc); this.mats.wheel.userData.wheelCol.value.set(c.r, c.g, c.b, 1); } if (mods.tyreCol) this.mats.wheel.userData.tyre.value.set(mods.tyreCol);
    this.parts = {}; for (const k of ['paint', 'trim', 'glass', 'lamp']) { const m = new THREE.Mesh(G[k], this.mats[k]); m.castShadow = k === 'paint' || k === 'trim' && q > 0; m.receiveShadow = k !== 'glass' && k !== 'lamp'; if (k === 'glass') m.renderOrder = 4; this.body.add(m); this.parts[k] = m; }
    const A = G.A; this.size = 1 + (mods.size || 0) * .07; this.ride = (mods.ride || 0) * .055; this.poke = (mods.poke || 0) * .035; this.rake = (mods.rake || 0) * .018; this.camber = (mods.camber || 0) * .16; this.wheels = [];
    for (let i = 0; i < 4; i++) { const fr = i < 2, side = i & 1 ? -1 : 1, piv = new THREE.Group(), tilt = new THREE.Group(), roll = new THREE.Group(), w = new THREE.Mesh(fr || !G.wheelR ? G.wheelF : G.wheelR, this.mats.wheel); w.castShadow = q > 0; if (side < 0) w.rotation.y = Math.PI; roll.add(w); tilt.add(roll); piv.add(tilt); tilt.rotation.z = -side * -this.camber; tilt.scale.set(1, this.size, this.size); const R = (fr ? A.r : A.rr || A.r); piv.position.set(side * (A.track + this.poke), R * this.size, fr ? A.zf : A.zr); if (G.cal && q > 1) { if (mods.calCol && !this.calMat) this.calMat = new THREE.MeshStandardMaterial({ color: mods.calCol, roughness: .4 }); const c = new THREE.Mesh(G.cal, this.calMat || this.mats.trim); if (side < 0) c.rotation.y = Math.PI; tilt.add(c); } this.g.add(piv); this.wheels.push({ piv, roll, y: piv.position.y, side, fr }); }
    if (mods.under) { const c = new THREE.Color(mods.under); this.glow = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 5.8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: c }, k: { value: 1 }, t: { value: 0 }, m: { value: { pulse: 1, speed: 2, rainbow: 3, chase: 4 }[mods.underFx] || 0 }, v: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k, t, v; uniform int m; void main(){ vec2 q = abs(u)*vec2(1.65,2.9); vec2 d = max(q-vec2(.70,2.0),0.); float a = exp(-dot(d,d)*7.); vec3 col = c; if(m==1) a *= .55+.45*sin(t*4.); if(m==2) a *= .25+v; if(m==3) col = .5+.5*cos(6.283*(u.y*.35+t*.35+vec3(0.,.33,.67))); if(m==4) a *= .35+.9*pow(.5+.5*sin(u.y*5.-t*9.),3.); gl_FragColor = vec4(col*a*k*1.5, a); }' })); this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = .025; this.glow.renderOrder = 2; this.g.add(this.glow); }
  }
  setLOD(far) { if (this._far === far) return; this._far = far; const G = far ? (this._g0 || (this._g0 = carGeometry(this.id, 0, this.mods))) : this.G; G.used = 1; for (const k in this.parts) this.parts[k].geometry = G[k]; for (const w of this.wheels) w.roll.children[0].geometry = w.fr || !G.wheelR ? G.wheelF : G.wheelR; }
  // wheel hop is in body space so the shell visibly moves over planted tyres
  pose(o) {
    const { x, y, z, h, pitch, roll, steer, spin, wy } = o; this.g.position.set(x, y, z); this.g.rotation.set(0, h, 0); this.body.rotation.set(pitch + this.rake, 0, roll, 'YXZ'); this.body.position.y = this.ride + (this.size - 1) * .32; const A = this.G.A, sp = Math.sin(pitch), sr = Math.sin(roll);
    for (let i = 0; i < 4; i++) { const w = this.wheels[i], zz = w.fr ? A.zf : A.zr, xx = w.side * A.track; w.piv.position.y = w.y - sp * zz + sr * xx + Math.max(-.07, Math.min(.09, wy ? wy[w.side > 0 ? (w.fr ? 0 : 2) : (w.fr ? 1 : 3)] : 0)); w.piv.rotation.set(0, w.fr ? -steer : 0, 0); w.roll.rotation.x = spin[w.fr ? 0 : 1]; }
  }
  tick(t, speed = 0, boost = 0) { if (this.glow) { const u = this.glow.material.uniforms; u.t.value = t; u.v.value = Math.min(1, speed / 50); } this.mats.paint.userData.u.uEdge.value = boost; }
  lights({ head = 0, brake = 0, amber = 0, reverse = 0 }) { const v = this.lv.value; v[0] = head ? 7 : 1.5; v[1] = .55 + (head ? .9 : 0) + brake * 5; v[2] = .6 + (head ? .8 : 0) + amber * 3; v[3] = .6 + reverse * 4; v[4] = head ? 5 : 1.1; }
  dispose() { for (const k in this.mats) this.mats[k].dispose(); this.calMat?.dispose(); if (this.glow) { this.glow.geometry.dispose(); this.glow.material.dispose(); } this.G.used = 0; if (this._g0) this._g0.used = 0; this.liv.dispose(); this.g.removeFromParent(); }
}
