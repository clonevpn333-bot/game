import * as T from 'three'; import { SURF, LEAFF, SIGNF } from './surface.js'; import { LIT, NOISE, COVER, END, NL, NC, NB, NT } from './glsl.js'; import { HIGH, Q } from './preset.js'; export { HIGH, Q };
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', /* glsl */`
vec3 npCurve(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;}
vec3 CustomToneMapping(vec3 c){ // AgX with a slightly firmer look
 c*=toneMappingExposure; const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 c=A*c;c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);c=npCurve(c);float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(vec3(0.),c),vec3(1.22));c=l+(c-l)*1.22;c=B*c;return pow(max(vec3(0.),c),vec3(2.2));}`);
const v3 = (n) => Array.from({ length: n }, () => new T.Vector3()), v4 = n => Array.from({ length: n }, () => new T.Vector4()); export const NK = HIGH ? 7 : 5; // cars that darken the ground under them
export const U = { uTime: { value: 0 }, uCam: { value: new T.Vector3() }, tGrid: { value: null }, tEnvA: { value: null }, tEnvB: { value: null }, uEnvMix: { value: 0 }, uEnvMax: { value: 5 }, uLog: { value: new T.Vector4() }, uLampP: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLampC: { value: v3(NL) }, uCC: { value: v3(NC) }, uCU: { value: v3(NC) }, uCV: { value: v3(NC) }, uCL: { value: v3(NC) }, uHP: { value: v4(NB) }, uHD: { value: v3(NB) }, uHR: { value: v3(NB) }, uTail: { value: v4(NT) }, uTailC: { value: v3(NT) }, uTailD: { value: v3(NT) }, uPrA: { value: v4(3) }, uPrB: { value: v4(3) }, uMir: { value: 0 }, uGridB: { value: new T.Vector4() }, uFog: { value: new T.Vector3() }, uProbe: { value: 0 },
  tLW: { value: null }, tLG: { value: null }, tMP: { value: null }, tMW: { value: null }, tSign: { value: null }, tCity: { value: null }, uCityB: { value: new T.Vector4(0, 0, 1, 1) }, tDA: { value: null }, tDB: { value: null }, tRA: { value: null }, tRB: { value: null }, tRefl: { value: null }, uInvRes: { value: new T.Vector2(1, 1) }, uReflOn: { value: 0 }, uCarM: { value: v4(NK) }, uCarS: { value: v4(NK) }, uCarW: { value: v3(NK) }, uCamR: { value: new T.Vector3() }, uCamF: { value: new T.Vector3() }, uGB: { value: new T.Vector4() } };
const DAY = !!globalThis.NP?.day; U.tRoom = { value: null }; U.tLeaf = { value: null }; U.tSun = { value: null }; U.uSunM = { value: new T.Matrix4() }; const DEF = { ...(DAY ? { DAY: 1 } : {}), NK, RINGS: HIGH ? 2 : 1, WETR: HIGH ? '1.' : '.72', ...(HIGH ? { HQ: 1 } : {}) }; const all = []; export const materials = all;
export function mk(name, vertexShader, frag, o = {}) { const { uniforms = {}, defines = {}, end = END, ...rest } = o; const m = new T.ShaderMaterial({ name, uniforms: { ...U, ...uniforms }, defines: { ...DEF, ...defines }, vertexShader, fragmentShader: LIT.replace('#define PI 3.14159265', '#define PI 3.14159265' + NOISE + COVER) + frag.replaceAll('/*END*/', end), ...rest }); m.toneMapped = o.toneMapped ?? true; all.push(m); return m; }
const WV = /* glsl */`attribute vec2 lu; attribute vec4 col; attribute vec4 par; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vL=lu;vC=col;vQ=par;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PANE = /* glsl */`// a pane and the room behind it: ray against a box room, one layer of furniture, curtains or blinds, then the street in the glass
vec3 pane(vec3 p,vec3 n,vec3 V,vec2 uv,vec2 s,float sd,int k,vec3 E,float dist){vec3 T=vec3(-n.z,0.,n.x),rd=vec3(-dot(V,T),-V.y,max(.03,dot(V,n)));vec2 x=uv*s;float h1=h11(sd*91.7+1.3),h2=h11(sd*57.1+4.1),h3=h11(sd*23.9+8.7),fw=max(fwidth(x.x),fwidth(x.y));vec3 c=vec3(0.);float gl=1.;bool shop=k==14;
 if(uProbe>.5)return k==12?vec3(.20,.13,.07):k==13?vec3(.03,.05,.09):E*.01;
 if(k==15){float a=x.y/.24+(h1-.5)*x.x*.12,id=floor(a),b=fract(a);c=vec3(.17,.118,.070)*(.55+.7*h11(id*7.3+sd*99.))*(.72+.5*vn(vec2(x.x*2.6+id*5.,x.y*46.)));c*=.12+.88*smoothstep(0.,.05,b)*smoothstep(1.,.94,b);float nl=length(vec2(fract(x.x/s.x*2.+.5)-.5,(b-.5)*.24*2.));c*=smoothstep(.012,.02,nl);return c*(E+carDiffuse(p,n))/PI;}
 float pad=shop?.25:.45+h1*.7,fl=shop?-.47:-.85,cl=s.y+(shop?.55:.32),D=shop?4.4:2.5+h2*1.5;vec3 o=vec3(x,0.);vec3 ir=1./(abs(rd)+1e-4)*sign(rd);float tx=((rd.x>0.?s.x+pad:-pad)-x.x)*ir.x,ty=((rd.y>0.?cl:fl)-x.y)*ir.y,tz=D/rd.z,t=min(tx,min(ty,tz));vec3 q=o+rd*t;
 vec3 nn=t==tz?vec3(0.,0.,-1.):t==ty?vec3(0.,-sign(rd.y),0.):vec3(-sign(rd.x),0.,0.);vec3 wl=h3<.3?vec3(.52,.40,.26):h3<.55?vec3(.40,.44,.38):h3<.8?vec3(.50,.32,.24):vec3(.46,.45,.42);if(shop)wl=vec3(.36,.37,.36);vec3 al=t==ty?(rd.y>0.?vec3(.6):vec3(.15,.10,.065)):wl;
 vec3 Lp=vec3(s.x*.5+(h1-.5)*1.1,cl-.42,D*.55),Lc=vec3(0.);bool lit=k==12;float tvf=0.;if(lit)Lc=(h2<.65?vec3(1.,.66,.36):h2<.85?vec3(1.,.82,.60):vec3(.78,.92,1.))*(1.1+1.1*h3);if(k==13){tvf=.35+.65*vn(vec2(uTime*2.6+sd*50.,floor(uTime*.7+sd*9.)*3.1));Lp=vec3(s.x*.5+(h1-.5)*.8,fl+.85,D-.35);Lc=mix(vec3(.30,.48,1.),vec3(.85,.7,.6),vn(vec2(uTime*.6,sd*40.)))*.75*tvf;}if(shop){Lp=vec3(h1<.5?-pad+.3:s.x+pad-.3,.75,D-.4);Lc=(h3<.5?vec3(.62,.85,1.):vec3(.9,.95,.8))*(h2<.72?.30:.04);}
 vec3 st=(E*.055+vec3(.0010,.0014,.0022));
 // back wall: a door left open to a lit hall, or a picture
 if(t==tz&&!shop){vec2 b=q.xy-vec2(s.x*h2,fl);if(h1>.62&&abs(b.x)<.42&&b.y<2.02){al=vec3(.5,.38,.24);st+=vec3(.12,.075,.04);}else{vec2 e=abs(q.xy-vec2(s.x*(1.-h2),fl+1.55))-vec2(.26+.2*h1,.2);if(max(e.x,e.y)<0.)al=max(e.x,e.y)>-.03?vec3(.06,.04,.03):mix(vec3(.12,.2,.24),vec3(.5,.3,.12),vn(q.xy*5.+sd*40.));}}
 // things in the room
 float zf=D*(shop?.38:.62);vec3 qf=o+rd*(zf/rd.z);if(zf/rd.z<t){if(!shop){float a=qf.x/.62+sd*17.,id=floor(a),h=h11(id*3.7+sd*31.);float top=fl+(h<.3?0.:h<.65?.62+.25*h:h<.88?1.05:1.75);top+=h>.3&&h<.65?.10*sqrt(max(0.,1.-pow(fract(a)*2.-1.,4.))):0.;if(qf.y<top){q=qf;al=vec3(.16,.10,.07)*(.5+h);nn=vec3(0.,.35,-.94);}}
  else for(int i=0;i<2;i++){float z=i==0?zf:D*.8;vec3 g=o+rd*(z/rd.z);float y=(g.y-fl)/.40;if(y<4.2&&g.x>-.1&&g.x<s.x+.1){float r=fract(y),cx=g.x/.115+floor(y)*3.7,id=floor(cx),hh=h21(vec2(id,floor(y)+sd*37.+float(i)*9.));if(r>.92||r<.62*hh+.2&&hh>.18&&abs(fract(cx)-.5)<.42){q=g;nn=vec3(0.,0.,-1.);al=r>.92?vec3(.3):.12+.5*vec3(h11(hh*91.),h11(hh*37.),h11(hh*63.))*vec3(1.,.8,.55);break;}}}}
 vec3 l=Lp-q;float d2=dot(l,l);l/=sqrt(d2);c=al*(Lc*(max(0.,dot(nn,l))*.8+.2)/(d2+.25)+st*exp(-q.z*.55)*3.);
 if(lit){vec3 r=normalize(rd),w=Lp-o;float b=dot(w,r),e=length(w-r*b);if(b<t*length(rd)+.3){c+=Lc*(smoothstep(.17,.13,e)*2.2+.012/(e*e+.02));}}
 if(k==13){vec2 e=abs(q.xy-Lp.xy-vec2(0.,.12))-vec2(.42,.26);if(t==tz&&max(e.x,e.y)<0.)c+=Lc*(1.2+vn(q.xy*9.+floor(uTime*.9)));}
 // cloth and slats just behind the glass
 float inside=lum(Lc)*.16;if(!shop){vec3 fab=h1<.25?vec3(.42,.36,.27):h1<.5?vec3(.36,.18,.11):h1<.75?vec3(.24,.28,.25):vec3(.46,.44,.40);if(k==11){float drop=s.y*(h1>.75?.35:.55+.45*h2),yy=s.y-x.y+(h3>.8?(x.x-s.x*.5)*.12:0.);if(yy<drop){float f=fract(yy/.05),a=mix(smoothstep(.16,.30,f),.80,smoothstep(.015,.04,fw));c=mix(c,vec3(.40,.38,.33)*(E/PI*(.45+.55*f)+inside*.35),a);}}
  else{float cu=k==10&&h3>.55?.53:.13+.26*h2,ed=min(x.x/s.x/cu,(1.-x.x/s.x)/(cu*(.75+.5*h3)));if(lit&&h1<.3)ed=9.;float fo=.5+.5*sin(x.x*48.+2.5*sin(x.x*13.+sd*20.)+x.y*.7),a=smoothstep(1.02,.98,ed+.03*fo);fo=mix(fo,.5,smoothstep(.02,.06,fw));vec3 cc=fab*(E/PI*(.35+.65*fo)+(lit||k==13?Lc*.20*(.5+.5*fo)*exp(-abs(x.y-s.y*.6)*.7):vec3(0.)));c=mix(c,cc,a);}}
 if(shop&&h1>.45){vec2 g=vec2(x.x/.24+step(1.,mod(x.y/.075,2.))*.5,x.y/.075);vec2 e=abs(fract(g)-.5);float ln=max(smoothstep(.40,.46,e.y),smoothstep(.47,.49,e.x)),a=mix(ln,.22,smoothstep(.012,.035,fw));c=mix(c,vec3(.16)*E/PI,a);}
 // the glass: every pane sits at its own slight angle
 vec2 pid=floor(uv*vec2(s.x>1.5?2.:1.,!shop&&s.y>1.1?2.:1.)),tl=(h22(pid+sd*77.)-.5)*.030+vec2(vn(x*1.9+sd*30.)-.5,vn(x*2.3+sd*50.)-.5)*.022;vec3 N=normalize(n+T*tl.x+vec3(0.,tl.y,0.));float nv=max(.04,dot(N,V)),F=min(1.,.075+.925*pow(1.-nv,5.));vec3 R=reflect(-V,N);float dirt=smoothstep(.35,.95,fbm(x*2.2+sd*60.)+.35*smoothstep(.25,0.,uv.y)+.2*smoothstep(.12,0.,min(uv.x,1.-uv.x)));float wet=openSky(p+n*.5);float dr=dist<9.?smoothstep(.80,.92,vn(vec2(x.x*70.,x.y*46.+sd*90.)))*wet*(1.-dist/9.):0.;
 c=c*(1.-F)*(1.-.35*dirt)+mirrorC(p,normalize(R+N*dr*.3),.05+.2*dirt)*F*(1.-.5*dirt)+vec3(.09,.085,.075)*(E+carDiffuse(p,n))/PI*(dirt*.30+dr*.25)+lampSpec(p,N,V,vec3(.06),.10)+carSpec(p,N,V,vec3(.05),.14);return c;}
`;
export const worldMat = city => mk(city ? 'cworld' : 'world', WV, /* glsl */`
uniform sampler2D tLW; uniform sampler2DArray tDA,tDB; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
${PANE}${city ? SURF : ''}void main(){vec3 n=normalize(vN);vec3 V=uCam-vP;float d=length(V);V/=d;vec3 alb=vC.rgb*vC.rgb;float ro=vQ.x,me=vQ.y,e=exp2(vQ.z*6.)-1.;int ly=int(vC.a*255.+.5);
 #ifdef CITY
 vec3 E=cityE(vP,n);bool pat=ly>16;float ao=ly==16?1.:pat?vQ.w:ly>9?1.:vL.x,hb=ly==16?9.:vL.y;ao=mix(ao,ao*ao,.35);E*=ao;
 #define GY hb
 #else
 vec3 E=decL(texture(tLW,vL).rgb)+FILL*(.7+.3*n.y);
 #define GY vP.y
 #endif
 vec3 N=n;
 if(e>.01&&vQ.z>0.&&ly!=16){gl_FragColor=vec4(haze(alb*e,vP),1.);
  /*END*/
  return;}
 #ifdef CITY
 if(ly==16){vec3 T=vec3(n.z,0.,-n.x);gBrk=vQ.z>.5?1.:0.;gl_FragColor=vec4(haze(shopIn(vP,n,V,vL,vQ.xy,vC.x*32.,int(vC.y*255.+.5),vC.z,floor(vQ.w*3.+.5),E,d,T),vP),1.-shopBlur(d));
  /*END*/
  return;}
 if(pat){float sd=fract(dot(vC.rgb,vec3(3.1,7.7,5.3)));vec2 s=surf(ly,vL,alb,ro,sd);bool fl=abs(n.y)>.985;vec3 tx=fl?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x)),ty=fl?vec3(0.,0.,1.):cross(n,tx);N=normalize(n+tx*s.x+ty*s.y);if(abs(n.y)<.5){vec2 w=vec2(dot(vP.xz,vec2(n.z,-n.x)),vP.y);float g=fbm(vec2(w.x*1.1,w.y*.3)+n.xz*9.);alb*=mix(.88,1.05,g)*mix(vec3(1.),vec3(.60,.57,.51),smoothstep(.75,.03,hb+g*.4)*.6);
 #ifndef DAY
 ro=mix(ro,ro*.7,smoothstep(5.,.5,hb)*.5);
 #endif
 }else if(n.y>0.){alb*=.82+.3*fbm(vP.xz*.6);
 #ifndef DAY
 float wt=smoothstep(.35,.65,fbm(vP.xz*.7));alb*=1.-.30*wt;ro=mix(ro,.24,wt*.8);
 #endif
 }}
 else if(ly==9){float an=atan(n.z,n.x)*5.+vn(vP.xz*.9)*3.,fw=smoothstep(26.,7.,d);vec2 q=vec2(an+vn(vec2(vP.y*1.7,an*.4))*1.6,vP.y*1.35);float h0=vn(q*vec2(1.6,1.))*.62+vn(q*vec2(3.7,2.6)+7.)*.38,h1=vn((q+vec2(.12,0.))*vec2(1.6,1.))*.62+vn((q+vec2(.12,0.))*vec2(3.7,2.6)+7.)*.38,cr=smoothstep(.52,.30,h0);N=normalize(n+vec3(-n.z,0.,n.x)*(h0-h1)*2.6*fw);alb*=mix(1.,mix(1.14,.52,cr),fw)*(.80+.4*vn(vP.xz*.7+vP.y*.9));alb=mix(alb,alb*vec3(.80,.98,.72),smoothstep(.55,.8,vn(vP.xz*2.+vP.y*.6))*.5);}
 else
 #endif
 if(ly>9){vec3 pc=pane(vP,n,V,vQ.xy,max(vec2(.05),vC.xy*6.),vC.z,ly,E,d);
  #ifdef CITY
  if(ly==12)pc*=1.7;
  #endif
  gl_FragColor=vec4(haze(pc,vP),1.);
  /*END*/
  return;}
 #ifdef CITY
 if(pat){}else
 #endif
 {bool flat_=abs(n.y)>.7;vec2 w=flat_?vP.xz:vec2(dot(vP.xz,vec2(n.z,-n.x)),vP.y);
 if(ly<8){vec2 uv=w/(vQ.w*4.);vec3 a=texture(tDA,vec3(uv,ly)).rgb,b=texture(tDB,vec3(uv,ly)).rgb;alb*=a*a*4.;ro=clamp(ro+(b.z-.5)*.7,.08,1.);vec2 s=(b.xy*2.-1.)*(ly==0?.6:1.);vec3 tx=flat_?vec3(1.,0.,0.):vec3(n.z,0.,-n.x),ty=flat_?vec3(0.,0.,1.):vec3(0.,1.,0.);
  #ifdef HQ
  float nr=smoothstep(10.,1.5,d);if(nr>0.){vec2 u2=uv*5.7+vec2(.37,.11);vec3 a2=texture(tDA,vec3(u2,ly)).rgb,b2=texture(tDB,vec3(u2,ly)).rgb;alb*=mix(vec3(1.),clamp(a2*a2*4.,.45,1.7),nr*.55);s+=(b2.xy*2.-1.)*.55*nr;ro=clamp(ro+(b2.z-.5)*.4*nr,.08,1.);}
  #endif
  if(!flat_&&ly==0){float rg=abs(vn(w*1.15+n.xz*7.)-.5)+abs(vn(w*3.9+n.zx*3.)-.5)*.26,ck=smoothstep(.020,.003,rg)*smoothstep(.46,.60,vn(w*.33+3.));alb*=1.-ck*.62;}
  // paint-outs over old tags, a shade off
  if(!flat_&&GY<2.7&&(ly==0||ly==3)&&PO){float cx=w.x/3.3+n.x*5.+n.z*2.,id=floor(cx),h=h11(id*1.7+9.);if(h>.62){vec2 e=abs(vec2((fract(cx)-.5)*3.3,vP.y-1.1-.3*h11(id+3.)))-vec2(.5+.9*h11(id*3.),.35+.4*h11(id*5.));float m=smoothstep(.05,-.03,max(e.x,e.y)+(vn(w*vec2(3.,14.))-.5)*.12);alb=mix(alb,(lum(alb)*.6+alb*.4)*mix(vec3(1.35,1.28,1.15),vec3(.72,.74,.74),step(.5,h11(id*7.))),m*.62);s*=1.-.4*m;}}
  if(ly==3){float sa=smoothstep(.60,.80,fbm(w*vec2(.55,.8)+7.));alb=mix(alb,vec3(.30,.29,.27),sa*.22);}
  N=normalize(n+tx*s.x+ty*s.y);
  if(!flat_){float g=fbm(vec2(w.x*1.3,w.y*.22)+n.xz*9.),st=smoothstep(.42,.75,vn(vec2(w.x*3.1,w.y*.16+n.x*5.)));alb*=mix(1.,.72,st*.5)*mix(.86,1.06,g);float low=smoothstep(1.1,.05,GY+g*.5);alb*=mix(vec3(1.),vec3(.52,.50,.46),low*.7);float wet=openSky(vP+n*.7)*smoothstep(7.,1.,GY);ro=mix(ro,ro*.62,wet*.7);alb*=1.-wet*.12;}
  else if(n.y>0.){float wet=openSky(vP+vec3(0.,.1,0.));alb*=(1.-wet*.35)*(.75+.5*fbm(vP.xz*1.1));ro=mix(ro,.22,wet*smoothstep(.35,.65,fbm(vP.xz*.7)));}}
 else if(ly==8){float g=vn3(vP*3.1);alb*=.80+.36*g;ro=clamp(ro+(g-.5)*.18,.05,1.);if(n.y<.5)alb*=mix(1.,.62,smoothstep(.55,.0,GY));}}
 E*=clamp(1.+(N.y-n.y)*.9+dot(N-n,V)*.35,.25,1.8);
 vec3 f0=mix(vec3(.04),alb,me);float nv=max(.03,dot(N,V));vec3 R=reflect(-V,N);vec3 F=dfg(f0,ro,nv);float occ=sat(lum(E)*2.2+.12);
 vec3 c=alb*(1.-me)*(E+carDiffuse(vP,N))/PI;
 if(uProbe<.5){c+=env(normalize(mix(R,N,ro*ro)),ro)*F*occ;c+=(lampSpec(vP,N,V,f0,ro)*occ+carSpec(vP,N,V,f0,ro));}else c+=E/PI*F*.6;
 gl_FragColor=vec4(haze(c,vP),1.);
 /*END*/
}`, city ? { defines: { CITY: 1, PO: 'fract(vC.r*91.+vC.g*37.)>.72' } } : { defines: { PO: 'true' } });
export const glassMat = () => mk('glass', WV, /* glsl */`
varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
void main(){vec3 n=normalize(vN),V=normalize(uCam-vP);if(dot(n,V)<0.)n=-n;float nv=dot(n,V);vec3 R=reflect(-V,n);float F=.04+.96*pow(1.-nv,5.);F=F*1.6;vec3 c=uProbe>.5?vec3(0.):env(R,.03)*F+lampSpec(vP,n,V,vec3(.04),.09)+carSpec(vP,n,V,vec3(.04),.12);gl_FragColor=vec4(c,min(1.,F+.10));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
export const decalMat = () => mk('decal', WV.replace('void main(){', 'varying vec2 vU; void main(){vU=uv;'), /* glsl */`
uniform sampler2D tLW,tSign; uniform sampler2DArray tDA,tDB; varying vec2 vU; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
void main(){int k=int(vC.a*255.+.5);vec3 n=normalize(vN),V=normalize(uCam-vP);
 if(k>0&&k<9){vec2 s=vC.yz*8.,q=vU*s;float sd=vC.x*97.,y=1.-vU.y,a=0.,ed=smoothstep(0.,.10,vU.x)*smoothstep(1.,.90,vU.x);vec3 al=vec3(.020,.019,.016);
  if(k==1||k==3){float c=vn(vec2(q.x*7.+sd,sd))*.6+vn(vec2(q.x*24.+sd,q.y*.8))*.4,ln=.25+.75*vn(vec2(q.x*5.+sd*3.,1.));a=smoothstep(.36,.74,c)*smoothstep(ln,ln*.12,y)*.80+.30*exp(-y*s.y*10.);a*=ed*mix(.5,1.,smoothstep(.22,.48,abs(vU.x-.5)));if(k==3)al=mix(vec3(.16,.055,.016),vec3(.06,.03,.016),c);}
  else if(k==4){float ln=fbm(vec2(q.x*1.5+sd,sd));a=smoothstep(ln+.25,ln-.20,y)*(.45+.55*vn(vec2(q.x*9.+sd,q.y*.6)))*ed;al=mix(vec3(.024,.026,.021),vec3(.030,.042,.022),vn(q*2.+sd));}
  else{float d=fbm(q*2.1+sd)*.75+.42*(1.-length((vU-.5)*2.)),m=smoothstep(.50,.52,d);if(m<.02)discard;vec2 w=vec2(dot(vP.xz,vec2(n.z,-n.x)),vP.y)/1.6;vec3 t=texture(tDA,vec3(w,3.)).rgb;al=vec3(.30,.175,.125)*t*t*4.;float up=fbm((q+vec2(0.,.035))*2.1+sd)*.75+.42*(1.-length(((q+vec2(0.,.035))/s-.5)*2.)),dn=fbm((q-vec2(0.,.03))*2.1+sd)*.75+.42*(1.-length(((q-vec2(0.,.03))/s-.5)*2.));al*=mix(.30,1.,smoothstep(.49,.56,up));al=mix(vec3(.42,.38,.31),al,smoothstep(.505,.53,d));al*=1.+.35*(1.-smoothstep(.49,.55,dn));a=m;}
  vec3 E=decL(texture(tLW,vL).rgb);gl_FragColor=vec4(haze(al*(E+carDiffuse(vP,n))/PI,vP),a*min(1.,vQ.w));
  /*END*/
  return;}
 vec4 t=texture(tSign,vU);float wear=smoothstep(.10,.42,fbm(vP.xy*2.3+vP.z*3.1)+.14);float a=t.a*mix(.55,1.,wear);if(a<.02)discard;vec3 alb=t.rgb*t.rgb*vC.rgb*vC.rgb;float e=exp2(vQ.z*6.)-1.;vec3 E=decL(texture(tLW,vL).rgb);vec3 c=alb*(E+carDiffuse(vP,n)*1.6)/PI+alb*e;if(uProbe<.5&&vQ.z<.01)c+=env(reflect(-V,n),vQ.x)*dfg(vec3(.04),vQ.x,max(.05,dot(n,V)))*sat(lum(E)*2.);gl_FragColor=vec4(haze(c,vP),a);
 /*END*/
}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const groundMat = city => mk(city ? 'cground' : 'ground', /* glsl */`attribute vec4 kind; varying vec3 vP,vN; varying float vK;
#ifdef CITY
varying vec3 vKd;
#endif
void main(){vP=position;vN=normal;
#ifdef CITY
vK=kind.x*255.;vKd=kind.yzw*vec3(255.,1.,1.);
#else
vK=kind.x*255./60.;
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, /* glsl */`
uniform sampler2D tLG,tMP,tMW,tRefl; uniform sampler2DArray tDA,tDB,tRA,tRB; uniform vec4 uGB,uCarM[NK],uCarS[NK]; uniform vec3 uCarW[NK]; uniform vec2 uInvRes; uniform float uReflOn; uniform vec3 uCamR,uCamF; varying vec3 vP,vN; varying float vK;
#ifdef CITY
varying vec3 vKd;
#endif
float boxd(vec2 q,vec2 h,float r){vec2 a=abs(q)-h+r;return length(max(a,0.))+min(max(a.x,a.y),0.)-r;}
float carOcc(vec3 p){float o=0.;for(int i=0;i<NK;i++){if(uCarS[i].z<=0.)continue;vec2 d=p.xz-uCarM[i].xy;if(dot(d,d)>22.)continue;vec2 q=vec2(d.x*uCarM[i].z-d.y*uCarM[i].w,d.x*uCarM[i].w+d.y*uCarM[i].z);float s=boxd(q-vec2(0.,uCarW[i].z),uCarS[i].xy,.35),k=smoothstep(.62,-.42,s);k=k*k*(3.-2.*k)*.93*uCarS[i].z;vec2 e=abs(q)-uCarW[i].xy;k=max(k,uCarS[i].w*exp(-e.x*e.x*46.-e.y*e.y*26.));o=1.-(1.-o)*(1.-k);}return o;}
float dblY(vec2 p){float d=1e3;if(p.x>40.&&p.y>18.)d=abs(length(p-vec2(40.,18.))-20.);else{if(p.x>-42.&&p.y>18.)d=abs(p.y-38.);if(p.y>-30.&&p.x>40.)d=min(d,abs(p.x-60.));}if(p.y>-24.&&p.y<34.)d=min(d,abs(p.x+62.));if(p.x>-53.4&&p.x<48.4)d=min(d,abs(p.y+38.4));return d;}
float dblC(float d,float w){float a=d-w*.5,b=d+w*.5;return (max(0.,min(b,.16)-max(a,.06))+max(0.,min(b,-.06)-max(a,-.16)))/w;}
void main(){vec3 p=vP;vec3 V=uCam-p;float dist=length(V);V/=dist;vec2 gu=(p.xz-uGB.xy)/uGB.zw;float oc=carOcc(p);vec3 n=normalize(vN);
 #ifdef CITY
 vec3 E=cityE(p,n);float pd=vn(p.xz*.085)*.62+vn(p.xz*.27+9.)*.38;vec3 mp=vec3(0.),mw=vec3(smoothstep(.56,.84,pd)*.8,smoothstep(.62,.88,vn(p.xz*vec2(.31,.23)+4.))*.45,vKd.y);{float pc=vn(p.xz*.05+31.);vec2 pq=p.xz*mat2(.96,.28,-.28,.96)/7.3,pi_=floor(pq),pf=abs(fract(pq)-.5);if(h21(pi_)>.90)mp.b=mix(.45,.24,smoothstep(.405,.425,max(pf.x*1.0,pf.y)))*step(max(pf.x,pf.y),.44);if(pc>.55){float cq=abs(vn(p.xz*.8+3.)-.5)+abs(vn(p.xz*2.9)-.5)*.3;mp.b=max(mp.b,smoothstep(.030,.008,cq)*.95*step(dist,90.));}}
 #else
 vec3 E=decL(texture(tLG,gu).rgb)+FILL*.8;vec3 mp=texture(tMP,gu).rgb,mw=texture(tMW,gu).rgb;
 #endif

 float expo=mw.b,big=fbm(p.xz*.23),mid=fbm(p.xz*1.7+3.);vec3 alb;float ro=.8,film=0.,damp=mix(.30+.45*smoothstep(.35,.6,big),1.,expo);vec2 s=vec2(0.);float ne=1./(1.+dist*.045);
 
 #ifdef CITY
 float kc=floor(vK+.5),cw=kc==1.||kc==2.?kc:kc==0.||kc==7.?0.:9.;if(kc==6.)cw=2.;
 #define vK cw
 #endif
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
  float wear=mid*.62+ht*.22+vn(p.xz*9.)*.22;float fp=length(fwidth(p.xz)),pk=smoothstep(.05,.16,fp);
  #ifdef CITY
  float dy=1e3;mp.r=vKd.x>.5&&vKd.x<1.5?1.:0.;mp.g=vKd.x>1.5?1.:0.;if(kc==7.){alb=mix(alb,vec3(.13,.115,.095)*a,smoothstep(.40,.62,big)*.8);}
  #else
  float dy=dblY(p.xz);
  #endif
  float pw=mix(smoothstep(.28,.54,mp.r),min(1.,mp.r*1.25),pk)*smoothstep(.34,.52,wear),py=max(mix(smoothstep(.28,.54,mp.g),min(1.,mp.g*1.25),pk),dblC(dy,clamp(fwidth(dy),.004,1.)))*smoothstep(.36,.54,wear);alb=mix(alb,vec3(.44,.43,.40)*mix(.8,1.1,mid),pw*.92);alb=mix(alb,vec3(.42,.255,.035),py*.9);float pm=max(pw,py);ro=mix(ro,.55,pm);s*=1.-.55*pm;
  float wl=mw.r*mix(.25,1.,expo);film=smoothstep(.30,.56,wl+(big-.36)*1.05*expo+(mid-.5)*.36+(.5-min(1.,ht*.5))*.30+(expo-.5)*.10);
 }else if(vK<2.6){vec2 uv=p.xz/2.6;vec3 a=texture(tDA,vec3(uv,2.)).rgb,b=texture(tDB,vec3(uv,2.)).rgb;alb=vec3(.185,.178,.165)*a*a*4.*mix(.72,1.14,big);ro=.80;s=(b.xy*2.-1.)*.7;vec2 j=abs(fract(p.xz/1.52)-.5)*1.52;float jl=smoothstep(.735,.752,max(j.x,j.y))*exp(-dist*.02);if(vK>1.5){alb=vec3(KB)*a*a*4.*mix(.6,1.1,mid);jl=0.;alb*=mix(.55,1.,smoothstep(.0,.06,p.y));}alb*=1.-jl*.62;vec2 id=floor(p.xz/1.52+.5);alb*=.86+.28*h21(id);float gum=smoothstep(.055,.035,length(fract(p.xz*.9+h22(floor(p.xz*.9)))-.5))*step(.7,h21(floor(p.xz*.9)));alb*=1.-gum*.5;alb*=1.-mw.g*.4;
  film=smoothstep(.46,.66,mw.r*.5+(big-.5)*.8*expo+(mid-.5)*.5+.12*expo)*.85*step(.8,n.y);
 }
 #ifdef CITY
 else if(kc==5.){vec3 a=texture(tDA,vec3(p.xz/3.4,2.)).rgb,b=texture(tDB,vec3(p.xz/3.4,2.)).rgb;alb=vec3(.165,.158,.145)*a*a*4.*mix(.62,1.12,big);ro=.82;s=(b.xy*2.-1.)*.8;vec2 j=abs(fract(p.xz/6.)-.5)*6.;alb*=1.-.5*smoothstep(2.955,2.985,max(j.x,j.y))*exp(-dist*.012);film=smoothstep(.50,.70,mw.r*.7+(big-.5)*.7+(mid-.5)*.4+.1)*expo*step(.96,n.y);}
 else if(kc==8.){float g=fbm(p.xz*1.3),t=vn(p.xz*vec2(23.,31.))*.55+vn(p.xz*71.)*.45,w=smoothstep(.30,.72,vn(p.xz*.34+8.)*.6+g*.4);alb=mix(vec3(.034,.052,.018),vec3(.074,.080,.033),w)*mix(1.,.45+1.1*t,exp(-dist*.05));alb=mix(alb,vec3(.115,.098,.066),smoothstep(.70,.84,vn(p.xz*.55+2.)*.6+g*.4)*.75);ro=.93;s=(vec2(vn(p.xz*37.),vn(p.xz*37.+7.))-.5)*1.1;damp=.30;film=0.;}
 else if(kc==9.){vec2 q=p.xz*mat2(.7071,.7071,-.7071,.7071)/.105;vec2 c=floor(q);float hb=mod(c.x+c.y,4.);vec2 f=fract(q);vec2 e=hb<1.?vec2(f.x*.5,f.y):hb<2.?vec2(f.x*.5+.5,f.y):hb<3.?vec2(f.x,f.y*.5):vec2(f.x,f.y*.5+.5);vec2 id=hb<2.?vec2(c.x-hb,c.y):vec2(c.x,c.y-hb+2.);float jw=min(min(e.x,1.-e.x)*(hb<2.?2.:1.),min(e.y,1.-e.y)*(hb<2.?1.:2.)),h=h21(id),fd=exp(-dist*.055);alb=mix(vec3(.20,.082,.052),vec3(.235,.135,.092),h)*mix(1.,.72+.5*h11(h*9.),fd)*mix(1.,mix(.35,1.,smoothstep(.02,.10,jw)),fd)*(.8+.4*big);ro=.78;s=(vec2(h,h11(h*7.))-.5)*.18*fd;film=smoothstep(.55,.75,(big-.5)*.9+(mid-.5)*.5+.42)*.6*step(.9,n.y);}
 else if(kc==10.){float g=vn(p.xz*24.)*.5+vn(p.xz*57.)*.5;alb=vec3(.30,.275,.225)*mix(.9,.5+.95*g,exp(-dist*.06))*mix(.75,1.1,big);ro=.95;s=(vec2(vn(p.xz*29.),vn(p.xz*29.+7.))-.5)*.9;film=smoothstep(.62,.80,(big-.5)+(mid-.5)*.4+.45)*.8;damp*=.7;}
 else if(kc==4.){float g=fbm(p.xz*2.7),t=vn(p.xz*19.)*.6+vn(p.xz*47.)*.4;alb=mix(vec3(.026,.036,.015),vec3(.060,.052,.028),smoothstep(.35,.7,big*.7+g*.4))*(.55+.9*t);alb=mix(alb,vec3(.085,.068,.048),smoothstep(.80,.55,n.y)*.8);ro=.95;s=(vec2(vn(p.xz*13.),vn(p.xz*13.+7.))-.5)*.9;damp=.35;film=0.;}
 #endif
 else{vec3 a=texture(tDA,vec3(p.xz/2.4,7.)).rgb;alb=vec3(.20,.155,.10)*a*a*4.;
 #ifdef CITY
 float sh=smoothstep(-.9,-1.75,p.y+big*.5);
 #else
 float sh=smoothstep(-88.,-98.,p.x+big*6.);
 #endif
 film=sh;damp=.6+.4*sh;E=max(E,vec3(.030,.030,.034));expo=1.;}
 #ifdef DAY
 damp=0.;film=0.;expo=0.;
 #endif
 alb*=mix(1.,.52,damp);float rd=mix(ro,.40+(ro-.7)*.35,damp);
 #ifdef HQ
 vec2 rg=dist<26.?rings(p.xz,uTime)*expo*(1.-dist/26.):vec2(0.);
 #else
 vec2 rg=dist<13.?rings(p.xz,uTime)*expo*(1.-dist/13.):vec2(0.);
 #endif
 vec2 sl=s*mix(.85,.34,damp)*(1.-film)*ne+rg*mix(.05,.16,film);sl+=film*.012*exp(-dist*.09)*vec2(sin(p.x*9.+uTime*2.1+big*30.),cos(p.z*8.-uTime*1.7+mid*20.));
 vec3 N=normalize(n+vec3(sl.x,0.,sl.y));vec3 Nw=normalize(n+vec3(sl.x,0.,sl.y)*.6);float nv=max(.03,dot(Nw,V));
 float rr=mix(rd+dist*.0012,.045+dist*.0016,film);
 vec3 dl=E*(1.-oc)*clamp(n.y<.5?1.:1.+(N.y-1.)*2.+dot(sl,V.xz)*.5,.3,1.7)+carDiffuse(p,N,.34)*(1.-oc*.8);
 vec3 c=alb*dl/PI*(1.-film*.62);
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
}`, city ? { defines: { CITY: 1, KB: '.150,.146,.135' } } : { defines: { KB: '.23,.225,.21' } });
export const leafMat = () => mk('leaf', WV, LEAFF, { side: T.DoubleSide, alphaToCoverage: !!(Q.post && Q.msaa), defines: Q.post && Q.msaa ? { CITY: 1, A2C: 1 } : { CITY: 1 } });
export const boardMat = tex => mk('board', WV, SIGNF, { transparent: true, depthWrite: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, defines: { CITY: 1 }, uniforms: { tS: { value: tex } } });
export const skyMat = () => mk('sky', `varying vec3 vD; void main(){vD=position;vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=q.xyww;}`, /* glsl */`varying vec3 vD;
// low cloud lit from below by the city, ships and a light on the water side
void main(){vec3 d=normalize(vD);
 #ifdef DAY
 {vec3 c=skyC(d);vec2 q=d.xz/(max(0.,d.y)+.16);float k=smoothstep(.52,.82,fbm(q*.8+3.)*.65+fbm(q*2.3)*.35);c=mix(c,vec3(.95,.95,.94),k*.75*smoothstep(.0,.12,d.y));c+=vec3(1.,.9,.7)*pow(max(0.,dot(d,SUN)),900.)*8.;gl_FragColor=vec4(c,1.);
 /*END*/
 return;}
 #endif
 float hl=length(d.xz),el=d.y/max(1e-3,hl);vec2 hd=d.xz/max(1e-3,hl);float core=sat(dot(hd,vec2(.80,-.60)));core*=core*core;float sea=smoothstep(.05,.45,-hd.x);vec3 c=hazeC(d),hz=hazeC(vec3(hd.x,.02,hd.y));
 if(d.y>0.){vec2 q=d.xz/(d.y+.13);float n=fbm(q*.9+uTime*.007),m=fbm(q*2.3-uTime*.005+n*1.7),k=smoothstep(.30,.74,n*.62+m*.42),lo=exp(-el*2.1);c*=mix(.55,1.30,k);c+=k*lo*(vec3(.030,.020,.013)*(1.-sea*.75)+vec3(.085,.052,.030)*core)*smoothstep(.02,.2,el)*(.5+m);}
 float az=atan(d.z,d.x)/6.2831853+.5;
 if(sea>0.&&el<.03&&el>-.004){for(int i=0;i<4;i++){float fi=float(i),a=mod(.0+(.5+.10*(h11(fi*3.1+2.)-.5)*3.+uTime*.00002*(fi-1.5)),1.);float dx=(az-a);dx-=floor(dx+.5);dx*=6.28;for(int j=0;j<3;j++){vec2 e=vec2(dx-(float(j)-1.)*.006*(1.+fi*.3),el-.0035-(j==1?.0035:0.));c+=(j==2?vec3(.9,.10,.06):vec3(1.,.82,.55))*exp(-dot(e,e)*900000.)*1.1*sea;}}
  float sw=pow(max(0.,cos(uTime*.55)),24.);vec2 e=vec2((az-.44)*6.28,el-.0075);if(az<.7&&az>.2)c+=vec3(1.,.95,.8)*(exp(-dot(e,e)*400000.)*(.5+7.*sw)+exp(-dot(e,e)*2600.)*.10*sw);}
 gl_FragColor=vec4(c,1.);
/*END*/
}`, { depthWrite: false, side: T.BackSide });
export const seaMat = () => mk('sea', `varying vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`varying vec3 vP; void main(){vec3 V=uCam-vP;float d=length(V);V/=d;vec2 p=vP.xz;float t=uTime;float k=1./(1.+d*.012);vec2 e=vec2(.35,0.);
#define H(q) (vn((q)*vec2(.16,.07)+vec2(t*.35,0.))*1.6+vn((q)*vec2(.5,.33)+vec2(t*.5,t*.13))*.5+vn((q)*1.7+t*.6)*.16)
 float h=H(p);vec2 g=vec2(H(p+e.xy)-h,H(p+e.yx)-h)/.35;vec3 n=normalize(vec3(-g.x*.55*k,1.,-g.y*.55*k));vec3 R=reflect(-V,n);R.y=abs(R.y);float F=.02+.98*pow(1.-max(.02,dot(n,V)),5.);vec3 c=vec3(.0035,.007,.009)+skyC(R)*1.3*F;c+=lampSpec(vP,n,V,vec3(.02),.16);float fo=smoothstep(.80,1.,sin((p.x+vn(p*.12)*7.)*.55-t*.75)*.5+.5+(vn(p*1.3+t*.2)-.5)*.35)*smoothstep(-128.,-96.,p.x)*step(p.x,-88.)*smoothstep(420.,300.,abs(p.y));c+=fo*vec3(.030,.034,.040);gl_FragColor=vec4(haze(c,vP),1.);
/*END*/
}`);

