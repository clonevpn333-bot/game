'use strict';
/* =====================================================================
   SEAN & STELLA: STRIKE THREE (full version; `seanarc`, replaces
   instella / striketwo / firstfight / toby / farewell)
   They were perfect on the phone: 41 voicemails, softball, "strike one".
   This week Stella transferred to Highgate. In person Sean is a disaster.
   Her mom got the job in Portland. A new kid, Toby, likes Sean. You help.
   D.f.ss2 = {s, path, sub, f, end}
     s0 THE BUS LOOP: pick the plan (ball / voicemail / mascot / toby) + 1% JINX
     s1 the plan's set piece (each with its own disaster or twist)
     s2 fallout: PORTLAND (if together), THE BLEACHERS (if she said no),
        THE WATER TOWER (if it turned into a fight)
     ~15 endings; together endings set D.done.instella so Strike Three
     (stealing her) and the finale couple scene still work.
   DISASTERS: JAVELIN RAIN (field), THE HORNET (mascot suit on fire),
   THE 43 IN THE DITCH (bus), THE TOWER (wind on the ladder).
   ===================================================================== */
{
const ED=()=>window.EDITION!=='safe';
const alive=k=>K[k]&&!(D.dead||{})[k];
const day=()=>typeof cal==='function'?cal():1;
const SS=()=>{D.f.ss2=D.f.ss2||{s:0,path:null,sub:null,f:{}};return D.f.ss2};
const roll=p=>Math.random()<p;
const ready=()=>ED()&&D&&!D.weekend&&alive('sean')&&alive('stella')&&!D.done.seanarc;

/* retire the old chapters (the 40/60 ask and the water tower live on here) */
const OLD=['instella','striketwo','firstfight','toby','farewell'];
for(const m of OLD){if(typeof dropHooks==='function')dropHooks(m);for(let i=SPOTS.length-1;i>=0;i--)if(SPOTS[i].mis===m)SPOTS.splice(i,1);delete MIS[m]}
mission('seanarc',{name:'Strike Three',icon:'⚾',who:['sean','stella'],
 goal:'Get Sean and Stella from “perfect on the phone” to something that survives in person. Then Portland.',
 blurb:'Sean and Stella were perfect on the phone. Forty-one voicemails. This week she transferred to Highgate. In person, Sean is a disaster. Her mom just got a job in Portland.',
 parts:['The bus loop','The plan','The fallout','Portland'],
 tips:['Before school or break, the bus loop. Sean is hiding behind people.','Wherever the plan sends you. Check the tracker.','It went sideways. Go.','—'],
 variants:{jinx:'Jinx (1%)',together:'Strike one',justphone:'Just the phone',stela:'STELA',mascot:'The Hornet',honest:'Honest with Toby',tobybff:'Toby’s plan',fortyone:'Forty-one',stays:'She stays',box:'Shipped',uhaul:'The on-ramp',phone:'Phone people again',ditch:'The ditch',voicemail:'Voicemail 31'}});
if(typeof OUTCOME_FIX!=='undefined'){for(const v of['jinx','together','stela','mascot','honest','tobybff','fortyone','stays','uhaul','voicemail'])OUTCOME_FIX['seanarc:'+v]='good';for(const v of['justphone','box','phone','ditch'])OUTCOME_FIX['seanarc:'+v]='messy'}
try{for(const g of ARCS)for(const a of g[2])if(a[3].includes('instella')||a[3].includes('farewell')){const keep=a[3].filter(m=>/steal_stella|after_stella/.test(m));a[1]='Sean & Stella';a[3].length=0;a[3].push('seanarc',...keep)}}catch(e){}
if(typeof FEATURED!=='undefined'&&FEATURED.add)FEATURED.add('seanarc');

DEATHS.hornet={name:'The Hornet',desc:'The mascot suit was 70% polyester and 30% regret. Mostly it was flammable.',hint:'Stop, drop and roll Sean at the pep rally.'};
DEATHS.busditch={name:'The 43',desc:'The 43 went into the ditch and you went through the windshield. The voicemail was still playing.',hint:'Brace when the bus swerves.'};
DEATHS.tower={name:'Thirty Feet',desc:'The ladder came off the water tower. You came off the ladder.',hint:'Hold the ladder for Sean.'};

/* props: javelin (in flight / stuck in the grass) and smoke */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x),y=Math.round(p.y);
 if(p.t==='javelin'){if(p.hide)return;for(let i=0;i<22;i++)R(x-i,y+Math.round(i*(p.rot||.25)),1,1,i<3?'#ffffff':'#c8c8c8');R(x-12,y+3,3,1,'#7a4a2a');return}
 if(p.t==='hornetsuit'){const a=A.sean;if(!a)return;const ax=Math.round(a.x),ay=Math.round(a.y);
  if(a.pose==='lie'){for(let i=0;i<22;i++)R(ax-11+i,ay-7,1,6,(i>>2)%2?'#1a1a1a':'#f0c020');R(ax+10,ay-6,3,2,'#1a1a1a');if(!p.nohead){R(ax-17,ay-10,11,10,'#f0c020');R(ax-15,ay-8,3,3,'#1a1a1a');R(ax-10,ay-8,3,3,'#1a1a1a');R(ax-19,ay-12,3,1,'#1a1a1a')}return}
  for(let j=0;j<16;j++)R(ax-6,ay-22+j,12,1,(j>>2)%2?'#1a1a1a':'#f0c020');R(ax-9,ay-21,3,8,'rgba(220,230,255,.7)');R(ax+6,ay-21,3,8,'rgba(220,230,255,.7)');
  if(!p.nohead){R(ax-6,ay-34,12,12,'#f0c020');R(ax-6,ay-30,12,2,'#1a1a1a');R(ax-4,ay-28,3,4,'#1a1a1a');R(ax+1,ay-28,3,4,'#1a1a1a');R(ax-3,ay-27,1,1,'#ffffff');R(ax+2,ay-27,1,1,'#ffffff');R(ax-4,ay-38,1,4,'#1a1a1a');R(ax+3,ay-38,1,4,'#1a1a1a');R(ax-5,ay-39,2,2,'#1a1a1a');R(ax+3,ay-39,2,2,'#1a1a1a')}return}
 if(p.t==='tankpaint'){R(x-15,y-1,30,9,'rgba(90,60,40,.0)');px('STELA',x-13,y,'#d02020');R(x-8,y+7,1,3,'#d02020');R(x+5,y+7,1,4,'#d02020');return}
 if(p.t==='smoke'){const t=(typeof T!=='undefined'?T:0);for(let i=0;i<5;i++){const k=((t*.4+i*.2)%1);g.globalAlpha=.5*(1-k);R(x-4+Math.sin(t+i)*4-k*6,y-k*40,8+k*10,6+k*6,'#555048');}g.globalAlpha=1;return}
 return _dp(p)}}
