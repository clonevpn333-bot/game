'use strict';
/* =====================================================================
   MR. KIM: VOLUNTEERS (both versions). Branches the old straight line.
   Kept: the trick (Alex goes in the box), Dheva, the clown-Alex system
   (D.f.alexGone / alexBack), the van, the final confrontation (pin /
   nose / police), and the box spot (its sword-box + under-stage crawl
   wrappers from arcsinsane2/wild still run).
   NEW after Dheva, pick how you get Alex back (D.f.kimPath):
     box    — the old route: the box, the crawl, the van, the encore
     tail   — follow his van at home time (road chase) and open it early:
              Alex half-painted; DISASTER: the helium tank (death 'helium')
     bait   — Dheva volunteers at Kim's next show; hold the box or Kim
              wheels Dheva off too (he comes back a "messenger" with the nose)
     math   — Kim's lunchtime math club: 56 questions and he "returns a
              volunteer"; wrong = your chair drops through a trapdoor
              (death 'volunteered'); 1% the box returns the WRONG kid first
   1% at Dheva's table: Alex walks in eating Kim's snacks ('snacks').
   ===================================================================== */
{
const day=()=>typeof cal==='function'?cal():1;
const roll=p=>Math.random()<p;
const alive=k=>K[k]&&!(D.dead||{})[k];
const KP=()=>D.f.kimPath;
if(MIS.kim){Object.assign(MIS.kim,{
 parts:['Mr. Kim’s magic trick','Ask Dheva where Alex is','Get to Alex','Find Mr. Kim’s van','Alex comes back','Mr. Kim'],
 tips:['Break or lunch, the Front Hall. Mr. Kim is doing magic for a crowd.','Break or lunch, the cafeteria. Dheva hasn’t heard from Alex.','Wherever the plan sends you. Check the tracker.','After school, Fair City Mall rooftop parking. Look for a van with balloons on it.','Before school, break or lunch: the bus loop. Alex is back. Something’s wrong.','After school, Fair City Mall rooftop parking. Alex walks there on his own.'],
 variants:Object.assign({},MIS.kim.variants,{early:'Still wet',snacks:'Snacks (1%)'})});
 if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['kim:early']='good';OUTCOME_FIX['kim:snacks']='good';}}

DEATHS.helium={name:'Party Balloon',desc:'Mr. Kim cut the hose on a helium tank. It went round the van like a rocket. It found you.',hint:'Get down when the tank goes.'};
DEATHS.volunteered={name:'Volunteered',desc:'Wrong answer. Your chair went through the floor and the trapdoor closed on top of you.',hint:'Grab the desk when the floor opens.'};

/* props */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x),y=Math.round(p.y);
 if(p.t==='heliumtank'){R(x-3,y-14,6,14,'#9aa0b0');R(x-2,y-16,4,2,'#5a5a66');R(x-3,y-10,6,1,'#e04060');if(p.fly){for(let i=0;i<4;i++)R(x-(p.vx>0?6+i*3:-6-i*3),y-8+((i*3)%4),2,1,'#e8e8f0')}return}
 if(p.t==='confetti'){const t=(typeof T!=='undefined'?T:0);for(let i=0;i<24;i++){const fx=x-40+((i*37)%80),fy=y-50+((t*30+i*13)%60);R(fx,fy,1,1,['#e04060','#40a0e0','#e0c040','#60c060'][i%4])}return}
 if(p.t==='trapfloor'){R(x-12,y-2,24,6,p.open?'#050508':'#5a4a3a');if(p.open)R(x-12,y-2,24,1,'#2a2018');return}
 if(p.t==='mathboard'){R(x-30,y-22,60,22,'#2a4a2a');R(x-30,y-22,60,1,'#7a5a3a');px('7X8=?',x-26,y-18,'#f0f0e0');px(String(p.n||'56')+'/56',x-26,y-10,'#f0d050');return}
 return _dp(p)}}

