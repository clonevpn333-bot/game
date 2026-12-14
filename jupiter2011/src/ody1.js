// MISSION ONE · Prologue, Chapter 1, Chapter 2 (Case). See LORE_ODYSSEY.md.
import { THREE, G, wait, waitFor, tween, rand, ease } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { clearWorld } from './worlds.js';
import { V, objective, near, reach, use, canvasTex, recShip, card } from './story.js';
import { houseWorld, HS, vanWorld, o9World, OS, SEATS } from './o9world.js';
import { P } from './clutter.js';
import {
  gauge, person, gone, go, face, look, freeLook, hold, seat, stand, line, hear, decide, beat, pov, chapter, makeLamp, calTex, photoFrame, box, stdM, F, keep, SPK, headOf, seen, tapeMesh,
} from './odyssey.js';

const PI = Math.PI;
// several things to do, in any order; one scene at a time
async function tasks(title, list) {
  let done = 0, running = false; const n = list.length, left = new Set(list), upd = () => objective(n > 1 ? `${title} (${done}/${n})` : title);
  upd(); let busy = Promise.resolve();
  // the objective marker always points at the nearest thing still to do (each one also has its own gold marker)
  let cur = null;
  const aim = () => { if (running || !G.player) return; let best = null, bd = 1e9; for (const t of left) { const d = Math.hypot(t.pos.x - G.player.pos.x, t.pos.z - G.player.pos.z); if (d < bd) { bd = d; best = t; } }
    if (best && best !== cur) { cur = best; HUD.wpPos = best.pos; HUD.wpLabel = best.label; HUD.wpT = 7; } };
  G.updaters.push(aim);
  await Promise.all(list.map(async (t) => {
    await use(t.pos, t.label, { r: t.r || 2.2 });
    busy = busy.then(async () => { running = true; left.delete(t); cur = null; G.interactables.forEach((i) => { i.enabled = false; }); objective(''); await t.run(); G.talkWith = null; done++; G.interactables.forEach((i) => { i.enabled = true; }); running = false; upd(); });
    await busy;
  }));
  { const i = G.updaters.indexOf(aim); if (i >= 0) G.updaters.splice(i, 1); }
  objective('');
}
const enter = async () => { await wait(0.3); await fadeIn(); };
async function fadeIn(d = 1.4) { await tween(d, (k) => HUD.fade(1 - k), ease.linear); }
async function fadeOut(d = 1.2) { await tween(d, (k) => HUD.fade(k), ease.linear); }
function setup(pos, yaw) { G.player.reset(pos, yaw); G.mode = 'play'; HUD.show(true); G.player.controls = true; G.player.setFlashlight(false); }
const meta = (cam, ship) => recShip(ship, cam);

