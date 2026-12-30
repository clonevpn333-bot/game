import { THREE, G } from './core.js'; import { TA, TB } from './surf.js';
/* The painted surface. One shader for the whole game, so the block draws in a handful of calls. */
export const U = { tA: TA, tB: TB, uPbr: { value: 1 },
  uT: { value: 0 }, uWet: { value: 0 },
  uVn: { value: [] }, uVx: { value: [] }, uVc: { value: [] },          // rooms: min, max, ambient colour
  uLp: { value: [] }, uLc: { value: [] },                                   // lamps: xyz+radius, colour
  uVb: { value: [] }, uLn: { value: [] }, uLx: { value: [] },               // floor bounce per room; the room each lamp is shut in
  uLs: { value: null }, uLm: { value: [] }, uLk: { value: [0, 0, 0, 0] },   // shadows for the four nearest lamps
  uRf: { value: null }, uRm: { value: new THREE.Matrix4() }, uRk: { value: 0 },
  uSl: { value: [] }, uSd: { value: [] },                                   // street lamps and headlights: position + strength, direction + cone
  uNight: { value: 0 }, uFogC: { value: new THREE.Color(0x9fb6e8) }, uFogD: { value: .0011 },
  uBl: { value: new THREE.Vector4() }, uBt: { value: 0 }, uBh: { value: null }, uBf: { value: 0 },   // the bomb: where, how long ago, height of the ground, flash
};
export const NV = 12, NL = 14, NO = 10, NH = 3; for (let i = 0; i < NO; i++) { U.uSl.value.push(new THREE.Vector4(0, -99, 0, 0)); U.uSd.value.push(new THREE.Vector4(0, -1, 0, .4)); }
for (let i = 0; i < NV; i++) { U.uVn.value.push(new THREE.Vector3(1e4, 1e4, 1e4)); U.uVx.value.push(new THREE.Vector3(1e4, 1e4, 1e4)); U.uVc.value.push(new THREE.Color(1, 1, 1)); U.uVb.value.push(new THREE.Color(0, 0, 0)); }
for (let i = 0; i < NL; i++) { U.uLp.value.push(new THREE.Vector4(0, -99, 0, .01)); U.uLc.value.push(new THREE.Color(0, 0, 0)); U.uLn.value.push(new THREE.Vector3(-1e4, -1e4, -1e4)); U.uLx.value.push(new THREE.Vector3(1e4, 1e4, 1e4)); }
export const NS = 4; for (let i = 0; i < NS; i++) U.uLm.value.push(new THREE.Matrix4());
/* the shader only knows a handful of rooms and lamps, so the nearest ones to anybody's camera get the slots */
export const ROOMS = [], LAMPS = [];
export function room(x0, y0, z0, x1, y1, z1, col) { const l = col[0] * .3 + col[1] * .6 + col[2] * .1; return ROOMS.push({ a: [x0, y0, z0], b: [x1, y1, z1], c: col.map(v => v * .4 + l * .6) }) - 1; }
export function lamp(x, y, z, rad, col, k = 1) { const c = new THREE.Color(col), l = c.r * .3 + c.g * .6 + c.b * .1 ; if (c.r >= c.g && c.g >= c.b && c.g > c.r * .3) c.lerp(new THREE.Color(l * 1.06, l * 1.0, l * .86), .62); /* bulbs are warm white, not orange. Neon keeps its colour */ return LAMPS.push({ p: [x, y, z], rad, c: c.multiplyScalar(k) }) - 1; }
/* who is nearest gets the slots. Lamps keep the slot they have, so nothing flickers when the order changes */
export const slots = new Array(NL - 1).fill(null);
function wire() { for (const l of LAMPS) if (l.room === undefined) { l.room = null; let bv = 1e9; for (const r of ROOMS) if (l.p[0] > r.a[0] - .1 && l.p[0] < r.b[0] + .1 && l.p[1] > r.a[1] - .5 && l.p[1] < r.b[1] + .3 && l.p[2] > r.a[2] - .1 && l.p[2] < r.b[2] + .1) { const v = (r.b[0] - r.a[0]) * (r.b[2] - r.a[2]); if (v < bv) { bv = v; l.room = r; } } if (l.room) { const r = l.room, A = Math.max(12, (r.b[0] - r.a[0]) * (r.b[2] - r.a[2])); (r.bn ??= new THREE.Color(0, 0, 0)).add(l.c.clone().multiplyScalar(26 / (A + 26))); } } }
export function tickLights(P) { wire(); const dr = (p, r) => Math.hypot(Math.max(r.a[0] - p.x, 0, p.x - r.b[0]), Math.max((r.a[1] - (p.y ?? 1)) * 1.5, 0, ((p.y ?? 1) - r.b[1]) * 1.5), Math.max(r.a[2] - p.z, 0, p.z - r.b[2])); for (const r of ROOMS) r.d = Math.min(...P.map(p => dr(p, r))); const R = [...ROOMS].sort((a, b) => a.d - b.d).slice(0, NV); for (let i = 0; i < NV; i++) { const r = R[i]; if (!r) { U.uVn.value[i].setScalar(1e4); U.uVx.value[i].setScalar(1e4); continue; } U.uVn.value[i].fromArray(r.a); U.uVx.value[i].fromArray(r.b); U.uVc.value[i].setRGB(...r.c); r.bn ? U.uVb.value[i].copy(r.bn) : U.uVb.value[i].setRGB(0, 0, 0); }
  for (const l of LAMPS) l.d = Math.min(...P.map(p => Math.hypot(l.p[0] - p.x, l.p[2] - p.z, (l.p[1] - (p.y ?? 1)) * .7) + (l.room ? Math.min(6, dr(p, l.room)) * 1.6 : 2))); const L = [...LAMPS].sort((a, b) => a.d - b.d).slice(0, NL - 1), top = L.slice(0, NS); for (let i = 0; i < NL - 1; i++) { const s = slots[i]; if (s && (i < NS ? !top.includes(s) : top.includes(s) || !L.includes(s))) slots[i] = null; } for (const l of L) { if (slots.includes(l)) continue; const t = top.includes(l), k = slots.findIndex((s, i) => !s && (t ? i < NS : i >= NS)); if (k >= 0) { slots[k] = l; if (k < NS) { l.fresh = 1; U.uLk.value[k] = 0; } } }
  for (let i = 0; i < NL - 1; i++) { const l = slots[i]; if (!l) { U.uLp.value[i].w = .01; continue; } U.uLp.value[i].set(...l.p, l.rad); U.uLc.value[i].copy(l.c); if (l.room) { U.uLn.value[i].fromArray(l.room.a); U.uLx.value[i].fromArray(l.room.b); } else { U.uLn.value[i].setScalar(-1e4); U.uLx.value[i].setScalar(1e4); } } }
