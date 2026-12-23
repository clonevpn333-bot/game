// Who is being filmed on this line, from where, and what the camera does about it.
// One entry for each line said in front of a camera. A line with 0 stays in the shot before it: the move goes on under the next voice.
// A place is [metres from the face, degrees round from straight in front, metres up]. s is whoever is speaking, o whoever they are speaking to, m between them.
const mv = (a, b, o = {}) => ({ a, b, ...o }), ang = 24;
const push = (d0, d1, o = {}) => mv([d0, o.g ?? ang, o.y ?? 0], [d1, (o.g ?? ang) * .55, o.y1 ?? o.y ?? 0], o);          // closer, because it matters
const pull = (d0, d1, o = {}) => mv([d0, o.g ?? 14, o.y ?? 0], [d1, (o.g ?? 14) * 1.5, (o.y ?? 0) + (o.up ?? .12)], o);      // away, because they are alone with it
const orb = (d, a, b, o = {}) => mv([d, a, o.y ?? -.02], [o.d1 ?? d * .94, b, o.y1 ?? o.y ?? -.02], o);                      // round them, because they are thinking
const loom = (d, o = {}) => mv([d, o.g ?? 26, -.62], [d * .8, (o.g ?? 26) * .6, -.5], { fov: [36, 32], ly: -.02, roll: [.012, .035], ...o });   // from below, because they have the power
const judge = (d, o = {}) => mv([d, o.g ?? 30, .8], [d * 1.18, (o.g ?? 30) * 1.3, 1.15], { fov: [36, 38], ...o });        // from above, because they have not
const over = (o = {}) => mv(['o', o.g ?? 13, .12], ['o', (o.g ?? 13) + 6, .07], { fov: [34, 30], by: 1, ...o });             // past somebody's shoulder
const pov = (o = {}) => mv([-.3, 0, .03], [-.42, 0, .03], { at: 'o', to: 's', tw: [-1, 0], fov: [40, 34], sw: 1.35, ...o });      // what the other one sees
const whip = (d, o = {}) => mv([d, o.g ?? 20, .02], [d * .9, (o.g ?? 20) * .8, .02], { from: 'o', tw: [.02, .2], sw: 1.5, ...o });  // thrown onto whoever just spoke
const snap = (d0, d1, o = {}) => mv([d0, o.g ?? 16, o.y ?? 0], [d1, (o.g ?? 16) * .8, o.y ?? 0], { T: .34, sw: 1.7, ...o });  // the camera is as shocked as they are
const dz = (d0, d1, o = {}) => mv([d0, o.g ?? 10, 0], [d1, o.g ?? 10, 0], { dz: o.f ?? 26, T: 3.2, ...o });                 // the room falls away and the face stays
const back = (d, o = {}) => mv([d, o.g ?? 158, .18], [d * .82, (o.g ?? 158) - 14, .1], { ly: .02, nf: 1, ...o });         // from behind them, at what they are looking at
const two = (d, a, b, o = {}) => mv([d, a, o.y ?? -.05], [o.d1 ?? d * .9, b, o.y1 ?? o.y ?? -.05], { at: 'm', nf: 1, fov: [40, 38], ly: -.12, ...o });
const then = (...q) => ({ cuts: q });                                                                                        // [seconds, shot] and the next
const react = (who, d0, d1, o = {}) => push(d0, d1, { at: who, ...o });                                                      // the one who has to hear it
export const CUE = {
  /* 8  the sky has shut over a world that is not there any more */
  '8.s2': mv([3.0, 34, .1], [.95, 10, -.02], { T: 9, fov: [38, 28] }), '8.s3': whip(1.5), '8.s4': pull(1.4, 2.6, { T: 6, up: .5 }), '8.c': 1, '8.d': 1,
  /* 9  two people at a desk working out that they are in the way */
  '9.a': 1, '9.b': 1, '9.c': 1, '9.d': push(1.7, 1.2), '9.f': orb(1.7, 40, 8, { T: 6 }), '9.i': pull(1.2, 1.7), '9.j': orb(1.8, 44, 16, { T: 5 }), '9.k': over(), '9.m': over({ g: 16 }), '9.n': pull(1.2, 2.4, { T: 5, up: .3 }),
  '9.o': push(1.9, 1.15, { T: 5.5 }), '9.p': orb(1.35, 34, 14, { T: 5 }), '9.q': over(), '9.r': 0,
  '9.t1': loom(1.9, { T: 4 }), '9.t2': over({ T: 4 }), '9.t3': two(2.4, 92, 74, { T: 4 }), '9.t4': push(1.6, 1.05, { T: 5, y: -.12 }), '9.t5': 0, '9.t7': loom(1.5), '9.t8': 1, '9.t9': push(1.5, 1.1), '9.t10': loom(1.35, { T: 5 }),
  '9.y7': orb(1.9, 48, 18, { T: 8 }), '9.y8': whip(1.5), '9.y9': push(1.6, 1.05), '9.y10': two(2.6, 100, 78, { T: 5 }), '9.y11': 1,
  /* 10  breakfast: everything at the height of the boy. The gate: they have not been asked in. The porch: one long look at two people deciding */
  '10.br1': push(1.5, 1.15, { y: -.05, T: 4 }), '10.br2': whip(1.3, { sw: 1 }), '10.br3': 1, '10.br4': over(), '10.br5': orb(1.35, 40, 20, { T: 4 }), '10.br6': push(1.6, 1.0, { T: 5 }), '10.br7': pov({ at: 'ardenholt', to: 's' }), '10.br8': two(2.0, 92, 80, { T: 4 }),
  '10.k1': two(3.1, 96, 78, { T: 6, y1: .05 }), '10.k1b': 1, '10.k2': loom(1.6), '10.k3': then([2.1, over()], [9, push(1.7, 1.25)]), '10.k9': 1, '10.k10': pull(1.25, 1.9, { T: 5 }), '10.k4': orb(1.5, 38, 6, { T: 7 }), '10.k11': push(1.9, .95, { T: 4.5, y: -.12, fov: [34, 26] }), '10.k12': react('silasveyr', 1.1, .82, { T: 5, y: -.08, fov: [30, 25] }), '10.k5': dz(1.1, 2.0, { f: 30 }), '10.k6': over(),
  '10.k13': two(3.4, 76, 98, { T: 8, d1: 2.6 }), '10.k14': 0, '10.k15': whip(1.5), '10.k7': loom(1.5, { T: 4 }), '10.k8': over({ T: 6 }), '10.k16': push(1.25, .9, { T: 3 }), '10.k17': pull(1.15, 1.8, { T: 5 }),
  '10.a': two(2.5, 84, 100, { T: 11, d1: 1.7 }), '10.b': 0, '10.c': 0, '10.p1': over({ T: 5 }), '10.p2': push(1.7, 1.1, { T: 5 }), '10.p3': orb(1.2, 30, 8, { T: 4 }), '10.p4': push(1.2, .85, { T: 7, fov: [32, 27] }), '10.p5': 0,
  '10.g1': two(3.0, 70, 92, { T: 5 }), '10.g2b': over(), '10.g3': loom(1.5), '10.g4': push(1.4, 1.1), '10.g5': push(1.25, .8, { T: 4, y: -.16, fov: [30, 25], sw: .6 }),
  /* 11  a door that five people are standing behind. It opens like a raid and ends like a list */
  '11.t2': 1, '11.j1': 1, '11.j2': pov({ at: 'anyamarr', to: 's' }), '11.j3': snap(1.9, 1.05), '11.j4': mv([1.75, 12, .42], [1.6, 9, .38], { from: 'o', tw: [.02, .2], sw: 1.5, ly: .02 }), '11.j5': orb(2.3, -38, 26, { T: 5, sw: 1.3 }), '11.i1': then([2.6, orb(1.8, 30, 6, { at: 'kellanfrost' })], [2.4, orb(1.7, -26, 4, { at: 'anyamarr' })], [9, orb(1.7, 34, 10, { at: 'sorenfenn' })]), '11.i2': loom(1.6), '11.i3': push(1.5, 1.05), '11.i4': mv([1.6, 28, 0], [3.6, 40, 1.0], { T: 6.5, fov: [34, 46] }),
  '11.d2': loom(1.9, { T: 6.5, sw: 1.4 }), '11.d3': snap(1.8, 1.25), '11.d4': orb(1.8, 44, 6, { T: 6.5 }), '11.d5': push(1.8, 1.1, { T: 5 }), '11.r1': mv([3.4, 24, -.5], [1.7, 14, -.42], { T: 3, fov: [38, 32], roll: [0, .03] }), '11.r2': whip(1.7), '11.r3': then([4.4, push(2.0, 1.4, { y: -.25, T: 5, fl: 1 })], [9, push(1.3, 1.05, { T: 5, g: -44, y: .08, fov: [30, 26] })]), '11.r4': over(),
  '11.l1': push(1.8, 1.5, { T: 3 }), '11.l2': 0, '11.l3': pull(1.1, 2.6, { T: 5, up: .3 }),
  /* 12  he has every right to say no */
  '12.a': loom(2.0, { T: 5 }), '12.b': 1, '12.q1': 1, '12.q2': 1, '12.q3': push(1.7, 1.05, { T: 5.5 }), '12.q4': loom(1.7, { T: 3.5 }), '12.q5': over(), '12.q6': two(3.4, 100, 82, { T: 4, y1: .3 }),
  /* 14  everybody at the front of the house is frightened */
  '14.q1': 1, '14.a': then([2.6, snap(2.4, 1.35, { y: -.2 })], [2.6, orb(1.35, 34, -10, { sw: 1.8, T: 3 })], [9, push(1.1, .82, { T: 3, sw: 1.8, fov: [32, 27] })]), '14.b': 1, '14.c': snap(2.2, 1.0, { sw: 2 }), '14.q2': over({ T: 4 }), '14.q3': push(1.15, .85, { sw: 1.6 }),
  /* 17  a man and his brother. The camera keeps its distance and then cannot */
  '17.h2': 1, '17.i': 1, '17.j': pull(1.6, 2.6, { T: 5 }), '17.k': 1, '17.l1': 1, '17.l2': 1, '17.l3': 1,
  /* 18  a dead man's voice coming out of a man who is not there. It is Arden we watch */
  '18.s1': 1, '18.s2': then([4.6, react('ardenholt', 1.7, 1.15, { T: 5 })], [9, react('ardenholt', 1.35, 1.1, { T: 7, y: .14, g: 40, fov: [30, 24], sw: .7 })]), '18.g2': 1, '18.s3': 1, '18.s4': 1, '18.s5': 1, '18.s6': 1, '18.k': push(1.3, .9), '18.l': mv([4.4, 20, .1], [2.4, 8, 0], { T: 3.4, fov: [30, 24], sw: .5, to: 's' }),
  /* 19  neither of them is sure of the other yet */
  '19.a': loom(1.8), '19.b': push(1.8, .95, { T: 3.2, sw: .5, fov: [32, 26] }), '19.f': orb(1.9, 48, 14, { T: 5 }), '19.b1': push(1.7, 1.1, { T: 6 }), '19.b2': over(), '19.b3': 1, '19.g': then([2.6, snap(1.8, 1.1)], [9, push(1.0, .8, { T: 3, sw: 1.4 })]), '19.h': whip(1.4), '19.i': then([3.2, orb(1.4, 24, 4, { T: 4, sw: 1.4 })], [9, dz(1.0, 2.0, { f: 30, T: 2.6 })]), '19.w1': snap(1.6, .95, { sw: 2 }), '19.w2': orb(1.15, 14, 40, { at: 'ardenholt', T: 4.5, sw: 1.6 }), '19.w3': snap(1.3, .75, { sw: 2.2 }), '19.w4': pull(1.0, 2.6, { T: 4, up: .5 }), '19.j': loom(1.4, { T: 4 }),
  /* 20  the last time those two are friends */
  '20.p1': 1, '20.p2': 1, '20.p3': 1, '20.p4': push(1.6, 1.05, { T: 4 }), '20.p5': push(1.6, .8, { T: 5, y: -.14, fov: [32, 25], sw: .5 }), '20.p6': 1,
  /* 22, 23x  after it is over */
  '22.i': 1, '23x.f': 1, '23x.g': push(1.8, 1.2, { T: 3 }), '23x.h': judge(1.2, { T: 3 }), '23x.i': pov({ at: 'lioholt', to: 's' }), '23x.j': push(1.1, .8, { T: 6, fov: [31, 27], sw: .6 }), '23x.k': over(), '23x.l': orb(1.3, 24, 44, { T: 4 }), '23x.m': 1,
  /* 25, 26  the ones who stay */
  '25.f': 1, '25.g': whip(1.6), '25.g2': 1, '25.h': pull(.95, 2.0, { T: 5, up: .35, sw: .7 }), '25.k1': snap(1.8, 1.1), '25.k2': 0, '25.k3': 1,
  '26.j2': 1, '26.j3': react('tallisgrey', 1.05, .8, { T: 5 }), '26.j4': 0, '26.d': push(.95, .72, { fov: [30, 26], sw: .6 }),
  /* 27  what is left of the map */
  '27.c': 1, '27.d': push(1.4, 1.0), '27.e': orb(1.3, 34, 4, { T: 5, sw: .6 }), '27.f': loom(1.8), '27.g': push(1.6, .9, { T: 6 }),
  /* 28  outside his front door */
  '28.p1': two(3.0, 72, 96, { T: 4 }), '28.p2': then([3.4, push(1.8, 1.3, { T: 4 })], [9, orb(1.3, 14, 38, { T: 5 })]), '28.p3': loom(1.5), '28.p4': 1, '28.p5': 1, '28.p6': push(1.7, 1.05, { T: 4.5 }), '28.p7': loom(1.7, { T: 3 }), '28.f': 1, '28.h': 1, '28.i': 1, '28.j': 1,
  /* 30  the quietest thing anybody says all day */
  '30.a': push(1.9, 1.15, { T: 5, sw: .5 }), '30.b': 1,
  /* 32  the first of them have not come out */
  '32.o1': orb(2.2, 44, 10, { T: 5 }), '32.o2': mv([1.7, 10, .42], [1.5, 8, .38], { from: 'o', tw: [.02, .2], sw: 1.5, ly: .02 }), '32.o3': push(1.6, .95, { T: 4, sw: 1.4 }), '32.o4': loom(1.7), '32.o5': then([1.7, snap(1.7, 1.2)], [9, pull(1.1, 1.7, { T: 3 })]),
  /* 36  Iris in the room with the glass. He does not raise his voice */
  '36.q1': 1, '36.q2': 1, '36.q3': 1, '36.g': 1, '36.g1': then([4.2, mv([8.5, 10, -.3], [6.2, 6, -.35], { T: 5, fov: [30, 26], sw: .5 })], [9, loom(1.6, { T: 6, sw: .5 })]), '36.g2': then([4.4, orb(1.45, 40, 6, { T: 6, sw: .5, y: -.12 })], [9, react('irisfenn', 1.3, .9, { T: 5 })]), '36.g3': push(1.2, .82, { T: 5, y: -.1, sw: .4, fov: [30, 25] }), '36.g4': push(1.2, .85, { sw: 1.2 }), '36.g5': 1, '36.h': push(1.5, 1.0, { T: 6, y: -.1, sw: .4 }), '36.i': react('irisfenn', 1.0, .8, { T: 4 }),
  /* 41  the roof. Two fathers. The lens gets longer and the space between them gets smaller, until he says what he wants */
  '41.a': 1, '41.b': push(1.6, 1.1, { T: 3.5 }), '41.c': loom(1.7, { T: 4, sw: .5 }), '41.g': 1, '41.m1': orb(1.8, 44, 12, { T: 8, sw: .7 }), '41.m2': over({ fov: [30, 27] }), '41.m3': push(1.5, .95, { T: 6, y: -.1, sw: .5 }), '41.h1': push(1.6, .85, { T: 8, sw: .6, fov: [34, 27] }), '41.m4': over({ g: 16, T: 5, fov: [30, 26] }), '41.h2': loom(1.5, { T: 6, sw: .7 }), '41.h3': push(1.15, .9, { sw: .4 }), '41.h3b': then([4.2, orb(1.3, 26, -6, { T: 6, y: -.1, sw: .4 })], [9, react('ardenholtfield', 1.1, .72, { T: 2.6, fov: [32, 25] })]),
  '41.h4': snap(2.2, 1.15, { sw: 1.6 }), '41.h5': push(1.15, .85, { T: 5, y: -.34, ly: -.01, sw: 1.2, fov: [31, 26] }), '41.h6': 1, '41.h7': then([3.0, over({ fov: [30, 27] })], [9, push(1.05, .75, { T: 4, y: -.08, sw: .4, fov: [29, 24] })]), '41.h8': orb(1.4, 34, 8, { T: 6, sw: .5 }), '41.h9': mv([1.0, 12, -.36], [1.9, 14, -.2], { dz: 31, T: 3.2, ly: -.01 }), '41.h10': 1, '41.m5': push(1.3, 1.0, { T: 5, sw: .4 }), '41.m6': push(.98, .66, { T: 8, sw: .3, fov: [28, 24] }),
};
