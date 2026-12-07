// The story: prologue, six chapters, epilogue.
import { THREE, G, wait, waitFor, tween, rand, clamp, ease } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { shipWorld, europaWorld, padWorld, spaceWorld, setPower, clearWorld } from './worlds.js';
import { HoloTarget, MasterKey } from './enemies.js';
import { spawnPickup } from './player.js';
import { P as PROP } from './clutter.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RADIO = new Set(['JOE', 'NICK', 'O9 COMPUTER', 'ANCHOR', 'LAUNCH CONTROL', 'POD COMPUTER']);
let speakers = {};
let curLook = new THREE.Vector3();

// ---------------- helpers ----------------
async function say(who, text, dur, opts = {}) {
  HUD.sub(who, text);
  if (RADIO.has(who) || opts.radio) A.play('radio', 0.5);
  const d = dur ?? clamp(1.5 + text.length * 0.05, 2.2, 7.5);
  const npc = speakers[who]; if (npc && !opts.radio) npc.talk = d * 0.85;
  await wait(d);
  HUD.sub(null);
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
    G.forceLook = { target, speed }; G.fear = fear; A.musicIntensity(0);
  } else { G.forceLook = null; G.fear = 0; G.glitchBase = 0; G.player.controls = true; }
}
// a key tears free and flies straight into the lens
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