/* --- Dheva: now the plan --- */
{const h=HOOKS.find(h=>h.mis==='kim'&&/Ask Dheva where Alex is/.test(h.label||''));
 if(h){const o=h.run;h.run=async function(){
  if(!TEST&&roll(.01)){scene('canteen',{dheva:[160,-1,{y:148,pose:'phone',ex:'scared'}],you:[132,1,{y:154}]},true);
   put('alex',334,-1,{y:150,hold:'chips',ex:'happy'});await walk('alex',190,80);
   await say('alex','(eating crisps) Bro the box has a back door. It goes to the drama room. Kim keeps SO many snacks in there. I’ve been living like a king.','happy');
   await say('dheva','(standing up so fast his chair falls over) TWO DAYS. I CALLED YOUR MOM.','angry');
   D.f.kim2=1;delete D.f.alexGone;part('kim',2);await complete('kim','snacks');return}
  const r=await o.apply(this,arguments);if(TEST){D.f.kimPath='box';return r}
  const opts=[['“I’ll look in the box. Behind the stage.”','box'],['“His van. We follow it when he leaves.”','tail'],['“He’ll do another show. Volunteer. I’ll hold the box.”','bait'],['“He runs a math club at lunch. I’ll go.”','math']];
  const c=await choose(opts.map(o=>o[0]),'HOW DO WE GET ALEX BACK');D.f.kimPath=opts[c][1];
  if(D.f.kimPath==='bait'&&A.dheva)await say('dheva','(very pale) Me? In the box? …Okay. Okay. Package. If he takes me, at least we’re together.','scared');
  if(D.f.kimPath==='tail'&&A.dheva)await say('dheva','He parks it in the bus loop at home time. Behind the buses. I’ve seen it. It’s got balloons on it.','scared');
  toast('Mr. Kim: '+({box:'the box behind the Main Hall stage',tail:'the bus loop at home time (his van)',bait:'the Front Hall, break or lunch (Kim’s next show)',math:'the Math room at lunch (Kim’s math club)'}[D.f.kimPath]));
  return r}}}

/* the box spot only for the box route */
{const s=SPOTS.find(s=>s.mis==='kim'&&/magic box/.test(s.label||''));if(s){const oc=s.cond;s.cond=()=>oc()&&(!KP()||KP()==='box')}}

/* ---------- TAIL: his van at home time ---------- */
spot({mis:'kim',room:'bus',period:[7],x:240,y:150,label:'Mr. Kim’s van is leaving (follow it)',short:'VAN',cond:()=>D&&!D.weekend&&D.f.kim2&&!D.f.kim3&&KP()==='tail'&&!D.done.kim,run:async()=>{
 scene('bus',{you:[60,1,{y:156}]},true);const v=pprop({t:'kimvan',x:180,y:160,layer:5});cue('tension',true);
 if(alive('dheva')){put('dheva',90,1,{y:152,ex:'scared'})}
 await N('Behind the buses. KIM’S KIDDIE PARTIES. The engine starts. A balloon string trails out of the back doors.');
 put('driver',30,1,{y:150});await say('driver','(holding the bus door open) You two getting on or what?','angry');
 await say('you','Follow that van.');await say('kid1','(a long pause, then putting on sunglasses) I have waited nineteen years for somebody to say that.','smirk');
 await tw(v,{x:360},1400,'in');v.hide=1;
 scene('road',{},true);await card('THE 43','FOLLOWING A CLOWN',1200);
 await N('The 43 does sixty in a forty. Mr. Kim’s van takes every turn like he knows he’s being followed. He does.');
 const won=await vgRace('kim');
 if(!won){toast('You lost him. He’ll leave again tomorrow at home time.');return 'stay'}
 scene('carpark',{you:[40,1,{y:156}]},true);const v2=pprop({t:'kimvan',x:92,y:160,layer:5,rock:1});
 if(alive('dheva'))put('dheva',20,1,{y:152,ex:'scared'});
 await N('Rooftop parking. The van stops under the broken light. The back doors are open an inch. Inside: a lightbulb mirror.');
 put('alex',206,-1,{y:150,pose:'sit',ex:'n'});A.alex.k=Object.assign({},A.alex.k||K.alex,{clown:1,ripped:1});
 await walk('you',190,70);await N('Alex, in a folding chair, painted white. The red smile is still wet. He was halfway through being someone else.');
 await say('alex','(very slowly turning his head) …You came on a BUS?','shock');
 put('kim',260,-1,{y:150,hold:'brush'});await say('kim','(holding a makeup brush) Little number. You interrupted a work in progress. I HATE that.','evil');
 const t=pprop({t:'heliumtank',x:240,y:150,layer:6});
 await N('He reaches behind him. A helium tank. He cuts the hose with the brush handle.');
 SFX.whoosh&&SFX.whoosh();t.fly=1;shake(1.2);
 for(let i=0;i<3;i++){t.vx=i%2?1:-1;await tw(t,{x:[90,260,170][i],y:[120,110,128][i]},360,'io');
  const ok=await mash(['DUCK','DUCK','GET ALEX DOWN'][i],{need:10+i*3,time:1.8,info:'The tank is flying round the roof. MASH!'});
  if(!ok&&i===2){await die('helium')}else if(!ok)A.you.hurt=Math.min(3,(A.you.hurt||0)+1)}
 t.vx=1;await say('kim','(laughing, conducting it with the brush) Round and round and round she—','happy');
 await tw(t,{x:A.kim.x,y:A.kim.y-24},260,'in');SFX.crunch&&SFX.crunch();
 t.fly=0;const kh=await gHead('kim',1);await tw(t,{x:330,y:60},500,'in');t.hide=1;prop({t:'confetti',x:200,y:140,layer:40});
 await N('The tank comes round one last time at exactly neck height. Mr. Kim’s head comes off and rolls across two parking spaces. Confetti everywhere, from nowhere.');
 if(kh&&alive('alex')){pose('alex',null);await liftHead('alex',kh,'Alex gets out of the chair and picks it up by the hair. Mr. Kim is still smiling. Alex puts the red nose on it.')}
 if(alive('dheva')){await walk('dheva',A.alex.x-10,110);face('dheva',1);pose('dheva','hug');pose('alex','hug');await say('dheva','(wiping the white off with his sleeve) It’s still wet. It comes off. It COMES OFF.','cry');pose('dheva',null);pose('alex',null)}
 await N('The van sits there with its engine running and nobody in it. Something in the back starts banging on the walls. Then a lot of voices, all honking.');
 D.f.kim3=1;D.f.kim4=1;D.f.alexBack=cal();delete D.f.alexGone;part('kim',3);part('kim',4);part('kim',5);
 await complete('kim','early')}});

