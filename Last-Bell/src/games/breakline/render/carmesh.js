// Turns a body description into draw calls, and keeps wheels, lamps and livery alive.
import * as THREE from 'three';
import { buildBody, buildWheel, buildCaliper, WHEEL_STYLE, CALIPER } from '../cars/bodies.js';
import { carById } from '../cars/specs.js';
import { liveryTexture, NUMPOS } from './livery.js';

const cache = new Map();
const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('mr', new THREE.BufferAttribute(new Float32Array(b.m), 3)); g.setIndex(b.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(b.i), 1) : new THREE.BufferAttribute(new Uint16Array(b.i), 1)); g.computeBoundingSphere(); return g; };
export function carGeometry(id, q) {
  const k = id + q; let c = cache.get(k); if (c) return c; const body = buildBody(id, q), st = WHEEL_STYLE[id], A = body.wheel;
  c = { paint: geo(body.bag.paint), trim: geo(body.bag.trim), glass: geo(body.bag.glass), lamp: geo(body.bag.lamp), wheelF: geo(buildWheel(st, A.r, A.w, q === 0)), wheelR: A.wr ? geo(buildWheel(st, A.rr || A.r, A.wr, q === 0)) : null, cal: q ? geo(buildCaliper(A.r, CALIPER[id])) : null, A, meta: body.meta };
  cache.set(k, c); return c;
}
export function disposeCars() { for (const c of cache.values()) for (const k in c) c[k]?.dispose?.(); cache.clear(); }

