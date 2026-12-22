// Shared pieces of staging: the painted overlay, the targeting model, words in the air, and what each person knows.
import { THREE, V, clamp, lerp, damp, smooth, rnd, TAU, Save, store, R, camera, I, S, A, Rec, loop, tone, noise, $, G, say, until, wait, talking, hushTalk, key, prompt, meter } from './game.js';
import { planet, addMat, NOISE } from './tex.js'; import { Beam } from './fx.js';
/* ---------- who knows what ---------- */
// two separate books: what the player has been shown, and what each person has had the chance to learn
export const FACTS = { // beat order -> [who, fact]
  '1': [['player', 'pair_alive']], '3': [['ilan', 'bomb_is_theirs']], '8': [['player', 'other_world_lost'], ['bram', 'other_world_lost']], '9': [['soren', 'strangers'], ['player', 'three_guns']], '11': [['kellan', 'three_guns'], ['anya', 'three_guns']], '12': [['aru', 'three_guns']], '13': [['aru', 'gun_in_sea'], ['player', 'gun_in_sea']],
  '15': [['elias', 'visitors_mean_well'], ['player', 'visitors_mean_well']], '16': [['ellis', 'gun_inside'], ['player', 'gun_inside']], '17': [['rurik', 'vesper_dead'], ['rurik', 'heart_gone'], ['player', 'heart_gone']], '18': [['arden', 'silas_account'], ['player', 'silas_account']], '19': [['rurik', 'guide_false'], ['arden', 'silas_took_heart'], ['rurik', 'silas_took_heart'], ['player', 'silas_took_heart']],
  '27': [['arden', 'family_gone'], ['player', 'family_gone']], '36': [['iris', 'captives'], ['player', 'captives']], '40': [['player', 'face'], ['rurik', 'face']]
};
export const facts = () => Save.facts ||= { player: {}, people: {} };
export function learn(id) { for (const [who, f] of FACTS[id] || []) { const F = facts(); (who === 'player' ? F.player : F.people[who] ||= {})[f] = 1; } store(); }
export const knows = (who, f) => !!(who === 'player' ? facts().player : facts().people[who] || {})[f];
export function factsUpTo(ids) { Save.facts = { player: {}, people: {} }; ids.forEach(learn); }
// the enemy has a name only once the two men who found out have found out
export const accused = () => knows('arden', 'silas_took_heart') && knows('rurik', 'silas_took_heart');

/* ---------- the overlay ---------- */
let cv, g; export const paintInit = () => { cv = $('#ink'); g = cv.getContext('2d'); };
const sz = () => { const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; if (cv.width !== (w * d | 0) || cv.height !== (h * d | 0)) { cv.width = w * d | 0; cv.height = h * d | 0; } g.setTransform(d, 0, 0, d, 0, 0); return [w, h]; };
export function ink(f) { G.inkF = f || null; if (!f && g) { sz(); g.clearRect(0, 0, 9999, 9999); } }
G.paint = () => { if (!g) return; const [w, h] = sz(); g.clearRect(0, 0, w, h); if (G.inkF && !document.body.classList.contains('menu')) { g.lineWidth = 1.5; g.font = '600 12px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.globalAlpha = 1; g.setLineDash([]); G.inkF(g, w, h); } };
const pv = V(); export const proj = p => { pv.copy(p).project(camera); return { x: (pv.x * .5 + .5) * innerWidth, y: (-pv.y * .5 + .5) * innerHeight, ok: pv.z < 1 }; };
export const C = { bone: '#f3e7cf', brass: '#e0a83e', sea: '#74d6c4', red: '#f0633f', dim: 'rgba(243,231,207,.35)' };
export const ringAt = (g, x, y, r, col = C.bone, w = 1.5, a0 = 0, a1 = TAU) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(0, r), a0, a1); g.stroke(); };
export const dot = (g, x, y, r, col = C.bone) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const line = (g, x, y, a, b, col = C.bone, w = 1.5) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); };
export const text = (g, t, x, y, col = C.bone, s = 12, f) => { g.font = (f || '600') + ' ' + s + 'px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; g.fillStyle = 'rgba(5,10,14,.7)'; g.fillText(t, x + 1, y + 1); g.fillStyle = col; g.fillText(t, x, y); };

/* ---------- words that hang in the air ---------- */
export function word(t, o = {}) { const c = document.createElement('canvas'), q = c.getContext('2d'); const f = `${o.it === 0 ? '' : 'italic '}500 64px "Iowan Old Style",Palatino,Georgia,serif`; q.font = f; c.width = Math.ceil(q.measureText(t).width) + 40; c.height = 92; q.font = f; q.fillStyle = o.col || '#f3e7cf'; q.shadowColor = o.glow || 'rgba(120,214,196,.8)'; q.shadowBlur = 14; q.fillText(t, 20, 64); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); const k = o.h || .22; s.scale.set(k * c.width / c.height, k, 1); s.userData.t = t; s.renderOrder = 9; return s; }

