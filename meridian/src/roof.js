// The top of High Veyr: an open floor of red stone a long way up, a sky with too much light in it, and a man leaning on something that was not his.
import { THREE, V, clamp, lerp, damp, smooth, rnd, TAU, R, S, loop, noise, renderer, Score } from './core.js';
import { G, wait, until, fade, shot, bg, place, talk } from './game.js'; import { play as tune } from './music.js'; import { nearCam } from './quiet.js';
import { Solid, rect, arch, rng } from './solid.js'; import * as K from './kit.js'; import { smoke } from './places3.js'; import { NOISE } from './tex.js'; import { thing } from './poly.js'; import { T } from './looks.js'; import { work } from './act.js';
const PI = Math.PI, q0 = new THREE.Quaternion(), UP = V(0, 1, 0), box = (x, z, w, d, top = 9) => [x, z, w / 2, d / 2, top, 0];

/* ---------- the sky, painted once and then only turned ---------- */
function paintSky() {
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, depthBuffer: false }); rt.texture.mapping = THREE.EquirectangularReflectionMapping;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${NOISE}
  float cl(vec3 p){vec3 w=vec3(fb(p*1.1+3.),fb(p*1.1+9.),fb(p*1.1+17.));return fb(p*1.6+w*1.9);}
  void main(){float a=(u.x-.5)*6.2831853,e=(u.y-.5)*3.14159265;vec3 n=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));vec3 s=normalize(vec3(.62,.2,-.76));
  vec3 p=n/(.42+max(0.,n.y)*.9);p.y*=1.7;float c=cl(p*1.25),c2=cl(p*2.6+5.),l=cl(p*1.25+s*.16);
  float sd=max(0.,dot(n,s)),h=clamp(n.y,0.,1.);
  vec3 air=mix(vec3(.62,.34,.36),vec3(.27,.22,.42),smoothstep(0.,.55,h));air=mix(air,vec3(1.5,.94,.66),pow(abs(sd),6.)*.8);
  float d=smoothstep(.36,.6,c*.72+c2*.34),lit=clamp((c-l)*5.+.42,0.,1.);
  vec3 dark=mix(vec3(.17,.075,.10),vec3(.10,.08,.15),h),mid=vec3(.42,.2,.26),hi=vec3(1.08,.68,.62);vec3 k=mix(dark,mid,smoothstep(.0,.55,lit));k=mix(k,hi,smoothstep(.5,1.,lit));
  k=mix(k,vec3(.62,.09,.09),smoothstep(.42,.8,c2)*(1.-lit)*.6*smoothstep(.8,.08,h));k+=vec3(1.2,.6,.4)*pow(max(sd,0.),7.)*(1.-d)*.8;
  vec3 o=mix(air,k,d*.92);float hz=smoothstep(.2,-.02,n.y);o=mix(o,mix(vec3(.44,.27,.31),vec3(.95,.58,.44),sd*sd),hz*.75);if(n.y<0.)o=mix(o,vec3(.2,.13,.16),smoothstep(0.,-.5,n.y));gl_FragColor=vec4(o,1.);}` }));
  const sc = new THREE.Scene(); sc.add(q); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); q.geometry.dispose(); q.material.dispose(); return rt;
}
let SKY = null;
export function dressSky(st) {
  if (!SKY) { const rt = paintSky(), pm = new THREE.PMREMGenerator(renderer); SKY = { t: rt.texture, env: pm.fromEquirectangular(rt.texture).texture }; pm.dispose(); }
  st.scene.environment = SKY.env; st.dome.visible = false; const u = { t: { value: SKY.t }, r: { value: 0 } };
  const d = new THREE.Mesh(new THREE.SphereGeometry(3900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'varying vec3 d;uniform sampler2D t;uniform float r;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)/6.2831853+.5+r,asin(clamp(n.y,-1.,1.))/3.14159265+.5);gl_FragColor=vec4(textureLod(t,u,0.).rgb,1.);}' }));
  d.frustumCulled = false; d.renderOrder = -9; d.onBeforeRender = (a, b, c) => d.matrixWorld.setPosition(c.position); st.scene.add(d); st.ticks.push(dt => { u.r.value += dt * .00035; });
}

/* ---------- the floor, the door, and what is left standing round it ---------- */
export function roofPlace() {
  const S = new Solid(151), far = new Solid(152), sol = [], r = rng(8), X = 26, Z0 = -13, Z1 = 44;
  const RED = ['#8f6152', '#84574a', '#7a5147', '#966b58', '#80594f']; for (let i = 0; i < 18; i++) for (let j = 0; j < 20; j++) { const x = -X + 1.45 + i * 2.89, z = Z0 + 1.45 + j * 2.89 + (i % 2) * .7, k = r(), ck = r() < .22; S.tint(RED[k * 5 | 0], () => S.shade((ck ? .5 : 1.02) + r() * .2, () => S.at(x, -.34 - (k > .93 ? .03 : 0), z, () => S.box(ck ? 'cracked' : 'concrete', 0, 0, 0, 2.85, .34, 2.85, .035), 0, (r() - .5) * .004, (r() - .5) * .004))); }
  S.tint('#4a3632', () => S.box('castle', 0, -9, (Z0 + Z1) / 2 + .6, X * 2 + 1.4, 8.66, Z1 - Z0 + 2.6, .1)); S.tint('#6b4a42', () => { for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { if (r() < .24) continue; S.box('ashlar', s * (X + .2), 0, Z0 + 3 + i * 5.2, 1.3, .5 + r() * .5, 4.6 - r() * 1.6, .06); } for (let i = 0; i < 9; i++) if (r() > .2) S.box('ashlar', -X + 3 + i * 5.8, 0, Z1 + .5, 5 - r() * 2, .5 + r() * .4, 1.3, .06); });
  // the way up: a low, heavy block with a square mouth set back into it, frame inside frame
  const D = '#a48e92', D2 = '#6e5a5a', zf = Z0 + 3.2; S.at(0, 0, zf, () => { S.tint(D, () => { for (const s of [-1, 1]) S.box('castle', s * 7.6, 0, -4, 8.4, 11, 9, .12); S.box('castle', 0, 7.4, -4, 7, 3.6, 9, .1); S.box('castle', 0, 11, -4.4, 26, 1.1, 10.4, .1); S.box('castle', 0, 12.1, -5, 19, 2.6, 8, .1); S.box('castle', 0, 14.7, -5.4, 13, 2.2, 6.4, .1); }); S.tint(D2, () => { for (let f = 0; f < 3; f++) { const w = 3.4 - f * .42, h = 7.4 - f * .6, z = .28 - f * 1.05; for (const s of [-1, 1]) S.box('ashlar', s * (w - .05), 0, z - .4, .72, h, .9, .05); S.box('ashlar', 0, h - .62, z - .4, w * 2 + .6, .72, .9, .05); } S.box('ashlar', 0, 7.7, .62, 8.6, .55, .5, .05); for (const s of [-1, 1]) for (const y of [2.2, 5.4, 8.6]) S.box('ashlar', s * 7.6, y, .56, 7.2, .3, .3, .04); }); S.tint('#3a2f33', () => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S.box('castle', s * (4.9 + i * 2.7), 0, .75, .9, 10.4, .9, .06); }); S.tint('#5a4540', () => { for (let i = 0; i < 4; i++) S.box('ashlar', 0, -.6 - i * .16, -1.4 - i * .5, 4.9, .62, .52, .02); }); });
  sol.push(box(-7.6, zf - 4, 8.8, 10), box(7.6, zf - 4, 8.8, 10), box(0, zf - 4.6, 7, 6)); for (const s of [-1, 1]) { S.at(s * 17.5, 0, Z0 + 2.4, () => S.tint(D, () => { S.box('castle', 0, -6, 0, 5.4, 9, 5.4, .1); S.box('castle', 0, 3, 0, 4.4, 26, 4.4, .1); S.tint(D2, () => { S.box('ashlar', 0, 3, 0, 5, .7, 5, .06); S.box('ashlar', 0, 16, 0, 4.9, .5, 4.9, .06); S.box('ashlar', 0, 28.6, 0, 5.4, 1, 5.4, .08); }); })); sol.push(box(s * 17.5, Z0 + 2.4, 5.4, 5.4, 20)); }
  // arches that were built to hold something up. Nobody says what
  const gate = (x, z, ry, w, h, t, k, br) => far.at(x, -60, z, () => { const pr = [[-w / 2 - t, 0], [w / 2 + t, 0], [w / 2 + t, h + t * 1.3], [-w / 2 - t, h + t * 1.3]], hole = [arch(-w / 2, .001, w, h, w * .5, 18)]; far.tint(k, () => { for (const s of [0, 1]) far.at(0, 0, (s - .5) * t * -1.1, () => far.wall('castle', pr, hole, t * .55), s * PI); far.box('castle', 0, h + t * 1.3, 0, w + t * 2.6, t * .5, t * 1.7, .2); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) far.box('castle', s * (w / 2 + t * .5), i * h * .3, 0, t * 1.35, t * .28, t * 1.6, .1); if (br) for (let i = 0; i < 7; i++) far.box('castle', (i - 3) * t * .6 + far.r(-1, 1), h + t * 1.6, 0, t * .5, far.r(1, 9), t * .9, .2); }); }, ry);
  gate(0, -92, 0, 54, 96, 12, '#4a3c42', 1); gate(-96, -70, .5, 42, 108, 11, '#50424a', 0); gate(98, -58, -.62, 44, 92, 11, '#50424a', 1); gate(-150, 40, 1.35, 50, 120, 13, '#564650', 1); gate(158, 60, -1.3, 54, 112, 13, '#564650', 0); gate(-52, -210, .1, 70, 150, 16, '#5c4c56', 0); gate(72, -230, -.12, 76, 170, 17, '#5c4c56', 1); gate(20, 190, PI, 80, 130, 16, '#5a4a52', 0);
  for (let i = 0; i < 12; i++) { const a = i * 2.4 + .4, q = 120 + (i % 4) * 46; far.at(Math.sin(a) * q, -90, Math.cos(a) * q, () => far.tint('#54464e', () => { const w = far.r(9, 16), h = far.r(70, 130); far.box('castle', 0, 0, 0, w, h, w, .2); far.box('castle', w * .1, h, 0, w * .7, far.r(4, 16), w * .7, .2); far.at(w * .2, h + 3, 0, () => far.box('castle', 0, 0, 0, w * .35, far.r(6, 14), w * .3, .2), 0, .2, .3); })); }
  const ring = (n, a, b, y0, y1, o) => smoke(n, (i, R2) => { const t = R2() * TAU, d = a + R2() * (b - a); return [Math.sin(t) * d, y0 + R2() * (y1 - y0), 12 + Math.cos(t) * d]; }, o);
  const cloud = ring(70, 44, 150, -30, -8, { op: .5, sz: [34, 70], col: '#8b6f7c', light: '#e6b8b0', seed: 4 }), wisps = ring(26, 30, 90, -4, 16, { op: .13, sz: [24, 48], col: '#b79aa6', light: '#ffd6c8', seed: 9 }), burn = smoke(30, (i, R2) => { const p = [[-120, -110], [130, -150], [-190, 20], [180, 90]][i % 4], k = (i >> 2) / 7; return [p[0] + k * 30 + R2() * 8, -20 + k * 90, p[1] + R2() * 10]; }, { op: .5, sz: [20, 46], col: '#3a2c32', light: '#c0705a', seed: 6 });
  return { S, far, add: [cloud, wisps, burn], sol, floor: () => 0, lim: [-21, 21, Z0 + 2, 36], door: V(0, 0, zf - 1.6), sky: ['sunset', { dir: -.88, env: 1.9, expo: 1.02, haze: .0042 }], fog: null, light: ['#ffbd98', 3.4], lights: [[0, 3.4, zf - 1.6, '#ffb59a', 4, 9]], u: { dusty: .12, wet: .22, ground: -99, lit: .3 }, post(st) { dressSky(st); const dm = new THREE.Mesh(new THREE.BoxGeometry(6.6, 8.6, 5), new THREE.MeshBasicMaterial({ color: '#070507', side: THREE.BackSide, fog: false })); dm.position.set(0, 2.75, zf - 4.25); st.add(dm); const df = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.6).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#0a0708', fog: false })); df.position.set(0, -.03, zf - 4.1); st.add(df); st.scene.fog.color.set('#7d5a66'); st.sunL.dir.set(.62, .34, -.7).normalize(); st.wind = 2.6; st.dustCol = '#a88072'; } };
}

/* ---------- Rurik's weapon, standing on its head ---------- */
export const AXE = 1.1, AXH = .915;   // the size it is in his hand; how high the pommel stands
export function axe() { const g = new THREE.Group(), m = thing(T.hammerDown, 'hammerDown'); m.rotation.x = PI / 2; m.position.y = .432; g.add(m); g.scale.setScalar(AXE); return g; }
const PTS = []; for (const [w, a, b] of [[.073, -.125, .135], [.03, -.29, -.125]]) for (const x of [-w, w]) for (const z of [a, b]) for (const y of [0, .13]) PTS.push(V(x, y, z).multiplyScalar(AXE)); const pt = V();
// the lowest corner of the head is always exactly on the stone, whichever way it is leaning
export function seat(m, B, dir, yaw, up = 0) { m.quaternion.setFromUnitVectors(UP, dir).multiply(q0.setFromAxisAngle(UP, yaw)); let lo = 9; for (const p of PTS) lo = Math.min(lo, pt.copy(p).applyQuaternion(m.quaternion).y); m.position.set(B.x, B.y - lo + up, B.z); return m; }

/* ---------- a man and his stick ---------- */
export class Staff {
  constructor(st, a, m, o = {}) { this.st = st; this.a = a; this.m = m; this.B = V(); this.up = 0; this.w = .6; this.sag = 0; this.n = 0; this.s = 'lean'; this.t = 0; this.v = 0; this.go = null; this.yw = o.yaw ?? .5; this.top = V(); this.br = 1; this.bt = 0; this.on = 1; this.dir = V(0, 1, 0); this.amb = o.amb ?? 1; a.think = null; this.base(.34); this.fit(); st.ticks.push(dt => { if (!this.on) return false; this.tick(dt); }); }
  rel(f, r) { const a = this.a, c = Math.cos(a.yaw), n = Math.sin(a.yaw); return V(a.pos.x + n * f - c * r, a.pos.y, a.pos.z + c * f + n * r); }
  base(f) { this.B.copy(this.rel(f, .37)); this.B.y = this.st.h(this.B.x, this.B.z, this.a.pos.y + .4); }
  lead() { const a = this.a; return (this.B.x - a.pos.x) * Math.sin(a.yaw) + (this.B.z - a.pos.z) * Math.cos(a.yaw); }
  fit() { const h = this.rel(.3, .34); h.y = this.a.pos.y + .92 - this.w * .03 - this.sag * .04; this.dir.copy(h).sub(this.B); this.dir.y = Math.max(.72, this.dir.y - this.up); this.dir.normalize(); seat(this.m, this.B, this.dir, this.yw + this.a.yaw, this.up); this.top.copy(this.dir).multiplyScalar(AXH - .02).add(this.m.position); }
  to(x, z) { this.go = V(x, 0, z); return () => !this.go; }
  land() { const p = this.B, k = this.amb; this.n++; this.up = 0; S.clang(p, .42 * k); S.thud(p, .6 * k); S.heavy(p, .2 * k); noise({ f: 900, f2: 420, q: 3, dur: .42, vol: .1 * k, at: p, atk: .06, delay: .1 }); this.st.fx.dust(p, .5); this.st.fx.burst(p, { n: 5, col: '#ffcf9a', speed: 2.2, up: .8, life: .22, size: .014, grav: 9 }); R.shake = Math.max(R.shake, .05 * k); this.jolt = 1; }
  tick(dt) {
    const a = this.a; this.t += dt; this.jolt = damp(this.jolt || 0, 0, 7, dt); let want = .55, v = 0; const g = this.go;
    if (g) { const dx = g.x - a.pos.x, dz = g.z - a.pos.z, d = Math.hypot(dx, dz); if (d < .16) { this.go = null; this.s = 'lean'; } else { const y = Math.atan2(dx, dz); a.yaw += Math.atan2(Math.sin(y - a.yaw), Math.cos(y - a.yaw)) * (1 - Math.exp(-2.2 * dt)); } }
    if (this.s === 'lean') { const L = this.lead(); if (this.go) { v = this.t < .22 ? .12 : lerp(.78, .3, smooth(.5, 0, L)); want = 1; if (L < .06) { this.s = this.n % 4 === 3 && !this.rest ? 'rest' : 'drag'; this.t = 0; this.A = this.B.clone(); if (this.s === 'rest') { this.rest = 1; S.breath(1.5, 1); } } } else { v = 0; want = .85; this.rest = 0; if (L < .12 || L > .5) { this.s = 'drag'; this.t = 0; this.A = this.B.clone(); } } }
    else if (this.s === 'rest') { want = 1.25; if (this.t > 1.9) { this.s = 'drag'; this.t = 0; this.A = this.B.clone(); } }
    else { const T2 = .92, u = clamp(this.t / T2), e = this.rel(this.go ? .62 : .33, .37); want = .25; v = this.go ? .16 : 0; const k = smooth(0, 1, clamp(u / .94)); this.B.lerpVectors(this.A, e, k); this.B.y = this.st.h(this.B.x, this.B.z, a.pos.y + .4); this.up = u > .62 ? Math.sin(clamp((u - .62) / .38) * PI) * .07 : 0; if (u < .62) { loop('drag', { noise: 1, type: 'bandpass', f: 1150 + Math.sin(this.t * 37) * 260, q: 3.4, vol: .075 * this.amb, at: this.B }); if (rnd() < dt * 9) this.st.fx.burst(this.B, { n: 1, col: '#ffcf9a', speed: 1, up: .4, life: .2, size: .01 }); } if (u >= 1) { this.s = 'lean'; this.t = 0; if (this.n % 4 !== 3) this.rest = 0; this.land(); } }
    this.w = damp(this.w, want, 5, dt); this.sag = damp(this.sag, this.s === 'rest' ? 1 : 0, 2.6, dt); this.v = damp(this.v, v, 5, dt); a.vel.x = Math.sin(a.yaw) * this.v; a.vel.z = Math.cos(a.yaw) * this.v; if (!g && this.v < .03) a.vel.set(0, 0, 0);
    this.bt -= dt; if (this.bt < 0) { this.br = -this.br; S.breath(.75 + this.sag * .5, this.br > 0); this.bt = this.br > 0 ? 1.15 : .8; }
    this.fit(); work(a, 'staff', { at: this.top, d: this.dir, w: this.w + this.jolt * .3, sag: this.sag, br: this.br });
  }
  // put it down where it stands and take the hand away
  leave() { this.on = 0; this.go = null; this.up = 0; this.B.y = this.st.h(this.B.x, this.B.z, this.a.pos.y + .4); seat(this.m, this.B, UP, this.yw + this.a.yaw); this.a.vel.set(0, 0, 0); return this.B.clone(); }
}
// the helm, with the face of it broken, set down on its jaw. Origin at the bottom, eyes along +z
export function halfMask() { return thing(p => { const ir = '#98a2a8', d = '#7e888e', d3 = '#5f686e', R = [[.0, .083, .085, -.09], [.045, .096, .098, -.104], [.1, .103, .104, -.11], [.16, .098, .1, -.108], [.205, .072, .076, -.085], [.232, .032, .034, -.045]].map(([y, w, f, b]) => ({ y, w, f, b })); p.mat(.38, .75).tube(R, (i, j) => i === 2 && F(j) ? '#060707' : i === 0 && F(j) ? d3 : i & 1 ? ir : d, { bot: 0 }); p.rod([[0, .2, .085], [0, .236, .02], [0, .225, -.06], [0, .13, -.112], [0, .03, -.106]], [.01, .011, .011, .01, .008], d3, 4, .8, [1, 0, 0]); p.box([0, .115, .108], [.011, .04, .012], ir, [-.1, 0, 0], .3); for (const u of [-1, 1]) { p.box([u * .044, .152, .102], [.034, .009, .01], ir, [0, u * .3, u * .14], .3); p.box([u * .1, .1, 0], [.008, .02, .02], '#d0a245', [0, 0, 0], .5); } for (let i = -2; i <= 2; i++) p.box([i * .013, .034, .094], [.003, .014, .008], '#0a0c0c'); p.mat(.9, 0); for (const [x, y, z, l, a] of [[.03, .175, .1, .02, .4], [.038, .06, .1, .026, -.35], [.05, .035, .092, .016, .5], [-.04, .18, .096, .018, -.3]]) p.box([x, y, z], [.0022, l, .004], '#0a0c0c', [0, 0, a]); }, 'brokenHelm'); }
const F = j => j === 0 || j === 9;
/* ---------- he comes out on to the roof ---------- */
// the weapon first, then whose it was, then who has it
export function* entrance(st, a, s, m) {
  const D = st.place.door, z0 = D.z + .5; s.pos.set(.37, 0, z0); s.yaw = s.wantYaw = 0; s.vel.set(0, 0, 0); s.guard = 0; s.look = null; s.gaze = [0, -.2]; a.pos.set(0, 0, 6.6); a.yaw = a.wantYaw = PI; a.vel.set(0, 0, 0); a.guard = 0; a.pose('kneel'); a.fat = a.fat0 = .8; a.look = null; a.gaze = [0, -.6]; a.breath = 1; Score.mode = ''; let air = 1, far = 2; st.ticks.push(dt => { loop('roofwind', { noise: 1, type: 'bandpass', f: 330 + Math.sin(G.t * .43) * 120 + Math.sin(G.t * 1.7) * 40, q: .6, vol: .17 * air }); loop('roofwind2', { noise: 1, type: 'bandpass', f: 1250 + Math.sin(G.t * .9) * 380, q: 1.6, vol: .035 * air }); far -= dt; if (far < 0) { far = rnd(5, 10); S.boom(V(rnd(-90, 90), -20, -120), .16); } });
  m.visible = true; const k = new Staff(st, s, m); G.staff = k; const B = () => k.B, z1 = z0 + 1.55; tune('silas', 'low', { i: .12 }); let u = 0, on = 1; st.ticks.push(dt => { if (!on) return false; u += dt; });
  // floor
  shot(() => V(1.25, .2, z1 + .9), () => B().clone().add(V(-.05, .3, 0)), { fov: 40, sway: .8 }); yield* fade(0, 1.6); place('The top of High Veyr', 'Veyra'); k.to(.37, 1.86); yield* until(() => k.n >= 2, 8); yield* wait(.9);
  // and up, until there is somebody on the end of it
  { const p0 = V(1.5, .34, s.pos.z + 2.7), t0 = u, c = V(); shot(() => { const e = smooth(0, 1, clamp((u - t0) / 7.5)); return c.set(lerp(p0.x, 4.1, e), lerp(p0.y, .95, e), lerp(p0.z, z0 + 13.2, e)); }, () => { const e = smooth(0, 1, clamp((u - t0) / 6)); return B().clone().add(V(-.1, .45, 0)).lerp(s.pos.clone().add(V(-.6, 3.1, -1)), e); }, { fov: 44, sway: 1.1 }); } yield* wait(10.2);
  // Arden, who has only looked at what it is
  a.gaze = null; a.look = m.position; nearCam(a, { d: 1.75, s: .45, y: -.12, low: -.06, fov: 36 }); S.breath(1.1, 0); a.emote('doubt', 3); yield* wait(2.1); a.stare = 1; a.breath = 0; a.emote('shock', 4); tune('rurik', 'broken', { i: .2, bpm: 50 }); yield* wait(2.4);
  // a red ribbon. She tied that on
  const at = V(); shot(() => a.bone('head').add(V(.1, .02, -.3)), () => at.copy(k.top).addScaledVector(k.dir, -.14), { fov: 9, sway: .5 }); yield* wait(3); nearCam(a, { d: 1.45, s: .4, y: -.1, low: -.05, fov: 34 }); a.stare = 0; a.breath = 1; S.breath(1.6, 1); a.emote('grief', 7); a.shake = .6; yield* wait(3.2);
  // he gets one foot under him, and it goes, and he does it again
  shot(() => a.pos.clone().add(V(2.1, .75, -1.7)), () => a.bone('chest').add(V(0, .05, 0)), { fov: 40, sway: 1.2 }); a.play('getup', { speed: .5 }); S.breath(1.5, 0); a.emote('strain', 1.4); yield* wait(1.3); a.jolt(0, 1, .8); S.breath(1.2, 1); S.thud(a.pos, .16); yield* wait(1); a.pose('tired'); a.emote('strain', 1.5); yield* wait(1.5); a.look = s; a.emote('rage', 9); a.mood = 'held'; nearCam(a, { d: 1.35, s: .4, y: -.04, low: -.04, fov: 34 }); S.breath(1.1, 0); yield* wait(3);
  // the last of the walk, from where Arden is
  if (k.go && s.pos.z < -.6) { s.pos.z = -.6; k.base(.3); k.s = 'lean'; k.t = 0; s.cloth.forEach(c => c.init = false); } shot(() => a.bone('head').add(V(.62, .02, 1.05)), () => s.bone('chest').add(V(0, .1, 0)), { fov: 42, sway: 1 }); yield* until(() => !k.go, 14); yield* wait(1.6); on = 0; s.gaze = null; s.look = a; yield* wait(1.4);
}
