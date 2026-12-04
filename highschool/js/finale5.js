'use strict';
/* =====================================================================
   HIGHSCHOOL — THE LAST INSPECTION (the main ending, rebuilt)
   Not a trial. Not a meeting. A war, under the school, with everyone
   you ever helped. Everything you did over two weeks comes back:
   PAY() is the ledger. Every payoff is a moment on screen, and most of
   them change a fight. What you never did leaves a gap instead.

   I    THE ASSEMBLY      hallfin    The inspector reads the volunteers.
                                     Your name is on it. The doors lock.
   II   THE ESCAPE        underhall  Mr. Kim's workshop   (the trapdoor)
                          gymfin     Coach's last practice (the alarm)
                          (or Cheek-Clapper drives through the doors)
   III  THE BARRICADE     libfort    Roll call. Mr. Adam at the door.
                                     The truth about 1987. Pick a team.
   IV   THE COLD ROOM     labfin     Mr. Voss and his collection.
   V    THE STAIR         boilerfin  Ms. Sherman's flare. An ambush.
                                     Mr. Adam goes down first.
   VI   THE HEART         heart      What Ms. Shermian really is.
                                     Four stages. Then the hatch.
   VII  SATURDAY, 5:52 AM aftermath  The school burns. Everyone you
                                     earned is on the field.
   Endings: together (everyone holds the hatch — the best), fiveminutes
   (Ms. Sherman stays), burned (you got out, alone, on fire).
   Fights are this game's own: walk to things (finStage), choose, the
   quick games (mash, meter, Simon, lock, throw, race, chase). Wrong
   moves have their own deaths. The action rig (js/actfx.js) animates.
   ===================================================================== */
const F5={paid:[],help:0,team:[],route:null,adam:false};
const ok5=id=>!!(K[id]&&!(window.EDITION_CUT||[]).includes(id)&&!(D&&D.dead&&D.dead[id]));
const dv5=m=>D&&D.done&&D.done[m];
function PAY(tag,h){if(!F5.paid.includes(tag)){F5.paid.push(tag);F5.help+=(h==null?1:h)}}
function b5(id,txt){if(A[id]&&typeof bubbles!=='undefined'&&bubbles.push)bubbles.push({id,txt,t:2.2})}
async function st5(room,items,o){const v=await finStage(room,items.filter(Boolean),o||{});busy=true;setPanel('talk');return v}
async function youDie(death,how){window.NOEXTRAS=0;await die(death)}
const w5=ms=>wait(TEST?0:ms);
const CUT5=()=>window.EDITION_CUT||[];

if(MIS.crew){Object.assign(MIS.crew.variants,{together:'Everyone, together',fiveminutes:'Five minutes',burned:'Burned it down'});
 if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['crew:together']='good';OUTCOME_FIX['crew:fiveminutes']='good';OUTCOME_FIX['crew:burned']='messy'}}
Object.assign(DEATHS,{
 volunteer:{name:'The Volunteer',desc:'You walked up when they called your name. The inspector shook your hand. The trapdoor under the stage has been there since 1962.',hint:'When they call your name, don’t go up.'},
 hallcharge:{name:'Assembly',desc:'You charged an inspector in front of four killers. Coach caught you by the hair before you reached the steps.',hint:'Not him. Not yet. Find a way out first.'},
 sawn:{name:'The Volunteer Is Sawn in Half',desc:'You opened the box while Mr. Kim was still sawing. It turns out the trick is that there is no trick.',hint:'Deal with the magician before the box.'},
 kimswords:{name:'Swallowed',desc:'Mr. Kim does sword swallowing too. He does it to other people.',hint:'Parry. Every sword. In order.'},
 gymrope:{name:'Climb the Rope',desc:'Coach waited until you were halfway up. Then he wrapped the bottom of the rope round your neck and pulled.',hint:'Not the rope.'},
 gymcupboard:{name:'The Equipment Cupboard',desc:'It was already full. Coach found room.',hint:'Never the cupboard.'},
 gymdoor:{name:'Fire Exit',desc:'The fire exit was chained. Coach was a county wrestler. Those two facts met in the middle of you.',hint:'The doors are chained. Use the gym.'},
 coldacid:{name:'Under the Table',desc:'Acid runs downhill. Mr. Voss designed the floor that way on purpose.',hint:'Get it off you. There’s a shower.'},
 scalpel:{name:'Dissection',desc:'Mr. Voss has dissected four hundred frogs and fourteen children. You were not hard.',hint:'Don’t fight him with your hands. The room is full of things that burn.'},
 stairfall:{name:'The Stair',desc:'Forty steps down into the heart. You did all of them at once.',hint:'Hold on. Mash.'},
 eaten:{name:'Fed',desc:'She doesn’t chew. Thirty-nine years and she has never needed to.',hint:'Dodge when she reaches. Watch her arms, not her face.'},
 mouth:{name:'Down the Throat',desc:'The Mouth takes you the same way it took everything else: slowly, and then all at once.',hint:'Hold on. Your friends will hold on to you, if you brought any.'},
 collapse:{name:'Five Minutes Too Long',desc:'Somebody had to hold the hatch. You held it. The heart came down on top of you.',hint:'Hold faster. Or don’t hold it alone.'}});

/* ---------- props for the last act ---------- */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x||0),y=Math.round(p.y||0);
 if(p.t==='sandbag'){R(x,0,1,y-10,'#a8885a');R(x-6,y-12,12,12,'#8a7a5a');R(x-5,y-11,10,2,'#a89a7a');R(x-6,y-4,12,1,'#5a4a3a');return}
 if(p.t==='gymbleach'){for(let r=0;r<6;r++){const yy=70+r*8,xx=x+r*4;R(xx,yy,W-xx+40,3,'#a8743a');R(xx,yy,W-xx+40,1,'#d09a58');R(xx,yy+3,W-xx+40,5,'#3a2614')}R(x-2,70,3,48,'#2a2a30');return}
 if(p.t==='flarebox'){R(x-9,y-14,18,14,'#c02020');R(x-8,y-13,16,12,'#e83a2a');pxc('FLARE',x,y-10,'#fff');R(x-2,y-4,4,2,'#f0d040');return}
 if(p.t==='alarmbox5'){R(x-5,y-10,10,10,'#c01818');R(x-3,y-8,6,6,'#f4f4f4');R(x-1,y-6,2,2,'#c01818');return}
 if(p.t==='hatch5'){R(x-20,y-3,40,6,'#2a2a30');R(x-19,y-2,38,1,'#6a6a72');for(let i=0;i<6;i++)R(x-16+i*6,y-2,1,4,'#1a1a1e');return}
 if(p.t==='jar5'){R(x-4,y-11,9,11,'#1e3a2e');R(x-3,y-10,7,10,'#3a7a5a');R(x-4,y-12,9,1,'#a8a8b0');R(x-3,y-4,7,3,'#f0ece0');pxc(p.label||'',x,y-15,'#f0ece0');return}
 return _dp(p)}}

/* =====================================================================
   I. THE ASSEMBLY
   ===================================================================== */
function sc5(r,c,f){D.room=r;scene(r,c,f);updateLoc&&updateLoc()}
inspectionDay=async function(){
 const c=crew();F5.paid=[];F5.help=0;F5.team=[];F5.route=null;F5.adam=false;F5.goal='Survive the assembly.';
 FIN.on=1;FIN.v5=1;document.body.classList.add('finale');window.NOEXTRAS=1;
 if(typeof CHX!=='undefined')for(const e of Object.values(CHX))if(!e._fin){const cc=e.cond,r=e.run;e.cond=function(){return !FIN.on&&(!cc||cc.apply(this,arguments))};e.run=async function(){if(FIN.on)return 'stay';return r.apply(this,arguments)};e._fin=1}
 D.f.chaos=D.f.chaos||{};for(let pd=0;pd<8;pd++)D.f.chaos['p'+cal()+'_'+pd]=1;if(typeof STARE!=='undefined')STARE.next=T+1e9;if(typeof HEADSHOWN!=='undefined')HEADSHOWN=cal();
 if(typeof SLIDE!=='undefined'){SLIDE.t='';SLIDE.lock=1}
 updateLoc&&updateLoc();
 try{
 await card('THE LAST INSPECTION','WEEK 2 · FRIDAY · 10:40 AM',2600);
 await act1();
 await act2();
 await act3();
 await act4();
 await act5();
 const v=await act6();
 return await act7(v);
 }finally{window.NOEXTRAS=0;if(FIN.v5){FIN.on=0;FIN.v5=0;document.body.classList.remove('finale')}}
};

