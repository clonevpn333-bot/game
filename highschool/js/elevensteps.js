'use strict';
/* =====================================================================
   HASAN & DARREN: ELEVEN STEPS (full version; `stepsarc`, replaces
   hasanmia / darren / stepeleven / steptwelve)
   A note in Hasan's bag: "4pm. The mall. Wear something blue. — D".
   Darren (swim team, goggles on his head, a laminated twelve-step plan
   for everything) is the obvious D. Hasan has liked Mia since sixth
   grade. Hasan decides. You help.
   D.f.es = {s, path, sub, f, end}
     s0 THE NOTE: mall / mia / detective / drone (day 2+) / GOGGLES (secret item)
        + 1% DANNY (the note is from 1987)
     s1 THE GLASS LIFT (food court) · THE FLOWER (courtyard → library)
        · THE BOARD (library) · THE DRONE (field)
     s2 THE SWIM MEET (pool) · THE HIGH BOARD (pool, after it went wrong)
   DISASTERS: the lift cable, the rogue drone, the chlorine cloud,
   the high board snapping.
   Together endings set D.done.darren='shake' + D.done.stepeleven='kiss'
   (lovestory/relPair/finale read those). Mia sets D.done.hasanmia.
   ===================================================================== */
{
const ED=()=>window.EDITION!=='safe';
const alive=k=>K[k]&&!(D.dead||{})[k];
const day=()=>typeof cal==='function'?cal():1;
const ES=()=>{D.f.es=D.f.es||{s:0,path:null,sub:null,f:{}};return D.f.es};
const roll=p=>Math.random()<p;
const has_=i=>typeof has==='function'&&has(i);
const ready=()=>ED()&&D&&!D.weekend&&alive('hasan')&&alive('darren')&&!D.done.stepsarc;

const OLD=['hasanmia','darren','stepeleven','steptwelve'];
for(const m of OLD){if(typeof dropHooks==='function')dropHooks(m);for(let i=SPOTS.length-1;i>=0;i--)if(SPOTS[i].mis===m)SPOTS.splice(i,1);delete MIS[m]}
mission('stepsarc',{name:'Eleven Steps',icon:'🥽',who:['hasan','darren'],
 goal:'Someone wants Hasan at the mall at 4, in blue. Help him figure out what HE wants.',
 blurb:'A note in Hasan’s bag: “4pm. The mall. Wear something blue. — D.” Darren from the swim team has a laminated plan for everything. Hasan has liked Mia since sixth grade.',
 parts:['The note','The plan','The fallout','Step eleven'],
 tips:['Before school at the bus loop, or Hasan staring at a note in the Cafeteria.','Wherever the plan sends you. Check the tracker.','It went sideways. Go.','—'],
 variants:{danny:'D for Danny (1%)',together:'Step eleven',lift:'The lift',lifeguard:'Armbands',lane:'Lane four',bellyflop:'Step twelve',mates:'Mates',laminated:'Laminated',mia:'Mia',david:'D for David',nobody:'Nobody wins'}});
if(typeof OUTCOME_FIX!=='undefined'){for(const v of['together','lift','lifeguard','lane','bellyflop','mia','david','danny'])OUTCOME_FIX['stepsarc:'+v]='good';for(const v of['mates','laminated','nobody'])OUTCOME_FIX['stepsarc:'+v]='messy'}
try{for(const g of ARCS)for(const a of g[2])if(a[3].includes('stepeleven')||a[3].includes('darren')){a[1]='Hasan & Darren';a[3].length=0;a[3].push('stepsarc')}}catch(e){}
if(typeof FEATURED!=='undefined'&&FEATURED.add)FEATURED.add('stepsarc');

DEATHS.lift={name:'Ground Floor',desc:'The glass lift reached the ground floor a lot faster than it was built to.',hint:'Hold the emergency brake.'};
DEATHS.chlorine={name:'Chlorinated',desc:'The pool pump dumped a month of chlorine at once. You breathed most of it.',hint:'Drag Darren out fast and keep your head up.'};
DEATHS.highboard={name:'Ten Meters',desc:'The high board snapped. You were under it.',hint:'Get out from under the board.'};
DEATHS.drone={name:'Step One',desc:'Darren’s drone found the one person in the field it shouldn’t. That was you.',hint:'Knock the drone down.'};

/* props: the glass lift, the drone, the green cloud, the board */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x),y=Math.round(p.y);
 if(p.t==='glasslift'){R(x-1,0,1,y-40,'#5a5a66');R(x+29,0,1,y-40,'#5a5a66');g.globalAlpha=.4;R(x,y-40,30,40,'#bfe0ff');g.globalAlpha=.7;R(x+3,y-36,2,30,'#ffffff');g.globalAlpha=1;R(x,y-40,30,2,'#8a8a99');R(x,y-2,30,2,'#8a8a99');R(x,y-40,1,40,'#8a8a99');R(x+29,y-40,1,40,'#8a8a99');if(p.snap){R(x+6,y-46,1,6,'#5a5a66');R(x+22,y-50,1,10,'#5a5a66')}return}
 if(p.t==='drone'){const b=Math.sin((typeof T!=='undefined'?T:0)*20);R(x-6,y,12,3,'#2a2a33');R(x-9,y-1+b,5,1,'#c8c8c8');R(x+4,y-1-b,5,1,'#c8c8c8');if((((typeof T!=='undefined'?T:0)*4)|0)%2)R(x,y+1,1,1,'#ff3030');if(p.banner){R(x-14,y+5,28,7,'#ffffff');px('STEP 1?',x-13,y+6,'#2a4aa8')}return}
 if(p.t==='gascloud'){const t=(typeof T!=='undefined'?T:0);for(let i=0;i<7;i++){g.globalAlpha=.35;R(x-40+i*12+Math.sin(t+i)*4,y-8-Math.cos(t*.8+i)*4,18,12,'#9ad040')}g.globalAlpha=1;return}
 if(p.t==='hiboard'){R(x,y,40,3,'#e8e8ea');R(x,y+3,40,1,'#9a9aa8');R(x+36,y+3,4,60,'#7a7a88');if(p.crack)R(x+10,y,2,4,'#1a1a1a');return}
 if(p.t==='es_note'){R(x-5,y-4,10,7,'#f4f0e0');R(x-4,y-2,8,1,'#3a6ad8');R(x-4,y,6,1,'#3a6ad8');return}
 return _dp(p)}}

