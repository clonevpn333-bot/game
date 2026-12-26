// Shared shading library: linear, metres, irradiance E stored log-encoded in the baked maps.
import * as L from './layout.js'; const f = v => Number(v).toFixed(4); const M = L.MOTEL;
export const NL = 6, NC = 6;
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
#define PI 3.14159265
uniform float uTime; uniform vec3 uCam; uniform sampler2D tGrid; uniform samplerCube tEnvA,tEnvB; uniform float uEnvMix,uEnvMax; uniform vec4 uLog; // k, log2(1+k*max)
uniform vec4 uLampP[${NL}]; uniform vec3 uLampC[${NL}]; uniform vec3 uCC[${NC}],uCU[${NC}],uCV[${NC}],uCL[${NC}];
uniform vec3 uHP[2]; uniform vec3 uHD,uHR,uHU; uniform vec2 uHOn; uniform vec4 uTail[2]; uniform vec3 uTailC; uniform vec4 uGridB; uniform vec3 uFog; uniform float uProbe;
vec3 decL(vec3 e){return (exp2(e*uLog.y)-1.)/uLog.x;}
float sat(float x){return clamp(x,0.,1.);} float lum(vec3 c){return dot(c,vec3(.27,.67,.06));}
vec3 skyC(vec3 d){float h=exp(-max(0.,d.y)*4.5),s=max(0.,-d.x)*.5;return vec3(.017+.062*h*(1.-s),.0215+.048*h*(1.-s*.8),.031+.044*h*(1.-s*.5));}
vec3 hazeC(vec3 d){return skyC(normalize(vec3(d.x,max(.02,d.y),d.z)))*1.0+vec3(.006,.006,.0065);}
vec3 haze(vec3 c,vec3 p){vec3 v=p-uCam;float d=length(v);return mix(hazeC(v/d),c,exp(-max(0.,d-6.)*.0075));}
vec3 dfg(vec3 f0,float r,float nv){vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return f0*(-1.04*a+q.z)+(1.04*a+q.w);}
vec3 env(vec3 r,float ro){float l=uEnvMax*ro*(2.-ro);vec3 a=textureLod(tEnvA,r,l).rgb; if(uEnvMix>.002)a=mix(a,textureLod(tEnvB,r,l).rgb,uEnvMix);return a;}
// ambient cube on a 2 m grid, bilinear in plan
vec3 gridDir(vec2 uv,float k){vec2 s=uGridB.zw;uv.y=clamp(uv.y,.5/s.y,1.-.5/s.y);return decL(texture(tGrid,vec2(uv.x,(uv.y+k)/6.)).rgb);}
vec3 ambient(vec3 p,vec3 n){vec2 uv=((p.xz-uGridB.xy)*.5+.5)/uGridB.zw;vec3 q=n*n;return gridDir(uv,n.x>0.?0.:1.)*q.x+gridDir(uv,n.y>0.?2.:3.)*q.y+gridDir(uv,n.z>0.?4.:5.)*q.z;}
float roofed(vec3 p,vec3 l){float t=(4.72-p.y)/l.y;vec2 q=p.xz+l.xz*t;float a=bx(q,vec4(${M.canopy.map(f)}),.25);q=p.xz+l.xz*(4.35-p.y)/l.y;return 1.-max(a,bx(q,vec4(${M.bridge.map(f)}),.2));}
float ggx(float nh,float a2){float d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
// street lamps as small spheres; colour is radiant intensity
vec3 lampSpec(vec3 p,vec3 n,vec3 v,vec3 f0,float ro){vec3 s=vec3(0.);ro=max(ro,.085);float a=ro*ro,a2=a*a,nv=max(.02,dot(n,v));for(int i=0;i<${NL};i++){if(uLampP[i].w<=0.)continue;vec3 l=uLampP[i].xyz-p;float d2=dot(l,l);l/=sqrt(d2);float nl=dot(n,l);if(nl<=0.)continue;vec3 h=normalize(l+v);float nh=sat(dot(n,h)),vh=sat(dot(v,h));float vis=.5/mix(2.*nl*nv,nl+nv,a);float cl=sat(l.y*1.35);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);s+=uLampC[i]*uLampP[i].w*roofed(p,l)*F*min(60.,ggx(nh,a2)*vis*nl)*cl/d2;}return s;}
// bright rectangles: canopy soffit, shop windows, garage bay
vec4 cards(vec3 p,vec3 r,float ro){vec4 o=vec4(0.);for(int i=0;i<${NC};i++){float g=uCL[i].x+uCL[i].y+uCL[i].z;if(g<=.0001)continue;vec3 u=uCU[i],w=uCV[i],n=cross(u,w);float dn=dot(r,n);if(dn>=0.)continue;float t=dot(uCC[i]-p,n)/dn;if(t<=0.)continue;vec3 q=p+r*t-uCC[i];float lu=dot(u,u),lw=dot(w,w);vec2 a=vec2(dot(q,u)/lu,dot(q,w)/lw);vec2 lb=sqrt(vec2(lu,lw)),tn=vec2(dot(r,u),dot(r,w))/lb;tn=tn*tn/(1.0001-dn*dn);float al=ro*ro*1.1,ad=max(.12,-dn);float k0=.003+.010*sat(ro*5.-.2);vec2 lo=vec2(min(1.7,(k0+al/ad)*t),min(1.2,(k0*.85+al*ad)*t));vec2 b2=sqrt(lo.x*lo.x*tn+lo.y*lo.y*(1.-tn));float bl=lo.y;vec2 s=min(vec2(.3),b2/lb);vec2 c=smoothstep(1.+s,1.-s,abs(a));float k=c.x*c.y;if(k<=0.)continue;vec3 e=uCL[i];
 if(i==0){vec2 cell=(a*.5+.5)*vec2(5.,6.),fc=abs(fract(cell)-.5)*vec2(4.84,4.667),id=floor(cell);vec2 ss=max(vec2(.02),b2);vec2 m=smoothstep(vec2(.62,.29)+ss,vec2(.62,.29)-ss,fc);float area=(.62+ss.x*.5)*(.29+ss.y*.5)/(.62*.29);float on=(id==vec2(3.,1.))?0.:(id==vec2(1.,4.))?.45:1.;float pk=m.x*m.y*on/max(1.,area*.6);e=e+vec3(1.,.965,.9)*32.*mix(pk,.0317,sat(bl*.5-.4));}
 o.rgb=mix(o.rgb,e,k);o.a=max(o.a,k);}return o;}
