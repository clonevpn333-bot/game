// MISSION 2 · THE CRADLE (2027). Its own crew, its own ship, its own monster.
// Tied to the Black Box through Mateo, pod two, Case and the kies. See STORY.md.
import { THREE, G, wait, waitFor, tween, rand, ease } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { keySwarm } from './swarm.js';
import { intrusiveBurst, hardCut, breathe, choice } from './trip.js';
import { gloveTint } from './viewmodel.js';
import {
  V, say, cut, play, camSet, camTo, fadeTo, card, objective, near, reach, npc, track, horror, portrait, PORTKEY,
  lastWords, ally, qteMash, qteHold, use, spawn, wave, cleared, giveLoadout, removeNpc, parts, deathMoment, stealth, watcher,
  patrol, scanner, unwatch, recShip, visor, holdProp, phoneProp, resetSpeakers, setSpeaker, sneakHint,
} from './story.js';
import { roverRun } from './m2rover.js';
import { cradleWorld, CR, planetWorld, LS, cavernWorld, CV, basementWorld, facilityWorld, QF, staticFrame, plainKey } from './m2world.js';

const PI = Math.PI;
const M2C = ['nickeh', 'kai', 'lacy', 'pollos', 'donut', 'fair', 'ron', 'ohne', 'jason'];
const NM = { nickeh: 'NICK', kai: 'KAI', lacy: 'LACY', pollos: 'POLLOS', donut: 'DR DONUT', fair: 'FAIR', hollis: 'HOLLIS', pratt: 'DR. PRATT', vance: 'VANCE', case27: 'CASE', tech: 'LAB TECH', guard: 'GUARD', matteo: 'MATEO', myron: 'MYRON', dax: 'DAX', ron: 'RON', ohne: 'OHNE', jason: 'JASON', mercer: 'MERCER' };
Object.assign(PORTKEY, { MYRON: 'myron', DAX: 'dax', RON: 'ron', OHNE: 'ohne', JASON: 'jason', MERCER: 'mercer', 'DR DONUT': 'donut', FAIR: 'fair', HOLLIS: 'hollis', 'DR. PRATT': 'pratt', VANCE: 'vance', 'LAB TECH': 'tech' });

// ---------------- helpers ----------------
let PLAYER = 'NICK';
// WHO YOU ARE. Every time the person holding the camera changes, you're told, big, with their face; a badge stays in
// the corner while you play; and Case's footage is framed as a phone screen, so it never feels like Nick's body cam.
const POV = {
  NICK: { key: 'nickeh', name: 'NICK EH 30', sub: 'COMMANDER OF THE CRADLE · HIS BODY CAM', col: '#7ad0ff', phone: false },
  CASE: { key: 'case', name: 'CASEOH', sub: 'ON EARTH · HIS PHONE', col: '#ffb347', phone: true },
};
let lastPov = null, phoneOn = false;
function povEl() {
  let el = document.getElementById('povbadge');
  if (!el) {
    const css = document.createElement('style');
    css.textContent = `#povbadge{position:absolute;left:14px;bottom:14px;z-index:30;font:bold 13px monospace;letter-spacing:1px;padding:4px 8px;background:rgba(0,0,0,.55);border-left:4px solid;pointer-events:none}
#povcard{position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;gap:22px;background:rgba(0,0,0,.82);opacity:0;transition:opacity .5s;pointer-events:none;font-family:monospace;color:#fff}
#povcard.on{opacity:1}#povcard canvas{width:150px;height:150px;border:3px solid;image-rendering:pixelated}
#povcard .t{font-size:16px;letter-spacing:4px;opacity:.8}#povcard .n{font-size:44px;font-weight:bold;letter-spacing:3px;margin:4px 0}#povcard .s{font-size:14px;letter-spacing:2px;opacity:.85}
#phoneframe{position:absolute;inset:0;z-index:25;pointer-events:none;display:none;border:10px solid #000;border-radius:34px;box-shadow:inset 0 0 0 2px #222, 0 0 0 40px #000}
#phoneframe .bar{position:absolute;top:6px;left:24px;right:24px;display:flex;justify-content:space-between;font:bold 12px monospace;color:#fff;opacity:.85}
#phoneframe .notch{position:absolute;top:-2px;left:50%;width:120px;height:18px;margin-left:-60px;background:#000;border-radius:0 0 12px 12px}`;
    document.head.appendChild(css);
    el = document.createElement('div'); el.id = 'povbadge'; document.body.appendChild(el);
    const c = document.createElement('div'); c.id = 'povcard'; c.innerHTML = '<canvas width="120" height="120"></canvas><div><div class="t">YOU ARE NOW</div><div class="n"></div><div class="s"></div></div>'; document.body.appendChild(c);
    const f = document.createElement('div'); f.id = 'phoneframe'; f.innerHTML = '<div class="notch"></div><div class="bar"><span>CASE\'S PHONE</span><span>● REC · 12%</span></div>'; document.body.appendChild(f);
    // only while you're actually playing Mission 2
    const tick = () => { const on = G.campaign === 'm2' && G.mode !== 'menu' && !document.querySelector('.menu:not(.hide)'); el.style.display = on ? '' : 'none'; f.style.display = on && phoneOn ? 'block' : 'none'; requestAnimationFrame(tick); };
    tick();
  }
  return el;
}
function pov(who) {
  PLAYER = who; const P = POV[who]; if (!P) return;
  const el = povEl(); el.textContent = `YOU · ${P.name}`; el.style.borderColor = P.col; el.style.color = P.col;
  phoneOn = P.phone;
  if (lastPov === who) return;
  lastPov = who;
  // the big card, after the chapter's title card has gone
  const run = G.run;
  setTimeout(() => {
    if (run !== G.run) return;
    const c = document.getElementById('povcard'), cv = c.querySelector('canvas'), x = cv.getContext('2d');
    x.fillStyle = '#0a0c10'; x.fillRect(0, 0, 120, 120); try { const pic = portrait(P.key), ph = 112, pw = ph * pic.width / pic.height; x.drawImage(pic, 60 - pw / 2, 4, pw, ph); } catch (e) { /* no portrait */ }
    cv.style.borderColor = P.col; c.querySelector('.n').textContent = P.name; c.querySelector('.n').style.color = P.col; c.querySelector('.s').textContent = P.sub;
    c.classList.add('on'); A.play('beep', 0.6);
    setTimeout(() => c.classList.remove('on'), 3200);
  }, 3300);
}
const me = (text, dur, o = {}) => say(PLAYER, text, dur, { radio: false, ...o });
function cn(key, pos, ry = 0, state = 'idle', o = {}) {
  const a = npc(key, pos, ry, state, o); a.key = key; a.name = NM[key] || key; setSpeaker(NM[key] || key.toUpperCase(), a); return a;
}
function strip(dark = {}) { HUD.crew(M2C.map((k) => ({ key: k, pic: portrait(k), name: NM[k], dark: !!dark[k], label: dark[k] }))); }
function lost(key, label = 'SIGNAL LOST') {
  if (!HUD.crewDark(key, label)) return;
  A.play('glitch', 0.6); A.play('beep', 0.7, 0, 0.15); A.play('beep', 0.7, 0, 0.45);
  HUD.caption(`${NM[key]}'S BODY CAM · ${label}`, 0, 'beep');
}
// the player looks at a point
function lookAt(p) { const P = G.player.pos; G.player.yaw = Math.atan2(-(p.x - P.x), -(p.z - P.z)); G.player.pitch = Math.atan2((p.y ?? 1.6) - 1.68, Math.hypot(p.x - P.x, p.z - P.z)); }
function faceTo(a, p) { const q = a.root.position; a.root.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); }
// put someone on a real seat (a Vector3 with .ry from cradleWorld's seats/chairs)
function sitOn(a, p) { a.root.position.set(p.x, 0, p.z); a.root.rotation.y = p.ry; a.state = 'sit'; a.lookTarget = null; if (a.col) a.col.on = false; }
function walkTo(a, p, speed = 1.7, state = 'walk') {
  const from = a.root.position.clone(), d = Math.hypot(p.x - from.x, p.z - from.z); if (d < 0.05) return Promise.resolve();
  a.state = state; faceTo(a, p); if (a.col) a.col.on = false;
  const to = V(p.x, from.y, p.z);
  return tween(d / speed, (k) => a.root.position.lerpVectors(from, to, k), ease.linear).then(() => { a.state = 'idle'; });
}
// the 👌. Fair has never said a word, to anyone, ever.
async function fairSign(a, dur = 2.6, txt = '(does the fair sign) 👌') {
  const prev = a.state; a.state = 'fair'; a.lookTarget = G.camera.position;
  await say('FAIR', txt, dur, { radio: false }); a.state = prev === 'fair' ? 'idle' : prev;
}
// a stream chat down the right edge (Kai's stream, Case's stream)
function chatBox(title, col = '#b48cff') {
  if (G.streamEnd) G.streamEnd();
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;right:14px;top:22%;max-height:44vh;overflow:hidden;width:min(30vw,270px);font:16px VT323,monospace;line-height:1.1;color:#eee;background:rgba(12,8,18,0.6);border-left:3px solid ${col};padding:6px 9px;z-index:12;pointer-events:none;text-shadow:0 1px 2px #000`;
  const h = document.createElement('b'); h.style.color = col; h.textContent = title; el.appendChild(h);
  document.body.appendChild(el);
  let auto = null;
  const box = {
    add(user, msg, c) { const d = document.createElement('div'); const u = document.createElement('span'); u.style.color = c || ['#7ad', '#e9a', '#ad7', '#fc6', '#c9f'][user.length % 5]; u.textContent = user + ': '; d.appendChild(u); d.appendChild(document.createTextNode(msg)); el.appendChild(d); while (el.children.length > 8) el.children[1].remove(); },
    auto(msgs, every = [0.6, 1.6]) { if (auto) auto(); let t = 0.3; auto = track((dt) => { if ((t -= dt) > 0) return; t = rand(every[0], every[1]); const [u, m] = msgs[(Math.random() * msgs.length) | 0]; box.add(u, m); }); },
    stop() { if (auto) { auto(); auto = null; } },
    end() { box.stop(); el.remove(); if (G.streamEnd === box.end) G.streamEnd = null; },
  };
  G.streamEnd = box.end;
  return box;
}
const USERS = ['diggerdan', 'pollosfan22', 'nanaB', 'xX_kie_Xx', 'fairenjoyer', 'kaiwatcher', 'moonbus', 'cradlewatch', 'lockpick44', 'notabot', 'ehhhh30', 'sleepyhead'];
const cm = (...msgs) => msgs.map((m, i) => [USERS[(i * 7 + m.length) % USERS.length], m]);
function nannyTalk(text, dur) { return say('NANNY', text, dur, { radio: false }); }
function crewSetup(rec = 'N.E.30 · BODY CAM · THE CRADLE') { resetSpeakers(); pov('NICK'); recShip(rec, ''); gloveTint(null); visor(false); }
async function story(chapter, title, sub) { await hardCut(chapter, title, sub, 2.6); }
// the faces of the Cradle's crew drawn into a TV feed
function camcorderProp() {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.5, metalness: 0.3 });
  const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.16), body); g.add(m1);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.06, 12), body); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.005, 0.1); g.add(lens);
  const rl = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2a20 })); rl.position.set(0.02, 0.05, 0.06); g.add(rl);   // the tally light
  return g;
}
// key: one face, or a list for a desk two-shot
function tvFace(x, w, h, key, cap, t, gold = false) {
  x.fillStyle = '#0a0c10'; x.fillRect(0, 0, w, h);
  const keys = [].concat(key);
  keys.forEach((k, i) => { const pic = portrait(k), ph = h * (keys.length > 1 ? 0.74 : 0.86), pw = ph * pic.width / pic.height; x.globalAlpha = 0.92; x.drawImage(pic, w * (i + 0.5) / keys.length - pw / 2, keys.length > 1 ? 10 : 4, pw, ph); x.globalAlpha = 1; });
  if (gold) { x.fillStyle = `rgba(255,186,40,${0.16 + 0.1 * Math.sin(t * 7)})`; x.fillRect(0, 0, w, h); if (Math.sin(t * 13) > 0.8) { x.fillStyle = 'rgba(255,220,120,0.5)'; x.fillRect(0, (t * 60) % h, w, 3); } }
  x.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 2) x.fillRect(0, y, w, 1);
  x.fillStyle = '#ff4030'; x.font = 'bold 10px monospace'; if ((t * 2 | 0) % 2) x.fillText('● REC', 6, 12);
  x.fillStyle = '#fff'; x.font = 'bold 11px monospace'; x.fillText(cap, 6, h - 6);
}

// =====================================================================
// M0 · THE BEACON. October 2026. Case's basement, the CASE KNOWS stream, 3 AM.
// =====================================================================
async function m0() {
  resetSpeakers(); pov('CASE'); recShip('CASE KNOWS · LIVE', ''); gloveTint(0xf3cfb3); visor(false);
  const ref = basementWorld();
  G.clockDate = 'OCT 14 2026'; G.clockBase = 3 * 3600 + 2 * 60;
  HUD.setLoc('CASE\'S BASEMENT · 03:02');
  G.player.reset(V(14, 0, 7.6), 0); lookAt(V(14, 1.1, 4.6));
  const [mL, mC, mR] = ref.mons;
  const chat = chatBox('CASE KNOWS · 212 watching', '#ffb347');
  chat.auto(cm('case go to bed', 'KIES ARE REAL', 'bro its 3am', 'w stream', 'play minecraft', 'fifteen years of this lmao', 'he is cooking', 'case is cooked 💀', 'what is a kie', 'lore', 'mateo???', 'first'));
  mL.draw = (x, w, h, t) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb347'; x.font = 'bold 14px monospace'; x.fillText('CASE KNOWS', 8, 20); x.fillStyle = '#ccc'; x.font = '11px monospace'; for (let i = 0; i < 6; i++) x.fillText(['the kies are real', 'O-9 never landed', 'pod 2 is still out there', 'JOE ?', '08:41', 'they learn voices'][(i + (t | 0)) % 6], 8, 40 + i * 12); };
  mC.draw = (x, w, h, t) => { x.fillStyle = '#05080a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5df08a'; x.beginPath(); for (let i = 0; i < w; i++) { const y = h / 2 + Math.sin(i * 0.2 + t * 8) * (ref.wave || 2) * Math.sin(i * 0.031 + t) ; if (i) x.lineTo(i, y); else x.moveTo(i, y); } x.stroke(); x.fillStyle = '#5df08a'; x.font = '10px monospace'; x.fillText('SIGNAL 2026-10-07 · DISH: PRIVATE · AZ', 6, 12); };
  mR.draw = (x, w, h) => staticFrame(x, w, h);
  await cut(async () => {
    HUD.fade(1);
    await hardCut('OCTOBER 14, 2026 · 03:02', 'THE BEACON', 'fifteen years after the Black Box', 2.6);
    camSet(V(14, 1.25, 6.8), V(14, 1.1, 4.6));
    await fadeTo(0, 1.6);
    await say('CASE', 'Chat. Chat, I\'m not crazy. Fifteen years I been telling y\'all.', 3.4, { radio: false });
    await G.evidence('m2_beacon_printout');
    chat.add('notabot', 'here we go again');
    await say('CASE', 'Some guy in Arizona pointed a dish at the sky last week. Hobby guy. Look what it heard.', 3.6, { radio: false });
  }, { letterbox: false });
  play(); HUD.caption('WASD to move · E to use', 0, 'hint');
  objective('Play the file for chat', V(14, 0.9, 5.2), 'PLAY');
  await use(V(14, 0.9, 5.2), 'Play the recording', { r: 2.4 });
  objective('');
  await cut(async () => {
    camSet(V(14, 1.2, 6.2), V(14, 1.1, 4.6));
    chat.stop(); A.play('click', 1); A.play('radio', 0.8); ref.wave = 14; HUD.caption('a hiss · a voice under it');
    await wait(1.2);
    await say('MATEO', '(the beacon · pod two · still transmitting) ...the kies are chasing me. The kies are chasing me. If anybody gets this, pod two, I\'m on a...', 5, { radio: true });
    chat.add('fairenjoyer', 'WHAT'); chat.add('lockpick44', 'thats AI'); chat.add('nanaB', 'is that mateo from the meme');
    await say('CASE', 'That\'s Mateo. That\'s pod two. It\'s still on.', 2.6, { radio: false });
    await say('CASE', 'They found where it\'s coming from. A planet. Nobody knew it was there. No sun. It\'s just drifting out past Neptune.', 4.4, { radio: false });
    await wait(0.8); ref.wave = 22; A.play('glitch', 0.5);
    await say('"MATEO"', '(the loop changes) ...Case? Case, is that you? Come see. Come see, Case.', 4, { radio: true });
    ref.wave = 2;
    chat.add('moonbus', 'BRO'); chat.add('sleepyhead', 'it said ur name'); chat.add('diggerdan', 'chat he edited that');
    await say('CASE', '...That part\'s new.', 2.4, { radio: false });
    HUD.caption('a timestamp in the file header · 08:41 · the same on every loop');
    chat.add('lockpick44', 'why does it say 8:41');
    await say('CASE', 'And every loop\'s got the same time stamped on it. Eight forty-one. It\'s not when it was sent. It\'s like it\'s counting down to something.', 4.6, { radio: false });
    // the news
    HUD.news('AGENCY ANNOUNCES "MISSION 2" TO ROGUE PLANET', 'WNX NEWS · LIVE', 'CREW TO BE REVEALED ON A LIVESTREAM · A PARODY NEWS NETWORK · LOCKSMITH: A "ROGUE PLANET" PAST NEPTUNE · ');
    mR.draw = (x, w, h, t) => tvFace(x, w, h, (t | 0) % 6 < 3 ? 'kai' : 'nickeh', 'WNX · MISSION 2 · LIVE', t);
    A.play('beep', 0.6);
    camTo(V(14.4, 1.2, 6), V(14.85, 1.12, 4.7), 1.2);
    await say('KAI', '(on the news, live) CHAT. CHAT! We going to SPACE! For real for real! They put me on the crew!', 4, { radio: true });
    await say('NICK', '(on the news) Hey everybody! We\'re gonna go get pod two and bring that man home, eh! Let\'s go!', 4, { radio: true });
    await say('KAI', '(on the news) Crew\'s me, Nick, Lacy flying the thing, Los Pollos on the food, Dr Donut on the drill, and... Fair.', 4.6, { radio: true });
    chat.add('kaiwatcher', 'who is fair'); chat.add('pollosfan22', 'fair doesnt talk'); chat.add('fairenjoyer', '👌'); chat.add('diggerdan', 'dr donut is such a digger 💀');
    await say('CASE', 'No. No no no no no.', 2.2, { radio: false });
    HUD.news(null);
  }, { letterbox: false });
  play();
  objective('Call in to Kai\'s stream', ref.phone, 'PHONE');
  await use(V(13.4, 0.82, 5.5), 'Call in', { r: 2.4 });
  objective('');
  await cut(async () => {
    camSet(V(13.6, 1.3, 6.4), V(13.2, 0.9, 4.8));
    A.play('beep', 0.6); await wait(0.5); A.play('beep', 0.6); await wait(0.7); A.play('radio', 0.7);
    await say('KAI', '(phone) Yo, we got a caller! You\'re on with Kai, Mission 2, who this?', 3.4, { radio: true });
    await say('CASE', 'It\'s Case.', 1.8, { radio: false });
    await say('KAI', '(phone) ...CASEOH? Chat! CHAT, CaseOh called in!', 3, { radio: true });
    await say('CASE', 'Kai. Listen. Don\'t go. Whatever\'s down there\'s been waiting fifteen years. It learned Mateo\'s voice. It\'s gonna learn yours.', 5, { radio: false });
    await say('KAI', '(phone) Chat, he trolling. ...He\'s not trolling. Chat, he\'s not trolling.', 3.2, { radio: true });
    await say('NICK', '(phone) Hey, Case! Huge fan, buddy. We\'re gonna bring Mateo home. I promise, eh.', 3.8, { radio: true });
    await say('CASE', 'Mateo\'s not what\'s down there, Nick.', 2.6, { radio: false });
    A.play('click', 1); HUD.caption('Case hangs up');
    await wait(1.4);
    ref.wave = 18; A.play('glitch', 0.6); G.glitchT = 0.4;
    await say('"CASE"', '(the beacon, from the speakers, in Case\'s own voice) ...Don\'t go.', 3.2, { radio: true });
    ref.wave = 2;
    await say('CASE', '...I didn\'t say that one.', 2.4, { radio: false });
    chat.end();
    await fadeTo(1, 1.2);
    await card('MISSION 2', 'THE CRADLE', 'launch: January 2, 2027', 3.6);
  }, { letterbox: false });
}

