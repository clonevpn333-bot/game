'use strict';
/* =====================================================================
   HIGHSCHOOL — QUESTS YOU DO WITH YOUR HANDS
   Punishing is the fun part, so these quests are built on it: the target
   stands in the room, a yellow arrow sits on them, you walk up, press E,
   and pick from the same live punish menu (real hits, crowd, teachers).
   • THE PIT CREW — Milo (Year 9, black eye) wants three bullies dealt
     with: Trent in the cafeteria, Gage in the boys’ bathroom, Kolby on
     the field. Each one is mid-bully when you find them.
   • MO’S SHOWREEL — Mo needs footage. Do five DIFFERENT moves on anyone,
     anywhere, while he films from the edge of the hall.
   • THE LUNCH THIEF — Hunter has been eating your lunch. Punish him at
     lunch. Next free period his big brother Brock is waiting for you.
   ===================================================================== */
{
const FREE=[0,2,4];
const look=(o,id)=>{K[id]=Object.assign({id},o);SPAWNED.add(id)};
look({n:'Milo',col:'#8ac0e0',skin:'#f0c8a8',hair:'#5a3a20',hs:'short',top:'#6a8ab0',pants:'#3a3a48',h:8,seed:141,v:560},'milo');
look({n:'Trent',col:'#e0604a',skin:'#f0c0a0',hair:'#e8c870',hs:'buzz',top:'#c83a2a',pants:'#2a2a3a',wide:1,h:-4,seed:142,v:200},'trent');
look({n:'Gage',col:'#a0a0a0',skin:'#c89068',hair:'#1a1410',hs:'side',top:'#3a3a3a',pants:'#2a3a5a',chain:1,h:-2,seed:143,v:240},'gage');
look({n:'Kolby',col:'#60a060',skin:'#f0d0b0',hair:'#a05020',hs:'manbun',top:'#2a6a3a',pants:'#3a3030',wide:1,h:-6,seed:144,v:180},'kolby');
look({n:'Mo',col:'#e0c040',skin:'#a87050',hair:'#141010',hs:'short',top:'#e8c040',pants:'#2a2a3a',h:4,seed:145,v:420},'mo');
look({n:'Hunter',col:'#c08060',skin:'#f0c8a0',hair:'#8a5a30',hs:'short',top:'#7a5a3a',pants:'#3a3a3a',h:5,seed:146,v:460},'hunter');
look({n:'Brock',col:'#a04030',skin:'#e8b890',hair:'#8a5a30',hs:'buzz',top:'#5a2020',pants:'#2a2a2a',wide:1,chain:1,h:-10,seed:147,v:110},'brock');
for(const k of['froshA','froshB','froshC'])look(Object.assign({},K.kid2||K.kid1,{n:'A Year 9',h:9,seed:150+k.charCodeAt(5)}),k);
if(typeof FEATURED!=='undefined')for(const m of['pitcrew','showreel','lunchthief'])FEATURED.add(m);
const mp=m=>(D.mp[m]||0),done=m=>!!D.done[m];
const alive=id=>!D.dead[id];

/* ---------- who stands where ---------- */
const BULLY={trent:{room:'canteen',per:[2,4],x:200,frosh:'froshA',bit:1},gage:{room:'toilets',per:FREE,x:150,frosh:'froshB',bit:2},kolby:{room:'field',per:[2,4],x:190,frosh:'froshC',bit:4}};
const pc=()=>D.f.pit||0;/* bitmask of bullies dealt with */
{const _rf=rosterFor;rosterFor=function(per,room){let r=_rf(per,room);if(!D)return r;const add=e=>{r=r.filter(x=>x[0]!==e[0]).concat([e])};
 /* the Pit Crew */
 if(!done('pitcrew')){
  if(room==='corridor'&&FREE.includes(per)&&alive('milo'))add(['milo',252,-1,'cover',150]);
  if(mp('pitcrew')>=1)for(const [b,v] of Object.entries(BULLY))if(!(pc()&v.bit)&&alive(b)&&room===v.room&&v.per.includes(per)){add([b,v.x,-1,'cross',148]);add([v.frosh,v.x+18,-1,'cover',150])}}
 /* Mo films from the edge of any hall while the reel is going */
 if(!done('showreel')){
  if(room==='hallb'&&FREE.includes(per)&&mp('showreel')===0&&alive('mo'))add(['mo',250,-1,'film',148]);
  if(mp('showreel')===1&&alive('mo')&&MOROOMS.includes(room))add(['mo',22,1,'film',150]);}
 /* the lunch thief and his brother */
 if(!done('lunchthief')){
  if(room==='canteen'&&per===4&&mp('lunchthief')===0&&alive('hunter'))add(['hunter',120,1,null,146]);
  if(room==='corridor'&&FREE.includes(per)&&mp('lunchthief')===1&&alive('brock')&&D.f.brockAfter!==cal()+':'+per)add(['brock',180,-1,'cross',148]);}
 return r}}
const cal=()=>typeof window.cal==='function'?window.cal():D.day;

/* ================= THE PIT CREW ================= */
mission('pitcrew',{name:'The Pit Crew',icon:'👊',who:['milo'],goal:'Milo is getting picked on by three Year 11s. Find Trent, Gage and Kolby and punish them however you want.',
 blurb:'Trent, Gage and Kolby call themselves the Pit Crew. They don’t have a pit. They have a Year 9 named Milo, and they’ve had him since September.',
 parts:['Hear Milo out','Deal with Trent (cafeteria)','Deal with Gage (boys’ bathroom)','Deal with Kolby (field)','Tell Milo'],
 tips:['Main Corridor, before school, break or lunch. The Year 9 with the black eye.','Break or lunch, cafeteria. Walk up and press E.','Any free time, boys’ bathroom.','Break or lunch, the field.','Main Corridor again.'],
 variants:{clean:'Nobody died',bloody:'Nobody’s left'}});

hook({mis:'pitcrew',period:FREE,room:'corridor',who:'milo',label:'“Who did that to your eye?”',look:{pose:'cover',ex:'sad'},cond:()=>mp('pitcrew')===0,run:async()=>{
 face('you','milo');face('milo','you');A.milo.pose=null;
 await beat('THE PIT CREW','PART ONE · MILO');
 await say('milo','(not looking up) Nobody. A door. A door did it.','sad');
 await say('milo','…Okay, the door’s name is Trent. And Gage. And Kolby. They take my lunch money, they take my lunch, they took my SHOES once. I walked home in socks. It was raining.','sad');
 await say('milo','Trent’s in the cafeteria at break and lunch. Gage hangs out in the boys’ bathroom. Kolby’s on the field. They’re always doing it to some other kid too.','sad');
 await say('milo','I don’t care what you do to them. I mean that. I’ve thought about it a lot. I have a notebook.','cold');
 part('pitcrew',1);await N('Find them. Walk up. Press E. Whatever happens next is up to you.');return 'stay';
}});

const BLINES={trent:['(to the Year 9 next to him) Bro, the tax is a dollar. You know the tax. Oh look, someone else wants to pay the tax.','angry'],
 gage:['(the Year 9 behind him is crying) Bathroom’s got a cover charge now. Oh, you wanna pay too?','smirk'],
 kolby:['(the Year 9 next to him is shaking) He’s my caddy now. You want a caddy too? I can get another one.','smirk']};
for(const [b,v] of Object.entries(BULLY)){
 hook({mis:'pitcrew',period:v.per,room:v.room,who:b,label:'Punish '+K[b].n,look:{pose:'cross',ex:'smirk'},cond:()=>mp('pitcrew')>=1&&!(pc()&v.bit)&&alive(b),run:async()=>{
  const res=await punishTarget(b,{title:K[b].n+' (Pit Crew)',line:BLINES[b][0],ex:BLINES[b][1],fight:.3,leave:'Not yet.'});
  if(res.left)return 'stay';
  D.f.pit=pc()|v.bit;if(res.killed)D.f.pitKills=(D.f.pitKills||0)+1;save();
  const f=v.frosh;if(A[f]){A[f].pose=null;A[f].ex=res.killed?'scared':'happy';face(f,'you');
   await say(f,res.killed?'(backing away) …thank you? THANK you? Is that what I— okay. Okay bye.':pick(['(wiping their nose) …Thanks. Nobody’s ever done that.','You’re like a superhero. A weird one. Thanks.']),res.killed?'scared':'happy');
   walk(f,A[f].x<160?-24:344,res.killed?120:70).then(()=>{if(A[f])remove(f)})}
  const n=[1,2,4].filter(x=>D.f.pit&x).length;
  part('pitcrew',1+n);
  if(n===3)await N('That’s the whole Pit Crew. Go tell Milo.');
  return 'stay'}});
}
hook({mis:'pitcrew',period:FREE,room:'corridor',who:'milo',label:'“It’s done. All three.”',look:{pose:'cover',ex:'sad'},cond:()=>mp('pitcrew')>=4&&pc()===7,run:async()=>{
 face('you','milo');face('milo','you');A.milo.pose=null;const k=D.f.pitKills||0;
 await beat('THE PIT CREW','PART FIVE · MILO');
 if(k>=3){await say('milo','(very quiet) I heard. Everybody heard. There’s a vigil on Thursday. I’m… I’m gonna go. I’m gonna bring a candle and I’m gonna smile the whole time.','cold');
  await say('milo','Here. It’s everything they took off me since September. I kept a list. I took it back off their… you know. Off them.','cold');
  D.money=(D.money||0)+12;updateLoc();await complete('pitcrew','bloody')}
 else{await say('milo',k?'Some of them aren’t coming back, huh. That’s… yeah. I’m okay with that. That’s a weird thing to find out about yourself.':'Trent cried. TRENT. I saw it. I’m gonna see it every night before I go to sleep. Thank you.','happy');
  await say('milo','Here. It’s my lunch money. All of it. For the first time this year, I get to give it to someone on purpose.','happy');
  D.money=(D.money||0)+8;updateLoc();await complete('pitcrew',k?'bloody':'clean')}
 if(typeof repAdd==='function')repAdd('feared',2,'Pit Crew');
 return 'stay'}});

/* ================= MO’S SHOWREEL ================= */
mission('showreel',{name:'Mo’s Showreel',icon:'🎥',who:['mo'],goal:'Mo needs footage for his channel. Do five DIFFERENT punish moves on anyone while he films, then come back for the edit.',
 blurb:'Mo has 41 subscribers. Mo wants 41,000. Mo has a theory: the algorithm loves violence, and you love violence, and Mo loves the algorithm.',
 parts:['Meet Mo','Five different moves on camera','Watch the edit'],
 tips:['Front Hall, before school, break or lunch. The kid filming the ceiling.','Mo follows you around and films. Walk up to any kid, press E. Each different move counts once.','Find Mo (he’s filming at the edge of the room) and press E.'],
 variants:{viral:'Two million views'}});
hook({mis:'showreel',period:FREE,room:'hallb',who:'mo',label:'“What are you filming?”',look:{pose:'film',ex:'smirk'},cond:()=>mp('showreel')===0,run:async()=>{
 face('mo','you');await beat('MO’S SHOWREEL','PART ONE · CONTENT');
 await say('mo','Nothing. That’s the problem. Forty-one subscribers. My mom is three of them. She made accounts.','sad');
 await say('mo','But I SAW you. Earlier. With the kid. That was CONTENT. That was a thumbnail.','smirk');
 await say('mo','Here’s the deal. I follow you around. You do five different things to five different people. Variety. The algorithm hates repeats. I cut it together. We split the ad money fifty-fifty.','smirk');
 await say('mo','There won’t be ad money. Nobody can monetise this. But the VIEWS, bro.','smirk');
 part('showreel',1);D.f.reel=[];save();await N('Mo will be filming at the edge of whatever hall you’re in. Walk up to any kid and press E. Five DIFFERENT moves.');return 'stay';
}});
ON_PUNISH.push(async(id,res)=>{
 if(mp('showreel')!==1||done('showreel')||!res.move)return;
 if(!A.mo){return}
 D.f.reel=D.f.reel||[];if(D.f.reel.includes(res.move)){bubble('mo','already got that one bro');return}
 D.f.reel.push(res.move);save();const n=D.f.reel.length;
 bubble('mo',n>=5?'THAT’S A WRAP':pick(['GOT IT','oh that’s the thumbnail','CONTENT','do it again but different','the algorithm is WEEPING']));
 toast('🎥 Mo’s Showreel: '+Math.min(n,5)+'/5 moves on camera');
 if(n>=5){part('showreel',2);updateLoc()}
});
function bubble(id,t){try{if(A[id]&&typeof bubbles!=='undefined')bubbles.push({id,txt:t,t:2.6})}catch(e){}}
const MOROOMS=['corridor','hallb','wing_sci','wing_sports','wing_arts','upper','canteen','field','toilets','bus','courtyard','walkway','gym'];
const moEdit={run:async()=>{
 face('mo','you');await beat('MO’S SHOWREEL','PART THREE · THE EDIT');
 const r=D.f.reel||[];
 await say('mo','Okay. Okay okay okay. Watch. I put music on it. It’s the Benny Hill music. It’s ALWAYS the Benny Hill music.','smirk');
 await N('Mo holds up the phone. It’s you. '+r.slice(0,5).map(x=>x.replace(/\.$/,'').toLowerCase()).join(', then ')+'. In slow motion. With the music. Somebody in the background is screaming in perfect time with it.');
 await say('mo','I posted it during first period. Look at the number. LOOK AT THE NUMBER.','shock');
 await N('2,041,388 views. 14,000 comments. The top one is “who is this kid and are they ok”. The second one is “no”.');
 D.money=(D.money||0)+10;updateLoc();if(typeof repAdd==='function')repAdd('feared',2,'Showreel');
 await say('mo','A brand reached out. An energy drink. They want you to do it again but holding the can.','smirk');
 await complete('showreel','viral');return 'stay';
}};
for(const rm of MOROOMS)hook(Object.assign({mis:'showreel',period:[0,1,2,3,4,5,6,7],room:rm,who:'mo',label:'“Show me the edit.”',look:{pose:'film',ex:'smirk'},cond:()=>mp('showreel')>=2&&!done('showreel')},moEdit));

/* ================= THE LUNCH THIEF ================= */
mission('lunchthief',{name:'The Lunch Thief',icon:'🥪',who:['hunter'],goal:'Somebody’s been eating your lunch. It’s Hunter, in the cafeteria. Deal with him at lunch, then deal with whoever comes looking for you after.',
 blurb:'Every day this week your lunch has been gone by 12:20. Somebody in the cafeteria is eating well.',
 parts:['Catch Hunter at lunch','Deal with his big brother'],
 tips:['Lunch, cafeteria. He’s the one eating your sandwich.','Next free period (or tomorrow), Main Corridor. He’s big. Walk up and press E.'],
 variants:{both:'Neither of them',brother:'The brother learned'}});
hook({mis:'lunchthief',period:4,room:'canteen',who:'hunter',label:'“Is that MY lunch?”',noWalkUp:1,look:{ex:'smirk'},cond:()=>mp('lunchthief')===0&&alive('hunter'),run:async()=>{
 await beat('THE LUNCH THIEF','PART ONE · HUNTER');
 await N('Hunter is eating your sandwich. You know it’s yours. It’s cut diagonally. Your mom is the only person alive who still does that.');
 const res=await punishTarget('hunter',{title:'Hunter (lunch thief)',line:'(mouth full) Oh hey. It’s really good. Is that mustard homemade? Tell your mom it’s really good.',ex:'smirk',fight:.1,leave:'Let him finish. Walk away.'});
 if(res.left)return 'stay';
 D.f.lunchKilled=res.killed?1:0;D.f.brockAfter=cal()+':'+D.period;part('lunchthief',1);save();
 await N(res.killed?'The sandwich falls out of his hand. You pick it up. It’s still good, actually. Somebody in the cafeteria says “his BROTHER is gonna—” and then stops.':'Somebody at the next table whispers: “that’s Brock’s little brother.” Everybody at the table nods. Nobody explains who Brock is. You’re going to find out.');
 return 'stay';
}});
hook({mis:'lunchthief',period:FREE,room:'corridor',who:'brock',label:'Brock is waiting for you',noWalkUp:1,look:{pose:'cross',ex:'angry'},cond:()=>mp('lunchthief')===1&&alive('brock'),run:async()=>{
 await beat('THE LUNCH THIEF','PART TWO · BROCK');
 await N('Brock is six-foot-four. Brock is, according to the school, sixteen. Nobody believes the school.');
 await say('brock',D.f.lunchKilled?'(very calm, cracking his knuckles) You know what you did. My mom had to pick out a casket. We got the one with the cup holder. He’d have liked that.':'(cracking his knuckles) You touched my little brother. Over a SANDWICH. He’s got a fragile stomach. He has to eat other people’s food. It’s a medical thing.','angry');
 /* he swings first */
 if(typeof axLunge==='function'){await axLunge('brock','you',{pose:'punch',hit:{blood:8,kb:10,stop:.14}});A.you.hurt=Math.max(A.you.hurt||0,1)}
 const res=await punishTarget('brock',{title:'Brock (the big brother)',line:'That’s one. Go on. You get one back. Then I’m done being nice.',ex:'angry',fight:.45,leave:'Run.'});
 if(res.left||res.escaped){if(typeof axLunge==='function')await axLunge('brock','you',{pose:'punch',hit:{blood:14,kb:16,teeth:1,stop:.16}});A.you.hurt=2;
  await N('You run. He catches you anyway, once, on the back of the head, like a door closing. He’ll be here again next time.');D.f.brockAfter=cal()+':'+D.period;save();return 'stay'}
 const both=D.f.lunchKilled&&res.killed;
 await N(res.killed?(both?'Two brothers, one week. The cafeteria puts up a sign: PLEASE DO NOT EAT OTHER STUDENTS’ LUNCHES. It is the most effective sign in the school’s history.':'Brock goes down like a building. Hunter, somewhere, eats his own lunch for the first time in his life.'):'Brock stays down. From the floor, very quietly: “…the mustard really was good though.”');
 D.money=(D.money||0)+6;updateLoc();if(typeof repAdd==='function')repAdd('feared',2,'Brock');
 await complete('lunchthief',both?'both':'brother');return 'stay';
}});

/* gossip */
{const _mg=window.MOREGOSSIP;window.MOREGOSSIP=function(){const g=_mg?_mg():[];
 if(D&&D.done){if(D.done.pitcrew)g.push('the Pit Crew’s gone','milo’s been smiling all week. it’s scary','somebody got Trent. TRENT');
  if(D.done.showreel)g.push('have you seen the video. THE video','2 million views bro','mo thinks he’s famous now');
  if(D.done.lunchthief)g.push('nobody’s stealing lunches anymore. like at ALL','did you hear about brock')}
 return g}}
}