// ---- facades: every wall of the city from one shader. Windows are worked out from the bay and floor under the pixel, inset behind the wall, with rooms close up and plain light far off
export const facadeMat = () => mk('facade', WV, /* glsl */`
uniform sampler2DArray tDA,tDB; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
${PANE}
vec3 tint(float h,int st){return st==1||st==2||st==4?(h<.55?vec3(1.,.86,.66):h<.85?vec3(.82,.93,1.):vec3(1.,.72,.44)):(h<.62?vec3(1.,.63,.32):h<.82?vec3(1.,.80,.56):h<.93?vec3(.72,.86,1.):vec3(.46,.62,1.));}
void main(){vec3 n=normalize(vN);vec3 V=uCam-vP;float d=length(V);V/=d;int st=int(vC.a*255.+.5);bool su=st==17;if(su)st=6;float bay=floor(vQ.x*255.+.5)/255.*16.,fh=floor(vQ.y*255.+.5)/255.*16.,sd=floor(vQ.z*255.+.5)/255.,qw=floor(vQ.w*255.+.5),fl=floor(qw/32.),occ=(qw-fl*32.)/30.;vec3 wal=vC.rgb*vC.rgb;vec3 E=cityE(vP,n);
 // floodlight washing up the stone
 if(fl>.5&&st!=15){vec3 fc=fl<1.5?vec3(1.,.60,.27):fl<2.5?vec3(1.,.55,.10):fl<3.5?vec3(.70,.88,1.):fl<4.5?vec3(.12,.85,.80):fl<5.5?vec3(1.,.16,.38):fl<6.5?vec3(.14,.32,1.):vec3(1.,.90,.74);float y=vL.y*fh;E+=fc*(3.4*exp(-y*.10)+.55)*(.72+.28*cos(vL.x*6.2832));}
 vec2 cell=floor(vL),f=fract(vL),m=f*vec2(bay,fh),px=max(fwidth(vL),vec2(1e-5));float aw=max(px.x,px.y),far=smoothstep(.16,.42,aw);vec2 w=vec2(dot(vP.xz,vec2(n.z,-n.x)),vP.y);if(st==15)w=vP.xz;
 // openings: x0,x1,y0,y1 in metres; reveal depth
 vec4 o=vec4(0.);float dep=.16;bool win=true;vec3 frame=vec3(.02);
 if(st==1)o=vec4(.03,bay-.03,.95,fh-.62);else if(st==2){o=vec4(.28,bay-.28,.55,fh-.35);dep=.34;}else if(st==3){o=vec4(bay*.5-.82,bay*.5+.82,.85,2.35);frame=vec3(.30);}else if(st==4){o=vec4(.05,bay-.05,.12,fh-.16);dep=.05;}else if(st==5){o=vec4(bay*.5-.55,bay*.5+.55,.7,fh-.55);dep=.28;frame=vec3(.10,.09,.07);}else if(st==6){o=vec4(bay*.5-.50,bay*.5+.50,.78,2.42);frame=vec3(.34,.32,.28);dep=.14;}
 else if(st==7){o=vec4(bay*.5-1.1,bay*.5+1.1,fh-2.1,fh-1.1);dep=.04;}else if(st==8){o=vec4(.22,bay-.22,.42,fh-1.15);frame=vec3(.05);dep=.22;}else if(st==9){o=vec4(.10,bay-.10,.10,2.75);frame=vec3(.03);dep=.12;}else if(st==13){o=vec4(.12,bay-.12,.05,fh-.9);dep=.5;}else if(st==14)o=vec4(bay*.5-1.5,bay*.5+1.5,.02,3.1);else win=false;
 float h=h21(cell+sd*255.+.5),h2=h21(cell.yx*1.7+sd*91.),hf=h21(vec2(cell.y,sd*255.)),hw=h21(floor(vec2(vL.x/3.,vL.y))+sd*61.);
 if((st==3||st==6||st==5)&&h2>.94)win=false;if(st==7&&h>.45)win=false;if(vL.y<0.&&st!=12)win=false;
 bool lit=st==1||st==2?(hf<occ*.55||hw<occ*.75):st==4?(h<occ*.8||hf<occ*.18):st==8||st==13?h2<.92:h<occ;
 vec3 c;float ro=.8,me=0.;vec3 N=n;
 float area=win?clamp((o.y-o.x)*(o.w-o.z)/(bay*fh),0.,1.):0.;vec3 far_=vec3(0.);
 // light leaving a lit window, averaged for distance
 vec3 lc=tint(h21(cell*3.1+sd*17.),st)*(st==8?.95:st==13?.62:st==1||st==2?.62:.50)*(.45+1.1*h2);
 bool inw=false;vec2 q=m;vec3 T=vec3(n.z,0.,-n.x);float rev=0.;
 if(win&&far<1.){vec3 rd=vec3(-dot(V,T),-V.y,max(.08,dot(V,n)));q=m+rd.xy/rd.z*dep;bool on=m.x>o.x&&m.x<o.y&&m.y>o.z&&m.y<o.w;if(on){bool in2=q.x>o.x&&q.x<o.y&&q.y>o.z&&q.y<o.w;if(in2)inw=true;else rev=1.;}}
 // the wall
 vec3 alb=wal;
 if(st==12){vec2 id=vec2(cell.x,cell.y);float k=h21(id+sd*255.);alb=k<.2?vec3(.24,.035,.02):k<.38?vec3(.03,.08,.17):k<.52?vec3(.30,.11,.02):k<.64?vec3(.04,.13,.09):k<.78?vec3(.26,.26,.25):k<.9?vec3(.10,.10,.11):vec3(.30,.22,.05);float e=min(min(m.x,bay-m.x),min(m.y,fh-m.y));alb*=smoothstep(.0,.05+aw*2.,e)*.75+.25;if(bay<4.){alb*=mix(1.,.6+.4*smoothstep(.01,.03,abs(m.x-bay*.5)),1.-far);}ro=.55;float rr=vn(w*vec2(2.,.5)+sd*50.);alb=mix(alb,vec3(.09,.035,.015),smoothstep(.62,.80,rr)*.6);N=normalize(n+T*sin(m.x*22.)*.55*(1.-smoothstep(.06,.2,aw*bay)));}
 else if(st==7||st==14){float cg=1.-smoothstep(.04,.14,fwidth(w.x));N=normalize(n+T*sin(w.x*26.)*.5*cg);float ru=fbm(w*vec2(.9,.16)+sd*40.);alb=mix(alb,vec3(.12,.05,.022),smoothstep(.56,.80,ru)*.75);alb*=.75+.4*vn(w*vec2(.4,.1)+3.);ro=.5;}
 else if(st==10){bool sl=m.y>1.05&&m.y<fh-.35&&vL.y>0.;if(sl){vec3 rd=vec3(-dot(V,T),-V.y,max(.06,dot(V,n)));float D=9.,t=D/rd.z,cy=(rd.y>0.?fh-.35-m.y:-m.y)/(abs(rd.y)+1e-4)*sign(rd.y);bool hitc=cy<t;t=min(t,cy);vec2 pq=vec2(vL.x*bay,m.y)+rd.xy*t;float tb=smoothstep(.9,.0,abs(fract(pq.x/7.4)-.5)*7.4-.3);vec3 gl=vec3(.72,.90,1.)*(.055+.06*h);c=gl*(hitc&&rd.y>0.?1.5+9.*tb*step(abs(rd.z*t-4.5),.4):1.)*exp(-t*.05);float co=smoothstep(.25,.2,abs(fract(vL.x+.02)-.5)*0.+abs(f.x-.02)*bay);c*=1.-.8*co;c=mix(c,vec3(.72,.9,1.)*.06,far);}else c=vec3(-1.);alb=wal*(.7+.4*vn(w*vec2(.6,.2)));if(sl){gl_FragColor=vec4(haze(c,vP),1.);
  /*END*/
  return;}}
 else if(st==11){bool sl=m.y<fh-.32&&m.x>.35&&m.x<bay-.35&&vL.y>0.;if(sl){float wk=h>.86?1.:0.;c=vec3(.004,.005,.007)+vec3(1.,.80,.52)*wk*.16*exp(-length((m-vec2(bay*.5,fh*.7))*.5));vec3 net=vec3(.02,.09,.05)*(E/PI+.02)*step(.72,h2);c+=net;gl_FragColor=vec4(haze(c,vP),1.);
  /*END*/
  return;}}
 if(st!=12&&st!=7&&st!=14&&d<150.){int ly=st==6&&!su||st==16||st==8&&sd>.6?3:st==15||st==10||st==11?2:st==0||st==3||st==9||su?0:1;float sc=ly==3?1.9:3.;vec3 a=texture(tDA,vec3(w/sc,float(ly))).rgb,b=texture(tDB,vec3(w/sc,float(ly))).rgb;float k=1.-smoothstep(70.,150.,d);alb*=mix(vec3(1.),a*a*4.,k);vec2 s=(b.xy*2.-1.)*k*.8;if(st==15)N=normalize(n+vec3(s.x,0.,s.y));else N=normalize(n+T*s.x+vec3(0.,s.y,0.));ro=clamp(.82+(b.z-.5)*.6,.2,1.);}
 if(st!=15){float g=fbm(vec2(w.x*.35,w.y*.06)+sd*9.);alb*=.72+.5*g;float y=vL.y*fh;alb*=mix(1.,.72,smoothstep(1.2,0.,y)*step(0.,y)*step(.5,1.));if(win&&(st==3||st==6||st==5)&&far<1.){float un=smoothstep(o.z,o.z-.9,m.y)*step(m.y,o.z)*step(abs(m.x-bay*.5),(o.y-o.x)*.5);alb*=1.-.35*un*vn(vec2(w.x*9.,w.y*.7));}if(st==1&&!inw)alb*=.8;
  if(st==6||st==5){float bd=smoothstep(.10,.04,abs(m.y-.06));alb*=1.+bd*.35;}}
 else{alb*=.55+.8*fbm(w*.5);float wet=smoothstep(.42,.62,vn(w*.21));ro=mix(ro,.18,wet);alb*=1.-.45*wet;}
 alb*=1.-rev*.55;
 float nv=max(.03,dot(N,V));vec3 F=dfg(vec3(.04),ro,nv);c=alb*(E+carDiffuse(vP,N))/PI;if(uProbe<.5&&d<160.)c+=env(normalize(mix(reflect(-V,N),N,ro*ro)),ro)*F*.6*sat(lum(E)*2.+.1)+lampSpec(vP,N,V,vec3(.04),ro)*.7;
 if(win){vec3 fav=mix(lit?lc:vec3(.012,.015,.020),vec3(.03),0.);
  if(st==14){if(m.x>o.x&&m.x<o.y&&m.y>o.z&&m.y<o.w){float s=abs(fract(m.y/.5)-.5);c=vec3(.10,.10,.095)*(E+carDiffuse(vP,n))/PI*(.6+.5*smoothstep(.02,.08,s));}}
  else{
  if(inw&&far<1.){vec2 sz=vec2(o.y-o.x,o.w-o.z),uv=(q-o.xz)/sz;uv=clamp(uv,0.,1.);float ed=min(min(uv.x,1.-uv.x)*sz.x,min(uv.y,1.-uv.y)*sz.y),mul=st==3||st==9?abs(uv.x-.5)*sz.x:st==6?abs(uv.y-.5)*sz.y:st==8?abs(uv.y-.84)*sz.y:st==13?abs(fract(uv.x*2.)-.5)*sz.x*.5:9.;float fr=st==4||st==1?.03:.055;vec3 g;
   if(d<(st==8||st==13?70.:42.)&&uProbe<.5){int k=st==8||st==13?14:lit?12:h2>.80?13:h2>.4?10:11;if(st==1||st==2||st==4)k=lit?12:10;g=pane(vP,n,V,uv,min(sz,vec2(5.5,3.4)),fract(h*.93+sd),k,E,d);if(st==8||st==13){float up=st==8?1.:.7;g=g*(lit?2.1:.8)+lc*up*(lit?.22:.02)*(.5+.5*uv.y);}else if(lit)g+=lc*.05;float bl=smoothstep(st==8?48.:26.,st==8?70.:42.,d);vec3 s=lit?lc*(st==8?.6:.55+.5*uv.y):vec3(.006,.008,.012)+skyC(reflect(-V,n))*.35;g=mix(g,s,bl);}
   else{float cu=h2>.35?step(h*.5,uv.y)*.6+.4:1.;vec3 R=reflect(-V,n);float Fr=.05+.95*pow(1.-max(0.,dot(n,V)),5.);g=lit?lc*(st==8?.6:(.45+.6*uv.y)*cu):vec3(.006,.008,.012);g+=skyC(R)*(.25+Fr)*.6;if(st==8&&lit)g*=.55+.9*vn(uv*vec2(7.,5.)+sd*70.);}
   float sm=clamp(aw*bay*.8,.004,.2);vec3 fc=frame*(E+carDiffuse(vP,n))/PI;g=mix(fc,g,smoothstep(fr-sm,fr+sm,min(ed,mul+fr*.45)));c=mix(g,mix(c,fav,area),far);}
  else c=mix(c,mix(c,fav,area),far);}
 }
 // each parapet level a little sign band above a shop
 gl_FragColor=vec4(haze(c,vP),1.);
 /*END*/
}`, { defines: { CITY: 1 } });
// a sign face: letters cut from the city's own sheet, lit from inside or as tube
export const signMat = tex => mk('csign', `attribute vec4 col; varying vec2 vU; varying vec3 vP,vN; varying vec4 vC; void main(){vU=uv;vP=position;vN=normal;vC=col;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, /* glsl */`
uniform sampler2D tS; varying vec2 vU; varying vec3 vP,vN; varying vec4 vC;
void main(){vec4 t=texture(tS,vU);float k=vC.a*8.;vec3 c=vC.rgb*vC.rgb*t.r*k+vC.rgb*vC.rgb*t.g*k*.16;float a=max(t.r,t.b);if(a<.02&&t.g<.02)discard;gl_FragColor=vec4(haze(c+t.b*vec3(.02)*(1.-t.r),vP)*max(a,.0),a);
 /*END*/
}`, { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { tS: { value: tex } } });
// every street lamp in the city as a point of light, so a hill looks out over all of them
export const glowMat = () => mk('glow', `attribute vec3 col; uniform vec2 uPt; varying vec3 vC; varying vec3 vP; void main(){vP=position;vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;float d=-q.z,s=uPt.x*.62/max(1.,d);float w=clamp(s,uPt.y,14.);gl_PointSize=w;float k=min(1.,s*s/(w*w));vC=col*(k*smoothstep(60.,150.,d));}`, /* glsl */`varying vec3 vC; varying vec3 vP; void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;vec3 v=vP-uCam;float d=length(v);gl_FragColor=vec4(vC*(1.-r)*exp(-d*.00030),1.);
 /*END*/
}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPt: { value: new T.Vector2(800, 1.6) } } });
