// Chapter 13. A gun the size of a house, a chain, and one man who will not be helped.
// One key does all of it: hold to pull, let go when the sea comes. What has been gained is never taken back past the last stop.
import { THREE, V, clamp, lerp, damp, smooth, rnd, R, I, S, Score, loop, rec, G, talk, wait, until, fade, shot, bg, grade, become, obj, prompt, meter, verbs, key, botAim } from './game.js';
import { SWIM, grit } from './beats1.js'; import { work, stopAct } from './act.js'; import { punch } from './play.js'; import { PI } from './tools.js';
const X = V(1, 0, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), D = V(), P = V(), O = new THREE.Object3D();
// real links, every other one turned on its side
class Chain {
  constructor(st, n = 70, r = .15) { this.n = n; this.r = r; const g = new THREE.TorusGeometry(r, r * .3, 6, 12); g.scale(1.5, 1, 1); this.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#8c8574', metalness: .75, roughness: .5, envMapIntensity: 1.3 }), n); this.m.frustumCulled = false; this.m.castShadow = true; st.add(this.m); }
  // from a to b with some slack; past b it hangs and lies in a heap at c
  set(a, b, sag, c, roll = 0) { const L = a.distanceTo(b) + sag * .6, p = this.r * 2.35, k = Math.min(this.n - 16, Math.ceil(L / p)); let q = P.copy(a).clone(); const put = (i, x, y) => { D.subVectors(y, x); const l = D.length() || 1; Q.setFromUnitVectors(X, D.divideScalar(l)); Q2.setFromAxisAngle(X, i % 2 ? PI / 2 : .12); O.position.lerpVectors(x, y, .5); O.quaternion.copy(Q).multiply(Q2); O.scale.setScalar(1); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); };
    for (let i = 0; i < k; i++) { const t = (i + 1) / k, y = a.clone().lerp(b, t); y.y -= Math.sin(t * PI) * sag; put(i, q, y); q = y; }
    const rest = this.n - k; for (let i = 0; i < rest; i++) { const y = V(); if (i < 5) y.lerpVectors(b, V(c.x, c.y + .1, c.z), (i + 1) / 5); else { const w = i * .62 + roll, d = .3 + (i % 9) * .06; y.set(c.x + Math.sin(w) * d, c.y + .08 + (i / rest) * .22, c.z + Math.cos(w) * d); } put(k + i, q, y); q = y; } this.m.instanceMatrix.needsUpdate = true; }
}
const dir = (y, o = V()) => o.set(Math.sin(y), 0, Math.cos(y));
export function* haulGun(st, a, gun, ck) {
  const gp0 = gun.position, Y0 = PI * .5 - .1, Y1 = PI * .5 + 1.7, stop = i => lerp(Y0, Y1, i / 3), RS = 13.8, stand = i => { const d = dir(stop(i + 1) + .3).multiplyScalar(RS); return V(gp0.x + d.x, st.floor(gp0.x + d.x, gp0.z + d.z), gp0.z + d.z); };
  const gr = grit(st), chain = new Chain(st), hook = () => gun.pit.localToWorld(V(0, -.95, 9.9)), hands = () => a.bone('hR').lerp(a.bone('hL'), .5);
  let n = ck.n | 0, gy = stop(n), pp = .05, t = 0, slips = 0, sea = 0, way = 1, sag = 2.2, held = 0, roll = 0; Score.mode = 'awe'; gun.glow(.2); gun.aim(gy, pp); a.fly = 1; const s0 = stand(n);
  st.ticks.push(dt => { gr.push.set(way * sea * 15, 0, sea * 5); loop('surge', { smp: 'deep', sg: 1.6, noise: 1, type: 'lowpass', f: 220 + sea * 500, vol: .1 + sea * .34 }); if (sea > .3 && rnd() < dt * 26) st.fx.burst(V(gp0.x - way * 12 + rnd(-6, 6), gp0.y + rnd(0, 5), rnd(-18, 2)), { kind: 'smoke', n: 1, col: '#9fc4bd', size: .9, life: 1.2, speed: 13, dir: V(way, .05, .3).normalize(), spread: .12 }); if (held) chain.set(hook(), hands(), sag, V(a.pos.x, a.pos.y, a.pos.z).addScaledVector(a.fwd(), -.55), roll); else if (held === 0) chain.set(hook(), V(s0.x, s0.y + .16, s0.z), 1.6, s0, 0); });
  /* the way up out of the trench */
  if (!n) { bg((function* () { yield* wait(.6); S.splash(null, .5); })());
    const K = SWIM({ verbs: { move: 'Swim', run: 'Swim hard' }, bot(b, h) { botAim(b, s0.clone().setY(h.pos.y), .3); b.my = 1; b.held.run = 1; return 0; }, tick(h, dt) { if (I.my || I.mx) h.vy = damp(h.vy, clamp((Math.max(s0.y + .9, st.floor(h.pos.x, h.pos.z) + 1.1) - h.pos.y) * 2, -5, 6), 4, dt); } }); K.camD = 1.3;
    shot(() => V(10.4, st.floor(10.4, -15.4) + 1.5, -15.4), () => a.chest, { fov: 46, sway: 1.3 }); bg(fade(0, 1)); bg(talk('13.a', '13.b')); { let e = 0; const p0 = a.pos.clone(), p1 = V(8.6, st.floor(8.6, -22) + 2.6, -22); a.air = 'swim'; while (e < 3.6) { const dt = yield; e += dt; a.pos.lerpVectors(p0, p1, smooth(0, 3.9, e)); a.face(s0, .1); a.vel.set(0, 0, 1.6); } } shot(null);
    become(a, K, { yaw: Math.atan2(s0.x - a.pos.x, s0.z - a.pos.z), pitch: .06, sub: 'His sea, and now their gun in it', quiet: 1, hp: 100 }); a.fly = 1; obj('Take hold of the chain', () => V(s0.x, s0.y + 1.2, s0.z)); yield* until(() => flatD(a.pos, s0) < 2.6); }
  else { become(a, SWIM({}), { yaw: 0, pitch: 0, sub: '', quiet: 1, hp: 100 }); bg(fade(0, 1)); }
  /* hand over hand */
  obj('Haul the gun round onto its line'); verbs(null); G.kit = { ...G.kit, noJump: 1 }; a.air = ''; a.fly = 0; a.tilt.set(0, 0, 0); a.vel.set(0, 0, 0); let warn = 0, u = 0, pull = 0; const down = () => I.my > .3 || I.held.fire, W = () => I.pad || I.touch ? key('fire') : 'W'; G.botShot = 1; G.botDo = b => { b.my = warn || sea > .1 ? 0 : 1; };
  const cams = i => { const p = stand(i), o = dir(stop(i + 1) + .3), sd = V(o.z, 0, -o.x); if (i === 0) shot(() => p.clone().addScaledVector(o, 4.3).addScaledVector(sd, -.9).add(V(0, 1.5, 0)), () => hook().lerp(a.chest, .62), { fov: 62, sway: 1.3 }); else if (i === 1) shot(() => p.clone().addScaledVector(o, 1.5).addScaledVector(sd, 4.5).add(V(0, .7, 0)), () => hook().lerp(a.chest, .66), { fov: 62, sway: 1.3 }); else shot(() => p.clone().addScaledVector(o, -2.5).addScaledVector(sd, 1.0).add(V(0, 1.05, 0)), () => p.clone().addScaledVector(sd, -.42).add(V(0, 1.5, 0)), { fov: 50, sway: 1.5 }); };
  const seat1 = i => { const p = stand(i); a.pos.copy(p); a.yaw = a.wantYaw = Math.atan2(gp0.x - p.x, gp0.z - p.z); a.fly = 0; a.vel.set(0, 0, 0); };
  if (!n) bg(talk('13.c', '13.d')); document.body.classList.add('high');
  for (let i = n; i < 3; i++) {
    seat1(i); held = 1; cams(i); let sg = i ? 1.5 : 2, wv = 0, got = 0, grunt = .4; u = 0; way = i % 2 ? -1 : 1;
    while (u < 1) { const dt = yield; t += dt; const h = down();
      // the sea: a second to notice it coming, a second and a half to sit it out
      if (!warn && wv <= 0) { sg -= dt * (h ? 1 : .35); if (sg < 0) { warn = 1.15; got = 0; S.groan(null, .55); } } else if (warn > 0) { warn -= dt; if (warn <= 0) { warn = 0; wv = 1.5; S.whoosh(null, .9); } } else { wv -= dt; if (wv <= 0) { sg = rnd(5, 6); } }
      sea = damp(sea, wv > 0 ? Math.sin(clamp(wv / 1.5) * PI) ** .6 : warn > 0 ? .18 : 0, 7, dt); const hit = wv > .25 && wv < 1.3;
      pull = damp(pull, h && !hit ? 1 : 0, 6, dt); u += pull * dt / 3.5 * (.75 + .25 * Math.sin(t * 5.4));
      if (hit && h) { u = Math.max(0, u - dt * .3); if (!got) { got = 1; slips++; S.clang(a.pos, .4); punch(.8); R.shake = .35; a.jolt?.(0, 1, 1); rec('effort', { at: a.pos, vol: .5 }); } }
      sag = damp(sag, h && !hit ? .12 : got && hit ? 0 : 1.1, 5, dt); roll += pull * dt * .5;
      const e = u + Math.sin(t * 31) * .002 * pull; gy = lerp(stop(i), stop(i + 1), e); gun.aim(gy, .05 + Math.sin(t * 23) * .003 * pull + sea * .02);
      a.pos.copy(stand(i)); a.vel.set(0, 0, 0); work(a, 'haul', { at: hook(), v: pull * (hit ? 0 : 1) }); if (pull < .3) a.shake = sea * .7; else a.shake = .25;
      if (pull > .3) { R.shake = Math.max(R.shake, .07); loop('grind', { smp: 'machine', sg: 1.5, rr: 42, f: 42, vol: .2 * pull, type: 'sawtooth', at: gp0, parts: [1, 1.02] }); loop('links', { smp: 'chain', vol: .16 * pull, at: a.pos }); grunt -= dt; if (grunt < 0) { grunt = rnd(1.5, 2.1); rec('effort', { at: a.pos, vol: .42, rate: rnd(.94, 1.04) }); } if (rnd() < dt * 14) { const w = dir(gy + rnd(-1.6, 1.6)).multiplyScalar(4.6); st.fx.burst(V(gp0.x + w.x, gp0.y + .7, gp0.z + w.z), { kind: 'smoke', n: 1, col: '#c8bfa0', size: .7, life: 1.6, up: .7 }); } if (rnd() < dt * 7) st.fx.burst(a.pos, { kind: 'smoke', n: 1, col: '#cbbd96', size: .4, life: 1.1, up: .3 }); if (rnd() < dt * 5) st.fx.burst(a.bone('head'), { kind: 'smoke', n: 1, col: '#d6f6f4', speed: .4, up: 1.7, grav: -1, size: .07, life: 1.3 }); }
      prompt(warn > 0 || wv > .2 ? '<b>Let go!</b> Dig in until it passes' : `Hold <b>${W()}</b> to pull`); meter('Bearing', (i + u) / 4, warn > 0 || wv > .2 ? '#ff9a5a' : ''); gun.glow(.2 + (i + u) / 3 * .3); }
    // home, with a sound like a door
    n = ck.n = i + 1; gy = stop(n); gun.aim(gy, .05); sea = warn = 0; prompt(null); S.clang(gp0, .6); S.boom(gp0, .45); punch(.9); R.shake = .45; for (let q = 0; q < 22; q++) { const w = dir(q / 22 * PI * 2).multiplyScalar(6); st.fx.burst(V(gp0.x + w.x, gp0.y + .5, gp0.z + w.z), { kind: 'smoke', n: 1, col: '#c8bfa0', size: 1, life: 1.8, speed: 2.2, dir: w.normalize(), spread: .2, up: .5 }); } { let e = 0; while (e < .75) { const dt = yield; e += dt; sag = damp(sag, 1.8, 5, dt); work(a, 'haul', { at: hook(), v: 0 }); } } G.save();
  }
  /* and up. Nobody has asked how */
  obj('Get under it. Lift'); held = 2; chain.m.visible = false; stopAct(a); a.fly = 1; a.shake = 0; const H = a.o.H || 1, LR = 8.2, under = () => gun.pit.localToWorld(V(0, -.72, LR)), out = dir(Y1), sd = V(out.z, 0, -out.x); { u = 0; pull = 0; let stall = 0, cry = 0, grunt = .2;
    const put = () => { const p = under(); a.pos.set(p.x - out.x * .12, p.y - 1.93 * H, p.z - out.z * .12); a.yaw = a.wantYaw = Y1 + PI; a.vel.set(0, 0, 0); }; put();
    shot(() => a.pos.clone().addScaledVector(sd, 3.9 + u * 1.4).addScaledVector(out, 1.5 + u * .8).add(V(0, .35 - u * .5, 0)), () => a.pos.clone().addScaledVector(out, -.5).add(V(0, 1.95 * H, 0)), { fov: 58, sway: 1.5 });
    while (u < 1) { const dt = yield; t += dt; const h = down(); if (u > .55 && stall < 1.3) { stall += dt; if (!cry) { cry = 1; S.groan(gp0, .9); rec('effort', { at: a.pos, vol: .7, rate: .92 }); } R.shake = Math.max(R.shake, .22); a.shake = 1; pull = damp(pull, h ? .12 : 0, 6, dt); } else { pull = damp(pull, h ? 1 : 0, 4, dt); a.shake = .3 * pull; if (stall && cry === 1) { cry = 2; S.whoosh(a.pos, .8); punch(.7); } }
      u += pull * dt / 3.6; pp = lerp(.05, .82, u * u * (3 - 2 * u)); gun.aim(Y1, pp + Math.sin(t * 37) * .002 * (.3 + pull)); put(); work(a, 'under', { at: under(), k: .4 + (stall > 0 && stall < 1.3 ? .6 : pull * .4), kick: .3 + pull * .7 });
      grunt -= dt; if (pull > .3 && grunt < 0) { grunt = rnd(1.4, 1.9); rec('effort', { at: a.pos, vol: .45 }); } if (rnd() < dt * (10 + pull * 20)) st.fx.burst(a.pos, { kind: 'smoke', n: 1, col: '#d6f6f4', speed: 1.2, up: -1.6, size: .16, life: 1.1 }); if (pull > .2) loop('grind', { smp: 'machine', sg: 1.5, rr: 42, f: 52, vol: .2 * pull, type: 'sawtooth', at: gp0, parts: [1, 1.02] });
      prompt(`Hold <b>${W()}</b> to lift`); meter('Bearing', (3 + u) / 4); gun.glow(.5 + u * .3); } }
  gun.aim(Y1, .82); a.shake = 0; prompt(null); meter(null); obj(null); G.botDo = null; G.botShot = 0; document.body.classList.remove('high'); S.clang(gp0, .7); S.boom(gp0, .6); punch(1); R.shake = .6; gun.glow(1); R.flash = .12; grade('13', clamp(1.08 - slips * .07 - Math.max(0, t - 45) / 90)); yield* wait(.5); { let e = 0; const p0 = a.pos.clone(), p1 = p0.clone().addScaledVector(sd, 2.6).add(V(0, -1.2, 0)); stopAct(a); while (e < 1.1) { e += yield; a.pos.lerpVectors(p0, p1, smooth(0, 1.1, e)); } }
}
const flatD = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
