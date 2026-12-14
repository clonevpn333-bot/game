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
import * as TX from './textures.js';
import { Level } from './level.js';
import { buildGarage, obsMats, quiltTex, gratingTex, drywallTex, woodTex } from './waldron.js';
import { keySwarm, KeyCloud } from './swarm.js';
import { tripTo, intrusive, intrusiveBurst, hardCut, bigFace, breathe, choice } from './trip.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RADIO = new Set(['JOE', 'NICK', 'HOUSTON', 'O9 COMPUTER', 'SHIP COMPUTER', 'MISSION CONTROL', 'ANCHOR', 'LAUNCH CONTROL', 'POD COMPUTER']);
let speakers = {};
let curLook = new THREE.Vector3();

// ---------------- helpers ----------------
// Lines stay up until the player says so (SPACE / click / tap). "Auto" in settings brings back timed lines.
let lineId = 0;
// conversation shots: in a cutscene started with cut(fn, { shots: true }) every line hard-cuts, like a camcorder,
// to whoever is talking. Your own lines cut back to your body cam, looking at whoever you're talking to.
let shotN = 0, shotLast = null;
function convoShot(who, opts) {
  const a = speakers[who];
  if (a && a.root.visible && a.root.parent && a.head && a.root.position.distanceTo(G.player.pos) < 14) {
    a.root.updateMatrixWorld(true);
    const hp = a.head.getWorldPosition(V()), yaw = a.root.rotation.y, side = shotN++ % 2 ? 1 : -1;
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const look = hp.clone().setY(hp.y + 0.08);
    let pos = hp.clone().addScaledVector(fwd, 1.15 + (shotN % 3) * 0.3).addScaledVector(right, side * 0.42).setY(hp.y + 0.1);
    if (G.level && G.level.los && !G.level.los(look, pos)) pos = hp.clone().addScaledVector(fwd, 0.75).setY(hp.y + 0.1);
    if (FP()) { lookGoal.copy(look); shotLast = a; return; }   // Mission 2, first person: you just turn to whoever's talking
    camSet(pos, look); shotLast = a;
  } else if (!FP() && opts.radio === false && !a && shotLast && shotLast.root.parent) {
    // you talking: back to your own body cam, on them
    const P = G.player.pos, hp = shotLast.head.getWorldPosition(V());
    camSet(V(P.x, 1.62, P.z), hp.setY(hp.y + 0.02));
  } else return;
  G.glitchT = Math.max(G.glitchT || 0, 0.06); A.play('click', 0.18);
}
async function say(who, text, dur, opts = {}) {
  const id = ++lineId;
  if (G.autoShots && G.mode === 'cut' && !G.skipping && opts.shot !== false) convoShot(who, opts);
  // only cutscenes wait for you; while you're free to walk around, lines play out on their own
  const manual = G.mode !== 'play' && !G.dialogAuto && !(G.settings && G.settings.dialogAuto) && !opts.auto;
  const radio = (RADIO.has(who) && !speakers[who] && opts.radio !== false) || opts.radio;
  const sn = speakers[who];
  const kind = /COMPUTER|CAPSULE|NANNY/.test(who || '') ? 'sys' : radio ? 'radio' : sn && G.camera && sn.root.position.distanceTo(G.camera.position) > 7 ? 'near' : 'room';
  HUD.sub(who, text, manual, kind);
  if (radio) A.play('radio', 0.5);
  // long enough to actually read it: about fifteen characters a second, whatever the script asked for
  const d = Math.max(dur ?? 0, clamp(1.6 + text.length * 0.068, 2.2, 11));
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
  if (!G.skipping && id === lineId) await wait(0.3);   // a breath between lines
}
async function cut(fn, { letterbox = true, skippable = true, shots = false } = {}) {
  const run = G.run;
  G.mode = 'cut'; G.canSkip = skippable; G.skipping = false; G.autoShots = shots; shotLast = null;
  HUD.letterbox(FP() ? false : letterbox); HUD.show(false); HUD.skip(skippable); HUD.prompt(null);
  if (!FP()) { G.camera.fov = 50; G.camera.updateProjectionMatrix(); }
  else { const P = G.player.pos; eyeY = 1.62; G.camera.position.set(P.x, (P.y || 0) + eyeY, P.z); const d = V(0, 0, -1).applyQuaternion(G.camera.quaternion); curLook.copy(G.camera.position).addScaledVector(d, 4); lookGoal.copy(curLook); syncHead(); walkGoal = null; }
  if (FP()) { ensureHead(); if (!G.updaters.includes(headTurn)) G.updaters.push(headTurn); }
  const P0 = G.player.pos.clone();
  try { await fn(); } finally { G.autoShots = false; }
  if (run !== G.run) return;
  // wherever the scene walked you, don't hand control back inside a wall
  try { const L = G.level, P = G.player.pos; if (FP() && L && L.solid && L.solid(L.cellX(P.x), L.cellX(P.z))) { P.x = P0.x; P.z = P0.z; } } catch (e) { /* worlds without a grid */ }
  G.skipping = false; G.canSkip = false; HUD.skip(false); HUD.letterbox(false); HUD.sub(null);
}
function play() {
  // pick up exactly where your head was pointing
  const c = G.camera.position, P = G.player;
  if (FP() && curLook.lengthSq() > 0) { const dx = curLook.x - c.x, dz = curLook.z - c.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(curLook.y - c.y, Math.hypot(dx, dz)))); }
  G.mode = 'play'; HUD.show(true); G.player.controls = true;
}
// FIRST PERSON, ALWAYS. This is your camcorder, in your hands, in real time: there are no other cameras.
// A scene that asks for a shot from somewhere moves YOU there (you walked over) and turns your head;
// a pan is you walking and turning. Nothing ever cuts to a camera you aren't holding.
// (Mission 2 only: Mission 1 keeps its shots exactly as they were)
const FP = () => G.campaign === 'm2';
const lookGoal = new THREE.Vector3(); let headTurn = null, eyeY = 1.62, hYaw = 0, hPitch = 0, walkGoal = null;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// your head's yaw and pitch, read off the camera (forward = (-sin yaw, 0, -cos yaw), as the player uses)
function syncHead() { const d = V(0, 0, -1).applyQuaternion(G.camera.quaternion); hYaw = Math.atan2(-d.x, -d.z); hPitch = Math.asin(Math.max(-1, Math.min(1, d.y))); }
function faceNow(look) { const c = G.camera.position, dx = look.x - c.x, dz = look.z - c.z; hYaw = Math.atan2(-dx, -dz); hPitch = Math.max(-1.2, Math.min(1.2, Math.atan2(look.y - c.y, Math.max(0.05, Math.hypot(dx, dz))))); }
function eyeAt(pos) { eyeY = Math.min(1.72, Math.max(1.15, pos.y)); G.player.pos.x = pos.x; G.player.pos.z = pos.z; }
function placeEye() { const P = G.player.pos; G.camera.position.set(P.x, (P.y || 0) + eyeY + Math.sin(G.time * 1.7) * 0.006, P.z); }
function ensureHead() {
  if (headTurn) return;
  headTurn = (dt) => {
    if (G.mode !== 'cut') return;
    if (G.feedCam) { G.camera.position.copy(G.feedCam.pos); G.camera.lookAt(G.feedCam.look); return; }   // watching a recording: the frame is the security camera's
    // a scene that wants you somewhere nearby: you walk there, you don't teleport
    if (walkGoal) { const P = G.player.pos, dx = walkGoal.x - P.x, dz = walkGoal.z - P.z, d = Math.hypot(dx, dz), st = Math.min(d, dt * 2.6); if (d < 0.03) walkGoal = null; else { P.x += dx / d * st; P.z += dz / d * st; } }
    placeEye();
    // the head turns by angle, the short way round. (Sliding the look point toward a target behind you dragged it
    // through your own head and flipped the camera.)
    const c = G.camera.position, dx = lookGoal.x - c.x, dz = lookGoal.z - c.z, h = Math.hypot(dx, dz);
    if (h > 0.08) { const k = 1 - Math.exp(-dt * 4.5), gp = Math.max(-1.2, Math.min(1.2, Math.atan2(lookGoal.y - c.y, h))); hYaw += wrapA(Math.atan2(-dx, -dz) - hYaw) * k; hPitch += (gp - hPitch) * k; }
    const cp = Math.cos(hPitch); curLook.set(c.x - Math.sin(hYaw) * cp * 4, c.y + Math.sin(hPitch) * 4, c.z - Math.cos(hYaw) * cp * 4);
    G.camera.lookAt(curLook.x + Math.sin(G.time * 0.9) * 0.01, curLook.y + Math.sin(G.time * 1.3) * 0.008, curLook.z);   // hand-held
  };
  G.updaters.push(headTurn);
}
function camSet(pos, look) {
  if (!FP()) { G.camera.position.copy(pos); curLook.copy(look); G.camera.lookAt(curLook); return; }
  ensureHead(); if (!G.updaters.includes(headTurn)) G.updaters.push(headTurn);
  const P = G.player.pos, d = Math.hypot(pos.x - P.x, pos.z - P.z);
  lookGoal.copy(look);
  if (d > 14 || curLook.lengthSq() === 0) {   // a new place entirely: that's a new scene, not a turn of the head
    walkGoal = null; eyeAt(pos); placeEye(); faceNow(look); curLook.copy(look); G.camera.lookAt(curLook);
  } else { eyeY = Math.min(1.72, Math.max(1.15, pos.y)); walkGoal = d > 0.3 ? V(pos.x, 0, pos.z) : null; }
}
async function camTo(pos, look, dur, e = ease.inOut) {
  if (!FP()) {
    const p0 = G.camera.position.clone(), l0 = curLook.clone();
    await tween(dur, (k) => { G.camera.position.lerpVectors(p0, pos, k); curLook.lerpVectors(l0, look, k); G.camera.lookAt(curLook); }, e);
    return;
  }
  ensureHead(); if (!G.updaters.includes(headTurn)) G.updaters.push(headTurn);
  walkGoal = null; const P = G.player.pos, x0 = P.x, z0 = P.z, y0 = eyeY, ty = Math.min(1.72, Math.max(1.15, pos.y));
  lookGoal.copy(look);
  await tween(dur, (k) => { P.x = x0 + (pos.x - x0) * k; P.z = z0 + (pos.z - z0) * k; eyeY = y0 + (ty - y0) * k; lookGoal.copy(look); }, e);
}
async function fadeTo(v, dur = 1, color = '#000') { document.getElementById('fade').style.background = color; const f0 = +document.getElementById('fade').style.opacity || 0; await tween(dur, (k) => HUD.fade(f0 + (v - f0) * k), ease.linear); }
async function card(c1, c2, c3, dur = 3.2) { HUD.card(c1, c2, c3); await wait(dur); HUD.card(); await wait(0.8); }
function objective(text, pos, label) { HUD.setObjective(text, pos || null, label || ''); if (text) { A.play('beep', 0.5); G.talkWith = null; } }
const near = (p, r) => Math.hypot(G.player.pos.x - p.x, G.player.pos.z - p.z) < r;
const reach = (p, r = 3) => waitFor(() => near(p, r));
// a soft dark smudge on the floor under someone's feet: cheap, and it stops people looking like they float
let CS = null;
function contactShadow() {
  if (!CS) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.5, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    CS = { geo: new THREE.PlaneGeometry(0.95, 0.75).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }) };
  }
  const m = new THREE.Mesh(CS.geo, CS.mat); m.position.y = 0.012; m.renderOrder = 1; m.name = 'contactShadow'; return m;
}
function npc(key, pos, ry = 0, state = 'idle', extra = {}) {
  const a = M.makeAstronaut({ ...M.CREW[key], ...extra });
  a.root.position.copy(pos); a.root.rotation.y = ry; a.state = state;
  G.world.add(a.root); G.npcs.push(a);
  speakers[key.toUpperCase()] = a;
  a.root.add(contactShadow());
  if (extra.collide !== false && G.level) a.col = G.level.addCollider(pos.x - 0.4, pos.x + 0.4, pos.z - 0.4, pos.z + 0.4, 2);
  return a;
}
// ---------------- horror capture helpers ----------------
const hv2 = new THREE.Vector3();
function track(fn) { G.updaters.push(fn); return () => { const i = G.updaters.indexOf(fn); if (i >= 0) G.updaters.splice(i, 1); }; }
function keyProp(scale = 0.4, variant = 'key') { const k = M.makeKey(variant); k.group.scale.setScalar(scale); G.world.add(k.group); return k; }
const headOf = (a) => () => a.head.getWorldPosition(hv2);
// a kie buried in someone's side: the bow and its little face sticking out of the suit, still twitching
function impale(a, { side = 1, y = 0.28 } = {}) {
  const k = M.makeKey('key'); k.group.scale.setScalar(0.2); k.glow = 0.35;
  const b = a._bulk || 1, f = a._wf || 0.2;
  k.group.position.set(side * 0.14 * b, y, f * 0.8); k.group.rotation.set(0.35, side * 0.7, side * 0.5);
  a.torso.add(k.group);
  const stain = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a0606, roughness: 0.75 }));
  stain.position.set(side * 0.14 * b, y - 0.05, f * 0.95); stain.scale.set(0.065, 0.1, 0.015); a.torso.add(stain);
  let t = 0;
  const stop = track((dt) => { t += dt; k.update(dt, 0.2); k.group.rotation.z = side * 0.5 + (Math.sin(t * 0.8) > 0.6 ? Math.sin(t * 15) * 0.05 : 0); });
  return { k, remove() { stop(); k.group.removeFromParent(); stain.removeFromParent(); } };
}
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
const CREWNAME = { myron: 'Myron Gaines', dax: 'Dax', ron: 'Rani Netz', ohne: 'Mark Zimmerman', jason: 'Jason', mercer: 'Dana Mercer', nickeh: 'Nick Eh 30', donut: 'Dr Donut', fair: 'Fair', hollis: 'Hollis Reyes', pratt: 'Dr. Imogen Pratt', vance: 'Teo Vance', rakai: 'Rakai', joe: 'Joseph Bartolozzi', darren: 'Darren Watkins Jr.', matteo: 'Mateo O. Algo', forest: 'Forrest Waldron', case: 'Case D. Baker', nick: 'Nick Stewart', kai: 'Kai', lacy: 'Lacy', pollos: 'Los Pollos' };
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
  // frame the whole head plus shoulders: aim at the head's bounding box, not its neck pivot (that cropped the hair off)
  const hb = new THREE.Box3().setFromObject(a.head), hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
  const fy = hc.y - hs.y * 0.12, dist = Math.max(1.3, hs.y * 3.0);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.05, 30); cam.position.set(hc.x + 0.08, fy + 0.04, hc.z + dist); cam.lookAt(hc.x, fy, hc.z);
  const rt = new THREE.WebGLRenderTarget(W, H); const buf = new Uint8Array(W * H * 4);
  const prevRT = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(prevRT); rt.dispose();
  const img = x.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let i = 0; i < W * 4; i++) { const v = buf[(H - 1 - y) * W * 4 + i]; img.data[y * W * 4 + i] = (i & 3) === 3 ? 255 : Math.min(255, 255 * Math.pow(v / 255, 1 / 2.2)); }
  x.putImageData(img, 0, 0);
  return (portraits[key] = c);
}
// comms panel portraits: the crew get their faces, everyone else gets a channel glyph
const PORTKEY = { CASE: 'case', DARREN: 'darren', FORREST: 'forest', STARLING: 'forest', MATEO: 'matteo', RAKAI: 'rakai', JOE: 'joe', NICK: 'nick', KAI: 'kai', LACY: 'lacy', POLLOS: 'pollos', 'MISSION CONTROL': '$capcom' };
// rendering a face costs a frame on a Chromebook, so they're warmed one at a time between lines
let warmQ = null;
function warmPortraits() {
  if (warmQ) return; warmQ = [...new Set(Object.values(PORTKEY))].filter((k) => !portraits[k]);
  const step = () => { const k = warmQ.shift(); if (!k) return; try { portrait(k); } catch { /* renderer not ready */ } setTimeout(step, 350); };
  setTimeout(step, 200);
}
G.portraitOf = (who) => { const k = PORTKEY[who]; warmPortraits(); return k ? portraits[k] || null : null; };
// hard cut out of the footage to their last words, then back
async function lastWords(o) {
  const nm = o.name.toLowerCase();
  const NAMEKEY = { rakai: 'rakai', darren: 'darren', mateo: 'matteo', forrest: 'forest', joe: 'joe', joseph: 'joe', nick: 'nick', kai: 'kai', lacy: 'lacy', pollos: 'pollos' };
  const key = o.key || NAMEKEY[Object.keys(NAMEKEY).find((k) => nm.includes(k))] || 'case';
  const crew = o.crew || (BB.includes(key) ? BB : O9.includes(key) ? O9 : O10);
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
  G.glitchT = 0.8; G.shake = 0.7; HUD.redFlash(); HUD.caption('a kie, inches from the lens, SCREAMING');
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
  const low = G.quality === 'low', N = Math.round((low ? 260 : 700) * big);
  // the window goes
  A.at('shatter', b.p, 2.2); A.at('boom', b.p, 1, 0.8); A.play('creak', 0.8); A.play('glitch', 0.5);
  G.fx.burst(b.p, new THREE.Color(0xcfe8ff), 90, 12, 0.06, 1.2, 3); G.fx.burst(b.p, new THREE.Color(0xffa040), 40, 9, 0.05, 0.6, 6);
  G.shake = Math.max(G.shake, 0.9); G.glitchT = 0.5; G.expoKick = 0.4; HUD.caption('a window BLOWS OUT');
  if (ref.float) ref.float.fling(b.p, 11);
  A.loop('wind', true);
  // the torrent
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  for (let i = 0; i < N; i++) { life[i] = -rand(0, dur * 0.8); pos[i * 3 + 1] = -999; }
  const cloud = new KeyCloud(N, 0.5);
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
      // after the shutter drops the last of them settle and blink out
      if (pos[j + 1] < -100 || (t > dur + 2 && Math.random() < dt * 1.5)) { cloud.hide(i); if (t > dur + 2) life[i] = -99; } else cloud.set(i, pos[j], pos[j + 1], pos[j + 2], dt);
    }
    cloud.commit();
    // the room is breathing out through the hole: it pulls at you
    if (emitting && G.mode === 'play' && !P.drag) { const dx = b.p.x - P.pos.x, dz = b.p.z - P.pos.z, d = Math.hypot(dx, dz) || 1; const pull = Math.max(0, 1 - d / 14) * 3.2; P.pos.x += dx / d * pull * dt; P.pos.z += dz / d * pull * dt; G.shake = Math.max(G.shake, 0.25); }
    if (Math.random() < dt * 3) { A.at('jingle', b.p, 1.2, 30); }
    if (Math.random() < dt * 1.4) G.fx.burst(V(b.p.x + rand(-3, 3), 3.3, b.p.z + rand(-3, 3)), new THREE.Color(0xffb050), 14, 5, 0.04, 0.5, 9);   // sparks from the ceiling
    if (t > dur + 3.6 && !done) { done = true; stop(); cloud.dispose(); }
  });
  await wait(0.8); HUD.caption('KIES. THOUSANDS OF THEM. POURING IN THROUGH THE HOLE', 0, 'jingle');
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
        ctl.mode = 'wait'; ctl.t = rand(dwell[0], dwell[1]); { const st = pick(acts), nearMe = pp && Math.hypot(pp.x - p.x, pp.z - p.z) < 6; a.state = st === 'wave' && !nearMe ? 'idle' : st; } return;   // only wave when someone is there to wave at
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
  const it = { pos, label, r: opts.r || 2.6, hold: opts.hold, enabled: true, use: () => {
    done = true;
    // if you walked up to a person to do this, that's who you're talking to (they turn to you; nobody else does)
    let best = null, bd = 2.5; for (const n of G.npcs) { const d = Math.hypot(n.root.position.x - pos.x, n.root.position.z - pos.z); if (d < bd) { bd = d; best = n; } }
    G.talkWith = best;
  }, onHoldTick: opts.tick };
  G.interactables.push(it);
  await waitFor(() => done);
  const i = G.interactables.indexOf(it); if (i >= 0) G.interactables.splice(i, 1);
}
function spawn(type, pos, from) {
  if (from === 'vent') {
    G.fx.burst(pos.clone(), new THREE.Color(0xffe0a0), 12, 4, 0.06, 0.5, 9); A.at('ping', pos, 1); blackout(rand(2.6, 4), 0.3);
    // the vent coughs out a cloud of little ones ahead of the big one
    const to = G.player ? V(G.player.pos.x - pos.x, 0.15, G.player.pos.z - pos.z) : V(0, -0.3, 1);
    keySwarm(pos, to, { n: 26, emit: 0.7, life: 1.5, speed: [3, 8], spread: 0.7 });
    A.at('jingle', pos, 0.8);
    if (G.gameTime - (spawn.capT || -99) > 9) { spawn.capT = G.gameTime; HUD.caption('kies POUR out of the vent', 0, 'keys'); }
  }
  return G.enemyMgr.spawn(type, pos.clone(), from);
}
async function wave(list, gap = 0.45) {
  A.musicIntensity(0.85);
  // a big wave announces itself: a river of keys rolls across the ceiling first
  if (list.length >= 3 && list[0][2] === 'vent' && G.mode === 'play') {
    const p0 = list[0][1], p1 = list[list.length - 1][1];
    keySwarm(V(p0.x, 2.9, p0.z), V(p1.x - p0.x, 0, p1.z - p0.z).lengthSq() > 1 ? V(p1.x - p0.x, 0, p1.z - p0.z) : V(1, 0, 0), { n: 70, emit: 1.6, life: 2.4, speed: [6, 11], spread: 0.35, gravity: 0.15, swirl: 0.6, size: 0.48 });
    A.play('keys', 0.6); G.shake = Math.max(G.shake, 0.25);
  }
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
  impale(darren, { side: -1 });   // one of them already got him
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
    await say('DARREN', '(whispering) It\'s in the vents, bro. It\'s in EVERY vent. I wedged this hatch shut with my wrench.', 4.2, AUTO);
    await say('CASE', '(whispering) Darren. Breathe. I\'m here. I got you.', 2.6, AUTO);
    HUD.caption('a kie is buried in Darren\'s side · its little face still twitching');
    await say('DARREN', '(whispering, breathing wrong) One of \'em got me, Case. It\'s IN me, bro. It\'s still moving.', 4, AUTO);
    await say('CASE', '(whispering) Don\'t pull it. Don\'t touch it. Keep your hand on it. Pressure.', 3, AUTO);
    await say('DARREN', '(a weak laugh) I been doing pressure for an hour, bro. I\'m so cold.', 3.2, AUTO);
    await say('DARREN', '(whispering) Case, it ain\'t just the kies. Somebody\'s ON the ship. A MAN. Black suit. Food hold. He LOOKED at me, bro.', 5.2, AUTO);
    await say('CASE', '(whispering) Who?', 1.6, AUTO);
    await say('DARREN', '(whispering) I don\'t KNOW. He had a SHOTGUN, Case. Who brings a shotgun to SPACE?!', 3.8, AUTO);
    // they go right past the grate
    A.play('jingle', 1, 0.7, 0, 22); A.play('keys', 1.1, 0.7, 0.5, 0.9); HUD.caption('kies, right outside the grate');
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
    A.deathSong();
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

// little canvas helpers
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ray vs sphere, for the little keys that aren't real enemies
function raySph(o, d, c, r, maxT) {
  const ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z, tca = ox * d.x + oy * d.y + oz * d.z;
  const d2 = ox * ox + oy * oy + oz * oz - tca * tca; if (d2 > r * r) return -1;
  const t = tca - Math.sqrt(r * r - d2); return t > 0 && t < maxT ? t : -1;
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
  HUD.blackbox({ left: [P('joe'), P('darren'), P('forest')], right: [P('matteo'), P('case')] });
  A.loop('dread', true); A.play('radio', 0.6);
  const L = (k, t, d) => HUD.bbLine(k, t, d);
  L('forest', '07:28 · SOURCE: NOT THIS SHIP\n"I was trying to push a button to go to the moon, and I accidentally pushed a button that made my spaceship go to Jupiter"'); await wait(4.8);
  L('forest', '*anomalous entities breach ship hull*'); A.play('boom', 0.8); A.play('jingle', 0.6, 0, 0, 12); await wait(2.8);
  L('joe', '"Hello?"'); await wait(2.4);
  L('joe', '(signal lost)', true); L('darren', '"IT\'S IN THE VENTS"'); A.play('glitch', 1); await wait(2.8);
  L('darren', '"THE KIES ARE CHASING— wait. I KNOW y—"'); await wait(2.6);
  A.play('shotgun', 1.3); A.play('shotgun', 1.3, 0, 0.5); L('darren', '(signal lost)', true); L('forest', '"What is your status, Forrest?"\n*inaudible*'); await wait(3.2);
  L('forest', '"They learned how to open doors."'); A.play('glitch', 0.6); await wait(2.6);
  L('forest', '"If you\'re watching this... find him."'); await wait(2.6);
  L('forest', '(connection lost)', true); L('matteo', '"OH NO! HELP! THE KIES ARE CHASING ME!"'); A.scream(2, 0.45); await wait(2.8);
  L('matteo', '"KIES, KIES, KIES!"'); A.play('jingle', 0.9, 0, 0, 24); A.play('keys', 1, 0, 0.3, 0.8); await wait(2.8);
  L('matteo', '(missing, presumed dead)', true); L('case', '"I GOT THE GUN"'); for (let i = 0; i < 10; i++) A.play('rifle', 0.7, 0, i * 0.06); await wait(2.6);
  L('case', '*shooting*\n"RELOADING!"'); A.play('magout', 0.8); A.play('magin', 0.8, 0, 0.9); await wait(2.6);
  L('case', '*shooting*\n"AHH!" *grazed*'); for (let i = 0; i < 12; i++) A.play('rifle', 0.8, 0, i * 0.06); A.play('keydie', 0.7, 0, 0.5); await wait(2.6);
  L('case', '"8... 7... 6... 5..."'); for (let i = 0; i < 4; i++) A.play('beep', 0.8, 0, i * 0.55); await wait(2.6);
  L('case', '*launch*\n*alien war cry*'); A.play('boom', 0.9); A.play('roar', 1, 0, 0.6); await wait(3);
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
  HUD.news('BLACK BOX DISASTER', '4 confirmed deceased · 1 missing · Case D. Baker sole survivor', 'BLACK BOX DISASTER; 4 CONFIRMED DECEASED, 1 MISSING. CASE D. BAKER, LISTED MISSING PRESUMED DEAD, FOUND ALIVE. • EARLY SPECULATIONS POINT TO BAKER\'S WEIGHT EXCEEDING SPACE LIMITS CAUSING BREACH • OFFICIALS DENY THIS CLAIM AS THE EVIDENCE IS INCONCLUSIVE • ');
  await fadeTo(0, 1.2);
  await say('REPORTER', 'Is he alive?! IS HE ALIVE?!', 2.4);
  await say('CROWD', 'HE\'S ALIVE! HE\'S WALKING!', 2.2);
  await say('RESCUER', 'Back up! BACK UP! Give him some fucking room!', 2.8);
  HUD.caption('camera shutters · people shouting his name');
  await say('ANCHOR', 'Four confirmed deceased, one missing. Commander Case D. Baker, listed missing and presumed dead, came ashore this morning.', 5.4);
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
  const mem = HUD.memorial([['rakai', 'Rakai'], ['darren', 'Darren Watkins Jr.'], ['forest', 'Forrest Waldron'], ['matteo', 'Mateo O. Algo'], ['joe', 'Joseph J. Bartolozzi']].map(([k, n]) => ({ pic: portrait(k), name: n })));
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
  HUD.news('JOE BARTOLOZZI FOUND ALIVE', 'Listed dead aboard the Black Box · pulled from a drifting escape pod · 36 days later', 'BARTOLOZZI WAS NOT ON THE OFFICIAL ROSTER • POD RECOVERED IN THE PACIFIC • AGENCY STILL INSISTS THE BLACK BOX WAS ON A MOON RUN • CASE BAKER DECLINED TO COMMENT •');
  HUD.caption('camera shutters clicking');
  await fadeTo(0, 0.8);
  await say('ANCHOR', 'In a story nobody can explain, Joseph Bartolozzi, listed dead aboard the Black Box, was pulled from an escape pod in the Pacific. A month after Case Baker came home.', 7);
  await say('JOE', 'I don\'t remember much. It was dark. I said hello. And then I woke up in that pod.', 4.2, { radio: false });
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
    [1.0, 'Oh my dear, the kies are almost here'], [4.6, 'We got it, fire to the sky'], [6.9, 'We lost it, see'],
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
  HUD.psa({ big: 'THEY ARE REAL.', sm: 'Welcome them home. Do not ask them about the kies.', fine: 'Dept. of Public Reassurance · this message has been approved' });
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
  const back = ['rakai', 'darren', 'forest'];
  const crew = back.map((k, i) => { const a = npc(k, V(-1.1 + i * 1.1, Y2, 0), 0, 'wave', { collide: false, helmet: false }); delete speakers[k.toUpperCase()]; return a; });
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
  HUD.news('THEY\'RE HOME', 'Three lost Black Box crew found alive · recovered the same morning as Bartolozzi', 'RAKAI, WATKINS JR. AND WALDRON RECOVERED ALIVE • AGENCY: "A MIRACLE" • ALL THREE IN GOOD HEALTH • MATEO ALGO STILL MISSING • CASE BAKER STILL IN QUARANTINE • ');
  HUD.caption('camera shutters clicking');
  say('ANCHOR', '...three members of the Black Box crew, all listed dead, all alive. Found on the beach this morning. Nobody can say how.', 4.4, AUTO);
  await until(23.2);
  // "in one form we will survive"
  crew.forEach((a) => { a.state = 'idle'; });
  HUD.caption('all three turn to the camera at exactly the same time');
  await until(23.5);
  crew.forEach((a) => a.setGlowEyes(true)); glowT = 1.8;
  await until(26.3);
  // the chant: "oh, I'll go..."
  unison = true; crew.forEach((a) => { a.state = 'wave'; });
  say('ALL THREE', '(in unison) It feels good to be home.', 3.4, AUTO);
  await until(30.4);
  say('REPORTER', 'Darren! DARREN! How does it feel to be home?!', 2.4, AUTO);
  await until(33);
  say('DARREN', '(flat) ...siu.', 1.8, AUTO);
  await until(35);
  say('ANCHOR', 'Six miles from Joseph Bartolozzi\'s pod. Same morning. Same tide.', 3.6, AUTO);
  await until(39.3);
  // the song's own news break: the story nobody can explain
  unison = false; A.play('jingle', 0.35, 0, 0, 6); HUD.caption('very faintly: kies');
  HUD.news('THE BLACK BOX · WHAT HAPPENED?', 'Details unknown · agency "investigating further"', 'CAUSE OF BLACK BOX INCIDENT STILL UNKNOWN • AGENCY: "IT WAS A MOON RUN" • RETURNED CREW DECLINE ALL INTERVIEWS • ');
  { const dp2 = crew[1].root.position; camTo(V(dp2.x, Y2 + 1.62, 1.6), V(dp2.x, Y2 + 1.55, 0), 8.5); }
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
function recShip(name, pre = 'FLT RECORDER // ') { const el = document.getElementById('recship'); if (el) el.textContent = name; const p = document.getElementById('recpre'); if (p) p.textContent = pre; }
async function joeConfession() {
  await fadeTo(1, 1);
  await card('', 'MARCH 2014', 'THREE YEARS LATER · audio recovered from the Bartolozzi residence', 3.6);
  A.play('radio', 0.6); HUD.caption('tape hiss');
  await say('JOE', '(on tape) My name is Joseph Bartolozzi. They cut me from the Black Box a week before launch. So I put myself back on. Somebody needs to know what I did.', 5.6, { radio: true });
  await say('JOE', '(on tape) Nothing I did on that ship was an accident. Not the lift. Not the airlock. Not "hello?".', 4.6, { radio: true });
  // what Joe saw
  clearWorld(); speakers = {};
  const ref = shipWorld(); shipLights(ref, 'dark'); A.loop('alarm', false);
  G.vhsBoost = 0.7; G.glitchBase = 0.1; recShip('THE BLACK BOX · J.B.');
  const red = new THREE.PointLight(0xff2a1a, 18, 14, 1.4); red.position.set(51.5, 2.6, 72.5); G.world.add(red);
  const eye = V(53.8, 1.62, 75);
  const d = npc('darren', V(50, 0, 72.2), Math.atan2(eye.x - 50, eye.z - 72.2), 'kneel', { collide: false }); d.lookTarget = eye;
  impale(d, { side: -1 });
  const rig = handheld(eye, V(50, 1.35, 72.2), 1.3);
  await fadeTo(0, 0.6);
  HUD.caption('Darren on his knees by the reactor · a kie buried in his side · barely holding on');
  await say('DARREN', '(barely holding on) Joe? JOE?! What the fuck, man? What the fuck are you doing on the ship?!', 3.6);
  await say('DARREN', 'Please. Please, bro. I didn\'t see nothing. I won\'t say shit. I won\'t say SHIT, I swear!', 4.4);
  await say('JOE', 'Say you swear to God.', 2.4, { radio: false });
  await say('DARREN', 'I swear to God! I swear to God, Joe, please, PLEASE, I got my mom, I got my little brother, please—', 4.2);
  A.play('pump', 1.1); HUD.caption('shotgun pumps');
  await wait(0.5);
  A.play('shotgun', 1.9); G.fx.muzzle(V(53.5, 1.4, 74.7)); HUD.caption('SHOTGUN BLAST'); G.shake = 0.6;
  await wait(0.25); HUD.fade(1); await wait(1.4);
  // the grate by the floor. Two eyes in the dark behind it.
  d.root.visible = false;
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
  await say('JOE', '(on tape) I stood there a long time. Then I walked away. The kies had the rest of the ship. I just opened the doors for them.', 5, { radio: true });
  await wait(0.6);
  for (const e of gr.children.slice(-2)) e.visible = false; HUD.caption('the eyes close');
  await wait(1.2);
  gr.removeFromParent();
  await fadeTo(1, 1);
  rig.stop(); red.removeFromParent(); G.glitchBase = 0; G.vhsBoost = 0.4;
  await say('JOE', '(on tape) Rakai was me. On accident. That one was really, really me.', 3.8, { radio: true });
  await say('JOE', '(on tape) Then I went down to the hold and said hello into the dark. And the dark said it back. In my voice.', 5, { radio: true });
  await say('JOE', '(on tape) I don\'t remember the part where they got me. I remember standing up after. I felt great.', 4.6, { radio: true });
  await say('JOE', '(on tape) Darren. Forrest. They say that was me too. My hands. My face. Their idea.', 4.4, { radio: true });
  await say('JOE', '(on tape) ...Except Mateo. I went down to Europa to finish it. I missed. I never miss.', 4.6, { radio: true });
  await say('JOE', '(on tape) Then I came home in the third pod, a month late, and you all called me a fucking hero.', 4.6, { radio: true });
  await say('JOE', '(on tape) They kept their promise. My family\'s safe.', 3, { radio: true });
  A.play('jingle', 1.2, 0, 0, 30);
  await wait(1.6);
  await say('JOE', '(on tape) ...So why the fuck are they back in my walls?', 3.2, { radio: true });
  A.play('jingle', 1.4, -0.5, 0.2, 30); A.play('keys', 1.4, 0, 0.6, 0.8); G.glitchT = 1;
  await wait(1.6);
  A.play('radio', 1); HUD.caption('tape ends');
  await wait(1.6);
  await card('JOSEPH J. BARTOLOZZI', 'KILLED THEM ALL · ALMOST', 'never charged · whereabouts unknown since March 2014', 4.2);
  G.vhsBoost = 0;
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
  { id: 1, day: 'AUG 26 · 23:10', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 01 — "the bois trip"', async run(ref) {
    const c = npc('case', V(20, 0, 30.4), 0, 'film', { collide: false });
    const d = npc('darren', V(21.8, 0.5, 27), 0.5, 'float', { collide: false });
    const f = npc('forest', V(17.2, 0, 27.4), 0.4, 'wave', { collide: false });
    const r = npc('rakai', V(19.4, 0, 26.6), 0, 'idle', { collide: false });
    const stop = selfie(c);
    for (const a of [d, f, r]) a.lookTarget = G.camera.position;
    let t0 = 0; const bob = track((dt) => { t0 += dt; d.root.position.y = 0.5 + Math.sin(t0 * 1.4) * 0.25; d.root.rotation.z = Math.sin(t0 * 0.7) * 0.4; });
    await fadeTo(0, 0.6);
    await say('CASE', 'Commander\'s log, launch night. Officially: a supply run to the Moon. Unofficially...', 4.4);
    d.talk = 2.5; await say('DARREN', 'THE BOIS TRIP! JUPITER! SIUUUU!', 2.4);
    await say('FORREST', 'Shh! The agency can\'t know! Hi Mom!', 2.4);
    r.state = 'wave'; await say('RAKAI', 'Day one on the crew. Y\'all are crazy. I\'m in.', 3);
    // and then a sixth face
    const j = npc('joe', V(21.2, 0, 29.2), -2.4, 'wave', { collide: false }); j.lookTarget = G.camera.position;
    A.play('hit', 0.4);
    await say('JOE', 'Hi internet!', 1.6, { radio: false });
    await say('CASE', '...Joe. How are you on this ship.', 2.4);
    await say('JOE', 'Accident! Total accident. I\'m crew now, though. Right? Right, guys?', 3.4, { radio: false });
    await say('DARREN', 'NO.', 1.2);
    stop(); bob();
  } },
  { id: 2, day: 'AUG 27 · 13:05', cam: 'D. WATKINS JR. · VLOG CAM', title: 'LOG 02 — "SPEED IN SPACE ep. 2"', async run(ref) {
    const d = npc('darren', V(46, 0, 54), -Math.PI / 2, 'film', { collide: false });
    const c = npc('case', V(50, 0, 49.8), 0, 'eat', { collide: false }); holdProp(c, PROP.pudding(), 'L');
    const r = npc('rakai', V(52.6, 0, 50.2), -0.6, 'idle', { collide: false });
    const j = npc('joe', V(58.6, 0, 58.4), -2.4, 'idle', { collide: false });
    const ball = PROP.ball(); ball.position.set(45.4, 0, 54.5); G.world.add(ball);
    const stop = selfie(d);
    await fadeTo(0, 0.6);
    await say('DARREN', 'WHAT\'S GOOD Y\'ALL! Episode two! We are NOT at the Moon right now. Don\'t tell nobody. Today: does the ball hit different in space?', 6);
    stop(); d.root.visible = false;
    const rig = handheld(V(46.6, 1.75, 53.9), V(45.4, 0.2, 54.5), 1.4);
    await wait(1);
    await say('DARREN', 'Watch this. WATCH THIS.', 1.8);
    const p0 = ball.position.clone(), p1 = V(50, 1.75, 49.9);
    A.play('hit', 0.6);
    await tween(2.2, (k) => { ball.position.lerpVectors(p0, p1, k); ball.position.y += Math.sin(k * Math.PI) * 1.2; ball.rotation.x += 0.08; rig.l.copy(ball.position); }, ease.linear);
    A.play('hit', 1); c.state = 'idle'; c.lookTarget = G.camera.position;
    tween(1.5, (k) => { ball.position.set(p1.x + k * 1.5, 1.75 - k * 1.7, p1.z - k * 0.8); });
    await say('CASE', 'DARREN.', 1.6);
    r.state = 'wave'; r.lookTarget = G.camera.position;
    await say('RAKAI', 'HAHAHA! Run it back! Run it back!', 2.2);
    await say('DARREN', 'SIUUUUU!', 1.8);
    // the camera drifts past the corner. Joe isn't laughing.
    await tween(1.6, (k) => { rig.l.lerpVectors(V(50, 1.4, 50), V(58.6, 1.6, 58.4), ease.inOut(k)); });
    j.lookTarget = G.camera.position;
    await wait(1.8);
    await say('DARREN', '...Bro why Joe always STARING like that.', 2.4);
    rig.stop(); ball.removeFromParent();
  } },
  { id: 3, day: 'AUG 27 · 19:30', cam: 'F. WALDRON · FLIGHT DECK CAM', title: 'LOG 03 — "the button"', async run(ref) {
    const f = npc('forest', V(43.5, 0, 7.2), Math.PI, 'type', { collide: false });
    const d = npc('darren', V(48.4, 0, 7.6), Math.PI - 0.5, 'idle', { collide: false });
    const rig = handheld(V(46.4, 1.55, 10.6), V(45.4, 1.25, 7), 0.15);
    await fadeTo(0, 0.6);
    await say('FORREST', 'Flight log, day two. Moon\'s behind us. Jupiter\'s about the size of a grape out the window.', 4.6);
    f.state = 'sit'; f.lookTarget = G.camera.position;
    await say('FORREST', 'For the record: this console has a Moon button and a Jupiter button. They are RIGHT next to each other. Bad design.', 5);
    d.lookTarget = f.head.getWorldPosition(new THREE.Vector3());
    await say('DARREN', 'You did that on PURPOSE, bro.', 2);
    await say('FORREST', 'I did it on purpose ONCE before. Saturn, 1980. Me and my partner, Bouze Fate. Nobody believed us either.', 5);
    await say('DARREN', 'You was not in space in 1980.', 2.2);
    await say('FORREST', 'Swear on it.', 1.6);
    await say('DARREN', '...Swear on it?', 1.6);
    await say('FORREST', 'Swear on it.', 1.6);
    A.play('jingle', 0.2, -0.4, 0, 5);
    rig.stop();
  } },
  { id: 4, day: 'AUG 28 · 09:12', cam: 'RAKAI · PHONE', title: 'LOG 04 — "first week on the job"', async run(ref) {
    const r = npc('rakai', V(146, 0, 56), Math.PI, 'film', { collide: false });
    const j = npc('joe', V(144.6, 0, 61.2), Math.PI, 'idle', { collide: false });
    const stop = selfie(r, { dist: 0.6, side: 0.1 });
    await fadeTo(0, 0.6);
    await say('RAKAI', 'Day three on the Black Box! Look at this. LOOK at this.', 3);
    stop(); r.root.visible = false;
    const rig = handheld(V(146, 1.7, 56.4), V(128, 6, 70), 1);
    await wait(2.2);
    await say('RAKAI', 'Four hundred tons of food. Racks to the ceiling. I can\'t even see the ceiling, bro.', 4.2);
    await tween(1.6, (k) => { rig.l.lerpVectors(V(128, 6, 70), V(144.6, 1.6, 61.2), ease.inOut(k)); });
    j.lookTarget = G.camera.position;
    await say('RAKAI', '...Joe. You good? You\'ve been following me since breakfast.', 3.2);
    await say('JOE', 'Just helping! I\'m crew now. Crew helps.', 2.8, { radio: false });
    await say('RAKAI', 'I\'m doing pallets, man. You don\'t gotta help with pallets.', 3);
    await wait(1.2);
    await say('JOE', 'Where\'s the airlock, Rakai?', 2.2, { radio: false });
    rig.stop();
  } },
  { id: 5, day: 'AUG 28 · 23:40', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 05 — "one less"', async run(ref) {
    const lamp = new THREE.PointLight(0xffd9a8, 3, 5, 1.6); lamp.position.set(18, 1.2, 31.5); G.world.add(lamp);
    const c = npc('case', V(18, 0, 30.4), 0, 'film', { collide: false });
    const stop = selfie(c, { dist: 0.55, side: -0.1 });
    await fadeTo(0, 0.5);
    await say('CASE', '(whispering) Day three. Almost midnight. We lost Rakai today.', 3.6);
    await say('CASE', 'Joe says it was his elbow. Joe says everything is an accident.', 3.6);
    await say('DARREN', '(from the next bunk) Joe ain\'t right, bro. He was SMILING after. I seen it.', 3.6);
    await say('CASE', 'He was in shock, Darren.', 2);
    await say('DARREN', '(from the next bunk) Swear on it. He was smiling.', 2.8);
    A.play('jingle', 0.3, 0.6, 0, 6); HUD.caption('very faint jingling, in the vent above the bunks');
    await wait(1.6);
    await say('CASE', '...Seven-thirty. We see the rock. We go home.', 2.8);
    stop(); lamp.removeFromParent();
  } },
  { id: 6, day: 'AUG 29 · 03:02', cam: 'M. ALGO · PERSONAL CAM', title: 'LOG 06 — (untitled)', async run(ref) {
    const lamp = new THREE.PointLight(0xdfe8ff, 5, 6, 1.6); G.world.add(lamp); const lampT = track(() => lamp.position.copy(G.camera.position).add(V(0, -0.1, 0)));
    const m = npc('matteo', V(116, 0, 104), Math.PI / 2, 'film', { collide: false });
    const stop = selfie(m, { dist: 0.55, side: 0.1 });
    G.glitchBase = 0.08;
    await fadeTo(0, 0.8);
    await say('MATEO', '(whispering) Three A.M. In the freezer. Couldn\'t sleep. Rakai\'s bunk is right above mine.', 4.4);
    await say('MATEO', 'I came down for a pudding and... listen.', 2.8);
    A.play('jingle', 0.6, 0.5, 0, 9); A.play('roar', 0.12, 0.5, 0.6);
    HUD.caption('in the vents: something like chanting. Like a war chant. Made of kies.', 0.5, 'jingle');
    m.lookTarget = V(116, 6.5, 100); stop(); m.state = 'idle';
    const r = handheld(G.camera.position.clone(), V(116, 6.5, 100), 1.6);
    await wait(3);
    await say('MATEO', '...It\'s singing. Something in the vents is singing.', 2.8);
    G.glitchT = 1.2; A.play('glitch', 1);
    await wait(0.8);
    r.stop(); lampT(); lamp.removeFromParent(); G.glitchBase = 0;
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

// play one log from the menu archive
export async function playLog(i) {
  const ref = shipWorld(); shipLights(ref, 'normal');
  A.loop('hum', true);
  G.player.reset(V(18, 0, 34), 0);
  await runLog(ref, LOGS[i]);
  logOSD(false); A.bgm(null);
}
export const LOG_LIST = LOGS.map((l) => ({ title: l.title, day: l.day, cam: l.cam }));

// =====================================================================
// THE BLACK BOX — the main story, rebuilt on the black box audio.
// The bois took an agency food freighter to see a meteor near Jupiter. Nobody was supposed to know.
// =====================================================================
const BB = ['case', 'darren', 'forest', 'matteo', 'rakai', 'joe'];
const BBNAME = { case: 'CASE', darren: 'DARREN', forest: 'FORREST', matteo: 'MATEO', rakai: 'RAKAI', joe: 'JOE' };
function crewStrip(dark = {}) { HUD.crew(BB.map((k) => ({ key: k, pic: portrait(k), name: BBNAME[k], dark: !!dark[k], label: dark[k] }))); }
// a body cam drops off the strip
function signalLost(key, label = 'SIGNAL LOST') {
  if (!HUD.crewDark(key, label)) return;
  A.play('glitch', 0.6); A.play('beep', 0.7, 0, 0.15); A.play('beep', 0.7, 0, 0.45);
  HUD.caption(`${BBNAME[key]}'S BODY CAM · ${label}`, 0, 'beep');
}
// a crew death, the way the tape remembers it: the frame freezes and stutters red, the ear rings,
// then their face fills the dark and their own words come back at you. Nothing graphic: just loss.
async function deathMoment(key, words, { dist = 8, hue = 2.6 } = {}) {
  A.play('ring', 0.9); A.play('glitch', 0.8); G.glitchT = 0.7; G.shake = Math.max(G.shake || 0, 0.6);
  document.body.classList.add('whiteout'); await wait(0.07); document.body.classList.remove('whiteout');
  G.freeze = true; G.trip = 0.6; G.tripHue = hue;
  for (let i = 0; i < 6; i++) { HUD.fade(i % 2 ? 0 : 0.85); G.glitchT = 0.5; await wait(0.14); }
  G.freeze = false; HUD.fade(0.3);
  const dir = G.camera.getWorldDirection(V()); dir.y = 0; dir.normalize();
  const p = G.camera.position.clone().addScaledVector(dir, dist); p.y = G.camera.position.y - 0.4;
  const face = bigFace(key, p, 6, { open: 0.25 });
  G.trip = 0.85; G.tripHue = 1.3; A.loop('dread', true);
  await intrusiveBurst(words, { n: 12, gap: 0.15 });
  face.remove(); A.loop('dread', false);
  G.trip = 0; G.tripHue = 0; HUD.fade(1); await wait(0.5);
}
// the agency keeps calling Forrest. Every answer is lost in the static.
function autoDial({ every = [22, 34], first = 6 } = {}) {
  let t = first, n = 0;
  const ask = ['This is mission control. What is your status, Forrest?', 'Black Box, mission control. Forrest, what is your status?', 'Forrest Waldron, this is mission control. Do you read?'];
  return track((dt) => {
    if (G.mode !== 'play' || G.lineWait) return;
    if ((t -= dt) > 0) return;
    t = rand(every[0], every[1]);
    say('MISSION CONTROL', ask[n++ % ask.length], 3, { auto: true, radio: true }).then(() => say('FORREST', '(radio) *inaudible*', 2, { auto: true, radio: true }), () => {});
  });
}
// the keys learned the crew's voices. Now they use them: from the vents, from behind doors, calling for Case.
const MIMIC = {
  forest: ['"FORREST"', ['(from the vents) Case? It\'s me. I opened the door. You can come up now.', '(behind the wall) Moon button. Jupiter button. Moon button. Jupiter button.', '(from the vents) Case, it\'s getting quiet in here. That\'s good.']],
  rakai: ['"RAKAI"', ['(from the vents) Commander! Pallet nine is jammed. Two minutes and I\'m out.', '(from the vents) Day one on the crew. Y\'all are crazy. I\'m in.']],
  joe: ['"JOE"', ['(from the vents) Hello?', '(from the vents) Hey! HEY! Guys! Wait up!']],
  darren: ['"DARREN"', ['(from the vents) CASE! Bro! It\'s me! Open up, bro!', '(from the vents) SIUUU... siuuu... siu.']],
  matteo: ['"MATEO"', ['(from the vents) Case... I don\'t wanna die in a pantry.', '(from the vents) Case? Pod two\'s fine. Come see. Come see, Case.']],
};
function mimic(keys, { every = [20, 32], first = 9 } = {}) {
  let t = first, n = 0;
  const lines = keys.flatMap((k) => MIMIC[k][1].map((l) => [MIMIC[k][0], l]));
  const ans = ['That\'s not him. Keep moving.', 'Don\'t answer it.', '...That\'s not him.', 'It\'s copying them. Don\'t look at the vents.'];
  return track((dt) => {
    if (G.mode !== 'play' || G.lineWait) return;
    if ((t -= dt) > 0) return;
    t = rand(every[0], every[1]);
    const [who, l] = lines[(n * 3 + 1) % lines.length];
    A.play('keys', 0.35, rand(-0.8, 0.8)); G.glitchT = Math.max(G.glitchT || 0, 0.15);
    say(who, l, 3.2, { auto: true }).then(() => (n++ % 2 ? null : say('CASE', ans[(n >> 1) % ans.length], 2, { auto: true })), () => {});
  });
}
// the crew live here: they wander, they bark at you, they jog to their post when the story needs them
function crewLife(a, post, o) { a.name = BBNAME[a.key] || a.name; return life(a, post, o); }
function crewNpc(key, pos, ry, state, extra = {}) { const a = npc(key, pos, ry, state, extra); a.key = key; a.name = BBNAME[key]; return a; }

// ---------------------------------------------------------------------
// PROLOGUE – THE BOIS TRIP
// ---------------------------------------------------------------------
async function bbPrologue() {
  speakers = {};
  const ref = padWorld();
  ref.crew.forEach((a) => { speakers[a.key.toUpperCase()] = a; a.lookTarget = V(0, 1.6, 8); });
  G.clockDate = 'AUG 26 2011'; G.clockBase = 21 * 3600 + 40 * 60;
  A.loop('wind', true); A.musicIntensity(0.1);
  // Joe, coming in late from the parking lot with a clipboard
  const joe = npc('joe', V(14, 0, 9), -2.2, 'walk', { collide: false });
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.8 })); joe.hold('L', clip);
  joe.root.visible = false;
  // agency flight director, at the rope line
  const nick = npc('nick', V(5.4, 0, -0.6), -0.6, 'idle', { collide: false, suitColor: 0x24324e });
  await cut(async () => {
    G.vhsBoost = 0.5;
    camSet(V(0, 4, 30), V(0, 18, -40));
    HUD.fade(1);
    await fadeTo(0, 2);
    await card('AGENCY LAUNCH COMPLEX · FLORIDA', 'AUGUST 26, 2011', 'T-MINUS 00:40:00', 3);
    HUD.news('WNX NEWS · LIVE', 'Agency freighter "the Black Box" leaves for the Moon tonight', 'ROUTINE RESUPPLY RUN • 400 TONS OF FOOD FOR LUNAR STATION • CREW OF FIVE: BAKER, WATKINS JR., WALDRON, ALGO AND NEWCOMER RAKAI • BACK IN NINE DAYS • ');
    camTo(V(0, 1.55, 6.2), V(0, 1.3, 0), 7, ease.out);
    await say('ANCHOR', 'Good evening. Tonight the agency\'s biggest freighter, the Black Box, leaves on a routine supply run to the Moon. Four hundred tons of food.', 5);
    await say('ANCHOR', 'A crew of five posed for one last photo before boarding.', 3.4);
    await say('DARREN', '(under his breath) The MOON. Yeah. Totally. The Moon, bro.', 3);
    await say('FORREST', '(whispering) Shh! Officially we are going to the Moon.', 2.8);
    await say('FORREST', '(whispering) Unofficially... there\'s a meteor passing Jupiter this week. Once in a lifetime, boys.', 4);
    await say('CASE', 'The bois trip. Three days out, look at a rock, three days back. Nobody has to know.', 4);
    await say('MATEO', 'Four hundred tons of pudding and a meteor. Best job I ever had.', 3.4);
    await say('RAKAI', 'First day on the crew and we\'re already lying to the agency. I love y\'all.', 3.6);
    await say('DARREN', 'RAKAI! THE NEW GUY! SIUUU!', 2.4);
    // and here comes Joe
    joe.root.visible = true; joe.lookTarget = null;
    tween(4.2, (k) => { joe.root.position.set(14 - k * 7.6, 0, 9 - k * 8.2); }, ease.linear).then(() => { joe.state = 'talk'; joe.lookTarget = G.camera.position; }, () => {});
    camTo(V(4.4, 1.2, 6.6), V(6.4, 1.5, 0.8), 2.4, ease.inOut);
    await say('JOE', 'Hey! HEY! Guys! Wait up!', 2.2, { radio: false });
    await wait(1.2);
    ref.crew.forEach((a) => { a.lookTarget = joe.root.position.clone().setY(1.6); });
    await say('CASE', '...Joe? Joe, you got cut. Last week. They took your badge.', 3.4);
    await say('JOE', 'Reinstated! Look. Paperwork. It\'s got a stamp and everything.', 3.4, { radio: false });
    HUD.caption('the stamp is drawn on in ballpoint pen');
    await say('DARREN', 'Bro that stamp is in BALLPOINT.', 2.4);
    nick.lookTarget = joe.root.position.clone().setY(1.6);
    await say('NICK', '(Flight Director) Bartolozzi, you are not on my roster. Behind the rope. Now.', 3.6, { radio: false });
    await say('JOE', 'Totally, Nick. Behind the rope. Yep. Love the rope.', 3, { radio: false });
    await G.evidence('m1_manifest');
    HUD.news(null);
    await fadeTo(1, 0.8);
    [...ref.crew, joe, nick].forEach((a) => { a.root.visible = false; });
    camSet(V(70, 6, 75), V(0, 30, -45));
    G.vhsBoost = 0.25;
    await fadeTo(0, 1);
    await say('LAUNCH CONTROL', 'T-minus ten. Nine. Eight. Seven...', 3);
    await say('JOE', '(crew channel) ...Uh. Guys? The cargo lift door closed. I think I\'m on the ship.', 3.4, { radio: true });
    await say('CASE', '(crew channel) JOE?!', 1.4, { radio: true });
    await say('JOE', '(crew channel) I got on by accident! Total accident!', 2.6, { radio: true });
    await say('DARREN', '(crew channel) HOW DO YOU GET ON A ROCKET BY ACCIDENT?!', 2.6, { radio: true });
    await say('LAUNCH CONTROL', 'Main engine start. Three. Two. One.', 2.6);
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
    await say('ANCHOR', '...and liftoff. The Black Box is on its way to the Moon, five crew aboard.', 4);
    await say('JOE', '(crew channel) Six!', 1.4, { radio: true });
    camTo(V(55, 10, 60), V(0, 90, -45), 6, ease.inOut);
    await wait(4.5);
    await fadeTo(1, 1.5);
    G.updaters.splice(G.updaters.indexOf(up), 1);
    A.loop('rumble', false); A.loop('wind', false);
    G.vhsBoost = 0;
    await card('', 'AUGUST 28, 2011', 'DAY 3 · NOWHERE NEAR THE MOON', 3.2);
  });
}

