import * as THREE from 'three';
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'fingL', 'clavR', 'armR', 'foreR', 'handR', 'fingR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR', 'jig'];
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 2, 10, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21, 4];
export const J = { hips: [0, .96, 0], spine: [0, 1.08, 0], chest: [0, 1.22, 0], neck: [0, 1.475, -.015], head: [0, 1.55, 0], clavL: [.04, 1.405, 0], armL: [.2, 1.388, -.012], foreL: [.39, 1.198, -.018], handL: [.562, 1.026, 0], fingL: [.632, .956, 0], thighL: [.105, .92, 0], shinL: [.125, .51, .012], footL: [.135, .10, -.02], toeL: [.145, .03, .11], jig: [0, 1.70, -.13] };
for (const k of Object.keys(J)) if (k.endsWith('L')) J[k.slice(0, -1) + 'R'] = [-J[k][0], J[k][1], J[k][2]];
export const JP = BONES.map(b => new THREE.Vector3(...J[b]));
