// Core: renderer, post, clock, input, audio, saves.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { AO } from './ao.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const TAU = Math.PI * 2;
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
let seed = 7;
export const srand = s => { seed = s >>> 0 || 1; };
export const rnd = (a = 1, b) => { seed = (seed * 1664525 + 1013904223) >>> 0; const r = seed / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
export const pick = a => a[Math.floor(rnd() * a.length) % a.length];
export const $ = q => document.querySelector(q);

/* ---------- save ---------- */
const KEY = 'meridian-r8';
export const Save = Object.assign({ beat: 0, best: 0, grades: {}, done: {}, set: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
Save.set = Object.assign({ sens: 1, vol: .9, voice: 1, music: .7, subs: 1, shake: 1, ext: 1, invert: 0, quality: 1, easy: 0, flash: 0, assist: 0 }, Save.set);
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(Save)); } catch { } };

/* ---------- renderer ---------- */
export const R = { shake: 0, fade: 1, fadeTo: 0, fadeRate: 1.2, flash: 0, flashCol: new THREE.Color('#fff'), radial: 0, desat: 0, tint: new THREE.Color(1, 1, 1), lift: 0 };
const Final = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fade: { value: 0 }, flash: { value: 0 }, fc: { value: R.flashCol }, radial: { value: 0 }, desat: { value: 0 }, tint: { value: R.tint }, expo: { value: 1 }, vig: { value: 1 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,fade,flash,radial,desat,expo,vig;uniform vec3 fc,tint;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
  void main(){vec2 d=u-.5;vec3 c=vec3(0.);float ca=.0005+radial*.006;
   if(radial>.01){for(int i=0;i<8;i++){float k=1.-float(i)*radial*.018;c+=texture2D(tDiffuse,.5+d*k).rgb;}c/=8.;}
   else{c.r=texture2D(tDiffuse,u+d*ca).r;c.g=texture2D(tDiffuse,u).g;c.b=texture2D(tDiffuse,u-d*ca).b;}
   c*=expo*tint;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l),desat);
   c=mix(c,c*c*(3.-2.*c),.18);
   c*=1.-vig*smoothstep(.25,.95,dot(d,d)*2.2)*.42;c=mix(c,fc,flash);c*=1.-fade;
   c=pow(c,vec3(1./2.2));c+=(h(u*vec2(1920.,1080.))-.5)*.028;gl_FragColor=vec4(c,1.);}`
};
export let renderer, composer, bloom, final, ao;
export const camera = new THREE.PerspectiveCamera(58, 1, .06, 9000);
let rpass;
export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Save.set.quality ? 4 : 0, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  composer = new EffectComposer(renderer, rt);
  rpass = new RenderPass(new THREE.Scene(), camera); composer.addPass(rpass);
  if (Save.set.quality) { ao = new AO(camera, Save.set.quality > 1 ? 20 : 14); composer.addPass(ao); }
  bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .7, 1.0); composer.addPass(bloom);
  final = new ShaderPass(Final); final.material.uniforms.fc.value = R.flashCol; final.material.uniforms.tint.value = R.tint; composer.addPass(final);
  resize(); addEventListener('resize', resize);
}
export let ratio = 1;
export function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  ratio = Math.min(devicePixelRatio || 1, [1, 1.5, 2][Save.set.quality | 0]) * R_scale;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
let R_scale = 1, slow = 0, frames = 0;
export function adapt(ms) { // step the resolution down on slow machines
  if (++frames < 60) return; slow = lerp(slow, ms, .03);
  if (slow > 30 && R_scale > .5) { R_scale -= .12; frames = 0; slow = 16; resize(); }
}
export function draw(scene, t) {
  rpass.scene = scene; if (ao) { ao.enabled = scene.userData.ao !== false; } const u = final.material.uniforms;
  u.t.value = t % 10; u.fade.value = R.fade; u.flash.value = Math.min(Save.set.flash ? .05 : .42, clamp(R.flash) * .6); u.radial.value = R.radial; u.desat.value = R.desat; u.expo.value = scene.userData.expo || 1;
  bloom.strength = scene.userData.bloom ?? .22; bloom.enabled = Save.set.quality > 0;
  if (R.skip) return; renderer.info.reset(); composer.render();
}

/* ---------- input: six verbs ---------- */
export const I = {
  mx: 0, my: 0, lx: 0, ly: 0, held: {}, hit: {}, up: {}, any: false, locked: false, touch: false, pad: false, bot: null, _k: {}, _dx: 0, _dy: 0, _press: new Set(), _rel: new Set(), enabled: false
};
const MAP = { Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'use', KeyF: 'use', KeyQ: 'swap', Tab: 'swap', KeyJ: 'fire', KeyK: 'alt' };
const dn = v => { if (!I._k[v]) I._press.add(v); I._k[v] = 1; }, upv = v => { if (I._k[v]) I._rel.add(v); I._k[v] = 0; };
export function initInput(canvas, onPause) {
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { onPause(); return; }
    if (!I.enabled) return; if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return; I.any = true; I.pad = false; I._k[e.code] = 1; if (MAP[e.code]) dn(MAP[e.code]);
    if (e.code === 'Backspace') I._press.add('skip');
  });
  addEventListener('keyup', e => { I._k[e.code] = 0; if (MAP[e.code]) upv(MAP[e.code]); });
  addEventListener('blur', () => { I._k = {}; });
  const lock = () => { if (I.touch || !I.enabled || document.pointerLockElement) return; try { const p = canvas.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch { } };
  I.lock = lock;
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || !I.enabled || e.target !== canvas) return; I.pad = false; lock(); dn(e.button === 2 ? 'alt' : e.button === 0 ? 'fire' : 'swap'); });
  addEventListener('pointerup', e => { if (e.pointerType !== 'touch') upv(e.button === 2 ? 'alt' : e.button === 0 ? 'fire' : 'swap'); });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => {
    if (!I.enabled || I.touch) return; I._dx += clamp(e.movementX, -120, 120); I._dy += clamp(e.movementY, -120, 120);
    I._edge = document.pointerLockElement ? 0 : (e.clientX < 14 ? -1 : e.clientX > innerWidth - 14 ? 1 : 0);
  });
  let was = false; document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (was && !l && I.enabled) onPause(true); was = l; I.locked = l; });
  // touch: left half is a stick, right half looks, buttons on top
  const st = {}; const stick = $('#stick'), nub = $('#nub');
  canvas.addEventListener('touchstart', e => {
    e.preventDefault(); if (!I.touch) { I.touch = true; document.body.classList.add('touch'); } I.any = true;
    for (const t of e.changedTouches) { st[t.identifier] = { x: t.clientX, y: t.clientY, l: t.clientX < innerWidth * .42, px: t.clientX, py: t.clientY }; if (st[t.identifier].l) { stick.style.cssText = `display:block;left:${t.clientX - 60}px;top:${t.clientY - 60}px`; } }
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault(); for (const t of e.changedTouches) {
      const s = st[t.identifier]; if (!s) continue;
      if (s.l) { const dx = clamp((t.clientX - s.x) / 50, -1, 1), dy = clamp((t.clientY - s.y) / 50, -1, 1); I._tx = dx; I._ty = -dy; nub.style.transform = `translate(${dx * 36}px,${dy * 36}px)`; }
      else { I._dx += (t.clientX - s.px) * 2.2; I._dy += (t.clientY - s.py) * 2.2; s.px = t.clientX; s.py = t.clientY; }
    }
  }, { passive: false });
  const te = e => { for (const t of e.changedTouches) { if (st[t.identifier]?.l) { I._tx = I._ty = 0; stick.style.display = 'none'; nub.style.transform = ''; } delete st[t.identifier]; } };
  canvas.addEventListener('touchend', te); canvas.addEventListener('touchcancel', te);
  document.querySelectorAll('#pads [data-v]').forEach(b => {
    b.addEventListener('touchstart', e => { e.preventDefault(); dn(b.dataset.v); b.classList.add('on'); }, { passive: false });
    const u = e => { e.preventDefault(); upv(b.dataset.v); b.classList.remove('on'); }; b.addEventListener('touchend', u); b.addEventListener('touchcancel', u);
  });
}
const PADB = ['jump', 'use', 'swap', 'swap', '', 'run', 'alt', 'fire'];
let padPrev = [];
export function pollInput(dt) {
  if (I.bot) { const b = I.bot; I.mx = b.mx || 0; I.my = b.my || 0; I.lx = b.lx || 0; I.ly = b.ly || 0; const ph = I.held; I.held = Object.assign({}, b.held); I.hit = {}; I.up = {}; for (const k of ['fire', 'alt', 'jump', 'run', 'use', 'swap']) { if (I.held[k] && !ph[k]) I.hit[k] = true; if (!I.held[k] && ph[k]) I.up[k] = true; } return; }
  const k = I._k; let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), my = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
  if (I._tx || I._ty) { mx = I._tx; my = I._ty; }
  let lx = I._dx * .0022 * Save.set.sens + (I._edge || 0) * dt * 2, ly = I._dy * .0022 * Save.set.sens; I._dx = I._dy = 0;
  const gp = (navigator.getGamepads?.() || [])[0];
  if (gp) {
    const dz = v => Math.abs(v) < .16 ? 0 : v; const a = gp.axes; const gx = dz(a[0]), gy = dz(a[1]), rx = dz(a[2] || 0), ry = dz(a[3] || 0);
    if (gx || gy || rx || ry) { I.pad = true; I.any = true; } if (gx || gy) { mx = gx; my = -gy; } lx += rx * Math.abs(rx) * dt * 3.4 * Save.set.sens; ly += ry * Math.abs(ry) * dt * 2.4 * Save.set.sens;
    gp.buttons.forEach((b, i) => { const v = PADB[i]; if (!v) return; if (b.pressed && !padPrev[i]) { dn(v); I.pad = true; I.any = true; } if (!b.pressed && padPrev[i]) upv(v); padPrev[i] = b.pressed; });
  }
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  I.mx = mx; I.my = my; I.lx = lx; I.ly = Save.set.invert ? -ly : ly; I.hit = {}; I.up = {};
  I._press.forEach(v => I.hit[v] = true); I._rel.forEach(v => I.up[v] = true); I._press.clear(); I._rel.clear();
  I.held = { fire: k.fire, alt: k.alt, jump: k.jump, run: k.run, use: k.use, swap: k.swap };
}

/* ---------- audio ---------- */
export const A = { ctx: null, loops: {}, sims: false, list: V(), right: V(1, 0, 0) };
let master, busS, busV, busM, verb, noiseBuf;
export function initAudio() {
  if (A.ctx) { A.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = A.ctx = new C();
  master = c.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; const g = A.g = c.createGain(); g.gain.value = Save.set.vol; master.connect(g); g.connect(c.destination);
  busS = c.createGain(); busV = c.createGain(); busM = c.createGain(); busS.gain.value = .8; busV.gain.value = 1.5 * Save.set.voice; busM.gain.value = .5 * Save.set.music; busS.connect(master); busV.connect(master); busM.connect(master); A.busM = busM; A.busS = busS; A.busV = busV;
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  verb = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); } verb.buffer = ir; const vg = A.vg = c.createGain(); vg.gain.value = .16; verb.connect(vg); vg.connect(master); busS.connect(verb); busM.connect(verb);
}
export const setVol = () => { if (!A.ctx) return; A.g.gain.value = Save.set.vol; busV.gain.value = 1.5 * Save.set.voice; busM.gain.value = .5 * Save.set.music; };
const spat = (pos, vol = 1, out = busS) => { const g = A.ctx.createGain(); let v = vol, pan = 0; if (pos) { const d = pos.distanceTo(A.list); v = vol / (1 + d * d * .0022 + d * .03); const r = V().subVectors(pos, A.list).normalize(); pan = clamp(r.dot(A.right) * .8, -1, 1); } g.gain.value = v; if (A.ctx.createStereoPanner) { const p = A.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); return g; };
export function noise({ f = 800, f2 = f, q = 1, dur = .2, vol = .5, type = 'bandpass', at, atk = .005 }) {
  const c = A.ctx; if (!c || A.sims) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(Math.max(20, f), t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl); fl.connect(g); g.connect(spat(at)); s.start(t, Math.random()); s.stop(t + dur + .05);
}
export function tone({ f = 220, f2 = f, dur = .2, vol = .3, type = 'sine', at, atk = .005, delay = 0, out }) {
  const c = A.ctx; if (!c || A.sims) return; const t = c.currentTime + delay, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t + dur); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(spat(at, 1, out || busS)); o.start(t); o.stop(t + dur + .05);
}
export const S = {
  whoosh: (at, v = .4) => noise({ f: 500, f2: 1800, q: 1.2, dur: .18, vol: v, at, atk: .05 }),
  heavy: (at, v = .5) => noise({ f: 260, f2: 900, q: 1, dur: .3, vol: v, at, atk: .1 }),
  hit: (at, v = .7) => { const p = .85 + Math.random() * .3; noise({ f: 1100 * p, f2: 150, q: .7, dur: .13, vol: v * 1.1, at }); noise({ f: 5200 * p, f2: 1800, q: .6, dur: .035, vol: v * .8, at, atk: .001 }); tone({ f: 170 * p, f2: 42, dur: .2, vol: v, at, atk: .002 }); if (v > .55) tone({ f: 78, f2: 28, dur: .34, vol: v * .9, at }); },
  thud: (at, v = .8) => { tone({ f: 95, f2: 34, dur: .35, vol: v, at }); noise({ f: 300, f2: 90, q: .7, dur: .25, vol: v * .5, at }); },
  clang: (at, v = .35) => { for (const f of [523, 811, 1340, 2110]) tone({ f: f * (.96 + Math.random() * .08), f2: f * .99, dur: .5, vol: v * .35, type: 'triangle', at }); noise({ f: 4000, f2: 2500, dur: .06, vol: v, at }); },
  claw: at => { noise({ f: 5200, f2: 2600, q: 3, dur: .16, vol: .32, at }); tone({ f: 2900, f2: 3300, dur: .2, vol: .04, at, type: 'triangle' }); },
  step: (at, s = 1) => { noise({ f: 340 * s, f2: 120, q: .8, dur: .08, vol: .13, at }); },
  web: at => { noise({ f: 2400, f2: 5200, q: 2, dur: .13, vol: .3, at }); tone({ f: 900, f2: 240, dur: .16, vol: .08, at, type: 'triangle' }); },
  snap: at => { noise({ f: 3800, f2: 900, q: 2, dur: .09, vol: .45, at }); tone({ f: 500, f2: 90, dur: .12, vol: .22, at }); },
  shot: at => { noise({ f: 1600, f2: 260, q: .6, dur: .16, vol: .55, at, type: 'lowpass' }); tone({ f: 190, f2: 50, dur: .1, vol: .45, at, type: 'square' }); },
  zap: at => { tone({ f: 1300, f2: 180, dur: .2, vol: .16, type: 'sawtooth', at }); noise({ f: 3000, f2: 800, dur: .14, vol: .22, at }); },
  boom: (at, v = 1) => { noise({ f: 420, f2: 40, q: .5, dur: 1.5, vol: v, at, type: 'lowpass' }); tone({ f: 70, f2: 24, dur: 1.2, vol: v, at }); noise({ f: 2600, f2: 500, dur: .3, vol: v * .4, at }); },
  magic: (at, f = 330) => { for (const k of [1, 1.5, 2.02, 2.99]) tone({ f: f * k, f2: f * k * 1.06, dur: .7, vol: .055, at, atk: .08 }); noise({ f: f * 6, f2: f * 9, q: 6, dur: .5, vol: .1, at, atk: .1 }); },
  bamf: at => { noise({ f: 200, f2: 1300, q: .7, dur: .16, vol: .7, at, type: 'lowpass' }); tone({ f: 60, f2: 200, dur: .1, vol: .5, at }); },
  portal: at => { tone({ f: 80, f2: 240, dur: .8, vol: .22, type: 'sawtooth', at, atk: .1 }); noise({ f: 300, f2: 1800, q: 4, dur: .8, vol: .25, at, atk: .2 }); },
  card: at => { tone({ f: 700, f2: 2100, dur: .18, vol: .1, at, type: 'triangle' }); noise({ f: 3000, f2: 6000, dur: .12, vol: .15, at }); },
  ring: at => { for (const f of [392, 588, 987]) tone({ f, f2: f * 1.01, dur: .9, vol: .07, at }); },
  groan: (at, v = .5) => { tone({ f: 62, f2: 44, dur: 1.4, vol: v, type: 'sawtooth', at, atk: .3 }); noise({ f: 210, f2: 120, q: 7, dur: 1.2, vol: v, at, atk: .2 }); },
  tick: () => tone({ f: 1500, f2: 1400, dur: .04, vol: .06 }), ok: () => { tone({ f: 523, dur: .35, vol: .08 }); tone({ f: 784, dur: .6, vol: .07, delay: .08 }); },
  breath: (v = 1, out) => noise({ f: out ? 620 : 1150, f2: out ? 380 : 1500, q: 1.1, dur: out ? .62 : .42, vol: .1 * v, type: 'bandpass', atk: .16 }), heart: (v = 1) => { tone({ f: 58, f2: 40, dur: .12, vol: .3 * v }); tone({ f: 52, f2: 36, dur: .16, vol: .22 * v, delay: .2 }); }, ear: (k = 1) => { tone({ f: 3900, f2: 3820, dur: 1.7 * k, vol: .028, atk: .02 }); if (A.g) { const g = A.g.gain, n = A.g.context.currentTime, v0 = Save.set.vol; g.cancelScheduledValues(n); g.setValueAtTime(v0 * .42, n); g.linearRampToValueAtTime(v0, n + 1.5 * k); } },
  soft: () => tone({ f: 330, f2: 328, dur: .8, vol: .07, atk: .1 }), warn: at => tone({ f: 880, f2: 1240, dur: .16, vol: .1, type: 'triangle', at }),
  thunder: (at, v = 1) => { noise({ f: 6000, f2: 300, q: .4, dur: .25, vol: v * .8, at, type: 'lowpass' }); noise({ f: 200, f2: 50, q: .5, dur: 2.4, vol: v, at, type: 'lowpass', atk: .06 }); },
};
// Sustained sounds. loop(name, {f, vol, ...}) each frame; loops not refreshed fade out.
export function loop(name, o) {
  const c = A.ctx; if (!c || A.sims) return; let L = A.loops[name];
  if (!L) {
    L = A.loops[name] = { g: c.createGain() }; L.g.gain.value = 0;
    if (o.noise) { const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; L.f = c.createBiquadFilter(); L.f.type = o.type || 'bandpass'; L.f.Q.value = o.q ?? 1; s.connect(L.f); L.f.connect(L.g); s.start(0, Math.random()); L.src = s; }
    else { L.os = (o.parts || [1]).map((k, i) => { const x = c.createOscillator(); x.type = o.type || 'sine'; x.frequency.value = o.f * k; x.detune.value = i * 4; const h = c.createGain(); h.gain.value = 1 / (o.parts?.length || 1); x.connect(h); h.connect(L.g); x.start(); return [x, k]; }); }
    L.p = c.createStereoPanner ? c.createStereoPanner() : null; if (L.p) { L.g.connect(L.p); L.p.connect(o.music ? busM : busS); } else L.g.connect(o.music ? busM : busS);
  }
  const t = c.currentTime; let v = o.vol; if (o.at) { const d = o.at.distanceTo(A.list); v /= 1 + d * d * .002 + d * .03; if (L.p) L.p.pan.setTargetAtTime(clamp(V().subVectors(o.at, A.list).normalize().dot(A.right) * .8, -1, 1), t, .05); }
  L.g.gain.setTargetAtTime(v, t, o.glide || .08); if (L.f) L.f.frequency.setTargetAtTime(Math.max(20, o.f), t, .06); else L.os.forEach(([x, k]) => x.frequency.setTargetAtTime(o.f * k, t, .06)); L.live = 3;
}
export function loopsTick() { for (const k in A.loops) { const L = A.loops[k]; if (L.live-- < 0) { L.g.gain.setTargetAtTime(0, A.ctx.currentTime, .15); if (L.live < -90) { try { L.src?.stop(); L.os?.forEach(o => o[0].stop()); } catch { } L.g.disconnect(); delete A.loops[k]; } } } }
export const hush = () => { for (const k in A.loops) A.loops[k].live = 0; };

// The vocal texture: formant voices over almost nothing. Used after a world is gone.
export function choir(notes, dur = 8, vol = .12) {
  const c = A.ctx; if (!c || A.sims) return; const t = c.currentTime;
  notes.forEach((f, i) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = 4.6 + i * .3; lg.gain.value = f * .008; lf.connect(lg); lg.connect(o.frequency); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / notes.length, t + dur * .35 + i * .6); g.gain.linearRampToValueAtTime(0, t + dur); for (const [ff, q, a] of [[600, 9, 1], [1040, 11, .5], [2500, 14, .18]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; const h = c.createGain(); h.gain.value = a; o.connect(b); b.connect(h); h.connect(g); } g.connect(busM); g.connect(verb); o.start(t); lf.start(t); o.stop(t + dur + .1); lf.stop(t + dur + .1); });
}
// Score: slow pads plus a pulse whose density follows the scene.
export const Score = { mode: '', next: 0, i: 0 };
const MODES = {
  dread: { ch: [[55, 82.4, 98], [51.9, 77.8, 98], [49, 73.4, 92.5], [55, 82.4, 110]], beat: 0, vol: .13 }, chase: { ch: [[55, 82.4, 110], [58.3, 87.3, 110], [49, 73.4, 98], [51.9, 77.8, 103.8]], beat: .29, vol: .12 },
  warm: { ch: [[65.4, 98, 164.8], [58.3, 87.3, 146.8], [73.4, 110, 174.6], [49, 98, 146.8]], beat: 0, vol: .1 }, awe: { ch: [[73.4, 110, 220], [65.4, 98, 246.9], [58.3, 116.5, 220], [55, 110, 164.8]], beat: 0, vol: .12 },
  siege: { ch: [[43.6, 65.4, 87.3], [46.2, 69.3, 87.3], [41.2, 61.7, 82.4], [43.6, 65.4, 98]], beat: .25, vol: .13 }, silasveyr: { ch: [[36.7, 73.4, 110], [36.7, 77.8, 116.5], [34.6, 69.3, 103.8], [36.7, 73.4, 98]], beat: .5, vol: .14 }, off: null
};
export function scoreTick() {
  const c = A.ctx, m = MODES[Score.mode]; if (!c || !m || A.sims) return; const t = c.currentTime; if (Score.next < t - 3) Score.next = t;
  if (t > Score.next - .3) {
    const ch = m.ch[Score.i++ % m.ch.length], L = 6.4, t0 = Math.max(t, Score.next);
    ch.forEach((f, i) => { for (const dt of [-5, 5]) { const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = dt; fl.type = 'lowpass'; fl.frequency.setValueAtTime(180, t0); fl.frequency.linearRampToValueAtTime(m.beat ? 620 : 420, t0 + L * .5); fl.frequency.linearRampToValueAtTime(160, t0 + L); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(m.vol, t0 + 1.6); g.gain.linearRampToValueAtTime(0, t0 + L + 1.2); o.connect(fl); fl.connect(g); g.connect(busM); o.start(t0); o.stop(t0 + L + 1.3); } });
    if (m.beat) for (let k = 0; k < L / m.beat; k++) { const tt = t0 + k * m.beat, acc = k % 4 === 0; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(acc ? 100 : 72, tt); o.frequency.exponentialRampToValueAtTime(34, tt + .16); g.gain.setValueAtTime(acc ? .32 : .13, tt); g.gain.exponentialRampToValueAtTime(.001, tt + .2); o.connect(g); g.connect(busM); o.start(tt); o.stop(tt + .22); if (k % 2) { const p = c.createOscillator(), h = c.createGain(); p.type = 'triangle'; p.frequency.value = ch[k % 3] * 4; h.gain.setValueAtTime(.035, tt); h.gain.exponentialRampToValueAtTime(.001, tt + .2); p.connect(h); h.connect(busM); p.start(tt); p.stop(tt + .22); } }
    Score.next = t0 + L;
  }
}

/* ---------- voices: one packed string of small mp3s ---------- */
export const Voice = { idx: {}, bytes: null, cache: new Map(), live: [] };
export function initVoice() {
  const P = window.VOICE_PACK; if (!P) return; Voice.idx = P.idx; const s = atob(P.b64), n = s.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i); Voice.bytes = u; P.b64 = null;
}
export const vdur = (id, text) => Voice.idx[id] ? Voice.idx[id][2] : .7 + (text || '').length * .058;
export async function vbuf(id) { const e = Voice.idx[id]; if (!e || !A.ctx) return null; if (Voice.cache.has(id)) return Voice.cache.get(id); const p = A.ctx.decodeAudioData(Voice.bytes.slice(e[0], e[0] + e[1]).buffer).catch(() => null); Voice.cache.set(id, p); if (Voice.cache.size > 60) Voice.cache.delete(Voice.cache.keys().next().value); return p; }
export function speak(id, o = {}) {
  if (!A.ctx || A.sims) return { stop() { } }; const h = { dead: false, stop() { h.dead = true; try { h.g.gain.setTargetAtTime(0, A.ctx.currentTime, .04); h.s.stop(A.ctx.currentTime + .2); } catch { } } };
  vbuf(id).then(b => {
    if (!b || h.dead) return; const c = A.ctx, s = c.createBufferSource(); s.buffer = b; const g = h.g = c.createGain(); h.s = s; g.gain.value = o.vol ?? 1; let n = s;
    if (o.fx === 'radio') { const a = c.createBiquadFilter(); a.type = 'bandpass'; a.frequency.value = 1500; a.Q.value = .9; const w = c.createWaveShaper(); w.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3.2)); n.connect(a); a.connect(w); n = w; g.gain.value *= .8; }
    if (o.fx === 'mask') { const a = c.createBiquadFilter(); a.type = 'peaking'; a.frequency.value = 420; a.gain.value = 9; a.Q.value = 2; const d = c.createDelay(); d.delayTime.value = .011; const f = c.createGain(); f.gain.value = .45; n.connect(a); a.connect(d); d.connect(f); f.connect(d); const m = c.createGain(); a.connect(m); f.connect(m); n = m; }
    if (o.fx === 'mind') { const a = c.createBiquadFilter(); a.type = 'lowpass'; a.frequency.value = 2400; n.connect(a); n = a; const w = c.createGain(); w.gain.value = 1.6; a.connect(w); w.connect(verb); }
    if (o.fx === 'hall') { const w = c.createGain(); w.gain.value = .9; n.connect(w); w.connect(verb); }
    n.connect(g); g.connect(o.at ? spat(o.at(), 1.5, busV) : busV); s.start(); if (o.bus) o.bus(g);
    h.an = null; if (o.onAmp && c.createAnalyser) { const an = c.createAnalyser(); an.fftSize = 256; g.connect(an); h.an = an; h.ab = new Uint8Array(128); }
  }); return h;
}
export const ampOf = h => { if (!h?.an) return null; h.an.getByteFrequencyData(h.ab); let s = 0; for (let i = 2; i < 40; i++) s += h.ab[i]; return clamp(s / 38 / 150); };
