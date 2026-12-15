// MISSION ONE · Chapters 3-5. See LORE_ODYSSEY.md.
import { THREE, G, wait, waitFor, tween, rand, ease } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { clearWorld } from './worlds.js';
import { V, objective, near, reach, use, layDown, actPressed } from './story.js';
import { o9World, OS, SEATS } from './o9world.js';
import { tapeMesh, gauge, person, gone, go, face, look, hold, seat, stand, line, hear, decide, beat, pov, chapter, makeLamp, calTex, photoFrame, photoTex, stdM, box, F, keep, headOf, seen } from './odyssey.js';
import { tasks, fadeIn, fadeOut, setup, meta, feeds, tapes, playTape } from './ody1.js';

const PI = Math.PI;
// Case's room as he left it: the lamp, the calendar, whatever he brought
function caseRoom(S, day, month = 'MARCH 2012') {
  const desk = S.q.case.desk, lamp = makeLamp(); lamp.position.set(-0.35, 0.77, 0); desk.add(lamp);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.33), new THREE.MeshStandardMaterial({ map: calTex(day, month) })); cal.position.set(0.2, 1.45, -0.32); desk.add(cal);
  if (F.sprout) { const cup = new THREE.Group(); box(cup, 0.1, 0.1, 0.1, stdM(0xe8e0d0), 0, 0.05, 0); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 5), stdM(0x4a8a2a)); st.position.y = 0.25; cup.add(st); const fl = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), stdM(0xf0b820, { side: THREE.DoubleSide })); fl.position.set(0, 0.42, 0.01); cup.add(fl); cup.position.set(0.5, 0.77, 0); desk.add(cup); }
  return { desk, lamp, cal };
}

