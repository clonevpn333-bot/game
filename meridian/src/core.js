// Core: renderer, post, clock, input, audio, saves.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { AO, Lens } from './ao.js';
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
Save.set = Object.assign({ sens: 1, vol: .9, voice: 1, music: .7, subs: 1, shake: 1, ext: 1, invert: 0, quality: 1, easy: 0, flash: 0, assist: 0, auto: 0, cool: 0 }, Save.set);
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(Save)); } catch { } };

/* ---------- renderer ---------- */
export const R = { shake: 0, fade: 1, fadeTo: 0, fadeRate: 1.2, flash: 0, flashCol: new THREE.Color('#fff'), radial: 0, desat: 0, tint: new THREE.Color(1, 1, 1), lift: 0, apt: 0, focus: 5 };
// A pixel a shader could not work out must never reach the bloom: blurred, one of them is a black box over half the picture.
export const SOUND = (n, t) => `vec3 ${n}(vec2 q){vec3 c=texture2D(${t},q).rgb;return vec3(c.r>0.?min(c.r,2e4):0.,c.g>0.?min(c.g,2e4):0.,c.b>0.?min(c.b,2e4):0.);}`;
const Final = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fade: { value: 0 }, flash: { value: 0 }, fc: { value: R.flashCol }, radial: { value: 0 }, desat: { value: 0 }, tint: { value: R.tint }, expo: { value: 1 }, vig: { value: 1 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,fade,flash,radial,desat,expo,vig;uniform vec3 fc,tint;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
  ${SOUND('G','tDiffuse')}
  void main(){vec2 d=u-.5;vec3 c=vec3(0.);float ca=.0005+radial*.006;
   if(radial>.01){for(int i=0;i<8;i++){float k=1.-float(i)*radial*.018;c+=G(.5+d*k);}c/=8.;}
   else{c.r=G(u+d*ca).r;c.g=G(u).g;c.b=G(u-d*ca).b;}
   c*=expo*tint;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l),desat);
   c=mix(c,c*c*(3.-2.*c),.18);
   c*=1.-vig*smoothstep(.25,.95,dot(d,d)*2.2)*.42;c=mix(c,fc,flash);c*=1.-fade;
   c=pow(max(c,0.),vec3(1./2.2));c+=(h(u*vec2(1920.,1080.))-.5)*.028;gl_FragColor=vec4(c,1.);}`
};
export let renderer, composer, bloom, final, ao;
export const camera = new THREE.PerspectiveCamera(58, 1, .06, 9000);
let rpass, glass;
export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: [0, 2, 4][Save.set.quality | 0], depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  composer = new EffectComposer(renderer, rt);
  rpass = new RenderPass(new THREE.Scene(), camera); composer.addPass(rpass);
  if (Save.set.quality) { ao = new AO(camera, Save.set.quality > 1 ? 20 : 14, Save.set.quality < 2); composer.addPass(ao); glass = new Lens(camera, ao, R); composer.addPass(glass); }
  bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .7, 1.0); composer.addPass(bloom); { const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('void main() {', SOUND('G', 'tDiffuse') + 'void main() {').replace('texture2D( tDiffuse, vUv )', 'vec4( G( vUv ), 1.0 )'); m.needsUpdate = true; }
  final = new ShaderPass(Final); final.material.uniforms.fc.value = R.flashCol; final.material.uniforms.tint.value = R.tint; composer.addPass(final);
  resize(); addEventListener('resize', resize);
}
export let ratio = 1;
export function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  // a budget of pixels, not a multiple of the screen: a laptop with a very fine screen should not have to draw four times the picture
  const q = Save.set.quality | 0; ratio = Math.min(devicePixelRatio || 1, [1, 1.5, 2][q], Math.sqrt([.95e6, 1.75e6, 3.4e6][q] / (w * h))) * R_scale;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
let R_scale = 1, slow = 0, frames = 0;
export function adapt(ms) { // step the resolution down on slow machines
  if (++frames < 60) return; slow = lerp(slow, Math.min(ms, 60), .03);
  if (slow > (Save.set.cool ? 40 : 21) && R_scale > .55) { R_scale -= .12; frames = 0; slow = 16; resize(); }
}
export function draw(scene, t) {
  rpass.scene = scene; if (ao) { ao.enabled = scene.userData.ao !== false; glass.enabled = ao.enabled && R.apt > .02 && !Save.set.cool; } const u = final.material.uniforms;
  u.t.value = t % 10; u.fade.value = R.fade; u.flash.value = Math.min(Save.set.flash ? .05 : .42, clamp(R.flash) * .6); u.radial.value = R.radial; u.desat.value = R.desat; u.expo.value = scene.userData.expo || 1;
  bloom.strength = scene.userData.bloom ?? .22; bloom.enabled = Save.set.quality > 0;
  if (R.skip) return; renderer.info.reset(); const sm = renderer.shadowMap; sm.autoUpdate = false; if (sm.last !== scene || Save.set.quality > 1 || (sm.odd = !sm.odd)) { sm.needsUpdate = true; sm.last = scene; } composer.render();
}

// Draw everything a place holds once while the loading card is up, hidden things and things behind the camera included,
// so that no shader is built and no picture is sent to the card in the middle of a fight.
export async function prewarm(scene) {
  if (R.skip || !renderer) return; const was = []; scene.traverse(o => { if (o.isLight || o === scene) return; if (!o.visible || o.frustumCulled) { was.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; } });
  try { renderer.setRenderTarget(composer.readBuffer); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await Promise.race([p, new Promise(r => setTimeout(r, 6000))]); draw(scene, 0); } catch (e) { console.warn('prewarm', e.message); }
  for (let i = 0; i < was.length; i += 3) { was[i].visible = was[i + 1]; was[i].frustumCulled = was[i + 2]; }
}

// build the shaders for something that is about to be needed, in the background, under this place's own light
export function ready(o, scene) { if (R.skip || !renderer) return; try { renderer.setRenderTarget(composer.readBuffer); renderer.compileAsync(o, camera, scene).catch(() => 0); } catch (e) { console.warn('ready', e.message); } renderer.setRenderTarget(null); }

/* ---------- input: six verbs ---------- */
export const I = {
  mx: 0, my: 0, lx: 0, ly: 0, held: {}, hit: {}, up: {}, any: false, locked: false, touch: false, pad: false, bot: null, _k: {}, _dx: 0, _dy: 0, _press: new Set(), _rel: new Set(), enabled: false
};
const MAP = { Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'use', KeyF: 'fire', KeyC: 'alt', KeyQ: 'swap', Tab: 'swap', KeyJ: 'fire', KeyK: 'alt' };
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
  const k = I._k; let mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), my = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
  if (I._tx || I._ty) { mx = I._tx; my = I._ty; }
  let lx = I._dx * .0022 * Save.set.sens + (I._edge || 0) * dt * 2, ly = I._dy * .0022 * Save.set.sens; I._dx = I._dy = 0;
  // a laptop has no mouse: the arrows look and aim, gently at first and then faster
  { const ax = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), ay = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); I._ar = ax || ay ? Math.min(1, (I._ar || 0) + dt * 2.2) : 0; const v = (.35 + .65 * I._ar) * dt * Save.set.sens; lx += ax * v * 2.5; ly += ay * v * 1.5; }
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
  busS = c.createGain(); busV = c.createGain(); busM = c.createGain(); busS.gain.value = .8; busV.gain.value = 1.5 * Save.set.voice; busM.gain.value = .85 * Save.set.music; busS.connect(master); busV.connect(master); busM.connect(master); A.busM = busM; A.busS = busS; A.busV = busV;
  Orch.noise = noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  verb = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); } verb.buffer = ir; const vg = A.vg = c.createGain(); vg.gain.value = .16; verb.connect(vg); vg.connect(master); busS.connect(verb); setTimeout(() => { Orch.load && Orch.load(); loadRec(); }, 0);
}
export const setVol = () => { if (!A.ctx) return; A.g.gain.value = Save.set.vol; busV.gain.value = 1.5 * Save.set.voice; busM.gain.value = .85 * Save.set.music; };
export const Orch = { ready: false };
export const Score = { get mode() { return this._m; }, set mode(v) { this._m = v; this._ov = null; }, _m: '', _ov: null, beat: '', sense: {} };
const spat = Orch.spat = (pos, vol = 1, out = busS) => { const g = A.ctx.createGain(); let v = vol, pan = 0; if (pos) { const d = pos.distanceTo(A.list); v = vol / (1 + d * d * .0022 + d * .03); const r = V().subVectors(pos, A.list).normalize(); pan = clamp(r.dot(A.right) * .8, -1, 1); } g.gain.value = v; if (A.ctx.createStereoPanner) { const p = A.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); return g; };
export function noise({ f = 800, f2 = f, q = 1, dur = .2, vol = .5, type = 'bandpass', at, atk = .005 }) {
  const c = A.ctx; if (!c || A.sims) return; const t = c.currentTime, s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(Math.max(20, f), t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl); fl.connect(g); g.connect(spat(at)); s.start(t, Math.random()); s.stop(t + dur + .05);
}
export function tone({ f = 220, f2 = f, dur = .2, vol = .3, type = 'sine', at, atk = .005, delay = 0, out }) {
  const c = A.ctx; if (!c || A.sims) return; if (Orch.ready && f < 3000) { const m = 69 + 12 * Math.log2(f / 440); if (f < 130) Orch.foley('bd', null, vol * 1.5, at, { x: vol > .3 ? 'hit' : 'soft', rate: clamp(f / 75, .55, 1.6), delay, dur: Math.max(dur, .35) }); else if (type === 'sawtooth' || type === 'square') Orch.foley('sp', clamp(m, 40, 84), vol * .8, at, { delay, snap: 1 }); else if (dur > .6) Orch.foley(m > 76 ? 'gl' : 'hp', clamp(m, 30, 100), vol * 1.6, at, { delay, snap: 1 }); else Orch.foley(m > 60 ? 'vz' : 'cz', clamp(m, 40, 88), vol * 1.3, at, { delay, snap: 1 }); return; } const t = c.currentTime + delay, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t + dur); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(spat(at, 1, out || busS)); o.start(t); o.stop(t + dur + .05);
}
/* recorded effects, assets/x. Until they are decoded, or if they cannot be, the made ones below play instead */
// what goes round and round: its last few thousandths are led into its first, so nobody hears where
export function mend(b, l) { if (!l) return b; const x = b.getChannelData(0), s = Math.round(l[0] * b.sampleRate), e = Math.min(x.length, Math.round(l[1] * b.sampleRate)), n = Math.min(s, Math.round(.012 * b.sampleRate)); for (let i = 1; i <= n; i++) { const k = i / n; x[e - n + i - 1] = x[e - n + i - 1] * (1 - k) + x[s - n + i - 1] * k; } return b; }
export const Rec = { idx: {}, buf: {}, live: new Set() };
async function loadRec() {
  if (Rec.want) return; Rec.want = 1; const P = window.PACK, get = async f => P ? P('x/' + f).buffer : (await fetch('/assets/x/' + f)).arrayBuffer();
  try { Rec.idx = JSON.parse(new TextDecoder().decode(await get('index.json'))); for (const n in Rec.idx) { const k = Rec.idx[n].n; if (!k) Rec.buf[n] = mend(await A.ctx.decodeAudioData(await get(n + '.ogg')), Rec.idx[n].loop); else { const L = []; for (let i = 1; i <= k; i++) L.push(await A.ctx.decodeAudioData(await get(n + i + '.ogg'))); Rec.buf[n] = L; } } } catch (e) { console.warn('effects', e.message); }
}
// a family of takes never gives the same one twice running. o.i picks one
export function rec(name, { at, vol = 1, rate = 1, delay = 0, out, i } = {}) {
  const c = A.ctx; let b = Rec.buf[name]; if (!c || A.sims || !b) return null; if (Array.isArray(b)) { const n = b.length, m = Rec.idx[name]; let k = i ?? Math.random() * n | 0; if (i === undefined && n > 1 && k === m.was) k = (k + 1) % n; m.was = k; b = b[k % n]; }
  if (at && vol < 3 && at.distanceTo(A.list) > 90) return null; const t = c.currentTime + delay, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out || spat(at)); s.start(t);
  const h = { long: b.duration > 3, stop(k = .4) { try { g.gain.setTargetAtTime(0, c.currentTime, k / 3); s.stop(c.currentTime + k * 1.5); } catch { } } }; Rec.live.add(h); s.onended = () => Rec.live.delete(h); return h;
}
const vary = (k = .12) => 1 + (Math.random() * 2 - 1) * k;
export const S = {
  whoosh: (at, v = .4) => rec(v > .75 ? 'heavy_whooshes' : 'whooshes', { at, vol: v * 1.25, rate: vary(.14) }) || noise({ f: 500, f2: 1800, q: 1.2, dur: .18, vol: v, at, atk: .05 }),
  heavy: (at, v = .5) => rec('heavy_whooshes', { at, vol: v * 1.1, rate: vary(.1) }) || noise({ f: 260, f2: 900, q: 1, dur: .3, vol: v, at, atk: .1 }),
  hit: (at, v = .7) => { const p = .85 + Math.random() * .3; const k = rec(Rec.buf.blows && Math.random() < .8 ? 'blows' : 'punch', { at, vol: v * 1.05, rate: .98 * vary(.13) }) ? .4 : 1; noise({ f: 1100 * p, f2: 150, q: .7, dur: .13, vol: v * 1.1 * k, at }); noise({ f: 5200 * p, f2: 1800, q: .6, dur: .035, vol: v * .8 * k, at, atk: .001 }); tone({ f: 100 * p, f2: 42, dur: .3, vol: v * .8, at, atk: .002 }); if (v > .55) Orch.foley?.('sn', null, v * .16, at, { x: 'hit', rate: .7 }); },
  thud: (at, v = .8) => { const k = rec('falls', { at, vol: v, rate: vary(.1) }) ? .5 : 1; v *= k; tone({ f: 95, f2: 34, dur: .35, vol: v, at }); noise({ f: 300, f2: 90, q: .7, dur: .25, vol: v * .5, at }); },
  clang: (at, v = .35) => { if (v <= .2 ? rec('latches', { at, vol: v * 4, rate: vary(.08) }) : rec('clangs', { at, vol: v * 1.2, rate: vary(.14) })) return; const r = .3 + Math.random() * .1; if (!Orch.foley?.('tg', null, v * 1.1, at, { rate: r, dur: .9 })) tone({ f: 811, dur: .4, vol: v * .4, type: 'triangle', at }); Orch.foley?.('tg', null, v * .6, at, { rate: r * 1.58, dur: .5 }); noise({ f: 4000, f2: 2500, dur: .06, vol: v, at }); },
  shield: (at, v = .8) => { rec('shield', { at, vol: v, rate: vary(.07) }) || S.clang(at, v); },
  cloth: (at, v = .3) => rec('cloth', { at, vol: v, rate: vary(.1) }), debris: (at, v = .5) => rec('rubble', { at, vol: v, rate: vary(.1) }), giant: (at, v = .5) => rec('steps_giant', { at, vol: v, rate: vary(.06) }) || S.boom(at, v),
  claw: at => { if (rec('claws', { at, vol: .6, rate: vary(.12) })) return; noise({ f: 5200, f2: 2600, q: 3, dur: .16, vol: .32, at }); Orch.foley?.('tg', null, .05, at, { rate: .9, dur: .25 }); },
  // a crowd a long way off is a murmur of feet, not every boot
  step: (at, s = 1) => { const g = A.ground; if (at && A.ctx) { const d = at.distanceTo(A.list), t = A.ctx.currentTime; if (d > 6) { if (t - (A.stT || 0) < .05 + d * .008) return; A.stT = t; } } if (g && rec('steps_' + g, { at, vol: s < 1 ? .34 : .26, rate: (s < 1 ? .94 : 1.12) * vary(.07) })) return; noise({ f: 340 * s, f2: 120, q: .8, dur: .08, vol: .13, at }); },
  web: at => { if (rec('line', { at, vol: .6, rate: vary(.1) })) return; noise({ f: 2400, f2: 5200, q: 2, dur: .13, vol: .3, at }); Orch.foley?.('vz', 70, .2, at, { to: .6 }); },
  snap: at => { if (rec('snaps', { at, vol: .7, rate: vary(.12) })) return; noise({ f: 3800, f2: 900, q: 2, dur: .09, vol: .45, at }); Orch.foley?.('cz', 44, .4, at, { to: .7, dur: .4 }); },
  shot: at => { noise({ f: 1600, f2: 260, q: .6, dur: .16, vol: .55, at, type: 'lowpass' }); tone({ f: 120, f2: 50, dur: .3, vol: .35, at }); },
  zap: at => { if (rec('zaps', { at, vol: .6, rate: vary(.12) })) return; noise({ f: 7000, f2: 1400, q: 5, dur: .1, vol: .2, at, atk: .001 }); noise({ f: 3000, f2: 800, dur: .14, vol: .22, at }); },
  boom: (at, v = 1) => { if (rec(v < .45 && !at ? 'farblast' : 'blast', { at, vol: v * 1.1, rate: vary(.1) * (v < .35 ? 1.25 : 1) })) { tone({ f: 60, f2: 24, dur: 1.6, vol: v * .6, at }); return; } noise({ f: 420, f2: 40, q: .5, dur: 1.5, vol: v, at, type: 'lowpass' }); tone({ f: 60, f2: 24, dur: 1.6, vol: v, at }); Orch.foley?.('ti', 41, v * .5, at, { rate: .8 }); noise({ f: 2600, f2: 500, dur: .3, vol: v * .4, at }); },
  magic: (at, f = 330) => { rec('shieldup', { at, vol: .4, rate: f > 250 ? 1.1 : .8 }); const m = 69 + 12 * Math.log2(f / 440); [0, 7, 12, 16].forEach((k, i) => Orch.foley?.('hp', m + k, .22, at, { delay: i * .045, snap: 1 })); noise({ f: f * 6, f2: f * 9, q: 6, dur: .5, vol: .1, at, atk: .1 }); },
  bamf: at => { if (rec('puffs', { at, vol: .85, rate: vary(.1) })) return; noise({ f: 200, f2: 1300, q: .7, dur: .16, vol: .7, at, type: 'lowpass' }); tone({ f: 80, dur: .3, vol: .3, at }); },
  portal: at => { if (rec('tear', { at, vol: .7, rate: vary(.06) })) return; Orch.foley?.('cy', null, .3, at, { x: 'soft', rate: .7, dur: 1.4, a: .3 }); noise({ f: 300, f2: 1800, q: 4, dur: .8, vol: .25, at, atk: .2 }); },
  card: at => { Orch.foley?.('vz', 79, .2, at, { to: 1.4, dur: .25 }); noise({ f: 3000, f2: 6000, dur: .12, vol: .15, at }); },
  blade: (at, v = .5) => rec('blades', { at, vol: v, rate: vary(.1) }), splash: (at, v = .8) => rec('splash', { at, vol: v, rate: vary(.05) }),
  ring: at => { if (rec('ice_ring', { at, vol: .34, rate: vary(.03) })) return; for (const m of [79, 86]) Orch.foley?.('gl', m, .12, at, { snap: 1, dur: 1.6 }); },
  groan: (at, v = .5) => { if (rec('groans', { at, vol: v * 1.1, rate: vary(.12) })) return; Orch.foley?.('tu', 34, v * .55, at, { to: .75, dur: 1.5, a: .3 }); Orch.foley?.('cb', 30, v * .6, at, { to: .7, dur: 1.5, a: .3 }); noise({ f: 210, f2: 120, q: 7, dur: 1.2, vol: v, at, atk: .2 }); },
  tick: () => Orch.foley?.('wb', null, .1, null, { x: 'hit', rate: 1.3 }), ok: () => { Orch.foley?.('hp', 67, .3, null, { snap: 1 }); Orch.foley?.('hp', 74, .28, null, { snap: 1, delay: .1 }); },
  breath: (v = 1, out) => rec('breaths', { vol: Math.min(.5, .32 * v), rate: vary(.05), i: Rec.idx.breaths ? (Math.random() * Rec.idx.breaths.n / 2 | 0) * 2 + (out ? 1 : 0) : undefined }) || noise({ f: out ? 620 : 1150, f2: out ? 380 : 1500, q: 1.1, dur: out ? .62 : .42, vol: .1 * v, type: 'bandpass', atk: .16 }), heart: (v = 1) => { if (rec('heartbeat', { vol: .8 * v })) return; tone({ f: 58, f2: 40, dur: .35, vol: .26 * v }); tone({ f: 50, f2: 36, dur: .4, vol: .2 * v, delay: .2 }); }, ear: (k = 1) => { tone({ f: 3900, f2: 3820, dur: 1.7 * k, vol: .028, atk: .02 }); if (A.g) { const g = A.g.gain, n = A.g.context.currentTime, v0 = Save.set.vol; g.cancelScheduledValues(n); g.setValueAtTime(v0 * .42, n); g.linearRampToValueAtTime(v0, n + 1.5 * k); } },
  soft: () => Orch.foley?.('hp', 62, .22, null, { snap: 1 }), warn: at => { Orch.foley?.('vz', 81, .34, at, { snap: 1 }); Orch.foley?.('vz', 82, .2, at, { delay: .05 }); },
  thunder: (at, v = 1) => { if (rec('thunderclap', { at, vol: v, rate: vary(.1) })) return; noise({ f: 6000, f2: 300, q: .4, dur: .25, vol: v * .8, at, type: 'lowpass' }); noise({ f: 200, f2: 50, q: .5, dur: 2.4, vol: v, at, type: 'lowpass', atk: .06 }); },
};
// Sustained sounds. loop(name, {f, vol, ...}) each frame; loops not refreshed fade out.
export function loop(name, o) {
  const c = A.ctx; if (!c || A.sims) return; let L = A.loops[name];
  if (o.smp && !Rec.buf[o.smp] && !o.noise && !o.f) return; if (L && o.smp && !L.smp && Rec.buf[o.smp]) { L.live = -1; A.loops[name + '~'] = L; L = null; }   // it began before the recording was ready
  if (!L) {
    L = A.loops[name] = { g: c.createGain() }; L.g.gain.value = 0;
    if (o.smp && Rec.buf[o.smp]) { const s = L.src = c.createBufferSource(), [a, b] = Rec.idx[o.smp].loop; s.buffer = Rec.buf[o.smp]; s.loop = true; s.loopStart = a; s.loopEnd = b; s.playbackRate.value = o.rate || 1; s.connect(L.g); s.start(0, a + Math.random() * (b - a)); L.smp = 1; }
    else if (o.noise) { const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; L.f = c.createBiquadFilter(); L.f.type = o.type || 'bandpass'; L.f.Q.value = o.q ?? 1; s.connect(L.f); L.f.connect(L.g); s.start(0, Math.random()); L.src = s; }
    else if (Orch.ready) { L.dr = Orch.drone(o); L.dr.out.connect(L.g); }
    else { L.os = (o.parts || [1]).map((k, i) => { const x = c.createOscillator(); x.type = o.type || 'sine'; x.frequency.value = o.f * k; x.detune.value = i * 4; const h = c.createGain(); h.gain.value = 1 / (o.parts?.length || 1); x.connect(h); h.connect(L.g); x.start(); return [x, k]; }); }
    L.p = c.createStereoPanner ? c.createStereoPanner() : null; if (L.p) { L.g.connect(L.p); L.p.connect(o.music ? busM : busS); } else L.g.connect(o.music ? busM : busS);
  }
  const t = c.currentTime; let v = L.smp ? o.sv ?? o.vol * (o.sg || 1) : o.vol; if (o.at) { const d = o.at.distanceTo(A.list); v /= 1 + d * d * .002 + d * .03; if (L.p) L.p.pan.setTargetAtTime(clamp(V().subVectors(o.at, A.list).normalize().dot(A.right) * .8, -1, 1), t, .05); }
  L.g.gain.setTargetAtTime(v, t, o.glide || .08); if (L.f) L.f.frequency.setTargetAtTime(Math.max(20, o.f), t, .06); else if (L.dr) L.dr.set(o.f); else if (L.smp) L.src.playbackRate.setTargetAtTime(o.rate || (o.rr ? clamp(o.f / o.rr, .6, 1.7) : 1), t, .1); else L.os.forEach(([x, k]) => x.frequency.setTargetAtTime(o.f * k, t, .06)); L.live = 3;
}
// what a place sounds like when nobody is doing anything, and what is under your feet. After a hush it stays quiet for a while and comes back slowly
const PLACE = { radio: ['hall', .1, 'wood'], space0: [0, 0, 'metal'], street: ['city', .2, 'stone'], command: ['machine', .06, 'metal'], gunroom: ['machine', .14, 'metal'], house: ['wind_soft', .16, 'grass'], school: ['wind_soft', .14, 'grass'], shore: ['sea', .3, 'grit'], undersea: ['deep', .22, 'stone'], bureau: ['hall', .16, 'stone'], castle: ['hall', .2, 'stone'], oris: ['wind_open', .1, 'grass'], tree: ['forest', .24, 'grass'], court: ['wind_open', .16, 'stone'], gap: [0, 0, 'metal'], room: ['hall', .07, 'wood'], rubble: ['fire', .16, 'grit'], vault: ['hall', .24, 'stone'], arena: [0, 0, 'grit'], roof: [0, 0, 'stone'], throne: ['hall', .16, 'stone'], throneWhite: ['hall', .16, 'stone'], study: [0, 0, 'stone'], canto: [0, 0, 'stone'], observatory: [0, 0, 'wood'] };
export function placeTick(key, off) { const p = PLACE[key]; A.ground = p ? p[2] : null; if (!p || !p[0] || off || !A.ctx || !Rec.buf[p[0]]) return; loop('place', { smp: p[0], vol: p[1] * clamp((A.ctx.currentTime - (A.hushT ?? -99) - 2.5) / 6), glide: .5 }); }
export function loopsTick() { for (const k in A.loops) { const L = A.loops[k]; if (L.live-- < 0) { L.g.gain.setTargetAtTime(0, A.ctx.currentTime, .15); if (L.live < -90) { try { L.src?.stop(); L.dr?.stop(); L.os?.forEach(o => o[0].stop()); } catch { } L.g.disconnect(); delete A.loops[k]; } } } }
export const hush = () => { A.hushT = A.ctx ? A.ctx.currentTime : 0; for (const k in A.loops) A.loops[k].live = 0; for (const h of Rec.live) if (h.long) h.stop(); };

// Almost nothing, held. Used after a world is gone.
export const choir = (notes, dur = 8, vol = .12) => Orch.hymn?.(notes, dur, vol);
export const scoreTick = () => Orch.tick?.();

/* ---------- voices: one packed string of small mp3s ---------- */
export const Voice = { idx: {}, bytes: null, cache: new Map(), live: [] };
export async function initVoice() {
  if (Voice.want) return Voice.want; return Voice.want = (async () => { try { const P = window.PACK, dec = k => P(k); const j = P ? new TextDecoder().decode(dec('v/index.json')) : await (await fetch('/assets/v/index.json')).text(); Voice.bytes = P ? dec('v/voices.bin') : new Uint8Array(await (await fetch('/assets/v/voices.bin')).arrayBuffer()); Voice.idx = JSON.parse(j); } catch (e) { console.warn('voices', e.message); } })();
}
export const vlen = id => Voice.idx[id]?.[2] || 0;
export const vdur = (id, text) => Voice.idx[id] ? Voice.idx[id][2] : .7 + (text || '').length * .058;
export async function vbuf(id) { const e = Voice.idx[id]; if (!e || !A.ctx) return null; if (Voice.cache.has(id)) return Voice.cache.get(id); const p = A.ctx.decodeAudioData(Voice.bytes.slice(e[0], e[0] + e[1]).buffer).catch(() => null); Voice.cache.set(id, p); if (Voice.cache.size > 60) Voice.cache.delete(Voice.cache.keys().next().value); return p; }
export function speak(id, o = {}) {
  if (!A.ctx || A.sims) return { stop() { } }; const h = { dead: false, stop() { h.dead = true; try { h.g.gain.setTargetAtTime(0, A.ctx.currentTime, .04); h.s.stop(A.ctx.currentTime + .2); } catch { } },
    left() { if (!h.b || h.off !== undefined || A.ctx.state !== 'running') return null; const x = h.b.duration - (A.ctx.currentTime - h.t0); return x > 0 ? x : null; },   // by the sound card's own clock
    hold() { h.held = 1; if (h.b && h.off === undefined) { h.off = Math.max(0, A.ctx.currentTime - h.t0); try { h.s.stop(); } catch { } } },
    go() { if (!h.held) return; h.held = 0; if (h.dead || h.off === undefined) return; const o = h.off; h.off = undefined; if (o < h.b.duration) h.play(Math.max(0, o - .12)); } };
  vbuf(id).then(b => {
    if (!b || h.dead) return; const c = A.ctx, s = c.createGain(), g = h.g = c.createGain(); g.gain.value = o.vol ?? 1; let n = s; h.b = b; h.play = f => { const q = h.s = c.createBufferSource(); q.buffer = b; q.connect(s); h.t0 = c.currentTime - f; q.start(0, f); };
    if (o.fx === 'broken') { const h = c.createBiquadFilter(), l = c.createBiquadFilter(), w = c.createWaveShaper(), d = c.createGain(), t = c.currentTime; h.type = 'highpass'; h.frequency.value = 520; l.type = 'lowpass'; l.frequency.value = 2500; w.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 5)); let q = .3; while (q < b.duration) { const z = .03 + Math.random() * .09; d.gain.setValueAtTime(.06, t + q); d.gain.setValueAtTime(1, t + q + z); q += z + .18 + Math.random() * .8; } n.connect(h); h.connect(l); l.connect(w); w.connect(d); n = d; g.gain.value *= .7; }
    if (o.fx === 'radio') { const a = c.createBiquadFilter(); a.type = 'bandpass'; a.frequency.value = 1500; a.Q.value = .9; const w = c.createWaveShaper(); w.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3.2)); n.connect(a); a.connect(w); n = w; g.gain.value *= .8; }
    if (o.fx === 'mind') { const a = c.createBiquadFilter(); a.type = 'lowpass'; a.frequency.value = 2400; n.connect(a); n = a; const w = c.createGain(); w.gain.value = 1.6; a.connect(w); w.connect(verb); }
    if (o.fx === 'hall') { const w = c.createGain(); w.gain.value = .9; n.connect(w); w.connect(verb); }
    n.connect(g); g.connect(o.at ? spat(o.at(), 1.5, busV) : busV); if (h.held) h.off = 0; else h.play(0); if (o.bus) o.bus(g);
    h.an = null; if (o.onAmp && c.createAnalyser) { const an = c.createAnalyser(); an.fftSize = 256; g.connect(an); h.an = an; h.ab = new Uint8Array(128); }
  }); return h;
}
export const ampOf = h => { if (!h?.an) return null; h.an.getByteFrequencyData(h.ab); let s = 0; for (let i = 2; i < 40; i++) s += h.ab[i]; return clamp(s / 38 / 150); };
