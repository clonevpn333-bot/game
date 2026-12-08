// The story: prologue, six chapters, epilogue.
import { THREE, G, wait, waitFor, tween, rand, clamp, ease } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { shipWorld, europaWorld, padWorld, spaceWorld, setPower, clearWorld } from './worlds.js';
import { HoloTarget, MasterKey } from './enemies.js';
import { spawnPickup } from './player.js';
import { P as PROP } from './clutter.js';
import { camDrop, camPickup } from './handheld.js';
import { gloveTint } from './viewmodel.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RADIO = new Set(['JOE', 'NICK', 'HOUSTON', 'O9 COMPUTER', 'ANCHOR', 'LAUNCH CONTROL', 'POD COMPUTER']);
let speakers = {};
let curLook = new THREE.Vector3();

// ---------------- helpers ----------------
// Lines stay up until the player says so (SPACE / click / tap). "Auto" in settings brings back timed lines.
let lineId = 0;
async function say(who, text, dur, opts = {}) {
  const id = ++lineId;
  // only cutscenes wait for you; while you're free to walk around, lines play out on their own
  const manual = G.mode !== 'play' && !G.dialogAuto && !(G.settings && G.settings.dialogAuto) && !opts.auto;
  // Joe is never in the room: until the truth comes out, every line of his is a radio call "from Odyssey 10"
  if (who === 'JOE' && !speakers.JOE && !G.joeRevealed && G.chapter >= 1 && G.chapter <= 4 && text[0] !== '(') text = '(radio, "from Odyssey 10") ' + text;
  HUD.sub(who, text, manual);
  if ((RADIO.has(who) && !speakers[who] && opts.radio !== false) || opts.radio) A.play('radio', 0.5);
  const d = dur ?? clamp(1.5 + text.length * 0.05, 2.2, 7.5);
  const npc = speakers[who]; if (npc && !opts.radio) npc.talk = d * 0.85;
  if (!manual || G.skipping) await wait(d);
  else {
    await wait(Math.min(d, 0.45));                     // so mashing doesn't eat lines you never saw
    G.advance = false; G.lineWait = true;
    // in a cutscene it waits for you; while you're walking around it gives up eventually so nothing hangs
    const until = G.gameTime + Math.max(d * 3, d + 6);
    await waitFor(() => G.advance || id !== lineId || G.skipping || (G.mode === 'play' && !G.scripted && G.gameTime > until));
    if (id === lineId) { G.advance = false; G.lineWait = false; }
  }
  if (id === lineId) HUD.sub(null);
}
async function cut(fn, { letterbox = true, skippable = true } = {}) {
  const run = G.run;
  G.mode = 'cut'; G.canSkip = skippable; G.skipping = false;
  HUD.letterbox(letterbox); HUD.show(false); HUD.skip(skippable); HUD.prompt(null);
  G.camera.fov = 50; G.camera.updateProjectionMatrix();
  await fn();
  if (run !== G.run) return;
  G.skipping = false; G.canSkip = false; HUD.skip(false); HUD.letterbox(false); HUD.sub(null);
}
function play() { G.mode = 'play'; HUD.show(true); G.player.controls = true; }
function camSet(pos, look) { G.camera.position.copy(pos); curLook.copy(look); G.camera.lookAt(curLook); }
async function camTo(pos, look, dur, e = ease.inOut) {
  const p0 = G.camera.position.clone(), l0 = curLook.clone();
  await tween(dur, (k) => { G.camera.position.lerpVectors(p0, pos, k); curLook.lerpVectors(l0, look, k); G.camera.lookAt(curLook); }, e);
}
async function fadeTo(v, dur = 1, color = '#000') { document.getElementById('fade').style.background = color; const f0 = +document.getElementById('fade').style.opacity || 0; await tween(dur, (k) => HUD.fade(f0 + (v - f0) * k), ease.linear); }
async function card(c1, c2, c3, dur = 3.2) { HUD.card(c1, c2, c3); await wait(dur); HUD.card(); await wait(0.8); }
function objective(text, pos, label) { HUD.setObjective(text, pos || null, label || ''); if (text) A.play('beep', 0.5); }
const near = (p, r) => Math.hypot(G.player.pos.x - p.x, G.player.pos.z - p.z) < r;
const reach = (p, r = 3) => waitFor(() => near(p, r));
function npc(key, pos, ry = 0, state = 'idle', extra = {}) {
  const a = M.makeAstronaut({ ...M.CREW[key], ...extra });
  a.root.position.copy(pos); a.root.rotation.y = ry; a.state = state;
  G.world.add(a.root); G.npcs.push(a);
  speakers[key.toUpperCase()] = a;
  if (extra.collide !== false && G.level) a.col = G.level.addCollider(pos.x - 0.4, pos.x + 0.4, pos.z - 0.4, pos.z + 0.4, 2);
  return a;
}
// ---------------- horror capture helpers ----------------
const hv2 = new THREE.Vector3();
function track(fn) { G.updaters.push(fn); return () => { const i = G.updaters.indexOf(fn); if (i >= 0) G.updaters.splice(i, 1); }; }
function keyProp(scale = 0.4, variant = 'key') { const k = M.makeKey(variant); k.group.scale.setScalar(scale); G.world.add(k.group); return k; }
const headOf = (a) => () => a.head.getWorldPosition(hv2);
// first-person "you can't look away" beat: the camera is dragged toward the target
function horror(on, target, { fear = 0.85, speed = 2.5 } = {}) {
  if (on) {
    G.mode = 'play'; HUD.show(true); HUD.prompt(null); HUD.setObjective(''); G.player.controls = false; G.player.ads = false;
    G.forceLook = { target, speed }; G.fear = fear; A.musicIntensity(0); G.scripted = true;   // you can't die while your hands are tied
  } else { G.forceLook = null; G.fear = 0; G.glitchBase = 0; G.player.controls = true; G.scripted = false; }
}
// a key tears free and flies straight into the lens
// ---------- deaths ----------
// copy the frame on screen right now (the instant somebody dies) for the last-words card
function grabFrame() {
  return new Promise((res) => {
    const to = setTimeout(() => { G.onFrame = null; res(null); }, 400);
    G.onFrame = (cv) => { clearTimeout(to); const c = document.createElement('canvas'); c.width = Math.min(960, cv.width); c.height = Math.round(c.width * cv.height / cv.width); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); res(c); };
  });
}
// blood everywhere, a scream that gets worse every death, red flash, the lens gets hit
function kill(n, p, amt = 1.4, dir = null) {
  A.scream(n, 1);
  G.fx.gore(p, amt, dir);
  G.fx.pool(V(p.x, 0, p.z), 0.8 + amt * 0.4, 5);
  HUD.redFlash(); G.lens.splat(Math.min(1, 0.5 + amt * 0.3), rand(-0.6, 0.6));
  A.play('hit', 1); G.shake = Math.max(G.shake || 0, 0.5);
}
// ---- last words: the mission's crew stacked down a black page, a portrait each,
// and the dead one's last words printed beside their picture
const CREWNAME = { darren: 'Darren Watkins Jr.', matteo: 'Mateo O. Algo', forest: 'Forrest Waldron', case: 'Case D. Baker', nick: 'Nick Stewart', kai: 'Kai', lacy: 'Lacy', pollos: 'Los Pollos' };
const O9 = ['darren', 'matteo', 'forest', 'case', '$capcom'], O10 = ['nick', 'kai', 'lacy', 'pollos', 'case'];
const portraits = {};
let flagT = null;
function flagTex() {
  if (flagT) return flagT;
  const c = document.createElement('canvas'); c.width = 380; c.height = 200; const x = c.getContext('2d');
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f2f2f2' : '#b22234'; x.fillRect(0, i * 200 / 13, 380, 200 / 13 + 1); }
  x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, 152, 108);
  x.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let q = 0; q < (r % 2 ? 5 : 6); q++) { x.beginPath(); x.arc(13 + q * 25 + (r % 2 ? 12 : 0), 8 + r * 11.5, 3, 0, 6.3); x.fill(); }
  for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 48, 0, i * 48 + 48, 0); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.5, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); x.fillStyle = g; x.fillRect(i * 48, 0, 48, 200); }
  flagT = new THREE.CanvasTexture(c); flagT.colorSpace = THREE.SRGBColorSpace; return flagT;
}
function portrait(key) {
  if (portraits[key]) return portraits[key];
  const W = 240, H = 270, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  if (key === '$capcom') {        // the CAPCOM console. Nobody ever looked behind it.
    x.fillStyle = '#04122a'; x.fillRect(0, 0, W, H); x.fillStyle = '#0a1d3f'; x.fillRect(12, 20, W - 24, H - 40);
    x.font = '9px monospace'; for (let i = 0; i < 22; i++) { x.fillStyle = i % 5 ? '#5df08a' : '#e9f56a'; x.fillText(['CAPCOM  FLT  GNC  ODY-9', 'DSN LINK OK   DLY 41:12', 'CMD UPLINK  ....  ACK', 'TRAJ: EUROPA  T+168D', 'STA  0x4B 0x45 0x59 0x53', 'LOCK  ////////  OPEN'][i % 6] + '  ' + (1000 + i * 37), 20, 34 + i * 10); }
    return (portraits[key] = c);
  }
  const R = G.renderer, sc = new THREE.Scene(); sc.background = new THREE.Color(0x5a6a86);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), new THREE.MeshBasicMaterial({ map: flagTex() })); flag.position.set(-0.55, 1.95, -0.7); flag.rotation.set(0, 0.35, -0.08); sc.add(flag);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x3a3a48, 1.7));
  const kl = new THREE.DirectionalLight(0xffffff, 2.6); kl.position.set(1.2, 2.5, 3); sc.add(kl);
  const a = M.makeAstronaut({ ...M.CREW[key] }); a.state = 'idle'; sc.add(a.root);
  for (let i = 0; i < 40; i++) a.update(0.03);
  a.root.updateMatrixWorld(true);
  const hp = a.head.getWorldPosition(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.05, 30); cam.position.set(0.05, hp.y - 0.05, 2.3); cam.lookAt(0, hp.y - 0.17, 0);
  const rt = new THREE.WebGLRenderTarget(W, H); const buf = new Uint8Array(W * H * 4);
  const prevRT = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(prevRT); rt.dispose();
  const img = x.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let i = 0; i < W * 4; i++) { const v = buf[(H - 1 - y) * W * 4 + i]; img.data[y * W * 4 + i] = (i & 3) === 3 ? 255 : Math.min(255, 255 * Math.pow(v / 255, 1 / 2.2)); }
  x.putImageData(img, 0, 0);
  return (portraits[key] = c);
}
// hard cut out of the footage to their last words, then back
async function lastWords(o) {
  const nm = o.name.toLowerCase();
  const NAMEKEY = { darren: 'darren', mateo: 'matteo', forrest: 'forest', nick: 'nick', kai: 'kai', lacy: 'lacy', pollos: 'pollos' };
  const key = NAMEKEY[Object.keys(NAMEKEY).find((k) => nm.includes(k))] || 'case';
  const crew = O9.includes(key) ? O9 : O10;
  A.play('glitch', 1); G.glitchT = 0.5;
  HUD.lastWords({ crew: crew.map((k) => ({ key: k, name: CREWNAME[k] || '', pic: portrait(k) })), who: key });
  const q = o.quote;
  if (G.skipping) HUD.lastWordsType(q);
  else { await wait(1.3); for (let i = 1; i <= q.length; i++) { HUD.lastWordsType(q.slice(0, i)); await wait(0.05); if (G.advance) { G.advance = false; HUD.lastWordsType(q); break; } if (G.skipping) { HUD.lastWordsType(q); break; } } }
  if (G.dialogAuto || (G.settings && G.settings.dialogAuto) || G.skipping) await wait(Math.max(4, 2.4 + q.length * 0.045));
  else { await wait(2.2); G.advance = false; G.lineWait = true; HUD.lastWordsNext(true); await waitFor(() => G.advance || G.skipping); G.advance = false; G.lineWait = false; HUD.lastWordsNext(false); }
  A.play('glitch', 0.8); G.glitchT = 0.4;
  HUD.lastWords(null);
}

async function lunge(from) {
  const k = keyProp(0.5); k.group.position.copy(from); k.glow = 1;
  if (G.forceLook) G.forceLook = { target: () => k.group.position, speed: 10 };
  A.play('jingle', 1, 0, 0, 16); A.play('roar', 0.35); A.play('keys', 1.5, 0, 0.1, 1.2);
  const p0 = from.clone(), fwd = new THREE.Vector3(), tgt = new THREE.Vector3();
  let last = G.gameTime;
  await tween(0.7, (t) => {
    G.camera.getWorldDirection(fwd); tgt.copy(G.camera.position).addScaledVector(fwd, 0.3);
    k.group.position.lerpVectors(p0, tgt, t * t * t); k.group.lookAt(G.camera.position);
    const dt = G.gameTime - last; last = G.gameTime; k.update(dt, 1);
  }, ease.linear);
  A.play('hit', 1.2); A.play('hurt', 1); A.play('glitch', 1);
  G.lens.spray(); G.glitchT = 1.6; G.shake = 1.1; HUD.fade(1);
  k.group.removeFromParent();
  await wait(1.1);
}

// ---------------- the dread: apparitions, whispers, a failing helmet light ----------------
// A key appears at the edge of the frame, standing still, watching. Look straight at it and it's gone.
function haunt({ every = [24, 42], flicker = false } = {}) {
  let t = rand(12, 20), ghost = null, fl = 0;
  const fwd = new THREE.Vector3(), to = new THREE.Vector3();
  A.loop('dread', true);
  track((dt) => {
    if (G.mode !== 'play' || G.forceLook || !G.level) return;
    const P = G.player;
    // a helmet light that doesn't want to stay on
    if (flicker && P.flashOn) {
      if (fl > 0) { fl -= dt; P.flash.intensity = Math.random() < 0.5 ? 0 : 70 * Math.random(); if (fl <= 0) P.flash.intensity = 70; }
      else if (Math.random() < dt / 35) { fl = rand(0.4, 1.2); A.play('click', 0.3); }
    }
    if (ghost) {
      ghost.life -= dt; ghost.k.update(dt, 0.25); ghost.k.group.lookAt(G.camera.position);
      G.camera.getWorldDirection(fwd); to.copy(ghost.k.group.position).sub(G.camera.position).normalize();
      if (fwd.dot(to) > 0.975 && !ghost.seen) { ghost.seen = true; ghost.life = Math.min(ghost.life, 0.3); A.at('keys', ghost.k.group.position, 1.1, 0.75); G.glitchT = Math.max(G.glitchT, 0.35); }
      if (ghost.life <= 0) { ghost.k.group.removeFromParent(); ghost = null; G.glitchT = Math.max(G.glitchT, 0.2); A.play('glitch', 0.25); }
      return;
    }
    if (Math.random() < dt / 28) A.play('keys', rand(0.12, 0.26), rand(-1, 1), 0, rand(0.6, 1.3)); // whispers in the walls
    t -= dt; if (t > 0) return;
    t = rand(every[0], every[1]);
    if (G.enemies.some((e) => !e.dead && e.cfg)) return;
    if (G.shipRef && Math.random() < 0.3) { blackout(rand(3, 5), 0.75); A.play('keys', 0.5, rand(-1, 1), 1, 0.8); return; }
    G.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const side = Math.random() < 0.5 ? -1 : 1, L = G.level;
    for (let i = 0; i < 8; i++) {
      const dist = rand(7, 15), a = side * rand(0.38, 0.6);
      const dx = fwd.x * Math.cos(a) - fwd.z * Math.sin(a), dz = fwd.x * Math.sin(a) + fwd.z * Math.cos(a);
      const p = V(P.pos.x - dx * 0 + dx * dist, 1.45, P.pos.z + dz * dist);
      if (!L.passable(L.cellX(p.x), L.cellX(p.z)) || !L.los(P.pos, p)) continue;
      const k = keyProp(0.46); k.group.position.copy(p); k.glow = 0.9;
      ghost = { k, life: rand(1.6, 2.6), seen: false };
      A.at('jingle', p, 0.25, 2);
      break;
    }
  });
}

// ---------------- scares ----------------
// the keys break in and the ship goes black. Sometimes, when the lights stutter back, one is right there.
let lastBlack = -99;
function blackout(dur = rand(3, 4.5), scare = 0.45) {
  const ref = G.shipRef; if (!ref || G.gameTime - lastBlack < 14) return;
  lastBlack = G.gameTime; ref.blackout = dur;
  A.play('boom', 0.5, 0, 0, 0.3); A.play('glitch', 0.6); A.play('click', 0.9); HUD.caption('the lights die');
  G.expoKick = -0.6;
  ref.onLightsBack = Math.random() < scare ? () => jumpscare() : null;
}
function jumpscare(dist = 1.5) {
  if (G.mode !== 'play' || G.forceLook || G.drop || !G.camera) return;
  const fwd = new THREE.Vector3(); G.camera.getWorldDirection(fwd);
  const p = G.camera.position.clone().addScaledVector(fwd, dist);
  const k = keyProp(0.8); k.group.position.copy(p); k.group.lookAt(G.camera.position); k.glow = 1;
  A.play('roar', 1); A.play('jingle', 1.2, 0, 0, 22); A.play('hit', 0.7); A.play('keys', 1.2, 0, 0, 1.4);
  G.glitchT = 0.8; G.shake = 0.7; HUD.redFlash(); HUD.caption('a key, inches from the lens, SCREAMING');
  const born = G.gameTime;
  const stop = track((dt) => {
    k.update(dt, 1); k.group.position.addScaledVector(fwd, -dt * 0.6); k.group.lookAt(G.camera.position);
    if (G.gameTime - born > 0.5) { stop(); k.group.removeFromParent(); G.glitchT = Math.max(G.glitchT, 0.3); }
  });
}
// Joe is NOT supposed to be on this ship. He moves like it: crouched, peeking out from where you can't follow,
// pulling doors shut before you reach them. He never stands in the open and he never stays.
function joeNpc(at, ry, state) {
  const j = npc('joe', at, ry, state, { collide: false, suitColor: 0x15171c }); delete speakers.JOE;
  const sg = M.makeShotgun(); sg.root.scale.setScalar(1.15); sg.root.rotation.set(-1.2, 0, 0); holdProp(j, sg.root, 'R');
  j.lookTarget = G.camera.position;
  return j;
}
const STALKCAPS = ['someone crouched in the dark', 'someone who isn\'t crew', 'a shotgun, carried low', 'eyes in the gap of a doorway'];
function joeStalker({ every = [35, 60], first = [14, 24] } = {}) {
  let t = rand(first[0], first[1]), busy = false, n = 0;
  const fwd = new THREE.Vector3();
  const done = () => { busy = false; };
  track((dt) => {
    if (busy || G.mode !== 'play' || G.forceLook || !G.level || G.drop || G.player.drag || G.scripted) return;
    t -= dt; if (t > 0) return;
    if (G.enemies.some((e) => !e.dead && e.cfg)) { t = 6; return; }
    t = rand(every[0], every[1]);
    G.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const kind = [joeDoorSlam, joePeek, joeScurry][n++ % 3];
    const p = kind(fwd); if (!p) { const q = joePeek(fwd) || joeScurry(fwd); if (!q) return; busy = true; q.then(done, done); return; }
    busy = true; p.then(done, done);
  });
}
function inFront(fwd, p, cone = 0.55) { const P = G.player.pos, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz) || 1; return (dx * fwd.x + dz * fwd.z) / d > cone; }
// he's in the doorway ahead, looks right at you, and the door slams and locks before you get there
function joeDoorSlam(fwd) {
  const L = G.level, P = G.player.pos;
  const cands = Object.values(L.doors).filter((d) => d.id !== 'h' && !d.locked && d.force === null && d.wx !== undefined)
    .filter((d) => { const dd = Math.hypot(d.wx - P.x, d.wz - P.z); return dd > 6 && dd < 17 && inFront(fwd, V(d.wx, 0, d.wz)) && L.los(P, V(d.wx, 0, d.wz)); });
  if (!cands.length) return null;
  const d = cands[(Math.random() * cands.length) | 0];
  const v = V(d.wx - P.x, 0, d.wz - P.z).normalize();
  const at = V(d.wx + v.x * 1.1, 0, d.wz + v.z * 1.1), away = V(d.wx + v.x * 5, 0, d.wz + v.z * 5);
  if (!L.passable(L.cellX(away.x), L.cellX(away.z))) return null;
  return (async () => {
    L.setDoor(d.id, { force: true });
    const j = joeNpc(at, Math.atan2(-v.x, -v.z), 'peek'); j.peekSide = Math.random() < 0.5 ? -1 : 1;
    A.play('heartbeat', 0.8); HUD.caption('someone in the doorway. watching you.');
    await wait(1.3);
    j.state = 'crouch'; j.root.rotation.y = Math.atan2(v.x, v.z); j.lookTarget = null;
    tween(1.1, (k) => j.root.position.lerpVectors(at, away, k), ease.linear);
    await wait(0.35);
    L.setDoor(d.id, { force: false, locked: true }); A.at('door', V(d.wx, 1.5, d.wz), 1.4); A.at('boom', V(d.wx, 1.5, d.wz), 0.35, 0.3); G.shake = Math.max(G.shake, 0.2);
    HUD.caption('the door slams. locked from the other side.');
    try { await wait(1); removeNpc(j); await wait(3); }
    finally { if (G.level === L && d.locked && d.force === false) L.setDoor(d.id, { locked: false, force: null }); }   // never strands you behind it
  })();
}
// crouched behind a corner you can see, leaning out to look at you, then gone back around it
function joePeek(fwd) {
  const L = G.level, P = G.player.pos, ok = (q) => L.passable(L.cellX(q.x), L.cellX(q.z));
  for (let i = 0; i < 24; i++) {
    const a = rand(-0.5, 0.5), dist = rand(8, 17);
    const dx = fwd.x * Math.cos(a) - fwd.z * Math.sin(a), dz = fwd.x * Math.sin(a) + fwd.z * Math.cos(a);
    const p = V(P.x + dx * dist, 0, P.z + dz * dist);
    if (!ok(p) || !L.los(P, p)) continue;
    for (let k = 0; k < 8; k++) {
      const ang = k / 8 * Math.PI * 2, h = V(p.x + Math.cos(ang) * 1.6, 0, p.z + Math.sin(ang) * 1.6);
      if (!ok(h) || L.los(P, h) || !L.los(p, h)) continue;
      return (async () => {
        const j = joeNpc(h, Math.atan2(P.x - h.x, P.z - h.z), 'crouch');
        const side = ((p.x - h.x) * (P.z - h.z) - (p.z - h.z) * (P.x - h.x)) > 0 ? 1 : -1;
        const edge = V(h.x + (p.x - h.x) * 0.55, 0, h.z + (p.z - h.z) * 0.55);
        await tween(0.5, (q) => j.root.position.lerpVectors(h, edge, q));
        j.state = 'peek'; j.peekSide = side; j.root.rotation.y = Math.atan2(P.x - edge.x, P.z - edge.z);
        A.play('heartbeat', 0.7); HUD.caption(STALKCAPS[(Math.random() * STALKCAPS.length) | 0]);
        await wait(rand(1.1, 1.8));
        j.state = 'crouch'; j.lookTarget = null; j.root.rotation.y = Math.atan2(h.x - edge.x, h.z - edge.z);
        A.at('step', edge, 0.5, 'metal');
        await tween(0.4, (q) => j.root.position.lerpVectors(edge, h, q));
        removeNpc(j);
      })();
    }
  }
  return null;
}
// a low, fast shape scurrying across the far end of the corridor, from cover to cover
function joeScurry(fwd) {
  const L = G.level, P = G.player.pos, ok = (q) => L.passable(L.cellX(q.x), L.cellX(q.z));
  for (let i = 0; i < 16; i++) {
    const a = rand(-0.4, 0.4), dist = rand(9, 19);
    const dx = fwd.x * Math.cos(a) - fwd.z * Math.sin(a), dz = fwd.x * Math.sin(a) + fwd.z * Math.cos(a);
    const p = V(P.x + dx * dist, 0, P.z + dz * dist);
    if (!ok(p) || !L.los(P, p)) continue;
    const side = Math.random() < 0.5 ? -1 : 1, px = -dz * side, pz = dx * side;
    const a0 = V(p.x - px * 2, 0, p.z - pz * 2), b = V(p.x + px * 2.8, 0, p.z + pz * 2.8);
    if (!ok(a0) || !ok(b) || !L.los(a0, b)) continue;
    A.play('heartbeat', 0.7); A.at('step', p, 0.6, 'metal');
    return joeGlimpse(a0, b, 1.3, STALKCAPS[(Math.random() * STALKCAPS.length) | 0]);
  }
  return null;
}

// ---- the ship comes apart: a window blows, the air screams out, and THOUSANDS of keys pour in through the hole.
// The torrent is one Points cloud of flat key sprites (cheap enough for a Chromebook).
let KEYSPRITE = null;
function keySprite() {
  if (KEYSPRITE) return KEYSPRITE;
  KEYSPRITE = canvasTex(64, 64, (x) => { x.strokeStyle = '#ffd25a'; x.fillStyle = '#ffd25a'; x.lineWidth = 6; drawKey(x, 18, 32, 11, rand(-0.3, 0.3), false); x.fillStyle = '#3a1a00'; x.fillRect(12, 27, 4, 4); x.fillRect(20, 27, 4, 4); });
  return KEYSPRITE;
}
function breachSpot(ref, near, maxD = 22, needSeen = false) {
  const L = ref.level, S = L.S, D = [[0, -1], [0, 1], [-1, 0], [1, 0]], out = [];
  for (const [x, z, k] of (L.windows || [])) {
    const c = V((x + 0.5) * S, 0, (z + 0.5) * S), d = D[k];
    const p = V(c.x + d[0] * S * 0.5, 1.6, c.z + d[1] * S * 0.5);
    const dist = Math.hypot(p.x - near.x, p.z - near.z);
    if (dist > 4 && dist < maxD && L.los(near, c)) out.push({ p, n: V(-d[0], 0, -d[1]), c, dist });
  }
  // you have to SEE it: windows in front of the camera first
  const fwd = new THREE.Vector3(); G.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const seen = out.filter((o) => inFront(fwd, o.p, 0.35));
  const list = seen.length || needSeen ? seen : out;
  list.sort((a, b) => a.dist - b.dist);
  return list.length ? list[Math.min(list.length - 1, (Math.random() * 2) | 0)] : null;
}
async function hullBreach(ref, { dur = 6, big = 1, needSeen = false } = {}) {
  const b = breachSpot(ref, G.player.pos, 22, needSeen); if (!b) return false;
  const low = G.quality === 'low', N = Math.round((low ? 700 : 2400) * big);
  // the window goes
  A.at('shatter', b.p, 2.2); A.at('boom', b.p, 1, 0.8); A.play('creak', 0.8); A.play('glitch', 0.5);
  G.fx.burst(b.p, new THREE.Color(0xcfe8ff), 90, 12, 0.06, 1.2, 3); G.fx.burst(b.p, new THREE.Color(0xffa040), 40, 9, 0.05, 0.6, 6);
  G.shake = Math.max(G.shake, 0.9); G.glitchT = 0.5; G.expoKick = 0.4; HUD.caption('a window BLOWS OUT');
  if (ref.float) ref.float.fling(b.p, 11);
  A.loop('wind', true);
  // the torrent
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  for (let i = 0; i < N; i++) { life[i] = -rand(0, dur * 0.8); pos[i * 3 + 1] = -999; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: keySprite(), size: 0.46, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true, color: 0xffffff });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; G.world.add(pts);
  const sh = new THREE.Vector3(); let t = 0, done = false;
  const P = G.player;
  const stop = track((dt) => {
    t += dt;
    const emitting = t < dur;
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      if (life[i] < 0) {
        life[i] += dt;
        if (life[i] >= 0) {
          if (!emitting) { life[i] = -99; continue; }
          pos[j] = b.p.x + rand(-0.6, 0.6); pos[j + 1] = b.p.y + rand(-0.6, 0.6); pos[j + 2] = b.p.z + rand(-0.6, 0.6);
          const sp = rand(5, 14);
          sh.set(b.n.x + rand(-0.55, 0.55), rand(-0.35, 0.45), b.n.z + rand(-0.55, 0.55)).normalize().multiplyScalar(sp);
          vel[j] = sh.x; vel[j + 1] = sh.y; vel[j + 2] = sh.z;
        }
        continue;
      }
      life[i] += dt;
      // swirl around the room, bounce off floor/ceiling, slow down
      const sw = Math.sin(t * 3 + i) * 2.5;
      vel[j] += -vel[j + 2] * 0.6 * dt + sw * dt; vel[j + 2] += vel[j] * 0.6 * dt; vel[j + 1] -= 1.5 * dt;
      vel[j] *= 1 - dt * 0.35; vel[j + 1] *= 1 - dt * 0.35; vel[j + 2] *= 1 - dt * 0.35;
      pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      if (pos[j + 1] < 0.1) { pos[j + 1] = 0.1; vel[j + 1] = Math.abs(vel[j + 1]) * 0.5; }
      if (pos[j + 1] > 3.3) { pos[j + 1] = 3.3; vel[j + 1] = -Math.abs(vel[j + 1]) * 0.5; }
      if (life[i] > 4.5) { life[i] = emitting ? -rand(0, 0.5) : -99; pos[j + 1] = -999; }
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = t < dur + 2 ? 1 : Math.max(0, 1 - (t - dur - 2) / 1.5);
    // the room is breathing out through the hole: it pulls at you
    if (emitting && G.mode === 'play' && !P.drag) { const dx = b.p.x - P.pos.x, dz = b.p.z - P.pos.z, d = Math.hypot(dx, dz) || 1; const pull = Math.max(0, 1 - d / 14) * 3.2; P.pos.x += dx / d * pull * dt; P.pos.z += dz / d * pull * dt; G.shake = Math.max(G.shake, 0.25); }
    if (Math.random() < dt * 3) { A.at('jingle', b.p, 1.2, 30); }
    if (Math.random() < dt * 1.4) G.fx.burst(V(b.p.x + rand(-3, 3), 3.3, b.p.z + rand(-3, 3)), new THREE.Color(0xffb050), 14, 5, 0.04, 0.5, 9);   // sparks from the ceiling
    if (t > dur + 3.6 && !done) { done = true; stop(); pts.removeFromParent(); geo.dispose(); mat.dispose(); }
  });
  await wait(0.8); HUD.caption('KEYS. THOUSANDS OF THEM. POURING IN THROUGH THE HOLE', 0, 'jingle');
  if (ref.flicker !== undefined) ref.flicker = 1.5;
  await wait(Math.max(0.5, dur - 1));
  // the emergency shutter slams down over the hole
  const shut = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 0.25), new THREE.MeshStandardMaterial({ color: 0x3a3a36, roughness: 0.6, metalness: 0.6 }));
  shut.position.copy(b.p).addScaledVector(b.n, 0.12); shut.position.y = 1.75; shut.lookAt(shut.position.clone().add(b.n)); G.world.add(shut);
  tween(0.35, (k) => { shut.position.y = 5 - k * 3.25; }, ease.in);
  await wait(0.35); A.at('boom', b.p, 1.2, 0.6); A.at('door', b.p, 1.4); G.shake = Math.max(G.shake, 0.6); HUD.caption('emergency shutter SLAMS down');
  A.loop('wind', false);
  return true;
}

// the crew fight back: when keys are in range they shoulder a rifle and shoot. Light damage; mostly it's
// so they aren't standing around useless while you do all the work.
function ally(a, { range = 26, dmg = 5, rest = null, gun = 'rifle' } = {}) {
  const g = gun === 'rifle' ? M.makeRifle() : M.makeShotgun();
  g.root.visible = false; a.hold('R', g.root); g.root.rotation.set(-Math.PI / 2 + 0.15, 0, 0); g.root.position.set(0, -0.06, 0.03);
  let cd = rand(0.5, 1), tgt = null, look = 0; const mp = new THREE.Vector3(), tp = new THREE.Vector3();
  const restState = rest || a.state;
  const stop = track((dt) => {
    if (G.mode !== 'play' || !G.enemies) return;
    look -= dt;
    if (look <= 0) {
      look = 0.4; tgt = null; let bd = range;
      const p = a.root.position;
      for (const e of G.enemies) { if (e.dead || (!e.cfg && !(e === G.boss && e.active))) continue; const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (d < bd && (!G.level || G.level.los(p, e.pos))) { bd = d; tgt = e; } }
    }
    if (!tgt || tgt.dead) { if (a.state === 'aim') { a.state = restState; a.lookTarget = null; g.root.visible = false; } return; }
    if (a.state !== 'aim') { a.state = 'aim'; g.root.visible = true; HUD.caption(`${a.name || 'crew'} opens fire`); }
    const p = a.root.position, yaw = Math.atan2(tgt.pos.x - p.x, tgt.pos.z - p.z);
    let dy = yaw - 0.12 - a.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.root.rotation.y += dy * Math.min(1, dt * 8);
    a.lookTarget = tgt.pos;
    cd -= dt;
    if (cd <= 0 && Math.abs(dy) < 0.4) {
      cd = gun === 'rifle' ? rand(0.12, 0.2) : rand(0.8, 1.1);
      if (Math.random() < 0.18) cd += rand(0.6, 1.2);    // short bursts
      a.hands.R.getWorldPosition(mp); mp.y += 0.05;
      tp.copy(tgt.pos).add(V(rand(-0.3, 0.3), rand(-0.2, 0.3), rand(-0.3, 0.3)));
      G.fx.tracer(mp, tp); G.fx.burst(mp, new THREE.Color(0xffd070), 4, 3, 0.04, 0.08, 0);
      A.at(gun, mp, gun === 'rifle' ? 0.45 : 0.7); a.recoil = 1;
      if (Math.random() < 0.55) tgt.damage(dmg, tp.clone().sub(mp).normalize(), tp, false);
    }
  });
  return () => { stop(); g.root.removeFromParent(); if (a.state === 'aim') a.state = restState; };
}

