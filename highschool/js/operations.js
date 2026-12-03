'use strict';
/* =====================================================================
   HIGHSCHOOL — OPERATIONS (both versions)
   1. QUEST ENDINGS LAND. Finishing a quest with 3+ steps (or any main-arc
      chapter) plays a beat before the card: slow motion, camera push,
      kids run in from both edges filming and screaming, a flash.
   2. OPERATION BIN BAG (main, day 3+): the crew's first real job, played
      like a heist, not a conversation.
        THE PLAN     break, library: David's map, Nivaan's drone, roles.
        THE FLOOD    lunch, boys' bathroom: jam every sink, twist every
                     tap (mash), the hall floods, Coach gets dragged off.
        THE SHED     straight after, the field: pick the padlock on
                     Coach's shed; inside, forty years of bin bags and
                     a 1987 lunchbox. Then the shed catches fire.
        THE GETAWAY  Coach on his golf cart. Race him to the crowd.
   ===================================================================== */
{
const day=()=>typeof cal==='function'?cal():1;
const alive=k=>K[k]&&!(D.dead||{})[k];

/* ---------- 1. endings that land ---------- */
const BIG=()=>{try{const s=new Set();for(const g of ARCS)for(const a of g[2])for(const m of a[3])s.add(m);return s}catch(e){return new Set()}};
let BIGS=null;
{const _c=complete;complete=async function(mis,variant,big){
 try{BIGS=BIGS||BIG();
  const M=MIS[mis];const worth=M&&(BIGS.has(mis)||(M.parts||[]).length>=3||big);
  if(worth&&!TEST&&A.you&&D&&!D.weekend&&!(typeof FIN!=='undefined'&&FIN.on)&&!(typeof atHome==='function'&&atHome())&&!(typeof SNK!=='undefined'&&SNK.on))await landIt(mis);
 }catch(e){if(e===DEATH)throw e}
 return _c.apply(this,arguments)}}
async function landIt(mis){
 const you=A.you,room=D.room;const f=floorOf?floorOf(room):[140,168];
 slowmo(.45,1100);SFX.sting&&SFX.sting();flash('#fff',.35);
 const pool=['nivaan','kayden','hasan','arjun','dheva','marcus','omer','kenneth','alex','priya'].filter(k=>alive(k)&&!A[k]).slice(0,4);
 const cheer=['YOOOOOO','NO WAY','I GOT IT ON VIDEO','BRO WHAT','LEGEND','SOMEBODY CALL MY MOM'];
 pool.forEach((k,i)=>{const fromL=i%2===0;put(k,fromL?-14-i*10:334+i*10,fromL?1:-1,{y:clamp(you.y+(i%2?6:-4),f[0],f[1])});
  walk(k,clamp(you.x+(fromL?-28-i*8:28+i*8),10,310),130).then(()=>{if(A[k]){face(k,'you');pose(k,i%2?'film':'cheer');A[k].ex='laugh'}});
  setTimeout(()=>{if(A[k]&&typeof bubbles!=='undefined')bubbles.push({id:k,txt:cheer[(i+day())%cheer.length],t:1.8})},500+i*200)});
 await camZoom(you.x,you.y-30,1.35,500);
 pose('you','cheer');you.ex='happy';if(typeof squash==='function')squash('you','jump');
 await wait(1100);pose('you',null);
 await camZoom();
 setTimeout(()=>{for(const k of pool)if(A[k]&&!busy){pose(k,null);walk(k,A[k].x<160?-30:350,110).then(()=>{if(A[k]&&!busy)remove(k)})}},2600);
}

/* ---------- the shed ---------- */
{const _dp=drawProp;drawProp=function(p){
 if(p.t==='flood'){const f=Math.min(1,(T-p.t0)/1.5);g.globalAlpha=.35*f;R(0,140,W,40,'#4a7ab8');g.globalAlpha=.5*f;for(let i=0;i<14;i++){const x=(hsh(i)*W+T*12*(i%2?1:-1))%W;R(Math.round(x),146+(i*7)%30,10,1,'#c8e4ff')}g.globalAlpha=1;return}
 if(p.t==='shed'){const x=Math.round(p.x),y=Math.round(p.y),burn=p.burn||0;
  const wall=burn>.6?'#2a1a14':burn>.3?'#5a3a26':'#7a5a3a';
  R(x-34,y-52,68,52,wall);for(let i=0;i<68;i+=6)R(x-34+i,y-52,1,52,'rgba(0,0,0,.18)');
  R(x-38,y-60,76,9,burn>.5?'#1a1410':'#4a3a30');R(x-36,y-61,72,2,'#6a5a4a');
  R(x-10,y-38,20,38,p.open?'#140c08':'#5a4030');
  if(!p.open){R(x+5,y-22,5,6,'#c8a030');R(x+6,y-25,3,3,'#8a7a50')}
  R(x-28,y-44,12,9,'#a8c0c8');R(x-28,y-44,12,1,'#fff');
  px('COACH',x+12,y-46,'#e8e0c8');px('KEEP OUT',x-30,y-8,'#e8e0c8');
  if(p.open&&!burn){for(let i=0;i<4;i++)R(x-8+i*4,y-10,4,8,'#1a1a1a');R(x-4,y-16,7,5,'#e04040');R(x-3,y-15,5,1,'#fff')}
  return}
 return _dp(p)}}

mission('opbinbag',{name:'Operation Bin Bag',icon:'🔥',who:['david','nivaan','kayden'],
 goal:'Get into Coach’s shed and find out what’s in the bin bags. Then get out alive.',
 blurb:'Every day at 3:20 Coach carries black bin bags to the shed on the field. Cheeks got it on camera. David has a plan. Coach has hedge shears.',
 parts:['The plan','The distraction','The shed','Coach'],
 tips:['Break, the Library. David has a map.','Lunch. Wherever the plan sends you (check the tracker).','The Playing Field, straight after: the shed.','He knows you’re in there.'],
 variants:{clean:'Out clean',burned:'Burned it down',caught:'Caught on the field',torched:'Coach on fire',shears:'The shears',ollie:'Ollie (1%)'}});
if(typeof FEATURED!=='undefined'&&FEATURED.add)FEATURED.add('opbinbag');
try{if(typeof ARCS!=='undefined'&&ARCS[0]&&ARCS[0][2])ARCS[0][2].push(['opbin','Operation Bin Bag','🔥',['opbinbag']])}catch(e){}
DEATHS.bagged={name:'Bagged',desc:'Coach doesn’t look in the bags. He just adds one. You were in it.',hint:'Hold your breath in the pile, or don’t hide in it.'};
DEATHS.sheared={name:'Hedge Trimming',desc:'Coach has been doing the hedges at Highgate since 1981. He’s good at it.',hint:'Grab the shears on the beat, or use the gas can.'};

const crewOK=()=>alive('david')||alive('nivaan');
const OP=()=>D.f.opPath||'flood';
/* THE PLAN */
spot({mis:'opbinbag',room:'library',period:[2],x:160,y:150,label:'David has a map spread over three tables',short:'PLAN',
 cond:()=>D&&!D.weekend&&day()>=3&&!D.mp.opbinbag&&!D.done.opbinbag&&crewOK(),run:async()=>{
 const cast={you:[120,1,{y:154}]};if(alive('david'))cast.david=[160,-1,{y:150,hold:'clipboard',pose:'point'}];if(alive('nivaan'))cast.nivaan=[200,-1,{y:150,pose:'phone'}];if(alive('kayden'))cast.kayden=[240,-1,{y:150}];
 scene('library',cast,true);cue('fight');
 const d=alive('david')?'david':'nivaan';
 await say(d,'Three-twenty. Every day. Black bin bags. Coach’s shed. Nobody has ever been inside it.','cold');
 await say(d,'Today we go inside it. Step one: get Coach off the field at lunch. Step two: the shed. Step three: we don’t get caught.','cold');
 const opts=[['“Flood the boys’ bathroom. He’s on hall duty.”','flood']];
 if(alive('kayden'))opts.push(['“Kayden starts a fight in the cafeteria. A real one.”','fight']);
 if(alive('nivaan'))opts.push(['“Nivaan flies the drone into his face.”','drone']);
 const c=await choose(opts.map(o=>o[0]),'HOW DO WE GET COACH OFF THE FIELD');D.f.opPath=opts[c][1];
 if(OP()==='fight')await say('kayden','(cracking his knuckles, delighted) I’ve been waiting for somebody to ASK.','happy');
 if(OP()==='drone')await say('nivaan','It’s got one propeller left. The propeller is VERY sharp. I sharpened it.','smirk');
 part('opbinbag',1);toast('LUNCH: '+({flood:'the Boys’ Bathroom. Flood it.',fight:'the Cafeteria. Kayden starts it.',drone:'the Main Corridor. Nivaan flies.'}[OP()]));return 'stay'}});

/* DISTRACTION: FLOOD */
spot({mis:'opbinbag',room:'toilets',period:[4],x:150,y:150,label:'Jam the sinks (Operation Bin Bag)',short:'FLOOD',
 cond:()=>D&&!D.weekend&&D.mp.opbinbag===1&&!D.done.opbinbag&&OP()==='flood',run:async()=>{
 const cast={you:[120,1,{y:154}]};if(alive('kayden'))cast.kayden=[180,-1,{y:150}];
 scene('toilets',cast,true);cue('fight');
 await N('Six sinks. Two rolls of paper towels. One plan.');
 pose('you','reach');if(A.kayden)pose('kayden','reach');
 const ok=await mash('TWIST EVERY TAP',{need:20,time:5,info:'Mash! Every tap, all the way.'});
 pose('you',null);if(A.kayden)pose('kayden',null);
 SFX.splash?SFX.splash():SFX.whoosh&&SFX.whoosh();prop({t:'water',x:0,y:0,layer:-5});prop({t:'flood',x:0,y:0,layer:-6});shake(.6);
 await N(ok?'Water comes over the edge of every sink at once. It hits the floor, the hall, and a sixth grader’s shoes in that order.':'Four sinks. Close enough.');
 part('opbinbag',2);
 scene('corridor',{you:[60,1,{y:156}],coach:[300,-1,{y:146,ex:'angry'}]},true);prop({t:'flood',x:0,y:0,layer:-6,t0:T-2});
 await say('coach','(running) WHO FLOODED MY HALLWAY. WHO. FLOODED. MY. HALLWAY.','yell');
 await walk('coach',190,140);A.coach.pose='lie';SFX.thud&&SFX.thud();shake(1.2);blood(190,140,16,null,60,146);
 await N('He slips. Two hundred and forty pounds, flat on his back. The back of his head finds the radiator on the way down. He gets up anyway. He’s bleeding into the water and he gets up anyway.');
 return theShed()}});

/* DISTRACTION: FIGHT */
spot({mis:'opbinbag',room:'canteen',period:[4],x:150,y:150,label:'Kayden is about to start something',short:'FIGHT',
 cond:()=>D&&!D.weekend&&D.mp.opbinbag===1&&!D.done.opbinbag&&OP()==='fight'&&alive('kayden'),run:async()=>{
 window.NOEXTRAS=1;for(const k of Object.keys(A))if(A[k]&&A[k].extra)delete A[k];
 try{
 scene('canteen',{you:[70,1,{y:156}],kayden:[150,1,{y:150}],kid5:[200,-1,{y:150,hold:'tray'}],kid1:[250,-1,{y:150}],kid2:[290,-1,{y:150}]},true);cue('fight',true);
 await say('kayden','(to the biggest ninth grader in the room) You. You look like you’ve never been hit with a chair.','smirk');
 await say('kid5','…What?','shock');
 pose('kayden','overhead');await wait(TEST?0:300);SFX.crunch&&SFX.crunch();shake(1.6);flash('#a00010',.3);
 blood(A.kid5.x,A.kid5.y-24,30,1,100,A.kid5.y+2);pose('kayden',null);A.kid5.pose='lie';
 for(let i=0;i<3;i++){const t_=prop({t:'tooth',x:A.kid5.x,y:A.kid5.y-20});tw(t_,{x:A.kid5.x+12+i*7,y:A.kid5.y+1},380)}
 await N('He has. Now. The chair is one of the metal ones. The ninth grader goes down and the whole cafeteria stands up.');
 await N('It spreads table to table in about four seconds. Trays. Chairs. Somebody’s glasses go across the room with the face still in them, almost.');
 const h=await choose(['Get in it.','Get out. The shed.'],'IT’S A RIOT');
 if(h===0){await walk('you',A.kid1.x-12,140);face('you',1);pose('you','punch');SFX.punch&&SFX.punch();shake(1);blood(A.kid1.x,A.kid1.y-22,16,1,80,A.kid1.y+2);A.kid1.pose='lie';pose('you',null);
  await N('You put the first kid you see on the floor and he stays there. It feels incredible for about one second. Then it feels like your hand is broken.');A.you.hurt=Math.min(3,(A.you.hurt||0)+1)}
 put('coach',334,-1,{y:146,ex:'angry'});await walk('coach',240,160);await say('coach','(wading in) BREAK IT UP. BREAK IT UP OR I BREAK IT UP.','yell');
 pose('kayden','overhead');await walk('coach',A.kayden.x+10,160);pose('coach','grab');pose('kayden',null);
 await N('Kayden is still swinging the chair when Coach gets him by the neck. Out the side door. Coach is off the field for at least twenty minutes.');
 walk('kayden',-30,150);await walk('coach',-20,150);
 part('opbinbag',2);
 }finally{window.NOEXTRAS=0}
 return theShed()}});

/* DISTRACTION: DRONE */
spot({mis:'opbinbag',room:'corridor',period:[4],x:150,y:150,label:'Nivaan’s drone is ready',short:'DRONE',
 cond:()=>D&&!D.weekend&&D.mp.opbinbag===1&&!D.done.opbinbag&&OP()==='drone'&&alive('nivaan'),run:async()=>{
 scene('corridor',{you:[60,1,{y:156}],nivaan:[90,1,{y:150,pose:'phone'}],coach:[270,-1,{y:146,hold:'whistle'}],kid3:[200,-1,{y:150}]},true);cue('fight',true);
 const dr=prop({t:'drone',x:100,y:110,layer:40});
 await say('nivaan','(thumbs on the controller) One propeller. Sharpened. For the culture.','smirk');
 await tw(dr,{x:180,y:116},500);
 const ok=await meter('STEER IT INTO HIS FACE',{speed:1.5,zone:.22,info:'Stop it on Coach. Not the kid.'});
 if(ok){await tw(dr,{x:A.coach.x,y:A.coach.y-26},300);SFX.crunch&&SFX.crunch();shake(1.6);flash('#a00010',.4);blood(A.coach.x,A.coach.y-26,34,-1,110,A.coach.y+2);dr.hide=1;
  await N('The drone hits Coach in the side of the head and the propeller keeps going. When it stops, so has most of his ear.');
  await say('coach','(holding the side of his head, blood through his fingers) MY. EAR.','yell');}
 else{await tw(dr,{x:A.kid3.x,y:A.kid3.y-26},300);SFX.crunch&&SFX.crunch();shake(1.4);flash('#a00010',.4);blood(A.kid3.x,A.kid3.y-26,34,1,110,A.kid3.y+2);A.kid3.pose='lie';dr.hide=1;
  await N('The drone goes into a sixth grader instead. Scalp first. The propeller keeps going. The sixth grader stops screaming before the propeller does.');
  await say('nivaan','(very pale) …that was a different face.','scared');}
 await say('coach','NIVAAN. SAMI. I SEE YOU.','yell');await walk('nivaan',-30,150);walk('coach',-30,140);
 await N('Nivaan runs. Coach runs after him, the wrong way, away from the field. Twenty minutes, minimum.');
 part('opbinbag',2);return theShed()}});

/* THE SHED */
async function theShed(){
 scene('field',{you:[60,1,{y:156}]},true);cue('fight');
 const shed=prop({t:'shed',x:210,y:146,layer:-20});
 await walk('you',196,80);face('you',1);
 await N('A padlock the size of your fist. Fresh scratches around the keyhole. Somebody tried before you.');
 const lock=await vgLock();
 if(!lock){SFX.bad&&SFX.bad();await N('The pick snaps. You kick the door instead. It works. Everything that works today is loud.');shake(1)}
 shed.open=1;SFX.door&&SFX.door();part('opbinbag',3);
 await camZoom(205,118,1.6,500);
 await N('Bin bags. Floor to ceiling. Forty years of them. On top of the pile: a red 1987 lunchbox with a name scratched into the lid. O. FINCH.');
 await camZoom();
 const ollie=!TEST&&Math.random()<.01;
 if(await choose(['Open one of the bags.','Don’t. Take the lunchbox, take photos.'])===0){pose('you','reach');await wait(TEST?0:300);pose('you',null);
  if(ollie){await N('You open the one at the very bottom. A Highgate blazer, 1987 cut. Inside the blazer, all of a boy, very small and very dry. His name is sewn into the collar. O. FINCH.');
   await N('Behind you, very quietly, the shed door closes. Nobody is there. The padlock clicks shut from the outside. Somewhere on the field, a boy’s voice says: “Thanks for finding me.”');
   await N('The door opens again at 3:15 exactly. Nobody ever finds out how you got out. You never tell anyone about the blazer.');
   (typeof crew==='function'?crew():{}).ev=Object.assign((crew().ev||{}),{lunchbox:1});return await complete('opbinbag','ollie')}
  await N('Sneakers. Dozens of pairs. Kids’ sizes. One still has a foot in it. The newest pair has a Highgate lanyard tied to the laces. You close the bag.')}
 /* COACH */
 SFX.door&&SFX.door();put('coach',334,-1,{y:150,ex:'angry',hold:'cutters'});
 if(OP()==='drone')A.coach.k=Object.assign({},A.coach.k||K.coach,{ear:1});
 await walk('coach',250,90);
 await say('coach','(hedge shears in one hand, very calm) Forty years. Forty years and nobody has ever opened my shed.','cold');
 part('opbinbag',4);
 const opts=['Dive into the bags. Don’t breathe.','Go for the shears.'];const gas=true;opts.splice(1,0,'The gas can by the mower. The lighter in your pocket.');
 const c=await choose(opts,'HE’S IN THE DOORWAY');
 if(c===0){pose('you','crouch');A.you.vis=false;
  await N('You go into the pile. Bags on top of you. Something inside one of them is soft. Coach comes in. He stands right next to you.');
  const held=await vgSimon(5,'HOLD YOUR BREATH');
  if(!held){A.you.vis=true;await N('You breathe. A bag rustles. Coach doesn’t even look. He takes a fresh bin bag off the roll and shakes it open.');await die('bagged')}
  await N('He puts a new bag on the pile. On you. Then he leaves, and locks the door, and you wait in the dark until 3:15 for Nivaan to cut the lock.');
  A.you.vis=true;pose('you',null);
  const b=await choose(['Burn it on your way out.','Photos. Lunchbox. Go.']);return getaway(shed,b===0,true)}
 if(c===1){await walk('you',150,120);pose('you','hold');A.you.hold='can';
  await N('You get the cap off with your teeth. Coach comes at you with the shears open.');
  const ok=await mash('THROW IT',{need:14,time:2,info:'Before he closes the distance. MASH!'});
  if(!ok){await walk('coach',A.you.x+10,150);SFX.squelch&&SFX.squelch();blood(A.you.x,A.you.y-22,40,-1,120,A.you.y+2);await die('sheared')}
  pose('you','throw');A.you.hold=null;SFX.splash&&SFX.splash();await wait(TEST?0:200);
  await N('Most of it goes on him. Then the lighter. Then it’s all him.');
  SFX.fire&&SFX.fire();flash('#ffb050',.8);shake(1.8);pose('you',null);
  const fl=prop({t:'fire',x:A.coach.x,y:A.coach.y-6,w:12,n:14,big:1,layer:40});
  for(let i=0;i<5;i++){const nx=A.coach.x-30+((i*53)%60);await walk('coach',nx,180);fl.x=A.coach.x;flash('#ff8030',.2)}
  await say('coach','(on fire, running in circles, screaming at the grass) MY FIELD. MY FIELD.','scream');
  kill('coach','lie',{pool:10,bleed:0,spray:10});fl.x=A.coach.x;
  await N('He makes it to the halfway line. He drops on the center spot. Behind him the shed catches from the trail he left, and forty years of bin bags go up black, then green.');
  shed.burn=1;prop({t:'smoke',x:210,y:96});
  if(alive('nivaan')){put('nivaan',-14,1,{y:152,pose:'film'});await walk('nivaan',40,120);await say('nivaan','(filming, very quietly) …I’m not posting this one.','scared')}
  (typeof crew==='function'?crew():{}).ev=Object.assign((crew().ev||{}),{shedfire:1});
  fl.hide=1;return await complete('opbinbag','torched')}
 /* the shears */
 await walk('you',A.coach.x-14,130);pose('you','grab');pose('coach','overhead');
 const g1=await meter('GRAB THE SHEARS',{speed:1.7,zone:.2,info:'When they open.'});
 if(!g1){SFX.squelch&&SFX.squelch();shake(2);blood(A.you.x,A.you.y-22,50,-1,130,A.you.y+2);await die('sheared')}
 pose('coach',null);A.coach.hold=null;A.you.hold='cutters';pose('you','hold');
 await N('You get them by the handles. He lets go to grab you by the throat instead. That’s his mistake. The blades are already open, and his neck is right there.');
 pose('you','slam');SFX.crunch&&SFX.crunch();
 const hd=await gHead('coach',1);pose('you',null);
 await N('It takes two goes. Forty years of hedges, and the shears are still sharp.');
 if(hd)await liftHead('you',hd,'You pick it up by the cap. The whistle is still in his mouth. Forty years of three-twenty, and it ends at twelve-forty.');
 if(alive('nivaan')){put('nivaan',-14,1,{y:152,pose:'film'});await walk('nivaan',40,120);await say('nivaan','(filming, then lowering the phone) …Bro.','shock')}
 (typeof crew==='function'?crew():{}).ev=Object.assign((crew().ev||{}),{lunchbox:1});
 return await complete('opbinbag','shears')}

async function getaway(shed,burn){
 const cr=typeof crew==='function'?crew():{};cr.ev=cr.ev||{};
 if(burn){
  await N('There’s a gas can by the mower. There’s a lighter in your pocket.');
  await walk('you',140,90);face('you',1);pose('you','throw');SFX.fire&&SFX.fire();flash('#ffb050',.5);await wait(TEST?0:200);pose('you',null);
  for(let i=0;i<6;i++){prop({t:'fire',x:186+i*9,y:140-(i%2)*14,w:10,n:12,layer:30});await wait(TEST?0:90)}
  prop({t:'smoke',x:210,y:96});prop({t:'smoke',x:196,y:90});
  for(let i=0;i<12;i++){shed.burn=Math.min(1,(shed.burn||0)+.1);await wait(TEST?0:80)}
  shake(1.2);await N('It goes up like it was waiting for permission. The smoke comes off it black, then green, then a color you don’t have a word for.');
  cr.ev.shedfire=1;
 }else{
  pose('you','phone');SFX.click&&SFX.click();flash('#fff',.6);await wait(TEST?0:200);SFX.click&&SFX.click();flash('#fff',.6);pose('you',null);
  await N('Click. Click. Click. Forty years of bin bags, in focus. The lunchbox goes under your hoodie.');
  cr.ev.lunchbox=1;
 }
 put('coach',-20,1,{y:150,ex:'angry',hold:'cutters'});
 await say('coach','(from across the field, on his golf cart, the shears across his lap) YOU. I SAW YOUR SHOES.','yell');
 await N('He floors it. A golf cart’s top speed is eleven miles an hour. He is getting all eleven.');
 const won=await vgRace('coach');
 if(won){
  await walk('you',340,150);
  scene('bus',{you:[160,1,{y:156}]},true);
  const kids=['hasan','arjun','dheva','marcus','omer'].filter(alive).slice(0,4);kids.forEach((k,i)=>put(k,90+i*40,i%2?-1:1,{y:150,pose:i%2?'film':'point',ex:'shock'}));
  await N(burn?'You walk out into the bus loop like nothing happened. Behind you, half the school is filming the smoke.':'You walk out into the bus loop like nothing happened. Behind you, Coach is still circling the field on the golf cart, screaming at the grass.');
  await complete('opbinbag',burn?'burned':'clean');
 }else{
  A.you.ex='hurt';shake(1.4);SFX.smack&&SFX.smack();blood(A.you.x,A.you.y-10,24,null,80,A.you.y+2);
  await N('He clips you with the golf cart and runs over your hand on purpose. Two fingers point the wrong way. He picks you up by the hood.');
  await say('coach','Detention. Every day. Until you die. Which might be soon.','evil');
  D.apples=Math.max(0,(D.apples||0)-1);updateLoc&&updateLoc();
  await complete('opbinbag','caught');
 }
 return 'stay'}
if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['opbinbag:clean']='good';OUTCOME_FIX['opbinbag:burned']='good';OUTCOME_FIX['opbinbag:caught']='messy';OUTCOME_FIX['opbinbag:torched']='messy';OUTCOME_FIX['opbinbag:shears']='messy';OUTCOME_FIX['opbinbag:ollie']='good'}
if(typeof EVL!=='undefined'){EVL.shedfire=EVL.shedfire||'The shed fire (Nivaan’s video)';EVL.lunchbox=EVL.lunchbox||'Ollie Finch’s lunchbox from Coach’s shed'}
if(typeof tipsFrom==='function')tipsFrom('opbinbag',()=>!D.mp.opbinbag?'Break, the Library. David has a map.':D.mp.opbinbag===1?({flood:'Lunch, the Boys’ Bathroom: jam the sinks.',fight:'Lunch, the Cafeteria: Kayden starts it.',drone:'Lunch, the Main Corridor: Nivaan flies.'}[OP()]):null);
}