// ============================================================ PROLOGUE · THE LAST DAY ON EARTH
async function prologue() {
  await chapter(0, 'THE LAST DAY ON EARTH', 'Virginia · Thursday, August 25, 2011');
  clearWorld(); const H = houseWorld();
  await pov('case'); meta('HOME VIDEO // ', 'CASE BAKER · AUG 25 2011');
  setup(HS.start, -PI / 2); A.loop('wind', true); A.musicIntensity(0.06);
  hear('beep', 'an alarm clock', null, 0.4); await beat(0.4); hear('beep', '', null, 0.4);
  await enter();
  hold(true); look(V(5.5, 1.3, 4.0), { dur: 1.2 });
  await line('CASE', 'Okay. Is it on? Red light. It\'s on.');
  await line('CASE', 'Darren mailed everybody one of these and made us promise to film today. So. Hi. It\'s six-forty in the morning.');
  await line('CASE', 'Last day on Earth. Tomorrow I sit on top of a building full of fuel and they light it.');
  await line('CASE', 'First: coffee. Nobody goes to space without coffee.');
  hold(false);

  // coffee
  objective('Make coffee', HS.coffee, 'kitchen');
  await use(HS.coffee, 'Make coffee', { r: 1.6, hold: 2.2 });
  objective('');
  hear('pump', 'the coffee maker gurgling', HS.coffeeAt, 0.5);
  H.coffeeLed.material.color.setHex(0x30ff40);
  await line('CASE', 'Mom\'s machine. She gave it to me when she bought the fancy one. It takes nine minutes and it\'s perfect.', { auto: true });
  await wait(0.5);

  // the rest of the morning: in any order
  await tasks('This morning', [
    { pos: HS.phone, label: 'Play the messages', run: async () => {
      hold(true); look(HS.machineAt, { dur: 1 });
      hear('click', 'the answering machine clicks'); await line('MACHINE', 'You have... two... new messages.', { kind: 'sys' });
      await line('MOM', 'Hey baby, it\'s Mom. I know you\'re up, you\'ve been up since five, I know you. I just wanted to hear the machine say your name.', { kind: 'radio' });
      await line('MOM', 'Your sister wants to know if you\'re taking the lamp. I told her of course he\'s taking the lamp. It\'s ugly and he loves it.', { kind: 'radio' });
      await line('MOM', 'We\'ll be at the Cape. Front row. Wave at us. Even if you can\'t see us, wave. Love you.', { kind: 'radio' });
      hear('beep', 'a beep');
      await line('FLIGHT OPS', 'Mr. Baker, Flight Operations. Pickup is nine A.M. at your residence.', { kind: 'radio' });
      await line('FLIGHT OPS', 'There\'s been an addition to the flight roster. You\'ll be briefed on board. Nothing you need to do.', { kind: 'radio' });
      hear('beep', 'end of messages'); H.msgs = 0;
      await beat(0.6);
      await line('CASE', 'An addition.');
      hold(false);
    } },
    { pos: HS.news, label: 'Watch the news', run: async () => {
      hold(true); look(V(15.4, 0.85, 8.6), { dur: 1.4 });
      await line('ANCHOR', 'Good morning. Tomorrow at six-twelve Eastern, four Americans leave for Jupiter, and they won\'t be back for five years.', { kind: 'radio' });
      await line('ANCHOR', 'Engineer Case Baker. Darren Watkins. Forrest Waldron. And Mateo Algo, at twenty-four the youngest person ever selected for deep space.', { kind: 'radio' });
      await line('ANCHOR', 'Four astronauts. Four seats. The most ambitious crewed mission since Apollo.', { kind: 'radio' });
      await line('CASE', 'They used the bad photo.');
      await line('CASE', 'Darren\'s going to watch this forty times.');
      hold(false);
    } },
    { pos: H.photos[0].at, label: 'Look at the photo', run: async () => {
      hold(true); look(H.photos[0].m.position, { dur: 1.4 });
      await line('CASE', 'Ninety-eight. Big storm, the power was out two days. Me and Dad sat on the porch and just... listened to it.');
      await line('CASE', 'Best two days of my life. Nobody believes me.');
      hold(false);
    } },
    { pos: H.photos[1].at, label: 'Look at the photo', run: async () => {
      hold(true); look(H.photos[1].m.position, { dur: 1.4 });
      await line('CASE', 'Selection day. Darren made us practice smiling. Forrest brought a checklist for smiling.');
      await line('CASE', 'Mateo already knew where to stand. He always knows where to stand.');
      hold(false);
    } },
    { pos: H.photos[2].at, label: 'Look at the photo', run: async () => {
      hold(true); look(H.photos[2].m.position, { dur: 1.4 });
      await line('CASE', 'Mom\'s sunflowers. "Don\'t you dare forget us." She wrote that on the back.');
      await line('CASE', 'Like I could.');
      hold(false);
    } },
  ]);

  // pack: three things. The lamp doesn't count.
  objective('Pack your bag', HS.suitcase, 'bedroom');
  await use(HS.pack, 'Pack', { r: 1.8 });
  objective(''); hold(true); look(HS.dresser, { dur: 1.2 });
  await line('CASE', 'Personal items: three. Under two kilos. Forrest read the rule out loud on the phone. Twice.');
  F.packed = [];
  const left = H.items.slice();
  for (let k = 0; k < 3; k++) {
    const i = await decide(`Pack something (${k + 1} of 3). It comes with you to the ship.`, left.map((it) => it.name.charAt(0).toUpperCase() + it.name.slice(1)));
    const it = left.splice(i, 1)[0]; F.packed.push(it.id); it.o.visible = false; hear('pickup', 'into the bag', null, 0.5);
    await line('CASE', { calendar: 'The calendar. I cross off the days. Somebody has to know what day it is up there.', photo: 'Easter. Everybody squinting. That one.', seeds: 'Sunflower seeds. Mom said plant them somewhere. I don\'t know where you plant something on a spaceship. I\'ll figure it out.', flannel: 'Dad\'s old flannel. It smells like the garage.', radio: 'The weather radio. There\'s no weather up there. That\'s kind of the point.', cards: 'Cards. Five years is a lot of evenings.' }[it.id], { auto: true });
  }
  await beat(0.4);
  look(H.lamp.position, { dur: 1.6 });
  await line('CASE', '...And the lamp.');
  await line('CASE', 'The lamp doesn\'t count. The lamp is furniture.');
  H.lamp.visible = false; hear('pickup', 'the lamp, unplugged', null, 0.6); H.lid.rotation.x = 0; keep();
  hold(false);

  // a message for home
  objective('Call home', HS.phone, 'the phone');
  await use(HS.phone, 'Call Mom', { r: 1.6 });
  objective(''); hold(true);
  hear('ring', 'a phone ringing on the other end', null, 0.5); await beat(1.6); hear('click', 'her machine picks up');
  await line('MOM', '(machine) You\'ve reached the Bakers. Leave it at the beep!', { kind: 'radio' });
  hear('beep', 'beep', null, 0.5);
  const m = await decide('Her machine picks up. What do you leave her?', [
    '"Hey. When it rains, sit on the porch for me. I\'ll be back for the next one."',
    '"It\'s me. I\'m going to be fine. I\'ll call you from the ship, every week. Promise."',
    '"Love you guys. Tell Jess she can have my room. Kidding. Don\'t touch my room."',
  ]);
  F.msg = m; keep();
  await line('CASE', ['Hey. When it rains, sit on the porch for me. I\'ll be back for the next one.', 'It\'s me. I\'m going to be fine. I\'ll call you from the ship. Every week. Promise.', 'Love you guys. Tell Jess she can have my room. Kidding. Don\'t touch my room.'][m]);
  await line('CASE', 'Okay. Bye.');
  hold(false);

  // outside
  objective('Go outside', HS.outside, 'front door');
  await reach(HS.outside, 1.2);
  objective('');
  A.loop('wind', false); hear('chirp', 'birds');
  hold(true); look(V(10, 1.5, 20), { dur: 1.6 });
  await line('CASE', 'No rain. Figures.');
  hold(false);
  // the van pulls up (it comes down the street; you see it arrive)
  const van = H.van, vx = van.position.x; van.position.x = -70;
  hear('engine', 'a van coming down the street', null, 0.6);
  await tween(6, (k) => { van.position.x = -70 + (vx + 70) * k; }, ease.out);
  hear('beep', 'a van horn, twice', V(vx, 1, HS.van.z), 0.8);
  await line('DRIVER', 'Baker? Let\'s go, we got three more pickups. Well. Two.', { kind: 'near', auto: true });
  objective('Get in the van', HS.vanDoor, 'van');
  await use(HS.vanDoor, 'Get in', { r: 1.8 });
  objective('');
  await fadeOut(1);

  // ---- the van
  clearWorld(); const VN = vanWorld();
  meta('HOME VIDEO // ', 'THE VAN · AUG 25 2011');
  const darren = person('darren', VN.at.darren, -2.5, 'sitfilm', { civ: true }); darren.hold('R', P.camcorder());
  const driver = person('driver', VN.at.driver, PI, 'pilot', { who: 'DRIVER', extra: { fit: { top: 0x4a5a3a, pants: 0x3a3a40, shoes: 0x2a2a2a } } }); void driver;
  const forrest = person('forest', VN.at.forest, 0, 'sit', { civ: true, who: 'FORREST' });
  const mateo = person('matteo', VN.at.mateo, 0, 'sit', { extra: { fit: { top: 0xe6e0cf, pants: 0x3a3a40, shoes: 0x2a2a2a } } });
  seat(VN.at.me, 0, true); A.loop('rumble', true); G.shake = 0;
  const bump = (dt) => { if (Math.random() < dt * 0.6) G.shake = Math.max(G.shake, 0.08); }; G.updaters.push(bump);
  await fadeIn(1);
  await line('DARREN', 'CASE! Say hi to the people! This is history, bro! Say something historic!');
  await line('CASE', 'Hi, Mom.');
  await line('DARREN', 'That\'s it? That\'s your historic— Forrest. Say something historic.');
  await line('FORREST', 'T-minus twenty-one hours. Weather is go. I\'ve read the checklist three times.');
  await line('DARREN', 'That\'s not historic, that\'s homework.');
  await line('FORREST', 'Homework is how you come back.');
  await line('DARREN', 'Mateo. Mateo. Say something.');
  look(headOf(mateo), { dur: 2 }); await beat(1.2);
  await line('MATEO', 'The driver\'s going to miss the turn.');
  await beat(0.8);
  await line('DRIVER', 'Ah, hell. Hang on.', { kind: 'near' });
  G.shake = 0.5; hear('creak', 'the van swerving');
  await line('DARREN', 'BRO. How did you—');
  await line('MATEO', 'Lucky.');
  await line('FORREST', 'He does that.');
  await line('CASE', 'He does that a lot.');
  await beat(0.6);
  await line('FORREST', 'Did you guys get the call? About the roster.');
  await line('CASE', 'The "addition." Yeah.');
  await line('FORREST', 'Houston said four. Four bunks on the drawings. Four seats on the flight deck. I counted.');
  await line('DARREN', 'Maybe it\'s a dog. Please be a dog. A space dog.');
  await line('MATEO', 'It\'s not a dog.');
  await beat(0.8);
  await line('DARREN', 'Case. Real talk. You scared?');
  const sc = await decide('Darren\'s camera is on you. Are you scared?', ['"Of the rocket? No. Of five years of your music? A little."', '"Yeah. A little. Anybody who says no is lying."', '"Ask me again when we\'re back."']);
  F.scared = sc; keep();
  await line('CASE', ['Of the rocket? No. Of five years of your music? A little.', 'Yeah. A little. Anybody who says no is lying.', 'Ask me again when we\'re back.'][sc]);
  await line('DARREN', ['BRO. My music is a gift.', 'See, that\'s real. That\'s going in the documentary.', 'Bet. I\'m holding you to that. Five years. I\'m asking.'][sc]);
  await line('DARREN', 'Okay, everybody look at the camera. First tape. "Day Zero."');
  look(headOf(darren), { dur: 2.5 });
  await line('DARREN', 'Nobody forgets this. Promise me.');
  await line('CASE', 'Nobody\'s forgetting anything, Darren.');
  G.updaters.splice(G.updaters.indexOf(bump), 1);
  hear('click', 'a camera shutter');
  HUD.fade(1); A.loop('rumble', false); stand();
  await wait(1.2);
  await card('', 'JUPITER 2011', 'ODYSSEY-9', 4.2);
}

