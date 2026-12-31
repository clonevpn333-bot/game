// A painted person, standing in a room. Eight paintings, one for each side of them (the superintendent has sixteen). Which one you see depends on where YOU are:
// their paintings all stick out of the page by as much as the person really did, and the ones next to it fill in whatever this one couldn't see.
// two people on opposite sides of the same man see his face and the back of his head. The paint has a little depth in it, so walking past isn't a slide change.
import * as THREE from 'three';
const V3=THREE.Vector3;// each pose: how far the feet are below the hips, and where the head ended up
export const U=.1163;const D2=Math.PI/180;const ARC=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d)};
const A_=new V3,B_=new V3,UP_=new V3(0,1,0),E_=new THREE.Euler,Q0=new THREE.Quaternion,Q1=new THREE.Quaternion,Q2=new THREE.Quaternion,Q3=new THREE.Quaternion().setFromAxisAngle(new V3(1,0,0),-Math.PI/2);
export class Painted{
 constructor(view,id,o={}){this.v=view;this.id=id;const M=this.M=window.META[id];this.g=new THREE.Group();this.s=(M.scale<.3?M.scale/U:M.scale)*(o.grow||1);this.face=0;this.pos=new V3;this.eye='';this.mouth='';this.turn=0;this.tilt=0;this.nod=0;this.br=0;this.hy=0;this.env=new V3(1,1,1);this.pose='n';this.lie=0;this.fade=1;this.me={};
  this.ang={};for(const k in view.ART){const m=k.match(/^(\w+?)_(h|n|sit|lean|wa|wb|wc|wd|up\d)(\d+)$/);if(m&&m[1]==id)(this.ang[m[2]]=this.ang[m[2]]||[]).push(+m[3])}
  const asp=.6837;this.B=this.sheet(M.span*asp,M.span,M.by,100,146,false);this.OB=this.sheet(M.span*asp,M.span,M.by,56,82,false);this.F=[0,1,2].map(()=>this.sheet(M.span*asp,M.span,M.by,56,82,false));this.H=this.sheet(M.hs,M.hs,M.hc[1],84,84,true);this.T=this.has('tsit0')?this.sheet(M.span*asp,M.span,0,56,82,false):null;if(this.T)this.T.rotation.order='YXZ';this.TH=this.has('th0')?this.sheet(M.hs,M.hs,0,60,60,false):null;this.K=[0,1,2].map(()=>this.sheet(M.hs,M.hs,M.hc[1],46,46,true));
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.8),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float fade;varying vec2 v;void main(){vec2 a=(v-vec2(-.19,0.))*vec2(3.2,1.9),b=(v-vec2(.19,0.))*vec2(3.2,1.9);float k=max(smoothstep(.5,.08,length(a)),smoothstep(.5,.08,length(b)));gl_FragColor=vec4(0.,0.,0.,fade*max(k*.85,.5*smoothstep(.5,.0,length(v))));}'}));sh.material.uniforms={fade:{value:1}};sh.rotation.x=-1.5708;sh.position.y=.014;this.sh=sh;this.g.add(sh);
  (o.scene||view.scene).add(this.g);this.scene=o.scene||view.scene;for(const k of[0,45,315,90,270])this.pre('n'+k),this.pre('h'+k);for(const e of['blink','ah','oo','ee','grin'])this.tex('0_'+e)}
 pre(p){if(this.has(p)){this.tex(p);this.tex(p+'_z')}}
 tex(n){const t=this.v.load(this.id+'_'+n);t.used=this.v.clock||0;return t}
 has(n){return this.id+'_'+n in this.v.ART}
 ok(p){this.pre(p);return this.tex(p).ready&&this.tex(p+'_z').ready}
 gone(){this.shut();this.scene.remove(this.g);for(const q of[this.B,this.OB,this.H,this.sh,...this.F,...this.K,...(this.T?[this.T]:[]),...(this.TH?[this.TH]:[])]){q.geometry.dispose();q.material.dispose()}}
 sheet(w,h,cy,nx,ny,head){const c=this.M.cut,F=x=>x.toFixed(3);const geo=new THREE.PlaneGeometry(w*U,h*U,nx,ny);const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:null},zt:{value:null},eT:{value:null},mT:{value:null},eR:{value:new THREE.Vector4},mR:{value:new THREE.Vector4},tb:{value:new THREE.Vector4},eA:{value:0},mA:{value:0},te:{value:0},pu:{value:0},eL:{value:.2},lf:{value:0},env:{value:new V3(1,1,1)},relief:{value:1},cl:{value:0},bk:{value:0},dk:{value:1},turn:{value:new V3},br:{value:0},fade:{value:1},cy:{value:cy*U},cx:{value:0},...{fP:this.v.u.fP,fD:this.v.u.fD,fI:this.v.u.fI}},
  vertexShader:`uniform sampler2D zt;uniform float relief,br,cy,cx,lf,bk;varying float vS;uniform vec3 turn;varying vec2 vU;varying vec3 vP;varying float vY;varying vec3 vN;
  void main(){vU=uv;vec3 p=position;p.y+=cy;p.x+=cx;float z=(texture2D(zt,uv).r*12.8-6.4)*${U};p.z=z*relief;{vec2 e=vec2(${head?'1./94.,1./94.':'1./114.,1./166.'});vS=length(vec2(texture2D(zt,uv+vec2(e.x,0.)).r-texture2D(zt,uv-vec2(e.x,0.)).r,texture2D(zt,uv+vec2(0.,e.y)).r-texture2D(zt,uv-vec2(0.,e.y)).r))*${(12.8*(head?94:114)/2/w).toFixed(2)};}float y=p.y/${U};
   // breathing lifts the chest and the shoulders, and nothing else
   float c=smoothstep(${F(c-6.3)},${F(c-3.2)},y)*(1.-smoothstep(${F(c-.4)},${F(c+.5)},y));p.y+=c*br*.010;p.z+=c*br*.014;p.y+=smoothstep(${F(c-.6)},${F(c+.6)},y)*br*.007;
   // the head turns on the neck
   float k=smoothstep(${F(c-.02)},${F(c+.84)},y);vec3 o=vec3(0.,${F(c+.14)}*${U},${F(this.M.hc[2]*.4)}*${U}*relief);vec3 q=p-o;float a=turn.x*k,b=turn.y*k,d=turn.z*k;q=vec3(cos(a)*q.x+sin(a)*q.z,q.y,-sin(a)*q.x+cos(a)*q.z);q=vec3(q.x,cos(b)*q.y-sin(b)*q.z,sin(b)*q.y+cos(b)*q.z);q=vec3(cos(d)*q.x-sin(d)*q.y,sin(d)*q.x+cos(d)*q.y,q.z);p=o+q;vY=y;
   ${head?`p.z+=.012+lf*(1.-smoothstep(${F(c-.1)},${F(c+.5)},y));`:''}vec4 w=modelMatrix*vec4(p,1.);w.xyz+=normalize(w.xyz-cameraPosition)*bk;vP=w.xyz;vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp float;uniform sampler2D map,eT,mT;uniform vec4 eR,mR,tb;uniform float eA,mA,fade,te,pu,eL,cl,dk;varying float vS;uniform vec3 env;uniform vec3 fP[4];uniform vec3 fD[4];uniform float fI[4];varying vec2 vU;varying vec3 vP,vN;varying float vY;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
  void main(){vec4 t=texture2D(map,vU);if(t.a<.5||h(floor(gl_FragCoord.xy))>fade||(cl>0.&&vS>cl))discard;vec3 c=t.rgb*dk;
   ${head?`
   vec2 e=(vU-eR.xy)/eR.zw,m=(vU-mR.xy)/mR.zw;if(eA>.0){vec2 q=min(e,1.-e);float a=smoothstep(.0,.10,min(q.x,q.y))*eA;if(a>0.)c=mix(c,texture2D(eT,e).rgb,a);}if(mA>.0){vec2 q=min(m,1.-m);float a=smoothstep(.0,.10,min(q.x,q.y))*mA;if(a>0.)c=mix(c,texture2D(mT,m).rgb,a);
    // what's in the mouth: 0 stained, 1 good, 2 all the same, 3 too many
    vec2 g=(m-tb.xy)/max(tb.zw,vec2(.001));float lu=dot(c,vec3(.33)),sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));float w=smoothstep(1.12,.96,length(g))*step(.01,tb.z)*smoothstep(.34,.50,lu)*smoothstep(.30,.17,sa)*step(.0,te);if(w>.0){float up=0.,dn=0.;for(int i=1;i<6;i++){float o=float(i)*.032;vec3 A=texture2D(mT,m-vec2(0.,o)).rgb,B=texture2D(mT,m+vec2(0.,o)).rgb;up=max(up,max(lu-dot(A,vec3(.33))-.10,max(A.r,max(A.g,A.b))-min(A.r,min(A.g,A.b))-sa-.07));dn=max(dn,max(lu-dot(B,vec3(.33))-.10,max(B.r,max(B.g,B.b))-min(B.r,min(B.g,B.b))-sa-.07));}w*=smoothstep(.0,.05,min(up,dn));}vec3 tc=te<.5?c*vec3(.86,.74,.48):te<1.5?mix(c,vec3(.95,.94,.90)*(lu*.6+.45),.55):vec3(.97,.98,.95)*(lu*.35+.68);if(te>1.5)tc*=1.-.42*smoothstep(.80,.97,abs(sin(m.x*(te>2.5?88.:46.))));c=mix(c,tc,w);}
   // pupils that don't answer
   if(pu>.0&&eL>.0){vec2 z=vec2(min(abs(e.x-eL),abs(e.x-(1.-eL)))*eR.z,(e.y-.535)*eR.w)*${F(this.M.hs)};float k=smoothstep(.035+.062*pu,.018+.05*pu,length(z));c=mix(c,vec3(.015,.012,.02),k*.96*(1.-eA));}`:``}
   c*=c;float l=dot(c,vec3(.3,.59,.11));vec3 L=env;for(int i=0;i<4;i++){if(fI[i]<=0.)continue;vec3 d=vP-fP[i];float r=length(d);d/=r;float k=dot(d,fD[i]);k=smoothstep(.86,.955,k)*.8+smoothstep(.955,.985,k)*.9+smoothstep(.62,.95,k)*.10;L+=vec3(1.,.90,.70)*k*fI[i]*6./(1.+r*r*.42)*mix(.35,1.,abs(dot(d,vN)));}
   gl_FragColor=vec4(c*L,.25);}`});const q=new THREE.Mesh(geo,m);q.frustumCulled=false;q.visible=false;this.g.add(q);return q}
 // ---- it stops pretending: four paintings, thrown on one after the other. t: seconds in. returns the painting it's on, so somebody can make the noise
 shut(){this.op=null;this.st=0;if(this.R){this.g.remove(this.R);this.R.geometry.dispose();this.R.material.dispose();this.R=null}}
 open(t){const V=this.M.rev;this.op='o';if(!V)return 0;for(let i=1;i<5;i++)this.tex('r'+i);if(!this.R){this.R=this.sheet(V.f[0][0]*V.asp,V.f[0][0],V.f[0][1],2,2,false)}
  const at=[0,1.5,2.8,3.9];let k=0;for(let i=0;i<4;i++)if(t>at[i])k=i+1;this.st=k;let f=k;if(k>1&&t-at[k-1]<.34&&Math.floor(t*14)%2)f=k-1;if(k==4&&t>5.5){const w=(t*.61+Math.sin(t*.37))%1;if(w<.07)f=3}this.fr=f&&this.tex('r'+f).ready?f:0;const j=k&&(t-at[k-1]<.5||k<4)?1:.25,q=Math.floor(t*12);this.jx=(Math.sin(q*12.9)*.012)*j;this.jr=(Math.sin(q*7.7)*.014)*j;return k}
 // nobody is just suddenly there. d: seconds passed, the other way for going. true once there's nobody left to see
 seen(d){if(d<0||this.me.b!==undefined)this.fade=Math.max(0,Math.min(1,this.fade+d/.8));return this.fade<=0}
 be(p){if(p==this.pose)return;this.pose=p;this.poseN=(this.poseN||0)+1}
 near(k,rel,was){const A=this.ang[k]||this.ang.n;let b=A[0];for(const a of A)if(ARC(a,rel)<ARC(b,rel))b=a;if(was!==undefined&&A.includes(was)&&ARC(was,rel)<(A.length>8?14:27))return was;return b}
 put(q,n){const u=q.material.uniforms;u.map.value=this.tex(n);u.zt.value=this.tex(n+'_z')}
 // face: which way they're facing in the room (radians). cam: whoever is looking. S: what that one person saw last. Nobody shares it.
 update(dt,cam,S=this.me){const c=cam.position,M=this.M,a=Math.atan2(c.x-this.pos.x,c.z-this.pos.z);let rel=((a-this.face)/D2%360+360)%360;if(this.lie)rel=0;const P=this.ang[this.pose]?this.pose:'n';
  let n=this.near(P,rel,S.p==P?S.side:undefined);if(S.b===undefined||P+n!=S.b){if(this.ok(P+n)){if(S.b&&S.p==P&&dt){S.ob=S.b;S.os=S.side;S.sw=.10}else S.sw=0;S.b=P+n;S.side=n;S.p=P}}
  const hy=M.long?0:this.hy,rh=((rel-hy/D2)%360+360)%360;let m=this.near('h',rh,this.jump?undefined:S.hs);if(S.hs===undefined||m!=S.hs){if(this.ok('h'+m)){S.hs=m;this.jump=0}}
  const vis=S.b!==undefined&&S.hs!==undefined;this.B.visible=this.H.visible=vis;this.sh.visible=vis&&!this.lie;this.sh.material.uniforms.fade.value=this.fade;this.OB.visible=false;if(!vis){for(const f of[...this.F,...this.K])f.visible=false;if(this.T)this.T.visible=false;if(this.TH)this.TH.visible=false;return rel}
  if(S.sw>0){S.sw-=dt;this.OB.visible=true;this.put(this.OB,S.ob);this.OB.rotation.y=this.face+S.os*D2;this.OB.material.uniforms.fade.value=Math.max(0,S.sw/.10)*this.fade}
  this.put(this.B,S.b);this.put(this.H,'h'+S.hs);const Q=M.poses[S.p]||M.poses.n,co=Math.cos(this.face),si=Math.sin(this.face);this.g.position.copy(this.pos);this.B.position.y=this.OB.position.y=Q.lift*U;
  {const[x,y,z]=Q.head,a=Q.fx||0,b=Q.foot||0;this.sh.rotation.z=this.face;this.sh.position.y=.014-(this.up||0)/this.s;this.sh.position.x=(a*co+b*si)*U;this.sh.position.z=(-a*si+b*co)*U;this.H.position.set((x*co+z*si)*U,(Q.lift+y)*U,(-x*si+z*co)*U)}
  this.B.rotation.y=this.face+S.side*D2;this.H.rotation.y=this.face+hy+S.hs*D2;
  if(hy&&!this.lie){const pz=M.hc[2]*.8,dx=-Math.sin(hy)*pz,dz=pz-Math.cos(hy)*pz;this.H.position.x+=(dx*co+dz*si)*U;this.H.position.z+=(-dx*si+dz*co)*U}
  if(this.lie){this.g.rotation.set(-1.5708,0,this.lieRot||0);this.B.rotation.y=this.H.rotation.y=0;this.H.position.set(Q.head[0]*U,(Q.lift+Q.head[1])*U,Q.head[2]*U)}else this.g.rotation.set(0,0,0);
  this.g.scale.setScalar(this.s);const u=this.H.material.uniforms,y=-S.hs*D2;u.lf.value=this.lie?.03:ARC(S.hs,S.side)>20?.03:.02;u.cx.value=(M.hc[0]*Math.cos(y)+M.hc[2]*Math.sin(y))*U;const R=(q,r)=>q.set(r[0],1-r[3],r[2]-r[0],r[3]-r[1]);
  const E=M.eye[S.hs],X=M.mou[S.hs];const e=E&&this.eye&&this.has(S.hs+'_'+this.eye)&&this.tex(S.hs+'_'+this.eye).ready?this.eye:'';u.eA.value=e?1:0;if(e){u.eT.value=this.tex(S.hs+'_'+e);R(u.eR.value,E)}const o=X&&this.mouth&&this.has(S.hs+'_'+this.mouth)&&this.tex(S.hs+'_'+this.mouth).ready?this.mouth:'';u.mA.value=o?1:0;if(o){u.mT.value=this.tex(S.hs+'_'+o);R(u.mR.value,X);const tb=M.tb&&M.tb[S.hs+'_'+o];tb?u.tb.value.set(...tb):u.tb.value.set(0,0,0,0)}u.te.value=M.own?-1:this.teeth??1;u.pu.value=S.hs==0&&E&&!M.own?(this.pupil||0):0;if(!E||S.hs)u.eL.value=0;else{R(u.eR.value,E);u.eL.value=.69/((E[2]-E[0])*M.hs)}
  // nobody needs the back of a man who's behind them, or a long way off
  const dx_=c.x-this.pos.x,dz_=c.z-this.pos.z,dd=Math.hypot(dx_,dz_),e_=cam.matrixWorld.elements,full=dd<6.5&&(dd<1.6||(e_[8]*dx_+e_[10]*dz_)/dd>.1);
  {const A=this.ang[S.p]||this.ang.n,nb=[[45,90],[-45,-90]];for(let i=0;i<3;i++){const f=this.F[i],w=f.material.uniforms;let a=S.side,on=full&&!this.lie&&!this.flat;a=i<2?nb[i].map(d=>(S.side+d+360)%360).find(x=>A.includes(x)):A.includes((S.side+180)%360)?(S.side+180)%360:undefined;on=on&&a!==undefined&&this.ok(S.p+a);f.visible=on;if(!on)continue;this.put(f,S.p+a);f.position.y=this.B.position.y;f.rotation.y=this.face+a*D2;w.cl.value=S.p=='sit'||S.p=='lean'?5:2.2;w.bk.value=i<2?.022:.03;w.dk.value=1;w.br.value=this.br;w.env.value.copy(this.env);w.fade.value=this.fade}this.B.material.uniforms.cl.value=this.F[0].visible?3:0}
  if(this.T){const f=this.T,n='t'+S.p+'0',w=f.material.uniforms,on=full&&!this.lie&&!this.flat&&this.has(n)&&this.ok(n);f.visible=on;if(on){this.put(f,n);f.position.y=(Q.lift+M.by)*U;f.rotation.set(-Math.PI/2,this.face,0);w.cl.value=6;w.bk.value=.02;w.br.value=0;w.env.value.copy(this.env);w.fade.value=this.fade}}
  if(this.TH){const f=this.TH,w=f.material.uniforms,on=full&&!this.lie&&!this.flat&&c.y>this.pos.y+(M.hc[1]+Q.lift)*U*this.s-.1&&this.ok('th0');f.visible=on;if(on){this.put(f,'th0');const h=M.hc,o=A_.set(0,(M.cut+.14)*U,h[2]*.4*U),p=B_.set(h[0]*U,h[1]*U,h[2]*U);
   Q0.setFromEuler(E_.set(this.nod,this.turn,this.tilt,'ZXY'));Q1.setFromAxisAngle(UP_,-S.hs*D2);Q2.setFromAxisAngle(UP_,this.H.rotation.y);p.applyQuaternion(Q1).sub(o).applyQuaternion(Q0).add(o).applyQuaternion(Q2);f.position.copy(this.H.position).add(p);f.quaternion.copy(Q2).multiply(Q0).multiply(Q1).multiply(Q3);w.cl.value=1.5;w.bk.value=-.014;w.br.value=0;w.env.value.copy(this.env);w.fade.value=this.fade}}
  // the rest of the skull
  {const A=this.ang.h,H=this.H.material.uniforms;for(let i=0;i<3;i++){const f=this.K[i],w=f.material.uniforms,a=[90,270,180].map(d=>(S.hs+d)%360)[i],on=full&&!this.lie&&!this.flat&&A.includes(a)&&this.ok('h'+a);f.visible=on;if(!on)continue;this.put(f,'h'+a);f.position.copy(this.H.position);f.rotation.y=this.H.rotation.y+(a-S.hs)*D2;const y=-a*D2;w.cx.value=(M.hc[0]*Math.cos(y)+M.hc[2]*Math.sin(y))*U;w.lf.value=0;w.cl.value=2.;w.bk.value=.11;w.br.value=this.br;const e=(a-S.hs)*D2;w.turn.value.set(this.turn,this.nod*Math.cos(e)-this.tilt*Math.sin(e),this.tilt*Math.cos(e)+this.nod*Math.sin(e));w.env.value.copy(this.env);w.fade.value=this.fade;w.te.value=-1;w.pu.value=0}}
  for(const q of[this.B,this.H,this.OB]){const w=q.material.uniforms;if(q==this.H)w.turn.value.set(this.turn,this.nod,this.tilt);w.br.value=this.br;w.env.value.copy(this.env);w.relief.value=this.lie?.62:1;if(q!=this.OB)w.fade.value=this.fade}
  if(this.R){const r=this.R,on=this.fr>0;r.visible=on;if(on){this.B.visible=this.H.visible=this.OB.visible=this.sh.visible=false;for(const f of[...this.F,...this.K])f.visible=false;if(this.T)this.T.visible=false;if(this.TH)this.TH.visible=false;const w=r.material.uniforms;w.map.value=this.tex('r'+this.fr);w.relief.value=0;w.br.value=0;w.fade.value=1;w.env.value.copy(this.env);r.position.set(this.jx,-(M.rev.f[this.fr-1][2]||0)*U,.02);r.rotation.set(0,a,this.jr)}}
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