// =====================================================================
// M1 · THE CRADLE. Day 1. Nick Eh 30's body cam. Meet the crew, movie night.
// =====================================================================
function cradleCrew(ref, o = {}) {
  const c = {};
  if (o.kai !== false) { c.kai = cn('kai', o.kaiAt || CR.ring(30), PI * 0.5, 'stream', { collide: false }); holdProp(c.kai, phoneProp(), 'R'); }
  if (o.pollos !== false) c.pollos = cn('pollos', o.pollosAt || V(24, 0, 5.7), PI, 'fix');
  if (o.donut !== false) c.donut = cn('donut', o.donutAt || V(26, 0, 27.6), PI, 'fix');
  if (o.lacy !== false) c.lacy = cn('lacy', o.lacyAt || V(10, 0, 29.4), PI, 'pilot', { collide: false });
  if (o.fair !== false) c.fair = cn('fair', o.fairAt || CR.ring(52), 0, 'idle');
  if (o.hollis) c.hollis = cn('hollis', o.hollisAt || CR.ring(60), PI / 2, 'fix');
  if (o.pratt) c.pratt = cn('pratt', o.prattAt || V(58, 0, 6), 0, 'idle');
  if (o.vance) c.vance = cn('vance', o.vanceAt || V(42, 0, 6.2), PI, 'idle');
  if (o.ron) c.ron = cn('ron', o.ronAt || V(12.5, 0, 10), -PI * 0.8, 'idle');
  if (o.ohne) c.ohne = cn('ohne', o.ohneAt || V(55.5, 0, 26.5), PI / 2, 'idle');
  if (o.jason) c.jason = cn('jason', o.jasonAt || V(39.5, 0, 26.5), PI * 0.6, 'idle');
  if (o.mercer) c.mercer = cn('mercer', o.mercerAt || CR.ring(66), -PI / 2, 'idle');
  return c;
}
async function m1() {
  crewSetup();
  const ref = cradleWorld({ rot: 0.06 }); A.loop('cradle', true);
  G.clockDate = 'JAN 02 2027'; G.clockBase = 8 * 3600 + 30 * 60;
  HUD.setLoc('THE CRADLE · BUNKS · DAY 1');
  const c = cradleCrew(ref, { hollis: true, pratt: true, vance: true, ron: true, ohne: true, jason: true, mercer: true });
  G.player.reset(V(42, 0, 27), 0); lookAt(V(42, 1.5, 18));
  strip();
  await cut(async () => {
    HUD.fade(1);
    await hardCut('JANUARY 2, 2027 · DAY 1', 'THE CRADLE', '417 days to go', 2.6);
    HUD.lids(1); await fadeTo(0, 0.6);
    await tween(2.2, (k) => HUD.lids(1 - k * k));
    await nannyTalk('Good morning, Nick! It\'s day one. Earth is two million kilometres behind us, and you are doing great.', 4.4);
    await me('Morning, Nanny! Let\'s go, eh!', 2.4);
    await nannyTalk('That\'s the spirit. Your crew is up. Say good morning!', 3);
  }, { letterbox: false });
  play(); HUD.caption('WASD to move · E to use · go and find everyone', 0, 'hint');
  // say good morning: walk up to each of them
  // one quick beat each: who they are, and one thing that comes back later
  const visits = [
    { a: c.kai, at: () => c.kai.root.position, run: async () => {
      await say('KAI', 'Chat, say good morning to the Commander! Forty million people watching us eat cereal in space.', 3.6);
    } },
    { a: c.pollos, at: () => c.pollos.root.position, run: async () => {
      await say('POLLOS', 'Kitchen\'s stocked, Commander. Four hundred and twenty days of food. I count it every night. Every night.', 4);
    } },
    { a: c.donut, at: () => c.donut.root.position, run: async () => {
      await say('DR DONUT', 'Forty-metre core drill. The second we land, I\'m going all the way down, Nick.', 3.2);
    } },
    { a: c.lacy, at: () => c.lacy.root.position, run: async () => {
      await say('LACY', 'Two hundred and fifteen days to LOCKSMITH. Steady as a bus. Go away, Nick.', 3);
    } },
    { a: c.fair, at: () => c.fair.root.position, run: async () => {
      HUD.caption('Fair holds up a notepad · DON\'T TALK NEAR THE SPEAKERS · IT\'S LEARNING');
      await wait(2.6);
      await me('Nanny? She\'s just the ship, buddy.', 2.2);
      HUD.caption('Fair underlines IT · twice');
      await fairSign(c.fair, 2, '(puts the notepad away · makes the sign, slowly) 👌');
    } },
    { a: c.ron, at: () => c.ron.root.position, run: async () => {
      await say('RON', 'Den\'s set up. Two controllers. You\'re on, Commander. Tonight.', 2.8);
    } },
    { a: c.ohne, at: () => c.ohne.root.position, run: async () => {
      await say('OHNE', '(quiet) Three crates in here stamped for the drill bay. Nothing on the manifest. Who loaded these?', 3.8);
      await G.evidence('m2_crates');
      await me('Hollis did the stores. Ask him, eh.', 2);
    } },
    { a: c.jason, at: () => c.jason.root.position, run: async () => {
      await say('JASON', 'Chat said I can\'t backflip in point-nine g. WATCH—', 2.4);
      A.play('hurt', 0.4); HUD.caption('a thud · a bunk ladder rattles');
      await say('JASON', 'I\'m good! That counted.', 1.8);
    } },
  ];
  const barks = [
    { a: c.hollis, line: ['HOLLIS', 'Ring\'s at point-nine-two g, Commander. She\'ll hold. She\'ll hold for four hundred days.'], after: async () => {
      await nannyTalk('Welcome back, Commander Reyes!', 2.2);
      await say('HOLLIS', '(doesn\'t look up) ...First time aboard, Nanny.', 2.6);
    } },
    { a: c.pratt, line: ['DR. PRATT', '(quietly) Commander. If I ever ask to go into cryo early... just say yes. Please. Don\'t ask me why.'] },
    { a: c.vance, line: ['VANCE', 'Six cryo pods. Hope we never need \'em, eh? That\'s what you say, right? "Eh?"'] },
    { a: c.mercer, line: ['MERCER', 'Lieutenant Mercer, ship security. Don\'t mind me, Commander. I\'m only here for the paperwork.'] },
  ];
  let busy = false, done = 0;
  const upd = () => {
    const P = G.player.pos, left = visits.filter((v) => !v.done).sort((a, b) => a.at().distanceTo(P) - b.at().distanceTo(P));
    const n = left[0]; objective(`Say good morning to the crew (${done}/${visits.length})`, n ? n.at() : null, n ? NM[n.a.key] : '');
  };
  upd();
  const stopV = track(() => {
    if (busy || G.mode !== 'play') return;
    for (const v of visits) {
      if (v.done || !near(v.at(), 3.2)) continue;
      v.done = true; busy = true; v.a.lookTarget = G.camera.position; if (v.a.state !== 'pilot') { faceTo(v.a, G.player.pos); v.a.state = v.a === c.fair ? 'idle' : v.a.state; }
      // a short conversation: letterbox, the camera cuts to whoever's talking, SPACE moves it along
      const run = G.run;
      cut(() => v.run(), { shots: true }).then(() => { if (run !== G.run) return; play(); busy = false; done++; upd(); }, () => {});
      return;
    }
    for (const b of barks) { if (b.done || !near(b.a.root.position, 3)) continue; b.done = true; busy = true; b.a.lookTarget = G.camera.position; faceTo(b.a, G.player.pos); say(b.line[0], b.line[1], 3.6).then(() => b.after && b.after()).then(() => { busy = false; }, () => {}); return; }
  });
  // 08:41: every lock on the ring opens at once. Nobody touched them.
  G.clockBase = 8 * 3600 + 40 * 60 + 20 - G.gameTime;
  let at841 = false;
  const stopL = track(() => {
    if (at841 || busy || G.mode !== 'play' || G.clockBase + G.gameTime < 8 * 3600 + 41 * 60) return;
    at841 = true; busy = true;
    (async () => {
      A.play('click', 1); A.play('door', 0.7, -0.6, 0.1); A.play('door', 0.7, 0.6, 0.3); A.play('click', 0.8, 0.4, 0.45);
      HUD.caption('08:41 · every lock on the ring clicks open at once · nobody touched them');
      await nannyTalk('Oops! Every door just unlocked itself. Silly me. Locking them all again!', 3.4);
      A.play('click', 0.8); busy = false;
    })();
  });
  await waitFor(() => done >= visits.length);
  stopV(); stopL();
  // MOVIE NIGHT
  G.clockBase = 20 * 3600 + 5 * 60 - G.gameTime;
  objective('Movie night in the Den', CR.den, 'THE DEN');
  HUD.setLoc('THE CRADLE · DAY 1 · 20:05');
  await nannyTalk('Movie night in the Den! Everybody! I picked something calming.', 3);
  await reach(CR.den, 3.5);
  objective('');
  await cut(async () => {
    // everyone on the couches
    const seat = (a, p, ry) => { a.root.position.set(p.x, 0, p.z); a.root.rotation.y = p.ry ?? ry; a.state = 'sit'; a.lookTarget = null; if (a.col) a.col.on = false; };
    if (c.kai.hold) c.kai.hold('R', null);
    seat(c.kai, ref.seats[0]); seat(c.donut, ref.seats[1]); seat(c.ron, ref.seats[2]); seat(c.pollos, ref.seats[3]); seat(c.lacy, ref.seats[4]);
    seat(c.ohne, ref.seats[5]); seat(c.fair, ref.seats[6]); seat(c.jason, ref.seats[7]);
    for (const a of [c.hollis, c.pratt, c.vance, c.mercer]) removeNpc(a);
    ref.tv.draw = (x, w, h, t) => { x.fillStyle = '#04040c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = '#fff'; x.fillRect((i * 53 + t * 30 * (1 + i % 3)) % w, (i * 37) % h, 1, 1); } const sx = (t * 25) % (w + 60) - 40; x.fillStyle = '#c8c0b0'; x.fillRect(sx, h * 0.45, 40, 10); x.fillRect(sx + 10, h * 0.42, 14, 4); x.fillStyle = '#ffb347'; x.fillRect(sx - 6, h * 0.47, 6, 5); x.fillStyle = '#fff'; x.font = 'bold 12px monospace'; x.fillText('SPACE BUS III: THE RETURN', 8, 16); };
    camSet(V(12.5, 1.6, 11.6), V(9.5, 0.9, 8));
    A.loop('cradle', false); A.play('ui', 0.5);
    await say('KAI', 'Chat, movie night on the Cradle. Nanny picked it.', 2.6);
    await nannyTalk('Space Bus Three! It\'s calming!', 2);
    await say('LACY', 'It\'s a movie about a bus. In space.', 2.2);
    camTo(V(10, 1.5, 11), V(10, 1.75, 4.2), 3);
    await wait(2.5);
    // the TV changes channel by itself
    ref.tv.draw = (x, w, h) => staticFrame(x, w, h); A.play('glitch', 0.6); G.glitchT = 0.4; HUD.caption('the TV cuts to static');
    await wait(1.2);
    ref.tv.draw = (x, w, h, t) => { x.fillStyle = '#05080a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffc040'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < w; i++) { const y = h / 2 + Math.sin(i * 0.15 + t * 9) * 18 * Math.sin(i * 0.02 + t); if (i) x.lineTo(i, y); else x.moveTo(i, y); } x.stroke(); x.fillStyle = '#ffc040'; x.font = 'bold 12px monospace'; x.fillText('LOCKSMITH · BEACON · LIVE', 8, 16); };
    await say('MATEO', '(on the TV) ...the kies are chasing me. The kies are chasing me...', 3.6, { radio: true });
    await nannyTalk('I\'m sorry. I didn\'t put that on.', 2.4);
    A.play('glitch', 0.5);
    await say('"NICK"', '(from the TV, in your voice) Let\'s go, eh.', 2.8, { radio: true });
    HUD.caption('nobody moves');
    camTo(V(10, 1.4, 6.5), V(10, 1.0, 10.2), 1.6);
    for (const a of [c.kai, c.donut, c.pollos, c.lacy, c.ron, c.ohne, c.jason]) a.lookTarget = G.camera.position;
    await wait(1.8);
    await me('...I didn\'t say that.', 2.2);
    c.fair.state = 'idle'; c.fair.root.position.set(13.6, 0, 8); c.fair.lookTarget = V(10, 1.75, 4.1);
    HUD.caption('Fair stands up · he doesn\'t make the sign');
    await wait(1.8);
    await say('KAI', 'Chat... chat, I\'m gonna end the stream for a sec.', 2.8);
    await fadeTo(1, 1.4);
    await hardCut('DAY 1', '', '"everything is going to be okay" · NANNY', 2.4);
  }, { shots: true });
}

// =====================================================================
// M2 · DAY 212. One thread through five hard cuts: THE FOOD.
// A rock (or something) opens the stores and half the food goes into space. Nick has to make what's left last.
// Every cut opens on the math: how much food, how far home. Then the math stops adding up.
// =====================================================================
const MATH = (food, home) => `FOOD: ${food} DAYS LEFT · HOME: ${home} DAYS AWAY`;
// a set of jobs to do in any order (an E prompt on each). Resolves when they're all done, or when stop() is called.
function jobs(items, onEach) {
  let n = 0, busy = false, stopped = false;
  const its = items.map((x) => {
    const it = { pos: x.pos, label: x.label, r: x.r || 2.4, hold: x.hold, enabled: true, use: () => {
      if (busy || x.done) return; busy = true; x.done = true; const k = G.interactables.indexOf(it); if (k >= 0) G.interactables.splice(k, 1);
      Promise.resolve(x.run && x.run()).then(() => { busy = false; n++; onEach && onEach(n); }, () => { busy = false; });
    } };
    return it;
  });
  G.interactables.push(...its);
  const stop = () => { stopped = true; its.forEach((it) => { const k = G.interactables.indexOf(it); if (k >= 0) G.interactables.splice(k, 1); }); };
  return { done: waitFor(() => stopped || n >= items.length).then(() => { stop(); return n; }), stop, count: () => n };
}

