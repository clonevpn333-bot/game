// MISSION ONE · ODYSSEY-9 (2011). Built to LORE_ODYSSEY.md.
// One person holds the camera per chapter. Nothing here uses cutscene cameras: you're always holding the camcorder,
// and when something matters the view is nudged toward it (G.forceLook) while your hands keep swaying.
import { THREE, G, wait, waitFor, clamp } from './core.js';
import * as M from './models.js';
import { A } from './audio.js';
import { HUD, FULLNAME, SPEAKERS } from './hud.js';
import { dreadChapter } from './dread.js';
import { Level } from './level.js';
import { photoOn } from './phototex.js';
import { choice } from './trip.js';
import {
  V, npc, track, card, objective, portrait, PORTKEY, canvasTex, recShip, setSpeaker, actPressed, actHeld, use, removeNpc,
} from './story.js';

const PI = Math.PI;
const hv = new THREE.Vector3();

// ---------------------------------------------------------------- names
Object.assign(FULLNAME, { CASE: 'CASE BAKER', DARREN: 'DARREN WATKINS', JOE: 'JOSEPH BARTOLOZZI', ELIAS: 'ELIAS MERCER', SHAW: 'DR. EVELYN SHAW', MOM: 'CASE\'S MOM', DRIVER: 'VAN DRIVER', CAPCOM: 'MISSION CONTROL', MOVIE: 'THE MOVIE' });
Object.assign(SPEAKERS, { ELIAS: '#a8b8c8', SHAW: '#a8e0c8', MOM: '#f0c8a0', DRIVER: '#c8c8c8', CAPCOM: '#c9a0ff', ANCHOR: '#ffffff', MOVIE: '#d8c8a0' });
Object.assign(PORTKEY, { ELIAS: 'mercer', SHAW: 'pratt', CAPCOM: '$capcom' });
// suits: each one's colour (LORE_ODYSSEY.md)
const SUIT = { case: 0xc9a227, darren: 0xb0221c, forest: 0x2e5c9e, matteo: 0xe6e0cf, joe: 0x5c6236, mercer: 0x6a7480, pratt: 0xdfe6ea };
const SAYNAME = { case: 'CASE', darren: 'DARREN', forest: 'FORREST', matteo: 'MATEO', joe: 'JOE', mercer: 'ELIAS', pratt: 'SHAW' };
const SYMBOL = { case: 'sunflower', darren: 'bolt', forest: 'plane', matteo: 'key', joe: 'circle' };

// what you chose, so later scenes can respect it
const F = G.ody = G.ody || {};
function flags() { try { Object.assign(F, JSON.parse(localStorage.getItem('ody9') || '{}')); } catch (e) { /* first run */ } }
function keep() { try { localStorage.setItem('ody9', JSON.stringify(F)); } catch (e) { /* private mode */ } }
flags();

// ---------------------------------------------------------------- people
const SPK = {};
function person(key, pos, ry = 0, state = 'idle', o = {}) {
  const a = npc(key, pos, ry, state, { ...(o.civ ? { fit: { ...M.CREW[key].offDuty, jeans: true } } : { suitColor: SUIT[key] }), ...o.extra });
  const who = o.who || SAYNAME[key] || key.toUpperCase();
  a.who = who; SPK[who] = a; setSpeaker(who, a);
  return a;
}
function gone(a) { if (!a) return; if (a.nav) a.nav.stop(); delete SPK[a.who]; setSpeaker(a.who, null); removeNpc(a); }
const headOf = (a) => () => a.head.getWorldPosition(hv);