async function use(pos, label, opts = {}) {
  let done = false;
  const it = { pos, label, r: opts.r || 2.6, hold: opts.hold, enabled: true, use: () => { done = true; }, onHoldTick: opts.tick };
  G.interactables.push(it);
  await waitFor(() => done);
  const i = G.interactables.indexOf(it); if (i >= 0) G.interactables.splice(i, 1);
}
function spawn(type, pos, from) {
  if (from === 'vent') { G.fx.burst(pos.clone(), new THREE.Color(0xffe0a0), 12, 4, 0.06, 0.5, 9); A.at('ping', pos, 1); }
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
function chapterIntro(n, title, sub) { return card(n === 0 ? 'PROLOGUE' : `CHAPTER ${n}`, title, sub, 3.4); }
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
  ref.crew.forEach((a) => { speakers[a.key.toUpperCase()] = a; a.lookTarget = V(0, 1.6, 8); });
  G.clockDate = 'MAR 14 2011'; G.clockBase = 20 * 3600 + 41 * 60;
  A.loop('wind', true); A.musicIntensity(0.1);
  await cut(async () => {
    G.vhsBoost = 0.5;
    camSet(V(0, 4, 30), V(0, 18, -40));
    HUD.fade(1);
    await fadeTo(0, 2);
    await card('LAUNCH COMPLEX 39B · FLORIDA', 'MARCH 14, 2011', 'T-MINUS 00:42:00', 3);
    HUD.news('NASA JUPITER MISSION', 'Historic journey to Jupiter begins tonight', 'NASA CONFIRMS CREW OF ODYSSEY 9 • MISSION EXPECTED TO REACH JUPITER BY LATE AUGUST • OFFICIAL OBJECTIVE: ATMOSPHERIC OBSERVATION • CREW OF SIX PHOTOGRAPHED AT THE PAD TONIGHT • ');
    camTo(V(0, 1.55, 6.2), V(0, 1.3, 0), 7, ease.out);
    await say('ANCHOR', 'Good evening. Tonight, six people are about to make history: the first crewed mission to Jupiter.', 4.5);
    await say('ANCHOR', 'Mission commander Case Owen Baker and his crew posed for one last photo before boarding the Odyssey 9.', 4.5);
    await say('DARREN', 'Chat, we going to JUPITER! Ain\'t no way! SIUUU!', 3.2);
    await say('CASE', 'Somebody tell me they packed snacks. Five months is a long time.', 3.4);
    await say('FOREST', 'I\'ve flown a thousand hours in the simulator. This is just a really big sim. Right?', 3.8);
    await say('MATTEO', '...As long as it\'s far away from here.', 3);
    await say('JOE', 'I\'ll be your voice from Houston. Don\'t make me look bad, Case.', 3.2);
    await say('NICK', 'Flight is go. Let\'s make history, boys.', 3);
    HUD.news(null);
    await fadeTo(1, 0.8);
    ref.crew.forEach((a) => { a.root.visible = false; });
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
    await say('ANCHOR', '...and liftoff of Odyssey 9. Six explorers are on their way to Jupiter.', 4);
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
  const darren = npc('darren', V(34, 0, 71.6), Math.PI, 'fix');
  const wrench = PROP.wrench(); darren.hold('R', wrench);
  const matteo = npc('matteo', V(80, 0, 85), Math.PI / 4, 'eat');
  const cup = PROP.pudding(); matteo.hold('L', cup);
  const forest = npc('forest', V(43.5, 0, 7.2), Math.PI, 'pilot', { collide: false });
  // ambient clanks while Darren works
  let clank = 0; G.updaters.push((dt) => { if (darren.state === 'fix' && (clank -= dt) < 0) { clank = rand(1.2, 2.6); A.at('hit', V(34, 1, 71), 0.25); } });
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
  await say('JOE', 'Odyssey, Houston. Morning, Case! Comms delay is forty-one minutes, so... just laugh at my jokes in advance.');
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
  // Darren
  L.setDoor('e', { locked: false });
  HUD.setLoc('DECK 2 · ENGINEERING');
  objective('Check on Darren in Engineering', V(34, 0, 71.6), 'DARREN');
  await use(V(34, 0, 72.2), 'Talk to Darren', { r: 3 });
  darren.state = 'talk'; darren.lookTarget = G.camera.position;
  darren.root.rotation.y = 0;
  await say('DARREN', 'Yo hold on, hold on, I\'m recording. Say hi to chat, Case.', 3);
  const cam = PROP.camcorder(); darren.hold('R', cam); darren.state = 'film';
  await say('CASE', '...Hi, chat.', 1.8);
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
  // Matteo
  L.setDoor('b', { locked: false }); L.setDoor('d', { locked: false });
  objective('Check on Matteo in the Cargo Bay', V(80, 0, 85), 'MATTEO');
  await waitFor(() => G.player.pos.x > 68 && G.player.pos.z > 68);
  HUD.setLoc('DECK 2 · CARGO BAY');
  await use(V(80, 0, 85), 'Talk to Matteo', { r: 3 });
  matteo.state = 'talk'; matteo.lookTarget = G.camera.position; cup.visible = false;
  await say('MATTEO', 'Don\'t get too close to the case, Commander.');
  await say('CASE', 'Matteo... is that a key? You brought a key to Jupiter?');
  await say('MATTEO', 'I didn\'t bring it. It followed me. They always follow me.');
  await say('MATTEO', 'For years I ran. Every city. Every country. Keys under the door. Keys in my pockets. Keys in my dreams.');
  await say('MATTEO', 'Then NASA said they\'d take me further than anyone has ever gone. I thought... finally. Finally they can\'t follow.');
  ref.containment.key.glow = 0.7; A.play('jingle', 0.4, 0.3, 0, 5);
  await say('MATTEO', 'But it\'s humming now. Like it\'s happy. Like it\'s close to home.');
  matteo.state = 'idle';
  // cockpit
  L.setDoor('c', { locked: false });
  HUD.setLoc('DECK 1 · COCKPIT');
  objective('Report to the cockpit', V(46, 0, 11), 'COCKPIT');
  await reach(V(46, 0, 11), 4.5);
  objective('');
  forest.lookTarget = G.camera.position;
  await cut(async () => {
    camSet(V(50.5, 1.7, 11.5), V(43.5, 1.3, 7.2));
    camTo(V(48.5, 1.65, 10.5), V(44, 1.35, 6.5), 6);
    await say('FOREST', 'Hey, Commander. Uh, quick question. Why did Flight just upload a course correction... to Europa?');
    await say('NICK', 'Odyssey, this is Flight. Commander Baker, authenticate Order Nine.');
    await say('CASE', '...Order Nine authenticated. Nick, what is this?');
    await say('NICK', 'Your true objective is Europa. Two years ago we picked up a signal under the ice. It\'s been getting louder.');
    await say('CASE', 'What kind of signal?');
    await say('NICK', '...It sounds like keys, Case.', 3);
    await say('NICK', 'But we didn\'t upload that correction tonight. Not from Flight. That command came from... the CAPCOM console.', 4.6);
    await say('JOE', '...Must be a glitch on our end, Flight. I\'ll look into it.', 3.2);
    ref.flicker = 2.2; A.play('glitch', 0.7); A.play('jingle', 1, -0.4, 0.2, 14); A.play('jingle', 1, 0.4, 0.6, 14);
    await wait(1); A.play('boom', 0.5, 0, 0, 0.4); G.shake = 0.5;
    await say('O9 COMPUTER', 'Warning. Unidentified motion detected in the ventilation system.', 3.4);
    await say('FOREST', 'That... that is NOT a loose bolt.', 2.4);
    await fadeTo(1, 1.2);
  });
  targets.forEach((t) => t.remove());
}

// =====================================================================
// CHAPTER 2 – BREACH
// =====================================================================
async function ch2() {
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
    await say('FOREST', 'IS THAT A KEY?! DOES IT HAVE A FACE?!', 2.4);
    await say('CASE', 'It has LIPS, Forest.', 1.8);
  });
  play(); haunt();
  objective('Defend the cockpit');
  await wave([['key', ventP(ref, 'cockpit', 1), 'vent'], ['key', ventP(ref, 'cockpit', 2), 'vent']], 0.8);
  await wait(2);
  await wave([['key', ventP(ref, 'cockpit', 0), 'vent'], ['key', ventP(ref, 'cockpit', 1), 'vent']], 0.8);
  await cleared();
  forest.state = 'pilot';
  await say('DARREN', 'Case! CASE! They\'re coming out the vents in Engineering! There\'s like FIFTY of them!', 4, { radio: true });
  await say('DARREN', 'BRO THEY HAVE LIPS! WHY DO THEY HAVE LIPS?!', 3, { radio: true });
  await say('DARREN', 'I\'m going in the duct, I\'m gonna seal it from the inside, I\'m gonna—', 3, { radio: true });
  A.play('jingle', 0.8, 0, 0, 20); A.play('glitch', 0.6);
  await say('DARREN', 'No no no no NO—', 1.8, { radio: true });
  A.play('radio', 0.8);
  await wait(1.4);
  await say('FOREST', 'Darren? ...Darren, come in!');
  await say('CASE', 'Forest, lock the cockpit behind me. Don\'t open it for anyone but me.');
  await say('FOREST', 'Copy. Case... be careful.');
  objective('Get to Engineering', V(46, 0, 64), 'ENGINEERING');
  await waitFor(() => G.player.pos.z > 22);
  L.setDoor('c', { locked: true });
  say('FOREST', 'Cockpit sealed.', 2, { radio: true });
  await waitFor(() => G.player.pos.z > 27);
  HUD.setLoc('DECK 1 · MAIN CORRIDOR');
  await wave([['key', ventP(ref, 'corridor', 1), 'vent'], ['key', ventP(ref, 'corridor', 2), 'vent'], ['key', ventP(ref, 'corridor', 3), 'vent']], 0.6);
  await cleared();
  await waitFor(() => G.player.pos.z > 44);
  HUD.setLoc('DECK 1 · COMMONS');
  objective('Clear the commons');
  await wave([0, 1, 2, 3, 4].map((i) => ['key', ventP(ref, 'commons', i), 'vent']), 0.5);
  await wait(4);
  await wave([['key', ventP(ref, 'commons', 0), 'vent'], ['key', ventP(ref, 'commons', 3), 'vent'], ['key', ventP(ref, 'commons', 4), 'vent']], 0.6);
  await cleared();
  L.setDoor('e', { locked: false });
  spawnPickup('ammo', V(50, 0, 62)); spawnPickup('health', V(42, 0, 62));
  objective('Get to Engineering', V(46, 0, 70), 'ENGINEERING');
  // Darren is still alive in there, and the keys are pulling him into the ceiling
  const darren = npc('darren', V(50, 0, 72.2), Math.atan2(46 - 50, 66 - 72.2), 'dragged', { collide: false });
  const ev = ref.vents.engineering[3].mesh; ev.rotation.x = 1.3; ev.position.y = 3.1;
  const grab = [0, 1, 2, 3, 4].map(() => keyProp(0.3));
  const hp = new THREE.Vector3();
  const stopGrab = track((dt) => grab.forEach((k, i) => {
    (i % 2 ? darren.hands.L : darren.hands.R).getWorldPosition(hp);
    k.group.position.set(hp.x + Math.sin(G.time * 11 + i) * 0.07, hp.y + 0.12 + i * 0.09, hp.z + Math.cos(G.time * 9 + i) * 0.07);
    k.group.lookAt(hp.x, hp.y - 1, hp.z); k.update(dt, 0.9); k.glow = 0.9;
  }));
  await waitFor(() => G.player.pos.z > 65.5);
  objective(''); HUD.setLoc('DECK 2 · ENGINEERING');
  horror(true, headOf(darren), { fear: 0.9, speed: 2.4 });
  G.glitchBase = 0.1; A.play('jingle', 1, 0.3, 0, 22); A.play('keys', 1, 0.3, 0.6, 1.1); A.play('keys', 0.8, 0.4, 1.6, 0.9);
  await say('DARREN', 'CASE! CASE, HELP ME! THEY GOT MY ARMS!', 2.6);
  tween(3.4, (k) => { darren.root.position.y = k * k * 1.7 + Math.sin(k * 40) * 0.05 * k; }, ease.linear);
  await say('CASE', 'DARREN! HOLD ON! I GOT YOU!', 1.9);
  await say('DARREN', 'DON\'T LET \'EM— CHAT! DON\'T LET THEM—', 2);
  A.play('roar', 0.4); A.play('jingle', 1, 0, 0, 26);
  await tween(0.8, (k) => { darren.root.position.y = 1.7 + k * 2.8; }, ease.in);
  darren.root.visible = false; stopGrab(); grab.forEach((k) => k.group.removeFromParent());
  A.play('boom', 0.5, 0, 0, 0.3); G.shake = 0.5; G.glitchT = 0.6; G.lens.splat(0.4, 0.5);
  G.forceLook = { target: V(50, 3.4, 70), speed: 2 };
  await wait(1.8);
  const helmet = M.makeHelmetProp(); helmet.position.set(50, 3.3, 70.4); G.world.add(helmet);
  await tween(0.55, (k) => { helmet.position.y = 3.3 - k * k * 3.3; helmet.rotation.x = k * 2.2; }, ease.linear);
  A.play('hit', 0.9); G.forceLook = { target: V(50.2, 0.2, 71), speed: 3 };
  await tween(0.45, (k) => { helmet.position.y = Math.sin(k * Math.PI) * 0.22; helmet.position.z = 70.4 + k * 0.8; helmet.rotation.set(0.3 * k, 0.7, 0.4 + 2.2 * (1 - k)); });
  await wait(1.2);
  await say('CASE', '...Darren.', 2.4);
  await wait(0.8);
  await lunge(V(50, 3.2, 70));
  horror(false);
  await cut(async () => {
    camSet(V(47.5, 1.2, 74), V(50.2, 0.3, 71.2));
    camTo(V(47.5, 1.2, 74), V(50, 3.5, 70), 3);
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
  await cut(async () => {
    camSet(V(46, 1.7, 71), V(46, 1.5, 80));
    await fadeTo(0, 1.5);
    await chapterIntro(3, 'BLACKOUT', '04:19 · MAIN POWER OFFLINE');
  }, { letterbox: false });
  play(); haunt({ flicker: true, every: [18, 32] });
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
  setPower(ref, true); ref.alarm = 0; A.loop('hum', true); G.player.setFlashlight(false);
  A.play('pickup', 0.8);
  await say('O9 COMPUTER', 'Main power restored.');
  await wait(0.6);
  ref.alarm = 1; A.loop('alarm', true);
  await say('JOE', 'Odyssey, Houston. We\'re reading a major course change. You\'re descending toward Europa.');
  await say('JOE', 'Case... who is flying the ship?');
  A.play('glitch', 0.5);
  await say('FOREST', 'Don\'t worry, Commander. I\'ve got the wheel. They showed me where to go.', 4, { radio: true });
  await say('CASE', 'Forest?', 1.8);
  await fadeTo(1, 1.2);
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
  await cut(async () => {
    camSet(V(46, 1.7, 72), V(46, 1.6, 60));
    await fadeTo(0, 1.2);
    await chapterIntro(4, 'WRONG WAY', '06:12 · DESCENDING TOWARD EUROPA');
  }, { letterbox: false });
  play(); haunt({ flicker: true });
  objective('Get to the cockpit', V(46, 0, 22), 'COCKPIT');
  spawnPickup('ammo', V(40, 0, 62)); spawnPickup('ammo', V(52, 0, 48));
  await waitFor(() => G.player.pos.z < 65);
  HUD.setLoc('DECK 1 · COMMONS');
  wave([['deadbolt', ventP(ref, 'commons', 2), 'vent'], ['key', ventP(ref, 'commons', 0), 'vent'], ['key', ventP(ref, 'commons', 1), 'vent'], ['key', ventP(ref, 'commons', 3), 'vent'], ['key', ventP(ref, 'commons', 4), 'vent']], 0.7);
  await say('FOREST', 'The lock is open, Case. It\'s been waiting so long.', 3.5, { radio: true });
  await wait(4);
  await say('FOREST', 'They don\'t want to hurt anybody. They just want to go home.', 3.5, { radio: true });
  await cleared();
  await say('FOREST', 'And we brought them a key.', 3, { radio: true });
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
  G.enemies.forEach((e) => { if (e.cfg && !e.dead) e.die(new THREE.Vector3(0, 1, 0)); });
  L.setDoor('c', { locked: false, force: true });
  // orbiting keys around Forest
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
    await say('CASE', 'Forest...?', 2);
    await walk;
  }
  await wait(0.6);
  A.play('jingle', 0.6, 0, 0, 10);
  await tween(2.6, (k) => { forest.root.rotation.y = Math.PI + k * (Math.atan2(G.player.pos.x - 43.5, G.player.pos.z - 7.2) - Math.PI); });
  forest.setGlowEyes(true); A.play('glitch', 0.8); G.glitchT = 0.6; G.fear = 1;
  forest.lookTarget = G.camera.position;
  await say('FOREST', 'They showed me where they live, Case. It\'s so warm down there.', 3.6);
  await wait(0.6);
  horror(false);
  forest.root.rotation.y = Math.PI;
  forest.lookTarget = G.camera.position;
  await cut(async () => {
    camSet(V(46, 1.7, 17), V(44, 1.5, 7));
    camTo(V(47.5, 1.7, 11.5), V(43.8, 1.45, 7.0), 3);
    await wait(2.4);
    A.play('jingle', 0.8, 0, 0, 12);
    await say('FOREST', 'Hey, Commander. You might want to hold on to something.', 3.6);
    await say('CASE', 'Forest. Pull up. PULL UP!', 2.4);
    camTo(V(46, 1.8, 13), V(46, 0, -200), 2.5);
    const e0 = ref.europa.scale.x;
    tween(7, (k) => { ref.europa.scale.setScalar(e0 + k * 5); ref.europa.position.z = -260 + k * 140; }, ease.in);
    G.updaters.push(() => { G.shake = Math.min(1.2, G.shake + 0.03); });
    await say('JOE', 'Odyssey, Houston. Odyssey, we are losing your sig—', 2.6);
    A.play('glitch', 1);
    await say('O9 COMPUTER', 'Pull up. Pull up. Terrain. Terrain.', 2.6);
    await wait(1.5);
    A.play('boom', 1.4, 0, 0, 2);
    await fadeTo(1, 0.15, '#fff');
    A.stopAllLoops();
    await wait(0.4);
    await fadeTo(1, 0.8, '#000');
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
    await chapterIntro(5, 'EUROPA', '06:41 · SURFACE TEMPERATURE −160 °C');
    await say('CASE', '...Ugh. Okay. Okay. Still breathing. Suit\'s holding.', 3.4);
    camTo(V(49, 1.7, 165.5), V(45, 1.0, 161), 3);
    matteo.lookTarget = G.camera.position;
    await say('MATTEO', 'Case! You\'re alive. I couldn\'t get to the cockpit. Forest is gone. Nobody else made it.');
    await say('CASE', 'The escape pod. Did it eject?');
    await say('MATTEO', 'Before impact. It came down north of here. Past the canyon. Right next to... that.');
    camTo(V(50, 2, 160), V(50, 10, 6), 3);
    await wait(1.5);
    await say('MATTEO', 'It\'s dead without power. We need the power cells from the wreck.', 3.4);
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
      say('CASE', ['Got one. Two to go.', 'Two down.', 'That\'s all three. Matteo, I got them!'][cells - 1], 2.4);
    });
    pk.baseY = 0.7;
  });
  spawnPickup('ammo', V(40, 0, 150)); spawnPickup('health', V(66, 0, 160)); spawnPickup('ammo', V(30, 0, 128));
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
  // Matteo runs, chased by keys (the meme)
  const chasers = [];
  for (let i = 0; i < 9; i++) { const k = M.makeKey('key'); k.group.scale.setScalar(0.42); k.group.position.set(matteo.root.position.x + rand(-12, 12), -2, matteo.root.position.z + rand(-12, 12)); G.world.add(k.group); chasers.push({ k, off: V(rand(-2.5, 2.5), rand(1.2, 2.6), rand(1, 4)), sp: rand(0.8, 1.2) }); }
  let chaseOn = false, swarm = false;
  const runDir = V(mk.runAway.x - mk.matteo.x, 0, mk.runAway.z - mk.matteo.z).normalize();
  G.updaters.push((dt) => {
    chasers.forEach((c, i) => {
      const g = c.k.group;
      const tgt = swarm ? matteo.root.position.clone().add(V(Math.cos(G.gameTime * 6 + i * 0.7) * 0.6, 1 + (i % 4) * 0.35, Math.sin(G.gameTime * 6 + i * 0.7) * 0.6)) : chaseOn ? matteo.root.position.clone().add(V(-runDir.x * c.off.z + c.off.x, c.off.y, -runDir.z * c.off.z)) : V(matteo.root.position.x + Math.cos(G.gameTime + i) * 4, 2 + Math.sin(G.gameTime * 2 + i) * 0.4, matteo.root.position.z + Math.sin(G.gameTime + i) * 4);
      g.position.lerp(tgt, Math.min(1, dt * (swarm ? 7 : chaseOn ? 4 * c.sp : 1.5)));
      g.lookAt(matteo.root.position.x, g.position.y, matteo.root.position.z);
      c.k.update(dt, 0.7);
    });
    if (chaseOn && !swarm) { matteo.root.position.addScaledVector(runDir, dt * 5.6); if (Math.random() < 0.2) A.at('jingle', matteo.root.position, 0.8, 4); }
  });
  matteo.state = 'idle';
  if (matteo.col) matteo.col.on = false;
  await cut(async () => {
    const mp = matteo.root.position;
    camSet(V(mp.x + 5, 1.8, mp.z - 5), V(mp.x, 1.5, mp.z));
    matteo.lookTarget = G.camera.position;
    A.play('jingle', 1, 0, 0, 18);
    await wait(2);
    await say('MATTEO', 'They\'re not here for you, Case. They never were.', 3.4);
    await say('MATTEO', 'It was always me. Go. Get to the pod. GO!', 3);
    matteo.root.rotation.y = Math.atan2(runDir.x, runDir.z); matteo.state = 'run'; matteo.lookTarget = null; chaseOn = true;
    await wait(0.6);
  });
  // you watch, and you can't look away
  { const mp = matteo.root.position; G.player.reset(V(mp.x - runDir.x * 6, 0, mp.z - runDir.z * 6), Math.atan2(-runDir.x, -runDir.z)); }
  horror(true, () => hv2.copy(matteo.root.position).add(V(0, 1.2, 0)), { fear: 0.8, speed: 3 });
  // you run after him; you can't keep up
  const chaseP = track((dt) => { if (!swarm) G.player.pos.addScaledVector(runDir, dt * 5); });
  say('CASE', 'MATTEO!', 1.6);
  await wait(1.2);
  // they catch him
  swarm = true; chaseP(); matteo.state = 'dragged'; A.play('jingle', 1, 0, 0, 30); A.play('keys', 1.2, 0, 0.3, 1); A.play('keys', 1, 0, 1.2, 1.25); A.play('roar', 0.3); G.glitchBase = 0.12; G.fear = 1;
  await say('MATTEO', 'CASE! TELL THEM I WAS RIGHT! TELL THEM I—', 2.6);
  const m0 = matteo.root.position.y;
  await tween(2.2, (k) => { matteo.root.position.y = m0 - k * k * 2.4; matteo.root.rotation.z = Math.sin(k * 30) * 0.15; }, ease.linear);
  matteo.root.visible = false; A.play('boom', 0.5, 0, 0, 0.4); G.shake = 0.6;
  G.forceLook = { target: matteo.root.position.clone().setY(0.3), speed: 2 };
  await wait(1.6);
  await lunge(matteo.root.position.clone().setY(1.2));
  horror(false);
  chasers.forEach((c) => c.k.group.removeFromParent()); chasers.length = 0;
  await fadeTo(0, 1.4);
  await say('CASE', '...They really were chasing him. This whole time.', 3);
  matteo.root.visible = false; chasers.forEach((c) => { c.k.group.visible = false; }); chaseOn = false;
  play();
  HUD.setLoc('EUROPA · THE CANYON');
  objective('Reach the escape pod', mk.canyonIn, 'POD');
  await waitFor(() => G.player.pos.z < 114);
  wave([0, 1, 2, 3, 4].map(() => ['key', iceSpot(V(52, 0, 102), 4, 9), 'ice']), 0.6);
  objective('Reach the escape pod', V(48, 0, 70), 'POD');
  await waitFor(() => G.player.pos.z < 84);
  spawnPickup('ammo', V(44, 0, 76)); spawnPickup('health', V(48, 0, 66));
  wave([['deadbolt', iceSpot(V(46, 0, 66), 3, 7), 'ice'], ['key', iceSpot(V(46, 0, 66), 3, 7), 'ice'], ['key', iceSpot(V(46, 0, 66), 3, 7), 'ice'], ['key', iceSpot(V(46, 0, 66), 3, 7), 'ice']], 0.8);
  objective('Reach the escape pod', mk.arenaIn, 'POD');
  await waitFor(() => G.player.pos.z < 56);
  await cleared();
  await fadeTo(1, 1);
  G.vhsBoost = 0;
}

