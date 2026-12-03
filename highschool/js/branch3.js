'use strict';
/* =====================================================================
   BRANCHED MAIN QUESTS, part 3: THE OTHER MISS (both versions)
   After the real Ms. Shermian's confession, pick how to end it
   (D.f.dpPath). "It starts" (the Science Wing) still happens first.
     meat    — Pat's meat, the hatch, the boiler (the old route)
     mirror  — lure her into the boys' bathroom and make her SEE herself:
               hold the mirror up through three lunges (death 'mirrored')
     cleaver — be the bait across the cafeteria, Pat swings
               (Pat can get bitten: pull her clear)
     lullaby — Aidan sings her the 1987 song at locker 217 (rhythm
               meters); miss and she takes him into the locker
   1% at the office door: BOTH of her are doing a crossword ('crossword').
   ===================================================================== */
{
const roll=p=>Math.random()<p;
const alive=k=>K[k]&&!(D.dead||{})[k];
const dpv=()=>D.f.dp||0;
const ready=()=>D&&!D.weekend&&dpv()>=4&&D.f.dpKill&&!D.done.dopple;
if(MIS.dopple){Object.assign(MIS.dopple,{variants:Object.assign({},MIS.dopple.variants,{mirror:'She saw herself',cleaver:'Pat’s cleaver',lullaby:'The lullaby',locker:'Locker 217',crossword:'Seven letters (1%)'})});
 if(typeof OUTCOME_FIX!=='undefined'){for(const v of['mirror','cleaver','lullaby','crossword'])OUTCOME_FIX['dopple:'+v]='good';OUTCOME_FIX['dopple:locker']='bad'}}
DEATHS.mirrored={name:'Reflection',desc:'You held the mirror up. She looked past it, at you. She liked what she saw better.',hint:'Hold the mirror steady when she lunges.'};

{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x),y=Math.round(p.y),t=(typeof T!=='undefined'?T:0);
 if(p.t==='mirrorpane'){R(x-9,y-30,18,26,'#5a5a66');R(x-8,y-29,16,24,p.crack?'#8a9aa8':'#c8d8e8');R(x-6,y-27,2,18,'#ffffff');if(p.crack){R(x-4,y-24,1,10,'#3a3a44');R(x-3,y-17,6,1,'#3a3a44');R(x+2,y-22,1,7,'#3a3a44')}if(p.face){R(x-3,y-22,6,7,'#e8cab8');R(x-2,y-20,1,1,'#1a1a1a');R(x+1,y-20,1,1,'#1a1a1a');R(x-2,y-17,5,1,'#c02030')}return}
 if(p.t==='notes'){for(let i=0;i<3;i++){const k=((t*.5+i*.33)%1);g.globalAlpha=1-k;px('~',x+i*6,y-k*24,'#f0e0a0');}g.globalAlpha=1;return}
 return _dp(p)}}

/* the confession now ends in a plan */
{const s=SPOTS.find(s=>s.mis==='dopple'&&/Knock on Ms\. Sherman/.test(s.label||''));
 if(s){const o=s.run;s.run=async function(){
  if(!TEST&&roll(.01)){scene('office',{sherman:[150,1,{pose:'sit',y:128,layer:20,hold:'paper'}],dopple:[190,-1,{pose:'sit',y:128,layer:20}],you:[100,1,{y:160}]},true);
   await N('Both of her. At the same desk. Doing the same crossword. One pen.');
   await say('sherman','(not looking up) Seven letters. “What the boiler was.”','sad');await say('dopple','(not looking up) Hungry.','sad');
   await say('sherman','…That’s six.','sad');await say('you','Sorry. It’s “ravenous”. No— that’s eight. “Starved”?');
   await N('They both look at you. Then they write it in. Then the one with the lipstick stands up, takes her coat, and walks out of the school. Nobody ever sees her again.');
   D.f.dp=6;part('dopple',4);await complete('dopple','crossword');return 'stay'}
  const r=await o.apply(this,arguments);if(TEST){D.f.dpPath='meat';return r}
  scene('office',{sherman:[158,1,{pose:'sit',y:128,layer:20}],you:[100,1,{y:160}]},true);
  const opts=[['“Meat. The boiler room. Like you said.”','meat'],['“She’s never seen herself. The bathroom mirrors.”','mirror'],['“Pat’s got a cleaver. Pat’s been waiting for this.”','cleaver']];
  if(alive('aidan')&&!D.f.aidanDead)opts.push(['“Aidan says she sings to him. In locker 217.”','lullaby']);
  const c=await choose(opts.map(o=>o[0]),'HOW DO YOU END HER');D.f.dpPath=opts[c][1];
  if(D.f.dpPath==='mirror')await say('sherman','(very quietly) She took all the mirrors out of my house in 1988. I thought it was me doing it.','scared');
  if(D.f.dpPath==='lullaby')await say('sherman','(her hand at her mouth) We sang it on the last day. In detention. Before the door went hot.','cry');
  toast('The Other Miss: '+({meat:'Pat’s meat, then the hatch at the end of the Main Corridor',mirror:'the boys’ bathroom, any free time (after it starts)',cleaver:'the cafeteria at lunch (after it starts)',lullaby:'locker 217, Main Corridor, break (after it starts)'}[D.f.dpPath]));
  return r}}}
