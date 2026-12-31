// The house's memory: every rule of the game, run on the host only. No drawing in here, so it can be tested without a browser.
import P,{IDS} from './people.js';
import * as T from './script.js';
import * as W from './world.js';
import * as E from './events.js';
import {WIN,ENDS,NELLEND,MINX,COAT,NTALK} from './visits.js';
import {SPOTS,SEAT,POI,ROOMS,UP} from './house.js';
export const ROOMT=11.5; // the cellar
export const NIGHTS=14;
// fourteen nights, seven chapters: what's outside, what's on the hall table, what's behind the nailed door
export const stage=(n,d)=>Math.min(7,Math.ceil((n+(d?1:0))/2));
// which morning the news has a new sign, and which one it is
const SIGNDAY={1:0,2:1,3:2,4:3,5:4,7:5,8:6};
// who knocks. s: a stranger. the rest have an appointment
// g n: Nell. r: the blind one. p: the pale man. o: the coat. c: Mrs. Fenn and the cat. t: Robin. u: mushrooms. f: the church. k: not the Ministry. b: Brother Noon. j: a job
const KNOCKS=[,'w g s s s','s s s','s r p o s','m s n c s','m p t s','u s s','s d s r','m h f s','p s s k','m h b s','s p b s','h s r j','u',''];
const NODES={h0:[5.7,0,7.1],h1:[5.7,0,4.6],h2:[5.5,0,.9],s0:[4.5,0,6.0],s1:[4.5,UP,1.0],l0:[5.7,UP,1.1],l1:[5.7,UP,6.7],v0:[3.6,0,6.7],v1:[2.3,0,6.5],v2:[2.3,0,4.2],k0:[6.8,0,4.5],k1:[7.6,0,4.7],k2:[7.6,0,6.3],k3:[10.0,0,6.4],k4:[7.75,0,3.8],k5:[9.9,0,3.6],a0:[3.6,UP,6.7],a1:[2.2,UP,5.9],b0:[6.8,UP,6.7],b1:[8.1,UP,6.2],o0:[6.8,UP,1.1],o1:[8.1,UP,2.0],t0:[3.6,UP,.75],t1:[2.5,UP,1.1],p0:[5.6,0,9.4]};
const EDGES='p0-h0 h0-h1 h1-h2 h0-s0 s0-s1 s1-l0 l0-l1 h0-v0 v0-v1 v1-v2 h1-k0 k0-k1 k1-k2 k2-k3 k1-k4 k4-k5 l1-a0 a0-a1 l1-b0 b0-b1 l0-o0 o0-o1 l0-t0 t0-t1'.split(' ').map(e=>e.split('-'));
// where somebody stands when they've come in to talk to whoever has that spot
const MEET=[[1.75,0,4.0],[2.3,0,4.2],[8.7,0,6.9],[8.9,0,7.0],[2.4,UP,5.7],[2.4,UP,6.1],[8.1,UP,6.3],[8.3,UP,6.2]];
// five people are the same every time: 0 a person, 1 not. everybody else is decided when you start
const ALWAYS={axel:0,jonas:0,ruth:1,lena:1,viktor:1};
const dist=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*2.5,a[2]-b[2]);
export function roomOf(p){const f=p[1]>1.6?1:0;for(const r of ROOMS)if(r.f==f&&p[0]>=r.x0-.05&&p[0]<=r.x1+.05&&p[2]>=r.z0-.05&&p[2]<=r.z1+.05)return r.id;return -1}
// the kitchen table and its chairs, and the low table by the couch. you go round them
const TABLES=[[7.95,10.0,3.95,5.98,2],[.62,1.38,4.24,5.65,1]],cross=(a,b,t)=>{for(let i=0;i<=20;i++){const x=a[0]+(b[0]-a[0])*i/20,z=a[2]+(b[2]-a[2])*i/20;if(x>t[0]&&x<t[1]&&z>t[2]&&z<t[3])return 1}return 0};
export function route(a,b){const near=p=>{let k=null,d=1e9;for(const n in NODES){const same=roomOf(p)==roomOf(NODES[n])||roomOf(p)<0;const q=dist(p,NODES[n])+(same?0:20);if(q<d){d=q;k=n}}return k};const s=near(a),e=near(b);const from={[s]:null},q=[s];while(q.length){const n=q.shift();if(n==e)break;for(const[x,y]of EDGES){const m=x==n?y:y==n?x:null;if(m&&!(m in from)){from[m]=n;q.push(m)}}}const o=[];for(let n=e;n;n=from[n])o.unshift(NODES[n]);
 if(roomOf(a)==roomOf(b)&&roomOf(a)>=0&&!TABLES.some(t=>t[4]==roomOf(a)&&cross(a,b,t)))return[b];if(roomOf(a)<0&&o.length>1&&o[0]==NODES.p0)o.shift();return[...o,b]}
