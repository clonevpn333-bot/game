// A painted person, standing in a room. Eight paintings, one for each side of them. Which one you see depends on where YOU are:
// two people on opposite sides of the same man see his face and the back of his head. The paint has a little depth in it, so walking past isn't a slide change.
import * as THREE from 'three';
const V3=THREE.Vector3;// each pose: how far the feet are below the hips, and where the head ended up
export const POSE=globalThis.POSES||{};export const U=.1163;const EYE=['blink1','blink2','gl','gr','gd'],MOU=['ah','oo','ee','smile1','smile2'];
const RE=[300,380,900,640],RM=[290,620,910,1040];const rect=(r,o=0)=>new THREE.Vector4((r[0]+o)/1200,1-r[3]/1200,(r[2]-r[0])/1200,(r[3]-r[1])/1200);
export class Painted{
 constructor(view,id,o={}){this.v=view;this.id=id;this.g=new THREE.Group();this.s=o.scale||.90;this.face=0;this.pos=new V3;this.side=null;this.eye='';this.mouth='';this.turn=0;this.tilt=0;this.nod=0;this.br=0;this.env=new V3(1,1,1);this.t=0;this.hold=0;this.bl=3;this.sm=0;this.look=new V3;
  this.pose='n';this.hy=0;this.B=this.sheet(18.9*1400/2048,18.9,1.8,56,82,false);this.H=this.sheet(5.3,5.3,8.36,46,46,true);this.OB=this.sheet(18.9*1400/2048,18.9,1.8,56,82,false);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.8),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){vec2 a=(v-vec2(-.19,0.))*vec2(3.2,1.9),b=(v-vec2(.19,0.))*vec2(3.2,1.9);float k=max(smoothstep(.5,.08,length(a)),smoothstep(.5,.08,length(b)));gl_FragColor=vec4(0.,0.,0.,max(k*.85,.5*smoothstep(.5,.0,length(v))));}'}));sh.rotation.x=-1.5708;sh.position.y=.014;this.sh=sh;this.g.add(sh);
  view.scene.add(this.g);for(const k of['0','45','315','90','270','135','225','180'])for(const p of['h'+k,...Object.keys(POSE).map(e=>e+k)])if(this.has(p)){this.tex(p);this.tex(p+'_z')};for(const e of[...EYE,...MOU])this.tex('0_'+e);for(const k of['45','315'])for(const e of['blink1','blink2','ah','oo','smile2'])this.tex(k+'_'+e)}
 tex(n){return this.v.load(this.id+'_'+n)}
 has(n){return!!this.v.ART[this.id+'_'+n]}
 sheet(w,h,cy,nx,ny,head){const geo=new THREE.PlaneGeometry(w*U,h*U,nx,ny);const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:null},zt:{value:null},eT:{value:null},mT:{value:null},eR:{value:rect(RE)},mR:{value:rect(RM)},eA:{value:0},mA:{value:0},env:{value:new V3(1,1,1)},key:{value:new V3},relief:{value:.8},turn:{value:new V3},br:{value:0},fade:{value:1},cy:{value:cy*U},cx:{value:0},...{fP:this.v.u.fP,fD:this.v.u.fD,fI:this.v.u.fI}},
  vertexShader:`uniform sampler2D zt;uniform float relief,br,cy,cx;uniform vec3 turn;varying vec2 vU;varying vec3 vP;varying float vY;varying vec3 vN;
  void main(){vU=uv;vec3 p=position;p.y+=cy;p.x+=cx;float z=(texture2D(zt,uv).r*12.8-6.4)*${U};p.z=z*relief;float y=p.y/${U};
   // breathing lifts the chest and the shoulders, and nothing else
   float c=smoothstep(.5,3.6,y)*(1.-smoothstep(6.4,7.3,y));p.y+=c*br*.010;p.z+=c*br*.014;p.y+=smoothstep(6.2,7.4,y)*br*.007;
   // the head turns on the neck
   float k=smoothstep(6.85,7.7,y)*smoothstep(1.9,1.3,abs(p.x-cx)/${U});vec3 o=vec3(0.,7.0*${U},.6*${U}*relief);vec3 q=p-o;float a=turn.x*k,b=turn.y*k,d=turn.z*k;q=vec3(cos(a)*q.x+sin(a)*q.z,q.y,-sin(a)*q.x+cos(a)*q.z);q=vec3(q.x,cos(b)*q.y-sin(b)*q.z,sin(b)*q.y+cos(b)*q.z);q=vec3(cos(d)*q.x-sin(d)*q.y,sin(d)*q.x+cos(d)*q.y,q.z);p=o+q;vY=y;
   ${head?'p.z+=.012;':''}vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp float;uniform sampler2D map,eT,mT;uniform vec4 eR,mR;uniform float eA,mA,fade;uniform vec3 env;uniform vec3 fP[4];uniform vec3 fD[4];uniform float fI[4];varying vec2 vU;varying vec3 vP,vN;varying float vY;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
  void main(){vec4 t=texture2D(map,vU);if(t.a<.5||h(floor(gl_FragCoord.xy))>fade)discard;vec3 c=t.rgb;
   ${head?`if(vY<6.80)discard;
   vec2 e=(vU-eR.xy)/eR.zw,m=(vU-mR.xy)/mR.zw;if(eA>.0){vec2 q=min(e,1.-e);float a=smoothstep(.0,.10,min(q.x,q.y))*eA;if(a>0.)c=mix(c,texture2D(eT,e).rgb,a);}if(mA>.0){vec2 q=min(m,1.-m);float a=smoothstep(.0,.10,min(q.x,q.y))*mA;if(a>0.)c=mix(c,texture2D(mT,m).rgb,a);}`:``}
   c*=c;float l=dot(c,vec3(.3,.59,.11));vec3 L=env;for(int i=0;i<4;i++){if(fI[i]<=0.)continue;vec3 d=vP-fP[i];float r=length(d);d/=r;float k=dot(d,fD[i]);k=smoothstep(.86,.955,k)*.8+smoothstep(.955,.985,k)*.9+smoothstep(.62,.95,k)*.10;L+=vec3(1.,.90,.70)*k*fI[i]*6./(1.+r*r*.42)*mix(.35,1.,max(0.,-dot(d,vN)));}
   gl_FragColor=vec4(c*L,.25);}`});const q=new THREE.Mesh(geo,m);q.frustumCulled=false;this.g.add(q);return q}
 fit(k){if(this.has(this.pose+k))return k;return k>180?270:90}
 be(p){if(p==this.pose)return;this.pose=p;this.side=null;this.OB.visible=false;this.sw=0}
 put(q,n){const u=q.material.uniforms;u.map.value=this.tex(n);u.zt.value=this.tex(n+'_z')}
 // face: which way he's facing in the room (radians). cam: whoever is looking.
 update(dt,cam,o={}){this.t+=dt;const c=cam.position;const a=Math.atan2(c.x-this.pos.x,c.z-this.pos.z);let rel=((a-this.face)*180/Math.PI%360+360)%360;const near=this.fit(Math.round(rel/45)%8*45);if(this.side===null)this.side=near;else{let d=Math.abs(rel-this.side);d=Math.min(d,360-d);if(d>27){this.OB.visible=true;this.was=this.side;this.put(this.OB,this.pose+this.was);this.OB.rotation.y=this.face+this.was*Math.PI/180;this.sw=.10;this.side=near}}
  const S=''+this.side;if(this.sw>0){this.sw-=dt;this.OB.material.uniforms.fade.value=Math.max(0,this.sw/.10)}else this.OB.visible=false;
  this.put(this.B,this.pose+S);{const rh=((rel-this.hy*180/Math.PI)%360+360)%360;let d=Math.abs(rh-this.hs);d=Math.min(d,360-d);if(this.hs===undefined||!(d<=27)||this.jump){this.hs=Math.round(rh/45)%8*45;this.jump=0}}const Z=''+this.hs;this.put(this.H,'h'+Z);this.g.position.copy(this.pos);const Q=POSE[this.pose];this.B.position.y=this.OB.position.y=Q.lift*U;{const[x,y,z]=Q.head,c=Math.cos(this.face),s=Math.sin(this.face),a=Q.fx||0,b=(Q.foot||0)-.75*0;this.sh.rotation.z=this.face;this.sh.position.x=(a*c+b*s)*U;this.sh.position.z=(-a*s+b*c)*U;this.H.position.set((x*c+z*s)*U,(Q.lift+y)*U,(-x*s+z*c)*U)}this.g.scale.setScalar(this.s);this.B.rotation.y=this.face+this.side*Math.PI/180;this.H.rotation.y=this.face+this.hy+this.hs*Math.PI/180;
  const u=this.H.material.uniforms;{const y={0:0,45:-.785,90:-1.571,135:-2.356,180:3.1416,225:2.356,270:1.571,315:.785}[this.hs],o=this.hs==45?-60:this.hs==315?60:0;u.cx.value=(.05*Math.cos(y)+1.5*Math.sin(y))*U;u.eR.value.copy(rect(RE,o));u.mR.value.copy(rect(RM,o))}const e=this.eye&&this.has(Z+'_'+this.eye)?this.eye:'';u.eA.value=e?1:0;if(e)u.eT.value=this.tex(Z+'_'+e);const m=this.mouth&&this.has(Z+'_'+this.mouth)?this.mouth:'';u.mA.value=m?1:0;if(m)u.mT.value=this.tex(Z+'_'+m);
  for(const q of[this.B,this.H,this.OB]){const w=q.material.uniforms;if(q==this.H)w.turn.value.set(this.turn,this.nod,this.tilt);w.br.value=this.br;w.env.value.copy(this.env)}
  return rel}
}
// How a man like this holds himself. Mostly he doesn't move. That's the point.
export class Manner{
 constructor(p){this.p=p;this.t=0;this.bl=2;this.b=0;this.gz='';this.gt=4;this.say=null;this.aim=0;this.hang=0;this.still=0;this.breath=0;this.smile=0;this.held=0;this.log=[]}
 speak(text,done){this.say={x:text.replace(/\([^)]*\)/g,'').toLowerCase(),i:0,t:0,done}}
 step(dt,o){const p=this.p;this.t+=dt;
  // breath: slow in, held, out. now and then it simply stops for a while
  if(this.still>0)this.still-=dt;else{this.breath+=dt*.23;if(o.uneasy&&Math.random()<dt*.5){this.still=4.5}}const f=this.breath%1;p.br=f<.38?Math.sin(f/.38*1.5708):f<.48?1:Math.cos((f-.48)/.52*1.5708);
  // blinking, unevenly. one in seven takes much too long
  this.bl-=dt;if(this.bl<0){if(this.b==0){this.long=Math.random()<.14||o.longblink;o.longblink=0;this.b=1;this.bl=.05}else if(this.b==1){this.b=2;this.bl=this.long?1.35:.07}else if(this.b==2){this.b=3;this.bl=this.long?.30:.06}else{this.b=0;this.bl=[1.1,2.8,3.6,5.5,9.5][Math.random()*5|0]}}
  // eyes first, head later
  this.gt-=dt;const want=o.look||0;if(this.gt<0){this.gt=o.stare?6:2.5+Math.random()*6;this.gz=o.stare?'':(Math.random()<.45?'':Math.random()<.5?'gl':Math.random()<.6?'gr':'gd')}let g=this.gz;const off=want-p.turn;if(Math.abs(off)>.16)g=off>0?'gr':'gl';this.wait=Math.abs(off)>.05?(this.wait||0)+dt:0;if(this.wait>.55||Math.abs(this.v||0)>.02){this.v=(this.v||0)+((off*7-(this.v||0)*4.6)*dt);p.turn+=this.v*dt}
  p.eye=this.b==1||this.b==3?'blink1':this.b==2?'blink2':g;p.tilt=(this.cock||0)-.02+Math.sin(this.t*.21)*.012+(o.tilt||0);p.nod=Math.sin(this.t*.33)*.008+(this.say?Math.sin(this.t*2.3)*.012:0);
  // speech is a handful of drawings, held unevenly
  const s=this.say;if(s){s.t-=dt;while(s.t<=0&&s.i<s.x.length){const c=s.x[s.i++];let m=null,d=.055;if('ao'.includes(c)){m=c=='a'?'ah':'oo';d=.13+Math.random()*.05}else if('uw'.includes(c)){m='oo';d=.12}else if('eiy'.includes(c)){m='ee';d=.11}else if('mbp'.includes(c)){m='';d=.09}else if(c==' ')d=.05;else if('.?!'.includes(c)){m='';d=.42}else if(',;'.includes(c)){m='';d=.24}else d=.035;if(m!==null)p.mouth=m;if(m)this.last=m;s.t+=d}if(s.i>=s.x.length&&s.t<=0){this.say=null;if(Math.random()<.4||o.linger){p.mouth=this.last;this.held=1.6}else p.mouth='';s.done&&s.done()}}
  else if(this.held>0){this.held-=dt;if(this.held<=0)p.mouth=''}
  else if(o.smile){this.smile+=dt;p.mouth=this.smile>1.6?'smile2':this.smile>.5?'smile1':''}else if(this.smile){this.smile=0;p.mouth=''}}
}
