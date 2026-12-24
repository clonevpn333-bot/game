// Rest pose of the rat, standing, facing +z, left is +x. name: [parent, x, y, z, radius of influence]
const J = { hip: [null, 0, .36, -.01, .20], spine: ['hip', 0, .48, 0, .19], chest: ['spine', 0, .61, .01, .16], neck: ['chest', 0, .725, .02, .12], head: ['neck', 0, .80, .03, .26], nose: ['head', 0, .878, .285, .09], belly: ['hip', 0, .40, .10, .13] };
// the eyes: centre, radius, how far each one looks outward
export const EYE = { p: [.130, .922, .214], r: .092, yaw: .30, pitch: -.05 };
for (const [s, n] of [[1, 'L'], [-1, 'R']]) Object.assign(J, { ['ear' + n]: ['head', s * .200, 1.085, .0, .10], ['arm' + n]: ['chest', s * .135, .675, .03, .058], ['fore' + n]: ['arm' + n, s * .245, .555, .045, .045], ['hand' + n]: ['fore' + n, s * .330, .445, .10, .035], ['thigh' + n]: ['hip', s * .105, .335, .0, .105], ['shin' + n]: ['thigh' + n, s * .150, .205, .085, .055], ['foot' + n]: ['shin' + n, s * .140, .080, -.015, .035], ['toe' + n]: ['foot' + n, s * .148, .028, .080, .032] });
export const TAILN = 13; const tp = i => { const t = i / TAILN; return [0, .30 - .20 * Math.sin(t * 2.2) + .22 * t * t, -.15 - t * .98]; };
for (let i = 0; i < TAILN; i++) J['tail' + i] = [i ? 'tail' + (i - 1) : 'hip', ...tp(i), .040 - .028 * i / TAILN];
export const JOINTS = J, NAMES = Object.keys(J), IDX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// where each bone points to in the rest pose
export const TIP = { head: [0, 1.02, .05], nose: [0, .878, .34], belly: [0, .40, .2], toeL: [.152, .02, .15], toeR: [-.152, .02, .15], handL: [.375, .385, .135], handR: [-.375, .385, .135], earL: [.300, 1.225, .0], earR: [-.300, 1.225, .0], ['tail' + (TAILN - 1)]: tp(TAILN) };
export const restPos = n => J[n].slice(1, 4); const child = { hip: 'spine', spine: 'chest', chest: 'neck', neck: 'head' };
export const tipOf = n => TIP[n] || (() => { const c = child[n] || NAMES.find(k => J[k][0] === n); return c ? restPos(c) : restPos(n); })();
