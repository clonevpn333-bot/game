// The car going over the edge, worked out rather than drawn: a rigid body in the plane of the fall, the lip of the pier, wheels, water that carries it and then fills it.
// u runs out to sea from the lip, y up; a is how far the nose is down. Car space: z towards the nose, y up from the ground.
import { sat } from './math.js';
export const LIP = 12.5, PAN = 4.5, CG = [13.8, 13], REAR = -33.5, WR = 8.2, SEA = -30, REST = .100;
// where the car's own origin is when its floor rests on the lip at angle a, slid out by s
export const seat = (a, s = 0) => { const z = -(LIP - s), y = -PAN, c = Math.cos(a), n = Math.sin(a); return { u: z * c + y * n, y: -z * n + y * c, a }; };
let memo; export function plunge() { if (memo) return memo; const G = 165, K = 860, c0 = seat(REST + .10), R = (a, z, y) => [z * Math.cos(a) + y * Math.sin(a), -z * Math.sin(a) + y * Math.cos(a)]; const o = R(c0.a, ...CG); let x = c0.u + o[0], y = c0.y + o[1], a = c0.a, vx = 0, vy = 0, w = .10, touch = -1, flood = 0; const dt = 1 / 960, fr = [], ev = [], wet = Array(11).fill(0); let t = 0;
  for (let i = 0; t < 15; i++, t += dt) { const c = Math.cos(a), s = Math.sin(a), e = [c, -s], n = [s, c]; let fx = 0, fy = -G, tq = 0; const push = (px, py, f, g) => { fx += f; fy += g; tq += -(px * g - py * f) / K; }, vel = (px, py) => [vx + w * py, vy - w * px];
    // the lip under the floor
    { const p = -x * e[0] - y * e[1], q = -x * n[0] - y * n[1], bot = PAN - CG[1], pen = q - bot; if (pen > 0 && pen < 9 && p > -66 && p < 42) { const v = vel(-x, -y), vn = v[0] * n[0] + v[1] * n[1], ve = v[0] * e[0] + v[1] * e[1], N = Math.max(0, pen * 5200 - vn * 60), mu = .30 * N * Math.max(-1, Math.min(1, ve * .6)); push(-x, -y, n[0] * N - e[0] * mu, n[1] * N - e[1] * mu); } }
    // back wheels on the boards
    { const r = R(a, REAR - CG[0], WR - CG[1]), px = x + r[0], py = y + r[1], pen = WR - py; if (px < 0 && pen > 0 && pen < 7) { const v = vel(r[0], r[1] - WR), N = Math.max(0, pen * 1800 - v[1] * 40); push(r[0], r[1] - WR, -Math.max(-1, Math.min(1, v[0] * .5)) * N * .12, N); } }
    // the sea, felt at eleven places along the floor
    let sub = 0; for (let k = 0; k < 11; k++) { const z = -54 + k * 10.8, b = R(a, z - CG[0], 5 - CG[1]), m = R(a, z - CG[0], 15 - CG[1]), f = sat((SEA - (y + b[1])) / 21); if (f <= 0) { if (y + b[1] > SEA + 3) wet[k] = 0; continue; } sub += f / 11; const v = vel(...m), vn = v[0] * n[0] + v[1] * n[1], ve = v[0] * e[0] + v[1] * e[1]; if (!wet[k]) { wet[k] = 1; if (touch < 0) touch = t; ev.push({ t, u: x + b[0], v: Math.hypot(v[0], v[1]), k, z }); } const fill = flood * (1 + .55 * (z / 54)), B = G * 1.85 * (1 - Math.min(.80, fill)) * f / 11, dn = -vn * (2.2 + .05 * Math.abs(vn)) * f / 11 * 1.6, de = -ve * (.9 + .012 * Math.abs(ve)) * f / 11 * 1.4; push(m[0], m[1], n[0] * dn + e[0] * de, B + n[1] * dn + e[1] * de); }
    if (touch >= 0) flood += dt * .085 * (.4 + sub); tq -= w * (.05 + sub * 1.1); vx += fx * dt; vy += fy * dt; w += tq * dt; x += vx * dt; y += vy * dt; a += w * dt;
    if (i % 16 === 0) { const q = R(a, -CG[0], -CG[1]); fr.push({ u: x + q[0], y: y + q[1], a, sub }); } }
  return memo = { fr, ev, touch, at: t => { const i = Math.min(fr.length - 1.001, Math.max(0, t * 60)), k = Math.floor(i), f = i - k, A = fr[k], B = fr[k + 1]; return { u: A.u + (B.u - A.u) * f, y: A.y + (B.y - A.y) * f, a: A.a + (B.a - A.a) * f, sub: A.sub }; } }; }