async function m2a() {   // DAY 98: the strike. Save what food you can, then seal the stores.
  crewSetup();
  const ref = cradleWorld({ rot: 0.3 }); A.loop('cradle', true); strip();
  G.clockDate = 'APR 09 2027'; G.clockBase = 14 * 3600 + 12 * 60;
  HUD.setLoc('THE CRADLE · GALLEY · DAY 98');
  const c = cradleCrew(ref, { kai: false, lacy: false, donutAt: V(26, 0, 10.4), pollosAt: V(57, 0, 25) });
  sitOn(c.donut, ref.chairs[3]);
  G.player.reset(V(26, 0, 11), 0);
  await cut(async () => {
    HUD.fade(1); await hardCut('APRIL 9, 2027 · DAY 98', 'THE STORES', MATH(320, 319), 3);
    await fadeTo(0, 0.6);
    await say('POLLOS', '(radio, from the stores) Inventory\'s done, Nick. Three hundred twenty days of food. Three-nineteen days to home. One day spare, baby.', 5, { radio: true });
    await me('One day spare. I\'ll take it, eh.', 2.2);
  }, { letterbox: false });
  play();
  await wait(1.4);
  // the strike
  A.play('boom', 1); A.play('crit', 1); G.shake = 1.4; A.loop('alarm', true); G.glitchT = 0.6; HUD.caption('the whole ring shudders · a deep metal BANG from the stores');
  ref.lamps.forEach((l) => { l.color.set(0xff3020); });
  A.loop('wind', true);
  await nannyTalk('Hull breach in Food Stores! The food is being pulled out into space. Nick, Pollos needs you in the stores NOW!', 4.2);
  objective('Get to Food Stores · the food is going out into space', V(58, 0, 21), 'STORES');
  await reach(V(58, 0, 22.5), 2.6);
  // inside: crates sliding toward a hole in the back wall. Grab what you can.
  const hole = V(58, 1.2, 31.6), crateM = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.85 }), lbl = new THREE.MeshStandardMaterial({ color: 0xe8d8a0, roughness: 0.8 });
  const spots = [V(54.6, 0, 25.6), V(61.4, 0, 25.4), V(55, 0, 29.6), V(61, 0, 29.8), V(58, 0, 27.4)];
  const crates = spots.map((p) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.55), crateM); b.position.y = 0.28; g.add(b); const t = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.18), lbl); t.position.set(0, 0.32, 0.28); g.add(t); g.position.copy(p); G.world.add(g); return g; });
  // the breach: a torn hole in the back wall, black and full of stars, the metal petals bent OUT
  const hc = document.createElement('canvas'); hc.width = hc.height = 256; { const x = hc.getContext('2d'); x.clearRect(0, 0, 256, 256);
    const pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, r = 70 + rand(-26, 30); pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
    x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath();
    x.lineWidth = 16; x.strokeStyle = '#8a8478'; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#d8cdb0'; x.stroke(); x.fillStyle = '#010104'; x.fill();
    x.save(); x.clip(); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${rand(0.3, 1)})`; x.fillRect(rand(40, 216), rand(40, 216), rand(1, 2.4), rand(1, 2.4)); } x.restore(); }
  const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace;
  const breach = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: ht, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: false }));
  breach.position.set(58, 1.4, 31.95); breach.rotation.y = PI; G.world.add(breach);
  // the shelves get stripped: pack after pack tears loose and goes tumbling out of the hole. You watch half the food go.
  const SH = ref.shelves, flying = [], dm = new THREE.Object3D(); let ripT = 0, ripping = true, lost = 0;
  const total = SH.packs.filter((p) => p.on).length;
  const rip = track((dt) => {
    ripT += dt;
    if (ripping) while (ripT > 0.07) { ripT -= 0.07; const on = SH.packs.filter((p) => p.on); if (!on.length || lost > total * 0.55) { ripping = false; break; }
      const p = on[(Math.random() * on.length) | 0]; p.on = false; lost++; flying.push({ p: p.p.clone(), v: V(rand(-0.5, 0.5), rand(0, 0.6), rand(-0.3, 0.3)), r: V(rand(-6, 6), rand(-6, 6), rand(-6, 6)), e: V(), i: p.i, out: 0 }); }
    for (let k = flying.length - 1; k >= 0; k--) { const f = flying[k];
      if (!f.out) { const dx = hole.x - f.p.x, dy = hole.y - f.p.y, dz = hole.z - f.p.z, dd = Math.hypot(dx, dy, dz) || 1; f.v.x += dx / dd * 22 * dt; f.v.y += dy / dd * 22 * dt; f.v.z += dz / dd * 22 * dt; if (dd < 0.7) f.out = 1; }
      else f.v.z += 30 * dt;
      f.p.addScaledVector(f.v, dt); f.e.addScaledVector(f.r, dt);
      dm.position.copy(f.p); dm.rotation.set(f.e.x, f.e.y, f.e.z); dm.scale.setScalar(f.p.z > 33 ? 0 : 1); dm.updateMatrix(); SH.im.setMatrixAt(f.i, dm.matrix);
      if (f.p.z > 33) flying.splice(k, 1); }
    SH.im.instanceMatrix.needsUpdate = true;
  });
  HUD.caption('the back shelves are tearing loose · ration packs tumble through the air and out of the hole into space');
  c.pollos.state = 'fix'; c.pollos.lookTarget = hole;
  await say('POLLOS', 'NICK! The crates! Grab the crates, get \'em out the door! I can\'t hold the hatch AND do this!', 3.4);
  let left = 22, saved = 0;
  const label = () => objective(`Save the food crates before they're sucked out (${saved}/${spots.length}) · ${Math.max(0, Math.ceil(left))}s`, null, '');
  label();
  const J = jobs(crates.map((g, i) => ({ pos: V(spots[i].x, 0, spots[i].z), label: 'Drag the crate out', hold: 0.7, r: 2.2,
    run: () => { saved++; A.play('door', 0.4); g.visible = false; HUD.caption(`crate ${saved} · dragged out to the ring`); label(); } })));
  const pull = track((dt) => {
    left -= dt; label();
    // the hole pulls on everything: the crates creep toward it, and so do you
    crates.forEach((g) => { if (!g.visible) return; g.position.lerp(V(hole.x, 0, hole.z), dt * 0.018); g.rotation.y += dt * 0.2; });
    const P = G.player.pos, dx = hole.x - P.x, dz = hole.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (P.z > 23) { G.player.vel.x += dx / d * dt * 3.2; G.player.vel.z += dz / d * dt * 3.2; G.shake = Math.max(G.shake, 0.15); }
    if (left <= 0) J.stop();
  });
  await J.done; pull();
  // what's left goes out the hole
  for (const g of crates) if (g.visible) { const from = g.position.clone(); tween(0.7, (k) => { g.position.lerpVectors(from, hole, k); g.rotation.x += 0.2; }).then(() => { g.visible = false; }); }
  A.play('whoosh', 0.8); HUD.caption(saved >= spots.length ? 'you got every crate out' : `${spots.length - saved} crate${spots.length - saved > 1 ? 's' : ''} tumble out the hole into the dark`);
  await wait(0.8);
  // seal it
  objective('');
  walkTo(c.pollos, V(58, 0, 21.4), 3.6, 'run');
  await say('POLLOS', 'OUT! Get out of the stores! I\'m shutting the stores HATCH, the big door behind you!', 2.6);
  await say('POLLOS', 'We can\'t plug the hole, Nick, but we can shut the room! Close that door and the hole only gets what\'s in there. Leave it open and it sucks the air out of the whole ring!', 4.6);
  await me('The food\'s still in there!', 1.4);
  await say('POLLOS', 'The food\'s GONE, Nick! Pick, the food or the air! MOVE!', 2.2);
  HUD.caption('the stores hatch: a heavy sliding door between the stores and the ring corridor · shut it and the breach is sealed off');
  objective('Get out into the ring and drag the stores hatch shut (seal off the breach)', V(58, 0, 20.5), 'HATCH');
  await reach(V(58, 0, 20.5), 2.2);
  objective('');
  const r = await qteHold('HOLD to drag the stores hatch shut', 4, (slip) => { if (slip) A.play('crit', 0.4); });
  A.play('door', 1); A.loop('wind', false); A.loop('alarm', false); HUD.caption('the stores hatch slams shut · the breach is sealed off behind it · the wind stops · the ring keeps its air');
  ref.lamps.forEach((l) => { l.color.set(0xffe2b8); });
  crates.forEach((g) => g.removeFromParent()); rip();
  HUD.caption(`through the hatch window: the shelves behind you are half bare · ${lost} packs gone`);
  G.m2Saved = saved;
  await cut(async () => {
    camSet(V(56.6, 1.6, 18.6), V(58, 1.3, 20.8));
    await say('POLLOS', r > 0.5 ? '...You got it. You got it, Nick.' : '...It\'s shut. It\'s shut.', 2.2);
    await say('POLLOS', saved >= 4 ? 'We still lost the back shelves. Half the food, Nick. Half of it went out the side of the ship.' : 'Half the food, Nick. More than half. It went out the side of the ship.', 4);
    await say('POLLOS', 'One day spare. Now we\'re short by a hundred and fifty days.', 3.2);
    await me('Then we eat half. Starting tonight. Half rations, everybody, all the way home. That\'s the math.', 4);
    await say('OHNE', '(radio) Nick. Look at the hatch frame. The metal\'s bent OUT. Outward. A rock doesn\'t hit you from the inside.', 4.4, { radio: true });
    await say('MERCER', '(radio) Security has it, Ohne. Micrometeorite. It\'s in the report.', 3, { radio: true });
    await say('OHNE', '(radio) ...There\'s already a report?', 2.4, { radio: true });
    await G.evidence('m2_hatch_out');
    await me('(quiet) ...Bent outward.', 2);
    await fadeTo(1, 1);
  }, { shots: true });
}

async function m2b() {   // DAY 140: half rations. Hand them out. Vance didn't come.
  crewSetup();
  const ref = cradleWorld({ rot: 0.5 }); A.loop('cradle', true); strip();
  G.clockDate = 'MAY 21 2027'; G.clockBase = 19 * 3600;
  HUD.setLoc('THE CRADLE · GALLEY · DAY 140 · DINNER');
  const c = cradleCrew(ref, { lacy: false, kaiAt: V(25, 0, 10.4), donutAt: V(26.8, 0, 10.4), fairAt: V(28.2, 0, 8.6), pollosAt: V(26, 0, 6.9), vance: true, ron: true, jason: true });
  sitOn(c.kai, ref.chairs[1]); sitOn(c.donut, ref.chairs[5]); sitOn(c.ron, ref.chairs[2]); sitOn(c.jason, ref.chairs[6]); sitOn(c.fair, ref.chairs[3]);
  c.pollos.state = 'fix'; c.pollos.root.rotation.y = 0;
  c.vance.root.position.set(41, 0, 6.6); c.vance.root.rotation.y = PI; c.vance.state = 'huddle';
  ref.screens.forEach((s) => { s.material.color.setRGB(0.85, 0.75, 0.7); });
  G.player.reset(V(26, 0, 12.6), PI);
  await cut(async () => {
    HUD.fade(1); await hardCut('MAY 21, 2027 · DAY 140', 'HALF RATIONS', MATH('138 at half rations', 277), 3.2);
    camSet(V(28.5, 1.6, 11.5), V(26, 0.9, 8.4)); await fadeTo(0, 0.8);
    await say('POLLOS', 'Half a scoop each. If everybody eats half, every night, we get home with nothing left. Nothing. No room for mistakes.', 4.6);
    await say('POLLOS', 'Hand \'em out, Commander. They take it better from you.', 2.8);
  }, { shots: true });
  play();
  objective('Take the ration tray from Pollos', V(26, 0, 7.6), 'POLLOS');
  await use(V(26, 0, 7.6), 'Take the ration tray', { r: 2.4 });
  A.play('click', 0.6); HUD.caption('a tray of half scoops · grey, warm');
  const eaters = [
    { a: c.kai, line: ['KAI', 'Half a scoop. Chat, this is content. ...It\'s not content. Thanks, Nick.'] },
    { a: c.donut, line: ['DR DONUT', '(quiet) Thanks, Nick. ...You eating yours?'] },
    { a: c.ron, line: ['RON', 'I\'d trade both controllers for a second scoop. Both.'] },
    { a: c.jason, line: ['JASON', 'Chat says eat it slow so it lasts longer. ...Chat\'s been gone for a month, Nick.'] },
    { a: c.fair, fair: true },
  ];
  const need = eaters.length;
  objective(`Hand out tonight's rations (0/${need})`, null, '');
  await jobs(eaters.map((e) => ({ pos: e.a.root.position.clone().setY(0), label: `Give ${NM[e.a.key]} a ration`, r: 2,
    run: async () => { e.a.lookTarget = G.camera.position; A.play('click', 0.4); if (e.fair) await fairSign(e.a, 2.2, '(takes it · does the fair sign, small) 👌'); else await say(e.line[0], e.line[1], 3.2); } })),
  (n) => objective(`Hand out tonight's rations (${n}/${need})`, null, '')).done;
  // one scoop left on the tray
  await say('POLLOS', 'One left. Vance. That\'s four nights he hasn\'t come. He\'s in the cryo bay again. Take it to him.', 3.8);
  objective('Take Vance his ration · the cryo bay', CR.cryo, 'CRYO');
  await reach(V(42, 0, 9.4), 2.6);
  objective('');
  await cut(async () => {
    camSet(V(42.5, 1.5, 10), V(41, 0.6, 6.6));
    A.play('keys', 0.15, -0.6); HUD.caption('very faint · something jingling inside the hull');
    await say('VANCE', '(not looking at you) Hear that? They\'re in the hull, Commander. Little ones. Since the bang.', 3.8);
    await say('VANCE', 'At night they say my name. In my mom\'s voice. She\'s been dead six years.', 4);
    await me('Vance. I brought your scoop. When did you last sleep?', 2.6);
    await say('VANCE', '...What day is it?', 2);
    await me('One-forty. Eat something, eh. Please.', 2.4);
    await say('VANCE', 'Give it to someone else. You need it more than I do. ...They\'re talking again.', 3.6);
    HUD.caption('you leave the scoop on the floor next to him');
    await fadeTo(1, 1.2);
  }, { shots: true });
}

async function m2c() {   // DAY 171: Vance is gone. Never shown.
  crewSetup();
  const ref = cradleWorld({ rot: 0.62 }); strip();
  G.clockDate = 'JUN 21 2027'; G.clockBase = 6 * 3600 + 40 * 60;
  HUD.setLoc('THE CRADLE · THE RING · DAY 171');
  const c = cradleCrew(ref, { lacy: false, donut: false, kai: false, fair: false, pratt: true, prattAt: V(42, 0, 15.2), pollos: false });
  G.player.reset(V(34, 0, 18), PI / 2);
  await cut(async () => {
    HUD.fade(1); await hardCut('JUNE 21, 2027 · DAY 171', 'VANCE', MATH(106, 246), 2.8);
    camSet(V(37, 1.6, 18.2), V(42, 1.3, 15)); await fadeTo(0, 0.8);
    c.pratt.root.rotation.y = PI / 2 + 0.3; c.pratt.lookTarget = G.camera.position;
    await say('DR. PRATT', 'Don\'t go in there, Nick.', 2.2);
    A.play('door', 0.8); HUD.caption('Dr. Pratt pulls the cryo bay door shut behind her');
    await me('...Is he—', 1.6);
    await say('DR. PRATT', 'He\'s gone. He did it himself, sometime last night. I\'m sorry. I\'m so sorry.', 3.6);
    await say('DR. PRATT', 'He left a note. It just says "they were saying my name."', 3.4);
    HUD.caption('the ring hums · nobody says anything');
    await wait(1.6);
  });
  await lastWords({ name: 'Teo Vance', key: 'vance', crew: ['hollis', 'pratt', 'vance'], quote: 'They were saying my name.' });
  await cut(async () => {
    removeNpc(c.pratt);
    const row = [['pollos', 36], ['donut', 37.4], ['kai', 38.8], ['lacy', 40.2], ['fair', 41.6], ['pratt', 43], ['hollis', 44.4]].map(([k, x]) => cn(k, V(x, 0, 16.9), 0, 'idle', { collide: false }));
    camSet(V(40, 1.65, 19.5), V(40, 1.3, 16.8));
    await me('Teo Vance. He fixed my bunk light on day three and he never told anybody it was him.', 3.8);
    const f = row[4]; f.state = 'fair'; f.lookTarget = G.camera.position; HUD.caption('Fair does the fair sign, very slowly, at nobody');
    await wait(2.2);
    const h = row[6]; h.lookTarget = G.camera.position;
    await say('HOLLIS', '(quietly, to Pollos) ...One less mouth.', 2.4);
    await say('POLLOS', '...What did you just say?', 2);
    await say('HOLLIS', 'Nothing. I\'m sorry. I\'m tired. We\'re all tired.', 2.8);
    await nannyTalk('Two hundred and forty-six days until home! Everything is going to be okay.', 3.6);
    await say('LACY', 'Nanny. Not now.', 1.8);
    await fadeTo(1, 1.4);
  });
}

