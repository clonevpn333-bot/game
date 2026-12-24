// Which scanned texture each surface uses, how big one repeat is (in game units) and how it behaves
export const CELLU = 2, SKY = [7, 6.2, 5.2];
export const TEXSET = {
  brick: { t: 'castle_brick_02_red', s: 13, pom: .30, nrm: 1.15, porous: 1, tint: [.92, .84, .78] },
  brickbit: { t: 'concrete_floor_damaged_01', s: 7, pom: 0, nrm: 1.5, porous: 1, tint: [3.9, 1.95, 2.0] },
  rubber: { t: 'rubberized_track', s: 5, pom: 0, nrm: .7, porous: .6, tint: [.075, .30, .42] },
  slab: { t: 'monastery_stone_floor', s: 11.5, pom: .22, nrm: 1.1, porous: .9, tint: [1.12, 1.05, .98] },
  conc: { t: 'concrete_floor_damaged_01', s: 16, pom: .06, nrm: 1.2, porous: 1, tint: [1.35, 1.27, 1.15] },
  block: { t: 'worn_mossy_plasterwall', s: 9, pom: .05, nrm: 1.3, porous: 1, tint: [.72, .66, .56] },
  mud: { t: 'brown_mud_02', s: 9, pom: .10, nrm: 1.2, porous: 1, tint: [1.1, 1, .9] },
  wood: { t: 'rough_wood', s: 6.5, pom: .02, nrm: 1.1, porous: 1, tint: [1.15, 1.0, .82] },
  rust: { t: 'rust_coarse_01', s: 7, pom: 0, nrm: 1.4, porous: .4, tint: [.8, .72, .66] },
  metal: { t: 'rusty_metal_04', s: 7, pom: 0, nrm: 1, porous: .4, tint: [.9, .9, .9] },
  cloth: { t: 'hessian_230', s: 1.7, pom: .01, nrm: 1.3, porous: 1, tint: [1, 1, 1] },
  turf: { t: 'forrest_ground_01', s: 13, pom: 0, nrm: 1.2, porous: 1, tint: [1, .95, .8] },
  dirt: { t: 'dirt_floor', s: 15, pom: .05, nrm: 1.5, porous: 1, tint: [1.05, .98, .88] },
  path: { t: 'gravel_embedded_concrete', s: 13, pom: .05, nrm: 1.2, porous: 1, tint: [1.05, 1.02, .98] },
  bark: { t: 'tree_bark_03', s: 9, pom: .22, nrm: 1.4, porous: .8, tint: [1.1, 1, .88] },
  denim: { t: 'denim_fabric', s: 2.3, pom: 0, nrm: 1.2, porous: 1, tint: [1.25, 1.2, 1.15] },
  strap: { t: 'hessian_230', s: 1.25, pom: 0, nrm: 1.5, porous: 1, tint: [.52, .34, .19] },
  picnic: { t: 'fabric_pattern_07', s: 9, pom: 0, nrm: 1, porous: 1, tint: [1.1, 1.05, 1.05] },
  sand: { t: 'playground_sand', s: 12, pom: 0, nrm: 1.3, porous: 1, tint: [1.12, 1.04, .90] },
  chips: { t: 'wood_chips', s: 11, pom: 0, nrm: 1.3, porous: 1, tint: [1.0, .92, .82] },
  leather: { t: 'brown_leather', s: 4.5, pom: 0, nrm: 1.5, porous: .8, tint: [2.2, 2.2, 2.2] },
  wool: { t: 'poly_wool_herringbone', s: 5.2, pom: 0, nrm: 1.5, porous: 1, tint: [4.4, 4.5, 4.7] },
  iron: { t: 'green_metal_rust', s: 7, pom: 0, nrm: 1.2, porous: .4, tint: [.62, .72, .62] },
};
// What each chapter needs in memory
export const SETS = { sewer: ['brick', 'brickbit', 'rubber', 'slab', 'conc', 'block', 'mud', 'wood', 'rust', 'metal', 'cloth'], car: ['cloth', 'leather', 'wool', 'denim', 'strap', 'wood', 'rust', 'metal', 'rubber'], pier: ['wood', 'iron', 'strap', 'block', 'conc', 'rust', 'metal'], park: ['turf', 'dirt', 'leather', 'wool', 'path', 'bark', 'denim', 'strap', 'picnic', 'iron', 'block', 'conc', 'mud', 'brick', 'wood', 'rust', 'metal', 'cloth'], play: ['turf', 'sand', 'leather', 'wool', 'denim', 'chips', 'bark', 'strap', 'iron', 'block', 'conc', 'mud', 'wood', 'metal', 'cloth'] };