// little grid pathfinder so crew can walk real routes through doors and corridors
function gridPath(from, to) {
  const L = G.level, W = L.W, D = L.D, ok = (x, z) => L.passable(x, z);
  const s0 = L.cellX(from.z) * W + L.cellX(from.x), goal = L.cellX(to.z) * W + L.cellX(to.x);
  const prev = new Int32Array(W * D).fill(-1); const q = [s0]; prev[s0] = s0;
  for (let h = 0; h < q.length && prev[goal] === -1; h++) {
    const c = q[h], x = c % W, z = (c / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (!ok(nx, nz)) continue; const n = nz * W + nx; if (prev[n] !== -1) continue; prev[n] = c; q.push(n); }
  }
  if (prev[goal] === -1) return null;
  const pts = []; for (let c = goal; c !== s0; c = prev[c]) pts.push(L.center(c % W, (c / W) | 0)); pts.reverse();
  if (pts.length) pts[pts.length - 1] = V(to.x, 0, to.z); else pts.push(V(to.x, 0, to.z));
  // cut corners wherever a straight walk (with shoulder room) stays on open floor
  const clear = (a, b) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1, n = Math.ceil(d / 0.5), px = -(b.z - a.z) / d * 0.45, pz = (b.x - a.x) / d * 0.45;
    for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; for (const sg of [-1, 0, 1]) if (!ok(L.cellX(x + px * sg), L.cellX(z + pz * sg))) return false; }
    return true;
  };
  const out = []; let cur = V(from.x, 0, from.z);
  for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !clear(cur, pts[j])) j--; out.push(pts[j]); cur = pts[j]; i = j + 1; }
  return out;
}
// a one-liner in passing; never talks over the story
function bark(a, who, text) {
  const el = document.getElementById('subs');
  if (G.mode !== 'play' || G.lineWait || (el && el.innerText.trim())) return false;
  const id = ++lineId; HUD.sub(who, text, false); a.talk = 1.6;
  wait(clamp(1.4 + text.length * 0.045, 2, 3.6)).then(() => { if (id === lineId) HUD.sub(null); }, () => {});
  return true;
}
// crew just living: walking their routes around the ship, stopping to do things, saying hi as you pass.
// When the story needs one of them, toPost() makes them jog there (through doors, around corners).
function life(a, post, { spots = null, r = 6, acts = ['idle'], postState = 'idle', postYaw = null, who = null, barks = [], dwell = [3, 7] } = {}) {
  const L = G.level, ok = (q) => L.passable(L.cellX(q.x), L.cellX(q.z));
  const ctl = { mode: 'wait', t: rand(0.5, 2), path: null, i: 0, speed: 1.4, done: null, barkT: rand(0.3, 0.8), saidHi: false, last: null };
  (G.walkers = G.walkers || []).push(a);
  const moveCol = () => { if (a.col) { const p = a.root.position; a.col.minX = p.x - 0.35; a.col.maxX = p.x + 0.35; a.col.minZ = p.z - 0.35; a.col.maxZ = p.z + 0.35; } };
  const pickSpot = () => {
    if (spots) { const pool = spots.filter((q) => q !== ctl.last && q.distanceTo(a.root.position) > 2); const q = pick(pool.length ? pool : spots); ctl.last = q; return q; }
    for (let i = 0; i < 12; i++) { const q = V(post.x + rand(-r, r), 0, post.z + rand(-r, r)); if (ok(q)) return q; }
    return post.clone();
  };
  const goTo = (q, jog) => {
    const path = gridPath(a.root.position, q); if (!path) return false;
    ctl.path = path; ctl.i = 0; ctl.mode = jog ? 'jog' : 'go'; ctl.speed = jog ? 3.4 : rand(1.2, 1.6); a.state = jog ? 'run' : 'walk'; a.lookTarget = null;
    return true;
  };
  const tmp = V();
  ctl.stop = track((dt) => {
    if (ctl.mode === 'off' || a.state === 'talk' || a.state === 'film') return;
    const p = a.root.position, pp = G.player && G.player.pos;
    // notice the Commander walking by
    const near = pp && Math.hypot(pp.x - p.x, pp.z - p.z) < 5.5 && L.los(p, pp);
    if (near && (ctl.mode === 'wait' || ctl.mode === 'go')) {
      a.lookTarget = G.camera.position;
      if ((ctl.barkT -= dt) <= 0 && barks.length && who) { if (bark(a, who, ctl.saidHi ? pick(barks.slice(1)) || barks[0] : barks[0])) { ctl.saidHi = true; ctl.barkT = rand(14, 24); } else ctl.barkT = 1; }
    } else if (ctl.mode === 'wait' && a.lookTarget === G.camera.position) a.lookTarget = null;
    if (ctl.mode === 'wait') { ctl.t -= dt; if (ctl.t <= 0 && !goTo(pickSpot(), false)) ctl.t = 1; return; }
    if (ctl.mode === 'go' || ctl.mode === 'jog') {
      const tgt = ctl.path[ctl.i], dx = tgt.x - p.x, dz = tgt.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.15) {
        if (++ctl.i < ctl.path.length) return;
        if (ctl.mode === 'jog') { ctl.mode = 'post'; a.state = postState; if (postYaw != null) a.root.rotation.y = postYaw; const f = ctl.done; ctl.done = null; f && f(); return; }
        ctl.mode = 'wait'; ctl.t = rand(dwell[0], dwell[1]); a.state = pick(acts); return;
      }
      // don't walk straight through the Commander: wait a beat
      if (pp && ctl.mode === 'go') { tmp.set(p.x + dx / d * 0.9, 0, p.z + dz / d * 0.9); if (Math.hypot(pp.x - tmp.x, pp.z - tmp.z) < 0.7) { a.state = 'idle'; return; } a.state = 'walk'; }
      const yaw = Math.atan2(dx, dz); let dy = yaw - a.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.root.rotation.y += dy * Math.min(1, dt * 6);
      const st = Math.min(d, ctl.speed * dt); p.x += dx / d * st; p.z += dz / d * st; moveCol();
    }
  });
  // "I need you" -> he jogs over to where the job is
  ctl.toPost = () => new Promise((res) => {
    if (ctl.mode === 'post') return res();
    if (a.root.position.distanceTo(post) < 0.3) { ctl.mode = 'post'; a.state = postState; if (postYaw != null) a.root.rotation.y = postYaw; return res(); }
    if (ctl.mode === 'jog') { const f = ctl.done; ctl.done = () => { f && f(); res(); }; return; }
    ctl.done = res;
    if (!goTo(post, true)) { a.root.position.copy(post); moveCol(); ctl.mode = 'post'; a.state = postState; if (postYaw != null) a.root.rotation.y = postYaw; ctl.done = null; res(); }
  });
  ctl.release = () => { ctl.mode = 'wait'; ctl.t = rand(2, 5); };
  const stop0 = ctl.stop; ctl.stop = () => { stop0(); const w = G.walkers, k = w.indexOf(a); if (k >= 0) w.splice(k, 1); };
  return ctl;
}
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

// ---------- hands-on beats: you DO something, not just watch ----------
// any "action" this frame: E, Space, a click, a tap on USE / the screen
function actPressed(st) {
  const I = G.input, click = I.mouseL && !st.prevL; st.prevL = I.mouseL;
  const hit = G.advance || I.pressed.has('KeyE') || I.pressed.has('Space') || I.useTap || click;
  G.advance = false; return hit;
}
function actHeld() { const I = G.input; return I.down.has('Space') || I.down.has('KeyE') || I.down.has('KeyW') || I.down.has('ArrowUp') || I.use || I.mouseL || I.stick.y > 0.4; }
// mash: fight as hard as you can for `dur` seconds. Resolves with 0..1 (how hard you fought).
function qteMash(label, dur = 3, need = 14, onHit = null) {
  return new Promise((res) => {
    let n = 0, t = 0; const st = {}; G.advance = false;
    const key = G.touch ? 'TAP' : 'E';
    HUD.prompt(label, key, 0);
    const stop = track((dt) => {
      t += dt;
      if (actPressed(st)) { n++; onHit && onHit(n / need); A.play('click', 0.25); }
      HUD.prompt(label, key, Math.min(1, n / need));
      if (G.skipping || t >= dur || n >= need) { stop(); HUD.prompt(null); res(Math.min(1, n / need)); }
    });
  });
}
// hold: keep it held for `dur` seconds. onSlip(true/false) fires when you let go / grab again. Resolves 0..1.
function qteHold(label, dur = 4, onSlip = null, key = null) {
  return new Promise((res) => {
    let t = 0, held = 0, was = true;
    const k = key || (G.touch ? 'HOLD' : 'SPACE');
    HUD.prompt(label, k, 0);
    const stop = track((dt) => {
      t += dt; const h = actHeld(); if (h) held += dt;
      if (h !== was) { was = h; onSlip && onSlip(!h); }
      HUD.prompt(label, k, t / dur);
      if (G.skipping || t >= dur) { stop(); HUD.prompt(null); res(held / dur); }
    });
  });
}
// a camcorder floating where you'll walk past it, red light blinking: walk up, press E, watch the tape
function tapeProp(pos) {
  // drifting in zero-g: slow loops, tumbling, a blinking red light and a soft glow so you can spot it across a room
  const cam = PROP.camcorder(); cam.scale.setScalar(1.7); cam.position.copy(pos); G.world.add(cam);
  const led = new THREE.PointLight(0xff2020, 1.2, 3.5, 1.4); G.world.add(led);
  const glow = new THREE.PointLight(0xfff2d8, 1.4, 4.5, 1.6); G.world.add(glow);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.12, depthWrite: false }));
  G.world.add(halo);
  const p0 = pos.clone(), ph = rand(0, 6); let beep = 1;
  const stop = track((dt) => {
    const t = G.time * 0.45 + ph;
    cam.position.set(p0.x + Math.sin(t) * 0.55, p0.y + Math.sin(t * 1.7) * 0.22, p0.z + Math.sin(t * 0.8) * Math.cos(t) * 0.45);
    cam.rotation.x += dt * 0.35; cam.rotation.y += dt * 0.55; cam.rotation.z = Math.sin(t * 0.9) * 0.6;
    const on = Math.sin(G.time * 5) > 0;
    led.position.copy(cam.position).add(V(0, 0.1, 0)); led.intensity = on ? 1.4 : 0.15;
    glow.position.copy(cam.position); glow.intensity = 1.1 + Math.sin(G.time * 2) * 0.4;
    halo.position.copy(cam.position); halo.material.opacity = 0.08 + (on ? 0.08 : 0);
    if ((beep -= dt) < 0) { beep = 2.2; A.at('beep', cam.position, 0.25); }
  });
  return { cam, remove: () => { stop(); cam.removeFromParent(); led.removeFromParent(); glow.removeFromParent(); halo.removeFromParent(); } };
}
// play a camera log right here, in the middle of a chapter, then hand the ship back exactly as it was
async function watchTape(ref, id) {
  const L = LOGS.find((l) => l.id === id);
  const keep = G.npcs.slice(), vis = keep.map((a) => a.root.visible), sp = { ...speakers };
  keep.forEach((a) => { a.root.visible = false; });
  const pow = ref.power, alarm = ref.alarm, flash = G.player.flashOn;
  await camScene(L.cam, L.day, L.title, () => L.run(ref));
  G.npcs.slice().forEach((a) => { if (!keep.includes(a)) removeNpc(a); });
  keep.forEach((a, i) => { a.root.visible = vis[i]; });
  speakers = sp;
  if (pow !== undefined) setPower(ref, !!pow); ref.alarm = alarm; G.glitchBase = 0; G.vhsBoost = 0;
  G.player.setFlashlight(!!flash);
  play();
  await fadeTo(0, 0.6);
}
// walk to the tape, watch it
async function findTape(ref, id, pos, what) {
  const t = tapeProp(pos);
  objective(what, V(pos.x, 0, pos.z), 'TAPE');
  HUD.caption('a camcorder beeping somewhere nearby');
  await use(V(pos.x, 0, pos.z), 'Grab the floating camcorder', { r: 3.4 });
  objective(''); t.remove(); A.play('click', 0.7); HUD.caption('the tape clicks in');
  await watchTape(ref, id);
}

async function use(pos, label, opts = {}) {
  let done = false;
  const it = { pos, label, r: opts.r || 2.6, hold: opts.hold, enabled: true, use: () => { done = true; }, onHoldTick: opts.tick };
  G.interactables.push(it);
  await waitFor(() => done);
  const i = G.interactables.indexOf(it); if (i >= 0) G.interactables.splice(i, 1);
}
function spawn(type, pos, from) {
  if (from === 'vent') { G.fx.burst(pos.clone(), new THREE.Color(0xffe0a0), 12, 4, 0.06, 0.5, 9); A.at('ping', pos, 1); blackout(rand(2.6, 4), 0.3); }
  return G.enemyMgr.spawn(type, pos.clone(), from);
}
async function wave(list, gap = 0.45) {
  A.musicIntensity(0.85);
  for (const [type, pos, from] of list) { spawn(type, pos, from); await wait(gap); }
}
async function cleared() { await waitFor(() => G.enemyMgr.alive() === 0); A.musicIntensity(0.25); }
function iceSpot(center, rMin = 7, rMax = 13) {
  const L = G.level;
  for (let i = 0; i < 30; i++) {
    const a = rand(0, Math.PI * 2), r = rand(rMin, rMax);
    const p = V(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r);
    if (!L.solid(L.cellX(p.x), L.cellX(p.z)) && !L.solid(L.cellX(p.x + 1.5), L.cellX(p.z)) && !L.solid(L.cellX(p.x - 1.5), L.cellX(p.z)) && !L.solid(L.cellX(p.x), L.cellX(p.z + 1.5)) && !L.solid(L.cellX(p.x), L.cellX(p.z - 1.5))) return p;
  }
  return V(center.x, 0, center.z);
}
const ventP = (ref, room, i) => { const v = ref.vents[room]; return v[i % v.length].pos; };
function giveLoadout(n) { if (n >= 1) G.player.give(0, true); if (n >= 2) { G.player.give(1, true); G.player.cur = 0; G.player.refreshVM(); } }
// ---------- bodies don't vanish. Somebody has to clean up, and it's you.
const texCache = {};
function stencilTex(t, fg = '#e8d24a', bg = '#26382b') {
  if (texCache[t]) return texCache[t];
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 96);
  for (let i = -2; i < 12; i++) { x.fillStyle = i % 2 ? '#111' : fg; x.beginPath(); x.moveTo(i * 28, 96); x.lineTo(i * 28 + 14, 96); x.lineTo(i * 28 + 30, 76); x.lineTo(i * 28 + 16, 76); x.fill(); }
  x.fillStyle = fg; x.font = 'bold 54px Impact, Arial Narrow, sans-serif'; x.textAlign = 'center'; x.fillText(t, 128, 60);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return (texCache[t] = tx);
}
function floorNear(p) {
  const L = G.level; if (!L || !L.type) return p.clone().setY(0);
  const ok = (x, z) => L.type(L.cellX(x), L.cellX(z)) === '.';
  for (let r = 0; r < 8; r += 0.5) for (let a = 0; a < 12; a++) {
    const q = V(p.x + Math.cos(a / 12 * PI2) * r, 0, p.z + Math.sin(a / 12 * PI2) * r);
    if (ok(q.x, q.z) && ok(q.x + 0.8, q.z) && ok(q.x - 0.8, q.z) && ok(q.x, q.z + 0.8) && ok(q.x, q.z - 0.8)) return q;
  }
  return p.clone().setY(0);
}
const PI2 = Math.PI * 2;
function trashCan(p, ry = 0) {
  const g = new THREE.Group(); g.position.copy(p); g.rotation.y = ry;
  const green = new THREE.MeshStandardMaterial({ color: 0x2c4632, roughness: 0.62, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b2a1f, roughness: 0.5, metalness: 0.5 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 0.95), green); b.position.y = 0.525; b.castShadow = b.receiveShadow = true; g.add(b);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 1.02), dark); rim.position.y = 1.06; g.add(rim);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.32), new THREE.MeshStandardMaterial({ map: stencilTex('WASTE'), roughness: 0.8 })); lab.position.set(0, 0.62, 0.477); g.add(lab);
  for (const sx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), dark); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.07, 0.38); g.add(w); }
  const lid = new THREE.Group(); lid.position.set(0, 1.09, -0.5); g.add(lid);
  const lm = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 1.0), dark); lm.position.set(0, 0.03, 0.5); lm.castShadow = true; lid.add(lm);
  G.world.add(g);
  const col = G.level && G.level.addCollider ? G.level.addCollider(p.x - 0.7, p.x + 0.7, p.z - 0.55, p.z + 0.55, 1.1) : null;
  return { g, lid, col, pos: p.clone() };
}
function removeNpc(a) {
  a.root.removeFromParent(); const i = G.npcs.indexOf(a); if (i >= 0) G.npcs.splice(i, 1);
  for (const k in speakers) if (speakers[k] === a) delete speakers[k];
  if (a.col) a.col.on = false;
}
// Joe, where he shouldn't be: crosses the far end of a room and is gone
function joeGlimpse(from, to, dur = 4, cap = 'someone is out there') {
  // crouched and quick: he's an intruder, not a crewmate going for a walk
  const j = joeNpc(from, Math.atan2(to.x - from.x, to.z - from.z), 'crouch'); j.lookTarget = null;
  dur = Math.min(dur, Math.max(1.1, from.distanceTo(to) / 4.2));
  if (cap) HUD.caption(cap);
  return tween(dur, (k) => { j.root.position.lerpVectors(from, to, k); }, ease.linear).then(() => removeNpc(j));
}
// tear a limb (or a head) off an astronaut and throw it
function ripLimb(g, dir, amt = 0.9, n = 0) {
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  g.updateWorldMatrix(true, false); g.matrixWorld.decompose(wp, wq, ws);
  g.removeFromParent(); g.position.copy(wp); g.quaternion.copy(wq); g.scale.copy(ws); G.world.add(g);
  G.fx.debris.push({ obj: g, v: dir.clone().multiplyScalar(4).add(V(rand(-1, 1), 3, rand(-1, 1))), w: V(rand(-6, 6), rand(-6, 6), rand(-6, 6)), life: 120, s0: ws.x, r: 0.12 });
  G.fx.gore(wp, amt, dir); G.fx.drip(wp, 40, 12); G.fx.pool(V(wp.x, 0, wp.z), 0.7, 4);
  HUD.redFlash(); A.scream(n, 0.7); G.glitchT = 0.4; G.shake = Math.max(G.shake || 0, 0.35);
  return wp;
}
// a body on the floor, lying on its back
function layDown(a, at, yaw = a.root.rotation.y) {
  a.state = 'limp'; a.lookTarget = null; a.talk = 0;
  a.root.rotation.order = 'YXZ'; a.root.rotation.set(-1.5, yaw, 0); a.root.position.set(at.x, 0.14, at.z);
  if (a.col) a.col.on = false;
}
// you drag them by the collar to the bin. Walk slow. Look down and they're there.
async function disposeBody(a, can, name, { before, after, onDrag } = {}) {
  await fadeTo(0, 0.9); HUD.show(true);
  const bp = a.root.position.clone().setY(0);
  objective(`Get ${name}'s body`, bp, name.toUpperCase());
  await use(bp.clone().setY(0.6), `Drag ${name}`, { r: 2.4 });
  if (before) await before();
  objective(`Put ${name} in the trash`, can.pos, 'TRASH');
  HUD.caption(`dragging ${name} by the collar`); A.play('hit', 0.3);
  const P = G.player; P.drag = true; let last = a.root.position.clone();
  const fw = new THREE.Vector3(), rt = new THREE.Vector3();
  const stop = track((dt) => {
    fw.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); rt.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    const head = P.pos.clone().addScaledVector(fw, 0.55).addScaledVector(rt, 0.5);
    const feet = head.clone().addScaledVector(fw, -1.75);
    a.root.position.set(feet.x, 0.14, feet.z); a.root.rotation.set(-1.5, P.yaw, 0);
    const d = last.distanceTo(a.root.position);
    if (d > 0.7) { G.fx.smear(last.clone().setY(0), a.root.position.clone().setY(0), 0.45); last.copy(a.root.position); }
    if (Math.random() < dt * 0.9 && P.vel && P.vel.lengthSq() > 0.5) A.play('step', 0.25, 0, 0, 'metal');
    onDrag && onDrag(dt);
  });
  await use(can.pos.clone().setY(0.8), `Put ${name} in the trash`, { r: 2.6 });
  stop(); P.drag = false;
  // lid up, in he goes, lid down
  A.play('door', 0.7); HUD.caption('lid creaks open');
  await tween(0.5, (k) => { can.lid.rotation.x = -k * 1.9; }, ease.out);
  const a0 = a.root.position.clone(), top = can.pos.clone().setY(1.35);
  await tween(0.9, (k) => { a.root.position.lerpVectors(a0, top, k); a.root.rotation.x = -1.5 + k * 2.6; }, ease.inOut);
  await tween(0.5, (k) => { a.root.position.y = 1.35 - k * 1.6; }, ease.in);
  a.root.visible = false; A.play('hit', 1); G.shake = 0.3; HUD.caption('body hits the bottom of the bin');
  await wait(0.5);
  await tween(0.25, (k) => { can.lid.rotation.x = -1.9 * (1 - k); }, ease.in);
  A.play('door', 1); A.play('hit', 0.8); HUD.caption('lid slams');
  objective('');
  if (after) await after();
}

function chapterIntro(n, title, sub) { return card(n == null ? '' : n === 0 ? 'PROLOGUE' : `CHAPTER ${n}`, title, sub, n == null ? 2.6 : 3.4); }
function shipLights(ref, mood) { // mood: normal | alarm | dark
  ref.alarm = mood === 'alarm' || mood === 'dark' ? 1 : 0;
  setPower(ref, mood !== 'dark');
  A.loop('alarm', mood === 'alarm');
}

// =====================================================================
// PROLOGUE – T-MINUS
// =====================================================================
async function prologue() {
  speakers = {};
  const ref = padWorld();
  [...ref.crew, ...ref.crew10].forEach((a) => { speakers[a.key.toUpperCase()] = a; a.lookTarget = V(0, 1.6, 8); });
  G.clockDate = 'MAR 14 2011'; G.clockBase = 20 * 3600 + 41 * 60;
  A.loop('wind', true); A.musicIntensity(0.1);
  await cut(async () => {
    G.vhsBoost = 0.5;
    camSet(V(0, 4, 30), V(0, 18, -40));
    HUD.fade(1);
    await fadeTo(0, 2);
    await card('LAUNCH COMPLEX 39B · FLORIDA', 'MARCH 14, 2011', 'T-MINUS 00:42:00', 3);
    HUD.news('NASA JUPITER MISSION', 'Historic journey to Jupiter begins tonight', 'ODYSSEY 9 CREW OF FOUR: BAKER, DARREN, FORREST, MATEO • CHASE SHIP ODYSSEY 10 LAUNCHES MARCH 18 WITH FLIGHT DIRECTOR NICK STEWART AND CAPCOM JOE BARTOLOZZI ABOARD • ODYSSEY 10 WILL RELAY ALL COMMS FROM FOUR DAYS BEHIND • OFFICIAL OBJECTIVE: ATMOSPHERIC OBSERVATION • ');
    camTo(V(0, 1.55, 6.2), V(0, 1.3, 0), 7, ease.out);
    await say('ANCHOR', 'Good evening. Tonight, four people are about to make history: the first crewed mission to Jupiter.', 4.5);
    await say('ANCHOR', 'Mission commander Case Owen Baker and his crew posed for one last photo before boarding the Odyssey 9.', 4.5);
    await say('DARREN', 'MOM! We going to JUPITER! Ain\'t no way! SIUUU!', 3.2);
    await say('CASE', 'Somebody tell me they packed snacks. Five months is a long time.', 3.4);
    await say('FORREST', 'I\'ve flown a thousand hours in the simulator. This is just a really big sim. Right?', 3.8);
    await say('MATEO', '...As long as it\'s far away from here.', 3);
    camTo(V(4.4, 0.85, 3.4), V(6.0, 2.15, -1.2), 2.2, ease.inOut);   // low and looking up, so the faces clear the news banner
    await say('ANCHOR', 'Behind the rope line: the Odyssey 10 chase crew. They launch four days later and fly behind Odyssey 9 the whole way, relaying every call.', 5.2);
    await say('JOE', '(Odyssey 10 CAPCOM) I\'ll be on Ten, four days behind you, Case. Every call goes through me. Don\'t make me look bad.', 4.4);
    await say('NICK', '(Odyssey 10 · Flight Director) Flight is go. See you boys out there.', 3);
    HUD.news(null);
    await fadeTo(1, 0.8);
    [...ref.crew, ...ref.crew10].forEach((a) => { a.root.visible = false; });
    camSet(V(70, 6, 75), V(0, 30, -45));
    G.vhsBoost = 0.25;
    await fadeTo(0, 1);
    await say('LAUNCH CONTROL', 'T-minus ten. Nine. Eight. Seven...', 3);
    await say('LAUNCH CONTROL', 'Main engine start. Three. Two. One.', 2.6);
    // ignition
    ref.stack.flames.visible = true; ref.blaze.intensity = 600; A.loop('rumble', true); A.play('boom', 1, 0, 0, 1.5);
    let launchT = 0;
    const up = (dt) => {
      launchT += dt;
      const s = ref.stack.root;
      const v = Math.max(0, launchT - 1.2);
      s.position.y = v * v * 2.2;
      ref.stack.flames.children.forEach((f) => { f.scale.set(1 + rand(-0.08, 0.08), 1 + rand(-0.15, 0.15), 1); });
      ref.blaze.position.y = Math.min(40, s.position.y + 2);
      G.shake = Math.min(0.7, 0.3 + launchT * 0.05);
      for (let i = 0; i < 3; i++) G.fx.smoke(V(rand(-8, 8), Math.max(1, s.position.y - 2), -45 + rand(-6, 6)), 1, 6, new THREE.Color(0xd8d2c8), 4, 5, 3, 0.55);
      G.fx.fire(V(rand(-7, 7), Math.max(0.5, s.position.y - 4), -45), 2, 3);
      G.camera.position.x += rand(-1, 1) * G.shake * 0.15; G.camera.position.y += rand(-1, 1) * G.shake * 0.15;
    };
    G.updaters.push(up);
    await say('ANCHOR', '...and liftoff of Odyssey 9. Four explorers are on their way to Jupiter. Odyssey 10 follows on Friday.', 4.4);
    camTo(V(55, 10, 60), V(0, 90, -45), 6, ease.inOut);
    await wait(5.5);
    await fadeTo(1, 1.5);
    G.updaters.splice(G.updaters.indexOf(up), 1);
    A.loop('rumble', false); A.loop('wind', false);
    G.vhsBoost = 0;
    await card('', 'AUGUST 29, 2011', '168 DAYS INTO THE MISSION', 3.2);
  });
}

// =====================================================================
// CHAPTER 1 – CRUISE
// =====================================================================
async function ch1() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level;
  L.setDoor('c', { locked: true }); L.setDoor('e', { locked: true }); L.setDoor('b', { locked: true }); L.setDoor('d', { locked: true });
  // before anything goes wrong, they're just living here: up and about in the quarters, corridor and commons,
  // right where you walk. When the story needs one of them, they jog to their post.
  const QTR = [V(16, 0, 28), V(24, 0, 36), V(22, 0, 27)];
  const HALL = [V(36, 0, 30), V(46, 0, 30), V(55, 0, 30), V(46, 0, 22), V(46, 0, 39)];
  const COM = [V(40, 0, 47), V(55, 0, 47), V(58, 0, 58), V(41, 0, 60), V(48, 0, 51), V(52, 0, 61)];
  const darren = npc('darren', V(40, 0, 30), Math.PI / 2, 'walk');
  const wrench = PROP.wrench(); darren.hold('R', wrench);
  const matteo = npc('matteo', V(52, 0, 48), Math.PI / 4, 'eat');
  const cup = PROP.pudding(); matteo.hold('L', cup);
  const forest = npc('forest', V(24, 0, 31), -Math.PI / 2, 'idle', { collide: false });
  const dLife = life(darren, V(34, 0, 71.6), { spots: [...HALL, ...COM.slice(0, 4)], acts: ['fix', 'idle', 'wave', 'fix'], postState: 'fix', postYaw: Math.PI, who: 'DARREN',
    barks: ['CASE! Good morning, bro! JUPITER DAY! SIUUU!', 'You hear that jingle last night? ...No? Okay. Okay.', 'Bro, I\'m vlogging the whole Jupiter thing. Every second.', 'I fixed the coffee machine. Don\'t ask what I fixed it with.'] });
  const mLife = life(matteo, V(80, 0, 85), { spots: [...COM, HALL[0], HALL[4]], acts: ['eat', 'idle', 'eat'], postState: 'eat', postYaw: Math.PI / 4, who: 'MATEO', dwell: [4, 9],
    barks: ['...Morning, Commander.', 'Don\'t mind me. Walking helps.', '(quietly) Can you hear it humming?', 'Last pudding cup. Don\'t tell Darren.'] });
  const fLife = life(forest, V(43.5, 0, 7.2), { spots: [...QTR, ...HALL.slice(0, 3), COM[0], COM[4]], acts: ['idle', 'idle', 'wave'], postState: 'pilot', postYaw: Math.PI, who: 'FORREST', dwell: [3, 6],
    barks: ['Morning, Commander. Four hours to Jupiter.', 'I keep checking the window like it\'s gonna be there already.', 'Coffee\'s out again. I\'m blaming Darren.', 'Autopilot\'s got her. I\'m stretching my legs.'] });
  if (typeof window !== 'undefined') window.__story.life = { d: dLife, m: mLife, f: fLife };
  // ambient clanks while Darren works on something
  let clank = 0; G.updaters.push((dt) => { if (darren.state === 'fix' && (clank -= dt) < 0) { clank = rand(1.2, 2.6); A.at('hit', darren.root.position.clone().setY(1), 0.25); } });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 3 * 3600 + 12 * 60;
  HUD.setLoc('DECK 1 · CREW QUARTERS');
  A.loop('hum', true); A.musicIntensity(0.12);
  G.player.reset(V(18, 0, 34), -Math.PI / 2);
  await cut(async () => {
    camSet(V(18, 1.7, 34), V(26, 1.6, 34));
    await fadeTo(0, 2);
    await chapterIntro(1, 'CRUISE', 'ODYSSEY 9 · 0.4 AU FROM JUPITER');
  }, { letterbox: false });
  play();
  await say('O9 COMPUTER', 'Good morning, Commander Baker. Day one hundred sixty-eight. Jupiter orbit insertion in four hours.');
  await say('CASE', 'Morning, Mom. What\'s for breakfast?');
  await say('O9 COMPUTER', 'Pudding cups. You have eaten the rest.');
  await say('JOE', '(radio, from Odyssey 10) Odyssey Nine, this is Ten. Morning, Case! Relay lag is forty seconds, so... just laugh at my jokes in advance.');
  await say('CASE', 'Morning, Joe. How\'s the view from four days back?');
  await say('JOE', '(radio, from Odyssey 10) Same stars. Worse coffee.', 2.4);
  // your camcorder drifted off the bunk overnight. Day one is still on the tape.
  await findTape(ref, 1, V(22.5, 1.25, 36.8), 'Your camcorder floated off the bunk');
  await say('CASE', 'Day one. Look at us. ...Okay. Rifle check, then breakfast.', 3);
  // armory
  objective('Grab your rifle from the armory locker', V(71, 0, 38.2), 'ARMORY');
  await use(V(71, 0, 38.4), 'Open armory locker', { r: 2.4 });
  tween(0.6, (k) => { ref.locker.door.rotation.y = -1.9 * k; });
  G.player.give(0); A.play('magin', 0.8);
  await say('CASE', 'An M-11 rifle. On an "observation" mission. Totally normal. Love that for us.');
  // holo range
  let hits = 0;
  const targets = ref.targetSpots.map((p) => { const t = new HoloTarget(p); t.onKill = () => { hits++; objective(`Calibrate the rifle: shoot the holo-targets (${hits}/3)`, null); }; G.enemies.push(t); return t; });
  objective('Calibrate the rifle: shoot the holo-targets (0/3)');
  await say('O9 COMPUTER', 'Weapon calibration requested. Holo-targets active.', 3);
  await waitFor(() => hits >= 3);
  await say('O9 COMPUTER', 'Calibration complete. Interesting choice of target shape. That was not me.', 3.5);
  await say('CASE', '...Why were they shaped like keys?', 2.6);
  // Darren left his vlog cam floating in the commons again
  await say('DARREN', '(radio) Case! Yo, CASE. Did you watch episode forty-three yet? It\'s on my cam in the commons. Watch it, then come down to Engineering!', 4.6, { radio: true });
  await findTape(ref, 2, V(48.5, 1.35, 49.5), 'Darren\'s vlog cam is floating in the commons');
  // Darren
  L.setDoor('e', { locked: false });
  objective('Check on Darren in Engineering', V(34, 0, 71.6), 'DARREN');
  dLife.toPost();   // he's off wandering: he jogs back down to Engineering
  waitFor(() => G.player.pos.z > 66).then(() => HUD.setLoc('DECK 2 · ENGINEERING'), () => {});
  await use(V(34, 0, 72.2), 'Talk to Darren', { r: 3 });
  await dLife.toPost(); dLife.stop();
  darren.state = 'talk'; darren.lookTarget = G.camera.position;
  darren.root.rotation.y = 0;
  await say('DARREN', 'Yo hold on, hold on, I\'m recording. Say hi to the vlog, Case. When I blow up this footage gonna be worth MILLIONS.', 4);
  const cam = PROP.camcorder(); darren.hold('R', cam); darren.state = 'film';
  await say('CASE', '...Hi, vlog.', 1.8);
  darren.hold('R', wrench); darren.state = 'talk';
  await say('DARREN', 'CASE! Bro. Bro. Listen. The reactor\'s been making a noise.');
  await say('CASE', 'What kind of noise?');
  await say('DARREN', 'Like... jingling. Like somebody shaking keys inside the walls. Every night. Three A.M. JINGLE. JINGLE.');
  await say('CASE', 'It\'s probably a loose bolt, Darren.');
  await say('DARREN', 'A loose bolt don\'t jingle in RHYTHM, bro! It\'s got a BEAT!');
  A.play('jingle', 0.35, -0.6, 0, 8);
  await wait(1.6);
  await say('DARREN', '...You heard that. Don\'t lie to me. You heard that.');
  darren.state = 'fix';
  // Mateo
  L.setDoor('b', { locked: false }); L.setDoor('d', { locked: false });
  objective('Check on Mateo in the Cargo Bay', V(80, 0, 85), 'MATEO');
  mLife.toPost();   // he heads back to his case
  // somebody in a black suit, gone around the corner before you're sure
  waitFor(() => G.player.pos.z < 66 && G.player.pos.z > 46 && G.player.pos.x > 40).then(() => {
    L.setDoor('b', { force: true });
    joeGlimpse(V(57, 0, 53.5), V(67, 0, 53.5), 2.2, 'footsteps toward the cargo corridor').then(() => L.setDoor('b', { force: null }), () => {});
    A.play('heartbeat', 0.5);
  }, () => {});
  await waitFor(() => G.player.pos.x > 68 && G.player.pos.z > 68);
  HUD.setLoc('DECK 2 · CARGO BAY');
  await use(V(80, 0, 85), 'Talk to Mateo', { r: 3 });
  await mLife.toPost(); mLife.stop();
  matteo.state = 'talk'; matteo.lookTarget = G.camera.position; cup.visible = false;
  await say('MATEO', 'Don\'t get too close to the case, Commander.');
  await say('CASE', 'Mateo... is that a key? You brought a key to Jupiter?');
  await say('MATEO', 'I didn\'t bring it. It followed me. They always follow me.');
  await say('MATEO', 'For years I ran. Every city. Every country. Keys under the door. Keys in my pockets. Keys in my dreams.');
  await say('MATEO', 'Then NASA said they\'d take me further than anyone has ever gone. I thought... finally. Finally they can\'t follow.');
  ref.containment.key.glow = 0.7; A.play('jingle', 0.4, 0.3, 0, 5);
  await say('MATEO', 'But it\'s humming now. Like it\'s happy. Like it\'s close to home.');
  await say('MATEO', 'I recorded something. Three weeks ago. Watch it... and then tell me I\'m crazy.', 3.6);
  matteo.state = 'idle';
  await findTape(ref, 8, V(81.2, 1.3, 83.4), 'Watch Mateo\'s tape');
  matteo.lookTarget = G.camera.position;
  await say('CASE', '...You\'re not crazy, Mateo.', 2.2);
  await say('MATEO', 'I know. That\'s the worst part.', 2.4);
  matteo.state = 'idle';
  // cockpit
  L.setDoor('c', { locked: false });
  HUD.setLoc('DECK 1 · COCKPIT');
  objective('Report to the cockpit', V(46, 0, 11), 'COCKPIT');
  fLife.toPost();   // Forrest hurries back to his seat ahead of you
  await reach(V(46, 0, 11), 4.5);
  fLife.stop(); forest.root.position.set(43.5, 0, 7.2); forest.root.rotation.y = Math.PI; forest.state = 'pilot';
  objective('');
  forest.lookTarget = G.camera.position;
  await cut(async () => {
    camSet(V(50.5, 1.7, 11.5), V(43.5, 1.3, 7.2));
    camTo(V(48.5, 1.65, 10.5), V(44, 1.35, 6.5), 6);
    await say('FORREST', 'Hey, Commander. Uh, quick question. Why did Flight just upload a course correction... to Europa?');
    await say('NICK', 'Odyssey Nine, this is Odyssey Ten. Flight\'s riding along with us now, four days behind you. Commander Baker, authenticate Order Nine.');
    await say('CASE', '...Order Nine authenticated. Nick, what is this?');
    await say('NICK', 'Your true objective is Europa. Two years ago we picked up a signal under the ice. It\'s been getting louder.');
    await say('CASE', 'What kind of signal?');
    await say('NICK', '...It sounds like keys, Case.', 3);
    await say('NICK', 'But we didn\'t upload that correction tonight. Not from Flight. That command came from... the CAPCOM console.', 4.6);
    await say('JOE', '(radio) ...Must be a glitch on our end, Flight. I\'ll look into it.', 3.2);
    await say('NICK', '...Joe, you\'re in the comms module. I can see the door from here. Why is your signal coming in so strong?', 4);
    await say('JOE', '(radio) Solar weather, Nick. I\'ll look into it.', 2.4);
    ref.flicker = 2.2; A.play('glitch', 0.7); A.play('jingle', 1, -0.4, 0.2, 14); A.play('jingle', 1, 0.4, 0.6, 14);
    await wait(1); A.play('boom', 0.5, 0, 0, 0.4); G.shake = 0.5;
    await say('O9 COMPUTER', 'Warning. Unidentified motion detected in the ventilation system.', 3.4);
    await say('FORREST', 'That... that is NOT a fucking loose bolt.', 2.4);
    await fadeTo(1, 1.2);
  });
  targets.forEach((t) => t.remove());
}

