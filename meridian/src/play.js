// How a body answers the six verbs, and how everyone else on the field decides what to do about it.
import { THREE, V, clamp, lerp, damp, smooth, wrap, rnd, pick, TAU, Save, R, camera, I, S, loop, G, fail, aimAt, aimDir, aimPoint, say, talking } from './game.js';
import { POSE, P0 } from './rig.js';
import { Rope } from './fx.js';
const t1 = V(), t2 = V(), t3 = V();
export const flat = (a, b) => Math.hypot((a.pos || a).x - (b.pos || b).x, (a.pos || a).z - (b.pos || b).z);
export const near = (a, list, max = 1e9) => { let b = null, d = max; for (const x of list) { const q = flat(a, x); if (q < d) { d = q; b = x; } } return b; };
export const live = () => G.foes.filter(f => !f.dead && f.g.visible);
export const camF = () => V(Math.sin(G.cam.yaw), 0, Math.cos(G.cam.yaw));
export const camR = () => V(-Math.cos(G.cam.yaw), 0, Math.sin(G.cam.yaw));

/* ---------- being hit ---------- */
export function punch(k, dir) { const c = G.cam; c.pu = Math.min(1.2, Math.max(c.pu || 0, k)); if (dir) (c.sv ||= V()).addScaledVector(dir, .16 * k); c.rl = (c.rl || 0) + (rnd() < .5 ? -1 : 1) * .02 * k; }
const flash = (t, k = 1) => { const m = t.mat; if (!m?.emissive) return; m.emissive.setRGB(.34 * k, .3 * k, .24 * k); if (t._fl) { t._fl = .09; return; } t._fl = .09; G.stage.ticks.push(dt => { t._fl -= dt; if (t._fl <= 0) { t._fl = 0; m.emissive.setRGB(0, 0, 0); return false; } }); };
export function hurt(t, dmg, o = {}) {
  if (!t || t.dead || t.gone) return 0; const st = G.stage;
  if (t.isHero && t.evT > 0 && !o.sure) { if (!t.evC) { t.evC = 1; G.slow = .22; G.perfect = 1.5; G.slowT = .34; S.ok(); punch(.5); t.ctr = o.from && o.from.g ? o.from : near(t, live(), 7); st.fx.ring(t.mid, { r: 2.6, flat: false, look: camera.position, life: .35, col: '#bfe8ff' }); } return 0; }
  if (t.inv > 0 && !o.sure) return 0; if (t.onHurt) { const r = t.onHurt(dmg, o); if (r === false) return 0; if (typeof r === 'number') dmg = r; }
  const from = o.from ? (o.from.pos || o.from) : null, d = from ? V().subVectors(t.pos, from).setY(0).normalize() : V(), p = o.at || t.chest, Q = t.ai;
  if (t.isHero) { dmg *= Save.set.easy ? .45 : 1; G.taken++; t.quiet = 0; R.shake = Math.max(R.shake, .3 + dmg * .016); punch(.35 + dmg * .012, d); t.inv = .6; }
  else { t.inv = o.multi ? 0 : .06; const crowd = Q && !t.heavy && !t.fly && !o.multi && !o.shot;
    // a guard, a second wind: nobody stands still and takes six
    if (crowd && Q.st === 'ring' && !(t.weak > 0) && dmg < 22 && !o.kb && rnd() < (Q.o?.block ?? .22)) { t.play('block'); t.jolt(d.x, d.z, .4); S.clang(t.pos, .3); st.fx.burst(p, { n: 9, col: '#fff0c8', speed: 7, life: .2 }); t.kb = d.clone().multiplyScalar(4); Q.t = Math.min(Q.t, .25); return 0; }
    if (crowd) { Q.jug = (Q.jugT > G.t ? Q.jug || 0 : 0) + 1; Q.jugT = G.t + 1.1; if (Q.jug > (Q.o?.jug ?? 4) && dmg < 22) { Q.jug = 0; hopBack(t, d); return 0; } }
    if (t.weak > 0) dmg *= 1.6; }
  t.hp -= dmg; const big = dmg > 20 || o.big, last = t.hp <= 0 && !t.isHero && !t.heavy && live().filter(x => x !== t).length === 0;
  S.hit(p, clamp(.4 + dmg * .022, .4, 1)); st.fx.hit(p, o.col || '#ffe2b0', clamp(.7 + dmg * .024, .7, 2), from ? d : null); flash(t, big ? 1.4 : 1); if (from) t.jolt && t.jolt(d.x, d.z, clamp(.5 + dmg * .035, .5, 1.8) * (t.heavy ? .35 : 1));
  if (from && o.kb !== 0 && !t.heavy) (t.kb ||= V()).copy(d).multiplyScalar(o.kb ?? 3.5);
  // committed people do not flinch from a tap; heavy blows go through anything
  const arm = Q && (Q.st === 'go' || Q.st === 'wind' && Q.t < .22) && !big && !t.isHero;
  if (!o.quiet && !t.heavy && !t.fly && !arm) { if (o.up && t.hp > 0 && !t.isHero) launch(t, d, o.up); else { t.play(big ? 'reel' : rnd() < .5 ? 'hit' : 'hitB'); if (t.act && t.isHero) { t.act = null; t.buf = 0; } } }
  if (Q && !t.heavy && !arm && !t.air) { Q.st = 'stun'; Q.t = o.stun ?? (big ? .95 : .3); t.tele = 0; }
  if (!o.multi) { G.stop = Math.max(G.stop, last ? .13 : big ? .085 : .045); if (!t.isHero && o.from?.isHero) punch(big ? .75 : .22, d); } if (last && !o.quiet && G.hero && flat(G.hero, t) < 9) { G.slow = .28; G.finT = .55; punch(1.1, d); }
  if (t.hp <= 0) down(t, { ...o, d }); return dmg;
}
// back out of reach, and come straight in again
function hopBack(t, d) { t.play('hop', { speed: 1.15 }); t.inv = .3; t.kb = d.clone().multiplyScalar(11).add(V(-d.z, 0, d.x).multiplyScalar(rnd(-5, 5))); S.whoosh(t.pos, .3); G.stage.fx.dust(t.pos, .5); const Q = t.ai; Q.st = 'ring'; Q.t = rnd(.12, .5); t.tele = 0; }
export function launch(t, d, up = 6) { t.air = true; t.vy = up; t.pos.y += .06; t.kb = d.clone().multiplyScalar(4.5); t.play('flung', { hold: true }); const Q = t.ai; if (Q) { Q.st = 'stun'; Q.t = 9; } t.onLand = a => { if (a.dead) return; a.play('getup'); a.land(9); S.thud(a.pos, .6); G.stage.fx.dust(a.pos, 1.4); if (a.ai) { a.ai.st = 'stun'; a.ai.t = .95; } }; }
export function down(t, o = {}) {
  if (t.isHero) { t.hp = 0; if (t.onDown && t.onDown() === false) return; t.play('knock', { hold: true }); t.kb = (o.d || V()).clone().multiplyScalar(6); fail('Again'); return; }
  t.hp = 0; if (t.onDown && t.onDown(o) === false) return; t.dead = 1; t.vel.set(0, 0, 0); t.tele = 0; t.think = null; const st = G.stage; if (t.fly && !t.heavy) { t.fly = 0; t.air = true; t.still = 0; t.vy = 2; t.kb = (t.kv || V()).clone().setY(0).clampLength(0, 9); }
  if (!t.heavy) { t.play('flung', { hold: true }); t.air = true; t.pos.y += .05; t.vy = Math.max(t.vy || 0, 3.6 + Math.min(4, (o.kb || 3) * .3)); (t.kb ||= V()).copy(o.d || t.kb || V()).multiplyScalar(6 + (o.kb || 3) * .6); t.onLand = a => { a.play([[.05, POSE.ko], [.12, POSE.ko]], { hold: true }); a.land(12); S.thud(a.pos, .8); st.fx.dust(a.pos, 1.8); R.shake = Math.max(R.shake, .14); }; }
  let k = 0; if (!t.keep) st.ticks.push(dt => { k += dt; if (k > 2.4) { st.fx.burst(t.pos.clone().setY(t.pos.y + .4), { kind: 'smoke', n: 7, col: t.ash || '#6a6560', size: .3, speed: 1 }); st.drop(t); return false; } });
}