const together=v=>{if(!D.done)return;D.done.darren='shake';D.done.stepeleven='kiss'};
const ENDTXT={together:'step eleven was blank bc he wanted me to write it. i wrote “kiss him at the pool”. i did. im shaking',lift:'we were stuck in a lift for 2 hours. darren laminated the fire safety notice. then he kissed me',lifeguard:'i jumped in with ARMBANDS. he says its the bravest thing he’s ever seen. im never swimming again',lane:'he lost on purpose to swim back to me. coach is SCREAMING. worth it',bellyflop:'he did the belly flop. it sounded like a car crash. i said yes before he surfaced',mates:'darren made us friendship bracelets. waterproof. obviously',laminated:'he laminated a certificate that says WE ARE FRIENDS. its on my wall. dont laugh',mia:'MIA SAID YES. she wants to go to the aquarium. darren sent a thumbs up. a laminated one',david:'the note was from DAVID. about the crew. “wear blue” is a crew thing apparently. nobody told me',danny:'the note was from 1987. its signed Danny. i put it back where i found it. im not ok',nobody:'mia said no. darren saw. i ate lunch in the toilets. dont text me'};
async function endES(v,line){const c=ES();c.end=v;if(line)await N(line);
 if(['together','lift','lifeguard','lane','bellyflop'].includes(v))together();
 if(v==='mates'||v==='laminated'){D.done.darren='friends'}
 if(v==='mia')D.done.hasanmia='yes';
 if(ENDTXT[v]&&typeof gramPush==='function')try{gramPush('hasan',[ENDTXT[v]])}catch(e){}
 part('stepsarc',3);await complete('stepsarc',v)}

