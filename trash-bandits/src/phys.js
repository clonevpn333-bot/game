import RAPIER from '@dimforge/rapier3d-compat';
import { THREE, v3, G } from './core.js';
export { RAPIER };
export const GR = { STATIC: 1, PLAYER: 2, ITEM: 4, VAN: 8, NPC: 16, GLASS: 32, HELD: 64, PROP: 128, CAR: 256, RAMP: 512 };
export const grp = (m, f = 0xffff) => (m << 16 | f) >>> 0;
export let W; export const ent = new Map();
export async function initPhys() { await RAPIER.init(); W = new RAPIER.World({ x: 0, y: -14, z: 0 }); W.timestep = 1 / 60; W.integrationParameters.numSolverIterations = 6; return W; }
export function solidBox(x0, y0, z0, x1, y1, z1, e, g = GR.STATIC, fr = .8) { const c = W.createCollider(RAPIER.ColliderDesc.cuboid(Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(fr).setRestitution(.05).setCollisionGroups(grp(g))); if (e) ent.set(c.handle, e); return c; }
export function drop(c) { if (c) { ent.delete(c.handle); W.removeCollider(c, true); } }
const ray = () => new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); const RY = { r: null };
export function cast(o, d, max, f = 0xffff, pred, body) { RY.r ??= ray(); RY.r.origin = { x: o.x, y: o.y, z: o.z }; RY.r.dir = { x: d.x, y: d.y, z: d.z }; const h = W.castRayAndGetNormal(RY.r, max, true, undefined, grp(0xffff, f), undefined, body, pred); if (!h) return null; const t = h.timeOfImpact; return { t, c: h.collider, e: ent.get(h.collider.handle), n: v3(h.normal.x, h.normal.y, h.normal.z), p: v3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) }; }
const _d = v3(); export function clear(a, b, f = GR.STATIC | GR.VAN | GR.CAR, body) { _d.subVectors(b, a); const l = _d.length(); if (l < .01) return true; _d.divideScalar(l); return !cast(a, _d, l - .02, f, undefined, body); }
export const bodyQ = (b, q) => { const r = b.rotation(); return q.set(r.x, r.y, r.z, r.w); }, bodyP = (b, p) => { const t = b.translation(); return p.set(t.x, t.y, t.z); };
