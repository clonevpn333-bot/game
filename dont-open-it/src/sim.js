// The house's memory: every rule of the game, run on the host only. No drawing in here, so it can be tested without a browser.
import P,{IDS} from './people.js';
import * as T from './script.js';
import * as W from './world.js';
import {SPOTS,POI,ROOMS,UP} from './house.js';
export const ROOMT=11.5; // the cellar
export const NIGHTS=7;
const NODES={h0:[5.7,0,7.1],h1:[5.7,0,4.6],h2:[5.5,0,.9],s0:[4.5,0,6.0],s1:[4.5,UP,1.0],l0:[5.7,UP,1.1],l1:[5.7,UP,6.7],v0:[3.6,0,6.7],v1:[2.3,0,6.5],v2:[2.3,0,4.2],k0:[6.8,0,4.5],k1:[7.6,0,4.7],k2:[7.6,0,6.3],k3:[10.0,0,6.4],k4:[8.0,0,3.8],k5:[9.9,0,3.6],a0:[3.6,UP,6.7],a1:[2.2,UP,5.9],b0:[6.8,UP,6.7],b1:[8.1,UP,6.2],o0:[6.8,UP,1.1],o1:[8.1,UP,2.0],t0:[3.6,UP,.75],t1:[2.5,UP,1.1],p0:[5.6,0,9.4]};
const EDGES='p0-h0 h0-h1 h1-h2 h0-s0 s0-s1 s1-l0 l0-l1 h0-v0 v0-v1 v1-v2 h1-k0 k0-k1 k1-k2 k2-k3 k1-k4 k4-k5 l1-a0 a0-a1 l1-b0 b0-b1 l0-o0 o0-o1 l0-t0 t0-t1'.split(' ').map(e=>e.split('-'));
const dist=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*2.5,a[2]-b[2]);
export function roomOf(p){const f=p[1]>1.6?1:0;for(const r of ROOMS)if(r.f==f&&p[0]>=r.x0-.05&&p[0]<=r.x1+.05&&p[2]>=r.z0-.05&&p[2]<=r.z1+.05)return r.id;return -1}
export function route(a,b){const near=p=>{let k=null,d=1e9;for(const n in NODES){const same=roomOf(p)==roomOf(NODES[n])||roomOf(p)<0;const q=dist(p,NODES[n])+(same?0:20);if(q<d){d=q;k=n}}return k};const s=near(a),e=near(b);const from={[s]:null},q=[s];while(q.length){const n=q.shift();if(n==e)break;for(const[x,y]of EDGES){const m=x==n?y:y==n?x:null;if(m&&!(m in from)){from[m]=n;q.push(m)}}}const o=[];for(let n=e;n;n=from[n])o.unshift(NODES[n]);
 if(roomOf(a)==roomOf(b)&&roomOf(a)>=0)return[b];return[...o,b]}
