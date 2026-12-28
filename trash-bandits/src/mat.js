import { THREE, G } from './core.js'; import { TA, TB } from './pbr.js';
/* The painted surface. One shader for the whole game, so the block draws in a handful of calls. */
export const U = { tA: TA, tB: TB, uPbr: { value: 1 },
  uT: { value: 0 }, uWet: { value: 0 },
  uVn: { value: [] }, uVx: { value: [] }, uVc: { value: [] },          // rooms: min, max, ambient colour
  uLp: { value: [] }, uLc: { value: [] },                                   // lamps: xyz+radius, colour
  uRf: { value: null }, uRm: { value: new THREE.Matrix4() }, uRk: { value: 0 },
  uNight: { value: 0 }, uFogC: { value: new THREE.Color(0x9fb6e8) }, uFogD: { value: .0016 },
};
export const NV = 12, NL = 14;
for (let i = 0; i < NV; i++) { U.uVn.value.push(new THREE.Vector3(1e4, 1e4, 1e4)); U.uVx.value.push(new THREE.Vector3(1e4, 1e4, 1e4)); U.uVc.value.push(new THREE.Color(1, 1, 1)); }
for (let i = 0; i < NL; i++) { U.uLp.value.push(new THREE.Vector4(0, -99, 0, .01)); U.uLc.value.push(new THREE.Color(0, 0, 0)); }
let nv = 0, nl = 0;
export function room(x0, y0, z0, x1, y1, z1, col) { const i = nv++; U.uVn.value[i].set(x0, y0, z0); U.uVx.value[i].set(x1, y1, z1); U.uVc.value[i].setRGB(...col); return i; }
export function lamp(x, y, z, rad, col, k = 1) { const i = nl++; U.uLp.value[i].set(x, y, z, rad); U.uLc.value[i].set(col).multiplyScalar(k); return i; }
export const flashIdx = () => NL - 1;