async function act1(){
 const c=crew(),roles=c.roles||{};
 const cast={kim:[112,1,{y:104}],shermian:[134,1,{y:104,ex:'happy'}],adam:[160,1,{y:104}],insp1:[184,-1,{y:104}],insp2:[206,-1,{y:104}],voss:[228,-1,{y:104}],coach:[248,-1,{y:104,pose:'hips'}],you:[60,1,{y:158}]};
 const kids=['nivaan','david',roles.pa,roles.dis,roles.door].filter((k,i,a)=>k&&ok5(k)&&a.indexOf(k)===i);
 kids.forEach((k,i)=>cast[k]=[84+i*18,i%2?-1:1,{y:154+(i%2)*6}]);
 if(ok5('loach')&&dv5('loach')==='fortyeight')cast.loach=[274,-1,{y:150}];
 sc5('hallfin',cast,true);crowd={n:16,cheer:false,phones:true,front:0,gap:[120,200]};cue('tension',true);
 await N('The whole school is in the Main Hall. Fourteen hundred kids. Two inspectors on the stage. Every teacher who ever hurt anyone, in a line, smiling.');
 await say('adam','(at the lectern, sweating through his shirt) Inspectors, welcome! Welcome to Highgate. Ms. Sherman will now lead us in the school song.','scared');
 await say('shermian','♪ Highgate, Highgate, our light and our home, / no child leaves Highgate, no child walks alone— ♪','happy');
 await N('Fourteen hundred kids mumble it back. They’ve sung it every Friday for two weeks. Every Friday for thirty-nine years, if you count the right way.');
 /* the plan the crew made on Day 11 starts, exactly as planned */
 if(roles.pa&&A[roles.pa]){PAY('role_pa');await walk(roles.pa,30,90);await say(roles.pa,roles.pa==='arjun'?'(grabbing the hall mic off its stand) Testing. Testing. Ms. Sherman, your singing voice sounds like a dial-up modem being strangled.':roles.pa==='nivaan'?'(holding his phone up at the stage) We are LIVE, chat. Forty thousand of you. Say hi to the murderers.':'(grabbing the hall mic) Point of order! As class president I have a motion. The motion is: they killed Tyler Morrison.','smirk')}
 await say('insp1','(smiling, raising one hand, and the hall goes quiet as if he flicked a switch) Thank you. Thank you, young man.','smirk');
 await say('insp1','I’m Inspector Hale. I have inspected Highgate High every year since 1987. And every year, I have rated it “Outstanding”.','smirk');
 await say('insp1','(opening a leather folder) And, as is tradition, I will now read out this year’s inspection volunteers.','happy');
 await say('insp2','(looking at him) …Robert. What volunteers? That’s not in the framework.','shock');
 await say('insp1','Sit down, Grace.','evil');
 SFX.sting&&SFX.sting();for(const t of['shermian','kim','voss','coach'])if(A[t])A[t].ex='evil';
 const names=['Theo Banks','Lily Ahmed','Mateo Ruiz'].filter((n,i)=>ok5(['theo','lily','mateo'][i]));
 await say('insp1','(reading) '+names.join('. ')+(names.length?'. ':'')+'And…','happy');
 await camZoom(A.you.x,A.you.y-20,1.6,600);
 await say('insp1','(looking straight at you, over his glasses) …you.','evil');
 await camZoom();
 SFX.crunch&&SFX.crunch();shake(.6);
 await N('Behind you, very quietly, a chain goes through the handles of the hall doors. Then a padlock. Click.');
 if(roles.door&&A[roles.door]){PAY('role_door');await walk(roles.door,286,140);face(roles.door,-1);
  await say(roles.door,roles.door==='jacob'?'(both hands on the side door, all of him) I said I’d hold the door. I’m holding the door. GO.':roles.door==='marcus'?'(drawing his uncle’s katana in front of fourteen hundred people) I am NOT legally allowed to do this. SIDE DOOR. GO.':'(wedging his whole body into the side door before it shuts) NOT TEACHERS. NOT WIND. NOBODY SHUTS THIS. GO.','angry');
  await N(K[roles.door].n+' is holding the side door open with their body. Kids are pouring out through the gap. Not you. You’re the volunteer. Everyone is looking at you.')}
 if(roles.dis&&A[roles.dis]){PAY('role_dis');await say(roles.dis,roles.dis==='stella'?'(throwing her ball as hard as she can at Coach’s face) FETCH.':roles.dis==='paul'?'(walking up to Mr. Voss, picking him up like a bag of shopping, and walking away with him) Sorry. Sorry. Excuse me.':'(standing on a chair) MS. SHERMAN! Your husband left you for a FRIDGE!','angry');if(A.coach&&roles.dis==='stella')await axImpact('coach',1,{blood:6,kb:4,ex:'angry'});await N('It buys you three seconds. Three seconds is a lot.')}
 if(A.loach){PAY('loach48',2);await say('loach','(standing up from the staff line, mug in hand) Page forty-eight. I read it. All of it. And I am DONE pretending I didn’t.','angry');SFX.smack&&SFX.smack();await N('Ms. Loach throws her mug of Earl Grey into Coach’s face. It’s still boiling. It has been boiling since 1987.');if(A.coach)await axImpact('coach',1,{blood:4,kb:3})}
 F5.goal='Get out of the hall.';updateLoc&&updateLoc();
 /* the choice: where do you go */
 prop({t:'alarmbox5',x:22,y:118,layer:-40});
 const opts=[{x:24,y:154,label:'Smash the fire alarm',short:'ALARM',v:'alarm'},
  {x:112,y:150,label:'The trapdoor by the stage steps',short:'TRAPDOOR',v:'trap'},
  {x:160,y:150,label:'Go up. They called your name.',short:'GO UP',v:'up'},
  {x:204,y:150,label:'Charge Inspector Hale',short:'HALE',v:'hale'}];
 if(c.cheeksIn&&ok5('cheeks'))opts.splice(1,0,{x:290,y:156,label:'The front doors (Cheeks is outside)',short:'DOORS',v:'doors'});
 let v=await st5('hallfin',opts,{banner:'THE DOORS ARE CHAINED',sub:'FIND A WAY OUT',time:roles.dis?24:16,hint:'The doors are chained. Find another way out. Fast.'});
 if(v==null){await N('You freeze. Coach doesn’t.');v='hale'}
 if(v==='up'){await walk('you',160,60);await Promise.all([tw(A.you,{y:106},900)]);await say('insp1','(shaking your hand) Brave. They always are.','happy');
  await say('shermian','(kissing your forehead) Good sweetie. Go on down.','happy');SFX.crunch&&SFX.crunch();A.you.vis=false;await N('The boards open under your feet. You fall a long way, in the dark, towards a glow.');await youDie('volunteer')}
 if(v==='hale'){await walk('you',150,140);await axLunge('coach','you',{pose:'grab',hit:{blood:10,kb:4}});await axDown('you',-1,{blood:12});await N('Coach drags you up the stage steps by your hair, in front of everyone, and hands you to Inspector Hale like a parcel.');kill('you','lie',{pool:40});await youDie('hallcharge')}
 F5.route=v;
 if(v==='alarm'){await walk('you',24,150);pose('you','punch');SFX.glass&&SFX.glass();await w5(200);pose('you',null);
  SFX.bell&&SFX.bell();flash('#ff2020',.3);await N('The alarm screams. The sprinklers come on all at once, over fourteen hundred kids. Everybody runs. You run with them, through the side door, '+(roles.door?'past '+K[roles.door].n+', ':'')+'down the corridor, and into the first door you see.');
  await N('It’s the gym. The lights are on. Somebody is already in here.')}
 if(v==='trap'){await walk('you',112,150);pose('you','crouch');await N('There’s a hatch in the floor by the stage steps. You’ve watched Mr. Kim come out of it at the end of every assembly for two weeks. It isn’t locked. Mr. Kim never locks anything. He wants you to come in.');
  await tw(A.you,{alpha:0},400)}
 if(v==='doors'){PAY('cheeks',2);SFX.crunch&&SFX.crunch();shake(1.8);flash('#ffffff',.5);
  put('clapper',334,-1,{y:152,ex:'yell'});put('cheeks',350,-1,{y:152,hold:'laptop'});await walk('clapper',282,200);
  await N('The hall doors come off their hinges. A 2004 Vauxhall Corsa is in the hall. Cheek-Clapper is standing on the bonnet.');
  await say('clapper','DID SOMEBODY ORDER A CHEEK CLAP.','yell');
  await say('cheeks','(filming everything) Fists of Fair City FIVE. We’re shooting it NOW. Everybody OUT, this is a CLOSED SET.','yell');
  await N('Fourteen hundred kids go out through the hole where the doors used to be. You go with them. The teachers can’t follow: there are too many kids, and every one of them is filming.')}
 if(v==='alarm')await routeCoach();
 else if(v==='trap')await routeKim();
 else await N('Mr. Kim and Coach watch you go. They don’t chase. Coach smiles at you. You will see both of them again before today is over.');
}

/* =====================================================================
   II-A. MR. KIM'S WORKSHOP (under the stage)
   ===================================================================== */