/* ---------- striking ---------- */
export function strike(a, o = {}) { // everything in an arc in front
  const L = o.on || (a.isHero ? live() : [G.hero]), f = a.fwd(); let n = 0; for (const t of L) { if (!t || t.dead) continue; const d = flat(a, t), r = (o.reach || 1.9) * (a.o.H > 1.6 ? 1.6 : 1) + (t.r || .35); if (d > r || Math.abs(t.pos.y - a.pos.y) > (o.tall || 2.2)) continue; t1.subVectors(t.pos, a.pos).setY(0).normalize(); if (d > .7 && t1.dot(f) < (o.arc ?? .35)) continue; if (hurt(t, o.dmg || 10, { from: a, ...o })) n++; } return n;
}
const LIMB = { kick: ['ftR', V(0, 0, .12), V(0, 0, -.35)], spinkick: ['ftR', V(0, 0, .12), V(0, 0, -.35)], jab: ['hL'], hook: ['hL'], slashL: ['hL'], throwL: ['hL'] };
// where a hand's weapon ends, so the ribbon follows metal and not fingers
const REACH = { jossflint: .8, rurik: .55, zolaekene: 1.1, vesper: .8, reefguard: 1, arutal: 1, koro: .7, warden: .8, exile: .7 }, ONE = new Set(['rurik', 'zolaekene', 'reefguard', 'arutal', 'koro', 'warden', 'exile']);
export function streak(a, clip, dur, col, k) { if (a.reachV === undefined) { a.reachV = REACH[a.id] ? V(0, -.09, REACH[a.id]) : null; a.oneHand = ONE.has(a.id); } const [b, tip, base] = LIMB[clip] || ['hR'], w = a.reachV; let T = tip || w || V(0, -.16, .03), B = base || (w ? V(0, -.09, .1) : V(0, .22, 0)); const fx = G.stage.fx; if (a.oneHand && b === 'hL' && !tip) return fx.trail(a, { bone: 'hR', tip: T, base: B, dur, col, k }); fx.trail(a, { bone: b, tip: T, base: B, dur, col, k: k ?? (w ? .9 : .45) }); if (clip === 'spin' && !a.oneHand) fx.trail(a, { bone: 'hL', tip: T, base: B, dur, col, k }); }
export function swing(h, m) { // one entry of a combo
  if (h.act) { if (h.act.t > (h.act.open ?? 0) * .4) h.buf = .3; return; } const list = live(), b = G.perfect > 0 && h.ctr && !h.ctr.dead && flat(h, h.ctr) < 8;
  if (b) { const t = h.ctr; h.ctr = null; G.perfect = Math.max(G.perfect, .5); return counter(h, t, m); }
  const k = h.combo = (h.comboT > 0 ? (h.combo + 1) % m.length : 0), a = m[k]; const w = wish(); const dir = w.lengthSq() > .1 ? w : camF();
  let best = null, bs = 9; for (const f of list) { const d = flat(h, f); if (d > (a.lunge || 5.6) || f.fly && f.pos.y > h.pos.y + 2.6) continue; t1.subVectors(f.pos, h.pos).setY(0).normalize(); const s = d * .35 + (1 - t1.dot(dir)) * 3; if (s < bs) { bs = s; best = f; } } if (best) h.face(best.pos); else h.yaw = Math.atan2(dir.x, dir.z);
  const sp = a.speed || 1.15, dur = h.play(a.clip, { speed: sp }), gap = best ? Math.max(0, flat(h, best) - 1.2) : 0; h.tgt = best; S.whoosh(h.pos, .3 + (a.dmg || 10) * .008); if (a.dmg > 20) S.heavy(h.pos, .4); const at = (a.at || .2) / sp; streak(h, a.clip, at + .14, a.col); h.act = { t: 0, dur: dur * .8, open: Math.max(at + .05, dur * .38), hit: at, done: 0, m: a, move: 0, slide: best ? clamp(gap, .15, 4.6) : .8 }; if (gap > 1.6) h.boost = .5; h.comboT = dur + .5;
}
// after a clean dodge: through them and out the other side
export function counter(h, t, m) { const a = h.pos.clone(), d = V().subVectors(t.pos, h.pos).setY(0).normalize(), e = t.pos.clone().addScaledVector(d, 1.5), blade = h.reachV || m === COMBO.hooks; h.yaw = Math.atan2(d.x, d.z); h.play(blade ? 'spin' : 'spinkick', { speed: 1.15 }); streak(h, 'spin', .4, '#dff4ff', 1); S.whoosh(h.pos, .7); h.inv = .6; if (t.ai) { t.ai.st = 'stun'; t.ai.t = .8; t.tele = 0; } h.act = { t: 0, dur: .55, move: 1, step(h, A) { const u = clamp((A.t - .06) / .2), y = h.pos.y; h.pos.x = lerp(a.x, e.x, u); h.pos.z = lerp(a.z, e.z, u); G.stage.push(h.pos, .3); h.pos.y = y; h.vel.set(0, 0, 0); if (!A.d && A.t > .17) { A.d = 1; hurt(t, 34, { from: V(a.x, a.y, a.z), kb: 8, big: 1, col: '#dff4ff', up: 6.5 }); } } }; }
export function shoot(st, o) { // o: p, v, by, dmg, kind, col, r, life, hit(target)
  const c = KIND[o.kind || 'bolt'], m = c.make(o); st.scene.add(m); const q = Object.assign({ r: .45, life: 3, dmg: 10, kind: 'bolt', t: 0 }, o, { m, p: o.p.clone(), v: o.v.clone() }); m.position.copy(q.p); st.proj.push(q); return q;
}
const mk = (g, c, i = 2.2) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); const gB = new THREE.OctahedronGeometry(.12, 0).scale(1, 1, 3.2), gC = new THREE.BoxGeometry(.17, .012, .25), gR = new THREE.TorusGeometry(.2, .035, 8, 24), gS = new THREE.IcosahedronGeometry(.22, 1);
const KIND = { bolt: { make: o => mk(gB, o.col || '#6affa8'), spin: 0 }, card: { make: o => mk(gC, o.col || '#ff5ad8'), spin: 16 }, ring: { make: o => mk(gR, o.col || '#8fd0ff'), spin: 9 }, orb: { make: o => mk(gS, o.col || '#ff5a4a'), spin: 2 }, slug: { make: o => mk(gB, o.col || '#ffd27a', 3), spin: 0 } };
export function projTick(dt) {
  const st = G.stage; if (!st?.proj) return; for (const q of [...st.proj]) { q.t += dt; q.life -= dt; if (q.home && !q.home.dead) { t1.subVectors(q.home.mid, q.p).normalize().multiplyScalar(q.v.length()); q.v.lerp(t1, 1 - Math.exp(-(q.turn || 2) * dt)); } if (q.g) q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); q.m.position.copy(q.p); t1.copy(q.p).add(q.v); q.m.lookAt(t1); q.m.rotateZ(q.t * (KIND[q.kind].spin || 0)); if (rnd() < .5) st.fx.burst(q.p, { n: 1, col: q.col || '#6affa8', speed: .3, life: .25, size: .035 });
    if (q.step && q.step(q, dt) === false) { kill(st, q); continue; } const T = q.foes ? q.foes() : q.by?.isHero || q.mine ? live() : [G.hero]; let hit = null; for (const t of T) { if (!t || t === q.by || t.dead) continue; const H = t.o.H; t2.set(t.pos.x, clamp(q.p.y, t.pos.y + .2, t.pos.y + 1.7 * H), t.pos.z); if (t2.distanceTo(q.p) < q.r + (t.r || .35)) { hit = t; break; } }
    if (hit) { const r = q.hit ? q.hit(hit, q) : undefined; if (r !== false) { if (r !== 'done') hurt(hit, q.dmg, { from: q.by || q.p, at: q.p.clone(), col: q.col }); kill(st, q); } continue; }
    if (q.life <= 0 || !q.ghost && q.t > .05 && (q.p.y < st.floor(q.p.x, q.p.z) || inside(st, q.p))) { st.fx.burst(q.p, { n: 6, col: q.col || '#6affa8', speed: 3, life: .2 }); q.end && q.end(q); kill(st, q); } }
}
const inside = (st, p) => { for (const s of st.solids) { if (s.off || p.y > s.top || p.y < s.bot) continue; const dx = p.x - s.x, dz = p.z - s.z; if (Math.abs(dx * s.c - dz * s.s) < s.hx && Math.abs(dx * s.s + dz * s.c) < s.hz) return true; } return false; };
export const kill = (st, q) => { st.scene.remove(q.m); st.proj = st.proj.filter(x => x !== q); };
export const aimVel = (from, sp, max = 60) => { const p = aimPoint(max); return p.sub(from).normalize().multiplyScalar(sp); };

