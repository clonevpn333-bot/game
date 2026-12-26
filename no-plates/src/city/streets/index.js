// Every written street in the city. Used once, at build time.
import heron from './heron.js'; import down from './down.js'; import olde from './olde.js'; import shore from './shore.js'; import works from './works.js';
export const TOWN = { ...heron, ...down, ...olde, ...shore, ...works };