async function routeKim(){
 F5.goal='Get out from under the stage.';updateLoc&&updateLoc();
 const vic=['theo','lily','mateo','priya','devon'].find(ok5)||null;
 sc5('underhall',{you:[30,1,{y:156}]},true);cue('creep',true);
 const box=prop({t:'magicbox',x:170,y:150,open:0});
 await card('UNDER THE STAGE','MR. KIM’S WORKSHOP',1600);
 await N('It smells of dust and greasepaint. Above you, through the boards, fourteen hundred kids are screaming. Down here, it’s very quiet. Somebody is humming.');
 put('kim',260,-1,{y:150,ex:'happy'});A.kim.alpha=0;await tw(A.kim,{alpha:1},700);
 await say('kim','(stepping out from between the clown suits) A volunteer! Coming to ME! Oh, that never happens. They always have to be carried.','happy');
 if(vic){await N('The cabinet in the middle of the room is rocking. There’s someone inside it. You can hear '+K[vic].n+' crying.')}
 await walk('kim',186,60);hold('kim','saw');pose('kim','saw');
 await say('kim','And for my final trick: the girl sawn in half! Or boy. I don’t check.','happy');
 if(dv5('kim')&&ok5('alex')){PAY('alex',2);put('alex',-14,1,{y:160,ex:'angry'});A.alex.k=Object.assign({},A.alex.k||K.alex,{clown:1,ripped:1});await walk('alex',56,140);
  await say('alex','(still in the clown makeup. He never got it all off) HONK. I know every trick he’s got. The swords are real. The saw is real. The chains are real. Pull the CHAIN.','angry');
  await say('kim','(delighted) Alex! My best volunteer! You came back for an encore!','happy')}
 F5.goal='Stop the saw.';updateLoc&&updateLoc();
 const sb=prop({t:'sandbag',x:186,y:20});
 let v=await st5('underhall',[{x:100,y:150,label:'Pull the chain on the post',short:'CHAIN',v:'chain'},{x:236,y:152,label:'Grab a sword from the rack',short:'SWORD',v:'sword'},{x:170,y:156,label:'Open the cabinet',short:'BOX',v:'box'}],{banner:'THE SAW IS GOING IN',sub:'STOP HIM',time:18,hint:'Mr. Kim is sawing the cabinet. Do something.'});
 if(v==null)v='box';
 if(v==='box'){await walk('you',158,120);box.open=1;SFX.squelch&&SFX.squelch();await say('kim','(sawing faster) Ooh, audience participation!','happy');blood(A.you.x,A.you.y-14,60,null,120,A.you.y+2);axGibs(A.you.x,A.you.y-12,10);kill('you','crush',{pool:60,spray:80});await youDie('sawn')}
 if(v==='chain'){await walk('you',100,140);pose('you','reach');await w5(200);SFX.crunch&&SFX.crunch();pose('you','grab');
  await N('The chain goes up into the dark. Something at the top lets go.');
  await tw(sb,{y:A.kim.y},TEST?0:260,'in');shake(2);SFX.crunch&&SFX.crunch();blood(A.kim.x,A.kim.y-8,30,null,90,A.kim.y+2);axGibs(A.kim.x,A.kim.y-6,6,1,'bone');
  pose('kim',null);await axDown('kim',1,{air:0,far:6,ex:'hurt'});hold('kim',null);
  await say('kim','(pinned, both legs under a sandbag, still smiling) Ha! HA. A classic! The old sandbag! Oh, that’s a good one.','happy')}
 if(v==='sword'){await walk('you',236,140);hold('you','sword');await N('Not a prop. It’s heavy and sharp and it has a name scratched on the blade: VOLUNTEER #31.');
  await walk('kim',214,140);hold('kim','sword');face('kim','you');await say('kim','Oh, you want the SWORD trick. I love the sword trick. Watch my hands.','happy');
  const par=await vgSimon(5,'PARRY HIS SWORDS');
  if(!par){await axLunge('kim','you',{pose:'stab',slash:14,hit:{blood:30,gibs:4}});kill('you','lie',{pool:56,spray:50});await youDie('kimswords')}
  for(let i=0;i<3;i++){axSlash(A.kim.x-4,A.kim.y-20,-1,10+i*2);SFX.punch&&SFX.punch();await w5(160)}
  await axLunge('you','kim',{pose:'stab',slash:16,hit:{blood:26,kb:8,gibs:3}});hold('kim',null);
  axGibs(A.kim.x,A.kim.y-18,1,1,'bone');await N('His sword hand comes off at the wrist. It does a little flourish on the way down. Muscle memory.');
  await axDown('kim',1,{blood:16});hold('you',null)}
 /* the volunteer gets out */
 box.open=1;if(vic){put(vic,170,-1,{y:154,ex:'cry'});await N(K[vic].n+' falls out of the cabinet in one piece. Just. There’s a cut all the way round their middle, one millimetre deep.');PAY('vic_'+vic,1);c5save(vic)}
 /* finish it */
 const f=await choose(['Put him in his own cabinet. Finish the trick.','Leave him pinned for whatever’s under the school.'],'MR. KIM IS DOWN');
 if(f===0){await N('He helps. He actually helps. He climbs into the cabinet himself, with his good hand, still smiling, and waves to the audience that isn’t there.');
  hold('you','saw');pose('you','saw');remove('kim');box.open=0;
  const okm=await mash('SAW',{need:20,time:4,info:'Finish the trick. MASH!'});
  for(let i=0;i<6;i++){SFX.squelch&&SFX.squelch();blood(170,138,14,null,100,152);await w5(120)}
  axGibs(170,140,12);pose('you',null);hold('you',null);box.open=.5;
  await N(okm?'The two halves of the cabinet slide apart. Both halves are still smiling. Then neither is.':'It takes longer than a trick should. He laughs the whole way through. Then he doesn’t.');
  P.stats.teacherKills=(P.stats.teacherKills||0)+1;F5.kimDead=1}
 else{await N('You leave him there. Behind you, in the dark, something big shifts under the floor, and Mr. Kim stops laughing for the first time in his life.');F5.kimDead=1;remove('kim')}
 /* the last polaroid */
 await walk('you',200,90);face('you',-1);
 await N('On Mr. Kim’s wall, at the end of the red string, there’s one more polaroid than there should be. Old. 1987. A boy of about eleven in a uniform, holding a sign that says VOLUNTEER.');
 await N('The boy has Mr. Adam’s face.');F5.sawAdam=1;
 await N('A ladder in the corner goes up into a shaft of daylight. It comes out under the library floor.');
}
function c5save(v){const c=crew();c.saved=c.saved||{};c.saved[v]=1;save&&save()}

/* =====================================================================
   II-B. COACH'S LAST PRACTICE (the gym)
   ===================================================================== */
async function routeCoach(){
 F5.goal='Get out of the gym.';updateLoc&&updateLoc();
 const runners=['kid1','kid2','kid3'].filter(k=>K[k]);
 const cast={you:[300,-1,{y:158}],coach:[160,1,{y:150,pose:'hips',ex:'evil'}]};runners.forEach((k,i)=>cast[k]=[40+i*14,1,{y:140+i*8}]);
 sc5('gymfin',cast,true);cue('fight',true);
 await card('THE GYM','COACH’S LAST PRACTICE',1600);
 let beep=true;const loop=async k=>{let d=1;while(beep&&A[k]&&!A[k].dead){A[k].fast=1;await walk(k,d>0?250:40,80);d=-d}};runners.forEach(k=>loop(k));
 await say('coach','(blowing his whistle) BEEP TEST! Nobody stops until I say! Nobody has EVER stopped until I say!','angry');
 await N('Three seventh graders are running the beep test. Their faces are grey. One of them is crying while he runs. He doesn’t stop. You can see why: Coach is holding a javelin.');
 if(runners[0]){await w5(400);beep=false;const k=runners[0];await axDown(k,1,{ex:'dead',blood:0});kill(k,'lie',{pool:10});await N('The smallest one drops. He doesn’t get up. Coach doesn’t look at him.')}
 beep=false;
 await say('coach','(turning round, slowly) Well, well. The volunteer. You’re LATE for practice.','evil');
 for(const k of runners)if(A[k]&&!A[k].dead){walk(k,-30,140).then(()=>remove(k))}
 if((crew().ev||{}).hatchkey&&ok5('jacob')||dv5('jacob')==='rage'&&ok5('jacob')){PAY('jacob',2);put('jacob',334,-1,{y:154,ex:'cold'});await walk('jacob',270,90);
  await say('jacob','(walking straight at Coach, not fast) Hey, Coach. Remember me? You told me I was too soft for contact.','cold');
  await axLunge('jacob','coach',{pose:'headbutt',hit:{blood:16,kb:20,teeth:3}});await axDown('coach',-1,{blood:10});await w5(300);await axUp('coach',{ex:'angry'});
  await N('Coach gets up. Of course he does. But he’s bleeding now, and he’s looking at Jacob, not at you.')}
 const lv=typeof lovers==='function'?lovers():[];
 if(lv.includes('corey')){PAY('corey',2);put('corey',-14,1,{y:150});put('abby',-28,1,{y:150,hold:'guitar'});await Promise.all([walk('corey',40,140),walk('abby',22,140)]);
  await say('corey','(singing, badly, loudly) —AND IF YOU WANT ME YOU KNOW WHERE I’LL BE—','yell');
  await say('coach','NOISE. IN MY. FUCKING. GYM.','angry');await N('Abby hits one chord so loud the floods buzz. Coach turns towards them. That’s your opening.')}
 F5.goal='Beat Coach.';updateLoc&&updateLoc();
 /* round one */
 let v=await st5('gymfin',[{x:22,y:158,label:'The medicine balls',short:'BALLS',v:'balls'},{x:130,y:150,label:'Climb the rope',short:'ROPE',v:'rope'},{x:67,y:146,label:'Hide in the equipment cupboard',short:'CUPBOARD',v:'cup'}],{banner:'COACH IS COMING',sub:'USE THE GYM',time:16,hint:'Coach is coming. Use what’s in the gym.'});
 if(v==null)v='rope';
 if(v==='rope'){await walk('you',130,140);await tw(A.you,{y:110},700);await walk('coach',134,120);pose('coach','grab');await N('Coach waits until you’re halfway up. Then he takes the bottom of the rope and wraps it once round your neck.');SFX.crunch&&SFX.crunch();kill('you','lie',{pool:0});await youDie('gymrope')}
 if(v==='cup'){await walk('you',67,140);A.you.vis=false;SFX.door&&SFX.door();await N('It’s dark in here. It’s very full. Something wet touches your hand. Outside, Coach puts the padlock back on.');await youDie('gymcupboard')}
 await walk('you',30,140);hold('you','medball');
 const hit=await vgThrow('HIT HIM');hold('you',null);
 if(hit){for(let i=0;i<3;i++){SFX.smack&&SFX.smack();await axImpact('coach',1,{blood:10+i*4,kb:6,teeth:i===2?4:0});await w5(120)}
  await N('Three medicine balls. The last one takes four of his teeth. He spits them on the court and laughs.')}
 else{await N('He catches it. One hand. He throws it back.');await axLunge('coach','you',{pose:'throw',reach:60,hit:{blood:12,kb:8}});await axDown('you',-1,{blood:10});await w5(400);await axUp('you')}
 await say('coach','(walking at you, whistle in his teeth) You know what I teach, kid? I teach that when you get knocked down—','evil');
 await axLunge('coach','you',{pose:'grab',hit:{blood:14,kb:16}});await axDown('you',-1,{blood:12,zoom:1.4});
 await say('coach','—you STAY down.','evil');
 await w5(500);await N('You don’t stay down.');await axUp('you',{ex:'angry'});
 /* round two */
 await walk('coach',250,90);face('coach',-1);
 v=await st5('gymfin',[{x:236,y:132,label:'Pull the bleacher release',short:'BLEACHERS',v:'bleach'},{x:26,y:110,label:'Climb the wall bars',short:'BARS',v:'bars'},{x:310,y:158,label:'Run for the fire exit',short:'EXIT',v:'exit'}],{banner:'HE’S BY THE BLEACHERS',sub:'FINISH IT',time:14,hint:'Coach is standing right by the bleachers.'});
 if(v==null)v='exit';
 if(v==='exit'){await walk('you',310,160);await N('The fire exit is chained. You knew that. You turn round. Coach is right there.');await axLunge('coach','you',{pose:'grab',hit:{blood:20,kb:2}});SFX.crunch&&SFX.crunch();kill('you','lie',{pool:46});await youDie('gymdoor')}
 if(v==='bars'){await walk('you',26,140);await tw(A.you,{y:120},500);await walk('coach',32,120);pose('coach','grab');await say('coach','(grabbing your ankle) DOWN.','angry');
  const k=await mash('KICK',{need:20,time:3.4,info:'He has your ankle. MASH!'});
  if(!k){await axDown('you',1,{air:18,blood:20});kill('you','lie',{pool:40});await youDie('stairfall')}
  pose('you','kick');await axImpact('coach',1,{blood:20,teeth:5,kb:4});pose('you',null);await axDown('coach',1,{blood:12});
  await tw(A.you,{y:156},300);await walk('you',A.coach.x+14,120);face('you',-1);pose('you','stomp');for(let i=0;i<4;i++){await w5(220);SFX.crunch&&SFX.crunch();shake(1.4);blood(A.coach.x,A.coach.y-4,14,null,80,A.coach.y+2)}
  kill('coach','crush',{pool:50,spray:60});pose('you',null);axGibs(A.coach.x,A.coach.y-4,8);
  await N('You land on his head with both feet. Then again. Then you keep going until the whistle stops making a noise.')}
 if(v==='bleach'){await walk('you',230,140);const bl=prop({t:'gymbleach',x:330,y:118,layer:-30});pose('you','grab');
  const k=await mash('PULL THE RELEASE',{need:18,time:3.6,info:'It’s rusted. MASH!'});
  if(k){SFX.rumble&&SFX.rumble();await N('The bleachers wake up. Twelve tonnes of wooden seating start rolling out of the wall on their own.');
   await say('coach','(turning, too late) Not my BLEACH—','shock');
   await tw(bl,{x:240},TEST?0:500,'in');shake(2.4);SFX.crunch&&SFX.crunch();blood(A.coach.x,A.coach.y-20,50,-1,140,A.coach.y+2);axGibs(A.coach.x,A.coach.y-20,14,-1);kill('coach','crush',{pool:60,spray:90});
   await N('They fold him into the wall at the speed of a car. The whistle squeaks once, from inside.')}
  else{await N('It won’t move. Coach laughs, walks over, puts his hand on yours, and pulls it for you. “Like THAT, princess.”');await axLunge('you','coach',{pose:'headbutt',hit:{blood:14,kb:10}});await tw(bl,{x:240},500,'in');shake(2);kill('coach','crush',{pool:60,spray:80});axGibs(A.coach.x,A.coach.y-20,12,-1);await N('He forgot to let go. The bleachers don’t care who pulled them.')}}
 P.stats.teacherKills=(P.stats.teacherKills||0)+1;F5.coachDead=1;
 await N('You take the whistle. You blow it. Somewhere in the corridor, the beep test kids finally stop running.');
 if(runners[0]&&ok5('mateo')){PAY('mateo',1)}
 await N('David texts you one word: LIBRARY.');
}