// ---------------------------------------------------------------------
// CHAPTER 1 – DAY 3: life on the Black Box. Then the airlock.
// ---------------------------------------------------------------------
const COMMONS = [V(40, 0, 47), V(55, 0, 47), V(58, 0, 58), V(41, 0, 60), V(48, 0, 51), V(52, 0, 61)];
const HALLWAY = [V(36, 0, 30), V(46, 0, 30), V(55, 0, 30), V(46, 0, 22), V(46, 0, 39)];
function outsideShot() {
  // the Black Box from outside, far off in the dark where the interior can't be seen
  const set = new THREE.Group(); set.position.set(46, 150, -250); G.world.add(set);
  const ext = M.makeShipExterior(); ext.root.scale.setScalar(1.8); ext.root.rotation.set(0.08, 0.9, 0.05); set.add(ext.root);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6); sun.position.set(80, 40, 60); set.add(sun); set.add(sun.target);
  set.add(new THREE.AmbientLight(0x404a60, 0.3));
  const door = new THREE.PointLight(0xff4020, 30, 20, 1.5); door.position.set(4, 1, 6); set.add(door);
  return set;
}
async function airlockScene(ref, rakai, joe) {
  const AL = ref.airlock, AUTO = { auto: true };
  const pallet = M.makeCrate(1.6, 1.2, 1.6, 'RATIONS · PALLET 9'); pallet.position.set(154.4, 0, 47.2); G.world.add(pallet);
  rakai.root.position.set(153.2, 0, 45.4); rakai.root.rotation.y = Math.PI / 2; rakai.state = 'fix'; rakai.lookTarget = null;
  joe.root.position.set(149.0, 0, 51.6); joe.root.rotation.y = Math.PI / 2; joe.state = 'idle';
  let out = null;
  await cut(async () => {
    camSet(V(147.4, 1.7, 50.6), V(153.5, 1.4, 46));
    await say('RAKAI', '(intercom) Commander! Pallet nine is jammed on the outer rail. Two minutes and I\'m out.', 3.8, { radio: true });
    joe.lookTarget = G.camera.position;
    await say('JOE', 'I got the door, Rakai! Crewmate Joe, on the job!', 2.8);
    await say('CASE', 'Joe. Do NOT touch that panel.', 2.2);
    camTo(V(147.6, 1.6, 52.6), V(149.5, 1.1, 51.6), 1.4);
    await say('JOE', 'I\'m not touching it. I\'m LEANING on it. Totally different.', 3);
    joe.lookTarget = null; joe.root.rotation.z = -0.12;
    A.play('beep', 1); A.play('beep', 1, 0, 0.25); HUD.caption('the console beeps twice');
    await wait(0.6);
    joe.lookTarget = G.camera.position;
    await say('JOE', '(looking straight at you) ...Oops.', 1.8);
    await say('SHIP COMPUTER', 'Outer cargo door: OPEN command accepted. Depressurizing in five.', 3.4, { radio: false });
    AL.beacon.intensity = 18; A.loop('alarm', true); ref.alarm = 1;
    const beac = track(() => { AL.beacon.intensity = Math.max(0, Math.sin(G.time * 9)) * 30; });
    camTo(V(148.6, 1.7, 49.6), V(153, 1.4, 46), 0.8);
    say('CASE', 'JOE!', 1, AUTO);
    rakai.state = 'panic'; rakai.lookTarget = G.camera.position;
    await tween(0.9, (k) => { rakai.root.position.set(153.2 - k * 1.6, 0, 45.4 + k * 0.9); rakai.root.rotation.y = Math.PI / 2 - k * Math.PI; });
    rakai.root.rotation.y = -Math.PI / 2;
    for (let i = 0; i < 3; i++) A.play('hit', 0.9, 0.3, i * 0.32);
    HUD.caption('Rakai pounds on the glass');
    await say('RAKAI', 'CASE! CASE, OPEN THE INNER DOOR! OPEN IT!', 2.4, AUTO);
    await say('JOE', 'It was my elbow! My ELBOW!', 1.8, AUTO);
    A.deathSong();
    await qteMash('OVERRIDE · mash the panel', 3.4, 20, () => { A.play('beep', 0.5); G.shake = 0.15; });
    await say('SHIP COMPUTER', 'Override denied.', 1.6, { radio: false, auto: true });
    // the door to space goes up
    A.play('whoosh', 1.6); A.play('boom', 0.9, 0.4, 0, 0.6); A.loop('wind', true); G.shake = 1;
    HUD.caption('the outer door opens · the air goes out all at once');
    tween(0.7, (k) => { AL.outer.position.y = 1.6 + k * 3.3; }, ease.in);
    const p0 = pallet.position.clone(), r0 = rakai.root.position.clone();
    rakai.state = 'float'; rakai.lookTarget = null;
    await tween(0.8, (k) => {
      pallet.position.set(p0.x + k * k * 2.6, p0.y + k * 0.6, p0.z - k * 1.2); pallet.rotation.z = -k * 1.4;
      rakai.root.position.set(r0.x + k * k * 4.2, r0.y + k * 0.8, r0.z + (46 - r0.z) * k); rakai.root.rotation.x = -k * 1.2;
      G.fx.dust(V(153.5, 1, 46), 2, 0.4);
    }, ease.in);
    rakai.root.visible = false; pallet.visible = false;
    // outside
    G.glitchT = 0.4;
    out = outsideShot();
    const O = out.position;
    const rk = crewNpc('rakai', V(O.x + 3, O.y, O.z + 6), 0, 'float', { collide: false }); rk.setHelmet && rk.setHelmet(false);
    const pl = M.makeCrate(1.6, 1.2, 1.6, 'RATIONS · PALLET 9'); pl.position.set(O.x + 4, O.y + 1, O.z + 5); G.world.add(pl);
    camSet(V(O.x + 22, O.y + 6, O.z + 30), V(O.x + 4, O.y, O.z + 6));
    A.loop('wind', false); A.loop('alarm', false); A.play('radio', 0.6);
    let ot = 0;
    const drift = track((dt) => { ot += dt; rk.root.position.set(O.x + 3 + ot * 3.4, O.y - ot * 0.9, O.z + 6 + ot * 4.4); rk.root.rotation.x += dt * 0.9; rk.root.rotation.z += dt * 0.5; pl.position.set(O.x + 4 + ot * 4.2, O.y + 1 - ot * 0.4, O.z + 5 + ot * 3.1); pl.rotation.y += dt; G.camera.lookAt(rk.root.position); });
    HUD.caption('silence. Rakai tumbles away into the dark, toward Jupiter');
    await say('RAKAI', '(radio, breaking up) Case... I can see Jupiter. It\'s so big, bro.', 4, { radio: true });
    await say('RAKAI', '(radio, breaking up) Tell my mom I made it to J—', 2.4, { radio: true });
    A.play('glitch', 0.8); HUD.caption('the channel hisses');
    await wait(1.8);
    drift(); removeNpc(rk); pl.removeFromParent(); out.removeFromParent(); out = null;
    // back inside. The door comes down. The airlock is empty.
    camSet(V(148.6, 1.7, 49.6), V(153.5, 1.4, 46));
    A.play('door', 1.2); A.play('boom', 0.6, 0, 0, 0.4); HUD.caption('the outer door seals');
    await tween(0.6, (k) => { AL.outer.position.y = 4.9 - k * 3.3; }, ease.out);
    beac(); AL.beacon.intensity = 0; ref.alarm = 0;
    await wait(0.6);
    await deathMoment('rakai', ['I CAN SEE JUPITER', 'TELL MY MOM', 'IT\'S SO BIG, BRO', 'THE NEW GUY', 'I LOVE Y\'ALL'], { hue: 3.4 });
    HUD.fade(0);
    signalLost('rakai', 'LOST');
    await wait(1.2);
    await lastWords({ name: 'RAKAI', role: 'CARGO SPECIALIST · THE BLACK BOX · "THE NEW GUY"', quote: 'First day on the crew and we\'re already lying to the agency. I love y\'all.', meta: 'AUG 28 2011 · 21:14 · CARGO AIRLOCK 2 · OUTER DOOR OPENED "ON ACCIDENT"' });
    A.deathSongEnd(4);
  });
  if (out) out.removeFromParent();
  pallet.removeFromParent(); removeNpc(rakai);
  joe.root.rotation.z = 0;
}
async function bbCh1() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level;
  for (const d of ['c', 'e', 'b', 'n', 'k', 'l', 'd', 'm', 'p', 'r']) L.setDoor(d, { locked: true });
  crewStrip();
  const darren = crewNpc('darren', V(46, 0, 52), Math.PI / 2, 'walk');
  const forest = crewNpc('forest', V(43.5, 0, 7.2), Math.PI, 'pilot', { collide: false });
  const matteo = crewNpc('matteo', V(112, 0, 60), 0, 'eat');
  const cup = PROP.pudding(); matteo.hold('L', cup);
  const rakai = crewNpc('rakai', V(146, 0, 56), Math.PI, 'walk');
  const joe = crewNpc('joe', V(52, 0, 50), -Math.PI / 2, 'walk');
  const dLife = crewLife(darren, V(48, 0, 54), { spots: [...COMMONS, ...HALLWAY.slice(0, 3)], acts: ['idle', 'wave', 'film'], postState: 'talk', who: 'DARREN',
    barks: ['CASE! Day three, bro! JUPITER TOMORROW! SIUUU!', 'Joe been following Rakai around all day. Weird as hell.', 'I\'m vlogging the whole bois trip. Every second.', 'If the agency asks, we at the Moon. Swear on it.'] });
  const jLife = crewLife(joe, V(149, 0, 53.5), { spots: [...COMMONS, HALLWAY[1], HALLWAY[2]], acts: ['idle', 'wave'], postState: 'idle', who: 'JOE', dwell: [2, 5],
    barks: ['Hey Case! Crewmate Joe, reporting for duty!', 'I\'m reinstated. It\'s official. Ask anybody.', 'Rakai\'s cool. I like Rakai. I\'m gonna go help Rakai.', 'The getting-on thing? Total accident.'] });
  const mLife = crewLife(matteo, V(112, 0, 60), { r: 4, acts: ['eat', 'idle', 'eat'], postState: 'eat', who: 'MATEO', dwell: [4, 9],
    barks: ['Commander. Four hundred tons of pudding. I counted.', 'Don\'t tell the agency I opened pallet nine.', '...Do you hear jingling? No? Okay.'] });
  const rLife = crewLife(rakai, V(150, 0, 54), { r: 5, acts: ['fix', 'idle', 'wave'], postState: 'idle', who: 'RAKAI', dwell: [3, 6],
    barks: ['Commander! Biggest pantry in the solar system!', 'First week on the job and I\'m at Jupiter. Crazy.', 'Joe keeps helping me. I didn\'t ask him to.'] });
  G.clockDate = 'AUG 28 2011'; G.clockBase = 20 * 3600 + 22 * 60;
  HUD.setLoc('DECK 1 · CREW QUARTERS');
  A.loop('hum', true); A.musicIntensity(0.12);
  G.player.reset(V(18, 0, 34), -Math.PI / 2);
  await cut(async () => {
    camSet(V(18, 1.7, 34), V(26, 1.6, 34));
    await fadeTo(0, 2);
    await chapterIntro(2, 'DAY 3', 'THE BLACK BOX · TWO DAYS PAST THE MOON');
  }, { letterbox: false });
  play();
  await say('SHIP COMPUTER', 'Good evening, Commander Baker. Day three. We passed the Moon yesterday. Meteor intercept near Jupiter: tomorrow, oh-seven-thirty.');
  await say('CASE', 'Evening. What\'s for dinner?');
  await say('SHIP COMPUTER', 'Four hundred tons of food, Commander. Pick one.');
  await findTape(ref, 1, V(22.5, 1.25, 36.8), 'Your camcorder floated off the bunk');
  await say('CASE', '...Joe. Got on by accident. Sure he did.', 2.8);
  // the rifle: freighters carry one. Nobody remembers why.
  objective('Grab the rifle from the armory locker', V(71, 0, 38.2), 'ARMORY');
  await use(V(71, 0, 38.4), 'Open armory locker', { r: 2.4 });
  tween(0.6, (k) => { ref.locker.door.rotation.y = -1.9 * k; });
  G.player.give(0); A.play('magin', 0.8);
  await say('CASE', 'An M-11 rifle. On a food freighter. Totally normal.');
  let hits = 0;
  const targets = ref.targetSpots.map((p) => { const t = new HoloTarget(p); t.onKill = () => { hits++; objective(`Zero the rifle: shoot the holo-targets (${hits}/3)`, null); }; G.enemies.push(t); return t; });
  objective('Zero the rifle: shoot the holo-targets (0/3)');
  await say('SHIP COMPUTER', 'Holo-range active.', 2);
  await waitFor(() => hits >= 3);
  await say('SHIP COMPUTER', 'Range complete. Interesting choice of target shape. That was not me.', 3.5);
  await say('CASE', '...Why are they shaped like keys?', 2.6);
  await say('SHIP COMPUTER', 'They are not keys. Classification pending. Crew designation: "kies".', 3.4);
  await say('CASE', '...Kies. Okay. Sure. Kies.', 2.2);
  // Darren's vlog cam, floating in the commons again
  await say('DARREN', '(radio) CASE! Episode two is UP. It\'s on my cam in the commons. Go watch it, bro. GO.', 3.6, { radio: true });
  await findTape(ref, 2, V(48.5, 1.35, 49.5), 'Darren\'s vlog cam is floating in the commons');
  // Forrest, about tomorrow
  L.setDoor('c', { locked: false });
  await say('FORREST', '(radio) Commander? Got a sec? Flight deck.', 2.4, { radio: true });
  objective('Go up to the flight deck', V(46, 0, 11), 'FORREST');
  await reach(V(46, 0, 12), 4);
  HUD.setLoc('DECK 1 · FLIGHT DECK');
  objective('');
  forest.lookTarget = G.camera.position;
  await cut(async () => {
    camSet(V(50.5, 1.7, 11.5), V(43.5, 1.3, 7.2));
    camTo(V(48.5, 1.65, 10.5), V(44, 1.35, 6.5), 6);
    await say('FORREST', 'So. Tomorrow. Seven-thirty. The meteor passes Jupiter and we get front row seats.', 4);
    await say('FORREST', 'Problem. The agency checks in at seven-thirty every day. And we\'re supposed to be at the Moon.', 4.2);
    await say('CASE', 'So what do we tell them?', 2);
    await say('FORREST', 'I got a plan. Here\'s the Moon button. Here\'s the Jupiter button. RIGHT next to each other. Anybody could mix them up.', 5);
    await say('CASE', 'That\'s not a plan, Forrest. That\'s a lie with buttons in it.', 3);
    await say('FORREST', 'It worked for me in 1980. Saturn. Me and Bouze Fate. ...Don\'t ask about Bouze Fate.', 4.2);
  });
  play();
  await findTape(ref, 3, V(44.5, 1.45, 11.5), 'Forrest\'s flight deck cam is drifting over the seats');
  // the hold: Rakai, and Joe "helping"
  L.setDoor('b', { locked: false }); L.setDoor('n', { locked: false });
  jLife.toPost(); rLife.toPost();
  await say('RAKAI', '(radio) Commander! Pallet nine is stuck at the cargo airlock. Can you come down to Food Hold A?', 4, { radio: true });
  objective('Go to Food Hold A: help Rakai at the cargo airlock', V(150, 0, 53), 'AIRLOCK');
  await waitFor(() => G.player.pos.x > 97);
  HUD.setLoc('DECK 2 · FOOD HOLD A');
  await say('CASE', '(quiet) ...This place is bigger than my whole neighborhood.', 2.8);
  await reach(V(150, 0, 52.5), 5);
  objective('');
  jLife.stop(); rLife.stop(); dLife.stop(); mLife.stop();
  await airlockScene(ref, rakai, joe);
  // everybody comes running. Everybody has something to say to Joe.
  darren.root.position.set(147.2, 0, 56); darren.root.rotation.y = Math.PI; darren.state = 'talk';
  forest.root.position.set(145.6, 0, 54.8); forest.root.rotation.y = Math.PI / 2; forest.state = 'idle'; if (forest.col) forest.col.on = false;
  matteo.root.position.set(147.8, 0, 57.6); matteo.root.rotation.y = Math.PI; matteo.state = 'idle'; cup.visible = false;
  for (const a of [darren, forest, matteo]) a.lookTarget = joe.head.getWorldPosition(new THREE.Vector3());
  joe.state = 'idle'; joe.lookTarget = darren.head.getWorldPosition(new THREE.Vector3());
  await cut(async () => {
    camSet(V(146.4, 1.65, 50.6), V(148, 1.5, 54.5));
    await fadeTo(0, 0.6);
    await say('DARREN', 'WHAT DID YOU DO?! Bro you KILLED the new guy! On DAY THREE! He ain\'t even GET his name tag!', 4.4);
    await say('JOE', 'It was an ACCIDENT! I said it was an accident!', 2.6);
    await say('DARREN', 'You say EVERYTHING is an accident! You got on the ROCKET by accident!', 3.4);
    await say('FORREST', 'Joe, you weren\'t even supposed to BE on this ship!', 2.8);
    await say('MATEO', '(quiet) He brought me pudding this morning. Nobody ever brings me pudding.', 3.2);
    await say('DARREN', 'Get him off the panels. He don\'t touch NOTHING. Not a button. Not a light switch. NOTHING.', 4);
    await say('JOE', 'Guys. Come on. It was my elbow.', 2.4);
    await say('CASE', 'Everybody shut up.', 1.8);
    await say('CASE', 'Computer. Log it. Rakai. Lost at twenty-one fourteen. Cargo airlock two.', 3.8);
    await say('SHIP COMPUTER', 'Logged.', 1.4, { radio: false });
    await G.evidence('m1_airlock_cam');
    await say('FORREST', '...We should turn around. Call the agency. Tell them everything.', 3.2);
    await say('CASE', 'And tell them what? We lied our way to Jupiter and the guy who wasn\'t supposed to be here killed the new guy?', 4.6);
    await say('CASE', 'Tomorrow. Seven-thirty. We see the meteor, we go home, we tell them all of it.', 3.6);
    // they walk off. Joe stays.
    for (const a of [darren, forest, matteo]) { a.state = 'walk'; a.lookTarget = null; a.root.rotation.y = Math.PI; }
    const wk = track((dt) => { for (const a of [darren, forest, matteo]) a.root.position.z += dt * 1.4; });
    await wait(2.4); wk();
    for (const a of [darren, forest, matteo]) a.root.visible = false;
    camTo(V(148.2, 1.62, 50.2), V(149, 1.6, 51.6), 2.2);
    joe.lookTarget = null; joe.root.rotation.y = 0.4;
    HUD.caption('Joe, alone by the console');
    await wait(1.4);
    await say('JOE', '(quietly, to nobody) ...Accident.', 2.2, { radio: false });
    HUD.caption('he smiles');
    A.play('jingle', 0.25, 0.5, 0, 6);
    await wait(1.6);
  });
  play();
  removeNpc(joe);
  for (const a of [darren, forest, matteo]) removeNpc(a);
  await findTape(ref, 4, V(150.2, 1.5, 47.5), 'Rakai\'s phone is drifting by the airlock glass');
  objective('Go to bed', V(18, 0, 34), 'BUNK');
  await reach(V(18, 0, 34), 3);
  objective('');
  targets.forEach((t) => t.remove());
  await cut(async () => { await fadeTo(1, 1.4); await card('', 'AUGUST 29, 2011', '07:21 · DAY 4', 3); }, { letterbox: false });
}

