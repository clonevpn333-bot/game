// One man in one room. For deciding whether the paint is right before anybody else gets painted.
import * as THREE from 'three';
import {View} from './render.js';import {Painted,Manner,POSE,U} from './painted.js';import {Audio} from './audio.js';
import {UP,ROOMS} from './house.js';import {roomOf} from './sim.js';
const $=q=>document.querySelector(q);const ART=window.ART,q=new URLSearchParams(location.search);
const L=Uint8Array.from(atob(window.LIGHT),c=>c.charCodeAt(0));
const gun=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const NODES={
 a:{t:["I went up to number nine tonight, about the water. I knocked, and I said, 'It's only me.'","...","It's only me."],o:[['Why is that funny?','b'],['What did they say?','c'],['Can you smile for me?','s'],['GETUP','up']]},
 b:{t:["You'll get there.","Take your time. I've got all night."],o:[['What did they say?','c'],['Are you a person?','d'],['(Say nothing.)','n']]},
 c:{t:["They said, 'He's already in here.'","...","That's what they said to me. Through the door."],o:[['Who was already in there?','e'],['Are you a person?','d'],['Can you smile for me?','s']]},
 d:{t:["I was this morning.","Ask me something only I'd know. Go on. Then you tell me how you'd know if I'd got it right."],o:[['Who was in number nine?','e'],['Can you smile for me?','s'],['(Say nothing.)','n']]},
 e:{t:["Well, I didn't go in and look.","I've got forty flats. I know when a door doesn't want opening. Do you?"],o:[['Can you smile for me?','s'],['Tell me the joke again.','a'],['(Step back.)','x']]},
 s:{smile:1,t:["(He does it slowly. The bottom of his face does it. The top is still waiting.)"],o:[['Stop.','b'],['(Keep looking.)','n2'],['(Step back.)','x']]},
 n:{t:["(He doesn't mind. He's got nowhere to be.)"],stare:1,o:[['Why is it funny?','b'],['Can you smile for me?','s'],['(Step back.)','x']]},
 n2:{smile:1,stare:1,long:1,t:["(He's stopped breathing. You're not sure when.)"],o:[['Stop.','b'],['(Step back.)','x']]}};