/* ---------- the targeting model ---------- */
// three guns, the worlds, and the empty point between them. Shown over a table, a console, or a lawn.
export class Holo {
  constructor(st, at, o = {}) { this.st = st; const g = this.g = new THREE.Group(); g.position.copy(at); g.scale.setScalar(o.s || 1); st.add(g); const W = o.worlds || [['ORIS', -1.5, .1, .1, 1.2], ['CANTO', 1.45, .35, -.1, 6.1], ['PELAGOS', .1, -.95, .25, 5.2]]; this.w = W.map(([n, x, y, z, seed]) => { const m = planet(.42, { seed, sun: o.sun || [.4, .6, .7], night: .6, noAtmo: 1 }); m.position.set(x, y, z); m.name = n; g.add(m); return m; }); const halo = new THREE.Mesh(new THREE.TorusGeometry(2.25, .008, 6, 90).rotateX(Math.PI / 2), addMat('#74d6c4', 1, .5)); g.add(halo); this.guns = o.guns || [[.12, -.55, .3], [-1.15, .32, .15], [1.1, .15, .05]]; this.p = this.guns.map(() => V(0, 0, 0)); this.on = this.guns.map(() => 1); this.b = this.guns.map((_, i) => new Beam({ scene: g }, ['#74d6c4', '#e0a83e', '#9fb8ff'][i], .012)); this.pt = new THREE.Mesh(new THREE.TorusGeometry(.13, .008, 6, 40), addMat('#f3e7cf', 1.4, .9)); g.add(this.pt); this.k = 1; this.t = 0; st.ticks.push(dt => this.tick(dt)); this.gunPos = this.guns.map(q => V(...q)); }
  tick(dt) { this.t += dt; for (const m of this.w) { m.userData.u.t.value += dt; m.rotation.y += dt * .06; } this.b.forEach((b, i) => { if (this.on[i] > .02) b.set(this.gunPos[i], this.p[i], this.on[i] * this.k * (this.heat || .7)); else b.off(); }); this.pt.quaternion.copy(camera.quaternion); }
  screen(v) { return proj(this.g.localToWorld(pv.clone().copy(v))); }
  world(v) { return this.g.localToWorld(v.clone()); }
}

