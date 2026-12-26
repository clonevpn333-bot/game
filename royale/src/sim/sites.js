// Which places there are, and which buildings stand in each. The rest of the island is laid round them.
// name, middle, radius that is kept open, height, how far it runs out into the hills; tx and tz tip it a little, b lets it roll
export const PLACES = [
  { id: 'square', name: 'Lantern Square', x: 0, z: 0, r: 52, h: 8, f: 20, big: 1, tx: .010, tz: -.026 }, { id: 'harbor', name: 'Crate Harbor', x: 198, z: 50, r: 36, h: 2.3, f: 16 }, { id: 'lodge', name: 'Pinewhistle Lodge', x: -88, z: -150, r: 32, h: 23, f: 20, tz: -.03, b: .7 },
  { id: 'works', name: 'Copper Works', x: 188, z: -66, r: 32, h: 8.5, f: 16, tx: -.012 }, { id: 'barracks', name: 'Cracker Command', x: -186, z: -42, r: 40, h: 12, f: 18, boss: 'cracker', tx: -.010, e: [22, 0] }, { id: 'farm', name: 'Glasshouse Farm', x: -140, z: 62, r: 40, h: 8, f: 20, tx: -.022, b: 1.0 },
  { id: 'maple', name: 'Maple Row', x: -30, z: 135, r: 44, h: 6.6, f: 18, tx: .010, b: .3 }, { id: 'pond', name: 'Skate Pond', x: 92, z: -66, r: 18, h: 10, f: 14 }, { id: 'camp', name: 'Tumble Camp', x: -101, z: -62, r: 13, h: 14, f: 14, b: .6 }, { id: 'manor', name: 'Cinder Division', x: 60, z: 180, r: 38, h: 8, f: 16, boss: 'baron', tz: -.008, e: [0, -18] }, { id: 'point', name: 'Whistle Point', x: 36, z: -197, r: 10, h: 31, f: 16 },
  { id: 'hotel', name: 'Rime Institute', x: 124, z: -154, r: 38, h: 18, f: 18, boss: 'rime', tz: -.012, e: [0, 21] }, { id: 'fair', name: 'Carousel Green', x: 140, z: 128, r: 32, h: 6, f: 18, tz: -.02, b: .5 }, { id: 'cove', name: 'Gull Cove', x: -128, z: 166, r: 24, h: 3.2, f: 16, tx: -.035 }, { id: 'stop', name: 'Last Stop', x: 92, z: 54, r: 19, h: 7, f: 16, tx: -.02 }, { id: 'yard', name: 'Splinter Mill', x: -58, z: 70, r: 15, h: 6.4, f: 12, tx: .02 },
  { id: 'school', name: 'Birch Hill School', x: -125, z: 6, r: 25, h: 9.4, f: 14, tx: -.010, e: [0, 13] }, { id: 'drive', name: 'Starlite Drive-In', x: 34, z: 97, r: 27, h: 7.6, f: 16, tz: .012, e: [0, 14] }, { id: 'quarry', name: 'Old Quarry', x: -184, z: 116, r: 25, h: 4.6, f: 11, b: .4, e: [4, 6] }, { id: 'star', name: 'Stargazer Hill', x: -152, z: -158, r: 17, h: 29, f: 20, b: .3, e: [0, 13] }, { id: 'skate', name: 'Rail Yard', x: 152, z: 8, r: 21, h: 6.6, f: 14, e: [12, 11] } ];
