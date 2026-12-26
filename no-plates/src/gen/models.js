import { buildVela } from './velaParts.js';
import { buildRegent, buildKestrel, buildTern, buildMule } from './fleet.js';
export const models = { vela: buildVela, regent: buildRegent, kestrel: buildKestrel, tern: buildTern, mule: buildMule };

import { Mesh } from './mesh.js'; import { SPECS } from '../game/specs.js';
// number plates: a printed face on a thin backing, front and rear
export function plates(out, name) { const S = SPECS[name]; (S.plates || []).forEach(([y, z, d, w], i) => { const h = w / 2, x0 = (S.plateX || [0, 0])[i], id = i ? 'plateR' : 'plateF', m = new Mesh(id, 'plate'); m.keepUV = true; m.col = [.8, .8, .8]; const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => m.v(x0 + a * d * w / 2, y + b * h / 2, z, 0, 0, d, (a + 1) / 2, (b + 1) / 2)); m.q(...v); out.push(m); }); return out; }
