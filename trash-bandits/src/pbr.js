import { THREE } from './core.js'; import { TEX } from './tex.js';
/* Sixteen tiling PBR surfaces, drawn once on the graphics card at start-up: height -> normal, plus roughness, occlusion, colour and a wear mask.
   The solid ones (brick, concrete, asphalt, wood, stone...) are then replaced by scanned photographs that travel inside the file, see tools/textures.py. tA = normal.xy, roughness, occlusion. tB = colour multiplier (x.5), mask. */
import { TA, TB } from './surf.js'; export { TA, TB };
const FS = `precision highp float; precision highp int; varying vec2 vUv; uniform float L; uniform float px; uniform int out2;
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} vec2 h22(vec2 p){return vec2(h2(p),h2(p+17.3));}
float N(vec2 u,vec2 f){vec2 p=u*f;vec2 i=floor(p),q=fract(p);q=q*q*q*(q*(q*6.-15.)+10.);vec2 a=mod(i,f),b=mod(i+1.,f);return mix(mix(h2(a),h2(vec2(b.x,a.y)),q.x),mix(h2(vec2(a.x,b.y)),h2(b),q.x),q.y);}
float F(vec2 u,float f){return N(u,vec2(f))*.5+N(u+.37,vec2(f*2.))*.27+N(u+.11,vec2(f*4.))*.15+N(u+.73,vec2(f*8.))*.08;}
vec3 V(vec2 u,float f){vec2 p=u*f,i=floor(p),q=fract(p);float a=9.,b=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 c=mod(i+g,f);vec2 r=g+h22(c)-q;float d=dot(r,r);if(d<a){b=a;a=d;id=h2(c+5.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
float box(vec2 f,vec2 j){vec2 d=min(f,1.-f)/j;return S(0.,1.,min(d.x,d.y));}
// crack lines: thin where noise crosses its middle
float crk(vec2 u,float f,float w){return 1.-S(0.,w,abs(F(u,f)-.5));}
float bl(vec2 u,float f,float sd,float an){vec2 p=u*f,i=floor(p),q=fract(p);float o=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,f)+sd;vec2 d=q-g-h22(c);float a=an+(h2(c+7.)-.5)*2.6;vec2 e=vec2(cos(a),sin(a));float t=dot(d,e),s=dot(d,vec2(-e.y,e.x))+t*t*(h2(c+3.)-.5)*.9;float w=.115*(1.-abs(t)/.95);if(abs(t)<.95)o=max(o,(1.-smoothstep(w*.3,w+.02,abs(s)))*(.45+.3*t+.3*h2(c+11.)));}return o;}
float turf(vec2 u){return max(max(bl(u,20.,1.,1.2),bl(u,27.,31.,2.9)*.86),max(bl(u,34.,63.,.2)*.72,bl(u,23.,97.,4.4)*.95));}
float hgt(vec2 u){ int k=int(L+.5); if(k==16)return turf(u);
 if(k==0){float s=1.-S(.0,.02,abs(N(u,vec2(3.,60.))-.5))*S(.6,.7,N(u+.3,vec2(6.)));return .5+.10*N(u,vec2(150.))+.12*F(u,6.)-.10*(1.-s);}
 if(k==1){vec2 g=u*vec2(4.,8.);g.x+=mod(floor(g.y),2.)*.5;vec2 id=mod(floor(g),vec2(4.,8.));vec2 f=fract(g);vec2 w=(vec2(N(u,vec2(40.)),N(u+.5,vec2(40.)))-.5)*vec2(.03,.10);float m=box(f+w,vec2(.055,.16));float r=h2(id+3.);float chip=S(.70,.80,F(u+r,24.));return m*(.62+.22*r)+m*.16*F(u,40.)-chip*m*.22+(1.-m)*.18*N(u,vec2(120.));}
 if(k==2){vec2 g=u*2.;vec2 id=mod(floor(g),2.);float m=box(fract(g),vec2(.014));float r=h2(id+9.);float pit=S(.74,.86,N(u,vec2(170.)));float cr=crk(u+r,3.,.010)*S(.52,.62,N(u,vec2(3.)));return m*(.7+.12*r)+m*.08*F(u,30.)-pit*.10*m-cr*.35*m;}
 if(k==3){vec3 v=V(u,120.);vec3 w=V(u+.31,64.);float a=(1.-S(.0,.55,v.x))*.35+(1.-S(.0,.5,w.x))*.30*step(.45,w.z);float cr=crk(u,3.,.006)*S(.5,.6,N(u+.2,vec2(3.)));return .35+a*.7+.2*F(u,4.)-cr*.5;}
 if(k==4){float g=u.y*6.;float id=floor(g);float f=fract(g);float m=S(0.,.05,min(f,1.-f));float r=h1(id+2.);vec2 q=vec2(u.x,u.y)+vec2(r,0.);float gr=N(q,vec2(5.,150.))*.5+N(q,vec2(11.,300.))*.3+N(q+.4,vec2(3.,60.))*.35;float kn=length((fract(vec2(u.x*2.+r*7.,f))-vec2(.5,.5))*vec2(1.,.30));float ring=step(.62,h1(id+8.))*(1.-S(.03,.12,kn));return m*(.6+.10*r+.30*gr)-ring*.10;}
 if(k==5){float t=F(u+vec2(F(u,5.),0.)*.08,5.);float s=N(u+vec2(t*.05,0.),vec2(14.,60.));return .5+.30*t+.10*s+.06*N(u,vec2(190.));}
 if(k==6){float d=F(u,3.);float c=F(u+.2,14.)*.65+F(u+.6,38.)*.35;float ch=S(.60,.625,c);return .62+.22*d+.04*N(u,vec2(130.))-ch*.17+ch*.12*N(u,vec2(140.));}
 if(k==7){vec2 g=u*vec2(48.);float tw=fract((g.x+g.y*1.)*.5+.0);float th=abs(sin(3.14159*(g.x+g.y)*.5));float cr=abs(sin(3.14159*g.x))*.35;return .3+.45*th+.2*cr+.14*N(u,vec2(48.,12.))+.12*F(u,4.);}
 if(k==8){vec3 v=V(u,34.);vec3 w=V(u+.4,70.);return .3+.5*S(.02,.30,v.y-v.x)+.15*S(.02,.3,w.y-w.x)-crk(u,3.,.012)*.25;}
 if(k==9){float b=N(u,vec2(7.,3.));vec2 q=u+vec2((b-.5)*.06,0.);float c=N(q,vec2(26.,5.));float s=N(q,vec2(120.,9.))*.55+N(q+.3,vec2(230.,14.))*.35;return .2+.45*S(.25,.75,c)+.40*s;}
 if(k==10){vec2 g=u*2.;g.x+=mod(floor(g.y),2.)*.5;vec2 id=mod(floor(g),2.);float m=box(fract(g),vec2(.012,.026));float r=h2(id+4.);float p=S(.68,.84,N(u+r,vec2(90.)));float b=S(.62,.72,F(u+r*.3,9.));return m*(.66+.10*r)+m*.10*F(u+r,18.)-p*.14*m-b*.10*m;}
 if(k==11){vec2 g=u*4.;float m=box(fract(g),vec2(.055));vec2 id=mod(floor(g),4.);vec2 f=fract(g)-.5;return m*(.72+.06*h2(id))+m*(f.x*(h2(id+1.)-.5)+f.y*(h2(id+2.)-.5))*.12+m*.03*F(u,14.);}
 if(k==12){return .5+.28*N(u,vec2(4.,300.))+.16*N(u,vec2(2.,140.))+.10*F(u,5.);}
 if(k==13){vec2 g=u*2.;float m=box(fract(g),vec2(.007));float sc=1.-S(0.,.012,abs(N(u+vec2(u.y,0.),vec2(4.,34.))-.5));return m*.7+.04*F(u,30.)-sc*.05*S(.5,.7,N(u,vec2(5.)));}
 if(k==14){return .4+.3*N(u,vec2(90.))+.2*F(u,12.);}
 float a=N(u,vec2(9.,16.)),b=V(u,18.).x;return .3+.5*a+.3*b; }
void main(){ vec2 u=vUv; int k=int(L+.5); float h=hgt(u); float am=k==1?2.6:k==2?2.2:k==3?1.5:k==4?1.5:k==5?1.7:k==6?2.4:k==7?1.1:k==8?1.4:k==9?1.6:k==10?2.6:k==11?2.6:k==12?.55:k==13?1.:k==0?.8:k==16?1.5:1.2;
 float e=px*1.; vec2 d=vec2(hgt(u+vec2(e,0.))-hgt(u-vec2(e,0.)),hgt(u+vec2(0.,e))-hgt(u-vec2(0.,e)))*am*1.6; vec3 n=normalize(vec3(-d,1.));
 vec3 c=vec3(1.); float ro=.5,ao=1.,mk=0.; // ro is an offset around .5
 if(k==0){ro=.42+.22*F(u,5.);c*=.96+.08*F(u,4.);}
 if(k==1){vec2 g=u*vec2(4.,8.);g.x+=mod(floor(g.y),2.)*.5;vec2 id=mod(floor(g),vec2(4.,8.));float m=S(.30,.48,h);float r=h2(id+3.),t=h2(id+11.);c=mix(vec3(.80,.74,.76),mix(vec3(.80,.78,.86),vec3(1.22,1.12,1.0),r),m);if(t>.86)c*=mix(1.,.66,m);if(t<.10)c*=mix(1.,1.25,m);c*=.86+.26*F(u,20.);ro=.5+.10*r;ao=mix(.55,1.,m);mk=1.-m;}
 if(k==2){float m=S(.35,.62,h);vec2 id=mod(floor(u*2.),2.);c*=mix(.62,1.,m)*(.92+.14*h2(id+9.))*(.88+.22*F(u,5.));c*=1.-.25*S(.62,.74,F(u+.3,7.));ro=.5+.12*F(u,6.);ao=mix(.6,1.,m);}
 if(k==3){vec3 v=V(u,120.);c*=.80+.32*F(u,3.)+.16*(v.z-.5)*(1.-S(.1,.5,v.x));c*=1.-.45*crk(u,3.,.006)*S(.5,.6,N(u+.2,vec2(3.)));ro=.5+.14*(1.-v.x);ao=.75+.25*S(.3,.7,h);}
 if(k==4){float id=floor(u.y*6.);float r=h1(id+2.);float gr=N(u+vec2(r,0.),vec2(5.,150.));float w=N(u+vec2(r,0.),vec2(3.,60.));c=mix(vec3(.68,.60,.56),vec3(1.16,1.1,1.02),gr*.6+w*.5)*(.86+.28*r);float f=fract(u.y*6.);c*=mix(.35,1.,S(0.,.06,min(f,1.-f)));ro=.46+.20*(1.-gr);ao=mix(.6,1.,S(0.,.08,min(f,1.-f)));}
 if(k==5){float t=F(u+vec2(F(u,5.),0.)*.08,5.);c*=.88+.22*t;c*=1.-.12*S(.6,.75,F(u+.5,3.));ro=.52+.1*t;ao=.85+.15*S(.4,.7,h);}
 if(k==6){float q=F(u+.2,14.)*.65+F(u+.6,38.)*.35;mk=q;c*=.90+.18*F(u,3.);ro=.40+.26*F(u+.4,8.);}
 if(k==7){c*=.74+.40*S(.35,.9,h)+.10*(N(u,vec2(48.,6.))-.5);c*=.92+.14*F(u,4.);ro=.55;ao=.7+.3*S(.3,.8,h);}
 if(k==8){c*=.74+.34*S(.25,.75,h);ro=.40+.22*(1.-S(.3,.8,h))+.12*F(u,4.);ao=.75+.25*S(.2,.7,h);}
 if(k==9){c*=.58+.62*S(.2,.95,h);c*=.90+.2*N(u,vec2(7.,3.));ro=.52;ao=.6+.4*S(.2,.7,h);}
 if(k==10){float m=S(.35,.6,h);vec2 g=u*2.;g.x+=mod(floor(g.y),2.)*.5;vec2 id=mod(floor(g),2.);c*=mix(.62,1.,m)*(.92+.15*h2(id+4.))*(.86+.24*F(u,7.));ro=.48+.16*F(u,9.);ao=mix(.6,1.,m);}
 if(k==11){float m=S(.35,.62,h);vec2 id=mod(floor(u*4.),4.);c*=mix(.62,1.,m)*(.86+.26*h2(id));ro=mix(.95,.40+.12*F(u,12.),m);ao=mix(.65,1.,m);mk=1.-m;}
 if(k==12){c*=.86+.24*N(u,vec2(4.,300.));ro=.38+.26*F(u,6.)+.10*N(u,vec2(4.,300.));}
 if(k==13){float m=S(.4,.62,h);c*=mix(.6,1.,m)*(.92+.13*F(u,9.));ro=mix(.8,.34+.30*F(u+.2,5.),m);ao=mix(.7,1.,m);mk=1.-m;}
 if(k==14){c*=.85+.3*F(u,14.);ro=.52;}
 if(k==16){float t=bl(u,20.,1.,1.2),v=bl(u,27.,31.,2.9);c=mix(vec3(.30,.34,.26),vec3(1.12,1.10,.92),S(.05,.95,h));c*=t>v?vec3(1.10,1.02,.78):vec3(.88,1.02,.92);ro=.60-.2*h;ao=mix(.42,1.,S(.0,.55,h));mk=h;}
 if(k==15){c*=.72+.5*S(.3,.9,h);ro=.5;}
 gl_FragColor=out2==0?vec4(n.xy*.5+.5,clamp(ro,0.,1.),ao):vec4(sqrt(clamp(c*.25,0.,1.)),mk); }`;