/* how Hasan answers: HE decides. Steps you helped with nudge it. */
async function hasanDecides(where){
 const c=ES();const lean=(c.f.honest?.12:0)+(c.f.blue?.08:0);const r=Math.random();
 if(r<.5+lean){await say('hasan','(very fast) Step eleven’s blank because you didn’t know what it was. I know what it is.','blush');pose('hasan','hug');pose('darren','hug');SFX.kiss&&SFX.kiss();await wait(TEST?0:900);pose('hasan',null);pose('darren',null);return 'yes'}
 if(r<.8+lean/2){await say('hasan','(gently) I like you. Like, a lot. As my friend. Is that— can that be a step?','sad');await say('darren','(a long breath) …It can be ALL the steps. I have a laminator.','sad');return 'friends'}
 await say('hasan','(staring at his shoes) Darren. I like Mia. I’ve liked Mia since sixth grade. I’m sorry.','sad');await say('darren','(very still) Cool. That’s cool. That’s a step. I’ll write it down.','cold');return 'mia'}

/* ---------- S0: THE NOTE ---------- */
async function theNote(){
 const c=ES();
 scene(D.room==='canteen'?'canteen':'bus',{hasan:[110,1,{y:150,hold:'letter',ex:'blush'}],you:[80,1,{y:156}]},true);cue('love',true);
 await say('hasan','(holding it out) It was in my bag. “4pm. The mall. Wear something blue. D.” I’ve read it forty times. I’m wearing blue already. Is that bad.','scared');
 if(roll(.01)){await N('You turn it over. The paper is yellow. The date at the bottom says 13 March 1987. After the D, in pencil: “anny”. Danny. Danny Mason.');
  await say('hasan','(very quietly) Who puts a note from 1987 in somebody’s bag.','scared');await N('He puts it in the lost and found box by the office. When you look back, the box is empty.');return endES('danny')}
 const opts=[['“It’s Darren. Go to the mall. Wear MORE blue.”','mall'],['“Who do YOU want it to be?”','mia'],['“Let’s find out who D is first.”','detective']];
 if(day()>=2)opts.push(['“Wait. Let D make the next move.”','drone']);
 if(has_('goggles'))opts.push(['(Secret) Show him the swim goggles you found in the locker room.','goggles']);
 c.path=opts[await choose(opts.map(o=>o[0]),'WHO IS D')][1];
 if(c.path==='goggles'){await say('hasan','(turning them over) These say DARREN on the strap. In label maker. He’s been looking for these for a WEEK. He has a race at lunch.','shock');try{take('goggles')}catch(e){}c.s=2;c.sub='swimmeet';c.f.goggles=1;part('stepsarc',2);toast('Eleven Steps: the pool at lunch. Darren’s race.');return 'stay'}
 if(c.path==='mia'){await say('hasan','(instantly) Mia. It’s always been Mia. Mia doesn’t do notes though. Mia does… looks.','blush');c.f.honest=1}
 c.s=1;part('stepsarc',1);
 toast('Eleven Steps: '+({mall:'Fair City food court after school (4pm)',mia:'a flower from the courtyard planter, then Mia in the library',detective:'the library, break or lunch',drone:'the field, lunch'}[c.path]));return 'stay'}
hook({mis:'stepsarc',period:0,room:'bus',who:'hasan',label:'Ask Hasan what he’s holding',cond:()=>ready()&&ES().s===0,run:theNote});
hook({mis:'stepsarc',period:[2,4],room:'canteen',who:'hasan',label:'Ask Hasan why he’s staring at a note',cond:()=>ready()&&ES().s===0&&day()>=2,run:theNote});

/* secret item: Darren's goggles */
spot({room:'lockers',period:[0,2,4,6],x:230,y:152,label:'Swim goggles under the bench',short:'GOGGLES',cond:()=>ED()&&D&&!D.weekend&&!has_('goggles')&&!ES().f.gog&&day()>=2&&!D.done.stepsarc,run:async()=>{
 ES().f.gog=1;if(typeof ITEMS!=='undefined')ITEMS.goggles='Swim goggles. DARREN on the strap, in label maker';give('goggles');
 await N('Swim goggles under the bench. DARREN on the strap, in label maker. They smell like chlorine and panic.');return 'stay'}});

