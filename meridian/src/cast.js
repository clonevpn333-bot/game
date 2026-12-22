// Revision 8 cast with Meridian display names.
import { PEOPLE } from './people.js';
import { Actor } from './rig.js';
export const CAST = PEOPLE;
export function make(id, stage) { if (!PEOPLE[id]) throw Error('cast ' + id); const a = new Actor(Object.assign({ id }, PEOPLE[id])); a.stage = stage; return a; }
