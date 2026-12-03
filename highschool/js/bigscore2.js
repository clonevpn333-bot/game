'use strict';
/* =====================================================================
   THE BIG SCORE, REBUILT (both versions; replaces robbery.js + deep.js
   bigscore). Kayden's done with fake necklaces. The Pigs (the rubber-mask
   crew from Closing Time) count their cash every evening in a black van on
   the mall's rooftop parking. The Hittaz are going to rob the robbers.
   S0 THE TIP (rooftop parking, after school, day 3+): Kayden's uncle's
     pistol ("it's real, he's in jail, he won't miss it"); pick the third
     member (Jacob / Nivaan's drone / Big Glen if he joined in Opps / Cheeks'
     van if they're in the crew) and the approach:
       LOUD   — walk up and take it: real-time GUNFIGHT (vgGunfight below:
                LEFT/RIGHT pick a target, E shoot, hold DOWN to duck behind
                the barrier; headshots take heads off with gHead)
       QUIET  — creep between the cars (vgSimon), hotwire the van, drive off
                with them shooting (drive('van') or vgRace)
       COOK   — secret: carry the Opps Super Soaker. Fill it at the pump,
                a lighter on the nozzle: flamethrower. Mash or death 'barbecue'
     1%: the boss takes off the pig mask and it's Coach.
   THE BOSS: Big Pig leans out of the van window at the exit barrier with a
     shotgun. Time the BARRIER button: the arm comes down on his neck.
     Miss = he fires, mash DIVE or death 'shootout'.
   Endings: rich (good), cooked (good), monopoly (messy: it's play money),
     kayden (bad: Kayden's shot, he dies in the bag of cash), coach (1%).
   ===================================================================== */
{
const roll=p=>Math.random()<p;
const alive=k=>K[k]&&!(D.dead||{})[k];
const day=()=>typeof cal==='function'?cal():1;
const BS=()=>{D.f.bs3=D.f.bs3||{s:0,f:{}};return D.f.bs3};
const ok=()=>D&&!D.weekend&&!D.done.bigscore&&alive('kayden');

/* out with the old Sparkle Hut */
if(typeof dropHooks==='function')dropHooks('bigscore');for(let i=SPOTS.length-1;i>=0;i--)if(SPOTS[i].mis==='bigscore')SPOTS.splice(i,1);
if(typeof JOBS!=='undefined')delete JOBS.bigscore;delete MIS.bigscore;
mission('bigscore',{name:'The Big Score',icon:'💎',who:['kayden','glen'],
 goal:'The Pigs count their cash in a black van on the mall roof every evening. Kayden wants to rob the robbers. With a real gun.',
 blurb:'Kayden has his uncle’s pistol, a whiteboard, and no fear. The Pigs have four guys, a van, and a shotgun.',
 parts:['The tip','The job','The getaway'],
 tips:['After school, Fair City Mall rooftop parking (from day 3). Kayden has a plan.','After school, rooftop parking: the black van.','Get out alive.'],
 variants:{rich:'Rich',cooked:'Cooked',monopoly:'Play money',kayden:'Kayden didn’t make it',coach:'Coach in a pig mask (1%)'}});
if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['bigscore:rich']='good';OUTCOME_FIX['bigscore:cooked']='good';OUTCOME_FIX['bigscore:monopoly']='messy';OUTCOME_FIX['bigscore:kayden']='bad';OUTCOME_FIX['bigscore:coach']='messy'}
try{if(typeof FEATURED!=='undefined')FEATURED.add('bigscore')}catch(e){}
DEATHS.shootout={name:'Caught a Stray',desc:'Four grown men with guns on a parking roof. You had a barrier the size of a lunch tray.',hint:'Hold DOWN to duck when they pop up. Shoot when they’re up.'};
DEATHS.barbecue={name:'Barbecue',desc:'A Super Soaker full of gasoline has one safety feature. It is you letting go.',hint:'Mash when the nozzle catches.'};

/* the Pigs */
const PIGK=(n,o)=>Object.assign({},K.robpig||{},{n,mask:'pig'},o||{});
K.pig1=PIGK('Pig',{top:'#2a2a30',seed:401});K.pig2=PIGK('Pig',{top:'#3a2a2a',seed:402,h:4});K.pig3=PIGK('Pig',{top:'#2a3a2a',seed:403,h:8});
K.pigboss=PIGK('Big Pig',{top:'#1a1a1e',h:12,wide:1,seed:404});