/* outside after dark: the seven nearest posts, and the beams of the three nearest cars somebody is driving */
let OL = null; export function streetLights(P, posts, cars, slow) { const V = U.uSl.value, D = U.uSd.value; if (U.uNight.value < .3) return; if (slow || !OL) { OL = posts.map(l => [Math.min(...P.map(p => Math.hypot(l[0] - p.x, l[2] - p.z))), l]).filter(q => q[0] < 75).sort((a, b) => a[0] - b[0]).slice(0, NO - NH); for (let i = 0; i < NO - NH; i++) { const q = OL[i]; if (!q) { V[i].w = 0; continue; } V[i].set(q[1][0], q[1][1], q[1][2], (U.uNight.value > .9 ? 620 : 260) * Math.min(1, (75 - q[0]) / 20)); D[i].set(0, -1, 0, .34); } }
  const C = cars.map(c => [Math.min(...P.map(p => Math.hypot(c.p1.x - p.x, c.p1.z - p.z))), c]).filter(q => q[0] < 55).sort((a, b) => a[0] - b[0]); for (let i = 0; i < NH; i++) { const q = C[i], k = NO - NH + i; if (!q) { V[k].w = 0; continue; } const m = q[1].mesh, f = tv.set(0, -.07, -1).normalize().applyQuaternion(m.quaternion); D[k].set(f.x, f.y, f.z, .80); V[k].set(m.position.x + f.x * (q[1].hl - .1), m.position.y + .72, m.position.z + f.z * (q[1].hl - .1), 150 * Math.min(1, (55 - q[0]) / 10)); } } const tv = new THREE.Vector3();
export const flashIdx = () => NL - 1;