const together=()=>{if(D.done)D.done.instella=D.done.instella||'kiss'};
async function endSS(v,line){const c=SS();c.end=v;if(line)await N(line);
 if(['together','stela','mascot','voicemail','jinx','fortyone','stays','uhaul','tobybff','honest'].includes(v))together();
 await complete('seanarc',v)}

/* ---------- S0: THE BUS LOOP ---------- */
async function busLoop(){
 const c=SS();
 scene('bus',{sean:[110,1,{y:150,pose:'cover',ex:'scared'}],stella:[250,-1,{y:150,ex:'n',hold:'ball'}],you:[80,1,{y:156}]},true);cue('love',true);
 await N('Stella steps off the 43. First day. Softball glove clipped to her bag. Sean is behind three sixth graders like they’re a wall.');
 await say('sean','(whispering) On the phone I’m funny. On the phone I said “strike one” and she said “you only ever need one.” In person I said “hi” so loud a bird left.','scared');
 await say('sean','And her mom got the job. Portland. Like, OREGON Portland. We have two weeks and I can’t even look at her.','cry');
 if(roll(.01)){pose('sean',null);await walk('sean',220,60);face('sean',1);face('stella',-1);
  await say('sean','Strike one.','blush');await say('stella','Strike one.','blush');await N('They said it at the same time. Exactly the same time. A sixth grader says “jinx” and nobody laughs, because it’s too perfect.');
  part('seanarc',3);return endSS('jinx','Two weeks of not being weird about it. Then Portland. Then the phone again, which they were always good at.')}
 const opts=[['“Arjun has her lucky ball. Get it back, then ask her. On the field.”','ball'],['“Voicemail thirty-one. Play it to her. Over the bus speakers.”','voicemail'],['“Go as someone else. The Hornet. The mascot suit.”','mascot']];
 if(alive('toby')&&day()>=2)opts.push(['“What’s the deal with the new kid, Toby?”','toby']);
 c.path=opts[await choose(opts.map(o=>o[0]),'WHAT’S THE PLAN')][1];c.s=1;part('seanarc',1);
 toast('Strike Three: '+({ball:'the main corridor at break, then the field at lunch',voicemail:'home time, the 43',mascot:'the gym, lunch (pep rally)',toby:'Toby is looking for Sean, the library'}[c.path]));return 'stay'}