// =====================================================================
// THE SERVICE DUCT: you and Darren, hiding. Then the hatch next to him bursts open.
// =====================================================================
async function ductScene(ref) {
  const AUTO = { auto: true };
  const O = V(200, 0, 200), set = new THREE.Group(); set.position.copy(O); G.world.add(set);
  const D = (x, y, z) => V(O.x + x, O.y + y, O.z + z);
  const H = 1.35;
  const metal = new THREE.MeshStandardMaterial({ color: 0x4d535b, metalness: 0.75, roughness: 0.5 });
  const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; set.add(o); return o; };
  // the duct: 1.1 wide, runs from z +0.8 back to -4.2. The right wall has a grate where you lie, a hatch where Darren hides.
  bx(1.1, 0.04, 5.0, metal, 0, -0.02, -1.7); bx(1.1, 0.04, 5.0, metal, 0, H + 0.02, -1.7);
  bx(0.04, H, 5.0, metal, -0.57, H / 2, -1.7); bx(1.1, H, 0.04, metal, 0, H / 2, -4.22); bx(1.1, H, 0.04, metal, 0, H / 2, 0.82);
  const rw = (z0, z1, y0 = 0, y1 = H) => bx(0.04, y1 - y0, z1 - z0, metal, 0.57, (y0 + y1) / 2, (z0 + z1) / 2);
  rw(-1.2, 0.8); rw(-2.8, -2.0); rw(-4.2, -3.6);
  rw(-2.0, -1.2, 0.85, H); rw(-2.0, -1.2, 0, 0.08); rw(-3.6, -2.8, 0.95, H); rw(-3.6, -2.8, 0, 0.06);
  for (let z = 0.6; z > -4.2; z -= 0.6) bx(1.1, 0.03, 0.04, new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.6 }), 0, H - 0.01, z);   // ribs
  const slatM = new THREE.MeshStandardMaterial({ color: 0x15181c, metalness: 0.6, roughness: 0.5 });
  for (let i = 0; i < 7; i++) bx(0.03, 0.04, 0.8, slatM, 0.57, 0.13 + i * 0.105, -1.6);
  const hatch = bx(0.05, 0.89, 0.8, new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.7, roughness: 0.4 }), 0.57, 0.505, -3.2);
  const wrench = PROP.wrench(); wrench.position.set(0.45, 0.6, -3.2); wrench.rotation.set(0, 0, 1.4); set.add(wrench);   // what's holding it shut
  // outside: Engineering, as much of it as you can see through the slats
  bx(6, 0.04, 10, new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.8, metalness: 0.3 }), 3.62, -0.02, -1.6);
  bx(6, 3.6, 10, new THREE.MeshStandardMaterial({ color: 0x3b4047, roughness: 0.7, metalness: 0.4, side: THREE.BackSide }), 3.62, 1.8, -1.6);
  bx(1.3, 1.9, 1.3, metal, 4.6, 0.95, -4.4); bx(0.25, 3.6, 0.25, metal, 2.6, 1.8, 1.6); bx(2.2, 0.9, 0.8, metal, 5.2, 0.45, 0.8);
  const red = new THREE.PointLight(0xff2a1a, 16, 12, 1.4); red.position.set(3.4, 2.7, -1.4); set.add(red);
  const fill = new THREE.PointLight(0x8a9bb0, 0.5, 4, 1.6); fill.position.set(0, 1.0, -1.6); set.add(fill);
  const blast = new THREE.PointLight(0xfff0d0, 0, 14, 1.4); blast.position.set(2.4, 1.2, -3.0); set.add(blast);
  const alarmT = track(() => { red.intensity = 10 + Math.max(0, Math.sin(G.time * 3)) * 10; });
  const darren = npc('darren', D(0, 0, -3.15), 0, 'huddle', { collide: false });
  const lampD = new THREE.SpotLight(0xfff0d8, 5, 6, 0.6, 0.6, 1.5); G.world.add(lampD); G.world.add(lampD.target);
  const lampT = track(() => { darren.head.getWorldPosition(lampD.position); lampD.target.position.copy(G.camera.position); lampD.intensity = darren.root.visible ? 4 + Math.random() : 0; });
  const passing = [];
  await cut(async () => {
    HUD.fade(1); G.player.setFlashlight(false);
    const rig = handheld(D(0, 0.78, 0.6), D(0, 0.7, -3.1), 1.2);
    darren.lookTarget = G.camera.position;
    A.play('door', 0.5); HUD.caption('the hatch scrapes shut behind you');
    await fadeTo(0, 0.8);
    say('DARREN', '(whispering) Case! Here! Come here, come HERE—', 2.6, AUTO);
    // you crawl to him
    { let prog = 0, t = 0; const lbl = 'Crawl to Darren', key = G.touch ? 'HOLD' : 'W';
      await new Promise((res) => { const st = track((dt) => {
        t += dt; if (actHeld() || t > 9) { prog = Math.min(1, prog + dt / 2.4); if (Math.random() < dt * 3.5) A.play('step', 0.25, 0, 0, 'metal'); }
        rig.p.set(O.x + Math.sin(prog * 30) * 0.03, 0.78 + Math.abs(Math.sin(prog * 20)) * 0.05, O.z + 0.6 - prog * 2.2);
        HUD.prompt(lbl, key, prog);
        if (prog >= 1 || G.skipping) { st(); HUD.prompt(null); res(); }
      }); }); }
    await say('DARREN', '(whispering) They came out of EVERY vent, bro. Every one. I wedged this hatch shut with my wrench.', 4.2, AUTO);
    await say('CASE', '(whispering) Darren. Breathe. I\'m here. I got you.', 2.6, AUTO);
    await say('DARREN', '(whispering) Case, it ain\'t just the keys. Somebody\'s ON the ship. I SAW him. Black suit. Cargo bay. He LOOKED at me, bro.', 5.2, AUTO);
    await say('CASE', '(whispering) Who?', 1.6, AUTO);
    await say('DARREN', '(whispering) I don\'t KNOW. He had a SHOTGUN, Case. Who brings a shotgun to SPACE?!', 3.8, AUTO);
    // they go right past the grate
    A.play('jingle', 1, 0.7, 0, 22); A.play('keys', 1.1, 0.7, 0.5, 0.9); HUD.caption('keys, right outside the grate');
    for (let i = 0; i < 6; i++) { const k = keyProp(0.32); k.group.position.copy(D(1.3 + rand(0, 1.2), rand(0.3, 1.0), -7 - i * 1.3)); passing.push({ k, sp: rand(2.2, 3.4) }); }
    const pass = track((dt) => passing.forEach((o) => { o.k.group.position.z += dt * o.sp; o.k.group.lookAt(o.k.group.position.x, o.k.group.position.y, o.k.group.position.z + 1); o.k.update(dt, 0.6); o.k.glow = 0.8; }));
    rig.l.copy(D(0.7, 0.55, -1.6));
    say('DARREN', '(barely audible) shh. shh shh shh.', 2.2, AUTO);
    await qteHold('Stay quiet', 5, (slip) => { if (slip) { A.play('hurt', 0.25); HUD.caption('Case gasps'); G.fear = 1; passing.forEach((o) => { o.sp *= 0.4; }); A.play('keys', 0.9, 0.7, 0, 1.2); } else passing.forEach((o) => { o.sp = 2.8; }); });
    await wait(1.2); pass(); passing.forEach((o) => o.k.group.removeFromParent());
    rig.l.copy(D(0, 0.75, -3.1));
    await say('DARREN', '(whispering) ...I think they\'re g—', 1.1, AUTO);
    // the hatch next to him bursts open
    A.play('boom', 1.3, 0.4, 0, 0.5); A.play('hit', 1.5); G.shake = 1.1; G.glitchT = 0.5;
    HUD.caption('the hatch next to Darren BURSTS open');
    { const h0 = hatch.position.clone(); tween(0.45, (k) => { hatch.position.set(h0.x - k * 0.9, h0.y + Math.sin(k * 3) * 0.3, h0.z + k * 1.4); hatch.rotation.set(k * 2, k * 3, k); }, ease.out); }
    wrench.visible = false;
    const blk = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.85 });
    const arm = bx(0.75, 0.13, 0.13, blk, 1.4, 0.75, -3.2); const glove = bx(0.16, 0.16, 0.16, blk, 1.0, 0.75, -3.2);
    await tween(0.13, (k) => { arm.position.x = 1.4 - k * 0.7; glove.position.x = 1.0 - k * 0.7; });
    HUD.caption('a black glove takes him by the collar');
    darren.state = 'dragged'; darren.lookTarget = null; A.scream(0, 1);
    say('DARREN', 'CASE— CAAASE!', 1.4, AUTO);
    const d0 = darren.root.position.clone();
    await tween(0.3, (k) => { darren.root.position.set(d0.x + k * k * 2.8, d0.y + Math.sin(k * 3) * 0.25, d0.z + k * 0.4); darren.root.rotation.z = -k * 1.2; arm.position.x = 0.7 + k * k * 2.8; glove.position.x = 0.3 + k * k * 2.8; }, ease.in);
    darren.root.visible = false; arm.visible = false; glove.visible = false;
    G.fx.burst(D(0.6, 0.6, -3.2), new THREE.Color(0xffd0a0), 18, 5, 0.04, 0.3, 0);
    rig.l.copy(D(1.2, 0.6, -3.2)); rig.amt = 2.2;
    await wait(0.5);
    await say('DARREN', '(outside) GET OFF ME! GET THE FUCK OFF— wait. Wait. I KNOW you—', 3, AUTO);
    // two shots, too loud for the mic
    for (let i = 0; i < 2; i++) {
      A.play('shotgun', 2.6, 0.5); A.play('boom', 1, 0.5, 0, 0.6); A.play('glitch', 1); G.glitchT = 0.8; G.shake = 0.9;
      blast.intensity = 60; tween(0.12, (k) => { blast.intensity = 60 * (1 - k); });
      HUD.caption(i ? 'SECOND BLAST · the mic clips' : 'SHOTGUN BLAST · deafening · distorted');
      G.fx.gore(D(2.3, 0.7, -3.1), 1.1, V(1, 0.2, 0)); if (i) G.fx.pool(D(2.2, 0, -3.0), 1.4, 5);
      await wait(i ? 1.4 : 0.85);
    }
    A.play('ring', 0.7);
    await wait(1.2);
    // flat on your belly at the grate. Footsteps.
    rig.p.copy(D(0.06, 0.42, -1.6)); rig.l.copy(D(1.4, 0.38, -1.6)); rig.amt = 0.6;
    HUD.caption('Case presses himself flat against the duct floor');
    await wait(0.6);
    const joe = joeNpc(D(1.05, 0, -6.2), 0, 'walk'); joe.lookTarget = null;
    for (let i = 0; i < 5; i++) A.play('step', 0.5 + i * 0.12, 0.5, i * 0.42, 'metal');
    HUD.caption('heavy footsteps, coming this way');
    await tween(2.1, (k) => { joe.root.position.z = O.z - 6.2 + k * 4.55; }, ease.linear);
    joe.state = 'idle';
    A.play('hit', 1.7); A.play('boom', 0.5, 0, 0, 0.2); G.shake = 0.8; G.fx.dust(D(1.05, 0.05, -1.65), 6, 0.8);
    HUD.caption('a boot STOMPS down right in front of the grate');
    await wait(1.3);
    HUD.caption('the boots turn toward the grate');
    A.play('step', 0.5, 0.5, 0, 'metal');
    await tween(1.1, (k) => { joe.root.rotation.y = -k * Math.PI / 2; });
    A.play('pump', 1.1, 0.4); HUD.caption('shotgun pumps · a shell hits the deck');
    { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8), new THREE.MeshStandardMaterial({ color: 0xa3201a, roughness: 0.5 })); sh.position.copy(D(0.95, 0.9, -1.5)); G.world.add(sh);
      tween(0.5, (k) => { sh.position.y = 0.9 - k * k * 0.88; sh.rotation.z = k * 6; }, ease.linear).then(() => A.play('click', 0.6), () => {}); }
    await qteHold('Don\'t breathe', 5, (slip) => { if (slip) { A.play('hurt', 0.22); HUD.caption('a breath slips out'); A.play('step', 0.6, 0.5, 0, 'metal'); joe.root.position.x = O.x + 0.92; } else joe.root.position.x = O.x + 1.05; });
    await wait(0.8);
    HUD.caption('he turns away');
    await tween(0.9, (k) => { joe.root.rotation.y = -Math.PI / 2 * (1 - k); });
    joe.state = 'walk';
    for (let i = 0; i < 4; i++) A.play('step', 0.7 - i * 0.15, 0.5, i * 0.45, 'metal');
    await tween(2.2, (k) => { joe.root.position.z = O.z - 1.65 + k * 5; }, ease.linear);
    removeNpc(joe);
    await wait(1.4);
    await say('CASE', '(barely a whisper) ...Darren.', 2.2, AUTO);
    rig.p.copy(D(0.15, 0.6, -1.6)); rig.l.copy(D(0.6, 0.45, -1.6)); rig.amt = 1;
    await qteMash('Kick out the grate', 5, 7, () => { G.shake = 0.35; A.play('hit', 0.7); HUD.caption('the grate dents'); });
    A.play('hit', 1.3); A.play('door', 0.6); HUD.caption('the grate clangs onto the deck');
    await fadeTo(1, 0.4);
    rig.stop();
  }, { letterbox: false });
  alarmT(); lampT(); lampD.removeFromParent(); lampD.target.removeFromParent(); set.removeFromParent();
  passing.forEach((o) => o.k.group.removeFromParent());
  // he's on the deck in Engineering, where the boots left him
  darren.root.visible = true; darren.root.rotation.z = 0;
  layDown(darren, V(50, 0, 72.4), 0.4);
  G.fx.pool(V(50, 0, 72.4), 1.7, 6); G.fx.pool(V(49.4, 0, 73.6), 0.8, 4);
  return darren;
}

// =====================================================================
// CHAPTER 2 – BREACH
// =====================================================================
async function ch2() {
  // the good part is over. Case lies down for ten minutes before orbit insertion and the ship gets into his head.
  HUD.fade(1);
  await cut(async () => { await card('03:47 · COMMANDER\'S BUNK', 'TEN MINUTES', 'Orbit insertion in ninety minutes. Case closes his eyes.', 3.4); }, { letterbox: false });
  await nightmare();
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'alarm');
  const L = ref.level;
  L.setDoor('e', { locked: true }); L.setDoor('b', { locked: true });
  const forest = npc('forest', V(43.5, 0, 7.2), Math.PI, 'pilot', { collide: false });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 4 * 3600 + 2 * 60;
  HUD.setLoc('DECK 1 · COCKPIT');
  A.loop('hum', true);
  giveLoadout(1);
  G.player.reset(V(46, 0, 12.5), 0);
  await cut(async () => {
    camSet(V(46, 1.7, 13), V(38, 3, 10));
    await fadeTo(0, 1.2);
    await chapterIntro(2, 'BREACH', '04:02 · RED ALERT');
    camTo(V(44, 1.6, 12), V(38, 3.2, 10), 2);
    await wait(1);
    A.play('boom', 0.6, -0.4, 0, 0.3); G.shake = 0.4;
    const v = ref.vents.cockpit[0].mesh; tween(0.5, (k) => { v.position.y = 3.56 - k * 3.4; v.rotation.x = k * 1.2; }, ease.in);
    spawn('key', ventP(ref, 'cockpit', 0), 'vent');
    await wait(1.2);
    forest.state = 'panic';
    await say('FORREST', 'IS THAT A KEY?! DOES IT HAVE A FACE?!', 2.4);
    await say('CASE', 'It has LIPS, Forrest.', 1.8);
  });
  play(); haunt(); joeStalker({ every: [40, 70], first: [25, 40] });
  objective('Defend the cockpit');
  await wave([['key', ventP(ref, 'cockpit', 1), 'vent'], ['key', ventP(ref, 'cockpit', 2), 'vent']], 0.8);
  await wait(2);
  await wave([['key', ventP(ref, 'cockpit', 0), 'vent'], ['key', ventP(ref, 'cockpit', 1), 'vent']], 0.8);
  await cleared();
  forest.state = 'pilot';
  await say('DARREN', 'Case! CASE! They\'re coming out the vents in Engineering! There\'s like FIFTY of them!', 4, { radio: true });
  await say('DARREN', 'BRO THEY HAVE LIPS! WHY DO THEY HAVE LIPS?!', 3, { radio: true });
  await say('DARREN', 'I\'m going in the duct. I\'m gonna hide. Don\'t radio me, they can HEAR it, they can—', 3.4, { radio: true });
  A.play('jingle', 0.8, 0, 0, 20); A.play('glitch', 0.6);
  A.play('radio', 0.8); HUD.caption('the channel goes dead');
  await wait(1.4);
  await say('FORREST', 'Darren? ...Darren, come in!');
  await say('CASE', 'Forrest, lock the cockpit behind me. Don\'t open it for anyone but me.');
  await say('FORREST', 'Copy. Case... be careful.');
  objective('Get to Engineering, find Darren', V(46, 0, 64), 'ENGINEERING');
  await waitFor(() => G.player.pos.z > 22);
  L.setDoor('c', { locked: true });
  say('FORREST', 'Cockpit sealed.', 2, { radio: true });
  await waitFor(() => G.player.pos.z > 27);
  HUD.setLoc('DECK 1 · MAIN CORRIDOR');
  await wave([['key', ventP(ref, 'corridor', 1), 'vent'], ['key', ventP(ref, 'corridor', 2), 'vent'], ['key', ventP(ref, 'corridor', 3), 'vent']], 0.6);
  await cleared();
  await waitFor(() => G.player.pos.z > 44);
  HUD.setLoc('DECK 1 · COMMONS');
  objective('Clear the commons');
  // Mateo comes running up from the cargo bay with a rifle: he's not leaving you to do this alone
  const mHelp = npc('matteo', V(60, 0, 54), -Math.PI / 2, 'run', { collide: false });
  tween(1.4, (k) => { mHelp.root.position.x = 60 - k * 3.5; }).then(() => { mHelp.state = 'idle'; });
  const mhA = ally(mHelp, { range: 24, dmg: 5, rest: 'idle' });
  say('MATEO', 'Commander! I heard them in the walls! I\'m with you!', 2.6);
  await wave([0, 1, 2, 3, 4].map((i) => ['key', ventP(ref, 'commons', i), 'vent']), 0.5);
  await wait(4);
  await wave([['key', ventP(ref, 'commons', 0), 'vent'], ['key', ventP(ref, 'commons', 3), 'vent'], ['key', ventP(ref, 'commons', 4), 'vent']], 0.6);
  await cleared();
  mhA();
  say('MATEO', 'The case. The KEY. I have to watch it. I\'ll hold the cargo bay!', 3);
  mHelp.state = 'run'; mHelp.root.rotation.y = Math.PI / 2;
  tween(2.2, (k) => { mHelp.root.position.x = 56.5 + k * 9; }).then(() => removeNpc(mHelp), () => {});
  // Darren's alive. He's hiding in the service duct between the commons and Engineering, and he wants you in there with him.
  spawnPickup('ammo', V(50, 0, 60)); spawnPickup('health', V(42, 0, 60));
  await say('DARREN', '(radio, whispering) Case... Case, I\'m alive. I\'m in the service duct. South wall of the commons, there\'s a hatch.', 4.4, { radio: true });
  await say('DARREN', '(radio, whispering) Engineering\'s FULL of them, bro. Don\'t go through the door. Come in here with me. Please.', 4.2, { radio: true });
  const hatchP = V(40, 0, 63.2);
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.7, roughness: 0.45 }));
  hatch.position.set(40, 0.42, 63.93); G.world.add(hatch);
  for (let i = 0; i < 5; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.035, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181c })); sl.position.set(40, 0.2 + i * 0.11, 63.89); G.world.add(sl); }
  objective('Get into the service duct with Darren', hatchP, 'DUCT');
  await use(hatchP, 'Climb into the duct', { r: 2.2 });
  objective('');
  const darren = await ductScene(ref);
  // the grate's out. Engineering. He's on the floor where they dragged him.
  shipLights(ref, 'alarm');
  G.player.reset(V(46.8, 0, 69.4), Math.atan2(50 - 46.8, 72.4 - 69.4) + Math.PI);
  play(); HUD.setLoc('DECK 2 · ENGINEERING');
  horror(true, () => hv2.copy(darren.root.position).add(V(0, 0.3, 0)), { fear: 0.6, speed: 2 });
  await fadeTo(0, 1.2);
  await say('CASE', '...Darren.', 2.2);
  await say('CASE', 'WHO\'S THERE?! WHO IS ON MY SHIP?!', 2.4);
  await say('CASE', '(quiet) I saw his boots. A black suit. Just like Darren said. I fucking SAW them.', 3.6);
  await lastWords({ name: 'DARREN WATKINS JR.', role: 'FLIGHT ENGINEER · ODYSSEY 9 · "SPEED"', quote: 'Somebody\'s on the ship, Case. In a black suit. He LOOKED at me.', meta: 'AUG 29 2011 · 04:11 · SERVICE DUCT, ENGINEERING · TWO SHOTGUN WOUNDS' });
  A.deathSongEnd(5);
  horror(false);
  // ---- nobody is coming for him. There is nowhere to put him. Except there is.
  const can = trashCan(floorNear(V(38.5, 0, 50)), Math.PI / 2);
  layDown(darren, darren.root.position, darren.root.rotation.y);
  shipLights(ref, 'alarm');
  await say('CASE', 'I can\'t leave you in here, bro. Not with them. I ain\'t letting the keys have you.', 3.4);
  let glimpsed = 0;
  await disposeBody(darren, can, 'Darren', {
    before: async () => {
      // he walks back into the wall. Literally: a panel slides open, and shut behind him.
      ref.level.setDoor('h', { force: true });
      joeGlimpse(V(36, 0, 86), V(17.5, 0, 82), 5, 'footsteps at the back of engineering').then(() => ref.level.setDoor('h', { force: false }), () => {});
      wait(5.2).then(() => HUD.caption('a section of the west wall slides shut', -1), () => {});
      await say('CASE', 'Come on, Speed. Come on. I got you. I got you.', 2.6);
    },
    onDrag: () => {
      if (!glimpsed && G.player.pos.z < 60) { glimpsed = 1; joeGlimpse(V(59, 0, 46.5), V(46.5, 0, 40.5), 5, 'someone crosses the far end of the commons'); say('CASE', '...Joe? JOE?!', 1.8); }
    },
    after: async () => {
      await wait(0.8); A.play('keys', 0.5, 0, 0, 0.8); HUD.caption('something shifts inside the bin');
      await say('CASE', 'I\'m sorry. I\'m so fucking sorry, Darren.', 2.8);
      await say('CASE', 'And I KNOW I saw somebody. I fucking KNOW it.', 2.6);
    },
  });
  await cut(async () => {
    camSet(V(47.5, 1.2, 74), V(50, 0.2, 72.5));   // where he was: just the blood now
    camTo(V(47.5, 1.2, 74), V(55, 1.2, 76), 3);
    await fadeTo(0, 1.2);
    await wait(0.6);
    await say('O9 COMPUTER', 'Reactor fault. Emergency SCRAM initiated. Main power offline.', 3.6);
    setPower(ref, false); A.play('boom', 0.6, 0, 0, 0.6); A.loop('hum', false); ref.alarm = 1;
    await wait(1.5);
    await fadeTo(1, 1);
  });
}

// =====================================================================
// CHAPTER 3 – BLACKOUT
// =====================================================================
async function ch3() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'dark');
  const L = ref.level;
  L.setDoor('e', { locked: true }); L.setDoor('d', { locked: true });
  const helmet = M.makeHelmetProp(); helmet.position.set(50.2, 0, 71.2); helmet.rotation.set(0.3, 0.7, 0.4); G.world.add(helmet);
  G.clockDate = 'AUG 29 2011'; G.clockBase = 4 * 3600 + 19 * 60;
  HUD.setLoc('DECK 2 · ENGINEERING');
  giveLoadout(1);
  G.player.reset(V(46, 0, 71), Math.PI);
  G.player.setFlashlight(true);
  await camScene('CMDR. BAKER · PERSONAL CAM', 'DAY 168 · 04:17', 'LOG 10 — "the trash can"', async () => {
    const c = npc('case', V(40, 0, 70.5), Math.PI / 2, 'film', { collide: false });
    const torch = new THREE.SpotLight(0xfff2d8, 30, 9, 0.6, 0.5, 1.4); G.world.add(torch); G.world.add(torch.target);
    const stop = selfie(c, { dist: 0.5, side: -0.08, up: 0.02 });
    const tl = track(() => { torch.position.copy(G.camera.position); c.head.getWorldPosition(torch.target.position); torch.intensity = Math.random() < 0.04 ? 4 : 30; });
    await fadeTo(0, 0.4);
    await say('CASE', '(whispering) Day one sixty-eight. Four seventeen A.M. Power\'s out. Life support\'s on reserve.', 4.2);
    await say('CASE', 'Darren\'s dead. I put him in a trash can. I put my best friend in a fucking trash can.', 4.4);
    A.play('jingle', 0.4, 0.7, 0, 6); HUD.caption('jingling, in the dark behind him', 1);
    await say('CASE', '...If somebody finds this. It\'s not a loose bolt. It was never a loose bolt.', 4);
    stop(); tl(); torch.removeFromParent(); torch.target.removeFromParent(); removeNpc(c);
  });
  await cut(async () => {
    camSet(V(46, 1.7, 71), V(46, 1.5, 80));
    await fadeTo(0, 1.5);
    await chapterIntro(3, 'BLACKOUT', '04:19 · MAIN POWER OFFLINE');
  }, { letterbox: false });
  play(); haunt({ flicker: true, every: [18, 32] }); joeStalker({ every: [35, 55] });
  A.musicIntensity(0.2);
  await say('O9 COMPUTER', 'Main power offline. Life support on reserve. Twenty minutes.');
  await say('CASE', 'Okay, Darren. I\'m gonna fix your reactor. You\'d want that.');
  objective('Grab the Breacher shotgun from the emergency locker', V(30, 0, 69.6), 'LOCKER');
  await use(V(30, 0, 69.8), 'Open emergency locker', { r: 2.4 });
  tween(0.6, (k) => { ref.engLocker.door.rotation.y = -1.9 * k; });
  G.player.give(1); A.play('pump', 0.8);
  await say('CASE', 'Breacher. Twelve gauge. Let\'s see how they like THAT.', 3);
  let thrown = 0;
  const spots = [V(25.3, 0, 78), V(58.7, 0, 72), V(52, 0, 86.7)];
  const waves = [
    () => wave([0, 1, 2, 3].map((i) => ['key', ventP(ref, 'engineering', i), 'vent']), 0.6),
    () => wave([1, 2, 3, 4, 5].map((i) => ['key', ventP(ref, 'engineering', i), 'vent']), 0.6),
    () => wave([['deadbolt', ventP(ref, 'engineering', 0), 'vent'], ['key', ventP(ref, 'engineering', 2), 'vent'], ['key', ventP(ref, 'engineering', 4), 'vent'], ['key', ventP(ref, 'engineering', 5), 'vent']], 0.9),
  ];
  const upd = () => objective(`Restore power: throw the breakers (${thrown}/3)`, spots.find((s, i) => !ref.breakers[i].done) || null, 'BREAKER');
  upd();
  ref.breakers.forEach((b, i) => {
    const it = { pos: spots[i], label: 'Throw breaker', r: 2.4, hold: 1.8, enabled: true, use: () => {
      b.done = true; thrown++; A.play('boom', 0.4, 0, 0, 0.3); A.play('click', 0.8);
      tween(0.3, (k) => { b.lever.rotation.x = 0.9 - 1.8 * k; });
      b.lampM.emissive.setHex(0x30ff60);
      upd();
      if (thrown === 3) say('O9 COMPUTER', 'All breakers engaged. Restarting reactor... Warning: large contact.', 3.5);
      else say('O9 COMPUTER', `Breaker ${thrown} of 3 engaged.`, 2);
      waves[thrown - 1]();
    } };
    G.interactables.push(it);
  });
  spawnPickup('ammo', V(28, 0, 84)); spawnPickup('health', V(56, 0, 76));
  await waitFor(() => thrown >= 3);
  await wait(2);
  await cleared();
  // the reactor is still cold, and a magnetic lock nobody knew about just let go
  A.at('door', V(22, 1.5, 82), 1); A.play('click', 0.8); HUD.caption('a heavy clunk inside the west wall', -1);
  L.setDoor('h', { locked: false });
  await say('O9 COMPUTER', 'Notice: power loss has released an unregistered magnetic lock. Engineering, west bulkhead.', 4);
  await say('CASE', '...Unregistered?', 1.8);
  await joeRoom(ref);
  objective('Get back to the reactor', V(46, 0, 78), 'REACTOR');
  await waitFor(() => G.player.pos.x > 30);
  objective(''); L.setDoor('h', { locked: true });
  setPower(ref, true); ref.alarm = 0; A.loop('hum', true); G.player.setFlashlight(false);
  A.play('pickup', 0.8);
  await say('O9 COMPUTER', 'Main power restored.');
  await wait(0.6);
  ref.alarm = 1; A.loop('alarm', true);
  await say('JOE', '(radio, "from Odyssey 10") Odyssey Nine, Ten. We\'re reading a major course change. You\'re descending toward Europa.');
  await say('JOE', '(radio) Case... who is flying the ship?');
  await say('CASE', '(under his breath) ...Same words as the tape.', 2.4);
  A.play('glitch', 0.5);
  await say('FORREST', 'Don\'t worry, Commander. I\'ve got the wheel. They showed me where to go.', 4, { radio: true });
  await say('CASE', 'Forrest?', 1.8);
  await fadeTo(1, 1.2);
}