/* ---------- S1 ---------- */
async function theLift(){
 const c=ES();
 scene('foodcourt',{darren:[290,-1,{y:150,hold:'paper',ex:'happy'}],hasan:[256,1,{y:150,ex:'blush'}],you:[222,1,{y:156}]},true);cue('love',true);
 await say('darren','(holding up a laminated sheet) You wore blue. Step one: complete. Step two: milkshake. Step three: the glass lift. A shared view of Fair City Mall.','happy');
 await say('hasan','(to you, lips not moving) He laminated a DATE.','scared');
 if(!c.f.shake){const ok=await meter('POUR THE TWO STRAWS IN AT THE SAME TIME',{speed:1.3,zone:.28,hot:.08,info:'Make it look like an accident.'});if(ok)c.f.blue=1;c.f.shake=1;
  await N(ok?'Two straws, one milkshake, same second. Darren writes “step two ✓” in dry-erase on the laminate.':'One straw goes in Hasan’s nose. Darren writes “step two: partial”.')}
 const lift=prop({t:'glasslift',x:250,y:150,layer:10});
 await walk('darren',272,60);await walk('hasan',262,60);await walk('you',254,70);
 await Promise.all([tw(lift,{y:110},1600,'io'),tw(A.darren,{y:108},1600,'io'),tw(A.hasan,{y:108},1600,'io'),tw(A.you,{y:108},1600,'io')]);await N('Step three. The glass lift goes up. Halfway between the food court and the second floor, it goes BANG and stops.');
 SFX.crunch&&SFX.crunch();shake(1.4);lift.snap=1;
 if(roll(.4)){await N('It drops. A whole floor. Sparks off the rails.');await Promise.all([tw(lift,{y:140},350,'in'),tw(A.darren,{y:138},350,'in'),tw(A.hasan,{y:138},350,'in'),tw(A.you,{y:138},350,'in')]);const ok=await mash('PULL THE EMERGENCY BRAKE',{need:18,time:2.6,info:'MASH!'});if(!ok)await die('lift');await N('It grinds to a stop four feet off the floor. Everyone in the food court is filming.')}
 await N('Stuck. Two hours, the mall guy says through the doors. Darren starts reading the fire safety notice out loud. Hasan stops him.');
 const r=await hasanDecides('lift');
 if(r==='yes'){c.s=3;return endES('lift','The doors open two hours later. Fifty people clap. Darren laminates the fire safety notice.')}
 if(r==='friends'){c.s=3;return endES('laminated')}
 c.s=2;c.sub='board';c.f.noDay=day();part('stepsarc',2);toast('Darren didn’t take it well. Check the pool tomorrow.');return 'stay'}

async function theFlower(){
 const c=ES();
 if(!c.f.flower){scene('courtyard',{you:[80,1,{y:156}]},true);
  await N('The planter by the fountain. One real flower. Ms. Shermian is watching the courtyard from the window.');
  const ok=await meter('PICK IT WHEN SHE LOOKS AWAY',{speed:1.4,zone:.24,hot:.07,info:'She blinks every few seconds.'});
  if(!ok){A.you.hurt=Math.min(3,(A.you.hurt||0)+1);await N('She saw. She doesn’t come out. She just writes something down. You take the flower anyway.')}
  c.f.flower=1;toast('Give Hasan the flower. Mia is in the library (break/lunch).');return 'stay'}
 scene('library',{mia:[220,-1,{y:150,pose:'read'}],hasan:[150,1,{y:150,hold:'flower',ex:'scared'}],you:[110,1,{y:156}]},true);
 await say('hasan','(holding the flower out, shaking) Mia. I like you. I’ve liked you since the sixth-grade science fair. Your volcano was the best one. Mine was a sponge.','blush');
 pose('mia',null);await say('mia','(looking at the flower, then at him) …You stole this from the planter Ms. Shermian waters with a ruler.','smirk');
 if(roll(.4)){await say('mia','(taking it) That’s the most dangerous thing anyone’s ever done for me. Aquarium. Saturday. Don’t be weird.','happy');c.s=3;return endES('mia')}
 await say('mia','(kind, but final) Hasan. You’re sweet. I don’t like you like that. I’m sorry.','sad');
 await N('Behind the history shelf, something goes thunk. Darren. Goggles on his head. He heard all of it. He walks out before anyone can say anything.');
 c.s=2;c.sub='board';c.f.noDay=day();c.f.miaNo=1;part('stepsarc',2);return 'stay'}

