// MISSION ONE · Chapters 6-9. See LORE_ODYSSEY.md.
// Joe is responsible for what Joe does. The Keys are never explained.
import { THREE, G, wait, waitFor, tween, rand, ease } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { clearWorld } from './worlds.js';
import { camDrop } from './handheld.js';
import { V, objective, near, reach, use, layDown, actPressed, card, parts, keepCool } from './story.js';
import { o9World, OS, SEATS } from './o9world.js';
import { gauge, person, gone, go, face, look, hold, seat, stand, line, hear, decide, beat, pov, chapter, makeLamp, photoFrame, photoTex, stdM, box, F, keep, headOf, seen } from './odyssey.js';
import { fadeIn, fadeOut, setup, meta, feeds, tapes, tasks } from './ody1.js';
import { caseRoom, FEEDS, feedView } from './ody2.js';

const PI = Math.PI;
const hv = new THREE.Vector3();

// ---------------------------------------------------------------- the Keys
// a Key: brass, hovering, turning slowly. Nobody knows what they are.
function keyThing(pos, scale = 0.8) {
  const k = M.makeKey('key'); k.group.scale.setScalar(scale); k.group.position.copy(pos); G.world.add(k.group);
  const glow = new THREE.PointLight(0xffc060, 4, 6, 1.6); glow.position.y = 0.2; k.group.add(glow);
  const t0 = rand(0, 9), base = pos.y;
  const stop = (dt) => { if (!k.group.parent) return; k.group.position.y = base + Math.sin(G.time * 1.3 + t0) * 0.12; k.group.rotation.y += dt * 0.4; };
  G.updaters.push(stop);
  k.kill = () => { k.group.removeFromParent(); const i = G.updaters.indexOf(stop); if (i >= 0) G.updaters.splice(i, 1); };
  return k;
}
// Something walking right behind you, in your footsteps. It wears your face. Look back and it's over.
// Stop walking and it comes closer. It talks in the voices of everyone you love, asking you to turn around.
function behindYou(target, { r = 2.5, startBack = 2.2 } = {}) {
  return new Promise((resolve) => {
    const P = G.player, crumbs = [];
    const fw = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    for (let k = 4; k > 0; k -= 0.25) crumbs.push(V(P.pos.x - fw.x * k, 0, P.pos.z - fw.z * k));
    crumbs.push(P.pos.clone().setY(0));
    const twin = person('case', crumbs[0].clone(), 0, 'idle', { who: 'NOBODY' }); twin.uncanny = true; twin.lookTarget = G.camera.position;
    let dist = startBack, still = 0, warnT = 0, sayT = 5, jT = 3, closeTold = false, done = false, lastStep = P.stepDist || 0, deadT = -1;
    const SAY = [['FORREST', 'Case. Case, it\'s me. Turn around. I need you to look at something.'], ['DARREN', 'Bro. Bro, look. LOOK at this. You gotta see this.'],
      ['MOM', 'Baby? It\'s Mom. Turn around, baby. I came all this way.'], ['MATEO', 'You already turned around, Case. You just don\'t remember yet.'],
      ['JOE', 'Big man. Big man, it\'s Joe. I\'m sorry. Look at me. Look at me so I know you forgive me.'], ['CASE', 'Turn around.']];
    let si = 0; const tv2 = V(), cf = V(), hp = V();
    const place = () => {            // stand `dist` metres back along the path you actually walked
      let need = dist, i = crumbs.length - 1, a = P.pos.clone().setY(0);
      while (i >= 0) { const b = crumbs[i], d = a.distanceTo(b); if (d >= need) { a.lerp(b, need / d); break; } need -= d; a = b.clone(); i--; }
      twin.root.position.set(a.x, 0, a.z); twin.root.rotation.y = Math.atan2(P.pos.x - a.x, P.pos.z - a.z);
    };
    const kill = (title, msg) => {
      done = true; deadT = 0.75; A.scream(0, 0.9); G.fumble(1); G.glitchT = 1.6; HUD.caption('it\'s right there. It has your face.', 0, 'bhk');
      G.deadTitle = title; G.deadMsg = msg;
    };
    const fn = (dt) => {
      if (deadT >= 0) { deadT -= dt; G.fear = 1; if (deadT < 0) { const i = G.updaters.indexOf(fn); if (i >= 0) G.updaters.splice(i, 1); gone(twin); P.health = 0; P.alive = false; G.onDeath(); } return; }
      if (done || G.mode !== 'play') return;
      if (G.skipping) { finish(); return; }
      const last = crumbs[crumbs.length - 1];
      if (P.pos.distanceTo(tv2.set(last.x, P.pos.y, last.z)) > 0.15) crumbs.push(P.pos.clone().setY(0));
      if (crumbs.length > 400) crumbs.splice(0, 100);
      const spd = Math.hypot(P.vel.x, P.vel.z);
      if (spd < 0.4) still += dt; else still = 0;
      dist = still > 0.9 ? dist - 0.32 * dt : Math.min(startBack, dist + 0.12 * dt);
      place();
      // it steps when you step, a beat late
      if ((P.stepDist || 0) < lastStep) { const p = twin.root.position.clone().setY(0.1); setTimeout(() => A.at('step', p, 0.5, 'metal'), 260); }
      lastStep = P.stepDist || 0;
      G.fear = Math.max(G.fear || 0, Math.min(1, (startBack + 0.3 - dist) / 1.4));
      jT -= dt; if (jT < 0) { jT = 5 + Math.random() * 4; A.at('jingle', twin.root.position.clone().setY(1.2), 0.18); HUD.caption('a faint jingle, right behind you', 0, 'bhj'); }
      sayT -= dt;
      if (sayT < 0) { sayT = 6 + Math.random() * 3; const [w, t] = SAY[si++ % SAY.length]; A.murmur(Math.min(3, 0.8 + t.length * 0.04), w, 0.5, true); HUD.caption(`(right behind you, in ${w === 'CASE' ? 'your own' : w === 'MOM' ? 'your mom\'s' : w[0] + w.slice(1).toLowerCase() + '\'s'} voice) "${t}"`, 0, 'bhs'); }
      if (!closeTold && dist < 1.5) { closeTold = true; line('DARREN', '(radio, whispering) It\'s closer. When you stop, it gets closer. Keep walking.', { kind: 'radio', auto: true }).catch(() => {}); }
      // do you look?
      G.camera.getWorldDirection(cf); twin.head.getWorldPosition(hp); tv2.copy(hp).sub(G.camera.position); const hd = tv2.length(); tv2.normalize();
      const dot = cf.dot(tv2);
      warnT -= dt;
      if (dot > 0.25 && warnT < 0) { warnT = 4; G.fumble(0.35); line('DARREN', '(radio) DON\'T—', { kind: 'radio', auto: true }).catch(() => {}); }
      if (dot > 0.72 && hd < 9) kill('DON\'T TURN AROUND', 'You looked. Whatever it says, keep walking.');
      else if (dist < 0.55) kill('DON\'T STOP', 'It caught up. When you stop, it gets closer.');
      if (Math.hypot(P.pos.x - target.x, P.pos.z - target.z) < r) finish();
    };
    const finish = () => { if (done) return; done = true; const i = G.updaters.indexOf(fn); if (i >= 0) G.updaters.splice(i, 1); gone(twin); G.fear = 0; resolve(); };
    G.updaters.push(fn);
  });
}
// a Key drifting down the halls. If it gets a good look at you for long enough, that's the end of the part.
function stalker(path, { speed = 1.6, see = 6, catchT = 1.3 } = {}) {
  const k = keyThing(path[0].clone().setY(1.5), 0.7); let i = 1, watch = 0, done = false;
  const fn = (dt) => {
    if (done || G.mode !== 'play') return;
    const p = k.group.position, t = path[i], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.2) i = (i + 1) % path.length; else { p.x += dx / d * speed * dt; p.z += dz / d * speed * dt; }
    if (Math.random() < dt * 0.6) hear('jingle', 'keys jingling, close', p, 0.5);
    const P = G.player.pos, pd = Math.hypot(P.x - p.x, P.z - p.z);
    const sees = pd < (G.player.crouch ? 2.5 : see) && G.level.los(p, hv.set(P.x, 1.4, P.z));
    watch = sees && !G.noSee ? watch + dt * (pd < 2.5 ? 2.5 : 1) : Math.max(0, watch - dt);
    G.fear = Math.min(1, watch / catchT);
    if (watch > catchT) { done = true; G.deadTitle = 'EVERYBODY IS STILL HERE'; G.deadMsg = 'It found you. Stay low (C) and out of its line.'; G.player.health = 0; G.player.alive = false; G.onDeath(); }
  };
  G.updaters.push(fn);
  k.stop = () => { done = true; const j = G.updaters.indexOf(fn); if (j >= 0) G.updaters.splice(j, 1); k.kill(); };
  return k;
}
// an archive terminal: a plain green panel, one file at a time
function terminal() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);width:min(640px,86vw);min-height:30vh;background:#03110a;border:2px solid #2a6a44;color:#8affb0;font:15px/1.5 monospace;padding:18px 22px;z-index:7;white-space:pre-wrap;box-shadow:0 0 30px #0a3a1a;display:none';
  document.body.appendChild(el);
  return { show: (t) => { el.style.display = 'block'; el.textContent = t; A.play('beep', 0.25); }, hide: () => { el.style.display = 'none'; }, kill: () => el.remove() };
}