// ============================================================ CHAPTER 1 · FIVE MEN, FOUR SEATS
async function ch1() {
  await chapter(1, 'FIVE MEN, FOUR SEATS', 'Launch Complex 39 · Friday, August 26, 2011 · 03:40');
  clearWorld(); const S = o9World('pad');
  meta('CAM 1 // ', 'ODYSSEY-9 · ON THE PAD'); G.odyPov = 'case';
  setup(V(11, 0, 64.5), -PI / 2);
  const darren = person('darren', V(16, 0, 62.5), -PI / 2);
  const forrest = person('forest', V(17.5, 0, 65), -PI / 2, 'idle', { who: 'FORREST' });
  const mateo = person('matteo', V(19, 0, 66.5), -PI / 2);
  // Joe is already aboard, in the commons, feet up. (He's there before you can see the room.)
  const joe = person('joe', V(22.5, 0, 30.4), 0, 'sit');
  A.loop('hum', true); A.musicIntensity(0.08);
  await fadeIn(1.4);
  await line('FORREST', 'Hatch is sealed. That\'s it. That\'s the last door.', { auto: true });
  await line('DARREN', 'Bro, it smells like a new car in here. A new car that\'s scared.', { auto: true });
  objective('Follow the crew to the commons', OS.commons, 'commons');
  go(forrest, V(19.5, 0, 33)); await beat(0.6); go(darren, V(21, 0, 27)); await beat(0.4); go(mateo, V(25, 0, 26));
  await waitFor(() => near(V(28, 0, 27), 7));
  objective('');
  await waitFor(() => near(V(24, 0, 28), 6) && !forrest.nav.path);
  // (he was sitting there the whole time: placed before you could see the table)
  hold(true); look(headOf(joe), { dur: 2 });
  await line('JOE', 'There they are. The famous four.');
  await line('DARREN', 'Uh. Hi? Who—');
  await line('FORREST', 'I thought Houston said four.');
  joe.state = 'idle'; await beat(0.5);
  await line('JOE', 'Yeah, well, apparently you people can\'t behave yourselves for five years.');
  go(joe, V(24.4, 0, 27.6), { face: PI / 2 }); await beat(1.2);
  await line('JOE', 'Joe Bartolozzi. Behavioral health. I\'m the guy who makes sure nobody eats anybody by year three.');
  await line('DARREN', '...Is that a joke?');
  await line('JOE', 'Mostly.');
  face(joe, G.player.pos); look(headOf(joe), { dur: 1.5 });
  const h = await decide('Joe holds out his hand to you.', ['Shake it. "Case. Welcome aboard, I guess."', 'Shake it, and ask: "Who sent you? Nobody told us."', 'Leave him hanging. "We\'ll see."']);
  F.joeHand = h; keep();
  await line('CASE', ['Case. Welcome aboard, I guess.', 'Who sent you? Nobody told us anything.', 'We\'ll see.'][h]);
  await line('JOE', ['See? Him I like. You\'re the coffee guy, right? They told me about you.', 'Same people that sent you, big man. Houston. Check your email. It came at midnight, I know, I sent half of it.', 'Ha. Fair. I\'d do the same thing.'][h]);
  await line('FORREST', 'Where are you sleeping? There are four bunks.');
  await line('JOE', 'There\'s a room behind that hall with my name on it. In marker. On tape. Very official.');
  hold(false);

  // stow your things
  objective('Stow your things in your quarters', OS.q.case, 'BAKER');
  go(forrest, OS.cockpit.clone().setZ(7.5)); go(darren, OS.cams); go(mateo, OS.research); go(joe, OS.q.joe);
  await use(S.q.case.desk.position.clone().setY(0).add(V(0, 0, 1.2)), 'Unpack', { r: 1.8, hold: 1.6 });
  objective('');
  const desk = S.q.case.desk;
  const lamp = makeLamp(); lamp.position.set(-0.35, 0.77, 0); desk.add(lamp); lamp.userData.on(false);
  const bits = { calendar: () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.23), new THREE.MeshStandardMaterial({ map: calTex(26) })); m.rotation.x = -PI / 2; return m; }, photo: () => { const m = photoFrame(0, 0.2); m.rotation.x = -1.1; return m; } };
  (F.packed || []).forEach((id, i) => { const o = bits[id] ? bits[id]() : box(new THREE.Group(), 0.12, 0.05, 0.1, stdM([0xe8c030, 0x8a2a22, 0x2a2a2a, 0xb02a2a][i % 4]), 0, 0, 0); o.position.set(0.1 + i * 0.22, 0.79, 0); desk.add(o); });
  hold(true); look(lamp.getWorldPosition(new THREE.Vector3()), { dur: 1.6 });
  await beat(0.8); hear('click', 'the lamp switching on', null, 0.6); lamp.userData.on(true);
  await line('CASE', 'There. Now it\'s a room.');
  hold(false);

  // meet everybody where they work
  await tasks('Meet the crew', [
    { pos: forrest.root.position, label: 'Talk to Forrest', run: async () => {
      hold(true);
      await line('FORREST', 'Pre-flight, page forty. Don\'t touch anything blue.');
      await line('FORREST', 'Everything in here is blue.');
      await line('CASE', 'You keep a journal? I saw you writing in the van.');
      await line('FORREST', 'Every day. For my brother. He\'s twelve. He\'s going to be seventeen when I get back.');
      await line('FORREST', 'He told me to write down everything so he doesn\'t miss anything. So. Day one: the new guy has his feet on the table.');
      hold(false);
    } },
    { pos: darren.root.position, label: 'Talk to Darren', run: async () => {
      hold(true);
      await line('DARREN', 'Camera room, baby. Every hallway, every room. Sixteen feeds. I\'m going to record EVERYTHING.');
      await line('CASE', 'Everything?');
      await line('DARREN', 'Everything. Five years, man. You know how many people go to Jupiter and nobody even remembers their name?');
      await line('CASE', 'Nobody\'s ever gone to Jupiter.');
      await line('DARREN', 'Exactly! So when we\'re the first, they gotta remember. It\'s on tape. They can\'t not remember.');
      hold(false);
    } },
    { pos: mateo.root.position, label: 'Talk to Mateo', run: async () => {
      hold(true);
      await line('MATEO', 'Hey, Case.');
      await line('CASE', 'You\'re smiling.');
      await line('MATEO', 'It\'s nice to see it new. The ship. Everybody\'s faces.');
      await line('CASE', 'It is new. We all just got here.');
      await line('MATEO', '...Right. Yeah.');
      await beat(0.6);
      await line('MATEO', 'The coffee machine breaks a lot, by the way. You\'re good at it.');
      hold(false);
    } },
    { pos: joe.root.position, label: 'Talk to Joe', run: async () => {
      hold(true);
      await line('JOE', 'Don\'t look at the room. Last week it was where they kept the spare toilet seals.');
      await line('CASE', 'Behavioral health. So you\'re a therapist?');
      await line('JOE', 'I\'m a guy who listens. Five years in a can, people need somebody to listen. That\'s all I am.');
      await line('JOE', F.joeHand === 2 ? 'And hey. I get it, the hand thing. You don\'t know me. You will.' : 'You need anything, any time, I\'m right here. Next to the toilet seals.');
      hold(false);
    } },
  ]);

  // the tour: Forrest shows you the part of the ship nobody saw in training
  objective('Find Forrest', forrest.root.position, 'Forrest');
  go(forrest, V(39, 0, 45)); await waitFor(() => near(forrest.root.position, 4));
  objective('');
  await line('FORREST', 'Come here. I want to show you something.', { auto: true });
  await go(forrest, V(31, 0, 46.5), { face: -PI / 2 });
  objective('Follow Forrest', forrest.root.position, 'Forrest');
  await reach(V(32, 0, 46.5), 3.5); objective('');
  await go(forrest, OS.medical);
  await waitFor(() => near(OS.medical, 4.5));
  const shaw = person('pratt', V(13.5, 0, 46.5), PI / 2, 'idle', { who: 'SHAW' });
  const elias = person('mercer', V(8.5, 0, 46), PI / 2, 'type', { who: 'ELIAS', extra: { suitColor: 0x6a7480 } });
  // they were in the research module behind the door; they step out as you arrive
  hold(true); look(headOf(shaw), { dur: 2 });
  await go(shaw, V(21, 0, 46.5), { face: PI / 2 });
  await line('SHAW', 'You must be the engineer. Evelyn Shaw. Flight surgeon. I also mind the samples.');
  await line('FORREST', 'You\'re not on the manifest.');
  await line('SHAW', 'Research module rides as payload. We were sealed in at Huntsville, Mr. Waldron, two days before you.');
  await line('SHAW', 'Elias. Say hello.');
  go(elias, V(17, 0, 46.5), { face: PI / 2 });
  await line('ELIAS', 'Hi. Hi. Sorry, we\'re not on the poster. I\'m Elias. I do... the ice.');
  await line('CASE', 'So that\'s seven of us.');
  await line('SHAW', 'Seven people. Four astronauts. It\'s all very official.');
  await line('FORREST', 'Nobody told us any of this.');
  await line('SHAW', 'Nobody tells anybody anything, Mr. Waldron. Welcome aboard.');
  hold(false);
  go(shaw, V(9, 0, 45)); go(elias, V(7.5, 0, 50));
  await line('FORREST', 'I\'m writing that down.', { auto: true });

  // ---- the walkdown: Case signs off the ship before launch. Forrest reads the checklist from the cockpit.
  go(forrest, OS.pilot, { face: PI, end: 'pilot' });
  go(mateo, V(40.5, 0, 63.5), { face: PI });
  go(joe, V(18, 0, 63), { face: -PI / 2 });
  await line('FORREST', '(radio) Case, I\'m in the cockpit. Engineering walkdown, five items, any order. Call each one back to me.', { kind: 'radio', auto: true });
  for (const k of ['seal', 'clamp', 'scrub', 'reclaim', 'power']) S.st[k].set('warn');
  const ok = (k) => { S.st[k].set(true); hear('beep', 'a panel light turning green', null, 0.4); };
  await tasks('Pre-launch walkdown', [
    { pos: S.st.seal.at, label: 'Check the airlock hatch seal', r: 1.6, run: async () => {
      hold(true); look(headOf(joe), { dur: 1.2 });
      await line('JOE', 'Don\'t mind me. I like to know where the doors are. Old habit.');
      await line('CASE', 'This one goes outside.');
      await line('JOE', 'Then that\'s the one I\'ll remember.');
      look(S.st.seal.g.position.clone().setY(1.4), { dur: 1.0 });
      await gauge('PRESSURIZE THE HATCH SEAL', { band: [0.55, 0.75], need: 2.5 });
      ok('seal');
      await line('CASE', 'Forrest, hatch seal holding at fourteen-seven.');
      await line('FORREST', '(radio) Hatch seal, fourteen-seven. Copy.', { kind: 'radio' });
      hold(false);
    } },
    { pos: S.st.clamp.at, label: 'Test the escape pod clamps', r: 1.6, run: async () => {
      hold(true); look(headOf(mateo), { dur: 1.2 });
      await line('MATEO', 'Two pods.');
      await line('CASE', 'Two pods, three seats each. Plenty.');
      await line('MATEO', 'Plenty.');
      look(S.st.clamp.g.position.clone().setY(1.4), { dur: 1.0 });
      await line('CASE', 'Clamp A.');
      await gauge('CYCLE POD CLAMP A', { band: [0.5, 0.7], need: 2 });
      hear('clank', 'clamp A thunking open and shut', V(31.5, 1, 67.5), 0.6);
      await line('CASE', 'Clamp B.');
      await gauge('CYCLE POD CLAMP B', { band: [0.72, 0.84], need: 2.5, wobble: 0.22, hint: 'It\'s sticking. Keep it in the green.' });
      hear('clank', 'clamp B grinding, then catching', V(49.5, 1, 67.5), 0.7);
      ok('clamp');
      await line('CASE', 'Forrest, clamps cycle. B is stiff. Pod two. I\'ll grease it on day one.');
      await line('FORREST', '(radio) Pod two clamp stiff, engineering to service. Logged.', { kind: 'radio' });
      look(headOf(mateo), { dur: 1.0 });
      await line('MATEO', 'You won\'t, though.');
      await line('CASE', 'Won\'t what?');
      await line('MATEO', '...Nothing. Sorry. Long night.');
      hold(false);
    } },
    { pos: S.st.scrub.at, label: 'Check the CO2 scrubber', r: 1.6, run: async () => {
      hold(true); look(S.st.scrub.g.position.clone().setY(1.4), { dur: 1.2 });
      await gauge('PRIME THE CO2 SCRUBBER', { band: [0.5, 0.72], need: 2.5 });
      ok('scrub');
      await line('CASE', 'Forrest, scrubber primed. Rated for four.');
      await line('FORREST', '(radio) ...Rated for four. Copy.', { kind: 'radio' });
      hold(false);
    } },
    { pos: S.st.reclaim.at, label: 'Check the water reclaim', r: 1.6, run: async () => {
      hold(true); look(S.st.reclaim.g.position.clone().setY(1.4), { dur: 1.2 });
      await gauge('PRIME THE RECLAIM PUMP', { band: [0.6, 0.78], need: 2.5, wobble: 0.12 });
      ok('reclaim');
      await line('ELIAS', '(from the research module) Is that the pump? It\'s very loud. The samples don\'t like loud.', { look: false });
      await line('CASE', 'The samples are ice.');
      await line('ELIAS', 'They don\'t like it, is all I\'m saying.', { look: false });
      await line('CASE', 'Forrest, reclaim\'s primed.');
      await line('FORREST', '(radio) Copy.', { kind: 'radio' });
      hold(false);
    } },
    { pos: S.st.power.at, label: 'Check comms power', r: 1.6, run: async () => {
      hold(true); look(S.st.power.g.position.clone().setY(1.4), { dur: 1.2 });
      await gauge('BRING THE COMMS BUS UP', { band: [0.62, 0.8], need: 2.5 });
      ok('power');
      hear('beep', 'the deep-space antenna chirping awake');
      await line('DARREN', '(radio) Yo, every camera just flickered! Was that you? Do it again, I wasn\'t recording!', { kind: 'radio' });
      await line('CASE', 'I\'m not doing it again.');
      await line('CASE', 'Forrest, comms bus is up. That\'s five.');
      await line('FORREST', '(radio) Five for five. Engineering is go. Thanks, Case. Briefing in the commons.', { kind: 'radio' });
      hold(false);
    } },
  ]);

  // the briefing
  objective('Briefing in the commons', OS.commons, 'commons');
  go(forrest, SEATS.n3.p, { face: SEATS.n3.ry, end: 'sit' });
  go(darren, SEATS.s1.p, { face: SEATS.s1.ry, end: 'sit' }); go(mateo, SEATS.s3.p, { face: SEATS.s3.ry, end: 'sit' }); go(joe, SEATS.n1.p, { face: SEATS.n1.ry, end: 'sit' });
  await reach(V(22, 0, 28), 4); objective('');
  objective('Sit down', SEATS.head.p, 'a seat');
  const picks = [SEATS.head, SEATS.n2, SEATS.s2];
  await Promise.race(picks.map((s) => use(s.p, 'Sit', { r: 1.1 })));
  G.interactables.length = 0; objective('');
  const mine = picks.find((s) => near(s.p, 1.3)) || SEATS.head; F.seat = picks.indexOf(mine); keep();
  seat(mine.p, mine.me, true);
  await line('CAPCOM', 'Odyssey-9, Houston. Good morning. Pre-launch brief, and then we\'ll let you eat.', { kind: 'radio' });
  await line('CAPCOM', 'Five years. Fourteen months out, about three years on station at Jupiter, back by spring two thousand sixteen.', { kind: 'radio' });
  await line('CAPCOM', 'Mr. Bartolozzi joins the flight as behavioral health officer, per a late directive. Please extend him every courtesy.', { kind: 'radio' });
  await line('DARREN', 'Late directive.', { look: false });
  await line('CAPCOM', 'That\'s all from us. Eat something. See you at T-minus two hours.', { kind: 'radio' });
  hear('beep', 'link closed');
  await beat(0.6);
  // dinner: what you hear depends on where you sat
  if (F.seat === 1) {
    await line('JOE', 'Next to me, huh? Brave.');
    await line('JOE', 'You know what the hardest part of five years is? Not the dark. It\'s the same four faces. Five. Same five faces.');
  } else if (F.seat === 2) {
    await line('DARREN', 'My man. Sit by the camera, you get in the documentary.');
    await line('MATEO', 'You\'re going to make a toast.');
    await line('CASE', 'No I\'m not.');
  } else {
    await line('DARREN', 'Head of the table! Look at him! Commander Case!');
    await line('FORREST', 'He\'s not the commander. There isn\'t a commander. It\'s a flat crew structure.');
    await line('JOE', 'There\'s always a commander. Somebody just hasn\'t noticed yet.');
  }
  await line('DARREN', 'Okay, okay. Toast. Last dinner on Earth. To four seats.');
  await line('JOE', 'Five.');
  await beat(0.8);
  await line('DARREN', '...To five.');
  hear('clink', 'glasses clinking');
  await beat(1);
  stand(); await fadeOut(1.4);

  // launch: four seats and a jump seat
  meta('CAM 1 // ', 'ODYSSEY-9 · T-MINUS 00:01:00');
  for (const a of [darren, forrest, mateo, joe]) if (a.nav) a.nav.path = null;
  gone(shaw); gone(elias);
  const put = (a, p, ry, st) => { a.root.position.copy(p); a.root.rotation.y = ry; a.state = st; };
  put(forrest, S.seatP.position, PI, 'pilot'); put(darren, S.seatC.position, PI, 'pilot'); put(mateo, S.seatR.position, PI, 'sit'); put(joe, OS.jump, PI, 'sit');
  seat(S.seatL.position, 0, true); look(V(13.5 * 3, 1.5, 0), { dur: 1 });
  await fadeIn(1.2);
  await line('CAPCOM', 'Odyssey-9, you are go for launch.', { kind: 'radio' });
  await line('FORREST', 'Copy, Houston. Go for launch.');
  await line('JOE', 'Comfortable seat. Love the seat. Real cushion on this one.');
  await line('DARREN', 'You\'re on a folding chair, bro.');
  await line('CAPCOM', 'Ten. Nine. Eight. Seven.', { kind: 'radio' });
  hear('rumble', 'engines igniting'); A.loop('rumble', true);
  const shake = (dt) => { G.shake = Math.max(G.shake, 0.35); }; G.updaters.push(shake);
  await line('CAPCOM', 'Six. Five. Four. Three. Two. One.', { kind: 'radio', auto: true });
  hear('boom', 'LIFTOFF', null, 1);
  await line('CAPCOM', 'Liftoff. Liftoff of Odyssey-9.', { kind: 'radio', auto: true });
  // the sky goes from blue to black, the gantry drops away
  const sky0 = new THREE.Color(0x8ab8e0), sky1 = new THREE.Color(0x000000);
  await tween(9, (k) => { G.scene.background.copy(sky0).lerp(sky1, k); if (S.gantry) S.gantry.position.y = -k * k * 400; if (S.padGround) S.padGround.position.y = -40 - k * k * 2000; }, ease.inOut);
  S.stars.visible = true; G.updaters.splice(G.updaters.indexOf(shake), 1); A.loop('rumble', false); G.shake = 0.6;
  hear('whoosh', 'the engines cut out. Silence.');
  await beat(2);
  // Earth, out the window, getting smaller
  S.earth.visible = true; S.earth.position.set(35, -60, -160);
  look(S.earth.position, { speed: 1.2, dur: 3 });
  tween(30, (k) => { S.earth.position.set(35 + k * 20, -60 - k * 40, -160 - k * 500); }, ease.linear);
  await beat(2.5);
  await line('MATEO', 'I missed this.');
  await line('DARREN', 'Brother, you\'ve never done this before.');
  await beat(0.6);
  look(headOf(mateo), { dur: 1.5 });
  await beat(1.6);
  await line('MATEO', '...Yeah.');
  await beat(1.5);
  stand(); await fadeOut(2);
}