for(const p of[0,2])hook({mis:'seanarc',period:p,room:'bus',who:'sean',label:'Ask Sean why he’s hiding',cond:()=>ready()&&SS().s===0,run:busLoop});
hook({mis:'seanarc',period:4,room:'canteen',who:'sean',label:'Ask Sean why he’s hiding behind a lunch tray',cond:()=>ready()&&SS().s===0&&day()>=2,run:busLoop});

/* ---------- S1 ---------- */
async function theAsk(odds){
 const c=SS();
 scene('field',{sean:[110,1,{y:150,hold:'ball',ex:'scared'}],stella:[150,-1,{y:150}],you:[70,1,{y:156}],coach:[300,-1,{y:146,hold:'javelin',ex:'evil'}]},true);cue('fight',true);
 await say('coach','(winding up) JAVELIN PRACTICE. EVERYBODY IN THE OPEN IS A TARGET. THAT’S THE PRACTICE.','yell');
 await N('Javelins. Coming in high over the field. Sean is standing in the exact middle of it with a softball and a speech.');
 for(let i=0;i<3;i++){SFX.whoosh&&SFX.whoosh();const j=prop({t:'javelin',x:300,y:100,rot:.25});await tw(j,{x:90+i*30,y:140},260,'in');shake(.4);j.hide=1;
  const ok=await mash(['SHOVE THEM CLEAR','AGAIN','UNDER THE TREE'][i],{need:12+i*2,time:2,info:'Javelin incoming. MASH!'});
  if(!ok){A.you.hurt=Math.min(3,(A.you.hurt||0)+1);if(i===2){await N('The third one doesn’t miss.');await die('javelin')}}}
 await N('Under the cherry tree. Three javelins quivering in the grass where you were standing.');
 await say('sean','(holding the ball out) Strike one. You said you’d only ever need one.','blush');
 if(Math.random()<odds){await say('stella','(taking the ball, and his hand) Strike one.','love');pose('sean','hug');pose('stella','hug');SFX.kiss&&SFX.kiss();await wait(TEST?0:900);pose('sean',null);pose('stella',null);
  c.s=2;c.sub='portland';part('seanarc',2);toast('Together. Now Portland. (Any free time, Sean.)');return 'stay'}
 await say('stella','(not taking it) …Sean. I like you on the phone. In person you’re a LOT. I don’t know yet.','sad');
 await say('sean','(very quietly) Ball four. Cool. I’ll walk.','cry');
 c.s=2;c.sub='bleachers';c.f.noDay=day();part('seanarc',2);return 'stay'}