/* props */
{const _dp=drawProp;drawProp=function(p){
 if(p.t==='pigvan'){const x=Math.round(p.x),y=Math.round(p.y),b=p.burn?1:0,body=b?'#1a1410':'#16161a';
  R(x-38,y-36,76,30,body);R(x-38,y-36,76,2,b?'#2a1a10':'#3a3a44');R(x+18,y-32,16,12,b?'#0a0806':'#5a7a9a');R(x-34,y-32,22,10,b?'#0a0806':'#3a4a5a');
  if(!b){R(x-8,y-28,14,10,'#e8a0a8');R(x-6,y-24,3,3,'#d07888');R(x-2,y-24,3,3,'#d07888');R(x-6,y-30,2,2,'#e8a0a8');R(x+3,y-30,2,2,'#e8a0a8')}
  R(x-30,y-8,12,8,'#0a0a0a');R(x+16,y-8,12,8,'#0a0a0a');R(x-27,y-5,6,3,'#5a5a62');R(x+19,y-5,6,3,'#5a5a62');R(x+34,y-16,4,4,p.lights?'#ffe080':'#5a4a2a');
  if(p.door){R(x-14,y-34,20,26,'#0a0a0e')}return}
 if(p.t==='barrier2'){const x=Math.round(p.x),y=Math.round(p.y);R(x-14,y-22,28,22,'#a8a8a0');R(x-12,y-24,24,3,'#b8b8b0');R(x-14,y-22,28,2,'#c8c8c0');R(x-14,y-12,28,2,'#d8c040');R(x-14,y-8,28,2,'#1a1a1a');R(x-14,y-1,28,1,'rgba(0,0,0,.35)');for(const h of p.holes||[])R(x+h[0],y+h[1],2,2,'#5a5a58');return}
 if(p.t==='cashbag'){const x=Math.round(p.x),y=Math.round(p.y);R(x-8,y-7,16,8,p.fake?'#c84040':'#2a5a2a');R(x-6,y-9,12,2,'#1a1a1a');px('$',x-2,y-6,'#f0e070');return}
 if(p.t==='gateboom'){const x=Math.round(p.x),y=Math.round(p.y),a=(p.a==null?1:p.a)*1.45;R(x-3,y-26,7,26,'#d8c040');R(x-3,y-26,7,2,'#f0e070');
  for(let i=0;i<70;i+=2){R(Math.round(x+Math.cos(a)*i),Math.round(y-24-Math.sin(a)*i),3,3,(i/6|0)%2?'#e8e8e8':'#d02020')}return}
 if(p.t==='muzzle'){if(T-p.t0>.08){p.hide=1;return}R(Math.round(p.x)-2,Math.round(p.y)-2,5,5,'#fff8a0');R(Math.round(p.x)-1,Math.round(p.y)-1,3,3,'#ffffff');return}
 if(p.t==='flamejet'){if(!p.on)return;const x=Math.round(p.x),y=Math.round(p.y);for(let i=0;i<22;i++){const d=i*4+Math.random()*4,s=2+i/5|0;R(x+p.d*d,y-2+Math.random()*6-i/4|0,s,s,['#fff8a0','#ffc040','#ff7020','#c02010'][Math.min(3,i/6|0)])}return}
 return _dp(p)}}
function muzzle(id){const a=A[id];if(!a)return;prop({t:'muzzle',x:a.x+a.dir*9,y:a.y-19,t0:T,layer:40});SFX.gun?SFX.gun():SFX.smack&&SFX.smack()}

