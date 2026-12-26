// Places every building: node tools/city-lots.mjs (after city-map)
import fs from 'fs'; import zlib from 'zlib'; import { unpack } from '../src/city/net.js'; import { lots, packLots } from '../src/city/lots.js'; import { TOWN } from '../src/city/streets/index.js';
const t = Date.now(), N = unpack(new Uint8Array(fs.readFileSync('assets/city.bin'))), O = lots(N, (...a) => console.log(...a), TOWN), b = packLots(O); fs.writeFileSync('assets/lots.bin', b); console.log('lots', b.length, zlib.gzipSync(b, { level: 9 }).length, Date.now() - t, 'ms');