/* =====================================================================
   III. THE BARRICADE (the library)
   ===================================================================== */
async function act2(){
 const c=crew();F5.goal='Get to the library.';updateLoc&&updateLoc();
 const pool=allyPool().filter(k=>ok5(k)&&!['nivaan','david','adam'].includes(k));
 const lv=typeof lovers==='function'?lovers():[];
 const loveIds=lv.flatMap(k=>[LOVE[k].a,LOVE[k].b]).filter(ok5);
 const present=[...new Set(['nivaan','david'].filter(ok5).concat(loveIds).concat(pool))].slice(0,11);
 const cast={you:[60,1,{y:160}]};present.forEach((k,i)=>cast[k]=[96+((i*23)%200),i%2?-1:1,{y:138+((i*7)%24)}]);
 if(ok5('pat'))cast.pat=[20,1,{y:150,hold:'ladle'}];
 sc5('libfort',cast,true);cue('tension',true);
 await card('THE BARRICADE','THE LIBRARY · 11:02 AM',1600);
 await N('Somebody has pushed every bookcase in the library against the doors. The blinds are down. The whole crew is in here. More than the crew.');
 /* roll call: everybody you earned is in this room */
 await say('david','(with the File, now three inches thick) Okay. Okay. Listen. The File is useless.','scared');
 await say('david','Hale IS the inspection. There’s nobody to show it to. Nobody is coming. We were going to prove it. There’s nobody left to prove it to.','cry');
 if(ok5('nivaan'))await say('nivaan','(looking at his phone) Wrong. Sixty thousand people are watching. Nobody’s coming for THEM. They’re coming for US. We just have to do it ourselves.','cold');
 const roll=[];
 if(pool.length)roll.push(pool.slice(0,8).map(k=>K[k].n).join(', ')+'. Everyone you helped, in one room, armed with whatever was in their bag.');
 if(c.pjSafe&&ok5('pauljones')){PAY('paul',2);put('pauljones',300,-1,{y:150});roll.push('Paul Jones is sitting on top of the barricade, drawing the library from above. Nobody is crossed out.')}
 if(dv5('bigscore')&&ok5('kayden')){PAY('kayden',1);put('kayden',280,-1,{y:160});roll.push('Kayden is here with the Highgate Hittaz. All three of them. They brought a cricket bat each.')}
 if(dv5('catfish')&&ok5('kenneth')&&ok5('arjun')){PAY('catfish',1);roll.push('Kenneth and Arjun are sitting together. Arjun is still paying for the catfish. He brought Kenneth a Monster as part of the payment plan.')}
 if(c.saved&&Object.keys(c.saved).length){const s=Object.keys(c.saved).filter(ok5);if(s.length){PAY('saved',s.length);roll.push(s.map(k=>K[k].n).join(', ')+': kids you went and got back. Every one of them came.')}}
 if(ok5('pat')){PAY('pat',1);roll.push('Lunch Lady Pat is guarding the window with her ladle. “Nobody touches my kids. NOBODY.”')}
 if(dv5('tea')==='takeover'){PAY('tea',1);roll.push('You still run @highgate.tea. You post one line: THE LIBRARY. Within a minute, two hundred kids are outside the door with things to throw.')}
 for(const r of roll)await N(r);
 /* the gone: missing posters on the noticeboard */
 const gone=Object.keys(c.gone||{}).filter(k=>K[k]);
 if(gone.length)await N('The MISSING posters on the library noticeboard: '+gone.map(k=>K[k].n).join(', ')+'. You couldn’t get to them. You read every name. You’re going to say them again before today is over.');
 const deadF=['hasan','arjun','david','omer','nivaan','corey','sean','stella','paul','kenneth','jacob','marcus'].filter(k=>K[k]&&!CUT5().includes(k)&&D.dead[k]);
 if(deadF.length)await N('There are empty chairs. '+deadF.map(k=>K[k].n).join(', ')+'. Nobody sits in them.');
 /* the lovers get one moment each */
 for(const k of lv){const l=LOVE[k];if(!A[l.a]||!A[l.b])continue;PAY('love_'+k,1);
  await say(l.a,{corey:'(to Abby, very quiet, not singing) If I die down there, the sketchbook is yours. It was always yours.',sean:'(to Stella) I’m not recording this. I’m just saying it. Don’t leave.',hasan:'(to Darren) Step fifteen is “survive”. I laminated it.'}[k]||'Whatever happens.','sad');
  await say(l.b,{corey:'Shut up. You’re not dying. You owe me a song.',sean:'I’m not going anywhere. I’m going DOWN there. With you.',hasan:'It’s laminated, so it’s binding.'}[k]||'Together.','happy')}
 /* Mr. Adam at the door */
 SFX.door&&SFX.door();shake(.6);await N('Somebody is hammering on the barricade. A man’s voice. Crying.');
 await say('adam','(through the door) PLEASE. Please. It’s Mr. Adam. She’s coming. She knows I— please.','cry');
 if(ok5('nivaan'))await say('nivaan','He signed the sheets. Twenty-two years of “transfers”. He’s one of them.','angry');
 const let_=await choose(['Let Mr. Adam in.','Leave him out there.'],'MR. ADAM IS AT THE DOOR');
 if(let_===1){await N('Nobody moves the bookcase. The hammering stops. Then there’s a sound you will hear for the rest of your life: something wet, being dragged, a long way down the corridor.');D.dead.adam=1;F5.adam=false}
 else{PAY('adam',2);F5.adam=true;put('adam',300,-1,{y:154,ex:'cry'});A.adam.hurt=2;A.adam.bloody=1;await walk('adam',240,80);
  await say('adam','(on his knees in the library, shaking) Thank you. Thank you. I don’t deserve it. I need to tell you something, and then you can throw me out.','cry');
  await say('adam','My name wasn’t always Adam. In 1987 it was Adam too, but I was eleven, and I was in detention. In the boiler room. Friday the thirteenth of March.','cry');
  await say('adam','There were five chairs. Ollie. Raj. Danny. Louise. Me. Miss went for a coffee. The boiler started making a noise. And I ran. I ran up the coal chute and I didn’t tell anyone. I didn’t tell ANYONE.','cry');
  if(F5.sawAdam)await N('The polaroid on Mr. Kim’s wall. The boy with the sign. VOLUNTEER.');
  await say('adam','It isn’t her. The thing in the pink cardigan. It came up out of the boiler at quarter past three and it put her on like a coat. The real Miss Sherman, the old one with the perm, she’s been trying to stop it ever since. She can’t. It needs someone to finish it.','sad');
  await say('adam','Every “transfer” I signed went down there. I told myself if I stopped signing, it would come for me. It came for them instead. I’m going down there today. I know the way. Let me go first.','cold')}
 /* the plan, again, on the whiteboard */
 await say('david','(wiping THE PLAN and writing a new one) One: get the boiler key. Voss has it, in the cold room. Two: get down there. Three—','cold');
 await say('you','Three: burn it.');
 /* pick the team */
 const teamPool=present.filter(k=>A[k]&&k!=='david'&&k!=='nivaan').slice(0,5);
 F5.team=[];
 if(teamPool.length){F5.goal='Pick who comes down with you.';updateLoc&&updateLoc();
  for(let n=0;n<2&&teamPool.some(k=>!F5.team.includes(k));n++){
   const left=teamPool.filter(k=>!F5.team.includes(k)&&A[k]);
   const items=left.map(k=>({x:A[k].x,y:A[k].y,label:'Bring '+K[k].n,short:K[k].n.split(' ')[0].toUpperCase(),v:k,who:k}));
   if(n>0)items.push({x:60,y:160,label:'That’s enough. Go.',short:'GO',v:'go'});
   const v=await st5('libfort',items,{banner:'WHO COMES DOWN WITH YOU',sub:(2-n)+' MORE',hint:'Walk up to who you want next to you.'});
   if(!v||v==='go')break;F5.team.push(v);PAY('team_'+v,1);
   await say(v,pick(['(already standing) Obviously.','I was waiting for you to ask. I was going to be so mad.','Let’s go kill a building.','(cracking their knuckles) Finally.']),'angry')}}
 await say('david','(to everyone else) The rest of us hold the library. Nivaan streams it. Pat feeds it. Nobody comes in. Nobody.','cold');
 SFX.glass&&SFX.glass();await N('The blinds catch the light. Through the slats, in the chem lab window across the quad, Mr. Voss is watching you, and waving.');
}