const VS_HEAD = `attribute vec4 aM; attribute vec4 aF; varying vec4 vM; varying vec4 vF; varying vec3 vW; varying vec3 vWN; varying float vBl;\n#ifdef TB_SKIN\nvarying vec3 vBd;\n#endif\n`;
const VS_BODY = `
  vM = aM; vF = aF;
  #ifdef TB_SKIN
  vBd = position;
  #endif
  { vec4 wp = vec4(transformed,1.);
  #ifdef USE_INSTANCING
  wp = instanceMatrix*wp;
  #endif
  vW = (modelMatrix*wp).xyz; vWN = inverseTransformDirection(transformedNormal, viewMatrix); }
`;
const FS_HEAD = `
#ifdef TB_SKIN
varying vec3 vBd; uniform vec4 uWd[6]; uniform float uBurn;
#endif
varying vec4 vM; varying vec4 vF; varying vec3 vW; varying vec3 vWN; varying float vBl; uniform vec4 uBl; uniform float uBt,uBf; uniform float uPbr; uniform sampler2D uRf; uniform mat4 uRm; uniform float uRk; float gR=0.; uniform sampler2DArray tA; uniform sampler2DArray tB; vec2 gN=vec2(0.); float gAO=1.; uniform float uT,uWet,uNight,uFogD; uniform vec3 uFogC;
uniform vec3 uVn[${NV}]; uniform vec3 uVx[${NV}]; uniform vec3 uVc[${NV}]; uniform vec4 uLp[${NL}]; uniform vec3 uLc[${NL}]; uniform vec3 uVb[${NV}]; uniform vec3 uLn[${NL}]; uniform vec3 uLx[${NL}]; uniform vec4 uSl[${NO}]; uniform vec4 uSd[${NO}]; uniform sampler2D uLs; uniform mat4 uLm[4]; uniform float uLk[4];
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
float ln(float d,float w,float a){return 1.-smoothstep(w-a,w+a,d);}       // antialiased line
float grid(float x,float w,float fw){float d=abs(fract(x-.5)-.5);return 1.-smoothstep(w-fw,w+fw,d);}
vec3 pal(float h){return h<.16?vec3(.52,.10,.07):h<.32?vec3(.07,.13,.24):h<.46?vec3(.70,.42,.14):h<.6?vec3(.10,.25,.20):h<.74?vec3(.70,.60,.42):h<.88?vec3(.09,.07,.10):vec3(.58,.24,.08);}
/* light that has already bounced: dim fill, darker where two surfaces meet, with the lit floor glowing back up at whatever faces it */
vec3 roomAmb(vec3 p,vec3 n,out vec3 bn,out float ins){vec3 a=vec3(1.);bn=vec3(0.);ins=0.;vec3 an=1.-abs(n);for(int i=0;i<${NV};i++){vec3 q=max(uVn[i]-p,p-uVx[i]);float d=max(q.x,max(q.y,q.z));float w=1.-smoothstep(-.7,.05,d);if(w<=0.)continue;vec3 lo=max(p-uVn[i],0.),hi=max(uVx[i]-p,0.);vec3 e=min(lo,hi);float oc=(1.-.42*an.x*exp(-e.x*2.2))*(1.-.42*an.z*exp(-e.z*2.2))*(1.-.34*an.y*exp(-lo.y*2.6))*(1.-.40*an.y*exp(-hi.y*1.7)); float H=max(uVx[i].y-uVn[i].y,.1); a=mix(a,uVc[i]*.30*oc,w); ins=max(ins,w); bn=mix(bn,uVb[i]*(.10+.55*max(0.,.5-n.y*.5))*exp(-lo.y/H*1.3)*oc,w);}return a;}
/* four taps of the lamp's own depth map, spread in a turning cross */
float lampSh(int i,vec3 p){vec4 q=uLm[i]*vec4(p,1.);if(q.w<=.05)return 1.;vec3 s=q.xyz/q.w;if(abs(s.x)>.985||abs(s.y)>.985)return 1.;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*1.5708;vec2 o=vec2(cos(a),sin(a))*.0065,b=vec2(float(i%2),float(i/2))*.5;float z=s.z*.5+.5-.0011-.0065/max(q.w,.6)*.6,r=0.;for(int k=0;k<4;k++){vec2 u=s.xy+o*(k<2?1.6:.7);o=vec2(-o.y,o.x);r+=step(z,texture2D(uLs,b+(clamp(u,-.99,.99)*.5+.5)*.5).r);}return r*.25;}
vec4 gB; // one PBR surface: colour, normal, roughness, occlusion
void pbr(inout vec3 c,inout float ro,vec2 uv,float l,float cs,float ns,float rs){ vec4 a=texture(tA,vec3(uv,l)); gB=texture(tB,vec3(uv,l)); gB.rgb*=gB.rgb*4.; c*=mix(vec3(1.),gB.rgb,cs); gN+=(a.xy*2.-1.)*ns; ro=clamp(ro+(a.z-.5)*rs,.05,1.); gAO*=a.w; }
/* the eye's ray in the wall's own metres: x along it, y up, z in */
vec3 tray(vec2 p){ vec3 X=dFdx(vW),Y=dFdy(vW); vec2 a=dFdx(p),b=dFdy(p); float d=a.x*b.y-a.y*b.x; d=abs(d)<1e-12?1e-12:d; vec3 V=normalize(vW-cameraPosition),n=normalize(vWN); return vec3(dot(V,(X*b.y-Y*a.y)/d),dot(V,(Y*a.x-X*b.x)/d),max(.06,-dot(V,n))); }
vec3 pane(vec2 p,vec2 s,float hh,float lit,vec3 v){ vec2 u=p/max(s,vec2(.01)); float a=h1(hh*7.+1.),b=h1(hh*31.+2.),e=h1(hh*57.+3.); vec3 lo=vec3(-.5-a,-.75,0.),hi=vec3(s.x+.5+b,s.y+.55,2.4+e*1.6); vec3 t3=vec3(((v.x>0.?hi.x:lo.x)-p.x)/(abs(v.x)<1e-4?1e-4:v.x),((v.y>0.?hi.y:lo.y)-p.y)/(abs(v.y)<1e-4?1e-4:v.y),hi.z/v.z); float t=min(t3.x,min(t3.y,t3.z)); vec3 h=vec3(p,0.)+v*t;
  vec3 wl=a<.25?vec3(.42,.33,.24):a<.5?vec3(.22,.33,.33):a<.75?vec3(.40,.22,.18):vec3(.36,.36,.30); vec3 g; if(t==t3.y)g=v.y>0.?vec3(.52,.48,.42):vec3(.20,.12,.08)*(.8+.4*step(.5,fract(h.x*3.))); else if(t==t3.x)g=wl*.72; else { g=wl; float X=h.x-lo.x,W=hi.x-lo.x; if(b<.6){ vec2 r=abs(vec2(X-W*(.3+.4*e),h.y-s.y*.62))-vec2(.34,.26); float m=max(r.x,r.y); g=m<0.?(m>-.05?vec3(.10,.06,.04):pal(e*.97)*1.1):g; } if(h.y<lo.y+.95+.5*a&&abs(X-W*(.25+.5*b))<.62)g=vec3(.14,.08,.05)+.05*step(.9,fract(h.y*2.6)); if(h.y>lo.y+1.5&&e>.62&&abs(X-W*.72)<.42&&h.y<lo.y+2.6)g=mix(vec3(.08,.05,.04),pal(fract(floor(X*17.)*.37+floor(h.y*3.)*.71)),step(.18,fract(h.y*3.))*.8); }
  float dl=exp(-h.z*.75); g*=mix(.10+.34*dl,1.25-.12*h.z,lit)*mix(vec3(1.),vec3(1.25,.86,.52),lit);
  if(a>.42){ float cw=.16+.16*b; float x=min(u.x,1.-u.x)+v.x/v.z*.05*(u.x<.5?1.:-1.); if(x<cw)g=mix(wl.brg,vec3(.55,.48,.38),e)*(.5+.26*sin(p.x*58.)+.2*sin(p.x*23.))*mix(.62,1.1,lit); } else if(b>.35){ float y=1.-u.y; float dn=.12+.62*e; if(y<dn)g=vec3(.62,.55,.42)*(e>.5?.72+.28*smoothstep(.15,.5,abs(fract(p.y/.07)-.5)):.92-.25*smoothstep(dn-.03,dn,y))*mix(.62,1.15,lit); }
  vec3 V=normalize(vW-cameraPosition),R=reflect(V,normalize(vWN)); float az=atan(R.x,R.z)*7.,bd=.05+.16*h1(floor(az))+.05*h1(floor(az*3.)); vec3 sk=mix(vec3(.80,.72,.68),vec3(.24,.42,.78),smoothstep(-.02,.55,R.y)); sk=mix(sk,vec3(.95,.90,.88),smoothstep(.55,.75,fbm(vec2(az*.5,R.y*9.)))*.6*step(0.,R.y)); sk=mix(vec3(.17,.12,.11),sk,smoothstep(bd-.01,bd+.015,R.y)); float fr=.13+.87*pow(1.-clamp(dot(R,normalize(vWN)),0.,1.),3.5); return mix(g,sk,fr*(1.-lit*.55)); }
/* two real walls: a tidy one and one that has been repointed for a century. Rain runs and soot on top */
void brickw(inout vec3 c,inout float ro,vec2 p,vec2 q,float sd){ vec3 k=c; if(sd<.55)pbr(c,ro,p/1.2,1.,1.,1.,.8); else pbr(c,ro,p/vec2(2.4,1.2),17.,1.,1.,.8); float mo=gB.a*smoothstep(.10,.22,dot(k,vec3(.33))); c=mix(c,mix(c,vec3(.36,.33,.30),.35),mo); float st=fbm(vec2(q.x*1.7,q.y*.16)); c*=mix(.70,1.06,smoothstep(.30,.62,st)); c*=mix(.86,1.05,fbm(q*.4+9.)); }
void paint(inout vec3 c,inout float ro,inout float me,inout float al){
  float id=vM.x; vec2 p=vF.xy; vec2 s=vF.zw; float fw=max(fwidth(p.x),fwidth(p.y))+1e-5; float far=smoothstep(.02,.12,fw);
  bool face=s.x>.0; float seed=h2(floor(s*37.+.5)+floor(vM.yy*91.)); vec2 q=p+seed*17.;
  float bl=fbm(q*1.1); float bs=smoothstep(.20,.75,bl);
  #ifndef TB_SKIN
  { float L=dot(c,vec3(.25,.65,.10)); float k=(id>1.5&&id<3.5)?.12:(id<1.5&&id>.5)||(id>26.5&&id<27.5)?.66:(id>7.5&&id<8.5)||(id>20.5&&id<21.5)?.55:id>16.5&&id<17.5||id>31.5?1.:.80; c=mix(vec3(L),c,k); }
  #endif
  if(id<.5){ c*=mix(.95,1.04,bs); if(me>.5)pbr(c,ro,p/.5,12.,.9,.8,.7); else pbr(c,ro,q,0.,.8,.55,.6); }
  else if(id<1.5) brickw(c,ro,p,q,seed);
  else if(id<2.5) { pbr(c,ro,p/2.6,2.,1.,1.,.6); { vec4 g=texture(tB,vec3(p/5.7+.31,19.)); c*=mix(vec3(1.),g.rgb*g.rgb*4.,.55); } gR=uWet*.5; ro=mix(ro,ro*.4,uWet); c*=mix(1.,.68,uWet); }
  else if(id<3.5){ // road
    vec2 w=vW.xz; float a=smoothstep(.46,.51,fbm(w*.16)),b=smoothstep(.55,.57,fbm(w*.45+40.)); pbr(c,ro,w/3.,3.,1.,.9,.5); c*=mix(.90,1.08,a); c*=1.-.09*b;
    float pt=mix(.70,.585,uWet); float pf=fbm(w*.21+vec2(3.,8.)); float pud=smoothstep(pt,pt+.009,pf); c*=1.-.30*smoothstep(pt-.05,pt,pf)*(1.-pud); gR=max(pud,uWet*.45); ro=mix(ro,ro*.6,uWet); ro=mix(ro,.04,pud); c=mix(c,c*.42,pud); gN*=1.-pud*.97; c*=mix(1.,.6,uWet*.7); }
  else if(id<4.5){ pbr(c,ro,p/1.6,4.,1.,.9,.8); c*=.92+.14*h1(seed*7.+floor(p.y/.9)); }
  else if(id<5.5){ // checker
    vec2 b=p/.46; float ck=mod(floor(b.x)+floor(b.y),2.); c=mix(c,c*vec3(.50,.42,.56),ck); ro=.42; pbr(c,ro,p/.92,13.,1.,.8,.9); c*=.95+.09*h2(floor(b)); gR=.75; ro*=.62; }
  else if(id<6.5){ // chipped paint over rust
    pbr(c,ro,q/2.,6.,.9,.35,.7); float ed=face?min(min(p.x,s.x-p.x),min(p.y,s.y-p.y)):.3; float nz=gB.a*.72+.14+(fbm(q*2.1)-.5)*.35; float th=.735-.12*exp(-ed*18.)-(face?.10*(1.-smoothstep(0.,.18,p.y)):0.); float a=smoothstep(th,th+.014+fw*.5,nz);
    c*=mix(.97,1.02,bs); vec3 rs=mix(vec3(.24,.075,.028),vec3(.44,.18,.07),smoothstep(.35,.65,vn(q*13.))); { vec4 g=texture(tB,vec3(q/1.3,18.)); rs=vec3(.27,.105,.05)*g.rgb*g.rgb*4.; } c=mix(c,rs,a); c=mix(c,vec3(.55,.52,.47),smoothstep(th-.022,th-.012,nz)*(1.-a)*.55); ro=mix(ro,.88,a); me=mix(me,.0,a); gN*=1.+a*2.2; gN+=(vec2(vn(q*90.),vn(q*90.+9.))-.5)*.5*a*(1.-far); }
  else if(id<7.5){ // ribs
    float f=fract(p.y/.11); float r=smoothstep(.0,.25,f)-smoothstep(.55,.95,f); float nr=1.-smoothstep(.03,.09,fw); c*=mix(.9,.70+.42*r,nr); gN.y+=(smoothstep(.0,.14,f)*(1.-smoothstep(.14,.3,f))*-1.+smoothstep(.5,.75,f)*(1.-smoothstep(.75,.98,f)))*.75*nr; pbr(c,ro,q/2.,6.,.8,.5,.7); c=mix(c,c*vec3(.75,.5,.38),smoothstep(.60,.66,gB.a)*.8); }
  else if(id<8.5){ pbr(c,ro,p/vec2(1.9,.92),10.,1.,1.,.7); c*=mix(.95,1.04,bs); }
  else if(id<9.5){ // rug
    vec2 m=min(p,s-p); float bd=min(m.x,m.y); vec2 b=vec2((p.x-s.x*.5),(p.y-s.y*.5)); float cy=fract(b.y/.62+.5)-.5; float dm=abs(b.x)*1.5+abs(cy)*.62*1.25; vec3 red=c,nav=vec3(.06,.05,.12),gold=vec3(.62,.30,.09),pk=vec3(.55,.16,.14);
    vec3 k=red; k=mix(k,nav,step(dm,.40)); k=mix(k,red*1.25,step(dm,.33)); k=mix(k,gold,step(dm,.22)*step(.12,dm)); k=mix(k,pk,step(dm,.09));
    if(bd<.24){k=nav; vec2 t=fract(p/.17)-.5; k=mix(k,gold,step(abs(t.x)+abs(t.y),.28)); k=mix(k,red,step(abs(t.x)+abs(t.y),.13));} if(bd<.05)k=red*.7; if(bd>.24&&bd<.27)k=gold; float cl=fw/.05; c=mix(k,red*.8,clamp(cl*.12,0.,.6)); ro=.95; pbr(c,ro,p/.16,7.,.7,.9,.3); }
  else if(id<10.5){ // awning
    float st=step(.5,fract(p.x/.72)); c=mix(c,c*vec3(1.45,1.32,1.3)+.015,st*.55); c*=mix(.86,1.08,smoothstep(.40,.44,fbm(q*vec2(.9,2.4)))); ro=.9; pbr(c,ro,p/.22,7.,.8,.8,.3); }
  else if(id<11.5){ ro=.24; pbr(c,ro,p/1.2,11.,1.,1.,1.); }
  else if(id<12.5){ // a window: glass, blinds, and a room behind it that shifts as you walk past
    float wh=dot(vW.xz,abs(normalize(vWN).zx)), ws=sign(dFdx(wh)*dFdx(p.x)+dFdy(wh)*dFdy(p.x)); float hh=h2(floor(vec2(wh-ws*p.x,vW.y-p.y)*2.+.37)); float lit=step(.5,h1(hh*13.))*uNight; c=pane(p,s,hh,lit,tray(p)); ro=.12; me=0.; al=lit*smoothstep(.02,.3,max(c.r,c.g)); }
  else if(id<13.5){ ro=.84; pbr(c,ro,p/.26,9.,.22,.35,.3); }
  else if(id<14.5){ // river
    vec2 w=vW.xz; float a=sin(w.x*.35+uT*.6+sin(w.y*.22+uT*.4)*2.+vn(w*.25)*5.),b=sin(w.y*.8-uT*.8+vn(w*.5)*7.); float k=smoothstep(.55,.62,a*.5+b*.35+.18); c=mix(c,vec3(.34,.55,.80),k*.45); c=mix(c,vec3(1.,.86,.66),smoothstep(.93,.96,a*b)*.55); ro=.14; }
  else if(id<15.5){ // spines on a shelf
    float R=s.y>.62?.33:s.y; float rw=floor(p.y/R),y=p.y-rw*R; float sd=seed+rw*7.3; float k=p.x/.034; float i=floor(k); float hh=h1(i+sd*31.); float top=(R-.03)*(.72+.24*h1(i*3.1+sd)); vec3 k3=pal(h1(i*1.7+sd*5.)); k3=mix(vec3(dot(k3,vec3(.33))),k3,.62)*.72; float gap=step(.93,h1(floor(k/7.)+sd*3.)); bool on=y<top&&gap<.5; c=on?k3*(.7+.6*hh):vec3(.030,.022,.018)*(1.-.5*y/R); float band=step(abs(y-top*.72),.010); c=on?mix(c,vec3(.55,.43,.25),band*.6):c; c*=1.-.6*ln(min(fract(k),1.-fract(k)),.1,fw/.034); c*=mix(.45,1.,smoothstep(R,R-.10,y)); c=mix(c,vec3(.085,.055,.045)*(1.-.4*y/R),smoothstep(.012,.05,fw)*.7); if(s.y>.62&&y>R-.03){ c=vec3(.16,.095,.055); ro=.55; } else ro=.8; }
  else if(id<16.5){ // boxed goods
    vec2 b=vec2(p.x/.17,p.y/.34); float i=floor(b.x); float r=h1(i+floor(b.y)*13.+seed*23.); float ht=.45+.45*h1(i*5.+floor(b.y)+seed); vec2 f=fract(b); vec3 k=pal(h1(r*9.)); k=mix(vec3(dot(k,vec3(.33))),k,.68)*.95; bool on=f.y<ht&&f.x>.06&&f.x<.94; vec3 g=mix(k,vec3(.8,.7,.5),step(abs(f.y-ht*.5),.09)*.75); c=on?g:c*.16; c*=mix(.5,1.,smoothstep(1.,.7,f.y)); if(f.y>.93){ c=vec3(.17,.105,.065); ro=.55; } }
  else if(id<17.5){ ro=.72; pbr(c,ro,p/.4,15.,.7,.8,.4); }
  else if(id<18.5){ c*=mix(.86,1.05,smoothstep(.34,.4,fbm(vW.xz*3.))); ro=mix(.8,.4,uWet); vec3 cc=c; pbr(cc,ro,vW.xz/3.,3.,1.,.8,.4); c=mix(c,cc,.5); } // road paint
  else if(id<19.5){ float r=fract(p.y/.055); float l=step(.35,r)*step(r,.62)*step(.12,p.x/s.x)*step(p.x/s.x,.5+.38*h1(floor(p.y/.055)+seed*9.)); c=mix(c,vec3(.12,.10,.16),l*.75*(1.-smoothstep(.012,.05,fw))); }
  else if(id<20.5){ ro=.86; pbr(c,ro,p/.20,7.,1.,1.,.3); }
  else if(id<21.5){ ro=.86; pbr(c,ro,q/2.,5.,1.,1.,.5); c*=mix(.94,1.04,bs); }
  else if(id<22.5){ // clock face
    vec2 u=(p/s-.5)*2.; float r=length(u); float a=atan(u.x,u.y); c=mix(vec3(.80,.70,.50),vec3(.62,.50,.32),smoothstep(.55,1.,r)); float k=fract(a/6.28318*12.+.5)-.5; c=mix(c,vec3(.07,.04,.05),step(abs(k)*r,.065)*step(.62,r)*step(r,.84)); c=mix(c,vec3(.07,.04,.05),ln(abs(r-.90),.012,.02)); }
  else if(id<23.5){ float k=fract(p.y/.09); c*=.72+.4*step(.45,k); pbr(c,ro,p/.3,14.,.9,1.,.4); }
  else if(id<24.5){ pbr(c,ro,p/.085,7.,.42*(1.-far),.20,.25); c*=mix(.93,1.05,bs); }
  else if(id<25.5){ pbr(c,ro,p/.26,8.,.8,.9,.9); }
  else if(id>26.5&&id<27.5){ // a whole wall of windows set into brick or stone, floors and shops worked out from its size
    if(abs(vWN.y)>.5){ c*=.55; ro=.95; } else { vec3 v=tray(p); vec3 w0=c; float sd0=h2(floor(s*2.+.7)); bool stn=dot(c,vec3(.33))>.42; if(stn)pbr(c,ro,p/vec2(1.9,.92),10.,1.,.8,.7); else brickw(c,ro,p,p,sd0); vec3 trim=stn?w0*1.12:mix(w0,vec3(.72,.62,.48),.72);
      float cols=max(1.,floor(s.x/2.7)),cw=s.x/cols,rows=max(1.,floor((s.y-4.6)/3.2)); vec2 cell=vec2(cw,3.2); vec2 u=vec2(p.x,p.y-4.); vec2 k=floor(u/cell),f=u-k*cell; float sd=h2(floor(s*2.+.37)); vec2 sz=vec2(min(1.25,cw*.5),1.85); if(sd>.55)sz=vec2(min(1.9,cw*.66),1.7); if(sd<.2)sz=vec2(min(1.0,cw*.4),2.05); vec2 o0=vec2((cw-sz.x)*.5,.72); float hh=h2(k+floor(s*2.+.37));
      bool up=u.y>0.&&k.y<rows; if(!up&&u.y<=0.){ cw=s.x/max(1.,floor(s.x/4.2)); k=vec2(floor(p.x/cw),-3.); f=vec2(p.x-k.x*cw,p.y); sz=vec2(cw-.9,2.35); o0=vec2(.45,.75); hh=h2(k+floor(s*2.+.37)); up=true; }
      vec2 q=f-o0; vec2 dd=max(-q,q-sz); float e=max(dd.x,dd.y); float sill=step(abs(q.x-sz.x*.5),sz.x*.5+.14)*step(-.17,q.y)*step(q.y,0.); float lin=step(abs(q.x-sz.x*.5),sz.x*.5+.16)*step(sz.y,q.y)*step(q.y,sz.y+.30);
      c*=mix(.80,1.,smoothstep(0.,1.6,p.y)); c*=1.-.35*(1.-smoothstep(0.,.22,s.y-p.y)); if(up){ c*=1.-.38*step(abs(q.x-sz.x*.5),sz.x*.5+.10)*smoothstep(-.55,-.17,q.y)*step(q.y,-.17); c=mix(c,trim,max(sill,lin)); c*=1.-.25*lin*smoothstep(sz.y+.05,sz.y,q.y); }
      float fl=smoothstep(.05,.02,abs(p.y-3.72)); c=mix(c,trim*.9,step(3.55,p.y)*step(p.y,3.86));
      if(up&&e<0.){ vec2 h=q+v.xy/max(v.z,.08)*.17; vec2 hd=max(-h,h-sz); if(max(hd.x,hd.y)>0.){ c=w0*(h.y<0.?.95:h.y>sz.y?.26:.5); gN*=.3; } else { float fr=min(min(h.x,sz.x-h.x),min(h.y,sz.y-h.y)); float br=min(abs(h.x-sz.x*.5)-.022,abs(h.y-sz.y*.52)-.03); if(k.y<-2.)br=min(abs(fract(h.x/1.2)-.5)*1.2-.03,abs(h.y-sz.y*.78)-.03); float fm=1.-smoothstep(-fw*.6,fw*.6,min(fr-.065,br)); float lit=step(k.y<-2.?.25:.56,hh)*uNight; vec3 g=pane(h,sz,hh,lit,v); c=mix(g,stn?vec3(.10,.10,.12):vec3(.50,.46,.40)*mix(.45,1.4,sd),fm); ro=mix(.12,.6,fm); al=lit*(1.-fm)*smoothstep(.02,.3,max(g.r,g.g)); gN*=0.; gAO=1.; c*=mix(.55,1.,smoothstep(0.,.20,sz.y-h.y)); } } } }
  else if(id>27.5&&id<28.5){ // curtain wall
    if(abs(vWN.y)>.5){ c*=.5; } else { vec2 u=vec2(p.x/1.5,p.y/3.5); vec2 f=fract(u),k=floor(u); float hh=h2(k+floor(s*2.+.37)); float sp=step(.80,f.y); float am=clamp(fw*1.2,0.,1.); vec3 g=mix(c*.42,c*1.1,hh*.5+.25*f.y); float lit=step(.62,h1(hh*17.))*uNight*(1.-sp); g=mix(g,c*.55,sp*.7); g=mix(g,vec3(1.,.70,.36),lit*.85); float mu=max(1.-smoothstep(.02,.045,min(f.x,1.-f.x)),1.-smoothstep(.01,.025,min(f.y,1.-f.y))); c=mix(g,vec3(.10,.11,.13),mu*(1.-am*.7)); ro=mix(.05+.05*hh,.45,mu); me=mix(.75,.4,mu)*(1.-lit); al=lit*(1.-mu); gN+=(vec2(h2(k+3.),h2(k+8.))-.5)*.035*(1.-mu); } }
  else if(id>28.5&&id<29.5){ vec2 w=vW.xz; float a=fbm(w*.09),b=fbm(w*.7+20.),pt=vn(w*.13+40.); vec2 r=vec2(w.x*.82-w.y*.57,w.x*.57+w.y*.82); vec3 k=c; pbr(c,ro,w/1.35,16.,1.,1.1,.6); vec3 c2=k; float r2=ro; vec2 n1=gN; float o1=gAO; gAO=1.; pbr(c2,r2,r/2.1,16.,1.,1.1,.6); float mx=smoothstep(.42,.58,fbm(w*.5+3.)); c=mix(c,c2,mx); gN=mix(n1,gN,mx); gAO=mix(o1,gAO,mx);
    c*=mix(.72,1.16,a)*mix(.84,1.12,b); c=mix(c,c*vec3(1.45,1.12,.62),smoothstep(.45,.75,pt)*.55); float dt=smoothstep(.70,.80,fbm(w*.31+80.)); c=mix(c,vec3(.17,.105,.06)*(.7+.6*b),dt*.75); gN*=1.-far*.8; ro=.9; }
  else if(id>30.5&&id<31.5){ vec2 w=vW.xz; vec2 f1=w*1.3+vec2(uT*.22,uT*.13),f2=w*3.1-vec2(uT*.18,-uT*.26); gN+=vec2(vn(f1)-.5+(vn(f2)-.5)*.5,vn(f1+31.)-.5+(vn(f2+17.)-.5)*.5)*.42*(1.-far*.7); c*=mix(.75,1.15,fbm(w*.10+uT*.01)); float cg=1.-smoothstep(.02,.09,abs(vn(w*2.2+uT*.3)-vn(w*2.2-uT*.25+9.))); c+=vec3(.10,.16,.15)*cg*(1.-far); ro=.05; me=.15; }
  else if(id>29.5&&id<30.5){ vec2 w=vW.xz; float a=fbm(w*.12),b=sin(w.y*4.2+fbm(w*.8)*7.+w.x*.6); c*=mix(.90,1.08,a)*(1.+b*.035*(1.-far)); c*=mix(1.,.62,smoothstep(368.,376.,w.y)); ro=.95; gN+=(vec2(vn(w*26.),vn(w*26.+5.))-.5)*.6*(1.-far)+vec2(0.,b*.12*(1.-far)); }
  else if(id>31.5&&id<32.5){ // sprays of leaves, cut out of a card
    vec2 r=(p-s.x)/s.y-1.; float n0=0.; vec3 k=c*.8; float edge=length(r)+(vn(p*9.)-.5)*.5; for(int L=0;L<3;L++){ vec2 g=(L==1?vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8):L==2?vec2(p.x*.3+p.y*.95,-p.x*.95+p.y*.3):p)/.105+float(L)*7.3; vec2 i=floor(g); float a=h2(i+3.)*6.283,b=h2(i+9.); vec2 f=fract(g)-.5-(vec2(h2(i),h2(i+5.))-.5)*.34; f=vec2(f.x*cos(a)+f.y*sin(a),-f.x*sin(a)+f.y*cos(a)); float w=.27*(1.-f.x*f.x*4.2)*(1.-.35*f.x); if(abs(f.y)<w&&abs(f.x)<.49){ n0=1.; k=c*(.70+.62*b)*(1.-.30*smoothstep(.05,.0,abs(f.y)))*(.82+.4*abs(f.y)/max(w,.02)); k=mix(k,k*vec3(1.25,.95,.6),step(.8,b)); gN+=vec2(f.y,f.x)*.8; } }
    float fr=smoothstep(.02,.05,fw); if(edge>1.||n0<.5&&h2(floor(p/.05)+3.)>fr*.8)discard; c=k; ro=.62; }
  else { float fn=1.-smoothstep(.0006,.003,fw); float a=vn(vec2(p.x*90.,p.y*420.+vn(p*40.)*3.)),b=vn(vec2(p.x*22.,p.y*90.)+9.); c*=1.+((a-.5)*.13+(b-.5)*.10)*fn; ro=clamp(ro+(a-.5)*.12*fn,.05,1.); }
  if(face&&min(s.x,s.y)>.05&&id<13.){ // brushed light on top edges, grime at the foot
    float ed=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y)); float w=clamp(min(s.x,s.y)*.05,.004,.022); float e=ln(ed+(vn(q*7.)-.5)*w*1.3,w,fw)*(1.-smoothstep(w*1.,w*3.5,fw)); 
    if(id!=12.&&id!=9.&&id!=3.&&id!=2.&&id!=5.&&id!=11.)c=mix(c,c*1.16+.006,e*.5);
    if(abs(vWN.y)<.5&&s.y>.6)c*=mix(.80,1.,smoothstep(0.,min(1.1,s.y*.45),p.y)); }
}
`;
import { BL_V } from './knock.js';
export function hook(m, extra) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); if (m.userData.wounds) { sh.uniforms.uWd = m.userData.wounds; sh.uniforms.uBurn = m.userData.burn; }
    sh.vertexShader = VS_HEAD + BL_V + sh.vertexShader.replace('#include <project_vertex>', VS_BODY + '#include <project_vertex>\n vBl=0.;\n #ifndef TB_SKIN\n if(uBl.w>.5){ vec4 kb=knock(vW); vW=kb.xyz; vBl=kb.w; mvPosition=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mvPosition; }\n #endif\n');
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', '#include <common>\n' + FS_HEAD);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\n float pR=vM.y,pM=vM.z,pA=0.; paint(diffuseColor.rgb,pR,pM,pA);\n float bE=0.; if(vBl>0.){ vec2 bq=abs(vWN.y)>.6?vW.xz:vec2(vW.x+vW.z,vW.y); float bn=fbm(bq*.16+3.),b2=fbm(bq*.9); float ba=clamp(vBl*1.25-bn*.35,0.,1.); diffuseColor.rgb*=mix(vec3(1.),vec3(.17,.145,.13)*(.55+b2),ba); pR=mix(pR,.95,ba); pM*=1.-ba; pA*=1.-ba; bE=smoothstep(.70,.90,fbm(bq*.23+vec2(0.,-uBt*.03))*.75+fbm(bq*1.1)*.35)*smoothstep(.35,.8,ba)*exp(-max(0.,uBt-4.)*.07)*(.6+.4*sin(uBt*7.+bn*40.)); }\n #ifdef TB_SKIN\n for(int i=0;i<6;i++){ if(uWd[i].w>0.){ vec3 d=vBd-uWd[i].xyz; d.y*=d.y<0.?.55:1.; float r=length(d)/uWd[i].w+(vn(vBd.xy*70.+vBd.z*40.)-.5)*.9; float a=1.-smoothstep(.85,1.15,r); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.008,.010),vec3(.02,.004,.006),1.-smoothstep(.12,.32,r)),a*.93); pR=mix(pR,.30,a); } }\n if(uBurn>.01){ float n=fbm(vBd.xy*14.+vBd.z*9.); float a=smoothstep(1.-uBurn*1.05,1.1-uBurn*.9,n+.25); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.014,.016),a*.92); pA+=0.; }\n #endif\n #ifdef TB_GLASS\n vec2 gu=vF.xy; float gb=smoothstep(.02,.0,abs(fract((gu.x*.8+gu.y*.7)*.42)-.5)-.12)*.13+smoothstep(.02,.0,abs(fract((gu.x*.8+gu.y*.7)*.42+.2)-.5)-.03)*.10; float ge=min(min(gu.x,vF.z-gu.x),min(gu.y,vF.w-gu.y)); diffuseColor.a=.09+gb+smoothstep(.03,.0,ge)*.3; diffuseColor.a*=mix(.12,1.,smoothstep(1.2,5.,length(vW-cameraPosition))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,1.),.7); pR=.12;\n #endif`);
    f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pM*.8;');
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 e0=dFdx(-vViewPosition),e1=dFdy(-vViewPosition); vec2 u0=dFdx(vF.xy),u1=dFdy(vF.xy); vec3 r1=cross(e1,normal),r2=cross(normal,e0); vec3 T=r1*u0.x+r2*u1.x,B=r1*u0.y+r2*u1.y; float dt=max(dot(T,T),dot(B,B)); if(dt>1e-20&&uPbr>0.){ float k=inversesqrt(dt); vec2 g=gN*uPbr; normal=normalize(normal+(T*k*g.x+B*k*g.y)*faceDirection); } }`);
    f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*(vM.w+pA*1.6);');
    f = f.replace('#include <lights_fragment_end>', `
      vec3 wn=normalize(vWN); vec3 bnc; float ins; vec3 amb=roomAmb(vW,wn,bnc,ins); irradiance=mix(irradiance,vec3(dot(irradiance,vec3(.3,.6,.1)))*mix(vec3(.99,1.,1.02),vec3(1.05,1.,.93),ins),max(.62,ins*.85));
      { float up=wn.y*.5+.5; amb*=gAO; irradiance*=amb; radiance=min(radiance,vec3(mix(30.,.9,ins)))*mix(vec3(1.),amb,.75); radiance=mix(radiance,vec3(dot(radiance,vec3(.3,.6,.1))),mix(.55,.30,ins));
        #if defined(USE_ENVMAP)
        if(uRk>.5&&gR>.01&&wn.y>.93&&vW.y<.5){ vec4 q=uRm*vec4(vW,1.); vec2 u=q.xy/q.w+gN*.018*(1.4-gR); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float bl=(.0015+.010*roughnessFactor); vec3 rf=texture2D(uRf,u).rgb*.4+(texture2D(uRf,u+vec2(bl,bl*.6)).rgb+texture2D(uRf,u+vec2(-bl,bl*.6)).rgb+texture2D(uRf,u+vec2(0.,-bl*1.6)).rgb)*.2; radiance=mix(radiance,min(rf,vec3(8.))*1.25,gR); } }
        #endif
        #if defined(USE_ENVMAP) && !defined(TB_GLASS) && !defined(TB_SKIN)
        /* car paint: metal flake underneath, a hard clear lacquer on top */
        if(metalnessFactor>.36&&metalnessFactor<.5&&roughnessFactor<.34&&vM.x<.5){ vec3 vn=normalize(vNormal)*faceDirection; float nv=clamp(dot(vn,geometryViewDir),0.,1.); float F=.045+.955*pow(1.-nv,5.); reflectedLight.indirectSpecular+=getIBLRadiance(geometryViewDir,vn,.03)*F*mix(vec3(1.),amb,.75);
          #if NUM_DIR_LIGHTS > 0
          vec3 hv=normalize(directionalLights[0].direction+geometryViewDir); reflectedLight.directSpecular+=directionalLights[0].color*pow(clamp(dot(vn,hv),0.,1.),900.)*F*22.*smoothstep(.75,1.,min(amb.x/max(gAO,.01),1.));
          #endif
        }
        #endif
        #if NUM_DIR_LIGHTS > 0
        { float id=vM.x; float thin=(id>25.5&&id<26.5)?.95:(id>16.5&&id<17.5)||id>31.5?1.25:(id>12.5&&id<13.5)?.75:(id>10.&&id<10.5)?.8:(id>23.5&&id<24.5)?.10:0.; if(thin>0.){ vec3 Ld=directionalLights[0].direction; float bk=pow(max(0.,dot(geometryViewDir,-normalize(Ld+normal*.35))),2.5)+.22*max(0.,-dot(normal,Ld)+.35); float o=smoothstep(.75,1.,min(amb.x/max(gAO,.01),1.)); reflectedLight.directDiffuse+=directionalLights[0].color*material.diffuseColor*(id>16.5?vec3(1.1,1.05,.55):vec3(1.25,.62,.36))*bk*thin*.42*o; }
          #ifdef TB_SKIN
          float rm=pow(1.-max(0.,dot(normal,geometryViewDir)),3.2); reflectedLight.indirectDiffuse+=irradiance*(material.diffuseColor*.55+.05)*rm*.42;
          #endif
        }
        #endif
        irradiance+=vec3(.25,.215,.175)*max(0.,-wn.y*.6+.25)*amb*(1.-uNight*.8)*(1.-uWet*.7)*2.2; // sun off the pavement
        irradiance+=bnc*3.14159*gAO;
        #if NUM_DIR_LIGHTS > 0
        IncidentLight ll; for(int i=0;i<${NL};i++){ vec3 d=uLp[i].xyz-vW; float l=length(d),R=uLp[i].w; if(l>=R||R<.1)continue; vec3 q=max(uLn[i]-vW,vW-uLx[i]); float inn=1.-smoothstep(.05,1.,max(q.x,max(q.y,q.z))); if(inn<=0.)continue; vec3 Lw=d/max(l,.05); float w=l/R; w=1.-w*w*w*w; float cone=i==${NL-1}?1.:mix(.13,1.,smoothstep(-.12,.62,Lw.y)); float sh=1.; if(i<4){ if(uLk[i]>.5&&dot(Lw,wn)>-.1&&Lw.y>.2)sh=lampSh(i,vW+wn*(.03+.012*l)); }
          vec3 col=uLc[i]*(w*w*inn*cone*21./(l*l+.7)); irradiance+=col*(.055+.05*sh)*gAO; if(dot(Lw,wn)>-.12){ ll.color=col*sh; ll.direction=normalize((viewMatrix*vec4(Lw,0.)).xyz); ll.visible=true; RE_Direct(ll,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
        if(uNight>.3){ for(int i=0;i<${NO};i++){ float s=uSl[i].w; if(s<.01)continue; vec3 d=uSl[i].xyz-vW; float l2=dot(d,d); if(l2>1600.)continue; vec3 Lw=d/sqrt(l2+.0001); float hd=step(${NO-NH}.,float(i)); float cs=dot(-Lw,uSd[i].xyz); float cn=smoothstep(uSd[i].w,mix(.86,.985,hd),cs); if(cn<=0.)continue; float fall=mix(1./(l2+3.),1./(l2*.22+9.),hd)*(1.-smoothstep(900.,1600.,l2)); vec3 col=mix(vec3(1.,.80,.56),vec3(1.,.95,.86),hd)*(s*cn*fall*(1.-ins)); irradiance+=col*.10*gAO; if(dot(Lw,wn)>-.05){ ll.color=col; ll.direction=normalize((viewMatrix*vec4(Lw,0.)).xyz); ll.visible=true; RE_Direct(ll,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } } }
        #endif
      }
      #include <lights_fragment_end>`);
    f = f.replace('#include <tonemapping_fragment>', `{ float fd=length(vW-cameraPosition); float fg=1.-exp(-fd*uFogD*.34-max(0.,fd-220.)*uFogD*.42); { vec3 q=gl_FragColor.rgb; if(!(q.r>=0.&&q.g>=0.&&q.b>=0.&&q.r+q.g+q.b<3e4)) gl_FragColor.rgb=diffuseColor.rgb*.1; } if(uBl.w>.5){ gl_FragColor.rgb+=vec3(3.4,.95,.16)*bE*1.6; vec3 bd=vec3(uBl.x,uBl.y+120.,uBl.z)-vW; float bl=length(bd); gl_FragColor.rgb+=diffuseColor.rgb*vec3(1.,.62,.30)*uBf*(max(dot(normalize(vWN),bd/bl),0.)+.12)*9000./(bl*bl+2500.); } gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogC,fg*.92); }\n#include <tonemapping_fragment>`);
    sh.fragmentShader = f; if (extra) extra(sh); m.userData.sh = sh;
  };
  m.customProgramCacheKey = () => 'tb' + (extra ? extra.name : '') + (m.defines?.TB_GLASS ? 'g' : '') + (m.defines?.TB_SKIN ? 's' : '');
  return m;
}
export const uber = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }));
export const uberSkin = () => { const m = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 })); m.defines = { ...m.defines, TB_SKIN: 1 }; m.userData.wounds = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }; m.userData.burn = { value: 0 }; return m; };
export const glass = hook(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1, metalness: 1 })); glass.defines = { ...glass.defines, TB_GLASS: 1 };
