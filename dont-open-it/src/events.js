// The appointments, run. visits.js is what they say, this is what it does.
import P from './people.js';
import * as T from './script.js';
import * as W from './world.js';
import * as V from './visits.js';
import {SPOTS} from './house.js';
const NUM=['no','one','two','three','four','five','six','seven','eight'],cap=s=>s[0].toUpperCase()+s.slice(1);
export const KIDS=['nell','robin'],isKid=g=>KIDS.includes(g.id);
// letters on a night, who that is, and which painting stands on the step
export const KIND={g:['nell1','nell'],n:['nell','nell'],r:['prophet','prophet'],o:['coat','coat'],c:['fenn','fenn'],t:['robin','robin'],e:['ellis','ellis'],u:['mush','mush'],f:['cult','faith'],k:['fake','ministry'],b:['noon','noon'],j:['job','ministry']};
const has=(s,id)=>s.inside().find(g=>g.id==id);
export const canVisit=(s,k)=>{const x=s.sec;return k=='mush'?s.S.night<13||x.trip:k=='noon'?s.S.night==10||x.noon==1:k=='job'?!x.refused:1};
export function make(s,k){return k=='nell'?s.make('nell',{visitor:false}):k=='coat'?s.make('coat',{visitor:false}):k=='robin'?s.make('robin',{visitor:false}):k=='ellis'?s.make('ellis',{visitor:s.rnd()<.35}):k=='fenn'?s.make('fenn'):null}
const adults=(s,f=()=>1)=>s.inside().filter(g=>!isKid(g)&&g.id!='coat'&&!g.k.includes('#')&&f(g));
// ---- on the step. [what's said, what you can say to it, the face]
export function door(s,d,v,w,text){const S=s.S,O=(k,t)=>s.O(k,t),n=S.night,full=s.free()<1,q=k=>v.asked.includes(k);
 switch(v.kind){
  case'nell1':return[V.NELL1[0],V.NELL1[1].map((o,i)=>O('ne'+i,o[0]))];
  case'nell':return[V.NELL2.open,[O('nell_in','(Let her in.)'),O('nell_no',"(Don't open it.)")]];
  case'prophet':return[V.PROPHET[n]||V.PROPHET[7],Object.keys(V.PQ).map(k=>O('pq_'+k,V.PQ[k]))];
  case'fenn':return S.cat?null:[V.FENN.open,[...(full?[]:[O('fe_both','(Let them both in.)')]),O('fe_cat','(Only the cat.)'),O('fe_no',"(Don't open it.)")]];
  case'mush':return n>=13?[V.MUSH[13],[O('mu_go','(Go with him.)'),O('mu_no','(Stay here.)')]]:[V.MUSH[6],[...(q('ask')?[]:[O('mu_ask','What does it do?')]),O('mu_take','(Take one.)'),O('mu_no','No, thank you.')]];
  case'cult':return[V.CULT.open,[...(q('what')?[]:[O('cu_what',V.CULT.what[0])]),...(s.free()<2?[]:[O('cu_in','(Let them both in.)')]),O('cu_no',"(Don't open it.)")]];
  case'fake':return[V.FAKE.open,[...(q('card')?[]:[O('fk_card','Show me your card.')]),...(q('num')?[]:[O('fk_num','What number is this house?')]),O('fk_in','(Open the door.)'),O('fk_no','No.')]];
  case'noon':{if(n>=11)return[V.CULT.ask,[O('no_yes','(Go up the hill.)'),O('no_no','No.')]];const al=['faith','joel'].filter(i=>has(s,i)).length,t=!s.sec.cult?V.CULT.none:al==2?V.CULT.ok:V.CULT.bad;return[t,[O('no_ok','(Step back.)')]]}
  case'job':return[V.JOB.open,[O('jo_yes','(Take the suit.)'),O('jo_no','No.')]];
 }return null}
