// Opens the distilled person: body, faces, joints. Bake time only.
import fs from 'fs'; import zlib from 'zlib'; let H = null;
export function human() { if (H) return H; const b = zlib.brotliDecompressSync(fs.readFileSync(new URL('../../tools/data/human.bin', import.meta.url))), n = b.readUInt32LE(0), m = JSON.parse(b.subarray(4, 4 + n)), at = 4 + n + (4 - (4 + n) % 4) % 4, TY = { Int16Array, Uint8Array, Uint16Array }; H = { ...m }; for (const k in m.arrays) { const [t, o, l] = m.arrays[k], C = TY[t]; H[k] = new C(b.buffer.slice(b.byteOffset + at + o, b.byteOffset + at + o + l * C.BYTES_PER_ELEMENT)); } for (const k in H) if (/^(body|head)(P|\d)$/.test(k)) H[k] = Float64Array.from(H[k], v => v / 32767 * 2); return H; }

// height of the hairline above the eyes, by angle round the head from the face (radians)
const st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; export const hairline = a => { a = Math.abs(a); return .0655 + .006 * st(.18, .52, a) - .020 * st(.60, .90, a) - .070 * st(.88, 1.06, a) + .045 * st(1.17, 1.30, a) * (1 - st(1.60, 1.78, a)) - .062 * st(1.72, 2.35, a); };
// metres inside the hair, negative on bare skin; the ear keeps its own clearing
export const inHair = (x, y, z, ey) => { const a = Math.atan2(x, z - .036), e = (Math.hypot((z - .040) / .030, (y - ey + .022) / .044) - 1) * .035; return Math.min(y - ey - hairline(a), Math.abs(x) > .062 ? e : 1); };
