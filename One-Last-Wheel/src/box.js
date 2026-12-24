// A cardboard box from the dairy, open end down. The origin is the middle of the open end.
import * as THREE from 'three'; import { Geo } from './geo.js'; import { BOXS, card, shell, flapAt } from './box-geo.js'; import { toBuf } from './render/engine.js'; 
export { BOXS };
export function boxModel(E, o = {}) { const { w, d, h, f } = BOXS, G = new THREE.Group(), mk = fill => { const parts = {}, q = new THREE.Group(); fill(n => parts[n] ||= new Geo()); for (const n in parts) { const m = new THREE.Mesh(toBuf(parts[n]), (E.fast && 0) || E.mats[n]); m.material.side = THREE.DoubleSide; q.add(m); } return q; };
  G.add(mk(g => shell(g)));
  G.flaps = [0, 1, 2, 3].map(flapAt).map(([x, y, z, a, l], i) => { const q = new THREE.Group(), r = mk(g => card(g, l - .16, f, .14, p => [p[0], -p[1], p[2]], 7 + i)); q.position.set(x, y, z); q.rotation.y = a; q.add(r); G.add(q); return r; });
  // k 0 hanging straight down, 1 folded flat on the ground outside
  G.fold = k => G.flaps.forEach((r, i) => { r.rotation.x = -k * (Math.PI / 2 - .03) * (i > 1 ? .985 : 1); }); G.fold(0); return G; }