// SECURITY FOOTAGE. You watch a recording on a screen: the frame is the security camera's, black and white, with a
// timestamp, and the parts Security blacked out stay blacked out (boxes that follow faces, or whatever's on the table).
async function feed({ cam, look, label, run }) {
  const cv = G.renderer.domElement, f0 = cv.style.filter;
  let ov = document.getElementById('feedov');
  if (!ov) {
    const css = document.createElement('style');
    css.textContent = `#feedov{position:absolute;inset:0;z-index:40;pointer-events:none;font:bold 14px monospace;color:#e8e8e8;display:none}
#feedov .l{position:absolute;left:18px;top:14px;text-shadow:0 0 3px #000}#feedov .r{position:absolute;right:18px;top:14px;color:#ff4a3a}
#feedov .b{position:absolute;left:18px;bottom:16px;opacity:.85}#feedov .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px)}
#feedov .rd{position:absolute;background:#000;color:#bbb;font-size:11px;letter-spacing:2px;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-50%)}`;
    document.head.appendChild(css);
    ov = document.createElement('div'); ov.id = 'feedov'; ov.innerHTML = '<div class="scan"></div><div class="l"></div><div class="r">▶ PLAYBACK</div><div class="b"></div>'; document.body.appendChild(ov);
  }
  ov.querySelector('.l').textContent = label; ov.style.display = 'block'; cv.style.filter = 'grayscale(1) contrast(1.35) brightness(1.1)';
  G.feedCam = { pos: cam, look }; G.glitchT = 0.3; A.play('glitch', 0.5);
  const boxes = [], pv = V(), t0 = G.time;
  // redact(obj or Vector3, w, h): a black box over it, in screen pixels, that follows it
  const redact = (what, w = 70, h = 34) => { const el = document.createElement('div'); el.className = 'rd'; el.textContent = 'REDACTED'; el.style.width = w + 'px'; el.style.height = h + 'px'; ov.appendChild(el); const b = { what, el }; boxes.push(b); return () => { el.remove(); boxes.splice(boxes.indexOf(b), 1); }; };
  const stop = track(() => {
    const s = Math.floor(G.time - t0); ov.querySelector('.b').textContent = `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} · AUDIO PARTIAL`;
    for (const b of boxes) { if (b.what.isVector3) pv.copy(b.what); else if (b.what.head) b.what.head.getWorldPosition(pv).setY(pv.y + 0.08); else b.what.getWorldPosition(pv);
      pv.project(G.camera); b.el.style.display = pv.z < 1 ? '' : 'none'; b.el.style.left = ((pv.x + 1) / 2 * innerWidth) + 'px'; b.el.style.top = ((1 - pv.y) / 2 * innerHeight) + 'px'; }
  });
  try { await run(redact); } finally {
    stop(); boxes.slice().forEach((b) => b.el.remove()); boxes.length = 0;
    ov.style.display = 'none'; cv.style.filter = f0; G.feedCam = null; A.play('click', 0.6);
  }
}
const tarpBody = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.4, 4, 10), new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 0.75 })); m.rotation.z = PI / 2; m.position.y = 0.3; g.add(m);
  for (const x of [-0.5, 0, 0.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.02, 4, 12), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); r.rotation.y = PI / 2; r.position.set(x, 0.3, 0); g.add(r); } return g; };
const cleaver = () => { const g = new THREE.Group(); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.8, roughness: 0.3 })); bl.position.z = 0.12; g.add(bl);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x2a1a10 })); h.rotation.x = PI / 2; h.position.z = -0.03; g.add(h); return g; };

// the three files Ohne pulled off the security drive before Mercer wiped it
async function securityFiles() {
  // FILE 1 · CRYO · DAY 169: Vance, coming apart
  await feed({ cam: V(37, 4.6, 4.6), look: V(44, 0.9, 9), label: 'CAM 06 · CRYO BAY · DAY 169 · 02:14 · FILE 1/3', run: async (redact) => {
    const v = cn('vance', V(45, 0, 8.6), PI / 2 + 0.4, 'idle', { collide: false }); v.lookTarget = V(47, 1.4, 8.6);
    HUD.caption('Vance, alone in the cryo bay · talking to the pods · rocking');
    await say('VANCE', '(on the recording, to the pods) I hear you. I hear you. Every night at eight forty-one you say hello.', 4.2, { radio: true });
    v.state = 'fix'; A.play('hit', 0.3); HUD.caption('he scratches at the wall with a spoon · tally marks · hundreds of them'); await wait(2.2); v.state = 'idle';
    await say('VANCE', '(on the recording) It\'s got all of us now. Every voice on this ship. It\'s got Nick\'s. Listen. LISTEN.', 4, { radio: true });
    A.play('glitch', 0.5);
    await say('"NICK"', '(on the recording, out of Vance\'s mouth, in YOUR voice) ...Let\'s go, eh.', 3, { radio: true });
    v.lookTarget = G.camera.position; const un = redact(v, 90, 46);
    HUD.caption('he turns · walks right up to the camera · his face fills the frame');
    await walkTo(v, V(38.2, 0, 5.6), 1.1);
    await say('VANCE', '(right up against the lens, whispering) ...Don\'t let them put me in the freezer, Nick.', 3.4, { radio: true });
    un(); removeNpc(v); A.play('glitch', 0.7); G.glitchT = 0.6;
  } });
  // FILE 2 · STORES · DAY 171: they take the body
  await feed({ cam: V(53, 4.4, 24.6), look: V(60, 0.4, 28.6), label: 'CAM 09 · FOOD STORES · DAY 171 · 03:40 · FILE 2/3', run: async (redact) => {
    const h = cn('hollis', V(57.2, 0, 24.4), PI, 'walk', { collide: false }), m = cn('mercer', V(58.8, 0, 22.6), PI, 'walk', { collide: false });
    const body = tarpBody(); body.position.set(58, 0, 23.5); G.world.add(body);
    redact(h, 64, 30); redact(m, 64, 30);
    HUD.caption('two people · faces blacked out by Security · dragging something long, wrapped in a tarp');
    const drag = track(() => { body.position.set((h.root.position.x + m.root.position.x) / 2, 0, (h.root.position.z + m.root.position.z) / 2); body.rotation.y = Math.atan2(m.root.position.x - h.root.position.x, m.root.position.z - h.root.position.z) + PI / 2; });
    A.play('step', 0.5); await Promise.all([walkTo(h, V(61.4, 0, 27.4), 0.9, 'walk'), walkTo(m, V(60.2, 0, 26), 0.9, 'walk')]);
    A.play('door', 0.6); HUD.caption('the freezer door opens · cold fog rolls out across the floor');
    await say('MERCER', '(on the recording, low) Feet first. Feet first, it fits.', 2.6, { radio: true });
    await wait(1.2); drag(); body.removeFromParent(); A.play('door', 0.8); HUD.caption('the freezer door shuts · they stand there a while');
    await say('HOLLIS', '(on the recording) It\'s in the report. He did it himself.', 2.8, { radio: true });
    removeNpc(h); removeNpc(m);
  } });
  // FILE 3 · GALLEY · DAY 172: the meat
  await feed({ cam: V(21.2, 4.4, 4.6), look: V(26.4, 0.9, 8.4), label: 'CAM 03 · GALLEY · DAY 172 · 03:12 · FILE 3/3', run: async (redact) => {
    const h = cn('hollis', V(26, 0, 7.4), 0, 'fix', { collide: false }); holdProp(h, cleaver(), 'R'); h.lookTarget = V(26, 0.8, 8.4);
    const packs = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: 0x8a8a8c, roughness: 0.4, metalness: 0.5 })); b.position.set(0, 0.04 + i * 0.085, 0); packs.add(b); } packs.position.set(27.3, 0.78, 8.3); G.world.add(packs);
    redact(V(26, 0.85, 8.4), 150, 46);
    HUD.caption('Hollis, alone at the galley table at three in the morning · something on the table · blacked out');
    let chop = 0; const ch = track((dt) => { chop += dt; if (chop > 0.7) { chop = 0; A.play('hit', 0.45); HUD.caption('[thunk]'); } });
    await wait(3.2);
    HUD.caption('a stack of fresh grey ration packs beside him · hand-written on the top one: PROTEIN'); await wait(2.6);
    ch(); h.state = 'idle'; h.lookTarget = G.camera.position; const un = redact(h, 70, 32);
    HUD.caption('he stops · he looks up · straight at the camera'); await wait(2);
    await walkTo(h, V(22.4, 0, 5.4), 1.4); un();
    HUD.caption('a dish towel goes over the lens'); A.play('hit', 0.3);
    HUD.fade(1); await wait(1.2); removeNpc(h); packs.removeFromParent(); HUD.fade(0);
  } });
}

async function m2d() {   // DAY 188: Pratt is missing. Find her. Count the freezer.
  crewSetup();
  const ref = cradleWorld({ rot: 0.75 }); A.loop('cradle', true); strip();
  G.clockDate = 'JUL 08 2027'; G.clockBase = 2 * 3600 + 14 * 60;
  HUD.setLoc('THE CRADLE · DAY 188 · 02:14');
  ref.lamps.forEach((l) => { l.intensity *= 0.45; });
  const c = cradleCrew(ref, { kai: false, lacy: false, donut: false, fair: false, pollos: false, hollis: true, hollisAt: V(60, 0, 26) });
  c.hollis.root.visible = false;
  G.player.reset(V(42, 0, 27), 0); G.player.setFlashlight(true);
  await cut(async () => {
    HUD.fade(1); await hardCut('JULY 8, 2027 · DAY 188', 'DR. PRATT', MATH(89, 229), 2.8); await fadeTo(0, 0.6);
    await nannyTalk('Nick, wake up. Doctor Pratt hasn\'t checked in for thirty-one hours. Her tracker is off. I\'m sure it\'s nothing!', 4);
    await me('(groggy) ...Pratt never misses a check-in.', 2.2);
  }, { letterbox: false });
  play(); HUD.caption('F toggles your light', 0, 'hint');
  const spots = [
    { p: V(58, 0, 8), at: 'MED BAY', cap: 'her coffee, stone cold · her chair pushed back', line: 'Her coffee\'s cold. She never leaves her coffee.' },
    { p: V(42, 0, 9.5), at: 'CRYO', cap: 'the cryo bay · Vance\'s pod, frosted over · nobody else', line: 'Not in cryo. ...Hi, Vance.' },
    { p: V(60, 0, 26.5), at: 'STORES', cap: 'her red med bag, on the floor by the freezer', line: '...That\'s her bag. Why is her bag in the stores?' },
  ];
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    objective(`Find Dr. Pratt · check the ${s.at.toLowerCase()} (${i}/3)`, s.p, s.at);
    if (i === 2) { const bag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.25), new THREE.MeshStandardMaterial({ color: 0xc01818, roughness: 0.7 })); bag.position.set(61.2, 0.12, 26.6); G.world.add(bag); }
    await reach(s.p, 3);
    HUD.caption(s.cap); await me(s.line, 2.6);
  }
  // you count it yourself
  objective('Check the freezer', CR.freezer, 'FREEZER');
  await use(V(62.4, 0, 28), 'Open the freezer and count the packs', { r: 2.4, hold: 1.2 });
  objective('');
  A.play('door', 0.5); HUD.caption('cold air · white frost · rows of grey ration packs');
  await me('One, two, three... forty-four, forty-five... forty-six.', 3.2);
  const pol = cn('pollos', V(59.4, 0, 29.6), -PI / 2, 'idle'); pol.lookTarget = G.camera.position;
  await cut(async () => {
    camSet(V(60.6, 1.6, 26.2), V(59.4, 1.4, 29.6));
    await say('POLLOS', '(behind you, very quiet) Forty-six. You got forty-six too.', 2.8);
    await say('POLLOS', 'I count this freezer every night since the bang. It goes DOWN by six a week. Should be forty-one.', 4.2);
    await me('So there\'s five extra packs.', 2);
    await say('POLLOS', 'Nobody\'s been out to the drop. Nobody\'s had a delivery. We\'re in space, Nick.', 3.6);
    await say('POLLOS', '...So who\'s putting food IN the freezer?', 3);
    HUD.caption('her bag · the five new packs · thirty-one hours');
    await G.evidence('m2_freezer');
    await say('POLLOS', '(pulls out a cracked tablet) Ohne got these off the stores cams before Mercer wiped the drive. He said don\'t watch them alone.', 4.4);
    HUD.caption('the tablet · three files · SECURITY: PARTIALLY REDACTED');
    await securityFiles();
    await me('(barely) ...Protein.', 2);
    await say('POLLOS', '(very quiet) Nick. What have we been eating.', 2.8);
    c.hollis.root.visible = true; c.hollis.root.position.set(57.6, 0, 24.6); c.hollis.state = 'idle'; c.hollis.lookTarget = G.camera.position;
    A.play('step', 0.6); camTo(V(60, 1.6, 27), V(57.6, 1.6, 24.6), 1.2);
    await say('HOLLIS', 'Everything alright in here, Commander? It\'s two in the morning.', 2.8);
    await wait(1);
    await me('...Yeah, Hollis. Everything\'s alright.', 2.4);
    await fadeTo(1, 1.4);
  }, { shots: true });
}

async function m2e() {   // DAY 212: Hollis on the big TV. Get him out of the freezer. Walk him to cryo.
  crewSetup();
  const ref = cradleWorld({ rot: 0.85 }); strip();
  G.clockDate = 'AUG 01 2027'; G.clockBase = 21 * 3600;
  HUD.setLoc('THE CRADLE · THE DEN · DAY 212');
  const c = cradleCrew(ref, { hollis: true, hollisAt: V(62, 0, 28) });
  const seat = (a, p, ry, st = 'sit') => { a.root.position.set(p.x, 0, p.z); a.root.rotation.y = p.ry ?? ry; a.state = st; a.lookTarget = null; if (a.col) a.col.on = false; if (a.hold) a.hold('R', null); };
  seat(c.kai, ref.seats[0]); seat(c.donut, ref.seats[1]); seat(c.pollos, ref.seats[3]); seat(c.lacy, ref.seats[4]); seat(c.fair, V(14, 0, 10.5), PI, 'idle');
  c.hollis.root.visible = false;
  ref.tv.draw = (x, w, h, t) => tvFace(x, w, h, 'hollis', 'NANNY · RECORDED 20:51 · STORES', t);
  G.player.reset(V(12, 0, 11.6), 0);
  await cut(async () => {
    HUD.fade(1); await hardCut('AUGUST 1, 2027 · DAY 212', 'THE BIG TV', 'FOOD: ENOUGH · HOME: 205 DAYS AWAY · NOBODY KNOWS WHY', 3);
    camSet(V(12.4, 1.6, 12), V(10, 1.75, 4.2)); await fadeTo(0, 1);
    await say('HOLLIS', '(on the TV) If you\'re watching this, I\'m in the walk-in freezer with the door locked from the inside.', 4.4, { radio: true });
    await say('HOLLIS', '(on the TV) We were going to starve. Day three hundred, maybe three-ten. All of us. I did the math eleven times.', 4.6, { radio: true });
    await say('HOLLIS', '(on the TV) Vance went first. I didn\'t do that. I just... didn\'t waste him. And then Pratt figured it out.', 5, { radio: true });
    await say('HOLLIS', '(on the TV) That\'s where the five packs came from. Now the math works. I\'m not sorry. I\'m the reason you get home.', 4.6, { radio: true });
    ref.tv.draw = (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); };
    HUD.caption('the TV goes black · nobody speaks');
    camTo(V(12, 1.6, 11.8), V(9.6, 0.9, 9.6), 2.4);
    await wait(2.2);
    await say('LACY', 'Nick. Nick, what do we do.', 2.4);
    await me('He\'s still in the freezer. Nobody else goes in there. Just me.', 3);
  }, { shots: true });
  play();
  objective('Get Hollis out of the freezer · Food Stores', CR.freezer, 'FREEZER');
  await reach(V(61, 0, 27.4), 2.4);
  objective('');
  HUD.caption('the freezer door · locked from the inside · something knocks, once');
  await qteMash('MASH to force the freezer door', 3.4, 14, () => A.play('hit', 0.3));
  A.play('door', 1); G.shake = 0.4;
  c.hollis.root.visible = true; c.hollis.root.position.set(62.2, 0, 28.6); c.hollis.state = 'idle'; c.hollis.lookTarget = G.camera.position; faceTo(c.hollis, G.player.pos);
  await cut(async () => {
    camSet(V(60.4, 1.6, 26.4), V(62.2, 1.5, 28.6));
    HUD.caption('frost on his eyebrows · he was waiting for you');
    await say('HOLLIS', 'Commander. You watched it, then.', 2.4);
    await say('HOLLIS', 'You can do what you want with me. The math still works. That\'s all I care about.', 3.6);
  }, { shots: true });
  // Mouthwashing: you get to pick. You don't get to choose.
  await choice('WHAT DO WE DO WITH HOLLIS?', [{ text: 'Put him in cryo.' }, { text: 'Space him.', struck: true, onTry: () => HUD.caption('Nick would never') }, { text: 'Put him in cryo. Till we get home.' }]);
  await me('Cryo. Till we get home. Then it\'s not our call anymore. Walk, Hollis.', 3.4);
  play();
  objective('Walk Hollis to the cryo bay', CR.cryo, 'CRYO');
  // he walks a step behind you the whole way, hands where you can see them
  const follow = track(() => { const P = G.player.pos, h = c.hollis.root.position, d = Math.hypot(P.x - h.x, P.z - h.z); if (d > 1.8) { const s = Math.min(0.06, (d - 1.8) * 0.05); h.x += (P.x - h.x) / d * s * 1.6; h.z += (P.z - h.z) / d * s * 1.6; c.hollis.state = 'walk'; faceTo(c.hollis, P); } else c.hollis.state = 'idle'; });
  await reach(V(42, 0, 9.4), 2.6);
  follow(); c.hollis.state = 'idle';
  c.hollis.root.position.set(41.4, 0, 5.6); c.hollis.root.rotation.y = 0;
  objective('Seal Hollis in the cryo pod', V(41.4, 0, 6.2), 'POD');
  await use(V(41.4, 0, 6.6), 'Seal the pod', { r: 2.6, hold: 1.6 });
  objective('');
  await cut(async () => {
    camSet(V(42.4, 1.6, 9.6), V(41.4, 1.4, 5.2));
    c.hollis.lookTarget = G.camera.position;
    await say('HOLLIS', 'Wake me up when we\'re home, Commander.', 2.6);
    await me('...Goodnight, Hollis.', 2);
    const pod = ref.pods[2]; c.hollis.root.position.set(41.4, 0, 4.45); c.hollis.eyesShut = true;
    A.play('door', 0.6); A.play('whoosh', 0.5); HUD.caption('the pod seals · frost spreads up the glass');
    await tween(2, (k) => { pod.gl.material.opacity = 0.35 + k * 0.5; pod.gl.material.color.setRGB(0.62 + k * 0.3, 0.85 + k * 0.1, 1); });
    pod.led.material.color.set(0x40a0ff);
    await say('KAI', '(radio) Chat\'s off, by the way. I turned it off for good. Nobody needs to see this. Nobody.', 3.4, { radio: true });
    await nannyTalk('Three days to LOCKSMITH! You\'re all doing great!', 3);
    await fadeTo(1, 1.4);
  });
}