const S_n=s=>s.S.night,cap=s=>s[0].toUpperCase()+s.slice(1),NUM=['no','one','two','three','four','five','six','seven','eight'];
export class Sim{
 constructor(seed,out,opt={}){this.r=seed>>>0||1;this.out=out||(()=>{});this.fast=opt.fast||1;this.keep=opt.keep||(()=>{});this.dirty=true;this.timers=[];this.now=0;
  if(opt.load){const d=JSON.parse(opt.load);this.r=d.r;this.S=d.S;this.sec=d.sec;this.S.players={};for(const g of this.inside())if(!g.ev&&g.pose!='lie')this.settle(g);this.later(14,()=>{if(this.S.phase=='day')this.pair()});return}
  const ids=this.shuf(IDS.filter(i=>!opt.ids||opt.ids.includes(i)));{const near=18;for(const[a,b]of this.shuf(W.PAIRS.slice()).slice(0,6))for(const w of[a,b]){const i=ids.indexOf(w);if(i<0)continue;ids.splice(i,1);ids.splice(Math.max(0,ids.length-this.ri(near)),0,w)}}
  const sg=['teeth','nails','eyes',...this.shuf(['temp','photo','bag','breath'])];
  this.sec={ids,active:sg,rumour:'sleep',phrase:T.PHRASES[this.ri(T.PHRASES.length)],turned:[],used:[],shotHuman:0,dawn:[]};
  this.sec.ell=this.rnd()<.35?this.pick([6,7,9,11]):0;
  this.S={night:1,phase:'night',power:true,en:2,items:{beer:3,kombucha:1},nums:['clerk','hole'],calls:{},called:{},known:[],notes:[],guests:{},door:{front:null,back:null},conv:{},players:{},face:0,ring:0,tv:0,over:null,doorOpen:{front:0,back:0,inner:0},bodies:[],cat:null,fed:0,red:0,yellow:0,low:0,coffee:0,order:null,orderDay:0};
  this.note('It was dark, and the light was on, and somebody knocked.');this.planNight()}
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
 lives(){return this.inside().filter(g=>!g._l&&g.id!='coat')}
 get max(){const S=this.S;return Math.max(1,Math.min(6,(S.night>=12?4:S.night>=3?3:2)+Math.max(0,Object.keys(S.players).length-1)+(S.coffee>=S.night?1:0)-(S.low==S.night?1:0)))}
 get(i,n=1){this.S.items[i]=(this.S.items[i]||0)+n;this.touch()}
 // kombucha. the whole house, exactly as it is
 save(){const c={r:this.r,S:{...this.S,players:{},conv:{},ring:0,door:{front:null,back:null},doorOpen:{front:0,back:0,inner:0}},sec:{...this.sec,front:null,back:null}};const d=JSON.parse(JSON.stringify(c));for(const g of Object.values(d.S.guests)){g.path=[];g.then=null;g.op=null;g.out=0;if(g.in&&g.spot>=0&&!g.ev&&g.pose!='lie')this.settle(g);if(g.pose=='walk')g.pose='stand'}this.keep(JSON.stringify(d),this.S.night)}
 // ---- players
 join(id,name,av){this.S.players[id]={id,name:name||'Friend',av,hp:2,pos:[5.7,0,5.4+Object.keys(this.S.players).length*.4],yaw:0,pitch:0,light:false,bed:false,aim:null,peep:null,out:false};this.touch()}
 leave(id){delete this.S.players[id];for(const k in this.S.conv)this.bye(id,k);this.touch()}
 // ---- making people
 make(id,opt={}){const p=P[id];const lod=opt.visitor??(this.rnd()<.46);const sg={};const deg=w=>{let r=this.rnd();for(let i=0;i<4;i++){r-=w[i];if(r<0)return i}return 3};
  // a person can look terrible and a Visitor can look fine; only the weight of it leans one way
  for(const k in T.SIGNS){const act=k!='sleep';sg[k]=lod?deg(act?[.12,.36,.34,.18]:[.46,.36,.14,.04]):deg([.48,.36,.13,.03])}
  const A=this.sec.active;if(lod){if(!A.some(k=>sg[k]>1))sg[this.pick(A)]=2+this.ri(2)}else{const bad=Object.keys(sg).filter(k=>sg[k]>1);for(const k of bad.slice(2))sg[k]=1}
  const sv={};for(const k in sg)sv[k]=this.ri(2);sv.odd=this.ri(T.ODD.length);
  if(lod)for(const k of this.shuf([...A]).slice(0,3))sg[k]=Math.max(sg[k],1);
  return{k:opt.k||id,id,trust:{timid:55,hostile:35,eager:70,calm:60}[p.t]+this.ri(12),nights:0,tk:0,pose:'stand',pos:[...POI.porch],path:[],in:false,asked:[],res:{},ev:null,gift:true,spot:-1,face:'n',asks:0,days:[],said:{},op:null,known:0,_k:T.KIND[id]||'gut',_o:lod&&this.rnd()<.36,_l:lod,_s:sg,_v:sv}}
 // what a check shows. It never says what it means.
 read(g,e){const v=g._s[e],p=P[g.id];if(e=='bag')return v==0?p.bag[0]:v==1?p.bag[0]+' '+T.ODD[g._v.odd]:v==2?p.bag[1]:p.bag[1]+' You close it again. It takes two goes.';return T.READ[e][v][g._v[e]].replaceAll('{r}',ROOMT)}
 // the radio runs off a battery, so it works in the dark. by night he reads out who's still coming. he's never wrong. some nights you can't hear all of it
 gerald(){const S=this.S,n=S.night,R=W.GERALD[Math.min(W.GERALD.length,n)-1];if(S.phase!='night')return R[0];
  const L=[...(S.door.front&&S.door.front.kind=='stranger'?[this.sec.front.g]:[]),...this.q.filter(v=>v.kind=='stranger').map(v=>v.g)].filter(Boolean),a=L.length,b=L.filter(g=>!g._l).length,N=i=>NUM[i]||''+i;
  const t=!a?'"Nobody else is expected at your address."':n%3==0?'"At your address, '+N(a)+' still to come that you don\'t know. Of those, the number of people is" —|(It goes to static. When it comes back he\'s on the next house.)':'"At your address, '+N(a)+' still to come that you don\'t know. Of those, '+(b==0?'none are people':b==1?'one is a person':N(b)+' are people')+'."';
  if(a)this.note('The radio, night '+n+': '+N(a)+' strangers still to come'+(n%3==0?'.':', '+N(b)+' of them '+(b==1?'a person':'people')+'.'));return R[1]+'|'+t}
 // ---- a night
 planNight(){const S=this.S,n=S.night;S.phase='night';this.q=[];for(const p of Object.values(S.players))p.bed=false;
  const X=this.sec,more=[...(X.come&&n==8?['p']:[]),...(X.told&&n==6?['m']:[]),...(X.ell==n?['e']:[])];X.feed=null;for(const c of[...KNOCKS[n].split(' '),...more]){const kd=E.KIND[c];if(kd){if(E.canVisit(this,kd[0])&&!(c=='c'&&S.cat)){const v={kind:kd[0],id:kd[1]},g=E.make(this,kd[0]);if(g)v.g=g;this.q.push(v)}continue}if(c=='s'){const id=this.sec.ids.pop();if(!id)continue;const l=ALWAYS[id]!==undefined?!!ALWAYS[id]:this.rnd()<.46;this.sec.used.push(id);this.q.push({kind:'stranger',g:this.make(id,{visitor:l}),show:l&&this.rnd()<.16})}
   else if(c=='w')this.q.push({kind:'walt',id:'walt'});else if(c=='p')this.q.push({kind:'pale'});else if(c=='m')this.q.push({kind:'ministry',n:n>=8?2:1});else if(c=='d'&&this.inside().length)this.q.push({kind:'double'});
   else if(c=='h'){const w=n==8?null:this.pick(['eyes','teeth','nails'].filter(x=>x!=this.sec.hw));this.sec.hw=w;this.q.push({kind:'hunter',w})}}
  if(X.fn&&!S.cat&&n==X.fn+2)this.q.splice(1,0,{kind:'cat'}); // you said no to her. he knows the way
  for(const p of Object.values(S.players))if(p.hp<=0)this.q.splice(1,0,{kind:'player',pid:p.id});
  if(S.order){const f=n>4&&!this.sec.fake&&this.rnd()<.4;const o={kind:'van',id:'driver',i:S.order};if(f){const id=this.sec.ids.splice(this.sec.ids.findLastIndex(i=>ALWAYS[i]!==0),1)[0];if(id){this.sec.fake=1;o.g=this.make(id,{visitor:true});o.g.known=0;o.id=id}}this.q.unshift(o)}
  if(n==NIGHTS)this.q.push({kind:'soldier',real:false});
  this.nextKnock(this.q.length?6:14);this.touch()}
 nextKnock(s){this.later(s,()=>{const S=this.S;if(S.phase!='night'||S.over)return;if(S.door.front)return;if(this.leaving().length)return this.nextKnock(2);const v=this.q.shift();if(!v){if(S.night>12&&S.night<NIGHTS)this.fx('say',{n:'',text:'(Nobody knocks. You stand there with your eye on the glass for a long time, and nobody knocks.)'});this.lateNight();return}
   if(v.kind=='double'){const c=this.pick(this.inside().filter(g=>!g.k.includes('#')));if(!c)return this.nextKnock(3);v.of=c.k;v.g=this.make(c.id,{k:c.id+'#',visitor:!c._l})}
   S.door.front={kind:v.kind,id:v.g?v.g.id:v.kind=='player'?v.pid:{pale:S.night>3?'palew':'pale',hunter:'hugo',ministry:'ministry'}[v.kind]||v.id||v.kind,since:this.now,asked:[]};this.sec.front=v;this.knock('front',v.kind)})}
 knock(d,kind){const n=kind=='pale'?3:0;this.fx('knock',{d,slow:n});const v=this.S.door[d];if(!v)return;this.touch();this.later(n?15:11,()=>{if(this.S.door[d]===v){if(!this.S.conv[d])this.knock(d,kind);else this.knockLater(d,kind,v)}})}
 knockLater(d,kind,v){this.later(8,()=>{if(this.S.door[d]===v){if(!this.S.conv[d])this.knock(d,kind);else this.knockLater(d,kind,v)}})}
 gone(d,why){const v=this.sec[d],S=this.S;S.door[d]=null;delete S.conv[d];if(!v)return;
  this.fx('steps',{d});if(v.kind=='stranger'&&!v.g._l)this.sec.turned.push(P[v.g.id].n);if(v.kind=='player')this.q.push(v);this.touch();this.nextKnock(5+this.rnd()*4)}
 free(){return SPOTS.length-this.inside().length-(this.S.night<4||this.S.night==4&&!this.sec.nell?1:0)}
 freeSpot(g){const u=this.inside().map(g=>g.spot);const f=SPOTS.map((_,i)=>i).filter(i=>!u.includes(i));return f.length&&(this.free()>0||g&&g.id=='nell')?f[0+this.ri(Math.min(3,f.length))]:-1}
 admit(g,d='front'){const s=this.freeSpot(g);if(s<0)return;g.spot=s;g.in=true;g.pos=d=='front'?[5.6,0,8.7]:[9.9,0,2.0];this.S.guests[g.k]=g;this.S.doorOpen[d]=1;this.fx('door',{d,open:1});this.home(g);if(d=='front')g.path.unshift([5.6,0,7.95],[5.62,0,7.2]);
  // the door first, then them. one at a time if there's more than one. nobody shuts it until everybody's through
  const at=o=>o.in&&(d=='front'?o.pos[2]>6.95:o.pos[2]<2.95&&o.pos[1]<1&&o.pos[0]>9.2&&o.path.length>0);g.wait=.75+1.3*this.inside().filter(o=>o!=g&&at(o)).length;if(this.dc)this.dc[d]=(this.dc[d]||0)+1;else this.dc={[d]:1};const me=this.dc[d];let n=0;
  const shut=()=>{if(this.dc[d]!=me)return;if(n++<40&&this.inside().some(at))return this.later(.3,shut);this.S.doorOpen[d]=0;this.fx('door',{d,open:0});this.touch()};this.later(1.8,shut);this.touch()}
 // sitting down, getting up, and going the way round the furniture. nobody's ever anywhere they didn't walk to
 seat(g){const s=SEAT[g.spot];return s&&!g.op&&!g.known&&(s.bed||(g.id.charCodeAt(1)+this.S.night)%4)?s:null}
 settle(g){const s=this.seat(g);g.path=[];g.pose=s?'sit':'stand';if(g.spot>=0)g.pos=[...(s||SPOTS[g.spot]).p]}
 rise(g){const s=g.pose=='sit'&&SEAT[g.spot];return s?[s.at,...s.via.slice().reverse()]:g.pose=='lie'&&g.spot>=0?[(SEAT[g.spot]&&SEAT[g.spot].bed?SEAT[g.spot].at:SPOTS[g.spot].p)]:[]}
 leaving(){return Object.values(this.S.guests).filter(g=>g.out)}
 // out of the front door, on their own feet
 goOut(g,fate,line){const S=this.S;g.in=false;g.fate=fate;g.ev=null;g.op=null;g.to=null;delete S.conv[g.k];if(S.phase=='sleep')return;g.out=1;this.walk(g,[5.6,0,9.4],()=>{g.out=0});if(line)this.later(1.2,()=>{if(g.out)this.say(g,line)})}
 walk(g,to,then){const r=this.rise(g),a=r[r.length-1]||g.pos;g.path=[...r,...route(a,to)].map(p=>[...p]);g.pose='walk';g.then=then||null;this.touch()}
 home(g){g.ev=null;if(!(g.spot>=0))return;const s=this.seat(g);if(s&&g.pose=='sit')return;if(!s)return this.walk(g,SPOTS[g.spot].p);const w=[...s.via,s.at];this.walk(g,w[0],()=>{if(this.seat(g))this.settle(g)});g.path.push(...w.slice(1).map(p=>[...p]))}
 // what they say. a person tells you the same story all week. the others lie well, and get worse at it the longer you know them
 answer(g,a,door){const n=S_n(this);if(!g.days.includes(n))g.days.push(n);g.asks++;return a[g._l&&this.rnd()<(door?.3:Math.min(.85,.3+g.asks*.06+(g.days.length-1)*.15))?2:1]}
 // it stops pretending
 openUp(g,k,pre){const S=this.S,O=T.OPEN[g._k];g.op=g._k;g.known=1;g.ev=null;g.path=[];if(k!='front'&&(g.pose=='sit'||g.pose=='lie'))g.pos=[...this.rise(g)[0]];g.pose='stand';g.opt=this.now;this.note(P[g.id].n+" isn't a person. They showed you.");this.fx('open',{g:k=='front'?'front':g.k,kind:g._k,pos:k=='front'?[5.6,1.5,8.6]:g.pos});for(const o of this.inside())if(o!=g&&!o._l)o.trust-=6;const t=(pre?O.pre+'|':'')+O.t.replaceAll('{n}',P[g.id].n.replace('Mrs. ','Mrs '));this.touch();return t}
 finale(){const S=this.S;if(S.phase=='final')return;S.phase='final';this.fx('dawn');this.later(10,()=>{if(S.over)return;S.door.front={kind:'soldier',id:'soldier',since:this.now,asked:[]};this.sec.front={kind:'soldier',real:true};this.knock('front','soldier')});this.touch()}
 end(id){const S=this.S;if(S.over)return;const H=this.inside().filter(g=>!g._l);const N=T.END[id]||ENDS[id];const nm=i=>H[i%Math.max(1,H.length)]?this.name(H[i%H.length]):'someone';
  const big=H.filter(g=>!E.isKid(g)&&g.id!='coat'),x=big.length?big.sort((a,b)=>b.trust-a.trust)[0]:H[0]||null;const y=H.find(g=>g!=x)||x;
  const l=N.l.map(s=>s.replaceAll('{x}',x?this.name(x):'someone').replaceAll('{y}',y?this.name(y):'someone'));const after=['vouch','return'].includes(id)?H.map(g=>[this.name(g),P[g.id].out]):[];const nl=H.find(g=>g.id=='nell');if(nl&&id=='vouch')l.push(NELLEND[this.sec.mum?'mum':nl.said.dad=='told'?'told':'lied']);
  const truth=[...Object.values(S.guests)].map(g=>({n:this.name(g),id:g.id,l:g._l,f:g.in?'stayed':g.fate||'gone'}));
  S.over={id,t:N.t,a:id=='vouch'&&x?x.id:N.a,l,after,truth};this.fx('end');this.touch()}
 leaveHouse(){const H=this.lives(),L=this.inside().filter(g=>g._l);if(L.length&&L.length>=H.length)this.end('full');else if(H.length>=2&&this.sec.shotHuman<3)this.end('vouch');else this.end('temp')}
 hurt(p,id){p.hp--;this.fx('hurt',{p:p.id});if(p.hp<=0)this.lose(p,id);this.touch()}
 lose(p,id){p.hp=0;p.out=true;for(const k in this.S.conv)this.bye(p.id,k);if(!this.alive().length)this.later(3.5,()=>this.end(id));this.touch()}
 // you were on your own
 comeIn(p){const S=this.S;S.door.front=null;delete S.conv.front;S.power=false;this.fx('power',{on:false});this.fx('say',{n:'',text:T.PA.in.split('|')[1],to:p.id});this.fx('ll');this.note('The pale man asked if '+(p.name=='You'?'you were':p.name+' was')+' alone.');this.lose(p,'alone');if(this.alive().length)this.nextKnock(26)}
 // the Ministry takes one
 take(v,force){const S=this.S;if(!this.inside().length)return T.MIN.none;let t='';if(force)this.sec.refused=1;const sp=E.ministry(this,force);if(sp){const[g,l]=sp;this.goOut(g,'tested');this.note('The Ministry took '+this.name(g)+'.');for(const o of this.inside())o.trust-=14;if(S.night!=4)return l;t=l+'|'}
  const any=()=>this.inside().filter(g=>!E.isKid(g)&&g.id!='coat');if(!sp&&!any().length)return'(They look past you, into the hall. They look for quite a long time.) Not these. (They leave. They don\'t say what they mean.)';for(let i=0;i<(v.n||1);i++){const I=any();if(!I.length||sp)break;const g=I.find(g=>g.notice)||this.pick(I);this.goOut(g,'tested',this.pick(T.TAKEN));if(!g._l)this.sec.tested=(this.sec.tested||0)+1;t+=(i?'|':'')+(force&&!i?T.MIN.no:g.notice?T.MIN.notice:i?T.MIN.two:T.MIN.rand).replaceAll('{x}',this.name(g));this.note('The Ministry took '+this.name(g)+' for testing.')}
  if(force){S.power=false;this.fx('power',{on:false})}if(S.night==4){this.get('notice',2);if(!force)t+=T.MIN.leave+MINX.list}for(const o of this.inside())o.trust-=8;return t}
 // ---- conversations: anyone nearby can join, anyone can answer
 conv(k,text,opts,o={}){const c=this.S.conv[k]||(this.S.conv[k]={ps:[],n:0});c.text=text;c.opts=opts;c.n++;c.face=o.face||'t';c.who=o.who||c.who||null;c.fx=o.fx||null;this.touch();return c}
 bye(pid,k){const c=this.S.conv[k];if(!c)return;c.ps=c.ps.filter(p=>p!=pid);if(!c.ps.length)delete this.S.conv[k];this.touch()}
 talk(pid,k){const S=this.S;if(S.over||S.phase=='sleep')return;for(const o in S.conv)if(o!=k)this.bye(pid,o);const c=S.conv[k];if(c){if(!c.ps.includes(pid))c.ps.push(pid);this.touch();return}
  const ok=this.open(pid,k);if(ok&&S.conv[k])S.conv[k].ps.push(pid)}
 O(k,t){return{k,t}}
 open(pid,k){const S=this.S,n=S.night,X=(t='(Leave it.)')=>this.O('x',t),look=(t,o)=>{this.conv(k,t,o||[X()],{who:'look'});return 1},by=(a)=>a[Math.min(a.length-1,n>=11?2:n>=5?1:0)],sg=stage(n,S.phase=='day');
  if(k=='front'&&S.phase=='day'){const t=T.LOOK.out[n>=11?2:n>=7?1:0];if(n>=7)this.note('The front door, by day. '+t.split('|')[1]);return look(t,[X('(Go back in.)')])}
  if(k=='front'||k=='back')return this.doorConv(k,null,true);
  if(k=='tv'){if(S.phase!='day')return look('(The test card. A girl, and a clown, and a noughts and crosses board. The news is on in the morning.)',[X('(Turn it off.)')]);this.conv(k,this.castText(),[...(n>1?[this.O('ch','(Change the channel.)')]:[]),X('(Turn it off.)')],{who:'tv'});this.watch();return 1}
  if(k=='phone')return this.phone();
  if(k=='radio'){this.fx('radio');this.conv(k,this.gerald(),[this.O('dial','(Turn the dial.)'),X('(Turn it off.)')],{who:'radio'});return 1}
  if(k=='inner'){const o=[this.O('listen','(Put your ear to it.)')];if(sg>=4)o.push(this.O('pry','(Pull out the nails.)'));o.push(X('(Leave it shut.)'));this.conv(k,T.INNER[sg][0],o,{who:'inner'});if(sg>=4)this.note('Behind the nailed door: '+T.INNER[sg][0].replace(/^\([^)]*\) /,''));return 1}
  if(k=='letter'){const t=W.PAPERS[sg-1];this.note('On the hall table: '+t.replace(/\|/g,' '));return look(t,[X('(Put it back.)')])}
  if(k=='window'&&S.phase!='day'&&WIN[n]){if(n==4)this.note("The pale man was in the garden. He's wearing Walt's hat.");return look(WIN[n],[X('(Close the curtain.)')])}
  if(k=='window')return look(S.phase=='day'?(n>2&&n%2?W.DAYVIEW2:W.DAYVIEW)[sg-1]:(n%2?W.NIGHTVIEW:W.NIGHTVIEW2)[sg-1],[X('(Close the curtain.)')]);
  if(k=='fridge')return this.fridge();
  if(k=='mirror')return look(by(T.MIRROR.open)+(S.red?'|'+T.MIRROR.red:'')+(S.yellow?'|'+T.MIRROR.yellow:''),[...(S.phase=='day'&&S.en>0?S.known.slice(-5):[]).map(e=>this.O('mi:'+e,'(1 energy. Check your '+{teeth:'teeth',nails:'hands',eyes:'eyes',temp:'temperature',photo:'picture',bag:'bag',sleep:'sleep',breath:'breath'}[e]+'.)')),X('(Put the sheet back.)')]);
  if(k=='cat'){if(!S.cat)return 0;const x=S.cat.at&&S.guests[S.cat.at];return look(S.fed?'(It\'s eaten. It\'s sitting very straight, facing the bedrooms. It\'s on duty.)':x&&x.in?'(A cat, singed down one side. It won\'t stop staring at '+this.name(x)+'.)':'(A cat, singed down one side. It looks at you for a long time. Then it decides that it doesn\'t mind.)',[...(S.items.catfood&&!S.fed?[this.O('feed','(Feed it. Everyone will be safe tonight.)')]:[]),this.O('pet','(Stroke it.)'),X('(Leave it alone.)')])}
  if(T.LOOK[k])return look(by(T.LOOK[k]));
  if(k=='bed'){if(S.phase=='late'){this.act(pid,'sleep');return 0}if(S.phase!='day')return look(T.LOOK.bedlook[0],[X('(Get up.)')]);if(S.en>0)return look('(You lie there and look at the ceiling. You\'re not tired yet.)|('+(S.known.length?'Use up your energy first. Check somebody. Check yourself. Or have a beer, and don\'t.':'There\'s the news to watch, too.')+')',[...(S.items.beer?[this.O('beer','(Have a beer in bed. Uses 1 energy.)')]:[]),X('(Get up.)')]);return look('(Your eyes are closing. When it\'s dark, they\'ll start knocking.)',[this.O('dusk','(Sleep until it\'s dark.)'),X('(Get up.)')])}
  if(k[0]=='@'){const q=S.players[k.slice(1)];if(!q||q.id==pid)return 0;return look(q.name+' is standing very close to you.',[...['temp','photo','nails'].filter(e=>S.known.includes(e)).map(e=>this.O('p_'+e,{temp:'(Take their temperature.)',photo:'(Take their picture.)',nails:'(Look at their hands.)'}[e])),X('(Leave them be.)')])}
  const g=S.guests[k];if(!g||!g.in)return 0;if(g.path.length&&!g.ev&&(g.wait>0||g.pos[2]>6.9||(g.pos[1]>.02&&g.pos[1]<UP-.02)||(this.sec.mates||[]).includes(g))){this.say(g,'One moment. I\'m just finding my place.');return 0}return this.guestConv(g)}
 // ---- the fridge
 fridge(t){const S=this.S,o=[];for(const i in S.items)if(S.items[i]>0&&W.ITEMS[i]&&!['notice','shell'].includes(i))o.push(this.O('it:'+i,cap(W.ITEMS[i].n)+(S.items[i]>1?' x'+S.items[i]:'')+'. '+cap(W.ITEMS[i].hint)));o.push(this.O('x','(Shut the fridge.)'));this.conv('fridge',t||(o.length>1?'(It\'s the only cool place in the house. You stand there a bit longer than you need to.)':'(Nothing in it but the light. The Larder Line delivers, if you\'ve got the number.)'),o,{who:'look'});return 1}
 drink(i){const S=this.S,I=W.ITEMS[i];if(!S.items[i])return;if(i=='catfood'){if(!S.cat)return this.fridge(I.use);if(S.fed)return this.fridge('(It\'s been fed. It\'s had enough.)');S.fed=1;S.items[i]--;this.fx('meow');return this.fridge('(The cat\'s there before you\'ve got the lid off.)|(Nobody gets hurt tonight.)')}
  if(i=='kombucha'){if(S.phase!='day')return this.fridge('(Better in the daytime, when it\'s quiet. It needs a minute to work.)');S.items[i]--;this.save();this.fx('drink');return this.fridge(I.use)}
  if(S.phase!='day')return this.fridge('(Not now. Somebody\'s going to knock.)');if(i=='mushroom'){if(S.en<=0)return this.fridge('(You\'re too tired. You\'d only go to sleep.)');const t=E.trip(this);return this.fridge(t)}if(i=='coffee'?S.coffee>=S.night:i=='beer'?S.en<=0:S.en>=this.max)return this.fridge(i=='beer'?'(You\'re tired enough already. Go to bed.)':'(You don\'t need it yet. You\'re awake enough.)');S.items[i]--;if(i=='coffee'){S.coffee=S.night+4;S.red=1}if(i=='volt'){S.en++;S.red=1}if(i=='beer')S.en--;if(i=='smokes'){S.en=this.max;S.low=S.night+1;S.yellow=1}this.fx('drink');return this.fridge(I.use)}
 // ---- the telephone. it only works in the day. at night, it's the other way round
 phone(t){const S=this.S,k='phone';if(S.ring&&S.phase=='day'&&this.sec.call!=null)return E.answer(this);if(S.ring){S.ring=0;const L=this.inside().filter(g=>g._l),x=L.length&&this.rnd()<.8?this.pick(L):this.inside().length?this.pick(this.inside()):null;const l=x&&S.night>1&&this.rnd()<.4?T.PHONE[1].replaceAll('{x}',this.name(x)):this.pick(T.PHONE.filter((q,i)=>i!=1));this.note('The phone rang at night. '+l);this.conv(k,l,[this.O('x','(Hang up.)')],{who:'phone'});return 1}
  if(S.phase!='day'){this.conv(k,'(No tone. The lines only work in the day. If you listen for long enough, somebody else is listening too.)',[this.O('x','(Hang up.)')],{who:'phone'});return 1}
  const nm=c=>c=='larder'?W.LARDER.who:c[0]=='g'&&c[1]==':'?W.NUMS[c.slice(2)][0]:W.CALLS[c][0];const o=S.nums.filter(c=>c=='larder'||c[1]==':'||((S.calls[c]||1)<W.CALLS[c].length&&S.called[c]!=S.night)).slice(-6).map(c=>this.O('ph:'+c,nm(c)));o.push(this.O('x','(Hang up.)'));this.conv(k,t||(o.length>1?'(A dial tone. Who do you want to ring?)':'(A dial tone. You\'ve rung everybody you can ring today.)'),o,{who:'phone'});return 1}
 number(c,t){if(!this.S.nums.includes(c)){this.S.nums.push(c);this.note('A phone number: '+t+'.')}}
 dial(q){const S=this.S,k='phone',c=q.slice(3),put=(t,o)=>this.conv(k,t,[...(o||[]),this.O('x','(Hang up.)')],{who:'phone'});
  if(c=='larder'){if(S.order||(S.orderDay&&S.night<S.orderDay+2))return put(W.LARDER.wait.replace('{d}',S.orderDay+2));return put(W.LARDER.t,Object.keys(W.ITEMS).filter(i=>W.ITEMS[i].d<=S.night).map(i=>this.O('or:'+i,cap(W.ITEMS[i].n)+'. '+cap(W.ITEMS[i].hint))))}
  if(c[1]==':'){const id=c.slice(2),a=W.NUMS[id],g=S.guests[id];S.nums=S.nums.filter(x=>x!=c);const l=a[g&&g._l?2:1];this.note('You rang '+a[0]+' about '+P[id].n+'. '+l);return put(l)}
  const L=W.CALLS[c],i=S.calls[c]||1,l=L[i];if(!l)return this.phone();S.calls[c]=i+1;S.called[c]=S.night;this.sec.onl=l;this.note(L[0]+': '+l[0]);this.conv(k,l[0],l[1].map((t,j)=>this.O('call'+j,t)),{who:'phone'})}
 // ---- talking to whoever's staying. a bit each day. looking at them properly is what costs you
 topics(g){const p=P[g.id],o=[];const has=q=>g.asked.includes(q);p.i.forEach((q,i)=>i==0&&!has('i0')&&o.push(this.O('i0',q[0])));if(!has('m0')&&W.SEEN[g.id])o.push(this.O('m0',W.SEEN_Q));if(W.NUMS[g.id]&&!has('num')&&g.nights>=1&&!g.k.includes('#'))o.unshift(this.O('num','Is there anybody I could ring for you?'));p.q.forEach((q,i)=>{if(!has('q'+i))o.push(this.O('q'+i,q[0]))});if(p.i[1]&&!has('i1'))o.push(this.O('i1',p.i[1][0]));if(!has('m1')&&!E.isKid(g))o.push(this.O('m1',W.DOWN_Q));return g.tk>=3?[]:o.slice(0,2)}
 guestConv(g,text,face){const S=this.S,p=P[g.id],k=g.k,chk=()=>this.O('exam','I need to check you.');
  if(S.phase!='day'&&!g.known){this.conv(k,g.pose=='lie'?'(Asleep. On their back, hands folded, like somebody told them that\'s how it\'s done.)':this.pick(['(They put a finger to their lips, and point at the front door.)','(They shake their head. Not while there\'s knocking.)','(They\'re listening to the front door. So should you.)']),[this.O('x','(Leave them.)')],{who:g.id,face:g.pose=='lie'?'c':'n'});return 1}
  if(g.ev&&T.EV[g.ev]&&!g.known){const e=T.EV[g.ev],o=e.o.map((t,i)=>this.O('ev'+i,t)).filter(o=>o.k=='ev2'||!g.asked.includes(g.ev+o.k));this.conv(k,text||e.who,o,{who:g.id,face:face||(g.pose=='back'?'k':'n')});return 1}
  if(g.known){this.conv(k,text||(g.deal?'I said I\'d be good.':'You know what I am. What are you going to do about it?'),this.openOpts(g),{who:g.id,face:face||'n'});return 1}
  const o0=this.topics(g),sg=E.greet(this,g),o=E.guestOpts(this,g,o0),done=!o.length;if(g.id!='coat')o.push(chk());else o.push(this.O('aim','(Point the shotgun at them.)'));if(S.items.notice&&!g.notice&&S.night<10&&!E.isKid(g)&&g.id!='coat')o.push(this.O('notice','(Give them a Ministry notice.)'));o.push(this.O('x','(Walk away.)'));
  this.conv(k,text||(done?'(They don\'t want to talk any more today.)':sg||this.greet(g)),o,{who:g.id,face:face||'n'});return 1}
 greet(g){const t=g.trust;if(t<18)return this.pick(['(They look at the wall beside your head.)','What is it now?','(They\'ve moved their bag to the other side, away from you.)']);if(t<45)return this.pick(['Yes?','Have I done something?','Is it about last night?']);return this.pick(['Hello again.','You\'re up. Good. I don\'t like it when it\'s quiet.','It\'s so hot. You don\'t even look hot.','It\'s a nice house. Have you always lived here?','Everyone all right?'])}
 doorConv(d,text,first){const S=this.S,v=S.door[d],w=this.sec[d],X=t=>this.O('x',t);
  if(!v){this.conv(d,d=='front'?this.pick(['(The porch. The path. The gate. Nobody.)','(Nobody. The gate is open. You\'re nearly sure that it was shut.)','(Nobody. There\'s a mark on the glass, on the outside, at the height of your eye.)']):S.phase=='day'?'(The yard\'s white. The washing line has melted.)':'(The yard. The washing line. Somebody\'s washing.)',[X('(Step back.)')],{who:'none',face:'none'});return 1}
  const put=(t,o,who,face)=>{this.conv(d,t,o,{who,face:face||(first?'n':'t')});return 1};
  if(v.kind=='cat')return put('(Something\'s scratching, low down.)|'+(this.sec.fn?'(It\'s Mrs. Fenn\'s cat. He\'s singed all down one side. She isn\'t with him.)':'(It\'s a cat. It\'s singed all down one side. It isn\'t asking.)'),[this.O('cat_in','(Let the cat in.)'),this.O('cat_no','(Leave it.)')],'cat','none');
  if(v.kind=='player'){const p=S.players[v.id];return put(text||"(It's "+(p?p.name:'them')+". Standing on the path, looking at the house, as if trying to remember which one it is.)",[this.O('p_in','(Let them in.)'),this.O('turn','(Leave them out there.)')],'player:'+v.id)}
  const ev=E.door(this,d,v,w,text);if(ev)return put(text||ev[0],ev[1],v.id);
  if(v.kind=='pale')return put(text||T.PALE[S.night]||T.PALE[3],[this.O('a_no',"No. There are people in here."),this.O('a_yes','Yes. It\'s only me.'),this.O('a_shh','(Don\'t say a word.)')],v.id);
  if(v.kind=='walt'){const i=v.asked.length;return put(text||T.WALT[i],[...(i<2?[this.O('w_next',['How do I know who to pick?','What if I need anything?'][i])]:[]),this.O('w_bye','Goodnight, Walt.')],'walt')}
  if(v.kind=='van')return put(text||(w.g?T.VAN.fake:T.VAN.real[S.night%3]).replaceAll('{x}',cap(W.ITEMS[w.i].n)),[this.O('v_in','(Open the door.)'),...(v.asked.length?[]:[this.O('v_who',w.g?T.VAN.ask[0]:'How do I know it\'s you?')]),this.O('v_no','(Don\'t open it.)')],v.id);
  if(v.kind=='hunter')return w.w?put(text||T.HUNT.open.replace('{w}',T.HUNT.w[w.w]),[this.O('h_do','(Do it.)'),this.O('h_no','No.')],'hugo'):put(text||T.HUNT.first,[this.O('h_a','Only people in here.'),this.O('h_b','How do you tell which is which?')],'hugo');
  if(v.kind=='ministry')return put(text||T.MIN.open+E.childList(this),[this.O('n_in','(Open the door.)'),this.O('n_no',"You're not taking anybody.")],'ministry','n');
  if(v.kind=='soldier')return put(text||(w.real?"Army. Truck's at the end of the road. We've got ten minutes before the sun. How many inside?":"Army. Good evening. We are here for all of you. Would you open the door?"),[...(v.asked.length?[]:[this.O('s_ph',"What's the password?")]),this.O('s_open','(Open the door.)'),this.O('s_no',"(Don't open it.)")],'soldier','n');
  const g=w.g,p=P[g.id],inn=this.O('in',this.freeSpot()<0?'(No beds left.)':g.known?'(Let it in anyway.)':'(Let them in.)'),no=this.O('turn',g.known?'(Keep it shut.)':'(Don\'t open it.)');
  if(g.known)return put(text||'Well? Can I come in?',[inn,no],g.id,'n');
  const o=[];if(v.kind=='double'&&!g.asked.includes('dbl'))o.push(this.O('dbl',"You're already inside."));p.q.forEach((q,i)=>{if(!g.asked.includes('q'+i)&&o.length<2)o.push(this.O('q'+i,q[0]))});if(v.bribe)o.length=0;o.push(inn,no);
  return put(text||(v.kind=='double'?'('+p.n+'. The same clothes, the same face. The one you let in.)|Please. Whatever\'s in there with you, it isn\'t me.':p.knock),o,g.id)}
 opt(pid,k,i,n){const S=this.S,c=S.conv[k];if(!c||!c.ps.includes(pid)||c.n!=n||S.over)return;const o=c.opts[i];if(!o)return;const q=o.k;if(q=='x'){this.bye(pid,k);return}const end=()=>{delete S.conv[k];this.touch()},X=t=>[this.O('x',t)];
  const g=S.guests[k];
  if(k=='phone'){if(/^rg\d$/.test(q))return E.reply(this,+q[2]);if(/^call\d$/.test(q)){const l=this.sec.onl;if(!l)return end();this.note('They said: '+l[2][+q[4]]);this.conv(k,l[2][+q[4]],X('(Hang up.)'),{who:'phone'});return}if(q.startsWith('ph:'))return this.dial(q);if(q.startsWith('or:')){const i=q.slice(3);if(S.order||!W.ITEMS[i])return end();S.order=i;S.orderDay=S.night;this.note('Ordered '+W.ITEMS[i].n+'. It comes tonight, after dark.');this.conv(k,W.LARDER.ok.replace('{x}',cap(W.ITEMS[i].n)),X('(Hang up.)'),{who:'phone'});return}return end()}
  if(k=='tv'){if(q=='ch'){const c2=W.CH2[(S.night-1)%W.CH2.length];if(c2[1])this.number(c2[1],c2[1]=='larder'?W.LARDER.who:W.CALLS[c2[1]][0]);this.conv(k,c2[0],X('(Turn it off.)'),{who:'tv'})}return}
  if(k=='radio'){if(q=='dial')this.fx('radio'),this.conv(k,W.BILLY[Math.min(W.BILLY.length-1,(S.night-1)>>1)],X('(Turn it off.)'),{who:'radio'});return}
  if(k=='fridge')return this.drink(q.slice(3));
  if(k=='mirror'){const e=q.slice(3),a=T.MIRROR[e];const t=a[S.night>=5?1:0].replaceAll('{r}',ROOMT);if(S.en<=0)return end();S.en--;this.note('In the mirror: '+t);this.fx('exam',{ps:c.ps,e,v:S.night>=9?2:1,self:1,a:S.players[pid].av,x:t});this.conv(k,'('+t+')',c.opts.filter(x=>x.k!=q),{who:'look'});return}
  if(k=='cat'){if(q=='feed'){if(S.items.catfood&&!S.fed){S.items.catfood--;S.fed=1;this.fx('meow')}this.conv(k,'(It eats like it\'s angry. Then it goes and sits at the top of the stairs.)|(Nobody gets hurt tonight.)',X('(Good cat.)'),{who:'look'});return}this.fx('purr');this.conv(k,'(It lets you. It\'s the hottest thing in the house. It leans on you, and goes to sleep, as if you were a cold wall.)',X('(Don\'t move.)'),{who:'look'});return}
  if(k=='bed'){end();if(q=='beer'&&S.items.beer&&S.en>0){S.items.beer--;S.en--;this.fx('drink');return this.open(pid,'bed')&&this.S.conv.bed&&this.S.conv.bed.ps.push(pid)}if(q=='dusk')this.act(pid,'sleep');return}
  if(k=='inner'){if(q=='listen'){this.conv(k,this.pick(["(Breathing. More than one. One of them stops when you do.)","(Somebody on the other side has got their ear against it, too.)","(A woman's voice, very low, reading a story. She's doing it from memory.)"]),c.opts.filter(x=>x.k!='listen'),{who:'inner'});return}
   if(q=='pry'){this.conv(k,"(The nails are on your side.)|(Whoever's in there didn't lock you out. Somebody locked them in. You're almost sure you'd remember.)",[this.O('pry2','(Open it.)'),this.O('x',"(Don't open it.)")],{who:'inner'});return}
   if(q=='pry2'){end();S.doorOpen.inner=1;this.fx('door',{d:'inner',open:1});const go=S.phase=='final'&&S.door.front&&this.sec.front.real&&this.lives().length>=2&&this.sec.shotHuman<2;S.phase='open';this.later(4,()=>this.end(go?'return':'family'))}return}
  if(k[0]=='@'){const t=S.players[k.slice(1)];const w=q.slice(2);if(!t||!T.SELF[w])return end();const s=T.SELF[w].replaceAll('{p}',t.name).replaceAll('{r}',ROOMT);this.note(s);this.fx('exam',{ps:c.ps,e:w,v:1,a:t.av,self:1,x:s});this.conv(k,s,X('(Say nothing about it.)'));return}
  if(k=='front'||k=='back')return this.doorOpt(pid,k,q,c,end);
  if(!g)return end();const p=P[g.id];if(E.guestOpt(this,g,q))return;
  if(/^[iqm]\d$/.test(q)){const dn=k=>{const a=W.DOWN[k];return a[(g.id.charCodeAt(0)*7+g.id.charCodeAt(1)*3+g.id.length)%a.length]},a=q=='m0'?['',...W.SEEN[g.id]]:q=='m1'?['',dn(0),dn(1)]:(q[0]=='i'?p.i:p.q)[+q[1]];g.asked.push(q);g.tk++;if(g._l&&!g.known&&g.asks>=4&&g.days.length>=2){g.asks++;return this.guestConv(g,this.openUp(g,k,1),'n')}
   g.trust+=2;let t=this.answer(g,a);this.note(p.n+': '+t);if(g.gift&&g.nights>=1){g.gift=false;t+='|'+this.gift(g)}return this.guestConv(g,t,'t')}
  if(q=='num'){g.asked.push('num');const a=W.NUMS[g.id];this.number('g:'+g.id,a[0]);return this.guestConv(g,(a[0][0]==a[0][0].toUpperCase()?'':'')+cap(a[0].replace(/^(His|Her|Their) /,'My ').replace(/, (his|her|their) /,', my '))+'. Would you? (They write the number down. The phone only works in the day.)','n')}
  if(q=='notice'){if(S.items.notice){S.items.notice--;g.notice=1;g.trust-=30;this.note('You gave '+p.n+' a Ministry notice.')}return this.guestConv(g,g._l?'Oh! Is this for me? (They fold it up very carefully, and put it in their pocket.)':'What is it? ...What does it mean, "selected"?','f')}
  if(q.startsWith('k_')){const w=q.slice(2);if(w=='stay'){g.deal=this.rnd()<.5?'keeps':'lies';g.trust=99;for(const o of this.inside())if(o!=g&&!o._l)o.trust-=15;return this.guestConv(g,T.OPENQ.stay[1][0],'n')}g.asked.push(q);let t;if(w=='who'){const L=this.inside().filter(o=>o!=g&&o._l&&!o.known),H=this.inside().filter(o=>o!=g&&!o._l);const x=L.length&&this.rnd()<.8?this.pick(L):H.length&&this.rnd()<.4?this.pick(H):null;t=x?this.pick(T.OPENWHO).replaceAll('{x}',this.name(x)):T.OPENNONE;if(x)this.note(p.n+' said '+this.name(x)+' is one too. It might be lying.')}else t=this.pick(T.OPENQ[w][1]);return this.guestConv(g,t,'t')}
  if(q=='exam'){const os=S.known.filter(e=>e!='sleep'&&!(e=='photo'&&E.isKid(g))&&g.res[e]===undefined).map(e=>this.O('e_'+e,'(1 energy) '+T.ASK[e]));const t=!S.known.length?'(You don\'t know what to look for yet. It\'ll be on the television.)':!os.length?'(You\'ve checked everything they\'ve told you to check. There\'ll be something new on the television tomorrow.)':S.en<=0?'(You\'re too tired to look properly. You\'d miss it.)|(There might be something in the fridge.)':this.pick(['...All right.','If you think it\'ll help.','Do I have to?','Everyone has to, is that it?']);this.conv(k,t,[...(S.en>0?os:[]),this.O('back','(Never mind.)')],{who:g.id,face:'s'});return}
  if(q=='back')return this.guestConv(g);
  if(q.startsWith('e_')){const e=q.slice(2);if(S.en<=0)return this.guestConv(g,'(You\'re too tired to look properly. You\'d miss it.)|(There might be something in the fridge.)');S.en--;
   const v=g._s[e];g.res[e]=v;const txt=this.read(g,e);this.note(p.n+' / '+T.SIGNS[e].t+': '+txt.replace(/\|/g,' '));this.fx('exam',{ps:c.ps,e,v,a:g.id,x:txt});g.last=e;this.conv(k,'('+txt+')',this.after(g),{who:g.id,face:e=='teeth'?'m':'n'});return}
  if(q.startsWith('ev')){const e=T.EV[g.ev];if(!e)return end();const i=+q[2];if(i<2)g.asked.push(g.ev+q);if(i==0)return this.guestConv(g,g._l?e.l:e.h,'t');if(i==1){if(g.trust>38){this.home(g);this.conv(k,e.give,[this.O('x','(Let them go.)')],{who:g.id,face:'n'});return}return this.guestConv(g,e.keep,'n')}return end()}
  if(q=='why'){g.said.why=1;const L=T.WHY[g.last]||T.WHY.teeth;this.conv(k,L[g._l?1:0][g._v[g.last]||0],this.after(g).filter(o=>o.k!='why'),{who:g.id,face:'f'});return}
  // the shotgun. you can listen for as long as you like, and you can put it down again, and you can't take it back
  if(q=='aim'&&E.isKid(g))return this.guestConv(g,g.id=='nell'?NTALK.noaim:"(You've picked up the gun. She's fifteen. You put it down again.)",'n');
  if(q=='aim'){this.fx('aim',{ps:c.ps});if(!g.pled){g.pled=true;g.trust-=30;for(const o of this.inside())if(o!=g)o.trust-=4}this.conv(k,p.plea,[this.O('shoot','(Shoot.)'),this.O('lower','(Put it down.)')],{who:g.id,face:'f'});return}
  if(q=='lower')return this.guestConv(g,this.pick(['(They don\'t say anything. They look at the end of the gun until you\'ve taken it out of the room.)','...Thank you. (They sit down very slowly.) Thank you.','(They\'re shaking. Or they\'re copying somebody shaking.)']),'f');
  if(q=='shoot'&&g.id=='coat'){end();g.in=false;g.fate='shot';this.fx('blast',{pos:g.pos,by:pid,l:1,hit:1});this.note("You shot the man in the coat. There was only a coat.");this.later(1.4,()=>this.fx('say',{n:'',text:COAT.shot,to:pid}));return this.touch()}
  if(q=='shoot'){if(g._l&&!g.known){this.conv(k,this.openUp(g,k),[this.O('shoot','(Shoot.)')],{who:g.id,face:'n'});return}end();return this.shoot(pid,g)}
  end()}
 after(g){const o=[];if(!g.said.why)o.push(this.O('why','Explain that.'));o.push(this.O('aim','(Point the shotgun at them.)'));if(this.S.en>0)o.push(this.O('exam','(Check something else.)'));o.push(this.O('back','All right. Thank you.'));return o}
 gift(g){const S=this.S,[w,n,l]=P[g.id].g;if(w!='ammo')S.en=Math.min(8,S.en+1);this.fx('gift',{w,n});return l+'|'+{ammo:'(You put them in the drawer with the others.)',medicine:'(You take it. Your head clears. +1 energy.)',food:'(You eat it. +1 energy.)',battery:'(Fresh batteries. +1 energy.)'}[w]}
 doorOpt(pid,k,q,c,end){const S=this.S,v=S.door[k],w=this.sec[k],me=S.players[pid];if(!v)return end();
  const shut=(d='front',t=2.6)=>{S.doorOpen[d]=1;this.fx('door',{d,open:1});this.later(t,()=>{if(d=='front'&&this.lv)return;S.doorOpen[d]=0;this.fx('door',{d,open:0});this.touch()})};
  const done=(t,s=8)=>{this.conv(k,t,[this.O('x','(Step back.)')],{who:v.id,face:'t'});if(S.door.front===v)S.door.front=null;this.nextKnock(s)};
  if(/^(ne\d|nell|pq_|fe_|mu_|cu_|fk_|no_|jo_)/.test(q)&&E.KIND)return E.doorOpt(this,pid,k,q,done,shut,end);
  if(v.kind=='cat'){end();S.door[k]=null;if(q=='cat_in'){shut();S.cat=E.catIn(k);this.fx('meow');this.note('A cat came in. If it\'s fed, it keeps everybody safe for a night. The Larder Line sells cat food.')}this.nextKnock(7);return this.touch()}
  if(v.kind=='player'){if(q=='turn'){end();return this.gone(k,'turn')}end();const p=S.players[v.id];if(p){p.hp=1;p.out=false;p.tp=[5.6,0,7.2];this.fx('back',{id:p.id})}S.door.front=null;shut();this.nextKnock(8);return this.touch()}
  if(v.kind=='pale'){const H=this.lives().length,I=this.inside().length;if(q=='a_yes'||!I){this.conv(k,T.PA.in.split('|')[0],[],{who:v.id,face:'m'});this.later(2.2,()=>this.comeIn(me));return}
   if(!H)return done(T.PA.none);const t=this.pick(T.PA.hear).replace('{n}',NUM[H]).replace('{N}',cap(NUM[H])).replace('{n}',NUM[H]).replace('One hearts','One heart').replace('one warm ones','one warm one').replace('to them for','to '+(H==1?'it':'them')+' for');this.note('The pale man listened at the door. He could hear '+NUM[H]+(H==1?' heart.':' hearts.'));return done(t)}
  if(v.kind=='walt'){if(q=='w_next'){v.asked.push(1);return this.doorConv(k)}end();this.note('Walt: people in the house keep the tall pale man out. One Visitor on its own won\'t do much. Two, and somebody dies.');return this.gone(k,'turn')}
  if(v.kind=='van'){if(q=='v_who'){v.asked.push(1);return this.doorConv(k,w.g?T.VAN.ask[1]:'Because I\'m sweating like a pig. They don\'t.')}if(q=='v_no'){end();S.door.front=null;if(!w.g)S.order=null;return this.gone2()}S.order=null;if(w.g){end();S.door.front=null;w.g.show=1;w.g.known=0;this.note('That wasn\'t the van.');this.fx('say',{n:'',text:'(There isn\'t a van. There isn\'t a box. It\'s already in the hall.)',to:pid});if(this.freeSpot()>=0)this.admit(w.g,k);this.nextKnock(10);return}const i=w.i,n=i=='volt'?2:1;this.get(i,n);shut();this.fx('gift',{});return done('(You open it as far as the chain. A hand, a box, a wink.)|(+'+cap(W.ITEMS[i].a)+'. It\'s in the fridge.)',14)}
  if(v.kind=='hunter'){if(!w.w)return done(T.HUNT[q]);const red=(w.w=='eyes'&&S.red)||(w.w=='teeth'&&S.yellow&&0),H=this.lives().length;const bad=q=='h_no'?T.HUNT.no:red?T.HUNT.bad:!H?T.HUNT.empty:null;if(bad){this.fx('blast',{pos:POI.front});done(bad);me.hp=1;this.hurt(me,'hunted');return}return done(T.HUNT.ok)}
  if(v.kind=='ministry'){const t=this.take(v,q=='n_no');if(q!='n_no')shut();return done(t)}
  if(v.kind=='soldier'){if(q=='s_ph'){v.asked.push('ph');return this.doorConv(k,"'"+this.sec.phrase[w.real?0:1]+"'.")}
   if(q=='s_open'){end();S.doorOpen.front=1;this.fx('door',{d:'front',open:1});S.phase='open';this.later(2.5,()=>w.real?this.leaveHouse():this.end('falseconvoy'));return}
   if(q=='s_no'){end();if(w.real){S.phase='open';S.door.front=null;this.later(2,()=>this.end('home'))}else{S.door.front=null;this.fx('steps',{d:'front'});this.note('They went away without arguing. Soldiers would have argued.');this.nextKnock(12)}return}return}
  const g=w.g,p=P[g.id];
  if(/^q\d$/.test(q)){const a=p.q[+q[1]];g.asked.push(q);if(v.kind=='stranger'&&w.show&&g.asked.filter(x=>/^q/.test(x)).length>=2){g.known=1;return this.doorConv(k,this.openUp(g,'front',1))}return this.doorConv(k,this.answer(g,a,1))}
  if(q=='dbl'){g.asked.push('dbl');return this.doorConv(k,g._l?"Yes. I know. I'd like to swap.":"No. No, that's not me. Ask it something. Ask it anything I told you out here.")}
  if(q=='turn'){if(v.kind=='stranger'&&!v.bribe&&!g.known&&this.freeSpot()>=0&&this.rnd()<.3){v.bribe=this.pick(['beer','volt','kombucha','smokes','catfood','coffee']);return this.doorConv(k,'Wait! Wait. I\'ve got '+W.ITEMS[v.bribe].a+'. You can have it. Please.')}this.fx('say',{n:p.n,a:g.id,v:p.v,text:g._l?this.pick(['That\'s all right. I\'ll try the back.','Another time, then.','(They keep smiling. They go backwards down the path.)']):this.pick(['You\'re a person. I can hear you\'re a person. How can you —','I\'ll stand on the porch. Just let me stand on the porch.','God forgive you.']),door:1,ps:c.ps});end();return this.gone(k,'turn')}
  if(q=='in'){if(this.freeSpot()<0)return this.doorConv(k,'(Every bed is taken. Somebody would have to go.)');end();S.door.front=null;if(v.bribe){this.get(v.bribe,v.bribe=='volt'?2:1);this.fx('gift',{});this.note(p.n+' gave you '+W.ITEMS[v.bribe].a+'. It\'s in the fridge.')}this.admit(g,k);this.nextKnock(7+this.rnd()*4);return}}
 gone2(){this.fx('steps',{d:'front'});this.nextKnock(6);this.touch()}
 // ---- things players do
 act(pid,a,x){const S=this.S,p=S.players[pid];if(!p||S.over)return;
  switch(a){case'talk':this.talk(pid,x);break;case'opt':this.opt(pid,x.k,x.i,x.n);break;case'bye':this.bye(pid,x);break;
  case'fuse':if(!S.power){S.power=true;this.fx('power',{on:true});const g=this.crept;this.crept=null;if(g&&g.in&&!g.ev&&dist(g.pos,p.pos)<4){this.later(1.4,()=>{this.say(g,this.pick(['Oh, good. I was holding my breath.','You found it. I\'d been standing right here.','That\'s better. I could see you fine before.']),pid);this.later(4,()=>this.home(g))})}this.touch()}break;
  case'sleep':if((S.phase=='late'||S.phase=='day')&&p.hp>0){p.bed=!p.bed;this.touch();const ph=S.phase;if(this.alive().every(q=>q.bed))this.later(1.5,()=>{if(S.phase==ph&&this.alive().every(q=>q.bed)){if(ph=='late')this.sleep();else{S.conv={};S.night++;this.fx('dusk',{n:S.night});this.planNight()}}})}break;
  case'wall':if(p.hp<=0)this.fx('knockat',{pos:x});break;}}
 shoot(pid,g){const S=this.S;g.in=false;g.fate='shot';S.bodies.push({id:g.id,k:g._l?'flesh':'bags',pos:[...(g.pose=='lie'?g.pos:this.rise(g)[0]||g.pos)]});this.fx('blast',{pos:g.pos,by:pid,l:g._l?1:0,hit:1});
  if(g._l)this.note(this.name(g)+' was a Visitor.');else{this.sec.shotHuman++;this.note(this.name(g)+' was a person.')}for(const o of this.inside())o.trust-=g._l?6:26;
  this.later(1.4,()=>this.fx('say',{n:'',text:g._l?this.pick(['(It doesn\'t bleed. It pours. It\'s all soil, and roots, and it goes on moving.)','(It comes apart. There\'s a face in it, and then there\'s another face. None of them are '+this.name(g)+'.)']):this.pick(['(It\'s red. It\'s so red, and it\'s warm. It keeps on being warm.)','(There\'s only a person. You wait for it to be something else. There\'s only a person.)','(You use four bin bags. You do it slowly. You tie the tops.)']),to:pid}));this.touch()}
 input(pid,d){const p=this.S.players[pid];if(!p)return;p.pos=d.p;p.yaw=d.y;p.pitch=d.t;p.light=d.l;p.aim=d.a||null;p.peep=d.e||null}
 openOpts(g){const o=[];for(const k of['what','want','who'])if(!g.asked.includes('k_'+k)&&o.length<2)o.push(this.O('k_'+k,T.OPENQ[k][0]));o.push(this.O('shoot','(Shoot it.)'));if(!g.deal)o.push(this.O('k_stay',T.OPENQ.stay[0]));o.push(this.O('x','(Walk away.)'));return o}
 // ---- things that happen
 // two people who go back a long way
 // they only do it in one room, with one of us in it. if the other one's somewhere else, they get up and come in
 heard(p){const r=roomOf(p);return r>=0&&this.alive().some(q=>!q.out&&roomOf(q.pos)==r)}
 pair(){const S=this.S,X=this.sec;X.pairs=X.pairs||[];if(!/^(night|day)$/.test(S.phase)||S.door.front||X.mates||this.now-(X.pt??-99)<40)return 0;const L=this.inside().filter(g=>!g.known&&!g.show&&!g.ev&&!g.path.length&&(g.pose=='stand'||g.pose=='sit')&&g.spot>=0&&!S.conv[g.k]&&!g.k.includes('#')),at=k=>L.find(g=>g.id==k);
  const c=W.PAIRS.map((p,i)=>[p,i,at(p[0]),at(p[1])]).filter(([p,i,a,b])=>!X.pairs.includes(i)&&a&&b&&(this.heard(a.pos)||this.heard(b.pos)));if(!c.length)return 0;const[p,i,a,b]=this.pick(c);X.pt=this.now;X.pairs.push(i);
  const M=X.mates=[a,b],ok=()=>a.in&&b.in&&!a.op&&!b.op&&!S.over&&/^(night|day)$/.test(S.phase),got=[];const done=()=>{if(X.mates!=M)return;X.mates=null;X.pt=this.now;for(const g of M){g.to=null;if(g.in&&g.went){g.went=0;if(!S.conv[g.k]&&/^(night|day)$/.test(S.phase))this.home(g)}}if(got.length)this.note('Overheard, '+this.name(a)+' and '+this.name(b)+': '+got.map(l=>'"'+l+'"').join(' '));this.touch();
   for(const[g,o]of[[a,b],[b,a]])if(got.length&&!g._l&&this.rnd()<(o._l?.7:.12)){this.tell(g,o,6);break}};
  const line=n=>{if(X.mates!=M)return;if(!ok()||n>=p[2].length)return done();if(S.conv[a.k]||S.conv[b.k])return this.later(1.5,()=>line(n));const g=n%2?b:a;a.to=b.k;b.to=a.k;if(this.heard(g.pos))got.push(p[2][n]);this.say(g,p[2][n]);this.touch();this.later(1.8+p[2][n].length*.062,()=>line(n+1))};
  if(roomOf(a.pos)==roomOf(b.pos)){this.later(.5,()=>line(0));return 1}const[w,h]=this.heard(b.pos)?[a,b]:[b,a],to=MEET[h.spot];w.went=1;this.walk(w,to,()=>this.later(.9,()=>line(0)));w.path.push([...to]);this.later(70,()=>{if(X.mates==M&&!a.to)done()});return 1}
 // afterwards, one of them has a quiet word with you. not in front of the other one
 tell(g,o,n){this.later(8,()=>{const S=this.S;if(!g.in||!o.in||S.over||!/^(night|day)$/.test(S.phase))return;const q=this.alive().find(q=>!q.out&&roomOf(q.pos)==roomOf(g.pos)&&!Object.values(S.conv).some(c=>c.ps.includes(q.id)));if(!q||g.path.length||S.conv[g.k]||roomOf(o.pos)==roomOf(g.pos)){if(n>0)this.tell(g,o,n-1);return}this.say(g,this.pick(W.PAIRW).replaceAll('{x}',this.name(o)),q.id)})}
 lateNight(){const S=this.S;if(S.phase!='night')return;if(S.night==NIGHTS){this.finale();return}S.phase='late';for(const g of this.inside())if(!S.conv[g.k])this.lieDown(g);this.fx('late');this.note('Night '+S.night+': nobody else is coming.');
  if(S.night>1&&this.rnd()<.35)this.later(7,()=>{if(S.phase!='late')return;S.ring=1;this.fx('ring');this.later(24,()=>{if(S.ring){S.ring=0;this.touch()}})});this.touch()}
 lieDown(g){if(!(g.spot>=0)||g.bd)return;const L=SPOTS[g.spot].lie,f=()=>{g.bd=0;if(this.S.phase=='late'&&g.in&&!this.S.conv[g.k]&&!g.op){g.pose='lie';g.pos=[L[0],L[1],L[2]];g.rot=L[3];this.touch()}};g.bd=1;const s=SEAT[g.spot];if(g.pose=='sit'&&s.bed)this.later(1+this.rnd()*5,f);else this.walk(g,s&&s.bed?s.at:SPOTS[g.spot].p,f)}
 // ---- sleep, and what happened while you did
 sleep(){const S=this.S,n=S.night;S.phase='sleep';S.conv={};const log=[];const L=this.shuf(this.inside().filter(g=>g._l&&g.deal!='keeps')),H=this.lives().filter(g=>!E.isKid(g)),kp=this.inside().find(o=>o.deal=='keeps');
  // one behaves itself. two don't
  const M=t=>{log.push(t);this.note('Morning, day '+n+': '+t)};
  if(L.length>=2&&H.length){if(S.fed)M('The cat sat outside '+ROOMS[SPOTS[L[0].spot].r].n+' all night with its back up. Nobody came out.');
   else if(kp&&this.rnd()<.6)M('Something came up the stairs in the night. '+this.name(kp)+' was standing on the landing. It went back down.');
   else{const v=H.find(g=>g.k==this.sec.doom)||this.pick(H),g=L[0],x=this.name(v);v.in=false;v.fate='taken';S.bodies.push({id:v.id,k:'bags',pos:SPOTS[v.spot].lie.slice(0,3)});log.push(x+' is dead.');const c=T.CLUES[this.ri(T.CLUES.length)].replaceAll('{room}',this.rnd()<.2?this.pick(ROOMS).n:ROOMS[SPOTS[g.spot].r].n).replaceAll('{x}',x);log.push(c);this.note('Morning, day '+n+': '+x+' is dead. '+c)}}
  else if(S.fed)M('The cat slept on the stairs all night. It wasn\'t worried about anything.');
  else if(L.length>=2)M(this.pick(['You woke up, and they were all standing round the bed. One of them said: go back to sleep.','Somebody had tucked you in. They\'d done it very tightly.']));
  E.night(this,log);
  if(this.sec.turned.length&&this.rnd()<.6){const t=this.sec.turned.shift();log.push(this.pick(['{x} is on the pavement outside. They nearly got as far as next door.','You can see {x} from the window. The sun came up before they found anywhere.']).replace('{x}',t))}
  if(!log.length)log.push(this.pick(['Nothing happened. You lie there and go over it, looking for the thing that happened.','It was a quiet night. In the morning all the doors in the house are open exactly the same amount.','You slept. You must have. You closed your eyes, and it was light.']));
  for(const g of this.inside())g.nights++;this.sec.dawn=log;this.fx('sleep',{log});this.later(3+log.length*3.4,()=>this.day())}
 day(){const S=this.S;S.phase='day';S.power=true;S.tv=0;S.ring=0;S.fed=0;S.red=0;S.yellow=0;S.door.back=null;S.en=Math.min(8,this.max+(this.sec.bonus||0));this.sec.bonus=0;E.morning(this);S.bodies=S.bodies.filter(b=>b.n!==1).map(b=>({...b,n:1}));for(const p of Object.values(S.players))p.bed=false;this.later(14,()=>{if(S.phase=='day')this.pair()});
  for(const g of this.leaving())g.out=0;for(const g of this.inside()){g.ev=null;g.tk=0;g.bd=0;this.settle(g)}
  if(S.cat){const I=this.inside(),L=I.filter(g=>g._l),g=L.length&&this.rnd()<.7?this.pick(L):I.length&&this.rnd()<.5?this.pick(I):null;const q=g&&SPOTS[g.spot].p;S.cat=g?{at:g.k,pos:[q[0]+(q[0]>5&&g.spot!=2?-.95:.95),q[1],q[2]-.35]}:{at:null,pos:[8.4,0,3.95]}}
  // some mornings one of them isn't where you left them
  if(S.night>1&&this.rnd()<.55){const g=this.pick(this.inside().filter(g=>!g.known&&!E.isKid(g)&&g.id!='coat')),e=this.pick(['bath','facewall','nosit','eat'].filter(e=>e!=this.sec.lev));if(g){this.sec.lev=e;const at={bath:POI.tubStand,facewall:POI.wallA,eat:POI.kitEat}[e];g.ev=e;g.pose='stand';g.pos=[...(at||SPOTS[g.spot].p)];if(e=='facewall'||e=='eat')g.pose='back'}}
  this.fx('day',{n:S.night});this.touch()}
 watch(){const S=this.S,i=S.night-1;if(S.tv)return;S.tv=1;const k=this.sec.active[SIGNDAY[S.night]];if(k&&!S.known.includes(k)){S.known.push(k);this.note(T.SIGNS[k].note)}if(i==5)this.note('Rumour: '+T.SIGNS[this.sec.rumour].t.toLowerCase()+'. It turned out he was fine.');if(i==12)this.note("The soldiers' password: '"+this.sec.phrase[0]+"'");this.touch()}
 castText(){const i=this.S.night-1,c=T.CAST[i],k=this.sec.active[SIGNDAY[i+1]];if(!c)return'(Snow.)';let s=c[0].replace('{phrase}',this.sec.phrase[0]);if(k)s+='|New sign. '+T.SIGNS[k].cast;if(!i||i%2)s+='|'+W.SKY[stage(i+1,1)-1];if(i==5)s+='|'+T.RUMOUR.replace('{t}',T.SIGNS[this.sec.rumour].t);if(i==7)s+="|The Ministry has asked me to say that there are no officers out tonight. None. If somebody knocks and tells you that he is one, he isn't.";return s+'|'+c[1]}
 // ---- time
 tick(dt){this.now+=dt;const S=this.S;for(let i=0;i<this.timers.length;i++){const t=this.timers[i];if(t.t<=this.now){this.timers.splice(i--,1);t.f()}}
  if((this.pq=(this.pq||0)-dt)<0){this.pq=4;if(this.rnd()<.5)this.pair()}
  // when the lights go, one of them gets up and goes and stands by the fuse box. they don't say so
  if(S.power)this.ck=0;else if(!this.ck&&S.phase=='night'){this.ck=1;this.crept=null;this.later(1.5,()=>{const c=this.inside().filter(g=>!g.ev&&!g.op&&!S.conv[g.k]&&!g.path.length&&g.pose!='lie');if(S.power||!c.length||this.rnd()>.7)return;const g=this.crept=this.pick(c);this.walk(g,[7.85,0,3.8])})}
  {const go=this.leaving(),near=go.some(g=>g.pos[1]<1&&g.pos[2]>5.4&&g.pos[0]>4);if(near&&!this.lv){this.lv=1;if(this.dc)this.dc.front=(this.dc.front||0)+1;if(!S.doorOpen.front){S.doorOpen.front=1;this.fx('door',{d:'front',open:1})}this.touch()}else if(!near&&this.lv==1){this.lv=2;this.later(.9,()=>{this.lv=0;if(S.phase!='open'){S.doorOpen.front=0;this.fx('door',{d:'front',open:0});this.touch()}})}}
  for(const g of [...this.inside(),...this.leaving()]){this.gaze(g,dt);if(g.show&&!g.known&&!S.conv[g.k]&&!g.path.length){const q=S.players[g.foc];if(q&&dist(q.pos,g.pos)<6.5&&roomOf(q.pos)==roomOf(g.pos)&&!Object.values(S.conv).some(c=>c.ps.includes(q.id))){g.show=0;const t=this.openUp(g,g.k,1);this.guestConv(g,t,'n');S.conv[g.k].ps.push(q.id)}}if(g.op&&!S.conv[g.k]&&this.now-g.opt>9){g.op=null;this.touch()}if(S.phase=='late'&&g.in&&!g.bd&&!g.op&&!S.conv[g.k]&&!g.path.length&&/^(sit|stand)$/.test(g.pose))this.lieDown(g);if(g.wait>0)g.wait-=dt*this.fast;else if(g.path.length&&!S.conv[g.k]){let step=dt*(g.out?1.35:1.05)*this.fast;while(step>0&&g.path.length){const t=g.path[0],d=Math.hypot(t[0]-g.pos[0],t[1]-g.pos[1],t[2]-g.pos[2]);if(d<=step){g.pos=[...t];g.path.shift();step-=d}else{const k=step/d;for(let i=0;i<3;i++)g.pos[i]+=(t[i]-g.pos[i])*k;step=0}}this.moved=true;if(!g.path.length){g.pose='stand';const f=g.then;g.then=null;if(f)f();this.touch()}}
  }
 }
 // what clients are allowed to know (no secrets)
 // who they're looking at. decided once, for the whole house: if they're facing you, they aren't facing your friend
 gaze(g,dt){const S=this.S,c=S.conv[g.k],F=q=>S.players[q]&&!S.players[q].out&&Math.abs(S.players[q].pos[1]-g.pos[1])<1.3?Math.hypot(S.players[q].pos[0]-g.pos[0],S.players[q].pos[2]-g.pos[2]):99;let best=null,bd=6;for(const q in S.players){const d=F(q)-(q==g.foc?.6:0);if(d<bd){bd=d;best=q}}
  const h=g.hd=g.hd||{m:'rest',t:5+Math.random()*12,a:0};h.t-=dt;if(c&&c.ps.length){g.foc=c.ps[0];h.m='rest';h.t=6;return}if(h.m!='snap')g.foc=best;const n=best?F(best):99;
  if(h.m=='rest'){if(h.t<0){h.m='away';h.a=(Math.random()<.5?-1:1)*(.7+Math.random()*.6);h.t=5+Math.random()*7}}else if(h.m=='away'){if(h.t<0||(n<1.5&&h.t<5)){const near=Object.keys(S.players).filter(q=>F(q)<4.5&&roomOf(S.players[q].pos)==roomOf(g.pos));if(near.length&&Math.random()<.6){g.foc=near[Math.random()*near.length|0];h.m='snap';h.t=3.4}else{h.m='rest';h.t=10+Math.random()*20}}}else if(h.t<0){h.m='rest';h.t=14+Math.random()*26}}
 view(){const S=this.S;const g={};for(const k in S.guests){const o=S.guests[k];if(!o.in&&!o.out)continue;g[k]={k,id:o.id,out:o.out?1:0,pos:o.pos.map(v=>+v.toFixed(2)),pose:o.pose,ev:o.ev,face:o.face,rot:o.rot,spot:o.spot,foc:o.foc||null,op:o.op,known:o.known,hm:o.hd?o.hd.m:'rest',ha:o.hd?+o.hd.a.toFixed(2):0,mv:o.path.length&&!S.conv[k]?1:0,to:o.to&&S.guests[o.to]&&S.guests[o.to].in?o.to:null,vs:[o._s.teeth,o._s.eyes],_e:S.phase=='late'&&o.pose=='lie'&&o._s.sleep>1?1:0}}
  return{night:S.night,phase:S.phase,power:S.power,en:S.en,max:this.max,items:S.items,cat:S.cat,fed:S.fed,red:S.red,known:S.known,notes:S.notes.slice(-60),guests:g,door:{front:S.door.front&&{kind:S.door.front.kind,id:S.door.front.id,op:this.sec.front&&this.sec.front.g?this.sec.front.g.op:null,vs:this.sec.front&&this.sec.front.g?[this.sec.front.g._s.teeth,this.sec.front.g._s.eyes]:[1,1]},back:S.door.back&&{kind:S.door.back.kind}},conv:S.conv,face:S.face,ring:S.ring,tv:S.tv,over:S.over,doorOpen:S.doorOpen,bodies:S.bodies,players:Object.fromEntries(Object.values(S.players).map(p=>[p.id,{id:p.id,name:p.name,av:p.av,hp:p.hp,bed:p.bed,out:p.out,pos:p.pos.map(q=>+q.toFixed(2)),yaw:+p.yaw.toFixed(2),pitch:+p.pitch.toFixed(2),light:p.light?1:0}]))}}
}