/* ---------- the hero ---------- */
export const wish = () => camF().multiplyScalar(I.my).addScaledVector(camR(), I.mx);
export function evade(h, clip = 'roll') { if (h.evC2 > 0) return; const w = wish(); if (w.lengthSq() < .05) w.copy(camF()).negate(); w.normalize(); const back = clip === 'flip' && w.dot(camF()) < -.5 && live().length; if (back) { h.yaw = Math.atan2(-w.x, -w.z); clip = 'back'; } else h.yaw = Math.atan2(w.x, w.z); h.act = { ev: 1, t: 0, dur: .4, dir: w, move: 1 }; h.evT = .3; h.evC = 0; h.evC2 = .46; h.comboT = 0; h.play(clip, { speed: 1.12 }); S.whoosh(h.pos, .35); G.stage.fx.dust(h.pos, .5); }
export function leap(h, v = 7.8) { if (h.air) return; h.vy = v; h.air = true; h.pos.y += .06; S.whoosh(h.pos, .2); }
export const seeThreat = h => live().some(f => flat(f, h) < 7) || G.stage.proj?.some(q => q.by !== h && !q.mine && q.p.distanceTo(h.pos) < 12);
G.control = dt => {
  const h = G.hero, k = G.kit || {}, c = G.cam; c.yaw = wrap(c.yaw - I.lx * (c.aim ? .7 : 1)); c.pitch = clamp(c.pitch + I.ly * (c.aim ? .7 : 1), k.pmin ?? -.85, k.pmax ?? 1.15);
  if (G.slowT > 0) { G.slowT -= dt / Math.max(.05, G.slow); if (G.slowT <= 0) G.slow = 1; } G.perfect = Math.max(0, (G.perfect || 0) - dt); h.evT = Math.max(0, (h.evT || 0) - dt); h.evC2 = Math.max(0, (h.evC2 || 0) - dt); h.comboT = Math.max(0, (h.comboT || 0) - dt); h.buf = Math.max(0, (h.buf || 0) - dt); h.boost = Math.max(0, (h.boost || 0) - dt * 2.2); h.quiet = (h.quiet ?? 9) + dt; if (h.quiet > 4 && h.hp > 0) h.hp = Math.min(h.hpM, h.hp + dt * 9); R.desat = damp(R.desat, h.hp < h.hpM * .3 ? .45 : 0, 4, dt);
  if (Math.abs(I.lx) + Math.abs(I.ly) > .0015) c.idle = 0; else c.idle = (c.idle || 0) + dt; if (h.tgt && !h.tgt.dead && h.act?.m && c.idle > .35 && !c.aim) { const e = wrap(Math.atan2(h.tgt.pos.x - h.pos.x, h.tgt.pos.z - h.pos.z) - c.yaw); if (Math.abs(e) > .5) c.yaw = wrap(c.yaw + (e - Math.sign(e) * .5) * (1 - Math.exp(-2.6 * dt))); } if (!G.ctl) { h.vel.set(0, 0, 0); return; } c.aim = !!(k.aims && I.held.alt); if (k.tick && k.tick(h, dt) === false) { h.vel.set(0, 0, 0); return; }
  if (I.hit.swap && k.swap) { h.lastK = 'swap'; k.swap(h); } if (I.hit.use && k.use) k.use(h); if (I.hit.fire && k.fire) { h.lastK = 'fire'; h.buf = 0; k.fire(h); } else if (h.buf > 0 && !h.act) { h.buf = 0; const f = k[h.lastK || 'fire']; f && f(h); } if (I.hit.alt && k.alt) k.alt(h);
  if (I.hit.jump && !k.noJump) { if (k.jump) k.jump(h); else if (!k.calm && !h.air && (seeThreat(h) || !k.leaps)) { if (!h.act || h.act.m || h.act.can) evade(h, k.dodge); } else leap(h); }
  const w = wish(), A = h.act; let sp = (I.held.run ? k.run ?? (k.calm ? 3.6 : 6.6) : k.spd ?? (k.calm ? 2.1 : 4.4)) * (c.aim ? .5 : 1) * (h.slowed > 0 ? .4 : 1) * (k.mul ?? 1); h.slowed = Math.max(0, (h.slowed || 0) - dt);
  if (A) { A.t += dt; if (A.ev) { t1.copy(A.dir).multiplyScalar(13.5 * (1 - A.t / A.dur * .75)); h.vel.x = t1.x; h.vel.z = t1.z; } else if (A.m) { const m = A.m, f = h.fwd(), q0 = A.hit * .35, u = A.t < A.hit && A.t > q0 ? A.slide / (A.hit - q0) : A.t < q0 ? -.5 : A.t < A.hit + .1 ? 1.2 : 0; if (h.tgt && !h.tgt.dead && A.t < A.hit) h.face(h.tgt.pos, .3); h.vel.x = f.x * u; h.vel.z = f.z * u; if (!A.done && A.t >= A.hit) { A.done = 1; const b = G.perfect > 0 ? 1.8 : 1, n = strike(h, { reach: m.reach || 2, dmg: (m.dmg || 10) * b, kb: m.kb, col: m.col, arc: m.arc, tall: m.tall, up: m.up, big: m.big }); if (m.slam) { const q = h.pos.clone().add(h.fwd(1.3)); G.stage.fx.ring(q, { r: 3.2, life: .35, col: m.col || '#ffe0b0' }); G.stage.fx.dust(q, 2); R.shake = Math.max(R.shake, .3); S.thud(q, .7); } m.snd && S[m.snd](h.pos); if (n) R.shake = Math.max(R.shake, .16); k.struck && k.struck(h, m, n); } } else { A.step && A.step(h, A, dt); if (!A.move) { h.vel.x = damp(h.vel.x, 0, 12, dt); h.vel.z = damp(h.vel.z, 0, 12, dt); } } if (A.t > A.dur) { h.act = null; A.end && A.end(h); } if (!A.free) return; }
  if (h.air && !h.fly) sp *= .95; const q = 1 - Math.exp(-(h.air ? 3.5 : 13) * dt); if (!k.root) { h.vel.x = lerp(h.vel.x, w.x * sp, q); h.vel.z = lerp(h.vel.z, w.z * sp, q); } else h.vel.set(0, h.vel.y, 0); if (h.fly && !k.flown) h.vy = damp(h.vy || 0, (I.held.jump ? 4 : 0) - (I.held.run && k.sink ? 4 : 0), 5, dt);
  if (c.aim || k.strafe) h.yaw += wrap(c.yaw - h.yaw) * (1 - Math.exp(-14 * dt)); else if (w.lengthSq() > .02 && sp > 0 && !k.root) h.yaw += wrap(Math.atan2(h.vel.x, h.vel.z) - h.yaw) * (1 - Math.exp(-12 * dt)); h.over = c.aim ? k.aimPose || null : null;
};