const P1={
 ball:{room:'corridor',period:[2],label:'Get Stella’s lucky ball back off Arjun',run:async()=>{
  scene('corridor',{arjun:[200,-1,{y:150,hold:'ball',ex:'smirk'}],you:[80,1,{y:156}]},true);
  if(!alive('arjun'))return theAsk(.4);
  await say('arjun','(tossing it) The new girl’s lucky ball? It’s MY lucky ball now. Finders keepers. Losers—','smirk');
  const ok=await vgChase('arjun','STELLA’S BALL');
  await N(ok?'You catch him by the vending machine. He hands it over like a hostage negotiator.':'He throws it down the stairwell. You go down after it. Four flights. You get it.');
  SS().f.ball=1;toast('Lunch: the field. Sean asks.');
  return 'stay'}},
 voicemail:{room:'bus',period:[7],label:'Voicemail 31 (the 43 has speakers)',run:async()=>{
  scene('busride',{sean:[120,1,{y:146,pose:'sit',ex:'scared'}],stella:[200,-1,{y:146,pose:'sit'}],you:[90,1,{y:150,pose:'sit'}]},true);cue('love',true);
  await N('The 43 has a PA system nobody has used since 2009. The aux cord is taped under the driver’s seat. Sean is holding his phone like it’s a grenade.');
  const ok=await vgSimon(4,'PATCH SEAN’S PHONE INTO THE BUS SPEAKERS');
  if(!ok){SFX.beep&&SFX.beep();await N('Wrong cable. The whole bus hears Sean’s search history instead. “how to be funny in person”. “can you date someone if you sweat”.');}
  SFX.beep&&SFX.beep();await say('sean','(over the bus speakers, a recording, crying a little) Hey. It’s me. Number thirty-one. I know I said it was hay fever. It’s November. It’s not hay fever.','cry');
  const r=Math.random();
  if(r<.5){await say('stella','(standing up in the aisle while it plays) …I KNOW it’s not hay fever, idiot.','love');pose('stella','hug');pose('sean','hug');SFX.cheer&&SFX.cheer();await N('The whole bus cheers. The driver honks twice.');SS().s=2;SS().sub='portland';part('seanarc',2);return 'stay'}
  if(r<.8){A.stella.ex='angry';await say('stella','(red, furious) You played that. To the WHOLE BUS. That was MINE.','angry');await N('She gets off two stops early. Sean watches her walk away in the rain. Something in his face decides something.');SS().s=2;SS().sub='tower';part('seanarc',2);return 'stay'}
  /* DISASTER: the 43 in the ditch */
  await say('kid1','(the driver, sobbing) THAT’S BEAUTIFUL, MAN. THAT’S SO BEAUTIFUL.','cry');SFX.crunch&&SFX.crunch();shake(1.8);
  await N('The driver turns round to say it to Sean’s face. The 43 does not turn with him. It goes into the ditch.');
  const brace=await mash('BRACE',{need:16,time:2.5,info:'The bus is tipping. MASH!'});if(!brace)await die('busditch');
  await N('Everyone climbs out of the emergency window into a field of cows. The voicemail is still playing on the speakers. Stella is laughing so hard she can’t stand up.');
  SS().s=3;part('seanarc',3);return endSS('ditch','Nobody is hurt. Everyone is in the paper. The headline is “BUS CRASH CAUSED BY LOVE”. Sean has it framed by Friday.')}},
 mascot:{room:'gym',period:[4],label:'Sean is in the Hornet suit (pep rally)',run:async()=>{
  scene('gym',{sean:[150,1,{y:150,ex:'happy'}],stella:[230,-1,{y:150}],you:[90,1,{y:156}]},true);cue('fight',true);
  const hornet=prop({t:'hornetsuit',x:150,y:150,layer:30});
  await N('Pep rally. Sean is inside the Highgate Hornet. Nobody knows it’s Sean. That’s the plan. The plan is that it’s a hornet asking her out.');
  await say('sean','(muffled, through the hornet head) Stella. It is I. A hornet. Will you— is that a SPARKLER?','scared');
  await N('The cheer squad’s sparkler finale. Right next to the polyester hornet.');
  SFX.fire&&SFX.fire();const fl=prop({t:'fire',x:A.sean.x,y:A.sean.y-20,w:10,n:12,layer:20});shake(1);
  const roll_=await mash('STOP DROP AND ROLL HIM',{need:20,time:3,info:'The hornet is on fire. MASH!'});
  if(!roll_)await die('hornet');
  A.sean.pose='lie';fl.hide=1;prop({t:'smoke',x:A.sean.x,y:A.sean.y-10});await N('You roll him across the gym floor.');hornet.nohead=1;await N('The head comes off. The whole school sees who’s inside the hornet.');
  await walk('stella',A.sean.x+16,60);pose('stella','crouch');await say('stella','(crouching next to the smoking hornet) …I knew it was you. Since the bus. You’re the only person who walks like you’re apologizing.','smirk');
  await say('sean','(smoking gently) Strike one?','blush');pose('stella',null);pose('sean',null);await say('stella','(helping him up) Strike one, you absolute idiot.','love');
  SS().s=2;SS().sub='portland';part('seanarc',2);return 'stay'}},
 toby:{room:'library',period:[2,4],label:'Toby is looking for Sean',run:async()=>{
  scene('library',{toby:[200,-1,{y:150,ex:'love',hold:'paper'}],sean:[120,1,{y:150,ex:'scared'}],you:[80,1,{y:156}]},true);
  await say('toby','(holding a bracelet) I made Sean a bracelet. It says SEAN. And then it says TOBY. And then a heart. And then SEAN again in case he forgets.','love');
  await say('sean','(to you, very fast) I have a girlfriend. Sort of. Almost. Help.','scared');
  const c=await choose(['“Toby. Sean’s into Stella. Be honest with him, Sean.”','“Toby, you know about Portland? Help us.”','Say nothing. Let Toby do Toby.']);
  if(c===0){await say('sean','(gently) Toby. I like Stella. But you’re cool. Like, really cool.','sad');await say('toby','(a long pause, then putting the bracelet on his own wrist) …Okay. Then I’m your best friend. That’s the next best thing. I’ll take it.','happy');
   SS().f.tobyAlly=1;SS().s=1;SS().path='ball';toast('Toby’s on your side now. Get the ball back off Arjun (break).');return 'stay'}
  if(c===1){await say('toby','(eyes lighting up) A PLAN? I LOVE a plan. I’ve been planning since Ohio.','happy');SS().f.tobyAlly=1;SS().f.tobyPlan=1;SS().s=1;SS().path='mascot';toast('Toby’s plan: the Hornet suit. Pep rally, gym, lunch.');return 'stay'}
  /* he does Toby */
  scene('office',{toby:[230,-1,{y:160,ex:'love'}],you:[40,1,{y:160}]},true);SFX.beep&&SFX.beep();
  await say('toby','(over the PA, to the whole school) Sean. If you’re listening, and you are, I have memorized your schedule. Not in a creepy way.','love');
  const ok=await vgSimon(5,'KILL THE MIC');
  await N(ok?'Every slider down. Toby keeps reading into a dead mic for another two pages.':'Wrong slider. The whole school hears “OUR CHILDREN WILL HAVE YOUR EYEBROWS.”');
  await N('Down the hall, Stella heard it. All of it. She finds Sean before you do.');
  SS().s=2;SS().sub='tower';part('seanarc',2);return 'stay'}}
};
for(const [k,o] of Object.entries(P1))spot({mis:'seanarc',room:o.room,period:o.period,x:170,y:150,label:o.label,short:'SEAN',cond:()=>ready()&&SS().s===1&&SS().path===k&&!(k==='ball'&&SS().f.ball),run:o.run});
spot({mis:'seanarc',room:'field',period:[4],x:150,y:150,label:'Sean asks Stella (under the cherry tree)',short:'ASK',cond:()=>ready()&&SS().s===1&&SS().path==='ball'&&SS().f.ball,run:()=>theAsk(.4)});

