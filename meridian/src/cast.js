// Revision 8 cast with Meridian display names.
import { PEOPLE } from './people.js';
import { Actor } from './rig.js';
export const CAST = PEOPLE;
// Not one of the fifty-three, and not on any list. The face is the face; nothing else about them is his.
const EXTRA = { survivor: { ...PEOPLE.silasveyrunmasked, name: '', sh: 1.02, ch: 1.02, wa: .98, ar: 1, lg: 1, H: 1.02, stand: 'idle', loose: 1, glove: 0 } };
export function make(id, stage) { const P = PEOPLE[id] || EXTRA[id]; if (!P) throw Error('cast ' + id); const a = new Actor(Object.assign({ id }, P)); a.stage = stage; return a; }
