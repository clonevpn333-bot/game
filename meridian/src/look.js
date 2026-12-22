// One light and weather sheet for each chapter. It is laid down on load, reload, retry, skip and hand-off, always from the place's own base, so nothing can pile up.
import { THREE, V, clamp, lerp, damp, smooth, rnd, Save, R, camera } from './core.js'; import { G } from './game.js'; import { SKIES, NOISE, U } from './mats.js'; import { smoke } from './places3.js';
/* a planet's shadow. Its edge is a real line across the world: far roofs lose the sun first, then the street, then people. Sky light is untouched. */
const C = THREE.ShaderChunk; C.lights_fragment_begin = C.lights_fragment_begin.replace(/irradiance \+= getLightProbeIrradiance\([^;]*;/, '').replace('IncidentLight directLight;', `IncidentLight directLight;
float eclK=1.;
#if defined( USE_LIGHT_PROBES )
{vec3 eW=cameraPosition+transpose(mat3(viewMatrix))*(-vViewPosition);vec2 eP=eW.xz-lightProbe[2].xy*eW.y;eclK=mix(1.,lightProbe[1].y,smoothstep(-lightProbe[1].x,lightProbe[1].x,lightProbe[0].z-dot(eP,lightProbe[0].xy)));}
#endif`).replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'directLight.color *= eclK;\n\t\tdirectLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap');
const SUN = { };
export const LOOKS = {
  '0': { flashes: 1 }, '1': { lamps: [['#ffb066', 5.5], ['#8fb6c8', 1.3], ['#b9c9dc', 1.6]], fog: '#59656f', env: .34, tint: '#c9d6e6' },
  '2': { ecl: { n: [1, .12], from: 74, to: 31, T: 26, soft: 5, min: .06 }, expo: 1.12, haze: .0048 }, '3': { as: '2', hold: 1 }, '4': { as: '2', hold: 1 }, '5': { as: '2', hold: 1 }, '6': { as: '2', hold: 1 }, '7': { as: '2', hold: 1 },
  '8': {}, '9': { expo: .92, haze: .0016, env: .42 }, '10': { warm: 1, ivory: ['#ffeed4', .5, .5] }, '11': { lamps: [['#ffb46a', 34], ['#ffb46a', 34], ['#8fdfff', 9]], expo: 1.12, env: .6 }, '11x': { as: '11' },
  '12': { sun: { dir: -.92, el: 36, c: '#ffe9c4', i: 4.6 }, ivory: ['#f2e6cf', .75, .92], fog: '#e2d6c0', haze: .0024, env: 1.15, expo: .98, dust: ['#e8d6b4', 26, .1] },
  '13': { fog: '#0c4a56', gold: 1, expo: 1.3 }, '22': { as: '13' },
  '14': { sun: { dir: 1.0, el: 34, c: '#dfe3e6', i: 1.5 }, ivory: ['#8f979d', .55, .55], fog: '#8b9297', haze: .0062, env: .85, expo: 1.06, tint: '#c3cad0' }, '15': { as: '14' }, '20': { as: '14' }, '21': { as: '14' },
  '16': {}, '17': { lamps: [['#7affb0', 90], ['#7affb0', 40], ['#8fe0c0', 26]], env: 1.6 }, '18': {}, '19': { as: '18' }, '19x': { expo: 1.5, env: 1.2 },
  '23': { lamps: [['#ffa552', .6], ['#ffa552', .6], ['#5f7d86', .6], ['#5f7d86', .6]], env: .3, expo: 1.2 }, '23x': { sun: { i: 1.6 }, env: .5, expo: .95, warm: .6 }, '24': { expo: 1.2 },
  '25': { sun: { dir: 1.0, el: 20, c: '#e6d3c2', i: 1.4 }, ivory: ['#7d7672', .6, .75], fog: '#6f6864', haze: .0085, env: .75, expo: 1.05, tint: '#a9a29c', smoke: ['#6a625c', .2] },
  '26': { sun: { dir: 2.4, el: 9, c: '#ff8a4a', i: 1.9 }, ivory: ['#b0452a', .8, .9], fog: '#8a3f2a', haze: .012, env: .42, expo: 1.05, tint: '#7a4a3c', smoke: ['#c0522a', .26], fire: 1 },
  '27': { warm: .45, ivory: ['#dfe4e8', .5, .5], tint: '#e8eef4' },
  '28': { ecl: { n: [0, -1], from: -80, to: -34, T: 30, soft: 8, min: .12 }, rim: 1 }, '31x': { rim: 0, expo: 1.15, ivory: ['#a8aca6', .4, .5] }, '32': { expo: 1.2 }, '33': { as: '32', hold: 1 }, '34x': { as: '32', hold: 1, rim: 1 }, '35x': { as: '32', hold: 1 },
  '29': { ecl: { n: [0, 1], from: -60, to: 6, T: 34, soft: 9, min: .1 } }, '30': {}, '42': { ecl: { n: [0, 1], from: 6, to: 60, T: 30, soft: 9, min: .04 }, expo: 1.05 },
  '36': { hall: 0 }, '37': {}, '38x': {}, '39': { hall: 1 }, '40': {}, '41': { ecl: { n: [.5, .8], from: -30, to: 30, T: 24, soft: 8, min: .1 } }, '43': {}, '44': {}, '45': { sun: { el: 58, i: 5, c: '#fff0d2' }, expo: .95 }
};
export const lookOf = id => { let L = LOOKS[id] || {}, h = L.hold; while (L.as) { const b = LOOKS[L.as]; L = { ...b, ...L, as: b.as }; } L.hold = h; return L; };
const base = st => st.lk ||= { sun: { c: st.sunL.color.clone(), i: st.sunL.intensity, d: st.sunL.dir.clone() }, env: st.scene.environmentIntensity, expo: st.scene.userData.expo, haze: st.scene.fog?.density, fog: st.scene.fog?.color.clone(), dome: st.dome.visible, lamps: st.lamps.map(l => [l.color.clone(), l.base ?? l.intensity]), rot: st.scene.environmentRotation.y, dr: st.dome.material.uniforms.r.value, tint: st.dome.material.uniforms.c.value.clone(), f: st.dome.material.uniforms.f.value.clone(), hz: st.dome.material.uniforms.hz.value.clone(), dusty: U.dusty.value };
function sunTo(st, dir, el) { const L = st.sunL, e = el * Math.PI / 180, a0 = st.dome.userData.a0; L.dir.set(Math.cos(dir) * Math.cos(e), Math.sin(e), Math.sin(dir) * Math.cos(e)); if (a0 !== undefined) { st.scene.environmentRotation.y = a0 - dir; st.dome.material.uniforms.r.value = dir - a0; } }
export function applyLook(id, st, live) {
  const L = lookOf(id), B = base(st), sc = st.scene, du = st.dome.material.uniforms; R.flash = 0; R.desat = 0; R.radial = 0; R.tint.set(1, 1, 1); R.lift = 0; if (!live) { R.shake = 0; st.fx?.clear?.(); }
  st.sunL.color.copy(B.sun.c); st.sunL.intensity = B.sun.i; st.sunL.dir.copy(B.sun.d); sc.environmentRotation.y = B.rot; sc.environmentIntensity = L.env ?? B.env; sc.userData.expo = L.expo ?? B.expo; st.dome.visible = B.dome; du.r.value = B.dr; du.c.value.copy(B.tint); du.f.value.copy(B.f); du.hz.value.copy(B.hz);
  if (sc.fog) { sc.fog.density = L.haze ?? B.haze; sc.fog.color.copy(B.fog); if (L.fog) sc.fog.color.set(L.fog); } st.lamps.forEach((l, i) => { l.color.copy(B.lamps[i][0]); l.intensity = B.lamps[i][1]; const q = L.lamps?.[i]; if (q) { l.color.set(q[0]); l.intensity = q[1]; } });
  if (L.sun) { const s = L.sun; if (s.dir !== undefined) sunTo(st, s.dir, s.el ?? 30); else if (s.el !== undefined) sunTo(st, Math.atan2(B.sun.d.z, B.sun.d.x), s.el); if (s.c) st.sunL.color.set(s.c); if (s.i) st.sunL.intensity = s.i; } if (L.tint) du.c.value.set(L.tint); if (L.ivory) { du.f.value.set(L.ivory[0]); du.hz.value.set(L.ivory[1], L.ivory[2]); }
  if (L.warm !== undefined) st.lamps.forEach(l => l.intensity *= L.warm); for (const o of st.lkAdd || []) sc.remove(o); st.lkAdd = []; const put = o => { sc.add(o); st.lkAdd.push(o); return o; };
  if (L.smoke) put(smoke(34, [-40, -30, 40, 30], { op: L.smoke[1], y: [1, 15], light: L.smoke[0] })); if (L.fire) for (const [x, z, s] of [[-18, 15, 1.4], [-6, 24, 1.1], [16, -3, 1.6], [-26, -4, 1.8], [2, 31, 1.3], [20, 24, 1.2]]) put(flames(st, x, z, s));
  // the hands that hold the shadow
  const P = st.ecl ||= (() => { const p = new THREE.LightProbe(); p.intensity = 1; sc.add(p); const E = { p, t: 0, k: 0 }; st.ticks.push(dt => eclTick(st, E, dt)); st.baseT.push(st.ticks[st.ticks.length - 1]); st.base.add(p); return E; })(); P.e = L.ecl || null; P.t = L.hold ? 1e9 : live && P.id === id ? P.t : 0; P.id = id; eclTick(st, P, 0); st.look = L; st.lookId = id;
}
function eclTick(st, E, dt) { const c = E.p.sh.coefficients, e = E.e, d = st.sunL.dir; if (!e) { c[0].set(1, 0, -1e5); c[1].set(1, 1, 0); return; } E.t += dt; const k = E.k = E.over ?? smooth(0, 1, clamp(E.t / e.T)); c[0].set(e.n[0], e.n[1], lerp(e.from, e.to, k)); c[1].set(e.soft, e.min, 0); const y = Math.max(.12, d.y); c[2].set(d.x / y, d.z / y, 0); }
const flameG = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
function flames(st, x, z, s) { const g = new THREE.Group(); g.position.set(x, st.floor(x, z) - .1, z); const u = { t: { value: 0 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: U.time, s: { value: x } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,s;' + NOISE + 'void main(){vec2 p=u;float n=fb3(vec3(p.x*3.+s,p.y*2.2-t*1.5,t*.35+s));float w=(1.-abs(p.x*2.-1.))*1.3;float a=smoothstep(.0,.35,w*(1.-p.y)-(1.-n)*.62*p.y-.12);vec3 c=mix(vec3(1.,.22,.05),vec3(1.,.72,.3),a*(1.-p.y));gl_FragColor=vec4(c*2.2*a,a);}' }); for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(flameG, m); q.scale.set(s * 2.4, s * (1.6 + i % 2), 1); q.rotation.y = i * .8; q.position.x = (i - 1.5) * s * .6; g.add(q); } return g; }
export { sunTo };