/* ---------- others ---------- */
export function walk(a, x, z, o = {}) { let st = 0, lx = a.pos.x, lz = a.pos.z; a.think = (a, dt) => { const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz); if (o.wait && o.wait()) { a.vel.multiplyScalar(Math.exp(-9 * dt)); a.face(G.hero.pos, .06); return; } st += dt; if (d < .3 || o.max && st > o.max) { a.vel.set(0, 0, 0); a.think = o.idle || null; if (o.yaw !== undefined) a.wantYaw = o.yaw, a.think = turnTo; if (o.pose) a.pose(o.pose); o.then && o.then(a); return; } const s = Math.min(o.sp || (o.run ? 5.6 : 2.5), d * 4 + .4), k = 1 - Math.exp(-9 * dt); a.vel.x = lerp(a.vel.x, dx / d * s, k); a.vel.z = lerp(a.vel.z, dz / d * s, k); a.yaw += wrap(Math.atan2(a.vel.x, a.vel.z) - a.yaw) * k; }; return a; }
const turnTo = (a, dt) => { const e = wrap(a.wantYaw - a.yaw); a.yaw += e * (1 - Math.exp(-6 * dt)); if (Math.abs(e) < .02) a.think = null; };
export const faceTo = (a, p) => { a.wantYaw = Math.atan2((p.pos || p).x - a.pos.x, (p.pos || p).z - a.pos.z); a.think = turnTo; return a; };
export const path = (a, pts, o = {}) => { const go = i => walk(a, pts[i][0], pts[i][1], i < pts.length - 1 ? { ...o, yaw: undefined, pose: undefined, then: () => { go(i + 1); } } : o); go(0); return a; };
export const tokens = () => G.foes.filter(f => f.ai && (f.ai.st === 'wind' || f.ai.st === 'go')).length;
// a person who fights: closes in, waits a turn, commits, and is open afterwards
export function brawler(a, o = {}) {
  a.hpM = a.hp = o.hp || 45; a.guard = 1; a.base = POSE.guard; a.hud = o.hud || a.name; const Q = a.ai = { st: 'in', t: rnd(.4, 1.4), side: rnd() < .5 ? -1 : 1, o }; if (!G.foes.includes(a)) G.foes.push(a); const moves = o.moves || [{ clip: 'cross', dmg: 11, reach: 2, dash: 3 }, { clip: 'hook', dmg: 12, reach: 2, dash: 2.6 }, { clip: 'spinkick', dmg: 15, reach: 2.3, at: .28, time: .6, dash: 3.4, kb: 8 }, { clip: 'lunge', dmg: 16, reach: 2.4, dash: 6, at: .26, time: .58 }];
  a.think = (a, dt) => {
    const T = o.target ? o.target() : G.hero; if (!T || a.dead || T.gone) { a.vel.set(0, 0, 0); return; } const d = flat(a, T); a.weak = Math.max(0, (a.weak || 0) - dt); Q.t -= dt; if (a.pin > 0) { a.pin -= dt; a.vel.set(0, 0, 0); a.weak = .2; return; } if (o.brain && o.brain(a, dt, T, d, Q)) return; const go = (x, z, s) => { const l = Math.hypot(x, z) || 1; a.vel.x = damp(a.vel.x, x / l * s, 8, dt); a.vel.z = damp(a.vel.z, z / l * s, 8, dt); };
    if (Q.st === 'stun') { a.vel.set(0, 0, 0); a.weak = .1; if (Q.t <= 0) { Q.st = 'ring'; Q.t = rnd(.3, .9); } return; }
    if (Q.st === 'in' || Q.st === 'ring') { a.face(T.pos, 1 - Math.exp(-9 * dt)); const ring = G.foes.filter(f => f.ai?.o && !f.dead && !f.fly && f.ai.st !== 'stun'), n = ring.length, ix = ring.indexOf(a); let w = o.keep || 3.2; if (n > 1 && ix > 0 && tokens() >= (o.max || 2)) w += 1.4;
      if (T.isHero && T.act?.m && !T.act.done && T.tgt === a && d < 3 && !(Q.hop > G.t) && rnd() < (o.dodge ?? .035)) { Q.hop = G.t + 3.5; hopBack(a, V((a.pos.x - T.pos.x) / d, 0, (a.pos.z - T.pos.z) / d)); return; }
      let dx = T.pos.x - a.pos.x, dz = T.pos.z - a.pos.z; if (n > 1 && ix >= 0 && d < 11) { const lead = ring[0], b0 = Math.atan2(lead.pos.x - T.pos.x, lead.pos.z - T.pos.z), g = b0 + ix * TAU / Math.max(3, n), e2 = wrap(g - Math.atan2(a.pos.x - T.pos.x, a.pos.z - T.pos.z)); if (ix && Math.abs(e2) > .4) Q.side = Math.sign(e2); } const e = d > w + 1 ? 1 : d < w - .7 ? -.6 : 0; go(dx * e + dz / d * Q.side * d * .7 * (d < w + 4 ? 1 : 0), dz * e - dx / d * Q.side * d * .7 * (d < w + 4 ? 1 : 0), d > 6 ? o.run || 6 : (o.spd || 2.6) * (Q.t < .5 ? 1.35 : 1)); if (rnd() < dt * .3) Q.side *= -1; for (const b of G.foes) if (b !== a && !b.fly) { const e = flat(a, b); if (e < 1.5 && e > .01) { a.vel.x += (a.pos.x - b.pos.x) / e * 1.6; a.vel.z += (a.pos.z - b.pos.z) / e * 1.6; } }
      if (Q.t <= 0 && d < (o.range || 5.5) && !talkLock(o) && tokens() < (o.max || 2)) { Q.m = o.next ? o.next(a) : pick(moves); if (!Q.m) { Q.t = .4; return; } Q.st = 'wind'; Q.t = (Q.m.wind || o.wind || .55) * (Save.set.easy ? 1.35 : 1); a.tele = Q.t; S.warn(a.pos); G.stage.fx.ring(a.chest, { r: .62, life: Q.t, flat: false, look: camera.position, col: Q.m.col || '#ff7a4a' }); a.play([[Q.t * .8, windPose(Q.m.clip)], [Q.t + 1, windPose(Q.m.clip)]]); } return; }
    if (Q.st === 'wind') { a.tele = Q.t; go(0, 0, 0); if (Q.t > .14) a.face(T.pos, 1 - Math.exp(-7 * dt)); if (Q.t <= 0) { const m = Q.m; a.tele = 0; Q.st = 'go'; Q.done = 0; a.play(m.clip, { speed: m.speed || 1.1 }); const f = a.fwd(); streak(a, m.clip, .3, m.col || '#ffb08a', .8); Q.t = m.time || .5; Q.hit = Q.t - (m.at || .2) / (m.speed || 1.1); Q.f = f; S.heavy(a.pos, .35); m.fire && m.fire(a, T); } return; }
    if (Q.st === 'go') { const m = Q.m, s = Q.t > Q.hit - .04 ? (m.dash || 2.4) * 2 : 0; a.vel.x = Q.f.x * s; a.vel.z = Q.f.z * s; if (!Q.done && Q.t <= Q.hit) { Q.done = 1; if (!m.fire) { const n = strike(a, { on: [T], reach: m.reach || 2, dmg: m.dmg, arc: .3, kb: m.kb }); Q.miss = !n; o.landed && n && o.landed(a, T); } } if (Q.t <= .16 && Q.done && !m.fire && (Q.ch || 0) < (o.chain ?? 2) && flat(a, T) < 3.6 && !(Q.said) && rnd() < .5) { Q.ch = (Q.ch || 0) + 1; const nx = pick(moves.filter(x => x !== m && !x.fire)) || m; Q.m = nx; Q.st = 'wind'; Q.t = .3 * (Save.set.easy ? 1.4 : 1); a.tele = Q.t; a.face(T.pos); a.play([[Q.t * .7, windPose(nx.clip)], [Q.t + 1, windPose(nx.clip)]]); G.stage.fx.ring(a.chest, { r: .7, life: Q.t, flat: false, look: camera.position, col: '#ffb04a' }); return; } if (Q.t <= 0) { Q.ch = 0; Q.st = 'rest'; Q.t = m.rest ?? (m.dash ? 1.25 : .7); } return; }
    if (Q.st === 'rest') { a.vel.set(0, 0, 0); a.weak = .1; if (Q.t <= 0) { Q.st = 'ring'; Q.t = rnd(...(o.gap || [.7, 1.9])); } }
  }; return a;
}
const talkLock = o => o.polite && talking(); const CL = {}; const windPose = c => CL[c] ||= CLIPS[c][0][1]; import { CLIP as CLIPS } from './rig.js';
// a kite: heard first, then a pass; dodge it late and it wallows
export function kite(a, o = {}) {
  a.hpM = a.hp = o.hp || 26; a.fly = 1; a.still = 1; a.kite = 1; a.ar = 1.5; a.hud = 'KITE'; const Q = a.ai = { st: 'orbit', t: o.t ?? rnd(1.5, 5), a: rnd(TAU), h: rnd(8, 12), r: rnd(12, 18), d: rnd() < .5 ? 1 : -1 }, p = a.pos, v = V(), want = V(); if (!G.foes.includes(a)) G.foes.push(a); const id = 'kite' + (o.n ?? (rnd() * 99 | 0)); const home = o.home || (() => (o.target?.() || G.hero)?.pos);
  a.think = (a, dt) => {
    if (a.dead) return; const T = o.target ? o.target() : G.hero, c = home(); if (!T || !c) return; Q.t -= dt; a.weak = Q.st === 'open' ? .2 : 0; let sp = 11, turn = 2.4; const zl = o.zl ?? 7;
    if (Q.st === 'orbit') { Q.a += dt * .6 * Q.d; want.set(c.x + Math.cos(Q.a) * Q.r, c.y + Q.h, clamp(c.z + Math.sin(Q.a) * Q.r * .7, -zl, zl)); if (Q.t <= 0 && G.foes.filter(f => f.kite && f.ai.st === 'dive').length < (o.max || 1)) { Q.st = 'line'; Q.t = 1.15; Q.s = rnd() < .5 ? 1 : -1; } }
    if (Q.st === 'line') { want.set(c.x - Q.s * 21, c.y + 7.5, clamp(c.z, -4, 4)); sp = 19; turn = 4; if (Q.t <= 0) { Q.st = 'dive'; Q.t = 1.55; Q.hit = 0; } }
    if (Q.st === 'dive') { if (Q.t > .55) Q.to = T.pos.clone().setY(T.pos.y + 1.1); want.copy(Q.to); sp = 21; turn = Q.t > .55 ? 5 : 1; const d = p.distanceTo(T.mid); loop(id, { f: 520 + 900 * clamp(1 - d / 26), vol: .16, at: p, type: 'triangle', parts: [1, 1.5] }); if (d < 7 && !Q.gun) { Q.gun = 1; } a.tele = d; if (d < 1.9 && !Q.hit) { Q.hit = 1; if (T.isHero && T.evT > 0) { hurt(T, 0); Q.st = 'open'; Q.t = 2.2; S.clang(p); } else { hurt(T, o.dmg || 15, { from: a, kb: 6 }); Q.st = 'up'; Q.t = 1.6; } } if (Q.t <= 0) { Q.st = 'up'; Q.t = 1.6; } }
    if (Q.st === 'up') { a.tele = 0; want.set(p.x + v.x, c.y + Q.h + 3, p.z * .7); sp = 15; if (Q.t <= 0) { Q.st = 'orbit'; Q.t = rnd(...(o.gap || [2, 4.5])); } }
    if (Q.st === 'open') { want.set(p.x + v.x * .4, T.pos.y + 1.5 + Math.sin(G.t * 9) * .3, clamp(p.z, -4, 4)); sp = 4; if (Q.t <= 0) { Q.st = 'up'; Q.t = 1.6; } }
    t1.subVectors(want, p); const l = t1.length() || 1; t1.multiplyScalar(sp * Math.min(1, l / 2) / l); v.lerp(t1, 1 - Math.exp(-turn * dt)); p.addScaledVector(v, dt); const fl = G.stage.floor(p.x, p.z) + .5; if (p.y < fl) p.y = fl; const y = Math.atan2(v.x, v.z), e = wrap(y - a.yaw); a.yaw += e * (1 - Math.exp(-7 * dt)); a.tilt.z = damp(a.tilt.z, clamp(-e * 1.6, -.9, .9), 5, dt); a.tilt.x = damp(a.tilt.x, clamp(-v.y * .035, -.5, .5), 5, dt); a.kv = v;
  }; return a;
}
// walls that shoot
export function colossus(a, o = {}) {
  a.hpM = a.hp = o.hp || 220; a.heavy = 1; a.ar = 2.4; a.r = 1.5; a.hud = 'COLOSSUS'; const Q = a.ai = { st: 'walk', t: rnd(1, 3) }; if (!G.foes.includes(a)) G.foes.push(a); const B = G.stage.fx;
  a.think = (a, dt) => { if (a.dead) return; const T = o.target ? o.target(a) : G.hero; if (!T) return; const p = T.pos || T, d = flat(a, p); Q.t -= dt; a.face(p, 1 - Math.exp(-1.6 * dt)); if (Q.st === 'walk') { const s = d > (o.keep || 10) ? o.spd || 1.7 : 0, f = a.fwd(); a.vel.x = damp(a.vel.x, f.x * s, 3, dt); a.vel.z = damp(a.vel.z, f.z * s, 3, dt); if (Q.t <= 0 && d < (o.range || 34)) { Q.st = d < 5.5 ? 'stomp' : 'aim'; Q.t = Q.st === 'aim' ? 1.25 : .9; Q.p = null; S.groan(a.pos, .35); } }
    else if (Q.st === 'aim') { a.vel.set(0, 0, 0); a.over = POSE.aim2; const q = Q.p ||= (T.mid || p).clone(); if (Q.t > .35) q.lerp(T.mid || p, 1 - Math.exp(-5 * dt)); if ((G.t * 14 | 0) % 2) B.beam(a.bone('hR'), q, { w: .015, life: .05, col: '#ffcf4a' }); loop('col', { f: 300 + 500 * (1.25 - Q.t), vol: .1, at: a.pos, type: 'sawtooth' }); if (Q.t <= 0) { Q.st = 'rest'; Q.t = rnd(...(o.gap || [1.6, 3])); const s = a.bone('hR'); B.beam(s, q, { w: .16, life: .25, col: '#ffcf4a' }); B.boom(q, .35, { col: ['#ffcf4a', '#ff9a3a'] }); S.zap(a.pos); if (T.isHero && T.mid.distanceTo(q) < 1.5) hurt(T, o.dmg || 18, { from: a }); o.shot && o.shot(a, q, T); } }
    else if (Q.st === 'stomp') { a.vel.set(0, 0, 0); a.over = POSE.up; if (Q.t <= 0) { Q.st = 'rest'; Q.t = 2; a.play('smash'); B.ring(a.pos, { r: 7, life: .5, col: '#ffcf8a' }); B.dust(a.pos, 3); S.boom(a.pos, .6); R.shake = Math.max(R.shake, .6); const h = G.hero; if (h && flat(a, h) < 6.2 && h.pos.y < a.pos.y + 1) hurt(h, 20, { from: a, kb: 9 }); } }
    else { a.vel.set(0, 0, 0); a.over = null; if (Q.t <= 0) { Q.st = 'walk'; Q.t = rnd(.6, 1.6); } } }; return a;
}
/* ---------- webs ---------- */
export function tether(st, a, b, col = '#f4efe2') { const r = new Rope(st, col, .016, 11); const L = { r, a, b, sag: 0, life: 1e9, on: 1, end() { if (!L.on) return; L.on = 0; r.kill(); st.ropes = st.ropes.filter(x => x !== L); } }; (st.ropes ||= []).push(L); st.ticks.push(dt => { if (!L.on) return false; L.life -= dt; const p = typeof a === 'function' ? a() : a, q = typeof b === 'function' ? b() : b; r.set(p, q, L.sag, camera); if (L.life <= 0) { L.end(); return false; } }); return L; }
export const segDist = (p, a, b) => { t1.subVectors(b, a); const l = t1.lengthSq() || 1, t = clamp(t2.subVectors(p, a).dot(t1) / l); return t2.copy(a).addScaledVector(t1, t).distanceTo(p); };

