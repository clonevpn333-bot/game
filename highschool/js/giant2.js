'use strict';
/* =====================================================================
   GIANT, REBUILT: the ride is the quest now, not something Jacob tells
   you about later.
     THE CALL     lunch, cafeteria: Maddie had a seizure at school, his
                  mom's in surgery. Jacob starts walking (two hours). Hold
                  him back (mash) or he's already out the door.
     THE SPRINT   run to the Front Hall before he gets past the bus loop
                  (mash against the clock), Mr. Adam grabs his keys.
     THE RIDE     Route 9 in Mr. Adam's sedan, hazards on, fifty in a
                  thirty: W/S to call the lane, dodge traffic, cones and a
                  school bus. Every hit costs time.
     THE NURSE    Maddie on the nurse's cot eating a pudding. "You came in
                  a PRINCIPAL CAR." Then home time on the bus as before.
   ===================================================================== */
{
if(!K.maddie){K.maddie=Object.assign({},K.kid4||K.kid1,{n:'Maddie',girl:1,hs:'ponytail',hair:'#c88a4a',skin:'#f4d0b8',top:'#f4a8c8',pants:'#6a7ab8',h:-7,seed:311});K.maddie.id='maddie'}
if(!K.nurse){K.nurse=Object.assign({},K.pat||K.adam,{n:'Nurse Okoye',adult:1,top:'#e8eef4',pants:'#5a7a9a',hair:'#1a1210',hs:'bun',skin:'#8a5a3a',seed:312});K.nurse.id='nurse'}

/* ---------- rooms ---------- */
ROOMS.road={name:'Route 9',music:'gym',bg(){
 const sp=(T*260)%40;
 R(0,0,W,70,'#8ab8e0');R(0,50,W,20,'#a8c8e0');
 for(let i=0;i<8;i++){const x=((i*60-T*30)%(W+60)+W+60)%(W+60)-30;R(x,40,30,30,'#6a8a5a');R(x+4,32,22,12,'#7a9a6a')}
 for(let i=0;i<6;i++){const x=((i*70-T*80)%(W+70)+W+70)%(W+70)-40;R(x,58,26,14,['#c8b8a0','#b8a898','#d8c8b0'][i%3]);R(x+4,62,5,5,'#4a6a8a');R(x+15,62,5,5,'#4a6a8a')}
 R(0,72,W,8,'#7a8a6a');R(0,80,W,100,'#3a3a40');R(0,80,W,2,'#e8e0c8');R(0,176,W,2,'#e8e0c8');
 for(const y of[118,148])for(let x=-sp;x<W;x+=40)R(Math.round(x),y,20,2,'#e8d860');
 for(let i=0;i<5;i++){const x=((i*90-T*260)%(W+90)+W+90)%(W+90)-20;R(x,74,2,8,'#c8c8c8');R(x-3,72,8,3,'#e8e8e8')}
}};
ROOMS.nurse={name:'Nurse’s Office — Fernhill Elementary',music:'class',bg(){
 R(0,0,W,112,'#e8f0f0');for(let i=0;i<W;i+=20)R(i,0,1,112,'rgba(0,0,0,.04)');R(0,104,W,8,'#a8c0c8');
 R(30,30,40,50,'#f4f4f4');R(32,32,36,46,'#e8e8ec');R(46,40,8,22,'#d03040');R(39,47,22,8,'#d03040');
 R(210,20,70,44,'#c8e0f0');R(212,22,66,40,'#a8d0f0');R(244,22,2,40,'#fff');for(let i=0;i<4;i++)R(220+i*14,30+(i%2)*6,6,4,'#f8f8ff');
 R(90,24,60,40,'#fff8d0');px('WASH',100,30,'#3a3a5a');px('YOUR HANDS',96,40,'#3a3a5a');R(108,50,8,8,'#f4c040');
 R(0,112,W,68,'#d8e4e8');for(let i=0;i<W;i+=16)for(let j=112;j<180;j+=16)R(i+((j/16)%2)*8,j,8,8,'rgba(0,0,0,.04)');
 R(150,128,90,10,'#f4f4f8');R(150,126,90,3,'#c8d8e8');R(152,138,3,18,'#8a8a92');R(235,138,3,18,'#8a8a92');R(150,124,16,6,'#ffffff');
}};
if(typeof LIGHT!=='undefined'){LIGHT.road={amb:.95,tint:[40,40,30],src:[[160,0,160,.2,[255,250,230]]]};LIGHT.nurse={amb:.85,tint:[30,40,40],src:[[160,10,120,.25,[240,255,255]]]}}

/* ---------- the car and the traffic ---------- */
const CAR={on:false,lane:1,hits:0,prog:0,obs:[],spawn:0,res:null,t0:0};
const LANES=[108,138,166];
function drawCar(x,y,body,hz,people){x=Math.round(x);y=Math.round(y);
 R(x-20,y-14,40,12,body);R(x-14,y-22,26,9,body);R(x-12,y-20,10,6,'#a8c8e0');R(x,y-20,10,6,'#a8c8e0');
 R(x-20,y-6,40,2,'rgba(0,0,0,.25)');R(x-15,y-3,8,5,'#1a1a1a');R(x+8,y-3,8,5,'#1a1a1a');R(x-13,y-2,4,3,'#6a6a72');R(x+10,y-2,4,3,'#6a6a72');
 R(x+19,y-12,2,3,'#fff8c0');R(x-21,y-12,2,3,'#c02020');
 if(hz&&Math.sin(T*14)>0){R(x+19,y-8,2,2,'#ffa020');R(x-21,y-8,2,2,'#ffa020')}
 if(people){R(x-10,y-19,4,4,(K.adam||{}).skin||'#e8c0a0');R(x-10,y-20,4,1,'#5a4a3a');R(x+2,y-19,4,4,(K.jacob||{}).skin||'#c89070');R(x+2,y-20,4,1,'#2a1a10')}}
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);if(!CAR.on||ROOM!=='road')return;
 for(const o of CAR.obs){if(o.k==='cone'){R(Math.round(o.x)-3,LANES[o.lane]-8,6,8,'#ff7a20');R(Math.round(o.x)-3,LANES[o.lane]-5,6,2,'#fff')}
  else if(o.k==='bus'){const x=Math.round(o.x),y=LANES[o.lane];R(x-34,y-22,68,20,'#f0c020');R(x-30,y-18,60,6,'#a8c8e0');px('SCHOOL BUS',x-26,y-9,'#1a1a1a');R(x-26,y-3,8,5,'#1a1a1a');R(x+18,y-3,8,5,'#1a1a1a')}
  else drawCar(o.x,LANES[o.lane],o.c,false,false)}
 const py=LANES[CAR.lane];drawCar(70,py+(CAR.bump>0?Math.sin(T*40)*2:0),'#3a4a6a',true,true);
 R(80,8,160,8,'#1a1420');R(81,9,Math.round(158*Math.min(1,CAR.prog)),6,'#9ad09a');pxc('FERNHILL ELEMENTARY',160,18,'#fff');
 pxc('W S: CHANGE LANE   HITS '+CAR.hits,160,26,'#ffd27a')}}
{const _hu=HOOK.update;HOOK.update=(dt,rdt)=>{_hu&&_hu(dt,rdt);if(!CAR.on)return;const s=rdt||dt||.016;
 CAR.prog+=s/22;CAR.bump=Math.max(0,(CAR.bump||0)-s);CAR.spawn-=s;
 if(CAR.spawn<=0){CAR.spawn=.55+Math.random()*.5;const r=Math.random();CAR.obs.push({x:W+40,lane:Math.floor(Math.random()*3),k:r<.15?'bus':r<.4?'cone':'car',c:pick(['#c03a3a','#e8e8e8','#2a6a3a','#8a8a92','#d8a030']),v:120+Math.random()*60})}
 for(const o of CAR.obs){o.x-=o.v*s;if(!o.hit&&o.lane===CAR.lane&&Math.abs(o.x-70)<(o.k==='bus'?50:o.k==='cone'?20:36)){o.hit=1;CAR.hits++;CAR.bump=.5;CAR.prog=Math.max(0,CAR.prog-.06);shake(.9);SFX.crunch&&SFX.crunch();
   if(typeof bubbles!=='undefined'&&A.adam)bubbles.push({id:'adam',txt:pick(['SORRY! SORRY!','THAT WAS A MAILBOX','MY INSURANCE','OH GOD OH GOD']),t:1.4})}}
 CAR.obs=CAR.obs.filter(o=>o.x>-60);
 if(CAR.prog>=1){CAR.on=false;const r=CAR.res;CAR.res=null;r&&r(CAR.hits)}}}