/* ---------- THE GUNFIGHT: a real-time cover shooter ---------- */
window.vgGunfight=function(ids,o){o=o||{};let hp=o.hp||3,tgt=0,shots=0;const E=ids.filter(id=>A[id]).map(id=>({id,up:0,next:T+.6+Math.random()*1.4,fire:0,dead:0}));
 const alive_=()=>E.filter(e=>!e.dead);const cur=()=>{const L=alive_();if(!L.length)return null;tgt=((tgt%L.length)+L.length)%L.length;return L[tgt]};
 for(const e of E){pose(e.id,'crouch');A[e.id].hold='pistol'}hold('you','pistol');
 const hit=e=>{e.dead=1;e.up=0;const a=A[e.id];if(!a)return;pose(e.id,null);
  if(roll(o.head||.35)&&typeof gHead==='function'){gHead(e.id,a.dir>0?-1:1)}else{kill(e.id,'lie',{spray:30,pool:30,bleed:4});for(let i=0;i<2;i++)blood(a.x,a.y-16,18,null,90,a.y+2)}
  shake(.5)};
 if(TEST)return vgRun({}).then(w=>{if(w)for(const e of E)if(A[e.id])kill(e.id,'lie',{});return w});
 return vgRun({tick(rdt){const t=T-this.t0,you=A.you;const duck=!!VK.d;pose('you',duck?'crouch':'point');
   for(const e of alive_()){const a=A[e.id];if(!a){e.dead=1;continue}
    if(!e.up&&T>e.next){e.up=1;pose(e.id,'point');e.fire=T+Math.max(.55,(o.react||1.05)-t*.012)}
    else if(e.up&&T>e.fire){muzzle(e.id);if(!duck){hp--;you.hurt=Math.min(3,(you.hurt||0)+1);blood(you.x,you.y-18,14,null,80,you.y+2);shake(.9);flash('#a00010',.25);if(o.onHit)o.onHit(hp)}else{SFX.click&&SFX.click()}
     e.up=0;pose(e.id,'crouch');e.next=T+.8+Math.random()*1.6;if(hp<=0)return vgEnd(false)}}
   if(!alive_().length){pose('you',null);return vgEnd(true)}if(t>(o.time||30)){pose('you',null);return vgEnd(false)}},
  key(k){if(k==='L')tgt--;else if(k==='R')tgt++;else if(k==='E'&&!VK.d){const e=cur();shots++;muzzle('you');if(e&&e.up)hit(e);else if(e){const a=A[e.id];if(a)prop({t:'muzzle',x:a.x-a.dir*6,y:a.y-8,t0:T,layer:41})}}},
  draw(){const e=cur();vgPanel(o.title||'GUNFIGHT','LEFT/RIGHT AIM · E SHOOT · HOLD DOWN TO DUCK · HP '+hp,1-(T-this.t0)/(o.time||30));
   if(e&&A[e.id]){const a=A[e.id],hx=Math.round(a.x),hy=Math.round(a.y)-(e.up?28:18);const c=e.up?'#ff4040':'#ffd27a';R(hx-6,hy-6,4,1,c);R(hx+3,hy-6,4,1,c);R(hx-6,hy+6,4,1,c);R(hx+3,hy+6,4,1,c);R(hx-6,hy-6,1,4,c);R(hx+6,hy-6,1,4,c);R(hx-6,hy+3,1,4,c);R(hx+6,hy+3,1,4,c)}
   for(const q of alive_())if(q.up&&A[q.id]){const a=A[q.id];if(T>q.fire-.35&&Math.floor(T*12)%2)pxc('!',a.x,a.y-44,'#ff4040')}
   if(VK.d)pxc('DUCKING',W/2,48,'#9ad09a')}})};

/* ---------- S0: THE TIP ---------- */
hook({mis:'bigscore',period:8,room:'carpark',who:'auto',cond:()=>ok()&&BS().s===0&&day()>=3&&!(D.f.kim3&&!D.f.kim4),run:async()=>{
 const c=BS();scene('carpark',{you:[60,1,{y:156}],kayden:[110,-1,{y:150}],kid4:[136,-1,{y:148}]},true);
 const van=prop({t:'pigvan',x:262,y:150});cue('tension',true);
 await say('kayden','(crouched behind a Honda) See that van? The Pigs. The masks from the mall robberies. Every night at six they count it right there.','smirk');
 await say('kayden','The Hittaz are robbing the robbers. And this time it’s not a water gun.','happy');
 hold('kayden','pistol');await say('kayden','My uncle’s. It’s real. He’s in jail, he won’t miss it.','smirk');
 await say('kid4','(very quietly) He’s been practicing on cans for two years. He hit one.','scared');
 const CR=[['Jacob. He doesn’t miss with his hands.','jacob',alive('jacob')],['Nivaan’s drone. Eyes in the sky.','nivaan',alive('nivaan')],['Big Glen. He joined the Hittaz.','glen',D.done.opps==='glen'&&alive('glen')],['Cheeks & Cheek-Clapper. They have a van.','cheeks',typeof crew==='function'&&(()=>{try{return crew().cheeksIn}catch(e){return false}})()]];
 const cl=CR.filter(x=>x[2]);
 if(cl.length){c.crew=cl[await choose(cl.map(x=>x[0]),'WHO’S THE THIRD HITTAZ')][1]}
 const ap=[['LOUD. Walk up and take it.','loud'],['QUIET. Steal the whole van with the money in it.','quiet']];
 if(has('soaker'))ap.push(['(The Super Soaker) Fill it with gas. Cook them.','cook']);
 c.path=ap[await choose(ap.map(x=>x[0]),'HOW DO THE HITTAZ DO IT')][1];
 hold('kayden',null);c.s=1;part('bigscore',1);toast('The job: the black van, right here. Go when you’re ready.');return 'stay'}});

