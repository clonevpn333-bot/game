// Engine bootstrap: renderer, post-processing, input, menus, chapter flow, main loop.
import { paintTick } from './paint.js';
import { THREE, G, CANCEL, updateWaiters, updateTweens, clamp } from './core.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { applyHandheld, restoreHandheld } from './handheld.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { A } from './audio.js';
import { Lens } from './lens.js';
import { HUD, HANDLE, FULLNAME } from './hud.js';
import { initGuide, updateGuide } from './guide.js';
import { initBeacons, updateBeacons } from './beacons.js';
import { updateDread } from './dread.js';
import { FX } from './fx.js';
import { Player } from './player.js';
import { EnemyManager } from './enemies.js';
import { JOE_CHAPTERS, LOG_LIST, playLog, PORTKEY } from './story.js';
import { M2_CHAPTERS, motherTest } from './mission2.js';
import { ODY_CHAPTERS } from './odychapters.js';
import { EVIDENCE, evidence, viewEvidence, evidenceSrc } from './evidence.js';
const LIST = () => (G.campaign === 'joe' ? JOE_CHAPTERS : G.campaign === 'm2' ? M2_CHAPTERS : ODY_CHAPTERS);
import { clearWorld, spaceWorld } from './worlds.js';
import { loadPhotos } from './phototex.js';

const $ = (id) => document.getElementById(id);
const loadBar = (p, msg) => { $('loadi').style.width = p + '%'; if (msg) $('loadmsg').textContent = msg; };

// ---------- settings & save ----------
const SAVE_KEY = 'jupiter2011.v1';
let save = { unlocked: 0, settings: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch (e) { /* storage unavailable */ }
// saves from the 9-chapter cut: map them onto the 6-chapter one
if (!save.v) { save.unlocked = [0, 0, 1, 2, 3, 3, 4, 4, 5][save.unlocked || 0] || 0; save.v = 2; }
// v3: the Waldron Tapes prologue went in front, so everything moved down one
if (save.v === 2) { if (save.unlocked > 0) save.unlocked += 1; save.v = 3; }
Object.assign(G.settings, save.settings || {});
function persist() { try { save.settings = G.settings; localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
function detectQuality() {
  if (G.settings.quality) return G.settings.quality;
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  const coarse = matchMedia('(pointer: coarse)').matches;
  return cores <= 4 || mem <= 4 || coarse || /CrOS/.test(navigator.userAgent) ? 'low' : 'high';
}
G.quality = detectQuality();

// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
G.renderer = renderer;
const scene = new THREE.Scene(); G.scene = scene;
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.05, 2000); camera.rotation.order = 'YXZ'; G.camera = camera; scene.add(camera);
const vmScene = new THREE.Scene(); G.vmScene = vmScene;
const vmCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 10); G.vmCam = vmCam;
vmScene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a3430, 1.1));
const vmKey = new THREE.DirectionalLight(0xffffff, 1.6); vmKey.position.set(1, 2, 1); vmScene.add(vmKey);
G.vmLight = vmKey;
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex; vmScene.environment = envTex; vmScene.environmentIntensity = 0.6;