/* ---------- S2 ---------- */
async function bleachers(){
 const c=SS();
 scene('field',{stella:[200,-1,{y:148,pose:'sit',ex:'sad'}],you:[160,1,{y:154}]},true);
 await say('stella','(not looking up) I keep listening to voicemail thirty-one. Who cries in a voicemail.','sad');
 const ch=await choose(['“He cried in November too. It wasn’t hay fever.”','“He’s an idiot. A good one.”','“Let it go. He’ll live.”']);
 const odds=[.65,.5,.15][ch];
 if(Math.random()<odds){put('sean',-14,1,{y:152,ex:'scared'});await walk('sean',176,70);face('sean',1);pose('stella',null);face('stella',-1);
  await say('stella','Strike two.','happy');await say('sean','There’s no strike two—','shock');await say('stella','I lied. Shut up.','love');
  c.s=2;c.sub='portland';part('seanarc',2);return 'stay'}
 await say('stella','(shrugging) We’re better on the phone. Some people are just phone people.','cold');
 await walk('stella',340,60);remove('stella');c.s=3;part('seanarc',3);return endSS('justphone','Across the field Sean does a little wave. Nobody waves back. That night, at nine, his phone rings. It’s her. They talk for three hours. On the phone, they’re still perfect.')}

async function tower(){
 const c=SS();
 scene('roof',{sean:[272,1,{y:66,ex:'cry',hold:'brush'}],you:[230,1,{y:154}]},true);cue('fight',true);
 await N('Sean is on top of the water tower with a tin of red paint and nothing else in the world.');
 await say('sean','(screaming into the wind) SHE SAID I’M ONLY FUNNY ON THE PHONE. IS THIS FUNNY? IS THIS ON THE PHONE?','cry');
 await walk('you',296,80);pose('you','grab');
 for(let i=0;i<3;i++){shake(.8+i*.3);const ok=await mash(['HOLD THE LADDER','HOLD IT','HOLD IT HOLD IT'][i],{need:14+i*3,time:3,info:'The wind wants the ladder. MASH!'});
  if(!ok&&i===2){await N('The ladder lifts off the tank like a leaf.');await die('tower')}}
 pose('you',null);prop({t:'tankpaint',x:274,y:70,layer:1});
 put('stella',22,1,{y:150,ex:'shock'});await walk('stella',200,120);
 await say('stella','(looking up) You spelled it wrong.','smirk');await say('sean','(paint to the elbow) …There’s two L’s?','scared');
 await say('stella','(laughing so hard she snorts) Get DOWN, you absolute idiot.','laugh');
 c.s=2;c.sub='portland';part('seanarc',2);toast('Together. Now Portland.');return 'stay'}