// ============================================================ CHAPTER 2 · AN ORDINARY TUESDAY
async function ch2() {
  await chapter(2, 'AN ORDINARY TUESDAY', 'Day 112 · somewhere past Mars');
  clearWorld(); const S = o9World('space');
  meta('CAM 1 // ', 'ODYSSEY-9 · DAY 112');
  // Case's room: the lamp, the calendar on the wall, whatever he brought
  const desk = S.q.case.desk; const lamp = makeLamp(); lamp.position.set(-0.35, 0.77, 0); desk.add(lamp);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.33), new THREE.MeshStandardMaterial({ map: calTex(14, 'DECEMBER 2011') })); cal.position.set(0.2, 1.45, -0.32); desk.add(cal);
  setup(S.q.case.center, PI);
  const forrest = person('forest', V(22, 0, 30.4), 0, 'sit', { who: 'FORREST' });
  const darren = person('darren', V(24, 0, 32.6), PI, 'eat');
  const mateo = person('matteo', V(21, 0, 32.6), PI, 'eat');
  const joe = person('joe', V(20, 0, 16.6), PI, 'fix');
  A.loop('hum', true); A.musicIntensity(0.08);
  await fadeIn(1.4);
  hold(true); look(cal.getWorldPosition(new THREE.Vector3()), { dur: 1.6 });
  await line('CASE', 'Day one-twelve. Tuesday. It\'s always Tuesday up here, nobody can prove it isn\'t.');
  hold(false);
  hear('clank', 'pans clattering, far off');
  objective('Breakfast', OS.commons, 'commons');
  await reach(V(22, 0, 24), 5); objective('');
  await line('JOE', 'Pancakes! Powdered eggs, powdered milk, real syrup. I smuggled the syrup. Don\'t tell Houston.', { auto: true });
  await line('DARREN', 'Joe, this is the best thing that\'s happened to me in a hundred and twelve days.', { auto: true });
  await line('FORREST', 'Case. The coffee machine\'s doing the thing again.', { auto: true });

  tapes([
    { p: V(23.6, 0.79, 31.2), title: 'TAPE 019 · FORREST LEARNS TO JUGGLE', lines: [['DARREN', 'Day nineteen. Forrest says zero-g juggling is a "transferable skill."'], ['FORREST', 'It IS. Hand-eye. Watch. Watch— okay that one doesn\'t count.'], ['DARREN', 'He\'s been doing this for two hours, chat.']] },
    { p: V(60, 0.02, 28.6), title: 'TAPE 058 · JOE\'S PANCAKES', lines: [['JOE', 'Secret is you don\'t tell Houston about the syrup.'], ['DARREN', 'Where did you even GET syrup?'], ['JOE', 'Behavioral health, baby. I know people.']] },
    { p: V(28, 0.95, 15.4), title: 'TAPE 087 · MATEO AND THE CARD', lines: [['DARREN', 'Pick a card. Don\'t show me.'], ['MATEO', 'Seven of hearts. You\'re going to drop the deck in a second.'], ['DARREN', 'I\'m not gonna drop the— oh come ON.']] },
  ]);
  // fix the coffee machine
  objective('Fix the coffee machine', OS.coffee, 'coffee');
  S.coffeeLed.material.color.setHex(0xff3020);
  await use(V(16.5, 0, 16.9), 'Look at it', { r: 1.7 });
  objective(''); hold(true); look(S.coffee.position, { dur: 1.4 });
  await line('CASE', 'Give me ten minutes. I\'ll figure something out.');
  await line('MATEO', 'Four.', { look: false });
  await line('CASE', 'Four what?');
  await line('MATEO', 'Nothing.', { look: false });
  hold(false);
  const steps = [['Open the panel', 'the panel'], ['Reseat the pump line', 'the pump line'], ['Swap the fuse', 'the fuse']];
  for (const [lab] of steps) { await use(V(16.5, 0, 16.9), lab, { r: 1.7, hold: 1.4 }); hear('click', 'a clunk inside the machine', null, 0.5); }
  S.coffeeLed.material.color.setHex(0x40ff60); hear('pump', 'the coffee machine gurgling back to life', S.coffee.position, 0.7);
  await line('DARREN', 'CASE! CASE CASE CASE!', { auto: true });
  await line('JOE', 'Man fixes a coffee machine in a spaceship and gets a standing ovation. I\'m in the wrong job.', { auto: true });
  await line('DARREN', 'Okay, I\'m going to log yesterday\'s tapes. Come by the camera room tomorrow, Case. Movie night\'s tonight. I\'m filming it.', { auto: true });
  go(darren, V(51.4, 0, 49.7), { face: PI, end: 'type' });

  // ---- the job: Case's morning rounds. Three panels, three people.
  const shaw = person('pratt', V(25, 0, 47.5), PI / 2, 'idle', { who: 'SHAW' });
  const elias = person('mercer', V(8.5, 0, 46), PI / 2, 'type', { who: 'ELIAS', extra: { suitColor: 0x6a7480 } });
  await line('FORREST', 'Morning rounds when you\'re ready. Scrubber\'s yellow, the water tastes like pennies, and the nav bus faulted again at four.', { auto: true });
  go(forrest, OS.pilot, { face: PI, end: 'pilot' });
  for (const k of ['scrub', 'reclaim', 'breaker']) S.st[k].set('warn');
  await tasks('Morning rounds', [
    { pos: S.st.scrub.at, label: 'Service the CO2 scrubber', r: 1.6, run: async () => {
      hold(true); look(S.st.scrub.g.position.clone().setY(1.4), { dur: 1.2 });
      await line('CASE', 'Cartridge is saturated. Again.');
      hold(false); await use(S.st.scrub.at, 'Pull the old cartridge', { r: 1.6, hold: 1.4 }); hear('clank', 'the old cartridge sliding out', S.st.scrub.g.position, 0.6);
      await use(S.st.scrub.at, 'Slot in a fresh one', { r: 1.6, hold: 1.2 }); hear('click', 'the new cartridge locking in', null, 0.5);
      hold(true);
      await gauge('BLEED THE CO2 LINE', { band: [0.5, 0.72], need: 3 });
      S.st.scrub.set(true);
      await line('CASE', 'There. The manual says these last thirty days.');
      await line('CASE', 'Manual was written for four people.');
      hold(false);
    } },
    { pos: S.st.reclaim.at, label: 'Check the water reclaim', r: 1.6, run: async () => {
      hold(true); look(headOf(shaw), { dur: 1.2 });
      await line('SHAW', 'Mr. Baker. The water tastes like pennies.');
      await line('CASE', 'That\'s the filter telling you it\'s working. Give me a minute.');
      look(S.st.reclaim.g.position.clone().setY(1.4), { dur: 1.0 });
      await gauge('BALANCE THE RECLAIM PUMP', { band: [0.6, 0.78], need: 3.5, wobble: 0.14 });
      S.st.reclaim.set(true); hear('pump', 'the reclaim pump settling into a hum', S.st.reclaim.g.position, 0.5);
      look(headOf(shaw), { dur: 1.0 });
      await line('SHAW', 'Thank you. Elias keeps the module at four degrees. I\'m on my second sweater.');
      await line('ELIAS', '(from the research module) The samples like it cold!', { look: false });
      await line('CASE', 'What\'s in the samples?');
      await line('SHAW', 'Ice, Mr. Baker. Very old ice.');
      hold(false);
    } },
    { pos: S.st.breaker.at, label: 'Reset the nav bus', r: 1.6, run: async () => {
      hold(true); look(headOf(forrest), { dur: 1.2 });
      await line('FORREST', 'Bus faulted at oh-four-twelve. I need you to hold the breaker closed while I cycle it. Don\'t let it creep. On my count.');
      look(S.st.breaker.g.position.clone().setY(1.4), { dur: 1.0 });
      await line('FORREST', 'Three. Two. One. Now.');
      await gauge('HOLD THE NAV BUS BREAKER CLOSED', { band: [0.66, 0.82], need: 4, wobble: 0.1 });
      S.st.breaker.set(true); hear('beep', 'the nav computer chiming back on');
      await line('FORREST', 'Bus is up. Thank you.');
      look(headOf(forrest), { dur: 1.0 });
      await line('FORREST', '(writing) "Day one-twelve. Case fixed the coffee machine and the nav bus before lunch."');
      await line('CASE', 'That for Ben?');
      await line('FORREST', 'Everything\'s for Ben. I told him the stars don\'t twinkle out here. No air. They just sit there.');
      await line('FORREST', 'He wrote back that that\'s sad. He\'s twelve. He\'s right. It\'s kind of sad.');
      const b = await decide('Forrest is holding the pen over the page.', ['"Tell him it\'s not sad. It\'s quiet."', '"Tell Ben I said hi."', 'Say nothing. Let him write.']);
      F.ben = b; keep();
      if (b === 0) { await line('CASE', 'Tell him it\'s not sad. It\'s just quiet.'); await line('FORREST', '"Not sad. Quiet." He\'ll like that. He\'ll steal it.'); }
      else if (b === 1) { await line('CASE', 'Tell Ben I said hi.'); await line('FORREST', '"Case says hi." He\'s going to ask if you\'re the coffee guy. Everybody knows you\'re the coffee guy.'); }
      else await line('FORREST', '(writing) ...There.');
      hold(false);
    } },
  ]);
  go(forrest, SEATS.n3.p, { face: SEATS.n3.ry, end: 'sit' });

  // the day: in any order
  await tasks('An ordinary day', [
    { pos: SEATS.s2.p, label: 'Play cards', r: 1.4, run: async () => {
      go(joe, SEATS.n1.p, { face: SEATS.n1.ry, end: 'sit' });
      seat(SEATS.s2.p, SEATS.s2.me, true);
      await line('JOE', 'Gin. Again. Sorry, Forrest.');
      await line('FORREST', 'You can\'t have gin three times in a row. Statistically.');
      await line('JOE', 'You look at your cards twice when you\'ve got nothing. Everybody does a thing. You do a thing.');
      await line('JOE', 'Case doesn\'t do a thing. Case is a wall. Case, what\'s your thing?');
      const c = await decide('Joe is watching your face.', ['"I don\'t have a thing."', '"I let you win so you\'ll keep making pancakes."', 'Say nothing. Lay your cards down.']);
      await line('CASE', ['I don\'t have a thing.', 'I let you win so you\'ll keep making pancakes.', '...'][c]);
      await line('JOE', ['Everybody\'s got a thing, big man. I\'ll find it.', 'Ha! THAT\'S his thing. He\'s nice. Ugh. Disgusting.', 'See? Wall.'][c]);
      await line('JOE', 'You guys are all right. I mean it. Best crew I\'ve ever been stuck with.');
      stand();
    } },
    { pos: V(26, 0, 16.9), label: 'Put some music on', r: 1.5, run: async () => {
      hold(true); look(S.deck.position.clone(), { dur: 1.2 });
      await line('JOE', 'Not the Forrest tape. I am begging you. Not the Forrest tape.', { look: false });
      await line('FORREST', 'It\'s for concentration.', { look: false });
      await line('JOE', 'It\'s for dying.', { look: false });
      const m = await decide('Three tapes on the counter.', ['Joe\'s tape: "SOUL GOLD \'71"', 'Forrest\'s tape: "FOCUS (NO LYRICS)"', 'A tape with no label on it.']);
      F.tape = m; keep();
      hear('click', 'the tape deck clunks shut'); S.deckLed.material.color.setHex(0xff3020);
      if (m === 0) {
        HUD.caption('♪ an old soul record, crackly, with horns', 0, 'tape0');
        await line('JOE', 'THERE it is. My old man played this in the garage every Saturday. Every Saturday.', { look: false });
        await line('JOE', '(singing, badly) ...baby, baby, don\'t you—', { look: false });
        await line('FORREST', 'He knows all the words. Why does he know all the words.', { look: false });
      } else if (m === 1) {
        HUD.caption('♪ soft piano, no words, very calm', 0, 'tape1');
        await line('FORREST', 'Thank you. Finally. Someone on this ship with taste.', { look: false });
        await line('JOE', '(lying face-down on the table) I can feel my soul leaving.', { look: false });
      } else {
        HUD.caption('♪ rain. Just rain, on a tin roof, and somewhere under it a slow guitar', 0, 'tape2');
        await beat(2);
        await line('CASE', 'That\'s... rain.');
        await line('MATEO', 'Oh. You picked that one.', { look: false });
        await line('CASE', 'Is this yours?');
        await line('MATEO', 'I made it for you. Before. I thought you\'d miss it.', { look: false });
        await line('CASE', 'I haven\'t said I miss rain.');
        await line('MATEO', '...You will.', { look: false });
      }
      hold(false);
    } },
    { pos: OS.comms, label: 'Check messages from home', run: async () => {
      hold(true); look(S.commsConsole.position.clone().setY(1.2), { dur: 1.4 });
      hear('beep', 'a message downloading'); await beat(1);
      await line('MOM', ['Baby, it rained today. Big one. I sat on the porch like you said. Your dad pretended he didn\'t want to. He stayed out the whole time.', 'You promised every week and you\'ve called every week. I\'m so proud I could scream. Your sister says hi. She\'s in your room. I\'m kidding.', 'Jess is NOT in your room. I check. I dust. It\'s exactly how you left it, it\'s a shrine, I\'m not embarrassed.'][F.msg ?? 0], { kind: 'radio' });
      await line('MOM', 'Forty-one minutes for this to get to you, they said. So hi from forty-one minutes ago. Love you.', { kind: 'radio' });
      await line('CASE', 'Love you too.');
      hold(false);
    } },
    { pos: S.q.case.center, label: 'Put something up in your room', run: async () => {
      hold(true);
      const p = F.packed || [];
      const has = (id) => p.includes(id);
      const what = has('seeds') ? 'seeds' : has('photo') ? 'photo' : has('calendar') ? 'calendar' : 'drawing';
      if (what === 'seeds') { const cup = new THREE.Group(); box(cup, 0.1, 0.1, 0.1, stdM(0xe8e0d0), 0, 0.05, 0); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), stdM(0x4a8a2a)); sp.position.y = 0.16; cup.add(sp); cup.position.set(0.5, 0.77, 0); desk.add(cup); await line('CASE', 'Mom said plant them somewhere. A cup of hydroponics gel works, turns out. Look at that. A sunflower. In space.'); F.sprout = true; }
      else if (what === 'photo') { const ph = photoFrame(0, 0.3); ph.position.set(-0.2, 1.45, -0.32); desk.add(ph); await line('CASE', 'Easter. Everybody squinting. There. Now they\'re here.'); }
      else if (what === 'calendar') await line('CASE', 'Cross off another one. A hundred and twelve. Seventeen hundred and some to go.');
      else { const t = canvasTex(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#c08a10'; x.lineWidth = 4; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(64 + Math.cos(i) * 30, 64 + Math.sin(i) * 30, 14, 0, 6.3); x.stroke(); } }); const dr = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: t })); dr.position.set(-0.2, 1.45, -0.32); desk.add(dr); await line('CASE', 'Mateo drew me a sunflower. He didn\'t know I like sunflowers. I never told him.'); }
      keep(); hold(false);
    } },
  ]);

  // ---- movie night: everybody on the couches, Darren's camera on the tripod
  await fadeOut(1.4);
  S.setMood('night'); meta('CAM 1 // ', 'ODYSSEY-9 · DAY 112 · 21:30');
  const cs = S.couchSeats;
  [[joe, 0], [forrest, 1], [darren, 3], [mateo, 4]].forEach(([a, i]) => { if (a.nav) { a.nav.path = null; a.nav.res = null; } a.root.position.copy(cs[i]); a.root.rotation.y = 0; a.state = 'sit'; });
  gone(shaw); gone(elias);
  const tri0 = new THREE.Group(); box(tri0, 0.05, 1.4, 0.05, stdM(0x222222), 0, 0.7, 0); box(tri0, 0.16, 0.1, 0.22, stdM(0x111111), 0, 1.45, 0); tri0.position.set(22.5, 0, 33.4); G.world.add(tri0);
  const glow = new THREE.PointLight(0x9ab8ff, 0, 9, 1.6); glow.position.set(22.5, 1.6, 37.6); G.world.add(glow);
  const mv = { t: 0, boom: -1, on: true };
  const drawMovie = (dt) => {
    if (!mv.on) return; mv.t += dt; const x = S.movieCanvas.getContext('2d'), w = 320, h = 180, t = mv.t;
    x.fillStyle = '#050810'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { x.fillStyle = '#cfd8ff'; x.fillRect((i * 73 + t * 20 * (1 + (i % 3))) % w, (i * 37) % h, 1.5, 1.5); }
    if (t < 6) { x.fillStyle = '#ffcc40'; x.font = 'bold 30px serif'; x.fillText('CRATER RAIDERS II', 22, 90); x.font = '12px serif'; x.fillText('a 1986 picture', 112, 112); }
    else {
      const sx = 60 + Math.sin(t * 0.4) * 40, sy = 80 + Math.sin(t * 0.7) * 14;
      x.fillStyle = '#9aa4b0'; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 50, sy + 8); x.lineTo(sx, sy + 16); x.fill();
      x.fillStyle = '#ff8a30'; x.fillRect(sx - 8 - Math.random() * 6, sy + 5, 8, 6);
      const mx = 230 + Math.sin(t * 0.9) * 10; x.fillStyle = '#3a6a3a'; x.beginPath(); x.arc(mx, 110, 26 + Math.sin(t * 3) * 3, 0, 6.3); x.fill(); x.fillStyle = '#e8ff60'; x.fillRect(mx - 10, 102, 5, 5); x.fillRect(mx + 5, 102, 5, 5);
    }
    if (mv.boom >= 0 && t - mv.boom < 2.5) { const k = 1 - (t - mv.boom) / 2.5; x.fillStyle = `rgba(255,${(200 * k) | 0},80,${k})`; x.fillRect(0, 0, w, h); }
    const lum = mv.boom >= 0 && t - mv.boom < 2.5 ? 3.5 * (1 - (t - mv.boom) / 2.5) : 0.9 + Math.sin(t * 7) * 0.15;
    glow.intensity = lum; S.movieScreen.material.color.setScalar(1); S.movieTex.needsUpdate = true;
  };
  G.updaters.push(drawMovie);
  seat(cs[2], PI, true);
  await fadeIn(1.4);
  await line('DARREN', 'Okay. Okay okay okay. Movie night, day one-twelve. The camera\'s rolling, so everybody act natural.');
  await line('JOE', 'What are we watching?');
  await line('DARREN', 'CRATER RAIDERS TWO. Nineteen eighty-six. Best movie ever made about space.');
  await line('FORREST', 'It\'s the only movie on the drive that isn\'t a fire safety video.');
  hear('beep', '♪ the movie\'s theme, tinny through the little speakers', null, 0.3);
  look(S.movieScreen.getWorldPosition(new THREE.Vector3()), { dur: 2 });
  await beat(4);
  await line('JOE', 'This guy dies first. Look at him. He\'s got a picture of his girlfriend taped up. He\'s dead.');
  await beat(1.5);
  await line('MATEO', '"Captain, the readings are off the chart."');
  await line('MOVIE', 'Captain, the readings are off the chart!', { look: false });
  await line('DARREN', 'Bro. You\'ve seen this.');
  await line('MATEO', '...Yeah. A lot, I think.');
  await line('FORREST', 'Can we not talk through it.');
  await beat(4);
  await line('JOE', 'Why do they always split up? Rule one. You do not split up.');
  await line('DARREN', 'Rule one is you don\'t go in the vents.');
  await line('JOE', 'Rule one is you don\'t let the guy who\'s acting weird hold onto the gun.');
  await line('FORREST', 'That\'s three rule ones.');
  await beat(4);
  await line('MOVIE', 'Something\'s in the airlock! It\'s knocking! It\'s KNOCKING!', { look: false });
  await line('DARREN', 'Here it goes, here it goes—');
  mv.boom = mv.t; hear('boom', 'a cheap movie explosion, loud through the little speakers', null, 0.5); G.shake = Math.max(G.shake, 0.08);
  await beat(2.5);
  await line('DARREN', 'YES! Every time!');
  look(headOf(joe), { dur: 1.4 });
  await line('CASE', '...Is Joe asleep?');
  await line('DARREN', 'During the EXPLOSION part? Who sleeps during explosions?');
  await line('FORREST', 'Behavioral health.');
  await beat(3);
  look(S.movieScreen.getWorldPosition(new THREE.Vector3()), { dur: 1.5 });
  await line('MATEO', 'Same time next week?');
  await line('DARREN', 'Every week. Every week until Jupiter. Every week until we\'re old.');
  await beat(1.5);
  // the end of the couch, past Mateo. Nobody's sitting there.
  look(cs[5].clone().setY(0.8), { dur: 2.4, speed: 1.2 });
  await beat(3);
  mv.on = false; glow.intensity = 0;
  stand(); await fadeOut(1.6);
  G.updaters.splice(G.updaters.indexOf(drawMovie), 1); G.world.remove(glow);
  for (const a of [joe, forrest, darren, mateo]) a.state = 'idle';

  // night: Mateo's nightmare
  await fadeOut(1.4);
  S.setMood('night'); meta('CAM 1 // ', 'ODYSSEY-9 · DAY 112 · 02:14');
  for (const a of [forrest, darren, joe]) a.root.visible = false;
  mateo.root.position.copy(V(48.5, 0, 35.5)); mateo.state = 'huddle'; mateo.root.rotation.y = PI;
  setup(S.q.case.center, PI);
  await fadeIn(1.4);
  await beat(1.5);
  hear('ping', 'someone talking in their sleep, down the hall', V(48, 1, 36), 0.5);
  await line('MATEO', '(through the wall) ...it doesn\'t fit... it doesn\'t...', { kind: 'near', auto: true });
  objective('Check on Mateo', OS.q.matteo, 'ALGO');
  await use(V(48.5, 0, 31.5), 'Knock', { r: 2.2 }); objective('');
  hold(true); look(headOf(mateo), { dur: 2 });
  await line('CASE', 'Hey. You okay?');
  await line('MATEO', 'Sorry. Sorry. Did I wake you up?');
  await line('MATEO', 'Same dream. Since I was nine. A thunderstorm, and I\'m locked out of my house. I\'ve got a brass key in my hand.');
  await line('MATEO', 'And it doesn\'t fit. It\'s the right key. It\'s my key. It just... doesn\'t fit the door anymore.');
  await line('CASE', 'You want me to stay a minute?');
  await line('MATEO', 'You always ask that.');
  await beat(0.8);
  await line('MATEO', 'Yeah. Stay a minute.');
  await beat(2.5);
  await fadeOut(1.6);

  // the next morning: Darren's tape of movie night
  S.setMood('normal'); meta('CAM 1 // ', 'ODYSSEY-9 · DAY 113 · 08:05');
  for (const a of [forrest, joe]) a.root.visible = true;
  darren.root.visible = true; darren.root.position.copy(V(51.4, 0, 49.7)); darren.root.rotation.y = PI; darren.state = 'type';
  mateo.root.position.copy(SEATS.s1.p); mateo.root.rotation.y = SEATS.s1.ry; mateo.state = 'eat';
  forrest.root.position.copy(SEATS.n3.p); forrest.root.rotation.y = SEATS.n3.ry; forrest.state = 'eat';
  joe.root.position.copy(SEATS.n1.p); joe.root.rotation.y = SEATS.n1.ry; joe.state = 'eat';
  setup(S.q.case.center, PI);
  await fadeIn(1.2);
  await line('DARREN', 'Case. Camera room. You gotta see last night. It\'s gold.', { kind: 'radio', auto: true });
  objective('See Darren in the camera room', OS.cams, 'camera room');
  await use(OS.cams, 'Watch the tape', { r: 2.4 }); objective('');

      hold(true); look(S.camWall.position.clone().setY(1.5), { dur: 1.4 });
      await line('DARREN', 'Tape two-fourteen. Forrest snoring. Listen. Like a little motorboat.');
      await line('DARREN', 'I got every day, Case. Every single one. Even the boring ones. Especially the boring ones.');
      await line('CASE', 'Why the boring ones?');
      await line('DARREN', 'Because that\'s what you forget first. Nobody forgets the launch. You forget Tuesday.');
      await line('DARREN', 'Look, last night. Movie night. Everybody on the couch.');
      feeds(S, 'movie'); await beat(2.2);
      S.feedState.six = true; await beat(0.18); S.feedState.six = false;
      await beat(2);
      const r = await decide('The tape is playing.', ['"Go back. Go back a second."', 'Keep watching.']);
      if (r === 0) {
        await line('CASE', 'Go back. Go back a second.');
        S.feedState.rewind = true; await beat(1.8); S.feedState.rewind = false; await beat(2);
        await line('DARREN', 'What? What\'d you see?');
        await line('CASE', '...Nothing. The tape skipped.');
        await line('DARREN', 'Don\'t say that about my tapes, bro.');
        F.sawSix = true; keep();
      } else await line('DARREN', 'Look at Joe. He fell asleep during the explosion part. Who sleeps during explosions?');
      S.feedState.mode = 'grid';
      hold(false);
    
  await fadeOut(1.2);
  // the group photo
  S.setMood('normal'); meta('CAM 1 // ', 'ODYSSEY-9 · DAY 113');
  for (const a of [forrest, darren, joe]) a.root.visible = true;
  const spot = [V(11, 0, 23.5), V(11, 0, 25), V(11, 0, 29), V(11, 0, 30.5)];
  const tri = new THREE.Group(); box(tri, 0.05, 1.4, 0.05, stdM(0x222222), 0, 0.7, 0); box(tri, 0.16, 0.1, 0.22, stdM(0x111111), 0, 1.45, 0); tri.position.set(16.5, 0, 27); G.world.add(tri);
  [joe, forrest, mateo, darren].forEach((a, i) => { a.root.position.copy(spot[i]); a.root.rotation.y = PI / 2; a.state = i === 3 ? 'pose' : 'idle'; });
  setup(V(13.5, 0, 25), PI / 2);
  await fadeIn(1.2);
  await line('DARREN', 'Group photo! Window behind us, the stars, it\'s gonna be crazy. Timer\'s on. Case, get in, get in!', { auto: true });
  objective('Get in the photo', V(11, 0, 27), 'here');
  await reach(V(11, 0, 27), 1.0); objective('');
  hold(true); look(V(16.5, 1.4, 27), { speed: 3, dur: 1.5 });
  await line('DARREN', 'Ten seconds! Everybody say "Jupiter"!');
  await beat(1.4);
  await line('JOE', 'Jupiter.');
  hear('click', 'the camera shutter'); HUD.fade(0.85); await beat(0.12); HUD.fade(0);
  S.boardPhoto.visible = true;
  await line('DARREN', 'BEAUTIFUL. That\'s going on the board. That\'s going in a museum.');
  hold(false);
  objective('Look at the photo', S.board.position, 'photo board');
  await use(S.board.position.clone().setY(0).add(V(-1, 0, 0)), 'Look', { r: 1.8 }); objective('');
  hold(true); look(S.boardPhoto.getWorldPosition(new THREE.Vector3()), { dur: 2 });
  await line('CASE', 'Day one-twelve. The Odyssey-9 bois.');
  await beat(1.5);
  hold(false); await fadeOut(2);
}

