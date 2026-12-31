// The house's memory: every rule of the game, run on the host only. No drawing in here, so it can be tested without a browser.
import P,{IDS} from './people.js';
import * as T from './script.js';
import * as W from './world.js';
import {SPOTS,POI,ROOMS,UP} from './house.js';
export const ROOMT=17.5;
const NODES={h0:[5.7,0,7.1],h1:[5.7,0,4.6],h2:[5.5,0,.9],s0:[4.5,0,6.0],s1:[4.5,UP,1.0],l0:[5.7,UP,1.1],l1:[5.7,UP,6.7],v0:[3.6,0,6.7],v1:[2.3,0,6.5],v2:[2.3,0,4.2],k0:[6.8,0,4.5],k1:[7.6,0,4.7],k2:[7.6,0,6.3],k3:[10.0,0,6.4],k4:[8.0,0,3.8],k5:[9.9,0,3.6],a0:[3.6,UP,6.7],a1:[2.2,UP,5.9],b0:[6.8,UP,6.7],b1:[8.1,UP,6.2],o0:[6.8,UP,1.1],o1:[8.1,UP,2.0],t0:[3.6,UP,.75],t1:[2.5,UP,1.1],p0:[5.6,0,9.4]};
const EDGES='p0-h0 h0-h1 h1-h2 h0-s0 s0-s1 s1-l0 l0-l1 h0-v0 v0-v1 v1-v2 h1-k0 k0-k1 k1-k2 k2-k3 k1-k4 k4-k5 l1-a0 a0-a1 l1-b0 b0-b1 l0-o0 o0-o1 l0-t0 t0-t1'.split(' ').map(e=>e.split('-'));
const dist=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*2.5,a[2]-b[2]);
export function roomOf(p){const f=p[1]>1.6?1:0;for(const r of ROOMS)if(r.f==f&&p[0]>=r.x0-.05&&p[0]<=r.x1+.05&&p[2]>=r.z0-.05&&p[2]<=r.z1+.05)return r.id;return -1}
export function route(a,b){const near=p=>{let k=null,d=1e9;for(const n in NODES){const same=roomOf(p)==roomOf(NODES[n])||roomOf(p)<0;const q=dist(p,NODES[n])+(same?0:20);if(q<d){d=q;k=n}}return k};const s=near(a),e=near(b);const from={[s]:null},q=[s];while(q.length){const n=q.shift();if(n==e)break;for(const[x,y]of EDGES){const m=x==n?y:y==n?x:null;if(m&&!(m in from)){from[m]=n;q.push(m)}}}const o=[];for(let n=e;n;n=from[n])o.unshift(NODES[n]);
 if(roomOf(a)==roomOf(b)&&roomOf(a)>=0)return[b];return[...o,b]}