// your own grid pathfinder: cells the furniture fills are off limits, so nobody walks through a table
function navPath(from, to) {
  const L = G.level, W = L.W, D = L.D, blk = L.navBlock || new Set();
  const ok = (x, z) => L.passable(x, z) && !blk.has(z * W + x);
  const s0 = L.cellX(from.z) * W + L.cellX(from.x), goal = L.cellX(to.z) * W + L.cellX(to.x);
  const prev = new Int32Array(W * D).fill(-1); const q = [s0]; prev[s0] = s0;
  for (let h = 0; h < q.length && prev[goal] === -1; h++) {
    const c = q[h], x = c % W, z = (c / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, n = nz * W + nx; if (n !== goal && !ok(nx, nz)) continue; if (nx < 0 || nz < 0 || nx >= W || nz >= D || prev[n] !== -1) continue; prev[n] = c; q.push(n); }
  }
  if (prev[goal] === -1) return [V(to.x, 0, to.z)];
  const pts = []; for (let c = goal; c !== s0; c = prev[c]) pts.push(L.center(c % W, (c / W) | 0)); pts.reverse();
  if (pts.length) pts[pts.length - 1] = V(to.x, 0, to.z); else pts.push(V(to.x, 0, to.z));
  const clear = (a, b) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1, n = Math.ceil(d / 0.4), px = -(b.z - a.z) / d * 0.42, pz = (b.x - a.x) / d * 0.42;
    for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; for (const sg of [-1, 0, 1]) { const cx = L.cellX(x + px * sg), cz = L.cellX(z + pz * sg); if (!(L.passable(cx, cz) && !blk.has(cz * W + cx)) && cz * W + cx !== goal) return false; } }
    return true;
  };
  const out = []; let cur = V(from.x, 0, from.z);
  for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !clear(cur, pts[j])) j--; out.push(pts[j]); cur = pts[j]; i = j + 1; }
  return out;
}
// walking: real routes, through doors only once they're open, giving way to people instead of walking through them
function nav(a) {
  if (a.nav) return a.nav;
  const n = { path: null, i: 0, speed: 1.9, run: false, res: null, face: null, end: 'idle', wait: 0, side: 1 };
  (G.walkers = G.walkers || []).push(a);
  const moveCol = () => { if (a.col) { const p = a.root.position; a.col.minX = p.x - 0.32; a.col.maxX = p.x + 0.32; a.col.minZ = p.z - 0.32; a.col.maxZ = p.z + 0.32; } };
  const finish = () => { n.path = null; a.state = n.end; a.gaitK = 1; moveCol(); const r = n.res; n.res = null; r && r(); };
  n.stop0 = track((dt) => {
    const p = a.root.position;
    if (n.face != null && !n.path) { let dy = n.face - a.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.root.rotation.y += dy * Math.min(1, dt * 5); if (Math.abs(dy) < 0.01) n.face = null; }
    if (!n.path) return;
    const L = G.level, t = n.path[n.i], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.12) { if (++n.i >= n.path.length) finish(); return; }
    // a shut door ahead: wait for it to slide open
    const ax = p.x + dx / d * 0.6, az = p.z + dz / d * 0.6;
    if (L.solid(L.cellX(ax), L.cellX(az)) && L.type(L.cellX(ax), L.cellX(az)) === 'd') { a.state = 'idle'; return; }
    // somebody in the way (crew or you): stop, then step round them
    let blk = null;
    const pp = G.player && G.player.pos;
    for (const o of G.npcs) { if (o === a || !o.root.visible || o.root.parent !== G.world) continue; const q = o.root.position, fx = q.x - p.x, fz = q.z - p.z, dd = Math.hypot(fx, fz); if (dd < 0.95 && (fx * dx + fz * dz) / (d * (dd || 1)) > 0.35) { blk = q; break; } }
    if (!blk && pp) { const fx = pp.x - p.x, fz = pp.z - p.z, dd = Math.hypot(fx, fz); if (dd < 1.0 && (fx * dx + fz * dz) / (d * (dd || 1)) > 0.35) blk = pp; }
    if (blk) {
      n.wait += dt; a.state = 'idle';
      // you're standing where they were going (or won't move): they stop where they are, close enough
      const last = n.path[n.path.length - 1];
      if ((n.wait > 2.5 && Math.hypot(last.x - p.x, last.z - p.z) < 2) || n.wait > 6) { finish(); return; }
      if (n.wait < 0.7) return;
      const sx = -dz / d * n.side, sz = dx / d * n.side, nx = p.x + sx * dt * 0.9, nz = p.z + sz * dt * 0.9;
      if (L.passable(L.cellX(nx), L.cellX(nz))) { p.x = nx; p.z = nz; a.state = 'walk'; a.gaitK = 0.6; moveCol(); } else n.side = -n.side;
      return;
    }
    n.wait = 0;
    const yaw = Math.atan2(dx, dz); let dy = yaw - a.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.root.rotation.y += dy * Math.min(1, dt * 7);
    const sp = n.speed * (Math.abs(dy) > 1.2 ? 0.35 : 1) * (G.skipping ? 8 : 1), st = Math.min(d, sp * dt);
    p.x += dx / d * st; p.z += dz / d * st; a.state = n.run ? 'run' : 'walk'; a.gaitK = n.speed / (n.run ? 4.2 : 1.9); moveCol();
  });
  n.stop = () => { n.stop0(); const w = G.walkers, k = w.indexOf(a); if (k >= 0) w.splice(k, 1); };
  a.nav = n;
  return n;
}
function go(a, to, { run = false, face = null, end = 'idle', speed = null } = {}) {
  const n = nav(a);
  if (n.res) { const r = n.res; n.res = null; r(); }
  return new Promise((res) => {
    // sitting at a table / a console: stand and step back from it first, so nobody walks through the furniture
    const p0 = a.root.position, seated = ['sit', 'sitfilm', 'eat', 'pilot', 'type', 'fix'].includes(a.state);
    const back = seated ? V(p0.x - Math.sin(a.root.rotation.y) * 0.75, 0, p0.z - Math.cos(a.root.rotation.y) * 0.75) : null;
    n.path = back ? [back, ...navPath(back, to)] : navPath(p0, to); n.i = 0; n.run = run; n.speed = speed || (run ? 4.2 : 1.9); n.end = end; n.face = null;
    n.res = () => { if (face != null) n.face = face; res(); };
  });
}
// stand somewhere and face something
function face(a, p) { nav(a).face = Math.atan2(p.x - a.root.position.x, p.z - a.root.position.z); }
// is a point on screen right now (so nobody appears or vanishes in front of you)
const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
function seen(p) {
  const c = G.camera; c.updateMatrixWorld(); pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
  hv.set(p.x, 1.2, p.z); if (!fr.containsPoint(hv)) return false;
  return !G.level || G.level.los(G.camera.position, hv);
}
// take someone out of the scene only once you aren't looking
async function exitOffscreen(a, door) { await go(a, door); await waitFor(() => !seen(a.root.position)); gone(a); }