/* =====================================================================
   IV. THE COLD ROOM
   ===================================================================== */
async function act3(){
 const c=crew();F5.goal='Get the boiler key from Mr. Voss.';updateLoc&&updateLoc();
 const cast={you:[40,1,{y:160}],voss:[240,-1,{y:150,ex:'happy'}]};F5.team.forEach((k,i)=>cast[k]=[20-i*14,1,{y:154+i*4}]);if(F5.adam)cast.adam=[-6,1,{y:150}];
 sc5('labfin',cast,true);cue('creep',true);
 await card('THE COLD ROOM','MR. VOSS’S COLLECTION',1600);
 await N('Behind the chem lab there is a walk-in fridge. Inside the fridge there is a room. Inside the room there are shelves. On the shelves there are jars. Hundreds.');
 const j=prop({t:'jar5',x:200,y:104,label:'YOU'});
 await say('voss','(stroking a jar) Do you know how many I have now? Two hundred and six. Do you know how many I had to throw away? None. I never waste anything.','happy');
 await say('voss','(holding up a jar with your name on it, in his handwriting, dated today) And this one’s yours. Labelled it this morning. Optimist.','evil');
 if(dv5('voss')==='yourjar')await N('You’ve seen that jar before. You knew it was coming. It doesn’t help.');
 if(F5.adam){await N('Next to yours, there’s an old jar, yellow label, 13/3/87: ADAM. It’s empty. It’s been waiting.');await say('adam','(very quiet) He kept a jar for me. For thirty-nine years.','cold')}
 if(ok5('insp2')){PAY('okafor',2);put('insp2',-14,1,{y:156,ex:'angry'});await walk('insp2',70,140);
  await say('insp2','(out of breath, clipboard in one hand, a fire extinguisher in the other) I followed the kids. Robert locked me in a store cupboard. I got out. Mr. Voss, I am closing your department.','angry');
  if(typeof loveOn==='function'&&loveOn('hasan'))await say('insp2','(not looking away from Voss) My son laminated me a forty-page summary of this man. I read all forty pages on the train.','cold')}
 /* round one: the acid */
 hold('voss','flask');await say('voss','(uncorking a flask, and it smokes) Hydrofluoric. It goes in through the skin and eats the bones. You won’t feel it until you can’t feel anything.','happy');
 await axShoot2('voss','you');
 let v=await st5('labfin',[{x:20,y:150,label:'The emergency shower',short:'SHOWER',v:'shower'},{x:160,y:156,label:'Get under the steel table',short:'TABLE',v:'table'},{x:96,y:150,label:'Grab a jar off the shelf and throw it',short:'JAR',v:'jar'}],{banner:'IT’S ON YOUR ARM',sub:'GET IT OFF',time:12,hint:'There’s acid on you. You have seconds.'});
 if(v==null)v='table';
 if(v==='table'){await walk('you',160,140);pose('you','crouch');await N('The floor slopes. Everything runs to the drain under the table. Everything.');A.you.ex='hurt';kill('you','lie',{pool:40});A.you.dead='melt';await youDie('coldacid')}
 if(v==='jar'){await walk('you',96,140);hold('you','jar');const h=await vgThrow('THROW THE JAR');hold('you',null);
  if(h){SFX.glass&&SFX.glass();await axImpact('voss',1,{blood:10,kb:8,ex:'hurt'});await N('Formaldehyde, full in the face. He screams. It’s the first time anyone at Highgate has ever heard Mr. Voss scream.')}
  else await N('It smashes against the shelf behind him. Somebody’s hand bounces off your shoe.');
  await N('Your arm is burning. You run for the shower anyway.')}
 await walk('you',20,150);SFX.splash&&SFX.splash();await N('You pull the ring. Freezing water. The burn turns into a scream turns into a dull red throb. Your sleeve has a hole in it the shape of a hand.');A.you.hurt=2;
 /* round two: the scalpel */
 hold('voss','knife');await walk('voss',150,70);await say('voss','(wiping his face, smiling with half of it) Fine. The old-fashioned way. I did fourteen children with this scalpel before you were born.','evil');
 v=await st5('labfin',[{x:64,y:150,label:'Turn on every gas tap on the bench',short:'GAS',v:'gas'},{x:272,y:150,label:'The fume cupboard (whatever’s bubbling)',short:'FUME',v:'fume'},{x:150,y:156,label:'Go at him with your fists',short:'FISTS',v:'fists'}],{banner:'HE HAS A SCALPEL',sub:'NOT WITH YOUR HANDS',time:14,hint:'Mr. Voss has a scalpel. The room is full of things that burn.'});
 if(v==null)v='fists';
 if(v==='fists'){await walk('you',140,140);await axLunge('you','voss',{hit:{blood:6,kb:2}});await axLunge('voss','you',{pose:'stab',slash:10,hit:{blood:24,gibs:3}});const k=await mash('GET HIS WRIST',{need:26,time:3});if(!k){await axDie('you',{pool:50});await youDie('scalpel')}
  await N('You get his wrist. You bend it the wrong way until the scalpel drops. He pulls a second one out of his top pocket.');v='gas'}
 if(v==='gas'){await walk('you',64,140);for(let i=0;i<4;i++){pose('you','reach');SFX.click&&SFX.click();await w5(160)}pose('you',null);
  await N('Four taps. A hiss. The cold room fills up with the smell of eggs.');
  await say('voss','(sniffing, then going pale) …Don’t you dare. Don’t you DARE. My COLLECTION—','shock');
  await walk('you',40,160);
  const fl=prop({t:'bunsen',x:52,y:96,lit:1});await N('You light the last Bunsen burner on the bench and you run.');
  SFX.fire?SFX.fire():SFX.crunch&&SFX.crunch();flash('#ff8020',.7);shake(2.4);
  for(let i=0;i<5;i++)prop({t:'fire',x:120+i*30,y:150,n:8,w:16,t0:T+i});
  const ff=prop({t:'fire',x:A.voss.x,y:A.voss.y-20,n:10,w:14,t0:T,follow:'voss',dy:-20});
  A.voss.ex='scream';SFX.scream&&SFX.scream();
  for(let i=0;i<4;i++){await walk('voss',A.voss.x+(i%2?40:-50),160);SFX.glass&&SFX.glass();blood(A.voss.x,A.voss.y-30,10,null,80,A.voss.y+2)}
  await N('He runs into his own shelves. The jars come down on him. Two hundred and six of them, one after another, glass and fluid and everything he kept. He burns in the middle of all of it.');
  await axDie('voss',{pool:50,bleed:6})}
 if(v==='fume'){await walk('you',256,140);pose('you','grab');await walk('voss',236,100);
  await N('There’s a tray in the fume cupboard. It’s bubbling. You don’t know what it is. Mr. Voss does: he stops walking.');
  const k=await mash('PUSH HIS FACE IN',{need:22,time:3.4,info:'Get him by the hair. MASH!'});
  if(!k){await axLunge('voss','you',{pose:'stab',hit:{blood:30,gibs:4}});await axDie('you',{pool:50});await youDie('scalpel')}
  SFX.squelch&&SFX.squelch();for(let i=0;i<5;i++){blood(A.voss.x,A.voss.y-26,8,null,40,A.voss.y+2);shake(.6);await w5(160)}
  await N('You hold him there. Whatever is in the tray makes a sound like bacon. When you let go, his face stays in the tray.');kill('voss','lie',{pool:40});A.voss.dead='melt'}
 pose('you',null);P.stats.teacherKills=(P.stats.teacherKills||0)+1;F5.vossDead=1;
 await N('The boiler key is on a lanyard round his neck. Under the lanyard, a key ring: a tiny plastic jar. You take both.');
 if(A.insp2)await say('insp2','(looking at the shelves, writing on her clipboard, very steady) “Inadequate.”','cold');
 for(const k of F5.team)if(A[k]){b5(k,pick(['HOLY SHIT','KEEP GOING','GO GO GO','I’M FINE I’M FINE']));}
}
/* Voss throws the flask: a small reused move */
async function axShoot2(id,at){const a=A[id],b=A[at];if(!a||!b)return;const d=b.x>a.x?1:-1;pose(id,'throw');await w5(220);const p=prop({t:'flask',x:a.x+d*6,y:a.y-26});await Promise.all([tw(p,{x:b.x},TEST?0:300),tw(p,{y:b.y-40},TEST?0:150,'out').then(()=>tw(p,{y:b.y-18},TEST?0:150,'in'))]);removeProp(p);SFX.glass&&SFX.glass();for(let i=0;i<10;i++)parts.push({x:b.x,y:b.y-18,vx:rand(-30,30),vy:rand(-40,0),s:1,c:'#aaff60',life:.5});await axImpact(at,d,{blood:4,kb:4});pose(id,null)}

