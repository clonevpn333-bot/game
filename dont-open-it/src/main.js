// You, the house, and whoever is at the door.
import * as THREE from 'three';
import {View} from './render.js';import {Painted,Manner} from './painted.js';import {Audio} from './audio.js';import {UI,$} from './ui.js';
import {Sim,roomOf} from './sim.js';import {UP,ROOMS,POI,STAIR,SPOTS} from './house.js';import P,{IDS} from './people.js';import * as T from './script.js';
const PI=Math.PI,wrap=a=>((a+PI*3)%(PI*2))-PI,Q=new URLSearchParams(location.search),META=window.META,ART=window.ART;
const gun=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const FACE={landlord:'super',soldier:'soldier'},paint=id=>META[id]?id:META[FACE[id]]?FACE[id]:META.super?'super':Object.keys(META)[0];
// where they sit when nobody needs them, and which way they look when they only stand
const SEAT={0:{p:[-.18,0,4.42],f:PI/2},4:{p:[.30,UP,4.30],f:0,h:.03},5:{p:[.30,UP,6.62],f:PI,h:.03},6:{p:[9.9,UP,4.86],f:0,h:.03}};
export async function start(){
 const V=new View($('#c'),ART,await gun(Uint8Array.from(atob(window.LIGHT),c=>c.charCodeAt(0))));window.V=V;const au=new Audio,ui=new UI(ART,au);let ql=+(Q.get('q')??2);V.quality(ql);
 let sim=null,v=null,pos=[5.7,0,5.6],yaw=0,pit=0,keys={},torch=false,tk=0,talkFov=0,step=0,T0=0,paused=false,busy=true,goal='',locked=false,was=false,shake=0,flash=0,blackT=1,black=1,sens=+(localStorage.doi_s||1),door=[0,0,0],lastKnock=-9,bookOn=false,recoil=0,slow=0,cnt=0;
 const G={};window.G=G;let porch=null,porchKey='',yard=null;const me='me',cam=V.cam;
 const own=()=>{if(!v)return null;for(const k in v.conv)if(v.conv[k].ps.includes(me))return k;return null};
 // ---- people in the house
 class Guest{constructor(g){this.p=new Painted(V,paint(g.id));this.m=new Manner(this.p);this.id=g.id;this.p.pos.set(...g.pos);this.f=0;this.st=0;this.i=0;this.t=0;this.h={m:'rest',t:5+Math.random()*12,s:0,a:0};this.drawn=[...g.pos]}
  step(dt,g,talking){const p=this.p,sp=SEAT[g.spot];const stood=g.pose=='stand'&&!g.mv&&!g.ev;const seat=stood&&sp&&p.ang.sit&&Math.hypot(g.pos[0]-SPOTS[g.spot].p[0],g.pos[2]-SPOTS[g.spot].p[2])<.2;
   let to=[...g.pos];if(g.pos[0]>4&&g.pos[0]<5&&g.pos[2]>.95&&g.pos[2]<6.1&&g.pos[1]>.02&&g.pos[1]<UP-.02)to[1]=UP*Math.max(0,Math.min(1,(STAIR.z1-g.pos[2])/(STAIR.z1-STAIR.z0)));
   const dx=to[0]-this.drawn[0],dz=to[2]-this.drawn[2],d=Math.hypot(dx,dz);p.lie=0;
   if(g.pose=='lie'||g.pose=='dead'){p.be('n');p.lie=1;p.lieRot=g.rot||0;const L=(META[p.id].cut+7)*.1163*p.s/2;this.drawn=[...to];p.pos.set(to[0]+Math.sin(g.rot||0)*L,to[1]+(g.pose=='dead'?.05:.09),to[2]+Math.cos(g.rot||0)*L);this.walk=0}
   else if(g.mv||d>.35){this.t-=dt;if(d>3||Math.abs(to[1]-this.drawn[1])>1.6){this.drawn=[...to]}if(this.t<=0){this.t=.23;const e=d>.02?wrap(Math.atan2(dx,dz)-this.f):0;this.f+=Math.sign(e)*Math.min(Math.abs(e),.8);p.be(['wa','n','wc','n'][this.i++%4]);if(this.i%2)au.step([...to],false,to[1]>.1&&to[1]<UP-.1);this.drawn=[...to]}p.pos.set(...this.drawn);this.walk=1}
   else{const back=g.pose=='back';let want=back?(g.ev=='all'?0:PI):seat?sp.f:this.f;const dy=Math.abs(pos[1]-to[1]),n=Math.hypot(pos[0]-to[0],pos[2]-to[2]);if(!seat&&!back&&(talking||(n<3.2&&dy<1&&g.ev!='nosit')))want=Math.atan2(pos[0]-to[0],pos[2]-to[2]);
    if(seat){p.be('sit');this.f=sp.f;p.pos.set(sp.p[0],sp.p[1]+(sp.h||0),sp.p[2])}else{p.be('n');p.pos.set(...to);this.t-=dt;const e=wrap(want-this.f);if(this.t<=0&&Math.abs(e)>(talking?.12:.5)){this.t=.26;this.f+=Math.sign(e)*Math.min(Math.abs(e),.6)}}this.drawn=[...to];this.walk=0;this.back=back}
   p.face=this.f;
   // their heads. mostly on you. sometimes somewhere else, for a while, and then all at once on you
   const a=Math.atan2(cam.position.x-p.pos.x,cam.position.z-p.pos.z),r=wrap(a-p.face),lim=1.35,at=Math.max(-lim,Math.min(lim,r)),near=Math.hypot(cam.position.x-p.pos.x,cam.position.z-p.pos.z),same=Math.abs(pos[1]-g.pos[1])<1.2,h=this.h;h.t-=dt;const go=(x,st)=>{h.s-=dt;if(h.s<=0){h.s=.16;const e=x-p.hy;p.hy+=Math.sign(e)*Math.min(Math.abs(e),st)}};
   if(p.lie||this.walk||this.back)go(0,.5);else if(talking){go(at,.45);h.m='rest';h.t=6}
   else if(h.m=='rest'){go(Math.abs(at)<.95&&near<3.4&&same?at*.7:0,.35);if(h.t<0){h.m='away';h.a=(at>0?-1:1)*(.7+Math.random()*.6);h.t=5+Math.random()*7}}
   else if(h.m=='away'){go(h.a,.4);if(h.t<0||(near<1.5&&h.t<5)){if(near<4.5&&same&&roomOf(pos)==roomOf(g.pos)&&Math.random()<.6){h.m='snap';p.hy=at;p.jump=1;this.m.still=4;this.m.b=0;this.m.bl=6;p.turn=0;h.t=3.4;snap([p.pos.x,p.pos.y+1.5,p.pos.z],1)}else{h.m='rest';h.t=10+Math.random()*20}}}
   else{p.hy=at;if(h.t<0){h.m='rest';h.t=14+Math.random()*26}}
   this.m.step(dt,{look:talking||near<3?Math.max(-.28,Math.min(.28,(r-p.hy)*.5)):0,stare:talking&&tk>9,smile:this.grin>0,noblink:h.m=='snap'||g.ev=='dontlook',longblink:this.lb,linger:1,uneasy:g._e});this.lb=0;if(this.grin>0)this.grin-=dt;if(g.pose=='lie')p.eye='blink';if(g.pose=='lie'&&g._e){this.m.still=9;p.br=0}if(this.noear>0){this.noear-=dt;p.eye=this.noear<this.bk&&this.noear>this.bk-.35?'blink':''}
   light(p,roomOf([p.pos.x,p.pos.y+.1,p.pos.z]));p.update(dt,cam)}
  gone(){this.p.gone()}}
 const snap=(at,g)=>{if(!au.on)return;const w=au.at(at,g*1.1),t=au.c.currentTime;for(const[d,f,l]of[[0,2600,.02],[.035,1500,.03],[.06,3200,.015]])au.noise(w,t+d,l,f,3,.8*g);au.tone(w,t,.5,58,.55*g,{to:36})};
 const light=(p,room)=>{const e=p.env;if(room<0){e.set(.06,.13,.12);return}const L=ROOMS[room].lamp,k=V.lamp[room]*1.16/(1+((p.pos.x-L[0])**2+(p.pos.z-L[2])**2)*.05),y=V.u.uDay.value*.55;e.set(k*.98+y+.012,k*.80+y*.9+.035,k*.62+y*.74+.033);if(room==1){const t=V.u.uTV.value*.10;e.y+=t;e.z+=t}};
 // ---- moving about
 const onStair=(x,z)=>x>STAIR.x0&&x<STAIR.x1&&z>STAIR.z0&&z<STAIR.z1;
 const floor=(x,z,y)=>onStair(x,z)?UP*(STAIR.z1-z)/(STAIR.z1-STAIR.z0):y>UP/2?UP:0;
 const free=(x,z)=>{const y=pos[1],f=floor(x,z,y);if(Math.abs(f-y)>.42)return 0;const R=.2;for(const s of V.solids)if(s.y0<f+1.55&&s.y1>f+.28&&x>s.x0-R&&x<s.x1+R&&z>s.z0-R&&z<s.z1+R)return 0;
  for(const k in G){const p=G[k].p.pos;if(Math.abs(p.y-f)<1&&Math.hypot(x-p.x,z-p.z)<.42&&Math.hypot(x-p.x,z-p.z)<Math.hypot(pos[0]-p.x,pos[2]-p.z))return 0}
  for(const[i,D]of[[0,[5.6,8]],[1,[9.9,2.5]]])if(Math.hypot(x-D[0],(z-D[1])*3)<.6&&f<1)return 0;return 1};
 // ---- things you can use
 const USE=[['front',5.6,1.45,7.95,1.9],['back',9.9,1.4,2.55,1.9],['inner',5.7,UP+1.4,7.9,1.9],['tv',3.55,.8,4.33,2.1],['phone',6.2,.95,6.6,1.6],['gun',6.3,1.45,2.35,1.7],['fuse',6.45,1.45,3.2,1.6],['mirror',6.3,1.5,1.0,1.6],['photo',4.08,1.55,7.62,1.5],['fridge',7.0,1.2,2.9,1.5],['stove',7.9,1.0,2.85,1.5],['bed',9.7,UP+.5,1.6,2.2],['wardrobe',2.0,UP+1.2,3.6,1.5]];
 const label=k=>{const D=v.door;if(k=='front')return D.front?'look through the peephole':v.phase=='day'?'turn on the porch light':'look out of the peephole';if(k=='back')return D.back?'listen at the back door':'look out the back';if(k=='inner')return'the nailed door';if(k=='tv')return v.phase=='day'||v.night==1||v.tvline?'watch the bulletin':'watch the television';if(k=='phone')return v.ring?'answer the phone':'pick up the phone';if(k=='gun')return v.gun==me?'put the shotgun back':'take the shotgun';if(k=='fuse')return v.power?null:'put the fuse back in';if(k=='bed')return v.phase=='late'?'go to sleep':'your bed';return{mirror:'the covered mirror',photo:'the photograph',fridge:'the drawing',stove:'the stove',wardrobe:'the wardrobe'}[k]};
 let aim=null,aimP=null;const find=()=>{let b=null,bs=1e9;aimP=null;const c=cam.position,f=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation);const tryit=(k,x,y,z,r,w)=>{const d=[x-c.x,y-c.y,z-c.z],l=Math.hypot(...d);if(l>r+.35)return;const a=Math.acos(Math.min(1,(d[0]*f.x+d[1]*f.y+d[2]*f.z)/l));const s=a+l*.05;if(a<w&&s<bs){bs=s;b=k}};
  for(const[k,x,y,z,r]of USE)if(Math.abs(y-1.2-pos[1])<1.6&&label(k))tryit(k,x,y,z,r,k=='bed'?.7:.42);for(const k in G){const p=G[k].p.pos;const g=v.guests[k];if(!g)continue;const lie=g.pose=='lie';tryit('g:'+k,G[k].drawn[0],p.y+(lie?.3:G[k].p.pose=='sit'?.95:1.35),G[k].drawn[2],2.1,.5)}
  if(v.gun==me)for(const k in G){const p=G[k].p.pos,d=[p.x-c.x,p.y+1.1-c.y,p.z-c.z],l=Math.hypot(...d);if(l<8&&Math.acos((d[0]*f.x+d[1]*f.y+d[2]*f.z)/l)<Math.max(.07,.32/l)&&roomOf(pos)==roomOf(G[k].drawn))aimP=k}return b};
 const use=()=>{if(!aim)return;if(aim.startsWith('g:'))return sim.act(me,'talk',aim.slice(2));if(aim=='gun')return sim.act(me,'gun');if(aim=='fuse')return sim.act(me,'fuse');if(aim=='front'&&!v.door.front&&v.phase=='day')return sim.act(me,'talk','switch');sim.act(me,'talk',aim)};
 // ---- talking
 ui.onpick=(k,i,n)=>{sim.act(me,'opt',{k,i,n});au.tick()};const who=()=>{const k=own();if(!k)return null;if(G[k])return G[k];if((k=='front'||k=='back')&&porch)return porch;return null};
 ui.voice=(t,vo,w)=>{const s=who(),k=own();if(s){s.m.speak(t)}const at=s&&s!=porch?[s.p.pos.x,s.p.pos.y+1.5,s.p.pos.z]:k=='tv'?POI.tv:k=='phone'?null:k=='front'?[5.6,1.5,8.1]:k=='back'?[9.9,1.3,2.3]:k=='inner'?[5.7,UP+1.4,8.2]:null;au.babble(t,vo,at,{g:k=='phone'?.5:1.2,radio:k=='tv'||k=='phone',door:k=='front'||k=='back'||k=='inner'})};
 ui.onclose=()=>{au.hush();for(const s of[...Object.values(G),porch])if(s){s.m.say=null;s.p.mouth=''}if(was){was=false;lock()}};
 // ---- the porch, through a small round piece of glass
 const porchSet=()=>{const d=v.door.front,k=own();const show=k=='front'&&d&&d.kind!='player'?d.kind+d.id:'';if(show==porchKey)return;porchKey=show;if(porch){porch.p.gone();porch=null}if(!show)return;const p=new Painted(V,paint(d.id),{scene:V.peep});porch={p,m:new Manner(p),t:0};p.pos.set(0,0,-1.42);p.face=0;p.env.set(1.0,1.03,.9)};
 // ---- what the house tells you about
 const say=(n,t,o={})=>ui.sub(n,t,o.s);
 const fx=e=>{const at=e.pos||[5.6,1.5,8];switch(e.k){
  case'knock':au.knock(e.d=='front'?[5.6,1.4,8.05]:[9.9,1.4,2.45],e.slow==3?1:e.d=='back'?2:0);lastKnock=T0;shake=.4;break;
  case'steps':for(let i=0;i<6;i++)setTimeout(()=>au.step(e.d=='back'?[9.9,0,1.5-i*.7]:[5.6,0,8.8+i*.7],false),i*460);break;
  case'door':au.door(e.d=='back'?[9.9,1,2.5]:e.d=='inner'?[5.7,UP+1,8]:[5.6,1,8],e.open);break;
  case'power':au.power(e.on);if(!e.on){if(!torch)torch=true;say('',e.giggle?'(The lights go out. Somebody very small is laughing.)':'(The lights go out.)');e.giggle&&au.giggle([9,1,5])}break;
  case'say':if(e.to&&e.to!=me)break;say(e.n,e.text);if(e.v&&!own())au.babble(e.text,e.v,e.pos?[e.pos[0],e.pos[1]+1.5,e.pos[2]]:[5.6,1.5,8.3],{g:1.1,door:e.door});if(e.g&&G[e.g])G[e.g].m.speak(e.text);break;
  case'ev':if(e.e=='bath')au.creak&&au.on&&au.creak(au.at([e.pos[0],e.pos[1]+1,e.pos[2]],1),au.c.currentTime,.4,.7);break;
  case'exam':{const s=G[e.a]||Object.values(G).find(g=>g.id==e.a)||porch;if(!s)break;if(e.e=='teeth')s.grin=e.v==3?9:5.5;if(e.e=='photo'){flash=1;au.photo();s.noear=3;s.bk=e.v?-1:2.5}if(e.e=='eyes'){torch=true;s.noear=[2.6,3.4,5,8][e.v];s.bk=[2.0,1.6,1.6,-1][e.v]}if(e.e=='breath'){fogT=e.v>1?0:1;au.breath(null,.7)}break}
  case'gift':au.tick();break;case'dusk':say('','(The porch light comes on. It goes a long way down the road.)');break;case'late':say('','(Nobody else is coming tonight. They\'re going to bed.)');break;
  case'sleep':black=1;ui.card(e.log,{hold:3300,head:'Night '+v.night});break;case'day':ui.card(['Day '+e.n+'.'],{hold:1500});pos=[8.1,UP,2.2];yaw=1.2;pit=0;black=0;break;
  case'dawn':say('','(It\'s getting light. There\'s an engine at the end of the road.)');break;case'ring':au.ring(POI.phone);break;case'tv':say('Television',e.line);break;case'inner':au.knock([5.7,UP+1.3,8],0);break;
  case'blast':au.blast(at);flash=.7;recoil=1;break;case'click':au.click(at);break;case'skitter':au.skitter(at);break;case'll':au.stingo&&au.stingo();break;
  case'end':{const o=sim.S.over;release();setTimeout(()=>ui.end(o,()=>{$('#end').classList.remove('on');begin()},()=>location.reload()),1200);black=1;break}}};
 let fogT=0;
 // ---- hands on the keys
 const c=$('#c'),lock=()=>{try{const r=c.requestPointerLock();r&&r.catch&&r.catch(()=>{})}catch(_){}} ,release=()=>{if(document.pointerLockElement)document.exitPointerLock()};
 let drag=0;document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement==c;if(!locked&&!own()&&!busy&&!bookOn&&!paused&&sim&&!drag&&!was)0});
 c.addEventListener('mousedown',e=>{wake();if(!sim||busy)return;if(own()){ui.go();return}if(!locked){drag=1;lock();return}if(v.gun==me)sim.act(me,'fire',aimP);else use()});addEventListener('mouseup',()=>drag=0);
 addEventListener('mousemove',e=>{if((locked||drag)&&!paused){const s=.0022*sens*(own()?.3:1);yaw-=e.movementX*s;pit=Math.max(-1.35,Math.min(1.35,pit-e.movementY*s))}});
 const wake=()=>{if(!au.on){au.start()}};
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==' '||k.startsWith('arrow')||k=='tab')e.preventDefault();if(e.repeat)return;keys[k]=1;wake();if(ui.cardNext&&(k==' '||k=='enter'||k=='e'))return ui.cardNext();if(ui.endNext&&(k==' '||k=='enter'))return ui.endNext();if(!sim||busy)return;
  if(k=='escape'||k=='p'){if(bookOn)return book(false);if(own())return sim.act(me,'bye',own());return pause(!paused)}if(paused)return;if(k=='tab'||k=='n'){return book(!bookOn)}if(bookOn)return;
  if(own()){if(k==' '||k=='enter'||k=='e')ui.go();else if(k=='w'||k=='arrowup')ui.move(-1);else if(k=='s'||k=='arrowdown')ui.move(1);else if(k=='q')sim.act(me,'bye',own());else if(+k>0)ui.choose(+k-1);return}
  if(k=='e'||k=='enter')use();if(k=='f'){torch=!torch;au.click&&au.click(null)}});
 addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);addEventListener('blur',()=>{keys={}});
 const book=o=>{bookOn=o;ui.book(v,o);if(o)release();else lock()};
 const pause=o=>{paused=o;const p=$('#pause');p.classList.toggle('on',o);if(!o){lock();return}release();p.innerHTML='';const B=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>f(b);p.appendChild(b)};B('Carry on',()=>pause(false));B('Look speed: '+sens.toFixed(1),b=>{sens=sens>=2.4?.4:sens+.3;localStorage.doi_s=sens;b.textContent='Look speed: '+sens.toFixed(1)});B('Sound: '+Math.round(au.vol*100)+'%',b=>{au.set(au.vol>=.95?0:Math.min(1,au.vol+.2));b.textContent='Sound: '+Math.round(au.vol*100)+'%'});B('Picture: '+['fast','good','best'][ql],b=>{ql=(ql+1)%3;V.quality(ql);auto=false;b.textContent='Picture: '+['fast','good','best'][ql]});B('Leave the house',()=>location.reload())};
 // ---- what to do next, in one line
 const next=()=>{const n=Object.keys(v.guests).length;if(!v.power)return'The power\'s out. The fuse box is in the hall, by the stairs.';if(v.ring)return'The phone\'s ringing. It\'s in the hall.';if(v.door.front)return own()=='front'?'':'Somebody\'s at the front door.';if(v.door.back)return own()=='back'?'':'Somebody\'s at the back door, in the kitchen.';if(v.phase=='day')return v.tv?'When you\'re ready, turn on the porch light at the front door.':'It\'s daytime. Watch the bulletin in the living room.';if(v.phase=='late')return n?'Check on them if you like. Then go to bed. Your room\'s upstairs.':'Go to bed. Your room\'s upstairs.';if(v.phase=='final')return'It\'s nearly light.';if(v.night==1&&!v.known.length&&!n)return'The television\'s on in the living room. They\'re saying what to look for.';return''};
 let auto=!Q.has('q'),last=performance.now();
 const begin=()=>{for(const k in G){G[k].gone();delete G[k]}porchKey='';if(porch){porch.p.gone();porch=null}sim=new Sim(+(Q.get('seed')||0)||(Math.random()*1e9|0),fx,{ids:IDS.filter(i=>META[i])});window.sim=sim;sim.join(me,'You','p1');v=sim.view();pos=[5.7,0,5.6];yaw=PI;pit=0;torch=false;busy=true;black=1;$('#menu').style.display='none';
  const go=()=>{busy=false;black=0;au.ambient('n1')};if(Q.has('skip'))go();else ui.card(T.INTRO,{max:6}).then(go)};
 const menu=()=>{const m=$('#menu');m.innerHTML='';const t=document.createElement('canvas');m.appendChild(t);ui.title(t,"DON'T OPEN IT",84,'#e9dcae');const p=document.createElement('p');p.textContent='Five nights. One house. People keep knocking, and some of them are people.';m.appendChild(p);const b=document.createElement('button');b.textContent='Answer the door';b.onclick=()=>{wake();begin();lock()};m.appendChild(b);const s=document.createElement('small');s.textContent='Headphones if you have them.';m.appendChild(s);au.ambient('title')};
 // ---- every frame
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);if(auto&&sim&&!busy&&!document.hidden){cnt++;if(now-last>25)slow++;if(cnt>=150){if(slow>90&&ql>0)V.quality(--ql);cnt=slow=0}}last=now;if(!V.ready)return;T0+=dt;V.u.uT.value=T0;V.tidy(T0);
  if(!sim){cam.position.set(5.75+Math.sin(T0*.1)*.05,1.5,2.0);cam.rotation.set(.02,PI+.06*Math.sin(T0*.07),0);for(let i=0;i<8;i++)V.lamp[i]=i?.25:1-(Math.sin(T0*.9)>.985?.6:0);V.pu.black.value=Math.max(0,1-T0);V.pu.t.value=T0%7;V.render(0);return}
  if(!paused){sim.tick(dt)}v=sim.view();const k=own(),conv=k?v.conv[k]:null;
  // you
  if(!paused&&!busy&&!bookOn){if(!k){if(keys.arrowleft)yaw+=dt*1.9;if(keys.arrowright)yaw-=dt*1.9;if(keys.arrowup)pit=Math.min(1.3,pit+dt*1.2);if(keys.arrowdown)pit=Math.max(-1.3,pit-dt*1.2)}
   let mx=(keys.d?1:0)-(keys.a?1:0),mz=(keys.w?1:0)-(keys.s?1:0);if(k)mx=mz=0;const l=Math.hypot(mx,mz);if(l){const st=onStair(pos[0],pos[2]),sp=(keys.shift?3.1:1.9)*(st?.72:1)*dt/l;const dx=(Math.cos(yaw)*mx-Math.sin(yaw)*mz)*sp,dz=(-Math.sin(yaw)*mx-Math.cos(yaw)*mz)*sp;if(free(pos[0]+dx,pos[2]))pos[0]+=dx;if(free(pos[0],pos[2]+dz))pos[2]+=dz;const f=floor(pos[0],pos[2],pos[1]);pos[1]+=(f-pos[1])*Math.min(1,dt*18);step+=sp*l;if(step>(st?.42:.74)){step=0;au.step([...pos],true,st)}}else pos[1]=floor(pos[0],pos[2],pos[1]);me_mv=l}
  sim.input(me,{p:[...pos],y:yaw,t:pit,l:torch,a:aimP,e:k=='front'?1:null});
  if(k){if(locked){was=true;release()}ui.talk(conv,k);tk+=dt}else{ui.close();tk=0}ui.tick(dt);document.body.classList.toggle('t',!!k);porchSet();
  // everybody else
  for(const q in v.guests)if(!G[q])G[q]=new Guest(v.guests[q]);for(const q in G)if(!v.guests[q]){G[q].gone();delete G[q]}
  const peep=k=='front'?1:0,s=who();talkFov+=((k&&s&&!peep?1:0)-talkFov)*(1-Math.exp(-dt*3));const bob=me_mv?Math.sin(T0*9)*.013:Math.sin(T0*1.2)*.004;
  cam.position.set(pos[0],pos[1]+1.62+bob,pos[2]);
  if(s&&!peep){const p=s.p,M=META[p.id],hy=p.lie?.35:(M.hc[1]+(M.poses[p.pose]||M.poses.n).lift+((M.poses[p.pose]||M.poses.n).head[1]))*.1163*p.s;const d=[p.pos.x-pos[0],p.pos.z-pos[2]],n=Math.hypot(...d)||1,m=Math.max(0,n-1.02);const ty=Math.atan2(-d[0],-d[1]);yaw+=wrap(ty-yaw)*Math.min(1,dt*3.2);const ex=pos[0]+d[0]/n*m*talkFov,ez=pos[2]+d[1]/n*m*talkFov,ey=p.pos.y+hy+.02;cam.position.x=ex;cam.position.z=ez;cam.position.y+=(ey-cam.position.y)*talkFov*(p.lie?.0:.86);const dy=p.pos.y+hy-.05-cam.position.y,h=Math.hypot(p.pos.x-ex,p.pos.z-ez)||1;pit+=(Math.atan2(dy-.10,h)-pit)*Math.min(1,dt*3.2)}
  shake=Math.max(0,shake-dt);recoil=Math.max(0,recoil-dt*2.4);cam.rotation.set(pit+recoil*recoil*.16,yaw,0);cam.fov=72-talkFov*28;cam.updateProjectionMatrix();
  const fl=1+Math.sin(T0*11)*.006,day=v.phase=='day'||v.phase=='final';for(let i=0;i<8;i++){let q=v.power?1:0;if(v.phase=='late'&&i&&i!=3)q*=.28;if(day)q*=.25;if(T0-lastKnock<.9&&i==0)q*=.55+.45*Math.sin(T0*40);V.lamp[i]+=(q*fl-V.lamp[i])*Math.min(1,dt*9)}
  if((v.phase=='day')!=day0){day0=v.phase=='day';V.setDay(day0);au.ambient(day0?'day':'n'+Math.min(5,v.night))}V.u.uDay.value+=((v.phase=='day'?1:v.phase=='final'?.35:0)-V.u.uDay.value)*Math.min(1,dt*2);V.u.uNight.value=1-V.u.uDay.value;V.u.uTV.value=v.tv&&v.power?.8+.2*Math.sin(T0*17)*Math.sin(T0*5):0;if((tvT-=dt)<0){tvT=.12;V.drawTV(T0,v.tv&&v.power,v.phase=='late',!v.tv)}
  ['front','back','inner'].forEach((d,i)=>{door[i]+=((v.doorOpen[d]?1:0)-door[i])*Math.min(1,dt*3.4);V.u.uDoor.value[i]=door[i]});V.wf.visible=!!v.face;
  if(v.yard&&!yard){yard=new Painted(V,paint(v.yardId));yard.pos.set(8.4,-.1,12.4);yard.face=PI;yard.env.set(.05,.13,.12)}if(!v.yard&&yard){yard.gone();yard=null}if(yard)yard.update(dt,cam);
  const dv=new THREE.Vector3(0,0,-1).applyEuler(cam.rotation);V.u.fP.value[0].copy(cam.position).add(new THREE.Vector3(.16,-.16,0).applyEuler(cam.rotation));V.u.fD.value[0].copy(dv);V.u.fI.value[0]=torch&&!peep?1:0;flash=Math.max(0,flash-dt*2.2);V.pu.exp.value=1+flash*flash*5;
  V.gun.visible=true;if(v.gun==me){V.gun.position.copy(cam.position).add(new THREE.Vector3(.19,-.20-(k?.3:0),-.42+recoil*.12).applyEuler(cam.rotation));V.gun.rotation.set(-cam.rotation.x-.02,yaw+PI,0,'YXZ')}else{V.gun.position.set(6.29,1.42,2.32);V.gun.rotation.set(0,0,0)}
  for(const q in G)G[q].step(dt,v.guests[q],s==G[q]);
  if(porch){const p=porch.p,M=META[p.id],hy=(M.hc[1]+M.poses.n.lift)*.1163*p.s;porch.t+=dt;const lean=Math.min(1,porch.t/3.5);V.pcam.position.set(0,1.5+(hy-1.5)*.7,0);p.pos.z=-1.22+.36*lean*lean*(3-2*lean);V.pcam.rotation.set(Math.atan2(hy-.30-V.pcam.position.y,1.05)*.9,0,0);porch.m.step(dt,{look:0,stare:1,linger:1,smile:(porch.grin=(porch.grin||0)-dt)>0});p.update(dt,V.pcam)}else if(peep){V.pcam.position.set(0,1.55,0);V.pcam.rotation.set(0,0,0)}
  fogT=Math.max(0,fogT-dt*.16);V.fog.material.opacity=fogT*.8;V.fog.position.copy(V.pcam.position).add(new THREE.Vector3(0,-.05,-.22));
  black=busy||v.phase=='sleep'||v.over?1:0;blackT+=(black-blackT)*Math.min(1,dt*(black?6:1.6));V.pu.black.value=blackT;V.pu.focus.value=talkFov;V.pu.t.value=T0%7;V.render(peep);
  au.listen([cam.position.x,cam.position.y,cam.position.z],yaw,pit);
  // words
  ui.hud(v);const g=busy||k||bookOn||v.over||v.phase=='sleep'?'':next();if(g!=goal){goal=g;const e=$('#goal');e.textContent=g;e.classList.remove('new');void e.offsetWidth;e.classList.add('new')}
  aim=!k&&!busy&&!paused&&!bookOn&&v.phase!='sleep'?find():null;const L=aim&&(aim.startsWith('g:')?(v.guests[aim.slice(2)].pose=='lie'?P[v.guests[aim.slice(2)].id].n+', asleep':'talk to '+P[v.guests[aim.slice(2)].id].n):label(aim));ui.hint(L?`<b>E</b>${L}`:'');$('#dot').className=aim?'on':'';$('#dot').style.display=k||busy?'none':'';
  $('#keys').innerHTML=k?'':'WASD walk &nbsp; shift hurry<br>F torch &nbsp; TAB notebook'+(v.gun==me?'<br>CLICK fire':'')+(locked||T0>60?'':'<br>click to look around')}
 let me_mv=0,day0=false,tvT=0;window.st={get:()=>({pos,yaw,pit,k:own(),aim,v}),set:(p,y,t)=>{pos=[...p];yaw=y;pit=t||0},go:begin,ui,torch:x=>torch=x,free,floor,frame};
 requestAnimationFrame(frame);menu();if(Q.has('skip'))begin()}
start();
