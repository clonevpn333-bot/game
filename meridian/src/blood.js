// Blood: what flies, what lands, what runs down a stair, and what stays on the thing that did it.
import { THREE, V, clamp, damp, rnd } from './core.js'; import { smokeTile } from './awe.js'; import { mark } from './flesh.js';
const RED = ['#5c0a0c', '#3c0507', '#7a1013'], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = V(0, 1, 0), s3 = V();
const WET = 'vec3 E=normalize(cameraPosition-w);float F=pow(1.-max(E.y,0.),4.);';
function splats(st) {
  const n = 110, g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), A = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('sd', A);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { N: { value: smokeTile() } }, vertexShader: 'attribute float sd;varying vec2 p;varying float s;varying vec3 w;void main(){p=uv*2.-1.;s=sd;vec4 a=modelMatrix*instanceMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader: `varying vec2 p;varying float s;varying vec3 w;uniform sampler2D N;void main(){float a=atan(p.y,p.x),l=length(p);float n=texture2D(N,vec2(cos(a),sin(a))*.33+s).r,f=texture2D(N,p*.42+s*3.).g;float e=smoothstep(.0,.07,.34+(n-.5)*1.25-l*.7)+smoothstep(.72,.78,f)*smoothstep(1.,.5,l);e=clamp(e,0.,1.);if(e<.02)discard;${WET}gl_FragColor=vec4(mix(vec3(.085,.004,.006),vec3(.035,.002,.003),f)+vec3(.35,.3,.28)*F*.3,e*.94);}` }), n);
  m.frustumCulled = false; m.renderOrder = 2; for (let i = 0; i < n; i++) m.setMatrixAt(i, m4.makeScale(0, 0, 0)); st.add(m); let i = 0;
  return { m, add(p, r) { i = (i + 1) % n; q.setFromAxisAngle(UP, rnd(6.3)); m.setMatrixAt(i, m4.compose(p, q, s3.set(r, 1, r * rnd(.6, 1)))); A.setX(i, rnd()); A.needsUpdate = m.instanceMatrix.needsUpdate = true; }, clear() { for (let k = 0; k < n; k++) m.setMatrixAt(k, m4.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; } };
}
export const splat = (st, x, z, r, y = 9) => { (st.gore ||= splats(st)).add(V(x, st.h(x, z, y) + .024 + rnd(.004), z), r); };
// a blow that opened something: which way it goes, and how much of it
export function gore(st, p, d, k = 1) {
  st.fx.burst(p, { kind: 'shard', n: 16 * k | 0, col: RED, dir: d, spread: .55, speed: 6.5, up: 1.8, size: .024, grav: 13, life: .9 }); st.fx.burst(p, { kind: 'smoke', n: 5 * k | 0, col: '#4c070a', dir: d, spread: .5, speed: 2.4, size: .1, life: .34, op: .7 });
  for (let i = 0; i < 1 + k * 2; i++) { const t = rnd(.3, 2) * k; splat(st, p.x + d.x * t + rnd(-.4, .4), p.z + d.z * t + rnd(-.4, .4), rnd(.12, .5) * k, p.y); }
}
export { mark };
// blood on a thing made of iron: u.value from 0 to 1
export function stain(o, k = 0) {
  const u = { k: { value: k }, N: { value: smokeTile() } }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: u, vertexShader: 'varying vec3 p,n,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 a=modelViewMatrix*vec4(position,1.);v=normalize(-a.xyz);gl_Position=projectionMatrix*a;}',
    fragmentShader: 'varying vec3 p,n,v;uniform sampler2D N;uniform float k;void main(){float a=texture2D(N,p.xy*1.7+p.z*1.3).r,b=texture2D(N,p.zy*4.3+p.x*2.).g;float e=smoothstep(1.02-k*.75,1.1-k*.75,a*.75+b*.42);if(e<.02)discard;float d=max(dot(n,v),0.);gl_FragColor=vec4(mix(vec3(.13,.006,.008),vec3(.04,.002,.003),b)*(.35+.65*d)+vec3(.5,.42,.4)*pow(d,28.)*.35,e*.95);}' });
  const L = []; o.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && m.material !== mat && !m.material?.transparent) L.push(m); }); for (const m of L) { const c = new THREE.Mesh(m.geometry, mat); c.renderOrder = 2; m.add(c); } return u.k;
}
// down a stair, a step at a time. P: [z, y] from where it starts to where it ends up
export function rivulets(st, x, P, w = .8) {
  const pos = [], uv = [], ix = []; let l = 0; P.forEach(([z, y], i) => { if (i) l += Math.hypot(z - P[i - 1][0], y - P[i - 1][1]); for (const s of [-1, 1]) { pos.push(x + s * w / 2, y, z); uv.push(s * .5, l); } if (i) { const a = i * 2 - 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const u = { k: { value: 0 }, L: { value: l }, W: { value: w }, N: { value: smokeTile() } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, uniforms: u, vertexShader: 'varying vec2 p;varying vec3 w;void main(){p=uv;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader: `varying vec2 p;varying vec3 w;uniform sampler2D N;uniform float k,L,W;void main(){float e=0.;for(int i=0;i<9;i++){float f=float(i),r=fract(sin(f*37.1+2.)*431.7),c=(r-.5)*.62*W*(.45+.55*smoothstep(0.,1.6,p.y))+(texture2D(N,vec2(f*.17,p.y*.13)).r-.5)*.42,h=.012+.024*fract(r*7.3)+.02*texture2D(N,vec2(p.y*.7,f*.31)).g,en=k*(.55+.45*fract(r*3.7));h*=smoothstep(en,en-.12,p.y);float o=smoothstep(L-1.75,L-1.2,p.y);h+=o*.05*texture2D(N,vec2(p.y*.4+f,r)).b*2.;h*=smoothstep(L-.1,L-.8-.6*r,p.y);e=max(e,smoothstep(h,h*.6,abs(p.x*W-c)));}float s=length(vec2(p.x*W,p.y)*vec2(1.4,2.2))+(texture2D(N,p*1.4).r-.5)*.5;e=max(e,smoothstep(.42,.34,s)*smoothstep(0.,.3,k));if(e<.02)discard;${WET}gl_FragColor=vec4(mix(vec3(.075,.003,.005),vec3(.03,.002,.003),texture2D(N,p*.8).g)+vec3(.4,.34,.32)*F*.12,e*.95);}` })); m.frustumCulled = false; m.renderOrder = 2; st.add(m);
  const o = { to: 0, sp: .22, k: u.k, l }; st.ticks.push(dt => { u.k.value += clamp(o.to - u.k.value, -9, o.sp * dt); }); return o;
}