async function theBoard(){
 const c=ES();
 scene('library',{hasan:[120,1,{y:150,ex:'scared'}],you:[90,1,{y:156}],david:[200,-1,{y:150,hold:'paper'}]},true);
 await N('David lets you use his evidence board. Four suspects with a D. Red string from a craft drawer.');
 const pick=await choose(['Darren (the handwriting is perfect and slightly wet)','David (“wear something blue” sounds like a crew thing)','Dheva (he was near Hasan’s bag at break)','Ask the handwriting expert (Nivaan, who is not one)']);
 const r=Math.random();
 if(r<.15){await say('david','(going red) …It was me. It’s the crew meeting. We all wear blue. Did nobody tell Hasan we wear blue?','shock');await say('hasan','I have been PANICKING for a WHOLE DAY.','angry');c.s=3;return endES('david')}
 if(pick===2||r<.3){if(K.dheva){put('dheva',334,-1,{y:150});await walk('dheva',236,80)}
  await say('dheva','(holding his hands up) I put it in your bag. I didn’t WRITE it. Darren paid me two dollars. He was too scared to do it himself.','scared')}
 else await N('The string ends at the swim team photo. Darren, front row, goggles on his head, the only kid smiling with his whole face.');
 await say('hasan','(very quietly) Darren. Okay. Okay. The mall. At four. I’m going to need a lot more blue.','blush');
 c.f.blue=1;c.path='mall';toast('Eleven Steps: Fair City food court after school (4pm).');return 'stay'}

async function theDrone(){
 const c=ES();
 scene('field',{hasan:[120,1,{y:150,ex:'scared'}],you:[80,1,{y:156}],coach:[280,-1,{y:146,ex:'angry'}]},true);
 await N('A buzz over the field. A drone. A banner under it. It’s coming straight for Hasan.');
 const dr=prop({t:'drone',x:330,y:80,banner:1,layer:40});await tw(dr,{x:130,y:110},1600,'out');
 await say('hasan','(reading the banner) STEP ONE, question mark. Oh no. Oh no, he made a DRONE.','blush');
 put('darren',-14,1,{y:150,hold:'paper',ex:'happy'});await walk('darren',60,80);
 await say('darren','(holding a laminated remote) I didn’t make it. I modified it. Step one is the question. The note was step zero.','happy');
 SFX.beep&&SFX.beep();await N('The drone stops listening to the remote. It turns. It sees Coach.');
 await tw(dr,{x:260,y:120},700,'in');await say('coach','WHAT IN THE FLYING F—','yell');
 const ok=await vgThrow('KNOCK THE DRONE DOWN');
 if(!ok){await tw(dr,{x:A.you.x,y:130},500,'in');shake(1.4);if(roll(.5))await die('drone');A.you.hurt=Math.min(3,(A.you.hurt||0)+2);await N('It hits you instead of Coach. You see stars. Darren is horrified. Hasan is laughing so hard he’s crying.')}
 else{dr.hide=1;prop({t:'smoke',x:250,y:140});SFX.crunch&&SFX.crunch();await N('Apple core, dead center. The drone drops in the long jump pit. Coach stands over it like he killed a bear.')}
 const r=await hasanDecides('drone');
 if(r==='yes'){c.s=2;c.sub='swimmeet';part('stepsarc',2);toast('Step eleven: Darren’s swim meet. The pool, lunch.');return 'stay'}
 if(r==='friends'){c.s=3;return endES('mates','Darren rebuilds the drone that weekend. It says FRIENDS now. It still hates Coach.')}
 c.s=2;c.sub='board';c.f.noDay=day();part('stepsarc',2);return 'stay'}

const P1={mall:{room:'foodcourt',period:[8],label:'4pm, the food court (Darren, in blue)',run:theLift},
 mia:{room:'courtyard',period:[0,2,4],label:'The one real flower in the planter',run:theFlower,done:()=>ES().f.flower},
 mia2:{room:'library',period:[2,4],label:'Hasan asks Mia (with the flower)',run:theFlower,need:()=>ES().f.flower},
 detective:{room:'library',period:[2,4],label:'Who is D? (David’s evidence board)',run:theBoard},
 drone:{room:'field',period:[4],label:'Something is buzzing over the field',run:theDrone}};