/* =====================================================================
   V. THE STAIR
   ===================================================================== */
async function act4(){
 const c=crew();F5.goal='Get down the stair.';updateLoc&&updateLoc();
 const cast={you:[300,-1,{y:156}]};F5.team.forEach((k,i)=>cast[k]=[318+i*12,-1,{y:152+i*4}]);if(F5.adam)cast.adam=[282,-1,{y:150}];if(A.insp2)cast.insp2=[290,-1,{y:162}];
 sc5('boilerfin',cast,true);cue('creep',true);
 await card('THE BOILER ROOM','THE STAIR',1600);
 await N('The pool doors, the old hatch, the key. The boiler room is not how you left it on Day 10. The floor has opened. A stair goes down through it, round and round, into a red light that breathes.');
 /* the real Ms. Sherman */
 const sherOk=ok5('sherman');
 if(sherOk){put('sherman',150,-1,{y:150,ex:'sad'});
  await say('sherman','(the old one: perm, glasses, cardigan, tired all the way through) You came. Somebody finally came.','cry');
  if((c.ev||{}).sher87||c.sherKnows){PAY('sher87',1);await say('sherman','You know what I did. I left them. I went for a coffee. Five minutes. I have been five minutes for thirty-nine years.','cry')}
  prop({t:'flarebox',x:120,y:86,layer:-40});
  await say('sherman','(taking something out of an old red box on the wall) There’s one flare. It has been in this box since 1987. I never had the nerve. Under her is forty years of everything she took. It will burn.','cold');
  hold('you','flaregun');PAY('flare',0);await N('She gives you a flare gun. Orange plastic, heavy, one shot. It’s older than your parents.');hold('you',null)}
 else{prop({t:'flarebox',x:120,y:86,layer:-40});await N('On the wall there’s an old red box: FLARE. Padlocked since 1987.');const lk=await vgLock();if(!lk){await N('Your hands are shaking too much. You smash it with the key until it opens.')}await N('One flare gun. One shot.')}
 /* the ambush: whoever you didn't fight comes for you on the stair */
 const amb=['coach','kim'].filter(t=>K[t]&&!(F5[t+'Dead']));
 const dop=K.dopple&&(!dv5('dopple')||dv5('dopple')==='merged'||dv5('dopple')==='fed');
 if(amb.length){const t=amb[0];put(t,-14,1,{y:152,ex:'evil'});await walk(t,60,140);
  await say(t,t==='coach'?'(blocking the way back, bleeding from the ear where Ms. Loach’s mug got him) Nobody leaves the building. DRILL RULES.':'(stepping out of the dark with a fresh sword and a fresh smile) The volunteer! And they brought an AUDIENCE!','evil');
  if(amb.length>1){put(amb[1],-28,1,{y:160,ex:'evil'});await walk(amb[1],36,140);await N('Both of them. Coach and Mr. Kim, between you and the way out.')}
  if(F5.adam){PAY('adam_end',2);
   await say('adam','(stepping in front of you, tie over his shoulder, very calm for the first time in his life) No. Not these ones. You don’t get these ones.','cold');
   await axLunge('adam',t,{pose:'grab',hit:{blood:10,kb:20}});
   await N('Mr. Adam takes '+K[t].n+' round the middle like a rugby player and runs. Not away. At the hole.');
   SFX.scream&&SFX.scream();await Promise.all([tw(A.adam,{x:200,y:140},TEST?0:400),tw(A[t],{x:208,y:140},TEST?0:400)]);
   await say('adam','(over his shoulder, going over the edge) Danny! I’m coming back for you!','happy');
   await Promise.all([tw(A.adam,{alpha:0,y:170},TEST?0:500,'in'),tw(A[t],{alpha:0,y:170},TEST?0:500,'in')]);remove('adam');remove(t);F5[t+'Dead']=1;
   shake(2);flash('#ff4010',.5);await w5(600);await N('A long way down, the red light flares, once. Then it breathes again.');D.dead.adam=1;
   if(amb[1]&&A[amb[1]]){await fightOnStair(amb[1])}}
  else for(const x of amb)await fightOnStair(x)}
 if(dop){put('dopple',180,-1,{y:132,alpha:0});await tw(A.dopple,{alpha:1},800);
  await say('dopple','(halfway up the stair, a second Ms. Shermian, younger, wrong in a way you can’t point at) Sweetie. You’re going the wrong way. Bedtime’s THIS way.','evil');
  await N(dv5('dopple')==='merged'?'There was only one of them, after what you did in the stairwell. This is what was left of the other one.':'You never dealt with the thing in the stairwell. It followed you.');
  const k=await mash('SHOVE IT OFF THE STAIR',{need:22,time:3.4});
  if(!k){await axDown('you',1,{blood:16});await N('It drags you halfway down by the ankle. '+(F5.team[0]?K[F5.team[0]].n+' pulls you back by the hood.':'You claw your way back up, missing a nail.'));if(!F5.team[0])A.you.hurt=3;await axUp('you')}
  await axLunge('you','dopple',{pose:'kick',hit:{blood:14,kb:30}});await Promise.all([tw(A.dopple,{y:180,alpha:0},TEST?0:500,'in')]);remove('dopple');await N('It goes over the rail. It doesn’t scream. It laughs all the way down.')}
 else if(dv5('dopple'))PAY('dopple',1);
 /* down */
 F5.goal='Down.';updateLoc&&updateLoc();
 await N('You go down. '+(F5.team.length?F5.team.map(k=>K[k].n).join(' and ')+' behind you. ':'')+(A.insp2?'Inspector Okafor at the back, with the extinguisher. ':'')+'Forty steps. Then forty more. The walls stop being brick and start being something else.');
 const hold_=await mash('DON’T FALL',{need:16,time:3.6,info:'The stair is wet. Hold on. MASH!'});
 if(!hold_&&!F5.team.length){await axDown('you',1,{air:20,blood:20});kill('you','lie',{pool:44});await youDie('stairfall')}
 if(!hold_)await N('You slip. '+K[F5.team[0]].n+' grabs your collar. Neither of you says anything about it.');
}
async function fightOnStair(t){if(!A[t])return;face('you',t);
 const ok=await meter('DODGE '+K[t].n.toUpperCase(),{speed:1.2,info:'Hit it when they swing.'});
 if(!ok){await axLunge(t,'you',{pose:t==='kim'?'stab':'grab',slash:t==='kim'?12:0,hit:{blood:18,kb:10}});await axDown('you',-1,{blood:12});await w5(300);await axUp('you')}
 else{pose('you','crouch');await w5(200);pose('you',null);await N('You duck. '+K[t].n+' hits the pipe behind you hard enough to dent it.')}
 const tm=F5.team.find(k=>A[k]);
 if(tm){PAY('stair_'+tm,1);await axLunge(tm,t,{pose:'kick',hit:{blood:14,kb:12,teeth:2}})}
 const k=await mash('PUT THEM IN THE HOLE',{need:tm?16:24,time:3.6});
 if(!k){await axLunge(t,'you',{pose:'grab',hit:{blood:20}});kill('you','lie',{pool:44});await youDie('stairfall')}
 await axLunge('you',t,{pose:'punch',hit:{blood:16,kb:24}});await Promise.all([tw(A[t],{x:200,y:140},TEST?0:300),axTw(t,{rot:1.2},300)]);
 await tw(A[t],{alpha:0,y:176},TEST?0:400,'in');remove(t);F5[t+'Dead']=1;P.stats.teacherKills=(P.stats.teacherKills||0)+1;
 await N(K[t].n+' goes into the hole head first. It takes a long time to hear them land.')}

/* =====================================================================
   VI. THE HEART
   ===================================================================== */
