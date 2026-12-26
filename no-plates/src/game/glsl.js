// Shared shading library: linear, metres, irradiance E stored log-encoded in the baked maps.
import * as L from './layout.js'; const f = v => Number(v).toFixed(4); const M = L.MOTEL;
import { HIGH } from './preset.js';
export const NL = 6, NC = 6, NB = HIGH ? 6 : 4, NT = HIGH ? 9 : 6; // street lamps, light cards, headlamp beams, small coloured lights
export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);} float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);} float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);} float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08;}
`;
// 1 where rain can fall straight down onto p
export const COVER = /* glsl */`
float bx(vec2 p,vec4 b,float s){vec2 a=smoothstep(vec2(-s),vec2(s),p-b.xy),c=smoothstep(vec2(-s),vec2(s),b.zw-p);return a.x*a.y*c.x*c.y;}
float openSky(vec3 p){float c=0.; if(p.y<4.75)c=max(c,bx(p.xz,vec4(${M.canopy.map(f)}),.12)); if(p.y<7.)c=max(c,bx(p.xz,vec4(${f(M.bridge[0] - .1)},${f(M.bridge[1] - .5)},${f(M.bridge[2] + .1)},${f(M.bridge[3] + .5)}),.12)); if(p.y<7.5){c=max(c,bx(p.xz,vec4(${M.west.map(f)}),.1));c=max(c,bx(p.xz,vec4(${M.east.map(f)}),.1));} return 1.-c;}
`;
export const LIT = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp samplerCube;
#define NB ${NB}
#define NT ${NT}
#define PI 3.14159265
uniform float uTime; uniform vec3 uCam; uniform sampler2D tGrid; uniform samplerCube tEnvA,tEnvB; uniform float uEnvMix,uEnvMax; uniform vec4 uLog; // k, log2(1+k*max)
uniform vec4 uLampP[${NL}]; uniform vec3 uLampC[${NL}]; uniform vec3 uCC[${NC}],uCU[${NC}],uCV[${NC}],uCL[${NC}];
uniform vec4 uHP[NB]; uniform vec3 uHD[NB],uHR[NB]; uniform vec4 uTail[NT]; uniform vec3 uTailC[NT],uTailD[NT]; uniform vec4 uPrA[3],uPrB[3]; uniform vec4 uGridB; uniform vec3 uFog; uniform float uProbe,uMir;
vec3 decL(vec3 e){return (exp2(e*uLog.y)-1.)/uLog.x;}
float sat(float x){return clamp(x,0.,1.);} float lum(vec3 c){return dot(c,vec3(.27,.67,.06));}
#ifdef DAY
uniform sampler2D tSun; uniform mat4 uSunM; const vec3 SUN=vec3(-.50,.70,.51),SUNC=vec3(1.,.93,.80)*3.6;
float sunVis(vec3 p,vec3 n){vec4 q=uSunM*vec4(p+n*.10+SUN*.05,1.);vec3 r=q.xyz*.5+.5;if(max(abs(q.x),abs(q.y))>.98)return 1.;float s=0.;vec2 px=1.4/vec2(textureSize(tSun,0));for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(r.z-.0006,texture(tSun,r.xy+vec2(i,j)*px).r);return s/9.;}
vec3 skyC(vec3 d){float h=pow(1.-max(0.,d.y),3.2);return mix(vec3(.13,.27,.60),vec3(.62,.74,.86),h)*.95;}
#else
vec3 skyC(vec3 d){float h=exp(-max(0.,d.y)*5.2),sea=sat(-d.x*1.1),core=sat(dot(normalize(d.xz+vec2(1e-4)),vec2(.80,-.60)));core=core*core*core;vec3 c=vec3(.0105,.0150,.0245)+vec3(.030,.034,.040)*h;c+=h*(1.-sea*.8)*mix(vec3(.022,.017,.011),vec3(.082,.050,.026),core);return c;}
#endif
vec3 hazeC(vec3 d){return skyC(normalize(vec3(d.x,max(.015,d.y),d.z)))*.86+vec3(.004,.0045,.005);}
// thicker near the wet ground, clearer above the roofs
vec3 haze(vec3 c,vec3 p){
#ifdef DAY
{vec3 v=p-uCam;float d=length(v);return mix(vec3(.60,.70,.80),c,exp(-d*.00038));}
#endif
vec3 v=p-uCam;float d=length(v),y0=max(0.,uCam.y),y1=max(0.,p.y),dy=y1-y0;float m=abs(dy)>.05?(exp(-y0*.14)-exp(-y1*.14))/(.14*dy):exp(-y0*.14);return mix(hazeC(v/d),c,exp(-(min(max(0.,d-5.),150.)*(.0036+.0072*m)+max(0.,d-155.)*(.00052+.0009*m))));}
vec3 dfg(vec3 f0,float r,float nv){vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return f0*(-1.04*a+q.z)+(1.04*a+q.w);}
vec3 env(vec3 r,float ro){float l=uEnvMax*ro*(2.-ro);vec3 a=textureLod(tEnvA,r,l).rgb; if(uEnvMix>.002)a=mix(a,textureLod(tEnvB,r,l).rgb,uEnvMix);return a;}
// the same probes, corrected for where on the street the surface is
vec3 pbox(vec3 p,vec3 r,vec4 a[3]){vec3 k=mix(a[1].xyz-p,a[2].xyz-p,step(0.,r))/(abs(r)+1e-4)*sign(r);k=max(k,.6);float t=min(k.x,min(k.y,k.z));return normalize(p+r*t-a[0].xyz);}
vec3 envP(vec3 p,vec3 r,float ro){float l=uEnvMax*ro*(2.-ro);vec3 a=textureLod(tEnvA,pbox(p,r,uPrA),l).rgb;if(uEnvMix>.002)a=mix(a,textureLod(tEnvB,pbox(p,r,uPrB),l).rgb,uEnvMix);return a;}
// what the glowing cloud base puts into every shadow
const vec3 FILL=vec3(.036,.041,.054);
// ambient cube on a 2 m grid, bilinear in plan
vec3 gridDir(vec2 uv,float k){vec2 s=uGridB.zw;uv.y=clamp(uv.y,.5/s.y,1.-.5/s.y);return decL(texture(tGrid,vec2(uv.x,(uv.y+k)/6.)).rgb);}
vec3 cityE(vec3 p,vec3 n);
vec3 ambient(vec3 p,vec3 n){vec2 uv=((p.xz-uGridB.xy)*.5+.5)/uGridB.zw;vec2 oe=abs(uv-.5);float ou=smoothstep(.47,.50,max(oe.x,oe.y));if(ou>=1.)return cityE(p,n);vec3 q=n*n;vec3 am=gridDir(uv,n.x>0.?0.:1.)*q.x+gridDir(uv,n.y>0.?2.:3.)*q.y+gridDir(uv,n.z>0.?4.:5.)*q.z+FILL*(.7+.3*n.y);return ou>0.?mix(am,cityE(p,n),ou):am;}
// the rest of the city: lamplight on a coarse plan, one layer for the ground and one for decks and tunnels; alpha holds the height of the land
uniform sampler2DArray tCity; uniform vec4 uCityB;
vec3 cityE(vec3 p,vec3 n){
#ifdef DAY
return SUNC*max(0.,dot(n,SUN))*sunVis(p,n)+vec3(.40,.52,.72)*(.55+.45*n.y)*1.05+vec3(.42,.38,.32)*(.5-.5*n.y)*.9;
#endif
vec2 uv=(p.xz+n.xz*1.5-uCityB.xy)*uCityB.zw;vec4 a=texture(tCity,vec3(uv,0.)),b=texture(tCity,vec3(uv,1.));float hy=p.y-(a.a*184.-8.),up=smoothstep(.3,.8,n.y),k=max(smoothstep(mix(4.,2.6,up),mix(9.,3.8,up),hy),smoothstep(2.6,3.8,-hy));return mix(decL(a.rgb),decL(b.rgb),k)*(.08+.40*(1.-abs(n.y))+.92*max(0.,n.y))+vec3(.040,.040,.047)*(2.7+1.1*n.y);}
float roofed(vec3 p,vec3 l){if(abs(p.x+4.)>84.||abs(p.z)>76.)return 1.;float t=(4.72-p.y)/l.y;vec2 q=p.xz+l.xz*t;float a=bx(q,vec4(${M.canopy.map(f)}),.25);q=p.xz+l.xz*(4.35-p.y)/l.y;return 1.-max(a,bx(q,vec4(${M.bridge.map(f)}),.2));}
float ggx(float nh,float a2){float d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
// street lamps as small spheres; colour is radiant intensity
vec3 lampSpec(vec3 p,vec3 n,vec3 v,vec3 f0,float ro){vec3 s=vec3(0.);ro=max(ro,.085);float a=ro*ro,a2=a*a,nv=max(.02,dot(n,v));for(int i=0;i<${NL};i++){if(uLampP[i].w<=0.)continue;vec3 l=uLampP[i].xyz-p;float d2=dot(l,l);l/=sqrt(d2);float nl=dot(n,l);if(nl<=0.)continue;vec3 h=normalize(l+v);float nh=sat(dot(n,h)),vh=sat(dot(v,h));float vis=.5/mix(2.*nl*nv,nl+nv,a);float cl=sat(l.y*1.35);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);s+=uLampC[i]*uLampP[i].w*roofed(p,l)*F*min(60.,ggx(nh,a2)*vis*nl)*cl/d2;}return s;}
// bright rectangles: canopy soffit, shop windows, garage bay
vec4 cards(vec3 p,vec3 r,float ro){vec4 o=vec4(0.);for(int i=0;i<${NC};i++){float g=uCL[i].x+uCL[i].y+uCL[i].z;if(g<=.0001)continue;vec3 u=uCU[i],w=uCV[i],n=cross(u,w);float dn=dot(r,n);if(dn>=0.)continue;float t=dot(uCC[i]-p,n)/dn;if(t<=0.)continue;vec3 q=p+r*t-uCC[i];float lu=dot(u,u),lw=dot(w,w);vec2 a=vec2(dot(q,u)/lu,dot(q,w)/lw);vec2 lb=sqrt(vec2(lu,lw)),tn=vec2(dot(r,u),dot(r,w))/lb;tn=tn*tn/(1.0001-dn*dn);float al=ro*ro*1.1,ad=max(.12,-dn);float k0=.003+.010*sat(ro*5.-.2);vec2 lo=vec2(min(1.7,(k0+al/ad)*t),min(1.2,(k0*.85+al*ad)*t));vec2 b2=sqrt(lo.x*lo.x*tn+lo.y*lo.y*(1.-tn));float bl=lo.y;vec2 s=min(vec2(.3),b2/lb);vec2 c=smoothstep(1.+s,1.-s,abs(a));float k=c.x*c.y;if(k<=0.)continue;vec3 e=uCL[i];
 if(i==0){vec2 cell=(a*.5+.5)*vec2(5.,6.),fc=abs(fract(cell)-.5)*vec2(4.84,4.667),id=floor(cell);vec2 ss=max(vec2(.02),b2);vec2 m=smoothstep(vec2(.62,.29)+ss,vec2(.62,.29)-ss,fc);float area=(.62+ss.x*.5)*(.29+ss.y*.5)/(.62*.29);float on=(id==vec2(3.,1.))?0.:(id==vec2(1.,4.))?.45:1.;float pk=m.x*m.y*on/max(1.,area*.6);e=e+vec3(1.,.965,.9)*32.*mix(pk,.0317,sat(bl*.5-.4));}
 o.rgb=mix(o.rgb,e,k);o.a=max(o.a,k);}return o;}
vec3 mirrorC(vec3 p,vec3 r,float ro){vec3 e=envP(p,r,ro);vec4 c=cards(p,r,ro);return mix(e,c.rgb,c.a);}
#ifdef CITY
#define FANK 2.6
#else
#define FANK 1.
#endif
// dipped beam of an old glass-lensed lamp: hot spot low and to the kerb, kinked cut-off, fluted spread, dim foreground
float beam(vec3 p,int i,out vec3 l){vec3 q=p-uHP[i].xyz;float d2=dot(q,q);l=q/sqrt(d2);float z=dot(l,uHD[i]);if(z<.12)return 0.;vec3 up=cross(uHR[i],uHD[i]);float x=dot(l,uHR[i])/z,y=dot(l,up)/z;float cut=smoothstep(.013,-.010,y-clamp(x-.01,0.,.22)*.20);float fl=1.+.10*sin(x*29.+sin(y*24.)*1.6)+.05*sin(x*71.+y*40.+1.3);
 float hot=exp(-(x-.045)*(x-.045)*70.-(y+.028)*(y+.028)*700.)*1.25,mid=exp(-x*x*12.-(y+.055)*(y+.055)*190.)*.34*fl,fan=exp(-x*x*3.4)*exp(-(y+.12)*(y+.12)*46.)*.085*FANK*fl*fl,sp=.0022*exp(-x*x*2.-y*y*7.);float rag=.78+.22*smoothstep(-.9,.6,sin(x*17.+y*23.)*sin(y*61.-x*9.));return (cut*(hot+mid*rag+fan*rag)+sp)*uHP[i].w/(d2+.5);}
#ifdef CITY
const vec3 HLC=vec3(1.,.84,.62)*2300.;
#else
const vec3 HLC=vec3(1.,.84,.62)*1050.;
#endif
// tilt: rough ground throws grazing light back toward the lamp
vec3 carDiffuse(vec3 p,vec3 n,float tilt){vec3 s=vec3(0.),l;for(int i=0;i<NB;i++){if(uHP[i].w<=0.)continue;float b=beam(p,i,l);if(b>0.)s+=HLC*b*max(0.,dot(normalize(n-uHD[i]*tilt),-l));}for(int i=0;i<NT;i++){if(uTail[i].w<=0.)continue;vec3 q=uTail[i].xyz-p;float d2=dot(q,q),R=uTail[i].w;if(d2>R*R)continue;float f=1.-d2/(R*R);q/=sqrt(d2);s+=uTailC[i]*max(0.,dot(n,q)*.85+.15)/(d2+.12)*f*f*sat(.55-dot(q,uTailD[i])*.9);}return s;}
vec3 carDiffuse(vec3 p,vec3 n){return carDiffuse(p,n,0.);}
vec3 carSpec(vec3 p,vec3 n,vec3 v,vec3 f0,float ro){vec3 s=vec3(0.),l;ro=max(ro,.14);float a2=ro*ro*ro*ro,nv=max(.02,dot(n,v));for(int i=0;i<NB;i++){if(uHP[i].w<=0.)continue;
  // the lamp itself seen in the wet surface, then the patch it lights
  float b=beam(p,i,l);vec3 h=normalize(v-l);float nl=max(0.,dot(n,-l));vec3 F=f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.);s+=HLC*(b+.0009*uHP[i].w/(dot(p-uHP[i].xyz,p-uHP[i].xyz)+.5)*step(0.,dot(l,uHD[i])))*F*min(30.,ggx(sat(dot(n,h)),a2))*.25*nl/max(.12,nv);}
 for(int i=0;i<NT;i++){if(uTail[i].w<=0.)continue;vec3 q=uTail[i].xyz-p;float d2=dot(q,q),R=uTail[i].w;if(d2>R*R)continue;float f=1.-d2/(R*R);q/=sqrt(d2);float nl=dot(n,q);if(nl>0.){vec3 h=normalize(v+q);s+=uTailC[i]*f*sat(.55-dot(q,uTailD[i])*.9)*(f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.))*min(12.,ggx(sat(dot(n,h)),a2)*.25/max(.1,nv))*nl/(d2+.12);}}return s;}
// expanding rings where drops land; returns slope
vec2 rings(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<RINGS;k++){float sc=k==0?2.6:4.1;vec2 q=p*sc+float(k)*17.3,i=floor(q),c=h22(i+float(k)*31.);float ph=fract(t*(.9+c.x*.5)+c.y),sd=h21(i+floor(t*(.9+c.x*.5)+c.y)*7.7);vec2 d=fract(q)-(.3+.4*vec2(sd,fract(sd*17.)));float r=length(d),R=ph*.42;float w=sin((r-R)*46.)*exp(-abs(r-R)*20.)*(1.-ph)*(1.-ph)*step(.35,sd);s+=d/max(r,.001)*w;}return s;}
`;
export const OUT = /* glsl */`
#include <tonemapping_pars_fragment>
`;
export const END = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
