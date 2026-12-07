// Engine bootstrap: renderer, post-processing, input, menus, chapter flow, main loop.
import { THREE, G, CANCEL, updateWaiters, updateTweens, clamp } from './core.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { A } from './audio.js';
import { Lens } from './lens.js';
import { HUD } from './hud.js';
import { FX } from './fx.js';
import { Player } from './player.js';
import { EnemyManager } from './enemies.js';
import { CHAPTERS, LOG_LIST, playLog } from './story.js';
import { clearWorld, spaceWorld } from './worlds.js';

const $ = (id) => document.getElementById(id);
const loadBar = (p, msg) => { $('loadi').style.width = p + '%'; if (msg) $('loadmsg').textContent = msg; };

// ---------- settings & save ----------
const SAVE_KEY = 'jupiter2011.v1';
let save = { unlocked: 0, settings: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch (e) { /* storage unavailable */ }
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
const vhs = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amount: { value: 0.55 }, dmg: { value: 0 }, res: { value: new THREE.Vector2(1, 1) },
    blood: { value: Lens.tex }, bloodAmt: { value: 0 }, pulse: { value: 0 }, glitch: { value: 0 }, distort: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, blood; uniform float time, amount, dmg, bloodAmt, pulse, glitch, distort; uniform vec2 res; varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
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
      // wet lens refraction from blood
      vec4 bl = texture2D(blood, vec2(vUv.x, 1.0 - vUv.y));
      float ba = bl.a * bloodAmt;
      float bx = texture2D(blood, vec2(vUv.x + 0.004, 1.0 - vUv.y)).a - bl.a;
      float by = texture2D(blood, vec2(vUv.x, 1.0 - vUv.y - 0.006)).a - bl.a;
      uv += vec2(bx, by) * 0.03 * bloodAmt;
      vec2 dir = uv - 0.5; float d = dot(dir, dir);
      float ca = (0.0015 + d * 0.008) * amount + dmg * 0.006 + g * 0.006 + pulse * 0.002;
      vec3 col = vec3(texture2D(tDiffuse, uv + dir * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - dir * ca).b);
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) col = vec3(0.0);
      // macroblock colour quantise in heavy glitches
      if (gb < g * 0.08) col = floor(col * 5.0) / 5.0 + vec3(0.0, 0.05 * g, 0.0);
      // CCD look: slight desaturation, teal shadows, warm highlights, lifted blacks
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(l), 0.16 * amount);
      col += (vec3(-0.012, 0.01, 0.022) * (1.0 - l) + vec3(0.02, 0.008, -0.015) * l) * amount;
      col = col * 0.97 + 0.012 * amount;
      // sensor grain, stronger in the dark
      float n = rnd(uv * res + fract(time * 61.0) * 100.0) - 0.5;
      float nc = rnd(uv * res * 0.7 + fract(time * 37.0) * 50.0) - 0.5;
      col += (n * (0.045 + 0.11 * (1.0 - l)) + vec3(nc, -nc, nc * 0.5) * 0.02) * amount;
      col *= mix(1.0, 0.96 + 0.04 * sin(uv.y * res.y * 1.4 + time * 3.0), amount * 0.6);
      // blood on the glass: dark, glossy, with a lit rim
      float rim = clamp(abs(bx) + abs(by), 0.0, 1.0);
      vec3 bc = col * vec3(0.42, 0.05, 0.04) + vec3(0.16, 0.0, 0.0);
      col = mix(col, bc, smoothstep(0.05, 0.6, ba)) + vec3(0.5, 0.18, 0.16) * rim * bloodAmt * 0.8;
      // lens vignette, heartbeat squeeze, damage tint
      float vig = smoothstep(0.92, 0.12, d * (1.7 + pulse * 0.9));
      col *= mix(1.0, vig, 0.72);
      col = mix(col, vec3(0.5, 0.02, 0.0), dmg * smoothstep(0.06, 0.55, d * 2.2) * 0.8);
      gl_FragColor = vec4(col, 1.0);
    }`,
});
composer.addPass(vhs);

function applyQuality() {
  const low = G.quality === 'low';
  const pr = low ? Math.min(1, devicePixelRatio) * 0.75 : Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  bloom.enabled = !low;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.needsUpdate = true;
  if (G.player) { G.player.flash.castShadow = !low; }
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix(); vmCam.aspect = w / h; vmCam.updateProjectionMatrix();
  vhs.uniforms.res.value.set(w, h);
  if (G.fx) G.fx.setScale(h * renderer.getPixelRatio(), camera.fov);
}
addEventListener('resize', resize);

// ---------- input ----------
const input = { down: new Set(), pressed: new Set(), dx: 0, dy: 0, mouseL: false, mouseR: false, wheel: 0, stick: { x: 0, y: 0 } };
G.input = input;
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  input.down.add(e.code); input.pressed.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.code === 'Enter') requestSkip();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'play' || G.mode === 'cut') { if (!document.pointerLockElement || e.code === 'KeyP') pause(true); } else if (G.paused) resume(); }
  A.init();
});
addEventListener('keyup', (e) => input.down.delete(e.code));
addEventListener('blur', () => { input.down.clear(); input.mouseL = input.mouseR = false; });
canvas.addEventListener('mousedown', (e) => {
  A.init();
  if (G.mode === 'play' && !G.paused && !document.pointerLockElement && !isTouch) lock();
  if (e.button === 0) input.mouseL = true; if (e.button === 2) input.mouseR = true;
  if (G.mode === 'cut') requestSkip();
});
addEventListener('mouseup', (e) => { if (e.button === 0) input.mouseL = false; if (e.button === 2) input.mouseR = false; });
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
  if (wasLocked && !locked && (G.mode === 'play' || G.mode === 'cut') && !G.paused) pause(true);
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
  look.addEventListener('touchstart', (e) => { const p = e.changedTouches[0]; lid = p.identifier; lx = p.clientX; ly = p.clientY; A.init(); if (G.mode === 'cut') requestSkip(); }, { passive: true });
  look.addEventListener('touchmove', (e) => { for (const p of e.changedTouches) if (p.identifier === lid) { input.dx += (p.clientX - lx) * 1.6; input.dy += (p.clientY - ly) * 1.6; lx = p.clientX; ly = p.clientY; } }, { passive: true });
  look.addEventListener('touchend', () => { lid = null; });
  const btn = (label, right, bottom, on, off) => {
    const b = document.createElement('div'); b.className = 'tb'; b.textContent = label; b.style.right = right; b.style.bottom = bottom; t.appendChild(b);
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); A.init(); on(); }, { passive: false });
    b.addEventListener('touchend', (e) => { e.preventDefault(); off && off(); }, { passive: false });
  };
  btn('FIRE', '4vw', '18vh', () => { input.fire = true; }, () => { input.fire = false; });
  btn('AIM', '4vw', '34vh', () => { input.aim = !input.aim; });
  btn('JUMP', '16vw', '8vh', () => { input.jump = true; });
  btn('USE', '16vw', '24vh', () => { input.use = true; input.useTap = true; }, () => { input.use = false; });
  btn('RLD', '28vw', '8vh', () => { input.reload = true; });
  btn('SWAP', '4vw', '50vh', () => { input.swap = true; });
  btn('LIGHT', '16vw', '40vh', () => { input.pressed.add('KeyF'); });
  btn('II', '4vw', '82vh', () => { if (G.mode === 'play' || G.mode === 'cut') pause(true); });
}

// ---------- cutscene skip ----------
function requestSkip() { if (G.mode === 'cut' && G.canSkip) G.skipping = true; }

// ---------- menus ----------
const menus = ['mMain', 'mChap', 'mSet', 'mHelp', 'mPause', 'mDead'];
let menuStack = [];
function showMenu(id, push = true) {
  menus.forEach((m) => $(m).classList.toggle('hide', m !== id));
  if (push && id) menuStack.push(id);
  if (id) setTimeout(() => $(id).querySelector('.btn:not([disabled])')?.focus({ preventScroll: true }), 30);
}
function back() { menuStack.pop(); showMenu(menuStack[menuStack.length - 1] || null, false); }
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { A.play('ui'); back(); }));
document.querySelectorAll('.btn').forEach((b) => b.addEventListener('mouseenter', () => A.play('ui', 0.4)));
$('bNew').onclick = () => { A.init(); A.play('ui'); G.lock(); startChapter(0); };
$('bCont').onclick = () => { A.init(); A.play('ui'); G.lock(); startChapter(save.unlocked || 0); };
$('bLogs').onclick = () => { A.play('ui'); buildLogList(); showMenu('mLogs'); };
function buildLogList() {
  const el = $('loglist'); el.innerHTML = '';
  const open = (save.unlocked || 0) >= 1;
  LOG_LIST.forEach((l, i) => {
    const b = document.createElement('button'); b.className = 'chc'; b.disabled = !open;
    b.innerHTML = `<i>${l.day}</i><span>${open ? l.title : '▮▮▮▮▮▮'}</span><small>${open ? l.cam : 'NOT YET RELEASED'}</small>`;
    b.onclick = () => { A.init(); A.play('ui'); startLog(i); };
    el.appendChild(b);
  });
}
async function startLog(i) {
  G.run++; const run = G.run;
  G.skipping = false; G.paused = false; G.mode = 'cut';
  showMenu(null, false); menuStack = []; HUD.fade(1);
  await new Promise((r) => setTimeout(r, 60));
  if (run !== G.run) return;
  clearWorld(); G.chapter = 1;
  try { await playLog(i); if (run === G.run) toMenu(); } catch (e) { if (e !== CANCEL) console.error(e); }
}
$('bChap').onclick = () => { A.play('ui'); buildChapterList(); showMenu('mChap'); };
$('bSet').onclick = $('bPSet').onclick = () => { A.play('ui'); showMenu('mSet'); };
$('bHelp').onclick = () => { A.play('ui'); showMenu('mHelp'); };
$('bResume').onclick = () => resume();
$('bRestart').onclick = () => { resume(true); G.lock(); startChapter(G.chapter); };
$('bQuit').onclick = $('bQuit2').onclick = () => { resume(true); toMenu(); };
$('bRetry').onclick = () => { A.play('ui'); G.lock(); startChapter(G.chapter); };
function buildChapterList() {
  const el = $('chlist'); el.innerHTML = '';
  CHAPTERS.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'chc';
    const lock = i > (save.unlocked || 0);
    b.innerHTML = `<i>${c.label}</i><span>${lock ? '▮▮▮▮▮▮' : c.title}</span><small>${lock ? 'RECORDING CORRUPTED' : c.sub}</small>`;
    b.disabled = i > (save.unlocked || 0);
    b.onclick = () => { A.init(); A.play('ui'); G.lock(); startChapter(i); };
    el.appendChild(b);
  });
}
// settings binding
const bindRange = (id, key, fn) => { const el = $(id); el.value = G.settings[key]; el.oninput = () => { G.settings[key] = parseFloat(el.value); fn && fn(); persist(); }; };
bindRange('sSens', 'sens'); bindRange('sVol', 'vol', () => A.setVolume(G.settings.vol)); bindRange('sMus', 'music', () => A.setMusicVolume(G.settings.music));
$('sVhs').checked = G.settings.vhs; $('sVhs').onchange = () => { G.settings.vhs = $('sVhs').checked; persist(); };
$('sInv').checked = G.settings.invert; $('sInv').onchange = () => { G.settings.invert = $('sInv').checked; persist(); };
{
  const lab = document.createElement('label'); lab.className = 'set';
  lab.innerHTML = 'Graphics <select id="sQ" style="font:18px VT323,monospace;background:#111;color:#f3efe6;border:1px solid #666;padding:4px"><option value="low">Low (Chromebook)</option><option value="high">High</option></select>';
  $('mSet').querySelector('.panel').insertBefore(lab, $('mSet').querySelector('[data-back]'));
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
  G.run++; G.skipping = false; G.paused = false;
  if (document.pointerLockElement) document.exitPointerLock();
  clearWorld(); spaceWorld();
  G.mode = 'menu'; HUD.show(false); HUD.fade(0); $('touch').classList.add('hide');
  $('bCont').disabled = !(save.unlocked > 0); $('bContSub').textContent = save.unlocked > 0 ? `Resume · ${CHAPTERS[save.unlocked].label} · ${CHAPTERS[save.unlocked].title}` : 'No recording in progress';
  menuStack = []; showMenu('mMain');
  A.music(true); A.musicIntensity(0.05); A.musicBpm(90);
}
G.toMenu = toMenu;
async function startChapter(i) {
  G.run++; const run = G.run;
  G.skipping = false; G.paused = false; G.mode = 'cut';
  showMenu(null, false); menuStack = [];
  HUD.fade(1);
  await new Promise((r) => setTimeout(r, 60));
  if (run !== G.run) return;
  clearWorld();
  G.chapter = i; if (i > (save.unlocked || 0)) { save.unlocked = i; persist(); }
  G.player.reset(new THREE.Vector3(), 0); G.dmgFlash = 0; G.kills = 0;
  if (isTouch) $('touch').classList.remove('hide');
  A.music(true);
  const ch = CHAPTERS[i];
  try {
    await ch.run();
    if (run !== G.run) return;
    if (i + 1 < CHAPTERS.length) startChapter(i + 1);
    else { save.unlocked = Math.max(save.unlocked, CHAPTERS.length - 1); persist(); toMenu(); }
  } catch (e) {
    if (e !== CANCEL) { console.error(e); }
  }
}
G.startChapter = startChapter;
G.lock = () => { if (!isTouch) lock(); };
G.onDeath = () => {
  G.mode = 'dead'; A.play('heartbeat', 1); A.musicIntensity(0);
  if (document.pointerLockElement) document.exitPointerLock();
  const run = G.run;
  setTimeout(() => {
    if (run !== G.run) return;
    $('deadsub').textContent = ['The keys got you.', 'Jingle jingle.', 'Locked out. Permanently.', 'Signal lost. Black box still recording.'][Math.floor(Math.random() * 4)];
    menuStack = []; showMenu('mDead');
  }, 1800);
};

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
    G.fx.update(dt);
    G.shake = Math.max(0, G.shake - dt * 1.6);
    G.dmgFlash = Math.max(0, (G.dmgFlash || 0) - dt * 1.4);
  }
  input.pressed.clear(); input.dx = 0; input.dy = 0; input.wheel = 0; input.useTap = false;
  if (G.stars) G.stars.position.copy(camera.position);
  HUD.update(dt); A.update();
  if (G.mode === 'menu') { const t = G.time, f = (n) => String(Math.floor(n)).padStart(2, '0'); $('mmtc').textContent = `${f(t / 3600 + 4)}:${f(t / 60 % 60 + 12)}:${f(t % 60)}:${f(t * 30 % 30)}`; }
  Lens.update(dt);
  vhs.uniforms.bloodAmt.value = Lens.amount;
  { // heartbeat pulse when hurt or scared; signal glitch when Keys are close
    const P = G.player, fear = Math.max(G.fear || 0, P && P.alive && G.mode === 'play' ? clamp((55 - P.health) / 45, 0, 1) : 0);
    G.heartRate = 1.1 + fear * 1.1;
    const ph = (G.time * G.heartRate) % 1; const beat = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0);
    vhs.uniforms.pulse.value = beat * fear;
    if (fear > 0.05 && Math.floor(G.time * G.heartRate) !== Math.floor((G.time - dt) * G.heartRate)) A.play('heartbeat', 0.35 + fear * 0.6);
    let near = 99; if (P) for (const e of G.enemies) if (!e.dead && e.cfg) near = Math.min(near, e.pos.distanceTo(P.pos));
    G.glitchT = Math.max(0, (G.glitchT || 0) - dt);
    vhs.uniforms.glitch.value = Math.min(1, clamp((9 - near) / 9, 0, 1) * 0.45 + (G.glitchT > 0 ? 0.8 : 0) + (G.glitchBase || 0));
  }
  vhs.uniforms.time.value = G.time;
  vhs.uniforms.amount.value = (G.settings.vhs ? 0.55 : 0.0) + (G.vhsBoost || 0);
  vhs.uniforms.dmg.value = Math.min(1, (G.dmgFlash || 0) + (G.player && G.player.alive && G.mode === 'play' ? Math.max(0, (40 - G.player.health) / 60) : 0));
  vmCam.fov = 48; vmCam.updateProjectionMatrix(); vmKey.intensity = G.vmLightLevel ?? 0.95;
  composer.render();
}

// ---------- boot ----------
async function boot() {
  loadBar(25, 'building the Odyssey 9');
  await new Promise((r) => setTimeout(r, 30));
  G.fx = new FX(scene);
  G.player = new Player();
  G.enemyMgr = new EnemyManager();
  applyQuality();
  loadBar(60, 'calibrating keys');
  await new Promise((r) => setTimeout(r, 30));
  if (isTouch) buildTouch();
  toMenu();
  // warm up shaders
  composer.render();
  loadBar(100, 'ready');
  $('loading').classList.add('hide');
  frame();
  // debug hooks for automated testing
  window.__G = G; G.HUD = HUD; G.THREE = THREE;
}
boot().catch((e) => { console.error(e); $('loadmsg').textContent = 'Error: ' + e.message; });
