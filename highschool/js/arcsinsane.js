'use strict';
/* =====================================================================
   ROMANCES AND MAIN QUESTS, MADE INSANE (the Intrusive Thoughts standard)
     THE FIRST FIGHT (full)  Sean doesn't hide in the library: he climbs the
                             water tower on the roof with a tin of red paint
                             to write STELLA across it. Hold the ladder in the
                             wind (mash), Coach on the megaphone below, Stella
                             comes up the hatch. It says STELA. She loves it.
     STEP ELEVEN (full)      after "meet the family", Darren takes Hasan to
                             the basement and straps him into a lie detector
                             he built from a toaster. You work the needle.
     HEAD CASE (both)        Mr. Adam is on the roof edge throwing the
                             inspection files into the wind. Catch the files
                             (throw game), then grab his tie as he slips.
     CLASS OF '87 (both)     Ollie's library goes poltergeist: books leave
                             the shelves, a shelf comes down, and his lost
                             book flies away from you. Chase it.
   Each keeps the chapter's original scene/payoff.
   ===================================================================== */
{
const alive=k=>K[k]&&!(D.dead||{})[k];
const hookBy=f=>HOOKS.find(f)||SPOTS.find(f);
const FX={paint:0,files:[],books:[],shelf:0,needle:.5,spark:0,poly:false};
DEATHS.roofedge={name:'The Roof Edge',desc:'You let go of the tie. Then the tie let go of you.',hint:'Hold on to Mr. Adam.'};

/* ---------- the roof: paint on the tower, files in the wind ---------- */
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);
 if(ROOM==='roof'&&FX.paint>0){const s='STELA'.slice(0,Math.ceil(FX.paint*5));for(let i=0;i<s.length;i++)px(s[i],260+i*6,52,'#d02030');if(FX.paint<1)R(258,60,30,1,'rgba(208,32,48,.5)')}
 if(ROOM==='roof'&&FX.ladder){R(291,60,2,92,'#8a8a92');R(297,60,2,92,'#8a8a92');for(let y=64;y<150;y+=8)R(291,y,8,1,'#8a8a92')}
 for(const f of FX.files){R(Math.round(f.x),Math.round(f.y),6,8,'#f4f0e6');R(Math.round(f.x)+1,Math.round(f.y)+2,4,1,'#8a8a8a')}
 for(const b of FX.books){R(Math.round(b.x),Math.round(b.y),7,5,b.c);R(Math.round(b.x),Math.round(b.y),7,1,'#fff')}
 if(FX.shelf>0){g.save();g.translate(200,150);g.rotate(-FX.shelf*1.4);R(-4,-80,10,80,'#5a3a26');for(let i=0;i<5;i++)R(-3,-76+i*15,8,10,['#a03030','#3050a0','#c8a030','#3a8a4a'][i%4]);g.restore()}
 if(FX.poly){R(110,20,100,40,'rgba(20,14,10,.9)');R(112,22,96,36,'#e8e0c8');for(let i=0;i<96;i++){const v=Math.sin(i*.4+T*8)*(1+FX.spark*10)*Math.random();R(112+i,40+Math.round(v*(FX.needle>.5?6:2)),1,1,'#1a1a1a')}pxc('DARRENTECH LIE DETECTOR v1',160,24,'#a03030');if(FX.spark>0)R(150+Math.random()*20,60,2,2,'#ffd27a')}}}
{const _hu=HOOK.update;HOOK.update=(dt,rdt)=>{_hu&&_hu(dt,rdt);const s=rdt||dt||.016;
 for(const f of FX.files){f.x+=f.vx*s;f.y+=f.vy*s;f.vy+=Math.sin(T*3+f.x)*20*s}FX.files=FX.files.filter(f=>f.x<340&&f.y>-20);
 for(const b of FX.books){b.x+=b.vx*s;b.y+=b.vy*s;b.vy+=60*s;if(b.y>150){b.y=150;b.vy*=-.4;b.vx*=.6}}if(FX.books.length>40)FX.books.splice(0,10);
 FX.spark=Math.max(0,FX.spark-s)}}