// ---------------------------------------------------------------------
// CHAPTER 2 – 07:30: the call. The breach. "Hello?" Darren in the vent.
// ---------------------------------------------------------------------
async function bbCh2() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level;
  for (const d of ['e', 'n', 'k', 'l', 'd', 'm', 'p', 'r']) L.setDoor(d, { locked: true });
  crewStrip({ rakai: 'LOST' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 7 * 3600 + 21 * 60;
  HUD.setLoc('DECK 1 · CREW QUARTERS');
  A.loop('hum', true); A.musicIntensity(0.1);
  giveLoadout(1);
  G.player.reset(V(18, 0, 34), -Math.PI / 2);
  await cut(async () => {
    camSet(V(18, 1.7, 34), V(26, 1.6, 34));
    await fadeTo(0, 2);
    await chapterIntro(3, '07:30', 'AUG 29 2011 · THE METEOR');
  }, { letterbox: false });
  play();
  await findTape(ref, 5, V(20.5, 1.3, 30.8), 'Last night\'s tape is still in your camcorder');
  await say('SHIP COMPUTER', 'Commander, Forrest requests you on the flight deck. Meteor intercept in six minutes.');
  objective('Get to the flight deck', V(46, 0, 11), 'FLIGHT DECK');
  await reach(V(46, 0, 13), 4);
  objective(''); HUD.setLoc('DECK 1 · FLIGHT DECK');
  const forest = crewNpc('forest', V(43.5, 0, 7.2), Math.PI, 'pilot', { collide: false });
  const darren = crewNpc('darren', V(48.6, 0, 9.6), Math.PI - 0.4, 'film', { collide: false });
  const vcam = PROP.camcorder(); darren.hold('R', vcam);
  const matteo = crewNpc('matteo', V(50.6, 0, 11.2), Math.PI - 0.7, 'idle', { collide: false });
  const joe = crewNpc('joe', V(40.8, 0, 11.6), Math.PI + 0.6, 'idle', { collide: false });
  // the swarm outside the glass
  const swarm = [];
  await cut(async () => {
    camSet(V(46, 1.7, 13.6), V(46, 3.2, 0));
    await fadeTo(0, 0.6);
    await say('FORREST', 'Boys. Look. Out the window.', 2.2);
    await say('FORREST', '...That\'s Jupiter.', 2);
    await say('DARREN', 'BRO. BRO! LOOK AT IT! SIUUUUU!', 2.4);
    await say('MATEO', 'It\'s so big. It doesn\'t look real.', 2.6);
    A.play('beep', 0.8); A.play('radio', 0.6);
    await say('SHIP COMPUTER', 'Incoming call. Agency Mission Control.', 2.4, { radio: false });
    forest.state = 'panic';
    await say('FORREST', 'Oh no. Oh no no no. It\'s seven-thirty. They KNOW.', 2.8);
    await say('CASE', 'Stick to the plan. Moon button, Jupiter button.', 2.6);
    await say('MISSION CONTROL', 'Black Box, Mission Control. Forrest, we got your emergency call. We\'re on it. Talk to me.', 4.4);
    forest.state = 'pilot'; forest.lookTarget = G.camera.position;
    await say('FORREST', '...What call?', 1.8);
    await say('MISSION CONTROL', 'Two minutes ago. Your voice, your call sign. Playing it back.', 3.2);
    A.play('radio', 0.7); G.glitchT = 0.3; HUD.caption('a recording, played back over the call');
    await say('"FORREST"', '(recording) This is Forrest Waldron. I was trying to push a button to go to the moon, and I accidentally pushed a button that made my spaceship go to Jupiter, and I can\'t do anything to stop it. I need help instantly.', 9, { radio: true });
    await say('FORREST', 'That\'s my voice. Case, I never said that. I\'ve been in this seat the whole time.', 4);
    await say('DARREN', 'Bro, he\'s been right here. I\'ve been FILMING him.', 2.6);
    await say('CASE', 'Joe. Was that you? Is this a bit?', 2.4);
    joe.lookTarget = G.camera.position;
    await say('JOE', 'Wasn\'t me! I swear on my badge!', 2.4);
    await say('DARREN', 'You don\'t HAVE a badge!', 1.8);
    await say('MISSION CONTROL', 'Black Box, that call did not come from your antenna. It came from about four thousand miles in front of you.', 5);
    await say('MISSION CONTROL', 'Right where your "meteor" is.', 2.4);
    forest.lookTarget = V(46, 3, -20);
    await say('FORREST', '(quiet) ...Just like the Cook tape. Just like Dad.', 3);
    await say('MISSION CONTROL', 'Whatever that is, it isn\'t on our charts. Turn around. Now.', 3.4);
    // then there are a lot of them
    A.play('beep', 1); A.play('beep', 1, 0, 0.2); A.play('beep', 1, 0, 0.4);
    await say('SHIP COMPUTER', 'Warning. Multiple incoming objects.', 2.4, { radio: false });
    for (let i = 0; i < 26; i++) { const k = keyProp(rand(0.6, 1.4)); k.group.position.set(46 + rand(-30, 30), rand(-6, 16), -120 - rand(0, 160)); k.glow = 1; swarm.push({ k, v: rand(30, 55) }); }
    const sw = track((dt) => swarm.forEach((o) => { const p = o.k.group.position; p.z += o.v * dt; p.x += (46 - p.x) * dt * 0.3; p.y += (3 - p.y) * dt * 0.3; o.k.group.lookAt(46, 3, 20); o.k.update(dt, 0.8); if (p.z > -2) { o.k.group.visible = false; } }));
    camTo(V(46, 1.6, 12), V(46, 3.4, -10), 2);
    darren.state = 'panic'; matteo.state = 'panic';
    await say('MATEO', '...That\'s not a meteor.', 2);
    await say('DARREN', 'WHAT IS THAT? WHAT IS THAT?! CASE, WHAT IS THAT?!', 2.4, { auto: true });
    A.play('jingle', 1, 0, 0, 20); A.play('keys', 1.2, 0, 0.3, 0.6); HUD.caption('jingling, getting louder, coming at the glass');
    await wait(2.2);
    sw();
    A.play('boom', 1.3, -0.4, 0, 0.5); A.play('boom', 1.2, 0.4, 0.5, 0.6); A.play('boom', 1.4, 0, 1.1, 0.4); G.shake = 1.1; G.glitchT = 0.8;
    shipLights(ref, 'alarm');
    await say('SHIP COMPUTER', 'ANOMALOUS ENTITIES BREACH SHIP HULL. COMMS DAMAGED.', 3.4, { radio: false });
    await say('MISSION CONTROL', 'Black Box, say again— you\'re breaking— Forr— what is your—', 2.8, { auto: true });
    A.play('glitch', 0.8); HUD.caption('the call drops into static');
    await say('FORREST', 'I LOST THEM! I lost the agency!', 2.2, { auto: true });
    joe.state = 'run'; joe.lookTarget = null;
    await say('JOE', 'The hold! They\'ll get in the food! I\'ll check the hold!', 2.4, { auto: true });
    tween(1.6, (k) => { joe.root.position.set(40.8 + k * 5.2, 0, 11.6 + k * 8); joe.root.rotation.y = 0.3; }).then(() => removeNpc(joe), () => {});
    await say('CASE', 'JOE! Get back here!', 1.8, { auto: true });
  });
  swarm.forEach((o) => o.k.group.removeFromParent());
  play(); haunt();
  const fA = ally(forest, { range: 22, dmg: 4, rest: 'pilot' });
  const dA = ally(darren, { range: 22, dmg: 4, rest: 'panic' });
  const mA = ally(matteo, { range: 22, dmg: 4, rest: 'idle' });
  objective('Defend the flight deck');
  { const v = ref.vents.cockpit[0].mesh; tween(0.5, (k) => { v.position.y = 3.56 - k * 3.4; v.rotation.x = k * 1.2; }, ease.in); }
  await wave([['key', ventP(ref, 'cockpit', 0), 'vent'], ['key', ventP(ref, 'cockpit', 1), 'vent']], 0.8);
  await say('DARREN', 'IT\'S IN THE VENTS! IT\'S IN THE VENTS!', 2.4, { auto: true });
  await wait(2);
  await wave([['key', ventP(ref, 'cockpit', 2), 'vent'], ['key', ventP(ref, 'cockpit', 0), 'vent'], ['key', ventP(ref, 'cockpit', 1), 'vent']], 0.7);
  await cleared();
  // Joe, from the hold
  A.play('radio', 0.7);
  await say('JOE', '(radio) Guys? I\'m in Food Hold A. The lights are out down here.', 3, { radio: true });
  await say('JOE', '(radio) There\'s something moving in the dark. Like... a lot of something.', 3.4, { radio: true });
  await wait(0.8);
  await say('JOE', '(radio) ...Hello?', 2, { radio: true });
  // Joe's body cam: the last four seconds. The dark answers him. In his own voice.
  await cut(async () => {
    HUD.caption('JOE\'S BODY CAM · LAST 4 SECONDS', 0, 'beep');
    const eye = V(112, 1.6, 46), look = V(130, 1.3, 52);
    camSet(eye, look); G.glitchT = 0.4;
    const lamp = new THREE.SpotLight(0xfff0d8, 30, 24, 0.45, 0.6, 1.4); lamp.position.copy(eye); lamp.target.position.copy(look); G.world.add(lamp); G.world.add(lamp.target);
    await say('"JOE"', '(from the dark, in Joe\'s voice) ...Hello?', 2, { auto: true });
    await say('JOE', '(radio) ...Who said that?', 1.4, { radio: true, auto: true });
    keySwarm(look.clone(), eye.clone().sub(look).normalize(), { n: 110, emit: 1.2, life: 2.2, speed: [8, 15], spread: 0.55 });
    A.play('jingle', 1.4, 0, 0, 30); A.scream(1, 1); G.shake = 1.2; HUD.caption('KIES · hundreds · straight at the lens');
    await wait(0.9);
    lamp.intensity = 0; lamp.removeFromParent(); lamp.target.removeFromParent();
    await deathMoment('joe', ['HELLO?', 'WHO SAID THAT', 'HELLO?', 'HELLO?'], { hue: 1.8 });
    HUD.fade(0);
  }, { letterbox: false });
  play();
  A.play('glitch', 1); A.play('radio', 1); G.glitchT = 0.6;
  signalLost('joe');
  await wait(1.2);
  await say('DARREN', 'JOE? ...Bro. Joe\'s cam just went dark.', 2.6);
  await say('FORREST', 'Joe! JOE, come in!', 2);
  await say('MATEO', '...He\'s gone.', 1.8);
  await say('CASE', 'Nobody goes anywhere alone. Forrest, keep trying the agency. Darren, Mateo, with me.', 3.6);
  await say('DARREN', 'The REACTOR, Case! If they get in the reactor we\'re DONE! I\'m going!', 3, { auto: true });
  fA(); dA();
  darren.state = 'run'; darren.lookTarget = null;
  tween(1.8, (k) => { darren.root.position.set(48.6 - k * 2.6, 0, 9.6 + k * 10); darren.root.rotation.y = 0; }).then(() => removeNpc(darren), () => {});
  await say('CASE', 'DARREN! ...God DAMN it.', 2, { auto: true });
  // Mateo comes with you
  const m = matteo; m.root.position.set(48, 0, 14); if (m.col) m.col.on = false;
  objective('Follow Darren down to Engineering', V(46, 0, 64), 'ENGINEERING');
  await waitFor(() => G.player.pos.z > 22);
  L.setDoor('c', { locked: true });
  say('FORREST', '(radio) Flight deck sealed. I\'ll keep calling them. Go.', 2.6, { radio: true });
  // Mateo jogs after you
  const mFollow = track((dt) => {
    const p = m.root.position, P = G.player.pos, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
    if (m.state === 'aim') return;
    if (d > 3.2) { const st = Math.min(d - 3, (d > 8 ? 6 : 4) * dt); p.x += dx / d * st; p.z += dz / d * st; m.state = 'run'; m.root.rotation.y = Math.atan2(dx, dz); }
    else if (m.state === 'run') m.state = 'idle';
    if (d > 30) { p.set(P.x - dx / d * 4, 0, P.z - dz / d * 4); }
  });
  await waitFor(() => G.player.pos.z > 27);
  HUD.setLoc('DECK 1 · MAIN CORRIDOR');
  await wave([['key', ventP(ref, 'corridor', 1), 'vent'], ['key', ventP(ref, 'corridor', 2), 'vent'], ['key', ventP(ref, 'corridor', 3), 'vent']], 0.6);
  await cleared();
  await waitFor(() => G.player.pos.z > 44);
  HUD.setLoc('DECK 1 · COMMONS');
  objective('Hold the commons');
  hullBreach(ref, { dur: 5, big: 0.8, needSeen: false });
  await wait(2.5);
  await wave([0, 1, 2, 3, 4].map((i) => ['key', ventP(ref, 'commons', i), 'vent']), 0.5);
  await wait(4);
  await wave([['key', ventP(ref, 'commons', 0), 'vent'], ['deadbolt', ventP(ref, 'commons', 3), 'vent'], ['key', ventP(ref, 'commons', 4), 'vent']], 0.6);
  await cleared();
  mA(); mFollow();
  await say('MATEO', 'Case. Go get Darren. I\'ll hold the hallway. GO.', 2.8);
  m.state = 'aim'; const mA2 = ally(m, { range: 26, dmg: 4, rest: 'idle' }); m.root.position.set(52, 0, 48); m.root.rotation.y = 0;
  spawnPickup('ammo', V(50, 0, 60)); spawnPickup('health', V(42, 0, 60));
  await say('DARREN', '(radio, whispering) Case... I\'m in the service duct. South wall of the commons. There\'s a hatch.', 4, { radio: true });
  await say('DARREN', '(radio, whispering) Engineering\'s FULL of them, bro. Come in here with me. Please.', 3.6, { radio: true });
  const hatchP = V(40, 0, 63.2);
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.7, roughness: 0.45 }));
  hatch.position.set(40, 0.42, 63.93); G.world.add(hatch);
  for (let i = 0; i < 5; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.035, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181c })); sl.position.set(40, 0.2 + i * 0.11, 63.89); G.world.add(sl); }
  objective('Get into the service duct with Darren', hatchP, 'DUCT');
  await use(hatchP, 'Climb into the duct', { r: 2.2 });
  objective(''); mA2(); removeNpc(m);
  const dBody = await ductScene(ref);
  await cut(async () => { camSet(V(46.8, 1.6, 69.4), dBody.head.getWorldPosition(V())); HUD.fade(0); await deathMoment('darren', ['CASE', 'COME IN HERE WITH ME', 'PLEASE', 'I KNOW YOU', 'WHO BRINGS A SHOTGUN TO SPACE']); }, { letterbox: false });
  signalLost('darren');
  L.setDoor('e', { locked: false, force: null });   // the trash is out in the commons: the way back has to be open
  shipLights(ref, 'alarm');
  G.player.reset(V(46.8, 0, 69.4), Math.atan2(50 - 46.8, 72.4 - 69.4) + Math.PI);
  play(); HUD.setLoc('DECK 2 · ENGINEERING');
  horror(true, () => hv2.copy(dBody.root.position).add(V(0, 0.3, 0)), { fear: 0.6, speed: 2 });
  await fadeTo(0, 1.2);
  await say('CASE', '...Darren.', 2.2);
  await say('CASE', 'WHO\'S THERE?! WHO IS ON MY SHIP?!', 2.4);
  await say('CASE', '(quiet) A black suit. A shotgun. Kies don\'t carry shotguns.', 3.2);
  await lastWords({ name: 'DARREN WATKINS JR.', role: 'FLIGHT ENGINEER · THE BLACK BOX · "SPEED"', quote: 'It\'s in the vents. It\'s in the VENTS.', meta: 'AUG 29 2011 · 07:44 · SERVICE DUCT, ENGINEERING · TWO SHOTGUN WOUNDS' });
  A.deathSongEnd(5);
  horror(false);
  const can = trashCan(floorNear(V(38.5, 0, 50)), Math.PI / 2);
  layDown(dBody, dBody.root.position, dBody.root.rotation.y);
  await say('CASE', 'I can\'t leave you in here, bro. Not with them. I ain\'t letting the kies have you.', 3.4);
  let glimpsed = 0;
  await disposeBody(dBody, can, 'Darren', {
    before: async () => { await say('CASE', 'Come on, Speed. Come on. I got you. I got you.', 2.6); },
    onDrag: () => {
      if (!glimpsed && G.player.pos.z < 60) { glimpsed = 1; joeGlimpse(V(59, 0, 46.5), V(46.5, 0, 40.5), 5, 'someone in a black suit crosses the far end of the commons'); say('CASE', '...HEY! HEY!', 1.8); }
    },
    after: async () => {
      await wait(0.8); A.play('keys', 0.5, 0, 0, 0.8); HUD.caption('something shifts inside the bin');
      await say('CASE', 'I\'m sorry. I\'m so fucking sorry, Darren.', 2.8);
    },
  });
  await cut(async () => {
    camSet(V(47.5, 1.2, 74), V(50, 0.2, 72.5));
    camTo(V(47.5, 1.2, 74), V(55, 1.2, 76), 3);
    await fadeTo(0, 1.2);
    await say('SHIP COMPUTER', 'Reactor fault. Emergency shutdown. Main power offline.', 3.4, { radio: false });
    setPower(ref, false); A.play('boom', 0.6, 0, 0, 0.6); A.loop('hum', false); ref.alarm = 1;
    A.play('radio', 0.6);
    await say('MISSION CONTROL', '(auto-dial) This is mission control. What is your status, Forrest?', 3.4, { radio: true });
    await say('FORREST', '(radio) *inaudible*', 2, { radio: true });
    await say('MISSION CONTROL', '(auto-dial) Forrest, say again. What is your status?', 3, { radio: true });
    await say('FORREST', '(radio) *inaudible*', 2, { radio: true });
    await fadeTo(1, 1);
  });
}

