'use strict';
/* =====================================================================
   HIGHSCHOOL — THE CREW, REBUILT FOR BLOOD
   Inspection Day boss fights end with a FINISH IT choice. Every teacher
   has their own way to die, and every one of them is in front of the
   whole school.
   The ending branches too:
     exposed + Ms. Sherman kills the inspector → you take her head off with
       the fire axe (headsman), or you let the police have her (exposed)
     not enough evidence → the doors lock, and you choose: fight for the
       doors (fought), hide under the stage (hid), or the window (window).
       Each can kill you.
   ===================================================================== */
if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['pauljones:brake']='good';OUTCOME_FIX['pauljones:brakefail']='bad';OUTCOME_FIX['pauljones:empty']='good'}
if(MIS.crew){Object.assign(MIS.crew.variants,{headsman:'Finished them',fought:'Fought for the doors',hid:'Under the stage',window:'Out the window'});
 if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['crew:headsman']='messy';OUTCOME_FIX['crew:fought']='messy';OUTCOME_FIX['crew:hid']='bad';OUTCOME_FIX['crew:window']='messy'}}
DEATHS.stagehide={name:'Under the Stage',desc:'Ms. Sherman knows every inch of that hall. She’s been hiding things under that stage since 1987.',hint:'Hold your breath. Don’t move. Or don’t hide.'};
DEATHS.hallglass={name:'The Hall Window',desc:'The hall windows are from 1962. They don’t break clean.',hint:'Hit the glass harder, or pick a different way out.'};
DEATHS.hallfight={name:'Not This One',desc:'You picked a fight with a teacher in a locked room. The teacher won.',hint:'Swing faster. Or don’t swing.'};

async function crewFinish(t){
 const a=A[t];if(!a)return;const d=a.x>A.you.x?1:-1;
 window.NOEXTRAS=1;
 try{
 await Promise.all([walk('you',a.x-d*12,90),tw(A.you,{y:a.y+2},Math.max(200,Math.abs(A.you.x-a.x)*10))]);face('you',d);
 if(t==='shermian'){
  hold('you','mic');await N('The mic stand from the stage. Heavy. Cast iron base. You pick it up by the wrong end.');
  for(let i=0;i<3;i++){pose('you','overhead');await wait(260);pose('you','slam');SFX.crunch();shake(1.2+i*.4);blood(a.x,a.y-10,22,d,90,a.y+2);await wait(240)}
  kill(t,'crush',{pool:50,bleed:5,spray:60});pose('you',null);hold('you',null);
  await N('The first time, she says “sweetie”. The second time she doesn’t say anything. The third time there isn’t a face left to say it with.');
 }else if(t==='coach'){
  pose('you','kick');SFX.punch();shake(1);
  for(let i=0;i<5;i++){const tp=prop({t:'tooth',x:a.x,y:a.y-22});tw(tp,{x:a.x+d*(14+i*7)},400);tw(tp,{y:a.y-30},200,'out').then(()=>tw(tp,{y:a.y+1+(i%2)},200,'in'))}
  blood(a.x,a.y-22,20,d,90,a.y+2);await wait(400);pose('you',null);
  await N('You kick him in the mouth. Teeth go across the hall floor like dice.');
  pose('you','stomp');for(let i=0;i<3;i++){await wait(220);SFX.crunch();shake(1.4)}
  kill(t,'crush',{pool:46,bleed:4,spray:50});pose('you',null);
  await N('Then you stand on his head until it stops being a head. Somebody in the front row throws up. Nobody looks away.');
 }else if(t==='voss'){
  pose('you','grab');await N('A jar rolls out of his coat pocket. The label says VOSS. Whatever was in the other fourteen, he made one for himself. For emergencies.');
  const ok=await mash('MAKE HIM DRINK IT',{need:18,time:3,info:'Hold his jaw. MASH!'});
  if(ok){SFX.squelch&&SFX.squelch();await N('Most of it goes in. He’s still swallowing when it starts.');
   for(let i=0;i<4;i++){shake(.8);blood(a.x,a.y-22,14,null,70,a.y+2);await wait(200)}
   kill(t,'lie',{pool:40,bleed:4,spray:40});
   await N('He drowns from the inside, on his back, in front of the inspectors, writing in the air with one finger. Fifteen jars. Fifteen names.')}
  else{await hit(t,'you',{blood:8});await N('He spits it in your face. It burns like bleach. He crawls for the fire exit and you let him, because you can’t see.')}
  pose('you',null);
 }else if(t==='kim'){
  hold('you','knife');await N('One of his magic swords is on the floor by the pile. You test the edge with your thumb. Not a trick sword. It never was.');
  await say('kim','(pinned, still smiling) And for my final trick, a volunteer!','happy');
  pose('you','overhead');await wait(350);pose('you','slam');hold('you',null);
  const h=await gHead(t,d);pose('you',null);
  await N('The head rolls to a stop against the front row. It’s still smiling. It will be smiling in the evidence photos.');
 }else{
  pose('you','stomp');for(let i=0;i<3;i++){await wait(220);SFX.crunch();shake(1.2)}
  kill(t,'crush',{pool:44,bleed:4,spray:50});pose('you',null);
  await N(K[t].n+' stops moving. You don’t.');
 }
 }finally{window.NOEXTRAS=0}
}

