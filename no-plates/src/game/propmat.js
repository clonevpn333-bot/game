// One material for the street furniture: painted, cast, rubber, wood, printed, reflective and living surfaces, all wet from the same rain.
import * as T from 'three'; import { mk } from './materials.js'; import { prints } from './prints.js'; import { K } from '../gen/props.js';
const VS = sway => /* glsl */`attribute vec4 tint,aux; varying vec3 vP,vN,vO,vM,vC; varying vec4 vA; varying vec2 vU; varying float vD; uniform float uTime; void main(){vec3 q=position;vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vD=smoothstep(-.62,-.86,normalize(instanceMatrix[2].xyz).y);${sway} vec4 w=modelMatrix*instanceMatrix*vec4(q,1.);vP=w.xyz;vO=position;vM=normal;mat3 im=mat3(instanceMatrix);vN=mat3(modelMatrix)*(im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));vC=tint.rgb*tint.rgb;vA=aux;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const k = n => K[n];
const FS = /* glsl */`uniform sampler2D tPrint; varying vec3 vP,vN,vO,vM,vC; varying vec4 vA; varying vec2 vU; varying float vD;
// tilt the normal by the slope of a height, using screen steps so that instances need no tangents
vec3 bump(vec3 n,float h,float s){vec3 dx=dFdx(vP),dy=dFdy(vP);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(hx*r1+hy*r2);return normalize(abs(d)*n-s*g);}
void main(){vec3 V=uCam-vP,n=normalize(vN),o=vO,alb=vC,em=vec3(0.);float d=length(V);V/=d;if(!gl_FrontFacing)n=-n;int k=int(vA.y*16.);float ao=vA.x,ro=vA.z,mt=0.,coat=0.,back=0.,rr=0.,fine=smoothstep(9.,3.,d),wear=vA.w,wetK=uProbe>.5?0.:openSky(vP+vec3(0.,.15,0.));
 bool pr=vC.r>.985&&vC.g>.985&&vC.b>.985;if(pr){alb=texture(tPrint,vU).rgb;alb*=alb;}
 float a=vn3(o*7.),b=vn3(o*31.),c=vn3(o*113.),low=smoothstep(.30,-.02,vP.y+.10*b-.07);
 if(k==${k('paint')}||k==${k('cast')}){float e=(wear-.35)*.62+a*.42+b*.42+c*.16,chip=sat(smoothstep(1.03,1.06,e)+smoothstep(1.00,1.02,b*.55+a*.62));float rim=smoothstep(.96,1.03,e)*(1.-chip);vec3 rust=mix(vec3(.13,.13,.125),mix(vec3(.050,.027,.016),vec3(.140,.066,.030),c),smoothstep(.35,.62,a+.3*c));alb*=.80+.34*a;alb=mix(alb,alb*1.5+.03,rim*.6);alb=mix(alb,rust,chip);
  float run=smoothstep(.62,.92,vn(vec2(atan(o.x,o.z)*9.+o.x*13.+o.z*7.,o.y*1.7)))*smoothstep(.35,.75,a);alb=mix(alb,alb*vec3(.62,.44,.32),run*.4);ro=mix(ro+.18*a*b,.85,chip);coat=(1.-chip)*.8;if(k==${k('cast')}){n=bump(n,vn3(o*70.)+.5*vn3(o*150.),.0016*fine);}}
 else if(k==${k('plastic')}){alb*=.84+.30*a;ro+=.15*b;coat=.35;}
 else if(k==${k('rubber')}){alb*=.70+.42*a;float s=smoothstep(.60,.80,vn3(o*vec3(26.,60.,26.)))*a;alb=mix(alb,vec3(.05,.045,.04),s*.55);ro=mix(ro,.8,s);coat=.3;}
 else if(k==${k('metal')}){mt=.72;alb*=.70+.55*a;float r=smoothstep(.62,.86,a*.5+b*.5+low*.25);alb=mix(alb,vec3(.13,.052,.022),r*.8);mt*=1.-r;ro=mix(ro+.14*b,.85,r);}
 else if(k==${k('wood')}){vec2 g=vU*vec2(5.5,1.);float w=vn(vec2(g.x*.7,g.y*36.)+3.1*vn(g*vec2(1.,7.))),f=vn(vec2(g.x*2.2,g.y*330.));alb*=.52+.62*w+.22*f;float kn=smoothstep(.030,.010,length((fract(vU*vec2(2.1,6.)+.3*h21(floor(vU*vec2(2.1,6.))))-.5)*vec2(.42,.13)))*step(.72,h21(floor(vU*vec2(2.1,6.))+5.));alb*=1.-.6*kn;alb=mix(alb,vec3(lum(alb))*vec3(1.02,1.,.95),.22+.25*a);n=bump(n,f*.6+w,.0009*fine);ro+=.05*b;}
 else if(k==${k('print')}){coat=ro<.2?1.:.25;if(ro<.2)alb*=.62;alb*=.88+.2*a;}
 else if(k==${k('cloth')}){vec2 g=vec2(o.x+o.z*.31,o.y+o.z*.93)*260.;float wv=(sin(g.x)*sin(g.y)*.5+.5)*fine;alb*=.55+.55*a+.25*wv*b;n=bump(n,wv*.35+vn3(o*40.),.0016*fine);}
 else if(k==${k('retro')}){coat=.6;rr=1.;alb*=.86+.2*a;vec2 g=fract(vec2(o.x+o.z,o.y)*230.)-.5;alb*=1.-.18*fine*step(.42,max(abs(g.x),abs(g.y)));}
 else if(k==${k('glow')}){if(pr){em=alb*1.55;}else{float t=fract(uTime*.8+vP.x*.37),on=smoothstep(.0,.05,t)*smoothstep(.55,.40,t);vec2 g=abs(fract(o.xy*70.)-.5);em=vC*on*(6.+5.*(g.x+g.y));alb*=.35;}coat=1.;}
 else if(k==${k('glass')}){coat=1.;alb=vec3(.01);ro=.05;}
 else if(k==${k('leaf')}){back=.6;alb*=.8+.4*a;vec3 dry=vec3(.17,.105,.045)*(.6+.6*b);alb=mix(alb,dry,max(vD,smoothstep(.80,.95,a+.25*b)*.8));coat=.35;ao*=smoothstep(-.15,1.1,length(o.xz)*1.3+.25);}
 else if(k==${k('bag')}){float w=vn3(o*vec3(23.,9.,23.))+.6*vn3(o*vec3(61.,28.,61.));n=bump(n,w,.0055*smoothstep(14.,4.,d));coat=.8;}
 else if(k==${k('fruit')}){n=bump(n,vn3(o*420.),.0007*fine);alb*=.82+.3*a;coat=.4;}
 else if(k==${k('bark')}){float y=vP.y*7.4,t=fract(y+.35*vn(vec2(atan(o.x,o.z)*3.,floor(y)))),f=vn(vec2(atan(o.x,o.z)*34.,vP.y*3.));alb*=(.42+.75*smoothstep(0.,.32,t)*smoothstep(1.05,.75,t))*(.62+.62*f);n=bump(n,smoothstep(0.,.25,t)+f*.7,.016*smoothstep(26.,6.,d));}
 // grime near the ground, and water: rain darkens what drinks it and films over what does not
 alb=mix(alb,vec3(.045,.038,.030),low*(k==${k('leaf')}?0.:.42)*(.5+.6*b));float por=(k==${k('wood')}||k==${k('cloth')}||k==${k('bark')})?1.:0.;alb*=1.-.42*por*wetK;ro=mix(ro,ro*.62,wetK*por);float up=smoothstep(.55,.95,n.y)*wetK;ro=mix(ro,.12,up*.75*(1.-por*.5));coat=max(coat,(.35+.65*up)*wetK*(1.-.75*por));
 #ifdef HQ
 if(fine>0.&&wetK>.3&&k!=${k('leaf')}&&k!=${k('bag')}&&por<.5&&uProbe<.5){vec3 q=vO*135.,m=abs(vM);vec2 u=m.y>m.x&&m.y>m.z?q.xz:m.x>m.z?q.zy:q.xy;vec2 id=floor(u),f=fract(u)-.5-(h22(id)-.5)*.5;float r=.12+.24*h21(id+9.),l=length(f);float h=sqrt(max(0.,r*r-l*l))*step(.66,h21(id))*smoothstep(.42,.18,max(fwidth(u.x),fwidth(u.y)));n=bump(n,h,.0032*fine);}
 #endif
 float nv=max(.04,dot(n,V));vec3 E=ambient(vP,n)*ao,D=carDiffuse(vP,n)*(.45+.55*ao);if(back>0.){E=(E+ambient(vP,-n)*back*ao)*.85;D+=carDiffuse(vP,-n)*back;}
 vec3 F=mix(vec3(.04),alb,mt),col=alb*(1.-mt)*(E+D)/PI+em;
 if(uProbe<.5){float oc=sat(lum(E)*1.7+.18)*(.35+.65*ao);col+=env(reflect(-V,n),ro)*dfg(F,ro,nv)*oc+(lampSpec(vP,n,V,F,ro)*.7+carSpec(vP,n,V,F,ro))*ao;if(coat>0.){float cr=.09+.20*a*(1.-up);col+=coat*(env(reflect(-V,n),cr)*dfg(vec3(.035),cr,nv)*oc+lampSpec(vP,n,V,vec3(.035),cr)*.6*ao);}
  if(rr>0.)for(int i=0;i<NB;i++){if(uHP[i].w<=0.)continue;vec3 l;float q=beam(vP,i,l);if(q<=0.)continue;float c2=sat(dot(V,-l));col+=alb*HLC*q*sat(dot(n,-l)*3.)*(.10+4.*pow(c2,90.))*.5;}}
 gl_FragColor=vec4(haze(min(col,vec3(9.)),vP),1.);
 /*END*/
}`;
export const propMats = r => { const u = { uniforms: { tPrint: { value: prints(r) } } }; return { solid: mk('furniture', VS(''), FS, u), plant: mk('weeds', VS('q.x+=q.y*q.y*.5*sin(uTime*2.3+o.x*3.+o.z);'), FS, { ...u, side: T.DoubleSide }), frond: mk('frond', VS('float ph=o.x*1.7+o.z;float bend=dot(q.xz,q.xz);q.y+=bend*(.030*sin(uTime*1.5+ph)+.018*sin(uTime*3.7+ph*2.3));q.x+=bend*.035*sin(uTime*1.1+ph*1.3+q.z*2.);'), FS, { ...u, side: T.DoubleSide }) }; };
