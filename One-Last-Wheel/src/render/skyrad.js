import { V } from '../math.js';
// Average light from the sky in a direction; the light baker uses the same numbers
export function skyRad(d, S) { const y = Math.max(0, d[1]), t = (1 - y) ** 5, s = Math.max(0, V.dot(d, S)), g = s ** 5 * .8 * (1 - .4 * y) + s ** 40 * 1.6; return d[1] < -.02 ? [.20, .22, .09] : [0, 1, 2].map(k => [.44, .80, 1.50][k] * (1 - t) + [1.75, 1.62, 1.50][k] * t + [2.3, 1.45, .68][k] * g); }