export async function start(){
 const lt=await gun(L);const V=new View($('#c'),ART,lt);window.V=V;let ql=+(q.get('q')??2),slow=0,cnt=0;V.quality(ql);const au=new Audio;const P=new Painted(V,'super'),M=new Manner(P);window.P=P;window.M=M;// where he is. he has never once been seen going from one to the other
 const SPOT={sit:{p:[-.18,4.42],f:1.5708},lean:{p:[2.42,2.62],f:.10},n:{p:[2.15,6.35],f:-2.72}};const be=k=>{P.be(k);P.pos.set(SPOT[k].p[0],0,SPOT[k].p[1]);P.face=SPOT[k].f};window.be=be;// in front of you he moves in held drawings, four to an action
 const UP=['up1','up2','up3','n'],WK=['wa','wb','wc','wd'],HOLD=[.42,.30,.26,.5];let act=null;const has=k=>POSE[k];
 const still=k=>{const f=P.face,d=((POSE[P.pose]||{}).foot-(POSE[k]||{}).foot||0)*U*P.s;P.be(k);P.pos.x+=Math.sin(f)*d;P.pos.z+=Math.cos(f)*d}; // his feet stay where they are
 const rise=then=>{if(!has('up1')||P.pose!='sit'){then&&then();return}act={k:'up',i:-1,t:0,then}},sitdown=()=>{act={k:'down',i:3,t:.3}};
 const walk=(way,then)=>{act={k:'walk',way:[...way],i:0,t:0,then}};
 const PATH={toWindow:[[.35,6.25],[2.15,6.35]],toCouch:[[.55,6.2],[.30,4.42]]};
 const go2=k=>{if(act)return;if(k=='n'&&P.pose=='sit')rise(()=>walk([[.45,4.5],...PATH.toWindow],()=>{P.be('n');turnTo(-2.72)}));else if(k=='sit'&&P.pose!='sit')walk(PATH.toCouch,()=>{P.be('n');turnTo(1.5708,sitdown)})};window.go2=go2;
 const turnTo=(f,then)=>{act={k:'turn',f,then,t:.2}};
 const acting=dt=>{if(!act)return;const a=act;a.t-=dt;
  if(a.k=='up'){if(a.t<=0){a.i++;if(a.i>3){act=null;a.then&&a.then();return}still(UP[a.i]);a.t=HOLD[a.i]}}
  else if(a.k=='down'){if(a.t<=0){a.i--;if(a.i<0){act=null;still('sit');P.pos.set(SPOT.sit.p[0],0,SPOT.sit.p[1]);P.face=SPOT.sit.f;return}still(UP[a.i]);a.t=.24}}
  else if(a.k=='turn'){const e=((a.f-P.face+Math.PI*3)%(Math.PI*2))-Math.PI;if(a.t<=0){a.t=.2;if(Math.abs(e)<.12){P.face=a.f;P.be('n');act=null;a.then&&a.then();return}P.be(P.pose=='wb'?'wd':'wb');P.face+=Math.sign(e)*Math.min(Math.abs(e),.55)}}
  else if(near()<.62){P.be('n');a.t=.3} // you're in his way. he'll wait
  else{const w=a.way[0],dx=w[0]-P.pos.x,dz=w[1]-P.pos.z,l=Math.hypot(dx,dz);if(l<.09){a.way.shift();if(!a.way.length){act=null;P.be('n');a.then&&a.then()}return}const f=Math.atan2(dx,dz),e=((f-P.face+Math.PI*3)%(Math.PI*2))-Math.PI;
   if(a.t<=0){a.t=a.i%2?.20:.27;P.face+=Math.sign(e)*Math.min(Math.abs(e),.6);P.be(WK[a.i++%4]);if(Math.abs(e)<.9){const s=Math.min(l,a.i%2?.16:.21);P.pos.x+=dx/l*s;P.pos.z+=dz/l*s}if(au.on&&a.i%2)au.step([P.pos.x,0,P.pos.z],false)}}};
 const sn={m:'rest',t:6,s:0,a:0};window.sn=sn;const snapSound=g=>{if(!au.on)return;const w=au.at([P.pos.x,1.5,P.pos.z],g*1.1),t=au.c.currentTime;for(const[d,f,l]of[[0,2600,.02],[.035,1500,.03],[.06,3200,.015]])au.noise(w,t+d,l,f,3,.8*g);au.tone(w,t,.5,58,.55*g,{to:36})};let boredom=0;let unseen=0,seen=0,moved=0;be('sit');
 const cam=V.cam;let pos=[2.9,0,5.0],yaw=1.42,pit=-.08,keys={},torch=false,mode=0,talk=null,talkK=0,friend=false,fov=72,step=0,line=0,chars=0,full='',node=null,opts=false,lean=0;
 const MODE=[{n:'Warm house lamps',c:[1,.70,.44],k:1.0,e:[.98,.80,.62]},{n:'Cold kitchen tube',c:[.74,.98,.90],k:1.05,e:[.72,.92,.86]},{n:'Power cut, torch',c:[1,.7,.44],k:0,e:[.030,.075,.072]},{n:'Green night camera',c:[1,1,1],k:.75,e:[.85,.85,.85],nv:1}];
 const setMode=i=>{mode=i;const m=MODE[i];V.u.uLC.value.set(...m.c);V.pu.nv.value=m.nv?1:0;torch=i==2;[...document.querySelectorAll('#light button')].forEach((b,j)=>b.classList.toggle('on',i==j))};
 MODE.forEach((m,i)=>{const b=document.createElement('button');b.innerHTML=`<i>${i+1}</i>${m.n}`;b.onclick=()=>setMode(i);$('#light').appendChild(b)});setMode(+(q.get('m')||0));
 const fb=document.createElement('button');fb.innerHTML='<i>V</i>What your friend sees';fb.onclick=()=>{friend=!friend;fb.classList.toggle('on',friend)};$('#light').appendChild(fb);
 const say=()=>{full=node.t[line];chars=0;opts=false;$('#opts').innerHTML='';$('#who').textContent=/^\(/.test(full)?'':'The superintendent';if(!/^\(|^\.\.\./.test(full)){M.speak(full);if(au.on)au.babble(full,[84,.80],[P.pos.x,1.6,P.pos.z],{g:1.2})}};
 const go=k=>{if(k=='x'){end();return}if(k=='up'){end();boredom=0;go2(P.pose=='sit'?'n':'sit');return}node=NODES[k];line=0;talk=k;$('#talk').classList.add('on');say()};
 const end=()=>{talk=null;node=null;$('#talk').classList.remove('on');au.on&&au.hush();M.say=null;P.mouth=''};
 const next=()=>{if(!node)return;if(chars<full.length){chars=1e9;return}if(line<node.t.length-1){line++;say()}};
 const pick=i=>{if(!node||!opts)return;const o=node.o[i];if(o)go(o[1])};window.pick=pick;window.go=go;
 const near=()=>Math.hypot(pos[0]-P.pos.x,pos[2]-P.pos.z);
 addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();keys[k]=1;if(node){if(k==' '||k=='enter')next();const n=+k;if(n>=1&&n<=4)pick(n-1);if(k=='q'||k=='escape')end();if('wasd'.includes(k)&&k.length==1&&(k=='s'))end()}else{if(k=='e'&&near()<2.3&&!act)go('a');if(+k>=1&&+k<=4)setMode(+k-1);if(k=='f')torch=!torch;if(k=='v')fb.click()}if(k==' '||k.startsWith('arrow'))e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);addEventListener('blur',()=>keys={});
 let drag=null;const c=$('#c');c.addEventListener('mousedown',e=>{if(!au.on){au.start();au.ambient('n1')}if(node){next();return}if(document.pointerLockElement!=c){drag=[e.clientX,e.clientY];try{const r=c.requestPointerLock();r&&r.catch&&r.catch(()=>{})}catch(_){}}});addEventListener('mouseup',()=>drag=null);
 addEventListener('mousemove',e=>{if(document.pointerLockElement==c||drag){const s=.0023*(node?.35:1);yaw-=e.movementX*s;pit=Math.max(-1.3,Math.min(1.3,pit-e.movementY*s))}});
 const hit=(x,z)=>{for(const s of V.solids)if(s.y0<1.5&&s.y1>.25&&x>s.x0-.22&&x<s.x1+.22&&z>s.z0-.22&&z<s.z1+.22)return 1;return Math.hypot(x-P.pos.x,z-P.pos.z)<(P.pose=='sit'?.75:.48)||x<-.75||x>10.75||z<.25||z>7.75};
 const cam2=new THREE.PerspectiveCamera(50,1.3,.05,60);cam2.rotation.order='YXZ';let last=performance.now(),T=0;window.st={get:()=>({pos,yaw,pit}),set:(p,y,pt)=>{pos=p;yaw=y;pit=pt||0},mode:setMode,friend:v=>{friend=v},end};
 const aimAt=(c,x,y,z)=>{const d=[x-c.position.x,y-c.position.y,z-c.position.z];c.rotation.set(Math.atan2(d[1],Math.hypot(d[0],d[2])),Math.atan2(-d[0],-d[2]),0)};
 function frame(now){requestAnimationFrame(frame);if(!V.ready)return;if(ql>0&&!q.has('q')&&!document.hidden&&now>4000){cnt++;if(now-last>24)slow++;if(cnt>=90){if(slow>50)V.quality(--ql);cnt=slow=0}}const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;V.u.uT.value=T;
  if(keys.arrowleft)yaw+=dt*1.8;if(keys.arrowright)yaw-=dt*1.8;if(keys.arrowup)pit=Math.min(1.2,pit+dt);if(keys.arrowdown)pit=Math.max(-1.2,pit-dt);
  let mx=(keys.d?1:0)-(keys.a?1:0),mz=(keys.w?1:0)-(keys.s?1:0);if(node)mx=mz=0;const l=Math.hypot(mx,mz);if(l){const sp=(keys.shift?2.9:1.75)*dt/l;const dx=(Math.cos(yaw)*mx-Math.sin(yaw)*mz)*sp,dz=(-Math.sin(yaw)*mx-Math.cos(yaw)*mz)*sp;if(!hit(pos[0]+dx,pos[2]))pos[0]+=dx;if(!hit(pos[0],pos[2]+dz))pos[2]+=dz;step+=sp*l/ l;if(step>.72){step=0;au.step(pos,true)}}
  talkK+=((node?1:0)-talkK)*(1-Math.exp(-dt*2.2));fov=72-talkK*43;const bob=l?Math.sin(T*8.5)*.014:Math.sin(T*1.2)*.004;cam.position.set(pos[0],1.62+bob-talkK*(P.pose=='sit'?.42:0),pos[2]);cam.rotation.set(pit,yaw,0);
  if(talkK>.002){const d=[P.pos.x-pos[0],P.pos.z-pos[2]],n=Math.hypot(...d);const tx=P.pos.x-d[0]/n*Math.min(n,1.15),tz=P.pos.z-d[1]/n*Math.min(n,1.12);cam.position.x+=(tx-pos[0])*talkK*.8;cam.position.z+=(tz-pos[2])*talkK*.8;const ty=Math.atan2(-(P.pos.x-cam.position.x),-(P.pos.z-cam.position.z));if(node&&!window.freeze){let e=((ty-yaw+Math.PI*3)%(Math.PI*2))-Math.PI;yaw+=e*Math.min(1,dt*1.6);pit+=((-.012+(cam.aspect<1.4?-.03:0))-pit)*Math.min(1,dt*1.6)}}
  cam.fov=fov;cam.updateProjectionMatrix();V.pu.focus.value=talkK;V.pu.t.value=T%7;
  const m=MODE[mode];const fl=mode==1?(Math.sin(T*47)>.985||Math.sin(T*.7)>.997?.55:1):1+Math.sin(T*11)*.006;for(let i=0;i<8;i++)V.lamp[i]=m.k*fl;
  const dv=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation);V.u.fP.value[0].copy(cam.position).add(new THREE.Vector3(.16,-.14,0));V.u.fD.value[0].copy(dv);V.u.fI.value[0]=torch?1:0;
  const hy=(P.pose=='sit'?1.20:1.62);const lp=ROOMS[1].lamp,dl=(P.pos.x-lp[0])**2+(P.pos.z-lp[2])**2;P.env.set(...m.e).multiplyScalar(fl*(mode==2?1:1.18/(1+dl*.05)));
  const a=Math.atan2(cam.position.x-P.pos.x,cam.position.z-P.pos.z);let r=((a-P.face+Math.PI*3)%(Math.PI*2))-Math.PI;
  // he only moves when nobody's looking
  {const dx=P.pos.x-cam.position.x,dz=P.pos.z-cam.position.z,L_=Math.hypot(dx,dz),c=(dx*-Math.sin(yaw)+dz*-Math.cos(yaw))/L_,vis=c>Math.cos((fov/2*cam.aspect+16)*Math.PI/180);if(vis){seen+=dt;unseen=0;moved=0}else unseen+=dt;acting(dt);if(!node&&!act&&!window.stay){boredom=vis&&P.pose!='lean'?boredom+dt:Math.max(0,boredom-dt*.2);if(boredom>11&&near()>1.5){boredom=0;go2(P.pose=='sit'?'n':'sit')}}if(!node&&!act&&!friend&&!window.stay&&!moved&&unseen>.9&&seen>2){const ok=Object.keys(SPOT).filter(k=>{if(k==P.pose)return 0;const s=SPOT[k].p,x=s[0]-cam.position.x,z=s[1]-cam.position.z,l=Math.hypot(x,z);return l>1.1&&(x*-Math.sin(yaw)+z*-Math.cos(yaw))/l<Math.cos((fov/2*cam.aspect+18)*Math.PI/180)});if(ok.length){be(ok[Math.random()*ok.length|0]);moved=1;seen=0;if(au.on&&Math.random()<.7)au.creak(au.at([P.pos.x,.2,P.pos.z],.7),au.c.currentTime)}}}
  // sudden things. his head goes somewhere else for a while, and then it's looking at you
  {const lim=1.45,at=Math.max(-lim,Math.min(lim,r));sn.t-=dt;const to=(v,st)=>{const e=v-P.hy;sn.s-=dt;if(sn.s<=0){sn.s=.16;P.hy+=Math.sign(e)*Math.min(Math.abs(e),st)}};
   if(act){sn.m='rest';sn.t=3;to(0,.4)}
   else if(node){to(at,.45);if(node.stare){sn.c=(sn.c||0)+dt;M.cock=sn.c>2.6?.34*(sn.d||(sn.d=Math.random()<.5?-1:1)):0;if(M.cock&&!sn.q){sn.q=1;snapSound(.5)}}else{M.cock=0;sn.c=0;sn.q=0;sn.d=0}sn.m='rest';sn.t=5}
   else{M.cock=0;if(sn.m=='rest'){to(Math.abs(at)<.9&&near()<3?at*.6:0,.35);if(sn.t<0){sn.m='away';sn.a=(at>0?-1:1)*(.8+Math.random()*.6);sn.t=4+Math.random()*5}}
    else if(sn.m=='away'){to(sn.a,.4);if(sn.t<0||(near()<1.35&&sn.t<4)){if(near()<4.5){sn.m='snap';P.hy=at;P.jump=1;M.still=4;M.b=0;M.bl=5;M.gz='';M.gt=5;P.turn=0;sn.t=3.2;snapSound(1)}else sn.t=2}}
    else if(sn.m=='snap'){P.hy=at;if(sn.t<0){sn.m='rest';sn.t=9+Math.random()*16}}}}
  M.step(dt,{look:node||near()<3?Math.max(-.30,Math.min(.30,(r-P.hy)*.5)):0,stare:node&&node.stare,uneasy:node&&node.long,smile:node&&node.smile,linger:1,tilt:node&&node.smile?.05:0,longblink:node&&node.stare&&Math.random()<dt*.12});
  if(!window.noRot&&Math.abs(r)>1.9&&near()<2.2&&!friend){/* he lets you walk behind him */}
  P.update(dt,cam);V.render(0);
  if(friend){const ox=P.pos.x-Math.sin(a)*1.75,oz=P.pos.z-Math.cos(a)*1.75;cam2.position.set(Math.max(-.6,Math.min(3.7,ox)),1.6,Math.max(2.3,Math.min(7.75,oz)));aimAt(cam2,P.pos.x,P.pose=='sit'?.85:1.28,P.pos.z);const ks=P.side,sw=P.sw;P.sw=0;P.side=null;P.update(0,cam2);const R=V.r,W=V.wh[0],H=V.wh[1],w=W*.30|0,h=w/1.3|0;V.pu.focus.value=0;const keep=V.cam;V.cam=cam2;R.setViewport(W-w-14,14,w,h);R.setScissor(W-w-14,14,w,h);R.setScissorTest(true);V.small(w,h);R.setScissorTest(false);R.setViewport(0,0,W,H);V.cam=keep;P.side=ks;P.sw=sw}
  au.listen([cam.position.x,cam.position.y,cam.position.z],yaw,pit);
  if(node){chars+=dt*38;$('#say').textContent=full.slice(0,chars|0);if(chars>=full.length&&line>=node.t.length-1&&!opts){opts=true;node.o.forEach((o,i)=>{if(o[1]=='up')o=[P.pose=='sit'?'Get up.':'Sit back down.','up'];const b=document.createElement('button');b.innerHTML=`<i>${i+1}</i>${o[0]}`;b.onclick=()=>pick(i);$('#opts').appendChild(b)})}$('#more').style.display=chars>=full.length&&line<node.t.length-1?'block':'none'}
  $('#hint').textContent=node?'':near()<2.3&&!act?'E  talk to him':T<14?'WASD  walk     mouse or arrows  look     get close and press E':'';}
 requestAnimationFrame(frame)}
start();
