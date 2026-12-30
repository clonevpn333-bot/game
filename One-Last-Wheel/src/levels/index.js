// The chapters, by name
import { sewer } from './sewer.js'; import { car } from './car.js'; import { park } from './park.js'; import { pier } from './pier.js'; import { bakery } from './bakery.js';
import { flood } from './flood.js'; import { under } from './under.js'; import { roofs } from './roofs.js'; import { factory } from './factory.js'; import { gutter } from './way.js'; import { home } from './home.js'; import { litter } from '../loose.js';
const w = f => () => { const L = f(); litter(L); return L; };
export const LEVELS = { sewer: w(sewer), park: w(park), car: w(car), pier: w(pier), bakery: w(bakery), flood: w(flood), under: w(under), roofs: w(roofs), factory: w(factory), gutter: w(gutter), home: w(home) };