// ============================================================ CHAPTER 3 · THE THINGS WE MISS
async function ch3() {
  await chapter(3, 'THE THINGS WE MISS', 'Day 301 · six weeks from Jupiter');
  clearWorld(); const S = o9World('space', { photo: 0 });
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 301');
  const room = caseRoom(S, 27, 'JUNE 2012');
  // the interview chair, by the window; Darren's camera on a tripod
  const chairP = V(12, 0, 27), triP = V(15, 0, 27);
  const ch = M.makeSeat(); ch.position.copy(chairP); ch.rotation.y = -PI / 2; ch.scale.setScalar(0.85); G.world.add(ch);
  const tri = new THREE.Group(); box(tri, 0.05, 1.4, 0.05, stdM(0x222222), 0, 0.7, 0); box(tri, 0.16, 0.1, 0.22, stdM(0x111111), 0, 1.45, 0); tri.position.copy(triP); G.world.add(tri);
  const darren = person('darren', V(15.6, 0, 26), -PI / 2, 'film');
  const forrest = person('forest', OS.pilot.clone(), PI, 'pilot', { who: 'FORREST' });
  const mateo = person('matteo', V(11, 0, 46.5), PI / 2, 'type');
  const joe = person('joe', V(61.5, 0, 35.5), PI, 'idle');
  const elias = person('mercer', V(9, 0, 49), PI / 2, 'type', { who: 'ELIAS' });
  setup(S.q.case.center, PI); A.loop('hum', true); A.musicIntensity(0.1);
  tapes([
    { p: V(73, 0.02, 28.8), title: 'TAPE 140 · HAPPY BIRTHDAY FORREST', lines: [['DARREN', 'Surprise! Happy birthday Forrest!'], ['FORREST', 'It\'s not my birthday. My birthday\'s in April.'], ['JOE', 'It\'s April somewhere. Blow out the flashlight.']] },
    { p: V(14, 0.02, 50), title: 'TAPE 266 · ELIAS NAMES THE ICE', lines: [['ELIAS', 'Core sample nine. I\'m naming it Pickle. After my dog.'], ['SHAW', 'You can\'t name the samples, Elias.'], ['ELIAS', 'Pickle doesn\'t mind.']] },
    { p: V(40.5, 0.02, 36), title: 'TAPE 299 · THE HALL AT NIGHT', lines: [['DARREN', '(whispering) Two A.M. Spine camera. Listen.'], ['DARREN', '...You hear that? Like keys. Like somebody\'s got their keys out.'], ['DARREN', 'Nobody has keys on a spaceship, bro.']] },
  ]);
  await fadeIn(1.4);
  await line('DARREN', '(over the intercom) Case! Commons! Interview day! You\'re first, you\'re always first, you\'re the main character!', { kind: 'radio', auto: true });
  objective('Go to the commons', V(16, 0, 27), 'Darren');
  await reach(V(16, 0, 27), 2.5); objective('');
  await line('DARREN', 'Sit, sit. Window behind you. Gorgeous.', { auto: true });
  objective('Sit in the chair', chairP, 'chair');
  await use(chairP, 'Sit', { r: 1.3 }); objective('');
  seat(chairP, -PI / 2, true); look(headOf(darren), { dur: 1.5 });
  await line('DARREN', 'Tape three-oh-one. "The Things We Miss." State your name.');
  await line('CASE', 'Case Baker. Engineer. Coffee machine guy.');
  await line('DARREN', 'Case. What do you miss? From home. Anything.');
  await beat(1);
  await line('CASE', 'Honestly? Rain.');
  await line('CASE', 'I\'d give anything to sit on my porch and hear rain for ten minutes.');
  await beat(1.2);
  await line('DARREN', '...Bro. That\'s beautiful. That\'s the trailer.');
  await line('DARREN', 'Okay, do me a favor. You do the others. They talk to you different. They talk to me like I\'m the camera.');
  await line('CASE', 'You are the camera.');
  await line('DARREN', 'Exactly. Go. Ask \'em all the same thing. Bring it back.');
  stand();
  hear('pickup', 'Darren\'s camera, handed over', null, 0.5);
  meta('DARREN\'S CAMERA // ', 'TAPE 301 · THE THINGS WE MISS');
  go(darren, OS.cams);

  await tasks('Ask everybody what they miss', [
    { pos: forrest.root.position, label: 'Ask Forrest', run: async () => {
      hold(true);
      await line('FORREST', 'Is it on? Okay. Forrest Waldron. Navigation.');
      await line('FORREST', 'What do I miss?');
      await beat(1);
      await line('FORREST', 'My brother. He\'s probably taller than me now.');
      await line('FORREST', 'He sends me drawings. Of the ship. He gets it wrong on purpose, he puts a hot tub in it. I tell him it\'s accurate.');
      hold(false);
    } },
    { pos: joe.root.position, label: 'Ask Joe', run: async () => {
      hold(true); face(joe, G.player.pos);
      await line('JOE', 'Oh, we\'re doing this. Sure. Joe. The new guy. Three hundred days new.');
      await line('JOE', 'What do I miss.');
      await beat(1.2);
      await line('JOE', 'Having somewhere else to go when somebody pisses me off.');
      await line('CASE', 'Who\'s pissing you off?');
      await line('JOE', 'Nobody. Everybody. It\'s a figure of speech, big man.');
      await line('JOE', 'Turn that off now.');
      hold(false);
    } },
    { pos: mateo.root.position, label: 'Ask Mateo', run: async () => {
      hold(true); mateo.state = 'idle'; face(mateo, G.player.pos);
      await line('MATEO', 'You\'re doing the interviews. Right. It\'s today.');
      await line('MATEO', 'I miss being surprised.');
      await beat(1);
      await line('CASE', 'What does that mean?');
      await line('MATEO', 'You know when you open a present and you don\'t know what it is? I don\'t get that anymore.');
      await line('MATEO', 'I know what\'s in all the boxes, Case.');
      hold(false);
    } },
    { pos: elias.root.position, label: 'Ask Elias', run: async () => {
      hold(true); elias.state = 'idle'; face(elias, G.player.pos);
      await line('ELIAS', 'Me? I\'m not— okay. Okay. Elias. The ice.');
      await line('ELIAS', 'I miss my dog. Is that dumb? Her name is Pickle.');
      await line('ELIAS', 'Hey— did you come by the lab last night? Somebody left the door open. The sample lid was up.');
      await line('CASE', 'Wasn\'t me.');
      await line('ELIAS', 'It latches from the outside. That\'s all. That\'s fine. It was probably me.');
      hold(false);
    } },
  ]);

  // back to Darren. He doesn't get asked. So you ask him.
  objective('Take the tape back to Darren', OS.cams, 'camera room');
  darren.root.position.copy(V(51.4, 0, 49.7)); darren.root.rotation.y = PI; darren.state = 'type';
  await use(OS.cams, 'Give it back', { r: 2.4 }); objective('');
  hold(true); face(darren, G.player.pos); darren.state = 'idle';
  await line('DARREN', 'Gimme gimme. Did Joe do it? Joe never does it.');
  await line('CASE', 'He did it. Your turn.');
  await line('DARREN', 'Nah, I\'m behind the camera, that\'s the—');
  const q = await decide('Darren is trying to take the camera back.', ['Keep it on him. "What do you miss, Darren?"', 'Give it back. "Fine. Your loss."']);
  if (q === 0) {
    await line('CASE', 'What do you miss, Darren?');
    await beat(1.5);
    await line('DARREN', '...Being sure.');
    await line('DARREN', 'Being sure somebody\'s going to remember I was here. Back home it\'s easy, you just go outside and somebody sees you.');
    await line('DARREN', 'Out here, if you stop filming, it\'s like you didn\'t happen.');
    F.askedDarren = true; keep();
  } else await line('DARREN', 'My loss. Exactly. Behind the camera, bro. That\'s where I live.');
  hold(false);
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 301');

  // the lab: Elias wants the lid looked at
  await line('ELIAS', '(intercom) Case? Sorry. Could you look at the containment latch? When you have a second. It keeps... being open.', { kind: 'radio', auto: true });
  objective('Look at the containment latch (research)', V(12, 0, 49.8), 'research');
  await use(V(12, 0, 49.8), 'Look at the latch', { r: 1.8 }); objective('');
  hold(true); go(elias, V(14.5, 0, 45), { face: PI / 2 });
  look(S.cont.root.position.clone().setY(1.2), { dur: 1.4 });
  await line('ELIAS', 'It latches from the outside. There\'s no handle on the inside. Why would there be? It\'s ice.');
  await line('CASE', 'Let me see.');
  hold(false); await use(V(12, 0, 49.8), 'Take the latch cover off', { r: 1.8, hold: 1.4 }); hear('clank', 'the latch cover coming off', S.cont.root.position, 0.5);
  hold(true);
  await beat(0.8);
  hear('click', 'the latch snapping shut', S.cont.root.position, 0.6);
  await line('CASE', 'Spring\'s fine. Latch is fine.');
  look(S.cont.root.position.clone().setY(1.5), { dur: 1.6, speed: 1.4 });
  await beat(1.2);
  await line('CASE', 'There\'s scratches. On the inside of the lid.');
  await line('ELIAS', 'From the drill. Probably. The coring drill.', { look: false });
  await line('CASE', 'Probably.');
  await line('ELIAS', 'Don\'t tell Shaw I let you in here. She\'ll make me fill out a form.');
  F.latch = true; keep();
  hold(false);

  // the evening: small things that are slightly wrong. Nobody points them out.
  objective('Get some coffee', OS.coffee, 'galley');
  const mug = new THREE.Group(); box(mug, 0.09, 0.1, 0.09, stdM(0xe8c030), 0, 0.05, 0); mug.position.set(17.1, 0.95, 15.6); G.world.add(mug);
  await use(V(16.5, 0, 16.9), 'Pour a cup', { r: 1.7 }); objective('');
  hold(true); look(mug.position, { dur: 1.6 });
  await line('CASE', 'Somebody already poured me one.');
  await line('CASE', 'Still hot.');
  hold(false);
  S.boardPhoto.material.map = photoTex(1); S.boardPhoto.material.needsUpdate = true;
  objective('Go to bed', S.q.case.center, 'BAKER');
  await reach(S.q.case.center, 1.8); objective('');
  // 02:40: keys, somewhere on a ship where nobody has keys
  S.setMood('night'); hold(true); room.lamp.userData.on(false); await fadeOut(1.2);
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 301 · 02:40');
  for (const a of [forrest, joe, mateo, elias, darren]) { if (a.nav) a.nav.path = null; a.root.visible = false; }
  setup(S.q.case.center, PI); await fadeIn(1.6);
  await beat(1.5);
  hear('jingle', 'keys. A bunch of keys, jingling, somewhere down the hall', V(40.5, 1.4, 40), 0.5);
  await line('CASE', '(whispering) ...Who has keys?', { auto: true });
  G.player.setFlashlight(true);
  objective('Find the sound', V(40.5, 0, 44), 'the hall');
  await reach(V(40.5, 0, 44), 3); objective('');
  await beat(1);
  hear('jingle', 'the keys again. Further down. Toward the pod bay.', V(40.5, 1.4, 62), 0.45);
  objective('Follow it', V(40.5, 0, 63), 'pod bay');
  await reach(V(40.5, 0, 63), 3); objective('');
  S.st.clamp.set(false);
  hold(true); look(S.st.clamp.g.position.clone().setY(1.6), { dur: 1.6 });
  await line('CASE', '(whispering) Clamp B. Open. I greased it. I watched it lock.');
  await beat(1.2);
  look(V(49.5, 1.9, 67.5), { dur: 1.8, speed: 1.3 });
  if (F.knock === 0) {
    hear('door', 'two knocks, from inside pod two. Like before.', V(49.5, 1.6, 67.5), 0.7); G.fumble(0.4); await beat(0.5); hear('door', '', V(49.5, 1.6, 67.5), 0.7);
    await beat(2);
    await line('CASE', '(whispering) I\'m not knocking back.');
  } else if (F.knock === 1) {
    await beat(1.5);
    await line('CASE?', '(from inside the pod, very quiet, in Case\'s voice) ...Hello?', { look: false });
    await beat(2);
    await line('CASE', '(whispering) No.');
  } else {
    hear('whoosh', 'pod two\'s hatch, sighing open. By itself.', V(49.5, 1.4, 67.5), 0.6);
    await beat(2.5);
    await line('CASE', '(whispering) I closed that. Day one-twelve. I closed that.');
  }
  hear('ping', 'a soft tap on the window under the pods', V(40.5, 0.5, 73), 0.5);
  look(V(40.5, 0.3, 73.5), { dur: 2.2, speed: 1.4 });
  await beat(3);
  await line('CASE', '(whispering) ...Hull\'s cooling down. That\'s all that is.');
  hold(false);
  objective('Go back to bed', S.q.case.center, 'BAKER');
  await reach(S.q.case.center, 1.8); objective('');
  G.player.setFlashlight(false); room.lamp.userData.on(true); hear('click', 'the lamp clicks on', null, 0.5);
  hold(true); look(room.cal.getWorldPosition(new THREE.Vector3()), { dur: 1.8 });
  await beat(1.2);
  await line('CASE', 'I didn\'t cross that one off yet.');
  await beat(0.8);
  await line('CASE', 'That\'s my handwriting.');
  room.cal.material.map = calTex(29, 'JUNE 2012'); room.cal.material.needsUpdate = true;
  hold(false);
  // a message in the inbox: from him
  await beat(1.4); hear('beep', 'a message on Case\'s terminal');
  objective('Check the message', room.desk.position, 'desk');
  await use(room.desk.position.clone().setY(0), 'Play it', { r: 2 }); objective('');
  hold(true);
  await line('TERMINAL', 'One message. From: BAKER, C. Received: day 318, 07:30.', { kind: 'sys' });
  await line('CASE', 'Day three-eighteen is in seventeen days.');
  hear('glitch', 'static', null, 0.5); await beat(1);
  await line('"CASE"', '(his own voice, out of breath) ...is this— is it recording? Case. It\'s me. It\'s you. Listen.');
  if (F.knock === 0) await line('"CASE"', 'Pod two. When it knocks... don\'t knock back. It\'s counting.');
  else if (F.knock === 1) await line('"CASE"', 'Pod two. You said hello to it. Don\'t ever do that again. It learns the words.');
  else if (F.knock === 2) await line('"CASE"', 'You opened pod two. I know. I opened it too. You\'re going to keep opening it.');
  if ((F.packed || []).includes('seeds')) await line('"CASE"', 'And the sunflower on your desk. It\'s going to bloom on day four-forty. Don\'t look at it that night.');
  await line('"CASE"', 'Whatever he tells you, don\'t leave them.');
  hear('glitch', 'the message ends', null, 0.4);
  await beat(2.5);
  room.lamp.userData.on(false); hear('click', 'the lamp clicks off');
  await beat(1.5);
  stand(); await fadeOut(2.2);
}