const VS_HEAD = `attribute vec4 aM; attribute vec4 aF; varying vec4 vM; varying vec4 vF; varying vec3 vW; varying vec3 vWN;\n#ifdef TB_SKIN\nvarying vec3 vBd;\n#endif\n`;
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
varying vec4 vM; varying vec4 vF; varying vec3 vW; varying vec3 vWN; uniform float uPbr; uniform sampler2D uRf; uniform mat4 uRm; uniform float uRk; float gR=0.; uniform sampler2DArray tA; uniform sampler2DArray tB; vec2 gN=vec2(0.); float gAO=1.; uniform float uT,uWet,uNight,uFogD; uniform vec3 uFogC;
uniform vec3 uVn[${NV}]; uniform vec3 uVx[${NV}]; uniform vec3 uVc[${NV}]; uniform vec4 uLp[${NL}]; uniform vec3 uLc[${NL}];
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
float ln(float d,float w,float a){return 1.-smoothstep(w-a,w+a,d);}       // antialiased line
float grid(float x,float w,float fw){float d=abs(fract(x-.5)-.5);return 1.-smoothstep(w-fw,w+fw,d);}
vec3 pal(float h){return h<.16?vec3(.52,.10,.07):h<.32?vec3(.07,.13,.24):h<.46?vec3(.70,.42,.14):h<.6?vec3(.10,.25,.20):h<.74?vec3(.70,.60,.42):h<.88?vec3(.09,.07,.10):vec3(.58,.24,.08);}
vec3 roomAmb(vec3 p){vec3 a=vec3(1.);for(int i=0;i<${NV};i++){vec3 q=max(uVn[i]-p,p-uVx[i]);float d=max(q.x,max(q.y,q.z));a=mix(a,uVc[i],1.-smoothstep(-.7,.05,d));}return a;}
vec4 gB; // one PBR surface: colour, normal, roughness, occlusion
void pbr(inout vec3 c,inout float ro,vec2 uv,float l,float cs,float ns,float rs){ vec4 a=texture(tA,vec3(uv,l)); gB=texture(tB,vec3(uv,l)); c*=mix(vec3(1.),gB.rgb*2.,cs); gN+=(a.xy*2.-1.)*ns; ro=clamp(ro+(a.z-.5)*rs,.05,1.); gAO*=a.w; }
void paint(inout vec3 c,inout float ro,inout float me,inout float al){
  float id=vM.x; vec2 p=vF.xy; vec2 s=vF.zw; float fw=max(fwidth(p.x),fwidth(p.y))+1e-5; float far=smoothstep(.02,.12,fw);
  bool face=s.x>.0; float seed=h2(floor(s*37.+.5)+floor(vM.yy*91.)); vec2 q=p+seed*17.;
  float bl=fbm(q*1.1); float bs=smoothstep(.36,.52,bl);
  if(id<.5){ c*=mix(.95,1.04,bs); if(me>.5)pbr(c,ro,p/.5,12.,.9,.8,.7); else pbr(c,ro,q,0.,.8,.55,.6); }
  else if(id<1.5){ pbr(c,ro,p/vec2(1.2,.84),1.,1.,1.,.8); float m=1.-gB.a; c=mix(c,mix(c,vec3(.42,.33,.30),.55),gB.a); c*=mix(vec3(1.),vec3(.80,.74,.84),smoothstep(.5,.62,fbm(q*.23+9.))*.7); c=mix(c,c*1.16+.012,smoothstep(.56,.64,fbm(q*.35+30.))*.6); }
  else if(id<2.5) { pbr(c,ro,p/2.6,2.,1.,1.,.6); c*=mix(.94,1.05,bs); gR=uWet*.5; ro=mix(ro,ro*.4,uWet); c*=mix(1.,.68,uWet); }
  else if(id<3.5){ // road
    vec2 w=vW.xz; float a=smoothstep(.46,.51,fbm(w*.16)),b=smoothstep(.55,.57,fbm(w*.45+40.)); pbr(c,ro,w/3.,3.,1.,.9,.5); c*=mix(.90,1.08,a); c*=1.-.09*b;
    float pt=mix(.625,.585,uWet); float pf=fbm(w*.21+vec2(3.,8.)); float pud=smoothstep(pt,pt+.02,pf); c*=1.-.30*smoothstep(pt-.05,pt,pf)*(1.-pud); gR=max(pud,uWet*.45); ro=mix(ro,ro*.6,uWet); ro=mix(ro,.04,pud); c=mix(c,c*.42,pud); gN*=1.-pud*.97; c*=mix(1.,.6,uWet*.7); }
  else if(id<4.5){ pbr(c,ro,p/vec2(1.2,.9),4.,1.,.9,.7); c*=.92+.14*h1(seed*7.+floor(p.y/.9)); }
  else if(id<5.5){ // checker
    vec2 b=p/.46; float ck=mod(floor(b.x)+floor(b.y),2.); c=mix(c,c*vec3(.50,.42,.56),ck); ro=.42; pbr(c,ro,p/.92,13.,1.,.8,.9); c*=.95+.09*h2(floor(b)); gR=.75; ro*=.62; }
  else if(id<6.5){ // chipped paint over rust
    pbr(c,ro,q/2.,6.,.9,.35,.7); float ed=face?min(min(p.x,s.x-p.x),min(p.y,s.y-p.y)):.3; float nz=gB.a*.72+.14+(fbm(q*2.1)-.5)*.35; float th=.665-.13*exp(-ed*16.)-(face?.10*(1.-smoothstep(0.,.22,p.y)):0.); float a=smoothstep(th,th+.014+fw*.5,nz);
    c*=mix(.93,1.05,bs); vec3 rs=mix(vec3(.24,.075,.028),vec3(.44,.18,.07),smoothstep(.35,.65,vn(q*13.))); c=mix(c,rs,a); c=mix(c,vec3(.55,.52,.47),smoothstep(th-.022,th-.012,nz)*(1.-a)*.55); ro=mix(ro,.88,a); me=mix(me,.0,a); gN*=1.+a*2.2; gN+=(vec2(vn(q*90.),vn(q*90.+9.))-.5)*.5*a*(1.-far); }
  else if(id<7.5){ // ribs
    float f=fract(p.y/.11); float r=smoothstep(.0,.25,f)-smoothstep(.55,.95,f); float nr=1.-smoothstep(.03,.09,fw); c*=mix(.9,.70+.42*r,nr); gN.y+=(smoothstep(.0,.14,f)*(1.-smoothstep(.14,.3,f))*-1.+smoothstep(.5,.75,f)*(1.-smoothstep(.75,.98,f)))*.75*nr; pbr(c,ro,q/2.,6.,.8,.5,.7); c=mix(c,c*vec3(.75,.5,.38),smoothstep(.60,.66,gB.a)*.8); }
  else if(id<8.5){ pbr(c,ro,p/vec2(1.9,.92),10.,1.,1.,.7); c*=mix(.95,1.04,bs); }
  else if(id<9.5){ // rug
    vec2 m=min(p,s-p); float bd=min(m.x,m.y); vec2 b=vec2((p.x-s.x*.5),(p.y-s.y*.5)); float cy=fract(b.y/.62+.5)-.5; float dm=abs(b.x)*1.5+abs(cy)*.62*1.25; vec3 red=c,nav=vec3(.06,.05,.12),gold=vec3(.62,.30,.09),pk=vec3(.55,.16,.14);
    vec3 k=red; k=mix(k,nav,step(dm,.40)); k=mix(k,red*1.25,step(dm,.33)); k=mix(k,gold,step(dm,.22)*step(.12,dm)); k=mix(k,pk,step(dm,.09));
    if(bd<.24){k=nav; vec2 t=fract(p/.17)-.5; k=mix(k,gold,step(abs(t.x)+abs(t.y),.28)); k=mix(k,red,step(abs(t.x)+abs(t.y),.13));} if(bd<.05)k=red*.7; if(bd>.24&&bd<.27)k=gold; float cl=fw/.05; c=mix(k,red*.8,clamp(cl*.12,0.,.6)); ro=.95; pbr(c,ro,p/.16,7.,.7,.9,.3); }
  else if(id<10.5){ // awning
    float st=step(.5,fract(p.x/.72)); c=mix(c,c*vec3(1.45,1.32,1.3)+.015,st*.55); c*=mix(.86,1.08,smoothstep(.40,.44,fbm(q*vec2(.9,2.4)))); ro=.9; pbr(c,ro,p/.22,7.,.8,.8,.3); }
  else if(id<11.5){ ro=.24; pbr(c,ro,p/.64,11.,1.,.9,1.); }
  else if(id<12.5){ // upstairs window
    vec2 u=p/max(s,vec2(.01)); float wh=dot(vW.xz,abs(normalize(vWN).zx)), ws=sign(dFdx(wh)*dFdx(p.x)+dFdy(wh)*dFdy(p.x)); float hh=h2(floor(vec2(wh-ws*p.x,vW.y-p.y)*2.+.37)); vec3 g=mix(vec3(.045,.07,.13),vec3(.22,.34,.52),smoothstep(.1,1.,u.y+u.x*.35)); g=mix(g,vec3(.50,.62,.78),smoothstep(.02,.0,abs(u.x*.8+u.y*.7-.86)-.055)*.55); g=mix(g,vec3(.4,.52,.7),smoothstep(.02,.0,abs(u.x*.8+u.y*.7-1.05)-.02)*.4);
    float bh=.35+.6*h1(hh*7.); if(hh<.42&&u.y>bh){g=mix(vec3(.55,.46,.36),vec3(.34,.26,.28),step(.5,fract(p.y/.09))*.5);} else if(hh>.8&&(u.x<.24||u.x>.78))g=vec3(.32,.11,.10)*(.8+.4*step(.5,fract(p.x/.07)));
    float lit=step(.5,h1(hh*13.))*uNight; g=mix(g,vec3(1.,.58,.22)*(1.1-.35*u.y),lit*.9); c=g; ro=.16; me=0.; al=lit; }
  else if(id<13.5){ ro=.84; pbr(c,ro,p/.26,9.,.22,.35,.3); }
  else if(id<14.5){ // river
    vec2 w=vW.xz; float a=sin(w.x*.35+uT*.6+sin(w.y*.22+uT*.4)*2.+vn(w*.25)*5.),b=sin(w.y*.8-uT*.8+vn(w*.5)*7.); float k=smoothstep(.55,.62,a*.5+b*.35+.18); c=mix(c,vec3(.34,.55,.80),k*.45); c=mix(c,vec3(1.,.86,.66),smoothstep(.93,.96,a*b)*.55); ro=.14; }
  else if(id<15.5){ // spines on a shelf
    float k=p.x/.034; float i=floor(k); float hh=h1(i+seed*31.); float top=s.y*(.80+.16*h1(i*3.1+seed)); vec3 k3=pal(h1(i*1.7+seed*5.)); c=p.y<top?k3*(.75+.6*hh):c*.12; float band=step(abs(p.y-top*.72),.012); c=p.y<top?mix(c,vec3(.7,.55,.3),band*.6):c; c*=1.-.6*ln(min(fract(k),1.-fract(k)),.1,fw/.034); c=mix(c,vec3(.17,.09,.075),smoothstep(.012,.05,fw)*.6); ro=.8; }
  else if(id<16.5){ // boxed goods
    vec2 b=vec2(p.x/.17,p.y/.34); float i=floor(b.x); float r=h1(i+floor(b.y)*13.+seed*23.); float ht=.45+.45*h1(i*5.+floor(b.y)+seed); vec2 f=fract(b); vec3 k=pal(h1(r*9.))*1.35; bool on=f.y<ht&&f.x>.06&&f.x<.94; vec3 g=mix(k,vec3(.8,.7,.5),step(abs(f.y-ht*.5),.09)*.75); c=on?g:c*.16; c=mix(c,c*.3,step(.955,f.y)); }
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
  else { float fn=1.-smoothstep(.0006,.003,fw); float a=vn(vec2(p.x*90.,p.y*420.+vn(p*40.)*3.)),b=vn(vec2(p.x*22.,p.y*90.)+9.); c*=1.+((a-.5)*.13+(b-.5)*.10)*fn; ro=clamp(ro+(a-.5)*.12*fn,.05,1.); }
  if(face&&min(s.x,s.y)>.05&&id<13.){ // brushed light on top edges, grime at the foot
    float ed=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y)); float w=clamp(min(s.x,s.y)*.05,.004,.022); float e=ln(ed+(vn(q*7.)-.5)*w*1.3,w,fw)*(1.-smoothstep(w*1.,w*3.5,fw)); 
    if(id!=12.&&id!=9.&&id!=3.&&id!=2.&&id!=5.&&id!=11.)c=mix(c,c*1.42+.018,e*.62);
    if(abs(vWN.y)<.5&&s.y>.6)c*=mix(.80,1.,smoothstep(0.,min(1.1,s.y*.45),p.y)); }
}
`;
export function hook(m, extra) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); if (m.userData.wounds) { sh.uniforms.uWd = m.userData.wounds; sh.uniforms.uBurn = m.userData.burn; }
    sh.vertexShader = VS_HEAD + sh.vertexShader.replace('#include <project_vertex>', VS_BODY + '#include <project_vertex>');
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', '#include <common>\n' + FS_HEAD);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\n float pR=vM.y,pM=vM.z,pA=0.; paint(diffuseColor.rgb,pR,pM,pA);\n #ifdef TB_SKIN\n for(int i=0;i<6;i++){ if(uWd[i].w>0.){ vec3 d=vBd-uWd[i].xyz; d.y*=d.y<0.?.55:1.; float r=length(d)/uWd[i].w+(vn(vBd.xy*70.+vBd.z*40.)-.5)*.9; float a=1.-smoothstep(.85,1.15,r); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.008,.010),vec3(.02,.004,.006),1.-smoothstep(.12,.32,r)),a*.93); pR=mix(pR,.30,a); } }\n if(uBurn>.01){ float n=fbm(vBd.xy*14.+vBd.z*9.); float a=smoothstep(1.-uBurn*1.05,1.1-uBurn*.9,n+.25); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.014,.016),a*.92); pA+=0.; }\n #endif\n #ifdef TB_GLASS\n vec2 gu=vF.xy; float gb=smoothstep(.02,.0,abs(fract((gu.x*.8+gu.y*.7)*.42)-.5)-.12)*.13+smoothstep(.02,.0,abs(fract((gu.x*.8+gu.y*.7)*.42+.2)-.5)-.03)*.10; float ge=min(min(gu.x,vF.z-gu.x),min(gu.y,vF.w-gu.y)); diffuseColor.a=.09+gb+smoothstep(.03,.0,ge)*.3; diffuseColor.a*=mix(.12,1.,smoothstep(1.2,5.,length(vW-cameraPosition))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,1.),.7); pR=.12;\n #endif`);
    f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pM*.8;');
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 e0=dFdx(-vViewPosition),e1=dFdy(-vViewPosition); vec2 u0=dFdx(vF.xy),u1=dFdy(vF.xy); vec3 r1=cross(e1,normal),r2=cross(normal,e0); vec3 T=r1*u0.x+r2*u1.x,B=r1*u0.y+r2*u1.y; float dt=max(dot(T,T),dot(B,B)); if(dt>1e-20&&uPbr>0.){ float k=inversesqrt(dt); vec2 g=gN*uPbr; normal=normalize(normal+(T*k*g.x+B*k*g.y)*faceDirection); } }`);
    f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*(vM.w+pA*1.6);');
    f = f.replace('#include <lights_fragment_end>', `
      vec3 amb=roomAmb(vW); vec3 wn=normalize(vWN);
      { float up=wn.y*.5+.5; amb*=gAO; irradiance*=amb; radiance*=mix(vec3(1.),amb,.75);
        #if defined(USE_ENVMAP)
        if(uRk>.5&&gR>.01&&wn.y>.93&&vW.y<.5){ vec4 q=uRm*vec4(vW,1.); vec2 u=q.xy/q.w+gN*.018*(1.4-gR); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float bl=(.0015+.010*roughnessFactor); vec3 rf=texture2D(uRf,u).rgb*.4+(texture2D(uRf,u+vec2(bl,bl*.6)).rgb+texture2D(uRf,u+vec2(-bl,bl*.6)).rgb+texture2D(uRf,u+vec2(0.,-bl*1.6)).rgb)*.2; radiance=mix(radiance,min(rf,vec3(8.))*1.25,gR); } }
        #endif
        #if NUM_DIR_LIGHTS > 0
        { float id=vM.x; float thin=id>25.5?.95:(id>16.5&&id<17.5)?1.25:(id>12.5&&id<13.5)?.75:(id>10.&&id<10.5)?.8:(id>23.5&&id<24.5)?.10:0.; if(thin>0.){ vec3 Ld=directionalLights[0].direction; float bk=pow(max(0.,dot(geometryViewDir,-normalize(Ld+normal*.35))),2.5)+.22*max(0.,-dot(normal,Ld)+.35); float o=smoothstep(.75,1.,min(amb.x/max(gAO,.01),1.)); reflectedLight.directDiffuse+=directionalLights[0].color*material.diffuseColor*vec3(1.25,.62,.36)*bk*thin*.42*o; }
          #ifdef TB_SKIN
          float rm=pow(1.-max(0.,dot(normal,geometryViewDir)),3.2); reflectedLight.indirectDiffuse+=irradiance*(material.diffuseColor*.55+.05)*rm*.42;
          #endif
        }
        #endif
        irradiance+=vec3(.36,.19,.10)*max(0.,-wn.y*.6+.25)*amb*(1.-uNight*.8)*(1.-uWet*.7)*2.2; // sun off the pavement
        for(int i=0;i<${NL};i++){vec3 d=uLp[i].xyz-vW;float l=length(d);float k=max(0.,1.-l/uLp[i].w);irradiance+=uLc[i]*k*k*(.35+.65*max(0.,dot(wn,d/max(l,.05))))*3.14159;} }
      #include <lights_fragment_end>`);
    f = f.replace('#include <tonemapping_fragment>', `{ float fd=length(vW-cameraPosition); float fg=1.-exp(-fd*uFogD-max(0.,fd-90.)*uFogD*1.8); gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogC,fg*.92); }\n#include <tonemapping_fragment>`);
    sh.fragmentShader = f; if (extra) extra(sh); m.userData.sh = sh;
  };
  m.customProgramCacheKey = () => 'tb' + (extra ? extra.name : '') + (m.defines?.TB_GLASS ? 'g' : '') + (m.defines?.TB_SKIN ? 's' : '');
  return m;
}
export const uber = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }));
export const uberSkin = () => { const m = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 })); m.defines = { ...m.defines, TB_SKIN: 1 }; m.userData.wounds = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) }; m.userData.burn = { value: 0 }; return m; };
export const glass = hook(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1, metalness: 1 })); glass.defines = { ...glass.defines, TB_GLASS: 1 };