const S_n=s=>s.S.night;
export class Sim{
 constructor(seed,out,opt={}){this.r=seed>>>0||1;this.out=out||(()=>{});this.fast=opt.fast||1;this.dirty=true;this.timers=[];this.now=0;
  const ids=this.shuf(IDS.filter(i=>!opt.ids||opt.ids.includes(i)));{const near=14;for(const[a,b]of this.shuf(W.PAIRS.slice()).slice(0,5))for(const w of[a,b]){const i=ids.indexOf(w);if(i<0)continue;ids.splice(i,1);ids.splice(Math.max(0,ids.length-this.ri(near)),0,w)}}const sg=this.shuf(Object.keys(T.SIGNS));const active=sg.slice(0,5);if(!active.some(k=>k!='sleep'&&k!='breath'&&k!='bag'))active[0]='teeth';
  this.sec={ids,active,rumour:sg[5],phrase:T.PHRASES[this.ri(T.PHRASES.length)],turned:[],used:[],shotHuman:0,evs:[],dawn:[]};
  this.S={night:1,phase:'night',power:true,food:7,med:1,ammo:3,batt:6,known:[],notes:[],guests:{},door:{front:null,back:null},conv:{},players:{},face:0,yard:0,ring:0,tv:1,gun:null,temp:ROOMT,over:null,doorOpen:{front:0,back:0,inner:0},bodies:[]};
  this.note('It was dark, and the light was on, and somebody knocked.');this.planNight();}
 // ---- helpers
 rnd(){this.r=(this.r*1664525+1013904223)>>>0;let x=this.r;x^=x>>>15;x=Math.imul(x,0x2c1b3c6d);x^=x>>>12;return(x>>>0)/4294967296}
 ri(n){return Math.floor(this.rnd()*n)} pick(a){return a[this.ri(a.length)]} shuf(a){for(let i=a.length-1;i>0;i--){const j=this.ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 later(s,f){this.timers.push({t:this.now+s/this.fast,f})}
 fx(k,o={}){this.out({k,...o})} touch(){this.dirty=true}
 note(t){if(!this.S.notes.includes(t)){this.S.notes.push(t);this.touch()}}
 inside(){return Object.values(this.S.guests).filter(g=>g.in)}
 alive(){return Object.values(this.S.players).filter(p=>p.hp>0)}
 name(g){return P[g.id].n}
 say(g,text,to){this.fx('say',{g:g.k,n:this.name(g),a:g.id,text,to,pos:g.pos,v:P[g.id].v})}
 // ---- players
 join(id,name,av){this.S.players[id]={id,name:name||'Friend',av,hp:2,pos:[5.7,0,5.4+Object.keys(this.S.players).length*.4],yaw:0,pitch:0,light:false,bed:false,aim:null,peep:null,out:false};this.touch()}
 leave(id){if(this.S.gun==id)this.S.gun=null;delete this.S.players[id];for(const k in this.S.conv)this.bye(id,k);this.touch()}
 // ---- making people
 make(id,opt={}){const p=P[id];const lod=opt.lodger??(this.rnd()<.46);const sg={};const deg=w=>{let r=this.rnd();for(let i=0;i<4;i++){r-=w[i];if(r<0)return i}return 3};
  // a person can look terrible and a Lodger can look fine; only the weight of it leans one way
  for(const k in T.SIGNS){const act=this.sec.active.includes(k);sg[k]=lod?deg(act?[.12,.36,.34,.18]:[.46,.36,.14,.04]):deg([.48,.36,.13,.03])}
  const A=this.sec.active;if(lod){if(!A.some(k=>sg[k]>1))sg[this.pick(A)]=2+this.ri(2)}else{const bad=Object.keys(sg).filter(k=>sg[k]>1);for(const k of bad.slice(2))sg[k]=1}
  const sv={};for(const k in sg)sv[k]=this.ri(2);sv.odd=this.ri(T.ODD.length);
  if(lod)for(const k of this.shuf([...A]).slice(0,3))sg[k]=Math.max(sg[k],1);
  return{k:opt.k||id,id,trust:{timid:55,hostile:35,eager:70,calm:60}[p.t]+this.ri(12),nights:0,pose:'stand',pos:[...POI.porch],path:[],in:false,asked:[],res:{},ev:null,gift:true,spot:-1,face:'n',asks:0,days:[],said:{},op:null,known:0,_k:T.KIND[id]||'gut',_o:lod&&this.rnd()<.36,_l:lod,_s:sg,_v:sv}}
 // what a check shows. It never says what it means.
 read(g,e){const v=g._s[e],p=P[g.id];if(e=='bag')return v==0?p.bag[0]:v==1?p.bag[0]+' '+T.ODD[g._v.odd]:v==2?p.bag[1]:p.bag[1]+' You close it again. It takes two goes.';return T.READ[e][v][g._v[e]].replaceAll('{r}',ROOMT)}
 // ---- a night
 planNight(){const S=this.S,n=S.night;S.phase='night';S.tv=1;this.q=[];const count=[0,4,3,3,3,2][n];
  // keep the first night honest: at least one person, at least one that isn't
  const deal=[];for(let i=0;i<count;i++){let l=this.rnd()<.47;if(n==1&&i==0)l=false;if(n==1&&i==2)l=true;deal.push(l)}
  for(const l of deal){const id=this.sec.ids.pop();if(!id)break;this.sec.used.push(id);const g=this.make(id,{lodger:l});this.q.push({kind:'stranger',g,show:l&&this.rnd()<(n==1?.5:.24)})}
  for(const p of Object.values(S.players||{}))if(p.hp<=0)this.q.splice(1,0,{kind:'player',pid:p.id});
  if(n==2||n==4)this.q.splice(2,0,{kind:'landlord'});
  if(n==3||n==5){const c=this.inside().filter(g=>!g.k.includes('#'));if(c.length)this.q.splice(1,0,{kind:'double'})}
  if(n==5)this.q.push({kind:'soldier',real:false});
  this.nextKnock(n==1?14:22);
  // things that go wrong while you're busy at the door
  const all=['bath','facewall','teeth','eat','stairs','nosit','dontlook','phone','power','yard','child','innerk','tvself','whisper','whisper','bed0'];let pool=this.shuf(all.filter(e=>!(n<2&&['power','innerk','tvself','yard'].includes(e))));
  if(n>=2)pool.splice(this.ri(3),0,'open');if(n>=3)pool.unshift('innerk');if(n==1)pool=['phone','bath',...pool.filter(e=>!['phone','bath'].includes(e))];pool=pool.filter(e=>e!='phone');pool.unshift('phone');pool.splice(3,0,'phone');pool.splice(2+this.ri(3),0,'pair');this.evq=pool;this.later(n==1?75:38,()=>this.event());this.touch()}
 nextKnock(s){this.later(s,()=>{const S=this.S;if(S.phase!='night'||S.over)return;if(S.door.front)return;const v=this.q.shift();if(!v){this.lateNight();return}
   if(v.kind=='double'){const c=this.pick(this.inside().filter(g=>!g.k.includes('#')));if(!c)return this.nextKnock(3);v.of=c.k;v.g=this.make(c.id,{k:c.id+'#',lodger:!c._l})}
   S.door.front={kind:v.kind,id:v.g?v.g.id:v.kind=='player'?v.pid:v.kind,since:this.now,asked:[]};this.sec.front=v;this.knock('front',v.kind)})}
 knock(d,kind){const n=kind=='landlord'?3:0;this.fx('knock',{d,slow:n});const v=this.S.door[d];if(!v)return;this.touch();this.later(kind=='landlord'?15:11,()=>{if(this.S.door[d]===v){if(this.now-v.since>150/this.fast&&!this.S.conv[d]&&kind!='soldier'){this.gone(d,'ignored')}else if(!this.S.conv[d])this.knock(d,kind);else this.knockLater(d,kind,v)}})}
 knockLater(d,kind,v){this.later(8,()=>{if(this.S.door[d]===v){if(!this.S.conv[d])this.knock(d,kind);else this.knockLater(d,kind,v)}})}
 gone(d,why){const v=this.sec[d];this.S.door[d]=null;delete this.S.conv[d];this.fx('steps',{d});if(v&&v.kind=='stranger'){if(!v.g._l)this.sec.turned.push(P[v.g.id].n);}
  if(v&&v.kind=='landlord'&&why=='ignored'){this.S.power=false;this.fx('power',{on:false});this.S.food=Math.max(0,this.S.food-2)}
  if(v&&v.kind=='player')this.q.push(v);
  this.touch();if(d=='front')this.nextKnock(16+this.rnd()*12)}
 freeSpot(){const u=this.inside().map(g=>g.spot);const f=SPOTS.map((_,i)=>i).filter(i=>!u.includes(i));return f.length?f[0+this.ri(Math.min(3,f.length))]:-1}
 admit(g,d='front'){const s=this.freeSpot();g.spot=s;g.in=true;g.pos=d=='front'?[5.6,0,8.7]:[9.9,0,2.0];this.S.guests[g.k]=g;this.S.doorOpen[d]=1;this.fx('door',{d,open:1});this.later(3.2,()=>{this.S.doorOpen[d]=0;this.fx('door',{d,open:0});this.touch()});this.walk(g,SPOTS[s].p);if(d=='front')g.path.unshift([5.65,0,7.2]);if(this.S.phase=='night'||this.S.phase=='day')this.later(28,()=>{if(/night|day|late/.test(this.S.phase)&&this.rnd()<.8)this.pair()});this.touch()}
 walk(g,to,then){g.path=route(g.pos,to).map(p=>[...p]);g.pose='walk';g.then=then||null;this.touch()}
 home(g){g.ev=null;if(g.spot>=0)this.walk(g,SPOTS[g.spot].p)}
 // what they say. a person says the same thing twice. the others lie well, and get worse at it the more they're asked
 answer(g,q,a,door){const n=S_n(this);if(!g.days.includes(n))g.days.push(n);g.asks++;const was=g.said[q];if(!g._l){g.said[q]=1;return(was?this.pick(T.AGAIN):'')+a[1]}
  const slip=this.rnd()<(door?.28:Math.min(.85,.22+g.asks*.06+(g.days.length-1)*.2));const now=slip?2:1;g.said[q]=now;return(was==now&&!slip?this.pick(T.AGAIN):'')+a[now]+(was&&was!=now?T.CHANGED:'')}
 // it stops pretending
 openUp(g,k,pre){const S=this.S,O=T.OPEN[g._k];g.op=g._k;g.known=1;g.ev=null;g.path=[];if(g.pose!='stand')g.pose='stand';g.opt=this.now;this.note(P[g.id].n+" isn't a person. They showed you.");this.fx('open',{g:k=='front'?'front':g.k,kind:g._k,pos:k=='front'?[5.6,1.5,8.6]:g.pos});for(const o of this.inside())if(o!=g&&!o._l)o.trust-=6;const t=(pre?O.pre+'|':'')+O.t.replaceAll('{n}',P[g.id].n.replace('Mrs. ','Mrs '));this.touch();return t}
 openOpts(g){const o=[];for(const k of['what','want','who'])if(!g.asked.includes('k_'+k))o.push(this.O('k_'+k,T.OPENQ[k][0]));o.push(this.O('evict2','(Open the front door. Make it leave.)'));if(!g.deal)o.push(this.O('k_stay',T.OPENQ.stay[0]));o.push(this.O('x','(Walk away.)'));return o}
 // the same two people ring you all week
 call(){const S=this.S,X=this.sec;if(!X.calls)X.calls=this.shuf(Object.keys(W.CALLS)).slice(0,2).map(k=>({k,n:1}));const c=X.calls.sort((a,b)=>a.n-b.n)[0],L=W.CALLS[c.k];if(c.n>=L.length||c.n>S.night)return null;return[L[0],c.n,L[c.n++]]}
 // ---- things that happen
 event(force){const S=this.S;if((S.phase!='night'&&S.phase!='late')||S.over)return;const e=force||this.evq.shift();if(!force)this.later(S.phase=='late'?30:34+this.rnd()*22,()=>this.event());if(!e)return;
  const free=this.inside().filter(g=>!g.ev&&!g.path.length&&!S.conv[g.k]&&!g.k.includes('#'));const want=k=>free.find(g=>P[g.id].ev==k)||(free.length?this.pick(free):null);
  const place=(g,k,to,pose)=>{g.ev=k;this.walk(g,to,()=>{g.pose=pose||'stand';this.fx('ev',{e:k,pos:g.pos,g:g.k})})};let g;
  switch(e){
  case'bath':if(g=want('bath'))place(g,'bath',POI.tubStand);break;
  case'facewall':if(g=want('facewall'))place(g,'facewall',POI.wallA,'back');break;
  case'nosit':if(g=want('nosit')){g.ev='nosit';this.fx('ev',{e,pos:g.pos,g:g.k})}break;
  case'eat':if(g=want('eat')){place(g,'eat',POI.kitEat,'back');S.food=Math.max(0,S.food-1)}break;
  case'stairs':if(g=want('stairs'))place(g,'stairs',POI.stairTop);break;
  case'dontlook':if(g=want('dontlook')){place(g,'dontlook',POI.hallEnd);g.stalk=0}break;
  case'teeth':if(g=want('teeth')){g.ev='teeth';const p=this.pick(this.alive());if(p)this.say(g,"Psst. Could I ask you something?",p.id)}break;
  case'phone':S.ring=1;this.fx('ring');this.later(24,()=>{if(S.ring){S.ring=0;this.touch()}});break;
  case'power':S.power=false;this.fx('power',{on:false});break;
  case'yard':S.yard=1;S.yardId=this.sec.ids.length?this.sec.ids[0]:'marlow';break;
  case'child':if(!S.door.back){S.door.back={kind:'child',id:'child',since:this.now,asked:[],l:this.ri(3)};this.sec.back={kind:'child'};this.knock('back','child')}break;
  case'innerk':this.fx('inner');S.innerk=1;break;
  case'tvself':{const p=this.pick(this.alive());if(p){S.tvline=this.pick(T.TVSELF).replaceAll('{p}',p.name);this.fx('tv',{line:S.tvline})}break}
  case'bed0':if(g=want('bed'))place(g,'bed',POI.bedFoot);break;
  case'open':{const c=free.filter(g=>g._l&&g._o&&!g.known&&g.pose!='lie');if(c.length){g=this.pick(c);g.show=1}break}
  case'whisper':this.whisper();break;
  case'pair':if(!this.pair())this.whisper();break;
  case'all':{const c=this.inside().filter(g=>!g.path.length);if(c.length>=3)c.forEach((g,i)=>{place(g,'all',[5.25+(i%3)*.45,UP,6.7-Math.floor(i/3)*.55],'back')});break}
  }this.touch()}
 // two people who go back a long way
 pair(){const X=this.sec;X.pairs=X.pairs||[];if(this.now-(X.pt??-99)<40)return 0;const L=this.inside().filter(g=>!g.known&&!this.S.conv[g.k]&&!g.k.includes('#')),at=k=>L.find(g=>g.id==k),c=W.PAIRS.filter((p,i)=>!X.pairs.includes(i)&&at(p[0])&&at(p[1]));if(!c.length)return 0;const p=this.pick(c);X.pt=this.now;X.pairs.push(W.PAIRS.indexOf(p));const a=at(p[0]),b=at(p[1]);
  const s=b.pos,d=[a.pos[0]-s[0],a.pos[2]-s[2]],n=Math.hypot(...d)||1;let t=0;const say=(g,l,w)=>{t+=w;this.later(t,()=>{if(g.in&&!this.S.over&&a.in&&b.in)this.say(g,l)})};p[2].forEach((l,i)=>say(i%2?b:a,l,i?1.8+p[2][i-1].length*.062:.5));
  this.note('Overheard, '+this.name(a)+' and '+this.name(b)+': '+p[2].map(l=>'"'+l+'"').join(' '));
  for(const[g,o]of[[a,b],[b,a]])if(!g._l&&this.rnd()<(o._l?.7:.12)){const q=this.pick(this.alive());if(q)this.later(t+7,()=>{if(g.in&&o.in&&!this.S.over)this.say(g,this.pick(W.PAIRW).replaceAll('{x}',this.name(o)),q.id)})}
  return 1}
 whisper(){const ps=this.alive(),gs=this.inside().filter(g=>!g.path.length&&!g.ev);if(!ps.length||!gs.length)return;let best=null,bd=1e9;for(const g of gs)for(const p of ps){const d=dist(g.pos,p.pos);if(d<bd){bd=d;best=[g,p]}}const[g,p]=best;const others=this.inside().filter(o=>o!=g&&o.id!=g.id);
  if(ps.length>1&&this.rnd()<.45){const q=this.pick(ps.filter(o=>o!=p));this.say(g,this.pick(T.WHISP).replaceAll('{p}',q.name),p.id)}
  else if(others.length){const L=others.filter(o=>o._l),H=others.filter(o=>!o._l);let t;if(g._l)t=H.length?this.pick(H):this.pick(others);else t=L.length&&this.rnd()<.68?this.pick(L):this.pick(others);this.say(g,P[g.id].w.replaceAll('{x}',this.name(t)),p.id)}}
 lateNight(){const S=this.S;if(S.phase!='night')return;if(S.night==5){this.finale();return}S.phase='late';for(const g of this.inside())if(!g.ev&&!S.conv[g.k]){this.lieDown(g)}if(S.night>=3&&this.rnd()<.75)this.later(9,()=>{for(const g of this.inside())if(g.pose=='lie')g.pose='stand';this.event('all')});this.fx('late');this.note('Night '+S.night+': nobody else is coming. Go to bed. Or don\'t, yet.');this.touch()}
 lieDown(g){if(g.spot<0)return;const L=SPOTS[g.spot].lie;this.walk(g,SPOTS[g.spot].p,()=>{if(this.S.phase=='late'){g.pose='lie';g.pos=[L[0],L[1],L[2]];g.rot=L[3]}})}
 // ---- sleep, and what happened while you did
 sleep(){const S=this.S;S.phase='sleep';S.conv={};const log=[];const gun=S.players[S.gun];const armed=gun&&gun.hp>0&&S.ammo>0?gun:null;const L=this.shuf(this.inside().filter(g=>g._l));let kills=0;const cap=S.night>=4?2:1;
  if(S.face==0&&this.inside().some(g=>g.ev=='facewall')){S.face=1;log.push('In the back bedroom there\'s a face in the wallpaper. Not on it. It\'s pressing out from behind.')}
  for(const g of L){if(kills>=cap)break;if(!g.in)continue;if(g.deal=='keeps'){continue}const kp=this.inside().find(o=>o.deal=='keeps');if(kp&&this.rnd()<.6){log.push('Something came up the stairs in the night. '+this.name(kp)+' was standing outside your door. It went back down.');continue}const sure=g.ev=='bath'||g.known;if(!sure&&this.rnd()>(g.nights?.88:.5))continue;const H=this.inside().filter(o=>!o._l&&o!=g);
   if(H.length&&this.rnd()<.74){const v=this.pick(H);v.in=false;v.fate='taken';kills++;S.bodies.push({id:v.id,k:'shoes',pos:[...SPOTS[v.spot].p]});log.push(this.name(v)+' isn\'t here this morning. Their bed\'s been made.');const lie=this.rnd()<.2;const rr=lie?this.pick(ROOMS).n:ROOMS[SPOTS[g.spot].r].n;const c=this.pick(T.CLUES).replaceAll('{room}',rr).replaceAll('{x}',this.name(v));log.push(c);this.note('Morning '+(S.night+1)+': '+this.name(v)+' is gone. '+c)}
   else{const ps=this.alive();if(!ps.length)break;const v=this.pick(ps);kills++;if(armed&&S.ammo>0&&this.rnd()<.8){S.ammo--;g.in=false;g.fate='shot';S.bodies.push({id:g.id,k:'plaster',pos:[...SPOTS[g.spot].p]});log.push(armed.name+' woke up, and '+this.name(g)+' was sitting on the end of the bed, with a hand raised, practising a wave.','The shotgun went off. There was plaster everywhere.');this.fx('blast',{})}
    else{v.hp--;log.push(v.name+' woke up, and somebody was lying on top of the covers, very still, learning how to do it.');if(v.hp<=0){log.push(v.name+' isn\'t here this morning.');v.out=true;if(S.gun==v.id)S.gun=null}else{log.push('It had its hand on '+v.name+'\'s face. It was getting the shape.');const c=T.CLUES[0].replaceAll('{room}',ROOMS[SPOTS[g.spot].r].n);log.push(c);this.note('Morning '+(S.night+1)+': something was in '+v.name+'\'s bed. '+c)}}}}
  // why you let anybody in at all: it only comes into a house without enough real people in it
  {const h=this.inside().filter(g=>!g._l).length,need=[0,1,2,2,3][S.night]||3,sh=need-h,cap=s=>s[0].toUpperCase()+s.slice(1);
   if(sh>0&&!this.inside().some(g=>g.deal=='keeps')&&this.rnd()<.3+.25*sh){const v=this.pick(this.alive());if(v){v.hp--;log.push(this.pick(W.SHORT));log.push(v.hp>0?v.name+' has finger marks all the way round one ankle.':v.name+' isn\'t here this morning.');if(v.hp<=0){v.out=true;if(S.gun==v.id)S.gun=null}this.note('Morning '+(S.night+1)+': not enough real people in the house, and it came in.')}}
   else if(this.rnd()<.6){const t=h?this.pick(W.COUNT).replace('{n}',W.NUM[h]).replace('{N}',cap(W.NUM[h])):this.pick(W.COUNT0);log.push(t);this.note('Morning '+(S.night+1)+': '+t)}}
  for(const v of this.alive())if(v.hp<2&&S.med>0){S.med--;v.hp=2;log.push('You used some medicine on '+v.name+'. It didn\'t seem to do anything. Then the marks were gone.')}
  const need=Math.ceil(this.inside().length*.75);if(S.food<need){for(const g of this.inside())g.trust-=18;const lv=this.inside().filter(g=>!g._l&&g.trust<30);if(lv.length){const g=lv[0];g.in=false;g.fate='left';log.push(this.name(g)+' left in the night. There was nothing to eat. They took the good torch.');S.batt=Math.max(0,S.batt-1)}else log.push('There wasn\'t enough food. Nobody said anything about it. They all looked at you.');S.food=0}else S.food-=need;
  if(this.sec.turned.length&&this.rnd()<.8){const t=this.sec.turned.shift();log.push('There\'s a coat on the garden wall. '+t+'\'s. It\'s been buttoned up around nothing.')}
  if(!log.length)log.push(this.pick(['Nothing happened. You lie there and go over it, looking for the thing that happened.','It was a quiet night. In the morning all the doors in the house are open exactly the same amount.','You slept. You must have. You closed your eyes, and it was light.']));
  for(const g of this.inside()){g.nights++;g.asked=g.asked.filter(a=>/^(k_|ev|[a-z]+ev)/.test(a));}
  if(Object.values(S.players).some(p=>p.name=='You'))log.forEach((l,i)=>log[i]=l.replace(/\bYou has\b/g,'You have').replace(/\bYou isn't\b/g,"You aren't").replace(/([a-z,] )You's\b/g,'$1your').replace(/\bYou's\b/g,'Your').replace(/([a-z,] )You\b/g,'$1you'));this.sec.dawn=log;this.fx('sleep',{log});
  if(!this.alive().length){this.later(4+log.length*3.2,()=>this.end('taken'));return}
  this.later(3+log.length*3.4,()=>this.day())}
 day(){const S=this.S;S.night++;S.phase='day';S.batt+=4;S.power=true;S.tv=0;S.yard=0;S.ring=0;S.door.back=null;S.innerk=0;S.bodies=S.bodies.filter(b=>b.k=='shoes'||b.n!==1).map(b=>({...b,n:1}));for(const p of Object.values(S.players))p.bed=false;this.later(14,()=>{if(S.phase=='day')this.pair()});
  for(const g of this.inside()){g.ev=null;g.pose='stand';g.path=[];g.pos=[...SPOTS[g.spot].p]}this.fx('day',{n:S.night});this.touch()}
 watch(){const S=this.S,i=S.night-1;if(S.tv)return;S.tv=1;const c=T.CAST[i];if(!c)return;const k=this.sec.active[i-1]&&this.sec.active[i];/* night 1 bulletin gives sign 0 */
  if(k&&!S.known.includes(k)){S.known.push(k);this.note(T.SIGNS[k].note)}if(i==2)this.note('Rumour: '+T.SIGNS[this.sec.rumour].note);if(i==3){this.note('Radio: they took back the thing about '+T.SIGNS[this.sec.rumour].t.toLowerCase()+'. Sort of.')}if(i==4)this.note("The soldiers' phrase: '"+this.sec.phrase[0]+"'")}
 castText(){const i=this.S.night-1,c=T.CAST[i];if(!c)return'(Snow.)';const k=this.sec.active[i];let s=c[0].replace('{phrase}',this.sec.phrase[0]);if(k)s+='|'+T.SIGNS[k].cast;s+='|'+W.WEATHER[i];if(i==2)s+='|'+T.RUMOUR.replace('{t}',T.SIGNS[this.sec.rumour].t);if(i==3)s+='|'+T.RETRACT.replace('{t}',T.SIGNS[this.sec.rumour].t);return s+'|'+c[1]}
 // ---- the last night
 finale(){const S=this.S;if(S.phase=='final')return;S.phase='final';this.fx('dawn');this.later(10,()=>{if(S.over)return;S.door.front={kind:'soldier',id:'soldier',since:this.now,asked:[]};this.sec.front={kind:'soldier',real:true};this.knock('front','soldier')});this.touch()}
 end(id){const S=this.S;if(S.over)return;const H=this.inside().filter(g=>!g._l);const E=T.END[id];const nm=i=>H[i%Math.max(1,H.length)]?this.name(H[i%H.length]):'someone';
  const x=H.length?H.slice().sort((a,b)=>b.trust-a.trust)[0]:null;const y=H.find(g=>g!=x)||x;
  const l=E.l.map(s=>s.replaceAll('{x}',x?this.name(x):'someone').replaceAll('{y}',y?this.name(y):'someone'));const after=['vouch','return'].includes(id)?H.map(g=>[this.name(g),P[g.id].out]):[];
  const truth=[...Object.values(S.guests)].map(g=>({n:this.name(g),id:g.id,l:g._l,f:g.in?'stayed':g.fate||'gone'}));
  S.over={id,t:E.t,a:id=='vouch'&&x?x.id:E.a,l,after,truth};this.fx('end');this.touch()}
 leaveHouse(){const H=this.inside().filter(g=>!g._l),L=this.inside().filter(g=>g._l);if(L.length>=3&&L.length>H.length)this.end('full');else if(H.length>=3&&this.sec.shotHuman<2)this.end('vouch');else this.end('temp')}
 // ---- conversations: anyone nearby can join, anyone can answer
 conv(k,text,opts,o={}){const c=this.S.conv[k]||(this.S.conv[k]={ps:[],n:0});c.text=text;c.opts=opts;c.n++;c.face=o.face||'t';c.who=o.who||c.who||null;c.fx=o.fx||null;this.touch();return c}
 bye(pid,k){const c=this.S.conv[k];if(!c)return;c.ps=c.ps.filter(p=>p!=pid);if(!c.ps.length)delete this.S.conv[k];this.touch()}
 talk(pid,k){const S=this.S;if(S.over||S.phase=='sleep')return;for(const o in S.conv)if(o!=k)this.bye(pid,o);const c=S.conv[k];if(c){if(!c.ps.includes(pid))c.ps.push(pid);this.touch();return}
  const ok=this.open(pid,k);if(ok&&S.conv[k])S.conv[k].ps.push(pid)}
 O(k,t){return{k,t}}
 open(pid,k){const S=this.S;
  if(k=='front'||k=='back')return this.doorConv(k,null,true);
  if(k=='tv'){if(S.tvline){const l=S.tvline;S.tvline=null;this.conv(k,l,[this.O('x','(Turn it off.)')],{who:'tv'});return 1}this.conv(k,this.castText(),[this.O('x','(Leave it on.)')],{who:'tv'});if(S.night==1&&!S.known.length){const s=this.sec.active[0];S.known.push(s);this.note(T.SIGNS[s].note)}S.tv=S.night==1?1:S.tv;this.watch();return 1}
  if(k=='phone'){if(!S.ring){this.conv(k,'(No tone. If you listen for long enough, somebody else is listening too.)',[this.O('x','(Hang up.)')],{who:'phone'});return 1}S.ring=0;const L=this.inside().filter(g=>g._l);const x=L.length&&this.rnd()<.75?this.pick(L):this.inside().length?this.pick(this.inside()):null;let t=x&&S.night>1&&this.rnd()<.45?T.PHONE[1].replaceAll('{x}',this.name(x)):this.pick(T.PHONE.slice(2));const cl=this.call();if(cl){const[who,n,c]=cl;this.note('The phone. '+who+': '+c[0]);this.conv(k,c[0],[...c[1].map((t,i)=>this.O('call'+i,t)),this.O('x','(Hang up.)')],{who:'phone'});this.sec.onl=c;return 1}this.note('The phone: '+t.replace(/\|/g,' '));this.conv(k,t,[this.O('x','(Hang up.)')],{who:'phone'});return 1}
  if(k=='inner'){const n=Math.min(5,S.night);const o=[this.O('listen','(Put your ear to it.)')];if(n>=3)o.push(this.O('who','Who are you?'),this.O('pry','(Pull out the nails.)'));o.push(this.O('x','(Step away.)'));this.conv(k,(n==1?"(A door, nailed shut. Somebody's carved into it, deep, over and over: DON'T OPEN IT.)|(It's in the front wall of the house. There can't be a room behind it.)":T.INNER[n][0]),o,{who:'inner'});S.innerk=0;return 1}
  if(k=='letter'){const t=W.PAPERS[Math.min(4,S.night-1)];if(S.night>1)this.note('On the hall table: '+t.split('|')[S.night==3?0:0]+' '+(t.split('|')[1]||''));this.conv(k,t,[this.O('x','(Put it back.)')],{who:'look'});return 1}
  if(k=='mirror'||T.LOOK[k]){const a=T.LOOK[k];const i=k=='mirror'?(S.night>=4?2:S.night>=2?1:0):k=='photo'?(S.night>=4?2:S.night>=2?1:0):k=='letter'?(S.night>=3?1:0):k=='wardrobe'?(S.night>=3?1:0):0;this.conv(k,a[Math.min(i,a.length-1)],[this.O('x','(Leave it.)')],{who:'look'});return 1}
  if(k=='bed'){if(S.phase!='late'){this.conv(k,S.phase=='day'?"It's daytime. You lie down for a moment, to see if you're tired. You aren't. You never are.":T.LOOK.bedlook[0],[this.O('x','(Get up.)')],{who:'look'});return 1}this.act(pid,'sleep');return 0}
  if(k=='switch'){if(S.phase!='day')return 0;this.conv(k,S.tv?"The porch light. If you turn it on, they'll come.":"The porch light. If you turn it on, they'll come.|(Nobody's watched the morning bulletin yet.)",[this.O('dusk','(Turn on the porch light. Begin the night.)'),this.O('x','(Not yet.)')],{who:'look'});return 1}
  if(k[0]=='@'){const q=S.players[k.slice(1)];if(!q||q.id==pid)return 0;this.conv(k,q.name+' is standing very close to you.',[this.O('p_temp','(Take their temperature.)'),this.O('p_photo','(Take their picture.)'),this.O('p_nails','(Look at their hands.)'),this.O('x','(Leave them be.)')],{who:'look'});return 1}
  const g=S.guests[k];if(!g||!g.in)return 0;if(g.path.length&&!g.ev){this.say(g,'One moment. I\'m just finding my place.');return 0}return this.guestConv(g)}
 guestConv(g,text,face){const S=this.S,p=P[g.id],k=g.k;
  if(g.pose=='lie'){this.conv(k,text||'(Asleep. On their back, hands folded, like somebody told them that\'s how it\'s done.)',[...(g.res.sleep===undefined?[this.O('e_sleep','(Listen to them breathe.)')]:[]),this.O('bagq','(Look in their bag while they sleep.)'),this.O('wake','(Wake them.)'),this.O('x','(Let them sleep.)')],{who:g.id,face:'c'});return 1}
  if(g.ev&&T.EV[g.ev]){const e=T.EV[g.ev];const o=e.o.map((t,i)=>this.O('ev'+i,t)).filter(o=>o.k=='ev2'||!g.asked.includes(g.ev+o.k));if(!o.some(q=>q.k=='ev2'))o.push(this.O('x','(Step back.)'));this.conv(k,text||e.who,o,{who:g.id,face:face||(g.pose=='back'?'k':'n')});return 1}
  if(g.known){this.conv(k,text||(g.deal?'I said I\'d be good.':'You know what I am. What are you going to do about it?'),this.openOpts(g),{who:g.id,face:face||'n'});return 1}
  const o=[];p.i.forEach((q,i)=>{if(!g.asked.includes('i'+i))o.push(this.O('i'+i,q[0]))});if(!g.asked.includes('m0'))o.push(this.O('m0',W.APRIL_Q));else if(!g.asked.includes('m1'))o.push(this.O('m1',W.DOWN_Q));p.q.forEach((q,i)=>{if(!g.asked.includes('q'+i)&&o.length<4)o.push(this.O('q'+i,q[0]))});
  T.PRESS.forEach((q,i)=>{if(!g.asked.includes('z'+i)&&o.length<3)o.push(this.O('z'+i,q[0]))});o.push(this.O('exam','Let me look at you.'));if(g.gift&&!g.asked.includes('gift')&&S.phase!='sleep')o.push(this.O('gift','Do you have anything that would help us?'));o.push(this.O('evict','You have to leave.'));o.push(this.O('x','(Walk away.)'));
  this.conv(k,text||this.greet(g),o,{who:g.id,face:face||'n'});return 1}
 greet(g){const t=g.trust;if(t<18)return this.pick(['(They look at the wall beside your head.)','What is it now?','(They\'ve moved their bag to the other side, away from you.)']);if(t<45)return this.pick(['Yes?','Have I done something?','Is it about last night?']);return this.pick(['Hello again.','You\'re up. Good. I don\'t like it when it\'s quiet.','Did you sleep? You look the same as you did yesterday. Exactly the same.','It\'s a nice house. Have you always lived here?','Everyone all right?'])}
 doorConv(d,text,first){const S=this.S,v=S.door[d],w=this.sec[d];
  if(!v){if(d=='front'&&S.phase=='day'){return this.open(null,'switch')&&0}this.conv(d,d=='front'?this.pick(['(The porch. The path. The gate. Nobody.)','(Nobody. The gate is open. You\'re nearly sure that it was shut.)','(Nobody. There\'s a mark on the glass, on the outside, at the height of your eye.)']):'(The yard. The washing line. Somebody\'s washing.)',[this.O('x','(Step back.)')],{who:'none',face:'none'});return 1}
  if(v.kind=='child'){this.conv(d,text||T.CHILD[v.l],[this.O('c_who','Whose child are you?'),this.O('c_open','(Open the back door.)'),this.O('c_no','(Don\'t answer.)')],{who:'child',face:'none'});return 1}
  if(v.kind=='player'){const p=S.players[v.id];this.conv(d,text||"(It's "+(p?p.name:'them')+". Standing on the path, looking at the house, as if trying to remember which one it is.)",[this.O('p_in','Let them in.'),this.O('turn','(Leave them out there.)')],{who:'player:'+v.id});return 1}
  if(v.kind=='landlord'){const l=T.LANDLORD[S.night]||T.LANDLORD[2];const o=[];if(!v.asked.length)o.push(this.O('l_ask','What rent?'));else{const H=this.inside();H.slice(0,5).forEach(g=>o.push(this.O('l_give:'+g.k,'Take '+this.name(g)+'.')));o.push(this.O('l_pay','(Offer him food. 4)'),this.O('l_lie',"There's nobody here."),this.O('l_no','No.'));if(S.gun&&S.ammo>0)o.push(this.O('l_shoot','(Fire through the door.)'))}if(!v.asked.length)o.push(this.O('x','(Step back from the door.)'));this.conv(d,text||l.open,o,{who:'landlord',face:first?'n':'t'});return 1}
  if(v.kind=='soldier'){const o=[];if(!v.asked.includes('ph'))o.push(this.O('s_ph',"What's the phrase?"));if(!v.asked.includes('who'))o.push(this.O('s_who','Take the mask off.'));o.push(this.O('s_open','(Open the door.)'),this.O('s_no',"(Don't open it.)"));this.conv(d,text||(w.real?"Army. Convoy's at the end of the road. We're clearing the street. How many inside?":"Army. Good evening. We are here for all of you. Would you open the door?"),o,{who:'soldier',face:'n'});return 1}
  if(w.g&&w.g.known){this.conv(d,text||'Well? Can I come in?',[this.O('turn','(Keep it shut.)'),this.O('in',this.freeSpot()<0?'(There\'s no room left.)':'(Let it in anyway.)')],{who:w.g.id,face:'n'});return 1}
  const g=w.g,p=P[g.id];const o=[];p.q.forEach((q,i)=>{if(!g.asked.includes('q'+i))o.push(this.O('q'+i,q[0]))});if(v.kind=='double'&&!g.asked.includes('dbl'))o.unshift(this.O('dbl',"You're already inside."));if(g.res.breath===undefined)o.push(this.O('e_breath','Come closer to the glass.'));o.push(this.O('in',this.freeSpot()<0?'(There\'s no room left.)':'(Let them in.)'),this.O('turn','Go away.'),this.O('x','(Step back from the door.)'));
  this.conv(d,text||(v.kind=='double'?'('+p.n+'. The same coat, the same face. The one you let in.)|Please. Whatever\'s in there with you, it isn\'t me.':p.knock),o,{who:g.id,face:first?'n':'t'});return 1}
 opt(pid,k,i,n){const S=this.S,c=S.conv[k];if(!c||!c.ps.includes(pid)||c.n!=n||S.over)return;const o=c.opts[i];if(!o)return;const q=o.k;if(q=='x'){this.bye(pid,k);return}if(k=='phone'&&/^call\d$/.test(q)){const l=this.sec.onl;if(!l){this.bye(pid,k);return}this.note('They said: '+l[2][+q[4]]);this.conv(k,l[2][+q[4]],[this.O('x','(They hang up.)')],{who:'phone'});return}const end=()=>{delete S.conv[k];this.touch()};
  const g=S.guests[k];const pl=S.players[pid];
  if(k=='switch'){end();if(q=='dusk'){this.fx('dusk',{n:S.night});this.planNight()}return}
  if(k=='inner'){if(q=='listen'){this.conv(k,this.pick(["(Breathing. More than one. One of them stops when you do.)","(Somebody on the other side has got their ear against it, too.)","(Five notes, hummed. The same five, falling.)"]),c.opts.filter(x=>x.k!='listen'));return}
   if(q=='who'){this.conv(k,S.night==3?"'I'm not going to tell you that,' he says. 'You'd only start using it.'":"'We live here,' he says.",c.opts.filter(x=>x.k!='who'));this.note('Behind the nailed door: \'We live here.\'');return}
   if(q=='pry'){this.conv(k,"(The nails are on your side.|Whoever is in there didn't lock you out. Somebody locked them in. You're almost sure you'd remember.)",[this.O('pry2','(Open it.)'),this.O('x',"(Don't open it.)")]);return}
   if(q=='pry2'){end();S.doorOpen.inner=1;this.fx('door',{d:'inner',open:1});const H=this.inside().filter(g=>!g._l);const go=S.phase=='final'&&S.door.front&&this.sec.front.real&&H.length>=3&&this.sec.shotHuman<2;S.phase='open';this.later(4,()=>this.end(go?'return':'family'))}return}
  if(k[0]=='@'){const t=S.players[k.slice(1)];const w=q.slice(2);if((w=='temp'||w=='photo')&&S.batt<=0){this.conv(k,'(The batteries are dead.)',[this.O('x','(Leave them be.)')]);return}if(w!='nails')S.batt--;const s=T.SELF[w].replaceAll('{p}',t.name).replaceAll('{r}',ROOMT);this.note(s);this.fx('exam',{ps:c.ps,e:w,v:1,a:t.av,self:1,x:s});this.conv(k,s,[this.O('x','(Say nothing about it.)')]);return}
  if(k=='front'||k=='back')return this.doorOpt(pid,k,q,c,end);
  if(!g)return end();const p=P[g.id];
  if(/^[iqzm]\d$/.test(q)){const z=T.PRESS[+q[1]],dn=k=>{const a=W.DOWN[k];return a[(g.id.charCodeAt(0)*7+g.id.charCodeAt(1)*3+g.id.length)%a.length]},a=q=='m0'?['',...(W.APRIL[g.id]||['No. Nobody.','I did.'])]:q=='m1'?['',dn(0),dn(1)]:q[0]=='z'?[z[0],this.pick(z[1]),this.pick(z[2])]:(q[0]=='i'?p.i:p.q)[+q[1]];g.asked.push(q);const again=g.said[q];if(g._l&&!g.known&&g.asks>=5&&g.days.length>=2){g.asks++;return this.guestConv(g,this.openUp(g,k,1),'n')}
   g.trust+=again?-3:2;const t=this.answer(g,q[0]=='z'?q+g.asks:q,a);if(g.asks==5&&g.days.length<2)this.note("You've asked "+p.n+" a lot of questions. Ask the same ones tomorrow. See if the answers change.");return this.guestConv(g,t,'t')}
  if(q.startsWith('k_')){const w=q.slice(2);if(w=='stay'){g.deal=this.rnd()<.5?'keeps':'lies';g.trust=99;for(const o of this.inside())if(o!=g&&!o._l)o.trust-=15;return this.guestConv(g,T.OPENQ.stay[1][0],'n')}g.asked.push(q);let t;if(w=='who'){const L=this.inside().filter(o=>o!=g&&o._l&&!o.known),H=this.inside().filter(o=>o!=g&&!o._l);const x=L.length&&this.rnd()<.8?this.pick(L):H.length&&this.rnd()<.4?this.pick(H):null;t=x?this.pick(T.OPENWHO).replaceAll('{x}',this.name(x)):T.OPENNONE;if(x)this.note(p.n+' said '+this.name(x)+' is one too. It might be lying.')}else t=this.pick(T.OPENQ[w][1]);return this.guestConv(g,t,'t')}
  if(q=='exam'){const os=Object.keys(T.ASK).filter(e=>g.res[e]===undefined).map(e=>this.O('e_'+e,T.ASK[e]));os.push(this.O('back','Never mind.'));this.conv(k,g.trust<12?p.no:this.pick(['...All right.','If you think it\'ll help.','Do I have to?','Everyone has to, is that it?']),g.trust<12&&S.gun!=pid?[this.O('back','Fine.')]:os,{who:g.id,face:'s'});return}
  if(q=='back')return this.guestConv(g);
  if(q.startsWith('e_')){const e=q.slice(2);const bat=['eyes','temp','photo'].includes(e);if(bat&&S.batt<=0){this.conv(k,'(The batteries are dead.)',[this.O('back','...')]);return}const cost={teeth:12,nails:7,eyes:10,temp:9,photo:13,bag:20,sleep:0}[e]*(p.t=='hostile'?1.5:p.t=='eager'?.6:1);if(e!='sleep'){if(g.trust<12&&S.gun!=pid){return this.guestConv(g,p.no,'f')}g.trust-=cost;if(bat)S.batt--}
   const v=g._s[e];g.res[e]=v;const txt=this.read(g,e);this.note(p.n+' / '+T.SIGNS[e].t+': '+txt.replace(/\|/g,' '));this.fx('exam',{ps:c.ps,e,v,a:g.id,x:txt});const os=e=='sleep'?[this.O('back','(Step back.)')]:[this.O('exam','Something else.'),this.O('back','Thank you.')];this.conv(k,'('+txt+')',os,{who:g.id,face:e=='teeth'?'m':e=='sleep'?'c':'n'});return}
  if(q=='bagq'){const v=g._s.bag,bt=this.read(g,'bag');g.res.bag=v;if(this.rnd()<.22){g.pose='stand';g.pos=[...SPOTS[g.spot].p];g.trust-=30;this.note(p.n+' caught you in their bag. '+bt);return this.guestConv(g,'(You\'ve got your hand in the bag when you notice that the bed\'s empty.)|Did you find what you wanted?','n')}this.note(p.n+' / Belongings: '+bt);this.fx('exam',{ps:c.ps,e:'bag',v,a:g.id});return this.guestConv(g,'('+bt+')')}
  if(q=='wake'){g.pose='stand';g.pos=[...SPOTS[g.spot].p];g.trust-=6;return this.guestConv(g,g._l?'(The eyes are open before you\'ve touched them.) Is it time?':'What? What is it? Is it in here?','f')}
  if(q=='gift'){if(g.trust<34){g.asked.push('gift');return this.guestConv(g,this.pick(['For you? No.','I had something. I don\'t think I do any more.','Ask me again when you\'ve stopped looking at me like that.']))}g.gift=false;const[w,n,l]=p.g;const m={food:'food',battery:'batt',medicine:'med',ammo:'ammo'}[w];S[m]+=n;this.fx('gift',{w,n});return this.guestConv(g,l+'|(+'+n+' '+w+')','n')}
  if(q=='evict'){this.conv(k,g._l?"But I've only just got the hang of it.":this.pick(["Out there? You've seen what's out there.","You let me in. You LET me in.","Please. I'll sleep in the hall. I'll sleep standing up."]),[this.O('evict2','(Open the front door.)'),this.O('back','(Let them stay.)')],{who:g.id,face:'f'});return}
  if(q=='evict2'){end();g.in=false;g.fate='sent out';if(!g._l)this.sec.turned.push(p.n);this.fx('door',{d:'front',open:1});S.doorOpen.front=1;this.later(3,()=>{S.doorOpen.front=0;this.fx('door',{d:'front',open:0});this.touch()});for(const o of this.inside())o.trust-=8;this.touch();return}
  if(q.startsWith('ev')){const e=T.EV[g.ev];if(!e)return end();const i=+q[2];if(i<2)g.asked.push(g.ev+q);if(i==0)return this.guestConv(g,g._l?e.l:e.h,'t');if(i==1||g.ev=='all'){const yes=g.trust>38||S.gun==pid||g.ev=='all';if(yes){if(g.ev=='eat')S.food+=1;const was=g.ev;if(was=='all'){for(const o of this.inside())if(o.ev=='all'){if(S.phase=='late'){o.ev=null;this.lieDown(o)}else this.home(o)}}else if(S.phase=='late'){g.ev=null;this.lieDown(g)}else this.home(g);this.conv(k,e.give,[this.O('x','(Let them go.)')],{who:g.id,face:'n'});return}return this.guestConv(g,e.keep,'n')}
   end();return}}
 doorOpt(pid,k,q,c,end){const S=this.S,v=S.door[k],w=this.sec[k];if(!v)return end();
  if(v.kind=='child'){if(q=='c_who')return this.doorConv(k,this.pick(['Yours.','The lady who was here before.','I don\'t know. I was hoping you\'d say.']));end();S.door.back=null;if(q=='c_open'){S.doorOpen.back=1;this.fx('door',{d:'back',open:1});this.later(2.6,()=>{S.doorOpen.back=0;this.fx('door',{d:'back',open:0});this.touch()});this.note("There was nobody at the back door. Something small went past your leg. You didn't hear it leave.");this.fx('say',{n:'',text:"(There's nobody there. Something small and wet goes past your leg, into the house.)",to:pid});S.food=Math.max(0,S.food-1);this.later(20,()=>{S.power=false;this.fx('power',{on:false,giggle:1});this.touch()})}return this.touch()}
  if(v.kind=='player'){if(q=='turn'){end();return this.gone(k,'turn')}end();const p=S.players[v.id];if(p){p.hp=1;p.out=false;p.tp=[5.6,0,7.2];this.fx('back',{id:p.id})}S.door.front=null;S.doorOpen.front=1;this.fx('door',{d:'front',open:1});this.later(3,()=>{S.doorOpen.front=0;this.touch()});this.nextKnock(18);return this.touch()}
  if(v.kind=='landlord'){const done=(t)=>{this.conv(k,t,[this.O('x','(Step back.)')],{who:'landlord',face:'t'});S.door.front=null;this.nextKnock(24)};
   if(q=='l_ask'){v.asked.push(1);return this.doorConv(k,(T.LANDLORD[S.night]||T.LANDLORD[2]).a)}
   if(q.startsWith('l_give')){const g=S.guests[q.split(':')[1]];if(!g)return;g.in=false;g.fate='given';if(!g._l)this.sec.shotHuman+=.5;S.food+=4;S.batt+=2;for(const o of this.inside())o.trust-=15;this.fx('ll');return done(T.LL.give.replaceAll('{x}',this.name(g)))}
   if(q=='l_pay'){if(S.food<4)return this.doorConv(k,'(He looks at what you\'ve got.) Oh, dear. No.');S.food-=4;return done(T.LL.pay)}
   if(q=='l_lie'){S.batt=Math.max(0,S.batt-3);return done(T.LL.lie.replaceAll('{n}',this.inside().length))}
   if(q=='l_no'){S.power=false;this.fx('power',{on:false});S.food=Math.max(0,S.food-2);for(const o of this.inside())o.trust+=14;return done(T.LL.no)}
   if(q=='l_shoot'){S.ammo--;this.fx('blast',{pos:POI.front});S.power=false;this.fx('power',{on:false});for(const o of this.inside())o.trust+=8;return done(T.LL.shoot)}return}
  if(v.kind=='soldier'){if(q=='s_ph'){v.asked.push('ph');return this.doorConv(k,"'"+this.sec.phrase[w.real?0:1]+"'.")}if(q=='s_who'){v.asked.push('who');return this.doorConv(k,w.real?"No, sir. Not for anyone. Not since the last street.":"I don't think you'd like that. I don't think I've done it yet.")}
   if(q=='s_open'){end();S.doorOpen.front=1;this.fx('door',{d:'front',open:1});S.phase='open';this.later(2.5,()=>w.real?this.leaveHouse():this.end('falseconvoy'));return}
   if(q=='s_no'){end();if(w.real){S.phase='open';S.door.front=null;this.later(2,()=>this.end('home'))}else{S.door.front=null;this.fx('steps',{d:'front'});this.note('They went away without arguing. Soldiers would have argued.');this.nextKnock(12)}return}return}
  const g=w.g,p=P[g.id];
  if(/^q\d$/.test(q)){const a=p.q[+q[1]];g.asked.push(q);if(v.kind=='stranger'&&w.show&&g.asked.filter(x=>/^q/.test(x)).length>=2){g.known=1;return this.doorConv(k,this.openUp(g,'front',1))}return this.doorConv(k,this.answer(g,q,a,1))}
  if(q=='dbl'){g.asked.push('dbl');return this.doorConv(k,g._l?"Yes. I know. I'd like to swap.":"No. No, that's not me. Ask it something. Ask it anything I told you out here.")}
  if(q=='e_breath'){const b=g._s.breath,bt=this.read(g,'breath');g.res.breath=b;this.note(p.n+' / Breath: '+bt);this.fx('exam',{ps:c.ps,e:'breath',v:b,a:g.id});return this.doorConv(k,'('+bt+')')}
  if(q=='turn'){this.fx('say',{n:p.n,a:g.id,v:p.v,text:g._l?this.pick(['That\'s all right. I\'ll try the back.','Another time, then.','(They keep smiling. They go backwards down the path.)']):this.pick(['You\'re a person. I can hear you\'re a person. How can you —','I\'ll stand on the porch. Just let me stand on the porch.','God forgive you.']),door:1,ps:c.ps});end();return this.gone(k,'turn')}
  if(q=='in'){if(this.freeSpot()<0)return this.doorConv(k,'(Every bed is taken. Somebody would have to go.)');end();S.door.front=null;this.admit(g,k);this.nextKnock(22+this.rnd()*14);return}}
 // ---- things players do
 act(pid,a,x){const S=this.S,p=S.players[pid];if(!p||S.over)return;
  switch(a){case'talk':this.talk(pid,x);break;case'opt':this.opt(pid,x.k,x.i,x.n);break;case'bye':this.bye(pid,x);break;
  case'gun':if(S.gun==pid)S.gun=null;else if(!S.gun&&p.hp>0)S.gun=pid;this.fx('gun');this.touch();break;
  case'fire':this.fire(pid,x);break;
  case'fuse':if(!S.power){S.power=true;this.fx('power',{on:true});const c=this.inside().filter(g=>!g.ev&&!g.path.length&&g.pose!='lie');if(c.length&&this.rnd()<.6){const g=this.pick(c);const y=p.yaw;g.pos=[p.pos[0]+Math.sin(y)*.0+.9,0,Math.min(7.4,p.pos[2]+.9)];g.pose='stand';this.later(1.4,()=>{this.say(g,this.pick(['Oh, good. I was holding my breath.','You found it. I\'d been standing right here.','That\'s better. I could see you fine before.']),pid);this.later(4,()=>this.home(g))})}this.touch()}break;
  case'sleep':if(S.phase=='late'&&p.hp>0){p.bed=!p.bed;this.touch();if(this.alive().every(q=>q.bed))this.later(1.5,()=>{if(S.phase=='late'&&this.alive().every(q=>q.bed))this.sleep()})}break;
  case'wall':if(p.hp<=0)this.fx('knockat',{pos:x});break;}}
 fire(pid,x){const S=this.S,p=S.players[pid];if(S.gun!=pid)return;if(S.ammo<=0){this.fx('click',{pos:p.pos});return}S.ammo--;this.fx('blast',{pos:p.pos,by:pid});const g=x&&S.guests[x];if(g&&g.in){g.in=false;g.fate='shot';g.pose='dead';delete S.conv[g.k];S.bodies.push({id:g.id,k:g._l?'plaster':'blood',pos:[g.pos[0],g.pos[1]>1.6?UP:0,g.pos[2]]});if(!g._l){this.sec.shotHuman++;this.note(this.name(g)+' was a person.')}else this.note(this.name(g)+' was full of plaster, and wallpaper, and a small dry birdcage where the lungs would go.');for(const o of this.inside()){o.trust-=g._l?6:26;}
    this.later(1.2,()=>this.fx('say',{n:'',text:g._l?'(It doesn\'t bleed. It crumbles. Under the skin there\'s plaster, and under the plaster there\'s wallpaper. You know the pattern.)':'(It\'s red. It\'s so red, and it\'s warm. It keeps on being warm.)',to:pid}))}this.touch()}
 input(pid,d){const p=this.S.players[pid];if(!p)return;p.pos=d.p;p.yaw=d.y;p.pitch=d.t;p.light=d.l;p.aim=d.a||null;p.peep=d.e||null}
 // ---- time
 tick(dt){this.now+=dt;const S=this.S;for(let i=0;i<this.timers.length;i++){const t=this.timers[i];if(t.t<=this.now){this.timers.splice(i--,1);t.f()}}
  for(const g of this.inside()){this.gaze(g,dt);if(g.show&&!g.known&&!S.conv[g.k]&&!g.path.length){const q=S.players[g.foc];if(q&&dist(q.pos,g.pos)<3.4&&roomOf(q.pos)==roomOf(g.pos)&&!Object.values(S.conv).some(c=>c.ps.includes(q.id))){g.show=0;const t=this.openUp(g,g.k,1);this.guestConv(g,t,'n');S.conv[g.k].ps.push(q.id)}}if(g.op&&!S.conv[g.k]&&this.now-g.opt>9){g.op=null;this.touch()}if(g.path.length&&!S.conv[g.k]){let step=dt*1.05*this.fast;while(step>0&&g.path.length){const t=g.path[0],d=Math.hypot(t[0]-g.pos[0],t[1]-g.pos[1],t[2]-g.pos[2]);if(d<=step){g.pos=[...t];g.path.shift();step-=d}else{const k=step/d;for(let i=0;i<3;i++)g.pos[i]+=(t[i]-g.pos[i])*k;step=0}}this.moved=true;if(!g.path.length){g.pose='stand';const f=g.then;g.then=null;if(f)f();this.touch()}}
   // held at gunpoint
   const h=S.players[S.gun];if(h&&h.aim==g.k&&dist(h.pos,g.pos)<7){g.held=(g.held||0)+dt;if(g.held>.8&&!g.pled){g.pled=true;g.trust-=25;g.face='f';this.say(g,P[g.id].plea);const o=this.alive().filter(q=>q!=h).sort((a,b)=>dist(a.pos,g.pos)-dist(b.pos,g.pos))[0];if(o)this.later(6,()=>{if(g.in)this.say(g,this.pick(T.BEG).replaceAll('{p}',o.name))});this.later(25,()=>{g.pled=false;g.face='n';this.touch()});this.touch()}}else g.held=0;
   // the one who moves when you look away
   if(g.ev=='dontlook'&&!g.path.length&&!S.conv[g.k]){let near=null,nd=1e9,seen=false;for(const q of this.alive()){const d=dist(q.pos,g.pos);if(Math.abs(q.pos[1]-g.pos[1])<1.5){if(d<nd){nd=d;near=q}const a=Math.atan2(-(g.pos[0]-q.pos[0]),-(g.pos[2]-q.pos[2]));let da=Math.abs(((a-q.yaw+Math.PI*3)%(Math.PI*2))-Math.PI);if(d<12&&da<.95)seen=true}}
    if(seen){g.seenT=(g.seenT||0)+dt;g.un=0;if(g.seenT>3&&!g.told){g.told=1;this.say(g,'Please stop looking at me.')}}else if(near){g.un=(g.un||0)+dt;if(g.un>1.1&&nd>1.5){g.un=0;const r=route(g.pos,near.pos);let go=Math.min(2.6,nd-1.2);let pos=[...g.pos];for(const t of r){const d=Math.hypot(t[0]-pos[0],t[1]-pos[1],t[2]-pos[2]);if(d<=go){pos=[...t];go-=d}else{const k=go/d;pos=pos.map((v,i)=>v+(t[i]-v)*k);break}}g.pos=pos;this.fx('skitter',{pos});this.moved=true;this.touch()}}}}
 }
 // what clients are allowed to know (no secrets)
 // who they're looking at. decided once, for the whole house: if they're facing you, they aren't facing your friend
 gaze(g,dt){const S=this.S,c=S.conv[g.k],F=q=>S.players[q]&&!S.players[q].out&&Math.abs(S.players[q].pos[1]-g.pos[1])<1.3?Math.hypot(S.players[q].pos[0]-g.pos[0],S.players[q].pos[2]-g.pos[2]):99;let best=null,bd=6;for(const q in S.players){const d=F(q)-(q==g.foc?.6:0);if(d<bd){bd=d;best=q}}
  const h=g.hd=g.hd||{m:'rest',t:5+Math.random()*12,a:0};h.t-=dt;if(c&&c.ps.length){g.foc=c.ps[0];h.m='rest';h.t=6;return}if(h.m!='snap')g.foc=best;const n=best?F(best):99;
  if(h.m=='rest'){if(h.t<0){h.m='away';h.a=(Math.random()<.5?-1:1)*(.7+Math.random()*.6);h.t=5+Math.random()*7}}else if(h.m=='away'){if(h.t<0||(n<1.5&&h.t<5)){const near=Object.keys(S.players).filter(q=>F(q)<4.5&&roomOf(S.players[q].pos)==roomOf(g.pos));if(near.length&&Math.random()<.6){g.foc=near[Math.random()*near.length|0];h.m='snap';h.t=3.4}else{h.m='rest';h.t=10+Math.random()*20}}}else if(h.t<0){h.m='rest';h.t=14+Math.random()*26}}
 view(){const S=this.S;const g={};for(const k in S.guests){const o=S.guests[k];if(!o.in)continue;g[k]={k,id:o.id,pos:o.pos.map(v=>+v.toFixed(2)),pose:o.pose,ev:o.ev,face:o.face,rot:o.rot,spot:o.spot,foc:o.foc||null,op:o.op,known:o.known,hm:o.hd?o.hd.m:'rest',ha:o.hd?+o.hd.a.toFixed(2):0,mv:o.path.length?1:0,vs:[o._s.teeth,o._s.eyes],_e:S.phase=='late'&&o.pose=='lie'&&o._s.sleep>1?1:0}}
  return{night:S.night,phase:S.phase,power:S.power,food:S.food,med:S.med,ammo:S.ammo,batt:S.batt,known:S.known,notes:S.notes.slice(-60),guests:g,door:{front:S.door.front&&{kind:S.door.front.kind,id:S.door.front.id,op:this.sec.front&&this.sec.front.g?this.sec.front.g.op:null,vs:this.sec.front&&this.sec.front.g?[this.sec.front.g._s.teeth,this.sec.front.g._s.eyes]:[1,1]},back:S.door.back&&{kind:S.door.back.kind}},conv:S.conv,face:S.face,yard:S.yard,yardId:S.yardId,ring:S.ring,tv:S.tv,tvline:S.tvline?1:0,gun:S.gun,over:S.over,doorOpen:S.doorOpen,bodies:S.bodies,innerk:S.innerk,players:Object.fromEntries(Object.values(S.players).map(p=>[p.id,{id:p.id,name:p.name,av:p.av,hp:p.hp,bed:p.bed,out:p.out,pos:p.pos.map(q=>+q.toFixed(2)),yaw:+p.yaw.toFixed(2),pitch:+p.pitch.toFixed(2),light:p.light?1:0}]))}}
}