/* ---------- BAIT: Dheva in the box ---------- */
spot({mis:'kim',room:'hallb',period:[2,4],x:170,y:150,label:'Mr. Kim is doing another show (Dheva volunteers)',short:'SHOW',cond:()=>D&&!D.weekend&&D.f.kim2&&!D.f.kim3&&KP()==='bait'&&alive('dheva')&&!D.f.baitDone,run:async()=>{
 const cast={you:[90,1,{y:156}],kim:[140,1,{y:146,ex:'happy'}],dheva:[220,-1,{y:150,ex:'scared'}]};for(const [k,x] of[['kid1',60],['kid2',260],['kid3',300]])if(!D.dead[k])cast[k]=[x,-1,{y:146}];
 scene('hallb',cast,true);cue('tension',true);const box=pprop({t:'magicbox',x:170,y:150,layer:4});
 await say('kim','A volunteer! Any little number at all!','happy');await say('dheva','(hand up, shaking) Me. Pick me.','scared');
 await say('kim','(the smile going one tooth wider) Oh, a FRIEND of a volunteer. Friends are my favorite. Friends come looking.','happy');
 await walk('dheva',170,50);A.dheva.back=1;await tw(box,{open:1},200);await tw(A.dheva,{alpha:0},250);A.dheva.back=0;await tw(box,{open:0},200);
 await N('Three taps of the calculator wand. Mr. Kim takes the box by the handle and starts to wheel.');
 await walk('you',160,90);pose('you','grab');
 const ok=await mash('HOLD THE BOX',{need:22,time:3.2,info:'He’s stronger than he looks. MASH!'});pose('you',null);D.f.baitDone=1;
 if(ok){SFX.crunch&&SFX.crunch();box.open=1;shake(1);
  await N('The box tips. The door swings open. Dheva isn’t inside. There’s a hole in the floor of the box, and under it, under the stage, Dheva yelling “IT’S A TRAPDOOR. IT’S A WHOLE BASEMENT.”');
  await say('kim','(still smiling, very still) …Show’s over, little numbers.','evil');await walk('kim',-20,80);remove('kim');
  D.f.kimPath='box';D.f.dhevaFound=1;toast('Dheva is under the stage. The box is behind the Main Hall stage.');return 'stay'}
 pose('kim','drag');await Promise.all([walk('kim',340,60),tw(box,{x:356},1600)]);box.hide=1;remove('kim');
 await N('He wheels the box out with Dheva in it. Everyone claps. You don’t.');
 await wait(TEST?0:800);put('dheva',334,-1,{y:150,ex:'scared'});A.dheva.alpha=1;A.dheva.k=Object.assign({},A.dheva.k||K.dheva,{clown:1});
 await walk('dheva',200,60);
 await say('dheva','(one eye painted, holding out a red rubber nose) He let me go. He said I’m not a volunteer. I’m a messenger. The message is “rooftop parking”.','cry');
 give('nose');D.f.kim3=1;D.f.kimPath='box';D.f.dhevaMarked=1;part('kim',3);return 'stay'}});

