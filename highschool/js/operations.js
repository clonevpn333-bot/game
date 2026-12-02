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
 blurb:'Every day at 3:20 Coach carries black bin bags to the shed on the field. Cheeks got it on camera. David has a plan. David always has a plan. This one has a flood in it.',
 parts:['The plan','The flood','The shed','The getaway'],
 tips:['Break, the Library. David has a map.','Lunch, the Boys’ Bathroom. Jam every sink.','The Playing Field, straight after the flood: the shed.','Get to the crowd before Coach gets you.'],
 variants:{clean:'Out clean',burned:'Burned it down',caught:'Caught on the field'}});
if(typeof FEATURED!=='undefined'&&FEATURED.add)FEATURED.add('opbinbag');
try{if(typeof ARCS!=='undefined'&&ARCS[0]&&ARCS[0][2])ARCS[0][2].push(['opbin','Operation Bin Bag','🔥',['opbinbag']])}catch(e){}

const crewOK=()=>alive('david')||alive('nivaan');
/* THE PLAN */
spot({mis:'opbinbag',room:'library',period:[2],x:160,y:150,label:'David has a map spread over three tables',short:'PLAN',
 cond:()=>D&&!D.weekend&&day()>=3&&!D.mp.opbinbag&&!D.done.opbinbag&&crewOK(),run:async()=>{
 const cast={you:[120,1,{y:154}]};if(alive('david'))cast.david=[160,-1,{y:150,hold:'clipboard',pose:'point'}];if(alive('nivaan'))cast.nivaan=[200,-1,{y:150,pose:'phone'}];if(alive('kayden'))cast.kayden=[240,-1,{y:150}];
 scene('library',cast,true);cue('fight');
 const d=alive('david')?'david':'nivaan';
 await say(d,'Three-twenty. Every day. Black bin bags. Coach’s shed. Nobody has ever been inside it.','cold');
 await say(d,'Today we go inside it.','cold');
 if(alive('nivaan'))await say('nivaan','I’ve got the drone. It’s got one propeller left but it’s VERY loyal.','smirk');
 if(alive('kayden'))await say('kayden','And I’ve got the bathroom. I was born for the bathroom.','happy');
 await say(d,'Step one: flood the boys’ bathroom at lunch. Coach is on hall duty. He’ll have to deal with it. Step two: the shed. Step three: we don’t get caught.','cold');
 const c=await choose(['“I’m on sinks.”','“I’m on the padlock.”','“Why is there always a flood with you guys.”']);
 D.f.opRole=['sinks','lock','sinks'][c];
 if(c===2&&alive('nivaan'))await say('nivaan','Because floods work, bro. Nobody has ever said no to a flood.','smirk');
 part('opbinbag',1);toast('LUNCH: the Boys’ Bathroom. Flood it.');return 'stay'}});

