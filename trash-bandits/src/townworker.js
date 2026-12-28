import { drawSection, farSection, initTown } from './town.js';
initTown(); self.onmessage = e => { const { i, far } = e.data, out = far ? farSection(i) : drawSection(i), tr = []; for (const k of ['g', 'd']) if (out[k]) for (const q in out[k]) tr.push(out[k][q].buffer); self.postMessage({ i, far, ...out }, tr); };