// ============================================================ CHAPTER 6 · THE FIFTH ASTRONAUT (Forrest)
async function ch6() {
  await chapter(6, 'THE FIFTH ASTRONAUT', 'Day 433 · two days after');
  clearWorld(); const S = o9World('jupiter', { photo: 1 });
  await pov('forest');
  meta('FORREST\'S CAMERA // ', 'DAY 433');
  // his journal on the desk
  setup(V(73.5, 0, 22), PI); A.loop('hum', true); A.musicIntensity(0.12);
  tapes([
    { p: V(23, 0.79, 31.4), title: 'TAPE 412 · SIX PLATES', lines: [['DARREN', 'Dinner. Who set six plates? Joe, you set six.'], ['JOE', 'I set five. I counted.'], ['DARREN', 'One, two, three, four, five... six. Bro.'], ['JOE', 'Turn it off.']] },
  ]);
  await fadeIn(1.4);
  hold(true); look(S.q.forest.desk.position.clone().setY(0.8), { dur: 1.4 });
  await line('FORREST', 'Journal. Day four-thirty-three. For Ben.');
  await line('FORREST', 'Elias is in a drawer in medical. Shaw says blunt trauma. Joe says he was following instructions.');
  await line('FORREST', 'I want to know whose.');
  hold(false);
  objective('Get into the archive (comms room)', V(76.5, 0, 39.5), 'comms');
  await use(V(76.5, 0, 39.5), 'Log in', { r: 1.6 }); objective('');
  hold(true); look(S.commsConsole.position.clone().setY(1.1), { dur: 1.4 });
  const T = terminal();
  T.show('ODYSSEY-9 ARCHIVE\n\n  ACCESS DENIED\n  CLEARANCE REQUIRED: PAYLOAD OR LIAISON\n\n  > INSERT BADGE');
  await line('FORREST', 'Payload or liaison. That\'s Shaw, Elias, or Joe.', { look: false });
  await line('FORREST', 'Elias\'s things are in medical. And Joe\'s room is a storage closet with a door that doesn\'t lock.', { look: false });
  T.hide(); hold(false);

  // ---- medical: Shaw, and what's left of Elias. Joe's room: what Joe keeps.
  const shawM = person('pratt', V(25, 0, 47.5), PI / 2, 'idle', { who: 'SHAW' });
  const eb = person('mercer', V(28.5, 0, 49.8), 0, 'idle', { who: 'ELIAS ' }); layDown(eb, V(28.5, 0, 49.8), 0);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 1.9), stdM(0xe8ecee)); sheet.position.set(28.5, 0.92, 49.8); G.world.add(sheet);
  const tray = new THREE.Group(); box(tray, 0.5, 0.03, 0.35, stdM(0xb8bcc0, { metalness: 0.6 }), 0, 0, 0); box(tray, 0.08, 0.01, 0.12, stdM(0xe8e8e8), 0.1, 0.02, 0); tray.position.set(33.5, 0.95, 44.2); G.world.add(tray);
  const joeIn = person('joe', V(22.5, 0, 22), 0, 'idle');
  let badge = false;
  await tasks('Find a way into the archive', [
    { pos: V(26.5, 0, 46.5), label: 'Talk to Dr. Shaw', r: 2.2, run: async () => {
      hold(true); look(headOf(shawM), { dur: 1.2 });
      await line('SHAW', 'Mr. Waldron. If you\'re here to look at him, don\'t. Remember him the other way.');
      look(sheet.position, { dur: 1.6, speed: 1.2 }); await beat(1.4); look(headOf(shawM), { dur: 1.2 });
      await line('FORREST', 'I need into the archive. It wants a payload badge.');
      const c = await decide('Shaw is waiting.', ['Tell her the truth: "I want to know whose instructions Joe followed."', 'Lie: "Joe asked me to collect Elias\'s things."', 'Say it\'s nothing. Wait for her to step out, and take the badge.']);
      if (c === 0) {
        await line('FORREST', 'I want to know whose instructions Joe was following.');
        await beat(1.2);
        await line('SHAW', '...Tray. By the door. His badge.');
        await line('SHAW', 'Find out whose. Then tell me first. Not him. Me.');
        badge = true; F.shawAlly = true; tray.visible = false; keep();
        hear('pickup', 'Forrest pockets Elias\'s badge', null, 0.5);
      } else if (c === 1) {
        await line('FORREST', 'Joe asked me to collect Elias\'s things.');
        await line('SHAW', 'Did he.');
        await beat(1.5);
        await line('SHAW', 'Tray by the door. Tell Joe I said he can collect them himself next time.');
        badge = true; F.liedShaw = true; tray.visible = false; keep();
        hear('pickup', 'Forrest pockets Elias\'s badge', null, 0.5);
      } else {
        await line('FORREST', 'Nothing. Sorry. I\'ll come back.');
        await line('SHAW', 'Mm.');
        hold(false);
        go(shawM, V(14.5, 0, 47), { face: -PI / 2 });
        await beat(1.5);
        objective('Take the badge from the tray', V(33.5, 0, 45.4), 'tray');
        await use(V(33.5, 0, 45.4), 'Take Elias\'s badge', { r: 1.4, hold: 1.2 }); objective('');
        tray.visible = false; badge = true; hear('pickup', 'the badge, off the tray. Quiet.', null, 0.3);
        hold(true); await beat(0.5);
        await line('SHAW', '(from research) ...Mr. Waldron? Is that you?', { look: false });
        await line('FORREST', '(whispering) No.');
        F.tookBadge = true; keep();
      }
      hold(false);
    } },
    { pos: V(61.5, 0, 34.5), label: 'Search Joe\'s room', r: 1.8, run: async () => {
      hold(true); look(V(58.7, 0.9, 38.3), { dur: 1.2 });
      await line('FORREST', '(whispering) Joe\'s in the commons. Quick.');
      hold(false);
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), stdM(0xf0ece0)); paper.rotation.x = -PI / 2; paper.position.set(58.7, 0.79, 38.3); G.world.add(paper);
      objective('Search the desk', V(59, 0, 36.8), 'desk');
      await use(V(59, 0, 36.8), 'Read the papers', { r: 1.5 }); objective('');
      hold(true);
      const Tp = terminal();
      Tp.show('(a printed sheet, in a plastic sleeve)\n\nLIAISON GUIDANCE · VERIFICATION\n\n  IF A CREW MEMBER CANNOT ANSWER A PERSONAL\n  QUESTION THEY WOULD CERTAINLY KNOW,\n  TREAT THEM AS COMPROMISED.\n\n(on the back, in pen)\n  WALDRON - brother\'s name?\n  WATKINS - first tape #?\n  ALGO - street he grew up on?\n  BAKER - what does his mom say first on the phone?\n  MERCER - dog\'s name?   PICKLE  ✓\n           (he knew it)   (he knew it)   (he knew it)');
      await beat(2.5);
      await line('FORREST', '(whispering) He knew it. Elias knew it.', { look: false });
      await beat(1);
      Tp.kill();
      hear('step', 'footsteps in the corridor. Coming this way.', V(61.5, 1, 30), 0.6);
      await line('FORREST', '(whispering) No no no—', { look: false });
      hold(false);
      HUD.caption('Hide. Crouch (C) behind the crates and keep still.', 0, 'hidejoe');
      objective('Hide behind the crates (crouch: C)', V(59.5, 0, 35.8), 'crates');
      await waitFor(() => G.skipping || (near(V(59.5, 0, 35.8), 1.6) && G.player.crouch)); objective('');
      hold(true);
      joeIn.root.position.set(61.5, 0, 29); joeIn.root.rotation.y = 0; go(joeIn, V(61.5, 0, 36.5), { face: 0 });
      await waitFor(() => !joeIn.nav.path);
      const ok = await keepCool('DON\'T BREATHE', 10, { maxHR: 160 });
      if (ok) {
        await line('JOE', '(to himself, very quietly) ...I followed them. I followed them right.', { look: false });
        await beat(1.2);
        hear('pickup', 'Joe picking something up off the desk', joeIn.root.position, 0.4);
        go(joeIn, V(61.5, 0, 26));
        await waitFor(() => !joeIn.nav.path);
        await line('FORREST', '(whispering, shaking) Okay. Okay okay.', { look: false });
      } else {
        face(joeIn, G.player.pos); look(headOf(joeIn), { dur: 1.2 });
        await line('JOE', 'Forrest.');
        await line('JOE', 'Get out of my room.');
        await line('JOE', 'Brother\'s name. Quick. What\'s your brother\'s name?');
        await line('FORREST', '...Ben.');
        await beat(1.5);
        await line('JOE', 'Good. Good man. Get out.');
        F.caughtByJoe = true; keep();
        go(joeIn, V(61.5, 0, 26));
      }
      gone(joeIn);
      G.player.crouch = false; hold(false);
    } },
  ]);
  objective('Back to the archive', V(76.5, 0, 39.5), 'comms');
  await use(V(76.5, 0, 39.5), 'Use Elias\'s badge', { r: 1.6 }); objective('');
  hold(true); look(S.commsConsole.position.clone().setY(1.1), { dur: 1.4 });
  hear('beep', 'ACCESS GRANTED: MERCER, E.');
  void badge;
  const files = [
    ['CREW ARCHIVE', 'ODYSSEY-9 · CREW ARCHIVE\n\n  BAKER, CASE ............ ENGINEERING\n  WATKINS, DARREN ........ COMMS / OBS\n  WALDRON, FORREST ....... NAVIGATION\n  ALGO, MATEO O. ......... SIGNALS\n\n> SEARCH: BARTOLOZZI\n  NO RECORD.',
      ['He\'s not in it.', 'He\'s not in our own crew file.']],
    ['PROJECT JANUS', 'JANUS / ODY-9\n\n  LIAISON ON BOARD: J. BARTOLOZZI\n  AUTHORITY: SUPERSEDES FLIGHT RULES 2.1 - 2.9\n  PAYLOAD SUPPORT: SHAW, E. / MERCER, E.\n\n  "THE LIAISON\'S JUDGEMENT IS FINAL."',
      ['Supersedes.', 'Joe outranks the flight rules.']],
    ['TRANSMISSION 2006-11-04', 'RX: EUROPA, SUBSURFACE (1420.4 MHz)\nDURATION: 00:00:09\n\n  VOICE MATCH: ALGO, MATEO O.\n  AGE AT TIME OF RECEIPT: 9\n  SUBJECT LOCATED: ALIVE. SAN ANTONIO, TX.\n\n> PLAY',
      null],
    ['SELECTION: ALGO', 'ALGO, MATEO O.\n\n  SELECTED: MARCH 2007 (FOUR YEARS BEFORE CREW)\n  REASON: SOURCE MATCH\n  NOTE: SUBJECT NOT TO BE INFORMED.',
      ['Two thousand seven.', 'He was picked before any of us. And nobody told him why.']],
    ['MISSION PRIORITIES', 'ODY-9 MISSION PRIORITIES (JANUS)\n\n  1. RETRIEVAL OF SOURCE\n  2. CONTACT\n  3. RETURN OF CREW ......... SECONDARY',
      ['Secondary.', 'We\'re secondary.']],
  ];
  const left = files.slice();
  while (left.length) {
    T.hide();
    const i = await decide('ODYSSEY-9 ARCHIVE. Open a file.', left.map((f) => f[0]));
    const f = left.splice(i, 1)[0]; T.show(f[1]);
    if (f[2]) { for (const l of f[2]) await line('FORREST', l, { look: false }); }
    else {
      hear('glitch', 'the recording plays', null, 0.4); await beat(1);
      await line('"MATEO (9)"', '...it doesn\'t fit... it doesn\'t fit... let me in...');
      await beat(1);
      await line('FORREST', 'That\'s his dream. That\'s Mateo\'s dream.', { look: false });
    }
    await beat(0.6);
  }
  T.kill();
  await line('FORREST', 'Okay. Okay. Everybody needs to see this.');
  hear('beep', 'the intercom');
  await line('FORREST', '(intercom) Everybody to the commons. Now. Joe too. Especially Joe.');
  hold(false);

  // the dining room
  const caseN = person('case', SEATS.head.p, SEATS.head.ry, 'sit');
  const darren = person('darren', V(14, 0, 23), -PI / 2, 'film');
  const mateo = person('matteo', SEATS.s3.p, SEATS.s3.ry, 'sit');
  const shaw = person('pratt', SEATS.far.p, SEATS.far.ry, 'sit', { who: 'SHAW' });
  const joe = person('joe', SEATS.n1.p, SEATS.n1.ry, 'sit');
  objective('Go to the commons', OS.commons, 'commons');
  await reach(V(22.5, 0, 27.5), 3); objective('');
  hold(true); look(headOf(joe), { dur: 1.5 });
  await line('JOE', 'You went through my file. I don\'t have a file, so I\'m guessing you went through everybody else\'s.');
  if (F.caughtByJoe) await line('JOE', 'And you were in my room. Don\'t think I didn\'t notice the crates.');
  await line('FORREST', 'You\'re not on the crew list. There\'s a project called Janus, and you\'re it.');
  await line('FORREST', 'Mateo was picked in two thousand seven because of a voice from Europa. His voice. When he was nine.');
  look(headOf(mateo), { dur: 2 });
  await line('MATEO', '...');
  await line('FORREST', 'And us getting home is priority number three.');
  await line('DARREN', 'Number THREE?');
  look(headOf(joe), { dur: 2 });
  await line('JOE', 'You want the truth? Here\'s the truth.');
  await line('JOE', 'Something down there learned how to sound like us before we got here. My job is to make sure what goes home is us.');
  await line('CASE', 'Joe. Did you hurt Elias?');
  await beat(1.8);
  await line('JOE', 'I followed the—');
  await line('SHAW', 'Joe, as of now you\'re confined to quarters, I don\'t care what the file says—');
  // three knocks on the glass
  hear('door', 'three knocks on the window glass', V(8, 1.6, 27), 1); G.fumble(0.7);
  for (const a of [caseN, mateo, shaw, joe]) a.lookTarget = V(6, 1.6, 27);
  await beat(1.2);
  const key = keyThing(V(4.4, 1.6, 27), 1.1);
  look(key.group.position, { speed: 1.6, dur: 4 });
  A.musicIntensity(0.5);
  await beat(2.2);
  await line('"ELIAS"', 'Can somebody let me in?');
  await beat(1.5);
  await line('"ELIAS"', 'It\'s cold. It\'s so cold out here. Guys? Can somebody let me in?');
  await line('DARREN', '(whispering) That\'s Elias. That\'s Elias\'s voice.');
  const c = await decide('You\'re closest to the shutter switch.', ['Slam the shutter down.', 'Don\'t move. Don\'t make a sound.']);
  F.shutter = c === 0; keep();
  if (c === 0) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 18.2), stdM(0x4a4e54, { metalness: 0.5 })); sh.position.set(9.06, 4.3, 27); G.world.add(sh); hear('creak', 'the shutter slamming down'); await tween(0.5, (k2) => { sh.position.y = 4.3 - k2 * 2.9; }, ease.in); key.kill(); await line('JOE', 'Good. Good. Nobody opens anything. Nobody opens ANYTHING.'); }
  else { await beat(3); key.kill(); hear('jingle', 'something jingling away along the hull', V(4, 2, 40), 0.6); await line('JOE', 'Nobody opens anything. You hear me? Nobody.'); }
  await beat(1.5);
  await line('MATEO', 'That\'s the first one.');
  hold(false); A.musicIntensity(0.15); await fadeOut(2);
}