vec3 mirrorC(vec3 p,vec3 r,float ro){vec3 e=env(r,ro);vec4 c=cards(p,r,ro);return mix(e,c.rgb,c.a);}
float beam(vec3 p,int i,out vec3 l){vec3 q=p-uHP[i];float d2=dot(q,q);l=q/sqrt(d2);float z=dot(l,uHD);if(z<.12)return 0.;float x=dot(l,uHR)/z,y=dot(l,uHU)/z;float cut=smoothstep(.016,-.012,y-max(0.,x)*.14);float w=exp(-x*x*16.-(y+.035)*(y+.035)*260.)+.26*exp(-x*x*3.2-(y+.10)*(y+.10)*42.)+.02*exp(-x*x*2.);return (cut*w+.004*exp(-x*x*3.-y*y*9.))/(d2+.6);}
const vec3 HLC=vec3(1.,.86,.66)*950.;
vec3 carDiffuse(vec3 p,vec3 n){vec3 s=vec3(0.),l;for(int i=0;i<2;i++){float o=i==0?uHOn.x:uHOn.y;if(o>0.){float b=beam(p,i,l);s+=HLC*o*b*max(0.,dot(n,-l));}vec3 q=uTail[i].xyz-p;float d2=dot(q,q);if(uTail[i].w>0.&&d2<90.){s+=uTailC*uTail[i].w*max(0.,dot(n,q)/sqrt(d2)*.85+.15)/(d2+.12)*smoothstep(90.,40.,d2)*sat(.6-dot(q,uHD)*-1.*.9);}}return s;}
vec3 carSpec(vec3 p,vec3 n,vec3 v,vec3 f0,float ro){vec3 s=vec3(0.),l;ro=max(ro,.14);float a2=ro*ro*ro*ro,nv=max(.02,dot(n,v));for(int i=0;i<2;i++){float o=i==0?uHOn.x:uHOn.y;if(o>0.){float b=beam(p,i,l);vec3 h=normalize(v-l);s+=HLC*o*b*(f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.))*min(20.,ggx(sat(dot(n,h)),a2))*.25*max(0.,dot(n,-l));}if(uTail[i].w>0.){vec3 q=uTail[i].xyz-p;float d2=dot(q,q);q/=sqrt(d2);float nl=dot(n,q);if(nl>0.){vec3 h=normalize(v+q);s+=uTailC*uTail[i].w*(f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.))*min(9.,ggx(sat(dot(n,h)),a2)*.25/max(.1,nv))*nl/(d2+.12);}}}return s;}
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