// =====================================================================
// JOE'S ROOM: a crawlspace behind engineering that isn't on any schematic
// =====================================================================
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function drawKey(x, px, py, s, rot, eyes) {
  x.save(); x.translate(px, py); x.rotate(rot);
  x.beginPath(); x.arc(0, 0, s, 0, PI2); x.moveTo(s, -s * 0.18); x.lineTo(s * 3.6, -s * 0.18); x.lineTo(s * 3.6, s * 0.18); x.lineTo(s, s * 0.18); x.stroke();
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(s * (2 + i * 0.5), s * 0.18); x.lineTo(s * (2.1 + i * 0.5), s * (0.7 + (i % 2) * 0.3)); x.lineTo(s * (2.3 + i * 0.5), s * 0.18); x.stroke(); }
  if (eyes) { x.fillStyle = x.strokeStyle; x.fillRect(-s * 0.45, -s * 0.3, s * 0.25, s * 0.25); x.fillRect(s * 0.15, -s * 0.3, s * 0.25, s * 0.25); x.beginPath(); x.arc(0, s * 0.3, s * 0.35, 0, Math.PI); x.stroke(); }
  x.restore();
}
function keyPageTex(i) {
  return canvasTex(160, 200, (x, w, h) => {
    x.fillStyle = ['#ece7da', '#e3ddc8', '#f1eee4'][i % 3]; x.fillRect(0, 0, w, h);
    x.strokeStyle = i % 4 === 3 ? '#7a0d0d' : '#222'; x.lineWidth = 2.2;
    const n = 1 + (i % 5);
    for (let k = 0; k < n * 2; k++) drawKey(x, rand(20, 110), rand(25, 170), n === 1 ? 26 : rand(7, 15), rand(-0.6, 0.6), Math.random() < 0.6);
    const words = ['FEED THEM', 'THEY ARE HUNGRY', 'OPEN', 'HOME', 'they know the way', 'JINGLE', 'NOT CASE', 'one at a time', 'I\'M SORRY'];
    if (i % 2 === 0) { x.fillStyle = '#7a0d0d'; x.font = 'bold 17px cursive'; x.fillText(words[i % words.length], 10, 190); }
  });
}
function scrawlTex(lines, w = 1024, h = 400) {
  return canvasTex(w, h, (x) => {
    x.fillStyle = '#5c6066'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(0,0,0,${rand(0.02, 0.08)})`; x.fillRect(rand(0, w), rand(0, h), rand(2, 30), rand(2, 30)); }
    let y = 0;
    for (const l of lines) {
      y += l.size * 1.12; x.save(); x.translate(l.x || 30, y); x.rotate(rand(-0.03, 0.03));
      x.font = `bold ${l.size}px 'Comic Sans MS', cursive`; x.fillStyle = l.col || '#141414'; x.fillText(l.t, 0, 0);
      if (l.strike) { const m = x.measureText(l.t).width; x.strokeStyle = '#7a0d0d'; x.lineWidth = 5; x.beginPath(); x.moveTo(-6, -l.size * 0.3); x.lineTo(m + 6, -l.size * 0.38); x.stroke(); }
      x.restore();
    }
  });
}
async function joeRoom(ref) {
  const L = ref.level, set = new THREE.Group(); G.world.add(set);
  const plane = (w, h, map, pos, ry = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide })); m.position.copy(pos); m.rotation.set(rx, ry, rz, 'YXZ'); set.add(m); return m; };
  const box = (w, h, d, col, pos, r = 0.8) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: col, roughness: r })); m.position.copy(pos); m.castShadow = m.receiveShadow = true; set.add(m); return m; };
  // one bare bulb on a cord
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb060, emissiveIntensity: 3 })); bulb.position.set(14, 2.75, 82); set.add(bulb);
  box(0.01, 0.85, 0.01, 0x111111, V(14, 3.2, 82));
  const lamp = new THREE.PointLight(0xffb36b, 0, 13, 1.5); lamp.position.set(14, 2.6, 82); set.add(lamp);
  let lampOn = 1;
  const lampFx = track(() => { const f = Math.random() < 0.05 ? 0.2 : 1; lamp.intensity = lampOn * 9 * f; bulb.material.emissiveIntensity = lampOn * 3 * f; bulb.position.x = 14 + Math.sin(G.time * 0.9) * 0.04; });
  // north wall: what he wrote
  const W = [
    { t: 'OFFERINGS', size: 64, col: '#7a0d0d', x: 340 },
    { t: '1. DARREN  — he hears them. he goes first.', size: 34 },
    { t: '   I\'M SORRY DARREN  I\'M SORRY  I\'M SORRY SPEED  I\'M SORRY', size: 26, col: '#7a0d0d' },
    { t: '2. FORREST — they ride in him. he steers them home.', size: 34 },
    { t: '3. MATEO   — they want him MOST. 20 years they followed him.', size: 34 },
    { t: '4. CASE', size: 34, strike: true },
    { t: '   NOT CASE. case carries them home. CASE HAS TO LIVE.', size: 30, col: '#7a0d0d' },
    { t: 'THEY LEAVE MY FAMILY ALONE IF I FEED THEM.  THEY PROMISED.', size: 28 },
  ];
  plane(7.4, 2.9, scrawlTex(W), V(14, 1.75, 76.42));   // off the wall panels so nothing hides it
  // west wall: keys, keys, keys
  const pages = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => keyPageTex(i));
  for (let row = 0; row < 6; row++) for (let col = 0; col < 13; col++) {
    if (Math.random() < 0.12) continue;
    plane(0.62, 0.78, pages[(row * 13 + col) % 8], V(8.42 + row * 0.002 + col * 0.0007, 0.55 + row * 0.46 + rand(-0.05, 0.05), 77.4 + col * 0.76 + rand(-0.1, 0.1)), Math.PI / 2, 0, rand(-0.25, 0.25));
  }
  for (let i = 0; i < 26; i++) plane(0.62, 0.78, pages[i % 8], V(rand(9, 19), 0.012 + i * 0.0004, rand(77, 87)), rand(0, PI2), -Math.PI / 2);   // and all over the floor
  for (let i = 0; i < 10; i++) plane(0.62, 0.78, pages[(i + 3) % 8], V(rand(9, 19), 3.5, rand(77, 87)), rand(0, PI2), Math.PI / 2);     // and the ceiling
  // the circle: crew photos, three crossed out
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.25, 40), new THREE.MeshBasicMaterial({ color: 0xc8c2b0, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(13, 0.02, 82.3); set.add(ring);
  const ak = keyProp(0.32); ak.group.position.set(13, 0.18, 82.3); ak.group.rotation.set(-Math.PI / 2, 0, 0.6); ak.glow = 0.6;
  const altarK = track((dt) => ak.update(dt, 0.15));
  [['darren', 1], ['forest', 1], ['matteo', 1], ['case', 0]].forEach(([k, x], i) => {
    const a = i / 4 * PI2 + 0.4, pc = portrait(k);
    const t = canvasTex(pc.width, pc.height, (c, w, h) => { c.drawImage(pc, 0, 0); c.strokeStyle = x ? '#9a0f0f' : '#1d1d1d'; c.lineWidth = w * 0.08; if (x) { c.beginPath(); c.moveTo(w * 0.1, h * 0.1); c.lineTo(w * 0.9, h * 0.9); c.moveTo(w * 0.9, h * 0.1); c.lineTo(w * 0.1, h * 0.9); c.stroke(); } else { c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.44, h * 0.44, 0, 0, PI2); c.stroke(); } });
    plane(0.34, 0.42, t, V(13 + Math.cos(a) * 1.6, 0.015, 82.3 + Math.sin(a) * 1.6), -a + Math.PI / 2, -Math.PI / 2);
  });
  // south wall: the black suit on a hook, his desk, the tape rig
  const suit = new THREE.Group(); suit.position.set(10.6, 0, 87.55); set.add(suit);
  const blk = 0x15171c;
  box(0.9, 0.04, 0.04, 0x333333, V(10.6, 2.62, 87.55));
  [[0, 1.85, 0.62, 0.82], [-0.17, 1.05, 0.22, 0.85], [0.17, 1.05, 0.22, 0.85], [-0.42, 1.8, 0.18, 0.72], [0.42, 1.8, 0.18, 0.72]].forEach(([x, y, w, h]) => box(w, h, 0.26, blk, V(10.6 + x, y, 87.5), 0.9));
  const desk = box(1.6, 0.06, 0.7, 0x3b3226, V(16.6, 0.78, 87.4)); [[-0.7, -0.28], [0.7, -0.28], [-0.7, 0.28], [0.7, 0.28]].forEach(([x, z]) => box(0.05, 0.78, 0.05, 0x222222, V(16.6 + x, 0.39, 87.4 + z)));
  L.addCollider(15.7, 17.5, 86.9, 88, 0.9);
  const deck = box(0.55, 0.22, 0.32, 0x1f1f22, V(16.2, 0.92, 87.45), 0.4);
  for (const dx of [-0.13, 0.13]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 18), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.5 })); r.rotation.x = Math.PI / 2; r.position.set(16.2 + dx, 0.98, 87.28); set.add(r); }
  plane(0.42, 0.1, canvasTex(256, 60, (x) => { x.fillStyle = '#e8e2cf'; x.fillRect(0, 0, 256, 60); x.fillStyle = '#111'; x.font = 'bold 26px Arial'; x.fillText('HOUSTON — LOOP', 12, 40); }), V(16.2, 0.92, 87.285), Math.PI);
  const jr = box(0.3, 0.04, 0.22, 0x5a1c1c, V(17.1, 0.83, 87.3));
  // shells, a cot, and nine missing pudding cups
  const shellM = new THREE.MeshStandardMaterial({ color: 0xa3201a, roughness: 0.5 });
  for (let i = 0; i < 14; i++) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), shellM); sh.position.set(rand(10, 18), 0.012, rand(84.5, 87.4)); sh.rotation.set(Math.PI / 2, 0, rand(0, PI2)); set.add(sh); }
  box(0.9, 0.18, 2.0, 0x2f3a2c, V(18.9, 0.25, 78.6), 0.95);
  for (let i = 0; i < 9; i++) { const c = PROP.pudding(); c.position.set(18.2 + rand(-0.4, 0.4), 0, 80.2 + rand(-0.4, 0.4)); c.rotation.z = Math.random() < 0.5 ? Math.PI / 2 : 0; set.add(c); }
  // ---- find it
  objective('Check the west bulkhead', V(16.5, 0, 82), '???');
  await waitFor(() => G.player.pos.x < 21.2);
  objective(''); HUD.setLoc('DECK 2 · ??? · NOT ON ANY SCHEMATIC'); A.play('jingle', 0.3, -0.5, 0, 4);
  await say('CASE', '(whispering) ...What the fuck is this.', 2.4);
  let found = 0, busy = false; const N = 6; const its = [];
  // a real objective: what's left to look at, and a marker on the nearest one
  const upd = () => {
    const left = its.filter((o) => !o.done);
    if (!left.length) { HUD.setObjective(`Search Joe's room (${found}/${N})`); return; }
    const P = G.player.pos, near = left.reduce((b, o) => (Math.hypot(o.pos.x - P.x, o.pos.z - P.z) < Math.hypot(b.pos.x - P.x, b.pos.z - P.z) ? o : b));
    HUD.setObjective(`Search Joe's room (${found}/${N}) · still to check: ${left.map((o) => o.short).join(', ')}`, V(near.pos.x, 0, near.pos.z), near.short.toUpperCase());
  };
  const SHORT = { 'Read the wall': 'the writing', 'Look at the drawings': 'the drawings', 'Play the tape': 'the tape deck', 'Look at the suit': 'the black suit', 'Look at the circle': 'the circle', 'Watch the camcorder tape': 'the camcorder' };
  const item = (pos, label, fn) => {
    const it = { pos, label, short: SHORT[label] || label, r: 2.3, enabled: true, use: async () => {
      if (busy) return; busy = true; its.forEach((o) => { o.enabled = false; });
      const k = G.interactables.indexOf(it); if (k >= 0) G.interactables.splice(k, 1);
      it.done = true; try { await fn(); } finally { found++; busy = false; its.forEach((o) => { o.enabled = true; }); A.play('beep', 0.5); upd(); }
    } };
    its.push(it); G.interactables.push(it);
  };
  upd();
  item(V(14, 1.2, 77.2), 'Read the wall', async () => {
    await say('CASE', '"Offerings."', 1.8);
    await say('CASE', '"One. Darren. He hears them. He goes first." ...And then "I\'m sorry" like fifty fucking times.', 4.4);
    await say('CASE', '"Two. Forrest. They ride in him. He steers them home." ...Forrest?', 3.6);
    await say('CASE', '"Three. Mateo. They want him most." ...And me. Crossed out. "Case carries them home. Case has to live."', 5);
  });
  item(V(9.2, 1.2, 82), 'Look at the drawings', async () => {
    await say('CASE', 'Keys. Hundreds of them. With teeth. With faces.', 3);
    A.play('keys', 0.5, -0.8, 0, 0.7); HUD.caption('jingling, inside the wall', -1);
    await say('CASE', '"Feed them." "They know the way." "Not Case." He drew these every single day.', 4.2);
  });
  item(V(16.2, 1, 86.6), 'Play the tape', async () => {
    A.play('click', 0.9); HUD.caption('tape deck clicks, reels turn');
    await say('JOE', '(tape) Odyssey Nine, this is Ten. Morning, Case! Relay lag is forty seconds, so... just laugh at my jokes in advance.', 5, { radio: true });
    await say('CASE', '...That\'s this morning. Word for word.', 2.6);
    A.play('click', 0.6);
    await say('JOE', '(tape, labelled "04:40") Odyssey Nine, Ten. We\'re reading a major course change. You\'re descending toward Europa.', 5, { radio: true });
    await say('JOE', '(tape) Case... who is flying the ship?', 2.6, { radio: true });
    A.play('click', 0.9);
    await say('CASE', 'He recorded it. Before it happened. He was never in Houston. He\'s HERE. He\'s been here the whole fucking time.', 5);
  });
  // one of Case's own tapes, stolen out of his bunk
  const stolen = PROP.camcorder(); stolen.position.set(17.15, 0.86, 87.3); stolen.rotation.y = 2.6; set.add(stolen);
  item(V(17.1, 1, 86.7), 'Watch the camcorder tape', async () => {
    await say('CASE', 'That\'s... that\'s MY camera. Day one thirty-four. He took it out of my bunk.', 3.6);
    await watchTape(ref, 6);
    await say('CASE', 'He wasn\'t talking to his mom. He was talking to THEM. And he kept the tape.', 3.8);
  });
  item(V(11, 1.2, 86.8), 'Look at the suit', async () => {
    await say('CASE', 'A black suit. ...Still warm.', 2.4);
    await say('CASE', 'Shells. Twelve gauge. Two of them still smell like they just went off.', 3.2);
    await say('CASE', 'A black suit. The boots outside the grate. Darren saw his face... that\'s why.', 4.2);
  });
  item(V(14, 0.4, 82.3), 'Look at the circle', async () => {
    await say('CASE', 'Our pictures. Darren, Forrest, Mateo... crossed out. Mine\'s circled.', 3.6);
    await say('JOE', '(journal) Day 1. I\'m supposed to be on Odyssey Ten. Instead I\'m behind Nine\'s engineering bay. Nobody reads the schematics.', 5.4, { radio: false });
    await say('JOE', '(journal) Nick thinks I\'m sealed in Ten\'s comms module with space flu. I talk to him through the radio. From here.', 5.4, { radio: false });
    await say('JOE', '(journal) Day 88. Keys on my pillow. They took my family\'s house keys. They said they know the way home.', 5.2, { radio: false });
    await say('JOE', '(journal) They want the crew. One at a time. If I feed them, they leave my family alone. ...I\'m sorry, Speed.', 5.4, { radio: false });
  });
  upd(); A.play('beep', 0.5);
  const reMark = {}; reMark.stop = track((dt) => { reMark.t = (reMark.t || 0) - dt; if (reMark.t <= 0 && !busy) { reMark.t = 1.5; upd(); } });
  await waitFor(() => found >= N);
  reMark.stop();
  objective('');
  // and then the bulb dies
  await wait(0.6);
  lampOn = 0; A.play('click', 1); A.play('glitch', 0.6); HUD.caption('the bulb dies');
  const fo = G.player.flashOn; G.player.setFlashlight(false);
  await wait(1.4);
  A.play('keys', 0.9, 0, 0, 1.1); HUD.caption('something breathing, right in front of you');
  await wait(1.6);
  G.player.setFlashlight(true); lampOn = 1;
  jumpscare(1.3);
  await wait(0.9);
  G.player.setFlashlight(fo || true);
  await say('JOE', 'Case? You\'re breathing kind of heavy, buddy. Everything okay down there?', 4, { radio: true });
  await say('CASE', '...', 1.4);
  await say('CASE', '...Yeah, Joe. Everything\'s fine.', 2.4);
  await say('JOE', 'Good. Go get that power back on, Commander.', 3, { radio: true });
  HUD.setLoc('DECK 2 · ENGINEERING');
  lampFx(); altarK();
}

// =====================================================================
// CHAPTER 4 – WRONG WAY
// =====================================================================
async function ch4() {
  speakers = {};
  const ref = shipWorld({ europa: true }); shipLights(ref, 'alarm');
  const L = ref.level;
  L.setDoor('c', { locked: true }); L.setDoor('b', { locked: true });
  const forest = npc('forest', V(43.5, 0, 7.2), Math.PI, 'pilot', { collide: false });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 6 * 3600 + 12 * 60;
  HUD.setLoc('DECK 2 · ENGINEERING');
  A.loop('hum', true);
  giveLoadout(2);
  G.player.reset(V(46, 0, 72), 0);
  await camScene('CMDR. BAKER · PERSONAL CAM', 'DAY 168 · 06:10', 'LOG 11 — "wrong way"', async () => {
    // pressed up against the commons' west windows; Europa hangs out there, much too close
    const e0 = ref.europa.position.clone(); ref.europa.position.set(-180, 10, 30);
    const rig = handheld(V(37.2, 1.6, 52), V(-180, 10, 30), 1.3);
    await fadeTo(0, 0.5);
    HUD.caption('the camera pressed to the window');
    await say('CASE', '(off camera, shaky) That\'s Europa. See that? That\'s Europa. We are not supposed to be anywhere near it.', 4.6);
    await say('CASE', 'Forrest locked himself in the cockpit. He\'s not answering. The keys are in the vents. I can hear the hull bending.', 4.8);
    A.play('creak', 0.8); G.shake = 0.3;
    await say('CASE', '...Joe\'s still on the radio like nothing\'s happening. Like he can\'t hear any of this.', 3.8);
    rig.stop(); ref.europa.position.copy(e0);
  });
  await cut(async () => {
    camSet(V(46, 1.7, 72), V(46, 1.6, 60));
    await fadeTo(0, 1.2);
    await chapterIntro(null, 'WRONG WAY', '06:12 · DESCENDING TOWARD EUROPA');
  }, { letterbox: false });
  play(); haunt({ flicker: true }); joeStalker();
  objective('Get to the cockpit', V(46, 0, 22), 'COCKPIT');
  // the reactor's back but the ship is coming apart: windows blow, keys pour in, the hull groans
  { let bt = 5, busy = false, n = 0;
    const brk = track((dt) => {
      if (busy || G.mode !== 'play' || G.scripted || G.forceLook) return;
      if ((bt -= dt) > 0) return;
      busy = true; bt = n++ === 0 ? rand(22, 30) : rand(32, 48);
      hullBreach(ref, { dur: n === 1 ? 7 : 5, big: n === 1 ? 1 : 0.7, needSeen: true }).then((ok) => { busy = false; if (!ok) { bt = 0.7; n--; } }, () => { busy = false; });
    });
    const groan = track(() => { if (Math.random() < 0.004) { A.play('creak', rand(0.4, 0.8)); G.shake = Math.max(G.shake, 0.15); } });
    G.ch4Breaks = () => { brk(); groan(); };
  }
  spawnPickup('ammo', V(40, 0, 62)); spawnPickup('ammo', V(52, 0, 48));
  await waitFor(() => G.player.pos.z < 65);
  HUD.setLoc('DECK 1 · COMMONS');
  wave([['deadbolt', ventP(ref, 'commons', 2), 'vent'], ['key', ventP(ref, 'commons', 0), 'vent'], ['key', ventP(ref, 'commons', 1), 'vent'], ['key', ventP(ref, 'commons', 3), 'vent'], ['key', ventP(ref, 'commons', 4), 'vent']], 0.7);
  await say('FORREST', 'The lock is open, Case. It\'s been waiting so long.', 3.5, { radio: true });
  await wait(4);
  await say('FORREST', 'They don\'t want to hurt anybody. They just want to go home.', 3.5, { radio: true });
  await cleared();
  await say('FORREST', 'And we brought them a key.', 3, { radio: true });
  spawnPickup('health', V(46, 0, 46));
  await waitFor(() => G.player.pos.z < 39);
  HUD.setLoc('DECK 1 · MAIN CORRIDOR');
  await wave([['key', ventP(ref, 'corridor', 1), 'vent'], ['key', ventP(ref, 'corridor', 0), 'vent'], ['key', ventP(ref, 'corridor', 2), 'vent'], ['key', ventP(ref, 'corridor', 3), 'vent']], 0.5);
  await cleared();
  objective('Override the cockpit door (hold E)', V(46, 0, 21), 'DOOR');
  let started = false;
  const holdP = use(V(46, 0, 20.8), 'Override cockpit door', { hold: 5, r: 2.4, tick: () => {
    if (started) return; started = true;
    wave([['key', ventP(ref, 'corridor', 1), 'vent'], ['key', ventP(ref, 'corridor', 0), 'vent'], ['key', ventP(ref, 'corridor', 2), 'vent']], 1.4);
  } });
  await holdP;
  if (G.ch4Breaks) { G.ch4Breaks(); G.ch4Breaks = null; }
  G.enemies.forEach((e) => { if (e.cfg && !e.dead) e.die(new THREE.Vector3(0, 1, 0)); });
  L.setDoor('c', { locked: false, force: true });
  // orbiting keys around Forrest
  const orb = [];
  for (let i = 0; i < 5; i++) { const k = M.makeKey('key'); k.group.scale.setScalar(0.28); G.world.add(k.group); orb.push(k); }
  G.updaters.push((dt) => { orb.forEach((k, i) => { const a = G.gameTime * 1.2 + (i / orb.length) * Math.PI * 2; k.group.position.set(43.5 + Math.cos(a) * 1.3, 2.1 + Math.sin(a * 2) * 0.25, 7.2 + Math.sin(a) * 1.3); k.group.lookAt(G.camera.position); k.update(dt, 0.4); k.glow = 0.7; }); });
  // he knows you're there. He doesn't turn around. Then he does.
  forest.lookTarget = null;
  horror(true, headOf(forest), { fear: 0.8, speed: 2 });
  G.glitchBase = 0.06; A.loop('alarm', false);
  { // you walk in, slowly. You don't decide to.
    const p0 = G.player.pos.clone(), p1 = V(45.6, 0, 11.8);
    const walk = tween(5, (k) => { G.player.pos.x = p0.x + (p1.x - p0.x) * k; G.player.pos.z = p0.z + (p1.z - p0.z) * k; G.player.bobT = (G.player.bobT || 0) + 0.05; }, ease.linear);
    await say('CASE', 'Forrest...?', 2);
    await walk;
  }
  await wait(0.6);
  A.play('jingle', 0.6, 0, 0, 10);
  await tween(2.6, (k) => { forest.root.rotation.y = Math.PI + k * (Math.atan2(G.player.pos.x - 43.5, G.player.pos.z - 7.2) - Math.PI); });
  forest.setGlowEyes(true); A.play('glitch', 0.8); G.glitchT = 0.6; G.fear = 1;
  forest.lookTarget = G.camera.position;
  await say('FORREST', 'They showed me where they live, Case. It\'s so warm down there.', 3.6);
  await wait(0.6);
  horror(false);
  forest.root.rotation.y = Math.PI;
  forest.lookTarget = G.camera.position;
  await cut(async () => {
    A.deathSong();
    camSet(V(46, 1.7, 17), V(44, 1.5, 7));
    camTo(V(47.5, 1.7, 11.5), V(43.8, 1.45, 7.0), 3);
    await wait(2.4);
    A.play('jingle', 0.8, 0, 0, 12);
    await say('FORREST', 'Hey, Commander. You might wanna hold on to something.', 3.6);
    const forestFrame = grabFrame();
    await say('CASE', 'Forrest, what the fuck— PULL UP! PULL THE FUCK UP!', 2.4);
    // you go for him. You actually go for him.
    await camTo(V(44.7, 1.6, 9.2), V(43.5, 1.25, 6.8), 0.5);
    HUD.caption('Case grabs Forrest by the shoulders');
    const fought = await qteMash('Pull Forrest off the controls', 3.4, 16, (f) => { G.shake = 0.4 + f * 0.6; forest.root.rotation.z = (Math.random() - 0.5) * 0.12 * f; A.play('hurt', 0.1); });
    forest.root.rotation.z = 0;
    await say('FORREST', fought > 0.6 ? '(not even turning around) You can\'t pull them out of me, Case.' : '(calm) Shh. We\'re almost home.', 2.8, { auto: true });
    A.play('hit', 1.3); G.shake = 1; HUD.caption('he throws Case back across the cockpit without looking');
    await camTo(V(46.6, 1.5, 12.6), V(44, 1.3, 7), 0.35);
    camTo(V(46, 1.8, 13), V(46, 0, -200), 2.5);
    const e0 = ref.europa.scale.x;
    // the surface comes up to meet you: the planet swells, the hull heats, everything loose flies forward
    tween(7.5, (k) => { ref.europa.scale.setScalar(e0 + k * k * 6); ref.europa.position.z = -260 + k * 170; ref.europa.position.y = -20 + k * 18; }, ease.in);
    const heat = new THREE.PointLight(0xff6a1a, 0, 30, 1.4); heat.position.set(46, 2.2, 4.5); G.world.add(heat);
    let dive = 0;
    const shk = track((dt) => {
      dive += dt; const k = Math.min(1, dive / 7.5);
      G.shake = Math.min(1.6, 0.3 + k * 1.4); heat.intensity = k * k * 60 * (0.8 + Math.random() * 0.4);
      if (Math.random() < k * 0.8) G.fx.fire(V(46 + rand(-3, 3), rand(1.2, 3), 4.2), 1, 0.5 + k);                     // re-entry flame licking the windshield
      if (Math.random() < k * 0.5) G.fx.burst(V(46 + rand(-2, 2), rand(1, 3), 5), new THREE.Color(0xffd0a0), 6, 14, 0.03, 0.4, 0);
      if (Math.random() < dt * (1 + k * 4)) A.play('creak', 0.5 + k * 0.5);
    });
    if (ref.float) ref.float.fling(V(46, 1.5, 0), 8);
    await say('JOE', '(radio) Odyssey Nine, Ten. Odyssey, we are losing your sig—', 2.6);
    A.play('glitch', 1); A.play('shatter', 0.8, 0.4); HUD.caption('the windshield cracks');
    say('O9 COMPUTER', 'Pull up. Pull up. Terrain. Terrain.', 2.6, { auto: true });
    await qteHold('Hold on to something', 2.4, (slip) => { if (slip) { G.shake = 2; HUD.caption('Case loses his grip'); } });
    // IMPACT
    shk();
    A.play('boom', 2.2, 0, 0, 3); A.play('boom', 1.6, -0.6, 0.08, 2); A.play('shatter', 1.6); A.play('crit', 1.2); A.scream(1, 1);
    HUD.caption('IMPACT');
    const c0 = G.camera.position.clone();
    await fadeTo(0.9, 0.05, '#fff');
    G.shake = 2.4; G.glitchT = 1.6; G.fx.burst(V(46, 2, 7), new THREE.Color(0xffb050), 120, 16, 0.06, 1, 8);
    fadeTo(0, 0.25, '#fff');
    await tween(0.3, (k) => { G.camera.position.set(c0.x + k * 0.6, c0.y - k * 0.9, c0.z - k * 2.6); G.camera.lookAt(46 + k * 2, 1.5 - k * 3.5, 0); G.camera.rotation.z += k * 0.9; }, ease.out);   // thrown into the console
    A.play('hit', 1.4);
    await fadeTo(1, 0.08, '#000');
    A.stopAllLoops();
    // nothing. then the ringing
    A.play('ring', 1);
    await wait(2.2);
    // a glimpse: on the floor, cockpit on its side, fire and smoke
    camSet(V(45, 0.35, 10.5), V(44, 1.4, 6)); G.camera.rotation.z = 0.55;
    heat.intensity = 18; heat.position.set(44.5, 1.2, 7);
    const burn = track(() => { if (Math.random() < 0.5) G.fx.fire(V(44 + rand(-1.5, 1.5), 0.8, 6.5 + rand(-1, 1)), 1, 0.7); if (Math.random() < 0.3) G.fx.smoke(V(45, 1.2, 7), 1, 1.2, undefined, 1.5, 2.5, 0.6, 0.5); });
    HUD.caption('fire. smoke. the cockpit is on its side');
    await fadeTo(0.15, 0.6);
    await wait(1.6);
    await fadeTo(1, 0.4); await fadeTo(0.25, 0.3); await wait(0.6);
    burn(); heat.removeFromParent();
    await fadeTo(1, 0.8, '#000');
    await wait(0.6);
    await lastWords({ name: 'FORREST TUCKER WALDRON', role: 'PILOT · ODYSSEY 9', quote: 'Hey, Commander. You might wanna hold on to something.', meta: 'AUG 29 2011 · 06:33 · EUROPA APPROACH · IMPACT' });
    A.deathSongEnd(4);
    await wait(1.4);
  });
}

// =====================================================================
// CHAPTER 5 – EUROPA
// =====================================================================
async function ch5() {
  speakers = {};
  const ref = europaWorld();
  const mk = ref.marks;
  const matteo = npc('matteo', mk.matteo, 0.6, 'kneel', { helmet: true });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 6 * 3600 + 41 * 60;
  HUD.setLoc('EUROPA · CRASH SITE');
  A.loop('wind', true); A.musicIntensity(0.15);
  giveLoadout(2);
  G.player.reset(mk.start, 0);
  G.vhsBoost = 0.12;
  await cut(async () => {
    document.getElementById('fade').style.background = '#000';
    camSet(V(50, 0.4, 165), V(60, 60, -200));
    await fadeTo(0, 3);
    await chapterIntro(4, 'EUROPA', '06:41 · SURFACE TEMPERATURE −160 °C');
    await say('CASE', '...Ugh. Okay. Okay. Still breathing. Suit\'s holding.', 3.4);
    camTo(V(49, 1.7, 165.5), V(45, 1.0, 161), 3);
    matteo.lookTarget = G.camera.position;
    await say('MATEO', 'Case! You\'re alive. I couldn\'t get to the cockpit. Forrest is gone. Nobody else made it.');
    await say('CASE', 'The escape pod. Did it eject?');
    await say('MATEO', 'Before impact. It came down north of here. Past the canyon. Right next to... that.');
    camTo(V(50, 2, 160), V(50, 10, 6), 3);
    await wait(1.5);
    await say('MATEO', 'It\'s dead without power. We need the power cells from the wreck.', 3.4);
  });
  play(); haunt({ every: [30, 50] });
  let cells = 0;
  const upd = () => objective(`Recover power cells from the wreckage (${cells}/3)`, null);
  upd();
  const cellWaves = [
    (p) => wave([0, 1, 2].map(() => ['key', iceSpot(p), 'ice']), 0.8),
    (p) => wave([['deadbolt', iceSpot(p, 9, 13), 'ice'], ['key', iceSpot(p), 'ice'], ['key', iceSpot(p), 'ice']], 0.9),
    (p) => wave([0, 1, 2, 3].map(() => ['key', iceSpot(p), 'ice']).concat([['deadbolt', iceSpot(p, 9, 13), 'ice']]), 0.7),
  ];
  mk.cells.forEach((p) => {
    const c = M.makePowerCell();
    const pk = spawnPickup('cell', { x: p.x, z: p.z, mesh: c.root }, () => {
      cells++; upd(); A.play('pickup', 0.8);
      cellWaves[cells - 1](V(G.player.pos.x, 0, G.player.pos.z));
      say('CASE', ['Got one. Two to go.', 'Two down.', 'That\'s all three. Mateo, I got them!'][cells - 1], 2.4);
    });
    pk.baseY = 0.7;
  });
  spawnPickup('ammo', V(40, 0, 150)); spawnPickup('health', V(66, 0, 160)); spawnPickup('ammo', V(30, 0, 128));
  // Mateo doesn't just kneel there: he covers you from the wreck
  const mAlly = ally(matteo, { range: 34, dmg: 6, rest: 'kneel' });
  // keep the waypoint on the nearest remaining cell
  G.updaters.push(() => {
    if (cells >= 3 || G.mode !== 'play') return;
    let best = null, bd = 1e9;
    for (const p of G.pickups) if (p.kind === 'cell') { const d = p.mesh.position.distanceTo(G.player.pos); if (d < bd) { bd = d; best = p.mesh.position; } }
    HUD.wpPos = best; HUD.wpLabel = 'CELL';
  });
  await waitFor(() => cells >= 3);
  await wait(1.5);
  await cleared();
  mAlly();
  // he's alive, and he's coming with you. He doesn't say much.
  matteo.lookTarget = G.camera.position; matteo.state = 'talk';
  await say('MATEO', 'That\'s all three? ...Good. Good. The pod\'s past the canyon. I\'ll stay on your six.', 3.8);
  await say('MATEO', 'Case. When we get to the pod... don\'t wait for me. Whatever happens.', 3.4);
  await say('CASE', 'I\'m not leaving you on this rock, Mateo.', 2.4);
  await say('MATEO', '...They followed me for twenty years, Commander. They\'re not done.', 3.2);
  // he leapfrogs ahead of you: always on a ridge in front, covering
  let mCover = null;
  const coverAt = (p, yaw) => { if (mCover) mCover(); matteo.root.position.copy(p); matteo.root.rotation.y = yaw; if (matteo.col) matteo.col.on = false; mCover = ally(matteo, { range: 30, dmg: 6, rest: 'kneel' }); };
  coverAt(V(56, 0, 112), Math.PI);
  HUD.setLoc('EUROPA · THE CANYON');
  objective('Reach the escape pod', mk.canyonIn, 'POD');
  await waitFor(() => G.player.pos.z < 114);
  wave([0, 1, 2, 3, 4].map(() => ['key', iceSpot(V(52, 0, 102), 4, 9), 'ice']), 0.6);
  objective('Reach the escape pod', V(48, 0, 70), 'POD');
  await waitFor(() => G.player.pos.z < 84);
  coverAt(V(42, 0, 64), Math.PI * 0.85);
  say('MATEO', '(radio) I\'m up ahead. Keep coming.', 2.2, { radio: true });
  spawnPickup('ammo', V(44, 0, 76)); spawnPickup('health', V(48, 0, 66));
  wave([['deadbolt', iceSpot(V(46, 0, 66), 3, 7), 'ice'], ['key', iceSpot(V(46, 0, 66), 3, 7), 'ice'], ['key', iceSpot(V(46, 0, 66), 3, 7), 'ice'], ['key', iceSpot(V(46, 0, 66), 3, 7), 'ice']], 0.8);
  objective('Reach the escape pod', mk.arenaIn, 'POD');
  await waitFor(() => G.player.pos.z < 56);
  await cleared();
  if (mCover) mCover();
  await fadeTo(1, 1);
  G.vhsBoost = 0;
}

// =====================================================================
// CHAPTER 6 – THE LOCK (+ epilogue)
// =====================================================================
// Mateo makes a run for the pod. The little ones chase him (shoot them off him).
// Then the big one we "killed" comes back up through the ice. You get a few shots. It doesn't matter.
async function mateoRun(ref, m) {
  m.state = 'idle'; m.lookTarget = G.camera.position; m.root.rotation.y = 2.58;
  await say('MATEO', '(laughing, crying) It\'s dead! It\'s DEAD! Case, we KILLED it!', 2.8, { auto: true });
  await say('MATEO', 'I\'m getting the hatch open! Cover me! COVER ME!', 2.4, { auto: true });
  // the path: around the fissure to the pod
  const path = [V(40, 0, 47), V(35.5, 0, 38), V(38, 0, 28), V(44, 0, 23.2)];
  let seg = 0, stumble = 0, done = false; const mp = m.root.position;
  m.state = 'run'; m.lookTarget = null;
  objective('Shoot the keys off Mateo', mp, 'MATEO');
  const chasers = []; let spawned = 0, spT = 0.6, nips = 0, killed = 0;
  const tc = new THREE.Vector3();
  const mkChaser = () => {
    const k = keyProp(0.3); const p = V(50 + rand(-3, 3), 0.5, 31 + rand(-1, 1)); k.group.position.copy(p);
    const c = {
      k, pos: k.group.position, dead: false, off: V(rand(-1.2, 1.2), 0, rand(0.8, 1.6)), spd: rand(4.2, 5), hop: rand(0, 6),
      update() {}, remove() { k.group.removeFromParent(); },
      rayHit(o, d, maxT) { if (c.dead) return null; k.group.getWorldPosition(tc); const t = raySph(o, d, tc, 0.42, maxT); return t > 0 ? { t, crit: true } : null; },
      damage(dmg, dir) {
        if (c.dead) return; c.dead = true; killed++;
        G.fx.burst(c.pos.clone(), undefined, 30, 7, 0.07, 0.6, 6); A.at('keys', c.pos, 0.5, 1.4); A.play('hit', 0.5);
        G.fx.debris.push({ obj: k.group, v: dir.clone().multiplyScalar(5).add(V(0, 3, 0)), w: V(rand(-9, 9), rand(-9, 9), rand(-9, 9)), life: 60, s0: 0.3, r: 0.1 });
        if (killed === 3) say('MATEO', 'YES! YES! Keep \'em off me!', 1.8, { auto: true });
      },
    };
    A.at('keys', p, 0.6, 0.9); G.fx.dust(p, 6, 0.6);
    G.enemies.push(c); chasers.push(c); spawned++;
  };
  const lines = [['MATEO', 'Oh no! Help! The keys are chasing me!'], ['MATEO', 'Keys, keys, KEYS!'], ['MATEO', 'OH AIGO! CASE! SHOOT THEM! SHOOT THEM OFF ME!'], ['MATEO', '(screaming) GET OFF! GET OFF ME!']];
  let li = 0; say(...lines[li++], 2.4, { auto: true });
  const stop = track((dt) => {
    if (G.mode !== 'play') return;
    // spawn the little ones out of the fissure behind him
    spT -= dt; const live = chasers.filter((c) => !c.dead).length;
    if (!done && spT <= 0 && spawned < 9 && live < 4) { spT = rand(0.9, 1.5); mkChaser(); }
    // Mateo runs (and stumbles when one gets him)
    if (!done) {
      if (stumble > 0) { stumble -= dt; m.state = 'panic'; }
      else {
        m.state = 'run'; const to = path[Math.min(seg + 1, path.length - 1)];
        const dx = to.x - mp.x, dz = to.z - mp.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { seg++; if (seg >= path.length - 1) { done = true; m.state = 'idle'; } }
        else { const sp = 3.1 * dt; mp.x += dx / d * Math.min(sp, d); mp.z += dz / d * Math.min(sp, d); let dy = Math.atan2(dx, dz) - m.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); m.root.rotation.y += dy * Math.min(1, dt * 10); }
      }
    }
    // the keys: hop after him, nip at his ankles
    for (const c of chasers) {
      if (c.dead) continue;
      c.hop += dt * 9;
      if (done) { tc.set(50, 0.5, 31); } else { tc.copy(mp).add(c.off); }
      const dx = tc.x - c.pos.x, dz = tc.z - c.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { const sp = Math.min(d, (done ? 7 : c.spd) * dt); c.pos.x += dx / d * sp; c.pos.z += dz / d * sp; }
      c.pos.y = 0.45 + Math.abs(Math.sin(c.hop)) * 0.5;
      c.k.group.lookAt(mp.x, 1, mp.z); c.k.update(dt, 0.8);
      if (done && d < 0.6) { c.dead = true; c.remove(); continue; }     // back into the ice
      if (!done && Math.hypot(mp.x - c.pos.x, mp.z - c.pos.z) < 0.85 && stumble <= 0) {
        nips++; stumble = 0.55; A.play('hit', 0.7); A.scream(1, 0.35); G.fx.gore(V(mp.x, 0.6, mp.z), 0.3, V(0, 1, 0)); G.fx.pool(V(mp.x, 0, mp.z), 0.3, 2);
        c.pos.addScaledVector(V(c.pos.x - mp.x, 0, c.pos.z - mp.z).normalize(), 2.2);
        if (li < lines.length) say(...lines[li++], 2.4, { auto: true });
      }
    }
  });
  await waitFor(() => done || G.skipping);
  done = true;
  HUD.caption('the little keys turn around. all of them. they hop back to the fissure.');
  objective('Get to the pod', V(50, 0, 18), 'POD');
  m.lookTarget = G.camera.position; m.root.rotation.y = Math.atan2(G.player.pos.x - mp.x, G.player.pos.z - mp.z);
  await say('MATEO', '(wheezing) HA! ...Ha. Yeah, you better RUN! Keys, keys, keys, baby!', 2.8, { auto: true });
  await say('MATEO', 'Come on, Case! I got the—', 1.4, { auto: true });
  stop(); chasers.forEach((c) => { if (!c.dead) { c.dead = true; c.remove(); } });
  G.enemies = G.enemies.filter((e) => !chasers.includes(e));
  HUD.setObjective('');
  // ...and then the ice behind him splits
  await cut(async () => {
    const S = 5.2, big = keyProp(S, 'master'); big.glow = 0.9;
    const bp = V(44, -14, 16.5); big.group.position.copy(bp); big.group.rotation.y = 0;
    const bl = new THREE.PointLight(0xffa030, 0, 30, 1.4); G.world.add(bl);
    let mouth = 0.2;
    const stopB = track((dt) => { big.update(dt, mouth); big.body.rotation.z = Math.sin(G.gameTime * 0.9) * 0.06; bl.position.copy(big.group.position).add(V(0, -1, 2.5)); });
    const eye = G.player.pos.clone().setY(1.7);
    camSet(eye, V(mp.x, 1.4, mp.z));
    camTo(V(47, 1.5, 33.5), V(44.2, 3.4, 20), 1.2);
    A.play('boom', 1.2, 0, 0, 1.2); G.shake = 1; A.loop('rumble', true); HUD.caption('the ice behind Mateo cracks open');
    for (let i = 0; i < 6; i++) G.fx.dust(V(44 + rand(-3, 3), 0.4, 16 + rand(-1.5, 1.5)), 6, 1.5);
    m.state = 'idle'; m.lookTarget = G.camera.position;
    await wait(0.6);
    A.play('roar', 1.4); A.play('keys', 1.4, 0, 0.2, 0.45);
    await tween(1.6, (k) => { big.group.position.y = -14 + 19.5 * (1 - Math.pow(1 - k, 3)); bl.intensity = k * 60; mouth = 0.2 + k * 0.8; G.shake = Math.max(G.shake, 0.4 * (1 - k)); }, ease.linear);
    A.loop('rumble', false);
    m.lookTarget = big.group.position; m.root.rotation.y = Math.PI - 0.15; m.state = 'panic';
    HUD.caption('the Master Key. Cracked down the middle. Still smiling.');
    // you get to shoot it. It does nothing.
    const rp = new THREE.Vector3();
    const hits = await qteMash('SHOOT IT', 2.8, 14, () => {
      A.play('rifle', 0.6); big.flash = 1; G.shake = Math.max(G.shake, 0.12);
      big.group.localToWorld(rp.set(rand(-0.5, 0.5), rand(-0.4, 0.6), 0.4));
      G.fx.burst(rp, new THREE.Color(0xffd070), 10, 6, 0.05, 0.25, 4);
    });
    await say('MATEO', hits > 0.5 ? '...No. No no no. We KILLED y—' : '...No. No no no, we KILLED y—', 1.6, { auto: true });
    // the bite
    m.state = 'idle'; m.talk = 0;
    const hp = m.head.getWorldPosition(new THREE.Vector3());
    const from = big.group.position.clone(), to = V(hp.x, hp.y + 0.28 * S, hp.z - 0.35 * S);
    mouth = 1.2;
    await tween(0.22, (k) => { big.group.position.lerpVectors(from, to, k); }, ease.in);
    mouth = 0; A.play('hit', 1.6); A.play('boom', 0.8, 0, 0, 0.5); G.shake = 1.1; HUD.redFlash(); G.glitchT = 0.5;
    m.head.visible = false; HUD.sub(null);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x5a0505, roughness: 0.35 }));
    stump.position.y = 0.76; m.torso.add(stump);
    HUD.caption('CRUNCH. the head comes off clean.');
    const neck = new THREE.Vector3();
    let gush = 0;
    const stopG = track((dt) => { gush += dt; if (gush > 0.09) { gush = 0; stump.getWorldPosition(neck); G.fx.gore(neck, 0.45, V(rand(-0.2, 0.2), 1, rand(-0.2, 0.2))); } });
    stump.getWorldPosition(neck); G.fx.drip(neck, 50, 26);
    await tween(0.5, (k) => { big.group.position.lerpVectors(to, from.clone().setY(2.5), k); }, ease.out);
    A.play('jingle', 1, 0, 0, 6);
    // he's still standing. For a second.
    await wait(1.5);
    m.state = 'limp'; m.root.rotation.order = 'YXZ';
    const r0 = m.root.rotation.y;
    await tween(0.7, (k) => { m.root.rotation.x = -1.5 * k * k; m.root.position.y = 0.14 * k; }, ease.linear);
    layDown(m, V(mp.x, 0, mp.z), r0); stopG();
    A.play('hit', 0.6); G.fx.pool(V(mp.x, 0, mp.z + 0.6), 1.6, 6);
    HUD.caption('it sinks back into the ice, jingling');
    A.play('keys', 0.9, 0, 0, 0.6);
    await tween(2.4, (k) => { big.group.position.y = 2.5 - 15 * k * k; bl.intensity = 60 * (1 - k); }, ease.linear);
    stopB(); big.group.removeFromParent(); bl.removeFromParent();
    await wait(0.8);
    await say('CASE', '...Mateo.', 2);
    await lastWords({ name: 'MATEO', role: 'SPECIALIST · ODYSSEY 9', quote: 'Keys, keys, keys, baby!', meta: 'EUROPA · THE LOCK · 07:41 · TAKEN BY THE MASTER KEY' });
  });
  play();
}