// ============================================================ CHAPTER 7 · EVERYBODY IS STILL HERE (Case)
async function ch7a() {
  await chapter(7, 'EVERYBODY IS STILL HERE', 'Day 440');
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('night');
  await pov('case');
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 440 · 04:10');
  caseRoom(S, 15, 'NOVEMBER 2012');
  const joe = person('joe', SEATS.n2.p, SEATS.n2.ry, 'sit');
  const shaw = person('pratt', V(27, 0, 46), PI / 2, 'idle', { who: 'SHAW' });
  // every light in the commons on. He hasn't slept. Names written on the table in marker.
  setup(V(37.5, 0, 25.5), PI / 2); A.loop('hum', true); A.musicIntensity(0.15);
  await fadeIn(1.4);
  if (F.sprout) await line('CASE', '(whispering) The sunflower opened tonight. I didn\'t look at it. I didn\'t look at it.', { auto: true });
  await beat(1.5);
  hear('clank', 'pans clattering in the commons. At four in the morning.', V(20, 1, 17), 0.5);
  await line('"JOE"', '(from the commons) Pancakes! Powdered eggs, powdered milk, real syrup. I smuggled the syrup. Don\'t tell Houston.', { kind: 'near', look: false, auto: true });
  await line('"DARREN"', '(from the commons) Joe, this is the best thing that\'s happened to me in a hundred and twelve days.', { kind: 'near', look: false, auto: true });
  await line('"FORREST"', '(from the commons) Case. The coffee machine\'s doing the thing again.', { kind: 'near', look: false, auto: true });
  objective('Joe is in the commons', SEATS.s2.p, 'Joe');
  await reach(V(22.5, 0, 34), 2.5); objective('');
  hold(true); look(headOf(joe), { dur: 1.5 });
  await line('JOE', 'You heard it. Breakfast. Day one-twelve. Word for word.');
  await line('JOE', 'It plays every night at four now. I sit here so I can see it\'s not us.');
  await beat(1.0);
  await line('JOE', 'Hey, big man. Sit down. Don\'t sit down. Stand there. Where I can see you.');
  await line('CASE', 'You haven\'t slept.');
  await line('JOE', 'Six days. I\'m doing checks. Everybody gets checked. You\'re easy, you\'re a wall. Question.');
  await line('JOE', 'First thing you ever said in the van. Darren had the camera on you. What did you say?');
  const a = await decide('Joe is watching your mouth, not your eyes.', ['"Hi, Mom."', '"Something historic."', '"Get that camera out of my face."']);
  await line('CASE', ['Hi, Mom.', 'Something historic.', 'Get that camera out of my face.'][a]);
  if (a === 0) { await line('JOE', '...Yeah. Yeah, that\'s right. "Hi, Mom." That\'s you.'); }
  else { await beat(1.5); await line('JOE', '...Close enough. Close enough. I wasn\'t in the van anyway. I just read the tape.'); F.failedCheck = true; }
  await line('JOE', F.joeHand === 2 ? 'You never shook my hand, you know that? Day one. I think about that.' : 'You shook my hand on day one. First guy who did.');
  hold(false);
  // Shaw: get him to medical
  await line('SHAW', '(intercom, quietly) Case. It\'s Evelyn. Can you bring him to medical? Tell him it\'s a checkup.', { kind: 'radio', auto: true });
  objective('Bring Joe to medical');
  await use(joe.root.position, 'Talk to Joe', { r: 2.4 }); objective('');
  hold(true);
  const t = await decide('What do you tell Joe?', ['Lie: "Shaw wants your blood pressure. Five minutes."', 'Tell him: "Shaw wants to sedate you. I think you need it, Joe."']);
  F.toldJoe = t === 1; keep();
  if (t === 0) { await line('CASE', 'Shaw wants your blood pressure. Five minutes.'); await line('JOE', 'You\'re a bad liar. I like that about you. Okay. Let\'s go see Evelyn.'); }
  else { await line('CASE', 'Shaw wants to sedate you. I think you need it, Joe.'); await line('JOE', 'Honest. That\'s why you\'re easy. Okay. Okay. Let\'s go see Evelyn.'); }
  hold(false);
  joe.state = 'idle'; go(joe, V(29, 0, 48.5), { face: -PI / 2 });
  objective('Go to medical', V(32, 0, 45.5), 'medical');
  await reach(V(32, 0, 45.5), 2.5); await waitFor(() => !joe.nav.path); objective('');
  joe.state = 'sit';
  hold(true); look(headOf(shaw), { dur: 1.5 });
  const syr = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), stdM(0xe8f4ff, { transparent: true, opacity: 0.7 })); shaw.hold && shaw.hold('R', syr);
  await line('SHAW', 'Joe. As ship\'s physician I\'m relieving you of duty. Flight rule two point four.');
  await line('JOE', 'Janus supersedes two point four. Forrest showed everybody. Remember?');
  await line('SHAW', 'Then I\'m asking. As a person. Let me help you sleep.');
  await beat(1);
  await line('JOE', 'Evelyn. What\'s my middle name?');
  await line('SHAW', 'What?');
  await line('JOE', 'It\'s on my file. My real file. You\'ve read it a hundred times. You\'re the one who reads files. What\'s my middle name?');
  await line('SHAW', 'Joe, I don\'t— I don\'t know, I never—');
  await beat(0.8);
  // it happens fast and he is calm about it
  joe.state = 'idle'; face(joe, shaw.root.position); await beat(0.5);
  hear('hit', 'a struggle', shaw.root.position, 0.9); G.shake = 0.4; G.fumble(0.9);
  shaw.state = 'panic'; await beat(0.7);
  await line('CASE', 'JOE!', { auto: true });
  joe.state = 'aim'; await beat(0.8);
  shaw.state = 'kneel'; await beat(1.4);
  layDown(shaw, shaw.root.position.clone(), shaw.root.rotation.y);
  joe.state = 'kneel'; await beat(1.6);
  A.musicIntensity(0);
  await beat(1.5);
  joe.state = 'idle'; face(joe, G.player.pos); look(headOf(joe), { dur: 3 });
  await line('JOE', 'She didn\'t remember him.');
  await beat(1);
  await line('JOE', '...his middle name.');
  await beat(2);
  await line('CASE', 'Joe.');
  await line('CASE', 'I don\'t know your middle name.');
  await beat(3);
  // the lights go. Something jingles in the walls.
  S.setMood('dark'); hear('glitch', 'every light on the ship dies', null, 0.8); G.fumble(0.6);
  A.loop('dread', true);
  await beat(1.2);
  hear('jingle', 'keys jingling, somewhere inside the ship', V(39, 1.5, 30), 0.9);
  await line('JOE', 'They\'re in.');
  go(joe, V(39.5, 0, 60), { run: true });
  await beat(1.5);
  hold(false); await fadeOut(1.2);
}
async function ch7b() {
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('dark');
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 440 · 04:31');
  setup(V(32, 0, 45.5), -PI / 2); A.loop('dread', true); G.player.setFlashlight(true);
  await fadeIn(1);
  // something is standing right behind you
  hold(true);
  await beat(1.5);
  hear('step', 'one footstep, right behind you', V(30.5, 0.1, 45.5), 0.5);
  await beat(1.2);
  await line('DARREN', '(radio, whispering) Case. Don\'t move.', { kind: 'radio' });
  await line('DARREN', '(radio) Don\'t turn around. There\'s somebody standing right behind you. On cam three. Right behind you.', { kind: 'radio' });
  await line('DARREN', '(radio) It\'s... it\'s got your jacket on, Case.', { kind: 'radio' });
  await line('DARREN', '(radio) Walk. Slow. Come to me, camera room. Whatever it says, don\'t look at it.', { kind: 'radio' });
  hold(false);
  objective('Walk to the camera room. Don\'t turn around.', V(44, 0, 48), 'camera room');
  await behindYou(V(44, 0, 48), { r: 2.2 });
  objective('');
  await line('DARREN', '(radio, shaking) ...It stopped. At the corner. It just stopped. It\'s... it\'s gone off cam.', { kind: 'radio', auto: true });
  await beat(1);
  await line('DARREN', '(radio) And there\'s something in the spine now, a Key, it\'s— stay low, Case.', { kind: 'radio', auto: true });
  // one Key drifting up and down the spine
  const k = stalker([V(39.5, 0, 33), V(39.5, 0, 52), V(39.5, 0, 33)], { speed: 1.2 });
  S.L.setDoor('k', { locked: true });
  objective('Get to the camera room (stay low: C)', V(46, 0, 48), 'camera room');
  await reach(V(46, 0, 48), 2.5); objective('');
  hear('click', 'the camera room door. Dead.', V(43.5, 1, 49.5), 0.6);
  await line('DARREN', '(radio, whispering) The door\'s dead, Case, the whole ring lost power when the lights went. I can\'t open it from in here.', { kind: 'radio' });
  await line('DARREN', '(radio) Emergency breakers. Pod bay. Down the spine. Go slow. It\'s IN the spine, I can see it on cam five.', { kind: 'radio' });
  const k2 = stalker([V(27, 0, 70), V(55, 0, 70), V(27, 0, 70)], { speed: 0.9 });
  objective('Restore emergency power (pod bay breakers)', S.st.scrub.at, 'breakers');
  await use(S.st.scrub.at, 'Open the breaker panel', { r: 1.6 }); objective('');
  hold(true);
  await line('DARREN', '(radio) There\'s one in the pod bay too. Down by the pods. Don\'t let it see you.', { kind: 'radio' });
  hear('clank', 'the breaker slamming shut', null, 0.6);
  S.L.setDoor('k', { locked: false }); hear('beep', 'emergency power coming back. A few lights. The doors hum.');
  S.setMood('night');
  hold(false);
  await line('DARREN', '(radio) Door\'s got power! Come back, come back, come back!', { kind: 'radio', auto: true });
  objective('Back to the camera room (stay low: C)', V(46, 0, 48), 'camera room');
  await reach(V(46, 0, 48), 2.5);
  k.stop(); k2.stop(); objective('');
  const darren = person('darren', V(52.5, 0, 49.6), PI, 'idle');
  hold(true); look(headOf(darren), { dur: 1.5 });
  await line('DARREN', 'Case! Oh thank God. Shut the door. Shut it.');
  await line('DARREN', 'Where\'s Shaw? Where\'s Joe?');
  await beat(1.4);
  await line('CASE', 'Joe killed her.');
  await beat(1.8);
  await line('DARREN', 'No. No no no.');
  await line('DARREN', 'Everybody\'s on the cameras. Forrest is in the pod bay. Mateo\'s in research. I can see everybody. Everybody is still here.');
  look(S.camWall.position.clone().setY(1.5), { dur: 2 });
  await beat(1.5);
  await line('DARREN', 'Case. How many people are on that screen?');
  feeds(S, 'movie'); S.feedState.six = true;
  await beat(2.5);
  hold(false); G.player.setFlashlight(false); A.loop('dread', false); await fadeOut(2);
}

