// How people get from one place to another. There are three ways, and each belongs to somebody:
// a ship, for everyone; Rurik's hammer, which calls lightning down and goes where he asks; and Silas's doors, which burn a ring where they stood.
import { THREE, V, clamp, rnd, smooth, R, S, G, wait, fade, shot, place } from './game.js';
import { brand } from './awe.js'; import { portal, VEYR } from './hands.js';
const PI = Math.PI;
// one line at the start of a chapter: where this is, and how they come to be here
export const HOW = {
  '16': ['Inside the gun', 'Canto. Ellis, Ash and Goran flew here to get the last gun running'],
  '19x': ['High Veyr', 'Silas’s castle, in the mountains of Canto. The same day'],
  '22': ['Under the sea', 'Pelagos, a minute later. Iris and Aru stayed with this gun'],
  '23': ['Inside the gun', 'Canto, at the same time. Ellis stayed with this one'],
  '23x': ['The Holts’ house', 'Canto, below the gun. Ash got here first'],
  '24': ['Above Oris', 'Silas has left the lawn to aim the last gun himself'],
  '27': ['The Holts’ house', 'Canto. The jet from Oris landed an hour ago'],
  '27z': ['The woods above the house', 'Canto, that night. Rurik has gone up here on his own'],
  '28': ['High Veyr', 'Silas’s castle, in the mountains of Canto. They came up the road before dawn'],
  '29': ['Aru’s shore', 'Pelagos. Bram flew them back here in the jet'],
  '30': ['Basil’s room', 'Pelagos, a mile behind the shore. Elias came with the others in the jet'],
  '36': ['Under High Veyr', 'Iris went round the back while the others took the gates. She came in through the drains'],
  '37': ['Another world', 'Before any of this. Silas is telling Iris how he caught her'],
  '40': ['The throne hall', 'High Veyr. Arden and Rurik have come up the side stairs'],
  '42': ['Aru’s shore', 'Pelagos, at the same time']
};
export function* here(id) { yield* wait(1); if (HOW[id]) place(...HOW[id]); }
const seen = (a, on) => { a.g.visible = !!on; a.cloth.forEach(c => { c.m.visible = !!on; if (on) c.init = false; }); };
// the sky comes down in one place. p is where it lands; h is how much sky there is above it
function bolt(st, p, h = 26, n = 5) {
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = i ? .5 + rnd(.5) : 0; st.fx.bolt(p.clone().add(V(rnd(-3, 3), h, rnd(-3, 3))), p.clone().add(V(Math.sin(a) * r, 0, Math.cos(a) * r)), { w: i ? .07 : .22, life: .34 + rnd(.2), col: i ? '#a8d8ff' : '#eef8ff', br: i ? 1 : 3 }); }
  st.fx.light(p.clone().add(V(0, 2.2, 0)), '#cfe8ff', 240, .7, 34); st.fx.ring(p.clone().add(V(0, .08, 0)), { r: 6, col: '#cfe8ff', life: .55 }); st.fx.dust(p, 2.4); st.fx.burst(p.clone().add(V(0, .2, 0)), { kind: 'shard', n: 16, col: ['#4a4640', '#6d675e'], speed: 6, up: 4, size: .1, life: 1 });
}
const crackle = (st, p, t, k = 1) => { let u = 0; st.ticks.push(dt => { if ((u += dt) > t) return false; if (rnd() < dt * 22 * k * (1 - u / t)) { const a = rnd(PI * 2), r = rnd(.3, 1.6); st.fx.bolt(p.clone().add(V(Math.sin(a) * r, .04, Math.cos(a) * r)), p.clone().add(V(Math.sin(a + .7) * (r + .8), rnd(.02, .5), Math.cos(a + .7) * (r + .8))), { w: .02, life: .14, col: '#a8d8ff', br: 0 }); } }); };
const loud = (p, k = 1) => { S.zap(p); S.boom(p, .85 * k); S.thud(p, .8 * k); R.flash = .5 * k; R.shake = Math.max(R.shake, .6 * k); };
// he lands with whoever was holding on to him. cam and look are where we stand to watch it
export function* landing(st, who, cam, look, o = {}) {
  const p = who[0].pos.clone().lerp(who[who.length - 1].pos, .5), h = who[0]; p.y = st.h(p.x, p.z, p.y + .6); who.forEach(a => { seen(a, 0); a.look = null; }); shot(cam, look, { fov: o.fov || 46, sway: 1.1 }); if (o.fade !== 0) yield* fade(0, .5); if (o.cap) place(...o.cap);
  yield* wait(o.lead ?? .9); st.fx.light(p.clone().add(V(0, 5, 0)), '#a8d8ff', 60, .3, 24); S.zap(p, .4); yield* wait(.28); bolt(st, p, o.sky || 26); loud(p); yield* wait(.09); who.forEach(a => seen(a, 1)); h.play('smash', { speed: .9 }); bolt(st, p, o.sky || 26, 3); crackle(st, p, 2.4); yield* wait(o.hold ?? 1.7); shot(null);
}
// and he leaves the same way
export function* leaving(st, who, cam, look, o = {}) {
  const h = who[0], p = h.pos.clone().lerp(who[who.length - 1].pos, .5); p.y = st.h(p.x, p.z, h.pos.y + .6); shot(cam, look, { fov: o.fov || 46, sway: 1.1 }); h.play('cast', { speed: .7 }); crackle(st, p, 1.6, 1.6); S.zap(p, .3); let u = 0; while (u < 1.05) { const dt = yield; u += dt; if (rnd() < dt * 16) st.fx.bolt(h.bone('hR').add(V(0, .3, 0)), p.clone().add(V(rnd(-1.6, 1.6), rnd(2.4, 4), rnd(-1.6, 1.6))), { w: .03, life: .14, col: '#a8d8ff', br: 0 }); }
  bolt(st, p, o.sky || 26); loud(p); yield* wait(.08); who.forEach(a => seen(a, 0)); crackle(st, p, 1.2); yield* wait(1.1); yield* fade(1, .5); shot(null);
}
// his way: a door that opens because he wants it to, and a ring left burning where it stood
export function* through(st, s, at, cam, look, o = {}) {
  const d = portal(st, at.clone().setY(at.y + 1.25), { r: 1.35, life: 1e9, dir: o.dir || V(0, 0, 1) }), l = new THREE.PointLight(VEYR, 0, 12, 1.4); l.position.copy(at).add(V(0, 1.4, .7)); st.add(l); S.portal(at); shot(cam, look, { fov: o.fov || 44, sway: 1 }); let u = 0; s.think = null; s.ghost = 1; const f = s.pos.clone(), y = Math.atan2(at.x - f.x, at.z - f.z);
  while (u < 3.1) { const dt = yield; u += dt; l.intensity = 26 * smooth(0, .5, u) * (1 - smooth(2.7, 3.1, u)); s.face(at, .12); if (u > .9) { const v = clamp((u - .9) / 1.7), q = Math.max(.01, f.distanceTo(at) / 1.7); if (v < 1) s.vel.set(Math.sin(y) * q, 0, Math.cos(y) * q); else if (s.g.visible) { s.vel.set(0, 0, 0); seen(s, 0); S.whoosh(at, .5); st.fx.light(at.clone().add(V(0, 1.3, 0)), VEYR, 60, .4, 12); d.life = d.t + .25; } } }
  brand(st, at, { r: 1.35 }); yield* wait(o.hold ?? 1.7); l.removeFromParent();
}