async function ch6() {
  speakers = {};
  const ref = europaWorld();
  ref.fireLight.intensity = 0; ref.fireLight = null;
  G.clockDate = 'AUG 29 2011'; G.clockBase = 7 * 3600 + 30 * 60;
  HUD.setLoc('EUROPA · THE LOCK');
  A.loop('wind', true);
  giveLoadout(2);
  G.player.reset(V(50, 0, 50), 0);
  G.vhsBoost = 0.12;
  const boss = new MasterKey(V(50, 0, 31)); G.enemies.push(boss); G.boss = boss;
  const matteo = npc('matteo', V(56.5, 0, 22.5), -2.4, 'idle', { helmet: true });
  await camScene('CMDR. BAKER · HELMET CAM', 'AUG 29 2011 · 07:28', 'LOG 12 — "tell them he was right"', async () => {
    const c = npc('case', V(50, 0, 53), Math.PI, 'film', { collide: false, helmet: true });
    const m = npc('matteo', V(51.4, 0, 54.6), Math.PI + 0.5, 'idle', { collide: false, helmet: true });
    matteo.root.visible = false;
    const stop = selfie(c, { dist: 0.7, side: 0.12, up: 0.1 });
    await fadeTo(0, 0.5);
    HUD.caption('wind howling across the ice');
    await say('CASE', '(breathing hard) Europa. Seven twenty-eight. Forrest is dead. Darren is dead. It\'s me and Mateo.', 4.6);
    m.lookTarget = G.camera.position;
    await say('MATEO', '(behind him) Turn that off, Commander.', 2.2);
    await say('CASE', 'If anybody ever finds this camera: Mateo was right. About everything. Tell them he was right.', 4.6);
    A.play('keys', 0.6, 0, 0, 0.6); HUD.caption('"keys..." from somewhere under the ice');
    m.lookTarget = V(50, 0, 30);
    await say('CASE', '...And Joe. Joe Bartolozzi was never on Odyssey Ten. Somebody needs to know that.', 4.2);
    stop(); removeNpc(c); removeNpc(m); matteo.root.visible = true; speakers.MATTEO = matteo;
  });
  await cut(async () => {
    camSet(V(50, 2.5, 56), V(50, 8, 10));
    await fadeTo(0, 1.5);
    await chapterIntro(null, 'THE LOCK', '07:30 · THE SIGNAL SOURCE');
    camTo(V(53, 3, 30), V(50, 6, 8), 5);
    await say('CASE', 'There you are, little guy. Escape Pod One. And... a giant keyhole. Sure. Why not.', 4.2);
  });
  play();
  objective('Install the power cells in the escape pod', V(50, 0, 18), 'POD');
  await use(V(50, 0, 18.6), 'Install power cells', { r: 2.8 });
  for (let i = 0; i < 3; i++) { ref.pod.slots[i].material.emissive.setHex(0x30ff70); A.play('beep', 0.6); await wait(0.35); }
  await say('POD COMPUTER', 'Escape pod online. Launch systems require full charge. Stand by.', 3.4);
  A.play('boom', 0.8, 0, 0, 0.8); G.shake = 0.6;
  await cut(async () => {
    camSet(V(50, 1.5, 47), V(50, 4, 31));
    tween(3, (k) => { ref.fisGlow.intensity = k * 80; ref.fissure.material.emissive.setRGB(0.6 * k, 0.3 * k, 0); });
    await say('NICK', 'Case... the signal... it isn\'t a signal. It\'s a lock. And something is turning it. From HERE. Someone in this room—', 4.6);
    A.play('radio', 0.9); A.play('glitch', 0.6);
    G.joeRevealed = true;   // no more "from Odyssey 10"
    await say('JOE', 'Case. It\'s Joe. I locked Nick out of the loop. It\'s just you and me now, buddy.', 4.2);
    await say('CASE', 'Joe...?', 1.6);
    await say('JOE', 'They found me in 2009. Same as Mateo. Keys in my mailbox. In my car. In my daughter\'s lunchbox.', 4.8);
    await say('JOE', 'They said if I brought them a door, they\'d leave my family alone. Mateo was the key. You guys were the delivery.', 5);
    await say('CASE', 'YOU sent us here? You uploaded the fucking course?!', 2.8);
    await say('JOE', 'I opened the lock. And Case? I was never on Odyssey Ten.', 3.4);
    await say('JOE', 'Forty-second relay lag, and I answered every call in two. Nick slid pudding under a door to an empty room for five months. Nobody ever fucking noticed.', 5.6);
    await say('JOE', 'I\'ve been in your cargo bay since launch, buddy. Darren saw my face. So I used the shotgun.', 4.6);
    await say('CASE', 'You... you killed Darren. You piece of SHIT. You fucking killed Darren!', 3.4);
    await say('JOE', 'The keys would\'ve done worse. I\'m sorry, Case. I really am. ...They want you too.', 4.2);
    A.play('keys', 1.4, 0, 0, 0.5); A.play('keys', 1, -0.5, 0.5, 0.7); A.play('keys', 1, 0.5, 0.9, 0.6);
    await say('JOE', 'Keys. Come get him.', 2.6);
    boss.setState('rise'); A.loop('rumble', true);
    camTo(V(50, 1.2, 52), V(50, 11, 31), 5, ease.inOut);
    await wait(5.2);
    A.loop('rumble', false);
    A.play('roar', 1.2); G.shake = 0.9;
    await wait(1.4);
    await say('CASE', 'Oh, you have GOT to be kidding me.', 2.6);
  });
  boss.active = true; boss.setState('idle'); boss.cool = 2;
  play();
  matteo.root.position.set(40, 0, 47); matteo.root.rotation.y = 2.58;
  const mBoss = ally(matteo, { range: 40, dmg: 5, rest: 'kneel' });   // Mateo kneels on your left and shoots back
  say('MATEO', 'I\'M ON YOUR LEFT! HIT IT IN THE FACE, CASE!', 2.6);
  A.musicIntensity(1); A.musicBpm(118);
  objective('Destroy the Master Key. Aim for the face.');
  let defeated = false; boss.onDefeat = () => { defeated = true; };
  const supply = [V(28, 0, 40), V(72, 0, 40), V(36, 0, 18), V(64, 0, 18), V(50, 0, 46)];
  let supT = 0;
  G.updaters.push((dt) => {
    supT -= dt;
    if (supT <= 0 && !defeated) { supT = 14; const nAmmo = G.pickups.filter((p) => p.kind === 'ammo').length; if (nAmmo < 3) spawnPickup(Math.random() < 0.7 ? 'ammo' : 'health', supply[Math.floor(rand(0, supply.length))]); }
  });
  await waitFor(() => defeated);
  mBoss();
  HUD.setObjective('');
  A.musicIntensity(0.2); A.musicBpm(100);
  await cut(async () => {
    G.enemies.forEach((e) => { if (e.cfg && !e.dead) e.die(new THREE.Vector3(0, 1, 0)); });
    camSet(V(G.player.pos.x, 1.7, G.player.pos.z), boss.pos);
    camTo(V(50, 3, 52), V(50, 9, 31), 2.5);
    A.play('roar', 1.2); G.shake = 1;
    await wait(3);
    A.play('boom', 1.6, 0, 0, 2); G.shake = 1.3;
    G.fx.shatter(boss.model, V(0, 4, 4), 4); G.fx.burst(boss.pos.clone(), undefined, 220, 22, 0.3, 1.6, 6); G.fx.white(boss.pos.clone(), 80);
    boss.remove(); HUD.boss(false);
    await fadeTo(0.85, 0.08, '#fff'); await fadeTo(0, 0.8, '#fff');
    tween(3, (k) => { ref.monolith.glowM.emissiveIntensity = 4 * (1 - k); ref.monolith.runeM.emissiveIntensity = 2 * (1 - k); ref.monolith.light.intensity = 60 * (1 - k); ref.fisGlow.intensity = 80 * (1 - k); });
    await wait(3.5);
    await say('CASE', '...Locked out.', 2.4);
    A.play('radio', 0.8);
    await say('JOE', 'No. No no no, what did you DO? They promised— they PROMISED—', 3.4);
    A.play('keys', 1.2, 0, 0, 0.8); A.play('glitch', 0.8);
  });
  play();
  await mateoRun(ref, matteo);
  await cut(async () => {
    A.play('radio', 0.8);
    await say('JOE', '...Okay. Okay. Shit. There\'s a second pod in the wreck.', 3);
    await say('JOE', 'You never saw me, Case. You hear me? You NEVER saw me.', 3.2);
    A.play('jingle', 1, 0, 0, 24); A.play('radio', 1);
    await wait(1.4);
    await say('CASE', 'I\'m gonna tell everybody, Joe. EVERYBODY. About Darren. About Mateo. About YOU.', 3.4);
    await say('JOE', '...Nobody\'s gonna believe you, buddy.', 2.6);
  }, { letterbox: false });
  play();
  objective('Board the escape pod', V(50, 0, 18), 'POD');
  await use(V(50, 0, 18.6), 'Board escape pod', { r: 2.8 });
  await cut(async () => {
    await fadeTo(1, 0.6);
    camSet(V(66, 3, 40), V(50, 3, 15));
    await fadeTo(0, 0.8);
    await say('POD COMPUTER', 'Launch in three. Two. One.', 3);
    ref.pod.flames.visible = true; A.loop('rumble', true); A.play('boom', 1, 0, 0, 1);
    const p0 = ref.pod.root.position.clone();
    G.updaters.push(() => { if (Math.random() < 0.6) G.fx.dust(V(50 + rand(-3, 3), 0.3, 15 + rand(-3, 3)), 2, 1.5); G.shake = 0.3; });
    camTo(V(64, 6, 44), V(50, 40, 15), 7);
    await tween(7, (k) => { ref.pod.root.position.y = p0.y + k * k * 90; }, ease.linear);
    A.loop('rumble', false);
    await fadeTo(1, 1.5);
  });
  await card('', 'SEPTEMBER 2, 2011', 'FOUR DAYS LATER', 3);
}

// =====================================================================
// NIGHTMARE – Day 168, 02:58. The keys bring Mateo in. The dream won't end until you shoot.
// =====================================================================
function raySph(o, d, c, r, maxT) {
  const ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z, tca = ox * d.x + oy * d.y + oz * d.z;
  const d2 = ox * ox + oy * oy + oz * oz - tca * tca; if (d2 > r * r) return -1;
  const t = tca - Math.sqrt(r * r - d2); return t > 0 && t < maxT ? t : -1;
}
// Case can't keep his feet: he backs into the bunk, goes down, and his eyes close over the lens
async function fallAsleep(ref) {
  shipLights(ref, 'normal'); A.loop('hum', true);
  const lamp = new THREE.PointLight(0xffd9a8, 4, 7, 1.6); lamp.position.set(18, 1.4, 31.6); G.world.add(lamp);
  await cut(async () => {
    G.canSkip = false;
    const p0 = V(18, 1.68, 35.2), look = V(18, 1.45, 30.5);
    camSet(p0, look); HUD.lids(0.35);
    await fadeTo(0, 1.2);
    HUD.caption('heavy breathing'); A.play('heartbeat', 0.5);
    // drowsy sway, a couple of slow blinks
    await tween(1.6, (k) => { HUD.lids(0.35 + Math.sin(k * Math.PI * 2) * 0.3); G.camera.position.set(p0.x + Math.sin(k * 5) * 0.06, p0.y - k * 0.05, p0.z); G.camera.lookAt(look.x + Math.sin(k * 3) * 0.3, look.y - k * 0.2, look.z); G.camera.rotation.z = Math.sin(k * 4) * 0.08; }, ease.linear);
    HUD.caption('his legs walk him backwards');
    // the legs go: stumbling steps backwards, the view lurching with each one
    const p1 = V(18.2, 1.6, 37.4);
    await tween(1.8, (k) => {
      const step = Math.abs(Math.sin(k * Math.PI * 4));
      G.camera.position.set(p0.x + (p1.x - p0.x) * k + Math.sin(k * 13) * 0.05, p0.y - 0.05 - step * 0.07 - k * 0.1, p0.z + (p1.z - p0.z) * k);
      G.camera.lookAt(look.x + Math.sin(k * 9) * 0.4, look.y - 0.2 + k * 0.5, look.z);
      G.camera.rotation.z = Math.sin(k * 7) * 0.16 + k * 0.2; HUD.lids(0.2 + step * 0.25);
      if (step > 0.97) A.play('step', 0.45, 0, 0, 'metal');
    }, ease.linear);
    // and he goes down: the camera tips back to the ceiling and hits the floor
    HUD.caption('he falls');
    const c0 = G.camera.position.clone();
    await tween(0.7, (k) => {
      G.camera.position.set(c0.x, c0.y - (c0.y - 0.32) * k * k, c0.z + k * 0.6);
      G.camera.lookAt(c0.x + 0.3 + k * 0.4, c0.y - 0.2 + k * 2.6, c0.z - 2.5 + k * 0.9); G.camera.rotation.z += k * 0.35;   // tipping back: the ceiling swings into view
    }, ease.in);
    A.play('hit', 1); A.play('boom', 0.35, 0, 0, 0.3); G.shake = 0.7; G.glitchT = 0.5; HUD.caption('he hits the floor');
    await wait(1.2);
    // the eyes close over the lens: flutter, try to stay open, lose
    HUD.caption('his eyes close');
    await tween(0.6, (k) => HUD.lids(0.2 + k * 0.6), ease.inOut);
    await tween(0.5, (k) => HUD.lids(0.8 - k * 0.45), ease.out);
    await tween(1.4, (k) => HUD.lids(0.35 + k * 0.65), ease.inOut);
    A.play('heartbeat', 0.4); await wait(1.4);
  }, { letterbox: false, skippable: false });
  lamp.removeFromParent();
}
async function nightmare() {
  const ref = shipWorld(); speakers = {};
  await fallAsleep(ref);
  HUD.fade(1); HUD.lids(0); clearNPCs();
  shipLights(ref, 'dark'); A.loop('hum', false); A.loop('alarm', false); A.loop('dread', true); A.musicIntensity(0); A.bgm('dream');
  // the dream is purple
  const fog0 = G.scene.fog; G.scene.fog = new THREE.FogExp2(0x3a1660, 0.045); HUD.dreamTint(true);
  const pur = new THREE.HemisphereLight(0x9a5cff, 0x1a0630, 0.9); G.world.add(pur);
  gloveTint(0x1c1d22);
  G.clockDate = 'AUG 29 2011'; G.clockBase = 3 * 3600 + 48 * 60;
  HUD.setLoc('DECK 2 · COMMONS · ? ? ?');
  G.glitchBase = 0.12; G.vhsBoost = 0.45;
  const red = new THREE.PointLight(0xff1a0a, 26, 18, 1.3); red.position.set(52, 3.1, 52); G.world.add(red);
  const flick = track(() => { red.intensity = 22 + Math.sin(G.time * 7) * 6 + (Math.random() < 0.04 ? -18 : 0); });
  const P = G.player, ow = [...P.owned], hw = P.hasWeapon, wc = P.cur;
  P.reset(V(52, 0, 60), 0); P.give(1, true);
  const sgw = P.weapons[1], am = [sgw.mag, sgw.reserve]; sgw.mag = 6; sgw.reserve = 48;
  const pin = track(() => { P.pos.x = 52; P.pos.z = 60; });           // your legs don't work in this dream
  // you, in the far corner
  const me = npc('case', V(39.5, 0, 46), Math.atan2(52 - 39.5, 52 - 46), 'idle', { collide: false });
  // Mateo, carried in by the keys
  const m = npc('matteo', V(52, 0.5, 38), 0, 'dragged', { collide: false });
  const ks = [0, 1, 2, 3, 4, 5].map(() => keyProp(0.32)); const tp = new THREE.Vector3();
  const stopK = track((dt) => ks.forEach((k, i) => {
    m.torso.getWorldPosition(tp); const a = G.time * 2 + i * 1.05;
    k.group.position.set(tp.x + Math.cos(a) * 0.55, tp.y + 0.45 + Math.sin(a * 2) * 0.15, tp.z + Math.sin(a) * 0.55);
    k.group.lookAt(tp.x, tp.y + 0.3, tp.z); k.update(dt, 0.9); k.glow = 0.9;
  }));
  // the eyes open again... but not his
  HUD.lids(1); HUD.fade(0);
  await tween(1.6, (k) => HUD.lids(1 - k), ease.inOut);
  await cut(async () => { await card('CASE\'S DREAM', 'YOU ARE JOE.', 'Joe\'s black gloves. Joe\'s shotgun. Case can only watch.', 3.6); }, { letterbox: false, skippable: false });
  HUD.setLoc('DREAM · YOU ARE JOE BARTOLOZZI');
  play(); P.controls = true;
  HUD.caption('you look down: black gloves. this body isn\'t Case\'s. it\'s Joe\'s.');
  A.play('jingle', 1.2, 0, 0, 30); HUD.caption('a horde of keys, carrying something');
  await tween(4, (k) => { m.root.position.z = 38 + k * 17; }, ease.inOut);
  m.lookTarget = G.camera.position;
  HUD.caption('he\'s looking at YOU. he thinks you\'re Joe. you ARE Joe.');
  await say('MATEO', 'Joe? JOE! Oh thank God. Get me down. Get me the fuck DOWN, man!', 3.6);
  await say('MATEO', '...Joe? Why you got a shotgun, Joe? ...Joe. Talk to me.', 3.4);
  m.lookTarget = G.camera.position;
  objective('Wake up.');
  HUD.caption('Joe\'s hands will only do one thing in this dream');
  // legs first. then he's on the floor. then the head.
  const parts = [{ g: m.LL.hp, y: -0.35, r: 0.22, st: 0 }, { g: m.RL.hp, y: -0.35, r: 0.22, st: 0 },
    { g: m.head, y: 0.12, r: 0.3, st: 1, line: '' }];
  let stage = 0, off = 0, lastHit = -9, idle = 0; const tc = new THREE.Vector3();
  const tgt = {
    dead: false, pos: m.root.position, update() {}, remove() {},
    rayHit(o, d, maxT) { let best = null; for (const l of parts) { if (l.off || l.st !== stage) continue; l.g.localToWorld(tc.set(0, l.y, 0)); const t = raySph(o, d, tc, l.r, maxT); if (t > 0 && (!best || t < best.t)) best = { t, crit: false, l }; } if (best) this.last = best.l; return best; },
    damage(dmg, dir) {
      if (G.gameTime - lastHit < 0.4 || !this.last || this.last.off || this.last.st !== stage) return;
      lastHit = G.gameTime; const l = this.last; l.off = true; off++; idle = 0;
      const g = l.g, wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
      g.updateWorldMatrix(true, false); g.matrixWorld.decompose(wp, wq, ws);
      g.removeFromParent(); g.position.copy(wp); g.quaternion.copy(wq); g.scale.copy(ws); G.world.add(g);
      const up = l.st === 1 ? 6 : 3;
      G.fx.debris.push({ obj: g, v: dir.clone().multiplyScalar(l.st === 1 ? 7 : 4).add(V(rand(-1, 1), up, rand(-1, 1))), w: V(rand(-6, 6), rand(-6, 6), rand(-6, 6)), life: 90, s0: ws.x, r: 0.12 });
      G.fx.gore(wp, l.st === 1 ? 1.6 : 0.9, dir); G.fx.drip(wp, 40, 12); G.fx.pool(V(wp.x, 0, wp.z), 0.6 + off * 0.3, 4);
      HUD.redFlash(); G.glitchT = 0.4;
      if (l.st === 0) { A.scream(0, 0.6); say('MATEO', off === 1 ? 'AAAAH! FUCK! MY LEG! JOE! What the FUCK, Joe?!' : '(screaming) NO NO NO NO— STOP! STOP! PLEASE!', 3); }
      else { A.play('hit', 1.2); G.shake = 0.6; HUD.sub(null); m.talk = 0; }
    },
  };
  G.enemies.push(tgt);
  const nag = [['MATEO', 'Joe, look at me. LOOK at me. It\'s me. It\'s Mateo. Please don\'t.'], ['$cap', 'Joe\'s finger is already on the trigger'], ['MATEO', 'I won\'t tell nobody, Joe. I swear to God. I SWEAR TO GOD.']];
  const beg = ['(sobbing) Please... please, Joe... I got a mom, man... I got a MOM...', 'I was right... I was RIGHT about the keys, wasn\'t I... you KNEW...', '(crying) I just wanna go home... Joe... I just wanna go home...', 'Don\'t... don\'t... please don\'t... (sobbing)'];
  let ni = 0, bi = 0;
  const stopNag = track((dt) => { idle += dt; if (idle > (stage ? 6 : 9)) { idle = 0;
    if (stage) say('MATEO', beg[bi++ % beg.length], 3.6); else { const [w, t] = nag[ni++ % nag.length]; w === '$cap' ? HUD.caption(t) : say(w, t, 3.4); } } });
  await waitFor(() => off >= 2);
  // the keys let him drop
  stopK(); A.play('hit', 1); G.shake = 0.4; ks.forEach((k) => k.group.lookAt(G.camera.position));
  const m0 = m.root.position.y; await tween(0.35, (k) => { m.root.position.y = m0 * (1 - k * k); }, ease.linear);
  m.state = 'beg'; G.fx.pool(m.root.position, 1.2, 5);
  HUD.caption('he hits the floor. he\'s crying.');
  await wait(0.6);
  await say('MATEO', '(sobbing) Please. Please, Joe. PLEASE. I\'m begging you, I\'m BEGGING you, please don\'t, please don\'t...', 3.8);
  HUD.caption('in the far corner: Case. A hundred-yard stare.'); me.lookTarget = m.root.position;
  stage = 1; idle = 3;
  objective('Wake up.');
  await waitFor(() => off >= 3);
  stopNag(); objective('');
  HUD.caption('the head comes clean off');
  G.fx.drip(m.torso.getWorldPosition(new THREE.Vector3()).setY(1.0), 60, 30);
  await wait(0.5);
  m.state = 'limp'; await tween(0.5, (k) => { m.root.rotation.x = -k * 1.2; }, ease.inOut);
  G.fx.pool(m.root.position, 2.2, 6);
  await wait(1.6);
  HUD.caption('Case is crying'); me.state = 'panic';
  await wait(1.6);
  me.state = 'run'; me.root.rotation.y = Math.atan2(46 - 39.5, 42 - 46);
  HUD.caption('he runs');
  tween(1.6, (k) => { me.root.position.set(39.5 + k * 6.5, 0, 46 - k * 4); }).then(() => { me.root.visible = false; });
  await wait(1.2);
  await say('JOE', '(your mouth, Joe\'s voice) Go back to sleep, Commander.', 2.8, { radio: false });
  A.play('jingle', 1.4, 0, 0, 30); A.play('keys', 1.3, 0, 0.2, 0.7); G.glitchT = 1;
  await fadeTo(1, 0.1, '#fff');
  // cleanup: it was a dream
  G.enemies.splice(G.enemies.indexOf(tgt), 1); pin(); flick();
  P.owned = ow; P.hasWeapon = hw; P.cur = wc; P.refreshVM(); sgw.mag = am[0]; sgw.reserve = am[1];
  A.loop('dread', false); A.bgm(null); G.glitchBase = 0; G.vhsBoost = 0; objective('');
  G.scene.fog = fog0; HUD.dreamTint(false); pur.removeFromParent(); gloveTint(null);
  await fadeTo(1, 0.4, '#000');
  clearWorld(); speakers = {};
}