addEventListener('keydown',e=>{if(!CAR.on)return;const k=e.key;
 if(k==='w'||k==='W'||k==='ArrowUp'){CAR.lane=Math.max(0,CAR.lane-1);e.preventDefault();e.stopImmediatePropagation()}
 else if(k==='s'||k==='S'||k==='ArrowDown'){CAR.lane=Math.min(2,CAR.lane+1);e.preventDefault();e.stopImmediatePropagation()}},true);
{const c=$('c');if(c)c.addEventListener('pointerdown',e=>{if(!CAR.on)return;const r=c.getBoundingClientRect(),fy=(e.clientY-r.top)/r.height;CAR.lane=clamp(CAR.lane+(fy<.5?-1:1),0,2)},true)}
function drive(){if(TEST)return Promise.resolve(0);Object.assign(CAR,{on:true,lane:1,hits:0,prog:0,obs:[],spawn:1,bump:0});return new Promise(r=>{CAR.res=r})}

/* ---------- THE CALL → THE SPRINT → THE RIDE → THE NURSE ---------- */
const h2=HOOKS.find(h=>h.mis==='giant'&&h.period===4);
if(h2)h2.run=async()=>{
 scene('canteen',{jacob:[160,-1,{y:148,pose:'phone',ex:'scared'}],you:[132,1,{y:154}]},true);SFX.beep&&SFX.beep();
 await say('jacob','(on the phone) Is she okay? Is she— okay. Okay. I can’t, I don’t have a— okay.','scared');
 pose('jacob',null);
 await say('jacob','Maddie had one in class. She’s asking for me. Mom’s in surgery. The bus doesn’t go there.','cry');
 await say('jacob','I’ll walk. It’s two hours. It’s fine.','cry');
 await walk('jacob',260,90);
 const held=await mash('GRAB HIS ARM',{need:14,time:3,info:'He’s leaving. MASH!'});
if(held){await walk('you',248,140);face('you',1);pose('you','grab');A.jacob.x=262;face('jacob','you');await say('you','Jacob. STOP. Mr. Adam has a car.');pose('you',null);
  await say('jacob','(very still, breathing hard) …Okay. Okay. Go. GO.','scared')}
 else{await walk('jacob',340,140);remove('jacob');await N('He’s gone. Out the cafeteria doors at a run. Two hours on foot. Unless you get there first.')}
 D.f.gi2=1;part('giant',2);
 /* the sprint */
 scene('hallb',{you:[20,1,{y:154}]},true);cue('fight');
 await N('The Front Hall. Mr. Adam’s office is at the far end. Every second Jacob is getting further away.');
 const fast=await mash('RUN',{need:24,time:5,info:'Front Hall, VP office. MASH!'});
 await walk('you',200,fast?190:110);
 if(alive('adam')){put('adam',220,-1,{y:146});face('adam','you');
  await say('adam','(opening the door, tie half on) What is it, kiddo? Is it the inspection? Is it Sherman?','scared');
  await say('you','Jacob’s little sister had a seizure at school. His mom’s in surgery. He’s walking there.');
  await say('adam','(already grabbing his keys) Walking. WALKING. Get in the car. You’re navigating.','yell')}
 /* the ride */
 scene('road',{},true);
 await card('ROUTE 9','FIFTY IN A THIRTY',1400);
 if(!held)await N('You catch Jacob on the side of the road, half a mile out, walking fast with his hood up. Mr. Adam doesn’t even stop the car properly. Jacob just gets in.');
 const hits=await drive();
 await N(hits===0?'Not a scratch. Mr. Adam drives like he’s finally doing the thing he got into this job for.':hits<4?'A mirror, a mailbox, something that might have been a garden gnome. Mr. Adam doesn’t slow down for any of it.':'The car sounds wrong now. Something is dragging. Mr. Adam is crying a little and does not slow down.');
 /* the nurse */
 scene('nurse',{maddie:[196,-1,{y:126,pose:'sit',ex:'happy',hold:'cookie'}],nurse:[250,-1,{y:146}],you:[60,1,{y:156}]},true);cue('sad');
 put('jacob',-14,1,{y:154});await walk('jacob',172,150);pose('jacob','hug');pose('maddie','hug');
 await say('maddie','(muffled, still holding the pudding) You came in a PRINCIPAL CAR.','happy');
 await say('jacob','(not letting go) Yeah. Yeah, I did.','cry');
 if(alive('adam')){put('adam',-14,1,{y:150});await walk('adam',90,60);await say('adam','(in the doorway, quietly, to you) I was supposed to be at a district meeting. (pause) Don’t tell anyone this was the best afternoon I’ve had in nine years.','sad')}
 pose('jacob',null);pose('maddie','sit');
 await say('maddie','(pointing at you with the spoon) Is that your friend?','happy');
 await say('jacob','(wiping his face) …Yeah. That’s my friend.','happy');
 D.f.gi3=1;part('giant',3);if(hits===0&&typeof repAdd==='function')repAdd('liked',1);
 return 'stay'};
const alive=k=>K[k]&&!(D&&D.dead||{})[k];
{const sp=SPOTS.find(s=>s.mis==='giant'&&s.room==='hallb');if(sp)sp.cond=()=>false}
if(typeof tipsFrom==='function')tipsFrom('giant',()=>!D.f.gi1?'Break, the Playing Field. Jacob is asleep standing up.':!D.f.gi2?'Lunch, the Cafeteria. Jacob’s phone is about to go off.':'Home time, the bus loop. Sit with Jacob.');
if(MIS.giant)Object.assign(MIS.giant,{parts:['Asleep on his feet','The call','Route 9','What he said on the bus']});
}