// ---------------------------------------------------------------------
// CHAPTER 3 – CONNECTION LOST: power. Mateo runs to Forrest. Forrest seals himself in.
// ---------------------------------------------------------------------
async function bbCh3() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'dark');
  const L = ref.level;
  for (const d of ['c', 'n', 'k', 'l', 'd', 'm', 'p', 'r']) L.setDoor(d, { locked: true });
  crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST', darren: 'SIGNAL LOST' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 7 * 3600 + 52 * 60;
  HUD.setLoc('DECK 2 · ENGINEERING');
  giveLoadout(1);
  G.player.reset(V(46, 0, 71), Math.PI);
  G.player.setFlashlight(true);
  await cut(async () => {
    camSet(V(46, 1.7, 71), V(46, 1.5, 80));
    await fadeTo(0, 1.5);
    await chapterIntro(4, 'CONNECTION LOST', '07:52 · MAIN POWER OFFLINE');
  }, { letterbox: false });
  play(); haunt({ flicker: true, every: [18, 32] });
  A.musicIntensity(0.2);
  const dial = autoDial({ first: 18 });
  await say('SHIP COMPUTER', 'Main power offline. Comms on reserve. Life support on reserve.');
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
  const mateoLines = [
    ['MATEO', '(radio) Case, Forrest isn\'t answering. Not me, not the agency. I\'m going up there.'],
    ['MATEO', '(radio, running) I\'m in the hallway! The flight deck door is SHUT! He sealed it!'],
    ['MATEO', '(radio) Forrest! FORREST! Open the door! ...Case, I can hear him in there. He\'s talking to somebody.'],
  ];
  const upd = () => objective(`Restore power: throw the breakers (${thrown}/3)`, spots.find((s, i) => !ref.breakers[i].done) || null, 'BREAKER');
  upd();
  ref.breakers.forEach((b, i) => {
    const it = { pos: spots[i], label: 'Throw breaker', r: 2.4, hold: 1.8, enabled: true, use: () => {
      b.done = true; thrown++; A.play('boom', 0.4, 0, 0, 0.3); A.play('click', 0.8);
      tween(0.3, (k) => { b.lever.rotation.x = 0.9 - 1.8 * k; });
      b.lampM.emissive.setHex(0x30ff60);
      upd();
      say('SHIP COMPUTER', thrown === 3 ? 'All breakers engaged. Restarting reactor.' : `Breaker ${thrown} of 3 engaged.`, 2.4, { auto: true, radio: false })
        .then(() => say(...mateoLines[thrown - 1], 3.8, { auto: true, radio: true }), () => {});
      waves[thrown - 1]();
    } };
    G.interactables.push(it);
  });
  spawnPickup('ammo', V(28, 0, 84)); spawnPickup('health', V(56, 0, 76));
  await waitFor(() => thrown >= 3);
  await wait(2);
  await cleared();
  dial();
  setPower(ref, true); ref.alarm = 1; A.loop('hum', true); A.loop('alarm', true); G.player.setFlashlight(false);
  await say('SHIP COMPUTER', 'Main power restored. Warning: flight deck hull breach. Flight deck bulkhead sealed from inside.', 4.4);
  await say('CASE', '...From inside?', 1.8);
  L.setDoor('e', { locked: false });
  objective('Get to the flight deck', V(46, 0, 20.5), 'FORREST');
  waitFor(() => G.player.pos.z < 66).then(() => HUD.setLoc('DECK 1 · COMMONS'), () => {});
  await waitFor(() => G.player.pos.z < 58);
  await wave([['key', ventP(ref, 'commons', 1), 'vent'], ['key', ventP(ref, 'commons', 2), 'vent'], ['key', ventP(ref, 'commons', 3), 'vent']], 0.5);
  await waitFor(() => G.player.pos.z < 40);
  HUD.setLoc('DECK 1 · MAIN CORRIDOR');
  await wave([['key', ventP(ref, 'corridor', 0), 'vent'], ['key', ventP(ref, 'corridor', 1), 'vent']], 0.6);
  await cleared();
  await reach(V(46, 0, 21.5), 4);
  objective('');
  // the door. Mateo is already there.
  const m = crewNpc('matteo', V(47.1, 0, 20.4), Math.PI + 0.3, 'panic', { collide: false });
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.3), new THREE.MeshStandardMaterial({ map: frostTex(), transparent: true, opacity: 0, roughness: 0.3, depthWrite: false }));
  frost.position.set(46, 1.65, 18.55); frost.rotation.y = 0; G.world.add(frost);
  await cut(async () => {
    camSet(V(45, 1.65, 23.4), V(46.2, 1.5, 18.6));
    camTo(V(45.4, 1.62, 22.2), V(46.1, 1.55, 18.6), 8);
    for (let i = 0; i < 3; i++) A.play('hit', 1, 0.2, i * 0.3);
    HUD.caption('Mateo pounding on the flight deck door');
    await say('MATEO', 'FORREST! Open the door! OPEN THE DOOR!', 2.4);
    m.state = 'idle'; m.lookTarget = G.camera.position;
    await say('MATEO', 'Case. He won\'t open it. He won\'t open it.', 2.6);
    A.play('radio', 0.7);
    await say('FORREST', '(intercom) Case? ...Is that really you? Say something only you would say.', 3.6, { radio: true });
    await say('CASE', '...Moon button. Jupiter button.', 2.2);
    await say('FORREST', '(intercom) Okay. Okay, it\'s you. Don\'t open the door.', 3, { radio: true });
    await say('FORREST', '(intercom) They came in through the window. They\'re in here with me. If you open it, they get the whole ship.', 4.6, { radio: true });
    await say('CASE', 'Forrest. Open the door. We\'ll fight them. Open the DOOR.', 2.8);
    await say('FORREST', '(intercom) I opened the outer vents instead. They don\'t like the cold. They\'re slowing down.', 4, { radio: true });
    await say('FORREST', '(intercom) ...I don\'t really like it either.', 2.6, { radio: true });
    tween(10, (k) => { frost.material.opacity = k * 0.85; }, ease.linear);
    HUD.caption('frost creeping across the door from the other side');
    A.loop('wind', true);
    await say('MATEO', 'Forrest, please. PLEASE.', 2);
    A.play('radio', 0.6);
    await say('MISSION CONTROL', 'This is mission control. What is your status, Forrest?', 3, { radio: true });
    await say('FORREST', '(intercom) Mission control. This is Forrest Waldron. This one is actually me.', 3.4, { radio: true });
    await say('FORREST', '(intercom) That call this morning wasn\'t me. They listen. They copy you. My dad\'s voice was saying "kies" on a tape, and he\'s been dead thirty years.', 6, { radio: true });
    await say('FORREST', '(intercom) They learned how to talk. Then they learned how to open doors.', 3.8, { radio: true });
    await say('FORREST', '(intercom) Tell Star I watched the tapes. Tell my mom it was really pretty.', 4.4, { radio: true });
    await say('FORREST', '(intercom) It\'s getting quiet in here, Case. That\'s good. That means they\'re slowing down.', 4.2, { radio: true });
    await say('FORREST', '(intercom) My vest cam\'s still recording. If you\'re watching this... find him.', 4.8, { radio: true });
    await say('FORREST', '(intercom) *inaudible*', 2.6, { radio: true });
    A.loop('wind', false); A.play('glitch', 0.6);
    await wait(1.4);
    await say('MISSION CONTROL', 'Forrest? ...Black Box, we have lost connection with the shuttle.', 3.6, { radio: true });
    await say('SHIP COMPUTER', 'Connection lost.', 1.8, { radio: false });
    await deathMoment('forest', ['FIND HIM', 'IT WAS REALLY PRETTY', 'TELL STAR', 'IT\'S GETTING QUIET', 'THIS ONE IS ACTUALLY ME'], { hue: 4.2 });
    HUD.fade(0);
    signalLost('forest', 'CONNECTION LOST');
    await wait(1);
    m.state = 'kneel'; HUD.caption('Mateo slides down the door');
    A.deathSong();
    await wait(1.6);
    await lastWords({ name: 'FORREST WALDRON', role: 'PILOT · THE BLACK BOX · "KREEKCRAFT"', quote: 'If you\'re watching this, find him.', meta: 'AUG 29 2011 · 08:06 · FLIGHT DECK · SEALED HIMSELF IN WITH THE KIES' });
    A.deathSongEnd(5);
    // and then every vent on the ship starts to sing
    A.play('jingle', 1, -0.6, 0, 18); A.play('jingle', 1, 0.6, 0.4, 22); A.play('roar', 0.4, 0, 0.8);
    G.shake = 0.4; HUD.caption('a tribal kies war chant, out of every vent at once', 0, 'jingle');
    m.state = 'panic'; m.lookTarget = V(46, 3.5, 26);
    await wait(2.4);
    await say('MATEO', '...What is that. What IS that?', 2.4);
    await say('CASE', 'Escape pods. Now. Mateo, we\'re leaving.', 2.4);
    await fadeTo(1, 1.2);
  });
  frost.removeFromParent(); removeNpc(m);
}
let frostCache = null;
function frostTex() {
  if (frostCache) return frostCache;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = 'rgba(230,244,255,0.25)'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.3, 0.8)})`; x.lineWidth = rand(0.5, 2); x.beginPath(); let px = rand(0, 256), py = rand(0, 256); x.moveTo(px, py); for (let j = 0; j < 5; j++) { px += rand(-30, 30); py += rand(-30, 30); x.lineTo(px, py); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (frostCache = t);
}

// ---------------------------------------------------------------------
// CHAPTER 4 – THE KEYS ARE CHASING ME: Mateo, the holds, pod two.
// ---------------------------------------------------------------------
// Mateo runs a route; little keys hop after him and you shoot them off. He waits if you fall behind.
function escort(m, path, { lines = [], spawnAt = null, max = 99, live = 4, speed = 3.3 } = {}) {
  let seg = 0, stumble = 0, done = false, spT = 1, spawned = 0, li = 0, waitT = 0;
  const mp = m.root.position, chasers = [], tc = new THREE.Vector3();
  const mk = () => {
    const sp = spawnAt ? spawnAt() : V(mp.x + rand(-6, 6), 0.5, mp.z + rand(-6, 6));
    const k = keyProp(0.3); k.group.position.copy(sp); k.group.position.y = 0.5;
    const c = {
      k, pos: k.group.position, dead: false, off: V(rand(-1.2, 1.2), 0, rand(-1.2, 1.2)), spd: rand(4, 4.8), hop: rand(0, 6),
      update() {}, remove() { k.group.removeFromParent(); },
      rayHit(o, d, maxT) { if (c.dead) return null; k.group.getWorldPosition(tc); const t = raySph(o, d, tc, 0.42, maxT); return t > 0 ? { t, crit: true } : null; },
      damage(dmg, dir) {
        if (c.dead) return; c.dead = true; G.kills = (G.kills || 0) + 1;
        G.fx.burst(c.pos.clone(), undefined, 30, 7, 0.07, 0.6, 6); A.at('keys', c.pos, 0.5, 1.4); A.play('hit', 0.5);
        G.fx.debris.push({ obj: k.group, v: (dir || V(0, 0, 1)).clone().multiplyScalar(5).add(V(0, 3, 0)), w: V(rand(-9, 9), rand(-9, 9), rand(-9, 9)), life: 60, s0: 0.3, r: 0.1 });
      },
    };
    A.at('keys', sp, 0.6, 0.9); G.fx.dust(sp, 6, 0.6);
    G.enemies.push(c); chasers.push(c); spawned++;
  };
  const ctl = { get done() { return done; }, chasers, nips: 0, pause: false };
  const stop = track((dt) => {
    if (G.mode !== 'play') return;
    spT -= dt; const alive = chasers.filter((c) => !c.dead).length;
    if (!done && !ctl.pause && spT <= 0 && spawned < max && alive < live) { spT = rand(0.8, 1.5); mk(); }
    if (!done) {
      const P = G.player.pos, far = Math.hypot(P.x - mp.x, P.z - mp.z) > 13;
      if (stumble > 0) { stumble -= dt; m.state = 'panic'; }
      else if (far || ctl.pause) { m.state = 'panic'; m.lookTarget = G.camera.position; if (far && (waitT -= dt) < 0) { waitT = 7; say('MATEO', pick(['CASE! Come ON!', 'Case, where are you?! CASE!', 'Don\'t leave me! DON\'T LEAVE ME!']), 2, { auto: true }); } }
      else {
        m.state = 'run'; m.lookTarget = null; const to = path[Math.min(seg + 1, path.length - 1)];
        const dx = to.x - mp.x, dz = to.z - mp.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { seg++; if (seg >= path.length - 1) { done = true; m.state = 'idle'; } }
        else { const sp = speed * dt; mp.x += dx / d * Math.min(sp, d); mp.z += dz / d * Math.min(sp, d); let dy = Math.atan2(dx, dz) - m.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); m.root.rotation.y += dy * Math.min(1, dt * 10); }
      }
    }
    for (const c of chasers) {
      if (c.dead) continue;
      c.hop += dt * 9; tc.copy(mp).add(c.off);
      const dx = tc.x - c.pos.x, dz = tc.z - c.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { const sp = Math.min(d, c.spd * dt); c.pos.x += dx / d * sp; c.pos.z += dz / d * sp; }
      c.pos.y = 0.45 + Math.abs(Math.sin(c.hop)) * 0.5;
      c.k.group.lookAt(mp.x, 1, mp.z); c.k.update(dt, 0.8);
      if (!done && Math.hypot(mp.x - c.pos.x, mp.z - c.pos.z) < 0.85 && stumble <= 0) {
        ctl.nips++; stumble = 0.55; A.play('hit', 0.6); A.scream(1, 0.3); G.fx.gore(V(mp.x, 0.6, mp.z), 0.25, V(0, 1, 0));
        c.pos.addScaledVector(V(c.pos.x - mp.x, 0, c.pos.z - mp.z).normalize(), 2.4);
        if (li < lines.length) say('MATEO', lines[li++], 2.4, { auto: true });
      }
    }
  });
  ctl.stop = () => { stop(); chasers.forEach((c) => { if (!c.dead) { c.dead = true; c.remove(); } }); G.enemies = G.enemies.filter((e) => !chasers.includes(e)); };
  return ctl;
}
async function bbCh4() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'alarm');
  const L = ref.level;
  for (const d of ['c', 'e', 'k', 'l', 'd', 'p']) L.setDoor(d, { locked: true });
  L.setDoor('b', { locked: false }); L.setDoor('n', { locked: false }); L.setDoor('m', { locked: false }); L.setDoor('r', { locked: false });
  crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST', darren: 'SIGNAL LOST', forest: 'CONNECTION LOST' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 8 * 3600 + 11 * 60;
  HUD.setLoc('DECK 1 · EAST CORRIDOR');
  giveLoadout(2);
  G.player.reset(V(62, 0, 54), -Math.PI / 2);
  const m = crewNpc('matteo', V(64.5, 0, 53.2), -Math.PI / 2, 'panic', { collide: false });
  await cut(async () => {
    camSet(V(60.5, 1.7, 54.6), V(64.5, 1.5, 53.2));
    await fadeTo(0, 1.2);
    await chapterIntro(5, 'THE KIES ARE CHASING ME', '08:11 · FOOD HOLDS A & B');
    A.play('jingle', 0.8, 0.5, 0, 18); HUD.caption('the war chant, somewhere in the holds', 0.5, 'jingle');
    m.lookTarget = G.camera.position;
    await say('SHIP COMPUTER', 'Escape pods are located in the pod bay. Route: Food Hold A, Food Hold B.', 3.6, { radio: false });
    await say('MATEO', 'Through the pantry. Of COURSE it\'s through the pantry.', 2.8);
    await say('CASE', 'Stay in front of me. If they get on you, I shoot them off. Don\'t stop running.', 3.4);
    await say('MATEO', 'Case... I don\'t wanna die in a pantry.', 2.6);
    await say('CASE', 'Nobody\'s dying in a pantry. Go. GO!', 2);
  });
  play(); A.musicIntensity(0.7); mimic(['forest', 'rakai', 'joe'], { first: 14 });
  const path = [V(64.5, 0, 53.2), V(80, 0, 54), V(98, 0, 54), V(103.5, 0, 55.5), V(103.5, 0, 70), V(103.5, 0, 84.8), V(115, 0, 85.4), V(126, 0, 85.4), V(126, 0, 90), V(126, 0, 96), V(116, 0, 105), V(104, 0, 108.5), V(100.5, 0, 110), V(96, 0, 110)];
  const holdVents = () => { const v = ref.vents.hold, P = G.player.pos; const near = v.map((o) => o.pos).sort((a, b) => a.distanceTo(P) - b.distanceTo(P)); return near[(Math.random() * 3) | 0].clone().setY(0.5); };
  const run = escort(m, path, { lines: ['Oh no! Help! The kies are chasing me!', 'Kies, kies, KIES!', 'CASE! SHOOT THEM! SHOOT THEM OFF ME!', '(screaming) GET OFF! GET OFF ME!', 'THE KIES ARE CHASING ME!'], spawnAt: holdVents, live: 4 });
  objective('Shoot the kies off Mateo', m.root.position, 'MATEO');
  say('MATEO', 'Oh no! Help! The kies are chasing me!', 2.4, { auto: true });
  await waitFor(() => m.root.position.x > 97);
  HUD.setLoc('DECK 2 · FOOD HOLD A');
  // the big ones come down off the racks while he runs the lane
  await waitFor(() => m.root.position.z > 62);
  wave([['key', ventP(ref, 'hold', 0), 'vent'], ['key', ventP(ref, 'hold', 3), 'vent'], ['deadbolt', ventP(ref, 'hold', 5), 'vent']], 0.8);
  await waitFor(() => m.root.position.z > 84);
  say('MATEO', 'Kies, kies, KIES!', 1.8, { auto: true });
  wave([['key', ventP(ref, 'hold', 4), 'vent'], ['key', ventP(ref, 'hold', 3), 'vent']], 0.6);
  await waitFor(() => m.root.position.z > 92);
  HUD.setLoc('DECK 2 · FOOD HOLD B · FREEZER');
  A.play('creak', 0.6); HUD.caption('frost on every surface · breath fogging');
  // he makes it to the pod bay door. You don't.
  await waitFor(() => run.done || m.root.position.x < 99.5);
  await waitFor(() => run.done);
  run.stop();
  L.setDoor('r', { locked: true, force: false });
  A.at('door', V(98, 1.5, 110), 1.6); A.play('boom', 0.6, 0, 0, 0.5); G.shake = 0.5;
  HUD.caption('the pod bay door SLAMS between you');
  removeNpc(m);
  await say('MATEO', '(radio) CASE! The door shut! It shut by itself! Case, they\'re in here too!', 3, { radio: true, auto: true });
  objective('Survive the freezer: get the pod bay door open');
  A.play('jingle', 1.2, 0, 0, 26); A.play('roar', 0.5);
  await wave([0, 1, 2].map((i) => ['key', ventP(ref, 'freezer', i), 'vent']), 0.5);
  say('MATEO', '(radio, screaming) THE KIES ARE CHASING ME! Kies, kies, kies!', 3, { radio: true, auto: true });
  await wait(3);
  await wave([['deadbolt', ventP(ref, 'freezer', 1), 'vent'], ['key', ventP(ref, 'freezer', 0), 'vent'], ['key', ventP(ref, 'freezer', 2), 'vent'], ['key', ventP(ref, 'freezer', 1), 'vent']], 0.6);
  say('MATEO', '(radio) I\'m getting in the pod! I\'m getting in the POD!', 2.6, { radio: true, auto: true });
  await cleared();
  objective('Force the pod bay door', V(99.5, 0, 110), 'DOOR');
  await use(V(99.6, 0, 110), 'Force the door', { r: 2.6, hold: 1.4 });
  objective('');
  // pod two is already going
  const pod2 = ref.pods[1];
  L.setDoor('r', { locked: false, force: true });
  HUD.setLoc('DECK 2 · POD BAY');
  await cut(async () => {
    camSet(V(94, 1.7, 110), V(80, 1.8, 117));
    camTo(V(90, 1.7, 111.5), V(80, 1.6, 117.5), 5);
    // keys all over the pod
    const cling = [];
    for (let i = 0; i < 14; i++) { const k = keyProp(rand(0.25, 0.4)); const a = rand(0, Math.PI * 2), h = rand(0.6, 3); k.group.position.set(80 + Math.cos(a) * (1.9 - h * 0.18), h, 118 + Math.sin(a) * (1.9 - h * 0.18)); k.group.lookAt(80, h, 118); k.glow = 1; cling.push(k); }
    const ct = track((dt) => cling.forEach((k) => k.update(dt, 0.7)));
    A.play('beep', 1); A.play('beep', 1, 0, 0.3);
    await say('POD COMPUTER', 'Pod two: manual launch. Three. Two.', 2.4);
    await say('MATEO', '(radio, sobbing) Case? Case, I\'m sorry. They\'re on the outside. I can hear them on the outside.', 4, { radio: true });
    await say('POD COMPUTER', 'One.', 1);
    if (pod2.flames) pod2.flames.visible = true;
    A.play('boom', 1.4, 0, 0, 0.8); A.loop('rumble', true); G.shake = 1;
    HUD.caption('pod two drops down the launch tube, kies and all');
    const y0 = pod2.root.position.y;
    await tween(1.8, (k) => { pod2.root.position.y = y0 - k * k * 9; for (const c of cling) c.group.position.y -= k * 0.25; G.fx.smoke(V(80 + rand(-2, 2), 0.4, 118 + rand(-2, 2)), 1, 4, new THREE.Color(0xbfb8ae), 3, 3, 2, 0.5); }, ease.in);
    A.loop('rumble', false); ct(); cling.forEach((k) => k.group.removeFromParent());
    pod2.root.visible = false;
    await say('MATEO', '(radio, breaking up) Kies, kies, kies...', 2.4, { radio: true });
    A.play('glitch', 1); G.glitchT = 0.6;
    signalLost('matteo');
    await wait(1.6);
    await say('SHIP COMPUTER', 'Escape pod two away. Trajectory: Europa. Telemetry: none.', 3.6, { radio: false });
    await say('CASE', '...Computer.', 1.6);
    await say('CASE', 'Log it. Mateo O. Algo.', 2.4);
    await wait(0.8);
    await say('CASE', 'Missing. ...Presumed dead.', 2.8);
    await say('SHIP COMPUTER', 'Logged. Mateo O. Algo. Missing, presumed dead.', 3, { radio: false });
    HUD.crewDark('matteo', 'MISSING'); { const el = HUD.crewEls && HUD.crewEls.matteo; if (el) el.querySelector('span').textContent = 'MISSING'; }
    await lastWords({ name: 'MATEO O. ALGO', role: 'PAYLOAD SPECIALIST · THE BLACK BOX · "MEXIMUTT"', quote: 'The kies are chasing me! Kies, kies, kies!', meta: 'AUG 29 2011 · 08:24 · ESCAPE POD 2 · EUROPA · MISSING, PRESUMED DEAD' });
    await fadeTo(1, 1);
  });
}

// ---------------------------------------------------------------------
// CHAPTER 5 – I GOT THE GUN: the pod bay, the M134, the countdown.
// ---------------------------------------------------------------------
async function bbCh5() {
  speakers = {};
  const ref = shipWorld(); shipLights(ref, 'alarm');
  const L = ref.level;
  for (const d of ['c', 'e', 'b', 'n', 'k', 'l', 'd', 'm', 'h']) L.setDoor(d, { locked: true });
  L.setDoor('r', { locked: true, force: false }); L.setDoor('p', { locked: true, force: false });
  ref.pods[1].root.visible = false;
  crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST', darren: 'SIGNAL LOST', forest: 'CONNECTION LOST', matteo: 'MISSING' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 8 * 3600 + 27 * 60;
  HUD.setLoc('DECK 2 · POD BAY');
  giveLoadout(2);
  G.player.reset(V(88, 0, 110), Math.PI / 2);
  await cut(async () => {
    camSet(V(88, 1.7, 110), V(68, 1.6, 116));
    await fadeTo(0, 1.4);
    await chapterIntro(6, 'I GOT THE GUN', '08:27 · POD BAY');
  }, { letterbox: false });
  play(); mimic(['matteo', 'darren', 'forest'], { first: 12 });
  await say('SHIP COMPUTER', 'Two escape pods remaining. Pod one: launch prep required.');
  await say('CASE', 'I only need one.', 1.8);
  await findTape(ref, 6, V(80, 1.5, 113.5), 'Mateo\'s camcorder is drifting over pod two\'s empty cradle');
  objective('Start launch prep on pod one', V(56, 0, 115), 'POD 1');
  await use(V(56, 0, 115.2), 'Start launch prep', { r: 2.6, hold: 1.6 });
  objective('');
  await say('SHIP COMPUTER', 'Launch prep started. Ninety seconds.', 2.6);
  A.play('jingle', 1, 0, 0, 22); A.play('roar', 0.45, 0, 0.4);
  HUD.caption('the war chant, right outside both doors', 0, 'jingle');
  await say('CASE', 'Ninety seconds. Okay. Okay.', 2.2);
  objective('That crate: M134 · PARTS', V(68, 0, 107.6), 'CRATE');
  await use(V(68, 0, 107.6), 'Open the crate', { r: 2.6 });
  A.play('door', 0.7); HUD.caption('crate lid pried off');
  await cut(async () => {
    camSet(V(68, 1.6, 109.4), V(68, 0.6, 106));
    await qteMash('Assemble the gun', 4, 12, () => { A.play('click', 0.8); A.play('hit', 0.4); G.shake = 0.12; });
    A.play('bolt', 1); A.play('magin', 1);
  }, { letterbox: false });
  play();
  G.player.give(2);
  await say('CASE', 'I got the gun.', 1.6, { auto: true });
  await say('CASE', 'I GOT THE GUN!', 1.6, { auto: true });
  // ninety seconds
  let prep = 0, graze = false, reloadSaid = false;
  const dur = 90;
  const vents = ref.vents.podbay;
  const doorP = [V(92.5, 1.2, 110), V(78, 1.2, 97.5)];
  let spT = 1.5, n = 0;
  objective('Hold the pod bay · launch prep 0%');
  const pr = track((dt) => {
    if (G.mode !== 'play') return;
    prep = Math.min(dur, prep + dt);
    const pct = Math.floor(prep / dur * 100);
    if (HUD.objective !== `Hold the pod bay · launch prep ${pct}%`) HUD.setObjective(`Hold the pod bay · launch prep ${pct}%`);
    if ((spT -= dt) <= 0 && prep < dur - 4 && G.enemyMgr.alive() < 9) {
      spT = Math.max(0.55, 1.8 - prep / dur * 1.2);
      const fromDoor = n % 3 === 2;
      const p = fromDoor ? doorP[n % 2].clone() : vents[n % vents.length].pos;
      const type = n % 7 === 6 ? 'deadbolt' : 'key';
      spawn(type, p, fromDoor ? 'none' : 'vent');
      if (fromDoor) { A.at('hit', p, 1.1); A.at('door', p, 0.8); G.fx.dust(p, 8, 1); }
      n++;
    }
    const w = G.player.weapon;
    if (!reloadSaid && w && w.reloading) { reloadSaid = true; say('CASE', 'RELOADING!', 1.4, { auto: true }); }
    if (!graze && prep > dur * 0.55) {
      graze = true; G.player.health = Math.max(22, G.player.health - 24); G.dmgFlash = 1; HUD.redFlash(); A.play('hurt', 1); G.shake = 0.6; G.lens.splat(0.7);
      HUD.caption('a kie rips past him · it GRAZES his shoulder');
      say('CASE', 'AHH! It grazed me! It GRAZED me!', 2, { auto: true });
    }
  });
  A.musicIntensity(1);
  await waitFor(() => prep >= dur);
  pr();
  await say('SHIP COMPUTER', 'Pod one ready. Board now.', 2.2, { auto: true });
  objective('Get in pod one', V(56, 0, 115), 'POD 1');
  await use(V(56, 0, 115.2), 'Get in the pod', { r: 2.8 });
  objective('');
  G.enemies.forEach((e) => { if (e.cfg && !e.dead) { e.remove && e.remove(); e.dead = true; } });
  G.enemies = G.enemies.filter((e) => !e.dead);
  // inside the pod: the hatch window, the countdown, and somebody walking in
  await cut(async () => {
    camSet(V(56, 1.55, 116.6), V(64, 1.5, 106));
    G.camera.fov = 58; G.camera.updateProjectionMatrix();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 2.4, 40), new THREE.MeshBasicMaterial({ color: 0x0a0b0d, side: THREE.DoubleSide }));
    const tw = track(() => { ring.position.copy(G.camera.position); ring.quaternion.copy(G.camera.quaternion); ring.translateZ(-0.6); });
    G.world.add(ring);
    A.play('door', 1.2); HUD.caption('the pod hatch seals');
    const suit = joeNpc(V(77, 0, 99), Math.atan2(56 - 77, 115 - 99), 'walk'); suit.setHelmet(true); suit.lookTarget = null;
    for (let i = 0; i < 4; i++) A.play('step', 0.5, 0.3, i * 0.5, 'metal');
    let cnt = 8;
    const walk = tween(5.4, (k) => { suit.root.position.set(77 - k * 13, 0, 99 + k * 9.5); }, ease.linear);
    HUD.caption('somebody in a black suit walks into the pod bay. the kies part around him.');
    while (cnt >= 1) {
      A.play('beep', 1);
      await say('POD COMPUTER', String(cnt), 0.95, { auto: true });
      if (cnt === 6) { await walk; suit.state = 'idle'; suit.lookTarget = G.camera.position; }
      if (cnt === 5) { suit.setHelmet(false); HUD.caption('he takes his helmet off · his eyes catch the light wrong · gold, like the kies'); }
      if (cnt === 4) await say('CASE', 'Joe?', 0.9, { auto: true });
      if (cnt === 3) await say('JOE', '(smiling) ...Hello?', 1, { auto: true, radio: false });
      cnt--;
    }
    A.play('boom', 1.6, 0, 0, 0.8); A.loop('rumble', true); G.shake = 1.2;
    HUD.caption('POD ONE LAUNCHES');
    await tween(1.4, (k) => { G.camera.position.y = 1.55 - k * k * 6; G.glitchT = 0.3; }, ease.in);
    tw(); ring.removeFromParent();
    HUD.fade(1); A.loop('rumble', false);
    await wait(1.2);
    A.play('roar', 1.3); A.play('jingle', 0.9, 0, 0.3, 14);
    HUD.caption('an alien war cry', 0, 'roar');
    await wait(3);
    removeNpc(suit);
    await card('CMDR. CASE D. BAKER', 'MISSING · PRESUMED DEAD', 'Listed by the agency at 09:00, August 29, 2011', 3.6);
  });
  await bbEpilogue();
}

// ---------------------------------------------------------------------
// EPILOGUE – the box, the beach, the song
// ---------------------------------------------------------------------
async function bbEpilogue() {
  clearWorld(); speakers = {};
  const sw = spaceWorld();
  G.updaters.length = 0;
  G.mode = 'cut'; G.canSkip = true; HUD.letterbox(true); HUD.show(false); HUD.skip(true);
  camSet(V(0, 0.6, 2), V(0, 0, -60)); sw.key.group.visible = false;
  G.updaters.push((dt) => { sw.jupiter.rotation.y += dt * 0.01; });
  await card('ESCAPE POD 1', 'AUG 29 2011 · 09:41', 'RETURN TRAJECTORY LOCKED', 3);
  await say('MISSION CONTROL', 'Black Box, this is mission control. Black Box, do you read?', 3.4);
  await say('CASE', 'Nick. It\'s Case. The Black Box is gone. I\'m in pod one. One aboard.', 4);
  await say('MISSION CONTROL', '...Just you?', 2);
  await say('CASE', 'Rakai. Darren. Forrest. Mateo\'s pod went down on Europa.', 3.8);
  await say('CASE', 'Nick, Joe\'s alive. Joe was on the ship. He was the black suit.', 3.6);
  await say('MISSION CONTROL', 'Case... Joe\'s body cam went dark at oh-seven-thirty-four. He\'s listed dead. You\'re in shock. Just come home.', 5.4);
  await landingScene();
  await pressScene();
  await afterScene();
  await joeReturns();
  const left = await caseKnows();
  const roll = [
    ['CMDR. CASE D. BAKER', 'SOLE SURVIVOR · "I GOT THE GUN" · HE KNOWS'], ['RAKAI', 'LOST AT CARGO AIRLOCK 2 · DAY 3'], ['FLT. ENG. DARREN WATKINS JR.', 'IT WAS IN THE VENTS · "RETURNED" OCT 4'],
    ['PILOT FORREST WALDRON', 'CONNECTION LOST · "RETURNED" OCT 4'], ['PAYLOAD SPEC. MATEO O. ALGO', 'MISSING, PRESUMED DEAD · EUROPA'], ['JOSEPH J. BARTOLOZZI', 'NOT ON THE ROSTER · "A HERO"'],
  ];
  HUD.fade(1);
  const per = clamp((left - 1.5) / 9 - 0.8, 1.4, 3);
  for (const [n, s] of roll) await card('THE CREW OF THE BLACK BOX', n, s, per);
  await card('MISSION CONTROL', 'NICHOLAS STEWART', 'FLIGHT DIRECTOR · "WHAT IS YOUR STATUS, FORREST?"', per);
  await card('COOK OBSERVATORY', 'DR. HENRY COOK', 'ASKED IT ITS NAME · JULY 13, 2011', per);
  await card('THE WALDRON FAMILY', 'F. STARLING', 'FORREST\'S TWIN · KEPT ASKING', per);
  A.outroEnd(2.5);
  HUD.fade(0); sw.key.group.visible = true; A.play('jingle', 0.8, 0, 0, 10);
  G.updaters.push((dt) => { sw.key.update(dt, 0.2); sw.key.group.rotation.y = -0.4 + Math.sin(G.time * 0.4) * 0.2; });
  camSet(V(1, 0, -4), sw.key.group.position.clone());
  await wait(2.5);
  sw.key.glow = 1; A.play('jingle', 1, 0, 0, 14);
  await joeConfession();
  // what came after
  await boatScene();
  await hearingScene();
  await card('FLIGHT RECORDER', 'THE BLACK BOX', 'Recovered by the trawler Margaret Ann, April 2016. Sealed by the agency. Released November 2026.', 5);
  await G.evidence('m1_trawler_box');
  HUD.letterbox(false); await blackboxScene();
  await manhattanScene();
  await elevenSeconds();
  await card('MISSION 1 · END', 'THE END?', 'JUPITER 2011 · a fan-made parody', 4);
  await card('FIFTEEN YEARS LATER', 'MISSION 2', 'THE CRADLE', 3.4);
  await fadeTo(1, 1);
  HUD.letterbox(false); HUD.skip(false);
  await wait(0.3);
  HUD.fade(0);
}

// =====================================================================
// JOE'S TAPES — the same three days, from the black suit. Nothing was an accident.
// =====================================================================
const watchers = [];
// somebody who can see you: a cone in front of them, a range, and a meter that fills while you're in it
function watcher(a, name, { fov = 0.55, range = 13, lines = null, msg = null, title = null, rate = 1 } = {}) { const w = { a, name, fov, range, m: 0, lines, msg, title, rate }; watchers.push(w); return w; }
function unwatch(a) { const i = watchers.findIndex((w) => w.a === a); if (i >= 0) watchers.splice(i, 1); }
const tcase = (s) => s.charAt(0) + s.slice(1).toLowerCase();
function stealth({ zone = null } = {}) {
  // patrols/scanners register first; stealth() only watches them (and clears them when it stops)
  let caught = false; G.watchers = watchers;   // exposed for tests
  const P = G.player.pos, from = V(), to = V();
  const stop = track((dt) => {
    if (G.mode !== 'play' || caught) return;
    if (G.noSee) { HUD.sneak(0); return; }   // test hook
    if (zone && !zone(P)) { watchers.forEach((w) => { w.m = Math.max(0, w.m - dt); }); HUD.sneak(0); return; }
    let worst = 0, by = null;
    for (const w of watchers) {
      const a = w.a; if (!a.root.visible || !a.root.parent) continue;
      const p = a.root.position, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 0.01;
      let see = 0;
      if (d < w.range) {
        const yaw = a.root.rotation.y, dot = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d;
        if ((dot > w.fov || d < 1.8) && (!G.level || G.level.los(from.set(p.x, 1.5, p.z), to.set(P.x, G.player.crouch ? 0.9 : 1.5, P.z)))) {
          see = 0.3 + (1 - d / w.range) * 1.7;
          if (G.player.crouch) see *= d < 5 ? 0.7 : 0.32;
          if (G.player.sprinting) see *= 1.7;
          if (d < 2.2) see = 4;
        }
        if (G.player.sprinting && d < 8) see = Math.max(see, 0.6);   // they hear you running
      }
      w.m = see > 0 ? Math.min(1, w.m + see * dt * 0.8 * (w.rate || 1)) : Math.max(0, w.m - dt * 0.3);
      if (w.m > 0.4) a.lookTarget = G.camera.position; else if (a.lookTarget === G.camera.position && w.m < 0.1) a.lookTarget = null;
      if (w.m > worst) { worst = w.m; by = w; }
    }
    HUD.sneak(worst, by ? by.name : '');
    if (worst >= 1) { caught = true; spotted(by); }
  });
  HUD.sneak(0);
  return () => { stop(); watchers.length = 0; HUD.sneak(null); };
}
async function spotted(w) {
  const a = w.a;
  A.play('heartbeat', 1); A.play('glitch', 0.6); G.glitchT = 0.5;
  a.lookTarget = G.camera.position; if (a.ctl) a.ctl.stop();
  { const p = a.root.position, P = G.player.pos; a.root.rotation.y = Math.atan2(P.x - p.x, P.z - p.z); a.state = 'idle'; }
  G.player.controls = false;
  HUD.caption(`${tcase(w.name)} sees you`);
  try { await say(w.name, pick(w.lines || ['JOE?! What are you doing down here?!', 'Hey! HEY! Who\'s there?!']), 2.2, { auto: true }); } catch (e) { return; }
  G.deadTitle = w.title || 'SPOTTED'; G.deadMsg = w.msg || `${tcase(w.name)} saw you. Nobody can ever know.`;
  G.onDeath();
}
// a patrolling crewmate: walks a loop of spots, stops, looks around
function patrol(a, name, spots, o = {}) {
  a.name = name;
  const ctl = life(a, spots[0], { spots, acts: o.acts || ['idle'], dwell: o.dwell || [2, 4], who: null });
  a.ctl = ctl;
  watcher(a, name, o);
  return ctl;
}
// someone standing still who keeps turning to check behind them
function scanner(a, name, yaws, o = {}) {
  a.name = name; let t = rand(1, 3), i = 0;
  const stop = track((dt) => { if (G.mode !== 'play') return; if ((t -= dt) > 0) return; t = rand(o.every?.[0] ?? 2.5, o.every?.[1] ?? 4.5); i = (i + 1) % yaws.length; const y0 = a.root.rotation.y, y1 = yaws[i]; tween(0.6, (k) => { a.root.rotation.y = y0 + Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) * k; }); });
  a.ctl = { stop };
  watcher(a, name, o);
  return a.ctl;
}
// ---------------------------------------------------------------------
// JOE'S TAPES. Told by the one person you can't trust.
// Every tape is Joe in March 2014, talking into a recorder at his kitchen table, and the
// footage he's describing. Sometimes the footage doesn't agree with him. Sometimes it stops
// being footage at all.
// ---------------------------------------------------------------------
function visor(on) { document.body.classList.toggle('visor', !!on); }
function joeCam() { recShip('J.B. · PERSONAL CAM'); gloveTint(null); visor(false); }
function blackSuit() { recShip('BLACK SUIT'); gloveTint(0x15171c); visor(true); }
function sneakHint() { HUD.caption('C / CTRL (or DUCK) to crouch · stay out of their sight · SHIFT is loud', 0, 'hint'); }
function joeSelfie(at, ry) { const j = npc('joe', at, ry, 'film', { collide: false }); return { j, stop: selfie(j, { dist: 0.55, side: 0.1 }) }; }
// the keys like Joe. They swarm around him, never at him.
function keyDrift(center, n = 10, r = 6) {
  const ks = [];
  for (let i = 0; i < n; i++) { const k = keyProp(rand(0.25, 0.4)); k.glow = 0.8; ks.push({ k, a: rand(0, 6.3), sp: rand(0.4, 1.1) * (Math.random() < 0.5 ? -1 : 1), y: rand(1.2, 3.2), r: rand(r * 0.4, r) }); }
  const stop = track((dt) => ks.forEach((o) => { o.a += o.sp * dt; o.k.group.position.set(center.x + Math.cos(o.a) * o.r, o.y + Math.sin(o.a * 2) * 0.3, center.z + Math.sin(o.a) * o.r); o.k.group.rotation.y = -o.a; o.k.update(dt, 0.6); }));
  return () => { stop(); ks.forEach((o) => o.k.group.removeFromParent()); };
}
// a charge: a grey brick, wires, a little light. Planted cold, armed later.
function chargeProp(at, ry = 0) {
  const g = new THREE.Group(); g.position.copy(at); g.rotation.y = ry; G.world.add(g);
  bxP(g, 0.34, 0.16, 0.22, stdM(0x6a6a60, { roughness: 0.8 }), 0, 0.08, 0);
  bxP(g, 0.12, 0.06, 0.1, stdM(0x1a1a1a), 0.08, 0.19, 0);
  for (const c of [0xb02020, 0x2050c0, 0xd8c030]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 4, 10, Math.PI), stdM(c)); w.position.set(-0.05, 0.16, rand(-0.06, 0.06)); g.add(w); }
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 0.025), new THREE.MeshBasicMaterial({ color: 0x103010 })); led.position.set(0.08, 0.23, 0); g.add(led);
  let armed = false;
  const stop = track(() => { led.material.color.setHex(armed ? (Math.sin(G.time * 8) > 0 ? 0xff2010 : 0x300800) : (Math.sin(G.time * 2) > 0.9 ? 0x30ff40 : 0x103010)); });
  return { g, arm() { armed = true; }, get armed() { return armed; }, stop };
}
function stdChargeSpots() { return [{ p: V(42, 0, 80.75), at: 'ENGINEERING · REACTOR' }, { p: V(103, 0, 31), at: 'FOOD HOLD A · NW' }, { p: V(153, 0, 85), at: 'FOOD HOLD A · SE' }, { p: V(126.1, 0, 100), at: 'FOOD HOLD B' }]; }

// ---- keep your cool: breathe with the pulse. Hold while it swells, let go while it shrinks.
// Fall out of rhythm and your heart climbs; too high and whoever's looking hears you.
function keepCool(label, dur = 12, { maxHR = 150, onHR = null } = {}) {
  return new Promise((res) => {
    const el = document.createElement('div'); el.className = 'cool';
    el.innerHTML = '<div class="rg"><i class="tg"></i><i class="me"></i></div><b></b><s></s><em></em>';
    el.querySelector('b').textContent = label; el.querySelector('s').textContent = G.touch ? 'HOLD the screen as it swells · let go as it shrinks' : 'HOLD SPACE as it swells · let go as it shrinks';
    document.body.appendChild(el);
    const tg = el.querySelector('.tg'), me = el.querySelector('.me'), hrEl = el.querySelector('em');
    let t = 0, mine = 0.3, hr = 92, over = 0, beatT = 0;
    const stop = track((dt) => {
      t += dt;
      const target = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 3.4);   // a slow 3.4 s breath
      mine = clamp(mine + (actHeld() ? 0.62 : -0.62) * dt, 0, 1);
      if (G.noSee) mine = target;   // test hook
      const err = Math.abs(target - mine);
      hr = clamp(hr + (err > 0.22 ? (err - 0.12) * 70 : -14) * dt, 70, 190);
      G.fear = clamp((hr - 85) / 70, 0, 1); G.heartRate = hr / 60;
      tg.style.transform = `scale(${(0.35 + target * 0.65).toFixed(3)})`; me.style.transform = `scale(${(0.35 + mine * 0.65).toFixed(3)})`;
      el.classList.toggle('bad', err > 0.22);
      hrEl.textContent = `HR ${Math.round(hr)} BPM`; hrEl.classList.toggle('hi', hr > maxHR - 20);
      if ((beatT -= dt) <= 0) { beatT = 60 / hr; A.play('heartbeat', clamp((hr - 80) / 80, 0.15, 1)); }
      onHR && onHR(hr, err);
      over = hr > maxHR ? over + dt : 0;
      if (G.skipping) t = dur;
      if (over > 0.8 || t >= dur) { stop(); el.remove(); G.fear = 0; res(over > 0.8 ? false : true); }
    });
  });
}

// ---- Joe's house, March 2014. The kitchen table, the recorder, the walls.
const JH_ROWS = ['#######', '#.....#', '#.....#', '#######'];
function joeHouse() {
  const ref = {};
  G.scene.background = new THREE.Color(0x020203); G.scene.fog = new THREE.FogExp2(0x050506, 0.05);
  const L = new Level({ rows: JH_ROWS, style: 'void', S: 4, H: 2.6 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const wallM = stdM(0xffffff, { map: repTex(drywallTex('#8f8a7c'), 3, 1) });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), stdM(0xffffff, { map: repTex(woodTex([92, 70, 50], 3), 5, 2) })); floor.rotation.x = -Math.PI / 2; floor.position.set(14, 0, 8); floor.receiveShadow = true; set.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), stdM(0x6a665e)); ceil.rotation.x = Math.PI / 2; ceil.position.set(14, 2.6, 8); set.add(ceil);
  wallP(set, wallM, 4, 4, 24, 4, 2.6); wallP(set, wallM, 4, 12, 24, 12, 2.6); wallP(set, wallM, 4, 4, 4, 12, 2.6); wallP(set, wallM, 24, 4, 24, 12, 2.6);
  // couch, coffee table, the TV
  const fab = stdM(0x3a3430, { roughness: 0.95 });
  bxP(set, 2.4, 0.45, 0.9, fab, 6.5, 0.25, 10.9); bxP(set, 2.4, 0.5, 0.25, fab, 6.5, 0.7, 11.35); bxP(set, 0.25, 0.35, 0.9, fab, 5.3, 0.55, 10.9); bxP(set, 0.25, 0.35, 0.9, fab, 7.7, 0.55, 10.9);
  bxP(set, 1.2, 0.08, 0.6, stdM(0x4a3524), 6.5, 0.42, 9.6);
  bxP(set, 1.4, 0.5, 0.45, stdM(0x2a2420), 6.5, 0.25, 4.5);
  const tvC = document.createElement('canvas'); tvC.width = 128; tvC.height = 96; const tvT = new THREE.CanvasTexture(tvC); tvT.colorSpace = THREE.SRGBColorSpace;
  bxP(set, 1.1, 0.75, 0.5, stdM(0x151515), 6.5, 0.88, 4.6);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.6), new THREE.MeshBasicMaterial({ map: tvT })); scr.position.set(6.5, 0.9, 4.86); set.add(scr);
  const tvL = new THREE.PointLight(0x9ab0ff, 3, 7, 1.5); tvL.position.set(6.5, 1, 5.6); set.add(tvL);
  ref.tvMode = 'static';
  track(() => { const x = tvC.getContext('2d'); if (ref.tvMode === 'static') { const im = x.createImageData(128, 96); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 200; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); tvL.intensity = 2 + Math.random() * 2; } else { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#c8a040'; x.font = 'bold 13px monospace'; x.fillText(ref.tvMode, 8, 52); tvL.intensity = 0.6; } tvT.needsUpdate = true; });
  // the kitchen table and the recorder
  const wood = stdM(0x5a4030);
  bxP(set, 1.6, 0.06, 0.9, wood, 18, 0.76, 8); for (const [dx, dz] of [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]]) bxP(set, 0.06, 0.74, 0.06, wood, 18 + dx, 0.37, 8 + dz);
  bxP(set, 0.45, 0.45, 0.45, wood, 18, 0.45, 9);
  L.addCollider(17.1, 18.9, 7.5, 8.5, 0.8); L.addCollider(5.2, 7.8, 10.4, 11.5, 0.9); L.addCollider(5.7, 7.3, 4.2, 4.9, 1.3);
  ref.rec = bxP(set, 0.26, 0.06, 0.16, stdM(0x202020, { metalness: 0.4 }), 18, 0.82, 7.9);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2010 })); red.position.set(18.1, 0.86, 7.84); set.add(red); ref.recLed = red;
  // a bare bulb over the table, and patches in the drywall where he cut into it looking for them
  const bulb = new THREE.PointLight(0xffc890, 6, 9, 1.6); bulb.position.set(18, 2.2, 8); set.add(bulb); ref.bulb = bulb;
  const hole = stdM(0x050505);
  for (const [x, y, z, ry] of [[9, 1.2, 4.02, 0], [14, 0.6, 11.98, Math.PI], [21, 1.6, 4.02, 0], [23.98, 1.0, 9, -Math.PI / 2]]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(rand(0.4, 0.7), rand(0.3, 0.5)), hole); h.position.set(x, y, z); h.rotation.y = ry; set.add(h); }
  // the front door, at the far end of the hall
  bxP(set, 0.1, 2.1, 1, stdM(0x4a3a2a), 23.94, 1.05, 6);
  set.add(new THREE.HemisphereLight(0x404860, 0x100c08, 0.18));
  ref.door = V(23.4, 0, 6);
  return ref;
}
async function walls(n = 1) { for (let i = 0; i < n; i++) { A.play('jingle', 0.5 + i * 0.2, rand(-0.8, 0.8), 0, 8 + i * 4); HUD.caption('jingling inside the walls', rand(-1, 1) > 0 ? 1 : -1, 'jingle'); await wait(rand(0.8, 1.6)); } }

// ---- the launch pad, 21:30, T-minus nine. Pad security, a searchlight, stacks of containers.
const PAD_OFF = V(100, 0, 100);
function padYard() {
  const ref = padWorld();
  ref.crew.forEach((a) => { a.root.visible = false; });
  for (const o of [...G.world.children]) { if (o === G.stars) continue; o.position.add(PAD_OFF); if (o.target) { o.target.position.add(PAD_OFF); o.target.updateMatrixWorld(); } }
  // the yard west of the pad: 4 m cells, containers are solid cells (so they block sight too)
  const W = 40, D = 40, rows = [];
  const CONT = [[8, 30], [9, 30], [12, 28], [6, 25], [7, 25], [11, 24], [11, 23], [15, 26], [8, 20], [9, 20], [10, 20], [13, 19], [6, 16], [12, 15], [13, 15], [16, 12], [9, 12], [15, 22], [7, 9], [14, 9], [17, 31]];
  const solid = new Set(CONT.map(([x, z]) => z * W + x));
  for (let z = 0; z < D; z++) { let r = ''; for (let x = 0; x < W; x++) r += (x < 5 || x > 18 || z < 8 || z > 34 || solid.has(z * W + x)) ? '#' : '.'; rows.push(r); }
  const L = new Level({ rows, style: 'void', S: 4, H: 8 }); G.level = L; G.world.add(L.root);
  const cols = [0x7a2a1e, 0x24506a, 0x5a5a52, 0x8a6a20, 0x2e4a30];
  CONT.forEach(([x, z], i) => {
    const c = cols[i % cols.length], g = new THREE.Group(); g.position.set((x + 0.5) * 4, 0, (z + 0.5) * 4); G.world.add(g);
    const m = stdM(c, { roughness: 0.7, metalness: 0.3 });
    bxP(g, 3.9, 2.6, 3.9, m, 0, 1.3, 0);
    for (let k = -3; k <= 3; k++) { bxP(g, 0.08, 2.4, 3.95, stdM(new THREE.Color(c).multiplyScalar(0.7).getHex()), k * 0.55, 1.3, 0); }
    if (i % 3 === 0) bxP(g, 3.9, 2.6, 3.9, m, 0, 3.9, 0);
  });
  // a chain-link fence along the yard's edges (just a dark band; the floodlights do the rest)
  const fm = new THREE.MeshBasicMaterial({ color: 0x0c0f14, transparent: true, opacity: 0.6 });
  for (const [x, z, w, d] of [[20, 84, 0.1, 108], [48, 138, 56, 0.1], [48, 30, 56, 0.1]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w || 0.1, 2.4, d || 0.1), fm); f.position.set(x, 1.2, z); G.world.add(f); }
  // the cargo lift: a cage door in the pad's west wall
  const lift = new THREE.Group(); lift.position.set(76.8, 0, 52); G.world.add(lift);
  const lm = stdM(0x8a8a80, { metalness: 0.6, roughness: 0.4 });
  bxP(lift, 0.3, 3, 0.2, lm, 0, 1.5, -1.3); bxP(lift, 0.3, 3, 0.2, lm, 0, 1.5, 1.3); bxP(lift, 0.3, 0.2, 2.8, lm, 0, 3, 0);
  for (let i = 0; i < 9; i++) bxP(lift, 0.05, 2.8, 0.04, lm, -0.1, 1.4, -1.1 + i * 0.28);
  const amber = new THREE.PointLight(0xffa020, 3, 8, 1.6); amber.position.set(76, 3.2, 52); G.world.add(amber);
  track(() => { amber.intensity = Math.sin(G.time * 5) > 0 ? 4 : 0.6; });
  ref.lift = V(75.6, 0, 52);
  return ref;
}
// a guard with a torch
function padGuard(pos, ry) {
  const a = extra({ suitColor: 0x1e232c, hair: 'buzz', hairColor: M.HAIR.black, skin: pick([M.SKIN.fair, M.SKIN.brown, M.SKIN.tan]) }, pos, ry, 'walk');
  const torch = new THREE.SpotLight(0xfff2d8, 60, 22, 0.42, 0.5, 1.4); torch.position.set(0.25, 1.35, 0.3); torch.target.position.set(0, 0, 7); a.root.add(torch, torch.target);
  return a;
}
// the searchlight on the tower: a hard white cone that sweeps the yard
function searchlight(at, aim, sweep = 0.55, period = 7) {
  const root = new THREE.Object3D(); root.position.copy(at); G.world.add(root);
  const head = new THREE.SpotLight(0xf4f8ff, 2600, 90, 0.16, 0.35, 1.3); head.position.set(at.x, 16, at.z); G.world.add(head, head.target);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  G.world.add(beam);
  const base = Math.atan2(aim.x - at.x, aim.z - at.z); let t = rand(0, period);
  const a = { root, state: 'idle', name: 'SEARCHLIGHT', update() {} };
  const tmp = V();
  track((dt) => {
    t += dt; root.rotation.y = base + Math.sin(t * Math.PI * 2 / period) * sweep;
    const d = 36; tmp.set(at.x + Math.sin(root.rotation.y) * d, 0, at.z + Math.cos(root.rotation.y) * d);
    head.target.position.copy(tmp); head.target.updateMatrixWorld();
    beam.position.set((head.position.x + tmp.x) / 2, 8, (head.position.z + tmp.z) / 2); beam.lookAt(tmp); beam.rotateX(-Math.PI / 2);
    beam.scale.set(1, head.position.distanceTo(tmp), 1);
  });
  return a;
}

// ---------------------------------------------------------------------
// J1 – REINSTATED: the recorder. Forge the papers. The pad. The lift. The pudding.
// ---------------------------------------------------------------------
async function joe1A() {
  // AFTER. March 2014. The kitchen table.
  speakers = {}; watchers.length = 0;
  const ref = joeHouse(); joeCam(); recShip('J.B. · KITCHEN · MAR 2014');
  G.clockDate = 'MAR 11 2014'; G.clockBase = 3 * 3600 + 12 * 60;
  HUD.setLoc('THE BARTOLOZZI HOUSE · 03:12');
  G.player.reset(V(7, 0, 9.4), Math.PI);
  await cut(async () => {
    HUD.fade(1);
    await hardCut('MARCH 11, 2014 · 03:12', 'AFTER', 'two and a half years after the Black Box');
    camSet(V(7, 1.1, 10.6), V(6.5, 0.9, 4.6));
    await fadeTo(0, 2);
    HUD.caption('TV static · nobody watching');
    await wait(1.4);
    await walls(1);
    await say('JOE', '(to himself) ...No. No, no. You\'re not in there. You\'re not.', 3);
  }, { letterbox: false });
  play(); HUD.caption('WASD to move · E to use', 0, 'hint');
  objective('The recorder on the kitchen table', V(18, 0, 8), 'RECORDER');
  await use(V(18, 0, 8.6).setY(0.8), 'Press RECORD', { r: 2.2 });
  objective('');
  await cut(async () => {
    camSet(V(18, 1.25, 9.2), V(18, 0.82, 7.9));
    A.play('click', 1); HUD.caption('the recorder clicks · tape hiss');
    await wait(1);
    const c = await choice('SAY SOMETHING.', [{ text: 'My name is Joseph Bartolozzi.' }, { text: 'It was an accident.', struck: true, onTry: () => intrusive('NO IT WASN\'T', { x: 50, y: 30 }) }, { text: 'I want to talk about the Black Box.' }]);
    await say('JOE', c === 0 ? 'My name is Joseph Bartolozzi.' : 'I want to talk about the Black Box. My name is Joseph Bartolozzi.', 3, { radio: false });
    await say('JOE', 'They cut me. A week before launch. So I put myself back on.', 3.6, { radio: false });
    await say('JOE', 'People are gonna tell you what happened up there. Case is gonna tell you. Don\'t listen to Case.', 4.4, { radio: false });
    await say('JOE', 'Listen to me. I\'ll tell you exactly how it went.', 3, { radio: false });
    A.play('jingle', 0.8, -0.6, 0.2, 12); G.trip = 0.25;
    HUD.caption('the jingling stops right behind the drywall · listening');
    await wait(1.4);
    G.trip = 0;
    await fadeTo(1, 0.4);
    await hardCut('AUGUST 26, 2011 · 21:02', 'BEFORE', '"how it went"');
  }, { letterbox: false });
}
async function joe1B() {
  // BEFORE. The paperwork, then the pad.
  speakers = {}; watchers.length = 0;
  padWorld().crew.forEach((a) => { a.root.visible = false; });
  G.clockDate = 'AUG 26 2011'; G.clockBase = 21 * 3600 + 2 * 60;
  A.loop('wind', true); joeCam();
  await camScene('J. BARTOLOZZI · PERSONAL CAM', 'AUG 26 2011 · 21:02', 'TAPE J1 — "reinstated"', async () => {
    const { j, stop } = joeSelfie(V(8, 0, 10), -2.4);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.8 })); j.hold('L', clip);
    await fadeTo(0, 0.6);
    await say('JOE', 'They cut me. "A pattern of accidents." Like I\'m the problem.', 3.6, { radio: false });
    A.play('click', 0.6); HUD.caption('he draws a stamp onto the page with a ballpoint pen');
    await wait(1.4);
    await say('JOE', 'Reinstated.', 1.6, { radio: false });
    await say('JOE', 'The bois are already strapped in. Nobody checks the cargo lift after T-minus ten.', 3.6, { radio: false });
    HUD.caption('he smiles into the lens');
    await wait(1); stop(); removeNpc(j);
  });
  clearWorld(); speakers = {}; watchers.length = 0;
  const ref = padYard(); joeCam();
  G.clockBase = 21 * 3600 + 31 * 60;
  HUD.setLoc('LAUNCH COMPLEX · THE YARD · T-MINUS 09:00');
  G.player.reset(V(40, 0, 134), Math.PI);
  const g1 = padGuard(V(38, 0, 102), Math.PI / 2), g2 = padGuard(V(58, 0, 46), 0);
  const GL = ['HEY! You! This yard is CLOSED!', 'Freeze! Hands where I can see them!'];
  patrol(g1, 'PAD SECURITY', [V(38, 0, 102), V(70, 0, 102), V(66, 0, 90), V(38, 0, 90)], { lines: GL, range: 16, fov: 0.6 });
  patrol(g2, 'PAD SECURITY', [V(58, 0, 46), V(58, 0, 84), V(46, 0, 70), V(58, 0, 58)], { lines: GL, range: 16, fov: 0.6 });
  const sl = searchlight(V(76, 0, 130), V(42, 0, 80), 0.5, 8); watcher(sl, 'SEARCHLIGHT', { fov: 0.985, range: 60, lines: ['(PA) INTRUDER IN THE YARD. INTRUDER IN THE YARD.'] });
  const off = stealth();
  await cut(async () => {
    camSet(V(40, 1.7, 134), V(70, 9, 70));
    await fadeTo(0, 1);
    await chapterIntro(null, 'J1 · REINSTATED', 'AUG 26 2011 · T-MINUS 09:00 · THE YARD');
  }, { letterbox: false });
  play(); sneakHint();
  say('LAUNCH CONTROL', '(PA) T-minus nine minutes. All ground personnel clear the pad.', 3.4, { auto: true });
  objective('The cargo lift, at the foot of the pad', ref.lift, 'LIFT');
  await use(ref.lift.clone().setY(1), 'Call the cargo lift', { r: 2.4, hold: 1.6 });
  off(); objective('');
  await cut(async () => {
    A.play('door', 0.8); A.play('creak', 0.6, 0, 0.4); HUD.caption('the cage door rattles shut · the lift grinds upward');
    const p0 = V(75.6, 1.7, 52);
    camSet(p0, V(40, 1.7, 52));
    await tween(4, (k) => { G.camera.position.set(75.6, 1.7 + k * 8.5, 52); G.camera.lookAt(30, 1.7 + k * 3, 60); }, ease.inOut);
    await say('JOE', '(whispering) Going up.', 1.6, { radio: false });
    await fadeTo(1, 0.8);
  });
}
async function joe1C() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level;
  for (const d of ['c', 'e', 'b', 'n', 'd', 'p', 'r', 'a', 'q']) L.setDoor(d, { locked: true });
  L.setDoor('k', { locked: false }); L.setDoor('l', { locked: false }); L.setDoor('m', { locked: false });
  joeCam();
  G.clockDate = 'AUG 26 2011'; G.clockBase = 21 * 3600 + 34 * 60;
  HUD.setLoc('THE BLACK BOX · DECK 2 · T-MINUS 05:30');
  A.loop('hum', true); A.musicIntensity(0.15);
  G.player.reset(V(76, 0, 76), Math.PI);
  // the only people aboard are the crew. One of them is on his first day, still counting pallets.
  const rk = crewNpc('rakai', V(113, 0, 60), 0, 'walk', { collide: false });
  patrol(rk, 'RAKAI', [V(113, 0, 40), V(113, 0, 80), V(123, 0, 84), V(123, 0, 40)], { lines: ['...Joe? Aren\'t you, uh... fired?'], range: 13 });
  const off = stealth({ zone: (P) => P.x > 97 });
  await fadeTo(0, 0.8);
  play(); sneakHint();
  say('FORREST', '(PA, from the flight deck) Rakai, five minutes. Strap in when you\'re done down there.', 3.6, { auto: true, radio: true });
  objective('Pallet nine, Food Hold A: hide the case', V(153, 0, 62.4), 'PALLET 9');
  await use(V(153, 0, 62.4), 'Hide the case', { r: 2.4, hold: 1.4 });
  A.play('click', 0.7); HUD.caption('a long case slides in between the rations: one shotgun, four charges, one black suit');
  objective('Get in a pudding crate before launch (Food Hold B)', V(140, 0, 113.6), 'CRATE');
  await use(V(140, 0, 113.4), 'Climb into the crate', { r: 2.4, hold: 1.2 });
  off(); objective('');
  await cut(async () => {
    HUD.fade(1); A.play('door', 0.6); HUD.caption('the crate lid, pulled shut from inside');
    camSet(V(140, 0.9, 116), V(140, 0.9, 118));
    await say('LAUNCH CONTROL', '(muffled) T-minus ten. Nine. Eight...', 2.6, { radio: true });
    // in the dark of the crate, for a second, all five of them are looking at him
    G.trip = 0.7; const faces = [];
    ['case', 'darren', 'forest', 'matteo', 'rakai'].forEach((k, i) => { const a = (i - 2) * 0.55; faces.push(bigFace(k, V(140 + Math.sin(a) * 9, 0.9, 116 + Math.cos(a) * 9), 9, { open: 0.1 })); });
    HUD.fade(0.15);
    await say('LAUNCH CONTROL', '(muffled) Three. Two. One.', 2, { radio: true });
    A.play('boom', 1, 0, 0, 1.5); A.loop('rumble', true); G.shake = 0.9;
    faces.forEach((f) => f.remove()); G.trip = 0; HUD.fade(1);
    HUD.caption('the whole ship shakes · cans of pudding rattling all around him');
    await wait(3);
    A.loop('rumble', false);
    await say('JOE', '(crew channel) ...Uh. Guys? The cargo lift door closed. I think I\'m on the ship.', 3.4, { radio: true });
    await say('CASE', '(crew channel) JOE?!', 1.4, { radio: true });
    await say('JOE', '(crew channel) I got on by accident! Total accident!', 2.6, { radio: true });
    await say('DARREN', '(crew channel) HOW DO YOU GET ON A ROCKET BY ACCIDENT?!', 2.6, { radio: true });
    await say('ANCHOR', '(a radio, somewhere) ...the Black Box is on its way to the Moon, five crew aboard.', 3.6, { radio: true });
    await say('JOE', '(in the dark) ...Six.', 2, { radio: false });
    A.play('jingle', 0.3, 0, 0, 5);
    await wait(1.4);
  });
}

// ---------------------------------------------------------------------
// J2 – ON ACCIDENT: plant two charges. The airlock. The corridor that doesn't end.
// ---------------------------------------------------------------------
async function joe2() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level;
  for (const d of ['c', 'e', 'k', 'l', 'd', 'm', 'p', 'r']) L.setDoor(d, { locked: true });
  joeCam(); crewStrip();
  G.clockDate = 'AUG 28 2011'; G.clockBase = 20 * 3600 + 40 * 60;
  HUD.setLoc('DECK 1 · CREW QUARTERS');
  A.loop('hum', true); A.musicIntensity(0.1);
  await camScene('J. BARTOLOZZI · PERSONAL CAM', 'AUG 28 2011 · 20:31', 'TAPE J2 — "crew helps"', async () => {
    const { j, stop } = joeSelfie(V(24, 0, 36), -Math.PI / 2);
    await fadeTo(0, 0.6);
    await say('JOE', '(whispering) Day three. Darren calls me "the accident." Case won\'t look at me.', 4, { radio: false });
    await say('JOE', '(whispering) Rakai\'s nice to me. Rakai\'s new.', 2.6, { radio: false });
    await say('JOE', '(whispering) Rakai doesn\'t know yet.', 2.4, { radio: false });
    stop(); removeNpc(j);
  });
  G.player.reset(V(18, 0, 34), -Math.PI / 2);
  const darren = crewNpc('darren', V(48, 0, 52), 0, 'walk');
  const cs = crewNpc('case', V(46, 0, 30), 0, 'walk');
  const m = crewNpc('matteo', V(113, 0, 60), 0, 'eat'); m.hold('L', PROP.pudding());
  const rk = crewNpc('rakai', V(153.2, 0, 45.4), Math.PI / 2, 'fix');
  const forest = crewNpc('forest', V(43.5, 0, 7.2), Math.PI, 'pilot', { collide: false });
  crewLife(darren, V(48, 0, 54), { spots: [...COMMONS], acts: ['idle', 'film'], who: 'DARREN', barks: ['Joe. Don\'t touch NOTHING.', 'Bro, stop following people.', 'The accident is awake. Great.'] });
  crewLife(cs, V(46, 0, 30), { spots: HALLWAY, acts: ['idle'], who: 'CASE', barks: ['Morning, Joe.', 'Stay out of the holds, Joe. Please.'] });
  const MAT = ['Joe? You\'re not supposed to be down here.', '...Joe? Darren said you can\'t be in the hold.'];
  patrol(m, 'MATEO', [V(113, 0, 40), V(113, 0, 80), V(123, 0, 84), V(123, 0, 40)], { lines: MAT, range: 13 });
  const rkW = scanner(rk, 'RAKAI', [Math.PI / 2, Math.PI / 2, -Math.PI / 2, Math.PI / 2], { lines: ['Joe? You good, man? Why you sneaking?'], range: 11, every: [3, 6] });
  const off = stealth({ zone: (P) => P.x > 97 });
  await cut(async () => {
    camSet(V(18, 1.7, 34), V(26, 1.6, 34));
    await fadeTo(0, 1);
    await chapterIntro(null, 'J2 · ON ACCIDENT', 'AUG 28 2011 · DAY 3 · FOOD HOLD A');
  }, { letterbox: false });
  play(); sneakHint();
  L.setDoor('b', { locked: false }); L.setDoor('n', { locked: false });
  objective('Pallet nine: take two charges out of the case', V(153, 0, 62.4), 'PALLET 9');
  await use(V(153, 0, 62.4), 'Take two charges', { r: 2.4, hold: 1.4 });
  A.play('click', 0.6); HUD.caption('two grey bricks go into his jacket');
  // plant them where nobody looks
  const spots = stdChargeSpots().slice(1, 3); let planted = 0;
  const upd = () => objective(`Plant the charges where nobody looks (${planted}/2)`, spots.find((s) => !s.done)?.p || null, 'CHARGE');
  upd();
  spots.forEach((s) => G.interactables.push({ pos: s.p.clone().setY(0.6), label: 'Plant the charge', r: 2.2, hold: 1.8, enabled: true, use() {
    if (s.done) return; s.done = true; this.enabled = false; planted++;
    chargeProp(s.p.clone().setY(0), rand(0, 3)); A.play('click', 0.8); HUD.caption('tucked behind the pallets · a tiny green light, blinking'); upd();
  } }));
  await waitFor(() => planted >= 2);
  objective('Disable the airlock\'s inner-door override', V(149.4, 0, 52.4), 'CONSOLE');
  await use(V(149.2, 0, 52.4), 'Pull the override fuse', { r: 2.2, hold: 2.2 });
  A.play('click', 0.8); A.play('beep', 0.3, 0, 0.2);
  await say('JOE', '(whispering) Overrides are for people who make mistakes.', 2.6, { auto: true, radio: false });
  off(); rkW.stop();
  objective('Go back to the commons. Wait.', V(50, 0, 54), 'COMMONS');
  await reach(V(50, 0, 54), 6);
  objective('');
  await say('RAKAI', '(radio) Commander! Pallet nine is stuck at the cargo airlock. Can you come down to Food Hold A?', 4, { radio: true });
  await say('CASE', '(radio) On my way.', 1.6, { radio: true });
  await say('JOE', '(radio) I\'ll help! I\'m closer!', 1.8, { radio: true });
  objective('Get to the airlock console before Case does', V(149, 0, 51.6), 'CONSOLE');
  await reach(V(149, 0, 51.8), 2.2);
  objective('');
  rk.root.position.set(153.2, 0, 45.4); rk.root.rotation.y = Math.PI / 2; rk.state = 'fix';
  const caseN = cs; if (caseN.ctl) caseN.ctl.stop();
  removeNpc(darren); removeNpc(m);
  caseN.root.position.set(147.4, 0, 49.6); caseN.root.rotation.y = Math.atan2(149 - 147.4, 51.8 - 49.6); caseN.state = 'idle';
  const AL = ref.airlock;
  const pallet = M.makeCrate(1.6, 1.2, 1.6, 'RATIONS · PALLET 9'); pallet.position.set(154.4, 0, 47.2); G.world.add(pallet);
  await cut(async () => {
    camSet(V(149, 1.68, 51.8), V(153.5, 1.4, 46));
    await fadeTo(0, 0.4);
    await say('RAKAI', '(intercom) Commander! Pallet nine is jammed on the outer rail. Two minutes and I\'m out.', 3.8, { radio: true });
    await say('JOE', 'I got the door, Rakai! Crewmate Joe, on the job!', 2.8, { radio: false });
    caseN.lookTarget = G.camera.position;
    camTo(V(149, 1.68, 51.8), V(147.4, 1.6, 49.6), 0.8);
    await say('CASE', 'Joe. Do NOT touch that panel.', 2.2);
  });
  play(); G.player.controls = true;
  objective('', null);
  await use(V(149.9, 0, 51.6), 'Lean on the panel', { r: 2.6 });
  await cut(async () => {
    camSet(V(149.1, 1.5, 51.7), V(149.9, 0.9, 51.6));
    A.play('beep', 1); A.play('beep', 1, 0, 0.25); HUD.caption('the console beeps twice');
    await wait(0.8);
    camTo(V(149.1, 1.6, 51.7), V(147.4, 1.6, 49.6), 0.6);
    await say('JOE', '...Oops.', 1.6, { radio: false });
    await say('SHIP COMPUTER', 'Outer cargo door: OPEN command accepted. Depressurizing in five.', 3.2, { radio: false });
    AL.beacon.intensity = 18; A.loop('alarm', true);
    const beac = track(() => { AL.beacon.intensity = Math.max(0, Math.sin(G.time * 9)) * 30; });
    say('CASE', 'JOE!', 1, { auto: true });
    caseN.state = 'panic';
    camTo(V(149.1, 1.68, 51.7), V(153, 1.4, 46), 0.8);
    rk.state = 'panic'; rk.lookTarget = G.camera.position;
    await tween(0.9, (k) => { rk.root.position.set(153.2 - k * 1.6, 0, 45.4 + k * 0.9); rk.root.rotation.y = Math.PI / 2 - k * Math.PI; });
    for (let i = 0; i < 3; i++) A.play('hit', 0.9, 0.3, i * 0.32);
    HUD.caption('Rakai pounds on the glass · he\'s looking right at you');
    await say('RAKAI', 'JOE! JOE, OPEN THE INNER DOOR! PLEASE!', 2.4, { auto: true });
    const c = await choice('RAKAI IS LOOKING RIGHT AT YOU.', [{ text: 'Open the inner door.', struck: true, onTry: () => intrusive('OVERRIDE UNAVAILABLE', { x: 50, y: 36, size: 5 }) }, { text: 'Look at the camera.' }]);
    void c;
    await say('CASE', 'OVERRIDE! Hit the override!', 1.8, { auto: true });
    await say('SHIP COMPUTER', 'Override unavailable.', 1.6, { radio: false, auto: true });
    A.play('whoosh', 1.6); A.play('boom', 0.9, 0.4, 0, 0.6); A.loop('wind', true); G.shake = 1;
    HUD.caption('the outer door opens · the air goes out all at once');
    tween(0.7, (k) => { AL.outer.position.y = 1.6 + k * 3.3; }, ease.in);
    const p0 = pallet.position.clone(), r0 = rk.root.position.clone();
    rk.state = 'float'; rk.lookTarget = null;
    await tween(0.8, (k) => { pallet.position.set(p0.x + k * k * 2.6, p0.y + k * 0.6, p0.z - k * 1.2); rk.root.position.set(r0.x + k * k * 4.2, r0.y + k * 0.8, r0.z + (46 - r0.z) * k); }, ease.in);
    rk.root.visible = false; pallet.visible = false;
    A.play('door', 1.2); A.loop('wind', false); A.loop('alarm', false);
    await tween(0.6, (k) => { AL.outer.position.y = 4.9 - k * 3.3; }, ease.out);
    beac(); AL.beacon.intensity = 0;
    await deathMoment('rakai', ['ON ACCIDENT', 'RAKAI\'S NICE TO ME', 'ONE', 'HE DIDN\'T KNOW YET', 'ON ACCIDENT'], { hue: 3.4 });
    HUD.fade(0);
    signalLost('rakai', 'LOST');
    await wait(1.4);
    camTo(V(149.1, 1.6, 51.7), V(148.8, 1.6, 53.4), 1.2);
    HUD.caption('Joe turns the lens on himself');
    await say('JOE', '(barely a whisper, smiling) ...Accident.', 2.4, { radio: false });
    await wait(0.8);
  });
  pallet.removeFromParent(); removeNpc(caseN); removeNpc(forest);
  // the walk back. The corridor keeps going. Rakai is standing at the end of it.
  shipLights(ref, 'dark'); L.setDoor('n', { locked: false }); L.setDoor('b', { locked: false });
  G.player.reset(V(146, 0, 56), -Math.PI / 2 - 0.5);
  const ghost = crewNpc('rakai', V(104, 0, 56), -Math.PI / 2, 'idle', { collide: false }); ghost.lookTarget = null; delete speakers.RAKAI;
  const unb = breathe(0.05, 0.6);
  await tripTo(0.55, 1.5);
  play(); objective('Go back to your bunk', V(20, 0, 34), 'BUNK');
  A.loop('dread', true);
  let loops = 0;
  const words = ['ACCIDENT', 'OPEN THE DOOR', 'JOE', 'ACCIDENT', 'PLEASE'];
  const loopStop = track(() => {
    if (G.mode !== 'play') return;
    const P = G.player.pos;
    if (P.x < 108 && loops < 3) {
      loops++; G.player.pos.x += 36; A.play('glitch', 0.7); G.glitchT = 0.4; G.trip = Math.min(1, 0.55 + loops * 0.15); G.tripHue = loops * 0.8;
      intrusive(words[loops % words.length], { x: 50, y: 40, size: 9 });
      ghost.root.position.x = 104 + loops * 10; HUD.caption('the same stretch of hold again · he\'s closer', 0);
      if (loops === 3) { ghost.root.position.set(P.x - 9, 0, P.z); ghost.root.rotation.y = Math.PI / 2; ghost.lookTarget = G.camera.position; }   // right in your path this time
    }
  });
  await waitFor(() => loops >= 3 && (G.player.pos.distanceTo(ghost.root.position) < 6 || G.player.pos.x < 112));
  loopStop();
  await cut(async () => {
    camSet(G.camera.position.clone(), ghost.head.getWorldPosition(V()));
    ghost.state = 'beg'; A.scream(0, 0.6); G.glitchT = 1;
    await intrusiveBurst(['OPEN THE DOOR', 'JOE', 'ACCIDENT', 'PLEASE'], { n: 8, gap: 0.12 });
    HUD.fade(1); A.loop('dread', false); unb(); G.trip = 0; G.tripHue = 0; removeNpc(ghost);
    await wait(1.4);
    await say('CASE', '(somewhere far away) ...Joe. JOE. Hey. You okay? You\'ve been standing in the hold for an hour.', 4.2, { radio: true });
    await say('JOE', '(on tape, 2014) I wasn\'t. I went straight to bed. I slept fine.', 3.4, { radio: true });
    await wait(0.6);
  });
}

// ---------------------------------------------------------------------
// J3 – HELLO?: the body cam. Keep your cool. The suit. Darren. The grate. The comms.
// ---------------------------------------------------------------------
async function joe3A() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'normal');
  const L = ref.level;
  for (const d of ['c', 'k', 'l', 'd', 'm', 'p', 'r', 'e']) L.setDoor(d, { locked: true });
  joeCam(); crewStrip({ rakai: 'LOST' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 7 * 3600 + 12 * 60;
  HUD.setLoc('DECK 2 · FOOD HOLD A');
  A.loop('hum', true);
  G.player.reset(V(104, 0, 42), Math.PI);
  await camScene('J. BARTOLOZZI · PERSONAL CAM', 'AUG 29 2011 · 07:12', 'TAPE J3 — "hello?"', async () => {
    setPower(ref, false);
    const lamp = new THREE.PointLight(0xdfe8ff, 3, 5, 1.6); lamp.position.set(104, 1.4, 44.6); G.world.add(lamp);
    const { j, stop } = joeSelfie(V(104, 0, 44), Math.PI);
    await fadeTo(0, 0.6);
    await say('JOE', '(whispering) Seven-thirty. Something\'s going to call this ship. I heard it practicing.', 4, { radio: false });
    await say('JOE', '(whispering) When it does... I make my call.', 2.4, { radio: false });
    stop(); removeNpc(j); lamp.removeFromParent();
  });
  setPower(ref, false); ref.alarm = 0;
  G.player.setFlashlight(false);
  await cut(async () => {
    camSet(V(104, 1.7, 42), V(104, 2, 30));
    await fadeTo(0, 1);
    await chapterIntro(null, 'J3 · HELLO?', 'AUG 29 2011 · 07:30 · THE DARK');
    await say('SHIP COMPUTER', '(PA) Warning. Multiple incoming objects.', 2.4, { radio: true });
    A.play('boom', 1.2, -0.4, 0, 0.5); A.play('boom', 1.2, 0.4, 0.5, 0.6); G.shake = 0.9;
    await say('SHIP COMPUTER', '(PA) ANOMALOUS ENTITIES BREACH SHIP HULL. COMMS DAMAGED.', 3.2, { radio: true });
  });
  play(); HUD.caption('the hold is pitch black · F for the flashlight', 0, 'hint');
  await use(G.player.pos.clone(), 'Key the radio', { r: 99 });
  await say('JOE', '(radio) Guys? I\'m in Food Hold A. The lights are out down here.', 3, { radio: true, auto: true });
  await say('JOE', '(radio) There\'s something moving in the dark. Like... a lot of something.', 3.4, { radio: true, auto: true });
  await wait(0.8);
  await say('JOE', '(radio, sweet as anything) ...Hello?', 2, { radio: true, auto: true });
  // the dark answers him. In his voice. This is where Joe dies, and something else gets up.
  await cut(async () => {
    const eye = G.camera.position.clone(), fwd = G.camera.getWorldDirection(V()).setY(0).normalize(), look = eye.clone().addScaledVector(fwd, 8);
    camSet(eye, look);
    await wait(1.2);
    await say('"JOE"', '(from the dark ahead, in your voice) ...Hello?', 2.2, { auto: true });
    await say('JOE', '(quiet) ...Rakai?', 1.4, { auto: true, radio: false });
    keySwarm(look.clone().setY(1.4), fwd.clone().negate(), { n: 120, emit: 1.4, life: 2.4, speed: [8, 16], spread: 0.6 });
    A.play('jingle', 1.5, 0, 0, 30); A.scream(1, 1); G.shake = 1.3; HUD.caption('KIES · out of the dark · all of them at once');
    await wait(1.0);
    await deathMoment('joe', ['HELLO?', 'HELLO?', 'ON ACCIDENT', 'HELLO?', 'YOUR TURN'], { hue: 1.8 });
    HUD.fade(1);
    await say('JOE', '(on tape, 2014) That\'s where it gets fuzzy.', 2.6, { radio: true });
    await say('JOE', '(on tape, 2014) I remember the hello. Then I remember standing up. Not a scratch. I felt amazing.', 4.6, { radio: true });
    await wait(0.6);
    HUD.fade(0); A.play('jingle', 0.6, 0, 0, 10);
    HUD.caption('the kies part around him · like he\'s one of them');
    intrusive('YOU\'RE FINE', { x: 50, y: 40, size: 8 });
    await wait(1.8);
  }, { letterbox: false });
  play();
  await use(G.player.pos.clone(), 'Take off the body cam', { r: 99 });
  await cut(async () => {
    camSet(G.camera.position.clone(), G.camera.position.clone().add(V(0, -1.6, -0.5)));
    A.play('hit', 0.5); HUD.caption('the body cam clatters onto the deck, lens up');
    await wait(0.6);
    await qteMash('Stomp', 2, 1, () => {});
    A.play('glitch', 1); A.play('shatter', 0.7); A.play('hit', 1); G.shake = 0.4;
    signalLost('joe');
    await say('DARREN', '(crew channel) JOE? ...Bro. Joe\'s cam just went dark.', 2.6, { radio: true });
    await say('MATEO', '(crew channel) ...He\'s gone. I\'m going down there.', 2.2, { radio: true });
    await say('JOE', '(whispering, to his own camcorder) Yeah. I\'m gone.', 2.2, { radio: false });
  }, { letterbox: false });
  // Mateo comes looking. Joe gets in behind pallet nine and does the hardest thing: nothing.
  G.player.reset(V(151.6, 0, 60.2), -Math.PI / 2); G.player.crouch = true;
  const m = crewNpc('matteo', V(113, 0, 40), Math.PI / 2, 'walk', { collide: false });
  const torch = new THREE.SpotLight(0xfff0d0, 70, 20, 0.4, 0.5, 1.4); torch.position.set(0.25, 1.3, 0.3); torch.target.position.set(0, 0.4, 6); m.root.add(torch, torch.target);
  delete speakers.MATEO;
  await cut(async () => {
    camSet(V(151.6, 0.95, 60.2), V(140, 1.2, 58));
    HUD.caption('a flashlight at the far end of the hold');
    await say('MATEO', '(calling) Joe? JOE? You down here, bro?', 2.6, { auto: true });
  }, { letterbox: false });
  play(); G.player.controls = false;
  let mT = 0; const mp = [V(113, 0, 40), V(140, 0, 52), V(148.8, 0, 58.5)];
  const walk = track((dt) => { mT = Math.min(2, mT + dt * 0.22); const i = Math.min(1, Math.floor(mT)), f = mT - i; const a = mp[i], b = mp[i + 1]; m.root.position.lerpVectors(a, b, Math.min(1, f)); m.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.sin(G.time * 1.4) * 0.5; m.state = mT < 2 ? 'walk' : 'idle'; });
  await waitFor(() => mT >= 1.3);
  say('MATEO', '(right on the other side of the pallet) ...Joe?', 2.4, { auto: true });
  const ok = await keepCool('KEEP YOUR COOL', 13, { onHR: (hr) => { if (hr > 130 && Math.random() < 0.02) { m.root.rotation.y = Math.atan2(151.6 - m.root.position.x, 60.2 - m.root.position.z); HUD.caption('Mateo stops · listening'); } } });
  walk();
  if (!ok) {
    m.lookTarget = G.camera.position; m.root.rotation.y = Math.atan2(151.6 - m.root.position.x, 60.2 - m.root.position.z);
    A.play('heartbeat', 1); HUD.caption('your breathing gives you away');
    await say('MATEO', 'JOE?! You\'re ALIVE?! What are you—', 2, { auto: true });
    G.deadTitle = 'HEARD'; G.deadMsg = 'Mateo heard you breathing. Breathe with the pulse.'; G.onDeath();
    await new Promise(() => {});
  }
  await say('MATEO', '(quiet) ...It\'s just the kies. It\'s just the kies, Mateo.', 2.6, { auto: true });
  await tween(3, (k) => { m.root.position.lerpVectors(V(148.8, 0, 58.5), V(113, 0, 40), k); m.root.rotation.y = -2.4; m.state = 'run'; }, ease.inOut);
  removeNpc(m); G.player.controls = true;
}
async function joe3B() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'dark');
  const L = ref.level;
  for (const d of ['c', 'k', 'l', 'd', 'm', 'p', 'r', 'e']) L.setDoor(d, { locked: true });
  joeCam(); crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST' });
  setPower(ref, false);
  G.clockDate = 'AUG 29 2011'; G.clockBase = 7 * 3600 + 36 * 60;
  HUD.setLoc('DECK 2 · FOOD HOLD A');
  G.player.reset(V(151.6, 0, 60.2), -Math.PI / 2);
  await fadeTo(0, 0.6);
  play();
  objective('Pallet nine', V(153, 0, 62.4), 'PALLET 9');
  await use(V(153, 0, 62.4), 'Open the case', { r: 2.4 });
  objective('');
  // the suit, piece by piece. No hurry. He's been looking forward to this.
  await cut(async () => {
    camSet(V(152.4, 1.3, 61.4), V(153.2, 0.2, 62.6));
    A.play('click', 0.8); A.play('creak', 0.4); HUD.caption('the case lid comes up: black suit, black gloves, a helmet with a mirrored visor, the shotgun');
    await wait(1.4);
    await qteMash('The gloves', 2.4, 1, () => {});
    gloveTint(0x15171c); A.play('hit', 0.3); HUD.caption('black gloves · fingers flexing');
    await wait(0.6);
    await qteMash('The suit', 2.4, 1, () => {});
    A.play('whoosh', 0.4); A.play('click', 0.6, 0, 0.5); HUD.caption('a long zipper, all the way up');
    await wait(0.6);
    await qteMash('The helmet', 2.4, 1, () => {});
    HUD.fade(1); A.play('door', 0.5); A.play('hit', 0.6, 0, 0.1);
    await wait(0.5);
    blackSuit(); HUD.caption('the visor seals · his own breathing, very loud'); A.play('whoosh', 0.3, 0, 0.3);
    await fadeTo(0, 0.6);
    await qteMash('The shotgun', 2.4, 1, () => {});
    G.player.give(1); A.play('pump', 1.1);
    await say('JOE', '(inside the helmet) ...There he is.', 2, { radio: false });
  }, { letterbox: false });
  play();
  // let them in
  const panels = [V(101, 0, 36), V(155, 0, 74), V(101, 0, 80)];
  let opened = 0; const drifts = [];
  const upd = () => objective(`Let them in: open the hold vents (${opened}/3)`, panels.find((p) => !p.done) || null, 'VENT');
  upd();
  panels.forEach((p) => G.interactables.push({ pos: p, label: 'Open the vent', r: 2.4, hold: 1.2, enabled: true, use() {
    if (p.done) return; p.done = true; this.enabled = false; opened++;
    A.play('creak', 0.8); A.at('jingle', p, 1.1, 18); A.at('keys', p, 1, 0.8); G.shake = 0.3;
    keySwarm(V(p.x, 2.4, p.z), V(G.player.pos.x - p.x, 0, G.player.pos.z - p.z), { n: 36, emit: 1, life: 2.2, speed: [3, 7], spread: 0.9 });
    HUD.caption('kies pour out of the vent · they flow around him like water around a rock');
    drifts.push(keyDrift(V(p.x, 0, p.z), 8, 4));
    upd();
  } }));
  await waitFor(() => opened >= 3);
  objective('');
  await say('JOE', '(whispering) There you go. Go find them.', 2.2, { auto: true, radio: false });
  drifts.forEach((f) => f()); drifts.length = 0;
}
async function joe3C() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'alarm');
  const L = ref.level;
  for (const d of ['c', 'k', 'l', 'd', 'm', 'p', 'r']) L.setDoor(d, { locked: true });
  L.setDoor('n', { locked: false }); L.setDoor('b', { locked: false }); L.setDoor('e', { locked: false });
  blackSuit(); crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST' }); G.player.give(1, true);
  G.clockDate = 'AUG 29 2011'; G.clockBase = 7 * 3600 + 40 * 60;
  HUD.setLoc('DECK 1 · COMMONS');
  G.player.reset(V(100, 0, 54), -Math.PI / 2);
  // the commons: Case and Mateo, back to back, shooting at everything
  const cs = crewNpc('case', V(48, 0, 46.5), Math.PI, 'aim', { collide: false });
  const m = crewNpc('matteo', V(51, 0, 47), Math.PI, 'aim', { collide: false });
  for (const a of [cs, m]) { const g = M.makeRifle(); a.hold('R', g.root); g.root.rotation.set(-Math.PI / 2 + 0.15, 0, 0); }
  const shots = track((dt) => { for (const a of [cs, m]) if (Math.random() < dt * 3) { A.at('rifle', a.root.position.clone().setY(1.4), 0.35); a.recoil = 1; } });
  const LINES = ['WHO\'S THAT?! ...Black suit! BLACK SUIT!', 'CASE! Somebody\'s here! In BLACK!'];
  scanner(cs, 'CASE', [Math.PI, Math.PI - 0.7, Math.PI + 0.7, Math.PI], { lines: LINES, range: 15, every: [2, 3.5] });
  scanner(m, 'MATEO', [Math.PI, Math.PI + 0.6, 0.2, Math.PI], { lines: LINES, range: 15, every: [2.5, 4] });
  const off = stealth();
  await fadeTo(0, 0.6);
  play(); sneakHint();
  objective('Find Darren. He went for Engineering.', V(48, 0, 70), 'ENGINEERING');
  await waitFor(() => G.player.pos.z > 66.5 && G.player.pos.x < 60);
  off(); shots(); removeNpc(cs); removeNpc(m);
  HUD.setLoc('DECK 2 · ENGINEERING');
  const hp = V(50, 0, 68.6);
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.7, roughness: 0.45 })); hatch.position.set(50, 0.45, 68.08); G.world.add(hatch);
  const grate = new THREE.Group(); grate.position.set(52.2, 0.42, 68.08); G.world.add(grate);
  grate.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.02), new THREE.MeshBasicMaterial({ color: 0x020202 })));
  { const gm = new THREE.MeshStandardMaterial({ color: 0x3a3f44, metalness: 0.7, roughness: 0.5 }); for (let i = 0; i < 6; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.03), gm); sl.position.set(0, -0.22 + i * 0.088, 0.02); grate.add(sl); } }
  const flash = new THREE.PointLight(0xffd8a0, 0, 14, 1.4); flash.position.set(50, 1.6, 71.6); G.world.add(flash);
  objective('The service duct hatch', hp, 'DUCT');
  await use(hp, 'Rip the hatch open', { r: 2.2 });
  objective('');
  const d = crewNpc('darren', V(50, 0, 70.2), Math.PI, 'kneel', { collide: false });
  impale(d, { side: -1 });
  await cut(async () => {
    A.play('boom', 1.2); A.play('hit', 1.4); G.shake = 1;
    HUD.caption('the hatch tears off · a black glove reaches in');
    hatch.visible = false;
    camSet(V(50, 1.65, 72.6), V(50, 1.1, 70.2));
    d.lookTarget = G.camera.position; d.state = 'kneel';
    A.scream(0, 0.8); HUD.caption('Darren, wedged in the duct · a kie buried in his side · barely holding on');
    await say('DARREN', 'GET OFF ME! GET THE FUCK OFF— wait. Wait. Take the helmet off. TAKE IT OFF.', 3.4, { auto: true });
    visor(false); A.play('click', 0.6); HUD.caption('he lifts the visor');
    await say('DARREN', 'JOE?! Your cam went DARK, bro! We thought you was DEAD!', 3);
    await say('JOE', '...Hello, Darren.', 2, { radio: false });
    await say('DARREN', '(barely holding on) ...Why you saying it like that, bro? Why your eyes look like that?', 3.4);
    d.state = 'beg';
    await say('DARREN', 'Joe. Joe, please. I didn\'t see nothing. I won\'t say NOTHING.', 3.4);
    const c = await choice('DARREN IS BEGGING.', [{ text: 'Let him go.', struck: true, onTry: () => intrusive('HE SAW YOUR FACE', { x: 50, y: 32, size: 6 }) }, { text: '"Swear on it."' }]);
    void c;
    await say('JOE', 'Swear on it.', 1.6, { radio: false });
    await say('DARREN', 'I swear on it! I swear on it, Joe, I got my mom, I got my little brother, PLEASE—', 4);
    A.play('pump', 1.1); HUD.caption('shotgun pumps');
  });
  // you do it. Not a cutscene.
  play(); G.player.controls = false; G.player.cur = 1; G.player.refreshVM();
  G.forceLook = { target: d.head.getWorldPosition(V()).add(V(0, -0.25, 0)), speed: 4 };
  const t0 = G.gameTime;
  await qteMash('Pull the trigger', 99, 1, () => {});
  G.forceLook = null; void t0;
  await darrenDies(d, flash);
  // the grate: he knows who's behind it
  play(); HUD.fade(0);
  objective('The grate', V(52.2, 0, 69.6), 'GRATE');
  await use(V(52.2, 0, 69.6), 'Look at the grate', { r: 2.2 });
  objective('');
  await cut(async () => {
    camSet(V(52.6, 1.55, 70.8), V(52.2, 0.42, 68.1));
    const eyes = [];
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.005), new THREE.MeshBasicMaterial({ color: 0xd8d8d0 })); e.position.set(sd * 0.045, 0.03, 0.03); grate.add(e); eyes.push(e); }
    HUD.caption('two eyes in the dark behind the grate · trying not to breathe');
    await wait(1.6);
    await say('JOE', '(whispering) I know you\'re in there, Case.', 2.4, { radio: false });
    const c2 = await choice('CASE IS BEHIND THE GRATE.', [{ text: 'Shoot the grate.', struck: true, onTry: () => intrusive('NOT YET', { x: 50, y: 30 }) }, { text: '"...Not yet."' }]);
    void c2;
    await say('JOE', '(whispering) ...Not yet.', 1.8, { radio: false });
    eyes.forEach((e) => { e.visible = false; }); HUD.caption('the eyes close');
    await wait(0.8);
  });
  play(); visor(true);
  objective('Cut the comms: the junction outside the flight deck', V(48.2, 0, 21.5), 'COMMS');
  waitFor(() => G.player.pos.z < 62).then(() => HUD.setLoc('DECK 1'), () => {});
  await use(V(48.2, 0, 21.5), 'Pull the comms fuse', { r: 2.2, hold: 1.6 });
  A.play('click', 1); A.play('glitch', 0.8);
  await say('MISSION CONTROL', '(auto-dial, through the wall) This is mission control. What is your status, For—', 2.6, { radio: true, auto: true });
  A.play('radio', 0.8); HUD.caption('the call cuts to static');
  objective('The flight deck\'s outer vents: open them', V(43.8, 0, 21.5), 'VENTS');
  await use(V(43.8, 0, 21.5), 'Open the outer vents', { r: 2.2, hold: 1.6 });
  await say('SHIP COMPUTER', 'Flight deck outer vents: open. Bulkhead sealed.', 2.6, { radio: false, auto: true });
  A.play('jingle', 1, -0.3, 0.4, 20); HUD.caption('jingling on the other side of the flight deck door · a lot of it');
  await say('FORREST', '(through the door) Who opened the... oh. Oh no.', 2.4, { radio: true, auto: true });
  objective('Walk away', V(46, 0, 40), '');
  await reach(V(46, 0, 34), 3);
  objective('');
  await cut(async () => {
    A.play('jingle', 1, -0.6, 0, 18); A.play('jingle', 1, 0.6, 0.4, 22); A.play('roar', 0.4, 0, 0.8);
    HUD.caption('a tribal kies war chant, out of every vent at once', 0, 'jingle');
    camSet(G.camera.position.clone(), G.camera.position.clone().add(V(0, 0.5, 6)));
    await wait(1.6);
    await say('JOE', '(humming along with it)', 2.4, { radio: false });
    await fadeTo(1, 1.6);
  });
}
// Darren. The flash fills the duct, the frame freezes, and the tape won't stop replaying it.
async function darrenDies(d, flash) {
  await cut(async () => {
    const eye = G.camera.position.clone(), at = d.head.getWorldPosition(V());
    camSet(eye, at);
    A.play('shotgun', 2.6); G.fx.muzzle(eye.clone().add(V(0, -0.2, -0.5))); flash.intensity = 60; G.shake = 1.2; G.glitchT = 0.8;
    HUD.fade(0); document.body.classList.add('whiteout');
    await wait(0.08);
    document.body.classList.remove('whiteout'); flash.intensity = 0;
    // freeze-frame: the instant, held. Red and black, the tape stuttering on it.
    G.freeze = true; G.trip = 0.6; G.tripHue = 2.6;
    A.play('ring', 0.9); A.deathSong();
    for (let i = 0; i < 5; i++) { HUD.fade(i % 2 ? 0 : 0.85); G.glitchT = 0.5; await wait(0.16); }
    G.freeze = false; HUD.fade(1); removeNpc(d);
    signalLost('darren');
    await wait(1.2);
    // the tape won't let it go
    G.trip = 0.85; G.tripHue = 1.4;
    const face = bigFace('darren', V(50, 1.2, 62), 7, { open: 0.6 });
    HUD.fade(0.35); A.loop('dread', true);
    say('DARREN', '(from every vent) I swear on it. I swear on it. I swear on it.', 3.2, { auto: true });
    await intrusiveBurst(['SWEAR ON IT', 'PLEASE', 'MY LITTLE BROTHER', 'SWEAR ON IT', 'JOE'], { n: 14, gap: 0.16 });
    face.remove(); HUD.fade(1); A.loop('dread', false);
    G.trip = 0; G.tripHue = 0;
    await wait(0.8);
    await say('JOE', '(on tape, 2014) It was quick. He didn\'t feel anything. I didn\'t feel anything.', 4, { radio: true });
    A.deathSongEnd(3);
  });
}

// ---------------------------------------------------------------------
// J4 – THE BLACK BOX IS GONE: arm the charges, the pod bay, "hello?", pod three, the button.
// ---------------------------------------------------------------------
async function joe4A() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'alarm');
  const L = ref.level;
  for (const d of ['c', 'h', 'q', 'a']) L.setDoor(d, { locked: true });
  for (const d of ['e', 'b', 'n', 'k', 'l', 'd', 'm']) L.setDoor(d, { locked: false });
  L.setDoor('r', { locked: true, force: false }); L.setDoor('p', { locked: true, force: false });
  ref.pods[1].root.visible = false;
  blackSuit(); G.player.give(1, true);
  crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST', darren: 'SIGNAL LOST', forest: 'CONNECTION LOST', matteo: 'MISSING' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 8 * 3600 + 26 * 60;
  HUD.setLoc('DECK 1 · COMMONS');
  G.player.reset(V(50, 0, 54), Math.PI);
  await cut(async () => {
    HUD.fade(1);
    await hardCut('MARCH 11, 2014 · 03:58', 'AFTER', '');
    await say('JOE', '(on tape) Forrest went quiet at eight. Mateo took pod two. That left Case.', 3.8, { radio: true });
    await say('JOE', '(on tape) And the ship. You can\'t leave a ship like that lying around for people to find.', 4, { radio: true });
    await hardCut('AUGUST 29, 2011 · 08:26', 'BEFORE', '');
    camSet(V(50, 1.7, 54), V(50, 1.6, 60));
    await fadeTo(0, 1);
    await chapterIntro(null, 'J4 · THE BLACK BOX IS GONE', '08:26 · EVERY DECK');
  }, { letterbox: false });
  play();
  // the keys own the ship now; around Joe they part like a crowd
  const amb = keyDrift(V(50, 0, 54), 8, 5);
  let gunT = 4;
  const war = track((dt) => {
    if (G.mode !== 'play') return;
    if ((gunT -= dt) < 0) { gunT = rand(5, 9); A.at('rifle', V(68, 1.5, 112), 0.7); A.at('rifle', V(68, 1.5, 112), 0.7, 0.12); A.at('jingle', V(68, 1.5, 108), 0.9, 20); }
  });
  say('CASE', '(through the deck, far away) I GOT THE GUN! I GOT THE GUN!', 2.4, { auto: true, radio: true });
  const spots = stdChargeSpots();
  const props = spots.map((s, i) => (i === 1 || i === 2 ? chargeProp(s.p, rand(0, 3)) : null));
  let armed = 0;
  const upd = () => objective(`Arm the charges (${armed}/4)`, spots.find((s) => !s.done)?.p || null, 'CHARGE');
  upd();
  spots.forEach((s, i) => G.interactables.push({ pos: s.p.clone().setY(0.6), label: props[i] ? 'Arm the charge' : 'Plant and arm a charge', r: 2.4, hold: 2, enabled: true, use() {
    if (s.done) return; s.done = true; this.enabled = false; armed++;
    const c = props[i] || chargeProp(s.p, rand(0, 3)); c.arm();
    A.play('beep', 0.8); A.play('beep', 0.8, 0, 0.18); A.play('beep', 1, 0, 0.36); HUD.caption(`${s.at}: armed · a red light, blinking fast`);
    const center = s.p.clone().setY(2.4);
    keySwarm(center, V(rand(-1, 1), 0.3, rand(-1, 1)), { n: 30, emit: 0.8, life: 2, speed: [2, 6], spread: 1 });
    upd();
  } }));
  // halfway, the keys start talking to him. In their voices.
  await waitFor(() => armed >= 2);
  const unb = breathe(0.035, 0.5); tripTo(0.45, 2);
  A.loop('dread', true);
  await say('"RAKAI"', '(from the vent right next to you) Joe? JOE, OPEN THE INNER DOOR!', 3, { auto: true });
  intrusive('ACCIDENT', { x: 30, y: 40 });
  await wait(2);
  await say('"DARREN"', '(from inside the wall) I swear on it, Joe.', 2.4, { auto: true });
  intrusive('SWEAR ON IT', { x: 70, y: 35 });
  await waitFor(() => armed >= 3);
  G.tripHue = 2;
  await say('"FORREST"', '(from everywhere) If you\'re watching this... find him.', 3, { auto: true });
  await say('JOE', '(laughing, very quietly) ...Stop it. Stop it. That\'s not funny.', 2.6, { auto: true, radio: false });
  await waitFor(() => armed >= 4);
  unb(); await tripTo(0, 1.2); A.loop('dread', false); G.tripHue = 0;
  objective('');
  await say('SHIP COMPUTER', 'Pod one: launch prep ninety percent.', 2.4, { auto: true });
  await say('JOE', '(whispering) Case is leaving. Better say goodbye.', 2.4, { auto: true, radio: false });
  objective('The pod bay. Food Hold B side.', V(100, 0, 110), 'POD BAY');
  await reach(V(100, 0, 110), 3);
  // the door that Case welded shut opens for him. Of course it does.
  A.play('jingle', 1.2, 0, 0, 20); HUD.caption('the kies swarm the pod bay door · the lock turns from the inside');
  await wait(1.2);
  L.setDoor('r', { locked: false, force: true }); A.play('door', 1.2);
  amb(); war();
}
async function joe4B() {
  speakers = {}; watchers.length = 0;
  const ref = shipWorld(); shipLights(ref, 'alarm');
  const L = ref.level;
  for (const d of ['c', 'e', 'b', 'n', 'k', 'l', 'd', 'm', 'h']) L.setDoor(d, { locked: true });
  L.setDoor('r', { locked: false, force: true }); L.setDoor('p', { locked: true, force: false });
  ref.pods[1].root.visible = false;
  blackSuit(); G.player.give(1, true);
  crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST', darren: 'SIGNAL LOST', forest: 'CONNECTION LOST', matteo: 'MISSING' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 8 * 3600 + 34 * 60;
  HUD.setLoc('DECK 2 · POD BAY');
  G.player.reset(V(92, 0, 110), -Math.PI / 2);
  await fadeTo(0, 0.6);
  play();
  const amb = keyDrift(V(66, 0, 110), 14, 9);
  A.play('jingle', 1, 0, 0, 22);
  say('POD COMPUTER', '(behind the hatch) Launch in ten.', 2, { auto: true, radio: true });
  objective('Pod one', V(58.5, 0, 113.5), 'CASE');
  await reach(V(58.5, 0, 113.5), 3.4);
  objective('');
  await cut(async () => {
    camSet(V(58, 1.6, 113.6), V(56, 1.6, 117));
    say('POD COMPUTER', 'Eight.', 0.9, { auto: true, radio: true }); A.play('beep', 1);
    await wait(1);
    await qteMash('Take your helmet off', 3, 1, () => {});
    visor(false); A.play('click', 0.8); A.play('whoosh', 0.3); HUD.caption('he takes his helmet off');
    say('POD COMPUTER', 'Five.', 0.9, { auto: true, radio: true }); A.play('beep', 1);
    await say('CASE', '(through the window) ...Joe?', 1.2, { auto: true, radio: true });
    const c = await choice('CASE CAN SEE YOUR FACE.', [{ text: '"...Hello?"' }, { text: '"...Hello?"' }, { text: '"...Hello?"' }]);
    void c;
    await say('JOE', '(smiling) ...Hello?', 1.4, { auto: true, radio: false });
    A.play('beep', 1); await say('POD COMPUTER', 'One.', 0.8, { auto: true, radio: true });
    A.play('boom', 1.6, 0, 0, 0.8); A.loop('rumble', true); G.shake = 1.3;
    HUD.caption('POD ONE LAUNCHES · the blast rolls over him');
    const pod = ref.pods[0].root; if (ref.pods[0].flames) ref.pods[0].flames.visible = true;
    await tween(1.6, (k) => { pod.position.y = k * k * 14; G.glitchT = 0.3; }, ease.in);
    pod.visible = false; A.loop('rumble', false);
    await wait(1);
    await say('JOE', '(watching the empty cradle) Bye, Case. Nobody\'s ever gonna believe you.', 3, { radio: false });
  });
  play();
  objective('Pod three', V(68, 0, 116.6), 'POD 3');
  await use(V(68, 0, 116.6).setY(1), 'Get in pod three', { r: 2.8 });
  objective(''); amb();
  await cut(async () => {
    camSet(V(68, 1.55, 119.6), V(68, 1.5, 110));
    A.play('door', 1.2); HUD.caption('the hatch seals');
    await say('POD COMPUTER', 'Pod three. Launch.', 1.8, { auto: true, radio: true });
    A.play('boom', 1.4, 0, 0, 0.8); A.loop('rumble', true); G.shake = 1;
    await tween(1.2, (k) => { G.camera.position.y = 1.55 - k * k * 6; }, ease.in);
    HUD.fade(1); A.loop('rumble', false);
  });
}
async function joe4C() {
  // outside. The ship, Jupiter, the pod drifting away from it. A detonator in a black glove.
  speakers = {};
  const sw = spaceWorld(); sw.key.group.visible = false;
  blackSuit(); visor(false); recShip('J.B. · POD THREE');
  G.clockDate = 'AUG 29 2011'; G.clockBase = 8 * 3600 + 41 * 60;
  HUD.setLoc('POD THREE · 2 KM FROM THE BLACK BOX');
  G.mode = 'cut'; HUD.show(false); HUD.letterbox(true);
  const ship = sw.ship.root;
  const eye = V(0, 0.4, 2), at = ship.position.clone();
  camSet(eye, at);
  const boom = new THREE.PointLight(0xffb060, 0, 900, 1.1); boom.position.copy(ship.position); G.world.add(boom);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd090, transparent: true, opacity: 0, fog: false })); ball.position.copy(ship.position); G.world.add(ball);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false })); ring.position.copy(ship.position); ring.lookAt(eye); G.world.add(ring);
  await fadeTo(0, 1.4);
  await say('JOE', '(on tape, 2014) I watched it a long time. Every light on it was still on.', 3.6, { radio: true });
  G.mode = 'play'; HUD.show(false); G.player.controls = false;
  await qteHold('Hold the button', 3, (slip) => { if (slip) HUD.caption('his thumb comes off it'); });
  G.mode = 'cut';
  // four charges, four flashes, then the whole thing
  for (let i = 0; i < 4; i++) { boom.intensity = 2e5; A.play('boom', 0.9, rand(-0.4, 0.4), 0, 0.5 + i * 0.1); G.fx.burst(ship.position.clone().add(V(rand(-8, 8), rand(-3, 3), rand(-14, 14))), new THREE.Color(0xffa040), 40, 18, 0.6, 1.6, 2); await wait(0.22); boom.intensity = 2e4; await wait(0.12); }
  A.play('boom', 1.6, 0, 0, 1.4); A.play('roar', 0.5); G.shake = 1.6; G.glitchT = 1;
  ship.visible = false;
  await tween(2.8, (k) => {
    ball.scale.setScalar(4 + k * 70); ball.material.opacity = (1 - k) * 0.95; boom.intensity = 4e5 * (1 - k);
    ring.scale.setScalar(10 + k * 220); ring.material.opacity = (1 - k) * 0.7;
    if (Math.random() < 0.3) G.fx.burst(ship.position.clone().add(V(rand(-30, 30), rand(-20, 20), rand(-30, 30))), new THREE.Color(0xff7030), 20, 30, 0.8, 2, 1);
  }, ease.out);
  ball.removeFromParent(); ring.removeFromParent();
  HUD.caption('then nothing · not even sound');
  await wait(2.4);
  // and then, out in the dark where the ship was, they come out to look at him
  G.trip = 0.5;
  const cloud = keySwarm(ship.position.clone(), V(0, 0, 1).applyAxisAngle(V(0, 1, 0), Math.atan2(eye.x - at.x, eye.z - at.z)), { n: 120, emit: 3, life: 6, speed: [6, 14], spread: 0.6, gravity: 0, swirl: 0.3, size: 2.2, floor: -999, ceil: 999 });
  void cloud;
  await say('"CASE"', '(over the pod radio, very close) ...Joe? I\'m still out here.', 3, { auto: true, radio: true });
  await wait(1.4);
  await say('JOE', '...Accident.', 2, { radio: false });
  G.trip = 0;
  await fadeTo(1, 1.6);
  await card('THE BLACK BOX', 'LOST WITH ALL HANDS · 08:41', 'Officially: a reactor failure following "catastrophic hull damage." No charges were ever found.', 4.6);
}

// ---------------------------------------------------------------------
// J5 – THE ICE: Europa. Mateo. Then the house, one last time.
// ---------------------------------------------------------------------
async function joe5A() {
  speakers = {}; watchers.length = 0;
  const ref = europaWorld();
  ref.pod.root.visible = false; if (ref.podCol) ref.podCol.on = false;
  blackSuit(); crewStrip({ rakai: 'LOST', joe: 'SIGNAL LOST', darren: 'SIGNAL LOST', forest: 'CONNECTION LOST', matteo: 'MISSING' });
  G.clockDate = 'AUG 29 2011'; G.clockBase = 10 * 3600 + 2 * 60;
  HUD.setLoc('EUROPA · THE CRASH FIELD');
  A.loop('wind', true);
  G.player.reset(V(50, 0, 166), Math.PI);
  await camScene('J. BARTOLOZZI · PERSONAL CAM', 'AUG 29 2011 · 09:55', 'TAPE J5 — "the ice"', async () => {
    const { j, stop } = joeSelfie(V(40, 0, 170), 0);
    j.setHelmet(true);
    await fadeTo(0, 0.6);
    await say('JOE', 'Mateo\'s pod came down here. Mateo is a loose end.', 3, { radio: false });
    await say('JOE', 'I don\'t like loose ends.', 2, { radio: false });
    stop(); removeNpc(j);
  });
  giveLoadout(0); G.player.give(1);
  await cut(async () => {
    camSet(V(50, 1.7, 166), V(58, 2, 146));
    await fadeTo(0, 1);
    await chapterIntro(null, 'J5 · THE ICE', 'EUROPA · −160 °C · POD TWO');
  }, { letterbox: false });
  play();
  objective('Pod two', V(58, 0, 133), 'POD 2');
  await use(V(57, 0, 133.4), 'Look inside', { r: 3 });
  HUD.caption('pod two is empty · frozen handprints on the hatch · drag marks in the frost, leading north');
  objective('Follow the drag marks north', ref.marks.canyonIn, 'TRAIL');
  const hops = keyDrift(V(52, 0, 112), 6, 5);
  await reach(ref.marks.canyonIn, 6);
  HUD.setLoc('EUROPA · THE CANYON');
  objective('Follow the drag marks north', ref.marks.arenaIn, 'TRAIL');
  await reach(V(50, 0, 56), 6);
  hops();
  HUD.setLoc('EUROPA · THE FISSURE');
  objective('');
  const m = crewNpc('matteo', V(50, 0, 36), Math.PI, 'dragged', { collide: false }); m.setHelmet(true);
  const swarm = keyDrift(V(50, 0, 34), 14, 3.2);
  ref.fisGlow.intensity = 20;
  await cut(async () => {
    camSet(V(52, 1.6, 50), V(50, 0.8, 34));
    await fadeTo(0, 0.4);
    A.scream(1, 0.9); A.play('jingle', 1.2, 0, 0, 24);
    await say('MATEO', 'NO! NO NO NO! GET OFF! KIES, KIES, KIES!', 2.6, { auto: true });
    HUD.caption('the kies drag him across the ice to the fissure');
    await tween(2.2, (k) => { m.root.position.z = 36 - k * 4.6; }, ease.inOut);
    await tween(1.4, (k) => { m.root.position.y = -k * 2.6; }, ease.in);
    m.root.visible = false; A.play('boom', 0.8, 0, 0, 0.4); G.shake = 0.6;
    swarm();
    await wait(2.4);
    A.play('boom', 1.4, 0, 0, 0.7); A.play('roar', 0.8); G.shake = 1; G.fx.dust(V(50, 0.4, 31), 30, 2);
    m.root.visible = true; m.state = 'limp';
    HUD.caption('the ice spits him back out');
    await tween(0.9, (k) => { m.root.position.set(50, Math.sin(k * Math.PI) * 3 - (1 - k) * 2.6, 31.4 + k * 6); }, ease.out);
    layDown(m, V(50, 0, 37.4), Math.PI);
    ref.fisGlow.intensity = 0;
    await wait(1.4);
    A.play('hurt', 0.5); HUD.caption('he coughs · he\'s alive');
    m.root.rotation.set(0, Math.PI, 0); m.root.position.y = 0; m.state = 'kneel';
    await say('JOE', '...Huh.', 1.4, { radio: false });
  });
  play();
  objective('End it.', m.root.position, 'MATEO');
  await reach(m.root.position, 5.5);
  objective('');
  await cut(async () => {
    const hp = m.head.getWorldPosition(V());
    const eye = G.player.pos.clone().setY(1.65);
    camSet(eye, hp);
    m.lookTarget = G.camera.position; m.state = 'beg';
    await say('MATEO', '(frozen, shaking) ...J-Joe? You\'re... you\'re alive?', 2.6);
    await say('JOE', 'Hello, Mateo.', 1.6, { radio: false });
    A.play('pump', 1);
    await qteMash('Pull the trigger', 1.6, 1, () => {});
    m.state = 'run'; m.lookTarget = null;
    const p0 = m.root.position.clone();
    tween(0.25, (k) => { m.root.position.x = p0.x - k * 0.8; });
    A.play('shotgun', 2.4); G.fx.muzzle(eye.clone().add(V(0, -0.2, -0.6))); G.shake = 0.8; G.glitchT = 0.3;
    G.fx.burst(V(hp.x + 0.6, 0.1, hp.z), new THREE.Color(0xdfefff), 40, 6, 0.06, 0.8, 4); G.fx.dust(V(hp.x + 0.6, 0.1, hp.z), 12, 0.9);
    HUD.caption('MISS · the pellets hit the ice an inch from his head');
    await wait(0.6);
    await say('MATEO', '(screaming) NO! NO!', 1.4, { auto: true });
    m.root.rotation.y = Math.atan2(18 - p0.x, 18 - p0.z);
    await tween(2.6, (k) => { m.root.position.set(p0.x - 0.8 + (18 - p0.x) * k, 0, p0.z + (18 - p0.z) * k); camSet(eye, m.head.getWorldPosition(V())); }, ease.linear);
    HUD.caption('he runs off into the white');
  });
  play();
  G.scene.fog.density *= 2.2;
  objective('Don\'t let him get away', V(18, 0, 18), 'MATEO');
  const run = track((dt) => { if (G.mode === 'play' && m.root.visible) { const p = m.root.position; p.x = Math.max(10, p.x - dt * 3); p.z = Math.max(10, p.z - dt * 2); } });
  { const t0 = G.gameTime; await waitFor(() => G.player.pos.distanceTo(m.root.position) < 12 || G.gameTime - t0 > 25); }
  run(); removeNpc(m);
  HUD.caption('footprints in the frost, and then nothing');
  objective('');
  await say('JOE', 'I never miss.', 1.8, { auto: true, radio: false });
  await fadeTo(1, 1.2); A.loop('wind', false);
  await card('MATEO O. ALGO', 'MISSING · PRESUMED DEAD', 'Last seen on Europa, running into the white.', 3.6);
  await card('JOSEPH J. BARTOLOZZI', 'CAME HOME 36 DAYS LATER', 'Pod three. The Pacific. Everybody called him a hero.', 3.6);
}
async function joe5B() {
  // AFTER, one last time. Stop the tape. Go to the door.
  speakers = {}; watchers.length = 0;
  const ref = joeHouse(); joeCam(); recShip('J.B. · KITCHEN · MAR 2014');
  G.clockDate = 'MAR 11 2014'; G.clockBase = 4 * 3600 + 40 * 60;
  HUD.setLoc('THE BARTOLOZZI HOUSE · 04:40');
  G.player.reset(V(18, 0, 9.4), Math.PI);
  await cut(async () => {
    HUD.fade(1);
    await hardCut('MARCH 11, 2014 · 04:40', 'AFTER', '');
    camSet(V(18, 1.25, 9.2), V(18, 0.82, 7.9));
    await fadeTo(0, 1.4);
    await say('JOE', '(into the recorder) They kept their promise. My family\'s safe. So that\'s it. That\'s how it went.', 4.4, { radio: false });
    await walls(2);
    await say('JOE', '(into the recorder) ...So why are they back in my walls?', 2.8, { radio: false });
  }, { letterbox: false });
  play();
  await use(V(18, 0, 8.6).setY(0.8), 'Stop the tape', { r: 2.2 });
  A.play('click', 1); ref.recLed.visible = false; HUD.caption('the recorder clicks off');
  // the hall to the front door. It's longer than it used to be.
  ref.tvMode = 'POD BAY · 08:34';
  const unb = breathe(0.06, 0.45); await tripTo(0.5, 2);
  A.loop('dread', true);
  objective('Get out of the house', ref.door, 'DOOR');
  let loops = 0;
  const hall = ['HERO', 'ACCIDENT', 'HELLO?', 'SWEAR ON IT', 'I NEVER MISS', 'SIX'];
  const faces = [];
  const loopStop = track(() => {
    if (G.mode !== 'play') return;
    if (G.player.pos.x > 22.4 && loops < 4) {
      loops++; G.player.pos.x = 9; A.play('glitch', 0.8); G.glitchT = 0.5; G.trip = Math.min(1, 0.5 + loops * 0.13); G.tripHue = loops * 0.9;
      intrusive(hall[loops % hall.length], { x: 50, y: 42, size: 10 });
      const k = ['rakai', 'darren', 'forest', 'matteo'][loops - 1];
      faces.push(bigFace(k, V(14, 1.3, 11.2), 0.9 + loops * 0.15, { open: 0.5 }));
      walls(1);
    }
  });
  await waitFor(() => loops >= 4 && G.player.pos.x > 22);
  loopStop();
  await cut(async () => {
    camSet(V(22.6, 1.6, 6), V(24, 1.5, 6));
    A.play('door', 1.2); HUD.caption('the front door opens');
    G.trip = 0.9;
    await intrusiveBurst(hall, { n: 16, gap: 0.1 });
    HUD.fade(1); faces.forEach((f) => f.remove()); unb(); A.loop('dread', false); G.trip = 0; G.tripHue = 0;
    await wait(1);
    A.play('jingle', 1.4, 0, 0, 30); A.play('keys', 1.2, 0, 0.3, 0.8);
    await say('"CASE"', '(right in front of him, in the dark) ...Hello?', 2.4, { auto: true });
    await wait(1.4);
    A.play('radio', 1); HUD.caption('tape ends');
    await wait(1.4);
    await card('JOSEPH J. BARTOLOZZI', 'KILLED THEM ALL · ALMOST', 'never charged · whereabouts unknown since March 11, 2014 · the front door was found open', 4.6);
  });
}

export const JOE_CHAPTERS = [
  { title: 'REINSTATED', label: 'TAPE J1', sub: 'March 2014 · the recorder · the yard · the cargo lift', run: parts(joe1A, joe1B, joe1C) },
  { title: 'ON ACCIDENT', label: 'TAPE J2', sub: 'Aug 28 · two charges · the cargo airlock', run: joe2 },
  { title: 'HELLO?', label: 'TAPE J3', sub: 'Aug 29 · keep your cool · the suit · Darren', run: parts(joe3A, joe3B, joe3C) },
  { title: 'THE BLACK BOX IS GONE', label: 'TAPE J4', sub: 'Aug 29 · four charges · pod one · the button', run: parts(joe4A, joe4B, joe4C) },
  { title: 'THE ICE', label: 'TAPE J5', sub: 'Europa · then home', run: parts(joe5A, joe5B) },
];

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
  { title: 'THE WALDRON TAPES', label: 'PROLOGUE', sub: 'Aug 19, 2011 · the vest · the family tapes · Dr. Cook', run: wtPrologue },
  { title: 'THE BOIS TRIP', label: 'CHAPTER 01', sub: 'Aug 26, 2011 · "a supply run to the Moon"', run: bbPrologue },
  { title: 'DAY 3', label: 'CHAPTER 02', sub: 'Life on the Black Box · the cargo airlock', run: bbCh1 },
  { title: '07:30', label: 'CHAPTER 03', sub: 'The call · the breach · "hello?"', run: bbCh2 },
  { title: 'CONNECTION LOST', label: 'CHAPTER 04', sub: 'What is your status, Forrest?', run: bbCh3 },
  { title: 'THE KIES ARE CHASING ME', label: 'CHAPTER 05', sub: 'Food Holds A & B · pod two', run: bbCh4 },
  { title: 'I GOT THE GUN', label: 'CHAPTER 06', sub: 'The pod bay · the countdown', run: bbCh5 },
];

// test hooks
if (typeof window !== 'undefined') window.__story = { breach: () => hullBreach(G.shipRef, { dur: 6 }), knows: async () => { document.querySelectorAll('.menu').forEach((m) => m.classList.add('hide')); clearWorld(); speakers = {}; spaceWorld(); G.updaters.length = 0; G.mode = 'cut'; G.canSkip = false; HUD.show(false); HUD.letterbox(true); const left = await caseKnows(); window.__knowsLeft = left; window.__knowsDone = true; }, lastWords: (o) => lastWords(o), joeReturns: () => joeReturns(), joeConfession: () => joeConfession(), portrait, swarm: keySwarm, makeKey: M.makeKey, makeAstronaut: M.makeAstronaut, CREW: M.CREW, impale };
if (typeof window !== 'undefined') Object.assign(window.__story, {
  // map check: build the ship and park the camera
  view: (mood = 'normal') => { document.querySelectorAll('.menu').forEach((m) => m.classList.add('hide')); clearWorld(); speakers = {}; const ref = shipWorld(); shipLights(ref, mood); G.mode = 'cut'; HUD.show(false); HUD.fade(0); window.__ref = ref; return true; },
  cam: (p, l) => camSet(V(...p), V(...l)),
});
if (typeof window !== 'undefined') Object.assign(window.__story, { after: async () => { document.querySelectorAll('.menu').forEach((m) => m.classList.add('hide')); clearWorld(); speakers = {}; spaceWorld(); G.updaters.length = 0; G.mode = 'cut'; G.canSkip = false; HUD.show(false); HUD.letterbox(true); await pressScene(); await boatScene(); await hearingScene(); await manhattanScene(); await elevenSeconds(); window.__afterDone = 1; }, epi: async () => { clearWorld(); speakers = {}; spaceWorld(); G.updaters.length = 0; G.mode = 'cut'; HUD.show(false); HUD.letterbox(true); await blackboxScene(); await landingScene(); await afterScene(); window.__epiDone = 1; } });

// =====================================================================
// PROLOGUE – THE WALDRON TAPES
// A week before launch. Forrest's garage, the family vest-cam, and the tapes it came home with.
// =====================================================================
function wallP(set, mat, x0, z0, x1, z1, h, y0 = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), h), mat);
  m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  m.receiveShadow = true; set.add(m); return m;
}
function bxP(set, w, h, d, mat, x, y, z, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; set.add(o); return o; }
const stdM = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide, ...o });
function repTex(t, rx, ry) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; }
// an old capsule: dials, toggles and amber lamps
function retroPanelTex() {
  if (texCache.$retro) return texCache.$retro;
  return (texCache.$retro = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#4f4c44'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2c2a25'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8);
    const lab = ['O2', 'CO2', 'PWR', 'ALT', 'FUEL', 'COMM', 'H2O', 'TEMP'];
    for (let i = 0; i < 8; i++) {
      const cx = 36 + i * 62, cy = 62;
      x.fillStyle = '#e8e2cc'; x.beginPath(); x.arc(cx, cy, 24, 0, PI2); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 2; x.stroke();
      x.strokeStyle = '#b02010'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(-2.4 + i * 0.7) * 19, cy + Math.sin(-2.4 + i * 0.7) * 19); x.stroke();
      x.fillStyle = '#e8e2cc'; x.font = 'bold 13px monospace'; x.textAlign = 'center'; x.fillText(lab[i], cx, cy + 40);
    }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) { const px = 26 + i * 34, py = 140 + r * 46; x.fillStyle = '#1c1b18'; x.fillRect(px - 8, py - 8, 16, 24); x.fillStyle = '#c8c8c0'; x.fillRect(px - 3, py - (i + r) % 3 * 4, 6, 14); }
    for (let i = 0; i < 10; i++) { x.fillStyle = ['#ffb020', '#ff3a20', '#7aff60'][i % 3]; x.beginPath(); x.arc(40 + i * 48, 236, 7, 0, PI2); x.fill(); }
  }));
}
function bandTex(cols, seed = 1) {
  return canvasTex(256, 128, (x, w, h) => {
    let y = 0, k = seed;
    while (y < h) { k = (k * 9301 + 49297) % 233280; const bh = 4 + (k % 14); x.fillStyle = cols[k % cols.length]; x.fillRect(0, y, w, bh); y += bh; }
    x.globalAlpha = 0.12; for (let i = 0; i < 60; i++) { x.fillStyle = i % 2 ? '#fff' : '#000'; x.fillRect(Math.random() * w, Math.random() * h, 30, 2); }
  });
}
// the capsule the tapes were shot in. kind: uranus | reentry | saturn
function capsuleSet(kind) {
  const Y = -3000, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const bg0 = G.scene.background, fog0 = G.scene.fog; G.scene.fog = null; G.scene.background = new THREE.Color(0);
  set.add(TX.starField(900, 500));
  const qt = quiltTex();
  const shellM = new THREE.MeshStandardMaterial({ map: qt.map, bumpMap: qt.bump, bumpScale: 3, roughness: 0.9, side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.9, 3.6, 18, 1, true), shellM); shell.rotation.x = Math.PI / 2; shell.position.set(0, 1.2, 0.2); set.add(shell);
  for (let i = 0; i < 4; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(1.86 - i * 0.12, 0.03, 5, 18), stdM(0x6c675c, { metalness: 0.5 })); rib.position.set(0, 1.2, -1.4 + i * 1.1); set.add(rib); }
  const back = new THREE.Mesh(new THREE.CircleGeometry(1.9, 18), stdM(0x8d877a)); back.position.set(0, 1.2, -1.6); set.add(back);
  const front = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.5, 24), stdM(0x8d877a)); front.position.set(0, 1.2, 2.0); front.rotation.y = Math.PI; set.add(front);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 6, 24), stdM(0x2a2824, { metalness: 0.6 })); frame.position.set(0, 1.2, 1.98); set.add(frame);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), new THREE.MeshStandardMaterial({ map: gratingTex(), roughness: 0.6, metalness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.2); set.add(floor);
  const pm = new THREE.MeshStandardMaterial({ map: retroPanelTex(), emissive: 0xffffff, emissiveMap: retroPanelTex(), emissiveIntensity: 0.35, roughness: 0.6 });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.62), pm); panel.position.set(0, 0.55, 1.55); panel.rotation.set(-0.5, Math.PI, 0); set.add(panel);
  const over = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.45), pm); over.position.set(0, 2.45, 0.9); over.rotation.set(Math.PI / 2 + 0.3, Math.PI, 0); set.add(over);
  bxP(set, 2.2, 0.5, 0.4, stdM(0x3c3a34), 0, 0.25, 1.75);
  const crt = M.makeConsole(['ALT 0412.6', 'VEL 08.11', 'HDG 211', 'O2 98%', 'BUS A OK'], '#ffb030', 'GNC'); crt.scale.setScalar(0.5); crt.position.set(-1.05, 0.55, 1.1); crt.rotation.y = Math.PI + 0.6; set.add(crt);
  for (const sx of [-0.45, 0.45]) { const s = M.makeSeat(); s.position.set(sx, 0, 0); set.add(s); }
  const warm = new THREE.PointLight(0xffd090, 3.2, 5, 1.6); warm.position.set(0, 2.2, 0.3); set.add(warm);
  const alarmL = new THREE.PointLight(0xff2010, 0, 5, 1.6); alarmL.position.set(0, 2.1, 1.2); set.add(alarmL);
  set.add(new THREE.HemisphereLight(0x606a80, 0x201a14, 0.35));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(40, 30, 120); set.add(sun); set.add(sun.target);
  const outside = new THREE.Group(); outside.position.set(0, 1.2, 2); set.add(outside);
  const S = { set, Y, warm, alarmL, outside, kind, co: null, moon: null, glow: null, rocks: [] };
  if (kind === 'uranus') {
    const u = new THREE.Mesh(new THREE.SphereGeometry(46, 32, 20), new THREE.MeshStandardMaterial({ map: bandTex(['#a9e3e0', '#9ad6d4', '#b8ece8', '#8fcfd0'], 3), roughness: 1 }));
    u.position.set(18, 10, 150); u.rotation.z = 1.4; outside.add(u);
    S.moon = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), stdM(0x7d7a74, { flatShading: true })); S.moon.position.set(-4, -2, 70); outside.add(S.moon);
  } else if (kind === 'reentry') {
    const et = bandTex(['#2c5a8a', '#3a6c9a', '#e8eef2', '#2f6a4a'], 7);
    const e = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), new THREE.MeshStandardMaterial({ map: et, emissive: 0xffffff, emissiveMap: et, emissiveIntensity: 0.55, roughness: 1 }));
    e.position.set(0, -395, 150); outside.add(e);
    S.glow = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    S.glow.position.set(0, 0, 0.4); S.glow.rotation.y = Math.PI; outside.add(S.glow);
  } else if (kind === 'saturn') {
    const s = new THREE.Group(); s.position.set(-24, 6, 170); s.rotation.set(0.35, 0, 0.25); outside.add(s);
    s.add(new THREE.Mesh(new THREE.SphereGeometry(48, 32, 20), new THREE.MeshStandardMaterial({ map: bandTex(['#e3cf9e', '#d4b97e', '#ecdcb4', '#c8a870'], 5), roughness: 1 })));
    const ring = new THREE.Mesh(new THREE.RingGeometry(62, 104, 64), new THREE.MeshStandardMaterial({ color: 0xcdb98e, transparent: true, opacity: 0.75, side: THREE.DoubleSide, roughness: 1 })); ring.rotation.x = Math.PI / 2; s.add(ring);
    for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.3, 1.4), 0), stdM(0x8a8070, { flatShading: true })); r.position.set(rand(-14, 14), rand(-6, 6), rand(30, 140)); outside.add(r); S.rocks.push(r); }
  }
  // the co-pilot, in a 70s suit
  S.cleanup = () => { set.removeFromParent(); G.scene.background = bg0; G.scene.fog = fog0; if (S.co) removeNpc(S.co); };
  S.P = (x, y, z) => V(x, Y + y, z);
  return S;
}
// a crewmate from a tape: a white 70s suit, helmet on, visor up
function retroCrew(S, o, x) {
  const a = M.makeAstronaut({ name: 'X', hair: 'short', suitColor: 0xd8d2c0, ...o });
  a.root.position.set(x, S.Y, 0); a.state = 'pilot'; G.world.add(a.root); G.npcs.push(a); S.co = a; return a;
}
// the vest cam: pinned to the chest of whoever's wearing it, looking out over the panel
function vestCam(S, lookX = -0.2) {
  const rig = handheld(S.P(-0.45, 1.06, 0.28), S.P(lookX, 1.12, 2.2), 0.5);
  return rig;
}
const WT_TAPES = [
  {
    kind: 'uranus', cam: 'T. WALDRON · VEST CAM', day: 'DEC 16 1977 · 04:52', title: 'TAPE 1 — "Cordelia"', async run(S) {
      const rig = vestCam(S, -0.1);
      await fadeTo(0, 0.8);
      await say('GRANDPA', 'Tucker Waldron, day two-forty. Uranus is green. Nobody told me it\'d be green.', 4.2);
      await say('GRANDPA', 'That little rock\'s Cordelia. Nobody\'s ever touched her. First Waldron to land somewhere. Hi, Lewis. Hi, Ray. Daddy\'s gonna be on the news.', 6);
      tween(9, (k) => { S.moon.position.z = 70 - k * 50; S.moon.position.x = -4 + k * 2; S.moon.rotation.y = k * 0.6; }, ease.inOut);
      await wait(1.2);
      A.play('beep', 0.7); A.play('beep', 0.7, 0, 0.3);
      await say('CAPSULE', 'PROXIMITY. PROXIMITY.', 2, { radio: false });
      A.play('hit', 1.1); G.shake = 0.5; S.warm.intensity = 1.2; HUD.caption('something hits the hull');
      await say('GRANDPA', 'Something hit us. Hull\'s fine. Hull\'s... fine.', 3);
      for (let i = 0; i < 3; i++) { A.play('hit', 0.9, -0.4, i * 0.35); A.play('hit', 0.9, -0.4, 1.4 + i * 0.35); }
      HUD.caption('knocking on the hull. three at a time.'); rig.l.x -= 0.9; rig.amt = 1.2;
      await wait(2.6);
      await say('GRANDPA', '...That\'s not ice. Ice doesn\'t knock.', 2.8);
      A.play('jingle', 0.5, 0, 0, 12); HUD.caption('outside the hull: chanting. it sounds like "kies"', 0, 'jingle');
      await wait(2);
      await say('GRANDPA', '(whispering) Lewis. Ray. If this tape comes home without me, don\'t you let them send you up here.', 5);
      A.play('boom', 1.3, 0, 0, 0.7); G.shake = 1.2; G.glitchT = 1; S.warm.intensity = 0; S.alarmL.intensity = 6;
      await wait(1.2);
      rig.stop();
    },
  },
  {
    kind: 'reentry', cam: 'R. WALDRON · VEST CAM', day: 'NOV 2 1978 · 11:20', title: 'TAPE 2 — "Operation Mreek"', async run(S) {
      const rig = vestCam(S, 0);
      let heat = 0;
      const burn = track((dt) => { S.glow.material.opacity = Math.min(0.95, heat * (0.8 + Math.random() * 0.25)); S.warm.intensity = 2 + heat * 3 * Math.random(); G.camera.position.x += rand(-1, 1) * heat * 0.02; G.camera.position.y += rand(-1, 1) * heat * 0.02; if (heat > 0.3 && Math.random() < 0.2) A.play('creak', 0.25 * heat); });
      await fadeTo(0, 0.8);
      await say('RAY', 'Operation Mreek, re-entry. Ray Waldron. Seven days on the Moon, Ma, and I didn\'t hear a single knock.', 5);
      await say('RAY', 'Wearing Dad\'s vest. Figured he\'d want to see the ride home.', 3.4);
      A.loop('rumble', true); tween(5, (k) => { heat = k * 0.6; }, ease.linear);
      await say('CAPSULE', 'ALTITUDE TEN THOUSAND. DROGUE CHUTE.', 2.6, { radio: false });
      A.play('whoosh', 0.8); await wait(0.8);
      await say('CAPSULE', 'DROGUE CHUTE: FAIL.', 2, { radio: false });
      await say('RAY', 'That\'s fine. That\'s fine, we got the mains.', 2.4);
      await say('CAPSULE', 'ALTITUDE FIVE THOUSAND. MAIN CHUTE.', 2.4, { radio: false });
      A.play('whoosh', 0.9); await wait(0.8);
      await say('CAPSULE', 'MAIN CHUTE: FAIL.', 2, { radio: false });
      tween(3, (k) => { heat = 0.6 + k * 0.4; }, ease.linear); G.shake = 0.8;
      await say('RAY', 'Come on. Come on. Come ON—', 2.2, { auto: true });
      G.glitchT = 0.6;
      await say('CAPSULE', 'ALTITUDE FIVE THOUSAND. ALTITUDE FIVE THOUSAND. ALTITUDE FIVE THOU— FIVE— KIES— ALTITUDE FIVE THOUSAND.', 5.2, { radio: false });
      HUD.caption('the computer is stuck. it keeps saying five thousand.');
      await wait(1.2);
      A.play('boom', 1.4, 0, 0, 0.6); G.shake = 1.3; heat = 1; G.glitchT = 1;
      await wait(0.9);
      A.loop('rumble', false); burn(); rig.stop();
    },
  },
  {
    kind: 'saturn', cam: 'L. WALDRON · VEST CAM', day: 'MAR 9 1980 · 19:03', title: 'TAPE 3 — "Tell the boys"', async run(S) {
      const bz = retroCrew(S, { hair: 'curly', hairColor: M.HAIR.black, skin: M.SKIN.brown, beard: true, beardStyle: 'full', bulk: 1.1, helmet: false }, 0.45);
      speakers.BOUZE = bz;
      const rig = vestCam(S, 0.25);
      bz.lookTarget = G.camera.position;
      await fadeTo(0, 0.8);
      await say('DAD', 'Saturn, boys. Look at that. Say hi, Bouze.', 3);
      await say('BOUZE', 'Hi boys. Your dad is flying us way too close to the rings.', 3.6);
      await say('DAD', 'Forrest. Star. This is the farthest a Waldron has ever been. Your grandpa would\'ve...', 4.4);
      rig.l.copy(S.P(-0.1, 1.15, 2.2)); bz.lookTarget = S.P(0, 1.2, 4);
      await say('BOUZE', 'Lewis. Rocks. A lot of rocks, coming up on us.', 3);
      const drift = track((dt) => S.rocks.forEach((r, i) => { r.position.z -= dt * (26 + i * 2); r.rotation.x += dt; if (r.position.z < -2) r.position.z = 140; }));
      await wait(1.6);
      A.play('boom', 1.3, 0.4, 0, 0.5); A.play('creak', 1, 0.4, 0.2); G.shake = 1.1; G.glitchT = 0.5;
      HUD.caption('a rock the size of a car. the hull crumples inward.');
      const dent = bxP(S.set, 0.9, 0.7, 0.2, stdM(0x8d877a), 1.25, 1.5, 0.8, 0.6); dent.rotation.z = 0.4;
      S.warm.intensity = 0.8; S.alarmL.intensity = 4; A.loop('alarm', true);
      await say('CAPSULE', 'FUEL BLADDER RUPTURE. CABIN PRESSURE FALLING.', 3.2, { radio: false });
      HUD.caption('air hissing out');
      bz.lookTarget = G.camera.position;
      await say('BOUZE', 'Bladder\'s gone! We\'re spinning, Lewis, we\'re SPINNING!', 2.8, { auto: true });
      let spin = 0; const sp = track((dt) => { spin += dt * 0.9; S.outside.rotation.z = spin; G.camera.rotation.z += Math.sin(spin) * 0.2; });
      await wait(1.2);
      rig.l.copy(S.P(-0.45, 0.9, 1.4));
      await say('DAD', '(into the vest cam) Tell the boys—', 2.2, { auto: true });
      G.glitchT = 1; A.play('glitch', 1);
      await wait(0.6);
      A.loop('alarm', false); drift(); sp(); rig.stop();
    },
  },
];
async function wtTape(i) {
  const T = WT_TAPES[i];
  await cut(async () => {
    HUD.fade(1); HUD.letterbox(false); G.glitchBase = 0.08;
    logOSD(true, T.cam, T.day, T.title); A.bgm('cam');
    const S = capsuleSet(T.kind);
    let tc = 0; const tcs = track((dt) => { tc += dt; const f = (n) => String(Math.floor(n)).padStart(2, '0'); $id('logtc').textContent = `${f(tc / 60)}:${f(tc % 60)}:${f((tc * 30) % 30)}`; });
    try { await T.run(S); await logEnd(); } finally { tcs(); S.cleanup(); G.glitchBase = 0; G.camera.rotation.z = 0; }
  }, { letterbox: false });
  logOSD(false); A.bgm(null);
}

// the garage, and Dr. Cook's observatory: one void level, two rooms
const WT_ROWS = ['#########', '#..##...#', '#..##...#', '#########'];
function waldronWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x0a0f1e); G.scene.fog = null;
  const L = new Level({ rows: WT_ROWS, style: 'void', S: 4, H: 2.8 });
  G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  set.add(TX.starField(1500, 700));
  // ---- the garage: x 4..12, z 4..12 (built in waldron.js)
  Object.assign(ref, buildGarage(set, L));
  // ---- the observatory: x 20..32, z 4..12. The north wall is glass and the dish is outside.
  const om = obsMats();
  const fo = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), om.floor); fo.rotation.x = -Math.PI / 2; fo.position.set(26, 0, 8); fo.receiveShadow = true; set.add(fo);
  const co = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), om.ceil); co.rotation.x = Math.PI / 2; co.position.set(26, 2.8, 8); set.add(co);
  const pw = om.wall;
  wallP(set, pw, 20, 4, 20, 12, 2.8); wallP(set, pw, 32, 4, 32, 12, 2.8); wallP(set, pw, 20, 12, 32, 12, 2.8);
  wallP(set, pw, 20, 4, 23, 4, 2.8); wallP(set, pw, 29, 4, 32, 4, 2.8); wallP(set, pw, 23, 4, 29, 4, 0.9); wallP(set, pw, 23, 4, 29, 4, 0.4, 2.4);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ color: 0x8fb0c8, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.5, depthWrite: false })); glass.position.set(26, 1.65, 4); set.add(glass);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), stdM(0x1a2418, { side: THREE.FrontSide })); grass.rotation.x = -Math.PI / 2; grass.position.set(26, -0.02, -56); set.add(grass);
  const dish = new THREE.Group(); dish.position.set(30, 0, -30); set.add(dish);
  const dm = stdM(0xd8dcdc, { roughness: 0.5, metalness: 0.3 });
  bxP(dish, 3, 6, 3, dm, 0, 3, 0);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(11, 28, 10, 0, PI2, 0, 0.75), dm); bowl.position.set(0, 18, 0); bowl.rotation.x = Math.PI + 0.7; dish.add(bowl);
  for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9), dm); const a = i * 2.1; leg.position.set(Math.cos(a) * 3, 13, Math.sin(a) * 3 + 2.5); leg.rotation.set(0.6, 0, Math.cos(a) * 0.3); dish.add(leg); }
  bxP(dish, 1.5, 6, 1.5, dm, 0, 8.5, 0);
  const moon = new THREE.DirectionalLight(0xa8b8e0, 1.4); moon.position.set(-20, 40, 10); moon.target.position.set(30, 0, -30); set.add(moon, moon.target);
  const fluo = new THREE.PointLight(0xe8f0ff, 5, 12, 1.4); fluo.position.set(26, 2.6, 8.5); set.add(fluo);
  ref.obsScreenC = document.createElement('canvas'); ref.obsScreenC.width = 256; ref.obsScreenC.height = 160;
  ref.obsTex = new THREE.CanvasTexture(ref.obsScreenC); ref.obsTex.colorSpace = THREE.SRGBColorSpace;
  ref.obs = (lines) => { const x = ref.obsScreenC.getContext('2d'); x.fillStyle = '#04140c'; x.fillRect(0, 0, 256, 160); x.font = 'bold 15px monospace'; lines.forEach((l, i) => { x.fillStyle = l.startsWith('RX') ? '#ffcf6b' : '#59ff9c'; x.fillText(l, 10, 24 + i * 20); }); ref.obsTex.needsUpdate = true; };
  ref.obs(['DSN RX · 8.4 GHz', 'LOCK: J-SECTOR', 'SNR 4.1 dB', 'TX READY']);
  bxP(set, 4.4, 0.08, 1.0, stdM(0x5a5e66, { metalness: 0.4 }), 26, 0.82, 5.0); bxP(set, 4.4, 0.8, 0.9, stdM(0x3a3e46), 26, 0.4, 4.95);
  const mon = bxP(set, 0.9, 0.62, 0.5, stdM(0xd8d0bc), 26, 1.22, 4.85);
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.46), new THREE.MeshBasicMaterial({ map: ref.obsTex })); ms.position.set(26, 1.22, 5.105); set.add(ms); ref.obsScreen = ms; mon.castShadow = false;
  const scope = M.makeConsole(['FFT 2048', 'BAND X', '0x4B 0x45 0x59', 'DOPPLER -41.2'], '#59ff9c', 'SPECTRUM'); scope.scale.setScalar(0.7); scope.position.set(23.2, 0, 5.0); scope.rotation.y = 0.4; set.add(scope);
  L.addCollider(23.6, 28.4, 4.4, 5.6, 1.2); L.addCollider(22.6, 23.8, 4.4, 5.6, 1.2);
  for (let i = 0; i < 3; i++) { bxP(set, 0.7, 2, 0.7, stdM(0x2a2d33), 31.5, 1, 7 + i * 0.8); }
  L.addCollider(31, 32, 6.6, 9.4, 2.2);
  ref.leds = []; for (let i = 0; i < 12; i++) { const m = bxP(set, 0.03, 0.03, 0.03, new THREE.MeshBasicMaterial({ color: [0x30ff60, 0xffb020, 0xff3020][i % 3] }), 31.13, 0.6 + (i % 4) * 0.35, 6.8 + Math.floor(i / 4) * 0.8); m.castShadow = false; ref.leds.push(m); }
  track(() => ref.leds.forEach((m, i) => { m.visible = Math.sin(G.time * (2 + i * 0.7) + i) > -0.3; }));
  set.add(new THREE.HemisphereLight(0x8090b0, 0x202428, 0.5));
  return ref;
}
async function wtPrologue() {
  speakers = {};
  const ref = waldronWorld(); ref.tv('blue'); recShip('F. WALDRON // VEST CAM');
  G.clockDate = 'AUG 19 2011'; G.clockBase = 22 * 3600 + 40 * 60;
  HUD.setLoc('WALDRON HOUSE · GARAGE');
  A.loop('hum', true); A.musicIntensity(0.05);
  G.player.reset(V(8, 0, 7.6), -Math.PI / 2);
  const st = extra({ ...M.CREW.forest, name: 'Starling', suitColor: 0x3d4656, glasses: false }, V(6.1, 0, 5.1), 0.3, 'idle');
  st.key = 'starling'; speakers.STARLING = st;
  const AUTO = { auto: true };
  await cut(async () => {
    camSet(V(9.5, 1.6, 9.5), V(4.2, 1.4, 8));
    HUD.fade(1);
    await card('', 'AUGUST 19, 2011', 'ONE WEEK BEFORE LAUNCH', 3);
    await chapterIntro(0, 'THE WALDRON TAPES', 'the vest · the tapes · the voice');
    camTo(V(8.4, 1.6, 9.2), V(4.2, 1.5, 8), 6);
    await fadeTo(0, 1.4);
    HUD.caption('a bare bulb buzzing · the TV on a blue screen');
    st.lookTarget = G.camera.position;
    await say('STARLING', 'You\'re really doing this.', 2.4);
    await say('FORREST', 'It\'s a supply run, Star. To the Moon. Nine days.', 3);
    await say('STARLING', 'Dad went on a "supply run".', 2.4);
    await say('STARLING', 'Mom wants you to take the vest. Watch the tapes first. ALL of them. Then tell me you\'re going.', 4.6);
  }, { letterbox: false });
  play();
  objective('Take the vest off the hook', V(4.6, 0, 8), 'THE VEST');
  await use(V(4.6, 0, 8), 'Take the vest-cam', { r: 2.2 });
  objective(''); A.play('pickup', 0.6); ref.vest.visible = false;
  await say('FORREST', 'Grandpa\'s vest. The camcorder\'s still clipped on.', 3, AUTO);
  await say('STARLING', 'Every Waldron who went up wore that vest. Every one of them came home as a tape.', 4.4, AUTO);
  const labels = ['"CORDELIA · 1977"', '"MREEK · 1978"', '"SATURN · 1980"'];
  const after = [
    async () => { await say('STARLING', 'Grandpa. The agency told Grandma it was a "navigation error".', 3.6, AUTO); await say('FORREST', '...Ice doesn\'t knock.', 2.4, AUTO); },
    async () => { await say('STARLING', 'Uncle Ray made it all the way back. Five thousand meters from home.', 3.8, AUTO); await say('FORREST', 'The computer said "kies".', 2.4, AUTO); await say('STARLING', 'The computer was broken, Forrest.', 2.6, AUTO); },
    async () => { await say('STARLING', '"Tell the boys." Tell us WHAT? Thirty-one years I\'ve wanted to know what he was gonna say.', 4.8, AUTO); },
  ];
  for (let i = 0; i < 3; i++) {
    objective(`Play tape ${i + 1}: ${labels[i]}`, ref.vcr, 'VCR');
    await use(ref.vcr, `Put in tape ${i + 1}`, { r: 2.2 });
    objective(''); ref.tapes[2 - i].visible = false; A.play('click', 0.8); A.play('magin', 0.4, 0, 0.3); ref.tv('play');
    HUD.caption('the VCR swallows the tape');
    await wait(0.8);
    await wtTape(i);
    ref.tv('blue'); play(); G.player.controls = true;
    await fadeTo(0, 0.6);
    await after[i]();
  }
  objective('Open the envelope on the bench', V(11.0, 0, 6.7), 'ENVELOPE');
  say('STARLING', 'That came last month. Some astronomer. I didn\'t watch it. I\'m not watching it.', 4, AUTO);
  await use(V(11.0, 0, 6.7), 'Open the envelope', { r: 2.2 });
  objective(''); ref.envelope.visible = false; A.play('pickup', 0.5);
  HUD.caption('a VHS tape and a note: "FOR THE WALDRON FAMILY. I\'M SORRY. — H. COOK"');
  await wait(1.6);
  ref.tv('play');
  await cookTape(ref);
  ref.tv('blue');
  // the decision
  G.player.reset(V(8.2, 0, 8.6), -2.4);
  await cut(async () => {
    st.root.position.set(7.4, 0, 6.2); st.root.rotation.y = 0.4;
    camSet(V(8.9, 1.6, 9.4), V(7.4, 1.6, 6.2)); st.lookTarget = G.camera.position;
    await fadeTo(0, 0.8);
    await say('FORREST', '...It\'s moving like a meteor.', 2.6);
    await say('STARLING', 'Forrest.', 1.4);
    await say('FORREST', 'There\'s a "meteor" passing Jupiter next week, Star. That\'s what the guys think we\'re going to see. That\'s THIS.', 5);
    await say('STARLING', 'That\'s Dad\'s voice saying "kies" from somewhere he\'s never been. Don\'t go.', 4.2);
    await say('FORREST', 'Every Waldron tape ends with somebody trying to say something. I want to know what.', 4.4);
    await say('STARLING', '...Then wear the vest. If you don\'t come home, at least I get the tape.', 4);
    camTo(V(8.6, 1.5, 9.0), V(7.4, 1.5, 6.2), 3);
    HUD.caption('Forrest clips the vest-cam on. The red light comes on.'); A.play('beep', 0.6);
    logOSD(true, 'F. WALDRON · VEST CAM', 'AUG 19 2011 · 23:58', 'REC ●');
    await wait(2.6);
    logOSD(false);
    await fadeTo(1, 1);
    removeNpc(st);
    await card('THE WALDRONS WILL CONQUER SPACE', 'AND SUCCEED.', 'stitched inside the vest', 3.4);
    await card('', 'AUGUST 26, 2011', 'LAUNCH NIGHT', 2.6);
  });
}
// Dr. Henry Cook's tape: an observatory, a signal, and a question
async function cookTape(ref) {
  const AUTO = { auto: true };
  let tc = 0; const tcs = track((dt) => { tc += dt; const f = (n) => String(Math.floor(n)).padStart(2, '0'); const el = $id('logtc'); if (el) el.textContent = `${f(tc / 60)}:${f(tc % 60)}:${f((tc * 30) % 30)}`; });
  const clk = [G.clockDate, G.clockBase];
  await cut(async () => {
    HUD.fade(1); HUD.letterbox(false);
    logOSD(true, 'DR. H. COOK · OBSERVATORY CAM', 'JUL 13 2011 · 02:14', 'TAPE 4 — "for the Waldron family"');
    camSet(V(27.5, 1.65, 9.5), V(29, 6, -30)); camTo(V(26.8, 1.62, 8.4), V(29.5, 8, -30), 9);
    await fadeTo(0, 1);
    await say('COOK', 'My name is Henry Cook. I run the dish out here. If you\'re a Waldron, I\'m sorry to be sending you this.', 5);
    await G.evidence('m1_cook_plate');
    await say('COOK', 'Three nights ago something near Jupiter started transmitting on your father\'s old mission frequency. The agency won\'t take my calls.', 6);
    await say('COOK', 'So I\'m going to ask it a question. On tape. So somebody believes me.', 3.4);
  }, { letterbox: false });
  G.clockDate = 'JUL 13 2011'; G.clockBase = 2 * 3600 + 15 * 60; HUD.setLoc('COOK OBSERVATORY · CONTROL ROOM');
  logOSD(false); recShip('DR. H. COOK // OBSERVATORY CAM');
  G.player.reset(V(26, 0, 9.4), 0); play();
  objective('Transmit to the signal', V(26, 0, 6), 'TRANSMIT');
  await use(V(26, 0, 6.2), 'Transmit "WHAT IS YOUR NAME?"', { r: 2.4, hold: 1.4 });
  objective('');
  await cut(async () => {
    logOSD(true, 'DR. H. COOK · OBSERVATORY CAM', 'JUL 13 2011 · 02:16', 'TAPE 4 — "for the Waldron family"');
    camSet(V(26, 1.5, 6.4), V(26, 1.22, 5.1));
    ref.obs(['DSN RX · 8.4 GHz', 'TX> WHAT IS YOUR NAME?', '...', '']);
    A.play('beep', 0.8); A.play('radio', 0.6, 0, 0.3);
    await say('COOK', 'Sent. Light-time\'s about forty minutes each way, so—', 3, AUTO);
    A.play('ping', 0.8); G.glitchT = 0.4;
    ref.obs(['DSN RX · 8.4 GHz', 'TX> WHAT IS YOUR NAME?', 'RX< (reply: 0.0 s)', '']);
    await say('COOK', '...That\'s not possible. It answered instantly.', 3);
    A.play('radio', 0.8); A.play('jingle', 0.5, 0, 0.2, 10);
    ref.obs(['DSN RX · 8.4 GHz', 'TX> WHAT IS YOUR NAME?', 'RX< KIES. KIES. KIES.', 'VOICEPRINT: L. WALDRON 98%']);
    await say('???', '(a man\'s voice, calm) Kies. Kies. Kies.', 3.6, { radio: true });
    HUD.caption('the voice on the speaker is Lewis Waldron\'s');
    await say('COOK', 'The voiceprint says that\'s Lewis Waldron. Lewis Waldron died at Saturn in 1980.', 4.6);
    camTo(V(26.5, 1.62, 8.2), V(29.5, 8, -30), 3);
    await say('COOK', 'And it\'s moving. Coming past Jupiter. Fast and bright, like a meteor.', 4);
    await say('COOK', 'If any of you are thinking about going up there to look at it... don\'t. It wants you to.', 4.6);
    await logEnd();
  }, { letterbox: false });
  tcs(); logOSD(false); recShip('F. WALDRON // VEST CAM'); G.clockDate = clk[0]; G.clockBase = clk[1]; HUD.setLoc('WALDRON HOUSE · GARAGE');
}

// =====================================================================
// THE AFTERMATH – what happened after the pod came down
// =====================================================================
// Aug 31 2011: one question, one answer
async function pressScene() {
  await card('', 'AUGUST 31, 2011', 'AGENCY HEADQUARTERS · PRESS ROOM', 2.8);
  const Y = -4400, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshStandardMaterial({ color: 0x1c2f52, roughness: 0.9 })); back.position.set(0, 2, -1.6); set.add(back);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.5, roughness: 0.5 })); seal.position.set(-1.6, 2.4, -1.58); set.add(seal);
  bxP(set, 0.9, 1.12, 0.5, stdM(0x2a2f38), 0, 0.56, 0.25);
  for (const sx of [-0.12, 0.12]) { const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3), stdM(0x111111)); mic.position.set(sx, 1.25, 0.32); mic.rotation.x = -0.5; set.add(mic); }
  set.add(new THREE.HemisphereLight(0xdfe8ff, 0x202030, 1.3));
  const kl = new THREE.DirectionalLight(0xffffff, 2.2); kl.position.set(1.5, 3, 5); kl.target.position.set(0, 1.5, 0); set.add(kl, kl.target);
  const flash = new THREE.PointLight(0xffffff, 0, 10, 1.5); flash.position.set(1, 1.8, 3); set.add(flash);
  const cs = npc('case', V(0, Y, -0.25), 0, 'idle', { collide: false, helmet: false, civ: true, suitColor: 0x2a3550 });
  const nick = npc('nick', V(-1.3, Y, -0.6), 0.3, 'idle', { collide: false, civ: true, suitColor: 0x24324e });
  const stopF = track((dt) => { flash.intensity *= Math.exp(-dt * 18); if (Math.random() < 0.06) { flash.intensity = 30; flash.position.x = rand(-2, 2); } });
  camSet(V(0.4, Y + 1.55, 3.6), V(0, Y + 1.6, -0.2)); camTo(V(0.2, Y + 1.6, 2.6), V(0, Y + 1.62, -0.2), 18);
  HUD.news('BLACK BOX SURVIVOR SPEAKS', 'Cmdr. Case D. Baker · first public appearance', 'AGENCY: FREIGHTER LOST ON ROUTINE LUNAR RESUPPLY • CAUSE "UNDER REVIEW" • BAKER EXPECTED TO MAKE A BRIEF STATEMENT • ');
  HUD.caption('camera shutters · a room full of reporters');
  await fadeTo(0, 1);
  await say('NICK', 'Commander Baker will take one question.', 2.4, { radio: false });
  await say('REPORTER', 'Commander! What happened up there? What WERE those things on the recording?', 3.6);
  cs.lookTarget = G.camera.position;
  HUD.caption('he doesn\'t answer for a long time');
  await wait(2.6);
  await say('CASE', 'Don\'t ask questions you don\'t want to know the answer to.', 3.6);
  cs.lookTarget = null; cs.state = 'walk'; tween(3, (k) => { cs.root.position.x = k * 3.2; cs.root.rotation.y = Math.PI / 2; }, ease.linear);
  await say('REPORTER', 'Commander! COMMANDER!', 1.8);
  await say('ANCHOR', 'Baker left the room without taking further questions. He has not spoken publicly since.', 4.4, { radio: true });
  await fadeTo(1, 1);
  HUD.news(null); stopF(); removeNpc(cs); removeNpc(nick); set.removeFromParent();
}

// April 2016: a trawler pulls something out of the North Pacific
function recorderTex() {
  if (texCache.$rec) return texCache.$rec;
  return (texCache.$rec = canvasTex(256, 160, (x, w, h) => {
    x.fillStyle = '#e0641c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(40,30,20,0.35)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 16, 0, PI2); x.fill(); }
    x.fillStyle = '#111'; x.font = 'bold 22px Impact, Arial Narrow, sans-serif'; x.textAlign = 'center';
    x.fillText('FLIGHT RECORDER', w / 2, 44); x.fillText('DO NOT OPEN', w / 2, 82); x.font = 'bold 15px monospace'; x.fillText('"THE BLACK BOX"  ·  CFR-2011-08', w / 2, 122);
  }));
}
async function boatScene() {
  await card('NORTH PACIFIC · 400 MILES WEST OF OREGON', 'APRIL 2016', 'TRAWLER "MARGARET ANN" · DECK CAM', 3.4);
  const Y = -3600, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const bg0 = G.scene.background, fog0 = G.scene.fog;
  G.scene.background = new THREE.Color(0x6e7880); G.scene.fog = new THREE.Fog(0x6e7880, 12, 90);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 40, 40), new THREE.MeshStandardMaterial({ color: 0x2e3a42, roughness: 0.3, metalness: 0.3, flatShading: true })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2; set.add(sea);
  const boat = new THREE.Group(); set.add(boat);
  const hullM = stdM(0x8a2a22), deckM = stdM(0x6a6258), whiteM = stdM(0xd8d8d0);
  bxP(boat, 5, 1.6, 14, hullM, 0, -0.85, 0); bxP(boat, 4.6, 0.1, 13.6, deckM, 0, 0, 0);
  for (const sx of [-2.35, 2.35]) bxP(boat, 0.08, 0.9, 13.6, whiteM, sx, 0.45, 0);
  bxP(boat, 3.6, 2.4, 3, whiteM, 0, 1.2, 4.6); bxP(boat, 3.4, 0.5, 0.05, new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.1, metalness: 0.6 }), 0, 1.9, 3.08);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.4, 16), stdM(0x3a4a3a, { metalness: 0.5 })); drum.rotation.z = Math.PI / 2; drum.position.set(0, 0.7, 1.4); boat.add(drum);
  const gantry = bxP(boat, 0.18, 4.4, 0.18, stdM(0xd8a020), 2, 2.2, -3); bxP(boat, 0.18, 0.18, 2.2, stdM(0xd8a020), 2, 4.3, -3.9); gantry.castShadow = false;
  const netM = new THREE.MeshStandardMaterial({ map: repTex(canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#2a8a6a'; x.lineWidth = 4; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.stroke(); }), 6, 6), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4, 6, 8), netM); net.position.set(2.9, -1.6, -4.6); net.rotation.set(0, Math.PI / 2, 0.15); set.add(net);
  const rec = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.5), new THREE.MeshStandardMaterial({ map: recorderTex(), roughness: 0.7 })); rec.position.set(2.95, -2.4, -4.6); rec.rotation.set(0.3, Math.PI / 2 + 0.4, 0.2); set.add(rec);
  set.add(new THREE.HemisphereLight(0xb8c4cc, 0x30383c, 1.3));
  const sun = new THREE.DirectionalLight(0xdfe6ea, 0.9); sun.position.set(-6, 12, 8); set.add(sun);
  const oil = { suitColor: 0xd8701c, civ: true, skin: M.SKIN.light };
  const sk = extra({ ...oil, hair: 'short', hairColor: M.HAIR.grey, beard: true, beardStyle: 'full', beardColor: 0x8a8a8a, bulk: 1.2, name: 'Skipper' }, V(0.8, Y, -2.6), 1.6, 'idle');
  const dh = extra({ ...oil, hair: 'buzz', hairColor: M.HAIR.brown, height: 0.97, name: 'Deckhand' }, V(1.5, Y, -5.4), 1.2, 'fix');
  speakers.SKIPPER = sk; speakers.DECKHAND = dh;
  const rock = track(() => { const t = G.time; boat.rotation.z = Math.sin(t * 0.7) * 0.05; boat.rotation.x = Math.sin(t * 0.5) * 0.03; boat.position.y = Math.sin(t * 0.9) * 0.12; });
  A.loop('wind', true); HUD.caption('wind · gulls · the winch grinding');
  const rig = handheld(V(-1.2, Y + 1.7, -0.6), V(2.6, Y - 0.4, -4.6), 1.3);
  await fadeTo(0, 1.2);
  sk.lookTarget = V(2.9, Y, -4.6);
  await say('SKIPPER', 'Net\'s heavy. Something\'s fouled in it. Haul! HAUL!', 3);
  await qteMash('Haul the net', 4.5, 14, (k) => { net.position.y = -1.6 + k * 2.6; rec.position.y = -2.4 + k * 2.9; A.play('creak', 0.4); G.shake = 0.12; });
  tween(1.2, (k) => { net.position.y = Math.max(net.position.y, -1.6 + k * 2.6); rec.position.y = Math.max(rec.position.y, -2.4 + k * 2.9); });
  await wait(1.3);
  rig.l.copy(rec.position).add(set.position); rig.p.set(0.6, Y + 1.5, -3);
  dh.state = 'idle'; dh.lookTarget = V(2.95, Y + 0.5, -4.6);
  await say('DECKHAND', '...That\'s not a crab pot.', 2.2);
  HUD.caption('an orange box in the net, scorched, crusted with barnacles');
  await say('SKIPPER', 'Flight recorder. Says DO NOT OPEN.', 2.6);
  await say('DECKHAND', 'Says "the Black Box" on the side. Like, as a name. Wasn\'t that the Moon ship? The one that blew up in orbit?', 4.6);
  await say('SKIPPER', 'Then we don\'t open it. Get on the radio. Coast Guard.', 3);
  await fadeTo(1, 1.2);
  rig.stop(); rock(); A.loop('wind', false); removeNpc(sk); removeNpc(dh);
  set.removeFromParent(); G.scene.background = bg0; G.scene.fog = fog0;
  await card('', 'Two days later the agency took it off the boat.', 'The crew signed papers. The families were told the Black Box broke up in a training accident in low Earth orbit.', 5);
}

// Jan 13 2020: Forrest's twin goes to Washington
async function hearingScene() {
  await card('', 'JANUARY 13, 2020', 'WASHINGTON · A HOUSE SUBCOMMITTEE HEARING', 3);
  const Y = -4000, set = new THREE.Group(); set.position.set(0, Y, 0); G.world.add(set);
  const wood = stdM(0x5a3a22, { roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), stdM(0x6a4a30)); back.position.set(0, 3, -5); set.add(back);
  for (let i = -3; i <= 3; i++) bxP(set, 0.25, 5, 0.1, stdM(0x4a2e1a), i * 2, 2.5, -4.92);
  bxP(set, 9, 1.25, 0.6, wood, 0, 0.62, -3.2); bxP(set, 9, 0.08, 0.9, wood, 0, 1.28, -3.3);
  bxP(set, 1.4, 0.78, 0.7, wood, 0, 0.39, 1.6);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.11), new THREE.MeshBasicMaterial({ map: canvasTex(256, 56, (x, w, h) => { x.fillStyle = '#f2eee2'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.font = 'bold 26px Georgia, serif'; x.textAlign = 'center'; x.fillText('MR. STARLING', w / 2, 38); }) }));
  plate.position.set(0, 0.85, 1.24); plate.rotation.y = Math.PI; plate.rotation.x = 0.3; set.add(plate);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32), stdM(0x111111)); mic.position.set(0.1, 0.94, 1.4); mic.rotation.x = 0.5; set.add(mic);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), stdM(0x3a2a3a)); fl.rotation.x = -Math.PI / 2; set.add(fl);
  const wallM = stdM(0x6a4a30); wallP(set, wallM, -7, 6, 7, 6, 6); wallP(set, wallM, -7, -5, -7, 6, 6); wallP(set, wallM, 7, -5, 7, 6, 6);
  const bg0 = G.scene.background; G.scene.background = new THREE.Color(0x120c08);
  set.add(new THREE.HemisphereLight(0xf0e8d8, 0x302020, 1.2));
  const kl = new THREE.DirectionalLight(0xfff4e0, 1.6); kl.position.set(2, 5, 3); set.add(kl);
  const st = extra({ ...M.CREW.forest, name: 'Starling', glasses: false, suitColor: 0x2a2e38, beard: 0.2, beardStyle: 'stubble', beardColor: 0x8a6a3a }, V(0, Y, 2.2), Math.PI, 'sit');
  speakers.STARLING = st;
  const panel = [];
  for (const [i, sx] of [[0, -2.2], [1, 0], [2, 2.2]]) panel.push(extra({ civ: true, suitColor: [0x1a1f2a, 0x2a1f1a, 0x1f2a24][i], hair: ['bald', 'short', 'short'][i], hairColor: [M.HAIR.grey, M.HAIR.grey, M.HAIR.brown][i], skin: [M.SKIN.light, M.SKIN.fair, M.SKIN.brown][i], glasses: i === 0 }, V(sx, Y + 0.5, -3.9), 0, 'idle'));
  speakers.CHAIR = panel[1];
  for (const a of panel) a.lookTarget = V(0, Y + 1.2, 2.2);
  const gallery = [];
  for (let i = 0; i < 6; i++) gallery.push(extra({ civ: true, suitColor: [0x2a2e38, 0x4a3a2a, 0x1a2030][i % 3], hair: ['short', 'buzz', 'curly'][i % 3], hairColor: [M.HAIR.brown, M.HAIR.black, M.HAIR.grey][i % 3], skin: [M.SKIN.light, M.SKIN.brown, M.SKIN.tan][i % 3] }, V(-2.5 + i, Y, 4.2 + (i % 2) * 0.6), Math.PI, 'sit'));
  camSet(V(-0.9, Y + 1.25, -1.0), V(0, Y + 1.2, 2.2)); camTo(V(-0.6, Y + 1.22, -0.4), V(0, Y + 1.2, 2.2), 30);
  HUD.news('LIVE · HOUSE SUBCOMMITTEE', 'Testimony on the 2011 loss of the freighter "Black Box"', 'WITNESS: F. STARLING, TWIN BROTHER OF BLACK BOX PILOT FORREST WALDRON • AGENCY MAINTAINS 2011 LOSS WAS A TRAINING ACCIDENT • RECORDER RECOVERED BY FISHING CREW IN 2016 REMAINS SEALED • ');
  await fadeTo(0, 1);
  await say('CHAIR', 'Mr. Starling, the agency\'s position is that the Black Box was lost in a training accident in low Earth orbit.', 5);
  await say('STARLING', 'My brother didn\'t die in low Earth orbit. My brother died at Jupiter.', 3.6);
  await say('STARLING', 'He took our grandpa\'s vest-cam with him. Every Waldron who\'s ever gone up wore it. Every one of them came home as a tape.', 5.6);
  await say('STARLING', 'A fishing crew pulled his recorder out of the Pacific four years ago. I\'d like it opened.', 4.4);
  await say('CHAIR', 'That recorder is classified, Mr. Starling.', 2.8);
  await say('STARLING', 'Then just tell me if he said anything. At the end. Every one of our tapes ends with somebody trying to say something.', 5.4);
  HUD.caption('the panel confers, off-mic');
  await wait(2.2);
  await say('CHAIR', '...We\'ll take a short recess.', 2.4);
  await fadeTo(1, 1);
  HUD.news(null); removeNpc(st); panel.forEach(removeNpc); gallery.forEach(removeNpc); set.removeFromParent(); G.scene.background = bg0;
  await card('', 'The recorder stayed sealed for six more years.', 'It was released to the public in November 2026, along with every file on it.', 4.4);
}

// Nov 2026: fifteen years later, somebody films a man in a hood
const NYC_ROWS = ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######'];
function windowTex() {
  if (texCache.$win) return texCache.$win;
  return (texCache.$win = canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#1a1c22'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { const on = Math.random() < 0.32; x.fillStyle = on ? ['#ffd890', '#ffe8b8', '#c8d8ff'][(r + c) % 3] : '#0c0e12'; x.fillRect(6 + c * 20, 6 + r * 16, 12, 9); }
  }));
}
async function manhattanScene() {
  clearWorld(); speakers = {};
  G.scene.background = new THREE.Color(0x10131c); G.scene.fog = new THREE.Fog(0x14161e, 10, 70);
  const L = new Level({ rows: NYC_ROWS, style: 'void', S: 4, H: 30 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set);
  // a street, x 4..24, z 4..44: road down the middle, sidewalks either side, buildings beyond
  const road = new THREE.Mesh(new THREE.PlaneGeometry(10, 60), stdM(0x1e1f22, { roughness: 0.55, metalness: 0.15 })); road.rotation.x = -Math.PI / 2; road.position.set(14, 0, 24); set.add(road);
  for (const sx of [6.5, 21.5]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(5, 60), new THREE.MeshStandardMaterial({ map: repTex(TX.concreteTex(), 2, 20), roughness: 0.9 })); sw.rotation.x = -Math.PI / 2; sw.position.set(sx, 0.08, 24); set.add(sw); }
  for (let z = 2; z < 48; z += 4) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 1.8), new THREE.MeshBasicMaterial({ color: 0xb8a050 })); ln.rotation.x = -Math.PI / 2; ln.position.set(14, 0.02, z); set.add(ln); }
  const wm = new THREE.MeshStandardMaterial({ map: repTex(windowTex(), 1, 2), emissive: 0xffffff, emissiveMap: repTex(windowTex(), 1, 2), emissiveIntensity: 0.6, roughness: 0.8 });
  for (let z = 0; z < 48; z += 8) for (const sx of [1, 27]) { const hgt = rand(18, 40); bxP(set, 6, hgt, 7.6, wm, sx + (sx < 10 ? 0 : 0), hgt / 2, z + 4).castShadow = false; }
  const far = bxP(set, 40, 50, 2, wm, 14, 25, -6); far.castShadow = false;
  const lamps = [];
  for (const [x, z] of [[8.6, 36], [19.4, 24], [8.6, 10]]) {
    bxP(set, 0.12, 4.5, 0.12, stdM(0x2a2a2a, { metalness: 0.6 }), x, 2.25, z);
    const l = new THREE.PointLight(0xffc890, 14, 14, 1.6); l.position.set(x, 4.4, z); set.add(l); lamps.push(l);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); b.position.set(x, 4.45, z); set.add(b);
  }
  for (const [x, z, c] of [[11, 30, 0x5a1a1a], [17, 16, 0xd8c020], [11, 8, 0x2a2e3a]]) { const car = new THREE.Group(); car.position.set(x, 0, z); set.add(car); bxP(car, 1.8, 0.7, 4.2, stdM(c, { roughness: 0.35, metalness: 0.4 }), 0, 0.55, 0); bxP(car, 1.6, 0.6, 2.2, stdM(0x1a1e26, { roughness: 0.1, metalness: 0.7 }), 0, 1.15, -0.2); L.addCollider(x - 0.9, x + 0.9, z - 2.1, z + 2.1, 1.5); }
  set.add(new THREE.HemisphereLight(0x5060a0, 0x101010, 0.5));
  const steam = track(() => { if (Math.random() < 0.3) G.fx.smoke(V(14 + rand(-0.4, 0.4), 0.2, 20), 1, 1.2, new THREE.Color(0xa8acb4), 2, 0.6, 2.2, 0.3); });
  // the man in the hood
  const hm = extra({ ...M.CREW.case, civ: true, suitColor: 0x222428, helmet: false }, V(19, 0, 30), Math.PI, 'walk');
  const hoodM = stdM(0x26282c, { roughness: 1 });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12, Math.PI / 2 + 0.75, PI2 - 1.5, 0, 2.3), hoodM); hood.position.set(0, 0.1, -0.02); hm.head.add(hood);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.135, 16), new THREE.MeshBasicMaterial({ color: 0x040404 })); shade.position.set(0, 0.06, 0.155); hm.head.add(shade);
  G.player.reset(V(20.5, 0, 42), 0.08); recShip('PHONE // @nyc_nightwalks');
  G.clockDate = 'NOV 21 2026'; G.clockBase = 23 * 3600 + 48 * 60; HUD.setLoc('MANHATTAN · W 38TH ST');
  let tc = 0; const tcs = track((dt) => { tc += dt; const f = (n) => String(Math.floor(n)).padStart(2, '0'); const el = $id('logtc'); if (el) el.textContent = `${f(tc / 60)}:${f(tc % 60)}:${f((tc * 30) % 30)}`; });
  A.loop('wind', true); A.musicIntensity(0.15);
  HUD.fade(1); HUD.letterbox(false); HUD.skip(false);
  await card('MANHATTAN', 'NOVEMBER 2026', 'FIFTEEN YEARS LATER · a video posted the week the black box files came out', 3.4);
  await fadeTo(0, 1);
  play(); G.canSkip = false; G.skipping = false;
  HUD.caption('traffic far off · a siren somewhere');
  say('FILMER', '(whispering) Yo. Yo, look at this guy. That\'s him. That\'s the astronaut. I swear that\'s him.', 4, { auto: true });
  objective('Follow the man in the hood', hm.root.position, 'HIM');
  // he keeps about nine meters ahead of you. When you stop, he stops.
  const goal = V(20, 0, 7);
  let done = false, stopped = 0;
  const walk = track((dt) => {
    const p = hm.root.position, d = Math.hypot(G.player.pos.x - p.x, G.player.pos.z - p.z);
    if (d < 12 && p.z > goal.z) { hm.state = 'walk'; p.z -= dt * 1.5; p.x += (goal.x - p.x) * dt * 0.2; hm.root.rotation.y = Math.PI; stopped = 0; } else { hm.state = 'idle'; stopped += dt; }
    if (p.z <= goal.z + 0.05) done = true;
  });
  await waitFor(() => done || G.skipping);
  walk(); hm.state = 'idle';
  if (!G.skipping) await reach(goal, 9);
  objective('');
  await cut(async () => {
    G.player.controls = false;
    const ep = G.player.pos.clone().setY(1.6);
    camSet(ep, V(20, 1.6, 7)); camTo(ep.clone().lerp(V(20, 1.6, 7), 0.35), V(20, 1.62, 7), 4);
    hm.lookTarget = G.camera.position; hm.root.rotation.y = 0;
    HUD.caption('he stops under the streetlight and turns around');
    await say('FILMER', '(whispering) ...Oh he sees me. He sees me.', 2.6);
    await wait(1.6);
    hm.state = 'wave'; HUD.caption('he lifts one hand. not quite a wave.');
    await wait(2);
    A.play('whoosh', 1); lamps.forEach((l) => { l.intensity = 0; }); G.glitchT = 0.8; HUD.caption('a bus roars past between you');
    const bus = new THREE.Group(); bxP(bus, 2.6, 3, 11, stdM(0x2a50a0, { roughness: 0.4 }), 0, 1.6, 0); bus.position.set(16, 0, 40); bus.rotation.y = Math.PI / 2; set.add(bus);
    const zMid = (ep.z + 7) / 2;
    await tween(1.1, (k) => { bus.position.set(28 - k * 28, 0, zMid); }, ease.linear);
    bus.removeFromParent(); lamps.forEach((l) => { l.intensity = 14; });
    hm.root.visible = false;
    const k = keyProp(0.35); k.group.position.set(20, 0.05, 7); k.group.rotation.set(Math.PI / 2, 0, 0.4);
    A.play('jingle', 0.5, 0, 0, 6);
    HUD.caption('he\'s gone. something on the sidewalk where he was standing.');
    await camTo(V(20, 1.3, 8.6), V(20, 0.05, 7), 2.4);
    await say('FILMER', '(whispering) ...Kies. He left his kies.', 2.6);
    await wait(1);
    A.play('glitch', 0.6); G.glitchT = 0.5; await wait(0.25); HUD.fade(1); HUD.sub(null); await wait(1);
  });
  tcs(); steam(); logOSD(false); A.loop('wind', false); removeNpc(hm);
}

// the last file on the drive
async function elevenSeconds() {
  G.mode = 'cut'; HUD.show(false); HUD.letterbox(true); HUD.fade(1);
  await card('ONE MORE FILE', 'FILE 0447.WAV · 00:00:11', 'Found on the Black Box drive in 2026. Not in any index. Timestamped October 4, 2011, 03:12.', 5);
  const P = (k) => ({ key: k, pic: portrait(k) });
  HUD.blackbox({ left: [P('case')], right: [] });
  A.loop('dread', true);
  HUD.bbLine('case', '*static*'); A.play('radio', 0.6); await wait(2.4);
  HUD.bbLine('case', '"...Nick. It\'s Case."'); await wait(2.8);
  HUD.bbLine('case', '"I\'m still out here."'); A.play('jingle', 0.25, 0, 0.4, 6); await wait(3.4);
  HUD.bbLine('case', '*static*', true); A.play('glitch', 0.8); await wait(1.4);
  HUD.blackbox(null); A.loop('dread', false);
  await card('', 'On October 4, 2011, Case D. Baker was in a quarantine chamber in Houston.', 'The file came in on the Black Box\'s own frequency. From Jupiter.', 5.2);
  await card('', 'By 2026 there were dozens of versions of this story online.', 'This is the one the black box agrees with.', 5);
}

// ---- shared with mission2.js (Mission 2: the Cradle) ----
function resetSpeakers() { speakers = {}; watchers.length = 0; }
function setSpeaker(name, a) { if (a) speakers[name] = a; else delete speakers[name]; }
export {
  V, say, cut, play, camSet, camTo, fadeTo, card, objective, near, reach, npc, track, keyProp, impale, horror, portrait, PORTKEY, CREWNAME,
  lastWords, haunt, blackout, jumpscare, ally, life, pick, actPressed, actHeld, qteMash, qteHold, use, spawn, wave, cleared, giveLoadout,
  removeNpc, layDown, chapterIntro, parts, wallP, bxP, stdM, repTex, deathMoment, keepCool, stealth, watcher, unwatch, patrol, scanner, searchlight,
  extra, canvasTex, recShip, visor, clearNPCs, selfie, holdProp, phoneProp, resetSpeakers, setSpeaker, walls, sneakHint, logOSD,
};