/* ---------- THE FIRST FIGHT: the water tower ---------- */
{const h=hookBy(h=>String(h.run).includes("part('firstfight',1)"));if(h){const o=h.run;h.run=async function(){if(TEST)return o.apply(this,arguments);
 scene('library',{you:[170,1,{y:154}]},true);
 if(alive('kayden')){put('kayden',-14,1,{y:150});await walk('kayden',140,150);await say('kayden','(out of breath) SEAN. Roof. WATER TOWER. He’s got PAINT. Red. A whole tin.','shock')}
 else await N('Sean’s chair is empty. On it: a note in his handwriting. “GONE UP. DON’T FOLLOW. (FOLLOW.)”');
 scene('roof',{you:[230,1,{y:154}],sean:[272,1,{y:66,ex:'cry',hold:'brush'}]},true);cue('fight',true);FX.ladder=1;
 await N('Sean is on top of the water tower. Thirty feet up. One hand on the railing, one hand on a paintbrush, and the wind is trying to take both.');
 await say('sean','(screaming into the wind) SHE SAID I’M ONLY FUNNY ON THE PHONE. WELL, IS THIS FUNNY? IS THIS ON THE PHONE?','cry');
 await walk('you',296,80);face('you',-1);pose('you','grab');
 if(alive('coach')){await say('coach','(over the megaphone, from the field far below) GET DOWN OFF MY TOWER. THAT TOWER IS FOR WATER. YOU ARE NOT WATER.','yell')}
 for(let i=0;i<3;i++){shake(.8+i*.3);SFX.whoosh&&SFX.whoosh();
  const ok=await mash(['HOLD THE LADDER','HOLD IT','HOLD IT HOLD IT HOLD IT'][i],{need:14+i*3,time:3,info:'The wind is pulling the ladder off the tank. MASH!'});
  FX.paint=Math.min(1,FX.paint+.34);
  if(!ok){A.you.pose='lie';SFX.thud&&SFX.thud();await N('The ladder bucks. You go down hard on the gravel. Sean hangs on by one arm for a very long second.');A.you.pose=null;pose('you','grab');A.you.hurt=Math.min(3,(A.you.hurt||0)+1)}}
 pose('you',null);FX.paint=1;
 if(alive('stella')){put('stella',22,1,{y:150,ex:'shock'});await walk('stella',200,120);
  await say('stella','(looking up) …Sean.','shock');
  await say('sean','(paint all down his arm) I WANTED YOU TO SEE IT FROM THE BUS.','cry');
  await say('stella','You spelled it wrong.','smirk');
  await say('sean','(looking at it for the first time) …There’s two L’s?','scared');
  await say('stella','(laughing so hard she snorts) Get DOWN, you absolute idiot.','laugh');
  await N('She snorted. He heard it. He comes down the ladder so fast he misses the last four rungs.');
  A.sean.y=150;A.sean.x=280;await walk('sean',212,90);pose('sean','hug');pose('stella','hug');await wait(TEST?0:900);pose('sean',null);pose('stella',null)}
 FX.ladder=0;
 if(alive('coach'))await N('It stays up there for the rest of the two weeks. STELA. Coach tries to paint over it twice and runs out of white.');
 D.f.ff1=1;D.f.ffDone1=1;part('firstfight',1);return 'stay'}}}