async function act5(){
 const c=crew();F5.goal='Kill it.';updateLoc&&updateLoc();
 const cast={you:[40,1,{y:160}],shermian:[220,-1,{y:150,ex:'happy'}],insp1:[176,1,{y:150,pose:'kneel'}]};F5.team.forEach((k,i)=>cast[k]=[18-i*10,1,{y:156+i*4}]);if(ok5('insp2'))cast.insp2=[4,1,{y:166}];
 sc5('heart',cast,true);cue('madness',true);
 await card('BELOW THE BOILER','THE HEART',2200);
 await N('Under the school there is another school. Lockers, desks, bags, bikes, trays, forty years of it, folded into the walls like rock. In the middle there is a mouth. In front of the mouth, four wooden chairs in a row.');
 await say('insp1','(on his knees, facing the mouth, his folder open) Thirty-nine inspections, Miss. Outstanding, every time. I brought you the volunteer.','happy');
 await say('shermian','(stroking his hair) You did, Robert. You always do. And you know what I always say.','happy');
 await say('shermian','Everybody volunteers eventually.','evil');
 /* the change */
 SFX.sting&&SFX.sting();await camZoom(A.shermian.x,A.shermian.y-30,1.7,600);
 const om=prop({t:'othermiss',x:A.shermian.x,y:A.shermian.y,dir:-1,tall:0,jaw:0,arm:0});A.shermian.vis=false;
 await tw(om,{tall:1,jaw:.4},TEST?0:1400,'out');await tw(om,{jaw:1},TEST?0:300);
 await camZoom();
 const hh=prop({t:'head',id:'insp1',x:A.insp1.x,y:A.insp1.y-26,rot:0,layer:6});
 kill('insp1','head',{spray:60,pool:44,bleed:6});SFX.squelch&&SFX.squelch();shake(2);flash('#a00010',.4);for(let i=0;i<3;i++)blood(A.insp1.x,A.insp1.y-24,30,null,120,A.insp1.y+2);
 await Promise.all([tw(hh,{x:om.x-6,y:om.y-62},TEST?0:400,'out')]);removeProp(hh);om.fed=1;await tw(om,{jaw:.3},TEST?0:300);
 await N('She doesn’t bend down. Her jaw comes down to him. When it goes back up, Inspector Hale is mostly a suit.');
 await say('shermian','(her voice coming out of the mouth behind her, not the one on her face) You think I’m HER? Sweetie. I’m the BOILER. She’s just what I wear to work.','evil');
 await say('shermian','Every Friday, a volunteer. Every volunteer, another year of OUTSTANDING. Nobody ever complains. Who would they complain TO?','evil');
 if(F5.team.length)await say(F5.team[0],'(behind you, very quietly) Oh my GOD. Oh my god. Okay. Okay. Okay.','scared');
 /* ---- stage A: she's fast ---- */
 F5.goal='Don’t let her touch you.';updateLoc&&updateLoc();
 let hits=0;const saves=F5.team.slice();
 for(let r=0;r<3;r++){
  await omLunge(om,A.you.x+20);
  const d=await meter('DODGE',{speed:1.1+r*.2,zone:.28,info:'Watch her arms. Hit it as she reaches.'});
  if(d){pose('you','crouch');await w5(160);pose('you',null);await N(['Her hand goes over your head. You feel the wind of it.','She misses. Her nails take a strip out of the brick behind you.','You roll. Her fingers close on a chair. The chair stops existing.'][r])}
  else{const s=saves.shift();if(s&&A[s]){PAY('save_'+s,1);await axLunge(s,'you',{pose:'grab',hit:{blood:0,kb:16,ex:'shock'}});await N(K[s].n+' tackles you out of the way. Her hand closes on the air where you were.')}
   else{hits++;await axImpact('you',1,{blood:22,kb:18,gibs:2});await axDown('you',-1,{blood:16});if(hits>=2){kill('you','lie',{pool:50});await youDie('eaten')}await w5(400);await axUp('you')}}}
 /* the payoffs that come down the stair */
 if((c.ev||{}).finch&&K.oliver||dv5('opbinbag')==='ollie'){PAY('ollie',3);
  const g=['ollie','ghost1','ghost2','ghost3'].filter(k=>K[k]);g.forEach((k,i)=>{put(k,100+i*24,1,{y:146,alpha:0});tw(A[k],{alpha:.85},900)});await w5(900);
  await N('Four kids in 1987 uniforms are sitting in the four chairs. They weren’t there a second ago. They stand up.');
  await say('ollie','(to her) You said five minutes.','cold');
  for(const k of g)if(A[k])b5(k,'FIVE MINUTES');
  await N('They take hold of her arms. They’re eleven years old and they’ve been waiting thirty-nine years and they do not let go.');om.arm=0}
 if((c.ev||{}).retainer){PAY('tyler',2);await N('In the bin bags by your feet there’s a backpack with a name written on the strap in Tipp-Ex: T. MORRISON. Tyler’s. The first empty seat. The reason any of this started.');
  await say('you','TYLER MORRISON.');await N('You say it to her face. It hits her like a slap. For a second, the jaw comes back up.')}
 /* ---- stage B: the jars ---- */
 F5.goal='Break her jars.';updateLoc&&updateLoc();
 await N('The jars on the pipes. Old labels, names, dates. Every one of them a kid she took. She keeps looking at them. She’s scared of them.');
 const left=[{x:46,y:146,label:'Smash the old jars (left)',short:'JARS',v:'l'},{x:270,y:146,label:'Smash the old jars (right)',short:'JARS',v:'r'},{x:222,y:156,label:'Set the fifth chair back up',short:'CHAIR',v:'chair'}];
 const done={};
 for(let n=0;n<3;n++){const items=left.filter(i=>!done[i.v]);if(!items.length)break;
  const v=await st5('heart',items,{banner:'SHE’S SCARED OF THE JARS',sub:'BREAK THEM',time:20,hint:'Break her jars. All of them.'});
  if(v==null){await omLunge(om,A.you.x+16);await axImpact('you',1,{blood:16,kb:14});continue}
  done[v]=1;
  if(v==='chair'){pose('you','reach');await w5(300);pose('you',null);await say('shermian','(very fast, very quiet) Don’t. Don’t. That’s not your seat. Nobody sits in that seat.','shock');om.arm=0;await N('She stops. Completely. For three whole seconds, she doesn’t move. Remember that.');F5.chair=1;continue}
  const h=await vgThrow('SMASH THE JARS');SFX.glass&&SFX.glass();
  for(let i=0;i<8;i++)parts.push({x:v==='l'?46:270,y:110,vx:rand(-40,40),vy:rand(-50,0),s:1,c:'#aaddcc',life:.6});
  await omHit(om,v==='l'?1:-1,{blood:20,gibs:h?4:2});SFX.scream&&SFX.scream();
  await N(h?'The jars go. Every one. She screams in fourteen voices, and some of them sound relieved.':'Some of them break. Enough. She screams.')}
 /* ---- stage C: the flare ---- */
 F5.goal='Fire the flare into the nest.';updateLoc&&updateLoc();
 await N('The bin bags. Forty years of them, both sides of the mouth, soaked in whatever she leaves behind. Miss Sherman said it would burn.');
 const fl=await axShoot('you',270,140,{keepFire:1,floorY:140});
 SFX.fire&&SFX.fire();for(let i=0;i<8;i++)prop({t:'fire',x:240+i*10,y:128+(i%3)*6,n:8,w:14,t0:T+i});for(let i=0;i<8;i++)prop({t:'fire',x:10+i*10,y:126+(i%3)*6,n:8,w:14,t0:T+i});
 await tw(om,{burn:.6},TEST?0:800);
 await N('The nest goes up like it was waiting for it. The light changes. Everything down here turns gold.');
 await say('shermian','(burning, and smiling with the face that is still a face) Oh, sweetie. I’m a BOILER. I LIKE heat.','evil');
 /* she grabs you */
 await tw(om,{arm:1,jaw:1},TEST?0:300);await walk('you',om.x-30,80);A.you.ex='scream';
 await N('Her arm comes all the way across the room and takes you round the waist. She starts pulling you into the mouth.');
 const hands=F5.team.filter(k=>A[k]);const lv=typeof lovers==='function'?lovers():[];
 for(const k of hands){PAY('hands_'+k,1);await walk(k,A.you.x-14,120);pose(k,'grab');b5(k,'I’VE GOT YOU')}
 if(A.insp2){PAY('okafor_ext',0);await N('Inspector Okafor empties the extinguisher into her face.');await omHit(om,1,{blood:6})}
 const need=Math.max(14,34-F5.help*2);
 const held=await mash('HOLD ON',{need,time:5,info:(hands.length?hands.map(k=>K[k].n).join(' and ')+' have your arms. ':'Nobody’s holding you. ')+'MASH!'});
 if(!held){A.you.vis=false;SFX.squelch&&SFX.squelch();await N('She takes you in. '+(hands.length?K[hands[0]].n+' is left holding your shoe.':'Nobody sees it.'));await youDie('mouth')}
 for(const k of hands)pose(k,null);
 await N('You come loose. She keeps your jumper. You keep everything else.');
 /* ---- stage D: finish it ---- */
 F5.goal='Finish it.';updateLoc&&updateLoc();
 hold('you','fireaxe');await N('There is a fire axe on the wall of the stair. Of course there is. IN CASE OF FIRE.');
 if(F5.chair){await N('You put your foot on the fifth chair. She stops, like before. Three seconds.')}
 else{const m=await meter('WAIT FOR IT',{speed:1.4,zone:.2,info:'Swing when she reaches.'});if(!m){await axImpact('you',1,{blood:20,kb:10});A.you.hurt=3}}
 for(let i=0;i<3;i++){pose('you','overhead');await w5(180);pose('you','slam');axSlash(om.x-6,om.y-50+i*10,1,14);await omHit(om,1,{blood:30,gibs:4,kb:2});await w5(120)}
 pose('you',null);
 const head=prop({t:'head',id:'shermian',x:om.x,y:om.y-70,rot:0,layer:6});om.tall=.4;om.jaw=1;om.arm=0;
 SFX.squelch&&SFX.squelch();shake(2.4);flash('#a00010',.5);for(let i=0;i<4;i++)blood(om.x,om.y-50,30,null,140,om.y+2);axGibs(om.x,om.y-50,16);
 await Promise.all([tw(head,{x:om.x-60},TEST?0:700,'out'),tw(head,{y:om.y-90},TEST?0:350,'out').then(()=>tw(head,{y:om.y-2},TEST?0:350,'in')),tw(head,{rot:-6},TEST?0:700)]);
 SFX.thud&&SFX.thud();
 await N('Her head comes off. It rolls across the floor and stops against the first chair, looking up at you. It’s still smiling. It always will be.');
 await kickHead('you',head,130);
 await N('You kick it into the fire.');
 await tw(om,{burn:1,tall:0},TEST?0:1600,'in');removeProp(om);
 P.stats.teacherKills=(P.stats.teacherKills||0)+1;SFX.rumble&&SFX.rumble();shake(3);
 await N('The mouth screams. Not her: the mouth. The whole school screams, from the foundations up. Fourteen hundred kids in the bus loop feel it through their shoes.');
 hold('you',null);
}