// building, place, dx, dz, quarter turns
export const HOUSES = [
  ['tower', 'square', 0, 0, 0], ['shop', 'square', -24.4, -40, 0], ['townhouse', 'square', -10.4, -40, 0], ['townhouse', 'square', 10.4, -40, 0], ['shop', 'square', 24.4, -40, 0], ['diner', 'square', -13.6, 38, 2], ['townhouse', 'square', -29.4, 41, 2], ['shop', 'square', 11.4, 40, 2], ['townhouse', 'square', 25.2, 41, 2], ['townhouse', 'square', -46, -26, 1], ['flats', 'square', -46.4, -4, 1], ['shop', 'square', -45, 14.4, 1], ['shop', 'square', 45, -16, 3], ['townhouse', 'square', 46, -2, 3], ['flats', 'square', 46.4, 20, 3],
  ['warehouse', 'harbor', -20, -18, 0], ['warehouse', 'harbor', -20, 21, 2], ['warehouse', 'harbor', 8, -25, 0], ['diner', 'harbor', 13, 27, 3], ['watchtower', 'harbor', 25, -20, 0],
  ['lodge', 'lodge', 0, -13, 0], ['cabin', 'lodge', -26, 12, 1], ['cabin', 'lodge', 26, 13, 3], ['cabin', 'lodge', -4, 27, 2],
  ['works', 'works', 0, -7, 0], ['warehouse', 'works', -25, 20, 1], ['townhouse', 'works', 23, 21, 3], ['watchtower', 'works', 26, -16, 0],
  ['command', 'barracks', -8, 0, 1], ['cabin', 'barracks', 27, 26, 3], ['cabin', 'barracks', 27, -27, 3],
  ['barn', 'farm', -21, -17, 0], ['greenhouse', 'farm', 14, -24, 0], ['greenhouse', 'farm', 14, -12, 0], ['greenhouse', 'farm', 30, -18, 1], ['bighouse', 'farm', 15, 24, 2], ['cottage', 'farm', -24, 27, 1],
  ['bighouse', 'maple', -29.5, -21, 0], ['townhouse', 'maple', -7.0, -20, 0], ['bighouse', 'maple', 19.4, -21, 0], ['bighouse', 'maple', -15, 21, 2], ['townhouse', 'maple', 8, 20, 2], ['cottage', 'maple', 24, 20, 2],
  ['manor', 'manor', 0, 9, 2], ['cabin', 'manor', 27, -22, 3],
  ['cabin', 'pond', -29, -4, 1], ['cabin', 'pond', 30, -7, 3], ['cabin', 'camp', 5, 12, 2], ['watchtower', 'point', 0, 0, 2],
  ['hotel', 'hotel', 0, -5, 0], ['cabin', 'hotel', -28, 25, 1], ['cabin', 'hotel', 29, 25, 3],
  ['diner', 'fair', -21, 13, 1], ['shop', 'fair', 23, -14, 3], ['cottage', 'fair', 21, 15, 3],
  ['cottage', 'cove', -15, -13, 0], ['cottage', 'cove', -20, 7, 1], ['cabin', 'cove', 3, -17, 0], ['cabin', 'cove', -4, 17, 2],
  ['diner', 'stop', -5, -13, 0], ['cabin', 'stop', 15, -11, 3], ['cabin', 'stop', 15.5, 5, 3],
  ['barn', 'yard', -4, -8, 0], ['cabin', 'yard', 9, 9, 3],
  ['cabin', 'wild', 24, -82, 2], ['cabin', 'wild', -38, -90, 1],
  ['school', 'school', 0, -6, 0], ['cinema', 'drive', 0, -16, 0], ['diner', 'drive', -17, 15, 1], ['crusher', 'quarry', -10, -6, 0], ['cabin', 'quarry', 14, 10, 3], ['watchtower', 'quarry', 4, -17, 0], ['observatory', 'star', 0, 0, 0], ['skate', 'skate', 0, -2, 0], ['shop', 'skate', -4, 16.4, 2] ];
export const FOOT = { tower: [5.4, 6.2], shop: [6.9, 7.9], townhouse: [6.1, 9.6], cottage: [8.2, 8.4], bighouse: [15.6, 10.2], diner: [8.7, 5.2], cabin: [5.8, 7.7], lodge: [15.9, 12.8], barn: [7.6, 6.4], warehouse: [10, 7], greenhouse: [6.3, 4.5], works: [14.9, 11.3], barracks: [12.8, 9.8], watchtower: [3, 7], manor: [25.2, 20.0], keep: [23.4, 19.8], command: [25.8, 20.4], hotel: [26.6, 19.8], flats: [8.2, 9.2], school: [18.4, 12.6], observatory: [11.2, 9.6], cinema: [10.8, 7.2], crusher: [5.6, 21.6], skate: [16, 9.6] };
