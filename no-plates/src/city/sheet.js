// Where every painted thing sits on the city's one sign sheet (2048 by 4096). Shared by the mesh builder and the painter.
import { SIGNS, TUBE } from './shop.js';
export const SW = 2048, SH = 4096, ROWH = 64;
export const zone = n => Math.min(500, 40 + n.length * 29); // how much of a name's cell the lettering takes
// pixel box of a cell: x, y from the top, w, h
export function cell(id) { if (id < 160) return [(id % 4) * 512, (id >> 2) * ROWH, 512, ROWH]; if (id < 320) return [(id - 300) * 128, 2560, 128, 128]; if (id < 330) { const k = id - 320; return [(k % 3) * 682, 2688 + Math.floor(k / 3) * 238, 682, 238]; } if (id < 340) { const k = id - 330; return [(k & 1) * 1024, 3164 + (k >> 1) * 229, 1024, 229]; } const k = id - 340; return [(k % 8) * 256, 3622 + Math.floor(k / 8) * 158, 256, 158]; }
// what a face w by h metres shows of it: uv box, true size, colour. m: 0 painted board, 1 light box, 2 tube, 3 cut letters
export function fit(id, w, h, m) { const c = cell(id); let x0 = c[0], x1 = c[0] + c[2], col = [255, 255, 255]; if (id < 160) { const s = SIGNS[id], z = zone(s.n), px = w / h * ROWH; let q = z; if (m > 1) { if (px >= z) w = z * h / ROWH; else h = w * ROWH / z; col = m === 3 && s.f % 2 ? [255, 246, 228] : TUBE[s.tube].map(v => Math.round(Math.sqrt(v) * 255)); } else q = Math.max(z * .82, Math.min(512, px)); const mid = c[0] + 256; x0 = mid - q / 2; x1 = mid + q / 2; } const e = .75; return { u0: (x0 + e) / SW, u1: (x1 - e) / SW, v0: 1 - (c[1] + c[3] - e) / SH, v1: 1 - (c[1] + e) / SH, w, h, col }; }
