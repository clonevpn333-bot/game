// Revision 8 cast with Meridian display names.
import { PEOPLE } from './people.js';
import { Actor } from './rig.js';
export const CAST = PEOPLE;
// Not one of the fifty-three, and not on any list. The face is the face; nothing else about them is his.
const EXTRA = { silasveyrroof: { ...PEOPLE.silasveyr, stand: 'idle' }, survivor: { ...PEOPLE.silasveyrunmasked, name: '', sh: 1.02, ch: 1.02, wa: .98, ar: 1, lg: 1, H: 1.02, stand: 'idle', loose: 1, glove: 0 }, town1: { ...PEOPLE.anyamarr, name: '', face: { ...PEOPLE.anyamarr.face, skin: '#8d6248', hairC: '#1d1512', lip: '#7a4038', iris: '#3a2616' }, hair: { style: 'bun', c: '#2a1d18', t: .009 }, stand: 'idle', loose: .9 }, town2: { ...PEOPLE.eliasorr, name: '', sh: 1.05, ch: 1.1, wa: 1.12, stand: 'idle', face: { ...PEOPLE.eliasorr.face, skin: '#c98f70', hairC: '#cfc8bd', browC: '#a9a298' }, hair: { style: 'short', c: '#cfc8bd', t: .006, front: .006 }, loose: .9 }, townkid: { ...PEOPLE.lioholt, name: '', H: .6, face: { ...PEOPLE.lioholt.face, skin: '#7c5238', iris: '#2c1a10', hairC: '#17100c', freck: 0 }, hair: { style: 'curls', c: '#17100c', t: .006, cs: .8 } },
  town3: { ...PEOPLE.eliasorr, name: '', sh: 1.1, ch: 1.12, wa: 1.02, H: 1.05, stand: 'idle', face: { ...PEOPLE.eliasorr.face, skin: '#6f4630', age: .35, hairC: '#17100c', browC: '#17100c', beard: '#1c1410' }, hair: { style: 'short', c: '#17100c', t: .006, front: .004 }, loose: .8 },
  town4: { ...PEOPLE.anyamarr, name: '', sh: .92, ch: 1, wa: 1.06, hi: 1.1, H: .92, stand: 'idle', face: { ...PEOPLE.anyamarr.face, skin: '#d8b49c', age: .85, hairC: '#c9c4bb', browC: '#a9a298', lip: '#9a5a50' }, hair: { style: 'bun', c: '#cfcac0', t: .009 }, loose: .8 },
  town5: { ...PEOPLE.miraholt, name: '', H: .97, stand: 'idle', face: { ...PEOPLE.miraholt.face, skin: '#b98a68', hairC: '#0f0c0b', browC: '#14100e', lip: '#8f4a40', iris: '#2c1a10', squint: 0 }, hair: { style: 'long', c: '#15110f', t: .009, front: .01 }, loose: .8 },
  townkid2: { ...PEOPLE.lioholt, name: '', H: .55, face: { ...PEOPLE.lioholt.face, skin: '#c98f70', iris: '#4a3626', hairC: '#3a241a', freck: 0 }, hair: { style: 'bob', c: '#3a241a', t: .009, front: .014, long: .06 } },
  hollisfirst: { ...PEOPLE.holliscrag, face: { ...PEOPLE.holliscrag.face, skin: '#3b3e45' } }, irisfirst: { ...PEOPLE.irisfennnight }, cantorpale: { ...PEOPLE.cantor, stand: 'idle' } };
EXTRA.town6 = { ...EXTRA.town1, H: 1.02, sh: .96, face: { ...EXTRA.town1.face, skin: '#e0b79c', hairC: '#8a4a26', browC: '#6a3a20', lip: '#b0685c', iris: '#4d6a5a' }, hair: { style: 'long', c: '#8a4a26', t: .009, front: .01 } };
EXTRA.town7 = { ...EXTRA.town3, H: .98, sh: 1, ch: 1.04, face: { ...EXTRA.town3.face, skin: '#c08a66', hairC: '#2a1d18', browC: '#2a1d18', beard: 0, age: .2 }, hair: { style: 'curls', c: '#2a1d18', t: .008, cs: .8 } };
EXTRA.town8 = { ...EXTRA.town5, H: .99, face: { ...EXTRA.town5.face, skin: '#5d3b29', hairC: '#120d0b', browC: '#120d0b', lip: '#7a3f36' }, hair: { style: 'bun', c: '#120d0b', t: .01 } };
EXTRA.town9 = { ...EXTRA.town2, H: 1.04, wa: 1, ch: 1.04, face: { ...EXTRA.town2.face, skin: '#8a5a40', hairC: '#1b1310', browC: '#1b1310', age: .25 }, hair: { style: 'short', c: '#1b1310', t: .008, front: .008 } };
// the same people in the clothes of the first morning
for (const k of ['town1', 'town2', 'town3', 'town4', 'town5', 'townkid', 'townkid2']) EXTRA[k + 'w'] = EXTRA[k];
EXTRA.sorenfennfirst = { ...PEOPLE.sorenfenn, stand: 'idle', loose: .5 }; EXTRA.ashcalderfirst = { ...PEOPLE.ashcalder, stand: 'idle' };
Object.assign(EXTRA.irisfirst, { stand: 'proud', face: { ...PEOPLE.irisfennnight.face, skin: '#c8a08e', brow: .75, browA: .34, squint: .32, eye: 1.0, jaw: .68, cheek: 1.25, lip: '#5a1f28', hairC: '#8a6a3c', iris: '#7fa0b4' }, hair: { style: 'bun', c: '#b98f52', t: .007 } });
export function make(id, stage) { const P = PEOPLE[id] || EXTRA[id]; if (!P) throw Error('cast ' + id); const a = new Actor(Object.assign({ id }, P)); a.stage = stage; return a; }