export function doorOpt(s,pid,k,q,done,shut,end){const S=s.S,x=s.sec,v=S.door[k],w=x[k],again=t=>s.doorConv(k,t),bye=(sec=7)=>{end();if(S.door[k]===v)S.door[k]=null;s.nextKnock(sec);s.touch()},enter=g=>{bye(9);s.admit(g,k)};
 if(q.startsWith('ne')&&v.kind=='nell1'){const t=V.NELL1[1][+q[2]][1];s.note("Walt's granddaughter came to the door. Nell. She's eight. She was looking for him.");return done(t)}
 if(q=='nell_in'){x.nell='in';s.note('You let Nell in. Something went into number nine. Walt told it he was on his own.');return enter(w.g)}
 if(q=='nell_no'){x.nell='out';s.note("You didn't open the door to Nell.");return done(V.NELL2.left)}
 if(q.startsWith('pq_')){const e=q.slice(3),L=s.inside().filter(g=>g._l),n=S.night;let t;
  if(e=='num'){t=L.length?V.PA_.num[1].replace('{N}',cap(NUM[L.length])).replace('{it}',L.length==1?'it':'them'):V.PA_.num[0]}
  else if(e=='who'){const H=adults(s,g=>!g._l),g=H.length&&L.length?s.pick(H):null;if(g)x.doom=g.k;t=g&&L.length>1?V.PA_.who[1].split(' Two of the cold')[0]+" It isn't fixed. It takes two cold ones to do it. You could still get it down to one.":g?V.PA_.who[1].split(' Two of the cold')[0]+" There's only one cold one in there now. If you let another one in, that's it done.":V.PA_.who[0];if(g)t=t.replace('{x}',s.name(g))}
  else t=V.PA_.end[n]||V.PA_.end[7];
  s.note('The blind man said: '+t);return done(t)}
 if(q=='fe_cat'||q=='fe_both'){if(q=='fe_both'&&s.freeSpot()<0)return again('(Every bed is taken. She holds the cat out.) Then only him. Please.');S.cat=catIn(k=='back'?k:'front');s.fx('meow');s.note("Mrs. Fenn's cat came in. If it's fed, it keeps everybody safe for a night. The Larder Line sells cat food.");if(q=='fe_both')return enter(w.g);shut();return done("(You open it as far as the chain. The cat comes in by itself.)|(She stays on the step until she can't see him any more. Then she goes home.)")}
 if(q=='fe_no'){if(!v.asked.includes('no')){v.asked.push('no');s.conv(k,V.FENN.turn,[s.O('fe_cat','(Take the cat.)'),s.O('fe_no','No.')],{who:'fenn',face:'t'});return}s.sec.fn=S.night;return done("(She nods. She does her cardigan up over him. You can hear her talking to him, all the way down the path.)")}
 if(q=='mu_ask'){v.asked.push('ask');return again(V.MUSH.ask)}
 if(q=='mu_take'){s.get('mushroom');s.note('You took a mushroom. Eat it in the daytime, and you see one of them for what it is. Then you\'re done for the day.');return done("(It comes through the letterbox. It's warm.) Good for you! Most people are so fussy.")}
 if(q=='mu_go'){end();S.door.front=null;S.phase='open';s.later(2.5,()=>s.end('down'));return s.touch()}
 if(q=='mu_no')return done(S.night>=13?"No? (He looks at your chest, as if he can see something moving about in it.) It'll keep.":"Suit yourself. They'll be up through the floor by Friday. You won't have to come to the door.");
 if(q=='cu_what'){v.asked.push('what');return again(V.CULT.what[1])}
 if(q=='cu_in'){if(s.free()<2)return again("There's two of us. We don't mind sharing. ...No? You haven't got room? That's all right.");const a=s.make('faith',{visitor:false}),b=s.make('joel',{visitor:false});x.cult=1;s.note('You let Faith and Joel in, from the Daylight Church. Somebody called Brother Noon is coming for them.');bye(12);s.admit(a,k);b.wait=1;s.admit(b,k);b.pos=[5.9,0,9.3];return}
 if(q=='cu_no')return done("All right! We'll stand over there. (They go and stand across the road, holding hands. They wave when they see you looking.)");
 if(q=='fk_card'){v.asked.push('card');return again(V.FAKE.card)}
 if(q=='fk_num'){v.asked.push('num');return again(V.FAKE.num)}
 if(q=='fk_no'){s.note('Somebody came dressed as the Ministry. The television had said there was nobody out.');return done(V.FAKE.no)}
 if(q=='fk_in'){const H=s.shuf(adults(s,g=>!g._l)).slice(0,2);shut();if(!H.length)return done(V.FAKE.none);for(const g of H){g.in=false;g.fate='counted';delete S.conv[g.k]}for(const o of s.inside())o.trust-=14;s.note("They weren't from the Ministry. They took "+H.map(g=>s.name(g)).join(' and ')+'.');return done(V.FAKE.took)}
 if(q=='no_ok'){const al=['faith','joel'].filter(i=>has(s,i)).length;if(!x.cult)return done('(You can hear him singing, all the way to the corner.)');if(al==2){x.noon=1;s.get('smokes');s.fx('gift',{});s.note("Brother Noon says he'll be back tomorrow with a question.");return done('(He goes. Faith is standing behind you. She heard all of that.)')}S.power=false;s.fx('power',{on:false});return done("(He's gone. It's dark. The paint's still hot.)",14)}
 if(q=='no_yes'){end();S.door.front=null;S.phase='open';s.later(2.5,()=>s.end('hill'));return s.touch()}
 if(q=='no_no'){const f=has(s,'faith'),j=has(s,'joel'),keep=f&&f.asked.includes('i0');let t=V.CULT.no;for(const g of[f,j])if(g&&!(g==f&&keep)){g.in=false;g.fate='hill';delete S.conv[g.k]}if(keep){t=t.split(' ...They')[0]+"|(Joel goes. Faith doesn't move. She's got hold of your banister with both hands.)|Brother Noon looks at her for a bit. 'Her mum's going to be so pleased,' he says. He doesn't make it sound nice.";s.note('Faith stayed.')}else s.note('Brother Noon took them up the hill.');x.noon=2;return done(t)}
 if(q=='jo_yes'){end();S.door.front=null;S.phase='open';s.later(2.5,()=>s.end('badge'));return s.touch()}
 if(q=='jo_no')return done(V.JOB.no)}
