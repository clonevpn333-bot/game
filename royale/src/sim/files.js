// Read just the facts (boxes, chests, loot spots) out of the model files, outside a browser.
import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib';
export const facts = f => { const b = gunzipSync(readFileSync(new URL('../../' + f, import.meta.url))), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)); return Object.fromEntries(h.items.map(i => [i.name, i.meta])); };
