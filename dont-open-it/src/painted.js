// A painted person, standing in a room. Eight paintings, one for each side of them (the superintendent has sixteen). Which one you see depends on where YOU are:
// two people on opposite sides of the same man see his face and the back of his head. The paint has a little depth in it, so walking past isn't a slide change.
import * as THREE from 'three';
const V3=THREE.Vector3;// each pose: how far the feet are below the hips, and where the head ended up
export const U=.1163;const D2=Math.PI/180;const ARC=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d)};
export class Painted{
 constructor(view,id,o={}){this.v=view;this.id=id;const M=this.M=window.META[id];this.g=new THREE.Group();this.s=(M.scale<.3?M.scale/U:M.scale)*(o.grow||1);this.face=0;this.pos=new V3;this.eye='';this.mouth='';this.turn=0;this.tilt=0;this.nod=0;this.br=0;this.hy=0;this.env=new V3(1,1,1);this.pose='n';this.lie=0;this.fade=1;this.me={};
  this.ang={};for(const k in view.ART){const m=k.match(/^(\w+?)_(h|n|sit|lean|wa|wb|wc|wd|up\d)(\d+)$/);if(m&&m[1]==id)(this.ang[m[2]]=this.ang[m[2]]||[]).push(+m[3])}
  const asp=.6837;this.B=this.sheet(M.span*asp,M.span,M.by,56,82,false);this.OB=this.sheet(M.span*asp,M.span,M.by,56,82,false);this.H=this.sheet(M.hs,M.hs,M.hc[1],46,46,true);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.8),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){vec2 a=(v-vec2(-.19,0.))*vec2(3.2,1.9),b=(v-vec2(.19,0.))*vec2(3.2,1.9);float k=max(smoothstep(.5,.08,length(a)),smoothstep(.5,.08,length(b)));gl_FragColor=vec4(0.,0.,0.,max(k*.85,.5*smoothstep(.5,.0,length(v))));}'}));sh.rotation.x=-1.5708;sh.position.y=.014;this.sh=sh;this.g.add(sh);
  (o.scene||view.scene).add(this.g);this.scene=o.scene||view.scene;for(const k of[0,45,315,90,270])this.pre('n'+k),this.pre('h'+k);for(const e of['blink','ah','oo','ee','grin'])this.tex('0_'+e)}
 pre(p){if(this.has(p)){this.tex(p);this.tex(p+'_z')}}
 tex(n){const t=this.v.load(this.id+'_'+n);t.used=this.v.clock||0;return t}
 has(n){return!!this.v.ART[this.id+'_'+n]}
 ok(p){this.pre(p);return this.tex(p).ready&&this.tex(p+'_z').ready}
 gone(){this.shut();this.scene.remove(this.g);for(const q of[this.B,this.OB,this.H,this.sh]){q.geometry.dispose();q.material.dispose()}}
 sheet(w,h,cy,nx,ny,head){const c=this.M.cut,F=x=>x.toFixed(3);const geo=new THREE.PlaneGeometry(w*U,h*U,nx,ny);const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:null},zt:{value:null},eT:{value:null},mT:{value:null},eR:{value:new THREE.Vector4},mR:{value:new THREE.Vector4},eA:{value:0},mA:{value:0},te:{value:0},pu:{value:0},eL:{value:.2},lf:{value:0},nk:{value:0},sw:{value:0},fl:{value:0},tI:{value:null},oR:{value:new THREE.Vector4},oA:{value:0},env:{value:new V3(1,1,1)},relief:{value:.34},turn:{value:new V3},br:{value:0},fade:{value:1},cy:{value:cy*U},cx:{value:0},...{fP:this.v.u.fP,fD:this.v.u.fD,fI:this.v.u.fI}},
  vertexShader:`uniform sampler2D zt;uniform float relief,br,cy,cx,lf,nk,sw;uniform vec3 turn;varying vec2 vU;varying vec3 vP;varying float vY;varying vec3 vN;
  void main(){vU=uv;vec3 p=position;p.y+=cy;p.x+=cx;float z=(texture2D(zt,uv).r*12.8-6.4)*${U};p.z=z*relief;float y=p.y/${U};
   // breathing lifts the chest and the shoulders, and nothing else
   float c=smoothstep(${F(c-6.3)},${F(c-3.2)},y)*(1.-smoothstep(${F(c-.4)},${F(c+.5)},y));p.y+=c*br*.010;p.z+=c*br*.014;p.y+=smoothstep(${F(c-.6)},${F(c+.6)},y)*br*.007;
   // the head turns on the neck
   float k=smoothstep(${F(c-.02)},${F(c+.84)},y);vec3 o=vec3(0.,${F(c+.14)}*${U},${F(this.M.hc[2]*.4)}*${U}*relief);vec3 q=p-o;float a=turn.x*k,b=turn.y*k,d=turn.z*k;q=vec3(cos(a)*q.x+sin(a)*q.z,q.y,-sin(a)*q.x+cos(a)*q.z);q=vec3(q.x,cos(b)*q.y-sin(b)*q.z,sin(b)*q.y+cos(b)*q.z);q=vec3(cos(d)*q.x-sin(d)*q.y,sin(d)*q.x+cos(d)*q.y,q.z);p=o+q;vY=y;
   ${head?`{float j=smoothstep(${F(c-.02)},${F(c+.42)},y);p.y+=nk*j;p.x+=nk*sin(j*6.283)*.07+sw*j*j;p.z+=nk*j*j*.12;}p.z+=.012+lf*(1.-smoothstep(${F(c-.1)},${F(c+.5)},y));`:''}vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp float;uniform sampler2D map,eT,mT;uniform vec4 eR,mR;uniform float eA,mA,fade,te,pu,eL,fl,oA;uniform sampler2D tI;uniform vec4 oR;uniform vec3 env;uniform vec3 fP[4];uniform vec3 fD[4];uniform float fI[4];varying vec2 vU;varying vec3 vP,vN;varying float vY;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
  void main(){vec4 t=texture2D(map,vU);if(t.a<.5||h(floor(gl_FragCoord.xy))>fade)discard;vec3 c=t.rgb;
   ${head?`
   vec2 e=(vU-eR.xy)/eR.zw,m=(vU-mR.xy)/mR.zw;if(eA>.0){vec2 q=min(e,1.-e);float a=smoothstep(.0,.10,min(q.x,q.y))*eA;if(a>0.)c=mix(c,texture2D(eT,e).rgb,a);}if(mA>.0){vec2 q=min(m,1.-m);float a=smoothstep(.0,.10,min(q.x,q.y))*mA;if(a>0.)c=mix(c,texture2D(mT,m).rgb,a);
    // what's in the mouth: 0 stained, 1 good, 2 all the same, 3 too many
    vec2 g=(m-vec2(.5,.70))/vec2(.31,.20);float lu=dot(c,vec3(.33)),sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));float w=smoothstep(1.,.8,length(g))*smoothstep(.34,.50,lu)*smoothstep(.30,.17,sa)*step(.0,te);vec3 tc=te<.5?c*vec3(.86,.74,.48):te<1.5?mix(c,vec3(.95,.94,.90)*(lu*.6+.45),.55):vec3(.97,.98,.95)*(lu*.35+.68);if(te>1.5)tc*=1.-.42*smoothstep(.80,.97,abs(sin(m.x*(te>2.5?88.:46.))));c=mix(c,tc,w);}
   // pupils that don't answer
   if(pu>.0&&eL>.0){vec2 z=vec2(min(abs(e.x-eL),abs(e.x-(1.-eL)))*eR.z,(e.y-.535)*eR.w)*${F(this.M.hs)};float k=smoothstep(.035+.062*pu,.018+.05*pu,length(z));c=mix(c,vec3(.015,.012,.02),k*.96*(1.-eA));}`:``}
   // the back of somebody who only did the front
   if(fl>.5&&!gl_FrontFacing){float n=h(floor(gl_FragCoord.xy*.5)),s=sin(vP.y*46.+h(vec2(floor(vP.y*9.),3.))*6.);c=vec3(.66,.57,.40)*(.80+.10*n+.09*s);c=mix(c,t.rgb*.5+.2,.10);}
   float un=0.;${head?`if(oA>.5){vec2 q=(vU-oR.xy)/oR.zw;float r=length(vec2(q.x-.5,max(0.,q.y-.62)*1.3));if(q.x>0.&&q.x<1.&&q.y>0.&&r<.5){vec3 V=normalize(cameraPosition-vP);float ed=min(min(q.x,1.-q.x),min(q.y*1.2,(.5-r)*1.3));vec2 k=(q-.5)*.86+.5;k-=vec2(V.x*.16,V.y*.12);c=texture2D(tI,clamp(k,.01,.99)).rgb*1.12;un=1.;if(ed<.055){c=vec3(.33,.22,.13)*(.8+.4*h(floor(vU*180.)));un=.4;}}}`:''}
   c*=c;float l=dot(c,vec3(.3,.59,.11));vec3 L=env;for(int i=0;i<4;i++){if(fI[i]<=0.)continue;vec3 d=vP-fP[i];float r=length(d);d/=r;float k=dot(d,fD[i]);k=smoothstep(.86,.955,k)*.8+smoothstep(.955,.985,k)*.9+smoothstep(.62,.95,k)*.10;L+=vec3(1.,.90,.70)*k*fI[i]*6./(1.+r*r*.42)*mix(.35,1.,abs(dot(d,vN)));}
   L=mix(L,vec3(1.25,1.12,.95),un);gl_FragColor=vec4(c*L,.25);}`});const q=new THREE.Mesh(geo,m);q.frustumCulled=false;q.visible=false;this.g.add(q);return q}
 // ---- opening. t: how far along, in seconds. everything moves in jerks, like the rest of them
 shut(){this.op=null;this.spin=0;this.H.material.uniforms.nk.value=this.H.material.uniforms.sw.value=0;this.nk=0;for(const q of[this.B,this.H,this.OB])q.material.uniforms.fl.value=0;this.H.material.uniforms.oA.value=0;if(this.leaf){this.g.remove(this.leaf);this.leaf=null}if(this.alt){const a=this.alt;this.alt=null;a.gone()}}
 open(kind,t,o={}){this.op=kind;const st=q=>Math.floor(q/.17)*.17,T=st(Math.max(0,t));const u=this.H.material.uniforms,M=this.M;
  if(kind=='neck'){const k=Math.min(1,T/2.6);this.nk=u.nk.value=(o.rise||.7)/this.s*k*k*(3-2*k);u.sw.value=T>2.6?Math.sin(st(t*1.0)*1.1)*.05:0;this.nod=.30*k}
  else if(kind=='flat'){for(const q of[this.B,this.H,this.OB])q.material.uniforms.fl.value=1;const s=[[0,0],[1.1,1.35],[1.5,1.5708],[2.6,1.5708],[3.6,3.14],[4.7,3.14],[5.7,4.7124],[6.5,4.7124],[7.4,6.2832]];let a=6.2832;for(let i=1;i<s.length;i++)if(T<s[i][0]){const[x,y]=s[i-1],[X,Y]=s[i];a=y+(Y-y)*(T-x)/(X-x);break}this.spin=a%6.2832}
  else if(kind=='you'){const k=Math.min(1,T/2.8);this.hyA=k*6.2832;if(k>.5&&!this.alt&&window.META[o.as]&&o.as!=this.id){this.alt=new Painted(this.v,o.as,{scene:this.scene});this.alt.s=this.s;this.alt.hOnly=1}}
  else if(kind=='door'){const E=M.eye[0],X=M.mou[0],F=this.F=[E[0]+.022,E[1]-.055,E[2]-.022,X[3]-.012];const f=Math.max(0,T-.3);u.tI.value=this.v.load('t_in'+Math.min(2,Math.floor(Math.max(0,T-2.2)/1.9)));
   if(!this.leaf){const w=(F[2]-F[0])*M.hs*U,h=(F[3]-F[1])*M.hs*U;const ge=new THREE.PlaneGeometry(w,h,1,1);ge.translate(w/2,0,0);const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:null},env:{value:this.env},r:{value:new THREE.Vector4(F[0],1-F[3],F[2]-F[0],F[3]-F[1])}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;uniform vec3 env;uniform vec4 r;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){if(length(vec2(v.x-.5,max(0.,v.y-.62)*1.3))>.5)discard;vec4 T=texture2D(map,r.xy+v*r.zw);if(T.a<.5)discard;vec3 c=T.rgb;float k=1.;if(!gl_FrontFacing){c=vec3(.42,.28,.16)*(.75+.35*h(vec2(floor(v.x*26.),floor(v.y*5.))));if(length((v-vec2(.86,.45))*vec2(1.,1.4))<.05)c=vec3(.85,.68,.30);k=1.25;}c*=c;gl_FragColor=vec4(c*env*k,.25);}'});this.leaf=new THREE.Group;const q=new THREE.Mesh(ge,m);q.frustumCulled=false;this.leaf.add(q);this.leaf.q=q;this.g.add(this.leaf)}
   this.leaf.q.rotation.y=-Math.min(2.05,f<.5?f*.5:.25+(f-.5)*1.5);u.oA.value=f>0?1:0}
 }
 be(p){if(p==this.pose)return;this.pose=p;this.poseN=(this.poseN||0)+1}
 near(k,rel,was){const A=this.ang[k]||this.ang.n;let b=A[0];for(const a of A)if(ARC(a,rel)<ARC(b,rel))b=a;if(was!==undefined&&A.includes(was)&&ARC(was,rel)<(A.length>8?14:27))return was;return b}
 put(q,n){const u=q.material.uniforms;u.map.value=this.tex(n);u.zt.value=this.tex(n+'_z')}
 // face: which way they're facing in the room (radians). cam: whoever is looking. S: what that one person saw last. Nobody shares it.
 update(dt,cam,S=this.me){const c=cam.position,M=this.M,a=Math.atan2(c.x-this.pos.x,c.z-this.pos.z);let rel=((a-this.face)/D2%360+360)%360;if(this.lie||this.op=='flat')rel=0;const P=this.ang[this.pose]?this.pose:'n';
  let n=this.near(P,rel,S.p==P?S.side:undefined);if(S.b===undefined||P+n!=S.b){if(this.ok(P+n)){if(S.b&&S.p==P&&dt){S.ob=S.b;S.os=S.side;S.sw=.10}else S.sw=0;S.b=P+n;S.side=n;S.p=P}}
  const hy=this.op=='you'?this.hyA||0:this.op=='flat'?0:M.long?0:this.hy,rh=((rel-hy/D2)%360+360)%360;let m=this.near('h',rh,this.jump?undefined:S.hs);if(S.hs===undefined||m!=S.hs){if(this.ok('h'+m)){S.hs=m;this.jump=0}}
  const vis=S.b!==undefined&&S.hs!==undefined;this.B.visible=this.H.visible=vis;this.sh.visible=vis&&!this.lie;this.OB.visible=false;if(!vis)return rel;
  if(S.sw>0){S.sw-=dt;this.OB.visible=true;this.put(this.OB,S.ob);this.OB.rotation.y=this.face+S.os*D2;this.OB.material.uniforms.fade.value=Math.max(0,S.sw/.10)*this.fade}
  this.put(this.B,S.b);this.put(this.H,'h'+S.hs);const Q=M.poses[S.p]||M.poses.n,co=Math.cos(this.face),si=Math.sin(this.face);this.g.position.copy(this.pos);this.B.position.y=this.OB.position.y=Q.lift*U;
  {const[x,y,z]=Q.head,a=Q.fx||0,b=Q.foot||0;this.sh.rotation.z=this.face;this.sh.position.x=(a*co+b*si)*U;this.sh.position.z=(-a*si+b*co)*U;this.H.position.set((x*co+z*si)*U,(Q.lift+y)*U,(-x*si+z*co)*U)}
  const sp=this.spin||0;this.B.rotation.y=this.face+S.side*D2+sp;this.H.rotation.y=this.face+hy+S.hs*D2+sp;
  if(hy&&!this.lie){const pz=M.hc[2]*.8,dx=-Math.sin(hy)*pz,dz=pz-Math.cos(hy)*pz;this.H.position.x+=(dx*co+dz*si)*U;this.H.position.z+=(-dx*si+dz*co)*U}
  if(this.lie){this.g.rotation.set(-1.5708,0,this.lieRot||0);this.B.rotation.y=this.H.rotation.y=0;this.H.position.set(Q.head[0]*U,(Q.lift+Q.head[1])*U,Q.head[2]*U)}else this.g.rotation.set(0,0,0);
  this.g.scale.setScalar(this.s);const u=this.H.material.uniforms,y=-S.hs*D2;u.lf.value=this.lie?.03:ARC(S.hs,S.side)>20?.12:.02;u.cx.value=(M.hc[0]*Math.cos(y)+M.hc[2]*Math.sin(y))*U;const R=(q,r)=>q.set(r[0],1-r[3],r[2]-r[0],r[3]-r[1]);
  const E=M.eye[S.hs],X=M.mou[S.hs];const e=E&&this.eye&&this.has(S.hs+'_'+this.eye)&&this.tex(S.hs+'_'+this.eye).ready?this.eye:'';u.eA.value=e?1:0;if(e){u.eT.value=this.tex(S.hs+'_'+e);R(u.eR.value,E)}const o=X&&this.mouth&&this.has(S.hs+'_'+this.mouth)&&this.tex(S.hs+'_'+this.mouth).ready?this.mouth:'';u.mA.value=o?1:0;if(o){u.mT.value=this.tex(S.hs+'_'+o);R(u.mR.value,X)}u.te.value=this.teeth??1;u.pu.value=S.hs==0&&E?(this.pupil||0):0;if(E){R(u.eR.value,E);u.eL.value=.69/((E[2]-E[0])*M.hs)}
  for(const q of[this.B,this.H,this.OB]){const w=q.material.uniforms;if(q==this.H)w.turn.value.set(this.turn,this.nod,this.tilt);w.br.value=this.br;w.env.value.copy(this.env);w.relief.value=this.lie?.62:.34;if(q!=this.OB)w.fade.value=this.fade}
  if(this.op=='flat'){this.B.material.uniforms.relief.value=this.H.material.uniforms.relief.value=.012}
  if(this.leaf){const F=this.F;u.oA.value=u.oA.value&&E?1:0;if(E&&X)u.oR.value.set(E[0]+.022*(S.hs?0:1),1-(X[3]-.012),E[2]-E[0]-.044*(S.hs?0:1),X[3]-.012-E[1]+.055);const k=this.leaf;k.position.copy(this.H.position);k.rotation.y=this.face+hy;const q=k.q;q.position.set((M.hc[0]+(F[0]-.5)*M.hs)*U,(M.hc[1]+(.5-(F[1]+F[3])/2)*M.hs)*U,(M.hc[2]+1.02)*U*.34+.03);const T=this.v.load(this.id+'_h0');T.used=this.v.clock||0;q.material.uniforms.map.value=T;q.visible=T.ready&&u.oA.value>0}
  if(this.alt){const a=this.alt,N=a.M,Q2=M.poses[S.p]||M.poses.n;a.face=this.face;a.pos.copy(this.pos);a.pos.y+=((M.cut-N.cut)+(Q2.lift-N.poses.n.lift)+Q2.head[1])*U*this.s;a.pos.x+=Q2.head[2]*U*Math.sin(this.face)*this.s;a.pos.z+=Q2.head[2]*U*Math.cos(this.face)*this.s;a.hy=hy;a.eye=this.eye;a.mouth=this.mouth;a.turn=this.turn;a.nod=this.nod;a.tilt=this.tilt;a.env.copy(this.env);S.al=S.al||{};a.update(dt,cam,S.al);a.B.visible=a.OB.visible=a.sh.visible=false;this.H.visible=!a.H.visible}
  return rel}
}
// How a man like this holds himself. Mostly he doesn't move. That's the point.
export class Manner{
 constructor(p){this.p=p;this.t=0;this.bl=2;this.b=0;this.gz='';this.gt=4;this.say=null;this.aim=0;this.hang=0;this.still=0;this.breath=0;this.smile=0;this.held=0;this.log=[]}
 speak(text,done){if(!/[a-z]/i.test(text.replace(/\([^)]*\)/g,''))){done&&done();return}this.say={x:text.replace(/\([^)]*\)/g,'').toLowerCase(),i:0,t:0,done}}
 step(dt,o){const p=this.p;this.t+=dt;
  // breath: slow in, held, out. now and then it simply stops for a while
  if(this.still>0)this.still-=dt;else{this.breath+=dt*.23;if(o.uneasy&&Math.random()<dt*.5){this.still=4.5}}const f=this.breath%1;p.br=f<.38?Math.sin(f/.38*1.5708):f<.48?1:Math.cos((f-.48)/.52*1.5708);
  // blinking, unevenly. one in seven takes much too long
  this.bl-=dt;if(this.bl<0){if(this.b==0){this.long=Math.random()<.14||o.longblink;o.longblink=0;this.b=1;this.bl=this.long?1.6:.11}else{this.b=0;this.bl=o.noblink?9:[1.1,2.8,3.6,5.5,9.5][Math.random()*5|0]}}
  // eyes first, head later
  this.gt-=dt;const want=o.look||0;if(this.gt<0){this.gt=o.stare?6:2.5+Math.random()*6;this.gz=o.stare?'':(Math.random()<.45?'':Math.random()<.5?'gl':Math.random()<.6?'gr':'gd')}let g=this.gz;const off=want-p.turn;if(Math.abs(off)>.16)g=off>0?'gr':'gl';this.wait=Math.abs(off)>.05?(this.wait||0)+dt:0;if(this.wait>.55||Math.abs(this.v||0)>.02){this.v=(this.v||0)+((off*7-(this.v||0)*4.6)*dt);p.turn+=this.v*dt}
  p.eye=this.b?'blink':'';p.tilt=(this.cock||0)-.02+Math.sin(this.t*.21)*.012+(o.tilt||0);p.nod=Math.sin(this.t*.33)*.008+(this.say?Math.sin(this.t*2.3)*.012:0);
  // speech is a handful of drawings, held unevenly
  const s=this.say;if(s){s.t-=dt;while(s.t<=0&&s.i<s.x.length){const c=s.x[s.i++];let m=null,d=.055;if('ao'.includes(c)){m=c=='a'?'ah':'oo';d=.13+Math.random()*.05}else if('uw'.includes(c)){m='oo';d=.12}else if('eiy'.includes(c)){m='ee';d=.11}else if('mbp'.includes(c)){m='';d=.09}else if(c==' ')d=.05;else if('.?!'.includes(c)){m='';d=.42}else if(',;'.includes(c)){m='';d=.24}else d=.035;if(m!==null)p.mouth=m;if(m)this.last=m;s.t+=d}if(s.i>=s.x.length&&s.t<=0){this.say=null;if(Math.random()<.4||o.linger){p.mouth=this.last;this.held=1.6}else p.mouth='';s.done&&s.done()}}
  else if(this.held>0){this.held-=dt;if(this.held<=0)p.mouth=''}
  else if(o.smile){this.smile+=dt;p.mouth=this.smile>.9?'grin':''}else if(this.smile){this.smile=0;p.mouth=''}}
}