/* ---------- STEP ELEVEN: the lie detector ---------- */
ROOMS.basement={name:'Darren’s Basement',music:'evil',bg(){
 R(0,0,W,112,'#4a4a52');for(let i=0;i<W;i+=22)for(let j=0;j<112;j+=11)R(i+((j/11)%2)*11,j,21,10,'rgba(0,0,0,.08)');
 R(20,20,80,50,'#e8e0c8');px('STEPS 1-12',30,26,'#2a2a3a');for(let i=0;i<9;i++)R(28,36+i*3,60,1,'#8a8a9a');R(30,60,8,8,'#c8a030');
 R(230,30,60,40,'#3a3a44');R(234,34,52,32,'#1a2a3a');for(let i=0;i<5;i++)R(238,38+i*5,30+(i%3)*8,2,'#3ac8f0');
 R(0,112,W,68,'#5a5a5e');R(140,120,40,30,'#8a6a4a');R(146,108,28,12,'#c8c8d0');R(150,110,8,6,'#1a1a1a');
 R(120,140,80,4,'#2a2a2a');for(let i=0;i<6;i++)R(126+i*12,144,2,10,'#3a3a3a');
 if(Math.sin(T*2)>0)R(156,22,4,4,'#fff8c0')}};
if(typeof LIGHT!=='undefined')LIGHT.basement={amb:.55,tint:[60,40,30],src:[[158,24,110,.45,[255,240,200]]]};
const POLY=[
 ['Is your name Hasan?','Yes.',false],
 ['Did you think about me during the swim meet?','No. Yes. I mean— the swim meet was very wet.',true],
 ['Have you ever written my name in a notebook and then eaten the page?','I’m not answering that.',true],
 ['Do you know what step twelve is?','No.',false],
 ['Are you scared of me?','(very small) …A little.',true]];
{const h=hookBy(h=>h.mis==='stepeleven'&&/Wait for the cab/.test(h.label||''));if(h){const o=h.run;h.run=async function(){const r=await o.apply(this,arguments);if(TEST||!alive('darren')||!alive('hasan'))return r;
 scene('basement',{hasan:[160,1,{y:150,pose:'sit',ex:'scared'}],darren:[210,-1,{y:150,ex:'happy',hold:'clipboard'}],you:[80,1,{y:156}]},true);cue('evil',true);
 await N('After dinner, Darren takes Hasan down to the basement. You were not invited. You’re here anyway.');
 await say('darren','Step ten point five. The DarrenTech lie detector. I built it from a toaster and my dad’s old heart monitor. It is ninety percent accurate. The other ten percent is fire.','happy');
 await say('darren','(to you) You’re on the needle. If it jumps, you tell me. Honestly. Hasan’s happiness depends on it. So does mine. So does the house.','cold');
 FX.poly=true;let lies=0,covered=0;
 for(const [q,a,lie] of POLY){await say('darren',q,'cold');await say('hasan',a,lie?'blush':'scared');FX.needle=lie?1:0;if(lie){FX.spark=1;SFX.crunch&&SFX.crunch();shake(.4)}
  const c=await choose(['“Truth.”','“Lie.”'],'THE NEEDLE');
  if(lie){lies++;if(c===0){covered++;await say('darren','(narrowing his eyes at the smoking toaster) …Interesting.','cold')}else await say('darren','I KNEW IT.','happy')}
  else if(c===1)await say('hasan','(betrayed) I SAID MY OWN NAME. HOW IS THAT A LIE.','angry')}
 FX.poly=false;SFX.fire&&SFX.fire();flash('#ffb050',.5);prop({t:'fire',x:160,y:112,w:10,n:10,layer:20});prop({t:'smoke',x:160,y:96});shake(1);
 await N('The toaster catches fire. Darren puts it out with a laminated copy of step eleven. It doesn’t work. He puts it out with a second, thicker copy.');
 await say('darren',covered>=2?'(smoke everywhere, very calm) The machine is broken. You covered for him. That’s loyalty. Step eleven: loyalty. Write it down.':'(smoke everywhere, very calm) The machine says he’s scared of me. That’s fine. That’s actually step eleven. Fear and respect. Write it down.','happy');
 await say('hasan','(coughing) Can we please go upstairs and have ice cream like normal people.','cry');
 D.f.polyCovered=covered;return r}}}