// ---------------------------------------------------------------- the camera in your hands
// nudge your view toward something; your hands keep swaying, you can still fight it
function look(target, { speed = 2.6, dur = 1.2 } = {}) {
  const fl = { target, speed }; G.forceLook = fl;
  if (dur) wait(dur).then(() => { if (G.forceLook === fl) G.forceLook = null; }, () => {});
}
function freeLook() { G.forceLook = null; }
// stand still with the camera up (a conversation): you can look around, you can't walk off mid-sentence
function hold(on = true) { G.mode = 'play'; HUD.show(true); G.player.controls = !on; }
function seat(at, yaw, on = true) { const P = G.player; P.pos.set(at.x, 0, at.z); P.yaw = yaw; P.pitch = -0.05; P.crouch = on; hold(on); }
function stand() { G.player.crouch = false; hold(false); }

// a line of dialogue. While you're holding still it waits for you (SPACE / E / click / tap); when you're free to walk it plays out.
let lid = 0;
async function line(who, text, o = {}) {
  if (G.skipping) return;
  const id = ++lid, a = SPK[who]; G.lastLineT = G.gameTime;
  if (a && o.look !== false && G.player && !G.player.controls) look(headOf(a), { speed: 2.2, dur: 1.0 });
  const far = a && G.camera && a.root.position.distanceTo(G.camera.position) > 7;
  const kind = o.kind || (a ? (far ? 'near' : 'room') : /CAPCOM|DRIVER|ANCHOR/.test(who || '') ? 'radio' : '');
  const manual = G.player && !G.player.controls && !(G.settings && G.settings.dialogAuto) && !o.auto;
  HUD.sub(who, text, manual, kind);
  const d = clamp(1.6 + text.length * 0.065, 2.2, 10) + (o.extra || 0);
  let mur = null; if (kind === 'radio') { A.play('radio', 0.4); mur = A.murmur(d * 0.8, who, 0.42); }   // the voice, mangled by the radio, under the subtitle
  if (a) { a.talk = d * 0.85; if (a === G.talkWith && o.face !== false) faceMe(a, d + 2.5); }   // only someone you went up and talked to turns; cutscenes stay as staged
  const t0 = G.gameTime;
  await wait(0.45);
  const st = { prevL: true }; G.advance = false;
  await waitFor(() => G.skipping || id !== lid || (manual ? actPressed(st) || G.gameTime - t0 > d * 4 + 8 : G.gameTime - t0 > d));
  if (mur) mur.stop();
  if (id === lid) { HUD.sub(null); await wait(0.22); }
}
// whoever's talking to you turns to you: feet if they're standing free, head and shoulders if they're seated or busy
const FREE = ['idle', 'talk', 'pose', 'thumbs', 'wave'];
function faceMe(a, secs) {
  if (!a || !a.root || !G.player) return;
  const dx = G.player.pos.x - a.root.position.x, dz = G.player.pos.z - a.root.position.z;
  if (Math.hypot(dx, dz) > 7) return;
  a._faceUntil = G.gameTime + secs;
  if (!a.lookTarget || a._lookIsMe) { a.lookTarget = G.camera.position; a._lookIsMe = true; }
  if (!G.updaters.includes(faceTick)) G.updaters.push(faceTick);   // (the world clears its updaters between chapters)
}
function faceTick(dt) {
      for (const n of G.npcs) {
        if (!n._faceUntil) continue;
        if (G.gameTime > n._faceUntil || (n.nav && n.nav.path)) { n._faceUntil = 0; if (n._lookIsMe) { n.lookTarget = null; n._lookIsMe = false; } continue; }
        if (!FREE.includes(n.state)) continue;
        const want = Math.atan2(G.player.pos.x - n.root.position.x, G.player.pos.z - n.root.position.z);
        let dy = want - n.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        n.root.rotation.y += dy * Math.min(1, dt * 4);
      }
}
// a sound you hear: always captioned
function hear(name, cap, pos, vol = 1) { if (pos) A.at(name, pos, vol); else A.play(name, vol); if (cap) HUD.caption(cap, 0, name + cap.length); }
// a choice. The prompt says what's going on; each option says what you'll say or do.
async function decide(prompt, opts) {
  const ctl = G.player.controls; G.player.controls = false;
  G.freeCursor = true; if (document.pointerLockElement) document.exitPointerLock();   // show the mouse to pick; this must not open the pause menu
  const i = await choice(prompt, opts.map((o) => ({ text: o })));
  G.player.controls = ctl; G.lock && G.lock(); setTimeout(() => { G.freeCursor = false; }, 400); return i;
}
// do something with your hands: walk up, look at it, press E (or hold)
async function act(pos, label, o = {}) {
  objective(o.obj || '', o.mark ? pos : null, o.mark ? (o.tag || '') : '');
  if (o.hold) { await use(pos, label, { r: o.r || 1.8, hold: o.hold }); } else await use(pos, label, { r: o.r || 1.8 });
  if (o.obj) objective('');
}
// ---------------------------------------------------------------- hands-on work
// A gauge: hold to push the needle up, let go and it sinks. Keep it in the green band until the bar fills.
// It's the engineer's job: bleeding a line, holding a breaker, nursing a valve. Tells you what it does on screen.
function gauge(title, { band = [0.55, 0.75], need = 3, up = 0.55, down = 0.42, wobble = 0.08, hint = null, onTick = null } = {}) {
  return new Promise((res) => {
    if (G.skipping) { res(true); return; }
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;bottom:16vh;transform:translateX(-50%);width:min(520px,80vw);padding:12px 16px;background:rgba(8,10,12,.82);border:1px solid #6a7a70;font:14px monospace;color:#cfe8d8;z-index:40;pointer-events:none;text-align:center';
    el.innerHTML = '<div style="letter-spacing:2px;margin-bottom:6px"></div><div style="position:relative;height:18px;background:#1a1e1c;border:1px solid #3a4a40"><i style="position:absolute;top:0;bottom:0;background:#2f7a3f"></i><b style="position:absolute;top:-4px;bottom:-4px;width:4px;background:#ffd040"></b></div><div style="height:5px;margin-top:6px;background:#1a1e1c"><u style="display:block;height:100%;width:0;background:#9fe8b0"></u></div><small style="display:block;margin-top:6px;color:#8a9a90"></small>';
    el.children[0].textContent = title;
    el.querySelector('small').textContent = hint || (G.touch ? 'HOLD the screen to push the needle up · keep it in the green' : 'HOLD E / SPACE / CLICK to push the needle up · keep it in the green');
    const bandEl = el.querySelector('i'); bandEl.style.left = (band[0] * 100) + '%'; bandEl.style.width = ((band[1] - band[0]) * 100) + '%';
    const nd = el.querySelector('b'), bar = el.querySelector('u');
    document.body.appendChild(el);
    let v = 0.15, prog = 0, t = 0, ph = Math.random() * 6;
    const stop = track((dt) => {
      t += dt;
      v = clamp(v + (actHeld() ? up : -down) * dt + Math.sin(t * 2.3 + ph) * wobble * dt, 0, 1);
      const inBand = v >= band[0] && v <= band[1];
      prog = clamp(prog + (inBand ? dt : -dt * 0.35), 0, need);
      nd.style.left = `calc(${(v * 100).toFixed(1)}% - 2px)`; bar.style.width = (prog / need * 100).toFixed(1) + '%';
      nd.style.background = inBand ? '#9fffb0' : v > band[1] ? '#ff6040' : '#ffd040';
      onTick && onTick(v, inBand, prog / need);
      if (G.skipping || G.noSee) prog = need;
      if (prog >= need) { stop(); el.remove(); A.play('click', 0.6); res(true); }
    });
  });
}
// a photo-textured material (falls back to a flat colour if the photo isn't there)
function photoMat(k, rx, ry, fallback = 0xcccccc, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: fallback, roughness: o.roughness ?? 0.8, metalness: o.metalness ?? 0 });
  photoOn(m, k, rx, ry, { normal: o.normal ?? 0.8 });
  return m;
}
// a beat of quiet so things breathe
const beat = (s = 1) => wait(s);

