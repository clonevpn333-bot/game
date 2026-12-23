// Silas's doors. The air does not swing open for him, it breaks: a slit of white, then a hole with something a long way down it,
// and the pieces of what was there hanging round the edge until he lets them go.
import { THREE, V, clamp, lerp, rnd, TAU, S, rec, ready } from './core.js';
import { smokeTile } from './awe.js';
const VEYR = '#4fe08a';
const W = 2.1, VS = `varying vec2 p;varying vec3 vd;void main(){p=position.xy;vec3 c=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vd=position-c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS = `varying vec2 p;varying vec3 vd;uniform sampler2D N;uniform float t,k,sd,fl;uniform vec3 c;
void main(){
  float oy=smoothstep(0.,.3,k)*(1.+.12*sin(k*3.1416)),ox=max(.018,smoothstep(.16,1.,k));vec2 q=p/vec2(ox,max(oy,.02));float l=length(q),a=atan(q.y,q.x),r1=a/6.2832;
  vec2 u=vec2(cos(a),sin(a));float n=texture2D(N,u*.21+sd+t*.03).r,j=texture2D(N,u*.62+sd*2.-t*.05).b,m=texture2D(N,vec2(r1*2.+l*.55-t*.16+sd,l*.34-t*.1)).r,m2=texture2D(N,vec2(r1*3.+l*.9-t*.3,l*.5+sd)).b;
  // the edge is torn, not drawn: long lazy tears, a few deep ones, and stretches where it has nearly gone out
  float edge=.98+(n-.5)*.42+j*j*.2,d=(l-edge)*min(1.,ox*1.6+.1),liv=.25+1.5*smoothstep(.3,.75,texture2D(N,u*.4-t*.11+sd).g);
  float hot=exp(-abs(d)*78.)*liv,glow=exp(-abs(d)*17.)*(.35+.65*liv),wisp=d>0.?smoothstep(.42,.95,m)*exp(-d*3.6):0.,thr=d>0.?pow(m2,7.)*exp(-d*3.):0.,brz=d>0.?exp(-d*3.1)*.8:1.;
  vec3 w=mix(c,vec3(1.),.66),o=w*hot*(2.5+fl*3.)+c*glow*(.62+fl*.7)+c*wisp*.3+w*thr*.9;float al=clamp(max(brz*(.45+.55*m),hot+glow*.7+wisp*.4+thr),0.,1.);
  if(d<0.){ // inside: a shaft going away from you, black, with something running down the walls and one lit doorway at the far end of it
    vec2 v=vd.xy/max(abs(vd.z),.05);v=clamp(v,-3.,3.);float A=dot(v,v)+1e-4,B=dot(p,v),C=dot(p,p)-1.6;float z=clamp((-B+sqrt(max(B*B-A*C,0.)))/A,0.,9.);vec2 h=p+v*z;float b=atan(h.y,h.x)/6.2832,sw=z*.14+t*.04;
    float w1=texture2D(N,vec2(b*2.+sw,z*.16-t*.3)).r,w2=texture2D(N,vec2(b*2.-sw*1.7+sd,z*.1-t*.45)).b,near=exp(-z*.42);
    vec3 s=c*pow(w1,3.)*.16*near+mix(c,vec3(1.),.3)*pow(w2,11.)*1.7*exp(-z*.16)*(.35+.65*step(.35,fract(t*2.3+b*4.+w1)));
    vec2 f=(p+v*3.2)*1.75;float top=.42+.95*pow(max(0.,1.-abs(f.x)/.5),.7),e=max(abs(f.x)-.5,max(f.y-top,-f.y-1.05)),ar=smoothstep(.09,-.05,e);float lit=exp(-dot(f-vec2(0.,.25),f-vec2(0.,.25))*1.5),bars=1.-.85*max(smoothstep(.05,.015,abs(abs(f.x)-.17)),smoothstep(.045,.01,abs(fract(f.y*1.9+.1)-.5)*.53))*step(-.55,f.y);
    float man=smoothstep(.02,-.02,min(length((f-vec2(0.,-.42))*vec2(1.,.85))-.085,max(abs(f.x)-.15-.1*(-f.y-.5),max(f.y+.5,-f.y-1.05))));
    s+=mix(c,vec3(1.,.96,.8),.45)*ar*(.16+1.25*lit)*bars*(1.-man*.96)+c*exp(-max(e,0.)*2.6)*.2*(.5+w1)+c*exp(-length(vec2(f.x*.8,max(0.,f.y+1.1)))*2.2)*step(f.y,-1.05)*.35;
    s*=smoothstep(0.,-.2,d)*.9+.1;o+=s;al=1.;}
  al*=smoothstep(2.05,1.5,length(p));if(al<.004)discard;gl_FragColor=vec4(o,al);}`;
// broken pieces of the air: dark, sharp, lit along one side
let SG = null, SM = null, PG = null; const shard = () => SG ||= (() => { const g = new THREE.BufferGeometry(), P = [[-.05, -.16, 0], [.06, -.11, .012], [.018, .3, 0], [-.03, .02, .034], [0, -.03, -.03]], F = [[0, 1, 3], [1, 2, 3], [2, 0, 3], [1, 0, 4], [2, 1, 4], [0, 2, 4]], a = []; for (const f of F) for (const i of f) a.push(...P[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; })();
const O = new THREE.Object3D(), N = 26, IN = 22;
export function portal(st, p, o = {}) {
  const g = new THREE.Group(), r = o.r || 1.2, big = r > 1.05; g.position.copy(p); PG ||= new THREE.PlaneGeometry(W * 2, W * 2);
  const u = { N: { value: smokeTile() }, t: { value: rnd(40) }, k: { value: 0 }, sd: { value: rnd() }, fl: { value: 1 }, c: { value: new THREE.Color(o.col || VEYR) } }, d = new THREE.Mesh(PG, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); d.renderOrder = 2;
  SM ||= new THREE.MeshStandardMaterial({ color: '#0c1311', metalness: .85, roughness: .24, emissive: '#0e5c38', emissiveIntensity: .3, flatShading: true });
  const s = new THREE.InstancedMesh(shard(), SM, N + IN); s.frustumCulled = false; const D = []; for (let i = 0; i < N + IN; i++) D.push(i < N ? { a: i / N * TAU + rnd(-.09, .09), l: 1.12 + rnd(.42) ** 1.5, s: rnd() < .25 ? rnd(1, 1.7) : rnd(.25, .75), w: rnd(-.5, .5), z: rnd(-.1, .1), f: rnd(9), t: rnd(-.5, .5) } : { a: rnd(TAU), u: rnd(), s: rnd(.12, .3), v: rnd(.5, 1), z: rnd(-.7, .7) });
  g.add(d, s); if (o.dir) g.lookAt(p.clone().add(o.dir)); else g.rotation.x = -Math.PI / 2; g.scale.setScalar(r); st.add(g); if (o.quiet) return { g }; const X = V(), Y = V(), at = a => g.localToWorld(V(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0));
  const Q = { g, t: 0, r, life: o.life ?? .9, shut() { Q.life = Math.min(Q.life, Q.t + .01); } }; S.portal(p); st.fx.light(p.clone().add(g.getWorldDirection(X).multiplyScalar(.7)), u.c.value, 20 * r, .5, 9 + r * 4); let sh = 0, ex = 0, el = 0;
  st.ticks.push(dt => {
    Q.t += dt; u.t.value += dt; const T = .26, C = .3, open = clamp(Q.t / T), cl = clamp((Q.t - Q.life) / C); let k = open < 1 ? 1 - (1 - open) ** 2.6 : 1; if (cl > 0) { k *= 1 - cl * cl; if (!sh) { sh = 1; rec('infold', { at: p, vol: big ? .5 : .32, rate: 1.7 }); } } Q.k = k; u.k.value = k; u.fl.value = Math.max(Math.exp(-Q.t * 9), cl * cl, (Math.sin(Q.t * 31) * Math.sin(Q.t * 23) > .82 ? .5 : 0));
    const pop = 1 + Math.exp(-Q.t * 5) * .5, kx = clamp((k - .1) / .9);
    for (let i = 0; i < N + IN; i++) { const q = D[i]; if (i < N) { const a = q.a + Q.t * .16 + Math.sin(Q.t * 1.7 + q.f) * .03, L = q.l * pop * (1 - cl * cl * .9) + Math.sin(Q.t * 2.3 + q.f) * .03; O.position.set(Math.cos(a) * L * kx, Math.sin(a) * L * Math.min(1, k * 2), q.z * pop + Math.sin(Q.t * 1.9 + q.f) * .03); O.rotation.set(q.w + Math.sin(Q.t * 1.3 + q.f) * .3, q.t + Q.t * q.w, a - Math.PI / 2 + q.t * .5); O.scale.setScalar(q.s * Math.min(1, k * 1.6)); } else { q.u += dt * q.v * (.7 + (1 - q.u) * .2 + q.u * 1.6); if (q.u > 1) { q.u = 0; q.a = rnd(TAU); } const e = q.u * q.u, a = q.a + e * 2.2, L = lerp(1.95, .25, e); O.position.set(Math.cos(a) * L, Math.sin(a) * L, q.z * (1 - e) * (1 - e)); O.rotation.set(q.a * 3 + Q.t * 5, Q.t * 4, a); O.scale.setScalar(q.s * k * Math.sin(Math.min(1, q.u * 1.15) * Math.PI)); } O.updateMatrix(); s.setMatrixAt(i, O.matrix); } s.instanceMatrix.needsUpdate = true;
    if (big && k > .5 && (el -= dt) < 0) { el = rnd(.05, .2); const a = rnd(TAU), b = a + rnd(.35, .8); X.copy(at(a)); Y.copy(at(b)); st.fx.bolt(X, Y, { w: .018 * r, life: .09, col: '#8dffc0', br: 0, j: .9 }); }
    if (cl >= 1 && !ex) { ex = 1; st.fx.light(p, u.c.value, 18 * r, .3, 10); st.fx.burst(p, { kind: 'shard', n: big ? 14 : 7, col: ['#16211d', '#2c5a44'], speed: 5 * r, size: .07 * r, life: .8 }); g.removeFromParent(); d.material.dispose(); s.dispose(); return false; }
  }); return Q;
}
// have the shaders built before the first one opens, so that it does not cost a stutter in a fight
export function doorReady(st) { if (st.dr) return; st.dr = 1; const { g } = portal(st, V(0, -50, 0), { quiet: 1 }); g.removeFromParent(); ready(g, st.scene); }