const S_n=s=>s.S.night,cap=s=>s[0].toUpperCase()+s.slice(1),NUM=['no','one','two','three','four','five','six','seven','eight'];
export class Sim{
 constructor(seed,out,opt={}){this.r=seed>>>0||1;this.out=out||(()=>{});this.fast=opt.fast||1;this.keep=opt.keep||(()=>{});this.dirty=true;this.timers=[];this.now=0;
  if(opt.load){const d=JSON.parse(opt.load);this.r=d.r;this.S=d.S;this.sec=d.sec;this.S.players={};this.later(14,()=>{if(this.S.phase=='day')this.pair()});return}
  const ids=this.shuf(IDS.filter(i=>!opt.ids||opt.ids.includes(i)));{const near=18;for(const[a,b]of this.shuf(W.PAIRS.slice()).slice(0,6))for(const w of[a,b]){const i=ids.indexOf(w);if(i<0)continue;ids.splice(i,1);ids.splice(Math.max(0,ids.length-this.ri(near)),0,w)}}
  const sg=this.shuf(Object.keys(T.SIGNS).filter(k=>k!='sleep'));sg.splice(2+this.ri(4),0,'sleep');
  this.sec={ids,active:sg.slice(0,7),rumour:sg[7],phrase:T.PHRASES[this.ri(T.PHRASES.length)],turned:[],used:[],shotHuman:0,dawn:[]};
  this.S={night:1,phase:'night',power:true,en:2,items:{beer:2,kombucha:1},nums:['clerk','hole'],calls:{},called:{},med:1,ammo:3,known:[],notes:[],guests:{},door:{front:null,back:null},conv:{},players:{},face:0,ring:0,tv:0,gun:null,over:null,doorOpen:{front:0,back:0,inner:0},bodies:[],cat:null,fed:0,red:0,yellow:0,low:0,coffee:0,order:null,orderDay:0};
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
 lives(){return this.inside().filter(g=>!g._l)}
 get max(){const S=this.S;return Math.max(1,Math.min(6,[2,2,2,3,3,4,4,4][S.night]+Math.max(0,Object.keys(S.players).length-1)+(S.coffee>=S.night?1:0)-(S.low==S.night?1:0)))}
 get(i,n=1){this.S.items[i]=(this.S.items[i]||0)+n;this.touch()}
 // kombucha. the whole house, exactly as it is
 save(){const c={r:this.r,S:{...this.S,players:{},conv:{},gun:null,ring:0,door:{front:null,back:null},doorOpen:{front:0,back:0,inner:0}},sec:{...this.sec,front:null,back:null}};const d=JSON.parse(JSON.stringify(c));for(const g of Object.values(d.S.guests)){g.path=[];g.then=null;g.op=null;if(g.in&&g.spot>=0&&!g.ev)g.pos=[...SPOTS[g.spot].p];if(g.pose=='walk')g.pose='stand'}this.keep(JSON.stringify(d),this.S.night)}
 // ---- players
 join(id,name,av){this.S.players[id]={id,name:name||'Friend',av,hp:2,pos:[5.7,0,5.4+Object.keys(this.S.players).length*.4],yaw:0,pitch:0,light:false,bed:false,aim:null,peep:null,out:false};this.touch()}
 leave(id){if(this.S.gun==id)this.S.gun=null;delete this.S.players[id];for(const k in this.S.conv)this.bye(id,k);this.touch()}
 // ---- making people
 make(id,opt={}){const p=P[id];const lod=opt.visitor??(this.rnd()<.46);const sg={};const deg=w=>{let r=this.rnd();for(let i=0;i<4;i++){r-=w[i];if(r<0)return i}return 3};
  // a person can look terrible and a Visitor can look fine; only the weight of it leans one way
  for(const k in T.SIGNS){const act=this.sec.active.includes(k);sg[k]=lod?deg(act?[.12,.36,.34,.18]:[.46,.36,.14,.04]):deg([.48,.36,.13,.03])}
  const A=this.sec.active;if(lod){if(!A.some(k=>sg[k]>1))sg[this.pick(A)]=2+this.ri(2)}else{const bad=Object.keys(sg).filter(k=>sg[k]>1);for(const k of bad.slice(2))sg[k]=1}
  const sv={};for(const k in sg)sv[k]=this.ri(2);sv.odd=this.ri(T.ODD.length);
  if(lod)for(const k of this.shuf([...A]).slice(0,3))sg[k]=Math.max(sg[k],1);
  return{k:opt.k||id,id,trust:{timid:55,hostile:35,eager:70,calm:60}[p.t]+this.ri(12),nights:0,tk:0,pose:'stand',pos:[...POI.porch],path:[],in:false,asked:[],res:{},ev:null,gift:true,spot:-1,face:'n',asks:0,days:[],said:{},op:null,known:0,_k:T.KIND[id]||'gut',_o:lod&&this.rnd()<.36,_l:lod,_s:sg,_v:sv}}
 // what a check shows. It never says what it means.
 read(g,e){const v=g._s[e],p=P[g.id];if(e=='bag')return v==0?p.bag[0]:v==1?p.bag[0]+' '+T.ODD[g._v.odd]:v==2?p.bag[1]:p.bag[1]+' You close it again. It takes two goes.';return T.READ[e][v][g._v[e]].replaceAll('{r}',ROOMT)}
 // ---- a night
 planNight(){const S=this.S,n=S.night;S.phase='night';this.q=[];for(const p of Object.values(S.players))p.bed=false;const count=[0,4,3,3,3,3,3,2][n];
  // keep the first night honest: at least one person, at least one that isn't
  for(let i=0;i<count;i++){let l=this.rnd()<.46;if(n==1&&i==0)l=false;if(n==1&&i==2)l=true;const id=this.sec.ids.pop();if(!id)break;this.sec.used.push(id);this.q.push({kind:'stranger',g:this.make(id,{visitor:l}),show:l&&this.rnd()<(n==1?.5:.24)})}
  for(const p of Object.values(S.players))if(p.hp<=0)this.q.splice(1,0,{kind:'player',pid:p.id});
  if(n==4||n==6)this.q.splice(2,0,{kind:'ministry'});if(n==3||n==5||n==7)this.q.splice(n==7?1:2,0,{kind:'pale'});if(n==5)this.q.push({kind:'hunter',w:S.red?'eyes':this.pick(['eyes','teeth','nails'])});
  if((n==3||n==6)&&this.inside().length)this.q.splice(1,0,{kind:'double'});
  if(n==1)this.q.unshift({kind:'walt',id:'walt'});
  if(S.order){const f=n>2&&!this.sec.fake&&this.rnd()<.45;const o={kind:'van',id:'walt',i:S.order};if(f){const id=this.sec.ids.pop();if(id){this.sec.fake=1;o.g=this.make(id,{visitor:true});o.g.known=0;o.id=id}}this.q.unshift(o)}
  if(n==NIGHTS)this.q.push({kind:'soldier',real:false});
  this.nextKnock(n==1?14:20);
  // things that go wrong while you're busy at the door
  const all=['bath','facewall','teeth','eat','stairs','nosit','dontlook','power','child','innerk','tvself','whisper','whisper','bed0'];let pool=this.shuf(all.filter(e=>!(n<2&&['power','innerk','tvself'].includes(e))));
  if(n>=2)pool.splice(this.ri(3),0,'open');if(n==1)pool=['bath',...pool.filter(e=>e!='bath')];pool.splice(n==1?2:1+this.ri(3),0,'phone');pool.splice(2+this.ri(3),0,'pair');if(n>=2&&!S.cat)pool.unshift('cat');this.evq=pool;this.later(n==1?75:38,()=>this.event());this.touch()}
 nextKnock(s){this.later(s,()=>{const S=this.S;if(S.phase!='night'||S.over)return;if(S.door.front)return;const v=this.q.shift();if(!v){this.lateNight();return}
   if(v.kind=='double'){const c=this.pick(this.inside().filter(g=>!g.k.includes('#')));if(!c)return this.nextKnock(3);v.of=c.k;v.g=this.make(c.id,{k:c.id+'#',visitor:!c._l})}
   S.door.front={kind:v.kind,id:v.g?v.g.id:v.kind=='player'?v.pid:{pale:'landlord',hunter:'hugo',ministry:'soldier'}[v.kind]||v.id||v.kind,since:this.now,asked:[]};this.sec.front=v;this.knock('front',v.kind)})}
 knock(d,kind){const n=kind=='pale'?3:0;this.fx('knock',{d,slow:n});const v=this.S.door[d];if(!v)return;this.touch();this.later(n?15:11,()=>{if(this.S.door[d]===v){if(this.now-v.since>150/this.fast&&!this.S.conv[d]&&kind!='soldier'){this.gone(d,'ignored')}else if(!this.S.conv[d])this.knock(d,kind);else this.knockLater(d,kind,v)}})}
 knockLater(d,kind,v){this.later(8,()=>{if(this.S.door[d]===v){if(!this.S.conv[d])this.knock(d,kind);else this.knockLater(d,kind,v)}})}
 gone(d,why){const v=this.sec[d],S=this.S;S.door[d]=null;delete S.conv[d];if(!v)return;
  if(why=='ignored'&&d=='front'){if(v.kind=='pale'&&!this.inside().length){const p=this.pick(this.alive());if(p)return this.comeIn(p)}if(v.kind=='ministry')this.take(v,1);if(v.kind=='van'&&!v.g){this.get(v.i,v.i=='volt'?2:1);S.order=null;this.note('Walt left the order on the step: '+W.ITEMS[v.i].n+'.')}}
  this.fx('steps',{d});if(v.kind=='stranger'&&!v.g._l)this.sec.turned.push(P[v.g.id].n);if(v.kind=='player')this.q.push(v);this.touch();if(d=='front')this.nextKnock(15+this.rnd()*11)}
 freeSpot(){const u=this.inside().map(g=>g.spot);const f=SPOTS.map((_,i)=>i).filter(i=>!u.includes(i));return f.length?f[0+this.ri(Math.min(3,f.length))]:-1}
 admit(g,d='front'){const s=this.freeSpot();g.spot=s;g.in=true;g.pos=d=='front'?[5.6,0,8.7]:[9.9,0,2.0];this.S.guests[g.k]=g;this.S.doorOpen[d]=1;this.fx('door',{d,open:1});this.later(3.2,()=>{this.S.doorOpen[d]=0;this.fx('door',{d,open:0});this.touch()});this.walk(g,SPOTS[s].p);if(d=='front')g.path.unshift([5.65,0,7.2]);if(this.S.phase=='night'||this.S.phase=='day')this.later(28,()=>{if(/night|day|late/.test(this.S.phase)&&this.rnd()<.8)this.pair()});this.touch()}
 walk(g,to,then){g.path=route(g.pos,to).map(p=>[...p]);g.pose='walk';g.then=then||null;this.touch()}
 home(g){g.ev=null;if(g.spot>=0)this.walk(g,SPOTS[g.spot].p)}
 // what they say. a person tells you the same story all week. the others lie well, and get worse at it the longer you know them
 answer(g,a,door){const n=S_n(this);if(!g.days.includes(n))g.days.push(n);g.asks++;return a[g._l&&this.rnd()<(door?.3:Math.min(.85,.3+g.asks*.06+(g.days.length-1)*.15))?2:1]}
 // it stops pretending
 openUp(g,k,pre){const S=this.S,O=T.OPEN[g._k];g.op=g._k;g.known=1;g.ev=null;g.path=[];if(g.pose!='stand')g.pose='stand';g.opt=this.now;this.note(P[g.id].n+" isn't a person. They showed you.");this.fx('open',{g:k=='front'?'front':g.k,kind:g._k,pos:k=='front'?[5.6,1.5,8.6]:g.pos});for(const o of this.inside())if(o!=g&&!o._l)o.trust-=6;const t=(pre?O.pre+'|':'')+O.t.replaceAll('{n}',P[g.id].n.replace('Mrs. ','Mrs '));this.touch();return t}
 finale(){const S=this.S;if(S.phase=='final')return;S.phase='final';this.fx('dawn');this.later(10,()=>{if(S.over)return;S.door.front={kind:'soldier',id:'soldier',since:this.now,asked:[]};this.sec.front={kind:'soldier',real:true};this.knock('front','soldier')});this.touch()}
 end(id){const S=this.S;if(S.over)return;const H=this.inside().filter(g=>!g._l);const E=T.END[id];const nm=i=>H[i%Math.max(1,H.length)]?this.name(H[i%H.length]):'someone';
  const x=H.length?H.slice().sort((a,b)=>b.trust-a.trust)[0]:null;const y=H.find(g=>g!=x)||x;
  const l=E.l.map(s=>s.replaceAll('{x}',x?this.name(x):'someone').replaceAll('{y}',y?this.name(y):'someone'));const after=['vouch','return'].includes(id)?H.map(g=>[this.name(g),P[g.id].out]):[];
  const truth=[...Object.values(S.guests)].map(g=>({n:this.name(g),id:g.id,l:g._l,f:g.in?'stayed':g.fate||'gone'}));
  S.over={id,t:E.t,a:id=='vouch'&&x?x.id:E.a,l,after,truth};this.fx('end');this.touch()}
 leaveHouse(){const H=this.lives(),L=this.inside().filter(g=>g._l);if(L.length>=3&&L.length>H.length)this.end('full');else if(H.length>=2&&this.sec.shotHuman<2)this.end('vouch');else this.end('temp')}
 hurt(p,id){p.hp--;this.fx('hurt',{p:p.id});if(p.hp<=0)this.lose(p,id);this.touch()}
 lose(p,id){p.hp=0;p.out=true;if(this.S.gun==p.id)this.S.gun=null;if(!this.alive().length)this.later(3.5,()=>this.end(id));this.touch()}
 // you were on your own
 comeIn(p){const S=this.S;S.door.front=null;delete S.conv.front;S.power=false;this.fx('power',{on:false});this.fx('say',{n:'',text:T.PA.in.split('|')[1],to:p.id});this.fx('ll');this.note('The pale man asked if '+(p.name=='You'?'you were':p.name+' was')+' alone.');this.lose(p,'alone');if(this.alive().length)this.nextKnock(26)}
 // the Ministry takes one
 take(v,force){const S=this.S,I=this.inside();if(!I.length)return T.MIN.none;const g=I.find(g=>g.notice)||this.pick(I);g.in=false;g.fate='tested';delete S.conv[g.k];if(!g._l)this.sec.tested=(this.sec.tested||0)+1;let t=(force?T.MIN.no:g.notice?T.MIN.notice:T.MIN.rand);if(force){S.power=false;this.fx('power',{on:false})}if(S.night==4){this.get('notice',2);if(!force)t+=T.MIN.leave}this.note('The Ministry took '+this.name(g)+' for testing.');for(const o of this.inside())o.trust-=8;return t.replaceAll('{x}',this.name(g))}
 // ---- conversations: anyone nearby can join, anyone can answer
 conv(k,text,opts,o={}){const c=this.S.conv[k]||(this.S.conv[k]={ps:[],n:0});c.text=text;c.opts=opts;c.n++;c.face=o.face||'t';c.who=o.who||c.who||null;c.fx=o.fx||null;this.touch();return c}
 bye(pid,k){const c=this.S.conv[k];if(!c)return;c.ps=c.ps.filter(p=>p!=pid);if(!c.ps.length)delete this.S.conv[k];this.touch()}
 talk(pid,k){const S=this.S;if(S.over||S.phase=='sleep')return;for(const o in S.conv)if(o!=k)this.bye(pid,o);const c=S.conv[k];if(c){if(!c.ps.includes(pid))c.ps.push(pid);this.touch();return}
  const ok=this.open(pid,k);if(ok&&S.conv[k])S.conv[k].ps.push(pid)}
 O(k,t){return{k,t}}
 open(pid,k){const S=this.S,n=S.night,X=(t='(Leave it.)')=>this.O('x',t),look=(t,o)=>{this.conv(k,t,o||[X()],{who:'look'});return 1},by=(a)=>a[Math.min(a.length-1,n>=6?2:n>=3?1:0)];
  if(k=='front'&&S.phase=='day'){const t=T.LOOK.out[n>=6?2:n>=4?1:0];if(n>=4)this.note('The front door, by day. '+t.split('|')[1]);return look(t,[X('(Go back in.)')])}
  if(k=='front'||k=='back')return this.doorConv(k,null,true);
  if(k=='tv'){if(S.tvline){const l=S.tvline;S.tvline=null;this.conv(k,l,[X('(Turn it off.)')],{who:'tv'});return 1}this.conv(k,this.castText(),[...(n>1?[this.O('ch','(Change the channel.)')]:[]),X('(Turn it off.)')],{who:'tv'});this.watch();return 1}
  if(k=='phone')return this.phone();
  if(k=='inner'){const o=[this.O('listen','(Put your ear to it.)')];if(n>=4)o.push(this.O('pry','(Pull out the nails.)'));o.push(X('(Leave it shut.)'));this.conv(k,T.INNER[Math.min(7,n)][0],o,{who:'inner'});if(n>=4)this.note('Behind the nailed door: '+T.INNER[n][0].replace(/^\([^)]*\) /,''));S.innerk=0;return 1}
  if(k=='letter'){const t=W.PAPERS[n-1];this.note('On the hall table: '+t.replace(/\|/g,' '));return look(t,[X('(Put it back.)')])}
  if(k=='window')return look((S.phase=='day'?W.DAYVIEW:W.NIGHTVIEW)[n-1],[X('(Close the curtain.)')]);
  if(k=='fridge')return this.fridge();
  if(k=='mirror')return look(by(T.MIRROR.open)+(S.red?'|'+T.MIRROR.red:'')+(S.yellow?'|'+T.MIRROR.yellow:''),[...S.known.slice(-5).map(e=>this.O('mi:'+e,'(Check your '+{teeth:'teeth',nails:'hands',eyes:'eyes',temp:'temperature',photo:'picture',bag:'bag',sleep:'sleep',breath:'breath'}[e]+'.)')),X('(Put the sheet back.)')]);
  if(k=='cat'){if(!S.cat)return 0;const x=S.cat.at&&S.guests[S.cat.at];return look(S.fed?'(It\'s eaten. It\'s sitting very straight, facing the bedrooms. It\'s on duty.)':x&&x.in?'(A cat, singed down one side. It won\'t stop staring at '+this.name(x)+'.)':'(A cat, singed down one side. It looks at you for a long time. Then it decides that it doesn\'t mind.)',[...(S.items.catfood&&!S.fed?[this.O('feed','(Feed it. Everyone will be safe tonight.)')]:[]),this.O('pet','(Stroke it.)'),X('(Leave it alone.)')])}
  if(T.LOOK[k])return look(by(T.LOOK[k]));
  if(k=='bed'){if(S.phase=='late'){this.act(pid,'sleep');return 0}if(S.phase!='day')return look(T.LOOK.bedlook[0],[X('(Get up.)')]);return look(S.tv?'(You could lie down until it gets dark. Then they\'ll start knocking.)':'(You could lie down until it gets dark. Then they\'ll start knocking.)|(You haven\'t watched the television yet. You won\'t know what to look for.)',[this.O('dusk','(Sleep until it\'s dark.)'),X('(Get up.)')])}
  if(k[0]=='@'){const q=S.players[k.slice(1)];if(!q||q.id==pid)return 0;return look(q.name+' is standing very close to you.',[...['temp','photo','nails'].filter(e=>S.known.includes(e)).map(e=>this.O('p_'+e,{temp:'(Take their temperature.)',photo:'(Take their picture.)',nails:'(Look at their hands.)'}[e])),X('(Leave them be.)')])}
  const g=S.guests[k];if(!g||!g.in)return 0;if(g.path.length&&!g.ev){this.say(g,'One moment. I\'m just finding my place.');return 0}return this.guestConv(g)}
 // ---- the fridge
 fridge(t){const S=this.S,o=[];for(const i in S.items)if(S.items[i]>0&&W.ITEMS[i]&&!['notice','shell'].includes(i))o.push(this.O('it:'+i,cap(W.ITEMS[i].n)+(S.items[i]>1?' x'+S.items[i]:'')+'. '+cap(W.ITEMS[i].hint)));o.push(this.O('x','(Shut the fridge.)'));this.conv('fridge',t||(o.length>1?'(It\'s the only cool place in the house. You stand there a bit longer than you need to.)':'(Nothing in it but the light. The Larder Line delivers, if you\'ve got the number.)'),o,{who:'look'});return 1}
 drink(i){const S=this.S,I=W.ITEMS[i];if(!S.items[i])return;if(i=='catfood'){if(!S.cat)return this.fridge(I.use);if(S.fed)return this.fridge('(It\'s been fed. It\'s had enough.)');S.fed=1;S.items[i]--;this.fx('meow');return this.fridge('(The cat\'s there before you\'ve got the lid off.)|(Nobody gets hurt tonight.)')}
  if(i=='kombucha'){if(S.phase!='day')return this.fridge('(Better in the daytime, when it\'s quiet. It needs a minute to work.)');S.items[i]--;this.save();this.fx('drink');return this.fridge(I.use)}
  if(i=='coffee'?S.coffee>=S.night:S.en>=this.max)return this.fridge('(You don\'t need it yet. You\'re awake enough.)');S.items[i]--;if(i=='coffee'){S.coffee=S.night+3;S.en++;S.red=1}if(i=='volt'){S.en++;S.red=1}if(i=='beer'){S.en++;S.low=S.night+1}if(i=='smokes'){S.en=this.max;S.low=S.night+1;S.yellow=1}this.fx('drink');return this.fridge(I.use)}
 // ---- the telephone. it only works in the day. at night, it's the other way round
 phone(t){const S=this.S,k='phone';if(S.ring){S.ring=0;const L=this.inside().filter(g=>g._l),x=L.length&&this.rnd()<.8?this.pick(L):this.inside().length?this.pick(this.inside()):null;const l=x&&S.night>1&&this.rnd()<.4?T.PHONE[1].replaceAll('{x}',this.name(x)):this.pick(T.PHONE.filter((q,i)=>i!=1));this.note('The phone rang at night. '+l);this.conv(k,l,[this.O('x','(Hang up.)')],{who:'phone'});return 1}
  if(S.phase!='day'){this.conv(k,'(No tone. The lines only work in the day. If you listen for long enough, somebody else is listening too.)',[this.O('x','(Hang up.)')],{who:'phone'});return 1}
  const nm=c=>c=='larder'?W.LARDER.who:c[0]=='g'&&c[1]==':'?W.NUMS[c.slice(2)][0]:W.CALLS[c][0];const o=S.nums.filter(c=>c=='larder'||c[1]==':'||((S.calls[c]||1)<W.CALLS[c].length&&S.called[c]!=S.night)).slice(-6).map(c=>this.O('ph:'+c,nm(c)));o.push(this.O('x','(Hang up.)'));this.conv(k,t||(o.length>1?'(A dial tone. Who do you want to ring?)':'(A dial tone. You\'ve rung everybody you can ring today.)'),o,{who:'phone'});return 1}
 number(c,t){if(!this.S.nums.includes(c)){this.S.nums.push(c);this.note('A phone number: '+t+'.')}}
 dial(q){const S=this.S,k='phone',c=q.slice(3),put=(t,o)=>this.conv(k,t,[...(o||[]),this.O('x','(Hang up.)')],{who:'phone'});
  if(c=='larder'){if(S.order||(S.orderDay&&S.night<S.orderDay+2))return put(W.LARDER.wait.replace('{d}',S.orderDay+2));return put(W.LARDER.t,Object.keys(W.ITEMS).filter(i=>W.ITEMS[i].d<=S.night).map(i=>this.O('or:'+i,cap(W.ITEMS[i].n)+'. '+cap(W.ITEMS[i].hint))))}
  if(c[1]==':'){const id=c.slice(2),a=W.NUMS[id],g=S.guests[id];S.nums=S.nums.filter(x=>x!=c);const l=a[g&&g._l?2:1];this.note('You rang '+a[0]+' about '+P[id].n+'. '+l);return put(l)}
  const L=W.CALLS[c],i=S.calls[c]||1,l=L[i];if(!l)return this.phone();S.calls[c]=i+1;S.called[c]=S.night;this.sec.onl=l;this.note(L[0]+': '+l[0]);this.conv(k,l[0],l[1].map((t,j)=>this.O('call'+j,t)),{who:'phone'})}
 // ---- talking to whoever's staying. a bit each day. looking at them properly is what costs you
 topics(g){const p=P[g.id],o=[];const has=q=>g.asked.includes(q);p.i.forEach((q,i)=>i==0&&!has('i0')&&o.push(this.O('i0',q[0])));if(!has('m0')&&W.SEEN[g.id])o.push(this.O('m0',W.SEEN_Q));if(W.NUMS[g.id]&&!has('num')&&g.nights>=1&&!g.k.includes('#'))o.unshift(this.O('num','Is there anybody I could ring for you?'));p.q.forEach((q,i)=>{if(!has('q'+i))o.push(this.O('q'+i,q[0]))});if(p.i[1]&&!has('i1'))o.push(this.O('i1',p.i[1][0]));if(!has('m1'))o.push(this.O('m1',W.DOWN_Q));return g.tk>=3?[]:o.slice(0,2)}
 guestConv(g,text,face){const S=this.S,p=P[g.id],k=g.k,chk=()=>this.O('exam','(Check them. 1 energy.)');
  if(g.pose=='lie'){const o=[];if(S.known.includes('sleep')&&g.res.sleep===undefined)o.push(this.O('e_sleep',T.ASK.sleep+'  1 energy'));o.push(this.O('wake','(Wake them.)'),this.O('x','(Let them sleep.)'));this.conv(k,text||'(Asleep. On their back, hands folded, like somebody told them that\'s how it\'s done.)',o,{who:g.id,face:'c'});return 1}
  if(g.ev&&T.EV[g.ev]){const e=T.EV[g.ev];const o=e.o.map((t,i)=>this.O('ev'+i,t)).filter(o=>o.k=='ev2'||!g.asked.includes(g.ev+o.k));if(!o.some(q=>q.k=='ev2'))o.push(this.O('x','(Step back.)'));this.conv(k,text||e.who,o,{who:g.id,face:face||(g.pose=='back'?'k':'n')});return 1}
  if(g.known){this.conv(k,text||(g.deal?'I said I\'d be good.':'You know what I am. What are you going to do about it?'),this.openOpts(g),{who:g.id,face:face||'n'});return 1}
  const o=this.topics(g),done=!o.length;o.push(chk());if(S.items.notice&&!g.notice&&S.night<6+(S.phase!='day'?0:1))o.push(this.O('notice','(Give them a Ministry notice.)'));o.push(this.O('evict','You have to leave.'),this.O('x','(Walk away.)'));
  this.conv(k,text||(done?'(They don\'t want to talk any more today.)':this.greet(g)),o,{who:g.id,face:face||'n'});return 1}
 greet(g){const t=g.trust;if(t<18)return this.pick(['(They look at the wall beside your head.)','What is it now?','(They\'ve moved their bag to the other side, away from you.)']);if(t<45)return this.pick(['Yes?','Have I done something?','Is it about last night?']);return this.pick(['Hello again.','You\'re up. Good. I don\'t like it when it\'s quiet.','It\'s so hot. You don\'t even look hot.','It\'s a nice house. Have you always lived here?','Everyone all right?'])}
 doorConv(d,text,first){const S=this.S,v=S.door[d],w=this.sec[d],X=t=>this.O('x',t);
  if(!v){this.conv(d,d=='front'?this.pick(['(The porch. The path. The gate. Nobody.)','(Nobody. The gate is open. You\'re nearly sure that it was shut.)','(Nobody. There\'s a mark on the glass, on the outside, at the height of your eye.)']):S.phase=='day'?'(The yard\'s white. The washing line has melted.)':'(The yard. The washing line. Somebody\'s washing.)',[X('(Step back.)')],{who:'none',face:'none'});return 1}
  const put=(t,o,who,face)=>{this.conv(d,t,o,{who,face:face||(first?'n':'t')});return 1};
  if(v.kind=='child')return put(text||T.CHILD[v.l],[this.O('c_who','Whose child are you?'),this.O('c_open','(Open the back door.)'),this.O('c_no','(Don\'t answer.)')],'child','none');
  if(v.kind=='cat')return put('(Something\'s scratching, low down.)|(It\'s a cat. It\'s singed all down one side. It isn\'t asking.)',[this.O('cat_in','(Let the cat in.)'),this.O('cat_no','(Leave it.)')],'cat','none');
  if(v.kind=='player'){const p=S.players[v.id];return put(text||"(It's "+(p?p.name:'them')+". Standing on the path, looking at the house, as if trying to remember which one it is.)",[this.O('p_in','(Let them in.)'),this.O('turn','(Leave them out there.)')],'player:'+v.id)}
  if(v.kind=='pale')return put(text||T.PALE[S.night]||T.PALE[3],[this.O('a_no',"No. There are people in here."),this.O('a_yes','Yes. It\'s only me.'),this.O('a_shh','(Don\'t say a word.)'),...(S.gun&&S.ammo>0?[this.O('a_shoot','(Shoot him through the door.)')]:[])],'landlord');
  if(v.kind=='walt'){const i=v.asked.length;return put(text||T.WALT[i],[...(i<2?[this.O('w_next',['How do I know who to pick?','What if I need anything?'][i])]:[]),this.O('w_bye','Goodnight, Walt.')],'walt')}
  if(v.kind=='van')return put(text||(w.g?T.VAN.fake:T.VAN.real[S.night%3]).replaceAll('{x}',cap(W.ITEMS[w.i].n)),[this.O('v_in','(Open the door.)'),...(v.asked.length?[]:[this.O('v_who',w.g?T.VAN.ask[0]:'How do I know it\'s you?')]),this.O('v_no','(Don\'t open it.)')],v.id);
  if(v.kind=='hunter')return put(text||T.HUNT.open.replace('{w}',T.HUNT.w[w.w]),[this.O('h_do','(Do it.)'),this.O('h_no','No.')],'hugo');
  if(v.kind=='ministry')return put(text||T.MIN.open,[this.O('n_in','(Open the door.)'),this.O('n_no',"You're not taking anybody.")],'soldier','n');
  if(v.kind=='soldier')return put(text||(w.real?"Army. Truck's at the end of the road. We've got ten minutes before the sun. How many inside?":"Army. Good evening. We are here for all of you. Would you open the door?"),[...(v.asked.length?[]:[this.O('s_ph',"What's the password?")]),this.O('s_open','(Open the door.)'),this.O('s_no',"(Don't open it.)")],'soldier','n');
  const g=w.g,p=P[g.id],inn=this.O('in',this.freeSpot()<0?'(No beds left.)':g.known?'(Let it in anyway.)':'(Let them in.)'),no=this.O('turn',g.known?'(Keep it shut.)':'(Don\'t open it.)');
  if(g.known)return put(text||'Well? Can I come in?',[inn,no],g.id,'n');
  const o=[];if(v.kind=='double'&&!g.asked.includes('dbl'))o.push(this.O('dbl',"You're already inside."));p.q.forEach((q,i)=>{if(!g.asked.includes('q'+i)&&o.length<2)o.push(this.O('q'+i,q[0]))});if(v.bribe)o.length=0;o.push(inn,no);
  return put(text||(v.kind=='double'?'('+p.n+'. The same clothes, the same face. The one you let in.)|Please. Whatever\'s in there with you, it isn\'t me.':p.knock),o,g.id)}
 opt(pid,k,i,n){const S=this.S,c=S.conv[k];if(!c||!c.ps.includes(pid)||c.n!=n||S.over)return;const o=c.opts[i];if(!o)return;const q=o.k;if(q=='x'){this.bye(pid,k);return}const end=()=>{delete S.conv[k];this.touch()},X=t=>[this.O('x',t)];
  const g=S.guests[k];
  if(k=='phone'){if(/^call\d$/.test(q)){const l=this.sec.onl;if(!l)return end();this.note('They said: '+l[2][+q[4]]);this.conv(k,l[2][+q[4]],X('(Hang up.)'),{who:'phone'});return}if(q.startsWith('ph:'))return this.dial(q);if(q.startsWith('or:')){const i=q.slice(3);if(S.order||!W.ITEMS[i])return end();S.order=i;S.orderDay=S.night;this.note('Ordered '+W.ITEMS[i].n+'. It comes tonight. Walt brings it.');this.conv(k,W.LARDER.ok.replace('{x}',cap(W.ITEMS[i].n)),X('(Hang up.)'),{who:'phone'});return}return end()}
  if(k=='tv'){if(q=='ch'){const c2=W.CH2[(S.night-1)%W.CH2.length];if(c2[1])this.number(c2[1],c2[1]=='larder'?W.LARDER.who:W.CALLS[c2[1]][0]);this.conv(k,c2[0],X('(Turn it off.)'),{who:'tv'})}return}
  if(k=='fridge')return this.drink(q.slice(3));
  if(k=='mirror'){const e=q.slice(3),a=T.MIRROR[e];const t=a[S.night>=5?1:0].replaceAll('{r}',ROOMT);this.note('In the mirror: '+t);this.conv(k,'('+t+')',c.opts.filter(x=>x.k!=q),{who:'look'});return}
  if(k=='cat'){if(q=='feed'){if(S.items.catfood&&!S.fed){S.items.catfood--;S.fed=1;this.fx('meow')}this.conv(k,'(It eats like it\'s angry. Then it goes and sits at the top of the stairs.)|(Nobody gets hurt tonight.)',X('(Good cat.)'),{who:'look'});return}this.fx('purr');this.conv(k,'(It lets you. It\'s the hottest thing in the house. It leans on you, and goes to sleep, as if you were a cold wall.)',X('(Don\'t move.)'),{who:'look'});return}
  if(k=='bed'){end();if(q=='dusk')this.act(pid,'sleep');return}
  if(k=='inner'){if(q=='listen'){this.conv(k,this.pick(["(Breathing. More than one. One of them stops when you do.)","(Somebody on the other side has got their ear against it, too.)","(A woman's voice, very low, reading a story. She's doing it from memory.)"]),c.opts.filter(x=>x.k!='listen'),{who:'inner'});return}
   if(q=='pry'){this.conv(k,"(The nails are on your side.)|(Whoever's in there didn't lock you out. Somebody locked them in. You're almost sure you'd remember.)",[this.O('pry2','(Open it.)'),this.O('x',"(Don't open it.)")],{who:'inner'});return}
   if(q=='pry2'){end();S.doorOpen.inner=1;this.fx('door',{d:'inner',open:1});const go=S.phase=='final'&&S.door.front&&this.sec.front.real&&this.lives().length>=2&&this.sec.shotHuman<2;S.phase='open';this.later(4,()=>this.end(go?'return':'family'))}return}
  if(k[0]=='@'){const t=S.players[k.slice(1)];const w=q.slice(2);if(!t||!T.SELF[w])return end();const s=T.SELF[w].replaceAll('{p}',t.name).replaceAll('{r}',ROOMT);this.note(s);this.fx('exam',{ps:c.ps,e:w,v:1,a:t.av,self:1,x:s});this.conv(k,s,X('(Say nothing about it.)'));return}
  if(k=='front'||k=='back')return this.doorOpt(pid,k,q,c,end);
  if(!g)return end();const p=P[g.id];
  if(/^[iqm]\d$/.test(q)){const dn=k=>{const a=W.DOWN[k];return a[(g.id.charCodeAt(0)*7+g.id.charCodeAt(1)*3+g.id.length)%a.length]},a=q=='m0'?['',...W.SEEN[g.id]]:q=='m1'?['',dn(0),dn(1)]:(q[0]=='i'?p.i:p.q)[+q[1]];g.asked.push(q);g.tk++;if(g._l&&!g.known&&g.asks>=4&&g.days.length>=2){g.asks++;return this.guestConv(g,this.openUp(g,k,1),'n')}
   g.trust+=2;let t=this.answer(g,a);this.note(p.n+': '+t);if(g.gift&&g.nights>=1){g.gift=false;t+='|'+this.gift(g)}return this.guestConv(g,t,'t')}
  if(q=='num'){g.asked.push('num');const a=W.NUMS[g.id];this.number('g:'+g.id,a[0]);return this.guestConv(g,(a[0][0]==a[0][0].toUpperCase()?'':'')+cap(a[0].replace(/^(His|Her|Their) /,'My ').replace(/, (his|her|their) /,', my '))+'. Would you? (They write the number down. The phone only works in the day.)','n')}
  if(q=='notice'){if(S.items.notice){S.items.notice--;g.notice=1;g.trust-=30;this.note('You gave '+p.n+' a Ministry notice.')}return this.guestConv(g,g._l?'Oh! Is this for me? (They fold it up very carefully, and put it in their pocket.)':'What is it? ...What does it mean, "selected"?','f')}
  if(q.startsWith('k_')){const w=q.slice(2);if(w=='stay'){g.deal=this.rnd()<.5?'keeps':'lies';g.trust=99;for(const o of this.inside())if(o!=g&&!o._l)o.trust-=15;return this.guestConv(g,T.OPENQ.stay[1][0],'n')}g.asked.push(q);let t;if(w=='who'){const L=this.inside().filter(o=>o!=g&&o._l&&!o.known),H=this.inside().filter(o=>o!=g&&!o._l);const x=L.length&&this.rnd()<.8?this.pick(L):H.length&&this.rnd()<.4?this.pick(H):null;t=x?this.pick(T.OPENWHO).replaceAll('{x}',this.name(x)):T.OPENNONE;if(x)this.note(p.n+' said '+this.name(x)+' is one too. It might be lying.')}else t=this.pick(T.OPENQ[w][1]);return this.guestConv(g,t,'t')}
  if(q=='exam'){const os=S.known.filter(e=>e!='sleep'&&g.res[e]===undefined).map(e=>this.O('e_'+e,T.ASK[e]));const t=!S.known.length?'(You don\'t know what to look for yet. It\'ll be on the television.)':!os.length?'(You\'ve checked everything they\'ve told you to check. There\'ll be something new on the television tomorrow.)':S.en<=0?'(You\'re too tired to look properly. You\'d miss it.)|(There might be something in the fridge.)':this.pick(['...All right.','If you think it\'ll help.','Do I have to?','Everyone has to, is that it?']);this.conv(k,t,[...(S.en>0?os:[]),this.O('back','(Never mind.)')],{who:g.id,face:'s'});return}
  if(q=='back')return this.guestConv(g);
  if(q.startsWith('e_')){const e=q.slice(2);if(S.en<=0)return this.guestConv(g,'(You\'re too tired to look properly. You\'d miss it.)|(There might be something in the fridge.)');S.en--;
   const v=g._s[e];g.res[e]=v;const txt=this.read(g,e);this.note(p.n+' / '+T.SIGNS[e].t+': '+txt.replace(/\|/g,' '));this.fx('exam',{ps:c.ps,e,v,a:g.id,x:txt});const os=e=='sleep'?[this.O('x','(Step back.)')]:[this.O('exam','(Check something else. 1 energy.)'),this.O('back','Thank you.')];this.conv(k,'('+txt+')',os,{who:g.id,face:e=='teeth'?'m':e=='sleep'?'c':'n'});return}
  if(q=='wake'){g.pose='stand';g.pos=[...SPOTS[g.spot].p];g.trust-=6;return this.guestConv(g,g._l?'(The eyes are open before you\'ve touched them.) Is it time?':'What? What is it? Is it in here?','f')}
  if(q=='evict'){const d=S.phase=='day';this.conv(k,d?(g._l?'Now? ...All right. (They don\'t even look at the window.)':this.pick(["It's DAY. It's daytime. You can't. You can't.","I'll burn. You know I'll burn. Wait till it's dark. Please."])):g._l?"But I've only just got the hang of it.":this.pick(["Out there? You've seen what's out there.","You let me in. You LET me in.","Please. I'll sleep in the hall. I'll sleep standing up."]),[this.O('evict2',d?'(Put them out in the sun.)':'(Open the front door.)'),this.O('back','(Let them stay.)')],{who:g.id,face:'f'});return}
  if(q=='evict2'){end();const d=S.phase=='day';g.in=false;g.fate=d&&!g._l?'burned':'sent out';if(d){if(!g._l){this.sec.shotHuman++;this.note(p.n+' was a person. The sun did it.')}else this.note(p.n+' walked off down the road in the sun. It didn\'t hurt them at all.');this.later(1.6,()=>this.fx('say',{n:'',text:g._l?'(They walk down the path in the full sun. Nothing happens to them. They wave.)':'(You don\'t watch. You can hear it. It doesn\'t take very long.)',to:pid}))}else if(!g._l)this.sec.turned.push(p.n);this.fx('door',{d:'front',open:1});S.doorOpen.front=1;this.later(3,()=>{S.doorOpen.front=0;this.fx('door',{d:'front',open:0});this.touch()});for(const o of this.inside())o.trust-=8;this.touch();return}
  if(q.startsWith('ev')){const e=T.EV[g.ev];if(!e)return end();const i=+q[2];if(i<2)g.asked.push(g.ev+q);if(i==0)return this.guestConv(g,g._l?e.l:e.h,'t');if(i==1||g.ev=='all'){const yes=g.trust>38||S.gun==pid||g.ev=='all';if(yes){const was=g.ev;if(was=='all'){for(const o of this.inside())if(o.ev=='all'){if(S.phase=='late'){o.ev=null;this.lieDown(o)}else this.home(o)}}else if(S.phase=='late'){g.ev=null;this.lieDown(g)}else this.home(g);this.conv(k,e.give,[this.O('x','(Let them go.)')],{who:g.id,face:'n'});return}return this.guestConv(g,e.keep,'n')}
   end();return}}
 gift(g){const S=this.S,[w,n,l]=P[g.id].g;if(w=='ammo')S.ammo+=n;else if(w=='medicine')S.med++;else S.en=Math.min(6,S.en+1);this.fx('gift',{w,n});return l+'|'+{ammo:'(+'+n+' shells.)',medicine:'(Medicine. It\'ll patch one of you up overnight.)',food:'(You eat it. +1 energy.)',battery:'(Fresh batteries. +1 energy.)'}[w]}
 doorOpt(pid,k,q,c,end){const S=this.S,v=S.door[k],w=this.sec[k],me=S.players[pid];if(!v)return end();
  const shut=(d='front',t=2.6)=>{S.doorOpen[d]=1;this.fx('door',{d,open:1});this.later(t,()=>{S.doorOpen[d]=0;this.fx('door',{d,open:0});this.touch()})};
  const done=(t,s=20)=>{this.conv(k,t,[this.O('x','(Step back.)')],{who:v.id,face:'t'});if(S.door.front===v)S.door.front=null;this.nextKnock(s)};
  if(v.kind=='child'){if(q=='c_who')return this.doorConv(k,this.pick(['Yours.','The lady who was here before.','I don\'t know. I was hoping you\'d say.']));end();S.door.back=null;if(q=='c_open'){shut('back');this.note("There was nobody at the back door. Something small went past your leg. You didn't hear it leave.");this.fx('say',{n:'',text:"(There's nobody there. Something small and dusty goes past your leg, into the house.)",to:pid});this.later(20,()=>{S.power=false;this.fx('power',{on:false,giggle:1});this.touch()})}return this.touch()}
  if(v.kind=='cat'){end();S.door.back=null;if(q=='cat_in'){shut('back');S.cat={pos:[9.3,0,3.5],at:null};this.fx('meow');this.note('A cat came in the back door. If it\'s fed, it keeps everybody safe for a night. The Larder Line sells cat food.')}return this.touch()}
  if(v.kind=='player'){if(q=='turn'){end();return this.gone(k,'turn')}end();const p=S.players[v.id];if(p){p.hp=1;p.out=false;p.tp=[5.6,0,7.2];this.fx('back',{id:p.id})}S.door.front=null;shut();this.nextKnock(18);return this.touch()}
  if(v.kind=='pale'){const H=this.lives().length,I=this.inside().length;if(q=='a_shoot'){S.ammo--;this.fx('blast',{pos:POI.front});return done(T.PA.shoot)}if(q=='a_yes'||!I){this.conv(k,T.PA.in.split('|')[0],[],{who:'landlord',face:'m'});this.later(2.2,()=>this.comeIn(me));return}
   if(!H)return done(T.PA.none);const t=this.pick(T.PA.hear).replace('{n}',NUM[H]).replace('{N}',cap(NUM[H])).replace('{n}',NUM[H]).replace('One hearts','One heart').replace('one warm ones','one warm one').replace('to them for','to '+(H==1?'it':'them')+' for');this.note('The pale man listened at the door. He could hear '+NUM[H]+(H==1?' heart.':' hearts.'));return done(t)}
  if(v.kind=='walt'){if(q=='w_next'){v.asked.push(1);return this.doorConv(k)}end();this.note('Walt: people in the house keep the tall pale man out. One Visitor on its own won\'t do much. Two, and somebody dies.');return this.gone(k,'turn')}
  if(v.kind=='van'){if(q=='v_who'){v.asked.push(1);return this.doorConv(k,w.g?T.VAN.ask[1]:'Because I\'m sweating like a pig. They don\'t.')}if(q=='v_no'){end();S.door.front=null;if(!w.g)S.order=null;return this.gone2()}S.order=null;if(w.g){end();S.door.front=null;w.g.show=1;w.g.known=0;this.note('That wasn\'t Walt.');this.fx('say',{n:'',text:'(There isn\'t a van. There isn\'t a box. It\'s already in the hall.)',to:pid});if(this.freeSpot()>=0)this.admit(w.g,k);this.nextKnock(24);return}const i=w.i,n=i=='volt'?2:1;this.get(i,n);shut();this.fx('gift',{});return done('(You open it as far as the chain. A hand, a box, a wink.)|(+'+cap(W.ITEMS[i].a)+'. It\'s in the fridge.)',14)}
  if(v.kind=='hunter'){const red=w.w=='eyes'&&S.red,H=this.lives().length;const bad=q=='h_no'?T.HUNT.no:red?T.HUNT.bad:!H?T.HUNT.empty:null;if(bad){this.fx('blast',{pos:POI.front});done(bad);this.hurt(me,'hunted');return}S.ammo+=2;return done(T.HUNT.ok)}
  if(v.kind=='ministry'){const t=this.take(v,q=='n_no');if(q!='n_no')shut();return done(t)}
  if(v.kind=='soldier'){if(q=='s_ph'){v.asked.push('ph');return this.doorConv(k,"'"+this.sec.phrase[w.real?0:1]+"'.")}
   if(q=='s_open'){end();S.doorOpen.front=1;this.fx('door',{d:'front',open:1});S.phase='open';this.later(2.5,()=>w.real?this.leaveHouse():this.end('falseconvoy'));return}
   if(q=='s_no'){end();if(w.real){S.phase='open';S.door.front=null;this.later(2,()=>this.end('home'))}else{S.door.front=null;this.fx('steps',{d:'front'});this.note('They went away without arguing. Soldiers would have argued.');this.nextKnock(12)}return}return}
  const g=w.g,p=P[g.id];
  if(/^q\d$/.test(q)){const a=p.q[+q[1]];g.asked.push(q);if(v.kind=='stranger'&&w.show&&g.asked.filter(x=>/^q/.test(x)).length>=2){g.known=1;return this.doorConv(k,this.openUp(g,'front',1))}return this.doorConv(k,this.answer(g,a,1))}
  if(q=='dbl'){g.asked.push('dbl');return this.doorConv(k,g._l?"Yes. I know. I'd like to swap.":"No. No, that's not me. Ask it something. Ask it anything I told you out here.")}
  if(q=='turn'){if(v.kind=='stranger'&&!v.bribe&&!g.known&&this.freeSpot()>=0&&this.rnd()<.3){v.bribe=this.pick(['beer','volt','kombucha','smokes','catfood','coffee']);return this.doorConv(k,'Wait! Wait. I\'ve got '+W.ITEMS[v.bribe].a+'. You can have it. Please.')}this.fx('say',{n:p.n,a:g.id,v:p.v,text:g._l?this.pick(['That\'s all right. I\'ll try the back.','Another time, then.','(They keep smiling. They go backwards down the path.)']):this.pick(['You\'re a person. I can hear you\'re a person. How can you —','I\'ll stand on the porch. Just let me stand on the porch.','God forgive you.']),door:1,ps:c.ps});end();return this.gone(k,'turn')}
  if(q=='in'){if(this.freeSpot()<0)return this.doorConv(k,'(Every bed is taken. Somebody would have to go.)');end();S.door.front=null;if(v.bribe){this.get(v.bribe,v.bribe=='volt'?2:1);this.fx('gift',{});this.note(p.n+' gave you '+W.ITEMS[v.bribe].a+'. It\'s in the fridge.')}this.admit(g,k);this.nextKnock(20+this.rnd()*13);return}}
 gone2(){this.fx('steps',{d:'front'});this.nextKnock(14);this.touch()}
 // ---- things players do
 act(pid,a,x){const S=this.S,p=S.players[pid];if(!p||S.over)return;
  switch(a){case'talk':this.talk(pid,x);break;case'opt':this.opt(pid,x.k,x.i,x.n);break;case'bye':this.bye(pid,x);break;
  case'gun':if(S.gun==pid)S.gun=null;else if(!S.gun&&p.hp>0)S.gun=pid;this.fx('gun');this.touch();break;
  case'fire':this.fire(pid,x);break;
  case'fuse':if(!S.power){S.power=true;this.fx('power',{on:true});const c=this.inside().filter(g=>!g.ev&&!g.path.length&&g.pose!='lie');if(c.length&&this.rnd()<.6){const g=this.pick(c);const y=p.yaw;g.pos=[p.pos[0]+Math.sin(y)*.0+.9,0,Math.min(7.4,p.pos[2]+.9)];g.pose='stand';this.later(1.4,()=>{this.say(g,this.pick(['Oh, good. I was holding my breath.','You found it. I\'d been standing right here.','That\'s better. I could see you fine before.']),pid);this.later(4,()=>this.home(g))})}this.touch()}break;
  case'sleep':if((S.phase=='late'||S.phase=='day')&&p.hp>0){p.bed=!p.bed;this.touch();const ph=S.phase;if(this.alive().every(q=>q.bed))this.later(1.5,()=>{if(S.phase==ph&&this.alive().every(q=>q.bed)){if(ph=='late')this.sleep();else{S.conv={};this.fx('dusk',{n:S.night});this.planNight()}}})}break;
  case'wall':if(p.hp<=0)this.fx('knockat',{pos:x});break;}}
 fire(pid,x){const S=this.S,p=S.players[pid];if(S.gun!=pid)return;if(S.ammo<=0){this.fx('click',{pos:p.pos});return}S.ammo--;this.fx('blast',{pos:p.pos,by:pid});const g=x&&S.guests[x];if(g&&g.in){g.in=false;g.fate='shot';g.pose='dead';delete S.conv[g.k];S.bodies.push({id:g.id,k:g._l?'plaster':'blood',pos:[g.pos[0],g.pos[1]>1.6?UP:0,g.pos[2]]});if(!g._l){this.sec.shotHuman++;this.note(this.name(g)+' was a person.')}else this.note(this.name(g)+' was full of soil. All the way through.');for(const o of this.inside()){o.trust-=g._l?6:26;}
    this.later(1.2,()=>this.fx('say',{n:'',text:g._l?'(It doesn\'t bleed. It pours. Under the skin it\'s all soil, and roots, and it keeps coming out for a while.)':'(It\'s red. It\'s so red, and it\'s warm. It keeps on being warm.)',to:pid}))}this.touch()}
 input(pid,d){const p=this.S.players[pid];if(!p)return;p.pos=d.p;p.yaw=d.y;p.pitch=d.t;p.light=d.l;p.aim=d.a||null;p.peep=d.e||null}
 openOpts(g){const o=[];for(const k of['what','want','who'])if(!g.asked.includes('k_'+k)&&o.length<2)o.push(this.O('k_'+k,T.OPENQ[k][0]));o.push(this.O('evict2','(Open the front door. Make it leave.)'));if(!g.deal)o.push(this.O('k_stay',T.OPENQ.stay[0]));o.push(this.O('x','(Walk away.)'));return o}
 // ---- things that happen
 event(force){const S=this.S;if((S.phase!='night'&&S.phase!='late')||S.over)return;const e=force||this.evq.shift();if(!force)this.later(S.phase=='late'?30:34+this.rnd()*22,()=>this.event());if(!e)return;
  const free=this.inside().filter(g=>!g.ev&&!g.path.length&&!S.conv[g.k]&&!g.k.includes('#'));const want=k=>free.find(g=>P[g.id].ev==k)||(free.length?this.pick(free):null);
  const place=(g,k,to,pose)=>{g.ev=k;this.walk(g,to,()=>{g.pose=pose||'stand';this.fx('ev',{e:k,pos:g.pos,g:g.k})})};let g;
  switch(e){
  case'bath':if(g=want('bath'))place(g,'bath',POI.tubStand);break;
  case'facewall':if(g=want('facewall'))place(g,'facewall',POI.wallA,'back');break;
  case'nosit':if(g=want('nosit')){g.ev='nosit';this.fx('ev',{e,pos:g.pos,g:g.k})}break;
  case'eat':if(g=want('eat')){place(g,'eat',POI.kitEat,'back')}break;
  case'stairs':if(g=want('stairs'))place(g,'stairs',POI.stairTop);break;
  case'dontlook':if(g=want('dontlook')){place(g,'dontlook',POI.hallEnd);g.stalk=0}break;
  case'teeth':if(g=want('teeth')){g.ev='teeth';const p=this.pick(this.alive());if(p)this.say(g,"Psst. Could I ask you something?",p.id)}break;
  case'phone':S.ring=1;this.fx('ring');this.later(24,()=>{if(S.ring){S.ring=0;this.touch()}});break;
  case'power':S.power=false;this.fx('power',{on:false});break;
  case'cat':if(!S.door.back&&!S.cat){S.door.back={kind:'cat',id:'cat',since:this.now,asked:[]};this.sec.back={kind:'cat'};this.knock('back','cat')}break;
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
 lateNight(){const S=this.S;if(S.phase!='night')return;if(S.night==NIGHTS){this.finale();return}S.phase='late';for(const g of this.inside())if(!g.ev&&!S.conv[g.k]){this.lieDown(g)}if(S.night>=3&&this.rnd()<.75)this.later(9,()=>{for(const g of this.inside())if(g.pose=='lie')g.pose='stand';this.event('all')});this.fx('late');this.note('Night '+S.night+': nobody else is coming.');this.touch()}
 lieDown(g){if(g.spot<0)return;const L=SPOTS[g.spot].lie;this.walk(g,SPOTS[g.spot].p,()=>{if(this.S.phase=='late'){g.pose='lie';g.pos=[L[0],L[1],L[2]];g.rot=L[3]}})}
 // ---- sleep, and what happened while you did
 sleep(){const S=this.S,n=S.night;S.phase='sleep';S.conv={};const log=[];const gun=S.players[S.gun],armed=gun&&gun.hp>0&&S.ammo>0?gun:null;const L=this.shuf(this.inside().filter(g=>g._l&&g.deal!='keeps')),kp=this.inside().find(o=>o.deal=='keeps');
  if(S.face==0&&this.inside().some(g=>g.ev=='facewall')){S.face=1;log.push('In the back bedroom there\'s a face in the wallpaper. Not on it. It\'s pressing out from behind.')}
  // one behaves itself, mostly. two don't
  const H0=this.lives().length,V=L.length+(L.some(g=>g.known)?1:0);let kills=V>=2||V>H0&&V?(n>=5&&V>=3?2:1):V==1&&n>1&&this.rnd()<.2?1:0;
  if(S.fed){if(L.length)log.push('The cat sat outside '+ROOMS[SPOTS[L[0].spot].r].n+' all night with its back up. Nobody came out.');else log.push('The cat slept on the stairs all night. It wasn\'t worried about anything.');this.note('Morning '+(n+1)+': '+log[log.length-1]);kills=0}
  else if(kills&&kp&&this.rnd()<.6){log.push('Something came up the stairs in the night. '+this.name(kp)+' was standing outside your door. It went back down.');kills=0}
  for(let i=0;i<kills;i++){const g=L[i%L.length];if(!g||!g.in)continue;const H=this.lives();
   if(H.length&&this.rnd()<(n>=4?.88:1)){const v=this.pick(H);v.in=false;v.fate='taken';S.bodies.push({id:v.id,k:'shoes',pos:[...SPOTS[v.spot].p]});log.push(this.pick(['{x} is dead. Somebody\'s folded their hands and closed their eyes. You didn\'t do that.','{x} isn\'t here this morning. There\'s hair in the plughole, and it\'s still wet.','{x} is dead. There isn\'t a mark. They only look emptied.','{x} isn\'t here this morning. Their bed\'s been made, very badly, by somebody who\'d only seen it done.']).replace('{x}',this.name(v)));const lie=this.rnd()<.2;const rr=lie?this.pick(ROOMS).n:ROOMS[SPOTS[g.spot].r].n;const c=this.pick(T.CLUES).replaceAll('{room}',rr).replaceAll('{x}',this.name(v));log.push(c);this.note('Morning '+(n+1)+': '+this.name(v)+' is dead. '+c)}
   else{const ps=this.alive();if(!ps.length)break;const v=this.pick(ps);if(armed&&S.ammo>0&&this.rnd()<.8){S.ammo--;g.in=false;g.fate='shot';S.bodies.push({id:g.id,k:'plaster',pos:[...SPOTS[g.spot].p]});log.push(armed.name+' woke up, and '+this.name(g)+' was sitting on the end of the bed, with a hand raised, practising a wave.','The shotgun went off. There was soil everywhere.');this.fx('blast',{})}
    else{v.hp--;log.push(v.name+' woke up, and somebody was lying on top of the covers, very still, learning how to do it.');if(v.hp<=0){log.push(v.name+' isn\'t here this morning.');v.out=true;if(S.gun==v.id)S.gun=null}else{log.push('It had its ear on '+v.name+'\'s chest. It looked confused. It went away.');const c=T.CLUES[0].replaceAll('{room}',ROOMS[SPOTS[g.spot].r].n);log.push(c);this.note('Morning '+(n+1)+': something was in '+v.name+'\'s bed. '+c)}}}}
  for(const v of this.alive())if(v.hp<2&&S.med>0){S.med--;v.hp=2;log.push('You used some medicine on '+v.name+'. It didn\'t seem to do anything. Then the marks were gone.')}
  if(this.sec.turned.length&&this.rnd()<.8){const t=this.sec.turned.shift();log.push(this.pick(['{x} is on the pavement outside. They nearly got as far as next door.','You can see {x} from the window. The sun came up before they found anywhere.']).replace('{x}',t))}
  if(!log.length)log.push(this.pick(['Nothing happened. You lie there and go over it, looking for the thing that happened.','It was a quiet night. In the morning all the doors in the house are open exactly the same amount.','You slept. You must have. You closed your eyes, and it was light.']));
  for(const g of this.inside())g.nights++;
  if(Object.values(S.players).some(p=>p.name=='You'))log.forEach((l,i)=>log[i]=l.replace(/\bYou has\b/g,'You have').replace(/\bYou isn't\b/g,"You aren't").replace(/([a-z,] )You's\b/g,'$1your').replace(/\bYou's\b/g,'Your').replace(/([a-z,] )You\b/g,'$1you'));this.sec.dawn=log;this.fx('sleep',{log});
  if(!this.alive().length){this.later(4+log.length*3.2,()=>this.end('taken'));return}
  this.later(3+log.length*3.4,()=>this.day())}
 day(){const S=this.S;S.night++;S.phase='day';S.power=true;S.tv=0;S.ring=0;S.fed=0;S.red=0;S.yellow=0;S.door.back=null;S.innerk=0;S.en=this.max;S.bodies=S.bodies.filter(b=>b.k=='shoes'||b.n!==1).map(b=>({...b,n:1}));for(const p of Object.values(S.players))p.bed=false;this.later(14,()=>{if(S.phase=='day')this.pair()});
  for(const g of this.inside()){g.ev=null;g.tk=0;g.pose='stand';g.path=[];g.pos=[...SPOTS[g.spot].p]}
  if(S.cat){const I=this.inside(),L=I.filter(g=>g._l),g=L.length&&this.rnd()<.7?this.pick(L):I.length&&this.rnd()<.5?this.pick(I):null;S.cat=g?{at:g.k,pos:[g.pos[0]+(g.pos[0]>5?-.95:.95),g.pos[1],g.pos[2]-.35]}:{at:null,pos:[9.3,0,3.5]}}
  this.fx('day',{n:S.night});this.touch()}
 watch(){const S=this.S,i=S.night-1;if(S.tv)return;S.tv=1;const k=this.sec.active[i];if(k&&!S.known.includes(k)){S.known.push(k);this.note(T.SIGNS[k].note)}if(i==4)this.note('Rumour: '+T.SIGNS[this.sec.rumour].t.toLowerCase()+'. It turned out he was fine.');if(i==6)this.note("The soldiers' password: '"+this.sec.phrase[0]+"'");this.touch()}
 castText(){const i=this.S.night-1,c=T.CAST[i],k=this.sec.active[i];if(!c)return'(Snow.)';let s=c[0].replace('{phrase}',this.sec.phrase[0]);if(k)s+='|New sign. '+T.SIGNS[k].cast;s+='|'+W.SKY[i];if(i==4)s+='|'+T.RUMOUR.replace('{t}',T.SIGNS[this.sec.rumour].t);return s+'|'+c[1]}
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
  return{night:S.night,phase:S.phase,power:S.power,en:S.en,max:this.max,items:S.items,cat:S.cat,fed:S.fed,red:S.red,med:S.med,ammo:S.ammo,known:S.known,notes:S.notes.slice(-60),guests:g,door:{front:S.door.front&&{kind:S.door.front.kind,id:S.door.front.id,op:this.sec.front&&this.sec.front.g?this.sec.front.g.op:null,vs:this.sec.front&&this.sec.front.g?[this.sec.front.g._s.teeth,this.sec.front.g._s.eyes]:[1,1]},back:S.door.back&&{kind:S.door.back.kind}},conv:S.conv,face:S.face,ring:S.ring,tv:S.tv,tvline:S.tvline?1:0,gun:S.gun,over:S.over,doorOpen:S.doorOpen,bodies:S.bodies,innerk:S.innerk,players:Object.fromEntries(Object.values(S.players).map(p=>[p.id,{id:p.id,name:p.name,av:p.av,hp:p.hp,bed:p.bed,out:p.out,pos:p.pos.map(q=>+q.toFixed(2)),yaw:+p.yaw.toFixed(2),pitch:+p.pitch.toFixed(2),light:p.light?1:0}]))}}
}
