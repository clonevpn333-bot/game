// Revision 8 cast with Meridian display names.
import { PEOPLE } from './people.js';
import { Actor } from './rig.js';
export const CAST = PEOPLE;
// Not one of the fifty-three, and not on any list. The face is the face; nothing else about them is his.
const EXTRA = { silasveyrroof: { ...PEOPLE.silasveyr, stand: 'idle' }, survivor: { ...PEOPLE.silasveyrunmasked, name: '', sh: 1.02, ch: 1.02, wa: .98, ar: 1, lg: 1, H: 1.02, stand: 'idle', loose: 1, glove: 0 }, town1: { ...PEOPLE.anyamarr, name: '', face: { ...PEOPLE.anyamarr.face, skin: '#8d6248', hairC: '#1d1512', lip: '#7a4038', iris: '#3a2616' }, hair: { style: 'bun', c: '#2a1d18', t: .009 }, stand: 'idle', loose: .9 }, town2: { ...PEOPLE.eliasorr, name: '', sh: 1.05, ch: 1.1, wa: 1.12, stand: 'idle', face: { ...PEOPLE.eliasorr.face, skin: '#c98f70', hairC: '#cfc8bd', browC: '#a9a298' }, hair: { style: 'short', c: '#cfc8bd', t: .006, front: .006 }, loose: .9 }, townkid: { ...PEOPLE.lioholt, name: '', H: .6, face: { ...PEOPLE.lioholt.face, skin: '#7c5238', iris: '#2c1a10', hairC: '#17100c', freck: 0 }, hair: { style: 'curls', c: '#17100c', t: .006, cs: .8 } } };
export function make(id, stage) { const P = PEOPLE[id] || EXTRA[id]; if (!P) throw Error('cast ' + id); const a = new Actor(Object.assign({ id }, P)); a.stage = stage; return a; }