// ---- the Ministry has its own ideas about some of them. [who they take, what's said] or null
export function ministry(s,force){const S=s.S,n=S.night,I=s.inside(),nt=I.find(g=>g.notice),nl=has(s,'nell'),el=has(s,'ellis');
 if(force||nt)return null;if(el)return[el,V.MINX.deserter];if(nl&&n==5)return[nl,"(She hasn't hidden. She's on the stairs.) 'Do I need my pillow?' she says. They tell her she won't need it.|(Nell goes with them.)"+V.MINX.kidgo];return null}
export const childList=s=>s.S.night==5&&has(s,'nell')?'|'+V.MINX.kid:'';
// ---- indoors
export function greet(s,g){const S=s.S,n=S.night;
 if(g.id=='nell'){if(s.sec.mum&&!g.said.mum){g.said.mum=1;return"Was that my mum? On the phone? (You say yes. She says it to herself a couple of times. 'Dunmore.') Has she got my other wellies?"}if(!g.said.dad)return V.NTALK.ask[Math.min(2,g.nights-1)]||V.NTALK.ask[0];return V.NTALK.after[(n+g.tk)%3]}
 if(g.id=='robin'&&(has(s,'faith')||has(s,'joel')))return"That's them. The robes. That's who my mum and dad went up the hill with. (She doesn't take her eyes off the stairs.) Why did you let them IN?";
 if(g.id=='coat'){if(s.sec.fedid){const f=s.sec.fedid;s.sec.fedid=null;return(f.l?V.COAT.cold:V.COAT.warm).replaceAll('{x}',f.n)}if((s.sec.fedn||0)>=4)return V.COAT.room;return s.sec.feed?"Thank you. I'll wait until they're asleep.":V.COAT.ask}return null}
export function guestOpts(s,g,o){const S=s.S,O=(k,t)=>s.O(k,t);
 if(g.id=='nell'&&!g.said.dad){o.length=Math.min(o.length,1);o.unshift(O('nl_tell',V.NTALK.tell),O('nl_lie',V.NTALK.lie))}
 if(g.id=='coat'){o.length=Math.min(o.length,1);if(!g.said.coat)o.unshift(O('co_what',V.COAT.what[0]));if((s.sec.fedn||0)>=4)o.unshift(O('co_go','(Get in.)'));if(!s.sec.feed)o.unshift(O('co_who','(Give them somebody.)'))}
 if(g.id=='ellis'&&s.sec.elday!=S.night&&adults(s,x=>x!=g).length){o.length=Math.min(o.length,1);o.unshift(O('el_who',V.ELLIS.ask))}return o}
export function guestOpt(s,g,q){const S=s.S,x=s.sec,O=(k,t)=>s.O(k,t),list=(p,t)=>{const L=adults(s,o=>o!=g).slice(0,6);s.conv(g.k,t,[...L.map(o=>O(p+o.k,s.name(o)+'.')),O('back','(Nobody.)')],{who:g.id,face:'n'});return 1};
 if(q=='nl_tell'||q=='nl_lie'){g.said.dad=q=='nl_tell'?'told':'lied';s.note(q=='nl_tell'?'You told Nell about Walt. She already knew.':'You told Nell that Walt would be along soon.');return s.guestConv(g,q=='nl_tell'?V.NTALK.told:V.NTALK.lied,q=='nl_tell'?'n':'s')}
 if(q=='co_what'){g.said.coat=1;s.fx('open',{g:g.k,kind:'gut',pos:g.pos,soft:1});g.op='gut';g.opt=s.now;s.note("There isn't a man in the coat.");return s.guestConv(g,V.COAT.what[1],'n')}
 if(q=='co_who')return adults(s).length?list('co_f',"(You could say a name. He'd do it tonight, when they're asleep. They wouldn't wake up. Nobody would find anything.)|Who don't you need?"):s.guestConv(g,V.COAT.none,'n');
 if(q.startsWith('co_f')){const o=S.guests[q.slice(4)];if(!o||!o.in)return s.guestConv(g);x.feed=o.k;s.note('You gave the man in the coat a name. '+s.name(o)+'.');return s.guestConv(g,V.COAT.took.replace('{x}',s.name(o)),'n')}
 if(q=='co_go'){delete S.conv[g.k];S.phase='open';s.later(2.5,()=>s.end('coat'));s.touch();return 1}
 if(q=='el_who')return list('el_f',V.ELLIS.pick);
 if(q.startsWith('el_f')){const o=S.guests[q.slice(4)];if(!o||!o.in)return s.guestConv(g);x.elday=S.night;const ok=s.rnd()<(g._l?.15:.85),l=ok?o._l:!o._l,t=(l?V.ELLIS.cold:V.ELLIS.warm).replace('{x}',s.name(o));s.note('Ellis looked at '+s.name(o)+": '"+(l?'Cold.':'A person.')+"'");return s.guestConv(g,t,'n')}
 return 0}
