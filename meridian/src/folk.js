// A room full of people for the price of a few. Each one is a real person from the cast, stood still once and then drawn many times;
// breathing, shifting, turning to look and bowing their heads all happen in the shader, each in their own time.
import { THREE, V, clamp, rnd } from './core.js'; import { make } from './cast.js'; import { polyMat } from './poly.js'; import { U } from './mats.js'; import { act } from './act.js';
const baked = new Map(), dirty = V();
function bake(id, pose, st, doing, as) {
  const key = id + (as || pose); if (baked.has(key)) return baked.get(key); const a = make(id, st); a.pose(pose); a.pos.set(0, 0, 0); a.yaw = 0; doing && doing(a); for (let i = 0; i < 40; i++) a.tick(1 / 30); a.g.updateMatrixWorld(true); const m = a.mesh, s = m.geometry, n = s.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), p = V(), q = V(), nn = s.attributes.normal; m.skeleton.update();
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(s.attributes.position, i); q.fromBufferAttribute(nn, i).multiplyScalar(.01).add(p); m.applyBoneTransform(i, p).applyMatrix4(m.matrixWorld); m.applyBoneTransform(i, q).applyMatrix4(m.matrixWorld); q.sub(p).normalize(); p.toArray(P, i * 3); q.toArray(N, i * 3); }
  const g = new THREE.BufferGeometry(); for (const k of ['color', 'aRM', 'uv', 'aL', 'aE']) g.setAttribute(k, s.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); m.material.dispose(); baked.set(key, g); return g;
}
const u = { uTurn: { value: 0 }, uBow: { value: 0 }, uCheer: { value: 0 } };
const mat = () => { const m = polyMat(), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, u, { uFt: U.time }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aI;attribute vec3 aC;uniform float uFt,uTurn,uBow,uCheer;vec3 fkR(vec3 v,float w){float y=position.y,ph=aI.x*6.283;float g=smoothstep(0.,1.,clamp(uTurn*1.7-aI.x*.7,0.,1.));float hd=smoothstep(1.38*aI.z,1.52*aI.z,y);
float a=aI.y*g+hd*(sin(uFt*.31+ph*3.)*sin(uFt*.13+ph)*.34*(1.-g*.7));float bw=smoothstep(0.,1.,clamp(uBow*2.-aI.x,0.,1.))*max(aI.w,0.);float x=hd*(.42*bw+sin(uFt*.9+ph)*.02)+smoothstep(.95*aI.z,1.2*aI.z,y)*bw*.3;
float yc=mix(1.*aI.z,1.42*aI.z,hd);v.y-=yc*w;v=vec3(v.x,v.y*cos(x)-v.z*sin(x),v.y*sin(x)+v.z*cos(x));v.y+=yc*w;float c=cos(a),n=sin(a);v=vec3(v.x*c+v.z*n,v.y,-v.x*n+v.z*c);
float k=smoothstep(.05,1.5,y);v.x+=w*k*(sin(uFt*.52+ph*2.)*.016+sin(uFt*.21+ph)*.02);v.z+=w*k*sin(uFt*.43+ph*4.)*.01;
if(aI.w<0.){float c2=smoothstep(aI.x*.7,aI.x*.7+.3,uCheer);v.y+=w*c2*max(0.,sin(uFt*(5.5+aI.x*3.)+ph*7.))*.13;v.x+=w*k*c2*sin(uFt*(3.+aI.x*2.)+ph*3.)*.05;}return v;}`)
  .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=fkR(objectNormal,0.);').replace('vBP=position;', 'vBP=position;transformed=fkR(transformed,1.);').replace('#include <color_vertex>', '#include <color_vertex>\n{float kl=aL+.5;bool sk=(kl>7.&&kl<13.)||kl>19.;if(!sk)vColor.rgb*=aC;}'); }; m.customProgramCacheKey = () => 'polyFolk'; return m; };
const TINT = ['#ffffff', '#c8d2dc', '#d8c4a8', '#a8b49c', '#e0b8a4', '#9fa8b8', '#cdbfae'];
// L: [id, pose, x, z, yaw, turnTo] ... turnTo is where they look when everybody turns
export function folk(st, L, o = {}) {
  u.uTurn.value = 0; u.uBow.value = 0; const by = new Map(); for (const p of L) { const k = p[0] + '|' + p[1]; by.has(k) || by.set(k, []); by.get(k).push(p); } const M = o.mat || (folk.m ||= mat()), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), c = new THREE.Color(), out = []; let n = 0;
  for (const [k, P] of by) { const [id, pose] = k.split('|'), g0 = bake(id, pose, st, o.doing?.[pose]), g = new THREE.BufferGeometry(); for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); const I = new Float32Array(P.length * 4), C = new Float32Array(P.length * 3), kid = id.startsWith('townkid'); const m = new THREE.InstancedMesh(g, M, P.length);
    P.forEach(([, , x, z, yaw, tx = 0, tz = -26], i) => { const s = .95 + (n * 37 % 11) / 100; Mx.compose(V(x, st.h(x, z), z), Q.setFromAxisAngle(UP, yaw), dirty.set(s, s, s)); m.setMatrixAt(i, Mx); let d = Math.atan2(tx - x, tz - z) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); I.set([(n * 61 % 97) / 97, d, kid ? .6 : 1, (n * 7 % 5) / 4], i * 4); c.set((o.tint || TINT)[n * 5 % TINT.length]).toArray(C, i * 3); n++; });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); m.castShadow = o.shadow ?? true; m.receiveShadow = true; m.frustumCulled = false; st.add(m); out.push(m); }
  return { list: out, n, turn(v) { u.uTurn.value = clamp(v); }, bow(v) { u.uBow.value = clamp(v); } };
}
// The same people again for a stadium, with the detail taken out that nobody could see from there: points in one small cell of space become one point.
const thinned = new Map();
function thin(g, c, key) {
  if (thinned.has(key)) return thinned.get(key); const P = g.attributes.position, L = g.attributes.aL, n = P.count, cell = new Map(), id = new Int32Array(n), sum = [];
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / c) + ',' + Math.round(P.getY(i) / c) + ',' + Math.round(P.getZ(i) / c); let j = cell.get(k); if (j === undefined) { cell.set(k, j = sum.length); sum.push([0, 0, 0, 0]); } const s = sum[j]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3]++; id[i] = j; }
  const keep = [], seen = new Set(); for (let i = 0; i < n; i += 3) { const a = id[i], b = id[i + 1], d = id[i + 2]; if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); keep.push(i, i + 1, i + 2); }
  const q = new THREE.BufferGeometry(), at = j => V(sum[j][0], sum[j][1], sum[j][2]).divideScalar(sum[j][3]); for (const k of ['color', 'aRM', 'uv', 'aL', 'aE']) { const s = g.attributes[k], z = s.itemSize, A = new s.array.constructor(keep.length * z); keep.forEach((i, m) => { for (let e = 0; e < z; e++) A[m * z + e] = s.array[i * z + e]; }); const B = new THREE.BufferAttribute(A, z, s.normalized); B.gpuType = s.gpuType; q.setAttribute(k, B); }
  const A = new Float32Array(keep.length * 3); keep.forEach((i, m) => at(id[i]).toArray(A, m * 3)); q.setAttribute('position', new THREE.BufferAttribute(A, 3)); q.computeVertexNormals(); thinned.set(key, q); return q;
}
const CLOTH = ['#ffffff', '#d2a088', '#8fa4bc', '#c9b27a', '#93a884', '#b98a9a', '#e6dccb', '#7f8590', '#c07a5a'], WHO = ['town1', 'town2', 'town3', 'town4', 'town6', 'town9', 'town5', 'town8', 'town7'];
const DO = { cheer: a => act(a, 'handup', { y: 1.9 }) };
// seats: [x, y, z, yaw, row, sitting]. Drawn in blocks, so the half of the ground behind the camera costs nothing
export function stands(st, seats, o = {}) {
  const by = new Map(), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), S = V(), c = new THREE.Color(), M = folk.s ||= mat(), out = []; u.uCheer.value = 0; let r = 7; const R = () => (r = r * 16807 % 2147483647) / 2147483647; const lod = w => w < 2 ? 0 : w < 5 ? 1 : 2;
  for (const s of seats) { const l = lod(s[4]), who = WHO[R() * [9, 6, 4][l] | 0], pose = s[5] ? 'sit' : ['idle', 'cheer', 'up', 'folded'][R() * (l > 1 ? 2 : 4) | 0], k = [who, pose, l, Math.floor((Math.atan2(s[0], s[2]) / Math.PI + 1) * 4) % 8].join('|'); by.has(k) || by.set(k, []); by.get(k).push(s); }
  for (const [k, P] of by) { const [id, pose, l] = k.split('|'), g0 = thin(bake(id, pose === 'cheer' ? 'idle' : pose, st, DO[pose], pose), [.036, .068, .11][l], id + pose + l), g = new THREE.BufferGeometry(); for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); const I = new Float32Array(P.length * 4), C = new Float32Array(P.length * 3), m = new THREE.InstancedMesh(g, M, P.length);
    P.forEach(([x, y, z, yaw, , sit], i) => { const s = .94 + R() * .12; Mx.compose(V(x, y, z), Q.setFromAxisAngle(UP, yaw + (R() - .5) * .3), S.set(s, s, s)); m.setMatrixAt(i, Mx); I.set([R(), 0, 1, sit ? 0 : -1], i * 4); c.set(CLOTH[R() * CLOTH.length | 0]).multiplyScalar(.75 + R() * .35).toArray(C, i * 3); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); st.add(m); out.push(m); }
  return { list: out, tris: () => out.reduce((a, m) => a + m.count * m.geometry.attributes.position.count / 3, 0), cheer(v) { u.uCheer.value += (clamp(v) - u.uCheer.value) * .04; } };
}
// light that catches on somebody's edges, and on nobody else in the building who looks like them
export function rim(a, col, k = 1, flick = 0) { const m = a.mat, f = m.onBeforeCompile, c = new THREE.Color(col); m.onBeforeCompile = s => { f(s); s.uniforms.uRt = U.time; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRt;').replace('totalEmissiveRadiance+=diffuseColor.rgb*vRM.z*4.;', `totalEmissiveRadiance+=diffuseColor.rgb*vRM.z*4.;{float rd=clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.);float rf=${flick ? '.55+.45*sin(vBP.y*23.-uRt*3.1+sin(vBP.x*31.+uRt*1.7)*1.6)*sin(vBP.y*9.-uRt*1.3)' : '1.'};totalEmissiveRadiance+=vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})*rd*rd*rd*rf*${k.toFixed(2)};}`); }; m.customProgramCacheKey = () => 'polyRim' + col + k + flick; m.needsUpdate = true; return a; }