// ============================================================ CHAPTER 4 · THE GREAT RED SPOT
async function ch4() {
  await chapter(4, 'THE GREAT RED SPOT', 'Day 424 · Jupiter orbit insertion');
  clearWorld(); const S = o9World('jupiter', { photo: 0 });
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 424');
  caseRoom(S, 28, 'OCTOBER 2012');
  // the window shutter, still down
  const shut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 18.2), stdM(0x4a4e54, { metalness: 0.5, roughness: 0.5 })); shut.position.set(9.06, 1.4, 27); G.world.add(shut);
  const darren = person('darren', V(14, 0, 22), -PI / 2, 'film');
  const forrest = person('forest', V(14, 0, 25), -PI / 2, 'idle', { who: 'FORREST' });
  const mateo = person('matteo', V(13, 0, 30), -PI / 2, 'idle');
  const joe = person('joe', V(16, 0, 33), -PI / 2, 'idle');
  const shaw = person('pratt', V(18, 0, 28), -PI / 2, 'idle', { who: 'SHAW' });
  const elias = person('mercer', V(17, 0, 23.5), -PI / 2, 'idle', { who: 'ELIAS' });
  setup(V(19.5, 0, 27), PI / 2); A.loop('hum', true);
  tapes([
    { p: V(46, 0.02, 4), title: 'TAPE 400 · COUNTDOWN TO JUPITER', lines: [['DARREN', 'Twenty-four hours to Jupiter. Everybody say what you want to see.'], ['CASE', 'The storm.'], ['JOE', 'The way home.'], ['MATEO', 'I\'ve seen it.']] },
    { p: V(66, 0.02, 29), title: 'TAPE 333 · JOE ON THE PHONE', lines: [['JOE', '(through a door) ...no. No, they\'re good people. Every one of them.'], ['JOE', '...I know what the instructions say. I can read.'], ['DARREN', '(whispering) Who\'s he talking to? The link\'s been down all night.']] },
  ]);
  // ---- the insertion burn: if they miss it, they don't stop. They just keep going.
  const home = [darren, forrest, mateo, joe, shaw, elias].map((a) => [a, a.root.position.clone(), a.root.rotation.y, a.state]);
  const put = (a, p, ry, st) => { a.root.position.copy(p); a.root.rotation.y = ry; a.state = st; };
  put(forrest, OS.pilot, PI, 'pilot'); put(darren, OS.copilot, PI, 'pilot'); put(mateo, S.seatR.position, PI, 'sit');
  put(joe, SEATS.n1.p, SEATS.n1.ry, 'sit'); put(shaw, SEATS.s1.p, SEATS.s1.ry, 'sit'); put(elias, SEATS.s3.p, SEATS.s3.ry, 'sit');
  put(joe, V(60, 0, 37), 0, 'idle');   // in his room, back to the door, on a dead link
  setup(V(40.5, 0, 10.5), 0);
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 424 · BURN T-10:00');
  await fadeIn(1.4);
  await line('FORREST', 'Jupiter orbit insertion in ten minutes. This is the one, everybody. If we miss this burn, we don\'t stop. We just keep going.', { auto: true });
  await line('DARREN', 'Why would you SAY that?', { auto: true });
  await line('FORREST', 'Headcount. Joe\'s not answering his radio. Case, go get him. Everybody\'s strapped in for this one.', { auto: true });
  objective('Get Joe (his room, quarters hall)', V(61.5, 0, 31.5), 'Joe');
  await reach(V(61.5, 0, 31.5), 2.2); objective('');
  hold(true); look(headOf(joe), { dur: 1.4 });
  A.musicIntensity(0.25);
  await line('JOE', '(low, into a handset) No. I\'m telling you, they\'re good people. Every one of them.', { look: false });
  await line('JOE', '...I know what it says. I can read. "The engineer is the priority return." I read it.', { look: false });
  await line('JOE', '...And the rest of them? ...Secondary. Right. Secondary.', { look: false });
  const jc = await decide('Joe has his back to you. He doesn\'t know you\'re there.', ['Knock on the door frame.', 'Keep listening.', 'Back off and radio Forrest.']);
  F.joeCall = jc; keep();
  if (jc === 0) {
    hear('door', 'two knocks on the door frame', V(61.5, 1.4, 32.5), 0.6);
    await line('JOE', '(into the handset, not turning) ...Gotta go.', { look: false });
    face(joe, G.player.pos); await beat(0.6);
    await line('JOE', 'Big man! Burn time, right? Let\'s go see a planet.');
  } else if (jc === 1) {
    await line('JOE', 'The kid knows. Algo. He looks at me like he\'s already seen the ending.', { look: false });
    await beat(1.6);
    await line('JOE', '...Hang on.', { look: false });
    await beat(1.2);
    face(joe, G.player.pos); await beat(1.4);
    await line('JOE', 'How long you been standing there?');
    await line('CASE', 'Forrest wants a headcount.');
    await beat(0.8);
    await line('JOE', 'Then let\'s go get counted.');
  } else {
    await line('CASE', '(radio, whispering) Forrest. Joe\'s on the link. He\'s talking to somebody.', { kind: 'radio' });
    await line('FORREST', '(radio) The link\'s been down since day four hundred, Case.', { kind: 'radio' });
    await line('FORREST', '(radio) ...Just bring him.', { kind: 'radio' });
    face(joe, G.player.pos); await beat(0.6);
    await line('JOE', 'Oh hey. Didn\'t hear you there.');
  }
  hold(false); A.musicIntensity(0.1);
  await fadeOut(1.2);
  put(joe, SEATS.n1.p, SEATS.n1.ry, 'sit');
  setup(S.seatL.position, 0);
  await fadeIn(1.0);
  seat(S.seatL.position, 0, true); look(V(40.5, 1.6, 0), { dur: 1.2 });
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 424 · BURN T-00:30');
  await line('FORREST', 'Thirty seconds. Case, coolant is yours. Keep it in the green the whole burn, or the engine shuts itself off.');
  await line('JOE', '(radio, from the commons) Love you guys. Just saying. In case.', { kind: 'radio' });
  await line('DARREN', 'Don\'t say "in case"!');
  await line('FORREST', 'Ignition in three. Two. One.');
  hear('rumble', 'the main engine lighting, the whole ship groaning'); A.loop('rumble', true);
  const shake = () => { G.shake = Math.max(G.shake, 0.3); }; G.updaters.push(shake);
  await gauge('HOLD COOLANT PRESSURE DURING THE BURN', { band: [0.48, 0.72], need: 9, wobble: 0.3, hint: 'The engine is shaking the needle. Hold and release to keep it in the green.' });
  G.updaters.splice(G.updaters.indexOf(shake), 1); A.loop('rumble', false); G.shake = 0.5;
  hear('whoosh', 'the engine cutting out. The ship goes quiet.');
  await beat(2);
  await line('FORREST', 'Engine cutoff. Checking. ...Checking.');
  await beat(2);
  await line('FORREST', 'Insertion burn complete. We\'re in orbit. We are in orbit around Jupiter.');
  await line('DARREN', 'WE\'RE AT JUPITER! Case! The coolant guy! Everybody to the commons! The window!');
  stand(); await fadeOut(1.4);
  for (const [a, p, ry, st] of home) put(a, p, ry, st);
  setup(V(19.5, 0, 27), PI / 2);
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 424');
  await fadeIn(1.4);
  await line('DARREN', 'Open it. Open it open it open it.', { auto: true });
  objective('Open the shutter', V(12, 0, 34), 'switch');
  const sw = new THREE.Group(); box(sw, 0.2, 0.3, 0.06, stdM(0xc8a020), 0, 1.3, 0); sw.position.set(9.3, 0, 34.5); sw.rotation.y = PI / 2; G.world.add(sw);
  await use(V(10.4, 0, 34.5), 'Open the shutter', { r: 1.6, hold: 1.2 }); objective('');
  hold(true); A.bgm('dream'); A.musicIntensity(0.3);
  hear('creak', 'the shutter rolling up');
  look(V(0, 3, 27), { speed: 1.4, dur: 6 });
  await tween(7, (k) => { shut.position.y = 1.4 + k * 2.9; }, ease.inOut);
  shut.visible = false;
  await beat(2);
  await line('DARREN', '...');
  await beat(1.5);
  await line('DARREN', 'Bro.');
  await line('ELIAS', 'Oh my God.');
  await line('FORREST', 'The Great Red Spot. It\'s bigger than Earth. That storm is bigger than the whole Earth.');
  await line('MATEO', '(quietly) It\'s the same. It\'s exactly the same.');
  await line('JOE', 'Okay. Okay, that\'s something. I\'ll give you that one.');
  await line('SHAW', 'Mr. Watkins, are you crying?');
  await line('DARREN', 'Leave me alone, I\'m documenting.');
  const c = await decide('Everyone is at the window.', ['"Ten minutes of rain. That\'s what that is. The biggest storm there is."', 'Say nothing. Just look at it.', '"Darren. Get everybody in. Photo."']);
  F.redSpot = c; keep();
  if (c === 0) { await line('CASE', 'Ten minutes of rain. That\'s what that is. The biggest storm there is.'); await line('MATEO', 'You\'d like it. Down there. It never stops.'); }
  else if (c === 2) { await line('CASE', 'Darren. Get everybody in. Photo.'); await line('DARREN', 'Already rolling, big man. Everybody squeeze in!'); hear('click', 'a camera shutter'); }
  else await beat(4);
  if (F.joeCall === 1) {
    look(headOf(joe), { dur: 1.2 });
    await line('JOE', '(quietly, next to you, smiling at the window) We\'re good. Right, big man?');
    await beat(1.2);
    await line('CASE', '...We\'re good.');
    await line('JOE', 'Good. Secondary\'s a dumb word anyway.');
  } else if (F.joeCall === 2) {
    look(headOf(forrest), { dur: 1.2 });
    await line('FORREST', '(quietly) The link\'s dead, Case. I checked it twice after you called. Nobody was on it.');
    await line('FORREST', '...So who was he talking to?');
  }
  hold(false); A.bgm(null); A.musicIntensity(0.1);
  await beat(2);
  // the Europa array has been listening the whole way in
  hear('beep', 'a chime from the comms room', OS.comms, 0.8);
  await line('ELIAS', 'Mateo. The array\'s got something. Europa\'s talking.', { auto: true });
  go(mateo, V(74, 0, 38)); go(elias, V(77, 0, 36)); await beat(1);
  go(forrest, V(72, 0, 34.5)); go(joe, V(79, 0, 34)); go(darren, V(75, 0, 34)); go(shaw, V(71.5, 0, 37));
  objective('Go to the comms room', V(73, 0, 35), 'comms');
  await reach(V(73, 0, 35), 3); await waitFor(() => !mateo.nav.path);
  objective('');
  hold(true); look(S.commsConsole.position.clone().setY(1.2), { dur: 1.5 });
  await line('MATEO', 'Same frequency as two thousand six. Hydrogen line. It\'s structured. It\'s... voices.');
  await line('ELIAS', 'Playing it. Nobody breathe.');
  hear('glitch', 'the speaker hissing', OS.comms, 0.6); await beat(1.5);
  // their own voices. Things they've said.
  await line('"DARREN"', 'Nobody forgets this. Promise me.');
  await line('"CASE"', 'Give me ten minutes. I\'ll figure something out.');
  await line('DARREN', 'That\'s— that\'s me. That\'s my voice. That\'s from the van.');
  await line('"FORREST"', 'My brother. He\'s probably taller than me now.');
  await line('FORREST', 'I said that. I said that six weeks ago, on Darren\'s tape.');
  await line('MATEO', 'It\'s not done.');
  // and then things nobody has said yet
  await line('"FORREST"', 'Open the door. OPEN THE DOOR!');
  await line('"JOE"', 'That\'s not him! Look at it! That\'s not him!');
  A.loop('alarm', true); hear('alarm', 'an alarm, inside the recording', OS.comms, 0.4);
  await line('"DARREN"', 'Case? CASE?');
  hear('glitch', 'a scream, inside the recording', OS.comms, 0.9); G.fumble(0.6);
  await beat(0.6);
  await line('JOE', 'Turn it off.');
  await line('ELIAS', 'I— we should log the full—');
  await line('JOE', 'TURN IT OFF. NOW.');
  A.loop('alarm', false); hear('click', 'the speaker cuts out');
  await beat(1.6);
  await line('SHAW', 'Joe.');
  await line('JOE', 'I\'ve heard something similar. Before. That\'s all. We don\'t play it again.');
  await line('FORREST', 'Similar to what?');
  await beat(2);
  go(joe, V(61.5, 0, 35.5));
  await line('FORREST', 'Joe. Similar to WHAT?', { auto: true });
  await waitFor(() => !joe.nav.path || !seen(joe.root.position));
  await beat(1.2); hear('door', 'Joe\'s door shutting', V(61.5, 1, 31), 0.8);
  await beat(1.5);
  await line('MATEO', '(to Case, quietly) It always stops there. Right there.');
  hold(false); await fadeOut(2.2);
}