async function portland(){
 const c=SS();
 scene('bus',{sean:[120,1,{y:150,ex:'sad'}],stella:[160,-1,{y:150,ex:'sad'}],you:[80,1,{y:156}]},true);cue('sad',true);
 await say('stella','Saturday. The truck comes Saturday. My mom already labeled my bed.','sad');
 await say('sean','(not looking at her) I have a plan. I have three plans. One of them is a box.','sad');
 if(c.f.tobyAlly&&alive('toby')){put('toby',-14,1,{y:152});await walk('toby',60,90);await say('toby','(out of breath) My dad’s company owns the moving trucks. I can make it late. Like, a WEEK late. I can make it go to the wrong Portland. There’s one in Maine.','happy')}
 const opts=['“Forty-one voice notes. One for every day you’re gone.”','“Chase the truck. The 43 goes past the on-ramp.”','“…The box plan.”'];if(c.f.tobyAlly&&alive('toby'))opts.push('“Toby. Do the Maine thing.”');
 const ch=await choose(opts,'PORTLAND');
 if(ch===3){await N('Toby makes one phone call in a voice nobody has ever heard him use. The moving truck goes to Portland, Maine. It takes them four days to fix it.');
  await say('stella','(laughing) Four more days. That’s FOUR MORE DAYS.','happy');c.s=3;part('seanarc',3);return endSS('tobybff','Four extra days. They spend all of them on the field. Toby keeps the score. Badly. On purpose.')}
 if(ch===0){scene('library',{sean:[150,1,{y:150,pose:'phone',ex:'sad'}],you:[110,1,{y:156}]},true);
  await N('Forty-one voice notes. One a day. Sean records them in the library while you stop anyone from coming in.');
  let good=0;for(let i=0;i<3;i++){const r=await meter('KEEP THE LIBRARY QUIET',{speed:1.2+i*.3,zone:.26,hot:.08,info:'Somebody’s coming. Shh them at the right second.'});if(r)good++}
  if(roll(.05)){await N('Then Stella’s mom calls. The Portland job fell through. They’re staying. Sean deletes forty-one voice notes and screams in a library.');c.s=3;part('seanarc',3);return endSS('stays')}
  c.s=3;part('seanarc',3);return endSS('fortyone',good>=2?'Forty-one voice notes. Every single one clean. She plays number one in the truck on Saturday and has to pull over.':'Some of them have a sixth grader yelling “BRO WHAT ARE YOU DOING” in the background. She says those are her favorites.')}
 if(ch===2){scene('bus',{you:[100,1,{y:156}]},true);const box=prop({t:'mailbox',x:170,y:152,layer:2,peek:1});
  await say('sean','(inside a refrigerator box) Don’t say anything. Just tape it.','cold');pose('you','reach');await mash('TAPE IT',{need:14,time:4,info:'MASH!'});pose('you',null);box.peek=0;
  if(roll(.03)){await N('The delivery guy takes it. Nobody stops him. Three days later Sean texts you a photo of a Portland, Oregon, sunrise. Stella is in the photo, crying laughing.');box.hide=1;c.s=3;part('seanarc',3);return endSS('box')}
  await N('The delivery guy reads the label, looks at the box, says “absolutely not”, and leaves. Sean comes out holding a granola bar. He was crying in there.');box.hide=1;c.s=3;part('seanarc',3);return endSS('phone','Plan B is the phone. It was always the phone. They were always good at it.')}
 /* the on-ramp */
 scene('road',{},true);await card('THE 43','CHASING A MOVING TRUCK',1300);
 await N('Saturday. The 43 goes past the on-ramp at 9:14. The moving truck goes up it at 9:15. Sean is standing at the front of the bus yelling at the driver to go faster than a bus can go.');
 const won=await vgRace('sean');
 if(!won){await N('The truck is gone. Sean sits down on the bus floor. Then his phone buzzes. A voice note from the truck: “Strike one. Call me at nine.”');c.s=3;part('seanarc',3);return endSS('phone')}
 scene('carpark',{stella:[200,-1,{y:150,ex:'cry'}],sean:[120,1,{y:150,ex:'cry'}],you:[80,1,{y:156}]},true);
 await N('The truck pulls over on the shoulder. The bus pulls over behind it. Everyone on the 43 watches Stella get out of the truck and run.');
 pose('sean','hug');pose('stella','hug');SFX.cheer&&SFX.cheer();await wait(TEST?0:1200);
 if(K.cop){put('cop',-14,1,{y:150});await walk('cop',60,80);await say('cop','(watching them, not writing anything down) …I’m going to give this one a minute.','sad')}
 c.s=3;part('seanarc',3);return endSS('uhaul','The truck goes. They call at nine. Every night. It’s their time now. Sean sets three alarms.')}