// ---- shared shader patches
const MR = { vertex: s => s.replace('#include <common>', '#include <common>\nattribute vec3 mr; varying vec3 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR = mr;') };
export function trimMaterial(env) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1 }); m.userData.heat = { value: 0 }; m.userData.wheelCol = { value: new THREE.Vector4(0, 0, 0, 0) };
  m.onBeforeCompile = s => { s.uniforms.uHeat = m.userData.heat; s.uniforms.uWheel = m.userData.wheelCol; s.vertexShader = MR.vertex(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; uniform float uHeat; uniform vec4 uWheel;').replace('#include <color_fragment>', '#include <color_fragment>\n if(uWheel.a>.5 && vMR.x>.05 && vMR.z<1.5) diffuseColor.rgb = uWheel.rgb * mix(1., .9, vMR.y);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.x;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(vMR.z>1.5) totalEmissiveRadiance += vec3(1.6,.28,.05)*uHeat*uHeat;'); }; return m;
}
export function glassMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .03, transparent: true, depthWrite: false, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => { s.vertexShader = MR.vertex(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR;').replace('#include <opaque_fragment>', `float gA = vMR.z; vec3 refl = reflectedLight.indirectSpecular + reflectedLight.directSpecular; float fz = pow(1.-abs(dot(normalize(vViewPosition), normal)), 4.); vec3 g = diffuseColor.rgb*.35*gA + refl*(1.2+2.2*fz); float a = clamp(gA*.9 + fz*.35 + dot(refl, vec3(.4))*.9, 0., .97); gl_FragColor = vec4(g / max(a, .001), a);`); }; return m;
}
export function lampMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }); m.userData.lv = { value: [.9, .55, .35, .55, .8] };
  m.onBeforeCompile = s => { s.uniforms.uLv = m.userData.lv; s.vertexShader = MR.vertex(s.vertexShader).replace('varying vec3 vMR;', 'varying vec3 vMR; varying vec3 vP;').replace('vMR = mr;', 'vMR = mr; vP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; varying vec3 vP; uniform float uLv[5];').replace('#include <opaque_fragment>', `int id = int(vMR.z+.5); float lv = uLv[0]; if(id==1) lv=uLv[1]; if(id==2) lv=uLv[2]; if(id==3) lv=uLv[3]; if(id==4) lv=uLv[4];
    vec2 q = fract(vec2(vP.x*(id==0?0.:1.)+vP.z, vP.y)*46.)-.5; float facet = id==0||id==4 ? 1. : .72+.5*smoothstep(.5,.0,length(q)); outgoingLight = diffuseColor.rgb*facet*lv; outgoingLight += vec3(1.,.75,.55)*max(0., lv-1.6)*.22*diffuseColor.r; gl_FragColor = vec4(outgoingLight, 1.);`); }; return m;
}
export function paintMaterial(hex, livery, id) {
  const met = { alder: .45, pip: .05, marshal: .55, kestrel: .12, vela: .85, comet: .30 }[id] ?? .3;
  const m = new THREE.MeshPhysicalMaterial({ color: hex, metalness: met, roughness: .38, clearcoat: 1, clearcoatRoughness: .035, envMapIntensity: 1.0 }); m.userData.u = { uLiv: { value: livery }, uNum: { value: new THREE.Vector3(...NUMPOS[id]) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN; uniform sampler2D uLiv; uniform vec3 uNum;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 uvS = vec2(.5 + vLP.z/5.2, .5 + vLP.y/3.2); vec2 uvT = vec2(.5 - vLP.z/5.2, .5*(.5 + vLP.x/2.2)); vec3 an = abs(vLN);
      vec4 dec = an.y > .62 ? texture2D(uLiv, uvT) : (an.z > .75 && an.x < .45 ? vec4(0.) : texture2D(uLiv, uvS)); if (vLP.y > 1.14 && an.y <= .62) dec = vec4(0.); vec2 nq = vec2(-sign(vLP.x)*(vLP.z-uNum.x), vLP.y-uNum.y)/uNum.z; if (an.x > .5 && abs(nq.x) < .5 && abs(nq.y) < .29) { vec4 nn = texture2D(uLiv, vec2(.125 + nq.x*.25, 1. - .0723 + nq.y*.25)); dec = mix(dec, vec4(nn.rgb, 1.), nn.a); }
      diffuseColor.rgb = mix(diffuseColor.rgb, dec.rgb, dec.a);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1. - dec.a;'); }; return m;
}

export class CarMesh {
  constructor({ id, paint, num, wheel, stripe = 0, q = 1, shared }) {
    this.id = id; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.shared = shared; const spec = carById(id), G = carGeometry(id, q); this.G = G; this.spec = spec; this.q = q;
    const col = paint || spec.color; this.liv = liveryTexture(id, col, num ?? spec.num, stripe); this.mats = { paint: paintMaterial(col, this.liv, id), trim: trimMaterial(), glass: glassMaterial(), lamp: lampMaterial() }; this.heat = this.mats.trim.userData.heat; this.lv = this.mats.lamp.userData.lv;
    if (wheel) { this.mats.wheel = trimMaterial(); this.mats.wheel.userData.heat = this.heat; const c = new THREE.Color(wheel); this.mats.wheel.userData.wheelCol.value.set(c.r, c.g, c.b, 1); } else this.mats.wheel = this.mats.trim;
    this.parts = {}; for (const k of ['paint', 'trim', 'glass', 'lamp']) { const m = new THREE.Mesh(G[k], this.mats[k]); m.castShadow = k === 'paint' || k === 'trim' && q > 0; m.receiveShadow = k !== 'glass' && k !== 'lamp'; if (k === 'glass') m.renderOrder = 4; this.body.add(m); this.parts[k] = m; }
    this.wheels = []; const A = G.A; for (let i = 0; i < 4; i++) { const fr = i < 2, side = i & 1 ? -1 : 1, piv = new THREE.Group(), roll = new THREE.Group(), w = new THREE.Mesh(fr || !G.wheelR ? G.wheelF : G.wheelR, this.mats.wheel); w.castShadow = q > 0; if (side < 0) w.rotation.y = Math.PI; roll.add(w); piv.add(roll); piv.position.set(side * A.track, fr ? A.r : A.rr || A.r, fr ? A.zf : A.zr); if (G.cal && q > 1) { const c = new THREE.Mesh(G.cal, this.mats.trim); if (side < 0) c.rotation.y = Math.PI; c.rotation.x = side < 0 ? 0 : 0; piv.add(c); } this.g.add(piv); this.wheels.push({ piv, roll, y: piv.position.y, side, fr }); }
    this.low = null;
  }
  setLOD(far) { const G = carGeometry(this.id, far ? 0 : this.q); if (this._far === far) return; this._far = far; for (const k in this.parts) this.parts[k].geometry = G[k]; for (const w of this.wheels) { w.roll.children[0].geometry = w.fr || !G.wheelR ? G.wheelF : G.wheelR; } }
  // wheel hop is in body space so the shell visibly moves over planted tyres
  pose(o) {
    const { x, y, z, h, pitch, roll, steer, spin, wy } = o; this.g.position.set(x, y, z); this.g.rotation.set(0, h, 0); this.body.rotation.set(pitch, 0, roll, 'YXZ'); const A = this.G.A, sp = Math.sin(pitch), sr = Math.sin(roll);
    for (let i = 0; i < 4; i++) { const w = this.wheels[i], zz = w.fr ? A.zf : A.zr, xx = w.side * A.track; w.piv.position.y = w.y - sp * zz + sr * xx + Math.max(-.07, Math.min(.09, wy ? wy[w.side > 0 ? (w.fr ? 0 : 2) : (w.fr ? 1 : 3)] : 0)); w.piv.rotation.set(0, w.fr ? -steer : 0, 0); w.roll.rotation.x = spin[w.fr ? 0 : 1]; }
  }
  lights({ head = 0, brake = 0, amber = 0, reverse = 0 }) { const v = this.lv.value; v[0] = head ? 7 : 1.2; v[1] = .55 + (head ? .9 : 0) + brake * 5; v[2] = .5 + (head ? .8 : 0) + amber * 3; v[3] = .55 + reverse * 4; v[4] = head ? 5 : .9; }
  setPaint(hex, num, stripe) { this.mats.paint.color.set(hex || this.spec.color); this.liv.dispose(); this.liv = liveryTexture(this.id, hex || this.spec.color, num ?? this.spec.num, stripe); this.mats.paint.userData.u.uLiv.value = this.liv; }
  setWheel(hex) { if (this.mats.wheel === this.mats.trim) { this.mats.wheel = trimMaterial(); this.mats.wheel.userData.heat = this.heat; for (const w of this.wheels) w.roll.children[0].material = this.mats.wheel; } const c = new THREE.Color(hex || '#000'); this.mats.wheel.userData.wheelCol.value.set(c.r, c.g, c.b, hex ? 1 : 0); }
  dispose() { for (const k in this.mats) this.mats[k].dispose(); this.liv.dispose(); this.g.removeFromParent(); }
}