for(const h of HOOKS.filter(h=>h.mis==='dopple'&&/Ask Pat for the meat/.test(h.label||''))){const oc=h.cond;h.cond=()=>oc()&&(!D.f.dpPath||D.f.dpPath==='meat')}
{const s=SPOTS.find(s=>s.mis==='dopple'&&/old hatch/.test(s.label||''));if(s){const oc=s.cond;s.cond=()=>oc()&&(!D.f.dpPath||D.f.dpPath==='meat')}}

/* MIRROR */
spot({mis:'dopple',room:'toilets',period:[0,2,4,6],x:200,y:150,label:'Rip the mirror off the bathroom wall',short:'MIRROR',cond:()=>ready()&&D.f.dpPath==='mirror',run:async()=>{
 scene('toilets',{you:[200,-1,{y:154}]},true);cue('evil',true);fxState.dark=.25;
 const m=prop({t:'mirrorpane',x:214,y:150,layer:8});pose('you','grab');await mash('RIP IT OFF THE WALL',{need:12,time:4,info:'MASH!'});pose('you','hold');
 await N('The mirror comes off in your hands with the screws still in it. Somewhere above the ceiling tiles, something smells you.');
 SFX.crunch&&SFX.crunch();shake(1.4);put('dopple',60,1,{y:150,pose:'crawl',stretch:10});
 await say('dopple','(from the floor, smiling) There you are, sweetie. Miss is SO hungry.','happy');
 for(let i=0;i<3;i++){await walk('dopple',A.you.x-30+i*8,160);m.x=A.you.x-12;
  const ok=await mash(['HOLD IT UP','HOLD IT STEADY','MAKE HER LOOK'][i],{need:14+i*3,time:2.2,info:'She’s lunging. MASH!'});
  if(!ok){await N('She looks past the mirror. At you.');fxState.dark=0;await die('mirrored')}}
 m.face=1;await N('She stops. She’s looking at it. At a long grey thing with red lipstick and arms to the floor.');
 await say('dopple','(very small) …Is that Miss?','cry');
 SFX.glass&&SFX.glass();m.crack=1;m.face=0;shake(1);
 await N('The mirror cracks from the middle out. So does she. Every line in the glass opens on her at the same time, like she was only ever held together by not knowing.');
 SFX.squelch&&SFX.squelch();shake(1.8);flash('#a00010',.5);for(let i=0;i<5;i++)blood(A.dopple.x,A.dopple.y-14-i*3,30,null,130,A.dopple.y+2);
 pose('you',null);await tw(A.you,{x:A.you.x+16},200);await gHead('dopple',-1);if(A.dopple){A.dopple.poolMax=80;A.dopple.bleed=6}
 for(let i=0;i<8;i++){const t_=prop({t:'toe',x:A.dopple.x,y:A.dopple.y-12,d:i%2?1:-1,skin:'#b8b8c0'});tw(t_,{x:A.dopple.x-40+i*11,y:A.dopple.y-2+(i%3)*3},400+i*40)}fxState.dark=0;
 await N('She comes apart along the cracks. Pieces. Lots of them. In the biggest piece of mirror, for a second, a woman in a 1987 cardigan walks away down a corridor that isn’t there.');
 D.f.dp=6;await complete('dopple','mirror')}});