// =====================================================================
// M3 · LOCKSMITH. Landfall. The dig. Pod two. Mateo. The ground wakes up.
// =====================================================================
async function m3a() {
  resetSpeakers(); pov('NICK'); recShip('N.E.30 · EVA CAM · LOCKSMITH', ''); gloveTint(null); visor(true);
  const ref = planetWorld(); G.planetRef = ref; strip();
  G.clockDate = 'AUG 04 2027'; G.clockBase = 0;
  HUD.setLoc('LOCKSMITH · LANDING SITE');
  A.loop('wind', true);
  const hel = { helmet: true, collide: false };
  const c = { lacy: cn('lacy', V(37, 0, 81), PI, 'idle', hel), pollos: cn('pollos', V(43.5, 0, 82), PI, 'idle', hel), donut: cn('donut', V(41, 0, 80.5), PI, 'idle', hel), fair: cn('fair', V(39, 0, 83), PI, 'idle', hel), jason: cn('jason', V(35, 0, 82.4), PI, 'idle', hel) };
  G.player.reset(V(40, 0, 83.6), 0); lookAt(LS.dig);
  await cut(async () => {
    HUD.fade(1); await hardCut('AUGUST 4, 2027 · DAY 215', 'LOCKSMITH', 'a forest under a green sky · a black sea to the north', 2.6);
    camSet(V(46, 4, 92), V(40, 2, 80)); await fadeTo(0, 1.4);
    camTo(V(36, 1.8, 86), V(56, 1, 60), 5);
    await say('KAI', '(radio, from the lander) Chat. Trees. It\'s got TREES. Nobody\'s ever stood here, chat.', 3.4, { radio: true });
    await say('DR DONUT', 'The roots are glowing, Nick. Gold. Under the moss. I gotta dig.', 3);
    await G.evidence('m2_locksmith');
    await say('JASON', '(quiet) No birds. No bugs. Nothing\'s moving. It\'s too quiet, chat.', 3.2);
    HUD.caption('every tree around the clearing leans the same way · toward the dig site · like they\'re listening');
    await me('Dig site, then the beacon, then home. Let\'s go, eh.', 2.6);
  });
  play(); HUD.caption('stay with Dr Donut', 0, 'hint');
  objective('Walk Dr Donut to the dig site', LS.dig, 'DIG');
  walkTo(c.jason, V(LS.dig.x - 5.5, 0, LS.dig.z + 5), 1.5); walkTo(c.donut, V(LS.dig.x - 2, 0, LS.dig.z + 2.4), 1.6); walkTo(c.lacy, V(LS.dig.x - 4, 0, LS.dig.z + 3.5), 1.5); walkTo(c.pollos, V(LS.dig.x + 2.5, 0, LS.dig.z + 3), 1.5); walkTo(c.fair, V(LS.dig.x + 0.5, 0, LS.dig.z + 4.6), 1.5);
  await reach(V(LS.dig.x, 0, LS.dig.z + 3), 4);
  objective('');
  c.donut.state = 'dig'; faceTo(c.donut, LS.dig);
  await say('DR DONUT', 'Okay. Okay okay okay. Hold her steady for me, Nick.', 2.6);
  A.loop('rumble', true);
  await qteHold('HOLD to keep the drill steady', 5, (slip) => { if (slip) HUD.caption('the drill bucks'); });
  A.loop('rumble', false);
  await tween(2, (k) => { ref.veins = k * 0.35; });
  HUD.caption('the gold in the roots brightens · then dims · like breathing');
  await say('DR DONUT', 'Nick. The gold. It\'s not ore. It\'s... warm. It\'s warm, Nick.', 3.2);
  await say('DR DONUT', 'Bro, the rock\'s on thin ice. ...No, seriously. There\'s something under it. It\'s hollow.', 3.8);
  HUD.caption('Fair takes a step back from the drill hole');
  await wait(1);
  await say('POLLOS', 'Beacon\'s close. Let\'s get pod two and get off this rock.', 2.8);
  c.donut.state = 'idle';
  // the beacon
  objective('Follow the beacon to pod two', LS.pod, 'POD TWO');
  A.play('beep', 0.4);
  walkTo(c.jason, V(LS.pod.x - 6.5, 0, LS.pod.z + 6), 1.7); walkTo(c.lacy, V(LS.pod.x - 5, 0, LS.pod.z + 4), 1.8); walkTo(c.pollos, V(LS.pod.x + 3, 0, LS.pod.z + 5), 1.8); walkTo(c.fair, V(LS.pod.x - 1, 0, LS.pod.z + 4.2), 1.6); walkTo(c.donut, V(LS.pod.x + 5, 0, LS.pod.z + 2), 1.8);
  await reach(LS.pod, 6);
  objective('');
  // a tree by the pod, with something cut into it a long time ago
  { const tp = V(LS.pod.x + 4.5, 0, LS.pod.z + 3.5), tg = new THREE.Group(); tg.position.copy(tp); G.world.add(tg);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 14, 10), new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.95 })); tr.position.y = 7; tg.add(tr);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const x = cv.getContext('2d');
    x.strokeStyle = '#d8c4a0'; x.lineWidth = 5; x.lineCap = 'round'; x.font = 'bold 40px monospace';
    const scr = (t, y) => { x.save(); x.translate(18, y); x.rotate(-0.03); x.strokeText(t, 0, 0); x.restore(); };
    scr('DONT TALK', 50); scr('IT KEEPS', 104); scr('VOICES  -M', 158);
    const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.82), new THREE.MeshStandardMaterial({ map: ct, transparent: true, roughness: 1 }));
    pl.position.set(0, 1.6, 0.81); tg.add(pl); tg.lookAt(G.player.pos.x, 0, G.player.pos.z); }
  await cut(async () => {
    camSet(V(LS.pod.x + 4.5 + 0, 1.6, LS.pod.z + 3.5 + 2.2), V(LS.pod.x + 4.5, 1.6, LS.pod.z + 3.5));
    HUD.caption('cut deep into the bark · years old · DONT TALK · IT KEEPS VOICES · -M');
    await say('LACY', '...Mateo did that. He was out here. Awake.', 2.6);
    HUD.caption('Fair reads it · he doesn\'t look surprised');
    await wait(2.2);
  });
  // Mateo, in cryo, under the frost
  const CP = V(LS.pod.x - 3.4, 0, LS.pod.z + 5.2);   // the cryo bed: thrown clear of pod two when it came down
  const cryo = new THREE.Group(); cryo.position.copy(CP); cryo.rotation.y = 0.4; G.world.add(cryo);
  const cbox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 2.3), new THREE.MeshStandardMaterial({ color: 0xd8dce0, metalness: 0.4, roughness: 0.5 })); cbox.position.y = 0.3; cryo.add(cbox);
  const mat = M.makeAstronaut({ ...M.CREW.matteo }); mat.state = 'idle'; mat.eyesShut = true; mat.root.rotation.set(-PI / 2, 0, 0); mat.root.position.set(0, 0.62, 0.95); mat.root.scale.setScalar(0.88); cryo.add(mat.root); G.npcs.push(mat);
  const key = plainKey(); mat.hold('R', key); key.rotation.set(0, 0, PI / 2);
  const frost = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 2.2), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.28, roughness: 0.15, emissive: 0x1a2e44 })); frost.position.y = 0.95; cryo.add(frost);
  const glow = new THREE.PointLight(0x9fd8ff, 6, 5, 1.5); glow.position.set(0, 1.4, 0); cryo.add(glow);
  await cut(async () => {
    camSet(V(CP.x + 2.4, 2.1, CP.z + 2.2), V(CP.x, 0.7, CP.z));
    A.play('beep', 0.5);
    await say('POD COMPUTER', 'OCCUPANT: ALGO, M. · CRYO: STABLE · ELAPSED: 5,819 DAYS.', 3.6);
    await say('KAI', '(radio) Chat... that\'s Mateo. That\'s MATEO, chat. He\'s right there.', 3.4, { radio: true });
    await say('LACY', 'He\'s holding something.', 1.8);
    camTo(V(CP.x + 1.0, 1.55, CP.z + 0.9), V(CP.x + 0.1, 0.7, CP.z - 0.1), 2);
    await me('A key. Just a key. Brass. No face on it.', 2.6);
    await say('DR DONUT', '...Why\'s that one normal?', 2.2);
    c.fair.root.position.set(CP.x + 1.2, 0, CP.z + 1.3); faceTo(c.fair, cryo.position); c.fair.state = 'fair';
    HUD.caption('Fair puts his glove on the frost · then makes the sign at Mateo · slowly');
    await wait(2.6);
    c.fair.state = 'idle';
    await me('We\'re taking him home. Pod and all. Pollos, get the winch.', 2.8);
    await say('POLLOS', 'On it.', 1.2);
  });
}
async function m3b() {
  resetSpeakers(); pov('NICK'); recShip('N.E.30 · EVA CAM · LOCKSMITH', ''); gloveTint(null); visor(true);
  const ref = planetWorld(); strip(); ref.veins = 0.35;
  G.clockDate = 'AUG 04 2027'; G.clockBase = 3600;
  HUD.setLoc('LOCKSMITH · POD TWO');
  A.loop('wind', true);
  const hel = { helmet: true, collide: false };
  const lacy = cn('lacy', V(LS.pod.x - 4, 0, LS.pod.z + 5), PI, 'idle', hel), pollos = cn('pollos', V(LS.pod.x + 2.4, 0, LS.pod.z + 4), PI, 'fix', hel);
  const jason = cn('jason', V(LS.pod.x - 6.5, 0, LS.pod.z + 6), PI, 'idle', hel);
  const donut = cn('donut', V(LS.pod.x + 5, 0, LS.pod.z + 3), PI, 'idle', hel), fair = cn('fair', V(LS.pod.x - 1, 0, LS.pod.z + 5.5), PI, 'idle', hel);
  G.player.reset(V(LS.pod.x, 0, LS.pod.z + 9), 0); lookAt(LS.pod);
  // the ground wakes
  play(); A.loop('rumble', true); G.shake = 0.6;
  await tween(2.5, (k) => { ref.veins = 0.35 + k * 0.65; });
  HUD.caption('the gold veins blaze · the whole plain is lit from underneath');
  A.play('keys', 1.2); A.play('jingle', 1, 0, 0, 20);
  await say('DR DONUT', 'Nick! NICK! The veins! They\'re MOVING!', 2.4);
  giveLoadout(1); HUD.caption('RIFLE · click to fire · R to reload', 0, 'hint');
  const s1 = ally(lacy, { dmg: 6 }), s2 = ally(donut, { dmg: 5 });
  objective('Cover Pollos while he winches the pod', LS.pod, 'WINCH');
  const ring = (n, r, h = 0.4) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + rand(-0.3, 0.3); return ['key', V(LS.pod.x + Math.cos(a) * r, h, LS.pod.z + 6 + Math.sin(a) * r), 'none']; });
  for (const [type, p] of ring(10, 16)) keySwarm(V(p.x, 0.1, p.z), V(0, 1, 0), { n: 14, emit: 0.5, life: 1.2, speed: [2, 5], spread: 0.6 });
  await wave(ring(5, 16), 0.5); await cleared();
  await say('POLLOS', 'Hooked! Hooking the second line! Keep \'em off me!', 2.4);
  await wave(ring(7, 18), 0.4); await cleared();
  await say('KAI', '(radio) Nick, the lander\'s shaking! The whole ground\'s shaking!', 2.6, { radio: true });
  await wave([...ring(6, 18), ['deadbolt', V(LS.pod.x + 12, 2, LS.pod.z + 16), 'none']], 0.5); await cleared();
  s1(); s2();
  objective('');
  await say('POLLOS', 'Pod\'s on the sled! Go go go, back to the—', 2.4);
  // the ground opens
  await cut(async () => {
    camSet(V(G.player.pos.x, 1.7, G.player.pos.z), V(LS.pod.x, 0.5, LS.pod.z));
    A.play('crit', 1); A.play('boom', 1); G.shake = 1.6; A.play('shatter', 1); HUD.caption('the ground under all of you gives way · roots snapping like cables');
    await camTo(V(G.player.pos.x, 0.4, G.player.pos.z), V(LS.pod.x, -6, LS.pod.z), 0.7);
    HUD.fade(1); A.loop('wind', false); A.loop('rumble', false);
    await say('LACY', 'NICK—', 1.2);
    await wait(1.2);
    await say('KAI', '(radio, very far away) Nick? Nick! Fair, get the rope, get the— NICK!', 3, { radio: true });
    await hardCut('', 'DOWN', '', 2);
  });
  removeNpc(lacy); removeNpc(pollos); removeNpc(donut); removeNpc(fair); removeNpc(jason);
}