/* ---------- common hands ---------- */
export const COMBO = {
  blades: [{ clip: 'slashR', dmg: 11, col: '#e8eef4', reach: 2.2 }, { clip: 'slashL', dmg: 11, col: '#e8eef4', reach: 2.2, speed: 1.3 }, { clip: 'rise', dmg: 14, col: '#ffffff', reach: 2.2, at: .21, up: 5.5 }, { clip: 'spin', dmg: 22, col: '#ffffff', reach: 2.6, arc: -1, at: .3, kb: 10 }],
  hooks: [{ clip: 'slashR', dmg: 12, snd: 'claw', col: '#dfe8f2', lunge: 6.5 }, { clip: 'slashL', dmg: 12, snd: 'claw', col: '#dfe8f2', lunge: 6.5, speed: 1.3 }, { clip: 'upper', dmg: 15, snd: 'claw', col: '#dfe8f2', at: .22, up: 6 }, { clip: 'smash', dmg: 28, at: .35, snd: 'claw', kb: 9, col: '#fff', slam: 1, reach: 2.5 }],
  fists: [{ clip: 'jab', dmg: 8, at: .13, col: '#ffe9c4' }, { clip: 'cross', dmg: 11, at: .19, col: '#ffe9c4' }, { clip: 'hook', dmg: 12, at: .19, col: '#ffe9c4' }, { clip: 'spinkick', dmg: 22, at: .3, kb: 11, col: '#ffe9c4', reach: 2.4 }],
  maul: [{ clip: 'sweep', dmg: 20, at: .32, kb: 7, col: '#bfe0ff', reach: 2.6, speed: 1.1, arc: -.1 }, { clip: 'rise', dmg: 21, at: .21, col: '#bfe0ff', reach: 2.5, speed: .95, up: 7 }, { clip: 'smash', dmg: 36, at: .35, kb: 12, col: '#e8f4ff', reach: 3, arc: -.2, slam: 1 }],
  spear: [{ clip: 'lunge', dmg: 13, at: .26, speed: 1.6, reach: 2.8, col: '#8affe0' }, { clip: 'slashL', dmg: 11, reach: 2.4, col: '#8affe0' }, { clip: 'rise', dmg: 13, at: .21, reach: 2.5, col: '#8affe0', up: 6 }, { clip: 'spin', dmg: 20, at: .3, arc: -1, reach: 2.8, col: '#8affe0', kb: 10 }]
};