// ============================================================ CHAPTER 8 · 07:30:00
async function ch8a() {
  await chapter(8, '07:30:00', 'Day 441');
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('alarm');
  await pov('darren');
  meta('DARREN\'S CAMERA // ', 'DAY 441 · 07:30:00');
  setup(V(52.5, 0, 49.6), 0); seat(V(52.5, 0, 49.6), 0, true); A.loop('alarm', true); A.musicIntensity(0.35);
  const caseN = person('case', V(31.5, 0, 66.6), PI, 'idle');   // at the pod hatch. On the feed. Not yet.
  const v = feedView(); v.clock = '07:41:12'; v.i = 7; v.show(true);
  await fadeIn(1);
  await line('DARREN', 'Pod bay. That\'s Case. That\'s Case in the pod. By himself.');
  await line('DARREN', 'Clock says seven forty-one.');
  await beat(1);
  v.show(false); hold(true); look(V(52.5, 2.2, 44), { dur: 1.2 });
  await line('DARREN', 'It\'s seven-thirty. That\'s in eleven minutes. That\'s— that hasn\'t happened yet.');
  v.show(true); await beat(1.5); v.show(false);
  gone(caseN);
  const joe = person('joe', V(43, 0, 48), -PI / 2, 'idle');
  await beat(0.6);
  await line('JOE', 'Darren.');
  stand(); hold(true);
  look(headOf(joe), { speed: 3, dur: 2 });
  await beat(1);
  await line('DARREN', 'Joe. Ask me. Ask me anything. My middle name. The first tape. Ask me something.');
  go(joe, V(49.5, 0, 49), { speed: 0.9 });
  await line('JOE', 'It doesn\'t matter anymore, Darren.');
  await line('DARREN', 'It matters to ME!');
  await waitFor(() => !joe.nav.path);
  joe.state = 'aim'; hear('hit', 'a blow', null, 1); G.shake = 0.8;
  camDrop({ look: joe.root.position.clone().setY(1), dist: 0.6 });
  await beat(2.2);
  go(joe, V(43, 0, 48));
  await beat(2.4);
  await line('"DARREN"', '(the camera, on the floor, still recording)', { auto: true });
  await fadeOut(2.4);
  v.kill(); A.loop('alarm', false);
}
async function ch8b() {
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('dark');
  await pov('matteo');
  meta('MATEO\'S CAMERA // ', 'DAY 441 · 07:33');
  setup(V(48.5, 0, 36), 0); G.player.setFlashlight(true); A.loop('dread', true);
  await fadeIn(1);
  await line('MATEO', 'I know this part.', { auto: true });
  // sounds from when he was nine, coming from all over the ship
  const memories = [['the creak of a screen door', V(39.5, 1, 40)], ['thunder', V(28, 2, 46)], ['a woman calling "Mateo, come inside"', V(39.5, 1, 52)], ['a key scraping in a lock', V(20, 1, 46)]];
  let mi = 0;
  const mem = setInterval(() => { if (G.mode !== 'play') return; const [cap, p] = memories[mi % memories.length]; hear(mi % 2 ? 'boom' : 'creak', cap, p, 0.6); }, 3600);
  const k = keyThing(V(39.5, 1.6, 28), 0.7);
  G.updaters.push((dt) => { const P = G.player.pos, p = k.group.position; const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz); if (d > 6) { p.x += dx / d * dt * 1.4; p.z += dz / d * dt * 1.4; } });
  await line('MATEO', 'The screen door. Then the thunder. Then my mom. Then the key. Same order. Every time.', { auto: true });
  const said = ['The screen door. I always let it slam.', 'Thunder. I counted. One Mississippi, two...', '"Mateo, come inside." I didn\'t. I never do.', 'And the key.'];
  for (let j = 0; j < memories.length; j++) {
    mi = j;
    objective(`Follow the sound (${j + 1}/4): ${memories[j][0]}`, V(memories[j][1].x, 0, memories[j][1].z), 'sound');
    await reach(V(memories[j][1].x, 0, memories[j][1].z), 3);
    await line('MATEO', said[j], { auto: true });
  }
  objective('Research', V(10, 0, 46.5), 'research');
  await reach(V(10, 0, 46.5), 3);
  clearInterval(mem); objective('');
  hold(true);
  const brass = M.makeKey('key'); brass.group.scale.setScalar(0.16); brass.group.position.set(8, 0.05, 48); brass.group.rotation.z = PI / 2; G.world.add(brass.group);
  look(brass.group.position, { dur: 2 });
  await line('MATEO', 'There it is.');
  await beat(1);
  hear('pickup', 'a small brass key', null, 0.5); brass.group.visible = false;
  look(k.group.position, { speed: 1.4, dur: 3 }); k.group.position.set(14, 1.6, 46.5);
  await beat(1.5);
  await line('MATEO', 'How many times have we done this?');
  await beat(2);
  await line('"MATEO (9)"', 'Let me in.');
  await line('MATEO', 'Yeah.');
  await line('MATEO', 'Okay. Come in.');
  // white
  await tween(3, (k2) => HUD.fade(k2), ease.inOut); document.getElementById('fade').style.background = '#fff';
  await beat(1.5); document.getElementById('fade').style.background = '#000';
  G.player.setFlashlight(false); A.loop('dread', false);
}
async function ch8c() {
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('alarm');
  await pov('case');
  meta('CAM 1 // ', 'DAY 441 · 07:36');
  setup(V(49.5, 0, 22), PI); G.player.setFlashlight(true); A.loop('alarm', true); A.musicIntensity(0.5);
  await fadeIn(1);
  // Darren's voice from everywhere
  const calls = [V(39.5, 1.5, 20), V(70, 1.5, 27.5), V(39.5, 1.5, 55), V(20, 1.5, 30), V(55, 1.5, 47)];
  let ci = 0;
  const callT = setInterval(() => { if (G.mode !== 'play') return; const p = calls[ci++ % calls.length]; A.at('radio', p, 0.5); HUD.sub('"DARREN"', ['Case? Over here!', 'CASE! This way!', 'Case, I\'m in here, hurry!', 'Don\'t go that way, Case!', 'Case? Case?'][ci % 5], false, 'mimic'); setTimeout(() => HUD.sub(null), 1800); }, 2600);
  await line('CASE', 'Darren?! Where are you?!', { auto: true });
  const k1 = stalker([V(39.5, 0, 24), V(39.5, 0, 40), V(39.5, 0, 24)], { speed: 1.0 });
  const rooms = [['the comms room', V(73, 0, 36), 'Case! In here!', 'Nobody. The console\'s still on.'], ['the commons', V(22.5, 0, 27), 'Case, the commons, hurry!', 'Nobody. Six plates on the table.'], ['the quarters hall', V(70, 0, 28.5), 'Case, I\'m in my room!', 'His door\'s open. Nobody.']];
  for (let j = 0; j < rooms.length; j++) {
    const [nm, p, call, empty] = rooms[j];
    HUD.sub('"DARREN"', call, false, 'mimic');
    objective(`Darren's voice: ${nm} (${j + 1}/3)`, p, 'voice');
    await reach(p, 3); objective('');
    await line('CASE', empty, { auto: true });
  }
  await line('CASE', 'It\'s not him. It\'s not him. Camera room. He\'d be in the camera room.', { auto: true });
  objective('Find Darren (the camera room)', V(48, 0, 48), 'camera room');
  await reach(V(48, 0, 48), 3);
  clearInterval(callT); k1.stop(); HUD.sub(null); objective('');
  hold(true);
  const cam = new THREE.Group(); box(cam, 0.12, 0.09, 0.22, stdM(0x18181a), 0, 0.05, 0); cam.position.set(50, 0, 49); G.world.add(cam);
  look(cam.position, { dur: 2 });
  await line('CASE', 'Darren?');
  await beat(1.5);
  await line('CASE', 'His camera. It\'s still recording.');
  hear('pickup', 'Darren\'s camera', null, 0.6); cam.visible = false;
  meta('DARREN\'S CAMERA // ', 'DAY 441 · 07:39');
  await beat(1);
  await line('JOE', '(intercom) Case. Pod bay. Ten minutes. Then it\'s too late.', { kind: 'radio' });
  hold(false); A.loop('alarm', false); G.player.setFlashlight(false); await fadeOut(1.6);
}
async function ch8d() {
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('alarm');
  await pov('forest');
  meta('FORREST\'S CAMERA // ', 'DAY 441 · 07:37');
  // inside pod two: the hatch is shut, the release isn't working
  setup(V(48, 0, 67.5), 0); seat(V(48, 0, 67.5), 0, true); S.pods[1].root.visible = false; A.loop('alarm', true);
  const keys = [keyThing(V(46, 1.6, 64), 0.6), keyThing(V(50, 1.8, 64.5), 0.6)];
  await fadeIn(1);
  await line('FORREST', 'Release one. Release two. Arm. Fire.');
  hear('click', 'the release clicking, nothing happening', null, 0.6);
  await line('FORREST', 'Fire. FIRE.');
  hear('click', '', null, 0.6); await beat(0.6); hear('click', '', null, 0.6);
  await line('FORREST', 'Clamp two\'s jammed. Pod two. Case logged that. Day one. Case logged it.');
  await line('FORREST', 'Manual release. Panel under the seat. Okay. Okay. Procedure.');
  for (let j = 0; j < 3; j++) {
    await gauge(['MANUAL RELEASE: CLAMP B', 'MANUAL RELEASE: CLAMP B (again)', 'MANUAL RELEASE: CLAMP B (all of it)'][j], { band: [0.82, 0.9], need: 2.2, wobble: 0.35 + j * 0.15, hint: 'It\'s seized. Try anyway.' });
    hear('clank', 'the clamp grinding. It doesn\'t move.', null, 0.7);
    await line('FORREST', ['Come on.', 'COME ON.', '...'][j]);
  }
  for (const k of keys) look(k.group.position, { speed: 1.2, dur: 2 });
  hear('door', 'something tapping on the pod window', V(48, 1.6, 64), 0.8);
  await beat(1.5);
  await line('FORREST', 'Okay.');
  await beat(1);
  await line('FORREST', 'Okay, Ben.');
  hear('click', 'a little tape player', null, 0.4);
  await line('BEN', '(on tape) Hey Forrest. It\'s me. Mom says I have to say something normal so... hi. I grew. I measured on the door. I\'m almost at your line.', { kind: 'radio' });
  await line('BEN', '(on tape) When you come home you have to stand on the door so I can see. Okay. Bye. Come home.', { kind: 'radio' });
  await beat(1.5);
  await line('FORREST', 'Yeah, buddy.');
  await line('FORREST', 'You\'re taller than me now.');
  for (const k of keys) { k.group.position.lerp(V(48, 1.5, 66), 0.6); }
  await beat(2);
  await tween(3, (k2) => HUD.fade(k2), ease.inOut);
  A.loop('alarm', false);
}
async function ch8e() {
  clearWorld(); const S = o9World('jupiter', { photo: 1 }); S.setMood('dark');
  await pov('joe');
  meta('DARREN\'S CAMERA // ', 'DAY 441 · 07:44');
  const room = caseRoom(S, 15, 'NOVEMBER 2012');
  room.lamp.userData.on(true);
  setup(S.q.case.center.clone().add(V(-1.4, 0, -0.6)), 0.93); seat(S.q.case.center.clone().add(V(-1.4, 0, -0.6)), 0.93, true);
  const ph = photoFrame(4, 0.34); ph.position.set(0.1, 0.8, 0.05); ph.rotation.x = -1.2; room.desk.add(ph);
  await fadeIn(1.6);
  look(room.lamp.getWorldPosition(new THREE.Vector3()), { dur: 2 });
  await line('JOE', 'Is the red light on. Okay.');
  await line('JOE', 'My name is Joseph Bartolozzi. I was put on this ship to make sure what came home was human.');
  await line('JOE', 'I killed Elias Mercer. I thought he was one of them. He wasn\'t.');
  await line('JOE', 'I killed Evelyn Shaw. She wasn\'t either. I knew it when she fell. I knew it.');
  await beat(1.2);
  await line('JOE', 'And I kept going.');
  await line('JOE', 'Nobody made me. Nothing got in my head. I want that on the tape. It was me.');
  look(ph.getWorldPosition(new THREE.Vector3()), { dur: 2.5 });
  await beat(2);
  await line('JOE', 'There\'s six of us in this picture.');
  await line('JOE', 'I don\'t know which one I am.');
  await beat(2.5);
  hear('door', 'the door sliding open', V(49.5, 1, 25.5), 0.8);
  const caseN = person('case', V(49.5, 0, 26.5), PI, 'idle');
  look(headOf(caseN), { speed: 2, dur: 3 });
  await beat(1.5);
  await line('JOE', 'You made it?');
  await beat(2);
  await fadeOut(2);
}