// ============================================================ CHAPTER 5 · SOMETHING IN THE GLASS (Darren)
// you sit at the camera wall and flick through the feeds; the camera you're holding becomes the one you're watching
const FEEDS = [
  ['CAM 1 · COCKPIT', V(37, 2.5, 10.5), V(40.5, 0.6, 3)],
  ['CAM 2 · SPINE NORTH', V(40.5, 2.6, 16.5), V(40.5, 0.6, 30)],
  ['CAM 3 · COMMONS', V(34.5, 2.6, 17), V(20, 0.4, 30)],
  ['CAM 4 · QUARTERS HALL', V(43, 2.6, 28.5), V(80, 0.6, 27)],
  ['CAM 5 · SPINE SOUTH', V(40.5, 2.6, 40), V(40.5, 0.6, 54)],
  ['CAM 6 · MEDICAL', V(35, 2.6, 43.5), V(25, 0.4, 50)],
  ['CAM 7 · RESEARCH', V(17, 2.5, 43.5), V(8, 0.2, 50)],
  ['CAM 8 · POD BAY', V(26, 3, 61), V(32, 0.8, 67)],
];
function feedView() {
  const el = document.createElement('div'); el.id = 'cctv';
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;font:14px monospace;color:#b8ffc8;text-shadow:0 0 4px #4f8;display:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 2px,transparent 2px 4px)';
  el.innerHTML = '<div id="cctvT" style="position:absolute;left:3vw;top:3vh"></div><div id="cctvC" style="position:absolute;right:3vw;top:3vh"></div><div style="position:absolute;left:3vw;bottom:4vh;opacity:.8">E / SPACE / TAP: next camera</div>';
  document.body.appendChild(el);
  const v = { on: false, i: 0, el, clock: '03:12:40', static: 0 };
  const stop = (dt) => {
    if (!v.on) return;
    const f = FEEDS[v.i]; G.camera.position.copy(f[1]); G.camera.lookAt(f[2]);
    document.getElementById('cctvT').textContent = f[0];
    document.getElementById('cctvC').textContent = 'DAY 431  ' + v.clock;
    if (v.static > 0) { v.static -= dt; G.glitchT = Math.max(G.glitchT || 0, 0.3); }
  };
  G.updaters.push(stop);
  v.show = (on) => { v.on = on; el.style.display = on ? 'block' : 'none'; };
  v.kill = () => { v.show(false); el.remove(); const k = G.updaters.indexOf(stop); if (k >= 0) G.updaters.splice(k, 1); };
  return v;
}
// flick to the next feed when you press; resolves when you reach feed `want`
async function flickTo(v, want, onEach) {
  const st = { prevL: true };
  while (v.i !== want) {
    await waitFor(() => actPressed(st) || G.skipping);
    v.i = (v.i + 1) % FEEDS.length; hear('click', '', null, 0.3); v.static = 0.15;
    if (onEach) await onEach(v.i);
    if (G.skipping) v.i = want;
  }
}
async function ch5() {
  await chapter(5, 'SOMETHING IN THE GLASS', 'Day 431 · night watch');
  clearWorld(); const S = o9World('jupiter', { photo: 0 }); S.setMood('night');
  await pov('darren');
  meta('DARREN\'S CAMERA // ', 'DAY 431 · NIGHT WATCH');
  const forrest = person('forest', V(46, 0, 20), PI, 'sit', { who: 'FORREST' }); forrest.state = 'huddle';
  const elias = person('mercer', V(9, 0, 49), PI / 2, 'type', { who: 'ELIAS' });
  const joeA = person('joe', V(39.6, 0, 22), 0, 'walk', { who: 'JOE' });
  setup(V(52.5, 0, 50.5), 0); A.loop('hum', true); A.musicIntensity(0.06); feeds(S, 'grid');
  await fadeIn(1.4);
  await line('DARREN', 'Night watch, day four-thirty-one. Everybody\'s asleep. Except me. And Elias, he never sleeps. Weird dude. Love him.', { auto: true });
  objective('Sit at the camera desk', V(52.5, 0, 49.6), 'desk');
  await use(V(52.5, 0, 49.6), 'Sit down', { r: 1.4 }); objective('');
  seat(V(52.5, 0, 49.6), 0, true);
  const v = feedView();
  await line('DARREN', 'Okay. Rounds. Every camera, every hour, say "clear" so future me knows I did it.');
  // a whole round: every camera, one comment each
  const round = async (lines) => { v.i = 0; v.static = 0.2; await line('DARREN', lines[0], { auto: true }); for (let i = 1; i < FEEDS.length; i++) { await flickTo(v, i); if (lines[i]) await line('DARREN', lines[i], { auto: true }); } };
  const back = async (clock) => {
    objective('Back to the camera desk', V(52.5, 0, 49.6), 'desk');
    await use(V(52.5, 0, 49.6), 'Sit down', { r: 1.4 }); objective('');
    seat(V(52.5, 0, 49.6), 0, true); v.clock = clock; v.show(true);
  };
  const shaw = person('pratt', V(24, 0, 47), PI / 2, 'idle', { who: 'SHAW' });
  v.clock = '23:00:04'; v.show(true);
  await round(['Eleven o\'clock. Cam one, cockpit. Clear. Forrest left his pen on the dash again.', 'Cam two, spine north. Clear.', 'Cam three, commons. Clear. Somebody left a mug. Case. It\'s always Case.', 'Cam four, quarters. All doors shut. Joe\'s light is on.', 'Cam five, spine south. Clear.', 'Cam six, medical. Dr. Shaw doing inventory at eleven at night. Nerd.', 'Cam seven, research. Elias. Talking to the ice. Love that guy.', 'Cam eight, pod bay. Clear. Eleven o\'clock: clear.']);
  v.show(false); stand();
  await line('DARREN', 'Snack run. Future me, I\'m going to the galley. Nothing happens while I\'m gone. Okay? Okay.', { auto: true });
  go(shaw, V(19, 0, 17.4), { face: PI });
  objective('Get a snack from the galley', V(21, 0, 17.4), 'galley');
  await use(V(21, 0, 17.4), 'Grab a pudding cup', { r: 1.8 }); objective('');
  hold(true); look(headOf(shaw), { dur: 1.2 });
  await line('SHAW', 'Can\'t sleep, Mr. Watkins?');
  await line('DARREN', 'Night watch. You?');
  await line('SHAW', 'Tea. Don\'t tell Mr. Baker I\'m using the good kettle.');
  await line('SHAW', 'You film all of us. All night.');
  await line('DARREN', 'Every camera, every hour.');
  await line('SHAW', 'Then you\'ll have seen Mr. Bartolozzi walking. At night. He doesn\'t sleep much, I think.');
  await line('DARREN', '...No? I haven\'t seen that.');
  await line('SHAW', 'Hm.');
  await line('SHAW', 'Goodnight, Mr. Watkins.');
  go(shaw, V(25, 0, 47.5), { face: PI / 2 });
  hold(false);
  await back('01:00:11');
  S.st.clamp.set(false);
  const blink = () => { S.st.clamp.set(Math.sin(G.gameTime * 6) > 0 ? false : 'warn'); }; G.updaters.push(blink);
  v.i = 3; v.static = 0.2;
  await line('DARREN', 'One A.M. Cam four. Joe\'s light is off now. Skipping to eight, nothing ever happens in between.', { auto: true });
  await flickTo(v, 7);
  await line('DARREN', 'Cam eight... pod two\'s clamp light is blinking. That\'s a Case problem. Writing it down for Case.', { auto: true });
  hear('door', 'a door opening and shutting on its own, on the feed', null, 0.3);
  v.i = 1; v.static = 0.3; await beat(0.8);
  await line('DARREN', 'Cam two. That door just cycled. Nobody\'s there.', { auto: true });
  await line('DARREN', 'Motion sensor. Probably. Ships do stuff.', { auto: true });
  G.updaters.splice(G.updaters.indexOf(blink), 1); S.st.clamp.set('warn');
  await beat(1.5);
  // 02:00. Somebody is sitting on the floor of the pod bay, in front of pod two.
  v.clock = '02:00:02';
  const cam8 = FEEDS[7][2].clone(); FEEDS[7][2].set(44, 0.8, 67);
  const twin = person('case', V(49.5, 0, 65.6), PI, 'huddle', { who: 'NOBODY' }); twin.uncanny = true;
  v.i = 7; v.static = 0.4; await beat(1.4);
  await line('DARREN', 'Two A.M. Cam eight. ...Who\'s that?', { auto: true });
  await line('DARREN', 'Case? Bro, it\'s two in the morning. Why are you sitting on the floor?', { auto: true });
  await line('DARREN', '(radio) Case. Case, you up? What are you doing in the pod bay?', { kind: 'radio', auto: true });
  await beat(2);
  await line('CASE', '(radio, half asleep) ...Darren? I\'m in bed, man. What time is it?', { kind: 'radio', look: false, auto: true });
  await beat(1.2);
  twin.lookTarget = FEEDS[7][1].clone(); twin._lookIsMe = false;
  A.musicIntensity(0.35); await beat(2.2);
  await line('DARREN', '(whispering) It\'s looking at the camera.', { auto: true });
  G.fumble(1); hear('glitch', 'the feed tearing into static', null, 0.6); v.static = 0.8; await beat(0.5);
  gone(twin); await beat(1.2);
  FEEDS[7][2].copy(cam8); A.musicIntensity(0.1);
  await line('DARREN', 'Case is in bed. Case is in bed. Future me: Case. Is. In bed.', { auto: true });
  F.sawTwin = true; keep();
  // one of his tapes, on the floor of the spine. He didn't put it there.
  const tp = tapeMesh(); tp.position.set(40.5, 0.02, 52); G.world.add(tp);
  v.i = 4; v.static = 0.2; await beat(0.8);
  await line('DARREN', 'Wait. Cam five. Is that one of my tapes? On the floor?', { auto: true });
  v.show(false); stand();
  objective('Get the tape (spine, south end)', V(40.5, 0, 52), 'tape');
  await use(V(40.5, 0, 52), 'Pick it up', { r: 1.5 }); objective('');
  tp.visible = false; hold(true);
  await line('DARREN', '"Tape four-three-one." That\'s tonight. I haven\'t labeled tonight yet.');
  await playTape({ title: 'TAPE 431 · (no label)', keepHold: true, shot: { eye: V(40.1, 0.3, 47), look: V(40.5, 1.1, 56) },
    lines: [['"DARREN"', '(on the tape, whispering, the camera lying on the floor) Nope. Nope. I\'m not here. I\'m a chair.']],
    after: async () => { hear('door', 'on the tape: a knock on a door, at the end of the hall', null, 0.5); await beat(0.5); hear('door', '', null, 0.5); await beat(1.5); } });
  await line('DARREN', 'I never said that.');
  await line('DARREN', 'I never said that, future me. Write that down. I never said that.');
  hold(false);
  await back('03:12:40');
  forrest.state = 'huddle';
  v.i = 0;
  await line('DARREN', 'Cam one. Cockpit. Clear.');
  await flickTo(v, 2, async (i) => { if (i === 1) await line('DARREN', 'Spine. Clear. Boring. Beautiful.', { auto: true }); });
  await line('DARREN', 'Commons. Clear. Somebody left a mug out. Case. It\'s always Case.', { auto: true });
  // Joe, walking the quarters hall at 3 a.m.
  joeA.root.position.set(48, 0, 27.5); joeA.root.rotation.y = PI / 2; go(joeA, V(66, 0, 27.5), { speed: 0.9 });
  await flickTo(v, 3);
  hear('step', 'footsteps on the feed', null, 0.2);
  await line('DARREN', 'Cam four. Quarters... Joe. What are you doing up, Joe.', { auto: true });
  v.clock = '03:14:07';
  await flickTo(v, 6, async (i) => { if (i === 4) await line('DARREN', 'Spine south. Clear.', { auto: true }); if (i === 5) await line('DARREN', 'Medical. Clear.', { auto: true }); });
  // ...and Joe in research. Same second.
  const joeB = person('joe', V(11, 0, 47.5), PI / 2, 'idle', { who: 'JOE ' });
  elias.state = 'type';
  await beat(1.2);
  await line('DARREN', 'Research. Elias, working. And— Joe?');
  await line('DARREN', 'Wait. Wait wait wait.');
  hold(true);
  const st = { prevL: true }; objective('Check cam four again');
  await waitFor(() => actPressed(st) || G.skipping); v.i = 3; v.static = 0.2; hear('click', '', null, 0.3); objective('');
  joeA.nav.path = null; joeA.state = 'idle'; joeA.root.position.set(60, 0, 27.5);
  await line('DARREN', 'Joe. In the hall. Three-fourteen and seven.');
  objective('Check cam seven'); await waitFor(() => actPressed(st) || G.skipping); v.i = 6; v.static = 0.2; objective('');
  await line('DARREN', 'Joe. In research. Three-fourteen and seven.');
  await line('DARREN', 'Same. Same second.');
  // both of them look up at the lens
  joeB.lookTarget = FEEDS[6][1]; await beat(1.2);
  objective('Cam four'); await waitFor(() => actPressed(st) || G.skipping); v.i = 3; objective('');
  joeA.lookTarget = FEEDS[3][1]; joeA.root.rotation.y = -PI / 2;
  await beat(1.6);
  await line('DARREN', 'He\'s looking at me. Why is he looking at me.');
  await line('DARREN', '(radio, whispering) Joe. Joe, it\'s Darren. Where are you right now?', { look: false });
  joeA.talk = 1.6; await line('JOE', '(radio) Hallway. Couldn\'t sleep. Why?', { kind: 'radio' });
  objective('Cam seven'); await waitFor(() => actPressed(st) || G.skipping); v.i = 6; objective('');
  await beat(0.4); v.static = 1.4; hear('glitch', 'the feed tearing', null, 0.6); await beat(1.4);
  gone(joeB);
  v.show(false); stand(); hold(true);
  // footsteps outside the camera room door. A knock. Then nothing.
  await beat(1);
  hear('step', 'footsteps outside the door', V(42, 1, 48), 0.6); await beat(1.2); hear('step', '', V(42, 1, 48), 0.6);
  look(V(42, 1.5, 48), { speed: 2, dur: 3 });
  await beat(1.4); hear('door', 'a knock at the camera room door', V(42, 1, 48), 0.8); await beat(0.6); hear('door', '', V(42, 1, 48), 0.8);
  await line('DARREN', '(whispering) Nope. Nope. I\'m not here. I\'m a chair.');
  await beat(3);
  hear('step', 'footsteps walking away', V(40, 1, 56), 0.4);
  await beat(2);
  // back to the screen: research
  elias.root.visible = false;
  const body = person('mercer', V(10, 0, 47), PI / 2, 'idle', { who: 'ELIAS ' }); layDown(body, V(10, 0, 47), 0.4);
  G.player.crouch = true; v.show(true); v.i = 6;
  await beat(1.6);
  await line('DARREN', 'Elias?');
  await line('DARREN', 'ELIAS!');
  v.show(false); stand();
  hear('heartbeat', 'Darren\'s heart pounding', null, 0.6);
  objective('Get to research', OS.research, 'research');
  A.musicIntensity(0.4);
  await reach(V(40.5, 0, 46.5), 3);
  // Joe is already there. (Placed while both doors between you and him are still shut.)
  joeA.nav.path = null; joeA.root.position.set(12, 0, 46); joeA.state = 'kneel'; joeA.root.rotation.y = -PI / 2; joeA.lookTarget = null;
  await reach(V(17, 0, 46.5), 3); objective('');
  hold(true); look(body.root.position.clone().setY(0.3), { dur: 2 });
  await beat(1.4);
  await line('JOE', 'Don\'t— Darren. Don\'t come in.');
  await line('DARREN', 'Is he— Joe, is he—');
  await line('JOE', 'I found him like this. I just got here. I came from the hall, you saw me, you saw me on the camera, right?');
  await line('DARREN', 'I saw you in the hall.');
  await beat(1);
  await line('DARREN', 'I saw you here too.');
  joeA.state = 'idle'; face(joeA, G.player.pos); look(headOf(joeA), { dur: 2 });
  await beat(1.5);
  await line('JOE', 'Go get Shaw.');
  hold(false); A.musicIntensity(0.1);
  await fadeOut(2);

  // morning: the evaluation. Darren films it, because Darren films everything.
  v.kill(); S.setMood('normal'); meta('DARREN\'S CAMERA // ', 'DAY 432 · MEDICAL');
  gone(forrest);
  if (shaw.nav) { shaw.nav.path = null; shaw.nav.res = null; } shaw.root.position.set(25, 0, 47.5); shaw.root.rotation.y = PI / 2; shaw.state = 'idle';
  joeA.root.position.set(28.5, 0, 48); joeA.root.rotation.y = -PI / 2; joeA.state = 'sit';
  body.root.visible = false; joeA.nav.path = null;
  setup(V(33.5, 0, 44.5), PI / 2 + 0.6); hold(true);
  await fadeIn(1.4);
  look(headOf(joeA), { dur: 2 });
  await line('SHAW', 'For the record. Day four-thirty-two. Behavioral evaluation of J. Bartolozzi, requested by the crew.');
  await line('SHAW', 'Elias Mercer died between three and three-twenty. Blunt trauma. You were the first one with him.');
  await line('JOE', 'I was the first one there. That\'s different.');
  await line('SHAW', 'Mr. Watkins says the research camera showed you in the room before you could have reached it.');
  await line('JOE', 'Mr. Watkins was alone at three in the morning watching sixteen TVs.');
  await line('SHAW', 'What were you doing in the hall, Joe?');
  await beat(1.5);
  await line('JOE', 'I followed the instructions I was given.');
  await beat(1.5);
  await line('JOE', '...I think I followed them.');
  await line('SHAW', 'What instructions?');
  joeA.lookTarget = G.camera.position; G.fumble(0.5);
  await line('JOE', 'Darren. Turn it off.');
  await beat(1);
  const k = await decide('Joe is looking straight at your lens.', ['Keep recording.', 'Turn it off.']);
  F.keptRolling = k === 0; keep();
  if (k === 0) { await line('DARREN', 'No.'); await beat(1); await line('JOE', 'Okay. Okay, Darren. You keep your tapes.'); hear('glitch', '', null, 0.3); }
  else { hear('click', 'Darren\'s camera stops'); HUD.fade(1); await beat(1.5); }
  stand(); await fadeOut(2);
}

export { ch3, ch4, ch5, caseRoom, FEEDS, feedView, flickTo };
