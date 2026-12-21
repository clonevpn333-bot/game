// The cast. Reference photos set posture, colour and mood; faces, cuts and emblems are this game's own.
import { PEOPLE } from './people.js';
import { Actor } from './rig.js';
export const CAST = PEOPLE;
export function make(id, stage) { if (!PEOPLE[id]) throw Error('cast ' + id); const a = new Actor(Object.assign({ id }, PEOPLE[id])); a.stage = stage; return a; }