/* CLEAVER */
spot({mis:'dopple',room:'canteen',period:[4],x:90,y:146,label:'Pat is waiting behind the counter (the cleaver)',short:'PAT',cond:()=>ready()&&D.f.dpPath==='cleaver'&&alive('pat'),run:async()=>{
 scene('canteen',{pat:[80,1,{y:140,hold:'cleaver',ex:'evil'}],you:[260,-1,{y:154}]},true);cue('fight',true);
 await say('pat','(rolling her sleeves up) Twenty-two years she’s eaten out of my kitchen. You run past my counter, love. She’ll follow. I’ll do the rest.','evil');
 SFX.crunch&&SFX.crunch();put('dopple',334,-1,{y:150,pose:'crawl',stretch:10});await walk('dopple',300,200);
 await N('Through the cafeteria doors. Crawling. Tables going over. It’s fast.');
 const won=await vgRace('dopple');
 if(!won){A.you.hurt=Math.min(3,(A.you.hurt||0)+2);await N('It catches your ankle under the last table. You kick free. You make the counter bleeding.')}
 await walk('you',110,160);await walk('dopple',130,200);
 pose('pat','overhead');await wait(TEST?0:200);SFX.crunch&&SFX.crunch();shake(1.6);flash('#a00010',.4);blood(A.dopple.x,A.dopple.y-20,60,null,120,A.dopple.y+2);
 if(roll(.5)){kill('dopple','lie',{pool:50,bleed:6});await say('pat','(wiping the cleaver on her apron) That’s for the turkeys.','evil');
  await N('The thing on the floor gets smaller. Shorter. Until it’s just a cardigan and a pair of glasses and a smear of coral lipstick.');D.f.dp=6;await complete('dopple','cleaver');return}
 await N('The cleaver goes in. It doesn’t care. Its jaw opens wider than a jaw goes, and it gets Pat by the arm.');
 const ok=await mash('PULL PAT CLEAR',{need:20,time:3,info:'MASH!'});if(!ok){await die('hungry')}
 await N('Pat comes free. She swings again with the other hand. The second one is the one that counts.');kill('dopple','lie',{pool:50,bleed:6});
 await say('pat','(holding her arm, white as a sheet) I’m fine. I’m FINE. Get me a bandage and a cigarette and don’t tell anyone about either.','scared');
 D.f.dp=6;await complete('dopple','cleaver')}});

/* LULLABY */
spot({mis:'dopple',room:'corridor',period:[2],x:30,y:150,label:'Aidan is waiting at locker 217',short:'217',cond:()=>ready()&&D.f.dpPath==='lullaby'&&alive('aidan')&&!D.f.aidanDead,run:async()=>{
 scene('corridor',{aidan:[34,-1,{y:150,ex:'n',pose:'reach'}],you:[80,-1,{y:154}]},true);cue('sad',true);fxState.dark=.3;
 await say('aidan','(hand on the frosted locker) She comes when I sing. You have to sing too. It’s the one they sang. It goes up at the end.','sad');
 SFX.crunch&&SFX.crunch();put('dopple',334,-1,{y:150,pose:'crawl',stretch:12});await walk('dopple',150,120);
 const n=prop({t:'notes',x:46,y:120,layer:30});let good=0;
 for(let i=0;i<3;i++){const ok=await meter(['SING','KEEP SINGING','THE BIT THAT GOES UP'][i],{speed:1.1+i*.25,zone:.24,hot:.07,info:'Stay in time with Aidan.'});if(ok){good++;await walk('dopple',A.dopple.x-20,40)}else await walk('dopple',A.dopple.x-30,120)}
 n.hide=1;
 if(good>=2){A.dopple.pose=null;await N('She stands up. All the way up. She’s crying. She sings the last line with you, in a girl’s voice, a 1987 voice.');
  await walk('dopple',30,40);await tw(A.dopple,{alpha:0},1200);A.dopple.vis=false;remove('dopple');SFX.door&&SFX.door();
  await N('The locker door closes on its own. The frost goes. The number on it says 218 now. It always did, says everyone you ask.');
  await say('aidan','(touching the new number) She was nice to me.','sad');fxState.dark=0;D.f.dp=6;await complete('dopple','lullaby');return}
 await say('dopple','(standing over Aidan, very gentle) Come on, sweetie. Miss will sing the rest.','sad');
 await say('aidan','(taking her hand, not scared, looking back at you) It’s okay. I know the words.','sad');
 await walk('dopple',22,40);await walk('aidan',30,40);await Promise.all([tw(A.dopple,{alpha:0},1200),tw(A.aidan,{alpha:0},1200)]);remove('dopple');remove('aidan');
 SFX.door&&SFX.door();await N('Locker 217 closes. Through the vents, two voices, finishing the song.');
 D.f.aidanDead=1;fxState.dark=0;D.f.dp=6;await complete('dopple','locker')}});

if(typeof tipsFrom==='function'){const old=MIS.dopple&&MIS.dopple.tipNow;tipsFrom('dopple',()=>{if(dpv()>=4&&!D.done.dopple&&D.f.dpPath&&D.f.dpPath!=='meat'){if(!D.f.dpKill)return'It hasn’t started yet. Keep moving (the Science Wing).';return{mirror:'Any free time: the boys’ bathroom mirror.',cleaver:'Lunch, the cafeteria: Pat is waiting.',lullaby:'Break, the Main Corridor: locker 217 with Aidan.'}[D.f.dpPath]}return old?old():null})}
}
