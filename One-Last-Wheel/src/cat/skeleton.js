// Rest pose of the cat, standing, facing +z, left is +x, one unit to the shoulder. name: [parent, x, y, z, radius of influence]
// HC is the middle of the skull: everything on the face is measured from there
export const HC = [0, 1.150, .845], hc = (x, y, z) => [HC[0] + x, HC[1] + y, HC[2] + z];
// the hinge of the jaw, and how far open the mouth was when it was sculpted (so that lips, gums and cheeks are one skin)
export const HINGE = hc(0, -.050, -.010), GAPE = .34;
const J = { hip: [null, 0, .965, -.60, .17], back: ['hip', 0, 1.00, -.32, .16], loin: ['back', 0, 1.00, -.04, .16], chest: ['loin', 0, .98, .22, .21], neck: ['chest', 0, 1.00, .47, .15], nape: ['neck', 0, 1.055, .60, .13], head: ['nape', 0, 1.10, .725, .2], jaw: ['head', ...HINGE, .08], belly: ['back', 0, .80, -.22, .14] };
for (const [s, n] of [[1, 'L'], [-1, 'R']]) Object.assign(J, { ['lip' + n]: ['head', ...hc(s * .042, -.045, .190), .05], ['brow' + n]: ['head', ...hc(s * .070, .078, .110), .05], ['ear' + n]: ['head', ...hc(s * .088, .092, -.035), .05], ['scap' + n]: ['chest', s * .082, 1.040, .270, .08], ['arm' + n]: ['scap' + n, s * .118, .820, .450, .080], ['fore' + n]: ['arm' + n, s * .124, .565, .270, .062], ['hand' + n]: ['fore' + n, s * .114, .175, .385, .050], ['claw' + n]: ['hand' + n, s * .112, .050, .430, .060], ['thigh' + n]: ['hip', s * .100, .900, -.620, .125], ['shin' + n]: ['thigh' + n, s * .142, .605, -.400, .075], ['foot' + n]: ['shin' + n, s * .126, .350, -.735, .048], ['toe' + n]: ['foot' + n, s * .122, .055, -.630, .058] });
export const TAILN = 12, SCALE = 10; const tp = i => { const t = i / TAILN; return [0, .945 - .46 * Math.sin(t * 1.75) + .10 * t * t, -.72 - t * 1.05]; };
for (let i = 0; i < TAILN; i++) J['tail' + i] = [i ? 'tail' + (i - 1) : 'hip', ...tp(i), .05 - .02 * i / TAILN];
export const JOINTS = J, NAMES = Object.keys(J), IDX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const TIP = { head: hc(0, 0, .12), jaw: hc(0, -.10, .20), belly: [0, .76, -.05], earL: hc(.172, .30, -.03), earR: hc(-.172, .30, -.03), lipL: hc(.05, -.05, .22), lipR: hc(-.05, -.05, .22), browL: hc(.09, .08, .1), browR: hc(-.09, .08, .1), clawL: [.112, .03, .53], clawR: [-.112, .03, .53], toeL: [.122, .03, -.50], toeR: [-.122, .03, -.50], ['tail' + (TAILN - 1)]: tp(TAILN) };
export const EYE = { p: hc(.0680, .0240, .1090), r: .0450, yaw: .27, pitch: -.03 };
export const restPos = n => J[n].slice(1, 4); const child = { hip: 'back', back: 'loin', loin: 'chest', chest: 'neck', neck: 'nape', nape: 'head' };
export const tipOf = n => TIP[n] || restPos(child[n] || NAMES.find(k => J[k][0] === n));