// post
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const vmPass = new RenderPass(vmScene, vmCam); vmPass.clear = false; vmPass.clearDepth = true; composer.addPass(vmPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.45, 0.88); composer.addPass(bloom);
composer.addPass(new OutputPass());
// camcorder smear: blends each frame with the last one, more when the camera whips around
class SmearPass extends Pass {
  constructor() {
    super();
    const o = { type: THREE.HalfFloatType };
    this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    this.mat = new THREE.ShaderMaterial({ uniforms: { tNew: { value: null }, tOld: { value: null }, k: { value: 0.25 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tNew, tOld; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = mix(texture2D(tNew, vUv), texture2D(tOld, vUv), k); }', depthTest: false, depthWrite: false });
    this.copyM = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: this.mat.vertexShader,
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }', depthTest: false, depthWrite: false });
    this.q = new FullScreenQuad(this.mat); this.q2 = new FullScreenQuad(this.copyM);
  }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); }
  render(r, write, read) {
    this.mat.uniforms.tNew.value = read.texture; this.mat.uniforms.tOld.value = this.a.texture;
    r.setRenderTarget(this.b); this.q.render(r);
    this.copyM.uniforms.t.value = this.b.texture;
    r.setRenderTarget(this.renderToScreen ? null : write); this.q2.render(r);
    const t = this.a; this.a = this.b; this.b = t;
  }
}
const smear = new SmearPass(); composer.addPass(smear);
const vhs = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amount: { value: 0.55 }, dmg: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, dith: { value: 1 },
    blood: { value: Lens.tex }, bloodAmt: { value: 0 }, pulse: { value: 0 }, glitch: { value: 0 }, distort: { value: 1 }, focus: { value: 0 }, nv: { value: 0 }, expo: { value: 1 }, trip: { value: 0 }, tripHue: { value: 0 }, mblur: { value: 0 }, mdir: { value: new THREE.Vector2(0, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, blood; uniform float dith, time, amount, dmg, bloodAmt, pulse, glitch, distort, focus, nv, expo, trip, tripHue, mblur; uniform vec2 res, mdir; varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
    float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
    vec3 hueRot(vec3 c, float a){ vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
    void main(){
      vec2 uv = vUv;
      // the trip: the frame breathes and swims
      if (trip > 0.001) {
        uv = 0.5 + (uv - 0.5) * (1.0 - trip * 0.035 * sin(time * 1.3));
        uv += trip * vec2(sin(uv.y * 7.0 + time * 1.1), cos(uv.x * 5.0 + time * 0.9)) * 0.009;
      }
      // wide helmet-cam lens: barrel distortion
      vec2 cc = uv - 0.5; float r2 = dot(cc, cc);
      uv = 0.5 + cc * (1.0 + (0.11 * r2 + 0.06 * r2 * r2) * distort) / (1.0 + 0.032 * distort);
      // digital breakup: macroblocks + torn lines when the signal is disturbed
      float g = glitch;
      vec2 blk = floor(uv * vec2(32.0, 18.0));
      float gb = rnd(blk + floor(time * 14.0));
      if (gb < g * 0.22) uv.x += (rnd(blk.yx + time) - 0.5) * 0.06 * g;
      float tear = step(0.985 - g * 0.06, rnd(vec2(floor(uv.y * 90.0), floor(time * 20.0))));
      uv.x += tear * (rnd(vec2(time)) - 0.5) * 0.05 * (0.25 + g);
      uv.x += (rnd(vec2(time, floor(uv.y * 240.0))) - 0.5) * 0.0012 * amount;
      // old tape: the picture wobbles a hair, and the bottom few lines are the head-switch band
      uv.x += sin(uv.y * 3.0 + time * 1.7) * 0.0009 * amount + sin(time * 0.37) * 0.0006 * amount;
      float hsw = smoothstep(0.035, 0.0, uv.y) * amount;
      uv.x += hsw * (0.02 + 0.03 * rnd(vec2(floor(uv.y * 200.0), floor(time * 30.0))));
      // wet lens refraction from blood
      vec4 bl = texture2D(blood, vec2(vUv.x, 1.0 - vUv.y));
      float ba = bl.a * bloodAmt;
      float bx = texture2D(blood, vec2(vUv.x + 0.004, 1.0 - vUv.y)).a - bl.a;
      float by = texture2D(blood, vec2(vUv.x, 1.0 - vUv.y - 0.006)).a - bl.a;
      uv += vec2(bx, by) * 0.03 * bloodAmt;
      vec2 dir = uv - 0.5; float d = dot(dir, dir);
      float ca = (0.0015 + d * 0.008) * amount + dmg * 0.006 + g * 0.006 + pulse * 0.002;
      vec3 col = vec3(texture2D(tDiffuse, uv + dir * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - dir * ca).b);
      // VHS: soft luma, colour that bleeds out sideways to the right (it lives at a quarter of the resolution)
      if (amount > 0.01) {
        vec2 px = vec2(1.0 / res.x, 0.0) * max(1.0, res.y / 360.0);
        vec3 s1 = texture2D(tDiffuse, uv - px * 1.5).rgb, s2 = texture2D(tDiffuse, uv + px * 1.5).rgb;
        vec3 c1 = texture2D(tDiffuse, uv - px * 4.0).rgb, c2 = texture2D(tDiffuse, uv - px * 8.0).rgb, c3 = texture2D(tDiffuse, uv - px * 12.0).rgb;
        float Y = dot(col * 0.5 + (s1 + s2) * 0.25, vec3(0.299, 0.587, 0.114));
        vec3 chroma = (col + c1 + c2 + c3) * 0.25; float cy = dot(chroma, vec3(0.299, 0.587, 0.114));
        vec3 vhsCol = vec3(Y) + (chroma - vec3(cy)) * 0.9;
        col = mix(col, vhsCol, 0.75 * amount);
      }
      // autofocus hunting: the whole image goes soft, then snaps back
      if (focus > 0.01) {
        float fr = focus * 0.0032;
        vec3 b = texture2D(tDiffuse, uv + vec2(fr, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(fr, 0.0)).rgb + texture2D(tDiffuse, uv + vec2(0.0, fr * 1.7)).rgb + texture2D(tDiffuse, uv - vec2(0.0, fr * 1.7)).rgb
               + texture2D(tDiffuse, uv + vec2(fr, fr) * 0.7).rgb + texture2D(tDiffuse, uv - vec2(fr, fr) * 0.7).rgb;
        col = mix(col, b / 6.0, clamp(focus * 1.1, 0.0, 0.8));
      }
      // running: the shutter can't keep up, everything streaks along the way the lens is jerking
      if (mblur > 0.01) {
        vec2 md = mdir * mblur * 0.022;
        vec3 mb = col * 0.2 + texture2D(tDiffuse, uv + md * 0.33).rgb * 0.18 + texture2D(tDiffuse, uv - md * 0.33).rgb * 0.18
                + texture2D(tDiffuse, uv + md * 0.75).rgb * 0.14 + texture2D(tDiffuse, uv - md * 0.75).rgb * 0.14 + texture2D(tDiffuse, uv + md * 1.2).rgb * 0.08 + texture2D(tDiffuse, uv - md * 1.2).rgb * 0.08;
        col = mix(col, mb, clamp(mblur * 1.4, 0.0, 0.9));
      }
      // auto-exposure: lags behind sudden light changes, gain adds noise
      col *= expo;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) col = vec3(0.0);
      // macroblock colour quantise in heavy glitches
      if (gb < g * 0.08) col = floor(col * 5.0) / 5.0 + vec3(0.0, 0.05 * g, 0.0);
      // home-video look: faded, warm, a little magenta in the shadows, cream whites, milky blacks
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(l), 0.22 * amount);
      col += (vec3(0.012, -0.004, 0.018) * (1.0 - l) + vec3(0.05, 0.025, -0.035) * l) * amount;
      col = mix(col, col * vec3(1.06, 0.99, 0.86), 0.7 * amount);
      col = col * (1.0 - 0.07 * amount) + vec3(0.04, 0.032, 0.036) * amount;
      // highlights bloom out soft and warm, like a cheap CCD
      col += max(vec3(0.0), col - 0.72) * vec3(0.5, 0.36, 0.2) * amount;
      // sensor grain, stronger in the dark
      float n = rnd(uv * res + fract(time * 61.0) * 100.0) - 0.5;
      float nc = rnd(uv * res * 0.7 + fract(time * 37.0) * 50.0) - 0.5;
      col += (n * (0.045 + 0.11 * (1.0 - l)) + vec3(nc, -nc, nc * 0.5) * 0.02) * amount;
      col *= mix(1.0, 0.96 + 0.04 * sin(uv.y * res.y * 1.4 + time * 3.0), amount * 0.6);
      // a slow bright roll bar drifting up the frame, and the head-switch noise at the bottom
      col += smoothstep(0.06, 0.0, abs(fract(uv.y * 0.5 - time * 0.045) - 0.5)) * 0.025 * amount;
      col = mix(col, vec3(rnd(vec2(uv.x * 40.0, time)) * 0.6 + 0.2), hsw * 0.55);
      // blood on the glass: dark, glossy, with a lit rim
      float rim = clamp(abs(bx) + abs(by), 0.0, 1.0);
      vec3 bc = col * vec3(0.42, 0.05, 0.04) + vec3(0.16, 0.0, 0.0);
      col = mix(col, bc, smoothstep(0.05, 0.6, ba)) + vec3(0.5, 0.18, 0.16) * rim * bloodAmt * 0.8;
      // NIGHT SHOT: IR-lit green monochrome, crushed, very noisy
      if (nv > 0.01) {
        float nl = dot(col, vec3(0.3, 0.59, 0.11));
        nl = pow(clamp(nl * 2.6, 0.0, 1.0), 0.75) + n * 0.22 + nc * 0.08;
        vec3 g3 = vec3(0.32, 1.0, 0.38) * nl + vec3(0.0, 0.035, 0.01);
        col = mix(col, g3, nv);
      }
      // the trip: double vision, a sick drifting palette, crushed into a few dithered colours
      if (trip > 0.001) {
        vec3 ghost = texture2D(tDiffuse, uv + vec2(sin(time * 0.7), cos(time * 0.5)) * 0.018 * trip).rgb * expo;
        col = mix(col, max(col, ghost), 0.45 * trip);
        vec3 sick = hueRot(col, tripHue + sin(time * 0.31) * 0.6 * trip);
        sick = mix(vec3(dot(sick, vec3(0.3, 0.59, 0.11))), sick, 1.0 + 0.8 * trip);
        float lv = mix(255.0, 5.0, trip);
        vec3 q = floor(sick * lv + bayer4(gl_FragCoord.xy / max(1.0, res.y / 240.0))) / lv;
        col = mix(col, clamp(q, 0.0, 1.0), smoothstep(0.0, 0.35, trip));
      }
      // lens vignette, heartbeat squeeze, damage tint
      float vig = smoothstep(0.92, 0.12, d * (1.7 + pulse * 0.9));
      col *= mix(1.0, vig, 0.72 + nv * 0.2);
      col = mix(col, vec3(0.5, 0.02, 0.0), dmg * smoothstep(0.06, 0.55, d * 2.2) * 0.8);
      // a small palette, ordered-dithered on the pixel grid: the crunchy banding in the dark
      if (dith > 0.5) col = floor(clamp(col, 0.0, 1.0) * 26.0 + bayer4(gl_FragCoord.xy)) / 26.0;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
composer.addPass(vhs);

// Mouthwashing-style chunky pixels: the 3D is drawn at a few hundred lines and blown up with hard edges
// (the HUD stays sharp). It is also far cheaper, which a Chromebook needs.
function pixRatio() {
  const low = G.quality === 'low', base = low ? Math.min(1, devicePixelRatio) * 0.75 : Math.min(devicePixelRatio, 1.5);
  if (G.settings.chunky === false) return base;
  return Math.min(base, (low ? 340 : 420) / Math.max(1, innerHeight));
}
function applyQuality() {
  const low = G.quality === 'low';
  bloom.enabled = !low;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.needsUpdate = true;
  if (G.player) { G.player.flash.castShadow = !low; }
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight, pr = pixRatio(), chunky = G.settings.chunky !== false;
  renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  renderer.setSize(w, h, false); composer.setSize(w, h);
  canvas.classList.toggle('px', chunky); vhs.uniforms.dith.value = chunky ? 1 : 0;
  camera.aspect = w / h; camera.updateProjectionMatrix(); vmCam.aspect = w / h; vmCam.updateProjectionMatrix();
  vhs.uniforms.res.value.set(w * pr, h * pr);
  if (G.fx) G.fx.setScale(h * renderer.getPixelRatio(), camera.fov);
}
addEventListener('resize', resize);

// ---------- input ----------
const input = { down: new Set(), pressed: new Set(), dx: 0, dy: 0, mouseL: false, mouseR: false, wheel: 0, stick: { x: 0, y: 0 } };
G.input = input;
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
G.touch = isTouch;
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  input.down.add(e.code); input.pressed.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.code === 'Enter') requestSkip();
  if (e.code === 'Space' || (G.mode === 'cut' && (e.code === 'KeyE' || e.code === 'KeyF'))) G.advance = true;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'play' || G.mode === 'cut') { if (!document.pointerLockElement || e.code === 'KeyP') pause(true); } else if (G.paused) resume(); }
  A.init();
});
addEventListener('keyup', (e) => input.down.delete(e.code));
addEventListener('blur', () => { input.down.clear(); input.mouseL = input.mouseR = false; });
canvas.addEventListener('mousedown', (e) => {
  A.init();
  if (G.mode === 'play' && !G.paused && !document.pointerLockElement && !isTouch && !G.freeCursor) lock();
  if (e.button === 0) input.mouseL = true; if (e.button === 2) input.aim = !input.aim;   // right-click / two-finger tap toggles aim, no holding
  if (G.mode === 'cut') G.advance = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) input.mouseL = false; });