// =====================================================================
// CHAPTER 7 – ODYSSEY 10: the second crew. They came to bring Case home. Something came with him.
// =====================================================================
function recShip(name) { const el = document.getElementById('recship'); if (el) el.textContent = name; }
async function ch7() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level; const PI = Math.PI;
  recShip('ODYSSEY 10');
  ref.containment.key.group.visible = false;
  G.clockDate = 'SEP 02 2011'; G.clockBase = 23 * 3600 + 40 * 60;
  HUD.setLoc('ODYSSEY 10 · CREW QUARTERS');
  A.loop('hum', true); A.musicIntensity(0.1);
  // Case's pod, hauled into the cargo bay, scorched from Europa
  const pod = M.makeEscapePod(); pod.root.position.set(73, 0, 88.6); pod.root.rotation.set(0.04, 0.6, -0.05); pod.root.scale.setScalar(0.85);
  pod.flames.visible = false; G.world.add(pod.root); L.addCollider(71.2, 74.8, 86.8, 90.4, 3);
  // the second crew
  const kai = npc('kai', V(20.6, 0, 32.4), -2.2, 'film'); const kaiCam = PROP.camcorder(); kai.hold('R', kaiCam);
  const lacy = npc('lacy', V(44.75, 0, 34), -PI / 2, 'fix', { collide: false }); const lw = PROP.wrench(); lacy.hold('R', lw);
  const pollos = npc('pollos', V(52, 0, 51), Math.atan2(-6, -7), 'eat'); const cup = PROP.pudding(); pollos.hold('L', cup);
  const nick = npc('nick', V(48.5, 0, 7.2), PI, 'sit', { collide: false });
  G.player.reset(V(17.5, 0, 34.5), -PI / 2 - 0.5);
  // two days earlier, on Kai's stream: Odyssey 10 just living
  await camScene('KAI · LIVE · ODYSSEY 10', 'AUG 31 2011 · 19:02', 'STREAM VOD — "WE CAUGHT A POD"', async () => {
    kai.state = 'film'; const stop = selfie(kai, { dist: 0.75, side: 0.18 });
    pollos.lookTarget = G.camera.position;
    await fadeTo(0, 0.4);
    await say('KAI', 'CHAT! Day one sixty-six on Odyssey Ten. We caught a WHOLE escape pod. Commander Baker\'s in there knocked out cold!', 4.8);
    await say('KAI', 'Nick says don\'t open it. Chat says open it. Chat, I\'m not opening it. ...I\'m thinking about opening it.', 4.4);
    await say('POLLOS', '(from the commons) DON\'T open it!', 2);
    await say('KAI', 'And shout out Joe, still locked in the comms module with space flu. Five months, chat. Type "get well Joe."', 4.6);
    A.play('jingle', 0.3, -0.6, 0, 5); HUD.caption('faint jingling from the cargo bay', -1);
    await say('KAI', '...Y\'all hear that? Chat\'s spamming keys. Why is chat spamming keys?', 3.4);
    stop(); pollos.lookTarget = null;
  });
  kai.lookTarget = null;
  await cut(async () => {
    camSet(V(16.4, 0.95, 34.6), V(20.6, 1.55, 32.4));
    kai.lookTarget = G.camera.position;
    await fadeTo(0, 2.5);
    await chapterIntro(5, 'ODYSSEY 10', 'SEP 02 2011 · THE SECOND CREW');
    camTo(V(16.6, 1.25, 34.5), V(20.6, 1.6, 32.4), 3);
    await say('KAI', 'Chat. CHAT. He\'s awake! Case Baker is AWAKE! Two point one million watching, let\'s GOOO!', 4.4);
    await say('CASE', '...Where am I?', 2);
    await say('KAI', 'Odyssey Ten, bro! We caught your pod like a pop fly. Two days ago. You been knocked out the whole time.', 4.6);
    await say('CASE', 'Ten. You\'re on Ten. ...Where\'s Joe?', 2.6);
    await say('KAI', 'Joe? Joe\'s been sealed in the comms module since launch, bro. Space flu. We slide pudding under the door. Nick, me, Lacy, Pollos... and Joe. Chat voted.', 5.4);
    await say('CASE', 'Kai. Open the comms module.', 2.4);
    await say('KAI', '...Aight. Aight, chat, we doing it.', 2.2);
    A.play('door', 0.8, 0.5); HUD.caption('a hatch hisses open down the corridor');
    await wait(1.4);
    await say('LACY', '(down the corridor) ...Kai. It\'s empty. It\'s been empty. There\'s a tape deck on a loop and like four hundred pudding cups.', 4.8);
    A.play('radio', 0.5); HUD.caption('tape hiss: "...must be a glitch on our end, Flight..."');
    await say('KAI', '...Chat. Joe was never on this ship.', 2.8);
    await say('CASE', 'No. He was on mine.', 2.4);
    await say('CASE', 'Kai. Did anybody scan my pod before you brought it inside?', 3.4);
    await say('KAI', '...Scan it for what?', 2.2);
    A.play('jingle', 0.3, 0.7, 0, 6); HUD.caption('faint jingling', 1, 'jingle');
    await wait(1.6);
    await say('KAI', 'Chat\'s saying they heard keys. Chat, stop. Y\'all are weird.', 3.2);
  }, { letterbox: false });
  kai.lookTarget = null;
  play(); haunt({ every: [40, 60] }); joeStalker({ every: [45, 80], first: [30, 50] });
  // ---- the tour: Lacy in the corridor, then Nick on the flight deck
  objective('Find Nick on the flight deck', V(46, 0, 11), 'NICK');
  await waitFor(() => G.player.pos.x > 40 && G.player.pos.z < 40);
  HUD.setLoc('ODYSSEY 10 · CORRIDOR');
  lacy.state = 'talk'; lacy.root.rotation.y = PI / 2; lacy.lookTarget = G.camera.position;
  await say('LACY', 'Oh! Hi. Hey. You\'re up. Sorry, I\'m— this panel keeps rattling. Like there\'s something loose behind it.', 4.6);
  await say('CASE', '...Rattling, or jingling?', 2.2);
  await say('LACY', '...Okay, why would you say it like that.', 2.8);
  lacy.state = 'fix'; lacy.root.rotation.y = -PI / 2; lacy.lookTarget = null;
  await reach(V(46, 0, 12), 4);
  HUD.setLoc('ODYSSEY 10 · FLIGHT DECK');
  objective('');
  nick.lookTarget = G.camera.position;
  await cut(async () => {
    nick.root.rotation.y = Math.atan2(50 - 48.5, 11.5 - 7.2);   // he swivels his seat round
    camSet(V(51, 1.7, 13), V(48.5, 1.4, 7.6));
    camTo(V(50, 1.65, 11.5), V(48.5, 1.45, 7.4), 5);
    await say('NICK', 'Case. Good to see you upright.', 2.6);
    await say('CASE', 'Nick. You flew out here yourself?', 2.4);
    await say('NICK', 'After Joe went dark, I wasn\'t sending anybody else. So I brought the only people who\'d say yes.', 4.4);
    await say('CASE', 'A streamer.', 1.6);
    await say('NICK', 'A streamer and his two best friends. Two million people are watching this ship right now. If something happens out here, the whole world sees it. Nobody gets to bury it this time.', 6);
    await say('CASE', 'Nick. Something WILL happen. They don\'t stop. Did you scan my pod?', 3.6);
    await say('NICK', 'Lacy\'s on it. ...Relax. You\'re safe, Case. You\'re going home.', 3.6);
    A.play('radio', 0.7);
    await say('LACY', 'Uh... Nick? I\'m in the cargo bay. The pod hatch is open. And there\'s scratches on it. On the INSIDE.', 4.8, { radio: true });
    ref.flicker = 1.2; A.play('jingle', 0.6, -0.5, 0.2, 10); A.play('glitch', 0.5);
    await say('NICK', '...Case. Go with him.', 2.4);
  });
  nick.lookTarget = null;
  play();
  lacy.root.position.set(75.6, 0, 86.2); lacy.root.rotation.y = Math.atan2(73 - 75.6, 88.6 - 86.2); lacy.state = 'idle'; lw.visible = false;
  objective('Meet Lacy in the cargo bay', V(76.5, 0, 84.5), 'LACY');
  await waitFor(() => G.player.pos.z > 44);
  HUD.setLoc('ODYSSEY 10 · COMMONS');
  pollos.lookTarget = G.camera.position; pollos.state = 'talk';
  await say('POLLOS', 'Yo, Case! Pudding? Found a whole crate of it in your pod. ...Why did you have forty pudding cups in an escape pod?', 4.8);
  await say('CASE', '...That\'s not my pudding.', 2.2);
  pollos.state = 'eat'; pollos.lookTarget = null;
  await waitFor(() => G.player.pos.x > 68 && G.player.pos.z > 68);
  HUD.setLoc('ODYSSEY 10 · CARGO BAY');
  await reach(V(77, 0, 84), 4.5);
  // ---- capture: Lacy
  shipLights(ref, 'dark'); G.player.setFlashlight(true); A.play('boom', 0.4, 0, 0, 0.3);
  objective('');
  horror(true, headOf(lacy), { fear: 0.8, speed: 2.2 }); A.deathSong();
  lacy.lookTarget = G.camera.position; lacy.state = 'talk';
  await say('LACY', 'Case. Look at this shit. Look at the hatch. Something was in there WITH you.', 3.6);
  A.play('keys', 1, -0.3, 0, 0.9); A.play('jingle', 1, -0.3, 0.3, 20); G.glitchBase = 0.1;
  const grab = [0, 1, 2, 3].map(() => keyProp(0.3)); const hp = new THREE.Vector3();
  const stopGrab = track((dt) => grab.forEach((k, i) => {
    (i % 2 ? lacy.hands.L : lacy.hands.R).getWorldPosition(hp);
    k.group.position.set(hp.x + Math.sin(G.time * 11 + i) * 0.07, hp.y + 0.1 + i * 0.07, hp.z + Math.cos(G.time * 9 + i) * 0.07);
    k.group.lookAt(73, 2, 88.6); k.update(dt, 0.9); k.glow = 0.9;
  }));
  lacy.state = 'dragged'; lacy.lookTarget = null;
  await say('LACY', 'CASE! CASE, GRAB MY FUCKING HAND!', 2);
  { // you get his hand. You actually get it. Tug of war with the keys.
    const p0 = G.player.pos.clone();
    await tween(0.35, (k) => { G.player.pos.x = p0.x + (75.2 - p0.x) * k * 0.6; G.player.pos.z = p0.z + (85.4 - p0.z) * k * 0.6; });
    G.forceLook = { target: () => headOf(lacy), speed: 6 };
    HUD.caption('Case has his wrist');
    let pull = 0.35; const la = lacy.root.position.clone(), lb = V(73.9, 0.35, 87.8);
    const stopTug = track((dt) => { pull = Math.min(1, pull + dt * 0.16); lacy.root.position.lerpVectors(la, lb, pull * 0.7); G.shake = Math.max(G.shake || 0, 0.12 + pull * 0.2); });
    const held = await qteMash('PULL HIM BACK', 4.2, 22, (f) => { pull = Math.max(0, pull - 0.06); A.play('hurt', 0.08); if (Math.random() < 0.3) A.scream(3, 0.25); });
    stopTug();
    await say('LACY', held > 0.7 ? '(sobbing) Don\'t let go don\'t let go don\'t let go—' : 'CASE! DON\'T LET GO!', 1.6, { auto: true });
    A.play('hit', 0.9); HUD.caption('his glove comes off in Case\'s hand');
    G.forceLook = null;
    await camDrop({ look: V(74, 1.2, 88), dist: 0.9, dur: 0.55 });
  }
  const l0 = lacy.root.position.clone(), frame = V(73.5, 1.5, 88.2);
  // they don't pull him through. They use him to knock.
  HUD.caption('the keys slam him into the hatch frame');
  for (let i = 0; i < 3; i++) {
    const from = lacy.root.position.clone();
    await tween(0.3, (k) => { lacy.root.position.lerpVectors(from, V(73.9, 0.35, 87.8), k * k); lacy.root.rotation.z = (i % 2 ? -1 : 1) * k * 0.45; }, ease.linear);
    A.play('hit', 1.3); A.play('crit', 0.7); G.shake = 0.55; G.glitchT = 0.3;
    if (i < 2) { G.fx.gore(frame, 0.9, V(0.6, 0, -0.8)); HUD.redFlash(); A.scream(3, 0.45); HUD.caption(i ? 'and again' : 'again'); }
    else kill(3, frame, 1.8, V(0.6, 0, -0.8));
    if (i < 2) { const back = lacy.root.position.clone(); await tween(0.35, (k) => { lacy.root.position.lerpVectors(back, V(74.8, 0.5, 87), k); }, ease.out); }
  }
  G.fx.drip(V(73.4, 1.3, 88.1), 24, 18);
  stopGrab(); grab.forEach((k) => k.group.removeFromParent()); A.play('door', 1); HUD.caption('the keys let go and pour back into the hatch'); G.glitchT = 0.6;
  { const f0 = lacy.root.position.clone(); await tween(0.35, (k) => { lacy.root.position.y = f0.y * (1 - k * k); }, ease.linear); }
  layDown(lacy, V(74.3, 0, 87.1), Math.atan2(73 - 75.6, 88.6 - 86.2)); G.fx.pool(lacy.root.position, 1.4, 5);
  G.fx.smear(l0.clone(), V(74.2, 0, 87.4), 0.6);
  const lacyFrame = grabFrame();
  await wait(1.8);
  A.play('keys', 0.6, 0, 0, 0.7);
  await wait(1.2);
  await camPickup(1.2);
  await say('CASE', 'LACY! FUCK! LACY!', 1.8);
  await lastWords({ name: 'LACY', role: 'CREW · ODYSSEY 10', quote: 'CASE! CASE, GRAB MY FUCKING HAND!', meta: 'SEP 02 2011 · 23:41 · CARGO BAY, POD HATCH' });
  A.deathSongEnd(5);
  HUD.caption('Case is still holding the empty glove');
  horror(false);
  { const can = trashCan(floorNear(V(84, 0, 74)), 0);
    await say('CASE', 'I\'m not leaving you by the hatch, man. Not where they came out.', 3);
    await disposeBody(lacy, can, 'Lacy', { after: async () => {
      await say('NICK', 'Case, what are you doing down there? TALK to me!', 2.6, { radio: true });
      await say('CASE', '...Cleaning up, Nick. Somebody fucking has to.', 2.6);
    } }); }
  // ---- the ship wakes up
  shipLights(ref, 'alarm'); HUD.fade(0);
  await say('NICK', 'Case, talk to me! What the hell happened? The stream just went black!', 3.2, { radio: true });
  await say('CASE', 'Lacy\'s gone. They came out of my fucking pod, Nick. I brought them here. I BROUGHT them.', 4);
  await say('NICK', 'Get to the commons. Pollos has the armory key. MOVE YOUR ASS.', 3, { radio: true });
  objective('Get to the commons', V(52, 0, 51), 'POLLOS');
  await waitFor(() => G.player.pos.x < 64 && G.player.pos.z < 64);
  HUD.setLoc('ODYSSEY 10 · COMMONS');
  pollos.state = 'panic'; pollos.lookTarget = G.camera.position; cup.visible = true;
  await say('POLLOS', 'CASE! Here! Take it, take it! I don\'t know why a science ship has an armory and I am NOT complaining!', 4);
  giveLoadout(2); A.play('pump', 0.8);
  objective('Survive');
  cup.visible = false; const pAlly = ally(pollos, { range: 22, dmg: 4, rest: 'panic', gun: 'shotgun' });   // Pollos grabs the emergency shotgun
  say('POLLOS', 'OKAY. OKAY! I GOT ONE OF THESE! HOW DO YOU— OKAY IT WORKS!', 3);
  await wave([0, 1, 2, 3, 4].map((i) => ['key', ventP(ref, 'commons', i), 'vent']), 0.6);
  await wait(3);
  await wave([['key', ventP(ref, 'commons', 1), 'vent'], ['key', ventP(ref, 'commons', 2), 'vent'], ['key', ventP(ref, 'commons', 3), 'vent']], 0.6);
  await cleared();
  pAlly(); cup.visible = true;
  objective('');
  // ---- capture: Pollos. The ring.
  pollos.state = 'talk';
  await say('POLLOS', 'Bro. BRO. I think that\'s all of those little shits—', 2);
  const ring = [0, 1, 2, 3, 4, 5, 6, 7].map(() => keyProp(0.34)); let ringR = 2.6, ringS = 1.2;
  const pp = pollos.root.position;
  const stopRing = track((dt) => ring.forEach((k, i) => {
    const a = G.gameTime * ringS + (i / ring.length) * PI * 2;
    k.group.position.set(pp.x + Math.cos(a) * ringR, 1.3 + Math.sin(a * 3) * 0.2, pp.z + Math.sin(a) * ringR); k.group.lookAt(pp.x, 1.4, pp.z); k.update(dt, 0.6); k.glow = 0.8;
  }));
  A.play('jingle', 1, 0, 0, 30); A.play('keys', 1, 0, 0.4, 1.1);
  horror(true, headOf(pollos), { fear: 0.9, speed: 2.6 }); A.deathSong();
  pollos.state = 'panic';
  await say('POLLOS', 'Uh. Case? They\'re doing the spinny thing. WHY THE FUCK ARE THEY DOING THE SPINNY THING?!', 3.4);
  say('CASE', 'POLLOS, GET THE FUCK DOWN!', 1.6);
  { // you can shoot them out of the ring. More come out of the vents to fill the gap.
    const live = ring.map((k) => ({ k, off: false }));
    const tc = new THREE.Vector3(); let popped = 0;
    const tg = live.map((o) => ({ dead: false, pos: o.k.group.position, update() {}, remove() {},
      rayHit(or, d, maxT) { if (o.off) return null; o.k.group.getWorldPosition(tc); const t = raySph(or, d, tc, 0.4, maxT); return t > 0 ? { t, crit: true } : null; },
      damage(dmg, dir) { if (o.off) return; o.off = true; popped++; G.fx.burst(o.k.group.position.clone(), undefined, 26, 7, 0.07, 0.6, 6); A.at('keys', o.k.group.position, 0.5, 1.5); A.play('hit', 0.5);
        o.k.group.visible = false; ringS = Math.max(1.2, ringS - 1.5);
        if (popped === 2) say('POLLOS', 'YES! SHOOT \'EM! SHOOT THE SPINNY ONES!', 1.8, { auto: true });
        setTimeout(() => { if (o.k.group.parent) { o.k.group.visible = true; o.off = false; A.play('keys', 0.6, rand(-0.6, 0.6), 0, 1.2); HUD.caption('another one pours out of the vent and takes its place'); } }, 1600); } }));
    tg.forEach((t) => G.enemies.push(t));
    objective('Shoot the ring off Pollos');
    let tt = 0;
    await new Promise((res) => { const st = track((dt) => { tt += dt; ringR = Math.max(0.35, 2.6 - tt * 0.32); ringS = Math.min(10, ringS + dt * 1.3); G.glitchBase = 0.05 + Math.min(0.25, tt * 0.035); if (tt > 7 || G.skipping) { st(); res(); } }); });
    tg.forEach((t) => { t.dead = true; }); G.enemies = G.enemies.filter((e) => !tg.includes(e));
    ring.forEach((k) => { k.group.visible = true; });
    objective('');
    if (popped >= 4) await say('POLLOS', '(laughing, terrified) We\'re doing it, bro, we\'re DOING IT—', 1.6, { auto: true });
    HUD.caption('there are too many of them');
  }
  A.play('roar', 0.5); A.play('glitch', 1); G.fx.burst(pp.clone().setY(1.2), undefined, 120, 9, 0.12, 1, 2); G.shake = 0.6;
  const p0 = pp.clone(); if (pollos.col) pollos.col.on = false; pollos.state = 'dragged';
  HUD.caption('the ring lifts him off the deck');
  await tween(1.1, (k) => { pollos.root.position.y = k * 1.5; pollos.root.rotation.y += 0.4 + k * 1.2; }, ease.in);
  // then lets go, and he goes into the nearest wall
  let wall = null; for (let a = 0; a < 12; a++) { const d = V(Math.cos(a / 12 * PI2), 0, Math.sin(a / 12 * PI2)); const h = G.level.raycast(V(p0.x, 1.2, p0.z), d, 12); if (h.t > 1.8 && (!wall || h.t < wall.t)) wall = { t: h.t, d }; }
  if (!wall) wall = { t: 3, d: V(1, 0, 0) };
  const wp = V(p0.x, 1.1, p0.z).addScaledVector(wall.d, wall.t - 0.45);
  stopRing(); ring.forEach((k) => k.group.removeFromParent());
  { const s0 = pollos.root.position.clone(); await tween(0.3, (k) => { pollos.root.position.lerpVectors(s0, wp.clone().setY(0.6), k); }, ease.in); }
  kill(4, wp, 2.6, wall.d); A.play('hit', 1.5); A.play('crit', 1); G.shake = 0.9; HUD.caption('he hits the wall');
  { const y0 = pollos.root.position.y; await tween(0.35, (k) => { pollos.root.position.y = y0 * (1 - k * k); }, ease.linear); }
  layDown(pollos, V(wp.x - wall.d.x * 0.7, 0, wp.z - wall.d.z * 0.7), Math.atan2(-wall.d.x, -wall.d.z) + Math.PI); G.fx.pool(pollos.root.position, 1.6, 5);
  const pollosFrame = grabFrame();
  // his pudding cup drops and spins on the deck
  const drop = PROP.pudding(); drop.position.set(p0.x, 1.1, p0.z); G.world.add(drop);
  G.forceLook = { target: V(p0.x, 0.1, p0.z), speed: 2 };
  await tween(0.5, (k) => { drop.position.y = 1.1 - k * k * 1.1; drop.rotation.z = k * 1.6; }, ease.linear);
  A.play('hit', 0.4); HUD.caption('cup clatters');
  await tween(2.2, (k) => { drop.rotation.y += (1 - k) * 0.5; drop.rotation.z = 1.57 * (1 - Math.exp(-k * 6)); });
  G.glitchBase = 0;
  await say('CASE', '...Pollos.', 2.2);
  await lastWords({ name: 'LOS POLLOS', role: 'CREW · ODYSSEY 10', quote: 'Uh. Case? They\'re doing the spinny thing. WHY THE FUCK ARE THEY DOING THE SPINNY THING?!', meta: 'SEP 02 2011 · 23:42 · COMMONS' });
  A.deathSongEnd(5);
  horror(false);
  G.forceLook = null;
  objective('Pick up the pudding cup', V(p0.x, 0, p0.z), 'CUP');
  await use(V(p0.x, 0.3, p0.z), 'Pick up the pudding cup', { r: 2.2 });
  drop.removeFromParent(); A.play('click', 0.4);
  await say('CASE', '...Forty pudding cups. Who the fuck brings forty pudding cups to space.', 3.2);
  await say('CASE', 'I\'m keeping this one, bro.', 2);
  // ---- back to the flight deck
  shipLights(ref, 'alarm');
  await say('NICK', 'Case, Kai is with me on the flight deck. Get up here. Now.', 3, { radio: true });
  objective('Get to the flight deck', V(46, 0, 12), 'NICK');
  kai.root.position.set(46, 0, 7.6); kai.root.rotation.y = 0; kai.state = 'film'; if (kai.col) kai.col.on = false;
  nick.root.position.set(53.5, 0, 7); nick.root.rotation.y = PI; nick.state = 'type';
  await waitFor(() => G.player.pos.z < 40);
  HUD.setLoc('ODYSSEY 10 · CORRIDOR');
  await wave([['key', ventP(ref, 'corridor', 1), 'vent'], ['key', ventP(ref, 'corridor', 2), 'vent'], ['key', ventP(ref, 'corridor', 3), 'vent'], ['key', ventP(ref, 'corridor', 0), 'vent']], 0.7);
  await cleared();
  await reach(V(46, 0, 13), 3.5);
  HUD.setLoc('ODYSSEY 10 · FLIGHT DECK');
  objective('');
  // ---- capture: Kai, live
  horror(true, headOf(kai), { fear: 0.7, speed: 2 }); A.deathSong();
  kai.lookTarget = null;
  await say('KAI', 'Chat, this is real. This is fucking REAL. I need y\'all to understand. This is NOT a bit. Clip this. Send it to everybody you know.', 4.8);
  await say('KAI', 'If you\'re watching this from NASA, you can\'t delete two million people—', 3.2);
  const kv = ref.vents.cockpit[2]; tween(0.4, (k) => { kv.mesh.position.y = 3.56 - k * 3.4; kv.mesh.rotation.x = k * 1.3; }, ease.in);
  A.play('boom', 0.5, 0, 0, 0.3); A.play('jingle', 1, 0, 0.2, 26); A.play('keys', 1.3, 0, 0.3, 1); G.glitchBase = 0.12;
  await say('NICK', 'KAI! THE FUCKING VENT!', 1.4);
  kai.state = 'dragged';
  const kgrab = [0, 1, 2, 3, 4].map(() => keyProp(0.3));
  const stopK = track((dt) => kgrab.forEach((k, i) => {
    (i % 2 ? kai.hands.L : kai.hands.R).getWorldPosition(hp);
    k.group.position.set(hp.x + Math.sin(G.time * 11 + i) * 0.07, hp.y + 0.12 + i * 0.08, hp.z + Math.cos(G.time * 9 + i) * 0.07); k.group.lookAt(hp.x, hp.y + 1, hp.z); k.update(dt, 0.9); k.glow = 0.9;
  }));
  // his camera drops and keeps streaming
  kaiCam.removeFromParent(); kai.hands.R.getWorldPosition(hp); kaiCam.position.copy(hp); G.world.add(kaiCam);
  const kc0 = hp.clone();
  tween(0.5, (k) => { kaiCam.position.set(kc0.x, kc0.y * (1 - k * k) + 0.05, kc0.z + k * 1.4); kaiCam.rotation.set(k * 3, k * 2, 0); }, ease.linear).then(() => { A.play('hit', 0.6); HUD.caption('phone hits the deck'); });
  await say('KAI', 'KEEP STREAMING! CHAT, KEEP FUCKING STREAMING—', 2.4);
  await tween(1.0, (k) => { kai.root.position.y = k * k * 1.75; }, ease.linear);
  A.play('hit', 1.3); A.play('crit', 0.9); G.shake = 0.6; HUD.caption('he jams in the vent. they keep pulling.');
  kill(5, V(46, 3.1, 6.8), 1.8, V(0, -1, 0.3)); G.fx.drip(V(46, 3.0, 7.2), 40, 22);
  await wait(2.2);
  kai.state = 'limp'; HUD.caption('his legs stop kicking'); stopK(); kgrab.forEach((k) => k.group.removeFromParent());
  G.fx.pool(V(46, 0, 7.4), 1.2, 6);
  const kaiFrame = grabFrame();
  G.forceLook = { target: () => kaiCam.position, speed: 2.2 };
  await wait(2);
  await say('CASE', '...It\'s still recording.', 2.2);
  await lastWords({ name: 'KAI', role: 'CREW · ODYSSEY 10 · LIVE', quote: 'KEEP STREAMING! CHAT, KEEP FUCKING STREAMING—', meta: 'SEP 02 2011 · 23:43 · FLIGHT DECK · 2.1M WATCHING' });
  A.deathSongEnd(5);
  G.glitchBase = 0; horror(false);
  G.forceLook = null;
  objective('Pick up Kai\'s camera', kaiCam.position.clone().setY(0), 'CAMERA');
  await use(kaiCam.position.clone().setY(0.3), 'Pick up Kai\'s camera', { r: 2.2 });
  kaiCam.removeFromParent(); A.play('click', 0.5);
  const stream = liveOverlay();
  HUD.caption('the stream is still live');
  await say('CASE', '(into the camera) ...Chat. My name is Case Baker. Keep watching. Don\'t look away.', 3.6);
  stream.burst(['F', 'F', 'is this real', 'KEYS KEYS KEYS', 'clip it CLIP IT', 'NASA deleting this rn', 'thats not a bit', 'F']);
  await say('NICK', '...Get him down. Get him DOWN, Case. I can\'t look at him like that.', 3.2);
  await use(V(46, 0.8, 8.2), 'Pull Kai down', { r: 2.6 });
  A.play('hit', 1); G.shake = 0.4; HUD.caption('Kai drops out of the vent');
  { const y0 = kai.root.position.y; await tween(0.4, (k) => { kai.root.position.y = y0 * (1 - k * k); }, ease.linear); }
  layDown(kai, V(46, 0, 8.4), 0); G.fx.pool(kai.root.position, 1.3, 4);
  stream.burst(['rip kai', 'F', 'F', 'o7', 'he said keep streaming', 'KEEP STREAMING', 'we see you case']);
  await say('CASE', '...Stream\'s not over, chat. He said keep streaming.', 2.8);
  // ---- the last run: back to the pod
  nick.state = 'talk'; nick.lookTarget = G.camera.position;
  await say('NICK', 'Your pod. We refuelled it yesterday. It\'s the only thing on this ship that can make it home.', 4.2);
  await say('CASE', 'It\'s where they fucking CAME from, Nick!', 2.2);
  await say('NICK', 'Then they\'re not in it anymore. Cargo bay. I\'m right behind you.', 3.4);
  nick.lookTarget = null; nick.root.visible = false;
  objective('Get to your pod in the cargo bay', V(75.4, 0, 86.4), 'POD');
  await waitFor(() => G.player.pos.z > 44);
  HUD.setLoc('ODYSSEY 10 · COMMONS');
  await wave([['key', ventP(ref, 'commons', 0), 'vent'], ['key', ventP(ref, 'commons', 4), 'vent'], ['key', ventP(ref, 'commons', 2), 'vent']], 0.5);
  await waitFor(() => G.player.pos.x > 68 && G.player.pos.z > 68);
  HUD.setLoc('ODYSSEY 10 · CARGO BAY');
  nick.root.position.set(82, 0, 71.2); nick.root.rotation.y = PI; nick.root.visible = true; nick.state = 'panic';
  await say('NICK', 'GO! Get that shit started! I\'ll hold the goddamn door!', 2.6, { radio: false });
  objective('Prime the pod');
  spawn('deadbolt', V(80, 0, 80)); A.play('roar', 0.8);
  const cargoWave = wave([['key', ventP(ref, 'cargo', 0), 'vent'], ['key', ventP(ref, 'cargo', 1), 'vent'], ['key', ventP(ref, 'cargo', 2), 'vent']], 1.2);
  const nAlly = ally(nick, { range: 24, dmg: 6, rest: 'panic' });   // Nick covers you while the pod primes
  say('NICK', 'Prime it! I got your back, Case! GO!', 2.4);
  await use(V(75.4, 0, 86.4), 'Prime the pod', { r: 2.8, hold: 5 });
  await cargoWave; await cleared();
  nAlly();
  objective('Board the pod', V(75.4, 0, 86.4), 'POD');
  await use(V(75.4, 0, 86.4), 'Board the pod', { r: 2.8 });
  objective('');
  // ---- Nick
  await cut(async () => {
    G.enemies.forEach((e) => { if (e.cfg && !e.dead) e.die(new THREE.Vector3(0, 1, 0)); });
    A.deathSong();
    camSet(V(78.3, 1.5, 86.2), V(82, 1.6, 71.5));
    nick.state = 'talk'; nick.lookTarget = G.camera.position;
    await say('CASE', 'Nick, get in! Get in the fucking pod! There\'s room!', 2);
    // closer on Nick in the doorway
    camSet(V(80.6, 1.6, 75.6), V(82, 1.55, 71.4)); nick.lookTarget = V(78.3, 1.5, 86.2);
    await say('NICK', 'There isn\'t. You know there isn\'t.', 2.6);
    await say('NICK', 'Tell them, Case. Every word. Make them believe it this time.', 3.6);
    await say('NICK', '...And tell chat I said GG.', 2.6);
    A.play('jingle', 1, 0, 0, 30); A.play('keys', 1.4, 0, 0, 0.8); A.play('keys', 1.2, 0.4, 0.5, 1); G.glitchBase = 0.15;
    const sw = []; for (let i = 0; i < 14; i++) { const k = keyProp(rand(0.28, 0.42)); k.group.position.set(82 + rand(-3, 3), rand(0.5, 3.2), 69 + rand(-1, 0.5)); sw.push({ k, a: rand(0, 6), r: rand(0.6, 1.6), s: rand(3, 7) }); }
    const stopSw = track((dt) => sw.forEach((o) => { o.a += dt * o.s; o.r = Math.max(0.25, o.r - dt * 0.35); const np = nick.root.position; o.k.group.position.lerp(V(np.x + Math.cos(o.a) * o.r, 1.2 + Math.sin(o.a * 2) * 0.5, np.z + Math.sin(o.a) * o.r), Math.min(1, dt * 4)); o.k.group.lookAt(np.x, 1.4, np.z); o.k.update(dt, 0.8); o.k.glow = 0.9; }));
    nick.root.rotation.y = 0; nick.state = 'panic'; nick.lookTarget = null;
    camSet(V(78.3, 1.5, 86.2), V(82, 1.4, 71.5));
    camTo(V(78.5, 1.45, 85.4), V(82, 1.3, 71.5), 3);
    await wait(3.2);
    A.play('roar', 0.6); G.fx.burst(V(82, 1.3, 71.2), undefined, 140, 9, 0.12, 1, 2); G.glitchT = 0.8;
    nick.root.visible = false; stopSw(); sw.forEach((o) => o.k.group.removeFromParent());
    kill(6, V(82, 1.3, 71.2), 2.6, V(0, 0, 1)); G.fx.drip(V(82, 2.8, 70.6), 20, 14);
    const nickFrame = grabFrame();
    // his headset is the only thing left, clattering to the deck
    const bean = new THREE.Group(), hm = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.5 });
    bean.add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 20, PI), hm));
    for (const sd of [-1, 1]) { const cup = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.08), hm); cup.position.set(sd * 0.15, -0.02, 0); bean.add(cup); }
    bean.position.set(82, 1.8, 71.3); G.world.add(bean);
    await tween(1.2, (k) => { bean.position.y = 1.8 - k * k * 1.72; bean.rotation.z = k * 1.5; bean.rotation.x = k * 0.6; }, ease.linear);
    A.play('hit', 0.5); HUD.caption('headset clatters');
    G.glitchBase = 0;
    await wait(1.4);
    await say('CASE', '...GG, Nick.', 2.4);
    stream.burst(['GG', 'GG', 'GG NICK', 'GG', 'gg', 'GG', 'o7', 'GG', 'GG', 'GG']);
    await lastWords({ name: 'NICHOLAS "NICK" STEWART', role: 'FLIGHT DIRECTOR · COMMANDER, ODYSSEY 10', quote: '...And tell chat I said GG.', meta: 'SEP 02 2011 · 23:47 · CARGO BAY DOOR' });
    A.deathSongEnd(4);
    await fadeTo(1, 0.8);
    stream.end();
    await say('POD COMPUTER', 'Bay doors open. Launch in three. Two. One.', 3);
    A.loop('rumble', true); A.play('boom', 1, 0, 0, 1); G.shake = 0.8;
    await wait(2.4);
    A.loop('rumble', false);
  });
  await epilogue();
}

// Kai's stream, still going, in Case's hands: live badge, viewer count, chat scrolling up the side
function liveOverlay() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;font:600 13px/1.3 system-ui,sans-serif;color:#fff';
  el.innerHTML = '<div style="position:absolute;left:14px;top:12px;display:flex;gap:8px;align-items:center"><b style="background:#e01c2c;padding:2px 7px;border-radius:3px;letter-spacing:.06em">LIVE</b><span id="lvN" style="background:rgba(0,0,0,.55);padding:2px 7px;border-radius:3px">👁 2,104,331</span><span style="opacity:.8;text-shadow:0 1px 2px #000">KAI · ODYSSEY 10</span></div>'
    + '<div id="lvC" style="position:absolute;right:12px;bottom:110px;width:min(260px,40vw);display:flex;flex-direction:column;gap:3px;align-items:flex-start"></div>';
  document.body.appendChild(el);
  const chat = el.querySelector('#lvC'), num = el.querySelector('#lvN');
  const names = ['xX_keyhater_Xx', 'moonpie22', 'odyssey_fan', 'lacystan', 'pollosloco', 'nasa_intern', 'jupiterbois', 'speedfan', 'gg_nick', 'keyskeyskeys'];
  const cols = ['#ff7a7a', '#7ad0ff', '#ffd76a', '#9dff8a', '#e19bff', '#ffb070'];
  let viewers = 2104331, alive = true, t = 0;
  const msg = (m) => {
    const d = document.createElement('div');
    d.style.cssText = 'background:rgba(0,0,0,.5);padding:2px 6px;border-radius:3px;max-width:100%';
    const n = pick(names); d.innerHTML = `<b style="color:${pick(cols)}">${n}</b> ` + m.replace(/</g, '&lt;');
    chat.appendChild(d); while (chat.children.length > 9) chat.firstChild.remove();
  };
  const idle = ['keys', 'is he ok', '???', 'this is so real', 'LOOK BEHIND YOU', 'F', 'case baker is a legend', 'who is joe', 'stay safe', 'KEYS', 'clip it'];
  const stop = track((dt) => { if (!alive) return; t += dt; if (t > 1.1) { t = 0; msg(pick(idle)); viewers += Math.floor(rand(200, 4000)); num.textContent = '👁 ' + viewers.toLocaleString('en-US'); } });
  const ctl = { burst(list) { list.forEach((m, i) => setTimeout(() => alive && msg(m), i * 140)); }, end() { alive = false; stop(); el.remove(); } };
  G.streamEnd = ctl.end;
  return ctl;
}