const SETS = Object.fromEntries(Object.entries({ brick: 1, slab: 2, road: 3, wood: 4, plaster: 5, cloth: 7, leather: 8, stone: 10, tile: 11, steel: 12, marble: 13, grass: 16, brickb: 17, rust: 18, stain: 19 }).map(([k, l]) => [k, [l, TEX[k + 'c'], TEX[k + 'n'], TEX[k + 'h']]])), LAY = 20;
const VS2 = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', CP = 'precision highp float; varying vec2 vUv; uniform sampler2D c,n,h; uniform int out2; void main(){ vec4 q=texture2D(h,vUv); gl_FragColor=out2==0?vec4(texture2D(n,vUv).rgb,q.r):vec4(texture2D(c,vUv).rgb,q.g); }';
/* returns when the scans are on the card; the drawn versions stand in until then */
export async function makePbr(r, size = 512) {
  const an = Math.min(size > 512 ? 16 : 8, r.capabilities.getMaxAnisotropy()), mk = () => { const t = new THREE.WebGLArrayRenderTarget(size, size, LAY, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, anisotropy: an }); t.texture.colorSpace = THREE.NoColorSpace; return t; };
  const A = mk(), B = mk(), o = { vertexShader: VS2, depthTest: false, depthWrite: false, toneMapped: false }, m = new THREE.ShaderMaterial({ ...o, uniforms: { L: { value: 0 }, px: { value: 1 / size }, out2: { value: 0 } }, fragmentShader: FS }), m2 = new THREE.ShaderMaterial({ ...o, uniforms: { c: { value: null }, n: { value: null }, h: { value: null }, out2: { value: 0 } }, fragmentShader: CP }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), c = new THREE.Camera(); q.frustumCulled = false; s.add(q);
  const each = (list, mat, set) => { const old = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; q.material = mat; list.forEach((l, i) => { set(l); for (const [t, k] of [[A, 0], [B, 1]]) { mat.uniforms.out2.value = k; t.texture.generateMipmaps = i === list.length - 1; r.setRenderTarget(t, Array.isArray(l) ? l[0] : l); r.render(s, c); } }); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; };
  const ph = Object.values(SETS); each([0, 6, 9, 14, 15, ...ph.map(a => a[0]).filter(l => l < 17)], m, l => m.uniforms.L.value = l); TA.value = A.texture; TB.value = B.texture;
  const img = async u => { const i = new Image(); i.src = u; await i.decode(); const t = new THREE.Texture(i); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  try { const L = await Promise.all(ph.map(async a => [a[0], ...await Promise.all(a.slice(1).map(img))])); each(L, m2, l => { m2.uniforms.c.value = l[1]; m2.uniforms.n.value = l[2]; m2.uniforms.h.value = l[3]; }); for (const l of L) for (const t of l.slice(1)) t.dispose(); } catch (e) { console.warn('scans unavailable', e); }
  m.dispose(); m2.dispose(); q.geometry.dispose();
}