// the camera room wall: sixteen little feeds drawn into one canvas (cheap)
function feeds(S, mode = 'grid') {
  if (!S.feedState) {
    S.feedState = { mode, t: 0, six: false, rewind: false };
    G.updaters.push((dt) => {
      const st = S.feedState; st.t += dt * (st.rewind ? -2 : 1); if (((G.time * 10) | 0) === st.last) return; st.last = (G.time * 10) | 0;
      const x = S.feedCanvas.getContext('2d'), w = 512, h = 192;
      x.fillStyle = '#05080a'; x.fillRect(0, 0, w, h);
      if (st.mode === 'grid') {
        for (let i = 0; i < 8; i++) { const cx = (i % 4) * 128, cy = ((i / 4) | 0) * 96; x.fillStyle = '#1a2a24'; x.fillRect(cx + 2, cy + 2, 124, 92); x.fillStyle = '#3a5a48'; x.fillRect(cx + 10, cy + 60, 108, 30); x.fillStyle = '#9fffb0'; x.font = '9px monospace'; x.fillText('CAM ' + (i + 1), cx + 6, cy + 12); }
      } else {   // the movie-night tape: the couch from above, five shapes. (Sometimes six.)
        x.fillStyle = '#101a16'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a3a30'; x.fillRect(60, 100, 390, 60);
        const n = st.six ? 6 : 5;
        for (let i = 0; i < n; i++) { const px = 90 + i * (360 / n), sh = i === 5 ? 0.92 : 1; x.fillStyle = i === 5 ? '#0a0e0c' : '#5a7a68'; x.beginPath(); x.arc(px, 92 * sh, 16, 0, 6.3); x.fill(); x.fillRect(px - 18, 100, 36, 50); }
        x.fillStyle = 'rgba(200,255,220,' + (0.1 + Math.random() * 0.06) + ')'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#9fffb0'; x.font = '12px monospace'; x.fillText('CAM 4 · COMMONS · DAY 112 · 21:4' + ((st.t | 0) % 10) + ':' + String((st.t * 30 | 0) % 60).padStart(2, '0'), 8, 16);
        if (st.rewind) { x.fillStyle = '#fff'; x.fillText('◀◀ REW', 430, 16); }
      }
      for (let y = 0; y < h; y += 3) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, y, w, 1); }
      S.feedTex.needsUpdate = true;
    });
  }
  S.feedState.mode = mode;
}

// Darren's tapes: little cassettes left around the ship. Optional. Each one plays a moment he recorded.
function tapes(list) {
  for (const t of list) {
    const m = tapeMesh(); m.position.copy(t.p); m.rotation.y = rand(-0.6, 0.6); G.world.add(m);
    use(V(t.p.x, 0, t.p.z), 'Play tape: ' + t.title, { r: 1.5 }).then(async () => {
      m.visible = false; F.tapes = F.tapes || {}; F.tapes[t.title] = 1; keep();
      HUD.caption(`DARREN'S TAPE · ${t.title} · ${Object.keys(F.tapes).length} found`, 0, 'tape' + t.title);
      hear('click', 'a tape clicks into the camera', null, 0.4);
      for (const [w, x] of t.lines) await line(w, x, { auto: true });
    }, () => {});
  }
}
export { prologue, ch1, ch2, tasks, fadeIn, fadeOut, setup, meta, feeds, tapes };
