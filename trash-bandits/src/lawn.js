import { THREE, G } from './core.js'; import { P } from './geo.js'; import { hook } from './mat.js'; import { LOC } from './city.js'; import { heightMap } from './land.js'; import { TX, TZ, inCity } from './terrain.js';
/* Grass you can see the blades of. One carpet of tufts follows each camera: the graphics card wraps it round the map, so nothing is moved on the processor.
   A half-metre map of the whole city says where the lawns are, minus paths, water, sand and anything standing on them. */
const X0 = -480, Z0 = -440, W = 1130, H = 1650, K = 4; const push = Array.from({ length: K }, () => new THREE.Vector4(0, -99, 0, 0));
function mask() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), X = x => (x - X0) * 2, Z = z => (z - Z0) * 2, B = (a, b, d, e) => g.fillRect(X(a), Z(b), (d - a) * 2, (e - b) * 2), E = ([x, z, a, b], m = 0) => { g.beginPath(); g.ellipse(X(x), Z(z), (a + m) * 2, (b + m) * 2, 0, 0, 7); g.fill(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (const r of LOC.green || []) B(...r); for (const e of LOC.lawns || []) E(e); g.fillStyle = '#000'; for (const e of LOC.lakes || []) E(e, 1.2); for (const e of LOC.sands || []) E(e, .4);
  g.strokeStyle = '#000'; g.lineJoin = 'round'; g.lineCap = 'butt'; for (const p of LOC.paths || []) { g.lineWidth = (p.w - .25) * 2; g.beginPath(); p.p.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); }
  for (const b of LOC.boxes) if (b[1] < .4 && b[4] > .3) B(b[0], b[2], b[3], b[5]);
  const d = g.getImageData(0, 0, W, H).data, o = new Uint8Array(W * H); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; const t = new THREE.DataTexture(o, W, H, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export class Lawn {
  constructor(scene, q) {
    const [n, R, nb] = q === 'low' ? [3200, 9.5, 3] : q === 'mid' ? [15000, 16, 5] : [34000, 22, 6]; this.n = n; const pos = [], nor = [], col = [], aM = [], aF = [], aB = [], ix = [];
    for (let b = 0; b < nb; b++) { const a = b / nb * 6.283 + b * .7, r = b ? .035 + .05 * ((b * 7) % 5) / 5 : 0, B = [Math.cos(a) * r, Math.sin(a) * r, a * 1.7, .55 + .45 * ((b * 5) % 7) / 6], s = pos.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [-.85, .38], [.85, .38], [-.55, .74], [.55, .74], [0, 1]]) { pos.push(x, y, b); nor.push(0, 1, 0); col.push(1, 1, 1); aM.push(P.leaf, .82, 0, 0); aF.push(x * .02, y * .15, 0, 0); aB.push(...B); } for (const [i, j, k] of [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4], [4, 5, 6]]) ix.push(s + i, s + j, s + k); }
    const g = new THREE.InstancedBufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', pos, 3); f('normal', nor, 3); f('color', col, 3); f('aM', aM, 4); f('aF', aF, 4); f('aB', aB, 4); g.setIndex(ix); const I = new Float32Array(n * 4), m = Math.ceil(Math.sqrt(n)); let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { I[i * 4] = ((i % m) + rnd()) / m; I[i * 4 + 1] = (((i / m) | 0) + rnd()) / m; I[i * 4 + 2] = rnd(); I[i * 4 + 3] = rnd(); } g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.instanceCount = n;
    const u = { uGm: { value: mask() }, uHt: { value: heightMap() }, uGR: { value: R }, uGp: { value: push } };
    const mat = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }), function lawn(sh) {
      Object.assign(sh.uniforms, u); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
      sh.vertexShader = `attribute vec4 aB; attribute vec4 aI; uniform sampler2D uGm; uniform sampler2D uHt; uniform float uGR; uniform float uT; uniform vec4 uGp[${K}];
float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n` + sh.vertexShader.replace('#include <begin_vertex>', `
  vec3 transformed=vec3(0.,-50.,0.); { vec3 fw=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); vec2 c=cameraPosition.xz+normalize(fw.xz+1e-4)*uGR*.72; vec2 w=c+mod(aI.xy*uGR*2.-c+uGR,uGR*2.)-uGR;
    float m=texture2D(uGm,(w-vec2(${X0}.,${Z0}.))/vec2(${W / 2}.,${H / 2}.)).r; vec2 hu=(w-vec2(${TX}.,${TZ}.)+1.)/1402.; vec2 ht=texture2D(uHt,hu).rg; float ct=step(.5,ht.y); m=max(m,ht.y); float gy=ht.x+.158*(1.-ct); float d=length(w-c)/uGR; float k=smoothstep(.45,.85,m)*(1.-smoothstep(.72,1.,d));
    if(k>.03&&cameraPosition.y-ht.x<14.){ float cl=gn(w*.55),pt=gn(w*.13+40.); float t=position.y,s=position.x,L=(.07+.10*aI.z)*(.55+.9*cl)*aB.w*k; float a=aB.z+aI.w*6.283; vec2 dr=vec2(cos(a),sin(a)),sd=vec2(-dr.y,dr.x); float wd=.0085*(1.+aI.z*.6);
      vec3 q; vec3 cA=mix(vec3(.022,.060,.014),vec3(.040,.075,.014),pt),cB=mix(vec3(.12,.25,.045),vec3(.30,.34,.08),smoothstep(.35,.9,pt*.6+aI.z*.5)); vec3 cc=mix(cA,cB,t*t*.8+t*.2);
      float ty=fract(aI.w*7.31+aI.z);
      if(ty>.955&&position.z<1.5){ float e=t*2.-1.; q=vec3(dr*e*.055+sd*s*.034*(1.-e*e)*1.6,0.).xzy; q.y=.045+.03*aI.z+abs(s)*.014+e*e*.012; q.xz+=aB.xy*3.; cc=mix(vec3(.62,.20,.03),vec3(.80,.46,.06),aI.w)*(.7+.3*t); q*=k; }
      else { float up=ty<.02&&position.z<.5?1.:0.; if(up>.5){ L*=1.35; if(t>.6){ wd=.017; cc=t>.9?vec3(.9,.62,.08):vec3(.86,.84,.80); } }
        float ln=L*(.35+.5*aB.w)*t*t; float ws=(sin(uT*1.7+w.x*.42+w.y*.31)+.5*sin(uT*3.9+w.x*1.3-w.y*.9))*.022*t*t*(L*8.); q=vec3(aB.x+sd.x*s*wd+dr.x*ln+ws,L*(t-.18*t*t),aB.y+sd.y*s*wd+dr.y*ln+ws*.6); }
      for(int i=0;i<${K};i++){ vec2 v=w-uGp[i].xz; float l=length(v); float pr=(1.-smoothstep(.12,.52,l))*step(abs(uGp[i].y-gy),.35); q.xz+=v/max(l,.05)*.13*pr*t; q.y*=1.-.62*pr; }
      vColor.rgb=cc; transformed=vec3(w.x,gy,w.y)+q; } }`); });
    this.u = u; const e = this.mesh = new THREE.Mesh(g, mat); e.frustumCulled = false; e.receiveShadow = true; e.castShadow = false; e.matrixAutoUpdate = false; e.layers.enableAll(); e.layers.disable(7); scene.add(e); G.lawn = e;
  }
  step(P) { for (let i = 0; i < K; i++) P[i] ? push[i].set(P[i].x, P[i].y, P[i].z, 1) : push[i].set(0, -99, 0, 0); this.mesh.visible = !P.length || P.some(p => !inCity(p.x + 22, p.z) || !inCity(p.x - 22, p.z - 22) || (LOC.green || []).some(r => p.x > r[0] - 26 && p.x < r[2] + 26 && p.z > r[1] - 26 && p.z < r[3] + 26)); }
}