/* ---------- small conveniences ---------- */
export const holdUse = function* (label, s, o = {}) { let t = 0; while (t < s) { const dt = yield; t = I.held.use || I.held.fire && o.fire ? t + dt : Math.max(0, t - dt * (o.back ?? 1)); meter(label, t / s, o.col); o.tick && o.tick(t / s, dt); if (o.stop && o.stop()) { meter(null); return false; } } meter(null); return true; };
export function* press(txt, max = 1e9) { prompt(`<b>${key('use')}</b> ${txt}`); let t = 0; while (!I.hit.use && t < max) t += yield; prompt(null); yield; }
// a sentence on the screen for what happens out of the player's sight
export function* card2(t, s = 3.6) { const e = $('#inter'); e.innerHTML = t; e.classList.add('on'); let k = 0; while (k < s) { k += yield; if (k > .6 && (I.hit.use || I.hit.fire || I.hit.jump)) break; } e.classList.remove('on'); yield* wait(.5); }
export const bump = (o, k, to, r, dt) => o[k] = damp(o[k] || 0, to, r, dt);
// mouse or stick movement as one steady push, for anything held rather than aimed
export const nudge = (s = 1) => ({ x: (I.lx * 9 + I.mx * .055) * s, y: (-I.ly * 9 + I.my * .055) * s });
export const wander = (t, a = 1, s = 0) => (Math.sin(t * 1.13 * a + s) + Math.sin(t * 2.07 * a + s * 2.3) * .6 + Math.sin(t * .47 * a + s * 5.1) * .8) / 2.4;
export function rumble(k, f = 48) { loop('rumble', { noise: 1, type: 'lowpass', f: f * 4, q: .7, vol: k * .5 }); loop('rumble2', { f, vol: k * .16, type: 'triangle', parts: [1, 1.5, 2.02] }); if (Rec.buf.contact) loop('rumble3', { smp: 'contact', vol: k * .55, rate: clamp(f / 46, .7, 1.2) }); }
/* ---------- staging ---------- */
export const PI = Math.PI;
// {id: [x, z, yaw, pose, options]}
export function seat(st, L) { const o = {}; for (const [k, [x, z, y, p, q = {}]] of Object.entries(L)) { const a = o[k] = st.put(q.id || k, x, z, y ?? 0, { as: k, ...q }); if (p) a.pose(p); if (q.look) a.look = q.look; } return o; }
export function setSize(a, k) { a.H0 ??= a.o.H; a.o.H = a.H0 * k; a.g.scale.setScalar(a.o.H); a.r = .34 * a.o.H; a.szK = k; }
// a fixed view that still breathes, and gives a little when you push it
export function holoCam(p, at, fov = 46, give = .5) { let x = 0, y = 0; const P = V(), L = V(); G.fly = (dt, n, jx, jy, snap) => { x = damp(x, clamp(-I.lx * 40, -1, 1) * give, 2, dt); y = damp(y, clamp(-I.ly * 40, -1, 1) * give, 2, dt); P.copy(typeof p === 'function' ? p() : p); L.copy(typeof at === 'function' ? at() : at); camera.position.set(P.x + n(.9, 1) * .02, P.y + n(1.1, 4) * .018 + y * .1, P.z); camera.lookAt(L); camera.translateX(x * .18); camera.rotateX(n(.8, 2) * .004 + jx); camera.rotateY(n(.7, 5) * .005 + jy); camera.rotateZ(n(.5, 3) * .003); if (Math.abs(camera.fov - fov) > .05) { camera.fov = snap ? fov : damp(camera.fov, fov, 5, dt); camera.updateProjectionMatrix(); } }; G.fly(0, () => 0, 0, 0, 1); }
const cr = V(), cu = V(), iq = new THREE.Quaternion();
// push one aim point of a model across the view
export function pushAim(H, i, dt, k = 1.6) { const n = nudge(1); H.g.getWorldQuaternion(iq).invert(); cr.set(1, 0, 0).applyQuaternion(camera.quaternion).applyQuaternion(iq); cu.set(0, 1, 0).applyQuaternion(camera.quaternion).applyQuaternion(iq); const p = H.p[i]; p.addScaledVector(cr, n.x * k * .3).addScaledVector(cu, n.y * k * .3); if (p.length() > 1.9) p.setLength(1.9); }
export const botPush = (b, H, i, to = null) => { const a = H.screen(H.p[i]), c = H.screen(to || H.pt.position), x = c.x - a.x, y = c.y - a.y; b.mx = clamp(x / 40, -1, 1); b.my = clamp(-y / 40, -1, 1); };
export const COLS = ['#74d6c4', '#e0a83e', '#9fb8ff'];
// a world's name, kept beside it and clear of the subtitles
export const nameOf = (g, H, m, dy = 74, c = C.bone, sz = 13) => { const q = H.screen(m.position), low = m.name === 'PELAGOS'; text(g, m.name, q.x + (low ? dy * 1.05 : 0), q.y + (low ? 5 : dy), c, sz); };
export const flag = (g, t, x, y, c = C.red) => { g.font = '700 15px system-ui'; const w = t.length * 10.4 + 18, k = g.globalAlpha; g.fillStyle = 'rgba(5,10,14,.78)'; g.fillRect(x - w / 2, y - 17, w, 25); g.globalAlpha = k; text(g, t, x, y, c, 15); };
export function holoInk(H, o = {}) { return (g, w, h) => { for (const m of H.w) { if (!m.visible) continue; nameOf(g, H, m, o.dy || 62); } const c = H.screen(H.pt.position); H.p.forEach((p, i) => { if (H.on[i] < .02) return; const q = H.screen(p), cur = o.cur && o.cur() === i; ringAt(g, q.x, q.y, cur ? 13 : 8, COLS[i], cur ? 2.5 : 1.5); if (cur) { line(g, q.x, q.y, c.x, c.y, COLS[i] + '66', 1); } }); o.more && o.more(g, w, h, c); }; }

/* ---------- the three lines on Soren's display. One goes out for each gun that is stopped ---------- */
export function lines3(g, w, off, k = 1) { const x = w - 118, y = 74, P = [[-46, 30], [0, -44], [46, 30]], N = ['PELAGOS', 'CANTO', 'ORIS']; g.fillStyle = 'rgba(6,16,20,.5)'; g.fillRect(x - 84, y - 62, 168, 128); ringAt(g, x, y, 11, C.bone, 1.5); dot(g, x, y, 3, C.red); P.forEach(([a, b], i) => { const o = off[i] ?? 0, al = o === 2 ? k : o ? 0 : 1; ringAt(g, x + a * 1.2, y + b, 5, al ? COLS[[0, 1, 2][i]] : C.dim, 1.5); if (al > .02) { g.globalAlpha = al; g.setLineDash(o === 2 ? [4, 5] : []); line(g, x + a * 1.2, y + b, x, y, C.red, 2); g.setLineDash([]); g.globalAlpha = 1; } text(g, N[i], x + a * 1.2, y + b + (b < 0 ? -9 : 18), al ? C.bone : C.dim, 10); }); }

// a passage with nothing to do in it. It can be left from its first frame, and leaving it changes nothing
export function* cine(gen, after) { let k = 0, r, dt = 0; const e = $('#skip'); G.cine = 1; while (!(r = gen.next(dt)).done) { dt = yield; k = I.held.use ? k + dt : 0; e.style.opacity = 1; e.innerHTML = `Hold <b>${key('use')}</b> to skip`; e.style.setProperty('--k', clamp(k / .7)); if (k > .7) { hushTalk(1); G.bg.length = 0; R.fade = 1; document.querySelector('#inter').classList.remove('on'); break; } } e.style.opacity = 0; G.cine = 0; hushTalk(); after && after(!r.done); return !r.done; }