const P2={portland:{room:'bus',period:[0,2,4,7],label:'Portland (Sean & Stella at the bus loop)',run:portland},
 bleachers:{room:'field',period:[2,4],label:'Stella is sitting alone on the bleachers',run:bleachers},
 tower:{room:'roof',period:[2,4],label:'Sean is on the water tower',run:tower}};
for(const [k,o] of Object.entries(P2))spot({mis:'seanarc',room:o.room,period:o.period,x:180,y:150,label:o.label,short:'SEAN',cond:()=>ready()&&SS().s===2&&SS().sub===k&&!(k==='bleachers'&&SS().f.noDay===day()),run:o.run});

if(typeof tipsFrom==='function')tipsFrom('seanarc',()=>{const c=SS();if(c.s===0)return'Before school or break at the bus loop, or Sean behind a lunch tray in the Cafeteria.';
 if(c.s===1){if(c.path==='ball'&&c.f.ball)return'Lunch, the Playing Field: Sean asks.';const o=P1[c.path];return o?o.label+' · '+shortName(o.room)+' · '+o.period.map(p=>PERIODS[p].name).join('/'):''}
 if(c.s===2){const o=P2[c.sub];return o?o.label+' · '+shortName(o.room)+' · '+o.period.map(p=>PERIODS[p].name).join('/')+(c.sub==='bleachers'?' (from tomorrow)':''):''}return null});

{const _br=buildRoom;buildRoom=function(room){const r=_br(room);try{if(!ED()||!D||D.weekend||!D.done.seanarc||TEST)return r;const e=SS().end;
 if(A.sean&&typeof bubbles!=='undefined'){const L={together:'strike one',stela:'two Ls. TWO.',mascot:'i still smell like hornet',fortyone:'number 12 is the best one',uhaul:'9 oclock. every night',tobybff:'MAINE',justphone:'she called. 3 hours',ditch:'BUS CRASH CAUSED BY LOVE',stays:'SHE’S STAYING'};if(L[e])setTimeout(()=>{if(A.sean)bubbles.push({id:'sean',txt:L[e],t:2.4})},1000)}}catch(e){}return r}}
}
