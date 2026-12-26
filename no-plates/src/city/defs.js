// What a road is made of, shared by the planner, the physics and the renderer. Metres, metres per second.
// half: kerb to centre. walk: pavement. lanes: each way. v: what traffic does. rail: 0 none, 1 parapet on drops, 2 always a barrier. lamp: spacing, height, kind
export const CLS = {
  hw: { half: 13.2, walk: 0, lanes: 3, v: 29, rail: 2, med: 1, lamp: [46, 12, 0], grade: .06 },
  hs: { half: 8.4, walk: 0, lanes: 2, v: 24, rail: 2, med: 1, lamp: [42, 11, 0], grade: .075 },
  rp: { half: 4.3, walk: 0, lanes: 1, one: 1, v: 17, rail: 2, lamp: [44, 9, 0], grade: .1 },
  av: { half: 8.2, walk: 3.6, lanes: 2, v: 15.5, rail: 1, lamp: [34, 9, 1], grade: .085 },
  st: { half: 5.5, walk: 2.7, lanes: 1, v: 12, rail: 1, lamp: [32, 7.6, 1], grade: .1 },
  al: { half: 3.0, walk: 0, lanes: 1, v: 7, rail: 0, lamp: [40, 5.2, 1], grade: .12 },
  mt: { half: 4.7, walk: 0, lanes: 1, v: 14, rail: 1, lamp: [58, 7, 1], grade: .115 },
  yd: { half: 7.2, walk: 0, lanes: 1, v: 12, rail: 1, lamp: [48, 13, 0], grade: .08 },
  bw: { half: 4.2, walk: 0, lanes: 0, v: 7, rail: 0, lamp: [22, 4.4, 1], grade: .1 },
  dr: { half: 10.5, walk: 0, lanes: 0, v: 16, rail: 0, side: 8.5, lamp: null, grade: .05 },
  pp: { half: 4.6, walk: 0, lanes: 0, v: 14, rail: 0, lamp: [26, 4.4, 0], grade: .07 } };
export const KEYS = Object.keys(CLS), DIST = ['beach', 'old', 'down', 'hill', 'ind', 'port'], NAMES = { beach: 'Marisol Beach', old: 'Old Town', down: 'Downtown', hill: 'Crest Hills', ind: 'Foundry Flats', port: 'Port Atlas', east: 'East Flats' };
export const CURB = .13, VERGE = 2.6, GRID = { x0: -760, z0: -3200, s: 8, nx: 481, nz: 801 }, SEA = -1.95, BLK = { x0: -84, z0: -62, x1: 80, z1: 60 };
export const inBlock = (x, z, m = 0) => x > BLK.x0 - m && x < BLK.x1 + m && z > BLK.z0 - m && z < BLK.z1 + m;
// ---- coast (sea outside), the slips cut into the quay, and the island
export const LANDP = [[-600, -3400], [-500, -2900], [-420, -2500], [-300, -2250], [-340, -1900], [-300, -1600], [-240, -1300], [-190, -1050], [-235, -800], [-238, -560], [-200, -380], [-135, -180], [-94, -70], [-94, 70], [-120, 200], [-170, 400], [-232, 600], [-205, 860], [-70, 1090], [90, 1230], [260, 1350], [340, 1430], [340, 1880], [1690, 1880], [1760, 1760], [2200, 1800], [2800, 1870], [3400, 1950], [3400, -3400]];
export const SLIPR = [[640, 1575, 765, 1960], [1075, 1625, 1205, 1960]], ISLEP = [[500, 2560], [620, 2450], [900, 2420], [1300, 2430], [1650, 2420], [1810, 2560], [1830, 2760], [1680, 2920], [1200, 2960], [760, 2950], [520, 2830]];
export const QUAYP = [[340, 1430], [340, 1880], [640, 1880], [640, 1575], [765, 1575], [765, 1880], [1075, 1880], [1075, 1625], [1205, 1625], [1205, 1880], [1690, 1880], [1760, 1760], [1760, 1390], [340, 1390]];
export function unpackLots(u) { const b = u.byteOffset % 2 ? u.slice() : u, A = new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), n = A.length / 9, O = []; for (let i = 0; i < n; i++) { const g = k => A[k * n + i]; O.push({ i, x: g(0) / 9, z: g(1) / 9, y: g(2) / 100, w: g(3) / 100, d: g(4) / 100, h: g(5) / 50, yaw: g(6) / 10000, seed: g(7) + 32768, kind: g(8) }); } return O; }
export const KIND = { office: 0, condo: 1, deco: 2, slab: 3, shop: 4, house: 5, villa: 6, shed: 7, hotel: 8, park: 9, frame: 10, plant: 11, box: 12, tank: 13, lot: 14, crane: 15, ship: 16, tower: 17, silo: 18, pool: 19, wheel: 20, letters: 21, billboard: 22, mast: 23 };
// district by position, with ragged borders
export function district(x, z) { const w = Math.sin(x * .011 + z * .004) * 26 + Math.sin(z * .013) * 22; if (z > 1385) return 'port'; if (z < -1190 + w * .6) return x < -60 && z > -1700 ? 'beach' : 'hill'; if (x > 1480) return z > 60 ? 'ind' : 'east'; if (z < 60 + w * .5) return x < 270 + w ? 'beach' : 'down'; if (x > 862 + w * .3) return 'ind'; return x < -60 - z * .02 + w * .3 ? 'beach' : 'old'; }