// =====================================================================
// CHAPTER 6 – THE LOCK (+ epilogue)
// =====================================================================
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
  await cut(async () => {
    camSet(V(50, 2.5, 56), V(50, 8, 10));
    await fadeTo(0, 1.5);
    await chapterIntro(6, 'THE LOCK', '07:30 · THE SIGNAL SOURCE');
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
    await say('JOE', 'Case. It\'s Joe. I locked Flight out of the loop. It\'s just you and me now, buddy.', 4.2);
    await say('CASE', 'Joe...?', 1.6);
    await say('JOE', 'They found me in 2009. Same as Matteo. Keys in my mailbox. In my car. In my daughter\'s lunchbox.', 4.8);
    await say('JOE', 'They said if I brought them a door, they\'d leave my family alone. Matteo was the key. You guys were the delivery.', 5);
    await say('CASE', 'YOU sent us here? You uploaded the course?!', 2.8);
    await say('JOE', 'I opened the lock from Houston. I\'m sorry, Case. I really am. ...They want you too.', 4.2);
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
    await say('JOE', '...Wait. Who\'s in my house? Who— why is my door open—', 3.2);
    A.play('jingle', 1, 0, 0, 24); A.play('radio', 1);
    await wait(1.4);
    await say('CASE', 'Joe? ...Joe.', 2.2);
  });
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
  await epilogue();
}