addEventListener('mousemove', (e) => { if (G.mode === 'play' && !G.paused && (document.pointerLockElement || G.noLock)) { input.dx += e.movementX || 0; input.dy += e.movementY || 0; } });
addEventListener('wheel', (e) => { if (G.mode === 'play') input.wheel = Math.sign(e.deltaY); }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
let wasLocked = false;
function lock() {
  try {
    const p = canvas.requestPointerLock({ unadjustedMovement: false });
    if (p && p.catch) p.catch(() => { G.noLock = true; });
  } catch (e) { G.noLock = true; }
}
document.addEventListener('pointerlockchange', () => {
  const locked = !!document.pointerLockElement;
  if (wasLocked && !locked && (G.mode === 'play' || G.mode === 'cut') && !G.paused && !G.freeCursor) pause(true);   // a choice frees the cursor on purpose: not a pause
  wasLocked = locked;
});
document.addEventListener('pointerlockerror', () => { G.noLock = true; });

// touch controls
function buildTouch() {
  const t = $('touch'); t.classList.remove('hide');
  const stick = $('tstick'), knob = stick.querySelector('i');
  let sid = null, sx = 0, sy = 0;
  stick.addEventListener('touchstart', (e) => { const p = e.changedTouches[0]; sid = p.identifier; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  const move = (e) => { for (const p of e.changedTouches) if (p.identifier === sid) { const dx = clamp((p.clientX - sx) / 55, -1, 1), dy = clamp((p.clientY - sy) / 55, -1, 1); input.stick.x = dx; input.stick.y = -dy; input.sprint = -dy > 0.95; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; } };
  const end = (e) => { for (const p of e.changedTouches) if (p.identifier === sid) { sid = null; input.stick.x = input.stick.y = 0; input.sprint = false; knob.style.transform = ''; } };
  stick.addEventListener('touchmove', move, { passive: true }); stick.addEventListener('touchend', end); stick.addEventListener('touchcancel', end);
  const look = $('tlook'); let lid = null, lx = 0, ly = 0;
  look.addEventListener('touchstart', (e) => { const p = e.changedTouches[0]; lid = p.identifier; lx = p.clientX; ly = p.clientY; A.init(); if (G.mode === 'cut') G.advance = true; }, { passive: true });
  look.addEventListener('touchmove', (e) => { for (const p of e.changedTouches) if (p.identifier === lid) { input.dx += (p.clientX - lx) * 1.6; input.dy += (p.clientY - ly) * 1.6; lx = p.clientX; ly = p.clientY; } }, { passive: true });
  look.addEventListener('touchend', () => { lid = null; });
  const btn = (label, right, bottom, on, off) => {
    const b = document.createElement('div'); b.className = 'tb'; b.textContent = label; b.style.right = right; b.style.bottom = bottom; t.appendChild(b);
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); A.init(); on(); }, { passive: false });
    b.addEventListener('touchend', (e) => { e.preventDefault(); off && off(); }, { passive: false });
  };
  btn('FIRE', '4vw', '18vh', () => { input.fire = true; }, () => { input.fire = false; });
  btn('AIM', '4vw', '34vh', () => { input.aim = !input.aim; });
  btn('JUMP', '16vw', '8vh', () => { input.jump = true; G.advance = true; });
  btn('USE', '16vw', '24vh', () => { input.use = true; input.useTap = true; }, () => { input.use = false; });
  btn('RLD', '28vw', '8vh', () => { input.reload = true; });
  btn('SWAP', '4vw', '50vh', () => { input.swap = true; });
  btn('LIGHT', '16vw', '40vh', () => { input.pressed.add('KeyF'); });
  btn('NV', '28vw', '24vh', () => { input.pressed.add('KeyN'); });
  btn('DUCK', '28vw', '40vh', () => { input.pressed.add('KeyC'); });
  btn('II', '4vw', '82vh', () => { if (G.mode === 'play' || G.mode === 'cut') pause(true); });
}