// ---------- one month later: Joe comes home ----------
// a person who isn't crew: a jacket, a face, a phone
function extra(o, pos, ry = 0, state = 'idle') {
  const a = M.makeAstronaut({ civ: true, name: 'X', hair: 'short', ...o });
  a.root.position.copy(pos); a.root.rotation.y = ry; a.state = state; G.world.add(a.root); G.npcs.push(a); return a;
}
function phoneProp() { const g = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.012), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.3, metalness: 0.4 })); return g; }

// BLACKBOX AUDIO. Disturbing content. Be advised.
async function blackboxScene() {
  await card('', 'The next content may be discomforting to some viewers...', '', 3.6);
  const P = (k) => ({ key: k, pic: portrait(k) });
  HUD.blackbox({ left: [P('joe'), P('case'), P('forest'), P('darren')], right: [P('matteo')] });
  A.loop('dread', true); A.play('radio', 0.6);
  const L = (k, t, d) => HUD.bbLine(k, t, d);
  // in the order it happened. Joe's line is the only one that was edited in later.
  L('joe', '"HELLO?"'); await wait(2.6);
  L('joe', '(dead)', true); L('darren', '"WHAT THE FUCK WAS THAT"'); A.play('jingle', 0.6, 0, 0, 12); await wait(2.8);
  L('darren', '"I JUST SEEN A BLACK *audio cut* BRO"'); A.play('glitch', 1); await wait(3.2);
  L('darren', '"NO I MEAN A BLACK SUIT, BRO. SOMEBODY IN A BLACK SU—"'); await wait(3);
  A.play('shotgun', 1.3); A.play('shotgun', 1.3, 0, 0.5); L('darren', '(dead)', true); L('forest', '"Is that a \'Gubby\'?"'); await wait(2.8);
  L('forest', '*unintelligible*'); A.play('glitch', 0.6); await wait(2.2);
  L('forest', '*impact*'); A.play('boom', 0.8); await wait(2.2);
  L('forest', '(dead)', true); L('matteo', '"HELP! THE KEYS ARE CHASING ME!"'); A.scream(2, 0.45); await wait(2.8);
  L('matteo', '*unknown entity*'); A.play('jingle', 0.9, 0, 0, 24); A.play('keys', 1, 0, 0.3, 0.8); await wait(3.2);
  L('matteo', '(dead)', true); L('case', '*unintelligible*'); await wait(2.2);
  L('case', '*shooting*\n"AHHH!"'); for (let i = 0; i < 6; i++) A.play('rifle', 0.8, 0, i * 0.12); A.play('keydie', 0.7, 0, 0.5); await wait(2.6);
  L('case', '*shooting*\n"RELOADING!"'); A.play('magout', 0.8); A.play('magin', 0.8, 0, 0.9); await wait(2.6);
  L('case', '*shooting*'); for (let i = 0; i < 9; i++) A.play('rifle', 0.85, 0, i * 0.1); A.play('jingle', 1, 0, 0.4, 30); await wait(2.8);
  A.play('glitch', 1.2); HUD.blackbox(null); A.loop('dread', false);
  await wait(1.4);
}

// he comes down in the surf on a grey beach, and everybody has a phone out
async function landingScene() {
  const Y = -800, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const bg0 = G.scene.background, fog0 = G.scene.fog;
  G.scene.background = new THREE.Color(0x8f989e); G.scene.fog = new THREE.Fog(0x939ca2, 14, 70);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), new THREE.MeshStandardMaterial({ color: 0x77716a, roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.z = 30; set.add(sand);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(160, 8), new THREE.MeshStandardMaterial({ color: 0x4e4b47, roughness: 0.35, metalness: 0.2 })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.01, -3); set.add(wet);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 80), new THREE.MeshStandardMaterial({ color: 0x3c474e, roughness: 0.25, metalness: 0.35 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.05, -47); set.add(sea);
  const foamM = new THREE.MeshBasicMaterial({ color: 0xe8ecee, transparent: true, opacity: 0.7 });
  const foam = [0, 1, 2].map((i) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(160, 0.7 + i * 0.3), foamM); f.rotation.x = -Math.PI / 2; set.add(f); return f; });
  // the capsule: scorched, tipped, half in the surf
  const cap = new THREE.Group(); cap.position.set(-1.5, 0.4, -7.5); cap.rotation.set(0.25, 0.6, -0.3); set.add(cap);
  const burnt = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.8, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.9, 2.4, 28), burnt); body.position.y = 1.2; cap.add(body);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.25, 28), new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.9 })); cap.add(shield);
  const hatch = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshBasicMaterial({ color: 0x050505 })); hatch.position.set(0, 1.3, 1.46); hatch.rotation.x = -0.38; cap.add(hatch);
  set.add(new THREE.HemisphereLight(0xc9d2d8, 0x5a5550, 1.6));
  const sun = new THREE.DirectionalLight(0xdfe6ea, 1.2); sun.position.set(-6, 10, 8); set.add(sun);
  // Case, walked up the beach between two men in navy jackets, a foil blanket on him
  const cs = npc('case', V(-0.6, Y, -4.2), 0, 'walk', { collide: false, helmet: false });
  const foil = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2, 4, 4), new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.22, side: THREE.DoubleSide }));
  foil.position.set(0, 0.32, -0.32); foil.rotation.x = 0.2; cs.torso.add(foil);
  const navy = { suitColor: 0x1b2640, skin: M.SKIN.light };
  const h1 = extra({ ...navy, hairColor: M.HAIR.brown }, V(-1.25, Y, -4.2), 0, 'walk'), h2 = extra({ ...navy, hair: 'buzz', hairColor: M.HAIR.blonde }, V(0.05, Y, -4.2), 0, 'walk');
  // the crowd, running down, phones up
  const cols = [0x8c2a2a, 0x2d2f33, 0x5d6168, 0x3c5a7a, 0x7a6a50, 0x1b2640, 0x6b2f45, 0x303a30];
  const crowd = [];
  for (let i = 0; i < 12; i++) {
    const p = V(rand(-7, 7), Y, rand(2.5, 9)); const c = extra({ suitColor: cols[i % cols.length], skin: [M.SKIN.light, M.SKIN.fair, M.SKIN.tan, M.SKIN.brown, M.SKIN.dark][i % 5], hairColor: [M.HAIR.black, M.HAIR.brown, M.HAIR.grey, M.HAIR.blonde][i % 4], height: rand(0.92, 1.05) }, p, Math.atan2(-1.5 - p.x, -6 - p.z), i % 3 ? 'film' : 'run');
    if (i % 3) holdProp(c, phoneProp(), 'R'); crowd.push(c);
  }
  const stopW = track((dt) => {
    const t = G.time; foam.forEach((f, i) => { f.position.set(0, 0.06, -4.5 - i * 2.2 + Math.sin(t * 0.7 + i * 1.3) * 1.4); f.material.opacity = 0.45 + Math.sin(t * 0.7 + i) * 0.2; });
    crowd.forEach((c, i) => { if (c.state === 'run') { c.root.position.z -= dt * 2.2; if (c.root.position.z < -2.5) c.state = 'film'; } });
  });
  const walk = track((dt) => { for (const a of [cs, h1, h2]) a.root.position.z = Math.min(1.6, a.root.position.z + dt * 0.55); });
  // you're one of the phones
  camSet(V(2.2, Y + 1.55, 3.6), V(-0.6, Y + 1.3, -4));
  camTo(V(1.6, Y + 1.5, 3.1), V(-0.6, Y + 1.25, -1.5), 14);
  A.loop('wind', true); HUD.caption('surf · a crowd shouting');
  HUD.news('JUPITER EXPEDITION DISASTER', '4 confirmed deceased · Case D. Baker sole survivor', 'JUPITER EXPEDITION DISASTER; 4 CONFIRMED DECEASED. CASE D. BAKER SOLE SURVIVOR. • EARLY SPECULATIONS POINT TO BAKER\'S WEIGHT EXCEEDING SPACE LIMITS CAUSING BREACH • OFFICIALS DENY THIS CLAIM AS THE EVIDENCE IS INCONCLUSIVE • ');
  await fadeTo(0, 1.2);
  await say('REPORTER', 'Is he alive?! IS HE ALIVE?!', 2.4);
  await say('CROWD', 'HE\'S ALIVE! HE\'S WALKING!', 2.2);
  await say('RESCUER', 'Back up! BACK UP! Give him some fucking room!', 2.8);
  HUD.caption('camera shutters · people shouting his name');
  await say('ANCHOR', 'Four confirmed deceased. Commander Case D. Baker, the sole survivor, came ashore this morning.', 5);
  await say('ANCHOR', 'Early speculation points to Baker\'s weight exceeding space limits, causing the breach. Officials deny this claim.', 5.4);
  await say('CASE', '...They\'re all gone.', 2.4);
  await wait(1);
  await fadeTo(1, 1.2);
  HUD.news(null); A.loop('wind', false); stopW(); walk();
  for (const a of [cs, h1, h2, ...crowd]) removeNpc(a);
  set.removeFromParent(); G.scene.background = bg0; G.scene.fog = fog0;
}

// after: a bathroom, still in the suit. Then a couch.
function tileTex() {
  if (texCache.$tile) return texCache.$tile;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#9aa0a0'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 228 + ((i * 7 + j * 3) % 5) * 3; x.fillStyle = `rgb(${v},${v + 2},${v})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); t.colorSpace = THREE.SRGBColorSpace; return (texCache.$tile = t);
}
async function afterScene() {
  // the bathroom
  const Y = -1200, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const tm = new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.35 });
  for (const [x, z, ry] of [[0, -1.6, 0], [-1.6, 0, Math.PI / 2], [1.6, 0, -Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3), tm); w.position.set(x, 1.5, z); w.rotation.y = ry; set.add(w); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshStandardMaterial({ color: 0x6d7070, roughness: 0.5 })); fl.rotation.x = -Math.PI / 2; set.add(fl);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: 0xdfe8ec })); win.position.set(-0.3, 2.3, -1.58); set.add(win);
  set.add(new THREE.HemisphereLight(0xcfd8de, 0x404040, 0.9));
  const wl = new THREE.PointLight(0xe8f0f4, 6, 6, 1.6); wl.position.set(-0.3, 2.2, -1.2); set.add(wl);
  const cs = npc('case', V(0, Y, -0.6), 0, 'idle', { collide: false, helmet: false }); cs.lookTarget = null;
  camSet(V(0, Y + 1.62, 1.5), V(0, Y + 1.62, -0.6));
  camTo(V(0, Y + 1.62, 0.95), V(0, Y + 1.64, -0.6), 9);
  await fadeTo(0, 1.4);
  HUD.caption('a faucet dripping'); A.play('step', 0.15, 0, 0.8, 'ice'); A.play('step', 0.12, 0, 2.6, 'ice');
  await wait(2.4);
  cs.lookTarget = G.camera.position; HUD.caption('he looks straight down the lens');
  await wait(3.6);
  await fadeTo(1, 1.2); removeNpc(cs); set.removeFromParent();
  // the couch
  const Y2 = -1600, set2 = new THREE.Group(); set2.position.set(0, Y2, 0); G.world.add(set2);
  const lea = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.55, metalness: 0.05 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.95), lea); seat.position.set(0, 0.32, 0); set2.add(seat);
  const backr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.75, 0.25), lea); backr.position.set(0, 0.72, -0.42); set2.add(backr);
  for (const sx of [-1.25, 1.25]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.95), lea); arm.position.set(sx, 0.5, 0); set2.add(arm); }
  const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0x3a2e26, roughness: 0.9 })); fl2.rotation.x = -Math.PI / 2; set2.add(fl2);
  set2.add(new THREE.HemisphereLight(0x8a96a8, 0x201810, 0.35));
  const tv = new THREE.PointLight(0x8fb0ff, 4, 6, 1.4); tv.position.set(1.6, 1.0, 1.6); set2.add(tv);
  const lump = M.makeAstronaut({ ...M.CREW.case, civ: true, suitColor: 0x7d93ad, helmet: false });
  lump.root.rotation.order = 'YXZ'; lump.root.rotation.set(1.42, Math.PI / 2, 0); lump.root.position.set(-1.0, Y2 + 0.66, 0.05); lump.state = 'limp'; G.world.add(lump.root); G.npcs.push(lump);
  const stopT = track(() => { tv.intensity = 3 + Math.random() * 2.2; });
  camSet(V(0.2, Y2 + 2.6, 1.6), V(0, Y2 + 0.5, 0));
  camTo(V(0.1, Y2 + 2.3, 1.2), V(0, Y2 + 0.5, 0), 9);
  await fadeTo(0, 1.4);
  HUD.caption('the TV murmuring · his name, over and over');
  await say('ANCHOR', '...the sole survivor, who has not spoken publicly since...', 3.2, { radio: true });
  await wait(2.6);
  await fadeTo(1, 1.4); stopT(); removeNpc(lump); set2.removeFromParent();
  // to those who we've lost
  const mem = HUD.memorial([['matteo', 'Mateo O. Algo'], ['darren', 'Darren Watkins Jr.'], ['forest', 'Forrest Waldron'], ['joe', 'Joseph J. Bartolozzi']].map(([k, n]) => ({ pic: portrait(k), name: n })));
  await wait(0.8); mem.title.classList.add('on');
  for (const it of mem.items) { await wait(1.3); it.classList.add('on'); }
  await wait(4.2);
  HUD.memorial(null);
  await wait(0.8);
}

async function joeReturns() {
  await fadeTo(1, 0.8);
  await card('', 'OCTOBER 4, 2011', 'ONE MONTH LATER', 3);
  const Y = -400, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshStandardMaterial({ color: 0x1c2f52, roughness: 0.9 })); back.position.set(0, 2, -1.6); set.add(back);
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.12, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.6 })); pod.position.set(0, 0.56, 0.25); set.add(pod);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.6, roughness: 0.4 })); seal.position.set(0, 0.78, 0.51); set.add(seal);
  for (const sx of [-0.12, 0.12]) { const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3), new THREE.MeshStandardMaterial({ color: 0x111111 })); mic.position.set(sx, 1.25, 0.32); mic.rotation.x = -0.5; set.add(mic); }
  set.add(new THREE.HemisphereLight(0xdfe8ff, 0x202030, 1.4));
  const kl = new THREE.DirectionalLight(0xffffff, 2.4); kl.position.set(1.5, 3, 5); kl.target.position.set(0, 1.5, 0); set.add(kl, kl.target);
  const flash = new THREE.PointLight(0xffffff, 0, 10, 1.5); flash.position.set(1, 1.8, 3); set.add(flash);
  const joe = npc('joe', V(0, Y, -0.2), 0, 'talk', { collide: false });
  const stopF = track((dt) => { flash.intensity *= Math.exp(-dt * 18); if (Math.random() < 0.05) { flash.intensity = 30; flash.position.x = rand(-2, 2); } });
  camSet(V(0.25, Y + 1.55, 3.4), V(0, Y + 1.55, -0.2)); joe.lookTarget = G.camera.position;
  camTo(V(0.15, Y + 1.6, 2.4), V(0, Y + 1.6, -0.2), 16);
  HUD.news('MISSING FLIGHT CONTROLLER FOUND ALIVE', 'Joseph Bartolozzi pulled from a drifting escape pod · 32 days off schedule', 'BARTOLOZZI VANISHED FROM HIS HOUSTON HOME IN AUGUST • POD RECOVERED IN THE PACIFIC • AGENCY STILL DENIES ANY JUPITER MISSION • CASE BAKER DECLINED TO COMMENT •');
  HUD.caption('camera shutters clicking');
  await fadeTo(0, 0.8);
  await say('ANCHOR', 'In a story nobody can explain, missing flight controller Joseph Bartolozzi was pulled from an escape pod in the Pacific. A month off schedule. From a mission the agency says never happened.', 7.4);
  await say('JOE', 'I don\'t remember much. I remember the keys. And then I woke up in that pod.', 4.2, { radio: false });
  await say('REPORTER', 'Mr. Bartolozzi! Have you talked to Case Baker?!', 2.6);
  await say('JOE', '...Case is a hero. I\'m just glad he made it home. I\'d really like to see him.', 4.4, { radio: false });
  await say('JOE', '(smiling) Tell him I said hi.', 2.8, { radio: false });
  A.play('jingle', 0.4, 0, 0, 7); G.glitchT = 0.4;
  await wait(1.2);
  HUD.news(null);
  await fadeTo(1, 1);
  stopF(); joe.root.removeFromParent(); G.npcs.splice(G.npcs.indexOf(joe), 1); delete speakers.JOE; set.removeFromParent();
}
// ---------- October 4: the chamber. Everybody comes home. Case knows. ----------
// Bloodshot whites, pupils shrunk to pinpricks.
const EYEWHITE = new THREE.Color(0xf2ede4);
function traumaEyes(a) {
  const pupils = [];
  a.head.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    const c = o.material.color;
    if (o.material === a.pupilM) pupils.push(o);
    else if (Math.abs(c.r - EYEWHITE.r) + Math.abs(c.g - EYEWHITE.g) + Math.abs(c.b - EYEWHITE.b) < 0.02) { o.material = o.material.clone(); o.material.color.setHex(0xe0857a); o.material.emissive.setHex(0x5a0606); }
    else if (o.material.vertexColors) { o.material = o.material.clone(); o.material.roughness = 0.28; o.material.metalness = 0.06; }   // a sweaty sheen
  });
  const vein = new THREE.MeshBasicMaterial({ color: 0x9a1010 });
  for (const p of pupils) {
    const eg = p.parent, kids = eg.children;
    p.scale.set(0.3, 0.3, 1);                                   // pinprick pupils
    if (kids[1] && kids[1] !== p) kids[1].scale.set(0.42, 0.42, 1);   // and a tiny ring of iris around them
    if (kids[3]) kids[3].scale.set(0.6, 0.6, 1);
    const w = kids[0] && kids[0].geometry ? kids[0].geometry.parameters : null;
    for (let i = 0; i < 4; i++) {                               // red veins in the whites
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0012, 0.001), vein);
      const side = i % 2 ? 1 : -1;
      v.position.set(kids[0].position.x + side * rand(0.009, 0.014), kids[0].position.y + rand(-0.008, 0.008), kids[0].position.z + 0.0052);
      v.rotation.z = rand(-0.7, 0.7); eg.add(v);
    }
  }
}
// beads of sweat that crawl down his face, stall, and run again
function sweatOn(a, rate = 1.1) {
  a.root.updateMatrixWorld(true);
  const pts = []; a.head.traverse((o) => { if (o.isMesh && o.material === a.pupilM) pts.push(a.head.worldToLocal(o.getWorldPosition(new THREE.Vector3()))); });
  if (!pts.length) return () => {};
  const e = pts[0].clone().add(pts[1] || pts[0]).multiplyScalar(0.5), half = pts[1] ? Math.abs(pts[0].x - pts[1].x) / 2 : 0.05;
  const geo = new THREE.SphereGeometry(0.0055, 8, 6);
  const mat = new THREE.MeshStandardMaterial({ color: 0xd6e6f4, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.75, emissive: 0x1a2028 });
  const drops = []; let t = 0;
  return track((dt) => {
    t -= dt;
    if (t <= 0) {
      t = rand(0.5, 1.3) / rate;
      const lane = Math.random(), x = lane < 0.35 ? -(half + rand(0.03, 0.05)) : lane < 0.7 ? half + rand(0.03, 0.05) : rand(-0.012, 0.012);
      const m = new THREE.Mesh(geo, mat); m.scale.set(1, 1.5, 0.6);
      m.position.set(e.x + x, e.y + rand(0.05, 0.11), e.z - 0.006); a.head.add(m);
      drops.push({ m, v: 0, stall: rand(0.2, 1), x0: m.position.x });
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.stall > 0) { d.stall -= dt; d.m.scale.y = 1.5 + (1 - d.stall) * 0.3; continue; }
      d.v = Math.min(0.06, d.v + dt * 0.05); d.m.position.y -= d.v * dt; d.m.position.x = d.x0 + Math.sin(d.m.position.y * 90) * 0.002;
      if (Math.random() < dt * 0.8) { d.stall = rand(0.15, 0.6); d.v = 0; }
      if (d.m.position.y < e.y - 0.2) { d.m.removeFromParent(); drops.splice(i, 1); }
    }
  });
}
function eyeCenter(a) {
  const c = new THREE.Vector3(), w = new THREE.Vector3(); let n = 0;
  a.root.updateMatrixWorld(true);
  a.head.traverse((o) => { if (o.isMesh && o.material === a.pupilM) { o.getWorldPosition(w); c.add(w); n++; } });
  return n ? c.divideScalar(n) : a.head.getWorldPosition(c).add(V(0, 0.12, 0));
}
async function caseKnows() {
  const AUTO = { auto: true };
  await fadeTo(1, 0.6);
  A.stopAllLoops(); A.musicIntensity(0); A.loop('hum', true);
  const songLen = A.outro(0.95);                       // the outro song runs from here to the end of the credits
  const t0 = G.gameTime;
  // everything below is cut to the song: what you see is what it's singing about
  const now = () => { const t = A.outroTime(); return t >= 0 ? t : G.gameTime - t0; };
  const until = (t) => waitFor(() => G.skipping || now() >= t);
  const LYRICS = [
    [1.0, 'Oh my dear, the keys are almost here'], [4.6, 'We got it, fire to the sky'], [6.9, 'We lost it, see'],
    [8.6, 'He lost his seat'], [10.2, 'He loved you so much more than we could know'], [13.8, 'The incident was covered up'],
    [18.7, 'And now we understand'], [23.5, 'In one form we will survive'], [26.3, 'Oh, I\'ll go...'], [32, 'Oh, I\'ll go...'],
    [39.5, '(news) "Details seem to be unknown as to what may have caused such a tragedy..."'],
    [44.2, '(news) "We will be providing more information as we investigate further."'],
    [48.2, '"Please pay respects to the four who have fallen..."'], [51.2, '"...and show empathy to Case D. Baker."'],
    [54.4, '"This incident is only the beginning of a long and tortuous aftershock."'],
  ];
  let li = 0;
  const lyr = track(() => { while (li < LYRICS.length && now() >= LYRICS[li][0]) { HUD.caption('♪ ' + LYRICS[li][1] + ' ♪', 0, 'lyric'); li++; } });
  await card('OCTOBER 4, 2011', 'DECOMPRESSION CHAMBER', 'Mobile quarantine facility · Case Baker, day 31', 3);
  // ---- the chamber
  const Y = -2400, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d949b, roughness: 0.45, metalness: 0.7, side: THREE.BackSide });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 5, 28, 1, true), steel); tube.rotation.z = Math.PI / 2; tube.position.y = 1.2; set.add(tube);
  for (let i = -2; i <= 2; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.04, 6, 28), new THREE.MeshStandardMaterial({ color: 0x5a6068, metalness: 0.8, roughness: 0.4 })); rib.rotation.y = Math.PI / 2; rib.position.set(i * 1.1, 1.2, 0); set.add(rib); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.4), new THREE.MeshStandardMaterial({ color: 0x3c4146, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; set.add(floor);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.45), new THREE.MeshStandardMaterial({ color: 0x6a7076, metalness: 0.6, roughness: 0.4 })); bench.position.set(0, 0.44, -0.75); set.add(bench);
  // one dying fluorescent, a hard light straight down on him, a red warning lamp behind. Everything else dark.
  const lamp = new THREE.PointLight(0xc8d8ff, 1.2, 6, 1.6); lamp.position.set(0, 2.6, 0.6); set.add(lamp);
  const top = new THREE.SpotLight(0xd8e4ff, 16, 6, 0.42, 0.7, 1.6); top.position.set(0, 2.85, -0.45); top.target.position.set(0, 0.9, -0.8); set.add(top, top.target);
  const rim = new THREE.PointLight(0xff2a14, 2.2, 4, 1.6); rim.position.set(0.3, 1.7, -1.55); set.add(rim);
  set.add(new THREE.HemisphereLight(0x5a6a80, 0x0a0c10, 0.07));
  const dust = new THREE.BufferGeometry(), dp = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) { dp[i * 3] = rand(-1.6, 1.6); dp[i * 3 + 1] = rand(0.1, 2.6); dp[i * 3 + 2] = rand(-1.4, 1.4); }
  dust.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const motes = new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xbfcad8, size: 0.012, transparent: true, opacity: 0.55, depthWrite: false })); set.add(motes);
  let hbT = 0;
  const mood = track((dt) => {
    motes.rotation.y += dt * 0.02; motes.position.y = Math.sin(G.time * 0.2) * 0.05;
    rim.intensity = 1.4 + Math.sin(G.time * 2.2) * 0.8;
    if ((hbT -= dt) < 0) { hbT = 0.95; A.play('heartbeat', 0.22); }
  });
  const tvl = new THREE.PointLight(0x6f9bff, 0, 4, 1.5); tvl.position.set(0.85, 1.35, 0.5); set.add(tvl);
  const cs = npc('case', V(0, Y, -0.78), 0, 'sit', { collide: false, helmet: false, civ: true, suitColor: 0x7a8088 });
  traumaEyes(cs); cs.lookTarget = V(0, Y + 1.25, 3);
  const sweat = sweatOn(cs);
  let dead = 0;
  const hum = track((dt) => {                         // the tube light can't decide if it's alive
    if (dead > 0) { dead -= dt; lamp.intensity = 0; top.intensity = Math.random() < 0.3 ? 4 : 0; return; }
    lamp.intensity = 1.2; top.intensity = 16 * (Math.random() < 0.02 ? 0.3 : 1);
    if (Math.random() < dt / 7) { dead = rand(0.08, 0.35); A.play('click', 0.15); }
  });
  // through the porthole: a ring of steel in front of the lens
  const port = new THREE.Mesh(new THREE.RingGeometry(0.26, 3, 40), new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.7, roughness: 0.5 }));
  port.position.set(0, Y + 1.25, 1.75); set.parent.add(port);
  camSet(V(0, Y + 1.27, 2.35), V(0, Y + 1.0, -0.7));
  G.vhsBoost = 0.35;
  await fadeTo(0, 1.2);
  HUD.caption('the chamber hums · he hasn\'t moved in hours');
  // "we got it, fire to the sky... we lost it": the launch, flickering on the glass in front of him
  tween(5.5, (k) => { G.camera.position.z = 2.35 - k * 0.25; G.camera.lookAt(0, Y + 1.0 + k * 0.15, -0.7); }, ease.inOut);
  await until(4.6);
  { const fire = new THREE.PointLight(0xff9a40, 0, 5, 1.5); fire.position.set(0, Y + 1.6, 1.2); G.world.add(fire);
    HUD.caption('a launch replays on the glass: fire going up');
    await tween(2.2, (k) => { fire.intensity = Math.sin(k * Math.PI) * 6 * (0.8 + Math.random() * 0.4); }, ease.linear);
    await until(6.9); HUD.caption('and the fire going out'); A.play('glitch', 0.25); fire.removeFromParent(); }
  await until(8.4);
  // "he lost his seat... he loved you so much more": his face. He hasn't blinked.
  port.removeFromParent();
  const hp = eyeCenter(cs);
  G.camera.fov = 34; G.camera.updateProjectionMatrix();
  camSet(V(hp.x + 0.06, hp.y - 0.02, hp.z + 0.9), V(hp.x, hp.y - 0.03, hp.z));
  camTo(V(hp.x + 0.02, hp.y - 0.01, hp.z + 0.62), V(hp.x, hp.y - 0.01, hp.z), 5);
  HUD.caption('sweat running down his face · red eyes · pupils like pinpricks');
  await until(13.1);
  // "the incident was covered up": the TV in the corner clicks on. It's a government message.
  A.play('click', 0.6); tvl.intensity = 3;
  const tvf = track(() => { tvl.intensity = (Math.random() < 0.1 ? 0.6 : 2.4) + Math.random() * 1.4; tvl.color.setHSL(0.6 + Math.random() * 0.04, 0.7, 0.6); });
  await until(13.7);
  HUD.fade(1); G.vhsBoost = 0.6;
  HUD.psa({ big: 'THEY ARE NOT CLONES.', sm: 'They are real. They are home. They are your heroes.', fine: 'Spreading "clone" rumors endangers national recovery. Report misinformation to your local office.' });
  say('ANNOUNCER', 'This is a message from your government. They are not clones.', 2.6, AUTO);
  await until(16.3);
  HUD.psa({ big: 'THEY ARE REAL.', sm: 'Welcome them home. Do not ask them about the keys.', fine: 'Dept. of Public Reassurance · this message has been approved' });
  say('ANNOUNCER', 'They are real. Welcome them home.', 2.2, AUTO);
  // ---- what's on the TV: "and now we understand"
  const Y2 = -2800, news = new THREE.Group(); news.position.set(0, Y2, 0); G.world.add(news);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ color: 0x9aa8b4 })); sky.position.set(0, 6, -12); news.add(sky);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshStandardMaterial({ color: 0x3e5664, roughness: 0.3, metalness: 0.4 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.02, -8); news.add(sea);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ color: 0x5d6166, roughness: 0.85 })); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, 1); news.add(deck);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 2.2, 14), new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.8, metalness: 0.3 })); pod.position.set(2.8, 1.1, -2.6); pod.rotation.z = 0.25; news.add(pod);
  news.add(new THREE.HemisphereLight(0xdfe6ee, 0x404448, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-3, 6, 6); news.add(sun);
  const flash = new THREE.PointLight(0xffffff, 0, 12, 1.5); flash.position.set(0, 2, 4); news.add(flash);
  const back = ['matteo', 'forest', 'darren', 'nick', 'kai', 'lacy', 'pollos'];
  const crew = back.map((k, i) => { const a = npc(k, V(-3.3 + i * 1.1, Y2, 0), 0, 'wave', { collide: false, helmet: false }); delete speakers[k.toUpperCase()]; return a; });
  const camP = V(0, Y2 + 1.55, 5.6);
  let glowT = 0, unison = false;
  const flashes = track((dt) => {
    flash.intensity *= Math.exp(-dt * 16);
    if (Math.random() < 0.06) { flash.intensity = 28; flash.position.x = rand(-4, 4); if (Math.random() < 0.35) glowT = 0.12; }
    glowT -= dt;
    // in the chant they move as one: same wave, same beat, eyes pulsing with it
    const beat = unison && (now() * 2) % 1 < 0.18;
    crew.forEach((a) => { a.setGlowEyes(glowT > 0 || beat); a.lookTarget = G.camera.position; });
  });
  await until(18.6);
  HUD.psa(null); HUD.fade(0); G.vhsBoost = 0.4;
  G.camera.fov = 50; G.camera.updateProjectionMatrix();
  camSet(camP, V(0, Y2 + 1.3, 0));
  camTo(V(0, Y2 + 1.5, 4.4), V(0, Y2 + 1.4, 0), 18);
  HUD.news('THEY\'RE HOME', 'All seven lost astronauts found alive · second pod recovered the same morning as Bartolozzi', 'ODYSSEY 9 AND ODYSSEY 10 CREWS RECOVERED ALIVE • AGENCY: "A MIRACLE" • ALL SEVEN IN GOOD HEALTH • NO INJURIES REPORTED • CASE BAKER STILL IN QUARANTINE • ');
  HUD.caption('camera shutters clicking');
  say('ANCHOR', '...every missing member of Odyssey Nine and Odyssey Ten, alive. Recovered from a second pod, this morning.', 4.4, AUTO);
  await until(23.2);
  // "in one form we will survive"
  crew.forEach((a) => { a.state = 'idle'; });
  HUD.caption('all seven turn to the camera at exactly the same time');
  await until(23.5);
  crew.forEach((a) => a.setGlowEyes(true)); glowT = 1.8;
  await until(26.3);
  // the chant: "oh, I'll go..."
  unison = true; crew.forEach((a) => { a.state = 'wave'; });
  say('ALL SEVEN', '(in unison) It feels good to be home.', 3.4, AUTO);
  await until(30.4);
  say('REPORTER', 'Darren! DARREN! How does it feel to be home?!', 2.4, AUTO);
  await until(33);
  say('DARREN', '(flat) ...siu.', 1.8, AUTO);
  await until(35);
  say('ANCHOR', 'Six miles from Joseph Bartolozzi\'s pod. Same morning. Same tide.', 3.6, AUTO);
  await until(39.3);
  // the song's own news break: the story nobody can explain
  unison = false; A.play('jingle', 0.35, 0, 0, 6); HUD.caption('very faintly: keys');
  HUD.news('ODYSSEY 9 · WHAT HAPPENED?', 'Details unknown · agency "investigating further"', 'CAUSE OF ODYSSEY 9 INCIDENT STILL UNKNOWN • AGENCY: MORE INFORMATION AS WE INVESTIGATE • RETURNED CREW DECLINE ALL INTERVIEWS • ');
  { const dp2 = crew[2].root.position; camTo(V(dp2.x, Y2 + 1.62, 1.6), V(dp2.x, Y2 + 1.55, 0), 8.5); }
  await until(48);
  // "pay respects to the four who have fallen": the TV replays August's memorial broadcast
  HUD.news(null); flashes(); crew.forEach((a) => removeNpc(a)); news.removeFromParent();
  HUD.fade(1);
  HUD.caption('the TV replays August\'s memorial broadcast');
  HUD.memorial([['matteo', 'Mateo O. Algo'], ['darren', 'Darren Watkins Jr.'], ['forest', 'Forrest Waldron'], ['joe', 'Joseph J. Bartolozzi']].map(([k, n]) => ({ pic: portrait(k), name: n })));
  await until(51.1);
  HUD.memorial(null);
  // "...and show empathy to Case D. Baker": back on him
  G.camera.fov = 26; G.camera.updateProjectionMatrix();
  const ep = eyeCenter(cs);
  camSet(V(ep.x, ep.y, ep.z + 0.6), V(ep.x, ep.y, ep.z));
  camTo(V(ep.x, ep.y, ep.z + 0.42), V(ep.x, ep.y, ep.z), 7);
  hum(); lamp.intensity = 0.4; top.intensity = 9; tvl.intensity = 2;    // a hard top light and the TV on his face
  HUD.fade(0); G.vhsBoost = 0.4;
  HUD.caption('he still hasn\'t blinked');
  await until(54.3);
  // "only the beginning of a long and tortuous aftershock"
  await card('', 'Case knows.', '', 1.4);
  await card('', 'Case will always know.', '', 1.5);
  G.glitchT = 0.3; A.play('glitch', 0.3);
  await card('', 'Always.', '', 1.6);
  await fadeTo(1, 1);
  lyr(); tvf(); sweat(); mood(); removeNpc(cs); set.removeFromParent();
  G.camera.fov = 50; G.camera.updateProjectionMatrix(); G.vhsBoost = 0;
  return Math.max(0, (songLen || 0) - (G.gameTime - t0));     // how much of the song is left for the credits
}
// ---------- three years later: the tape ----------
async function joeConfession() {
  await fadeTo(1, 1);
  await card('', 'MARCH 2014', 'THREE YEARS LATER · audio recovered from the Bartolozzi residence', 3.6);
  A.play('radio', 0.6); HUD.caption('tape hiss');
  await say('JOE', '(on tape) My name is Joseph Bartolozzi. I was supposed to be CAPCOM aboard Odyssey Ten. Somebody needs to know what I did.', 5.2, { radio: true });
  await say('JOE', '(on tape) I was never on Ten. I was in Nine\'s cargo bay the whole goddamn time. Nobody ever fucking asked.', 5, { radio: true });
  // what Joe saw
  clearWorld(); speakers = {};
  const ref = shipWorld(); shipLights(ref, 'dark'); A.loop('alarm', false);
  G.vhsBoost = 0.7; G.glitchBase = 0.1; recShip('ODYSSEY 9 · J.B.');
  const red = new THREE.PointLight(0xff2a1a, 18, 14, 1.4); red.position.set(51.5, 2.6, 72.5); G.world.add(red);
  const eye = V(53.8, 1.62, 75);
  const d = npc('darren', V(50, 0, 72.2), Math.atan2(eye.x - 50, eye.z - 72.2), 'panic', { collide: false }); d.lookTarget = eye;
  const rig = handheld(eye, V(50, 1.35, 72.2), 1.3);
  await fadeTo(0, 0.6);
  await say('DARREN', 'Joe? JOE?! What the fuck, man? What the fuck are you doing on the ship?!', 3.6);
  await say('DARREN', 'Please. Please, bro. I didn\'t see nothing. I won\'t say shit. I won\'t say SHIT, I swear!', 4.4);
  await say('JOE', 'Say you swear to God.', 2.4, { radio: false });
  await say('DARREN', 'I swear to God! I swear to God, Joe, please, PLEASE, I got my mom, I got my little brother, please—', 4.2);
  A.play('pump', 1.1); HUD.caption('shotgun pumps');
  await wait(0.5);
  A.play('shotgun', 1.9); G.fx.muzzle(V(53.5, 1.4, 74.7)); HUD.caption('SHOTGUN BLAST');
  G.fx.gore(V(50, 1.25, 72.2), 2.4, V(-0.6, 0, -0.8)); HUD.redFlash(); G.shake = 0.6;
  await wait(0.25); HUD.fade(1); await wait(1.4);
  // the grate by the floor. Two eyes in the dark behind it.
  d.root.visible = false; G.fx.pool(V(50, 0, 72.4), 1.4, 0.1);
  const gr = new THREE.Group(); gr.position.set(52.2, 0.42, 72.9); gr.rotation.y = Math.atan2(eye.x - 52.2, eye.z - 72.9); G.world.add(gr);
  const gm = new THREE.MeshStandardMaterial({ color: 0x3a3f44, metalness: 0.7, roughness: 0.5 });
  gr.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.02), new THREE.MeshBasicMaterial({ color: 0x020202 })));
  for (let i = 0; i < 6; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.03), gm); sl.position.set(0, -0.22 + i * 0.088, 0.02); gr.add(sl); }
  const eyesM = new THREE.MeshBasicMaterial({ color: 0xd8d8d0 });
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.005), eyesM); e.position.set(sd * 0.045, 0.03, 0.012); gr.add(e); }
  rig.l.set(52.2, 0.45, 72.9);
  HUD.fade(0);
  HUD.caption('the grate by the floor · two eyes in the dark behind it');
  A.play('step', 0.6, 0, 0.4, 'metal'); A.play('step', 0.7, 0, 1.1, 'metal');
  await wait(2.4);
  await say('JOE', '(on tape) Case was right there. Behind the grate. I could hear him trying not to breathe.', 4.2, { radio: true });
  await say('JOE', '(on tape) I stood there a long time. Then I walked away. The keys needed somebody to fly that ship to the lock.', 5, { radio: true });
  await wait(0.6);
  for (const e of gr.children.slice(-2)) e.visible = false; HUD.caption('the eyes close');
  await wait(1.2);
  gr.removeFromParent();
  await fadeTo(1, 1);
  rig.stop(); red.removeFromParent(); G.glitchBase = 0; G.vhsBoost = 0.4;
  await say('JOE', '(on tape) Darren. Forrest. Mateo. Those Odyssey Ten kids. Nick. I killed them all. Every single one. The keys just cleaned up after me.', 6.4, { radio: true });
  await say('JOE', '(on tape) Then I came home in the second pod, a month late, and you all called me a fucking hero.', 4.6, { radio: true });
  await say('JOE', '(on tape) They kept their promise. My family\'s safe.', 3, { radio: true });
  A.play('jingle', 1.2, 0, 0, 30);
  await wait(1.6);
  await say('JOE', '(on tape) ...So why the fuck are they back in my walls?', 3.2, { radio: true });
  A.play('jingle', 1.4, -0.5, 0.2, 30); A.play('keys', 1.4, 0, 0.6, 0.8); G.glitchT = 1;
  await wait(1.6);
  A.play('radio', 1); HUD.caption('tape ends');
  await wait(1.6);
  await card('JOSEPH J. BARTOLOZZI', 'KILLED THEM ALL', 'never charged · whereabouts unknown since March 2014', 4.2);
  G.vhsBoost = 0;
}