async function epilogue() {
  clearWorld(); speakers = {};
  const sw = spaceWorld();
  G.updaters.length = 0;
  G.mode = 'cut'; G.canSkip = true; HUD.letterbox(true); HUD.show(false); HUD.skip(true);
  camSet(V(0, 0.6, 2), V(0, 0, -60)); sw.key.group.visible = false;
  G.updaters.push((dt) => { sw.jupiter.rotation.y += dt * 0.01; });
  await card('ESCAPE POD 1', 'AUG 29, 2011 · 07:58', 'RETURN TRAJECTORY LOCKED', 3);
  await say('NICK', '...Odyssey, this is Flight. If anyone can hear this... please respond.', 4);
  await say('CASE', 'Houston... this is Baker. One aboard. Coming home.', 3.6);
  await say('NICK', '...Case. Thank God. Copy that, Commander. Welcome home.', 3.6);
  await say('CASE', 'Nick. Where\'s Joe?', 2.2);
  await say('NICK', 'Gone. We found his house wide open. Nobody inside. Just keys, Case. Hundreds of them. Covering every inch of the floor.', 5.4);
  await card('FLIGHT RECORDER', 'END OF FILE', 'Recovered from Escape Pod 1. Classified by order of the Flight Director.', 4.2);
  G.vhsBoost = 0.6;
  HUD.news('NASA DENIES JUPITER MISSION', '"There was no crewed flight to Jupiter in 2011."', 'NO RECORD OF ODYSSEY 9 IN ANY DATABASE • LEAKED BLACK BOX AUDIO SPREADS ONLINE • FORMER CAPCOM JOSEPH BARTOLOZZI MISSING, SOUGHT FOR QUESTIONING • BAKER RELEASES CREW\'S PERSONAL CAMERA LOGS • NASA CALLS REPORTS AN ELABORATE HOAX • GOLDEN KEY FOUND IN SPLASHDOWN DEBRIS, AGENCY DECLINES TO COMMENT • ');
  await say('ANCHOR', 'NASA today denied that any crewed mission to Jupiter took place in 2011, calling viral black-box recordings an elaborate hoax.', 6);
  await say('ANCHOR', 'The agency has declined to comment on a golden key reportedly recovered from the Atlantic.', 4.5);
  HUD.news(null); G.vhsBoost = 0;
  const roll = [
    ['CMDR. CASE OWEN BAKER', 'SOLE SURVIVOR'], ['FLT. ENG. DARREN WATKINS JR.', 'MISSING'], ['PILOT FOREST TUCKER WALDRON', 'MISSING'],
    ['PAYLOAD SPEC. MATTEO O. ALGO', 'LAST SEEN RUNNING'], ['CAPCOM JOSEPH J. BARTOLOZZI', 'TRAITOR · WHEREABOUTS UNKNOWN'], ['FLIGHT DIR. NICHOLAS STEWART', 'STATUS: CLASSIFIED'],
  ];
  for (const [n, s] of roll) await card('THE CREW OF ODYSSEY 9', n, s, 2.4);
  sw.key.group.visible = true; A.play('jingle', 0.8, 0, 0, 10);
  G.updaters.push((dt) => { sw.key.update(dt, 0.2); sw.key.group.rotation.y = -0.4 + Math.sin(G.time * 0.4) * 0.2; });
  camSet(V(1, 0, -4), sw.key.group.position.clone());
  await wait(2.5);
  sw.key.glow = 1; A.play('jingle', 1, 0, 0, 14);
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
    d.talk = 2.5; await say('DARREN', 'CHAT! WE IN SPACE! SIUUUU!', 2.6);
    await say('FOREST', 'Hi Mom!', 1.6);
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
    await say('DARREN', 'WHAT\'S GOOD CHAT! Day forty-three in SPACE! Today we testing if the ball hit different up here.', 5);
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
    await say('MATTEO', '...Nice kick.', 1.8);
    rig.stop(); ball.removeFromParent();
  } },
  { id: 3, day: 'DAY 097 · 08:30', cam: 'F. WALDRON · FLIGHT DECK CAM', title: 'LOG 03 — flight update', async run(ref) {
    const f = npc('forest', V(43.5, 0, 7.2), Math.PI, 'type', { collide: false });
    const lap = PROP.laptop('blocks'); lap.position.set(43.5, 0.82, 6.65); lap.rotation.y = Math.PI; G.world.add(lap);
    const rig = handheld(V(46.4, 1.55, 10.6), V(43.6, 1.25, 6.8), 0.15);
    await fadeTo(0, 0.6);
    f.lookTarget = null;
    await say('FOREST', 'Flight update, day ninety-seven. Course nominal. Jupiter\'s about the size of a grape out the window now.', 5.2);
    f.state = 'sit'; { const r0 = f.root.rotation.y, r1 = Math.atan2(46.4 - 43.5, 10.6 - 7.2); await tween(1.4, (k) => { f.root.rotation.y = r0 + (r1 - r0) * k; }); }
    f.lookTarget = G.camera.position;
    await say('FOREST', 'I rebuilt the whole ship in my building game. Block for block. To pass the time.', 4.5);
    await say('CASE', '(off camera) That is NOT healthy, Forest.', 2.6, { radio: true });
    f.lookTarget = null;
    await say('FOREST', '...It\'s a little healthy.', 2.4);
    rig.stop(); lap.removeFromParent();
  } },
  { id: 4, day: 'DAY 121 · 15:52', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 04 — "loose bolt"', async run(ref) {
    const d = npc('darren', V(34, 0, 71.5), Math.PI, 'fix', { collide: false });
    holdProp(d, PROP.wrench(), 'R');
    const rig = handheld(V(36.4, 1.7, 74.4), V(34, 1.2, 70.6), 1);
    await fadeTo(0, 0.6);
    await say('CASE', 'Day one-twenty-one. Darren\'s fixing the coolant pump. Again.', 3.8);
    d.state = 'talk'; d.root.rotation.y = 0.6; d.lookTarget = G.camera.position;
    await say('DARREN', 'Bro it\'s the NOISE again! Three A.M. every night. Jingle. Jingle. Jingle.', 4.2);
    await say('CASE', 'It\'s a loose bolt, Darren.', 2.2);
    await say('DARREN', 'Then why it got RHYTHM, Case?!', 2.6);
    A.play('jingle', 0.35, -0.3, 0, 7); G.glitchT = 0.3;
    const v = ref.vents.engineering[0].pos;
    d.lookTarget = v.clone(); d.state = 'idle';
    await tween(1.4, (k) => { rig.l.lerpVectors(V(34, 1.2, 70.6), v, ease.inOut(k)); });
    await wait(2.2);
    await say('CASE', '...Okay. That was weird.', 2.4);
    rig.stop();
  } },
  { id: 5, day: 'DAY 134 · 03:11', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 05 — "open mic"', async run(ref) {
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
    await say('CASE', '...Since when does Joe\'s mom jingle.', 3);
    rig.stop(); lamp.removeFromParent(); setPower(ref, true);
  } },
  { id: 6, day: 'DAY 150 · 03:02', cam: 'M. ALGO · PERSONAL CAM', title: 'LOG 06 — (untitled)', async run(ref) {
    setPower(ref, false); ref.alarm = 0;
    const lamp = new THREE.PointLight(0xdfe8ff, 5, 6, 1.6); G.world.add(lamp); const lampT = track(() => lamp.position.copy(G.camera.position).add(V(0, -0.1, 0)));
    const m = npc('matteo', V(79.6, 0, 84.6), -Math.PI / 2 - 0.4, 'film', { collide: false });
    const stop = selfie(m, { dist: 0.55, side: 0.1 });
    G.glitchBase = 0.08;
    await fadeTo(0, 0.8);
    await say('MATTEO', '(whispering) Day one-fifty. Everyone\'s asleep.', 3.2);
    await say('MATTEO', 'If anyone ever sees this... I\'m not crazy. They found me in every city. Every country. Every bed I slept in.', 5.4);
    await say('MATTEO', 'I came all the way out here because nothing can follow you this far.', 4);
    A.play('jingle', 0.6, 0.5, 0, 9);
    ref.containment.key.glow = 1; G.glitchT = 0.8;
    m.lookTarget = V(82.5, 1.5, 87.5); stop(); m.state = 'idle';
    const r = handheld(G.camera.position.clone(), V(81.5, 1.4, 87.2), 1.6);
    await wait(2.2);
    await say('MATTEO', '...Except them.', 2.4);
    G.glitchT = 1.2; A.play('glitch', 1);
    await wait(0.8);
    r.stop(); lampT(); lamp.removeFromParent(); G.glitchBase = 0; ref.containment.key.glow = 0;
    setPower(ref, true);
  } },
  { id: 7, day: 'DAY 167 · 22:14', cam: 'CMDR. BAKER · PERSONAL CAM', title: 'LOG 07 — last night before Jupiter', async run(ref) {
    const d = npc('darren', V(48.5, 0, 58.6), Math.PI / 2, 'eat', { collide: false }); holdProp(d, PROP.pudding(), 'L');
    const f = npc('forest', V(51.5, 0, 58.4), -Math.PI / 2, 'eat', { collide: false }); holdProp(f, PROP.pudding(), 'L');
    const m = npc('matteo', V(50.1, 0, 59.8), Math.PI, 'idle', { collide: false });
    const rig = handheld(V(50, 1.7, 56.4), V(50, 1.25, 58.9), 1);
    await fadeTo(0, 0.6);
    await say('CASE', 'Last night before Jupiter. We\'re celebrating with the last of the pudding.', 4);
    d.lookTarget = G.camera.position; d.talk = 2;
    await say('DARREN', 'The last of YOUR pudding, bro.', 2.4);
    f.lookTarget = G.camera.position;
    await say('FOREST', 'Tomorrow we make history, boys. First people to ever see Jupiter up close.', 4);
    await say('CASE', 'Matteo. Say something for the people back home.', 3);
    m.lookTarget = V(50, 3.6, 59.6);
    await tween(1.2, (k) => { rig.l.lerpVectors(V(50, 1.25, 58.9), V(50, 1.65, 59.8), k); });
    await wait(1.5);
    await say('MATTEO', '...Do you guys hear that?', 2.6);
    d.state = 'idle'; f.state = 'idle'; d.lookTarget = V(50, 3.6, 59); f.lookTarget = V(50, 3.6, 59);
    A.play('jingle', 0.25, 0, 0, 6);
    await wait(2.6);
    await say('CASE', '...Hear what?', 2);
    rig.stop();
  } },
];

