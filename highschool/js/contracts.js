'use strict';
/* =====================================================================
   HIGHSCHOOL — LOCKER 13 CONTRACTS
   Angelo doesn’t only sell hall passes. Kids with grudges pay him, and
   he pays you. Every day there’s new work: rough up kids, do it in a
   certain place, or make one of them not come home. Repeatable, two
   jobs a day, paid on the spot. Five jobs and Angelo stops calling you
   “the help”.
   ===================================================================== */
{
const CROOMS=['corridor','hallb','upper','wing_sci','wing_sports','wing_arts','courtyard','walkway','canteen','field','bus','library','gym','toilets'];
const CLIENT=['a sophomore whose lunch keeps going missing','a girl from the swim team. She didn’t say why. She didn’t have to','a senior with a neck tattoo of his own name','a kid who paid in Pokémon cards. Holo ones','some freshman. He cried the whole time he was paying','the Year Book Committee. All of them. They pooled','somebody who signed it “a friend”. In crayon','a kid who got pantsed at assembly last year and has been saving up since'];
const WHY={toilets:'In the bathroom. The client says it’s “poetic”.',bus:'At the bus loop. The client wants the 43 involved if possible.',field:'On the field. In front of everybody.',library:'In the library. Quietly. Mrs. Pike is the client’s aunt and she hates noise.',canteen:'In the canteen. At lunch. Witnesses are the point.',gym:'In the gym. Coach won’t care. Coach will probably help.',upper:'Upstairs. Nobody goes upstairs. That’s the point.',corridor:'Right here in the Main Corridor.'};
const nm=r=>shortName(r).replace(/^The /,'');
function newContract(){
 const n=(D.f.ctDone||0),r=pick(CROOMS),c=pick(CLIENT);
 const roll=Math.random();
 if(n===0||roll<.34)return{k:'rough',need:3,got:0,room:null,pay:3,client:c,t:'Rough up three kids. Anywhere. Anyone. Somebody wants the school scared.'};
 if(roll<.67)return{k:'rough',need:2,got:0,room:r,pay:4,client:c,t:'Two kids in the '+nm(r)+'. Taught a lesson. '+(WHY[r]||'')};
 return{k:'kill',need:1,got:0,room:r,pay:7,client:c,t:'One kid in the '+nm(r)+'. Permanently. '+(WHY[r]||'')};
}
const ctNow=()=>D&&D.f&&D.f.ct&&D.f.ct.got<D.f.ct.need?D.f.ct:null;
window.ctNow=ctNow;
const ctLabel=c=>(c.k==='kill'?'Kill a kid':'Rough up '+(c.need-c.got)+' kid'+(c.need-c.got>1?'s':''))+(c.room?' in the '+nm(c.room):'')+' ('+c.got+'/'+c.need+')';
window.ctLabel=ctLabel;

if(typeof FEATURED!=='undefined')FEATURED.add('contracts');
mission('contracts',{name:'Locker 13 Contracts',icon:'🩸',who:['angelo'],goal:'Take a job from Angelo. Hurt who he says, where he says. Get paid. New jobs every day.',
 blurb:'Locker 13 isn’t only hall passes. Kids with grudges pay Angelo. Angelo pays you. Nobody says the word “hit”. Everybody means it.',
 parts:['Take a job from Angelo','Finish a job','Finish three jobs','Finish five jobs'],
 tips:['Before school, break or lunch. Main Corridor, Angelo by locker 13.','Walk up to any kid in the right place and press E. Pick something from the menu. 🩸 options count as kills.','Two jobs a day. Come back tomorrow for more.','Five jobs and Angelo has a bonus for you.']});

hook({mis:'contracts',period:[0,2,4],room:'corridor',who:'angelo',label:'“Angelo. Got any work?”',look:{pose:'lean',ex:'smirk'},cond:()=>!D.dead.angelo&&!ctNow()&&(D.f.ctToday||0)<2,run:async()=>{
 scene('corridor',{angelo:[40,1,{y:148,pose:'lean',ex:'smirk'}],you:[72,-1,{y:154}]});
 if(!D.f.ctDone&&!D.f.ctSeen){D.f.ctSeen=1;
  await beat('LOCKER 13','CONTRACTS');
  await say('angelo','Work? Yeah. Okay. Here’s how it works. People pay me to make other people’s day worse. I don’t do it myself. I have a skin thing.','smirk');
  await say('angelo','You do it, I pay you. Cash, same day. No names, no questions, no “I didn’t know he’d die”. You knew.','cold');
 }
 const c=newContract();
 await say('angelo','Today’s client is '+c.client+'.','smirk');
 await say('angelo',c.t+' $'+c.pay+'.','cold');
 const a=await choose([{t:'Take the job. ($'+c.pay+')',tag:c.k==='kill'?'🩸':''},{t:'Not today.'}],'Locker 13');
 if(a!==0){await say('angelo','Your loss. The freshman will do it. The freshman does it badly.','smirk');return 'stay'}
 D.f.ct=c;D.f.ctToday=(D.f.ctToday||0)+1;part('contracts',1,true);
 await N('How: walk up to any kid'+(c.room?' in the '+nm(c.room):'')+' and press E. Pick from the menu'+(c.k==='kill'?'. It has to be a 🩸 one.':'. Anything counts.')+' The yellow arrow will point you there.');
 updateLoc();return 'stay';
}});

/* credit a job when you mess with a kid */
async function ctCredit(room,dh,dk){
 const c=ctNow();if(!c||!dh)return;
 if(c.room&&c.room!==room)return;
 if(c.k==='kill'&&!dk)return;
 c.got=Math.min(c.need,c.got+(c.k==='kill'?1:dh));updateLoc();
 if(c.got<c.need){toast('🩸 Contract: '+ctLabel(c));return}
 D.f.ctDone=(D.f.ctDone||0)+1;D.money=(D.money||0)+c.pay;D.apples=(D.apples||0)+1;
 const n=D.f.ctDone;part('contracts',n>=5?4:n>=3?3:2,true);
 if(n===5){D.money+=10;ITEMS.knife13='Angelo’s bonus: a butterfly knife with “13” on it';give('knife13')}
 save();updateLoc();
 try{if(typeof bubbles!=='undefined'&&A.you)bubbles.push({id:'you',txt:'*phone buzzes*',t:2.2})}catch(e){}
 toast('🩸 Job done. Angelo: “saw it. $'+c.pay+' in your locker.” +1 🍎'+(n===5?' · Bonus: $10 and a knife':'')+((D.f.ctToday||0)<2?' · He has one more job today.':''));
}
{const _it=interactables;interactables=function(){const l=_it();
 for(const o of l){const s=o.spot;if(!s||s.short!=='SOME KID'||s._ct)continue;const r0=s.run;s._ct=1;
  s.run=async()=>{const room=D.room,h=D.f.bgHits||0,k=D.f.bgKills||0;const r=await r0();await ctCredit(room,(D.f.bgHits||0)-h,(D.f.bgKills||0)-k);return r}}
 return l}}

/* the job shows up everywhere the other quests do (HUD, map, quest log) */
{const _ta=thingsAt;thingsAt=function(per,opts){const out=_ta(per,opts);const c=ctNow();
 if(c&&per===D.period){const room=c.room||(EXTRA_SPOTS[D.room]?D.room:'corridor');out.push({mis:'contracts',room,label:ctLabel(c),started:true,contract:1})}
 return out}}
}