// =====================================================================
// M4 · THE MOTHER. Under the forest. The thing that makes the kies.
// =====================================================================
async function m4a() {
  resetSpeakers(); pov('NICK'); recShip('N.E.30 · EVA CAM · ??? M BELOW', ''); gloveTint(null); visor(true);
  const ref = cavernWorld(); const mo = ref.mother; strip();
  G.clockDate = 'AUG 04 2027'; G.clockBase = 2 * 3600;
  HUD.setLoc('THE CAVE UNDER THE FOREST');
  G.player.reset(CV.start, 0); lookAt(V(36, 1, 30)); G.player.setFlashlight(true); G.player.crouch = true;
  const hel = { helmet: true, collide: false };
  const lacy = cn('lacy', V(34, 0, 48), 0.3, 'idle', hel), pollos = cn('pollos', V(39, 0, 49), -0.3, 'idle', hel), donut = cn('donut', V(37.5, 0, 47), 0, 'idle', hel);
  A.loop('dread', true); mo.sweep.amp = 0.75; mo.sweep.period = 11;
  await cut(async () => {
    HUD.fade(1); HUD.lids(1);
    await wait(1.4);
    await say('JASON', '(radio, whispering) Nick? Nick, you there? I fell somewhere else. I can\'t see anything. My light\'s broke.', 4, { radio: true });
    await say('JASON', '(radio) There\'s something down here with me. It\'s talking. It\'s talking in Lacy\'s voice, Nick, but Lacy\'s with YOU—', 4.2, { radio: true });
    await say('JASON', '(radio) Chat, I\'m— no. No no no, get OFF—', 2, { radio: true });
    await wait(A.radioDeath({ who: 'Jason', stabs: 4, pitch: 1.08 }));
    lost('jason', 'TAKEN');
    await wait(1.4);
    await say('KAI', '(radio, crackling) Nick! Nick, you good?! Nick! I can see your light! Fair\'s at the hole, we got a rope down, east side!', 4.4, { radio: true });
    await fadeTo(0, 0.4); await tween(2, (k) => HUD.lids(1 - k));
    camSet(V(36, 0.6, 51), V(36, 4, 20));
    HUD.caption('far off · something enormous breathing · wet and slow · it echoes up through the roots'); A.monster('call', 0.7);
    await camTo(V(36, 1.7, 50), V(30, 8, -8), 4);
    await say('DR DONUT', '...Bro.', 1.6);
    mo.wake = 0.6;
    await camTo(V(34, 2.5, 36), V(30, 6, -6), 3.2);
    await say('POLLOS', 'Listen to it breathe. Whatever that is, it\'s the size of a building.', 3);
    await camTo(V(32, 6, 18), V(28, 8, -6), 3);
    await me('Those are faces. On it. That\'s... that\'s Darren. That\'s Rakai. From the Black Box. From the TV.', 4);
    await say('LACY', 'Don\'t look at the eyes. Nick. Don\'t look at the big one.', 2.6);
    await camTo(V(36, 1.7, 50), V(36, 1, 30), 1.6);
  });
  play(); sneakHint();
  objective('Get to the rope · east side · stay out of its gaze', CV.exit, 'ROPE');
  watcher(mo.gaze, 'THE MOTHER', { fov: 0.982, range: 75, lines: ['(every voice at once) There you are.', '(in Darren\'s voice, then Mateo\'s, then yours) Come see.'], title: 'SHE SEES YOU', rate: 0.55, msg: 'You looked at the big one. Stay in the dark between her eyes.' });
  const unst = stealth();
  // the crew sneak with you, a step behind
  const follow = track((dt) => { const P = G.player.pos; [[lacy, -1.6, 1.4], [donut, 0, 2], [pollos, 1.6, 1.4]].forEach(([a, dx, dz]) => { const tgt = V(P.x + dx, 0, P.z + dz), p = a.root.position, d = Math.hypot(tgt.x - p.x, tgt.z - p.z); if (d > 0.6) { a.state = G.player.crouch ? 'crouch' : 'walk'; faceTo(a, tgt); p.x += (tgt.x - p.x) * Math.min(1, dt * 1.4); p.z += (tgt.z - p.z) * Math.min(1, dt * 1.4); } else a.state = G.player.crouch ? 'peek' : 'idle'; }); });
  await waitFor(() => G.player.pos.z < 32);
  // LACY
  follow(); unst();
  await cut(async () => {
    mo.sweep.target = 1.2;
    const voiceAt = V(10, 1.4, 26);
    await say('"NICK"', '(from the dark, off to the left, in YOUR voice) Lacy! Lacy, over here! I found the way out!', 3.6);
    lacy.lookTarget = voiceAt; lacy.state = 'idle';
    camSet(V(G.player.pos.x + 1, 1.7, G.player.pos.z + 2.5), V(lacy.root.position.x, 1.3, lacy.root.position.z));
    await say('LACY', 'Nick? ...You\'re right here. You\'re right here, so who—', 3);
    // the big one folds herself down to the size of a person. then she runs.
    camSet(V(G.player.pos.x - 1, 1.6, G.player.pos.z + 1.5), V(CV.mother.x, 10, CV.mother.z));
    A.play('crit', 1); A.play('creak', 1); HUD.caption('bones cracking · hundreds of them · she is folding herself down');
    await Promise.all([mo.setSize(2, 2.4), camTo(V(G.player.pos.x - 1, 1.6, G.player.pos.z + 1.5), V(CV.mother.x, 1, CV.mother.z + 2), 2.4)]);
    mo.wake = 1; A.monster('roar', 0.7);
    const lp = lacy.root.position.clone();
    const follow = track(() => { const p = mo.root.position; G.camera.lookAt(p.x, 0.9, p.z); });
    await mo.moveTo(V(lp.x - 2.2, 0, lp.z - 1.6), 17);
    lacy.lookTarget = mo.head.getWorldPosition(V()); A.monster('roar2', 1); HUD.caption('she rears up · arms wide · her jaw unhinges');
    await mo.lunge(lp);
    follow(); A.play('whoosh', 1); A.play('jingle', 1.2, -0.8, 0, 20);
    lacy.state = 'dragged';
    const drag = track(() => { const p = mo.root.position; lacy.root.position.set(p.x + Math.sin(mo.root.rotation.y) * 0.8, 0, p.z + Math.cos(mo.root.rotation.y) * 0.8); });
    camTo(V(G.player.pos.x + 1, 1.7, G.player.pos.z + 2.5), voiceAt, 0.6);
    await Promise.race([mo.moveTo(V(6, 0, 18), 14), wait(1.1)]);
    drag(); removeNpc(lacy);
    await deathMoment('lacy', ['LACY', 'over here', 'IT USED YOUR VOICE', 'you\'re right here', 'so who'], { hue: 2.2 });
    lost('lacy', 'TAKEN');
    mo.stop(); mo.sweep.target = null;
    await fadeTo(0, 0.6);
  });
  await lastWords({ name: 'Jason', key: 'jason', crew: M2C, quote: 'Chat, I\'m scared. It\'s too quiet.' });
  await lastWords({ name: 'Lacy', key: 'lacy', crew: M2C, quote: 'Nick? You\'re right here. So who—' });
  await motherCloseUp(mo, pollos, donut);
}
// SHE COMES BACK. Pollos rolls a flare into the dark and it stops beside something lying on the floor.
// Everything she can do, on camera, close: the unfold, the sniff, the upside-down crawl, the skipping tape, the fits,
// the ripple under the skin, the screaming faces, the owl turn, the reach, the scream, the run.
async function motherCloseUp(mo, pollos, donut) {
  const P = V(50, 0, 50), fp = V(50, 0, 45.6), far = V(50.5, 0, 20);   // the open lane between the pillars: nothing between you and her
  const flare = (at) => { const g = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), new THREE.MeshBasicMaterial({ color: 0xff5030, toneMapped: false })); stick.rotation.z = PI / 2; stick.position.y = 0.03; g.add(stick);
    const l = new THREE.PointLight(0xff4020, 60, 18, 1.4); l.position.y = 0.35; g.add(l); g.position.copy(at); G.world.add(g);
    const fl = track(() => { l.intensity = 50 + Math.random() * 25; }); g.userData.off = () => { fl(); g.removeFromParent(); }; return g; };
  const fill = new THREE.PointLight(0x8090b0, 16, 12, 1.5); G.world.add(fill);
  const fit = (k) => { mo.ev = { k, t: 0, a: Math.random() > 0.5 ? 1 : -1, b: 1.2 }; };
  const cracks = (n, every) => { for (let i = 0; i < n; i++) setTimeout(() => A.play('crit', 0.35 + Math.random() * 0.4), i * every * 1000); };
  mo.stop(); mo.sweep.on = false; mo.lookTarget = null; mo.lookAt = null; mo.mode = 'idle'; mo.wake = 1; mo.sing = 0.3; mo.evT = 99;
  if (mo.size !== 2) { mo.size = 2; mo.root.scale.setScalar(2); }
  mo.root.position.set(fp.x + 0.9, 0, fp.z - 1.6); mo.root.rotation.y = Math.atan2(P.x - mo.root.position.x, P.z - mo.root.position.z);
  let F1 = null, F2 = null; const offs = [];
  const eye = () => V(G.player.pos.x, 0.75, G.player.pos.z);
  await cut(async () => {
    HUD.fade(1);
    camSet(V(P.x, 0.75, P.z), V(fp.x, 0.3, fp.z));
    pollos.root.position.set(P.x + 1.3, 0, P.z + 1.2); pollos.state = 'crouch'; pollos.lookTarget = fp;
    if (donut) { donut.root.position.set(P.x - 1.2, 0, P.z + 1.4); donut.state = 'crouch'; }
    const lightOn = track(() => { const h = mo.head.getWorldPosition(V()); fill.position.set(h.x + 1.2, h.y + 1.1, h.z + 1.6); }); offs.push(lightOn);
    // she starts as a heap: hold the unfold at frame zero
    mo.play('unfold', 4.4); mo.act.hold = true;
    await fadeTo(0, 0.8);
    await say('POLLOS', '(whispering) She\'s coming back. Down. Get DOWN. Nobody breathe.', 2.4);
    F1 = flare(fp); A.play('whoosh', 0.4); HUD.caption('Pollos cracks a flare and rolls it out · it stops next to something lying on the floor · a heap of long limbs');
    await wait(1.4);
    const watch = (y = 0.8) => { const f = track(() => { const h = mo.head.getWorldPosition(V()); camSet(eye(), V(h.x, h.y * y, h.z)); }); offs.push(f); return f; };
    let w = watch(0.6);
    // THE UNFOLD
    await wait(1.2); if (mo.act) mo.act.hold = false;
    HUD.caption('the heap moves · it unfolds · one joint at a time · every joint lands with a crack'); cracks(9, 0.42); A.play('creak', 0.6);
    await waitFor(() => !mo.act || mo.act.k !== 'unfold');
    // THE SNIFF
    mo.play('sniff', 2.6); HUD.caption('the neck stretches out · the skull twitches in tiny jerks · tasting the air'); A.play('heartbeat', 0.7);
    await wait(2.6);
    // THE UPSIDE-DOWN CRAWL, and the tape skips
    w(); w = watch(0.75);
    mo.walk = 'gecko'; mo.stutter = 2.4; cracks(3, 0.2);
    HUD.caption('she comes closer like a gecko · low and splayed · darting · freezing · darting · the tape skips');
    G.glitchT = 0.5;
    await Promise.race([mo.moveTo(V(P.x + 0.3, 0, P.z - 4.4), 1.1), wait(6.2)]); mo.stop();
    // THE FITS
    fit('snap'); A.play('crit', 0.7); HUD.caption('her head snaps sideways · too far · and stays there'); await wait(1.1);
    fit('crack'); cracks(3, 0.12); HUD.caption('her neck cracks · the chest twists the wrong way'); await wait(1.1);
    fit('claws'); HUD.caption('one hand claws at the air by itself · the fingers twitch like they\'re typing'); await wait(1.1);
    // THE RIPPLE
    mo.play('ripple', 2.4); A.play('creak', 0.8); HUD.caption('something moves under her skin · a wave · from the tail barb up her spine to the skull'); await wait(2.4);
    // THE FACES
    w(); w = watch(0.45);
    mo.play('faces', 6.5); mo.sing = 2; A.play('heartbeat', 0.9);
    HUD.caption('the faces in her chest push out against the skin · stretching it · four mouths wide open');
    await say('"DARREN"', '(from inside her chest) ...it\'s okay. It\'s okay. It\'s okay.', 2.6);
    await say('"RAKAI"', '(from inside her chest, screaming the same words) IT\'S OKAY. IT\'S OKAY.', 2.4);
    await waitFor(() => !mo.act);
    await me('(barely a breath) ...Rakai.', 1.6);
    // THE OWL TURN
    mo.sing = 0.1; w(); w = watch(1); mo.lookTarget = G.camera.position; A.play('crit', 0.5);
    HUD.caption('she heard that · the head turns all the way round · past where a neck should stop · to the lens');
    await wait(2); HUD.caption('she stops moving completely'); await wait(1.3);
    // THE REACH
    mo.play('reach', 5); HUD.caption('one arm comes up toward the lens · slow · the fingers spread wide · a metre from your face');
    await wait(3); HUD.caption('the fingers curl shut · one · at · a · time'); cracks(4, 0.22); await waitFor(() => !mo.act);
    // THE SCREAM
    mo.mode = 'scream'; A.monster('roar', 1); G.shake = 1; G.glitchT = 0.4; mo.stutter = 0.8;
    HUD.caption('she rears up and SCREAMS · arms flung wide · the claws hooked toward you · the jaw hangs open');
    await wait(1.6);
    // THE RUN
    mo.mode = 'idle'; mo.lookTarget = null; w();
    F2 = flare(far); A.play('whoosh', 0.7);
    await say('POLLOS', '(throwing) GO GET IT!', 1.1);
    HUD.caption('the second flare spins away down the tunnel · she whips round · the tail lashes · she gallops after it like a horse');
    const runOn = track(() => { const p = mo.root.position; camSet(eye(), V(p.x, 0.6, p.z)); }); offs.push(runOn);
    await Promise.race([mo.moveTo(far, 12), wait(2.6)]);
    runOn(); mo.stop();
    await say('POLLOS', '(whispering) ...She runs like a dog. Why does she run like a dog.', 2.6);
    await fadeTo(1, 1);
  }, { letterbox: false });
  offs.forEach((f) => f()); mo.stop(); mo.mode = 'idle'; mo.lookTarget = null; mo.stutter = 0; G.shake = 0; if (mo.act) { const o = mo.act; mo.act = null; if (o.end) o.end(); o.res(); }
  if (F1) F1.userData.off(); if (F2) F2.userData.off(); fill.removeFromParent();
}
async function m4b() {
  resetSpeakers(); pov('NICK'); recShip('N.E.30 · EVA CAM · ??? M BELOW', ''); gloveTint(null); visor(true);
  const ref = cavernWorld(); const mo = ref.mother; strip({ lacy: 'TAKEN', jason: 'TAKEN' });
  mo.addFace('lacy', mo.spots[mo.nextSpot++], { emerge: 0.25 });
  G.clockDate = 'AUG 04 2027'; G.clockBase = 2 * 3600 + 600;
  HUD.setLoc('THE CAVE UNDER THE FOREST');
  G.player.reset(V(36, 0, 31), 0); G.player.setFlashlight(true); G.player.crouch = true; lookAt(CV.exit);
  const hel = { helmet: true, collide: false };
  const pollos = cn('pollos', V(38, 0, 32.4), 0, 'crouch', hel), donut = cn('donut', V(35, 0, 32.6), 0, 'crouch', hel);
  // she's still small. she's between you and the rope, and she's looking.
  A.loop('dread', true); mo.wake = 0.8; mo.sing = 0.4;
  mo.size = 1.8; mo.root.scale.setScalar(1.8); mo.walk = 'prowl'; mo.root.position.set(48, 0, 22); mo.sweep.on = false;
  await cut(async () => {
    camSet(V(36, 0.9, 32), V(48, 0.8, 22));
    HUD.caption('clicking · in the dark ahead · something the size of a person, on all fours');
    await me('(whispering) She\'s small now. She\'s hunting. She\'s between us and the rope.', 3.4);
    await say('DR DONUT', '(whispering) Low. Stay low. Don\'t let her face point at you.', 2.8);
  });
  play(); sneakHint();
  objective('Get to the rope · she hunts by sight · keep out of her face', CV.exit, 'ROPE');
  watcher(mo, 'THE MOTHER', { fov: 0.55, range: 15, lines: ['(in Lacy\'s voice, right behind you) Nick? You\'re right here.', '(every voice at once) There you are.'], title: 'SHE FOUND YOU', rate: 0.8, msg: 'She hunts by sight. Stay behind her, stay low, and move when she looks away.' });
  const unst = stealth();
  // caught: she rears up and comes for the camera
  const strikeW = track(() => { const w = (G.watchers || []).find((x) => x.a === mo); if (w && w.m >= 1 && !mo._struck) { mo._struck = true; hunting = false; mo.lunge(G.player.pos); A.monster('roar2', 1); } });
  // the hunt: prowl between spots, stop, look around; drift toward wherever the player was last heard
  let hunting = true; mo.ctl = { stop: () => { hunting = false; mo.stop(); } };
  (async () => {
    const spots = [V(48, 0, 22), V(56, 0, 26), V(58, 0, 15), V(47, 0, 13), V(41, 0, 21)]; let i = 0;
    while (hunting) {
      const P = G.player.pos, heard = G.player.sprinting && Math.hypot(P.x - mo.root.position.x, P.z - mo.root.position.z) < 14;
      await mo.moveTo(heard ? P.clone() : spots[i++ % spots.length], heard ? 6 : 1.4); if (!hunting) break;
      for (let k = 0; k < 2 && hunting; k++) { const y0 = mo.root.rotation.y, y1 = y0 + rand(-1.7, 1.7); A.at('keys', mo.root.position, 0.5); await tween(0.7, (e) => { mo.root.rotation.y = y0 + (y1 - y0) * e; }); await wait(rand(0.8, 1.6)); }
    }
  })();
  const follow = track((dt) => { const P = G.player.pos; [[donut, -1.4, 1.6], [pollos, 1.4, 1.6]].forEach(([a, dx, dz]) => { const tgt = V(P.x + dx, 0, P.z + dz), p = a.root.position, d = Math.hypot(tgt.x - p.x, tgt.z - p.z); if (d > 0.6) { a.state = G.player.crouch ? 'crouch' : 'walk'; faceTo(a, tgt); p.x += (tgt.x - p.x) * Math.min(1, dt * 1.4); p.z += (tgt.z - p.z) * Math.min(1, dt * 1.4); } else a.state = G.player.crouch ? 'peek' : 'idle'; }); });
  await reach(V(CV.exit.x - 2, 0, CV.exit.z + 4), 5);
  follow(); unst(); strikeW(); hunting = false; mo.stop();
  objective('');
  // the shaft's half collapsed. Pollos winches the pod. Donut digs. She wakes up.
  await cut(async () => {
    camSet(V(62, 1.7, 17), V(66, 3, 10));
    await say('KAI', '(radio, from up top) Rope\'s there! Pod\'s on the line, we hauled it! Nick, the shaft, it\'s caving in halfway up!', 4, { radio: true });
    await say('DR DONUT', 'Then I dig it. Give me ninety seconds. Nobody digs like me, Nick.', 3);
    await say('POLLOS', 'I\'ll hold the winch line. Go, Donut, go!', 2.4);
  });
  donut.root.position.set(64.5, 0, 10.5); donut.state = 'dig'; faceTo(donut, CV.exit);
  pollos.root.position.set(67.5, 0, 12.5); pollos.state = 'fix';
  // she unfolds. all the way up.
  await cut(async () => {
    mo.root.position.set(CV.mother.x, 0, CV.mother.z - 2); mo.root.rotation.y = Math.atan2(CV.exit.x - CV.mother.x, CV.exit.z - CV.mother.z);
    camSet(V(60, 1.6, 16), V(CV.mother.x, 2, CV.mother.z));
    HUD.caption('the breathing stops · bones cracking · she is unfolding');
    A.play('creak', 1); A.monster('roar', 1); G.shake = 0.8; mo.mode = 'scream';
    await Promise.all([mo.setSize(14, 3.2), camTo(V(60, 1.6, 16), V(CV.mother.x, 16, CV.mother.z), 3.2)]);
    mo.mode = 'idle'; mo.sing = 1;
  });
  mo.wake = 1; mo.sweep.on = true; mo.sweep.target = Math.atan2(CV.exit.x - CV.mother.x, CV.exit.z - CV.mother.z) - 0.1;
  HUD.caption('every eye turns · toward the drill');
  play(); giveLoadout(1);
  objective('Hold them off while Donut digs');
  A.loop('rumble', true);
  const spot = (i) => { const a = rand(0, PI * 2); return ['key', V(CV.exit.x - 8 + Math.cos(a) * 10, 2, CV.exit.z + 14 + Math.sin(a) * 6), 'none']; };
  await wave(Array.from({ length: 6 }, (_, i) => spot(i)), 0.5); await cleared();
  await say('DR DONUT', 'Halfway! Bro is SUCH a digger!', 2);
  await wave(Array.from({ length: 8 }, (_, i) => spot(i)), 0.4); await cleared();
  // POLLOS
  await cut(async () => {
    camSet(V(63, 1.8, 16), V(67.5, 1.2, 12.5));
    await say('POLLOS', 'Line\'s slipping! Line\'s slipping, it\'s pulling ME—', 2.4);
    await say('POLLOS', 'Go! I got the winch! Go, Nick, I GOT it!', 2.4);
    A.play('whoosh', 1); A.play('jingle', 1.2, 0, 0, 20);
    const from = pollos.root.position.clone(), to = V(52, 0, 4); pollos.state = 'dragged';
    await tween(1, (k) => pollos.root.position.lerpVectors(from, to, k * k));
    removeNpc(pollos);
    // dragged off into the dark. his mic is still open.
    camTo(V(63, 1.8, 16), V(52, 1, 2), 1.2);
    await wait(A.radioDeath({ who: 'Pollos', stabs: 4, pitch: 0.95 }));
    await deathMoment('pollos', ['I GOT IT', 'forty-six', 'one scoop each', 'POLLOS', 'go go go'], { hue: 1.6 });
    lost('pollos', 'TAKEN'); await fadeTo(0, 0.5);
  });
  play();
  await wave(Array.from({ length: 7 }, (_, i) => spot(i)), 0.35); await cleared();
  A.loop('rumble', false);
  // DONUT
  await cut(async () => {
    camSet(V(62.5, 1.7, 14), V(65, 1.2, 10.5));
    A.play('crit', 0.8); HUD.caption('light, from far above · the drill is through');
    await say('DR DONUT', 'I\'m through! Nick, I\'m THROUGH! Climb! Climb!', 2.4);
    await me('You first, Donut, come on!', 1.6);
    await say('DR DONUT', 'Something\'s got my boot. ...Something\'s got my boot, Nick.', 2.8);
    await say('DR DONUT', '(laughing, a little) Told you. All the way down. Bro is such a digger.', 3.6);
    A.play('whoosh', 1); const from = donut.root.position.clone(), to = V(48, 0, 0); donut.state = 'dragged';
    await tween(1, (k) => donut.root.position.lerpVectors(from, to, k * k));
    removeNpc(donut);
    await wait(A.radioDeath({ who: 'Donut', stabs: 5, pitch: 0.88, dur: 5 }));
    await deathMoment('donut', ['all the way down', 'SUCH A DIGGER', 'bro', 'thin ice', 'climb'], { hue: 3.0 });
    lost('donut', 'TAKEN'); await fadeTo(0, 0.5);
  });
  // climb
  play();
  await qteMash('CLIMB', 5, 18, () => { G.shake = Math.max(G.shake || 0, 0.15); });
  // look back
  for (const k of ['pollos', 'donut']) mo.addFace(k, mo.spots[mo.nextSpot++], { emerge: 0 });
  mo.faces.forEach((f) => { f.out = 1; });
  horror(true, () => mo.faces[mo.faces.length - 1].holder.getWorldPosition(V()), { fear: 1, speed: 3 });
  HUD.caption('below you · three new faces push up out of her skin · singing');
  await say('"DR DONUT"', '(from below, singing, sweet) ...hush now, Nick... all the way down...', 3.4);
  await say('"LACY"', '(singing) ...you\'re right here...', 2.4);
  await say('"POLLOS"', '(singing) ...one scoop each...', 2.4);
  horror(false);
  A.loop('dread', false); A.monsterQuiet();
  await cut(async () => {
    HUD.fade(1);
    await say('KAI', '(radio) GOT HIM! Fair, pull! PULL! I got you, Nick, I got you!', 3, { radio: true });
    await hardCut('', 'THREE', 'came back up', 2.2);
    await G.evidence('m2_mother');
  });
  await lastWords({ name: 'Los Pollos', key: 'pollos', crew: M2C, quote: 'Go! I got the winch! Go, Nick, I got it!' });
  await lastWords({ name: 'Dr Donut', key: 'donut', crew: M2C, quote: 'Told you. All the way down. Bro is such a digger.' });
}
async function m4r() {   // THE RUN: the rover, the forest, the river, the sea. She's right behind you.
  resetSpeakers(); pov('NICK'); recShip('N.E.30 · EVA CAM · LOCKSMITH', ''); gloveTint(null); visor(true);
  G.clockDate = 'AUG 05 2027'; G.clockBase = 1 * 3600 + 12 * 60;
  HUD.setLoc('LOCKSMITH · THE RUN');
  await cut(async () => {
    HUD.fade(1); await hardCut('AUGUST 5, 2027 · 01:12', 'THE RUN', 'the rover · the forest · the river · the sea · the lander', 2.6);
    await say('KAI', '(radio, out of breath) Rover\'s running! Pod\'s on the sled! Nick, you drive, you DRIVE—', 3, { radio: true });
    A.play('boom', 1); A.monster('roar2', 1); G.shake = 1.2; HUD.caption('behind you the hole tears open · the trees go over like grass');
  }, { letterbox: false });
  await roverRun({ line: (who, text) => { say(who, text, undefined, { auto: true }); } });
  await cut(async () => {
    A.play('door', 1); HUD.caption('the rover grinds up the lander ramp · the hatch slams');
    await say('KAI', '(gasping) We made it. We made it. ...Chat. Chat, we made it.', 3);
    await fairSign(cn('fair', V(0, -50, 0), 0, 'idle', { collide: false }), 1.6, '(in the back, holding the pod down, makes the sign) 👌');
    await fadeTo(1, 1.2);
  }, { letterbox: false });
}
async function m4c() {   // back on the Cradle: Hollis's pod
  crewSetup();
  const ref = cradleWorld({ rot: 0.92 }); strip({ lacy: 'TAKEN', pollos: 'TAKEN', donut: 'TAKEN', jason: 'TAKEN' });
  G.clockDate = 'AUG 05 2027'; G.clockBase = 4 * 3600;
  HUD.setLoc('THE CRADLE · CRYO');
  const kai = cn('kai', V(43.6, 0, 8.6), PI, 'idle'), fair = cn('fair', V(40.6, 0, 9), PI, 'idle');
  const ron = cn('ron', V(45.2, 0, 9.6), PI * 1.1, 'idle'), ohne = cn('ohne', V(38.8, 0, 10), PI * 0.85, 'idle');
  const pod = ref.pods[2]; pod.gl.visible = false; pod.led.material.color.set(0xff2020);
  await cut(async () => {
    HUD.fade(1); await hardCut('AUGUST 5, 2027 · DAY 216', 'HOME', '112 days', 2.2);
    camSet(V(42, 1.6, 11), V(41.4, 1.3, 4.6)); await fadeTo(0, 1);
    await nannyTalk('Welcome back! Mateo\'s pod is safe and sound.', 2.6);
    await say('KAI', '...Nick. Nick, look at Hollis\'s pod.', 2.4);
    camTo(V(41.6, 1.5, 7.4), V(41.4, 1.2, 4.6), 2);
    HUD.caption('pod three is open · empty · frost melting down the inside of the glass');
    await wait(2.2);
    await nannyTalk('Oh! Hollis woke up early. He said he wanted to help. He said you said it was okay, Nick!', 4);
    await me('...I never said that.', 2);
    await nannyTalk('It sounded just like you.', 2.4);
    fair.state = 'fair'; fair.lookTarget = G.camera.position;
    HUD.caption('Fair makes the sign at Nick · and doesn\'t lower his hand');
    await wait(2.4);
    ohne.lookTarget = G.camera.position;
    await say('OHNE', '(very quietly, close) Not here, Nick. Not where Nanny can hear. Tonight. Private channel.', 3.6);
    await say('RON', '(quietly) Where\'s Jason? ...Nick. Where\'s Jason.', 2.8);
    await fadeTo(1, 1.6);
  }, { shots: true });
}