/* =====================================================================
   VII. THE HATCH
   ===================================================================== */
async function act6(){
 F5.goal='Get out.';updateLoc&&updateLoc();
 await N('It’s coming down. All of it. Forty years of school, falling back into the hole it came out of. The stair is the only way up, and somebody has to hold the hatch at the top or it slams shut on all of you.');
 const sherOk=ok5('sherman');const many=F5.help>=14;
 const opts=[];
 if(many)opts.push('Everyone. Together.');
 if(sherOk)opts.push('Miss Sherman: “I’ll only be five minutes.”');
 opts.push('You hold it.');opts.push('Run. Don’t look back.');
 let c=await choose(opts,'SOMEBODY HAS TO HOLD THE HATCH');const pickd=opts[c];
 if(pickd.startsWith('Everyone')){
  sc5('boilerfin',{you:[200,1,{y:150}]},true);shake(1);
  const all=[...new Set(F5.team.concat(allyPool()).concat(['david','nivaan']))].filter(k=>ok5(k)&&k!=='adam').slice(0,9);
  all.forEach((k,i)=>{put(k,-14-i*14,1,{y:146+(i%3)*6});walk(k,150+((i*13)%100)-20,160)});await w5(800);
  await N('They didn’t stay in the library. Of course they didn’t. '+all.map(k=>K[k].n).join(', ')+'. Every one of them came down the stair, and every one of them puts their hands on the hatch.');
  for(const k of all)b5(k,'HOLD');
  await mash('HOLD IT, ALL OF YOU',{need:12,time:5,info:'Everyone is holding it with you. MASH!'});
  await N('It’s too heavy for anyone. It isn’t too heavy for everyone. You all come up out of the floor together, and the last thing you see before you let the hatch drop is the fire, and in the fire, four kids in 1987 uniforms, waving.');
  return 'together'}
 if(pickd.startsWith('Miss Sherman')){
  sc5('boilerfin',{you:[240,1,{y:154}],sherman:[200,1,{y:142,ex:'happy'}]},true);
  await say('sherman','(holding the hatch, with both hands, smiling for the first time in thirty-nine years) Go on. I’ll only be five minutes.','happy');
  await say('you','That’s what you said last time.');
  await say('sherman','I know. This time I mean it.','happy');
  await N('Below her, in the fire, four kids are waiting. She lets go of the hatch and goes down to them. She doesn’t hurry. It’s been a long day.');
  return 'fiveminutes'}
 if(pickd.startsWith('You hold')){
  const k=await mash('HOLD THE HATCH',{need:30-Math.min(10,F5.help),time:5,info:'Hold it. Everyone else first. MASH!'});
  if(!k){await N('Everybody else gets out. You don’t.');await youDie('collapse')}
  await N('You hold it until the last of them is out. Then you let go and jump, and the hatch comes down on your heel, and you leave a bit of yourself in the boiler room forever.');A.you.hurt=3;return 'burned'}
 const r=await vgRace('shermian');
 if(!r){await youDie('collapse')}
 await N('You run. You don’t look back. You hear it close behind you, and you hear what was left down there, and you keep running.');
 return 'burned'}

/* =====================================================================
   VIII. SATURDAY, 5:52 AM
   ===================================================================== */
async function act7(v){
 const c=crew();FIN.on=0;FIN.v5=0;document.body.classList.remove('finale');c.finale=v;save&&save();crowd=null;
 await complete('crew',v);
 await tw(fxState,{dark:1},900);
 const field={you:[150,1,{y:156}]};
 const ppl=[...new Set(F5.team.concat(['david','nivaan']).concat(allyPool()))].filter(ok5).slice(0,8);
 ppl.forEach((k,i)=>field[k]=[30+i*32+(i>2?40:0),i%2?-1:1,{y:146+(i%3)*8,pose:i%3===1?'sit':null}]);
 if(ok5('insp2'))field.insp2=[290,-1,{y:150,hold:'paper'}];
 sc5('aftermath',field,true);fxState.dark=1;cue('dawn',true);
 await tw(fxState,{dark:0},2200);
 await card(v==='together'?'TOGETHER':v==='fiveminutes'?'FIVE MINUTES':'BURNED','SATURDAY · 5:52 AM',2600,'love');
 await N('Highgate High burns all night. Nobody tries very hard to put it out. At dawn there are fire engines in the bus loop, and fourteen hundred kids on the field in blankets, watching the roof go.');
 if(A.insp2)await say('insp2','(writing on her clipboard, then crossing it out, then writing again) I’m changing the rating. “Inadequate” doesn’t cover it. I’m putting “Gone”.','smirk');
 if(A.nivaan)await say('nivaan','(phone at one percent) Three point one million viewers. The comments are just the fire emoji. It’s beautiful.','happy');
 if(A.david)await say('david','(holding the File, which is now mostly ash) Two weeks of evidence. I’m going to frame it.','laugh');
 /* the ledger: everything you did, said back to you */
 const L=[];const p=t=>F5.paid.includes(t);
 if(p('cheeks'))L.push('Cheeks and Cheek-Clapper roast marshmallows on the end of a javelin. Fists of Fair City 5 premieres on Friday. It’s just the fire, for ninety minutes. It’s their best one.');
 if(p('paul'))L.push('Paul Jones is drawing the school from above, burning. Then he draws the field. Everyone is in it. Nobody is crossed out.');
 if(p('jacob'))L.push('Jacob is lying on his back in the grass. Somebody asks him if he’s okay. He says “I hit Coach.” He’s been saying it for an hour.');
 if(p('alex'))L.push('Alex wipes the last of the clown makeup off with the wet grass. Under it, he’s smiling. His own smile.');
 if(p('loach48'))L.push('Ms. Loach is sitting on the bleachers with a new mug of tea. She drinks it. She actually drinks it. It’s the first one she’s finished in thirty-nine years.');
 if(p('pat'))L.push('Lunch Lady Pat is making toast on the embers for fourteen hundred kids. Nobody has to pay.');
 if(p('ollie'))L.push('In the smoke over the roof, for a second, there are four kids. Then there aren’t. Oliver Finch, in the bus loop, takes his hat off.');
 if(p('tyler'))L.push('You put Tyler Morrison’s backpack on his empty seat on the 43. Somebody has written on the window next to it in the fog: “we got her”.');
 if(F5.adam||D.dead.adam)L.push(F5.adam?'They find Mr. Adam’s tie at the bottom of the stair, knotted round the handle of the fifth chair. Nobody knows how. Everybody knows why.':'Nobody let Mr. Adam in. You think about that a lot. You’re allowed to.');
 const gone=Object.keys(c.gone||{}).filter(k=>K[k]);
 if(gone.length)L.push('You say their names, out loud, on the field: '+gone.map(k=>K[k].n).join(', ')+'. Everybody near you says them back.');
 for(const k of(typeof lovers==='function'?lovers():[]))L.push({corey:'Corey is singing. Badly. On purpose. Abby is drawing him doing it, on the back of the File.',sean:'Sean and Stella are asleep on each other in one blanket. Nobody is leaving for Portland. Nobody is leaving.',hasan:'Darren is reading Hasan a new laminated list. Step one: Saturday.'}[k]);
 if(v==='fiveminutes')L.push('Miss Sherman didn’t come up. Her coffee mug is on the field, on its own, still warm.');
 if(v==='burned')L.push('Your hands are bandaged. You smell of smoke and you will for weeks. You don’t mind. It’s the smell of it being over.');
 if(v==='together')L.push('Nobody stayed down there. Not one person. You check twice. You count everyone. Everyone is here.');
 for(const l of L.filter(Boolean).slice(0,9))await N(l);
 /* Aidan, finally */
 if(ok5('aidan')){put('aidan',334,-1,{y:150});await walk('aidan',190,80);
  await say('aidan','(arriving, out of breath, holding a fire extinguisher) Did I miss it? I missed it. What was my job?','scared');
  if(A.david)await say('david','You didn’t have one, Aidan.','laugh');
  await say('aidan','(sitting down next to you anyway) …Yeah. Okay. Next time.','happy')}
 await N('The sun comes up properly. It is, for the first time in a long time, Saturday.');
 const n=Object.keys(D.done||{}).length,saved=Object.keys(c.saved||{}).length;
 await card('THE END','You finished '+n+' stories. Everything you did came back '+F5.paid.length+' times. '+saved+' kids went home because of you.',5200);
 toast('★ Main story: '+(MIS.crew.variants[v]||v));
 return 'ended'}

/* the objective line follows the last act */
{const _sn=storyNow;storyNow=function(){if(FIN.on&&FIN.v5)return{i:98,t:'The Last Inspection',goal:F5.goal||'Survive.'};return _sn()}}