// ---------- cutscene skip ----------
function requestSkip() { if (G.mode === 'cut' && G.canSkip) G.skipping = true; }
$('skip').addEventListener('click', (e) => { e.stopPropagation(); requestSkip(); });
$('skip').addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); requestSkip(); }, { passive: false });

// ---------- menus ----------
const menus = ['mMain', 'mChap', 'mSet', 'mHelp', 'mPause', 'mDead', 'mLogs', 'mEv'];
let menuStack = [];
function showMenu(id, push = true) {
  menus.forEach((m) => $(m).classList.toggle('hide', m !== id));
  if (push && id) menuStack.push(id);
  if (id) setTimeout(() => $(id).querySelector('.btn:not([disabled])')?.focus({ preventScroll: true }), 30);
}
function back() { menuStack.pop(); showMenu(menuStack[menuStack.length - 1] || null, false); }
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { A.play('ui'); back(); }));
document.querySelectorAll('.btn').forEach((b) => b.addEventListener('mouseenter', () => A.play('ui', 0.4)));
$('bNew').onclick = () => { A.init(); A.play('ui'); G.lock(); G.campaign = 'main'; startChapter(0); };
// Mission 2 carries on after the first mission's credits, but you can skip straight to it from the menu any time
const m2Open = () => true;
$('bCont').onclick = () => {
  A.init(); A.play('ui'); G.lock();
  if (save.last === 'm2' && m2Open()) { G.campaign = 'm2'; startChapter(save.m2Unlocked || 0); } else { G.campaign = 'main'; startChapter(Math.min(save.unlocked || 0, ODY_CHAPTERS.length - 1)); }
};
// evidence: photos found in the story (see evidence.js / IMAGE_PROMPTS.md)
G.evidence = (id) => evidence(id, { save, persist });
$('bEv').onclick = () => { A.play('ui'); buildEvList(); showMenu('mEv'); };
function buildEvList() {
  const el = $('evlist'); el.innerHTML = ''; const got = save.evidence || [];
  $('evtag').textContent = `EVIDENCE · ${got.length} / ${EVIDENCE.length} FOUND`;
  EVIDENCE.forEach((e) => {
    const have = got.includes(e.id), b = document.createElement('button'); b.className = 'chc'; b.disabled = !have;
    b.innerHTML = have ? `<img src="${evidenceSrc(e)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;filter:sepia(0.25)"><i>MISSION ${e.m}</i><span>${e.title}</span>` : `<i>MISSION ${e.m}</i><span>▮▮▮▮▮▮</span><small>NOT FOUND YET</small>`;
    b.onclick = () => { A.play('ui'); viewEvidence(e.id); };
    el.appendChild(b);
  });
}
$('bLogs').onclick = () => { A.play('ui'); buildLogList(); showMenu('mLogs'); };
function buildLogList() {
  const el = $('loglist'); el.innerHTML = '';
  const open = (save.unlocked || 0) >= 2;
  LOG_LIST.forEach((l, i) => {
    const b = document.createElement('button'); b.className = 'chc'; b.disabled = !open;
    b.innerHTML = `<i>${l.day}</i><span>${open ? l.title : '▮▮▮▮▮▮'}</span><small>${open ? l.cam : 'NOT YET RELEASED'}</small>`;
    b.onclick = () => { A.init(); A.play('ui'); startLog(i); };
    el.appendChild(b);
  });
}
async function startLog(i) {
  G.run++; G.lineWait = false; G.scripted = false; G.taken = []; const run = G.run;
  G.skipping = false; G.paused = false; G.mode = 'cut'; A.bgm(null);
  showMenu(null, false); menuStack = []; HUD.fade(1);
  await new Promise((r) => setTimeout(r, 60));
  if (run !== G.run) return;
  clearWorld(); G.chapter = 1; G.joeRevealed = false;
  try { await playLog(i); if (run === G.run) toMenu(); } catch (e) { if (e !== CANCEL) console.error(e); }
}
$('bChap').onclick = () => { A.play('ui'); buildChapterList('main'); showMenu('mChap'); };
$('bJoe').onclick = () => { A.play('ui'); buildChapterList('joe'); showMenu('mChap'); };
$('bM2').onclick = () => { A.play('ui'); buildChapterList('m2'); showMenu('mChap'); };
$('bSet').onclick = $('bPSet').onclick = () => { A.play('ui'); showMenu('mSet'); };
$('bHelp').onclick = () => { A.play('ui'); showMenu('mHelp'); };
// open the game in a new blob: tab. The whole page is copied into a blob URL,
// so it works wherever this file is opened from (a website, a downloaded file, a preview).
// the same button lives on the main menu, in Settings and in the pause menu
for (const [bid, sid] of [['bBlank', 'bBlankSub'], ['bBlankS', 'bBlankSSub'], ['bBlankP', 'bBlankPSub']]) {
  const b = $(bid), sub = $(sid);
  if (window.__INBLANK || location.protocol === 'blob:') { b.style.display = 'none'; sub.style.display = 'none'; }   // already running in one
  b.onclick = () => {
    A.play('ui');
    const html = window.__SRC.replace('<head>', '<head><script>window.__INBLANK=1<\/script>');
    let w = null;
    try { w = window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' })), '_blank'); } catch (e) { w = null; }
    if (w) { sub.textContent = 'Opened in a new blob: tab · you can close this one'; return; }
    // blob tabs blocked here: fall back to writing the page into about:blank
    try { w = window.open('about:blank', '_blank'); } catch (e) { w = null; }
    if (!w) { sub.textContent = 'Pop-up blocked: allow pop-ups for this page, or open the file in Chrome directly'; return; }
    try { w.document.open(); w.document.write(html); w.document.close(); sub.textContent = 'Blob blocked, opened in about:blank instead'; }
    catch (e) { sub.textContent = 'Could not open a new tab: open the file in Chrome directly'; try { w.close(); } catch (e2) {} }
  };
}
$('bResume').onclick = () => resume();
$('bRestart').onclick = () => { resume(true); G.lock(); startChapter(G.chapter); };   // from the top of the chapter
$('bQuit').onclick = $('bQuit2').onclick = () => { resume(true); toMenu(); };
$('bRetry').onclick = () => { A.play('ui'); G.lock(); startChapter(G.chapter, { fromCp: true }); };   // from the last checkpoint
function buildChapterList(kind = 'main') {
  const el = $('chlist'); el.innerHTML = '';
  const joe = kind === 'joe', m2 = kind === 'm2';
  const list = joe ? JOE_CHAPTERS : m2 ? M2_CHAPTERS : ODY_CHAPTERS, open = joe ? (save.joeUnlocked || 0) : m2 ? (save.m2Unlocked || 0) : (save.unlocked || 0);
  $('chtag').textContent = joe ? 'JOE\'S TAPES · J.B. PERSONAL CAM' : m2 ? 'MISSION 2 · THE CRADLE · 2027' : 'SELECT RECORDING';
  const add = (c, i, lock, camp) => {
    const b = document.createElement('button'); b.className = 'chc';
    b.innerHTML = `<i>${c.label}</i><span>${lock ? '▮▮▮▮▮▮' : c.title}</span><small>${lock ? 'RECORDING CORRUPTED' : c.sub}</small>`;
    b.disabled = lock;
    b.onclick = () => { A.init(); A.play('ui'); G.lock(); G.campaign = camp; startChapter(i); };
    el.appendChild(b);
  };
  list.forEach((c, i) => add(c, i, i > open, kind));
  if (kind === 'main') {     // Mission 2 carries straight on from the first mission
    const hd = document.createElement('div'); hd.textContent = 'MISSION 2 · THE CRADLE · 2027';
    hd.style.cssText = 'font:20px VT323,monospace;color:#ffb347;letter-spacing:2px;margin:14px 0 4px';
    el.appendChild(hd);
    M2_CHAPTERS.forEach((c, i) => add(c, i, !m2Open() || i > (save.m2Unlocked || 0), 'm2'));
  }
}
// settings binding
const bindRange = (id, key, fn) => { const el = $(id); el.value = G.settings[key]; el.oninput = () => { G.settings[key] = parseFloat(el.value); fn && fn(); persist(); }; };
bindRange('sSens', 'sens'); bindRange('sVol', 'vol', () => A.setVolume(G.settings.vol)); bindRange('sMus', 'music', () => A.setMusicVolume(G.settings.music));
$('sVhs').checked = G.settings.vhs; $('sVhs').onchange = () => { G.settings.vhs = $('sVhs').checked; persist(); };
$('sCap').checked = G.settings.captions !== false; $('sCap').onchange = () => { G.settings.captions = $('sCap').checked; persist(); };
$('sGuide').checked = G.settings.guide !== false; $('sGuide').onchange = () => { G.settings.guide = $('sGuide').checked; persist(); };
$('sAuto').checked = !!G.settings.dialogAuto; $('sAuto').onchange = () => { G.settings.dialogAuto = $('sAuto').checked; persist(); };
$('sInv').checked = G.settings.invert; $('sInv').onchange = () => { G.settings.invert = $('sInv').checked; persist(); };
{
  const lab = document.createElement('label'); lab.className = 'set';
  lab.innerHTML = 'Graphics <select id="sQ" style="font:18px VT323,monospace;background:#111;color:#f3efe6;border:1px solid #666;padding:4px"><option value="low">Low (Chromebook)</option><option value="high">High</option></select>';
  $('mSet').querySelector('.panel').insertBefore(lab, $('mSet').querySelector('[data-back]'));
  const lab2 = document.createElement('label'); lab2.className = 'set';
  lab2.innerHTML = '<input type="checkbox" id="sPx"> Chunky pixels (retro look, faster)';
  $('mSet').querySelector('.panel').insertBefore(lab2, $('mSet').querySelector('[data-back]'));
  $('sPx').checked = G.settings.chunky !== false; $('sPx').onchange = () => { G.settings.chunky = $('sPx').checked; persist(); resize(); };
  const sel = lab.querySelector('select'); sel.value = G.quality;
  sel.onchange = () => { G.quality = sel.value; G.settings.quality = sel.value; persist(); applyQuality(); };
}

function pause(on) {
  if (!on || G.paused || G.mode === 'menu' || G.mode === 'dead') return;
  G.paused = true; input.down.clear(); input.mouseL = input.mouseR = false;
  if (document.pointerLockElement) document.exitPointerLock();
  menuStack = []; showMenu('mPause');
}
function resume(silent) {
  G.paused = false; menuStack = []; showMenu(null, false);
  if (!silent && G.mode === 'play' && !isTouch) lock();
}

// ---------- chapter flow ----------
function toMenu() {
  G.run++; G.lineWait = false; G.scripted = false; G.skipping = false; G.paused = false;
  if (document.pointerLockElement) document.exitPointerLock();
  clearWorld(); spaceWorld();
  G.mode = 'menu'; HUD.show(false); HUD.fade(0); $('touch').classList.add('hide');
  { const inM2 = save.last === 'm2' && m2Open(), c = inM2 ? M2_CHAPTERS[save.m2Unlocked || 0] : ODY_CHAPTERS[Math.min(save.unlocked || 0, ODY_CHAPTERS.length - 1)];
    $('bCont').disabled = !(save.unlocked > 0 || inM2); $('bContSub').textContent = (save.unlocked > 0 || inM2) ? `Resume · ${c.label} · ${c.title}` : 'No recording in progress'; }
  menuStack = []; showMenu('mMain');
  A.music(true); A.musicIntensity(0.05); A.musicBpm(90); A.bgm('menu');
}
G.toMenu = toMenu;
async function startChapter(i, { fromCp = false } = {}) {
  if (!fromCp || G.cpChapter !== i) { G.cpChapter = i; G.cpStage = 0; }
  G.run++; G.lineWait = false; G.scripted = false; G.taken = []; const run = G.run;
  G.skipping = false; G.paused = false; G.mode = 'cut'; A.bgm(null);
  showMenu(null, false); menuStack = [];
  HUD.fade(1);
  await new Promise((r) => setTimeout(r, 60));
  if (run !== G.run) return;
  clearWorld();
  G.chapter = i; G.deadMsg = null; G.deadTitle = null;
  { const m2 = G.campaign === 'm2'; HANDLE.NICK = m2 ? 'nickeh30' : 'jynxzi'; FULLNAME.NICK = m2 ? 'NICHOLAS AMYOONY' : 'NICK STEWART'; PORTKEY.NICK = m2 ? 'nickeh' : 'nick'; }
  if (G.campaign === 'joe') { if (i > (save.joeUnlocked || 0)) { save.joeUnlocked = i; persist(); } }
  else if (G.campaign === 'm2') { save.last = 'm2'; save.m2Open = true; if (i > (save.m2Unlocked || 0)) save.m2Unlocked = i; persist(); }
  else { save.last = 'main'; if (i > (save.unlocked || 0)) save.unlocked = i; persist(); }
  G.player.reset(new THREE.Vector3(), 0); G.dmgFlash = 0; G.kills = 0;
  if (isTouch) $('touch').classList.remove('hide');
  A.music(true);
  const list = LIST(), ch = G.testRun ? { run: G.testRun } : list[i]; G.testRun = null;
  try {
    await ch.run();
    if (run !== G.run) return;
    if (i + 1 < list.length) startChapter(i + 1);
    else if (G.campaign === 'main') {
      // the first mission's credits have rolled: Mission 2 opens straight after
      save.unlocked = Math.max(save.unlocked, list.length - 1); save.m2Open = true; persist();
      G.campaign = 'm2'; startChapter(0);
    }
    else { if (G.campaign === 'joe') save.joeUnlocked = list.length - 1; else save.m2Unlocked = list.length - 1; persist(); toMenu(); }
  } catch (e) {
    if (e !== CANCEL) { console.error(e); }
  }
}
G.startChapter = startChapter;
G.lock = () => { if (!isTouch) lock(); };
G.onDeath = () => {
  G.mode = 'dead'; A.play('heartbeat', 1); A.musicIntensity(0); A.bgm(null);
  if (document.pointerLockElement) document.exitPointerLock();
  // stop the story right here so nothing keeps playing on top of a dead player
  G.run++; G.lineWait = false; G.scripted = false; G.forceLook = null; G.scripted = false; G.player.drag = false;
  { const rp = document.getElementById('recpre'), rs = document.getElementById('recship'); if (rp) rp.textContent = 'FLT RECORDER // '; if (rs) rs.textContent = 'THE BLACK BOX'; if (G.streamEnd) G.streamEnd(); }
  HUD.lastWords(null); HUD.sub(null); HUD.letterbox(false); HUD.card(); HUD.fade(0); HUD.prompt(null);
  const run = G.run;
  setTimeout(() => {
    if (run !== G.run) return;
    $('deadtitle').textContent = G.deadTitle || (G.campaign === 'joe' ? 'JOE DOWN' : G.campaign === 'm2' ? 'SIGNAL LOST' : 'COMMANDER DOWN');
    $('deadsub').textContent = G.deadMsg || ['The kies got you.', 'Jingle jingle.', 'Locked out. Permanently.', 'Signal lost. Black box still recording.'][Math.floor(Math.random() * 4)];
    menuStack = []; showMenu('mDead');
  }, 1800);
};

// ---------- the camera itself: battery, night shot, autofocus, exposure ----------
G.cam = { batt: 1, nv: false, focus: 0, hunt: 0, lockT: 0, afT: 20, prevDir: new THREE.Vector3(0, 0, -1), ang: 0, pd: new THREE.Vector3(0, 0, -1) };
G.expoKick = 0;
const irLight = new THREE.PointLight(0xffffff, 0, 22, 1.4); scene.add(irLight);
const camDir = new THREE.Vector3(), camRt = new THREE.Vector3(), camUp = new THREE.Vector3(), camDl = new THREE.Vector3();
function updateCamcorder(dt) {
  const c = G.cam;
  if (G.mode === 'play' && input.pressed.has('KeyN')) {
    if (!c.nv && c.batt < 0.04) { A.play('click', 0.4); HUD.caption('battery empty', 0); }
    else { c.nv = !c.nv; A.play('click', 0.6); A.play('beep', 0.25); G.expoKick = c.nv ? 0.6 : -0.3; }
  }
  if (G.mode !== 'play' && G.mode !== 'dead') c.nv = false;
  c.batt = clamp(c.batt + (c.nv ? -dt / 75 : dt / 160), 0, 1);
  if (c.nv && c.batt <= 0) { c.nv = false; A.play('glitch', 0.4); HUD.caption('night shot: battery empty', 0); }
  vhs.uniforms.nv.value += ((c.nv ? 1 : 0) - vhs.uniforms.nv.value) * Math.min(1, dt * 10);
  irLight.intensity = c.nv ? 26 : 0; irLight.position.copy(camera.position);
  // angular speed of the lens -> smear + autofocus hunting
  camera.getWorldDirection(camDir);
  const ang = Math.acos(clamp(camDir.dot(c.prevDir), -1, 1)) / Math.max(dt, 1e-3); c.prevDir.copy(camDir);
  c.ang += (ang - c.ang) * Math.min(1, dt * 8);
  const run = G.mode === 'play' ? G.sprintAmt || 0 : 0;
  smear.mat.uniforms.k.value = clamp(0.18 + c.ang * 0.09 + run * 0.22, 0.18, 0.7) * (G.quality === 'low' ? 0.8 : 1);
  // which way the picture is moving on screen: streak along it
  camRt.set(1, 0, 0).applyQuaternion(camera.quaternion); camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  camDl.copy(camDir).sub(c.pd); c.pd.copy(camDir);
  const sx = camDl.dot(camRt), sy = camDl.dot(camUp), sl = Math.hypot(sx, sy), md = vhs.uniforms.mdir.value;
  if (sl > 1e-5) { md.x += (sx / sl - md.x) * Math.min(1, dt * 12); md.y += (sy / sl - md.y) * Math.min(1, dt * 12); const ml = Math.hypot(md.x, md.y) || 1; md.x /= ml; md.y /= ml; }
  const mbT = run * (0.55 + Math.min(0.45, sl / Math.max(dt, 1e-3) * 0.25)) + Math.min(0.5, Math.max(0, c.ang - 2.5) * 0.08);
  vhs.uniforms.mblur.value += (mbT * (G.quality === 'low' ? 0.7 : 1) - vhs.uniforms.mblur.value) * Math.min(1, dt * 10);
  A.running(run, dt);
  c.afT -= dt;
  if (c.ang > 6 || G.glitchT > 1.2) c.hunt = Math.max(c.hunt, 0.3);
  else if (c.afT < 0 && G.mode !== 'menu') { c.afT = 50 + Math.random() * 50; c.hunt = 0.35; }
  const wasHunting = c.hunt > 0; c.hunt = Math.max(0, c.hunt - dt);
  if (wasHunting && c.hunt === 0) c.lockT = 0.5;
  c.lockT = Math.max(0, c.lockT - dt);
  const ftarget = c.hunt > 0 ? (0.25 + 0.45 * Math.abs(Math.sin(c.hunt * 13))) * Math.min(1, c.hunt * 3) : 0;
  c.focus += (ftarget - c.focus) * Math.min(1, dt * (ftarget < c.focus ? 22 : 14));
  vhs.uniforms.focus.value = c.focus * (G.settings.vhs ? 1 : 0.3);
  // exposure drifts back to normal after the light changes
  G.expoKick *= Math.exp(-dt * 1.3);
  vhs.uniforms.expo.value = Math.max(0.15, 1 + G.expoKick);
}

// ---------- main loop ----------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  G.time += dt;
  if (!G.paused) {
    G.dt = dt; G.gameTime += dt;
    updateTweens(dt); updateWaiters();
    if (G.level) G.level.update(dt);
    if (G.mode !== 'menu') { G.player.update(dt); G.enemyMgr.update(dt); }
    for (const n of G.npcs) n.update(dt);
    for (let i = 0; i < G.updaters.length; i++) G.updaters[i](dt);
    paintTick(dt);   // anything new in the world gets its painted surface
    G.fx.update(dt);
    G.shake = Math.max(0, G.shake - dt * 1.6);
    G.dmgFlash = Math.max(0, (G.dmgFlash || 0) - dt * 1.4);
  }
  updateCamcorder(dt);
  input.pressed.clear(); input.dx = 0; input.dy = 0; input.wheel = 0; input.useTap = false;
  if (G.stars) G.stars.position.copy(camera.position);
  updateGuide(dt); updateBeacons(); updateDread(dt); HUD.update(dt); A.update();
  if (G.mode === 'menu') { const t = G.time, f = (n) => String(Math.floor(n)).padStart(2, '0'); $('mmtc').textContent = `${f(t / 3600 + 4)}:${f(t / 60 % 60 + 12)}:${f(t % 60)}:${f(t * 30 % 30)}`; }
  Lens.update(dt);
  vhs.uniforms.bloodAmt.value = Lens.amount;
  { // heartbeat pulse when hurt or scared; signal glitch when Keys are close
    const P = G.player, fear = Math.max(G.fear || 0, G.dreadFear || 0, P && P.alive && G.mode === 'play' ? clamp((55 - P.health) / 45, 0, 1) : 0);
    G.heartRate = 1.1 + fear * 1.1;
    const ph = (G.time * G.heartRate) % 1; const beat = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0);
    vhs.uniforms.pulse.value = beat * fear;
    if (fear > 0.05 && Math.floor(G.time * G.heartRate) !== Math.floor((G.time - dt) * G.heartRate)) A.play('heartbeat', 0.35 + fear * 0.6);
    let near = 99; if (P) for (const e of G.enemies) if (!e.dead && e.cfg) near = Math.min(near, e.pos.distanceTo(P.pos));
    G.glitchT = Math.max(0, (G.glitchT || 0) - dt);
    vhs.uniforms.trip.value += ((G.trip || 0) - vhs.uniforms.trip.value) * Math.min(1, dt * 2.5);
    vhs.uniforms.tripHue.value = G.tripHue || 0;
    vhs.uniforms.glitch.value = Math.min(1, clamp((9 - near) / 9, 0, 1) * 0.45 + (G.glitchT > 0 ? 0.8 : 0) + (G.glitchBase || 0));
  }
  vhs.uniforms.time.value = G.time;
  vhs.uniforms.amount.value = (G.settings.vhs ? 0.55 : 0.0) + (G.vhsBoost || 0);
  vhs.uniforms.dmg.value = Math.min(1, (G.dmgFlash || 0) + (G.player && G.player.alive && G.mode === 'play' ? Math.max(0, (40 - G.player.health) / 60) : 0));
  vmCam.fov = 48; vmCam.updateProjectionMatrix(); vmKey.intensity = G.vmLightLevel ?? 0.95;
  applyHandheld(G.paused ? 0 : dt); vmScene.visible = !G.drop;
  if (!G.freeze) composer.render();   // a freeze-frame just stops drawing: the last frame stays up
  if (G.onFrame) { const f = G.onFrame; G.onFrame = null; f(renderer.domElement); }
  restoreHandheld(); vmScene.visible = true;
}