async function runLog(ref, L) {
  await cut(async () => {
    clearNPCs(); G.glitchBase = 0;
    HUD.fade(1); HUD.letterbox(false);
    logOSD(true, L.cam, L.day, L.title);
    G.clockDate = ''; let tc = 0; const tcs = track((dt) => { tc += dt; const f = (n) => String(Math.floor(n)).padStart(2, '0'); $id('logtc').textContent = `${f(tc / 60)}:${f(tc % 60)}:${f((tc * 30) % 30)}`; });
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
  logOSD(false);
  await card('', 'THE NEXT MORNING', 'AUGUST 29, 2011 · DAY 168', 3);
}
// play one log from the menu archive
export async function playLog(i) {
  const ref = shipWorld(); shipLights(ref, 'normal');
  A.loop('hum', true);
  G.player.reset(V(18, 0, 34), 0);
  await runLog(ref, LOGS[i]);
  logOSD(false);
}
export const LOG_LIST = LOGS.map((l) => ({ title: l.title, day: l.day, cam: l.cam }));

export const CHAPTERS = [
  { title: 'T-MINUS', label: 'PROLOGUE', sub: 'Launch Complex 39B · March 14, 2011', run: prologue },
  { title: 'CAMERA LOGS', label: 'INTERLUDE', sub: 'Day 1 – Day 167 · the crew\'s own recordings', run: () => { G.runAtLogs = G.run; return logsChapter(); } },
  { title: 'CRUISE', label: 'CHAPTER 01', sub: 'Day 168 · Something jingles in the walls', run: ch1 },
  { title: 'BREACH', label: 'CHAPTER 02', sub: '04:02 · Red alert', run: ch2 },
  { title: 'BLACKOUT', label: 'CHAPTER 03', sub: '04:19 · Main power offline', run: ch3 },
  { title: 'WRONG WAY', label: 'CHAPTER 04', sub: '06:12 · Descending toward Europa', run: ch4 },
  { title: 'EUROPA', label: 'CHAPTER 05', sub: '06:41 · The crash site', run: ch5 },
  { title: 'THE LOCK', label: 'CHAPTER 06', sub: '07:30 · The signal source', run: ch6 },
];
