// Who trades where. One list drives the sign, the colours of the shopfront, what is behind the glass, the light that comes out and whether anyone is in.
import { h2 } from './struct.js';
// art: which interior is drawn behind the glass. out: what stands on the pavement. late: chance of being open at this hour
export const ART = ['market', 'cafe', 'diner', 'bar', 'laundry', 'barber', 'clothes', 'pharmacy', 'pawn', 'records', 'florist', 'office', 'vacant', 'lobby'];
const T = (art, late, sg, out, warm, names) => ({ art: ART.indexOf(art), late, sg, out, warm, names });
// sg: allowed sign styles. 0 painted board, 1 light box, 2 tube, 3 channel letters
export const TYPES = [
  T('market', .8, [1, 0], 'fruit', 1, ['Bodega Elisa', 'La Palma Market', 'Sol Grocery', '7 Mares Mini Mart', 'Corner Fresh', 'El Mango', 'Three Pines Food', 'Quik Isle']),
  T('market', .85, [2, 1], 'crate', 1, ['Harbor Liquor', 'Night Owl Spirits', 'Anchor Wine', 'Tidewater Liquor', 'El Barril']),
  T('cafe', .6, [0, 2], 'table', 0, ['Cafe Rosa', 'Panaderia Luz', 'Ventanita', 'Cortado Club', 'Dulce Ana', 'Second Cup', 'Pan y Mar']),
  T('diner', .65, [2, 1], 'table', 0, ['Big Lou Diner', 'Noodle Harbor', 'Pho Nine', 'Casa Marlin', 'La Lechonera', 'Slice Island', 'Taqueria Sur', 'The Grouper', 'El Fogon']),
  T('bar', .9, [2], 'rope', 0, ['The Low Tide', 'Bar Nacar', 'Club Domino', 'Paradiso', 'Rum & Radio', 'The Blue Hour']),
  T('laundry', .8, [1], 'bench', 2, ['Bubble Coin Wash', 'Spin City', 'Lavanderia Sol', 'Wash House 9']),
  T('barber', .15, [0, 2], '', 1, ['Fade Factory', 'Barberia Nino', 'Salon Coral', 'Nails by Dee', 'Mister Trim']),
  T('clothes', .2, [3, 0], '', 1, ['Linen & Salt', 'Moda Isabel', 'Sunset Threads', 'Guayabera King', 'Sole Mates', 'Reina', 'Beach Bum Co']),
  T('pharmacy', .5, [1], '', 2, ['Farmacia Central', 'Bayside Drugs', 'Medina Pharmacy', 'Optica Mar']),
  T('pawn', .45, [1, 2], '', 2, ['Cash Harbor', 'Kingfish Pawn', 'Volt Repair', 'Fone Fix', 'Gold & Loan', 'Music Exchange']),
  T('records', .3, [0, 2], '', 1, ['Low Fi Records', 'Libros Usados', 'Paper Lantern Books', 'Vinyl Reef', 'Game Vault']),
  T('florist', .15, [0], 'plant', 1, ['Orchid Row', 'Flores Mimi', 'Green Thumb', 'Botanica Yara']),
  T('office', .1, [3, 0], '', 2, ['Reyes Travel', 'Notary & Tax', 'Bright Smile Dental', 'Palmetto Realty', 'Island Insurance', 'Driving School', 'Print Shop', 'Cruz Law']),
];
// painted ground, letters, second colour
export const BRAND = [['#8f1d18', '#f6e7c4', '#e0a020'], ['#0f3f38', '#f1e4c2', '#d9572b'], ['#12305c', '#f4f1e6', '#e9b43a'], ['#e8dfc8', '#7a1f1a', '#1d4a45'], ['#1c1b1e', '#f0c35a', '#c43a2c'], ['#d9a520', '#1e1a14', '#8f1d18'], ['#245a3a', '#f3ecd4', '#f0b030'], ['#ece9e1', '#16406e', '#c93527'], ['#5a2348', '#f7d9c0', '#e98a3a'], ['#c65a24', '#fbf1d8', '#1d3b46'], ['#2a6f7c', '#fdf5dd', '#f0793c'], ['#3a2a20', '#e8d3a4', '#7fae8a']];
const hex = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);
export const BRGB = BRAND.map(b => b.map(hex));
export const TUBE = [[1, .16, .30], [.12, .85, .80], [1, .55, .10], [.95, .25, .85], [.25, .45, 1], [1, .85, .55]];
// every name in the city with its own look: one cell of the sign sheet each
export const SIGNS = []; TYPES.forEach((t, k) => t.names.forEach((n, i) => { const s = k * 31 + i * 7; t.id ??= []; t.id.push(SIGNS.length); SIGNS.push({ n, k, sg: t.sg[Math.floor(h2(s, 3) * t.sg.length)], b: Math.floor(h2(s, 5) * BRAND.length), f: Math.floor(h2(s, 9) * 6), tube: Math.floor(h2(s, 11) * TUBE.length) }); }));
const extra = (n, sg, b, f, tube, big = 0) => { SIGNS.push({ n, k: -1, sg, b, f, tube, big }); return SIGNS.length - 1; };
export const HOTELS = ['HOTEL MARISOL', 'THE PALOMA', 'SEA KING', 'CORAL ARMS', 'THE DELMAR', 'OCEAN PALACE', 'AVALINA', 'THE CARLOTA', 'BLUE HERON', 'TROPIC STAR'].map((n, i) => extra(n, i % 3 === 2 ? 3 : 2, 2, [1, 4, 0, 5][i % 4], i % 6));
export const OFFICES = ['CALYPSO', 'BANCO SOLANO', 'TIDEWAY', 'NORTHLINE', 'HALCYON', 'K-88', 'ORO LIFE', 'VANTA', 'SEVERN & ROE', 'LUMEN', 'KESSEL', 'PORT ATLAS'].map((n, i) => extra(n, 3, 7, [3, 1, 3, 4][i % 4], 5, 1));
export const YARDS = ['ROE FREIGHT', 'DELTA COLD STORE', 'PACIFIC PIPE', 'UNION CARTAGE', 'TRI-COAST', 'HARLAN STEEL', 'BAY MARBLE & TILE', 'ORTEGA AUTO BODY', 'GULF ICE CO', 'NEPTUNE SEAFOOD', 'A-1 SELF STORAGE', 'KEYSTONE TIRE'].map((n, i) => extra(n, i % 3 ? 0 : 3, [7, 2, 5, 0, 4, 1][i % 6], 3 + i % 2, 5));
export const ONE = Object.fromEntries(['MERIDIAN', 'FOUNDRY FLATS', 'CREST HILLS', 'TEATRO ALBA', 'ATLAS GAS', 'CITY HALL', 'PARK', 'MOTEL', 'SAN TELMO', 'MARISOL PLAZA', 'FLATS CENTER', 'FOR LEASE', 'HERON PLAZA', 'PALMETTO SHOPS', 'THE HERON', 'VACANCY', 'HERON LAKES SCHOOL', 'PUBLIC LIBRARY', 'FIRE STATION 9', 'ST. BRENDAN', 'SAVE BARN', 'HERON LAKES', 'BOWL-O-RAMA', 'DRIVE-IN', 'HIALTO COURT', 'U-HOLD STORAGE', 'TIRES', 'CAR WASH', 'POLICE', 'CLINICA SOL', 'BAYLINE EXPY', 'GRAND AVE', 'LA ESTRELLA CIGARS', 'MERCADO', 'SURF SHACK', 'CUSTOMS HOUSE', 'KESTREL BREWING', 'OBSERVATORY', 'FOUNDRY NO. 3', 'GATE 4', 'TRUCK STOP'].map(n => [n, extra(n, /ALBA|PARK|MOTEL|VACANCY|BOWL|DRIVE/.test(n) ? 2 : /GAS|PLAZA|CENTER|LEASE|SHOPS|TIRES|WASH/.test(n) ? 1 : 3, n === 'PARK' ? 2 : n === 'ATLAS GAS' ? 7 : 0, 0, n === 'PARK' ? 4 : 0, 1)]));
ONE['BANCO SOLANO'] = OFFICES[1];
// what each part of town wants from its shops, as weights over TYPES
const MIX = { beach: [2, 2, 4, 5, 4, 1, 1, 4, 1, 1, 1, 1, 1], old: [4, 2, 4, 5, 3, 2, 3, 2, 2, 3, 2, 2, 3], down: [2, 1, 4, 4, 2, 0, 1, 3, 2, 1, 1, 1, 4], east: [3, 3, 2, 4, 1, 3, 2, 1, 2, 3, 0, 1, 3], ind: [2, 3, 2, 3, 2, 1, 0, 0, 0, 2, 0, 0, 2] };
export function biz(sd, dn) { const m = MIX[dn] || MIX.old; let t = h2(sd, 21) * m.reduce((a, b) => a + b), k = 0; while ((t -= m[k]) > 0 && k < m.length - 1) k++; const ty = TYPES[k], i = Math.floor(h2(sd, 23) * ty.names.length), id = ty.id[i], s = SIGNS[id], vac = h2(sd, 25) < (dn === 'east' ? .12 : dn === 'old' ? .09 : .05), late = dn === 'beach' ? 1.35 : dn === 'down' ? .95 : 1, open = !vac && h2(sd, 27) < ty.late * late; return { k, id, s, art: vac ? 12 : ty.art, open, vac, out: open ? ty.out : '', warm: ty.warm, brand: BRGB[s.b], tube: TUBE[s.tube], sd }; }
// colour of the light inside, by how the shop is lit
export const INNER = [[1, .70, .40], [1, .86, .66], [.84, .95, 1]];