// ---------------------------------------------------------------- titles
const POVS = {
  case: ['CASE BAKER', '@caseoh', 'chief mechanical engineer · mustard suit'],
  darren: ['DARREN WATKINS', '@ishowspeed', 'comms & observation · red suit · he records everything'],
  forest: ['FORREST WALDRON', '@kreekcraft', 'navigation & pilot · blue suit'],
  matteo: ['MATEO O. ALGO', '', 'linguistics & signals · off-white suit'],
  joe: ['JOSEPH BARTOLOZZI', '', 'behavioral health officer · olive suit'],
};
// whose hands the camera is in. Said clearly every time it changes.
async function pov(key) {
  const p = POVS[key]; G.odyPov = key;
  HUD.fade(1);
  HUD.card('YOU ARE', p[0] + (p[1] ? '  ' + p[1] : ''), p[2]);
  A.play('ui', 0.4); await wait(3.4); HUD.card(); await wait(0.6);
  recShip(p[0], 'CAMERA // ');
}
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const CH_TIME = [6 * 60 + 40, 3 * 60 + 40, 7 * 60 + 30, 21 * 60 + 50, 9 * 60, 23 * 60, 8 * 60 + 10, 14 * 60, 7 * 60 + 30, 7 * 60 + 41];
async function chapter(n, title, sub) {
  HUD.fade(1); dreadChapter(n);
  // the camcorder's date stamp: the real calendar day (Day 1 is launch day, August 26 2011) and the hour the chapter opens
  const dm = /Day (\d+)/.exec(sub || ''), d = new Date(Date.UTC(2011, 7, 25 + (n === 0 ? 0 : dm ? +dm[1] : 1)));
  G.clockDate = `${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')} ${d.getUTCFullYear()}`;
  G.clockBase = (CH_TIME[n] ?? 12 * 60) * 60 - G.gameTime;
  await card(n === 0 ? 'PROLOGUE' : `CHAPTER ${n} OF 9`, title, sub, 3.6);
}