// DAY 216, night. The Keyholders: Hollis, Mercer, and Pratt, until she wanted out. Day 98 was them.
// The mission was never the crew. It was Mateo's pod and the plain key, and a story told first.
async function m4d() {
  crewSetup('N.E.30 · BODY CAM · THE CRADLE · NIGHT');
  const ref = cradleWorld({ rot: 1.0 }); strip({ lacy: 'TAKEN', pollos: 'TAKEN', donut: 'TAKEN', jason: 'TAKEN' });
  G.clockDate = 'AUG 05 2027'; G.clockBase = 23 * 3600 + 40 * 60;
  HUD.setLoc('THE CRADLE · CRYO · 23:40');
  G.player.reset(V(42, 0, 11), 0); lookAt(CR.ring(42)); G.player.setFlashlight(true); G.player.crouch = true;
  const mercer = cn('mercer', CR.ring(52), -PI / 2, 'walk', { collide: false }), hollis = cn('hollis', V(33.5, 0, 22.5), PI, 'idle', { collide: false });
  const ron = cn('ron', V(24.5, 0, 29.5), PI / 2, 'crouch', { collide: false });
  await cut(async () => {
    HUD.fade(1); await hardCut('AUGUST 5, 2027 · 23:40', 'THE KEYHOLDERS', '', 2.4);
    camSet(V(42, 1.5, 10.5), V(42, 1.4, 16)); await fadeTo(0, 1);
    A.play('radio', 0.6);
    await say('OHNE', '(radio, private channel, whispering) Nick. Don\'t answer out loud. Nanny hears everything you say.', 3.8, { radio: true });
    await say('OHNE', '(radio) Day ninety-eight wasn\'t a rock. Those three crates with no contents? Charges. The hatch blew OUT.', 4.2, { radio: true });
    await say('OHNE', '(radio) Hollis. Mercer. Pratt too, at the start. She wanted out. That\'s why she\'s in the freezer.', 4, { radio: true });
    await say('OHNE', '(radio) They call themselves Keyholders. It\'s all on the drive. The mission was never us, Nick. It was Mateo\'s pod. And that key.', 4.8, { radio: true });
    await say('OHNE', '(radio) They\'re loading the return capsule right now. Get to the drill bay. Ron\'s there. Stay low. Mercer\'s on the ring.', 4.4, { radio: true });
  });
  play(); sneakHint();
  objective('Get to the drill bay · stay low · Mercer is on the ring', CR.drill, 'DRILL BAY');
  const mctl = patrol(mercer, 'MERCER', [CR.ring(52), CR.ring(30)], { lines: ['Commander. Bit late for a walk.', 'Hey. HEY. Hands where I can see them, Nick.'], title: 'DETAINED', msg: 'Mercer saw you. The Keyholders don\'t leave witnesses.' });
  scanner(hollis, 'HOLLIS', [PI, PI / 2, PI * 1.5], { lines: ['Commander. You should be asleep.', 'Nick. Go back to bed.'], title: 'DETAINED', msg: 'Hollis saw you. Stay out of his line of sight.' });
  const unst = stealth();
  await Promise.race([waitFor(() => G.player.pos.x < 37 || G.player.pos.z > 22), wait(30)]);
  // Mercer leaves the ring. She's going to the stores. Ohne's mic is still open.
  mctl.stop(); unwatch(mercer); walkTo(mercer, CR.stores, 2.4);
  await say('OHNE', '(radio, whispering) Nick, Mercer just left the ring. She\'s coming this way. She\'s coming in here.', 3.4, { radio: true });
  await say('MERCER', '(radio, on Ohne\'s mic, friendly) Hey, Ohne. Whatcha appraising?', 2.8, { radio: true });
  await say('OHNE', '(radio) Mercer. Mercer, wait, I didn\'t send it, I didn\'t send it to anybody, I—', 3, { radio: true });
  await wait(A.radioDeath({ who: 'Ohne', stabs: 5, pitch: 0.92, dur: 4.8 }));
  lost('ohne', 'SIGNAL LOST'); removeNpc(mercer);
  await reach(CR.drill, 3.5);
  unst(); objective('');
  await cut(async () => {
    camSet(V(27, 1.4, 26.5), V(24.5, 0.8, 29.5)); ron.lookTarget = G.camera.position;
    await say('RON', '(whispering, shaking) Nick. Nick, he gave me this. Before. He said if he doesn\'t call back, it\'s mine.', 3.8);
    HUD.caption('a thumb drive · OHNE written on it in marker');
    await G.evidence('m2_ohne_drive');
    await say('RON', 'He was gonna stream it. All of it. He was gonna stream it, Nick.', 3);
    A.play('creak', 1); A.play('boom', 0.5); G.shake = 0.7; HUD.caption('clamps releasing · a long hiss · the whole ring lurches');
    await nannyTalk('Return capsule away! Have a safe trip, Lieutenant Mercer! Have a safe trip, Hollis!', 3.6);
    await say('HOLLIS', '(radio) Commander. You put me in a box and said "till we get home." I\'m going home. Ahead of you.', 4.2, { radio: true });
    await say('HOLLIS', '(radio) The pod, the key, and the only report anybody\'s going to read. You\'ll make a good story, Nick. A sad one.', 4.6, { radio: true });
    await say('RON', 'They took Mateo. They took MATEO.', 2.4);
    await me('...And the key. Ron. Hold onto that drive. We bring it home. All of it.', 3.4);
    await fadeTo(1, 1.6);
  }, { shots: true });
  removeNpc(ron); removeNpc(hollis);
  await lastWords({ name: 'Ohne', key: 'ohne', crew: M2C, quote: 'Everything has a float, Nick. Everything.' });
}