async function epilogue() {
  clearWorld(); speakers = {};
  const sw = spaceWorld();
  G.updaters.length = 0;
  G.mode = 'cut'; G.canSkip = true; HUD.letterbox(true); HUD.show(false); HUD.skip(true);
  camSet(V(0, 0.6, 2), V(0, 0, -60)); sw.key.group.visible = false;
  G.updaters.push((dt) => { sw.jupiter.rotation.y += dt * 0.01; });
  await card('ESCAPE POD 1', 'SEP 03, 2011 · 00:51', 'RETURN TRAJECTORY LOCKED · SECOND LAUNCH', 3);
  await say('HOUSTON', '...Odyssey Ten, Houston. Odyssey Ten, do you read? We lost your stream.', 4);
  await say('CASE', 'Houston, this is Baker. Odyssey Ten is gone. One aboard. Coming home.', 4);
  await say('HOUSTON', '...Copy, Case. Just you?', 2.6);
  await say('CASE', 'Just me. Again. ...Fuck.', 2.4);
  await say('CASE', 'Houston. Where\'s Joe?', 2.2);
  await say('HOUSTON', 'Gone. We found his house wide open. Nobody inside. Just keys, Case. Hundreds of them. Covering every inch of the floor.', 5.4);
  await card('FLIGHT RECORDER', 'END OF FILE', 'Recovered from Escape Pod 1. Classified by order of the agency.', 4.2);
  HUD.letterbox(false); await blackboxScene(); HUD.letterbox(true);
  await landingScene();
  await afterScene();
  await joeReturns();
  const left = await caseKnows();
  const roll = [
    ['CMDR. CASE D. BAKER', 'SOLE SURVIVOR · TWICE · HE KNOWS'], ['FLT. ENG. DARREN WATKINS JR.', 'CONFIRMED DECEASED · "RETURNED" OCT 4'], ['PILOT FORREST TUCKER WALDRON', 'CONFIRMED DECEASED · "RETURNED" OCT 4'],
    ['PAYLOAD SPEC. MATEO O. ALGO', 'TAKEN BY THE MASTER KEY · "RETURNED" OCT 4'], ['CAPCOM JOSEPH J. BARTOLOZZI', 'CAME HOME A MONTH LATE · "A HERO"'],
  ];
  const roll10 = [
    ['CDR. NICHOLAS STEWART', 'HELD THE CARGO DOOR · "RETURNED" OCT 4'], ['KAI', 'STREAM ENDED · "RETURNED" OCT 4'], ['LACY', 'LAST SEEN AT THE POD HATCH · "RETURNED" OCT 4'], ['POLLOS', 'ONE PUDDING CUP RECOVERED · "RETURNED" OCT 4'],
  ];
  // the credits ride out the rest of the song
  HUD.fade(1);
  const per = clamp((left - 1.5) / 9 - 0.8, 1.6, 2.6);
  for (const [n, s] of roll) await card('THE CREW OF ODYSSEY 9', n, s, per);
  for (const [n, s] of roll10) await card('THE CREW OF ODYSSEY 10', n, s, per);
  A.outroEnd(2.5);
  HUD.fade(0); sw.key.group.visible = true; A.play('jingle', 0.8, 0, 0, 10);
  G.updaters.push((dt) => { sw.key.update(dt, 0.2); sw.key.group.rotation.y = -0.4 + Math.sin(G.time * 0.4) * 0.2; });
  camSet(V(1, 0, -4), sw.key.group.position.clone());
  await wait(2.5);
  sw.key.glow = 1; A.play('jingle', 1, 0, 0, 14);
  await joeConfession();
  await card('', 'THE END?', 'JUPITER 2011 · a fan-made parody · thanks for playing', 4.5);
  await fadeTo(1, 1);
  HUD.letterbox(false); HUD.skip(false);
  await wait(0.3);
  HUD.fade(0);
}


// =====================================================================
// CAMERA LOGS – the crew's own recordings, released after Case came home
// =====================================================================
const $id = (i) => document.getElementById(i);
function logOSD(on, cam, day, title) {
  $id('logosd').classList.toggle('hide', !on);
  if (on) { $id('logcam').textContent = cam; $id('logday').textContent = day; $id('logtitle').textContent = title; }
}
function clearNPCs() { G.npcs.forEach((n) => n.root.removeFromParent()); G.npcs.length = 0; speakers = {}; }
const hv = new THREE.Vector3();
// selfie: the camera is held at arm's length, pointed back at the filmer's face
function selfie(a, o = {}) {
  const dist = o.dist ?? 0.8, side = o.side ?? 0.14, up = o.up ?? 0.08;
  a.state = 'film';
  return track(() => {
    a.head.getWorldPosition(hv); hv.y += 0.22;
    const ry = a.root.rotation.y, t = G.time;
    const x = side * Math.cos(ry) + dist * Math.sin(ry), z = -side * Math.sin(ry) + dist * Math.cos(ry);
    G.camera.position.set(hv.x + x + Math.sin(t * 1.3) * 0.02, hv.y + up + Math.sin(t * 2.1) * 0.015, hv.z + z + Math.cos(t * 1.1) * 0.02);
    G.camera.lookAt(hv.x + Math.sin(t * 0.8) * 0.03, hv.y - 0.02 + Math.sin(t * 1.7) * 0.02, hv.z);
    G.camera.rotation.z += Math.sin(t * 0.9) * 0.03;
    a.lookTarget = G.camera.position;
  });
}
// someone else holding the camera: position + target, with hand wobble
function handheld(pos, look, amt = 1) {
  const p = pos.clone(), l = look.clone();
  const rig = { p, l, amt };
  rig.stop = track(() => {
    const t = G.time, k = rig.amt;
    G.camera.position.set(rig.p.x + Math.sin(t * 1.1) * 0.025 * k, rig.p.y + Math.sin(t * 1.9 + 1) * 0.02 * k, rig.p.z + Math.cos(t * 0.9) * 0.025 * k);
    G.camera.lookAt(rig.l.x + Math.sin(t * 0.7) * 0.06 * k, rig.l.y + Math.sin(t * 1.3) * 0.04 * k, rig.l.z);
    G.camera.rotation.z += Math.sin(t * 0.6 + 2) * 0.025 * k;
  });
  return rig;
}
async function logEnd() {
  A.play('glitch', 0.6); G.glitchT = 0.5;
  await wait(0.25); HUD.fade(1); HUD.sub(null);
  $id('logtitle').textContent = '■ END OF LOG'; await wait(1.1);
}
function holdProp(a, prop, side = 'R') { a.hold(side, prop); return prop; }

const LOGS = [
  { id: 1, day: 'DAY 001 · 21:40', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 01 — "hi, internet"', async run(ref) {
    const c = npc('case', V(20, 0, 30.4), 0, 'film', { collide: false });
    const d = npc('darren', V(21.8, 0.5, 27), 0.5, 'float', { collide: false });
    const f = npc('forest', V(17.2, 0, 27.4), 0.4, 'wave', { collide: false });
    const stop = selfie(c);
    d.lookTarget = G.camera.position; f.lookTarget = G.camera.position;
    let t0 = 0; const bob = track((dt) => { t0 += dt; d.root.position.y = 0.5 + Math.sin(t0 * 1.4) * 0.25; d.root.rotation.z = Math.sin(t0 * 0.7) * 0.4; });
    await fadeTo(0, 0.6);
    await say('CASE', 'Commander\'s log, day one. Joe says NASA\'s gonna release these when we get home, so... hi, internet.', 5);
    await say('CASE', 'We are now officially further from a drive-thru than any human being in history.', 4.2);
    d.talk = 2.5; await say('DARREN', 'FUTURE FANS! WE IN SPACE! SIUUUU!', 2.6);
    await say('FORREST', 'Hi Mom!', 1.6);
    f.state = 'idle';
    await say('CASE', 'Five months. Four guys. One bathroom. Pray for me.', 3.6);
    stop(); bob();
  } },
  { id: 2, day: 'DAY 043 · 13:05', cam: 'D. WATKINS JR. · VLOG CAM', title: 'LOG 02 — "SPEED IN SPACE ep. 43"', async run(ref) {
    const d = npc('darren', V(46, 0, 54), -Math.PI / 2, 'film', { collide: false });
    const c = npc('case', V(50, 0, 49.8), 0, 'eat', { collide: false }); holdProp(c, PROP.pudding(), 'L');
    const m = npc('matteo', V(60.5, 0, 47.2), Math.PI, 'eat', { collide: false }); holdProp(m, PROP.pudding(), 'L');
    const ball = PROP.ball(); ball.position.set(45.4, 0, 54.5); G.world.add(ball);
    let stop = selfie(d);
    await fadeTo(0, 0.6);
    await say('DARREN', 'WHAT\'S GOOD Y\'ALL! Day forty-three in SPACE! Nobody watching this yet, but one day, bro. ONE DAY. Today we testing if the ball hit different up here.', 6);
    stop(); d.root.visible = false; // his POV now: he's holding the camera
    const rig = handheld(V(46.6, 1.75, 53.9), V(45.4, 0.2, 54.5), 1.4);
    await wait(1.2);
    await say('DARREN', 'Watch this. WATCH THIS.', 1.8);
    // the kick: the ball floats across the commons in low gravity... straight into Case
    const p0 = ball.position.clone(), p1 = V(50, 1.75, 49.9);
    tween(0.6, (k) => { rig.l.lerpVectors(V(45.4, 0.2, 54.5), V(50, 1.4, 50), k); });
    A.play('hit', 0.6);
    await tween(2.2, (k) => { ball.position.lerpVectors(p0, p1, k); ball.position.y += Math.sin(k * Math.PI) * 1.2; ball.rotation.x += 0.08; ball.rotation.z += 0.05; rig.l.copy(ball.position); }, ease.linear);
    A.play('hit', 1); c.state = 'idle'; c.lookTarget = G.camera.position;
    tween(1.5, (k) => { ball.position.set(p1.x + k * 1.5, 1.75 - k * 1.7, p1.z - k * 0.8); });
    await wait(0.4);
    await say('CASE', 'DARREN.', 1.6);
    await say('DARREN', 'SIUUUUUU!', 1.8);
    m.lookTarget = G.camera.position;
    await say('MATEO', '...Nice kick.', 1.8);
    rig.stop(); ball.removeFromParent();
  } },
  { id: 3, day: 'DAY 064 · 19:30', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 03 — happy birthday, Forrest', async run(ref) {
    const tbl = PROP.cardTable(); tbl.position.set(50, 0, 58.4); G.world.add(tbl);
    // a "cake": every pudding cup on the ship, stacked, one candle
    const cake = new THREE.Group(); cake.position.set(50, 0.74, 58.4); G.world.add(cake);
    for (let i = 0; i < 9; i++) { const c = PROP.pudding(); c.position.set((i % 3 - 1) * 0.09, Math.floor(i / 3) * 0.075, ((i * 7) % 3 - 1) * 0.06); cake.add(c); }
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), new THREE.MeshStandardMaterial({ color: 0xf4e8d0 })); candle.position.y = 0.27; cake.add(candle);
    const flame = new THREE.PointLight(0xffb060, 3, 4, 1.6); flame.position.y = 0.34; cake.add(flame);
    const fl = track(() => { flame.intensity = 2.4 + Math.random() * 1.2; });
    const d = npc('darren', V(48.6, 0, 58.9), Math.PI / 2, 'talk', { collide: false });
    const f = npc('forest', V(50, 0, 59.9), Math.PI, 'idle', { collide: false });
    const m = npc('matteo', V(51.4, 0, 58.9), -Math.PI / 2, 'idle', { collide: false });
    const rig = handheld(V(50, 1.65, 56.2), V(50, 1.05, 58.8), 0.9);
    d.lookTarget = f.head.getWorldPosition(new THREE.Vector3()); m.lookTarget = d.lookTarget;
    await fadeTo(0, 0.6);
    await say('CASE', 'Day sixty-four. Forrest is thirty today. Thirty, in SPACE.', 3.6);
    await say('DARREN', 'Ha-ppy birth-day to youuu— everybody sing! Mateo, SING, bro!', 3.4);
    m.state = 'talk'; m.talk = 2;
    await say('MATEO', '...Happy birthday to you.', 2.4);
    f.lookTarget = G.camera.position; f.state = 'wave';
    await say('FORREST', 'Is that... is that every pudding cup on the ship?', 2.8);
    await say('CASE', 'Nine of my pudding cups. I want that on the record. Nine.', 3.4);
    await say('JOE', '(radio, from Odyssey 10) Odyssey Nine, Ten. Happy birthday, Forrest! ...Relay lag\'s forty seconds, so I\'m singing to the past. Weird job.', 5.2, { radio: true });
    await say('DARREN', 'Bro, when we get back I\'m streaming EVERYTHING. Millions watching. "Speed in Space." It\'s gonna be crazy.', 5);
    await say('CASE', 'Nobody\'s gonna watch you kick a ball for six hours, Darren.', 3);
    f.state = 'idle';
    await say('FORREST', 'I\'d watch.', 1.6);
    m.lookTarget = G.camera.position;
    await say('MATEO', '...I would also watch.', 2.2);
    A.play('hit', 0.3);
    await say('DARREN', 'SEE?! Two viewers! We already GROWING!', 2.6);
    await say('CASE', 'Make a wish, birthday boy.', 2.2);
    f.lookTarget = cake.position.clone().setY(1.1);
    await wait(0.8); fl(); flame.intensity = 0; candle.visible = false; A.play('whoosh', 0.3);
    await say('FORREST', '...Wished we all get home.', 2.4);
    await say('DARREN', 'Bro you not supposed to SAY it—', 2);
    rig.stop(); tbl.removeFromParent(); cake.removeFromParent();
  } },
  { id: 4, day: 'DAY 097 · 08:30', cam: 'F. WALDRON · FLIGHT DECK CAM', title: 'LOG 04 — flight update', async run(ref) {
    const f = npc('forest', V(43.5, 0, 7.2), Math.PI, 'type', { collide: false });
    const lap = PROP.laptop('blocks'); lap.position.set(43.5, 0.82, 6.65); lap.rotation.y = Math.PI; G.world.add(lap);
    const rig = handheld(V(46.4, 1.55, 10.6), V(43.6, 1.25, 6.8), 0.15);
    await fadeTo(0, 0.6);
    f.lookTarget = null;
    await say('FORREST', 'Flight update, day ninety-seven. Course nominal. Jupiter\'s about the size of a grape out the window now.', 5.2);
    f.state = 'sit'; { const r0 = f.root.rotation.y, r1 = Math.atan2(46.4 - 43.5, 10.6 - 7.2); await tween(1.4, (k) => { f.root.rotation.y = r0 + (r1 - r0) * k; }); }
    f.lookTarget = G.camera.position;
    await say('FORREST', 'I rebuilt the whole ship in my building game. Block for block. To pass the time.', 4.5);
    await say('CASE', '(off camera) That is NOT healthy, Forrest.', 2.6, { radio: true });
    f.lookTarget = null;
    await say('FORREST', '...It\'s a little healthy.', 2.4);
    rig.stop(); lap.removeFromParent();
  } },
  { id: 5, day: 'DAY 121 · 15:52', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 05 — "loose bolt"', async run(ref) {
    const d = npc('darren', V(34, 0, 71.5), Math.PI, 'fix', { collide: false });
    holdProp(d, PROP.wrench(), 'R');
    const rig = handheld(V(36.4, 1.7, 74.4), V(34, 1.2, 70.6), 1);
    await fadeTo(0, 0.6);
    await say('CASE', 'Day one-twenty-one. Darren\'s fixing the coolant pump. Again.', 3.8);
    d.state = 'talk'; d.root.rotation.y = 0.6; d.lookTarget = G.camera.position;
    await say('DARREN', 'Bro it\'s the damn NOISE again! Three A.M. every fucking night. Jingle. Jingle. Jingle.', 4.2);
    await say('CASE', 'It\'s a loose bolt, Darren.', 2.2);
    await say('DARREN', 'Then why the hell it got RHYTHM, Case?!', 2.6);
    A.play('jingle', 0.35, -0.3, 0, 7); G.glitchT = 0.3;
    const v = ref.vents.engineering[0].pos;
    d.lookTarget = v.clone(); d.state = 'idle';
    await tween(1.4, (k) => { rig.l.lerpVectors(V(34, 1.2, 70.6), v, ease.inOut(k)); });
    await wait(2.2);
    await say('CASE', '...Okay. That was weird as shit.', 2.4);
    rig.stop();
  } },
  { id: 6, day: 'DAY 134 · 03:11', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 06 — "open mic"', async run(ref) {
    // Case can't sleep, films the comm panel. Joe doesn't know the mic is open.
    setPower(ref, false); ref.alarm = 0;
    const lamp = new THREE.PointLight(0xbfd8ff, 3, 5, 1.6); lamp.position.set(46.5, 2.2, 9.5); G.world.add(lamp);
    const rig = handheld(V(46.6, 1.6, 10.8), V(48.4, 1.0, 6.6), 0.8);
    await fadeTo(0, 0.8);
    await say('CASE', '(whispering) Day one-thirty-four. Three A.M. Can\'t sleep. The comm light\'s been blinking for an hour.', 4.8);
    A.play('radio', 0.5);
    await say('JOE', '(on an open channel) ...Yes. They\'re almost there. Three months out.', 3.6, { radio: true });
    await say('JOE', 'I kept my end. The course is loaded. You\'ll leave my family alone now? ...You promised.', 4.6, { radio: true });
    A.play('jingle', 0.5, 0, 0, 8); G.glitchT = 0.4;
    await wait(1.2);
    await say('CASE', '...Joe? Who are you talking to?', 2.6);
    A.play('radio', 0.7);
    await say('JOE', 'Oh! Case! Ha— uh, you\'re up late, buddy. That was... my mom. Go to sleep, Commander.', 4.4, { radio: true });
    A.play('radio', 0.4);
    await wait(1.4);
    await say('CASE', '...Since when the fuck does Joe\'s mom jingle.', 3);
    rig.stop(); lamp.removeFromParent(); setPower(ref, true);
  } },
  { id: 7, day: 'DAY 140 · 04:12', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 07 — "bad dream"', async run(ref) {
    // the dream first: engineering, red, wrong
    A.bgm('dream');
    setPower(ref, false); ref.alarm = 1; G.glitchBase = 0.16; G.vhsBoost = 0.55;
    const red = new THREE.PointLight(0xff2010, 22, 14, 1.4); red.position.set(50.5, 2.6, 71.5); G.world.add(red);
    const d = npc('darren', V(50, 0, 72), Math.atan2(47 - 50, 66.8 - 72), 'panic', { collide: false });
    const j = npc('joe', V(53.8, 0, 75), Math.atan2(50 - 53.8, 72 - 75), 'idle', { collide: false });
    const sg = M.makeShotgun(); sg.root.rotation.set(-1.2, 0, 0); holdProp(j, sg.root, 'R');
    const rig = handheld(V(47, 1.6, 66.8), V(51, 1.3, 72.8), 1.5);
    d.lookTarget = G.camera.position;
    await fadeTo(0, 1.4);
    HUD.caption('(a dream)');
    await say('DARREN', 'Case? Case, why is Joe here? Why the fuck is Joe on the ship, bro?', 3.4);
    j.lookTarget = G.camera.position;
    await say('JOE', 'Go back to sleep, Commander.', 2.6, { radio: false });
    A.play('pump', 1); HUD.caption('shotgun pumps');
    await wait(0.5);
    A.play('shotgun', 1.8); G.fx.muzzle(V(53.6, 1.35, 74.6)); G.fx.gore(V(50, 1.3, 72), 1.4, V(-0.6, 0, -0.8)); HUD.redFlash();
    HUD.fade(1); A.play('glitch', 1); HUD.caption('SHOTGUN BLAST');
    await wait(1.4);
    rig.stop(); red.removeFromParent(); clearNPCs(); setPower(ref, true); ref.alarm = 0; G.glitchBase = 0; G.vhsBoost = 0;
    A.bgm('cam');
    // awake: Case's bunk, whispering into his own camera
    const lamp = new THREE.PointLight(0xffd9a8, 3, 5, 1.6); lamp.position.set(18, 1.2, 31.5); G.world.add(lamp);
    const c = npc('case', V(18, 0, 30.4), 0, 'film', { collide: false });
    const stop = selfie(c, { dist: 0.55, side: -0.1 });
    await fadeTo(0, 0.5);
    await say('CASE', '(whispering, out of breath) Day one-forty. Four A.M. Had the dream again.', 3.8);
    await say('CASE', 'Joe\'s on the ship. He\'s got a shotgun. He shoots Darren in engineering, and then he looks right at me and says go back to sleep.', 6);
    await say('CASE', 'Joe\'s in Houston. Joe is in fucking Houston. It\'s the delay. It\'s messing with my head.', 4.6);
    await say('DARREN', '(from the next bunk) Bro. BRO. It\'s four in the morning. Go the fuck to sleep.', 3.6);
    await say('CASE', '...Yeah. Yeah, sorry.', 2.2);
    A.play('jingle', 0.3, 0.6, 0, 6);
    await wait(1.6);
    stop(); lamp.removeFromParent();
  } },
  { id: 8, day: 'DAY 150 · 03:02', cam: 'M. ALGO · PERSONAL CAM', title: 'LOG 08 — (untitled)', async run(ref) {
    setPower(ref, false); ref.alarm = 0;
    const lamp = new THREE.PointLight(0xdfe8ff, 5, 6, 1.6); G.world.add(lamp); const lampT = track(() => lamp.position.copy(G.camera.position).add(V(0, -0.1, 0)));
    const m = npc('matteo', V(79.6, 0, 84.6), -Math.PI / 2 - 0.4, 'film', { collide: false });
    const stop = selfie(m, { dist: 0.55, side: 0.1 });
    G.glitchBase = 0.08;
    await fadeTo(0, 0.8);
    await say('MATEO', '(whispering) Day one-fifty. Everyone\'s asleep.', 3.2);
    await say('MATEO', 'If anyone ever sees this... I\'m not crazy. They found me in every city. Every country. Every bed I slept in.', 5.4);
    await say('MATEO', 'I came all the way out here because nothing can follow you this far.', 4);
    A.play('jingle', 0.6, 0.5, 0, 9);
    ref.containment.key.glow = 1; G.glitchT = 0.8;
    m.lookTarget = V(82.5, 1.5, 87.5); stop(); m.state = 'idle';
    const r = handheld(G.camera.position.clone(), V(81.5, 1.4, 87.2), 1.6);
    await wait(2.2);
    await say('MATEO', '...Except them.', 2.4);
    G.glitchT = 1.2; A.play('glitch', 1);
    await wait(0.8);
    r.stop(); lampT(); lamp.removeFromParent(); G.glitchBase = 0; ref.containment.key.glow = 0;
    setPower(ref, true);
  } },
  { id: 9, day: 'DAY 167 · 22:14', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 09 — last night before Jupiter', async run(ref) {
    const d = npc('darren', V(48.5, 0, 58.6), Math.PI / 2, 'eat', { collide: false }); holdProp(d, PROP.pudding(), 'L');
    const f = npc('forest', V(51.5, 0, 58.4), -Math.PI / 2, 'eat', { collide: false }); holdProp(f, PROP.pudding(), 'L');
    const m = npc('matteo', V(50.1, 0, 59.8), Math.PI, 'idle', { collide: false });
    const rig = handheld(V(50, 1.7, 56.4), V(50, 1.25, 58.9), 1);
    await fadeTo(0, 0.6);
    await say('CASE', 'Last night before Jupiter. We\'re celebrating with the last of the pudding.', 4);
    d.lookTarget = G.camera.position; d.talk = 2;
    await say('DARREN', 'The last of YOUR pudding, bro.', 2.4);
    f.lookTarget = G.camera.position;
    await say('FORREST', 'Tomorrow we make history, boys. First people to ever see Jupiter up close.', 4);
    await say('CASE', 'Mateo. Say something for the people back home.', 3);
    m.lookTarget = V(50, 3.6, 59.6);
    await tween(1.2, (k) => { rig.l.lerpVectors(V(50, 1.25, 58.9), V(50, 1.65, 59.8), k); });
    await wait(1.5);
    await say('MATEO', '...Do you guys hear that?', 2.6);
    d.state = 'idle'; f.state = 'idle'; d.lookTarget = V(50, 3.6, 59); f.lookTarget = V(50, 3.6, 59);
    A.play('jingle', 0.25, 0, 0, 6);
    await wait(2.6);
    await say('CASE', '...Hear what?', 2);
    rig.stop();
  } },
];

// a camcorder clip in the middle of a chapter: same OSD, same song, but the chapter's world and people stay put
async function camScene(cam, day, title, fn) {
  await cut(async () => {
    HUD.fade(1); HUD.letterbox(false); G.glitchBase = 0;
    logOSD(true, cam, day, title); A.bgm('cam');
    let tc = 0; const tcs = track((dt) => { tc += dt; const f = (n) => String(Math.floor(n)).padStart(2, '0'); $id('logtc').textContent = `${f(tc / 60)}:${f(tc % 60)}:${f((tc * 30) % 30)}`; });
    try { await fn(); await logEnd(); } finally { tcs(); }
  }, { letterbox: false });
  logOSD(false); A.bgm(null); G.glitchBase = 0;
}
async function runLog(ref, L) {
  await cut(async () => {
    clearNPCs(); G.glitchBase = 0;
    HUD.fade(1); HUD.letterbox(false);
    logOSD(true, L.cam, L.day, L.title);
    G.clockDate = ''; let tc = 0; const tcs = track((dt) => { tc += dt; const f = (n) => String(Math.floor(n)).padStart(2, '0'); $id('logtc').textContent = `${f(tc / 60)}:${f(tc % 60)}:${f((tc * 30) % 30)}`; });
    A.bgm('cam');             // one song for the whole run of tapes: it keeps going from log to log
    try { await L.run(ref); await logEnd(); } finally { tcs(); }
  }, { letterbox: false });
  G.glitchBase = 0; clearNPCs();
}

async function logsChapter() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'normal');
  A.loop('hum', true); A.musicIntensity(0.05);
  G.player.reset(V(18, 0, 34), 0);
  await cut(async () => {
    HUD.fade(1);
    await card('BAKER ARCHIVE', 'CAMERA LOGS', 'Personal recordings made aboard Odyssey 9. Released to the public by Cmdr. Case Owen Baker after his return to Earth, 2012.', 5);
  }, { letterbox: false });
  for (const L of LOGS) { if (G.run !== G.runAtLogs) break; await runLog(ref, L); }
  logOSD(false); A.bgm(null);
  await card('', 'THE NEXT MORNING', 'AUGUST 29, 2011 · DAY 168', 3);
}
// play one log from the menu archive
export async function playLog(i) {
  const ref = shipWorld(); shipLights(ref, 'normal');
  A.loop('hum', true);
  G.player.reset(V(18, 0, 34), 0);
  await runLog(ref, LOGS[i]);
  logOSD(false); A.bgm(null);
}
export const LOG_LIST = LOGS.map((l) => ({ title: l.title, day: l.day, cam: l.cam }));

// a chapter in parts: a death sends you back to the start of the part you were on, not the chapter
function parts(...fns) {
  return async () => {
    const from = G.cpChapter === G.chapter ? (G.cpStage || 0) : 0;
    for (let k = from; k < fns.length; k++) {
      if (k > from) { clearWorld(); speakers = {}; G.player.reset(V(0, 0, 0), 0); }
      G.cpChapter = G.chapter; G.cpStage = k;
      await fns[k]();
    }
  };
}
const joeHidden = (fn) => async () => { G.joeRevealed = false; await fn(); };
export const CHAPTERS = [
  { title: 'T-MINUS', label: 'PROLOGUE', sub: 'Launch Complex 39B · March 14, 2011', run: prologue },
  { title: 'CRUISE', label: 'CHAPTER 01', sub: 'Day 168 · Something jingles in the walls', run: joeHidden(ch1) },
  { title: 'BREACH', label: 'CHAPTER 02', sub: '04:02 · Red alert', run: joeHidden(ch2) },
  { title: 'BLACKOUT', label: 'CHAPTER 03', sub: '04:19 · Main power offline · then down to Europa', run: parts(joeHidden(ch3), joeHidden(ch4)) },
  { title: 'EUROPA', label: 'CHAPTER 04', sub: '06:41 · The crash site · the lock', run: parts(joeHidden(ch5), joeHidden(ch6)) },
  { title: 'ODYSSEY 10', label: 'CHAPTER 05', sub: 'Sep 02 · The second crew', run: async () => { G.joeRevealed = true; await ch7(); } },
];

// test hooks
if (typeof window !== 'undefined') window.__story = { breach: () => hullBreach(G.shipRef, { dur: 6 }), knows: async () => { document.querySelectorAll('.menu').forEach((m) => m.classList.add('hide')); clearWorld(); speakers = {}; spaceWorld(); G.updaters.length = 0; G.mode = 'cut'; G.canSkip = false; HUD.show(false); HUD.letterbox(true); const left = await caseKnows(); window.__knowsLeft = left; window.__knowsDone = true; }, lastWords: (o) => lastWords(o), joeReturns: () => joeReturns(), joeConfession: () => joeConfession(), portrait };
if (typeof window !== 'undefined') Object.assign(window.__story, {
  // map check: build the ship and park the camera
  view: (mood = 'normal') => { document.querySelectorAll('.menu').forEach((m) => m.classList.add('hide')); clearWorld(); speakers = {}; const ref = shipWorld(); shipLights(ref, mood); G.mode = 'cut'; HUD.show(false); HUD.fade(0); window.__ref = ref; return true; },
  cam: (p, l) => camSet(V(...p), V(...l)),
});
if (typeof window !== 'undefined') Object.assign(window.__story, { epi: async () => { clearWorld(); speakers = {}; spaceWorld(); G.updaters.length = 0; G.mode = 'cut'; HUD.show(false); HUD.letterbox(true); await blackboxScene(); await landingScene(); await afterScene(); window.__epiDone = 1; } });