/* ---------- MATH CLUB ---------- */
spot({mis:'kim',room:'maths',period:[4],x:170,y:150,label:'Mr. Kim’s lunchtime math club',short:'CLUB',cond:()=>D&&!D.weekend&&D.f.kim2&&!D.f.alexBack&&KP()==='math'&&D.f.mathDay!==day(),run:async()=>{
 scene('maths',{kim:[220,-1,{y:146,ex:'happy'}],you:[120,1,{y:150,pose:'sit'}],kid2:[90,1,{y:150,pose:'sit'}]},true);cue('tension',true);
 const bd=pprop({t:'mathboard',x:240,y:110,layer:-3,n:0});const box=pprop({t:'magicbox',x:280,y:150,layer:4});const tf=prop({t:'trapfloor',x:120,y:152,layer:-1});
 await say('kim','Welcome to MATH CLUB! Fifty-six questions, little number. Get them all, and I’ll return a volunteer. Get one wrong, and… well.','happy');
 let good=0;for(let i=0;i<3;i++){const ok=await vgSimon(4+i,['SEVENS','EIGHTS','THE ONES HE MADE UP'][i]);if(ok){good++;bd.n=Math.min(56,good*19)}else break}
 D.f.mathDay=day();
 if(good<3){SFX.click&&SFX.click();await say('kim','(sadly) Wrong.','sad');tf.open=1;shake(1.2);
  const ok=await mash('GRAB THE DESK',{need:16,time:2.2,info:'The floor is gone. MASH!'});if(!ok)await die('volunteered');
  pose('you',null);await N('You hang off the desk over a black hole that smells like greasepaint. Kid2 pulls you up by your backpack.');
  tf.open=0;await say('kim','(already wiping the board) Same time tomorrow. Math is about PRACTICE.','happy');return 'stay'}
 bd.n=56;SFX.cheer&&SFX.cheer();await say('kim','(clapping very slowly) Fifty-six. Nobody gets fifty-six. A deal is a deal.','happy');
 await walk('kim',266,50);await tw(box,{open:1},300);
 if(roll(.01)){put('kid1',280,-1,{y:150,ex:'shock'});await N('A boy steps out in a 1987 school sweater. He looks at his hands. He says “what day is it” and runs out of the room.');await say('kim','(shutting the box fast) Wrong decimal.','scared');await tw(box,{open:0},200);await tw(box,{open:1},200);remove('kid1')}
 put('alex',280,-1,{y:150,ex:'happy'});A.alex.k=Object.assign({},A.alex.k||K.alex,{clown:1,ripped:1});await walk('alex',200,50);
 await say('alex','(smiling with the painted smile) Honk.','happy');await say('kim','Returned! Slightly used. Like a library book.','happy');
 D.f.kim3=1;D.f.kim4=1;D.f.alexBack=cal();delete D.f.alexGone;part('kim',3);part('kim',4);part('kim',5);
 toast('Alex is back. Mr. Kim: rooftop parking after school (Alex walks there himself).');return 'stay'}});

/* tracker tips */
if(typeof tipsFrom==='function')tipsFrom('kim',()=>{if(!D.f.kim2||D.done.kim)return null;const p=KP();
 if(!D.f.kim3)return{box:'The Main Hall: Mr. Kim’s box is behind the stage.',tail:'Home time, the bus loop: his van leaves behind the buses.',bait:'Break or lunch, the Front Hall: Kim’s next show. Dheva volunteers.',math:'Lunch, the Math room: Kim’s math club.'}[p]||null;
 if(p==='math'&&!D.f.alexBack)return'Lunch, the Math room: Kim’s math club (again).';return null});
}