/* ---------- S1: THE JOB ---------- */
spot({mis:'bigscore',room:'carpark',period:[8],x:220,y:150,label:'Rob the Pigs’ van',short:'JOB',cond:()=>ok()&&BS().s===1,run:async()=>{window.NOEXTRAS=1;for(const k of Object.keys(A))if(A[k]&&A[k].extra)delete A[k];try{await bsJob()}finally{window.NOEXTRAS=0}}});
async function bsJob(){
 const c=BS(),boss=roll(.01)?'coach':'pigboss';c.f.boss=boss;
 const cast={you:[66,1,{y:156}],kayden:[40,1,{y:152}],pig1:[200,-1,{y:150}],pig2:[226,-1,{y:154}],pig3:[296,-1,{y:152}]};
 if(c.crew==='jacob'||c.crew==='glen')cast[c.crew]=[16,1,{y:148}];if(c.crew==='nivaan')cast.nivaan=[14,1,{y:150,pose:'phone'}];
 scene('carpark',cast,true);cue('tension',true);
 const van=prop({t:'pigvan',x:262,y:150,lights:1});prop({t:'barrier2',x:76,y:158});for(const [x,y] of[[196,152],[222,156],[292,154]])prop({t:'barrier2',x,y});
 const bag=prop({t:'cashbag',x:262,y:150,fake:0});const boom=prop({t:'gateboom',x:172,y:164,a:1,layer:20});
 await N('Six o’clock. Three pigs. A bag of money on the van floor. Big Pig is in the driver’s seat.');
 if(c.crew==='nivaan'){await say('nivaan','(drone up) Three outside, one in the van. The one on the right has a toothpick. That’s a nervous guy.','smirk')}
 let won=true,kHit=false;
 if(c.path==='cook'){
  hold('you','soaker');await say('kayden','(holding the lighter to the nozzle) Hittaz till I die. Hopefully not tonight.','scared');
  await walk('you',150,70);face('you',1);pose('you','hold');const jet=prop({t:'flamejet',x:A.you.x+10,y:A.you.y-16,d:1,on:1,layer:30});SFX.fire&&SFX.fire();shake(.8);
  for(const id of['pig1','pig2','pig3']){const a=A[id];if(!a)continue;prop({t:'fire',x:a.x,y:a.y-4,n:8,layer:12,follow:id});a.k=Object.assign({},a.k,{top:'#1a1410',pants:'#1a1410'});a.ex='scream'}
  await say('pig1','(on fire) MY MASK IS MELTING INTO MY FACE—','scream');
  for(const id of['pig1','pig2','pig3'])if(A[id])walk(id,A[id].x+(Math.random()*60-10),160);
  const held=await mash('HOLD THE TRIGGER, DON’T LET IT CATCH YOU',{need:18,time:3,info:'MASH!'});jet.on=0;pose('you',null);
  if(!held){prop({t:'fire',x:A.you.x,y:A.you.y-4,n:10,follow:'you',layer:12});await die('barbecue')}
  for(const id of['pig1','pig2','pig3'])if(A[id])kill(id,'lie',{pool:6,bleed:0,spray:0});van.burn=1;prop({t:'fire',x:262,y:120,n:14,big:1,layer:20});
  await N('The van goes up. The money goes up with it. It smells like burnt pennies and pork.');
  await say('kayden','(staring) …We cooked the money too.','shock');await say('kayden','Worth it. Respectfully. Worth it.','happy');
  c.s=2;part('bigscore',2);await complete('bigscore','cooked');return}
 if(c.path==='quiet'){
  await say('kayden','(whispering) Car to car. Don’t breathe.','scared');pose('you','crouch');
  const sneak=await vgSimon(5,'CREEP CAR TO CAR');pose('you',null);
  if(sneak){await walk('you',248,70);van.door=1;await N('You’re in the van. Big Pig is asleep on the wheel, snoring into the mask. The keys are in.')}
  else{await say('pig2','(spinning round) KIDS.','yell');won=await vgGunfight(['pig1','pig2','pig3'],{title:'THEY SAW YOU',onHit:h=>{if(h<=1)kHit=true}});if(!won)await die('shootout')}}
 else{
  face('you',1);await say('kayden','(standing up, pistol sideways) HITTAZ. Put the money on the floor.','yell');
  await say('pig1','(laughing) It’s a CHILD.','laugh');
  won=await vgGunfight(['pig1','pig2','pig3'],{title:'GUNFIGHT · ROOFTOP PARKING',onHit:h=>{if(h<=1)kHit=true}});
  if(!won)await die('shootout')}
 if(c.crew==='jacob'&&A.jacob){await walk('jacob',180,110);face('jacob',1);await say('jacob','(standing over a pig on the ground) Stay down.','cold');walk('jacob',30,110)}
 if(c.crew==='glen'&&A.glen){await walk('glen',180,90);face('glen',1);await say('glen','(tasing a pig that’s still twitching) Barred. From the mall. And from living.','evil')}
 if(kHit&&A.kayden){kill('kayden','lie',{pool:30,bleed:4,spray:20});blood(A.kayden.x,A.kayden.y-14,20,null,80,A.kayden.y+2);await N('Somebody fired one last shot. It found Kayden.')}
 c.s=2;part('bigscore',2);
 /* ---------- THE GETAWAY: Big Pig, the barrier ---------- */
 if(boss==='coach'){put('coach',300,-1,{y:150});A.coach.k=Object.assign({},K.coach,{mask:'pig'});await walk('coach',240,60);await N('Big Pig climbs out of the van and takes the mask off.');A.coach.k=K.coach;
  await say('coach','(breathing hard) Laps. Forty of them. Then we’ll talk about my money.','angry');
  const dr=await meter('QUICK DRAW',{speed:1.6,zone:.22,info:'Before he does.'});muzzle('you');
  if(dr){blood(A.coach.x,A.coach.y-20,30,null,90,A.coach.y+2);pose('coach','hurt');await say('coach','(holding his ear, what’s left of it) YOU SHOT MY EAR. THAT’S DETENTION.','scream');await walk('coach',340,120)}
  else{muzzle('coach');A.you.hurt=3;await N('He fires first. He misses. He has never once hit anything he aimed at, including in the 1987 state final.')}
  await complete('bigscore','coach');return}
 hold('you',null);if(A.kayden&&!A.kayden.dead){walk('kayden',120,90)}
 put('pigboss',300,-1,{y:162});A.pigboss.hold='pistol';await walk('pigboss',286,40);pose('pigboss','point');
 await say('pigboss','(climbing out of the driver’s side) That’s MY money, you little shits.','angry');
 await walk('you',96,90);face('you',1);await N('He comes at you with the gun out, straight under the exit barrier. The barrier button is right by your hand.');
 pose('pigboss',null);await walk('pigboss',200,70);pose('pigboss','point');
 const timed=await meter('HIT THE BARRIER BUTTON',{speed:1.8,zone:.2,info:'When his head is under the arm.'});
 if(timed){await tw(boom,{a:0},TEST?1:120);SFX.crunch&&SFX.crunch();shake(1.6);
  if(typeof gHead==='function')await gHead('pigboss',-1);else kill('pigboss','lie',{pool:40,bleed:6,spray:40});
  await N('The barrier arm comes down at exactly neck height. His body takes one more step, then folds.')}
 else{muzzle('pigboss');shake(1);const dove=await mash('DIVE',{need:14,time:2,info:'MASH!'});if(!dove)await die('shootout');
  const kk=A.kayden&&!A.kayden.dead;await N(kk?'Kayden fires six times from behind the Honda and hits once. Once is enough.':'You fire from the ground. Once is enough.');muzzle(kk?'kayden':'you');kill('pigboss','lie',{pool:30,bleed:4,spray:30})}
 await walk('you',244,90);pose('you','grab');bag.hide=1;hold('you','bag');pose('you',null);
 const fake=roll(.25);
 if(A.kayden&&A.kayden.dead){await say('you','Kayden. Kayden. We got it.');await N('Kayden is lying on forty thousand dollars. He doesn’t get up.');hold('you',null);await complete('bigscore','kayden');return}
 if(fake){await N('You unzip it. Monopoly money. Forty thousand dollars of it. The Pigs were broke too.');await say('kayden','(holding up a pink five hundred) …We still won.','happy');hold('you',null);await complete('bigscore','monopoly');return}
 D.money=(D.money||0)+20;await N('Forty thousand dollars in a gym bag that smells like pork. Kayden counts it twice and gets two different numbers.');
 await say('kayden','The Hittaz have a clubhouse now. With a fridge. Here, twenty bucks. Don’t tell anyone.','happy');
 hold('you',null);await complete('bigscore','rich')}

if(typeof tipsFrom==='function')tipsFrom('bigscore',()=>{const c=BS();if(c.s===0)return'After school, Fair City Mall rooftop parking (from day 3): Kayden has a plan.';if(c.s===1)return'After school, rooftop parking: the Pigs’ black van. Do the job.';return null});
}
