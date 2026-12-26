// One question, two answers: the first block keeps its own surveyed ground, everything beyond it comes from the city network.
import * as L from './layout.js';
export const W = { net: null, solids: null }; export const inB = (x, z) => x > -84 && x < 78 && z > -72 && z < 72;
export const fastH = (x, z, y) => !W.net || inB(x, z) ? L.fastH(x, z) : y === undefined ? W.net.ground(x, z).h : W.net.height(x, z, y);
export const heightAt = fastH; export const fastWet = (x, z, y) => inB(x, z) ? L.fastWet(x, z) : W.net && y !== undefined && W.net.cover(x, z, y) < 1e8 ? 0 : .3;
export const nearCover = (x, z, y = 0) => inB(x, z) || !W.net ? L.nearCover(x, z) : W.net.cover(x, z, y) < 1e8;