// ============================================================ CHAPTER 9 · TEN MINUTES (Case)
async function ch9() {
  await chapter(9, 'TEN MINUTES', 'Day 441 · 07:41');
  clearWorld(); const S = o9World('jupiter', { photo: 4 }); S.setMood('alarm');
  await pov('case');
  meta('DARREN\'S CAMERA // ', 'DAY 441 · 07:41');
  setup(V(39.5, 0, 52), PI); A.loop('alarm', true); A.musicIntensity(0.6);
  const joe = person('joe', V(39.5, 0, 62.5), PI, 'idle');
  await fadeIn(1);
  objective('Pod bay', V(39.5, 0, 60), 'pods');
  await reach(V(39.5, 0, 60), 2.5); objective('');
  hold(true); look(headOf(joe), { dur: 1.5 });
  await line('JOE', 'Pod one. Get in.');
  await line('CASE', 'Where\'s everybody else?');
  await line('JOE', 'Gone, Case. Darren, Forrest, Mateo. They\'re gone. What\'s left out there sounds like them. That\'s all.');
  await line('JOE', 'Janus gets one of us home. That\'s the deal. I\'m making it you.');
  hold(false);
  objective('Get in the pod', OS.podL, 'pod one');
  await use(V(31, 0, 66), 'Get in', { r: 2 }); objective('');
  await fadeOut(0.6);
  // inside the pod: a porthole looking back into the bay
  const pod = new THREE.Group(); G.world.add(pod); pod.position.set(31, 0, 68.5);
  const wallM = stdM(0x8a8e94, { side: THREE.BackSide, metalness: 0.4, roughness: 0.5 });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 20, 1, true, PI + 0.36, PI * 2 - 0.72), wallM); shell.position.y = 1.2; pod.add(shell);
  box(pod, 0.95, 1.05, 0.08, stdM(0x8a8e94), 0, 0.52, -1.25); box(pod, 0.95, 0.5, 0.08, stdM(0x8a8e94), 0, 2.15, -1.25);
  box(pod, 2.4, 0.05, 2.4, stdM(0x2a2a2c), 0, 0.02, 0); box(pod, 2.4, 0.05, 2.4, stdM(0x4a4a50), 0, 2.4, 0);
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: 0x9fb8c8, transparent: true, opacity: 0.12 })); port.position.set(0, 1.5, -1.25); pod.add(port);
  shell.material.side = THREE.BackSide;
  seat(V(31, 0, 68.9), 0, true); S.pods[0].root.visible = false;
  const darren = person('darren', V(31, 0, 65.2), PI, 'beg'); darren.uncanny = true;
  await fadeIn(0.8);
  look(headOf(darren), { speed: 3, dur: 2 });
  hear('door', 'fists on the pod window', V(31, 1.5, 66), 1); G.fumble(0.85);
  await line('DARREN', 'CASE! CASE, OPEN IT! It\'s me! It\'s Darren!');
  await line('DARREN', 'Ask me something! Ask me anything! The van! "Nobody forgets this!" I SAID THAT!');
  await line('"DARREN"', '(radio, from the camera room) Case, don\'t open it. That\'s not me. I\'m in the camera room. That\'s not me.', { kind: 'mimic' });
  await line('JOE', '(outside) Launch it, Case. LAUNCH IT.', { kind: 'near' });
  await line('"CASE"', '(the message, in your head) Whatever he tells you, don\'t leave them.', { kind: 'mimic' });
  const c = await decide('Darren is at the window. Darren is on the radio. Joe is shouting.', ['Open the hatch.', 'Launch.']);
  F.openedHatch = c === 0; keep();
  if (c === 0) {
    hear('click', 'the hatch release', null, 0.8);
    await line('POD COMPUTER', 'HATCH OVERRIDE: JANUS LIAISON. LAUNCH SEQUENCE ENGAGED.', { kind: 'sys' });
    await line('CASE', 'No— NO— Joe, open it! OPEN IT!');
  } else {
    hear('click', 'the launch lever', null, 0.8);
    await line('POD COMPUTER', 'LAUNCH SEQUENCE ENGAGED.', { kind: 'sys' });
  }
  await line('DARREN', 'Case...', { auto: true });
  hear('boom', 'clamps blowing', null, 1); G.shake = 1;
  await tween(2, (k) => { darren.root.position.z = 65.2 - k * 6; }, ease.in);
  A.loop('alarm', false); A.loop('rumble', true);
  await fadeOut(0.4);
  // out: stars, the ship getting smaller in the porthole
  S.L.root.visible = false; darren.root.visible = false; joe.root.visible = false;
  G.scene.fog = null;
  const ship = M.makeShipExterior().root; ship.position.set(31, 1.5, 40); ship.scale.setScalar(0.4); G.world.add(ship);
  await fadeIn(1.2);
  look(ship.position, { speed: 1, dur: 4 });
  tween(20, (k) => { ship.position.z = 40 - k * 260; ship.position.y = 1.5 + k * 20; }, ease.linear);
  await beat(3);
  A.loop('rumble', false);
  await line('CASE', 'Give me ten minutes.');
  await beat(1.5);
  await line('CASE', 'I\'ll figure something out.');
  await beat(4);
  await fadeOut(2.5);
  stand(); A.musicIntensity(0);
  // the report
  await card('ODYSSEY-9 · CASUALTY REPORT', 'ONE RECOVERED', 'Mercer, E. — deceased · Shaw, E. — deceased · Watkins, D. — deceased · Waldron, F. — deceased · Algo, M. O. — deceased · Bartolozzi, J. — no record · Baker, C. — recovered, Pacific Ocean, day 1,180', 7);
  await credits();
}
async function credits() {
  A.bgm('credits');
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:8;background:#000;color:#ddd;font:18px/2 sans-serif;text-align:center;overflow:hidden';
  const roll = document.createElement('div'); roll.style.cssText = 'position:absolute;left:0;right:0;top:100%';
  roll.innerHTML = ['<b style="font-size:30px">JUPITER 2011</b>', 'MISSION ONE · ODYSSEY-9', '', 'CASE BAKER', 'DARREN WATKINS', 'FORREST WALDRON', 'MATEO O. ALGO', 'JOSEPH BARTOLOZZI', '', 'ELIAS MERCER', 'DR. EVELYN SHAW', '', 'a found-footage story', 'all characters fictional · WNX NEWS is not a real network', '', 'in memory of every Tuesday'].map((t) => `<div>${t || '&nbsp;'}</div>`).join('');
  el.appendChild(roll); document.body.appendChild(el);
  await tween(G.skipping ? 0 : 16, (k) => { roll.style.top = (100 - k * 120) + '%'; }, ease.linear);
  // interrupted
  A.bgm(null); hear('radio', 'a radio, crackling', null, 0.8);
  roll.remove();
  await beat(1.5);
  HUD.sub('DARREN', 'Case?', false, 'radio'); await beat(2.4);
  HUD.sub('DARREN', 'Case? It\'s been fifteen years.', false, 'radio'); await beat(4);
  // the tapes he kept: every choice you made, read back to you
  const rec = ['I kept the tapes, Case. All of them. Even the boring ones.'];
  if (F.knock === 1) rec.push('Tape one-twelve. You said hello to it.');
  if (F.joeCall === 1) rec.push('Tape four-twenty-four. You stood at Joe\'s door and heard "secondary." You didn\'t tell anybody.');
  if (F.keptRolling === false) rec.push('Tape four-thirty-one. When Joe looked at my camera, I turned it off. I never told you that.');
  rec.push(F.toldJoe ? 'Tape four-forty. You told Joe the truth. He went to medical anyway.' : 'Tape four-forty. You told Joe it was his blood pressure. Five minutes.');
  rec.push(F.openedHatch ? 'Tape four-forty-one. You opened the hatch for me. That wasn\'t me at the window, Case.' : 'Tape four-forty-one. You pulled the lever.');
  rec.push('I got every day. So nobody forgets.');
  for (const r of rec) { if (G.skipping) break; HUD.sub('DARREN', r, false, 'radio'); await beat(Math.max(3, r.length * 0.06)); }
  HUD.sub(null); await beat(1.5);
  HUD.sub('DARREN', '...Can you let me in?', false, 'radio'); await beat(3.5);
  HUD.sub(null); el.remove();
}

const ch7 = parts(ch7a, ch7b);
const ch8 = parts(ch8a, ch8b, ch8c, ch8d, ch8e);
export { ch6, ch7, ch8, ch9 };