/* ---- the endings (finale3's finEnd calls complete('crew',v) with the hall still up) ---- */
async function crewPinned(){
 const ts=['shermian','coach','voss','kim'].filter(t=>A[t]&&!A[t].dead);let any=0;
 if(!ts.length)return 0;
 await tw(fxState,{dark:1},250);ts.forEach((t,i)=>{const a=A[t];a.x=135+i*48;a.y=i%2?162:140;a.dir=-1;a.pose='lie';a.ex='hurt'});await tw(fxState,{dark:0},350);
 await N('The pile comes apart. '+ts.map(t=>K[t].n).join(', ')+', flat on the floor of the hall. Nobody is letting them up.');
 for(const t of ts){
  if(t==='shermian'){if(await crewHeadsman())any=1;continue}
  const c=await choose(['Finish '+K[t].n+'.','Leave '+K[t].n+' for the police.'],K[t].n.toUpperCase()+' IS DOWN');
  if(c===0){await crewFinish(t);any=1}
 }
 if(any){P.stats.teacherKills=(P.stats.teacherKills||0)+1;await N('When the police come in, they have to step over them. One of the officers takes his hat off. Nobody can tell if it’s respect.')}
 return any;
}
async function crewHeadsman(){
 if(!A.shermian||A.shermian.dead)return false;
 const c=await choose(['Get the fire axe off the wall. Finish her.','Let the police have her.'],'MS. SHERMIAN IS DOWN');
 if(c!==0)return false;
 window.NOEXTRAS=1;
 try{
  await walk('you',30,120);hold('you','cleaver');SFX.glass&&SFX.glass();
  await N('The glass case by the hall doors says IN CASE OF FIRE. You break it with your elbow.');
  await Promise.all([walk('you',A.shermian.x-14,110),tw(A.you,{y:A.shermian.y+2},600)]);face('you',1);
  await say('shermian','(face down on the floor, very calm) Sweetie. Put that back where you found it.','evil');
  pose('you','overhead');await wait(400);pose('you','slam');hold('you',null);
  const h=await gHead('shermian',1);pose('you',null);
  await N('It takes two. The second one goes into the floor.');
  if(h)await liftHead('you',h,'You hold her up by the hair. Her eyes are still open. The hall is silent. Then someone at the back starts clapping, and then the whole school is.');
 }finally{window.NOEXTRAS=0}
 return true;
}
async function crewDoors(){
 const t=['shermian','coach','voss','kim'].find(x=>A[x]&&!A[x].dead);
 const opts=['Get under the stage.','Go through the window.'];if(t)opts.unshift('Grab a chair. Go at '+K[t].n+'.');
 let c=await choose(opts,'YOU’RE STILL INSIDE');if(!t)c++;
 window.NOEXTRAS=1;
 try{
 if(c===0){
  hold('you','chair');await walk(t,A.you.x+26,120);face(t,'you');face('you',t);
  const ok=await mash('SWING THE CHAIR',{need:22,time:3.4,info:K[t].n+' is coming. MASH!'});
  if(!ok){hold('you',null);await hit(t,'you',{blood:14});kill('you','lie',{pool:40});await N(K[t].n+' takes the chair off you like it’s a toy and uses it.');await die('hallfight');return null}
  for(let i=0;i<3;i++){pose('you','overhead');await wait(200);pose('you','slam');SFX.crunch();shake(1.2+i*.3);blood(A[t].x,A[t].y-24,18,1,80,A[t].y+2);await wait(200)}
  hold('you',null);pose('you',null);kill(t,'crush',{pool:44,bleed:4,spray:50});
  await N('A school chair has four metal legs. By the end, one of them is inside '+K[t].n+'.');
  const rest=['shermian','coach','voss','kim'].filter(x=>A[x]&&!A[x].dead);
  await N('The others stop. They look at it. Then at you.');
  if(rest.length){await Promise.all(rest.map(x=>walk(x,350,70)));rest.forEach(x=>remove(x));await N('Then they back out of the hall the way they came.')}
  return 'fought';
 }
 if(c===1){
  await walk('you',150,110);A.you.vis=false;
  await N('There’s a gap under the stage, behind the steps. You get in it. It smells of dust and something older than dust.');
  const held=await vgSimon(5,'HOLD YOUR BREATH');
  if(!held){A.you.vis=true;await N('You breathe. A hand comes into the gap. Long nails. It finds your ankle.');await die('stagehide');return null}
  await N('You don’t breathe. Above you, through the boards, you hear every single thing.');
  await N('Next to your face, there’s a shoe. A 1987 shoe. Somebody else hid here once.');
  A.you.vis=true;
  return 'hid';
 }
 await walk('you',20,120);
 const ok=await mash('BREAK THE GLASS',{need:20,time:3,info:'1962 glass. MASH!'});
 if(!ok){SFX.glass&&SFX.glass();blood(A.you.x,A.you.y-26,40,null,90,A.you.y+2);kill('you','lie',{pool:44,spray:40});await N('The glass breaks the wrong way. A long piece of it comes down like a guillotine.');await die('hallglass');return null}
 SFX.glass&&SFX.glass();shake(1.2);blood(A.you.x,A.you.y-20,14,null,80,A.you.y+2);await walk('you',-20,160);
 await N('You go through it shoulder first. You land on the bins with glass in your face and run to the road and stop the first car.');
 await N('It’s a police car. Inspector Okafor called them from the toilets twenty minutes ago, when she saw Ms. Shermian lock the doors.');
 return 'window';
 }finally{window.NOEXTRAS=0}
}

{const _cp=complete;complete=async function(m,v,...x){
 if(m==='crew'&&!TEST&&typeof crew==='function'&&ROOM==='hall'){
  const c=crew();
  if(v==='exposed'){if(await crewPinned()){v='headsman';c.finale='headsman';save&&save()}}
  else if(v==='bloodbath'){const r=await crewDoors();if(!r)return;v=r;c.finale=r;save&&save()}
 }
 return _cp(m,v,...x)}}