for(const [k,o] of Object.entries(P1))spot({mis:'stepsarc',room:o.room,period:o.period,x:170,y:150,label:o.label,short:'HASAN',
 cond:()=>{const c=ES();if(!ready()||c.s!==1)return false;const path=k==='mia2'?'mia':k;if(c.path!==path)return false;if(o.done&&o.done())return false;if(o.need&&!o.need())return false;return true},run:o.run});

/* ---------- S2 ---------- */
async function swimMeet(){
 const c=ES();
 scene('pool',{darren:[150,1,{y:150,pose:'swim',ex:'happy'}],hasan:[80,1,{y:112,ex:'happy',hold:'paper'}],you:[50,1,{y:113}],coach:[260,-1,{y:110}]},true);cue('fight',true);
 if(c.f.goggles){await say('darren','(seeing the goggles in Hasan’s hand) MY— where did— you— Hasan. Hasan. These are my lucky ones.','shock');await say('hasan','I know. It says so on the strap. In label maker.','smirk')}
 await N('Relay final. Darren swims the last leg. Hasan made a sign. It says GO DARREN in glitter, and then, smaller, “step eleven?”.');
 const r=Math.random();
 if(r<.35){SFX.crunch&&SFX.crunch();prop({t:'gascloud',x:160,y:130,layer:30});shake(1);
  await N('The pool pump clanks. Something green comes up out of the drain. Everyone in the water starts coughing. Darren goes under and stays under.');
  await say('hasan','(already pulling on armbands) I CAN’T SWIM. I’M GOING IN.','scared');await tw(A.hasan,{x:150,y:146},500,'in');A.hasan.pose='swim';
  const ok=await mash('DRAG THEM BOTH OUT',{need:20,time:3,info:'Hold your breath and pull. MASH!'});if(!ok)await die('chlorine');
  await tw(A.you,{x:140,y:140},400,'out');await tw(A.darren,{x:130,y:114},700,'out');await tw(A.hasan,{x:160,y:114},700,'out');A.hasan.pose=null;A.you.y=113;A.darren.pose='lie';await N('You drag them both onto the tiles. Darren coughs up half the pool. The first thing he sees is Hasan, in armbands, crying.');
  pose('darren',null);await say('darren','(hoarse) You can’t swim.','shock');await say('hasan','I KNOW.','cry');pose('hasan','hug');pose('darren','hug');SFX.kiss&&SFX.kiss();
  c.s=3;return endES('lifeguard')}
 if(r<.45){await N('Darren is two body lengths ahead. Then he sees the sign. He stops. In the middle of the pool. And swims back to the side where Hasan is.');
  await say('coach','DARREN. DARREN. DARREN, WHAT ARE YOU DOING.','yell');await tw(A.darren,{x:80,y:132},900,'out');await say('darren','(holding the edge, dripping) Is that a yes? On the sign?','blush');await say('hasan','(dropping the sign) Get OUT of the pool, you idiot. Yes.','love');
  c.s=3;return endES('lane')}
 const ok=await mash('CHEER',{need:14,time:3,info:'Louder than the other school. MASH!'});
 await N(ok?'Darren touches the wall first. He gets out, walks straight past Coach, and kisses Hasan on the starting block.':'They lose by a fingernail. Darren walks straight past Coach anyway and kisses Hasan on the starting block.');
 pose('darren',null);await tw(A.darren,{x:96,y:112},500,'out');pose('hasan','hug');pose('darren','hug');SFX.kiss&&SFX.kiss();c.s=3;return endES('together')}

