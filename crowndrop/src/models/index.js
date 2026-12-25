import { GUNS, PICKS, GLIDERS, ITEMS } from './items.js';
import { PIECES, FOL, ROCKS, PROPS } from './world.js';
export { PIECES, FOL, ROCKS, PROPS, GUNS, PICKS, GLIDERS, ITEMS };
export const REG = { ...GUNS, ...PICKS, ...GLIDERS, ...ITEMS, ...PIECES, ...FOL, ...ROCKS, ...Object.fromEntries(Object.entries(PROPS).map(([n, p]) => [n, p.f])) };
export const build = (n, q = 1) => { if (!REG[n]) throw Error('no model ' + n); return REG[n](q); };
