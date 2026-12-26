import * as T from 'three'; import { LIT, NOISE, COVER, END, NL, NC } from './glsl.js';
export const HIGH = typeof TIER === 'undefined' ? true : TIER === 'high';
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', /* glsl */`
vec3 npCurve(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;}
vec3 CustomToneMapping(vec3 c){ // AgX with a slightly firmer look
 c*=toneMappingExposure; const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 c=A*c;c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);c=npCurve(c);float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(vec3(0.),c),vec3(1.22));c=l+(c-l)*1.22;c=B*c;return pow(max(vec3(0.),c),vec3(2.2));}`);
const v3 = (n) => Array.from({ length: n }, () => new T.Vector3());
export const U = { uTime: { value: 0 }, uCam: { value: new T.Vector3() }, tGrid: { value: null }, tEnvA: { value: null }, tEnvB: { value: null }, uEnvMix: { value: 0 }, uEnvMax: { value: 5 }, uLog: { value: new T.Vector4() }, uLampP: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLampC: { value: v3(NL) }, uCC: { value: v3(NC) }, uCU: { value: v3(NC) }, uCV: { value: v3(NC) }, uCL: { value: v3(NC) }, uHP: { value: v3(2) }, uHD: { value: new T.Vector3(0, 0, 1) }, uHR: { value: new T.Vector3(1, 0, 0) }, uHU: { value: new T.Vector3(0, 1, 0) }, uHOn: { value: new T.Vector2(0, 0) }, uTail: { value: [new T.Vector4(), new T.Vector4()] }, uTailC: { value: new T.Vector3() }, uGridB: { value: new T.Vector4() }, uFog: { value: new T.Vector3() }, uProbe: { value: 0 },
  tLW: { value: null }, tLG: { value: null }, tMP: { value: null }, tMW: { value: null }, tSign: { value: null }, tDA: { value: null }, tDB: { value: null }, tRA: { value: null }, tRB: { value: null }, tRefl: { value: null }, uInvRes: { value: new T.Vector2(1, 1) }, uReflOn: { value: 0 }, uCarM: { value: new T.Vector4(0, 0, 1, 0) }, uCarS: { value: new T.Vector4(0, 0, 1, 0) }, uWheel: { value: Array.from({ length: 4 }, () => new T.Vector3()) }, uCamR: { value: new T.Vector3() }, uCamF: { value: new T.Vector3() }, uGB: { value: new T.Vector4() } };
const DEF = { RINGS: HIGH ? 2 : 1, WETR: HIGH ? '1.' : '.72', ...(HIGH ? { HQ: 1 } : {}) }; const all = []; export const materials = all;
export function mk(name, vertexShader, frag, o = {}) { const { uniforms = {}, defines = {}, end = END, ...rest } = o; const m = new T.ShaderMaterial({ name, uniforms: { ...U, ...uniforms }, defines: { ...DEF, ...defines }, vertexShader, fragmentShader: LIT.replace('#define PI 3.14159265', '#define PI 3.14159265' + NOISE + COVER) + frag.replaceAll('/*END*/', end), ...rest }); m.toneMapped = o.toneMapped ?? true; all.push(m); return m; }
const WV = /* glsl */`attribute vec2 lu; attribute vec4 col; attribute vec4 par; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ; void main(){vP=position;vN=normal;vL=lu;vC=col;vQ=par;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const worldMat = () => mk('world', WV, /* glsl */`
uniform sampler2D tLW; uniform sampler2DArray tDA,tDB; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
void main(){vec3 n=normalize(vN);vec3 V=uCam-vP;float d=length(V);V/=d;vec3 alb=vC.rgb*vC.rgb;float ro=vQ.x,me=vQ.y,e=exp2(vQ.z*6.)-1.;int ly=int(vC.a*255.+.5);vec3 E=decL(texture(tLW,vL).rgb);vec3 N=n;
 if(e>.01&&vQ.z>0.){gl_FragColor=vec4(haze(alb*e,vP),1.);
  /*END*/
  return;}
 bool flat_=abs(n.y)>.7;vec2 w=flat_?vP.xz:vec2(dot(vP.xz,vec2(n.z,-n.x)),vP.y);
 if(ly<8){vec2 uv=w/(vQ.w*4.);vec3 a=texture(tDA,vec3(uv,ly)).rgb,b=texture(tDB,vec3(uv,ly)).rgb;alb*=a*a*4.;ro=clamp(ro+(b.z-.5)*.7,.08,1.);vec2 s=(b.xy*2.-1.)*(ly==0?.6:1.);vec3 tx=flat_?vec3(1.,0.,0.):vec3(n.z,0.,-n.x),ty=flat_?vec3(0.,0.,1.):vec3(0.,1.,0.);N=normalize(n+tx*s.x+ty*s.y);
  if(!flat_){float g=fbm(vec2(w.x*1.3,w.y*.22)+n.xz*9.),st=smoothstep(.42,.75,vn(vec2(w.x*3.1,w.y*.16+n.x*5.)));alb*=mix(1.,.72,st*.5)*mix(.86,1.06,g);float low=smoothstep(1.1,.05,vP.y+g*.5);alb*=mix(vec3(1.),vec3(.52,.50,.46),low*.7);float wet=openSky(vP+n*.7)*smoothstep(7.,1.,vP.y);ro=mix(ro,ro*.62,wet*.7);alb*=1.-wet*.12;}
  else if(n.y>0.){float wet=openSky(vP+vec3(0.,.1,0.));alb*=1.-wet*.35;ro=mix(ro,.22,wet*smoothstep(.35,.65,fbm(vP.xz*.7)));}}
 E*=clamp(1.+(N.y-n.y)*.9+dot(N-n,V)*.35,.25,1.8);
 vec3 f0=mix(vec3(.04),alb,me);float nv=max(.03,dot(N,V));vec3 R=reflect(-V,N);vec3 F=dfg(f0,ro,nv);float occ=sat(lum(E)*2.2+.12);
 vec3 c=alb*(1.-me)*(E+carDiffuse(vP,N))/PI;
 if(uProbe<.5){c+=env(normalize(mix(R,N,ro*ro)),ro)*F*occ;c+=(lampSpec(vP,N,V,f0,ro)*occ+carSpec(vP,N,V,f0,ro));}else c+=E/PI*F*.6;
 gl_FragColor=vec4(haze(c,vP),1.);
 /*END*/
}`);
export const glassMat = () => mk('glass', WV, /* glsl */`
varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
void main(){vec3 n=normalize(vN),V=normalize(uCam-vP);if(dot(n,V)<0.)n=-n;float nv=dot(n,V);vec3 R=reflect(-V,n);float F=.04+.96*pow(1.-nv,5.);F=F*1.6;vec3 c=uProbe>.5?vec3(0.):env(R,.03)*F+lampSpec(vP,n,V,vec3(.04),.09)+carSpec(vP,n,V,vec3(.04),.12);gl_FragColor=vec4(c,min(1.,F+.10));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
export const decalMat = () => mk('decal', WV.replace('void main(){', 'varying vec2 vU; void main(){vU=uv;'), /* glsl */`
uniform sampler2D tLW,tSign; varying vec2 vU; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
void main(){vec4 t=texture(tSign,vU);vec3 n=normalize(vN),V=normalize(uCam-vP);float wear=smoothstep(.10,.42,fbm(vP.xy*2.3+vP.z*3.1)+.14);float a=t.a*mix(.55,1.,wear);if(a<.02)discard;vec3 alb=t.rgb*t.rgb*vC.rgb*vC.rgb;float e=exp2(vQ.z*6.)-1.;vec3 E=decL(texture(tLW,vL).rgb);vec3 c=alb*(E+carDiffuse(vP,n)*1.6)/PI+alb*e;if(uProbe<.5&&vQ.z<.01)c+=env(reflect(-V,n),vQ.x)*dfg(vec3(.04),vQ.x,max(.05,dot(n,V)))*sat(lum(E)*2.);gl_FragColor=vec4(haze(c,vP),a);
 /*END*/
}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const groundMat = () => mk('ground', /* glsl */`attribute vec4 kind; varying vec3 vP,vN; varying float vK; void main(){vP=position;vN=normal;vK=kind.x*255./60.;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, /* glsl */`
uniform sampler2D tLG,tMP,tMW,tRefl; uniform sampler2DArray tDA,tDB,tRA,tRB; uniform vec4 uGB,uCarM,uCarS; uniform vec3 uWheel[4]; uniform vec2 uInvRes; uniform float uReflOn; uniform vec3 uCamR,uCamF; varying vec3 vP,vN; varying float vK;
float boxd(vec2 q,vec2 h,float r){vec2 a=abs(q)-h+r;return length(max(a,0.))+min(max(a.x,a.y),0.)-r;}
float carOcc(vec3 p){vec2 d=p.xz-uCarM.xy;if(dot(d,d)>14.)return 0.;vec2 q=vec2(d.x*uCarM.z-d.y*uCarM.w,d.x*uCarM.w+d.y*uCarM.z)-uCarS.xy;float s=boxd(q,vec2(.78,1.86),.35);float o=smoothstep(.62,-.42,s);o=o*o*(3.-2.*o)*.93*uCarS.z;for(int i=0;i<4;i++){vec2 e=p.xz-uWheel[i].xy;e=vec2(e.x*uCarM.z-e.y*uCarM.w,e.x*uCarM.w+e.y*uCarM.z);o=max(o,uWheel[i].z*exp(-e.x*e.x*46.-e.y*e.y*26.));}return o;}
float dblY(vec2 p){float d=1e3;if(p.x>40.&&p.y>18.)d=abs(length(p-vec2(40.,18.))-20.);else{if(p.x>-42.&&p.y>18.)d=abs(p.y-38.);if(p.y>-30.&&p.x>40.)d=min(d,abs(p.x-60.));}if(p.y>-24.&&p.y<34.)d=min(d,abs(p.x+62.));if(p.x>-53.4&&p.x<48.4)d=min(d,abs(p.y+38.4));return d;}
float dblC(float d,float w){float a=d-w*.5,b=d+w*.5;return (max(0.,min(b,.16)-max(a,.06))+max(0.,min(b,-.06)-max(a,-.16)))/w;}
void main(){vec3 p=vP;vec3 V=uCam-p;float dist=length(V);V/=dist;vec2 gu=(p.xz-uGB.xy)/uGB.zw;vec3 E=decL(texture(tLG,gu).rgb);vec3 mp=texture(tMP,gu).rgb,mw=texture(tMW,gu).rgb;float oc=carOcc(p);vec3 n=normalize(vN);
 float expo=mw.b,big=fbm(p.xz*.23),mid=fbm(p.xz*1.7+3.);vec3 alb;float ro=.8,film=0.,damp=mix(.30+.45*smoothstep(.35,.6,big),1.,expo);vec2 s=vec2(0.);float ne=1./(1.+dist*.045);
 if(vK<.5){vec2 u1=p.xz/2.7,u2=vec2(p.z,-p.x)/3.9;vec3 a1=texture(tRA,vec3(u1,0.)).rgb,b1=texture(tRB,vec3(u1,0.)).rgb;
  #ifdef HQ
  vec3 a2=texture(tRA,vec3(u2,1.)).rgb,b2=texture(tRB,vec3(u2,1.)).rgb;float cr=smoothstep(.44,.60,fbm(p.xz*.13+5.));
  #else
  vec3 a2=a1,b2=b1;float cr=0.;
  #endif
  vec3 a=mix(a1*a1*4.,a2*a2*4.*.9,cr),b=mix(b1,b2,cr);float ht=lum(a);
  // fine grain up close keeps the aggregate legible
  float g=h21(floor(p.xz*170.))*exp(-dist*.28);
  alb=vec3(.070,.068,.066)*a*(1.+(g-.35)*.5)*mix(.80,1.18,big);ro=.86+(b.z-.5)*.5;s=(b.xy*2.-1.)*1.0;
  float pt=mp.b,rect_=smoothstep(.40,.50,pt)*(1.-smoothstep(.86,.93,pt)),seam=smoothstep(.12,.32,pt)*(1.-smoothstep(.34,.46,pt)),tar=smoothstep(.80,.95,pt);alb*=mix(1.,.62,rect_);alb*=1.-seam*.55;alb=mix(alb,vec3(.012),tar*.85);ro=mix(ro,.5,tar);s*=1.-.45*rect_;
  alb*=1.-mw.g*.42;ro-=mw.g*.12;
  float wear=mid*.62+ht*.22+vn(p.xz*9.)*.22;float fp=length(fwidth(p.xz)),pk=smoothstep(.05,.16,fp),dy=dblY(p.xz),pw=mix(smoothstep(.28,.54,mp.r),min(1.,mp.r*1.25),pk)*smoothstep(.34,.52,wear),py=max(mix(smoothstep(.28,.54,mp.g),min(1.,mp.g*1.25),pk),dblC(dy,clamp(fwidth(dy),.004,1.)))*smoothstep(.36,.54,wear);alb=mix(alb,vec3(.44,.43,.40)*mix(.8,1.1,mid),pw*.92);alb=mix(alb,vec3(.42,.255,.035),py*.9);float pm=max(pw,py);ro=mix(ro,.55,pm);s*=1.-.55*pm;
  float wl=mw.r*mix(.25,1.,expo);film=smoothstep(.30,.56,wl+(big-.36)*1.05*expo+(mid-.5)*.36+(.5-min(1.,ht*.5))*.30+(expo-.5)*.10);
 }else if(vK<2.6){vec2 uv=p.xz/2.6;vec3 a=texture(tDA,vec3(uv,2.)).rgb,b=texture(tDB,vec3(uv,2.)).rgb;alb=vec3(.185,.178,.165)*a*a*4.*mix(.72,1.14,big);ro=.80;s=(b.xy*2.-1.)*.7;vec2 j=abs(fract(p.xz/1.52)-.5)*1.52;float jl=smoothstep(.735,.752,max(j.x,j.y))*exp(-dist*.02);if(vK>1.5){alb=vec3(.23,.225,.21)*a*a*4.*mix(.65,1.1,mid);jl=0.;alb*=mix(.55,1.,smoothstep(.0,.06,p.y));}alb*=1.-jl*.62;vec2 id=floor(p.xz/1.52+.5);alb*=.86+.28*h21(id);float gum=smoothstep(.055,.035,length(fract(p.xz*.9+h22(floor(p.xz*.9)))-.5))*step(.7,h21(floor(p.xz*.9)));alb*=1.-gum*.5;alb*=1.-mw.g*.4;
  film=smoothstep(.46,.66,mw.r*.5+(big-.5)*.8*expo+(mid-.5)*.5+.12*expo)*.85*step(.8,n.y);
 }else{vec3 a=texture(tDA,vec3(p.xz/2.4,7.)).rgb;alb=vec3(.20,.155,.10)*a*a*4.;float sh=smoothstep(-88.,-98.,p.x+big*6.);film=sh;damp=.6+.4*sh;E=max(E,vec3(.030,.030,.034));expo=1.;}
 alb*=mix(1.,.52,damp);float rd=mix(ro,.40+(ro-.7)*.35,damp);
 #ifdef HQ
 vec2 rg=dist<26.?rings(p.xz,uTime)*expo*(1.-dist/26.):vec2(0.);
 #else
 vec2 rg=dist<13.?rings(p.xz,uTime)*expo*(1.-dist/13.):vec2(0.);
 #endif
 vec2 sl=s*mix(.85,.34,damp)*(1.-film)*ne+rg*mix(.05,.16,film);sl+=film*.012*exp(-dist*.09)*vec2(sin(p.x*9.+uTime*2.1+big*30.),cos(p.z*8.-uTime*1.7+mid*20.));
 vec3 N=normalize(n+vec3(sl.x,0.,sl.y));vec3 Nw=normalize(n+vec3(sl.x,0.,sl.y)*.6);float nv=max(.03,dot(Nw,V));
 float rr=mix(rd+dist*.0012,.045+dist*.0016,film);
 vec3 dl=E*(1.-oc)*clamp(1.+(N.y-1.)*2.+dot(sl,V.xz)*.5,.3,1.7)+carDiffuse(p,normalize(N-uHD*.42))*(1.-oc*.8);
 vec3 c=alb*dl/PI*(1.-film*.25);
 float so=1.-oc*.92;vec3 F=dfg(vec3(mix(.040,.024,film)),rr,nv);
 if(uProbe>.5){c+=E/PI*F*.7;}
 else{vec3 R=reflect(-V,Nw);R.y=abs(R.y);vec3 rf;
 #ifdef HQ
 if(uReflOn>.5){vec2 uv=gl_FragCoord.xy*uInvRes;uv.y=1.-uv.y;vec2 of=vec2(dot(vec3(sl.x,0.,sl.y),uCamR),dot(vec3(sl.x,0.,sl.y),uCamF))*vec2(.10,.22)*min(1.,6./dist+.25);
  vec3 sharp=textureLod(tRefl,uv+of*.8,.4+rg.x*0.).rgb;vec3 bl=vec3(0.);float ws=0.,jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;float st=.030+.13*rr;for(int j=0;j<9;j++){float t=(float(j)-4.+jt)/4.;float w=exp(-t*t*2.4);vec2 o=vec2(sin(float(j)*2.4+jt*3.)*.003*rr*4.,t*st);vec3 q=textureLod(tRefl,uv+of+o,2.7+abs(t)*1.6).rgb;w*=1./(1.+lum(q)*.12);bl+=q*w;ws+=w;}bl/=ws;rf=mix(bl,sharp,film);}
 else
 #endif
 {float r2=mix(rr*.50,.080+dist*.0006,film);vec3 Nq=normalize(n+vec3(sl.x,0.,sl.y)*mix(.18,.6,film)),R2=reflect(-V,Nq);R2.y=abs(R2.y);vec3 Q=normalize(mix(R2,Nq,r2*r2*.6));vec4 k=cards(p,Q,r2);rf=mix(env(Q,rr)*mix(.42,1.,film),k.rgb,k.a);}
 c+=rf*F*so;float lw=mix(1.,.35,film);c+=lampSpec(p,normalize(mix(n,N,.55)),V,vec3(.035),mix(rd*WETR,.16,film))*lw*so;c+=carSpec(p,Nw,V,vec3(.03),mix(rd,.2,film))*mix(1.,.6,oc);}
 gl_FragColor=vec4(haze(c,p),1.);
 /*END*/
}`);
export const skyMat = () => mk('sky', `varying vec3 vD; void main(){vD=position;vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=q.xyww;}`, /* glsl */`varying vec3 vD; void main(){vec3 d=normalize(vD);vec3 c=hazeC(d);if(d.y>0.){vec2 q=d.xz/(d.y+.16);float n=fbm(q*1.1+uTime*.006),m=fbm(q*2.7-uTime*.004+n);c*=mix(.72,1.55,smoothstep(.3,.72,n*.65+m*.35));}gl_FragColor=vec4(c,1.);
/*END*/
}`, { depthWrite: false, side: T.BackSide });
export const seaMat = () => mk('sea', `varying vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`varying vec3 vP; void main(){vec3 V=uCam-vP;float d=length(V);V/=d;vec2 p=vP.xz;float t=uTime;float k=1./(1.+d*.012);vec2 e=vec2(.35,0.);
#define H(q) (vn((q)*vec2(.16,.07)+vec2(t*.35,0.))*1.6+vn((q)*vec2(.5,.33)+vec2(t*.5,t*.13))*.5+vn((q)*1.7+t*.6)*.16)
 float h=H(p);vec2 g=vec2(H(p+e.xy)-h,H(p+e.yx)-h)/.35;vec3 n=normalize(vec3(-g.x*.55*k,1.,-g.y*.55*k));vec3 R=reflect(-V,n);R.y=abs(R.y);float F=.02+.98*pow(1.-max(.02,dot(n,V)),5.);vec3 c=vec3(.0035,.007,.009)+skyC(R)*1.3*F;c+=lampSpec(vP,n,V,vec3(.02),.16);float fo=smoothstep(.80,1.,sin((p.x+vn(p*.12)*7.)*.55-t*.75)*.5+.5+(vn(p*1.3+t*.2)-.5)*.35)*smoothstep(-128.,-96.,p.x);c+=fo*vec3(.030,.034,.040);gl_FragColor=vec4(haze(c,vP),1.);
/*END*/
}`);