// ---------------------------------------------------------------- shared props
const stdM = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
function box(parent, w, h, d, mat, x, y, z, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function cyl(parent, r0, r1, h, mat, x, y, z, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
// Case's lamp: his mom's, brass and a pleated shade. It goes everywhere he goes.
function makeLamp() {
  const g = new THREE.Group();
  const brass = stdM(0xb08a3a, { roughness: 0.35, metalness: 0.7 });
  cyl(g, 0.09, 0.11, 0.03, brass, 0, 0.015, 0); cyl(g, 0.012, 0.012, 0.36, brass, 0, 0.2, 0, 8);
  const shadeM = stdM(0xf0e2c0, { emissive: 0xffc070, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.17, 18, 1, true), shadeM); sh.position.y = 0.42; g.add(sh);
  const l = new THREE.PointLight(0xffc27a, 3.2, 5.5, 1.6); l.position.y = 0.38; g.add(l);
  g.userData = { light: l, shade: shadeM, on: (v) => { l.visible = v; shadeM.emissiveIntensity = v ? 0.5 : 0; } };
  return g;
}
// a paper calendar, his handwriting, days crossed off
function calTex(day = 1, title = 'AUGUST 2011') {
  return canvasTex(256, 200, (x, w, h) => {
    x.fillStyle = '#f4efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#b03020'; x.fillRect(0, 0, w, 34);
    x.fillStyle = '#fff'; x.font = 'bold 18px sans-serif'; x.fillText(title, 10, 24);
    x.strokeStyle = '#9a9488'; x.lineWidth = 1;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      const n = r * 7 + c + 1, px = 6 + c * 35, py = 40 + r * 31; x.strokeRect(px, py, 35, 31);
      if (n <= 31) { x.fillStyle = '#333'; x.font = '10px sans-serif'; x.fillText(String(n), px + 3, py + 11); }
      if (n < day) { x.strokeStyle = '#2a2a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 4, py + 4); x.lineTo(px + 31, py + 27); x.moveTo(px + 31, py + 4); x.lineTo(px + 4, py + 27); x.stroke(); x.strokeStyle = '#9a9488'; x.lineWidth = 1; }
    }
  });
}
// the crew symbols (door plates, the mugs)
function symbolDraw(x, s, cx, cy, r, col) {
  x.strokeStyle = col; x.fillStyle = col; x.lineWidth = Math.max(2, r * 0.14);
  if (s === 'sunflower') { for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.32, r * 0.14, a, 0, PI * 2); x.fill(); } x.fillStyle = '#4a2a10'; x.beginPath(); x.arc(cx, cy, r * 0.36, 0, PI * 2); x.fill(); }
  else if (s === 'bolt') { x.beginPath(); x.moveTo(cx + r * 0.2, cy - r); x.lineTo(cx - r * 0.45, cy + r * 0.1); x.lineTo(cx, cy + r * 0.1); x.lineTo(cx - r * 0.2, cy + r); x.lineTo(cx + r * 0.45, cy - r * 0.1); x.lineTo(cx, cy - r * 0.1); x.closePath(); x.fill(); }
  else if (s === 'plane') { x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx + r, cy - r * 0.6); x.lineTo(cx - r * 0.1, cy + r * 0.15); x.closePath(); x.fill(); x.beginPath(); x.moveTo(cx - r * 0.1, cy + r * 0.15); x.lineTo(cx + r, cy - r * 0.6); x.lineTo(cx + r * 0.1, cy + r * 0.7); x.closePath(); x.globalAlpha = 0.6; x.fill(); x.globalAlpha = 1; }
  else if (s === 'key') { x.beginPath(); x.arc(cx - r * 0.5, cy, r * 0.35, 0, PI * 2); x.stroke(); x.beginPath(); x.moveTo(cx - r * 0.15, cy); x.lineTo(cx + r, cy); x.moveTo(cx + r * 0.7, cy); x.lineTo(cx + r * 0.7, cy + r * 0.35); x.moveTo(cx + r * 0.45, cy); x.lineTo(cx + r * 0.45, cy + r * 0.25); x.stroke(); }
  else if (s === 'circle') { x.beginPath(); x.arc(cx, cy, r * 0.75, 0.5, PI * 2 - 0.15); x.stroke(); }
}
function doorPlate(text, sym, col = '#e8d8a8') {
  const t = canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#1c2026'; x.fillRect(0, 0, w, h); x.strokeStyle = '#59606a'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); if (sym) symbolDraw(x, sym, 46, 48, 30, col); x.fillStyle = '#eef'; x.font = 'bold 26px monospace'; x.fillText(text, sym ? 88 : 16, 58); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }));
  return m;
}
// the group photo. It's taken once (chapter 2) and keeps coming back, a little different each time.
function photoTex(variant = 0) {
  return canvasTex(320, 220, (x, w, h) => {
    x.fillStyle = '#f2eee4'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e2836'; x.fillRect(12, 12, w - 24, h - 48);
    const keys = variant === 3 ? ['case'] : ['case', 'darren', 'forest', 'matteo', 'joe'];
    const n = keys.length + (variant === 1 || variant === 4 ? 1 : 0), cw = (w - 40) / Math.max(5, n);
    keys.forEach((k, i) => { const pc = portrait(k); x.drawImage(pc, 20 + i * cw, 30, cw - 4, (cw - 4) * 1.1); });
    if (variant === 1 || variant === 4) { x.fillStyle = 'rgba(20,20,24,0.92)'; x.fillRect(20 + keys.length * cw, 36, cw - 6, (cw - 6) * 1.05); x.fillStyle = '#c8b070'; x.beginPath(); x.arc(20 + keys.length * cw + cw * 0.45, 70, 6, 0, PI * 2); x.fill(); }
    x.fillStyle = '#333'; x.font = '15px cursive, sans-serif'; x.fillText(variant === 2 ? 'Day 1 — Odyssey 9 — still 5' : 'Day 112 — the Odyssey 9 bois', 20, h - 16);
  });
}
function photoFrame(variant = 0, w = 0.42) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.69), new THREE.MeshStandardMaterial({ map: photoTex(variant), roughness: 0.6 }));
  return m;
}
// a camcorder tape on a shelf: Darren's. Picking one up plays it.
function tapeMesh() { const g = new THREE.Group(); box(g, 0.1, 0.02, 0.065, stdM(0x18181c), 0, 0.01, 0); const lab = box(g, 0.07, 0.003, 0.04, stdM(0xe8e0c8), 0, 0.021, 0); lab.castShadow = false; return g; }