/* THE FLOOD → THE SHED → THE GETAWAY (one long run) */
spot({mis:'opbinbag',room:'toilets',period:[4],x:150,y:150,label:'Jam the sinks (Operation Bin Bag)',short:'FLOOD',
 cond:()=>D&&!D.weekend&&D.mp.opbinbag===1&&!D.done.opbinbag,run:async()=>{
 const cast={you:[120,1,{y:154}]};if(alive('kayden'))cast.kayden=[180,-1,{y:150}];
 scene('toilets',cast,true);cue('fight');
 await N('Six sinks. Two rolls of paper towels. One plan.');
 pose('you','reach');if(A.kayden)pose('kayden','reach');
 const ok=await mash('TWIST EVERY TAP',{need:20,time:5,info:'Mash! Every tap, all the way.'});
 pose('you',null);if(A.kayden)pose('kayden',null);
 SFX.splash?SFX.splash():SFX.whoosh&&SFX.whoosh();const w=prop({t:'water',x:0,y:0,layer:-5});prop({t:'flood',x:0,y:0,layer:-6});shake(.6);
 await N(ok?'Water comes over the edge of every sink at once. It sounds like applause. It hits the floor, the hall, and a sixth grader’s shoes in that order.':'Four sinks. Close enough. It sounds like applause anyway.');
 if(alive('kayden')){await say('kayden','(sliding past the door on his stomach) BEST. DAY. OF MY. LIFE.','laugh')}
 part('opbinbag',2);
 /* Coach gets dragged to the flood */
 scene('corridor',{you:[60,1,{y:156}],coach:[300,-1,{y:146,ex:'angry'}]},true);prop({t:'flood',x:0,y:0,layer:-6,t0:T-2});
 await say('coach','(over the PA, then in person, running) WHO FLOODED MY HALLWAY. WHO. FLOODED. MY. HALLWAY.','yell');
 await walk('coach',190,140);A.coach.pose='lie';SFX.thud&&SFX.thud();shake(.8);
 await N('He slips. Two hundred and forty pounds, flat on his back, spinning slowly in a quarter inch of water.');
 if(alive('nivaan')){put('nivaan',-14,1,{y:152});await walk('nivaan',40,120);await say('nivaan','(filming) The shed. GO. I’ll keep him spinning.','laugh')}
 await N('Out the side door. Across the field. Nobody is watching the shed for the first time in forty years.');
 return theShed()}});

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
 const c=await choose(['Grab the lunchbox and photograph everything.','Burn it. All of it. Right now.','Open one of the bags.']);
 if(c===2){pose('you','reach');await wait(TEST?0:300);pose('you',null);
  await N('You open one. Inside: sneakers. Dozens of pairs. Kids’ sizes. The newest pair still has a Highgate lanyard tied to it. You close the bag.');
  const c2=await choose(['Grab the lunchbox and photograph everything.','Burn it. All of it.']);return getaway(shed,c2===1)}
 return getaway(shed,c===1)}

async function getaway(shed,burn){
 const cr=typeof crew==='function'?crew():{};cr.ev=cr.ev||{};
 if(burn){
  await N('There’s a gas can by the mower. There’s a lighter in your pocket you don’t remember putting there.');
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
 /* the getaway */
 put('coach',-20,1,{y:150,ex:'angry',hold:'whistle'});
 await say('coach','(dripping, from across the field, on his golf cart) YOU. YOU’RE DEAD. YOU’RE DEAD AND THEN YOU’RE IN DETENTION.','yell');
 await N('He floors it. A golf cart’s top speed is eleven miles an hour. He is getting all eleven.');
 part('opbinbag',4);
 const won=await vgRace('coach');
 if(won){
  await walk('you',340,150);
  scene('bus',{you:[160,1,{y:156}]},true);
  const kids=['hasan','arjun','dheva','marcus','omer'].filter(alive).slice(0,4);kids.forEach((k,i)=>put(k,90+i*40,i%2?-1:1,{y:150,pose:i%2?'film':'point',ex:'shock'}));
  await N(burn?'You walk out into the bus loop like nothing happened. Behind you, half the school is filming the smoke.':'You walk out into the bus loop like nothing happened. Behind you, Coach is still circling the field on the golf cart, screaming at the grass.');
  if(alive('nivaan')){put('nivaan',340,-1,{y:152});await walk('nivaan',186,130);await say('nivaan','(out of breath) Bro. BRO. Forty thousand views. In eleven minutes.','laugh')}
  await complete('opbinbag',burn?'burned':'clean');
 }else{
  A.you.ex='hurt';shake(1);SFX.smack&&SFX.smack();
  await N('He clips you with the golf cart at eleven miles an hour. It hurts more than it should. He picks you up by the hood.');
  await say('coach','Detention. Every day. Until you die. Which might be soon.','evil');
  D.apples=Math.max(0,(D.apples||0)-1);updateLoc&&updateLoc();
  await N(burn?'Over his shoulder, the shed is still burning. He never once looks back at it. That’s the scariest part.':'He doesn’t check your hoodie. The lunchbox is still under it.');
  await complete('opbinbag','caught');
 }
 return 'stay'}
if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['opbinbag:clean']='good';OUTCOME_FIX['opbinbag:burned']='good';OUTCOME_FIX['opbinbag:caught']='messy'}
if(typeof EVL!=='undefined'){EVL.shedfire=EVL.shedfire||'The shed fire (Nivaan’s video)';EVL.lunchbox=EVL.lunchbox||'Ollie Finch’s lunchbox from Coach’s shed'}
}