// ---------- boot ----------
async function boot() {
  loadBar(25, 'loading the Black Box');
  await loadPhotos();   // painted textures first: materials built after this pick them up
  G.fx = new FX(scene);
  initGuide(scene); initBeacons(scene);
  G.player = new Player();
  G.enemyMgr = new EnemyManager();
  applyQuality();
  loadBar(60, 'calibrating kies');
  await new Promise((r) => setTimeout(r, 30));
  if (isTouch) buildTouch();
  toMenu();
  // warm up shaders
  composer.render();
  if (G.onFrame) { const f = G.onFrame; G.onFrame = null; f(renderer.domElement); }
  loadBar(100, 'ready');
  $('loading').classList.add('hide');
  frame();
  // debug hooks for automated testing
  window.__G = G; window.__A = A; window.__HUD = HUD; G.HUD = HUD; G.THREE = THREE; G.A = A;
  // test build: skip everything and go straight to the Mother close-up
  if (window.__SKIP === 'sea' || location.hash === '#sea') {
    const b = document.createElement('div'); b.textContent = 'TEST BUILD · CLICK TO PLAY THE SEA SCENE (hold W to drive)';
    b.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#000;color:#7ad0ff;font:bold 22px monospace;letter-spacing:3px;cursor:pointer;text-align:center;padding:20px';
    document.body.appendChild(b);
    b.onclick = () => { b.remove(); A.init(); G.campaign = 'm2'; G.cpChapter = 4; G.cpStage = 2; G.roverFrom = 0.765; startChapter(4, { fromCp: true }); };
  }
  if (window.__SKIP === 'mother' || location.hash === '#mother') {
    const b = document.createElement('div'); b.textContent = 'TEST BUILD · CLICK TO PLAY THE MOTHER SCENE';
    b.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#000;color:#ffb347;font:bold 22px monospace;letter-spacing:3px;cursor:pointer;text-align:center;padding:20px';
    document.body.appendChild(b);
    b.onclick = () => { b.remove(); A.init(); G.campaign = 'm2'; G.testRun = motherTest; startChapter(4); };
  }
}
boot().catch((e) => { console.error(e); $('loadmsg').textContent = 'Error: ' + e.message; });