// ---------------------------------------------------------------- a grid with plain walls (the house)
// '#' is a wall you see, ' ' is an edge you can't cross but don't see, 'w' is a window
function blockLevel(rows, S, H, wallMat, winMat) {
  const L = new Level({ rows, style: 'void', S, H }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set);
  const cells = [], wins = [];
  const open = (x, z) => { const r = rows[z]; const c = r && r[x]; return c && c !== '#' && c !== ' ' && c !== 'w'; };
  for (let z = 0; z < rows.length; z++) for (let x = 0; x < rows[z].length; x++) {
    const c = rows[z][x]; if (c !== '#' && c !== 'w') continue;
    if (!(open(x + 1, z) || open(x - 1, z) || open(x, z + 1) || open(x, z - 1))) continue;
    (c === 'w' ? wins : cells).push([x, z]);
  }
  const geo = new THREE.BoxGeometry(S, H, S); const im = new THREE.InstancedMesh(geo, wallMat, cells.length); const o = new THREE.Object3D();
  cells.forEach(([x, z], i) => { o.position.set((x + 0.5) * S, H / 2, (z + 0.5) * S); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.receiveShadow = true; set.add(im);
  // windows: wall under and over, a bright pane between
  wins.forEach(([x, z]) => {
    box(set, S, 0.9, S, wallMat, (x + 0.5) * S, 0.45, (z + 0.5) * S); box(set, S, H - 2.1, S, wallMat, (x + 0.5) * S, 2.1 + (H - 2.1) / 2, (z + 0.5) * S);
    const p = new THREE.Mesh(new THREE.BoxGeometry(S * 0.98, 1.2, S * 0.98), winMat); p.position.set((x + 0.5) * S, 1.5, (z + 0.5) * S); set.add(p);
  });
  return { L, set };
}

export { photoMat, gauge, person, gone, go, face, nav, seen, exitOffscreen, look, freeLook, hold, seat, stand, line, hear, decide, act, beat, pov, chapter, makeLamp, calTex, doorPlate, photoFrame, photoTex, tapeMesh, box, cyl, stdM, blockLevel, F, keep, SPK, headOf, symbolDraw, SYMBOL };