/* ---------- HEAD CASE: the roof edge ---------- */
{const h=hookBy(h=>h.mis==='headcase'&&/Ask Mr\. Adam if he’s okay/.test(h.label||''));if(h){const o=h.run;h.run=async function(){if(TEST||!alive('adam'))return o.apply(this,arguments);
 scene('roof',{you:[60,1,{y:154}],adam:[300,-1,{y:146,ex:'cry',hold:'paper'}]},true);cue('tension',true);
 await N('Mr. Adam is standing on the very edge of the roof in his socks. He’s holding the inspection file. He’s feeding it to the wind one page at a time.');
 await say('adam','(not turning round) Page forty. “Principal shows signs of strain.” STRAIN. Gerald Adam does not STRAIN.','cry');
 for(let i=0;i<8;i++)FX.files.push({x:290+Math.random()*10,y:120+Math.random()*20,vx:-40-Math.random()*30,vy:-20-Math.random()*20});
 const caught=await vgThrow('SNATCH THE PAGES OUT OF THE AIR');
 await N(caught?'You catch half of it. Somewhere over the parking lot, page forty is still going.':'The pages go everywhere. One of them sticks to Coach’s windshield three floors down.');
 await walk('you',270,70);face('you',1);
 await say('you','Sir. Sir. Step back. Please.');
 await say('adam','(turning, and his heel goes over the edge) Oh. Oh, that’s—','shock');
 A.adam.y=150;A.adam.pose='hurt';shake(1);SFX.whoosh&&SFX.whoosh();pose('you','grab');
 const held=await mash('GRAB HIS TIE',{need:20,time:3,info:'He’s going over. MASH!'});
 if(!held){await N('The tie slides through your fingers. Then it doesn’t. You go with it.');await die('roofedge')}
 await N('You get the tie. You pull. Two hundred pounds of principal comes back over the edge and lands on you in the gravel.');
 A.adam.pose='lie';pose('you',null);await wait(TEST?0:500);A.adam.pose='sit';
 await say('adam','(lying in the gravel, looking at the sky, very calm) …That’s a Windsor knot. My wife tied it. Twenty-two years. It held.','sad');
 FX.files=[];
 return o.apply(this,arguments)}}}

/* ---------- CLASS OF '87: the library turns on you ---------- */
{const h=hookBy(h=>/Give Ollie his book back/.test(h.label||''));if(h){const o=h.run;h.run=async function(){if(TEST)return o.apply(this,arguments);
 scene('library',{you:[40,1,{y:156}]},true);cue('evil',true);
 await N('The library is empty. Every light is on. Then every light is off, one by one, from the far end towards you.');
 for(let i=0;i<16;i++){FX.books.push({x:60+Math.random()*220,y:60+Math.random()*40,vx:(Math.random()-.5)*160,vy:-40-Math.random()*60,c:['#a03030','#3050a0','#c8a030','#3a8a4a'][i%4]});if(i%4===0){SFX.whoosh&&SFX.whoosh();shake(.3)}await wait(TEST?0:60)}
 await N('The books leave the shelves. Not falling. Leaving. Like birds that heard something.');
 for(let i=0;i<10;i++){FX.shelf=Math.min(1,FX.shelf+.1);await wait(TEST?0:40)}SFX.thud&&SFX.thud();shake(1.6);
 const dodge=await mash('ROLL OUT OF THE WAY',{need:12,time:2,info:'The shelf is coming down. MASH!'});
 if(!dodge){A.you.hurt=Math.min(3,(A.you.hurt||0)+1);A.you.ex='hurt';await N('It clips your shoulder on the way down. Encyclopedias, A to M, all over you.')}
 await N('One book is still in the air. Small, blue, a sixth-grade library card in the back. It’s flying away from you, slowly, like it wants you to follow.');
 const got=A.ollie?await vgChase('ollie','OLLIE’S BOOK'):await mash('CATCH THE BOOK',{need:16,time:4,info:'It’s getting away. MASH!'});
 if(!got)await N('It leads you round the shelves three times and then drops into your hands, like it was only testing you.');
 FX.books=[];FX.shelf=0;
 return o.apply(this,arguments)}}}
}