// ---- overnight. adds to what you wake up to
export function night(s,log){const S=s.S,x=s.sec,n=S.night,c=has(s,'coat'),go=(g,f)=>{g.in=false;g.fate=f;delete S.conv[g.k]};
 if(c){let o=x.feed&&S.guests[x.feed];x.feed=null;if(!(o&&o.in)){o=null;x.hungry=(x.hungry||0)+1;if(x.hungry>=3){o=adults(s).sort((a,b)=>a.trust-b.trust)[0]||null;if(o){log.push(s.name(o)+"'s bed is cold. It's the only cold thing in the room. The man in the coat looks well.");s.note('The man in the coat got tired of waiting. He took '+s.name(o)+'.')}}}else log.push(s.name(o)+"'s bed is made. There isn't a bag. There isn't anything.");if(o){x.hungry=0;x.fedn=(x.fedn||0)+1;x.fedid={n:s.name(o),l:o._l?1:0};x.bonus=1;go(o,'coat')}}
 const f=has(s,'faith')||has(s,'joel');if(f&&n<=10&&s.rnd()<.4){const H=adults(s,g=>!g._l&&!['faith','joel','ellis'].includes(g.id));if(H.length){const g=s.pick(H);const t=V.CULT.went.replaceAll('{x}',s.name(g)).replaceAll('{f}',s.name(f));log.push(t);s.note(t);go(g,'hill')}}
 if(n==4&&x.nell=='out')log.push("There's a pillow on your doorstep. There's nobody with it.");
 if(n==4)log.push("Walt's front door is wide open. There's something on his step, and it isn't moving, and you know what it is.")}
// ---- the phone, by day. it rings until you get it
export function morning(s){const S=s.S,n=S.night,x=s.sec;x.call=null;let k=n==9?(has(s,'nell')?9:'9x'):V.RINGS[n]?n:null;if(k==null)return;x.call=k;s.later(16,()=>{let i=0;const go=()=>{if(S.phase!='day'||x.call!==k||S.night!=n)return;if(i++>5){S.ring=0;x.call=null;s.note('The phone rang and rang. You let it.');s.touch();return}S.ring=1;s.fx('ring');s.touch();s.later(13,go)};go()})}
export function answer(s){const x=s.sec,R=V.RINGS[x.call];s.S.ring=0;x.on=x.call;x.call=null;s.note('The phone rang. '+R[0]+'. '+R[1]);s.conv('phone',R[1],[...R[2].map((o,i)=>s.O('rg'+i,o[0])),s.O('x','(Hang up.)')],{who:x.on==3?'walt':x.on==7?'pale':x.on==9?'mum':'phone'});return 1}
export function reply(s,i){const x=s.sec,o=V.RINGS[x.on]&&V.RINGS[x.on][2][i],c=s.S.conv.phone;if(!o)return;if(o[2])x[o[2]]=1;if(o[2]=='come')s.note("You told the pale man that you were alone.");s.conv('phone',o[1],[s.O('x','(Hang up.)')],{who:c.who})}
export function trip(s){const S=s.S,L=adults(s,g=>g._l),I=s.inside();s.sec.trip=1;S.en=0;S.items.mushroom--;s.fx('drink');const g=L.length?s.pick(L):null,t=!I.length?V.TRIP[2]:g?V.TRIP[0].replace('{x}',s.name(g)):V.TRIP[1];s.note('The mushroom: '+(g?s.name(g)+" hasn't got a face.":'they\'ve all got faces.'));return t}

// the cat, and the way it comes in
export const catIn=d=>({at:null,pos:[8.4,0,3.95],way:d=='back'?[[9.9,0,2.1],[9.7,0,3.4],[8.4,0,3.95]]:[[5.6,0,8.5],[5.65,0,6.6],[5.7,0,4.7],[6.8,0,4.55],[8.4,0,3.95]]});