// =====================================================================
// M5 · HOME. December 2027. You're Case again.
// =====================================================================
async function m5a() {
  resetSpeakers(); pov('CASE'); recShip('CASE KNOWS · LIVE', ''); gloveTint(0xf3cfb3); visor(false);
  const ref = basementWorld();
  G.clockDate = 'DEC 18 2027'; G.clockBase = 23 * 3600 + 40 * 60;
  HUD.setLoc('CASE\'S BASEMENT · 23:40');
  G.player.reset(V(14, 0, 7.6), 0); lookAt(V(14, 1.1, 4.6));
  const [mL, mC, mR] = ref.mons;
  mR.draw = (x, w, h, t) => tvFace(x, w, h, ['myron', 'dax'], 'WNX · THE MYRON REPORT w/ DAX · LIVE', t);
  mL.draw = (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb347'; x.font = 'bold 13px monospace'; x.fillText('CASE KNOWS', 8, 18); x.fillStyle = '#ccc'; x.font = '11px monospace'; ['4 came back', 'nick · kai · fair · ron', 'pod 2 (mateo)', 'quarantine: ???', 'NEVADA'].forEach((l, i) => x.fillText(l, 8, 38 + i * 13)); };
  mC.draw = (x, w, h) => { x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, w, h); x.fillStyle = '#5df08a'; x.font = '10px monospace'; x.fillText('SAT · 37.2N 115.8W', 6, 14); x.strokeStyle = '#5df08a'; x.strokeRect(w * 0.3, h * 0.3, w * 0.4, h * 0.4); };
  const chat = chatBox('CASE KNOWS · 81,204 watching', '#ffb347');
  chat.auto(cm('CASE WAS RIGHT', 'he was right the whole time', 'w case', 'three out of nine', 'where is lacy', 'case dont go', 'bro is NOT going', 'case on thin ice 💀', 'fair 👌', 'go case go'));
  await cut(async () => {
    HUD.fade(1); await hardCut('DECEMBER 18, 2027 · 23:40', 'HOME', 'the Cradle came back', 2.6);
    HUD.news('CRADLE RETURNS · 4 OF 13 CREW ALIVE · "QUARANTINE"', 'WNX NEWS', 'A PARODY NEWS NETWORK · SURVIVORS: AMYOONY, CENAT, NETZ, AND A MINOR KNOWN ONLY AS "FAIR" · ');
    camSet(V(14, 1.25, 6.8), V(15.2, 1.1, 4.6)); await fadeTo(0, 1.4);
    // WNX's loudest reporter. Hot takes, not insults.
    await say('MYRON', '(on the TV) Welcome back to the Myron Report. Four out of thirteen came home. And I\'m gonna say what nobody else on this network will.', 5, { radio: true });
    await say('MYRON', '(on the TV) Streamers are not astronauts. You put a ring light on a spaceship, that\'s not a space program. That\'s a content house with a reactor.', 5, { radio: true });
    await say('DAX', '(on the TV, next to him) Bro. Four people came back from another planet. Let \'em breathe.', 4, { radio: true });
    await say('MYRON', '(on the TV) Breakfast is a scam. Cardio is a scam. And this "quarantine"? Theatre. They\'re fine. Look at \'em.', 4.4, { radio: true });
    await say('DAX', '(on the TV, laughing) Cardio is not the scam here, Myron.', 2.8, { radio: true });
    await say('MYRON', '(on the TV) Tomorrow morning I\'m going in there. Press pass. Live. I\'m asking the questions nobody else will.', 4.2, { radio: true });
    await say('DAX', '(on the TV) And I\'m holding the camera. Somebody\'s gotta make sure he walks back out.', 3.8, { radio: true });
    chat.add('dax_fan', 'dax is the only adult in that studio');
    chat.add('notabot', 'myron is NOT going in there 💀'); chat.add('xX_kie_Xx', 'bro said cardio is a scam on the NEWS');
    await say('CASE', 'Myron. Bro. Do NOT go in there.', 2.4, { radio: false });
    camTo(V(14, 1.25, 6.8), V(14, 1.1, 4.6), 1.2);
    await say('CASE', 'Four. Four out of thirteen came back, chat. And a pod. And they took all of it to a building in the desert nobody\'s allowed to say the name of.', 5.2, { radio: false });
    await say('CASE', 'I said don\'t go. I said it on stream. It\'s in the VOD.', 3, { radio: false });
    await say('CASE', '...I\'m going, chat.', 2, { radio: false });
    HUD.news(null);
  }, { letterbox: false });
  chat.end();
  play();
  objective('Grab your keys', V(22.8, 0.9, 4.8), 'KEYS');
  await use(V(22.8, 0.9, 5.2), 'Take the car keys', { r: 2.4 });
  A.play('jingle', 0.4); HUD.caption('car keys jingle · just car keys');
  await say('CASE', '(looking at them) ...Just keys. Just regular keys.', 2.4, { radio: false });
  await fadeTo(1, 1.2);
}
async function m5b() {
  resetSpeakers(); pov('CASE'); recShip('CASE · PHONE CAM', ''); gloveTint(0xf3cfb3); visor(false);
  const ref = facilityWorld(); G.facRef = ref;
  G.clockDate = 'DEC 19 2027'; G.clockBase = 4 * 3600 + 10 * 60;
  HUD.setLoc('QUARANTINE FACILITY · NEVADA · 04:10');
  G.player.reset(QF.dock, 0); lookAt(V(36, 1.6, 38));
  // the three of them, behind the glass
  const nick = cn('nickeh', V(12, 0, 8.2), 0, 'idle', { fit: M.CREW.nickeh.offDuty }), kai = cn('kai', V(32, 0, 8.2), 0, 'idle', { fit: { top: 0xe8ecef, pants: 0xe8ecef, shoes: 0xf0f0f0 } }), fair = cn('fair', V(52, 0, 9), 0, 'idle', { fit: { top: 0xe8ecef, pants: 0xe8ecef, shoes: 0xf0f0f0 } });
  kai.root.position.set(28, 0, 6.4);
  cn('ron', V(35.6, 0, 8.4), -0.3, 'idle', { fit: { top: 0xe8ecef, pants: 0xe8ecef, shoes: 0xf0f0f0 } });
  // guards walk the corridors
  const g1 = cn('guard', V(20, 0, 38), PI / 2, 'walk', { collide: false }), g2 = cn('guard', V(36, 0, 28), 0, 'walk', { collide: false }), g3 = cn('guard', V(50, 0, 18), -PI / 2, 'walk', { collide: false });
  patrol(g1, 'GUARD', [V(14, 0, 38), V(54, 0, 38)], { lines: ['Hey! HEY! Hands where I can see \'em!', 'Sir! This is a restricted facility!'], title: 'DETAINED', msg: 'Security caught you. Nobody believes Case anyway.' });
  patrol(g2, 'GUARD', [V(36, 0, 24), V(36, 0, 36)], { lines: ['...Is that CaseOh? Hey! Stop right there!'], title: 'DETAINED', msg: 'Security caught you. Nobody believes Case anyway.' });
  patrol(g3, 'GUARD', [V(44, 0, 18), V(62, 0, 18)], { lines: ['Hey! Who let you in here?!'], title: 'DETAINED', msg: 'Security caught you. Nobody believes Case anyway.' });
  await cut(async () => {
    HUD.fade(1); await hardCut('DECEMBER 19, 2027 · 04:10', 'QUARANTINE', 'somewhere in Nevada', 2.4);
    await fadeTo(0, 1);
    await say('CASE', '(whispering, to his phone) Chat. Loading dock was open. Nobody locks anything anymore. ...That\'s not a joke, chat. That\'s not a joke.', 4.6, { radio: false });
  }, { letterbox: false });
  play(); sneakHint();
  objective('Find the crew · stay out of sight', QF.obs, 'Q-WING');
  const unst = stealth();
  await reach(V(32, 0, 14.5), 3.5);
  unst();
  objective('');
  // the voice test
  const tech = cn('tech', V(24, 0, 14.4), PI / 2, 'idle', { collide: false });
  await cut(async () => {
    camSet(V(36, 1.6, 15.5), V(30, 1.4, 10));
    HUD.caption('Case ducks behind the observation pillar');
    await say('LAB TECH', '(intercom) Morning. Same as every morning. Say something only you would say.', 3.6);
    camTo(V(20, 1.6, 15), V(12, 1.4, 8), 1.4); tech.lookTarget = nick.head.getWorldPosition(V());
    await say('NICK', '(behind the glass, smiling) Let\'s go, eh!', 2.2);
    await say('LAB TECH', 'Voice match: one hundred percent. Mr. Cenat?', 2.6);
    camTo(V(36, 1.6, 15), V(29, 1.2, 7), 1.4);
    await say('KAI', '(behind the glass) Chat. We back.', 2);
    await say('RON', '(behind the glass, next to him) ...Can I get my controller back now?', 2.6);
    await say('LAB TECH', 'One hundred percent. Both of you.', 2.2);
    await say('LAB TECH', 'One hundred percent. ...And, uh. Fair?', 2.6);
    camTo(V(46, 1.6, 15), V(52, 1.4, 8), 1.4);
    fair.state = 'fair'; fair.lookTarget = V(46, 1.6, 15);
    HUD.caption('Fair makes the sign at the glass');
    await wait(2.2);
    await say('LAB TECH', 'Won\'t talk. Hasn\'t said one word since they brought him in.', 3);
    await say('CASE', '(whisper) He never said a word in his life. You can\'t copy a voice you never heard.', 3.6, { radio: false });
    await say('CASE', '(whisper) ...Which means Fair\'s the only one in there I KNOW is Fair.', 3, { radio: false });
    camTo(V(20, 1.6, 14.5), V(12, 1.6, 8.2), 1.6);
    nick.setGlowEyes(true); nick.lookTarget = V(36, 1.6, 15); A.play('jingle', 0.2);
    HUD.caption('for one second · Nick\'s eyes are gold · and he\'s looking right at you');
    await wait(1.6);
    nick.setGlowEyes(false);
    await say('NICK', '(through the glass, friendly) Hey, Case! Big fan, buddy.', 2.6);
    await say('CASE', '...', 1.6, { radio: false });
  });
  removeNpc(tech);
  play();
  objective('The lab · the key that never changed', QF.lab, 'LAB');
  const unst2 = stealth();
  await waitFor(() => near(QF.labDoor, 3) || near(QF.lab, 4.5));
  unst2(); G.player.pos.set(QF.labDoor.x, 0, QF.labDoor.z + 0.6); G.player.yaw = 0;
  // the tech gets there first
  const tech2 = cn('tech', V(70.4, 0, 7.2), PI, 'idle', { collide: false });
  await cut(async () => {
    camSet(V(70, 1.6, 13.5), V(70.4, 1.0, 6.5));
    tech2.lookTarget = ref.plainKey.position;
    await G.evidence('m2_lab_key');
    await say('LAB TECH', '(to nobody) Huh. Just a regular key. No face, no nothing. They had a whole team on this.', 3.6);
    await say('HOLLIS', '(intercom, calm) Is the key logged? Good. Then the Cradle crew are just witnesses now. Witnesses can stay in quarantine forever.', 4.6, { radio: true });
    await say('LAB TECH', 'Yes, Commander Reyes.', 1.8);
    await say('CASE', '(whisper) ...Hollis? Hollis is supposed to be frozen in a pod on that ship.', 3, { radio: false });
    await say('LAB TECH', '(after the intercom clicks off, to nobody) ...Cool souvenir.', 2.2);
    tech2.hold('R', ref.plainKey); tech2.state = 'idle'; HUD.caption('he drops the brass key in his coat pocket');
    await say('CASE', '(whisper) No. No no no, put it BACK—', 2.2, { radio: false });
    tech2.lookTarget = null; await walkTo(tech2, V(70, 0, 14.5), 1.6);
    HUD.caption('he walks right past the doorway · whistling');
    await walkTo(tech2, V(70, 0, 17.6), 1.6);
    // the reporter got in on his press pass
    const myron = cn('myron', V(63, 0, 18), PI / 2, 'idle', { collide: false });
    holdProp(myron, phoneProp(), 'L');
    const dax = cn('dax', V(62, 0, 18.7), PI / 2, 'idle', { collide: false });   // his co-host, filming
    holdProp(dax, camcorderProp(), 'R');
    camSet(V(70.2, 1.6, 13.4), V(68, 1.45, 18));
    walkTo(dax, V(67.2, 0, 18.9), 1.8);
    await walkTo(myron, V(68.6, 0, 18), 1.8); faceTo(myron, tech2.root.position); faceTo(tech2, myron.root.position); faceTo(dax, myron.root.position);
    await say('MYRON', 'Excuse me. WNX News. Myron. Is that it? Is that the key everybody\'s so scared of?', 3.6);
    await say('LAB TECH', '...Cool souvenir, right? Wanna hold it?', 2.4);
    await say('DAX', '(behind the camera) Don\'t touch nothing, Myron. We\'re here for questions, not souvenirs.', 3.4);
    tech2.hold('R', null); myron.hold('R', ref.plainKey); A.play('jingle', 0.3);
    await say('MYRON', '(to his phone) America, look at this. It\'s a key. A regular key. A whole year, a whole planet, thirteen people. For THIS. Overhyped.', 5);
    A.play('keys', 0.35, 0, 0.2); myron.setGlowEyes(true); myron.lookTarget = G.camera.position;
    HUD.caption('the key is warm in his hand · his eyes catch the light · gold');
    await say('CASE', '(whisper) Drop it. Drop it, Myron...', 2.2, { radio: false });
    await say('MYRON', '(flat, smiling) ...It feels good to be home.', 2.8);
    await say('DAX', '(lowering the camera) ...Myron? Your eyes just did something, bro.', 3);
    myron.setGlowEyes(false);
    await say('LAB TECH', '...You good, man?', 1.6);
    await say('MYRON', 'Never better. Hot take: locks are overrated.', 2.6);
    HUD.caption('he walks off with the key · humming something · Case knows the tune');
    walkTo(myron, V(62, 0, 18), 1.6);
    await say('DAX', '(quiet, still filming) ...That\'s not him. That\'s not how he talks. I\'m keeping every second of this.', 3.6);
    HUD.caption('Dax backs out the other way · camera still rolling');
    walkTo(dax, V(62, 0, 19.4), 1.5); await walkTo(tech2, V(74, 0, 18), 1.6);
    removeNpc(tech2); removeNpc(myron); removeNpc(dax);
  });
  play();
  objective('The office · Kai\'s on the wall screen', QF.office, 'OFFICE');
  ref.wallTV.draw = (x, w, h, t) => tvFace(x, w, h, 'kai', 'KAI · LIVE FROM QUARANTINE · 41.2M WATCHING', t);
  const unst3 = stealth();
  await reach(V(20, 0, 30), 3.5);
  unst3();
}
async function m5c() {
  resetSpeakers(); pov('CASE'); recShip('CASE · PHONE CAM', ''); gloveTint(0xf3cfb3); visor(false);
  const ref = facilityWorld();
  G.clockDate = 'DEC 19 2027'; G.clockBase = 8 * 3600 + 38 * 60;
  HUD.setLoc('QUARANTINE FACILITY · 08:38');
  G.player.reset(V(20, 0, 30), PI); lookAt(V(20, 1.75, 24));
  ref.wallTV.draw = (x, w, h, t) => tvFace(x, w, h, 'kai', 'KAI · LIVE FROM QUARANTINE · 41.2M WATCHING', t);
  const chat = chatBox('KAI · LIVE · 41,208,112', '#9cc4ea');
  chat.auto(cm('KAI WE MISSED U', 'W', 'where is lacy', 'chat is this real', 'kai say hi to fair', 'fair 👌', 'what happened up there', 'KAI'));
  await cut(async () => {
    HUD.fade(1); await hardCut('DECEMBER 19, 2027 · 08:38', 'HELLO', '', 2.2); await fadeTo(0, 1);
    camSet(V(20, 1.6, 29), V(20, 1.75, 24));
    await say('KAI', '(on the wall screen) Chat. CHAT. I\'m live from quarantine! They gave me my phone back! Forty million of y\'all!', 4.2, { radio: true });
    await say('KAI', '(on the wall screen) I missed you, chat. I missed you so much. Chat... say hello.', 3.6, { radio: true });
    chat.stop();
    for (let i = 0; i < 18; i++) { chat.add(USERS[i % USERS.length], 'hello'); await wait(0.08); }
    await wait(0.6);
    A.play('glitch', 0.6); G.glitchT = 0.4;
    for (let i = 0; i < 10; i++) { chat.add(USERS[(i * 5) % USERS.length], '...hello?'); await wait(0.12); }
    HUD.caption('every phone in the building lights up at once');
    A.play('keys', 0.8, -0.7); A.play('keys', 0.8, 0.7, 0.3);
    await say('"GUARD"', '(from a phone down the hall, in the guard\'s own voice) ...hello?', 2.6);
    await say('"CASE"', '(from YOUR pocket, in your voice) ...Hello?', 2.6);
    await say('CASE', '...', 1.4, { radio: false });
    // the wall screen cuts to WNX by itself
    A.play('glitch', 0.6); G.glitchT = 0.4;
    ref.wallTV.draw = (x, w, h, t) => tvFace(x, w, h, 'myron', 'WNX · THE MYRON REPORT · LIVE · ALL CHANNELS', t, true);
    HUD.caption('the wall screen cuts to WNX · on every channel · Myron\'s eyes are gold');
    await say('MYRON', '(on the wall screen, perfectly calm) Good morning, America. This is the Myron Report. I was wrong. I was wrong about everything.', 4.6, { radio: true });
    await say('MYRON', '(on the wall screen) Hot take. Locks are overrated. Doors are overrated. Open them. Open all of them.', 4.2, { radio: true });
    await say('MYRON', '(the voice slides into Kai\'s) ...Chat. Say hello.', 2.6, { radio: true });
    await say('CASE', '(whisper) ...He touched it. He touched the key.', 2.4, { radio: false });
    chat.end();
    await fadeTo(1, 0.4);
    await hardCut('DECEMBER 19, 2027 · 08:41', '', '', 1.6);
    A.play('click', 1); A.play('door', 1, -0.6, 0.1); A.play('door', 1, 0.6, 0.25); A.play('jingle', 1.2, 0, 0.3, 30);
    HUD.caption('every lock on Earth clicks open at the same time');
    await intrusiveBurst(['NEW YORK · 08:41 · OPEN', 'LAGOS · OPEN', 'TOKYO · OPEN', 'SÃO PAULO · OPEN', 'MUMBAI · OPEN', 'YOUR HOUSE · OPEN', 'OPEN', 'hello?'], { n: 14, gap: 0.16 });
    await wait(1);
    await say('CASE', '...Yeah. We\'re cooked.', 2.8, { radio: false });
    await wait(1.2);
    A.musicIntensity(0); A.bgm('credits');
    await card('MISSION 2 · END', 'THE CRADLE', 'Fair still hasn\'t said a word. He\'s the only one anybody trusts.', 5.2);
    // the Cradle's credits, under the Credits song
    for (const [n, f] of [['CMDR. NICHOLAS AMYOONY', 'CAME BACK · VOICE MATCH 100%'], ['KAI CENAT', 'CAME BACK · LIVE · 41 MILLION WATCHING'], ['FAIR', 'CAME BACK · HAS NOT SAID A WORD'], ['RANI NETZ', 'CAME BACK · KEPT OHNE\'S DRIVE'],
      ['LACY', 'TAKEN · UNDER LOCKSMITH'], ['POLLOS', 'TAKEN · UNDER LOCKSMITH'], ['DR DONUT', 'TAKEN · ALL THE WAY DOWN'], ['JASON', 'TAKEN · "IT\'S TOO QUIET"'], ['MARK ZIMMERMAN', 'SIGNAL LOST · "EVERYTHING HAS A FLOAT"'],
      ['TEO VANCE', 'MISSING · DAY 171'], ['DR. IMOGEN PRATT', 'THE FREEZER · DAY 188'], ['CMDR. HOLLIS REYES', 'LOGGED THE KEY'], ['LT. DANA MERCER', 'IT\'S IN THE REPORT'], ['MATEO O. ALGO', 'CAME HOME · 5,819 DAYS LATE'], ['MYRON GAINES', 'WNX NEWS · LOCKS ARE OVERRATED']])
      await card('THE CREW OF THE CRADLE', n, f, 2.2);
    await card('', 'JUPITER 2011', 'a fan-made parody · thanks for playing', 3.4);
    A.bgm(null);
  });
}

// TEST BUILD: straight into the Mother close-up, then offer a replay
export async function motherTest() {
  resetSpeakers(); pov('NICK'); recShip('N.E.30 · EVA CAM · ??? M BELOW', ''); gloveTint(null); visor(true);
  const ref = cavernWorld(); const mo = ref.mother; strip({ lacy: 'TAKEN', jason: 'TAKEN' });
  G.clockDate = 'AUG 04 2027'; G.clockBase = 2 * 3600; HUD.setLoc('THE CAVE UNDER THE FOREST');
  mo.size = 2; mo.root.scale.setScalar(2); mo.wake = 1;
  G.player.reset(V(50, 0, 50), 0); G.player.setFlashlight(true); G.player.crouch = true;
  const hel = { helmet: true, collide: false };
  const pollos = cn('pollos', V(51.3, 0, 51.2), 0, 'crouch', hel), donut = cn('donut', V(48.8, 0, 51.4), 0, 'crouch', hel);
  A.loop('dread', true);
  HUD.caption('a cave under the forest floor · the ground gave way · grey daylight comes down through the sinkholes · tree roots hang through the rock');
  await motherCloseUp(mo, pollos, donut);
  HUD.fade(1); HUD.caption('TEST BUILD · click or press any key to watch it again');
  await new Promise((r) => { const go = () => { window.removeEventListener('keydown', go); window.removeEventListener('pointerdown', go); r(); }; window.addEventListener('keydown', go); window.addEventListener('pointerdown', go); });
  location.reload();
}
export const M2_CHAPTERS = [
  { title: 'THE BEACON', label: 'M2 · 00', sub: 'Oct 2026 · Case\'s basement · "come see, Case"', run: m0 },
  { title: 'THE CRADLE', label: 'M2 · 01', sub: 'Jan 2027 · day one · say good morning · movie night', run: m1 },
  { title: 'DAY 212', label: 'M2 · 02', sub: 'the food · the strike · half rations · the freezer · Hollis', run: parts(m2a, m2b, m2c, m2d, m2e) },
  { title: 'LOCKSMITH', label: 'M2 · 03', sub: 'Aug 2027 · the dig · pod two · Mateo', run: parts(m3a, m3b) },
  { title: 'THE MOTHER', label: 'M2 · 04', sub: 'under the forest · the rover · across the sea', run: parts(m4a, m4b, m4r, m4c, m4d) },
  { title: 'HOME', label: 'M2 · 05', sub: 'Dec 2027 · play as Case · quarantine · 08:41', run: parts(m5a, m5b, m5c) },
];

// test hooks
if (typeof window !== 'undefined') window.__m2 = { cradleWorld, planetWorld, cavernWorld, facilityWorld, basementWorld };
