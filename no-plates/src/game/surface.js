// Claddings, roofs and shop interiors worked out in the shader from metres along and up the surface. Every joint fades to its own average before it can shimmer.
export const SURF = /* glsl */`
float band(float x,float per,float w,float fw){float q=abs(fract(x/per)-.5)*per,a=max(fw,.0015);return mix(clamp((w*.5-q)/a+.5,0.,1.),w/per,smoothstep(.35,1.1,fw/per));}
// k: kind. st: metres. al, ro, me in and out; returns slope along s and t
vec2 surf(int k,vec2 st,inout vec3 al,inout float ro,float sd){vec2 fw=fwidth(st)+1e-5,s=vec2(0.);float f;
 if(k==17){float p=st.y/.135,fr=fract(p);f=1.-smoothstep(.12,.5,fw.y/.135);float sh=smoothstep(.0,.10,fr)*.55+.45;al*=mix(.95,sh*(.93+.14*h11(floor(p)+sd*9.)),f);s.y=-(fr-.5)*.22*f;float dr=vn(vec2(st.x*2.3,st.y*.35)+sd*30.);al*=.90+.16*dr;}
 else if(k==18){float c=st.x/.235,r=st.y/.40;f=1.-smoothstep(.15,.55,max(fw.x/.235,fw.y/.40));float a=(fract(c)-.5)*2.,h=h21(floor(vec2(c,r))+sd*7.);s.x=(abs(a)<.62?a*1.25:-sign(a)*(1.-abs(a))*2.4)*f;float lap=smoothstep(0.,.16,fract(r));al*=mix(.82,(.62+.62*h)*mix(.38,1.,lap)*(.55+.45*smoothstep(1.,.72,abs(a))),f)*(.86+.28*vn(st*.5+sd*9.));s.y=-.25*(1.-lap)*f;ro=mix(ro,.55,h*.3);}
 else if(k==19){float r=st.y/.145,id=floor(r),c=st.x/.31+h11(id*3.1+sd)*3.;f=1.-smoothstep(.15,.6,fw.y/.145);float h=h21(vec2(floor(c),id)+sd*5.);al*=mix(.90,(.70+.46*h)*(.55+.45*smoothstep(0.,.18,fract(r)))*(1.-.35*step(.95,fract(c))),f)*(.8+.4*vn(st*.7));al*=.88+.24*h21(floor(st*180.))*exp(-max(fw.x,fw.y)*160.)+.0;}
 else if(k==20){float q=(fract(st.x/.42)-.5)*.42;f=1.-smoothstep(.05,.22,fw.x);float rb=smoothstep(.022,.010,abs(q));s.x=clamp(q*40.,-1.,1.)*rb*f*1.1;al*=mix(.94,1.-.30*smoothstep(.05,.02,abs(q-.03)),f)*(.84+.3*vn(st*vec2(.9,.35)+sd*20.));}
 else if(k==21){float g=vn(st*31.)*.55+vn(st*73.)*.45;f=exp(-max(fw.x,fw.y)*26.);al*=mix(1.,.45+1.1*g,f)*(.72+.5*vn(st*.6+sd*11.));s=(vec2(vn(st*37.),vn(st*37.+9.))-.5)*.9*f;ro=.95;}
 else if(k==22){float r=st.y/.33;vec2 q=vec2(st.x/.26+.5*mod(floor(r),2.),r);f=1.-smoothstep(.2,.6,fw.y/.33);float h=h21(floor(q)+sd*3.);vec2 e=abs(fract(q)-.5);al*=mix(.9,(.80+.3*h)*(1.-.55*smoothstep(.44,.49,max(e.x*.98,e.y))),f)*(.84+.3*vn(st*.4));s.y=-(fract(r)-.5)*.16*f;}
 else if(k==23){vec2 q=vec2(st.x/.62+.5*mod(floor(st.y/.41),2.),st.y/.41);f=1.-smoothstep(.02,.09,fw.y);vec2 e=(.5-abs(fract(q)-.5))*vec2(.62,.41);float j=smoothstep(.004,.014,min(e.x,e.y)),pit=smoothstep(.60,.78,vn(st*26.)*.6+vn(st*61.)*.4);al*=mix(.93,mix(.55,1.,j)*(1.-.5*pit),f)*(.82+.32*h21(floor(q)+sd))*(.85+.3*vn(st*2.));s=(vec2(vn(st*29.),vn(st*29.+5.))-.5)*.7*f;}
 else if(k==24){float r=st.y/.21,id=floor(r);float c=st.x/(.34+.22*h11(id*2.7+sd))+h11(id*5.1)*4.;vec2 q=vec2(c,r),e=(.5-abs(fract(q)-.5))*vec2(.42,.21);f=1.-smoothstep(.02,.09,fw.y);float h=h21(floor(q)+sd),j=smoothstep(.006,.020,min(e.x,e.y));al*=mix(.80,(.62+.62*h)*mix(.42,1.,j),f)*(.8+.4*vn(st*7.));s=(vec2(vn(st*9.+h*9.),vn(st*9.+5.+h*9.))-.5)*1.1*f+vec2(0.);}
 else if(k==25){float c=st.x/.142,id=floor(c);f=1.-smoothstep(.12,.5,fw.x/.142);float g=vn(vec2(st.x*46.,st.y*2.1)+id*7.);al*=mix(.93,(.72+.42*h11(id*1.9+sd*4.))*(1.-.62*smoothstep(.45,.49,abs(fract(c)-.5)))*(.80+.36*g),f);s.x=(g-.5)*.3*f;ro=clamp(ro+(g-.5)*.3,.2,1.);}
 else if(k==26){vec2 q=st/.052,e=abs(fract(q)-.5);f=1.-smoothstep(.2,.7,max(fw.x,fw.y)/.052);float h=h21(floor(q)+sd);al*=mix(1.,(.62+.7*h)*(1.-.6*smoothstep(.40,.47,max(e.x,e.y))),f);ro=mix(.45,.18+.2*h,f);s=(vec2(h,fract(h*7.))-.5)*.25*f;}
 else if(k==27){vec2 q=fract(st/.30)-.5;f=1.-smoothstep(.12,.5,fw.x/.30);float fr=max(abs(q.x),abs(q.y)),di=abs(length(q)-.27),x=min(abs(abs(q.x)-abs(q.y)),di);float so=max(smoothstep(.40,.42,fr),smoothstep(.075,.055,x));al*=mix(.55,mix(.10,1.,so),f);s=q*so*.3*f;}
 else if(k==28){float p=st.y/.078,fr=fract(p);f=1.-smoothstep(.18,.6,fw.y/.078);al*=mix(.80,.42+.66*smoothstep(.02,.55,fr),f);s.y=(fr-.3)*.9*f;al*=.88+.2*vn(st*vec2(3.,.6)+sd*8.);}
 else if(k==29){float q=band(st.x,.62,.31,fw.x);al=mix(al,vec3(.72,.69,.60),q);al*=.80+.28*vn(st*1.7)+.1*sin(st.x*5.);s.x=.12*cos(st.x*10.1);}
 else if(k==30){vec2 q=vec2(st.x/.4+.5*mod(floor(st.y/.2),2.),st.y/.2),e=(.5-abs(fract(q)-.5))*vec2(.4,.2);f=1.-smoothstep(.02,.08,fw.y);al*=mix(.95,mix(.66,1.,smoothstep(.003,.010,min(e.x,e.y))),f)*(.86+.18*h21(floor(q)))*(.8+.36*vn(st*.8+sd*6.));s=(vec2(vn(st*40.),vn(st*40.+5.))-.5)*.35*f;}
 else if(k==31){vec2 q=st/vec2(1.22,.92),e=(.5-abs(fract(q)-.5))*vec2(1.22,.92);f=1.-smoothstep(.03,.12,fw.y);al*=mix(.98,mix(.35,1.,smoothstep(.006,.014,min(e.x,e.y))),f)*(.92+.12*h21(floor(q)+sd));s=(vec2(h21(floor(q)),h21(floor(q)+3.))-.5)*.05;}
 else if(k==32){float g=vn(vec2(st.x*34.,st.y*3.))*.6+vn(vec2(st.x*80.,st.y*7.))*.4;f=exp(-fw.x*30.);al*=mix(.9,.4+1.2*g,f)*(.62+.38*smoothstep(0.,.3,fract(st.y/.55)));s.x=(g-.5)*f;ro=.98;}
 return s;}
uniform mediump sampler2DArray tRoom;
// what is behind a shop window: the back wall, a row of fittings halfway, and the goods in the window, each a painted layer at its own depth
float gBrk=0.;vec3 shopIn(vec3 p,vec3 n,vec3 V,vec2 x,vec2 uv,float x0,int art,float sd,float on,vec3 E,float dist,vec3 T){vec3 rd=vec3(-dot(V,T),-V.y,max(.05,dot(V,n)));if(uProbe>.5)return on>2.5?vec3(.30,.24,.17):E*.02;float D=5.2,H=3.05,fl=.02;float bx=(sd*37.+x0)*1.;
 vec3 lc=(art==4||art==7||art==8||art==11)?vec3(.86,.96,1.):art==3?vec3(1.,.42,.20):(art==2||art==1)?vec3(1.,.72,.42):vec3(1.,.86,.66);float k=on>2.5?1.:on>1.5?.55:on>.5?.10:.0;if(art==3)k*=.45;vec3 st=E*.10+vec3(.002);
 float ty=(rd.y>0.?H-x.y:fl-x.y)/(abs(rd.y)+1e-4)*sign(rd.y),tz=D/rd.z,t=min(ty,tz);vec2 q=x+rd.xy*t;float z=rd.z*t;vec3 c;vec2 g0=dFdx(x)/6.4,g1=dFdy(x)/6.4;g0.y*=-2.;g1.y*=-2.;
 #define LAYER(q,l) textureGrad(tRoom,vec3((q.x+bx)/6.4,clamp((q.y)/3.2,.004,.996),float(art*3+l)),g0*(1.+D*.15),g1*(1.+D*.15))
 if(tz<ty){vec3 a=LAYER(q,0).rgb;c=a*a*(lc*k*(.50+.38*smoothstep(.4,2.6,q.y))+st*.12);}
 else if(rd.y>0.){vec2 e=abs(fract(vec2((q.x+bx)/2.4,z/1.7))-.5);float tu=art==3||art==2?0.:smoothstep(.29,.27,e.x)*smoothstep(.07,.05,e.y);c=vec3(.42,.41,.38)*lc*k*.42+lc*k*2.4*tu+st*.04;float gr=max(smoothstep(.485,.497,abs(fract((q.x+bx)/.6)-.5)),smoothstep(.485,.497,abs(fract(z/.6)-.5)));c*=1.-.35*gr*step(tu,.1);}
 else{vec2 w=vec2(q.x+bx,z)/.42;float ck=mod(floor(w.x)+floor(w.y),2.);vec3 a=art==4||art==2||art==0?mix(vec3(.10),vec3(.46,.44,.40),ck):art==11||art==7?vec3(.24,.25,.25):vec3(.20,.12,.07)*(.7+.6*h11(floor((q.x+bx)/.14)));c=a*(lc*k*(.55+.35*sin(z*1.9)*.3)+st*exp(-z*.9)*2.);}
 // aisle fittings
 {float t1=2.35/rd.z;if(t1<t){vec2 r=x+rd.xy*t1;if(r.y>0.&&r.y<3.2){vec4 a=LAYER(r,1);c=mix(c,a.rgb*a.rgb*(lc*k*.72+st*.35),smoothstep(.35,.65,a.a));}}}
 {float t2=.42/rd.z;if(t2<t){vec2 r=x+rd.xy*t2;if(r.y>0.&&r.y<3.2){vec4 a=LAYER(r,2);c=mix(c,a.rgb*a.rgb*(lc*k*.50+E*.16+st),smoothstep(.35,.65,a.a));}}}
 c*=mix(1.,.82,smoothstep(.5,0.,min(uv.x,1.-uv.x)*2.));
 if(gBrk>.5){float ex=min(uv.x,1.-uv.x)*length(vec2(dFdx(x.x),dFdy(x.x)))/max(length(vec2(dFdx(uv.x),dFdy(uv.x))),1e-5),ey=min(uv.y,1.-uv.y)*length(vec2(dFdx(x.y),dFdy(x.y)))/max(length(vec2(dFdx(uv.y),dFdy(uv.y))),1e-5);float g=x.x*3.1+sd*20.,h=x.y*2.7+sd*9.;float a=abs(fract(g)-.5)*2.,b=abs(fract(h)-.5)*2.;float tx=(.05+.30*h11(floor(h)))*(1.-b),ty=(.05+.34*h11(floor(g)+7.))*(1.-a);if(ex>tx&&ey>ty)return c;}
 float nv=max(.04,dot(n,V)),F=min(1.,.055+.9*pow(1.-nv,5.));vec3 N=normalize(n+T*(vn(x*1.3+sd*30.)-.5)*.02+vec3(0.,(vn(x*1.7+sd*50.)-.5)*.02,0.));vec3 R=reflect(-V,N);float di=smoothstep(.45,.95,fbm(x*1.6+sd*40.)+.3*smoothstep(.3,0.,uv.y));
 return c*(1.-F)*(1.-.22*di)+mirrorC(p,R,.05)*F+vec3(.09,.085,.075)*(E+carDiffuse(p,n))/PI*di*.25+lampSpec(p,N,V,vec3(.05),.12)+carSpec(p,N,V,vec3(.05),.14);}
`;
// leaves, rails, mesh and lattice
export const LEAFF = /* glsl */`
uniform sampler2D tLeaf; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
float bd(float x,float per,float w){float f=fwidth(x),q=abs(fract(x/per)-.5)*per;return mix(clamp((w*.5-q)/max(f,.0012)+.5,0.,1.),w/per,smoothstep(.35,1.1,f/per));}
void main(){int k=int(vC.a*255.+.5);vec3 V=uCam-vP;float d=length(V);V/=d;vec3 n=normalize(vN),al;float a=1.,ao=vQ.y,ro=.55;bool leaf=k==0;
 if(leaf){vec4 t=texture(tLeaf,vL);a=t.a;float cut=mix(.46,.26,smoothstep(8.,70.,d));a=clamp((a-cut)/max(fwidth(a)*.8,.06)+.5,0.,1.);al=t.rgb*t.rgb*vC.rgb*2.;al=mix(vec3(lum(al)),al,.80)*.80;ro=.42;}
 else{al=vC.rgb*vC.rgb;float p=max(.05,vQ.x*4.);vec2 q=vL;if(k==1)a=max(bd(q.x,.13*p,.026),bd(q.y+.0,.8,.045));else if(k==2){vec2 r=vec2(q.x+q.y,q.x-q.y)*.7071;a=max(bd(r.x,.055,.0055),bd(r.y,.055,.0055));}else if(k==3){vec2 r=vec2(q.x+q.y,q.x-q.y)*.7071;a=max(bd(r.x,.105*p,.034),bd(r.y,.105*p,.034));al*=.7+.3*bd(r.x,.105*p,.034);}else if(k==4){a=max(bd(q.x+.065,.13,.016),bd(q.y,.62,.022));float r=length(vec2(fract(q.x/.26)-.5,(fract(q.y/.62)-.5)*2.385));a=max(a,clamp((.045-abs(r-.33))/max(fwidth(r),.01)+.5,0.,1.)*step(fwidth(r),.4));}else if(k==5){a=bd(q.y,.15*p,.128*p);al*=.75+.4*h11(floor(q.y/.15)*3.1);al*=.85+.3*vn(vec2(q.x*3.,q.y*40.));}else if(k==6){a=bd(q.x,.145*p,.132*p);al*=.72+.42*h11(floor(q.x/(.145*p))*1.7);al*=.82+.34*vn(vec2(q.x*40.,q.y*2.));}else a=max(bd(q.x,.14,.078),bd(q.y-.12,.5,.07));if(dot(n,V)<0.)n=-n;}
 #ifdef A2C
 if(a<(uMir+uProbe>.5?.5:.03))discard;
 #else
 if(a<.5)discard;
 #endif
 vec3 E=cityE(vP,leaf?normalize(n+vec3(0.,.35,0.)):n)*(leaf?.35+.65*ao:ao),c;if(leaf){vec3 bk=cityE(vP,-n)*(.35+.65*ao);
 #ifdef DAY
 E+=vec3(.30,.38,.30)*ao;
 #endif
c=al*(E*.95+bk*.62*vec3(1.05,1.1,.6)+carDiffuse(vP,n)*.8)/PI;
 #ifdef DAY
 c+=al*vec3(1.1,1.25,.45)*SUNC*sunVis(vP,n)*pow(max(0.,dot(-V,SUN)),2.)*.25*ao;
 #endif
 }else c=al*(E+carDiffuse(vP,n))/PI;if(d<90.&&uProbe<.5)c+=lampSpec(vP,n,V,vec3(.035),ro)*(leaf?.45:.8);
 gl_FragColor=vec4(haze(c,vP),a);
 /*END*/
}`;
// a painted or lit sign from the sheet
export const SIGNF = /* glsl */`
uniform sampler2D tS; varying vec3 vP,vN; varying vec2 vL; varying vec4 vC,vQ;
void main(){vec4 t=texture(tS,vL);int m=int(vC.a*255.+.5);float g=vQ.x*16.,d=distance(uCam,vP),a=1.;vec3 n=normalize(vN),E=cityE(vP,n),k=vC.rgb*vC.rgb,c;vec3 al=t.rgb*t.rgb;float L=(E.g+.02)/PI;
 #ifdef DAY
 g*=1.;
 #endif
 if(m==0){c=al*(.80+.3*vn(vL*vec2(900.,1800.)))*((E+carDiffuse(vP,n))/PI+g*vec3(1.,.88,.70)*.55);}
 else if(m==1){c=al*((E+carDiffuse(vP,n))/PI+g*.62);}
 else if(m==2){float w=max(.10,fwidth(t.a)*1.2),b=smoothstep(w+.12,w*.3,abs(t.a-.5));float h=t.a;c=k*b*g*1.6+vec3(1.)*b*b*g*.35+k*h*g*.10;a=max(b,h*.12);if(a<.01)discard;c+=vec3(.5)*b*E/PI;}
 else{float f=max(fwidth(t.a),.02);a=clamp((t.a-.5)/f+.5,0.,1.);if(a<.02)discard;c=(m==3?k:al)*((E+carDiffuse(vP,n))/PI+g*.62);c*=a;}
 gl_FragColor=vec4(haze(c/max(a,.001),vP)*a,a);
 /*END*/
}`;
