// The facts the rules need (boxes, chests, loot spots), straight from the shapes, outside a browser.
import { JOBS, meta } from '../make/jobs.js';
export const facts = () => Object.fromEntries(JOBS.filter(j => j[0] === 'h' || j[0] === 'p').map(j => { const [s, n] = j.split(':'); return [s === 'h' ? 'h:' + n : n, meta(s, n)]; }));
