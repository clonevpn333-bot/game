'use strict';
/* =====================================================================
   HIGHSCHOOL — THE HALL MONITOR · FIGHT CLUB
   Two more quests for players who like hurting people:
   • THE HALL MONITOR — Angelo’s big contract (unlocks after your first
     Locker 13 job). Preston, Year 12, sash, clipboard, has written up
     half the school. He patrols the Upstairs Corridor during lessons.
     Skip class, find him, deal with him. Stairs, locker, lanyard, or his
     own clipboard.
   • FIGHT CLUB — behind Portable 4 at lunch. Three fights, one a day:
     Tooth, the Mulligan twin, then Big Dez. Win them all and the belt
     (a bike chain) is yours.
   ===================================================================== */
{
const sfx=n=>{try{(SFX[n]||SFX.punch)()}catch(e){}};
const LESSONS=[1,3,5,6];
K.preston={n:'Preston',col:'#d8c040',skin:'#f0d0b0',hair:'#a87838',hs:'side',top:'#f4f0e0',pants:'#3a3a48',h:2,seed:131,v:300,vw:'square'};K.preston.id='preston';
K.dez={n:'Big Dez',col:'#c84030',skin:'#8a5a3a',hair:'#141010',hs:'buzz',top:'#2a2a2a',pants:'#3a3048',wide:1,chain:1,h:-8,seed:132,v:140};K.dez.id='dez';
K.tooth={n:'Tooth',col:'#8ab8e8',skin:'#f0c8a8',hair:'#e0a050',hs:'short',top:'#5a7ab0',pants:'#2a2a3a',h:6,seed:133,v:520};K.tooth.id='tooth';
K.mulligan={n:'A Mulligan Twin',col:'#7aa060',skin:'#e8b898',hair:'#c84020',hs:'buzz',top:'#3a6a3a',pants:'#2a2a2a',wide:1,h:-4,seed:134,v:220};K.mulligan.id='mulligan';
for(const id of['preston','dez','tooth','mulligan'])SPAWNED.add(id);
if(typeof FEATURED!=='undefined'){FEATURED.add('monitor');FEATURED.add('fightclub')}

/* Preston walks the Upstairs Corridor in lesson time while he’s a target */
{const _rf=rosterFor;rosterFor=function(per,room){const r=_rf(per,room);
 if(room==='upper'&&LESSONS.includes(per)&&D&&(D.mp.monitor||0)===1&&!D.done.monitor&&!D.dead.preston)return r.concat([['preston',210,-1,'cross',146]]);
 if(room==='walkway'&&per===4&&D&&!D.done.fightclub&&!D.f.fcToday)return r.concat([['dez',236,-1,'cross',146]]);
 return r}}

/* ================= THE HALL MONITOR ================= */
mission('monitor',{name:'The Hall Monitor',icon:'📋',who:['angelo'],goal:'Angelo’s big contract: Preston the hall monitor. Find him upstairs during a lesson and make sure he never writes anyone up again.',
 blurb:'Preston has written up 214 kids this year. Eleven clients. One target. Angelo says it’s the biggest job Locker 13 has ever had.',
 parts:['Take the big job from Angelo','Skip a lesson. Find Preston upstairs','Deal with Preston'],
 tips:['Before school, break or lunch, Main Corridor. Do one Locker 13 job first.','In any lesson, don’t go to class. Take the stairs to the Upstairs Corridor. He’s the one with the clipboard.','Walk up to him and press E.'],
 variants:{stairs:'Down the stairwell',locker:'In a locker. Forever',lanyard:'His own lanyard',clip:'The clipboard'}});

hook({mis:'monitor',period:[0,2,4],room:'corridor',who:'angelo',label:'“Angelo. You said there was a big one.”',look:{pose:'lean',ex:'cold'},cond:()=>(D.f.ctDone||0)>=1&&!D.mp.monitor&&!D.done.monitor&&!D.dead.angelo,run:async()=>{
 scene('corridor',{angelo:[40,1,{y:148,pose:'lean',ex:'cold'}],you:[72,-1,{y:154}]});
 await beat('THE HALL MONITOR','PART ONE · THE BIG ONE');
 await say('angelo','Okay. Close the… there’s no door. Lean in.','cold');
 await say('angelo','Eleven different clients this week. Eleven. All the same name. I’ve never had that. That’s not a contract. That’s a petition.','smirk');
 await say('angelo','Preston. Year 12. Hall monitor. Yellow sash, clipboard, the voice. He’s written up two hundred and fourteen kids this year. He wrote ME up. For “loitering near a locker”. It’s MY locker.','angry');
 await say('angelo','He walks the upstairs hall during lessons. Alone. Nobody goes up there. Fifteen dollars. How you do it is your business.','cold');
 const a=await choose([{t:'“Fifteen. Deal.”',tag:'🩸'},{t:'“Not yet.”'}],'The big one');
 if(a!==0){await say('angelo','He’ll still be there. He’s always there. That’s the problem.','smirk');return 'stay'}
 part('monitor',1);await N('Skip any lesson and take the stairs. Preston patrols the Upstairs Corridor while everyone else is in class.');return 'stay';
}});

hook({mis:'monitor',period:LESSONS,room:'upper',who:'preston',label:'Deal with Preston',noWalkUp:1,look:{pose:'cross',ex:'cold'},cond:()=>(D.mp.monitor||0)===1&&!D.done.monitor&&!D.dead.preston,run:async()=>{
 scene('upper',{preston:[210,-1,{y:146,pose:'cross',ex:'cold'}],you:[150,1,{y:154}]});
 await beat('THE HALL MONITOR','PART TWO · UPSTAIRS');
 await N('Preston. Yellow sash. Clipboard held like a shield. A lanyard with eleven keys on it, none of which open anything.');
 await say('preston','Excuse me. EXCUSE me. It is 10:52. Where is your pass?','angry');
 await say('preston','No pass. Okay. That’s a write-up. Name? Don’t lie, I have a photo wall at home. I will know.','cold');
 const c=await choose([{t:'Walk him to the stairwell. Then push.',tag:'🩸'},{t:'Grab his lanyard. Pull it tight.',tag:'🩸'},{t:'The clipboard. Corner first.',tag:'🩸'},{t:'Stuff him in a locker. Lock it. Walk away.'}],'Preston');
 A.preston.ex='shock';
 if(c===0){
  await say('you','Hey Preston. Someone’s smoking on the stairs.','cold');
  await say('preston','(gasping, delighted) On the STAIRS?','shock');
  await walk('preston',300,80);await walk('you',286,90);
  const ok=await mash('PUSH',{need:12,time:3});
  if(!ok){await N('He grabs the railing. He’s stronger than he looks. He’s been training for this, somehow. You have to shove him twice. The second one works.')}
  pose('you','grab');sfx('whoosh');await wait(300);pose('you',null);remove('preston');
  for(let i=0;i<5;i++){sfx('thud');shake(.4);await wait(230)}
  D.dead.preston=1;await N('Thirty-one steps. He hits every one. The clipboard comes down after him, slower, like a leaf.');
  await N('At the bottom, faintly: “…that’s… a write-up…”. Then nothing.');
  await complete('monitor','stairs');
 }else if(c===1){
  await walk('you',196,90);pose('you','grab');A.preston.pose='kneel';
  const ok=await mash('PULL THE LANYARD',{need:16,time:4});
  if(!ok){pose('you',null);A.preston.pose=null;await N('He slips out of it, red-faced, and bolts down the stairs screaming “CODE RED”. There is no Code Red. He made it up just now.');await walk('preston',340,140);remove('preston');return 'stay'}
  pose('you',null);kill('preston','lie',{pool:4,bleed:0,spray:0});
  await N('Eleven keys jingle the whole time. Then they stop.');
  await N('You take the clipboard. Your name is already on it. Under it, “ATTITUDE”. You tear the page out and eat it.');
  await complete('monitor','lanyard');
 }else if(c===2){
  await walk('you',196,90);pose('you','overhead');sfx('whack');shake(.6);A.preston.hurt=1;await wait(300);
  const ok=await meter('THE CORNER',{speed:1.2,zone:.3});
  sfx('crunch');shake(1);pose('you',null);kill('preston','lie',{pool:30,bleed:3,spray:40});
  await N(ok?'Right on the corner. The clip goes PING across the hall. He goes down like he’s been written up by God.':'Not quite the corner. It takes a few more. The clipboard is in two pieces by the end. So is Preston.');
  await complete('monitor','clip');
 }else{
  await walk('you',196,90);pose('you','grab');
  const ok=await mash('SHOVE HIM IN',{need:12,time:3});
  pose('you',null);remove('preston');sfx('slam');shake(.5);
  await N(ok?'In he goes. Clipboard and all. You spin the dial. Muffled: “This is a write-up. THIS IS A WRITE-UP.”':'He gets an arm out. You close the door on it until he takes it back in. Muffled: “That’s assault. That’s TWO write-ups.”');
  await N('Locker 207. Nobody uses 207. It smells like 1994. He’ll be found. Probably. Eventually.');
  D.f.prestonLocker=1;await complete('monitor','locker');
 }
 D.money=(D.money||0)+15;updateLoc();
 if(typeof repAdd==='function')repAdd('feared',2,'Preston');
 toast('📋 Angelo: “eleven clients say thank you. $15 in your locker.”');
 return 'stay';
}});

/* the school notices */
{const _mg=window.MOREGOSSIP;window.MOREGOSSIP=function(){const g=_mg?_mg():[];
 if(D&&D.done&&D.done.monitor){g.push(D.f.prestonLocker?'there’s a kid in locker 207 and he keeps saying “write-up”':'preston’s gone. nobody’s writing anyone up','i walked the upstairs hall without a pass and NOTHING happened','best day of my life honestly')}
 if(D&&D.f&&D.f.fcWins)g.push('did you see the fight behind the portables','someone beat '+(D.f.fcWins>=3?'BIG DEZ':D.f.fcWins>=2?'a Mulligan':'Tooth')+' behind portable 4');
 return g}}

/* ================= FIGHT CLUB ================= */
mission('fightclub',{name:'Fight Club',icon:'🥊',who:['dez'],goal:'Behind Portable 4, every lunch. Win three fights in a row: Tooth, a Mulligan twin, then Big Dez.',
 blurb:'Big Dez runs fights behind the portables at lunch. No rules except “not the face, I’m filming”. Then that rule went too.',
 parts:['Beat Tooth','Beat a Mulligan twin','Beat Big Dez'],
 tips:['Lunch. Go right past the field to the Walkway. Dez is by Portable 4.','Lunch again. One fight a day.','Lunch again. Dez fights his own fights at the end.'],
 variants:{champ:'The belt'}});

const FIGHTS=[
 {id:'tooth',intro:['tooth','I have braces. If you hit me in the mouth, I’m gonna cut YOU. That’s science.','angry'],need:12,speed:1,win:'He goes down, gets up, goes down again. Three of his brackets are in the gravel. He’s laughing about it, which is worse.'},
 {id:'mulligan',intro:['mulligan','I’m the good twin. The other one’s in juvie for biting a cop dog. So.','cold'],need:16,speed:1.25,win:'He goes down face-first into the gravel. His twin, through a fence somewhere, probably feels it.'},
 {id:'dez',intro:['dez','I’ve been undefeated since sixth grade. In sixth grade I fought a teacher. Mr. Hobbs. Ask where Mr. Hobbs is.','smirk'],need:20,speed:1.5,win:'Big Dez goes down. It takes a while. Like a building. The whole crowd goes silent, then insane.'}
];
hook({mis:'fightclub',period:4,room:'walkway',who:'dez',label:'“I want in on the fights.”',look:{pose:'cross',ex:'smirk'},cond:()=>!D.done.fightclub&&!D.f.fcToday&&!D.dead.dez,run:async()=>{
 const n=Math.min(2,D.mp.fightclub||0),F=FIGHTS[n];
 const cast={dez:[236,-1,{y:146,pose:'cross',ex:'smirk'}],you:[140,1,{y:154}],kid1:[90,1,{y:148,pose:'cheer'}],kid2:[290,-1,{y:150,pose:'film'}],kid3:[60,1,{y:150}]};
 if(F.id!=='dez')cast[F.id]=[190,-1,{y:152,pose:'punch'}];
 scene('walkway',cast);
 await beat('FIGHT CLUB',['ROUND ONE · TOOTH','ROUND TWO · A MULLIGAN','ROUND THREE · BIG DEZ'][n]);
 if(n===0){await say('dez','New kid. Rules: you fight who I say, you don’t tell your mom, and if you cry, it goes on the account.','smirk');await say('dez','The account has nine thousand followers. Don’t cry.','cold')}
 else if(n===2){await say('dez','You beat Tooth. You beat a Mulligan. Okay. Okay. Hold my phone. Somebody hold my phone.','cold');A.dez.pose='punch'}
 await say(...F.intro);
 D.f.fcToday=1;
 const opp=F.id;face('you',opp);face(opp,'you');
 const c=await choose([{t:'Swing first.'},{t:'Wait for them to swing. Then counter.'},{t:'Fight dirty. Gravel to the eyes.',tag:'🩸'}],'Fight');
 let edge=0;
 if(c===1){const ok=await meter('COUNTER',{speed:F.speed,zone:.3});if(ok)edge=1;else{A.you.hurt=1;await N('They clip you on the ear first. Everything rings.')}}
 if(c===2){edge=1;sfx('whoosh');A[opp].ex='shock';await N('A fistful of gravel. Right in the eyes. The crowd boos. The crowd also films it.')}
 await walk('you',A[opp].x-14,90);pose('you','punch');
 const ok=await mash('FIGHT',{need:edge?Math.round(F.need*.7):F.need,time:4.5});
 pose('you',null);
 if(!ok){A.you.hurt=1;sfx('punch');shake(.8);await N('You lose. It’s not close. Someone’s playing sad music on their phone the whole time you’re on the ground.');await say('dez','Same time tomorrow. Win and you move up. Lose and you’re content.','smirk');return 'stay'}
 for(let i=0;i<3;i++){sfx('punch');shake(.5);await wait(220)}
 A[opp].pose='lie';A[opp].hurt=1;if(typeof blood==='function')blood(A[opp].x,A[opp].y-16,c===2?30:14,null,90,A[opp].y+2);
 await N(F.win);
 D.f.fcWins=n+1;D.money=(D.money||0)+3*(n+1);updateLoc();
 if(typeof repAdd==='function')repAdd('feared',1,'Fight Club');
 if(n<2){part('fightclub',n+1);await say('dez','Okay! OKAY! $'+(3*(n+1))+'. Same time tomorrow. Next one’s worse.','smirk');return 'stay'}
 await N('Somebody puts a bike chain around your waist. That’s the belt. It’s always been the belt.');
 ITEMS.chainbelt='The Fight Club belt (a bike chain)';give('chainbelt');
 await complete('fightclub','champ');return 'stay';
}});
}