async function highBoard(){
 const c=ES();
 scene('pool',{darren:[250,-1,{y:72,ex:'cry'}],you:[110,1,{y:112}]},true);const bd=prop({t:'hiboard',x:216,y:74,layer:-1});
 await say('darren','(on the ten-meter board) STEP TWELVE. DRAMATIC EXIT. I’M DOING A BELLY FLOP FROM HERE AND THEN I’M MOVING TO A DIFFERENT POOL.','cry');
 if(alive('hasan')){put('hasan',-14,1,{y:112,ex:'scared'});await walk('hasan',90,90)}
 const ch=await choose(['Talk him down','Get Hasan to say something','Go up the ladder and get him']);
 if(ch===0){const ok=await meter('SAY THE RIGHT THING',{speed:1.3,zone:.25,hot:.07,info:'He’s crying too hard to hear most of it.'});
  if(ok){await tw(A.darren,{x:254,y:112},1400,'io');await walk('darren',122,60);await N('He comes down the ladder backwards, very slowly. At the bottom he hugs you without asking. He smells like a whole swimming pool.');c.s=3;return endES('mates','Hasan sits with him at lunch the next day. They don’t talk about it. Darren laminates his lunch menu.')}}
 if(ch===1&&alive('hasan')){await say('hasan','(shouting up) DARREN. I don’t like Mia anymore. I don’t know what I like. Come DOWN and we’ll figure it out.','scared');
  if(roll(.5)){await say('darren','(wiping his face) …That’s a step. That’s a real step.','sad');await N('He jumps anyway. Belly flop. It sounds like a car crash. He comes up laughing.');c.s=3;return endES('bellyflop')}}
 /* DISASTER: the board snaps */
 SFX.crunch&&SFX.crunch();bd.crack=1;shake(1.6);await N('The board cracks at the bolt. Darren grabs the rail. The board swings down toward the pool deck, right where you are standing.');
 const ok=await mash('DIVE OUT OF THE WAY',{need:16,time:2.2,info:'MASH!'});if(!ok)await die('highboard');
 await tw(A.darren,{x:240,y:146},500,'in');A.darren.pose='swim';await N('The board hits the deck where you were. He drops into the deep end and comes up spluttering, alive, furious, laughing.');
 if(alive('hasan')&&roll(.45)){await say('hasan','(jumping in after him in his clothes, can’t swim, grabbing the lane rope) YOU ABSOLUTE IDIOT.','cry');await tw(A.hasan,{x:226,y:146},500,'in');A.hasan.pose='swim';pose('hasan','hug');pose('darren','hug');c.s=3;return endES('bellyflop')}
 c.s=3;return endES(c.f.miaNo?'nobody':'laminated')}

const P2={swimmeet:{room:'pool',period:[4],label:'Darren’s swim meet (Hasan made a sign)',run:swimMeet},
 board:{room:'pool',period:[2,4,7],label:'Darren is on the ten-meter board',run:highBoard}};
for(const [k,o] of Object.entries(P2))spot({mis:'stepsarc',room:o.room,period:o.period,x:180,y:150,label:o.label,short:'DARREN',cond:()=>ready()&&ES().s===2&&ES().sub===k&&!(k==='board'&&ES().f.noDay===day()),run:o.run});

if(typeof tipsFrom==='function')tipsFrom('stepsarc',()=>{const c=ES();if(c.s===0)return'Before school at the bus loop, or Hasan staring at a note in the Cafeteria (break/lunch).';
 const fmt=o=>o.label+' · '+shortName(o.room)+' · '+o.period.map(p=>PERIODS[p].name).join('/');
 if(c.s===1){if(c.path==='mia')return fmt(c.f.flower?P1.mia2:P1.mia);const o=P1[c.path];return o?fmt(o):''}
 if(c.s===2){const o=P2[c.sub];return o?fmt(o)+(c.sub==='board'?' (from tomorrow)':''):''}return null});

{const _br=buildRoom;buildRoom=function(room){const r=_br(room);try{if(!ED()||!D||D.weekend||!D.done.stepsarc||TEST)return r;const e=ES().end;
 if(A.hasan&&typeof bubbles!=='undefined'){const L={together:'step eleven ✓',lift:'never taking a lift again',lifeguard:'ARMBANDS. BRAVE.',lane:'he swam BACK',bellyflop:'that sound tho',mates:'friendship bracelet. waterproof',laminated:'its laminated so its real',mia:'aquarium saturday!!',david:'why does nobody tell me things',nobody:'eating in the toilets today'};if(L[e])setTimeout(()=>{if(A.hasan)bubbles.push({id:'hasan',txt:L[e].replace('✓','')+'',t:2.4})},1000)}}catch(e){}return r}}
}
