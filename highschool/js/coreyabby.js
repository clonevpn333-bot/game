'use strict';
/* =====================================================================
   COREY & ABBY: THE FOLLOW (full version; replaces the old Window Seat arc)
   Corey has had a crush on Abby since September. They share third-period
   Learning Seminar in the Trailer. He has never said one word to her.
   She followed HIM first, from her private account. Nobody knows why.
   Aaron happened for two weeks. Now there's a Florida guy, Anthony, older,
   buff, and her reposts are all gym couples. You help Corey. You do not
   date her (unless you take the betrayal branch).
   STRUCTURE (D.f.ca = {s, path, sub, f, end}):
     s0  THE SEMINAR    pick the plan (6 paths + 2 secret + a 1% crow)
     s1  the path's set piece (each its own place, each eventful)
     s2  the fallout set piece the path leads to
     end one of ~20 quest endings (variants of 'abbyarc'); the run goes on,
         and the ending changes how Abby and Corey act afterwards.
   DISASTERS (die and retry the day): THE FALL SOCIAL (DJ rig explodes),
   THE WEIGHT ROOM (bench pin + rack dominoes), THE TRUCK (Anthony's lifted
   truck goes up in the mall lot). Add more paths to PATHS / ENDS.
   ===================================================================== */
{
const ED=()=>window.EDITION!=='safe';
const alive=k=>K[k]&&!(D.dead||{})[k];
const day=()=>typeof cal==='function'?cal():1;
const CA=()=>{D.f.ca=D.f.ca||{s:0,path:null,sub:null,f:{}};return D.f.ca};
const roll=p=>Math.random()<p;
const ready=()=>ED()&&D&&!D.weekend&&alive('corey')&&alive('abby')&&!D.done.abbyarc;

/* ---------- new people ---------- */
if(!K.anthony){K.anthony={n:'Anthony',col:'#c89060',skin:'#d8a070',hair:'#2a1a10',hs:'buzz',top:'#f4f4f4',tee:1,pants:'#2a3a5a',seed:331,h:5,v:220,vw:'sawtooth'};K.anthony.id='anthony'}
if(!K.aaron){K.aaron={n:'Aaron',col:'#7a9a5a',skin:'#f0c8a8',hair:'#c8a050',hs:'messy',top:'#6a8a4a',pants:'#3a3a48',seed:332,v:330};K.aaron.id='aaron'}

/* ---------- retire the old Window Seat arc ---------- */
const OLD=['window','corey','brett','smallhours','mended'];
for(const m of OLD){if(typeof dropHooks==='function')dropHooks(m);for(let i=SPOTS.length-1;i>=0;i--)if(SPOTS[i].mis===m)SPOTS.splice(i,1);delete MIS[m]}
mission('abbyarc',{name:'The Follow',icon:'📷',who:['corey','abby'],
 goal:'Help Corey with Abby. Whatever that ends up meaning.',
 blurb:'Corey has sat fourteen feet from Abby in Learning Seminar since September and never said a word. She followed HIM first, from her private account. Nobody knows why. Now there’s a guy in Florida.',
 parts:['Learning Seminar','The plan','It goes wrong','How it ends'],
 tips:['Period 3, the Trailer (or Corey in the Main Corridor at break/lunch). Corey has a journal.','Wherever the plan sends you. Check the tracker.','It went wrong. Go deal with it.','—'],
 variants:{bird:'The crow (1%)',friends:'Just say hi',punch:'The Fall Social',trader:'Underground',hero:'The raid',readaloud:'Read aloud',birds:'Bird drawings',onlyfollower:'The only follower',catfish:'Kaylee',gains:'Gains',abbycallsit:'Abby calls it',gymbro:'Gym bro',stillfollowed:'Still followed',truck:'The truck',blame:'You took the blame',artshow:'The art show',together:'Together',wrongguy:'Wrong guy',stolen:'Stolen',raccoon:'The raccoon'}});
if(typeof OUTCOME_FIX!=='undefined'){for(const v of['friends','birds','onlyfollower','abbycallsit','gymbro','stillfollowed','artshow','together','bird','hero','readaloud','raccoon'])OUTCOME_FIX['abbyarc:'+v]='good';for(const v of['punch','trader','catfish','gains','truck','blame','wrongguy','stolen'])OUTCOME_FIX['abbyarc:'+v]='messy'}
try{for(const g of ARCS)for(const a of g[2])if(a[3].includes('window')){a[1]='Corey & Abby';a[3].length=0;a[3].push('abbyarc')}}catch(e){}
if(typeof FEATURED!=='undefined'&&FEATURED.add)FEATURED.add('abbyarc');

DEATHS.djrig={name:'Fall Social',desc:'The DJ rig went up like a firework. So did you.',hint:'Get out of the fog at the Fall Social.'};
DEATHS.benched={name:'Leg Day',desc:'The bar came down. The rack came down. The ceiling tile came down. In that order.',hint:'Don’t let Corey max out alone.'};
DEATHS.truckfire={name:'Lifted',desc:'You stood too close to a lifted truck full of fireworks. Florida would be proud.',hint:'Run when the truck starts ticking.'};

async function endArc(v,line){const c=CA();c.end=v;if(line)await N(line);
 if(v==='together'&&D.done)D.done.window='kiss';
 if(typeof window.gramPush==='function')setTimeout(()=>{try{window.gramPush('corey','corey',ENDTEXT[v]||'ok so that happened')}catch(e){}},4000);
 await complete('abbyarc',v)}
const ENDTEXT={friends:'she said hi back. she said HI BACK',punch:'my eyebrows are growing back. she said im brave. is brave good',trader:'i have 40 dollars and a vape i dont want. what have we become',hero:'kaylee is never going to forgive us. worth it',readaloud:'everyone heard the letter. she said "you couldve just said hi"',birds:'she draws birds back. ON PURPOSE',onlyfollower:'im the only follower. of the ONLY account. im shaking',catfish:'kaylee was anthony. KAYLEE. WAS. ANTHONY',gains:'i can bench the bar. just the bar. but still',abbycallsit:'she dumped him herself. in the food court. i didnt even have to do anything',gymbro:'anthony taught me to deadlift. i hate that i like him',stillfollowed:'i never got unfollowed. i was on the wrong tab. i jumped in a POOL',truck:'im on probation. the truck is a crater. no regrets. some regrets',blame:'you took the blame. you are my best friend. i owe you my life and also 300 dollars',artshow:'she won. i helped. we hung it straight. i am an art guy now',together:'WE ARE GOING TO THE MOVIES. SATURDAY. I NEED A NEW HOODIE',wrongguy:'dont text me',stolen:'dont text me',bird:'a CROW. a crow did this. i love crows now',raccoon:'there is a giant papier mache raccoon in the art show and my face is on it'};

/* ---------- S0: THE SEMINAR ---------- */
async function seminar(){
 const c=CA();
 scene('trailer',{abby:[220,-1,{y:146,pose:'sit',hold:'pen'}],corey:[110,1,{y:150,pose:'sit',ex:'blush'}],you:[150,1,{y:156}]},true);cue('love',true);
 await N('Learning Seminar. Corey is fourteen feet from Abby and not breathing. He has been not breathing since September.');
 await say('corey','(whispering, sliding a notebook over) Don’t read it. Read page forty-one.','scared');
 await N('ENTRY 41. “She wore the frog earrings again. The left frog was upside down. I think it was on purpose. I think everything she does is on purpose.”');
 await say('corey','She followed ME. First. From her PRIVATE. I’m like the only guy from this school on it. Why. WHY. I’ve never said a word to her.','scared');
 await say('corey','And there was Aaron for two weeks. And now there’s some guy in Florida. Anthony. He’s like twenty and made of ham. She reposts gym couples now. She used to repost FROGS.','cry');
 /* the 1% */
 if(roll(.01)){SFX.whoosh&&SFX.whoosh();shake(.4);await N('A crow flies in through the open Trailer window, lands on Abby’s desk, and drops a bottle cap on her drawing.');
  pose('abby',null);A.abby.ex='shock';await say('abby','(to the crow, then to the room) …Did that just happen?','shock');
  await say('corey','(out loud, by accident, to her) It likes you.','blush');
  await say('abby','(looking at Corey for the first time, really looking) …It likes YOU. It’s looking at you.','smirk');
  part('abbyarc',3);return endArc('bird','They talk about crows for the whole lesson. The teacher gives up. It’s the best forty minutes of Corey’s life.')}
 const opts=[['“Just go talk to her. Today. The Fall Social.”','talk'],['“Write her a letter. A real one.”','letter'],['“Let’s find out why she followed you first.”','follow'],['“Get stronger first. For… reasons.”','gym'],['“What actually happened with Aaron?”','aaron']];
 if(day()>=3)opts.push(['“Who IS the Florida guy?”','anthony']);
 if(typeof has==='function'&&has('frogpin'))opts.push(['(Secret) Give him the frog earring you found in the art room.','earring']);
 if((P.bond&&P.bond.corey||0)>=2)opts.push(['(Secret) “Show me your phone. Something’s wrong.”','jumpscare']);
 const pick_=opts[await choose(opts.map(o=>o[0]),'WHAT’S THE PLAN')][1];
 c.path=pick_;c.s=1;part('abbyarc',1);
 toast('The Follow: '+({talk:'Fall Social, gym, lunch',letter:'the art room, break or lunch',follow:'the library, break or lunch',gym:'the weight room, break or lunch',aaron:'woodwork, break or lunch',anthony:'the food court, after school',earring:'the art room, any free time',jumpscare:'right now'}[pick_]||''));
 if(pick_==='jumpscare')return jumpscare();
 return 'stay'}
hook({mis:'abbyarc',period:3,room:'trailer',who:'corey',label:'Corey is staring at Abby',cond:()=>ready()&&CA().s===0,run:seminar});
for(const [p,r] of [[0,'corridor'],[2,'corridor'],[4,'canteen']])hook({mis:'abbyarc',period:p,room:r,who:'corey',label:'Corey wants to show you his journal',cond:()=>ready()&&CA().s===0&&day()>=2,run:seminar});

/* ---------- S1 paths ---------- */
const P1={
 /* TALK: the Fall Social. Freeze, or say it, or set it on fire */
 talk:{room:'gym',period:[4],label:'The Fall Social (Corey is in the corner)',run:async()=>{
  scene('gym',{corey:[90,1,{y:150,ex:'scared'}],abby:[170,-1,{y:150,ex:'n'}],you:[60,1,{y:156}]},true);cue('fight',true);
  const fog=prop({t:'smoke',x:230,y:120});
  await N('The Fall Social. Lunchtime, lights off, a DJ who is a seventh grader with an iPad. Abby is standing alone by the punch. Corey is standing alone four feet from Abby.');
  await say('corey','(not moving his mouth) She’s close. She’s CLOSE. Last time she was this close was homecoming and I pretended to read a fire exit sign for nine minutes.','scared');
  await walk('corey',150,40);face('corey',1);face('abby',-1);
  const ok=await vgSimon(5,'HELP COREY SAY THE WORDS');
  if(ok&&!roll(.25)){await say('corey','(too loud) I LIKE YOUR FROGS.','blush');await say('abby','(touching her earring) …You noticed the left one.','smirk');await say('corey','It’s upside down. On purpose.','blush');await say('abby','(a long look) …Nobody ever notices that.','happy');
   CA().s=2;CA().sub='art';part('abbyarc',2);toast('Abby has an art show. She needs help hanging it. (Food court, after school)');return 'stay'}
  /* DISASTER 1 */
  await say('corey','(fainting, slowly, sideways) I— hi— gnnngh—','scared');
  A.corey.pose='lie';SFX.thud&&SFX.thud();shake(.8);await N('He goes down into the punch table. The punch goes into the DJ’s iPad. The iPad goes into the speaker stack. The speaker stack goes up.');
  SFX.crunch&&SFX.crunch();flash('#fff',.8);shake(1.6);for(let i=0;i<5;i++)prop({t:'fire',x:200+i*14,y:140,w:10,n:10,layer:20});prop({t:'smoke',x:220,y:100});cue('fight');
  await N('Fog machine on full. Sparks. A subwoofer rolls across the gym floor on fire like a tumbleweed.');
  const out=await mash('DRAG COREY OUT OF THE FOG',{need:22,time:5,info:'You can’t see. MASH!'});
  if(!out)await die('djrig');
  await walk('you',20,150);put('corey',30,1,{y:156,pose:'lie',ex:'hurt'});A.corey.bloody=1;
  await say('abby','(crouching over Corey, the only calm person in the building) Hey. Hey. You’re on fire a little.','smirk');
  await say('corey','(eyebrows smoking) …Hi.','blush');
  CA().s=3;part('abbyarc',3);return endArc('punch','First words ever: “Hi.” Second words: “You’re on fire a little.” Corey frames the fire report.')}},

 /* LETTER: deliver it, and find what's under the art room */
 letter:{room:'art',period:[2,4],label:'Slip Corey’s letter into Abby’s art cubby',run:async()=>{
  scene('art',{you:[60,1,{y:156}]},true);cue('tension',true);
  await N('Corey’s letter. Four pages. Both sides. He sealed it with a frog sticker. Abby’s cubby is the one with the paint handprint.');
  await walk('you',200,70);pose('you','reach');SFX.crunch&&SFX.crunch();shake(.6);
  await N('The floor tile under the cubbies gives. You go through it, letter first, into a space under the art room nobody should know about.');
  scene('basement',{kaylee:[200,-1,{y:150,ex:'evil'}],jaxon:[240,-1,{y:150,ex:'cold'}],you:[60,1,{y:156,ex:'shock'}]},true);
  await N('A whole market. Folding tables. Confiscated phones by the dozen. Answer keys in sheet protectors. A cooler of Pat’s chicken nuggets at five dollars each.');
  await say('kaylee','(not even surprised) Oh. A customer. What are you selling? (seeing the letter) …Oh my god. Is that a LOVE letter? We can auction that.','evil');
  const c=await choose(['Join the market. Everything has a price.','Bust it. Run for Mr. Adam.','Trade the letter. (They want it so bad.)']);
  if(c===0){D.money=(D.money||0)+10;updateLoc&&updateLoc();CA().f.trader=1;CA().s=3;part('abbyarc',3);
   await say('kaylee','Welcome to the underground. Rule one: there is no underground.','smirk');return endArc('trader','You leave with ten dollars, a vape you don’t want, and the letter still in your pocket. Corey never asks. You never tell.')}
  if(c===1){const ok=await vgChase('kaylee','THE CASH BOX');
   if(ok){if(typeof repAdd==='function')repAdd('snitch',1);await N('You come up through the floor tile in front of Mr. Adam with the cash box. He looks at it. He looks at the hole. He says “absolutely not” and walks away. It gets shut down anyway. Kaylee knows it was you.');CA().s=3;part('abbyarc',3);return endArc('hero')}
   await N('Kaylee takes the cash box, the letter, and your dignity, in that order.')}
  CA().s=2;CA().sub='readaloud';part('abbyarc',2);toast('The letter is going up for auction. Cafeteria, lunch.');return 'stay'}},

 /* FOLLOW: why did she follow him first? the answer is rolled */
 follow:{room:'library',period:[2,4],label:'Help Corey investigate the follow',run:async()=>{
  const cast={corey:[110,1,{y:150,ex:'scared'}],you:[80,1,{y:156}]};if(alive('nivaan'))cast.nivaan=[160,-1,{y:150,pose:'phone'}];if(alive('david'))cast.david=[200,-1,{y:150,hold:'clipboard'}];
  scene('library',cast,true);cue('tension',true);
  await say(alive('david')?'david':'corey','Evidence board. Red string. We find out why she followed him first. Today.','cold');
  const ok=await vgSimon(5,'CROSS-REFERENCE HER FOLLOW LIST');
  const r=Math.random();const k=alive('nivaan')?'nivaan':'corey';
  if(r<.01){await say(k,'(very slowly) Bro. She has a second account. Anonymous. Film photos. Rain on the Trailer windows. One follower.','shock');await say(k,'The one follower is Corey.','shock');await say('corey','(whispering) …I thought it was a bot. I’ve liked every post. For three months.','cry');CA().s=3;part('abbyarc',3);return endArc('onlyfollower','She knew it was him the whole time. She never said a word. Neither did he. Now they both know the other one knows.')}
  if(r<.05){await say(k,'Wait. The Florida guy’s account. Created three weeks ago. Stock gym photos. Logged in from… this school’s Wi-Fi.','shock');
   put('kaylee',340,-1,{y:150});await walk('kaylee',240,90);await say('kaylee','(caught, then shrugging) It was a bit. Anthony was a BIT. She was too happy. Somebody had to do something.','smirk');
   await N('There is no Anthony. There was never an Anthony. Kaylee made him up to mess with Abby, and Abby fell for a man who doesn’t exist.');CA().s=3;part('abbyarc',3);return endArc('catfish','Abby finds out by lunch. Kaylee finds out what Abby’s like when she’s angry by the end of lunch. Nobody gets into Kaylee’s locker for a week because it’s full of glitter.')}
  if(r<.35){await say(k,'Her photography project. She followed everyone in Learning Seminar for it. Everyone. You’re not special, bro.','smirk');await say('corey','(devastated) …Oh.','cry');await say(k,'BUT. She only kept following you.','smirk');CA().s=2;CA().sub='art';part('abbyarc',2);toast('Abby has an art show. Food court, after school.');return 'stay'}
  if(r<.65){await say(k,'Bro. Look at the timestamp. She followed you at 2:14 AM from a bus. It’s a pocket follow. She pocket-followed you.','laugh');await say('corey','(standing up so fast the chair falls) No. NO. Give me my phone. I need to check something.','scared');CA().s=2;CA().sub='jumpscare';part('abbyarc',2);return jumpscare()}
  await say(k,'Your art account. The bird one. She likes every bird you draw back on the Trailer window. She followed you because of the birds.','shock');
  await say('corey','The BIRDS? The birds were a joke. The birds were a JOKE.','blush');
  CA().s=3;part('abbyarc',3);return endArc('birds','The next day there’s a new bird on the Trailer window, in her pen. Corey draws one back. They never mention it. They never stop.')}},

 /* GYM: Corey tries to become Anthony */
 gym:{room:'weightroom',period:[2,4],label:'Spot Corey in the weight room',run:async()=>{
  scene('weightroom',{corey:[160,1,{y:150,pose:'lie',ex:'scared'}],you:[120,1,{y:156}]},true);cue('fight',true);
  await say('corey','(under a bar with way too much on it) Anthony benches two twenty-five. I bench… we’re about to find out.','scared');
  await say('corey','(gulping a protein shake that is mostly chalk) Spot me. Spot me. Why are you so far away. SPOT ME.','scared');
  const ok=await mash('SPOT HIM',{need:20,time:4,info:'The bar is coming down. MASH!'});
  if(ok&&roll(.5)){await N('The bar goes up. Once. Corey screams like a hawk. Twelve sixth graders in the doorway applaud.');CA().f.buff=1;CA().s=3;part('abbyarc',3);return endArc('gains')}
  /* DISASTER 2 */
  SFX.crunch&&SFX.crunch();shake(1.4);await N('The bar pins him. The blender with the rest of his shake explodes. The dumbbell rack starts going over like dominoes, one, two, three, all of them, towards you.');
  if(typeof stain==='function')stain('you','brown',10);
  const dodge=await mash('PULL HIM OUT FROM UNDER',{need:22,time:4,info:'The whole rack is coming. MASH!'});
  if(!dodge)await die('benched');
  await walk('you',60,140);A.corey.x=70;A.corey.pose='lie';SFX.thud&&SFX.thud();shake(1.6);
  await N('The rack lands where you were. A ceiling tile lands where Corey was. Somewhere a gym teacher is going to have a very long afternoon.');
  CA().f.buff=0;CA().s=2;CA().sub='anthony';part('abbyarc',2);toast('Anthony is visiting. Food court, after school.');return 'stay'}},

 /* AARON: what actually happened */
 aaron:{room:'woodwork',period:[2,4],label:'Find Aaron in woodwork',run:async()=>{
  scene('woodwork',{aaron:[200,-1,{y:150,ex:'n'}],you:[100,1,{y:156}],corey:[70,1,{y:154,ex:'scared'}]},true);
  await say('aaron','(sanding something enormous) Me and Abby? We weren’t dating. We were building THIS.','smirk');
  await N('Under the tarp: a seven-foot papier-mâché raccoon. One paw raised. It is the most beautiful and frightening thing you have ever seen.');
  await say('aaron','For the Fair City art show. Then I found out I’m allergic to glue. Like, allergic. My face did a thing. So I had to quit.','sad');
  await say('aaron','She still needs someone to finish it. (looking at Corey) You. You look like a guy who isn’t allergic to things.','smirk');
  const c=await choose(['“He’ll do it.”','“Corey, finish the raccoon.”','“…Why does it have teeth?”']);
  if(c===2)await say('aaron','She said a raccoon without teeth is a lie.','cold');
  CA().s=2;CA().sub='art';CA().f.raccoon=1;part('abbyarc',2);toast('The raccoon goes to the art show. Food court, after school.');return 'stay'}},

 /* ANTHONY: the Florida guy visits */
 anthony:{room:'foodcourt',period:[8],label:'Anthony is here (the Florida guy)',run:async()=>anthonyScene()},

 /* SECRET: the frog earring */
 earring:{room:'art',period:[0,2,4,6],label:'Give the frog earring back (with Corey)',run:async()=>{
  scene('art',{abby:[200,-1,{y:150,ex:'sad'}],corey:[110,1,{y:150,ex:'scared'}],you:[80,1,{y:156}]},true);cue('love',true);
  await say('abby','(searching the floor, not looking up) If anyone finds a frog, it’s mine. It was my grandma’s.','sad');
  if(typeof take==='function')try{take('frogpin')}catch(e){}
  await say('corey','(holding it out, hand shaking) …Upside down. On purpose.','blush');
  await say('abby','(taking it, then looking at him properly for the first time) …You’re the bird guy.','shock');
  CA().s=2;CA().sub='art';part('abbyarc',2);toast('Abby has an art show. Food court, after school.');return 'stay'}}
};
for(const [k,o] of Object.entries(P1))spot({mis:'abbyarc',room:o.room,period:o.period,x:o.room==='foodcourt'?200:170,y:150,label:o.label,short:'ABBY',cond:()=>ready()&&CA().s===1&&CA().path===k&&(k!=='anthony'||day()>=3),run:o.run});

/* ---------- S2 fallout ---------- */
async function anthonyScene(){
 scene('foodcourt',{anthony:[200,-1,{y:150,ex:'smirk'}],abby:[230,-1,{y:150,ex:'n',pose:'phone'}],you:[90,1,{y:156}],corey:[120,1,{y:154,ex:'scared'}]},true);cue('tension',true);
 await N('Anthony. In the food court. He drove up from Florida. He’s wearing a tank top in November. His arms are the size of Corey.');
 await say('anthony','(to Abby, not looking at her) You still doing the art stuff, babe? You don’t need that. Come to the gym with me. That’s where real life is.','smirk');
 A.abby.ex='sad';await say('corey','(very quietly, to you) He’s like nineteen. He said sixteen on his profile. He’s NINETEEN.','scared');
 const r=Math.random(),c=CA();
 const opts=['“Hey Anthony. What grade are you in?”','Challenge him to an arm wrestle (for Corey).','Leave it. It’s her call.'];
 const ch=await choose(opts,'THE FLORIDA GUY');
 if(ch===0){await say('anthony','(too fast) Junior. Senior. I graduated. Early. I’m in college. Online. What’s it to you, little man?','cold');
  await say('abby','(putting her phone down, slowly) You told me you were sixteen.','cold');
  await say('abby','(standing up) Go back to Florida, Anthony. And stop telling me what I need.','angry');
  await walk('anthony',340,90);remove('anthony');c.s=3;part('abbyarc',3);return endArc('abbycallsit','She did it herself. Corey didn’t say a word. He just stood there, glowing, holding a pretzel.')}
 if(ch===2){if(r<.3){await say('anthony','(suddenly turning to Corey) Wait. You lift? You look like you just started. Respect, man. C’mere.','happy');
   await N('Anthony is, it turns out, Abby’s cousin’s friend, harmless, and extremely into proper deadlift form. He spends forty minutes teaching Corey to hinge at the hips in the food court.');c.s=3;part('abbyarc',3);return endArc('gymbro')}
  await walk('anthony',340,90);remove('anthony');
  await N('Anthony leaves to “hit chest.” Abby stays at the table staring at her phone for a long time. She looks up once. At Corey. Corey doesn’t see it. You do.');c.s=2;c.sub='thoughts';part('abbyarc',2);toast('Corey isn’t okay. The mall parking lot.');return 'stay'}
 /* arm wrestle */
 put('corey',180,1,{y:150});face('corey',1);face('anthony',-1);pose('corey','grab');pose('anthony','grab');
 const won=c.f.buff?await vgRace('anthony'):(Math.random()<.35?await vgRace('anthony'):false);
 pose('corey',null);pose('anthony',null);
 if(won){SFX.smack&&SFX.smack();shake(1);await N('Corey slams Anthony’s hand into a tray of Panda Express. Nobody in the food court has ever been louder.');await say('abby','(laughing so hard she has to hold the table) COREY.','laugh');c.s=2;c.sub='art';part('abbyarc',2);toast('Abby wants Corey at her art show.');return 'stay'}
 A.corey.ex='hurt';SFX.crunch&&SFX.crunch();await N('Anthony puts Corey’s hand through the table. Not on. Through. Corey walks out holding his wrist and not crying, loudly.');c.s=2;c.sub='thoughts';part('abbyarc',2);toast('Corey isn’t okay. The mall parking lot.');return 'stay'}

/* the art show: Abby's own thing */
async function artShow(){
 const c=CA();
 scene('foodcourt',{abby:[200,-1,{y:150,ex:'scared'}],corey:[150,1,{y:150,ex:'blush'}],you:[100,1,{y:156}]},true);cue('love',true);
 if(c.f.raccoon){const rc=prop({t:'raccoons',x:0,y:140,n:1});await N('The seven-foot raccoon rolls into the Fair City art show on a borrowed pallet jack. It has teeth. A child screams. A judge writes something down.')}
 await say('abby','(holding a frame, shaking) The judges are in ten minutes. Nothing is straight. Nothing is ever straight.','scared');
 const ok=await vgThrow('HANG THE FRAMES STRAIGHT');
 await N(ok?'Every frame dead level. Abby steps back and doesn’t say anything for a long time.':'Two are crooked. Abby looks at them and decides they’re crooked on purpose. It works.');
 await N('Her series: rain on the Trailer windows. Learning Seminar from the back row. And in four of them, out of focus, a kid in a hoodie drawing birds on the glass.');
 await say('corey','(very small) …That’s me.','shock');
 if(roll(.05)){await say('abby','(to YOU, quietly, while Corey is looking at the photos) Hey. Do you want to get food after this? Just us.','blush');
  const w=await choose(['“…Abby. Corey’s right there. No.”','Tell Corey.','“Yeah.” (You’re stealing her.)']);
  if(w===2){c.s=3;part('abbyarc',3);D.f.with_abby=1;if(typeof repAdd==='function')repAdd('liked',-2);await say('corey','(watching you two leave) …Oh.','cry');return endArc('stolen','Corey finds out by the bus. He doesn’t yell. He just takes the bird off the Trailer window with his sleeve.')}
  if(w===1){await say('corey','(after a long silence) …She asked YOU. Okay. Okay. Thanks for telling me.','cry');c.s=3;part('abbyarc',3);return endArc('wrongguy','He doesn’t text you for two days. Then he sends a bird.')}
  await say('abby','(nodding slowly) …Yeah. Okay. Good answer.','smirk')}
 const judge=roll(.6);
 await N(judge?'First place. A blue ribbon on the raccoon if there is one, on the rain photos if there isn’t.':'Second place, to a kid who glued macaroni to a picture of his dog. Abby doesn’t care. She’s looking at Corey.');
 if(roll(c.f.raccoon?.25:.35)){await say('abby','(to Corey, not looking at him) There’s a movie Saturday. About crows. You should come.','blush');await say('corey','(after four full seconds) YES. Yes. Yes. Sorry. Yes.','blush');c.s=3;part('abbyarc',3);return endArc('together')}
 c.s=3;part('abbyarc',3);return endArc(c.f.raccoon?'raccoon':'artshow','They don’t date. They do something better and weirder: they start making things together.')}

/* the jumpscare: the wrong tab */
async function jumpscare(){
 const c=CA();
 scene('pool',{corey:[160,1,{y:150,pose:'phone',ex:'scared'}],you:[110,1,{y:156}]},true);cue('fight',true);
 await say('corey','(staring at his phone) She removed me. She REMOVED me. I’m not on it. I’m NOT ON IT.','cry');
 await say('corey','(walking to the edge of the deep end) If I’m not on her account, I don’t need a phone. I don’t need ANYTHING.','cry');
 pose('corey','throw');SFX.whoosh&&SFX.whoosh();await wait(TEST?0:300);
 await N('He throws the phone. Then he panics, because it was his phone, and dives in after it in his hoodie.');
 A.corey.y=170;A.corey.ex='scared';SFX.splash?SFX.splash():SFX.whoosh&&SFX.whoosh();shake(.6);
 const saved=await mash('PULL HIM OUT',{need:20,time:5,info:'Hoodie + deep end = anchor. MASH!'});
 A.corey.y=150;A.corey.ex='hurt';
 if(!saved)await N('Two lifeguards and a mop get him out. He’s still holding the phone above his head like a baby.');
 await say('corey','(dripping, looking at the phone) …Wait. Wait. That’s the FOLLOWING tab. I was on the following tab. I’m still… I’m still on it.','shock');
 await say('corey','(lying on the tiles, laughing and crying) I’m still on it.','happy');
 c.s=3;part('abbyarc',3);return endArc('stillfollowed')}

/* the intrusive thoughts, part two: Anthony's truck */
async function thoughts(){
 const c=CA();
 scene('carpark',{corey:[120,1,{y:150,ex:'cold'}],you:[80,1,{y:156}]},true);cue('evil',true);
 await N('Anthony’s truck is in the mall lot. It’s lifted so high you could walk under it. It has a Florida plate and a bumper sticker that says NO RAGRETS.');
 await say('corey','(very calm, which is the scary part) I have a thought. It’s not a bad thought. It’s a very specific thought.','cold');
 await N('In the thought, the truck fills with frogs. Then with fireworks. Then the frogs light the fireworks.');
 await say('corey','(holding a bag from the dollar store you didn’t see him buy) I have the fireworks. I don’t have the frogs. It’s fine. The frogs were a metaphor.','cold');
 const ch=await choose(['Talk him down.','Help. (This is a terrible idea.)','Film it.']);
 if(ch===0){const ok=await meter('TALK HIM DOWN',{speed:1.3,zone:.25,hot:.08,info:'Say the right thing at the right time.'});
  if(ok){await say('corey','(sitting down on the curb) …She doesn’t even like fireworks. She likes rain.','cry');await N('You sit on the curb with him until the bus comes. He gives the fireworks to a security guard, who takes them home.');c.s=3;part('abbyarc',3);return endArc('friends','The next day, without the fireworks or a plan, Corey walks up to Abby in the hall and says “hi.” She says hi back. That’s it. That’s the whole thing. It’s huge.')}}
 /* DISASTER 3 */
 await N(ch===2?'You hit record. Corey hits the lighter.':'You hold the bag open. Corey hits the lighter.');
 SFX.fire&&SFX.fire();await wait(TEST?0:500);await N('The fuse goes. It’s a lot shorter than the packet said.');
 const run=await mash('RUN',{need:18,time:2.5,info:'It’s ticking. MASH!'});
 if(!run)await die('truckfire');
 await walk('you',20,180);flash('#ffb050',1);SFX.crunch&&SFX.crunch();shake(2);for(let i=0;i<6;i++)prop({t:'fire',x:200+i*12,y:140-(i%2)*10,w:10,n:12,layer:20});prop({t:'smoke',x:230,y:90});prop({t:'smoke',x:210,y:80});
 await N('The truck goes up like the Fourth of July. Car alarms, the whole lot, one after another. A tire rolls past you, on fire, very slowly.');
 put('anthony',340,-1,{y:150,ex:'shock'});await walk('anthony',260,80);await say('anthony','(eyebrows gone) MY TRUCK. MY TRUCK. THAT TRUCK WAS LIFTED.','cry');
 if(K.cop){put('cop',-14,1,{y:150});await walk('cop',60,80);await say('cop','Okay. Who.','cold')}
 const w=await choose(['“It was me.” (Take the blame.)','Say nothing.']);
 c.s=3;part('abbyarc',3);
 if(w===0){D.apples=Math.max(0,(D.apples||0)-1);updateLoc&&updateLoc();return endArc('blame','You spend the evening in the back of a police car eating a gas station hot dog the officer bought you. Corey sends you nine hundred texts. Abby sends one: “legend.”')}
 return endArc('truck','Corey gets community service. Two weekends of picking up trash at the beach. He sees Abby there the second weekend, taking photos of the gulls. She sits next to him on the bench. She doesn’t ask. He doesn’t tell.')}

/* readaloud: the letter auction */
async function readaloud(){
 const c=CA();
 scene('canteen',{kaylee:[160,-1,{y:132,ex:'evil',hold:'paper'}],abby:[240,-1,{y:150,ex:'shock'}],corey:[90,1,{y:150,ex:'scared'}],you:[60,1,{y:156}]},true);cue('fight',true);
 await say('kaylee','(standing on a cafeteria table) SOLD to me, for six nuggets. “Dear Abby. Your earrings are frogs and so is my heart.”','evil');
 SFX.cheer&&SFX.cheer();await say('corey','(sliding under the table) Kill me. Somebody please kill me.','cry');
 const ok=await mash('GRAB THE LETTER',{need:18,time:3.5,info:'She’s on the table. MASH!'});
 if(ok)await N('You rip it out of her hand on page two. Page three keeps going on its own, passed down the cafeteria hand to hand.');
 put('abby',240,-1,{y:150});await walk('abby',190,70);A.abby.y=132;
 await say('abby','(on the table now, taking the last page from Kaylee) “P.S. I’ve never said a word to you because every time I try my brain leaves.”','cold');
 await say('abby','(to the whole cafeteria, then to Corey) …You could’ve just said hi.','smirk');
 await say('corey','(from under the table) Hi.','blush');
 c.s=3;part('abbyarc',3);return endArc('readaloud')}

const P2={art:{room:'foodcourt',period:[8],label:'Help Abby hang her art show',run:artShow},
 readaloud:{room:'canteen',period:[4],label:'Kaylee is auctioning Corey’s letter',run:readaloud},
 anthony:{room:'foodcourt',period:[8],label:'Anthony is here (the Florida guy)',run:anthonyScene},
 thoughts:{room:'carpark',period:[8],label:'Corey is staring at Anthony’s truck',run:thoughts},
 jumpscare:{room:'pool',period:[2,4],label:'Corey is at the pool with his phone',run:jumpscare}};
for(const [k,o] of Object.entries(P2))spot({mis:'abbyarc',room:o.room,period:o.period,x:180,y:150,label:o.label,short:'ABBY',cond:()=>ready()&&CA().s===2&&CA().sub===k,run:o.run});

/* the frog earring: a secret item, in the art room */
spot({room:'art',period:[0,2,4,6],x:90,y:152,label:'Something small and green under the easel',short:'FROG',cond:()=>ED()&&D&&!D.weekend&&!(typeof has==='function'&&has('frogpin'))&&!CA().f.frog&&day()>=2,run:async()=>{
 CA().f.frog=1;if(typeof ITEMS!=='undefined')ITEMS.frogpin='A frog earring (upside down, on purpose)';give('frogpin');
 await N('A frog earring, under the easel. Gold, a little bent. Somebody has been looking for this.');return 'stay'}});

/* tips the tracker can read */
if(typeof tipsFrom==='function')tipsFrom('abbyarc',()=>{const c=CA();if(c.s===0)return'Period 3 in the Trailer, or find Corey in the Main Corridor (before school/break) or the Cafeteria (lunch).';
 if(c.s===1){const o=P1[c.path];return o?o.label+' · '+shortName(o.room)+' · '+o.period.map(p=>PERIODS[p].name).join('/'):'';}
 if(c.s===2){const o=P2[c.sub];return o?o.label+' · '+shortName(o.room)+' · '+o.period.map(p=>PERIODS[p].name).join('/'):''}return null});

/* consequences you can see afterwards */
{const _br=buildRoom;buildRoom=function(room){const r=_br(room);try{if(!ED()||!D||D.weekend||!D.done.abbyarc||TEST)return r;const e=CA().end;
 if(A.abby&&typeof bubbles!=='undefined'){const L={friends:'hey',birds:'nice bird today',together:'saturday :)',artshow:'thanks for hanging them',raccoon:'the raccoon won an honorable mention',stolen:'hi you',wrongguy:'…',readaloud:'hi',onlyfollower:'(nods at you)',abbycallsit:'florida is cancelled',catfish:'kaylee is DEAD to me',punch:'how are his eyebrows'};if(L[e])setTimeout(()=>{if(A.abby)bubbles.push({id:'abby',txt:L[e],t:2.4})},900)}
 if(A.corey&&typeof bubbles!=='undefined'&&Math.random()<.4){const L={gymbro:'hinge at the hips',gains:'i benched the BAR',truck:'probation is fine actually',blame:'i owe you forever',stillfollowed:'still on it',trader:'dont ask about the money'};if(L[e])setTimeout(()=>{if(A.corey)bubbles.push({id:'corey',txt:L[e],t:2.4})},1500)}
}catch(e){}return r}}
}
