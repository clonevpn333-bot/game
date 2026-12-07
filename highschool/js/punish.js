'use strict';
/* =====================================================================
   HIGHSCHOOL — PUNISH (any background kid)
   Walk up to any background kid ("Some kid") and press E: a menu of ways
   to mess with them, from a wedgie to taking their head off. Every hallway
   now has kids walking it. Kills by you are real: the body stays, the
   other kids scream and run, a teacher in the room reacts (the killers
   approve, the others punish you), and sometimes the kid fights back.
   ===================================================================== */
{
/* kids walking every hallway, not only the Main Corridor */
Object.assign(EXTRA_SPOTS,{hallb:4,upper:4,wing_sci:3,wing_sports:3,wing_arts:3,courtyard:3,walkway:3});

const sfx=n=>{try{(SFX[n]||SFX.punch)()}catch(e){}};
const KILLERS=['coach','voss','kim','shermian'];
const HALLS=['corridor','upper'];/* the halls with lockers */

/* a dead background kid gets their own id so the walker slot can be reused */
function claim(id){
 D.f.xk=D.f.xk||{};const nid='xd'+cal()+'_'+(D.f.xdN=(D.f.xdN||0)+1);
 K[nid]=Object.assign({},K[id],{n:'Some kid',id:nid});D.f.xk[nid]=K[nid];
 const a=A[id];delete A[id];a.id=nid;a.k=K[nid];a.extra=0;A[nid]=a;return nid}
/* bodies from earlier this period come back with their looks after a reload */
{const _br=buildRoom;buildRoom=function(room){if(D&&D.f&&D.f.xk)for(const [k,v] of Object.entries(D.f.xk))if(!K[k])K[k]=v;return _br(room)}}

/* the rest of the room reacts */
async function scatter(vic){
 const ex=Object.keys(A).filter(k=>k!==vic&&A[k]&&A[k].extra&&!A[k].dead);
 for(const k of ex){A[k].ex='scared';A[k].pose='cover';const off=A[k].x<A.you.x?-20:340;A[k].talking=0;
  walk(k,off,95).then(()=>{if(A[k]&&(A[k].x<0||A[k].x>320))remove(k)})}
 if(ex.length){sfx('scream');bubbleIn(ex[0],pick(['WHAT THE FUCK','HE’S DEAD. HE’S DEAD.','I DIDN’T SEE ANYTHING','oh my god oh my god']))}
}
function bubbleIn(id,txt){try{if(A[id]&&typeof bubbles!=='undefined')bubbles.push({id,txt,t:2.6})}catch(e){}}

/* sometimes they don't go quietly */
async function fightsBack(id,ch){
 if(Math.random()>(ch==null?.15:ch))return false;
 hold(id,'knife');pose(id,'stab');A[id].ex='angry';
 await say(id,pick(['(pulling a knife from his sock) Not today.','You picked the wrong kid, bro.']),'angry');pose(id,null);
 const ok=await mash('GET THE KNIFE OFF HIM',{need:16,time:3.5});
 if(!ok){await hit(id,'you',{pose:'stab',blood:30,dmg:3});await die('somekid')}
 hold(id,null);await N('You twist it out of his hand. It clatters under a locker. He’s still in front of you.');return true}


/* ---------- feel: impact words, crowds, victims, teachers ---------- */
const POPS=[];
function popW(id,txt,col){const a=A[id];if(!a||TEST)return;POPS.push({x:Math.round(a.x+rand(-4,4)),y:Math.round(a.y-46),txt,col:col||'#ffd27a',t0:T})}
{const _dr=draw;draw=function(){_dr();if(!POPS.length||TEST)return;g.setTransform(1,0,0,1,0,0);
 for(let i=POPS.length-1;i>=0;i--){const p=POPS[i],age=T-p.t0;if(age>1.2){POPS.splice(i,1);continue}
  const sc=age<.1?3:2,y=Math.round(p.y-age*12);if(age>.9&&Math.floor(age*20)%2)continue;
  pxc(p.txt,p.x+1,y+1,'#000',sc);pxc(p.txt,p.x-1,y,'#000',sc);pxc(p.txt,p.x,y,p.col,sc)}}}
const LAUGH=['OHHHHH 💀','WORLDSTAR','he’s CRYING','do it again','LMAOOO','not the face 😭','I’m posting this','BRO','that’s going in the group chat','he felt that','DAMNNN'];
const SCREAM=['WHAT THE FUCK','HE’S DEAD. HE’S DEAD.','I DIDN’T SEE ANYTHING','oh my god oh my god','SOMEBODY GET A TEACHER','I’m gonna throw up','is he breathing??','RUN','I’m calling my mom','NO NO NO NO'];
function watchers(vic){return Object.keys(A).filter(k=>k!=='you'&&k!==vic&&A[k]&&!A[k].dead&&A[k].vis!==false&&K[k]&&!K[k].adult)}
function crowd(vic,lethal){
 const ws=watchers(vic);if(!ws.length)return;const vx=A[vic]?A[vic].x:A.you.x;let said=0;
 if(!lethal){
  for(const k of ws){const a=A[k];a.talking=1;a.tx=null;face(k,vic);const r=Math.random();
   if(r<.35){a.pose='film';hold(k,'phone')}else if(r<.75)a.pose='cheer';a.ex='smirk';
   if(a.extra&&Math.abs(a.x-vx)>44)walk(k,vx+(a.x<vx?-30:30)+rand(-8,8),80);
   if(said<3&&Math.random()<.7){said++;setTimeout(()=>bubbleIn(k,pick(LAUGH)),200+said*350)}}
  sfx('cheer');
  setTimeout(()=>{for(const k of ws){const a=A[k];if(!a||a.dead)continue;if(a.pose==='film'||a.pose==='cheer')a.pose=null;if(a.hold==='phone')hold(k,null);if(a.extra)a.talking=0}},4200);
  return}
 sfx('scream');
 for(const k of ws){const a=A[k];a.talking=1;a.tx=null;face(k,vic);const r=Math.random();
  const away=a.x<A.you.x?-24:344;
  if(!a.extra){a.pose='cover';a.ex='scared'}
  else if(r<.5){a.pose='cover';a.ex='scared';walk(k,away,105).then(()=>{if(A[k]&&(A[k].x<0||A[k].x>320))remove(k)})}
  else if(r<.68){a.pose='film';hold(k,'phone');a.ex='shock'}
  else if(r<.85){a.pose='kneel';a.ex='hurt';if(typeof stain==='function')stain(k,'puke',8);for(let i=0;i<8;i++)parts.push({x:a.x+a.dir*4,y:a.y-20,vx:a.dir*rand(10,40),vy:rand(-10,20),s:1,c:'#b8c050',life:.7})}
  else{a.pose='cover';a.ex='sad'}
  if(said<3){said++;setTimeout(()=>bubbleIn(k,a.pose==='film'?pick(['I’m posting this','this is going viral','(filming, shaking)']):a.pose==='kneel'?'*throwing up*':pick(SCREAM)),150+said*300)}}
}
const SOFT_BACK=[
 async id=>{A[id].pose='sob';A[id].ex='sad';bubbleIn(id,pick(['*sobbing*','why me','I just wanted to get to class','(crying) I’m telling my mom']))},
 async id=>{A[id].ex='angry';await say(id,pick(['You’re DEAD after school. My brother’s in juvie. He gets out Friday.','Okay. Okay. Remember my face. I’m remembering yours.','(spitting) Bitch.','I’m gonna key your bike. I don’t know which one’s yours. I’ll key all of them.']),'angry')},
 async id=>{A[id].ex='scared';bubbleIn(id,'I’M TELLING');await walk(id,A[id].x<160?-24:344,110);remove(id);D.apples=Math.max(0,(D.apples||0)-1);updateLoc();toast('Some kid snitched on you. −1 🍎')},
 async id=>{A[id].ex='scared';A[id].pose='cover';await walk(id,A[id].x<A.you.x?-24:344,120);remove(id)},
 async id=>{if(typeof swingBack==='function'){A[id].ex='angry';await say(id,'Oh you wanna go? You wanna GO?','angry');await swingBack(id)}}
];
async function victimReacts(id){if(!A[id]||A[id].dead)return;const r=Math.random();
 const f=r<.3?SOFT_BACK[0]:r<.55?SOFT_BACK[1]:r<.7?SOFT_BACK[2]:r<.85?SOFT_BACK[3]:SOFT_BACK[4];await f(id)}

const WALKERS=['adam','grieve','balduf','loach','coach','voss','fenwick','dahl'];
function teacherHere(){return Object.keys(A).find(k=>K[k]&&K[k].adult&&A[k].vis!==false&&!A[k].dead)}
const T_SOFT={coach:['(blowing the whistle) HEY. That’s LAPS. …Nice form though.','(not looking up) Walk it off. Both of you.'],voss:['(writing) Interesting. Do it again, slower. For science.'],kim:['(giggling) Again.'],shermian:['(smiling) Don’t you dare leave a mark where it shows, {PET}.'],adam:['Hey, hey, HEY. Kiddo. Use your words. Apple.'],grieve:['IN MY DAY that was called a handshake. Apple. Paperwork.'],balduf:['(fanning herself) Not in front of me, {PET}. Apple.'],loach:['That’s an apple, {PET}. And a detention. And a phone call home that I won’t make.']};
const T_KILL={coach:['(blowing the whistle twice) THAT’S what I want to see on Saturday. Detention anyway.','(clapping slowly) Follow-through. Finally. Somebody in this school has follow-through.'],voss:['(snapping on gloves) Don’t touch anything. I’ll need the rest of him for fourth period.','Thank you. I’ve been out of specimens since March.'],kim:['(clapping softly) A volunteer. And you didn’t even need a box.','(leaning down, whispering) You’re my favourite. Don’t tell the others.'],shermian:['(smiling) Mop’s in the closet, {PET}. Don’t make me ask twice.','(stepping over him) Good. He was always talking in my class.']};
async function teacherReacts(lethal,vic){
 let t=teacherHere(),walkedIn=0;
 if(!t&&lethal&&Math.random()<.5&&!TEST){const c=WALKERS.filter(x=>K[x]&&!A[x]&&!D.dead[x]);if(c.length){t=pick(c);const L=A.you.x>160;put(t,L?-20:340,L?1:-1,{y:150});walkedIn=1;await walk(t,clamp(A.you.x+(L?-60:60),24,296),120);await wait(200)}}
 if(!t)return;face(t,'you');const tn=K[t].n;
 if(!lethal){const ls=T_SOFT[t];
  if(KILLERS.includes(t)){await say(t,pick(ls||['…Carry on.']),'smirk');return}
  if(Math.random()<.25){A[t].ex='cold';await say(t,'(turning around very slowly, staring at the noticeboard) I didn’t see that. I get paid the same either way.','cold');return}
  A[t].ex='angry';await say(t,pick(ls||['I SAW that. That’s an apple, {PET}.']),'angry');D.apples=Math.max(0,(D.apples||0)-1);updateLoc();return}
 if(KILLERS.includes(t)){A[t].ex='smirk';if(t==='coach'){sfx('whistle');A[t].pose='cheer'}if(t==='kim')A[t].pose='cheer';
  if(t==='voss'&&A[vic]){await walk(t,A[vic].x+14,80);A[t].pose='kneel'}
  await say(t,pick(T_KILL[t]),'smirk');A[t].pose=null;if(typeof repAdd==='function')repAdd('feared',1,tn+' saw');return}
 A[t].ex='scared';
 if(walkedIn)await say(t,pick(['(walking in with a coffee) Morning, kids, who wants to— OH MY GOD.','(reading a memo) …Right, assembly is moved to— WHAT. WHAT IS THAT.']),'scared');
 const r=Math.random();
 if(r<.3){await say(t,pick(['Is that… is that BLOOD? Is that a… I’m gonna…','(swaying) I did my master’s in… in… oh no.']),'scared');
  if(typeof axDown==='function')await axDown(t,A[t].dir>0?-1:1,{air:4,far:10,blood:0});else A[t].pose='lie';
  await N(tn+' faints. Nobody catches '+(voiceOf(t).his==='her'?'her':'him')+'. A kid steps over the teacher to get to the vending machine.');return}
 if(r<.65){await say(t,pick(['STOP RIGHT THERE. DON’T YOU MOVE.','YOU. FREEZE. I’M CALLING THE— DON’T RUN. DON’T YOU RUN.']),'angry');
  sfx('whistle');const ok=await mash('RUN',{need:12,time:3});
  if(ok){await N('You’re gone before '+tn+' gets the walkie-talkie the right way up. You can hear them wheezing two halls away.');return}
  pose(t,'grab');await N(tn+' gets you by the hood. "OFFICE. NOW." Two apples gone, a form in triplicate. Nobody calls your parents. Nobody here ever calls anyone’s parents.');pose(t,null);
  D.apples=Math.max(0,(D.apples||0)-2);updateLoc();if(typeof repAdd==='function')repAdd('liked',-1);return}
 await say(t,pick(['(white) Oh my god. OH MY GOD. Office. NOW.','(dropping the coffee) …I’m going to need you to come with me. And I’m going to need a new career.']),'scared');
 D.apples=Math.max(0,(D.apples||0)-2);updateLoc();if(typeof repAdd==='function')repAdd('liked',-1);
 await N('Two apples gone and a form in triplicate. Nobody calls your parents. Nobody here ever calls anyone’s parents.')}
function pa(){const n=D.f.bgKills;const m={2:'📢 PA: “Reminder: no running in the halls. Also no killing. Mostly the killing.”',4:'📢 PA: “Would the student killing other students please stop. Tacos at lunch.”',7:'📢 PA: “Lockdown drill is cancelled because, honestly, what’s the point.”',10:'📢 PA: “Whoever you are… we’re all very scared of you. Have a good day.”'}[n];if(m)setTimeout(()=>{sfx('bell');toast(m)},1200)}
const dirTo=id=>A[id]&&A.you?(A[id].x>A.you.x?1:-1):1;

/* ---------- the menu ---------- */
const OPTS=[
 /* not lethal */
 {t:'Give them a wedgie.',ok:()=>1,run:async id=>{
  await walk('you',A[id].x-8,90);pose('you','grab');await say(id,'NO NO NO NOT THE—','scared');
  const ok=await mash('HOIST',{need:12,time:3});
  if(ok){pose('you','up');await tw(A[id],{z:10},300,'out');A[id].pose='up';A[id].ex='hurt';sfx('whoosh');await N('Clean off the floor. A noise comes out of them that you’ll hear at your wedding.');await tw(A[id],{z:0},250,'in')}
  else await N('The waistband snaps back. Both of you flinch.');
  pose('you',null);A[id].pose='cover';await walk(id,A[id].x<160?-20:340,100);remove(id)}},
 {t:'Take their lunch money.',ok:()=>1,run:async id=>{
  pose('you','reach');await say(id,'(handing it over) It’s… it’s for chicken nuggets.','scared');pose('you',null);
  const n=1+(Math.random()<.4?1:0);D.money=(D.money||0)+n;updateLoc();A[id].pose='sob';A[id].ex='sad';
  await N('+$'+n+'. It’s warm and damp. They sit down on the floor and cry into their sleeve.')}},
 {t:'Trip them.',ok:()=>1,run:async id=>{
  A[id].tx=null;await walk(id,A.you.x+(A[id].x<A.you.x?-4:4),70);pose('you','kick');sfx('thud');shake(.6);
  A[id].pose='lie';A[id].ex='hurt';pose('you',null);prop({t:'tooth',x:A[id].x+6,y:A[id].y+1});blood(A[id].x,A[id].y-4,6,null,40,A[id].y+2);
  await N('Face first. A tooth skips across the floor like a stone on a lake.');await wait(500);A[id].pose=null}},
 {t:'Pour your milk on their head.',ok:()=>1,run:async id=>{
  pose('you','up');sfx('splat');if(typeof stain==='function')stain(id,'milk',14);A[id].ex='shock';
  await say(id,'(dripping) …I’m lactose intolerant.','hurt');pose('you',null);await N('Everybody in the hall saw. That’s the punishment.')}},
 {t:'Give them a swirly.',ok:()=>D.room==='toilets',run:async id=>{
  await walk('you',A[id].x-8,90);pose('you','grab');A[id].pose='kneel';sfx('splash');
  for(let i=0;i<6;i++)parts.push({x:A[id].x+6,y:A[id].y-18,vx:rand(-30,30),vy:rand(-60,-20),s:1,c:'#9ac8f0',life:.8});
  await N('Flush. Flush again. The toilet is the old kind. It has opinions.');pose('you',null);A[id].pose=null;A[id].ex='hurt'}},
 {t:'Wet willy.',ok:()=>1,run:async id=>{
  pose('you','reach');await wait(300);A[id].ex='shock';await say(id,'(shuddering) WHY. WHY WOULD YOU DO THAT.','angry');pose('you',null);
  if(Math.random()<.3&&typeof swingBack==='function')await swingBack(id)}},
 /* lethal */
 {t:'Slam their head in a locker door.',k:1,ok:()=>HALLS.includes(D.room),run:async id=>{
  await walk('you',A[id].x-10,90);pose('you','grab');
  for(let i=0;i<4;i++){sfx('locker');shake(.8);blood(A[id].x,A[id].y-24,14,null,60,A[id].y+2);await wait(240)}
  pose('you',null);kill(id,'crush',{pool:32,bleed:3,spray:30});
  await N('The locker shuts properly on the fifth try. It never shuts properly again.')}},
 {t:'Scissors from the art room. In the neck.',k:1,ok:()=>1,run:async id=>{
  hold('you','scissors');await walk('you',A[id].x-12,90);
  if(typeof axKnifeTo==='function')await axKnifeTo('you',id);else await hit('you',id,{pose:'stab',blood:24});
  hold('you',null);if(typeof axDie==='function')await axDie(id,{pool:44});else kill(id,'lie',{pool:44});
  await N('Safety scissors. The school ran out of the safety kind in 2009.')}},
 {t:'Paper cutter. Head off. Then kick it.',k:1,ok:()=>1,run:async id=>{
  hold('you','cleaver');pose('you','overhead');await say(id,'Is that from ART? Is that the paper cutter blade?','scared');
  await wait(300);const h=await gHead(id,A.you.x<A[id].x?1:-1);pose('you',null);hold('you',null);
  if(h&&typeof kickHead==='function')await kickHead('you',h,110);
  await N('It bounces three times. Somebody in the stairwell yells GOAL.')}},
 {t:'Curb stomp.',k:1,ok:()=>1,run:async id=>{
  A[id].tx=null;await walk('you',A[id].x-6,90);pose('you','kick');sfx('thud');A[id].pose='lie';await wait(300);
  for(let i=0;i<3;i++){pose('you',null);await wait(180);pose('you','kick');sfx('crunch');shake(1.1);blood(A[id].x,A[id].y-6,20,null,70,A[id].y+2);await wait(200)}
  pose('you',null);kill(id,'crush',{pool:40,bleed:4,spray:40});await N('The floor polish is ruined. The janitor will take that personally.')}},
 {t:'Snap their neck.',k:1,ok:()=>1,run:async id=>{
  await walk('you',A[id].x-8,90);pose('you','grab');await wait(400);sfx('crunch');shake(.7);pose('you',null);
  kill(id,'lie',{pool:6,bleed:0,spray:2});await N('Like a celery stick. Their phone keeps playing the video they were watching.')}},
 {t:'Hold their head in the toilet.',k:1,ok:()=>D.room==='toilets',run:async id=>{
  await walk('you',A[id].x-8,90);pose('you','grab');A[id].pose='kneel';
  const ok=await mash('HOLD THEM DOWN',{need:18,time:4});
  if(!ok){pose('you',null);A[id].pose=null;await N('They get out, choking, and sprint out the door. They’ll remember your face.');await walk(id,340,120);remove(id);if(typeof grudgeOn==='function'&&K[id])grudgeOn(id,3);return 'escaped'}
  for(let i=0;i<4;i++){sfx('splash');await wait(300)}pose('you',null);kill(id,'lie',{pool:10,bleed:0,spray:0});await N('The bubbles stop. The toilet runs for a long time.')}},
 {t:'Push them in front of the 43.',k:1,ok:()=>D.room==='bus',run:async id=>{
  sfx('rumble');await N('The 43 is pulling in. It doesn’t slow down. It never slows down.');pose('you','grab');await wait(200);pose('you',null);
  sfx('crunch');shake(1.6);flash('#a00010',.4);kill(id,'lie',{pool:46,bleed:5,spray:70});await N('The driver opens the doors and says “Morning” to everybody.')}},
 {t:'Javelin. From the shed.',k:1,ok:()=>D.room==='field'||D.room==='gym',run:async id=>{
  hold('you','javelin');pose('you','throw');await wait(350);hold('you',null);pose('you',null);sfx('whoosh');await wait(200);sfx('squelch');shake(1);
  A[id].ex='shock';await wait(500);kill(id,'lie',{pool:40,bleed:4,spray:30});await N('Coach, from across the field, holding a stopwatch: “…Personal best.”')}},
 /* ---- new: not lethal ---- */
 {t:'Punch them in the stomach.',ok:()=>1,run:async id=>{
  await axLunge('you',id,{pose:'punch',hit:{blood:0,kb:6,sfx:SFX.smack,stop:.12}});popW(id,'OOF');A[id].pose='kneel';
  await say(id,'(no air) …h… hhhh…','hurt');await wait(500);A[id].pose=null}},
 {t:'Slap them across the face.',ok:()=>1,run:async id=>{
  await axLunge('you',id,{pose:'reach',hit:{blood:0,kb:9,sfx:SFX.smack,stop:.16,ex:'shock'}});popW(id,'SLAP!','#ff8a8a');
  await say(id,pick(['DID YOU JUST SLAP ME','…my mom doesn’t even slap me','(holding their cheek) that’s gonna leave a HANDPRINT']),'shock')}},
 {t:'Headbutt them.',ok:()=>1,run:async id=>{
  const d=dirTo(id);await axLunge('you',id,{pose:'headbutt',hit:{blood:12,kb:10,teeth:1,shake:1.1,stop:.14}});popW(id,'CRACK');
  await axDown(id,d,{air:6,far:14,blood:6});await axUp(id,{});await N('They get up with a nosebleed and a new respect for foreheads.')}},
 {t:'Beat them up.',ok:()=>1,run:async id=>{
  const ok=await mash('BEAT THEM UP',{need:10,time:3});const n=ok?4:2,W=['POW','WHAM','BAM','KO!'];
  for(let i=0;i<n&&A[id];i++){await axLunge('you',id,{pose:i%2?'kick':'punch',hold:30,ms:80,hit:{blood:i>1?10:4,kb:5,teeth:i===n-1?2:0,stop:.08}});popW(id,W[i]);await wait(60)}
  if(A[id]){await axDown(id,dirTo(id),{air:8,far:16,blood:8});if(ok){A[id].ex='hurt';await N('They stay down. Somebody does a ten-count. Somebody rings an imaginary bell.')}else await axUp(id,{})}}},
 {t:'Throw them into the lockers.',ok:()=>HALLS.includes(D.room),run:async id=>{
  await axLunge('you',id,{pose:'grab',hit:{blood:4,kb:4,sfx:SFX.locker,shake:1.2,stop:.15}});popW(id,'CLANG');
  A[id].pose='kneel';await wait(400);await say(id,'(sliding down the locker) …ow. Ow. That one had a padlock on it.','hurt');A[id].pose=null}},
 {t:'Smash their phone.',ok:()=>1,run:async id=>{
  hold(id,'phone');await wait(250);pose('you','reach');hold(id,null);hold('you','phone');await wait(250);pose('you','slam');sfx('crunch');shake(.6);
  for(let i=0;i<10;i++)parts.push({x:A.you.x+A.you.dir*8,y:A.you.y-2,vx:rand(-40,40),vy:rand(-50,-10),s:1,c:i%2?'#cfe8ff':'#222',life:.6});
  hold('you',null);pose('you',null);popW(id,'CRUNCH');A[id].pose='kneel';A[id].ex='sad';
  await say(id,'(on their knees, holding the pieces) MY STREAK. I HAD A FOUR HUNDRED DAY STREAK.','hurt')}},
 {t:'Noogie. A long one.',ok:()=>1,run:async id=>{
  await walk('you',A[id].x-8,90);pose('you','grab');A[id].pose='kneel';
  const ok=await mash('NOOGIE',{need:10,time:2.6});for(let i=0;i<(ok?6:2);i++){sfx('blip');A[id].shake=.5;await wait(110)}
  pose('you',null);A[id].pose=null;popW(id,ok?'FRIED':'MEH');await say(id,ok?'MY HAIR. I DID MY HAIR THIS MORNING. FOR A GIRL.':'…is that it?','angry')}},
 /* ---- new: lethal ---- */
 {t:'Baseball bat. Swing for the fences.',k:1,ok:()=>1,run:async id=>{
  const d=dirTo(id);hold('you','bat');await axLunge('you',id,{pose:'overhead',hit:{blood:30,kb:16,teeth:3,shake:1.5,stop:.2}});popW(id,'HOME RUN!','#ff6a6a');
  await axDown(id,d,{air:16,far:26,blood:20,zoom:1.25,slow:.3});hold('you',null);kill(id,'lie',{pool:40,bleed:4,spray:16});
  await N('The bat has a dent in it now. So does the kid. Only one of them was aluminium.')}},
 {t:'Fire axe from the glass case.',k:1,ok:()=>1,run:async id=>{
  sfx('crunch');for(let i=0;i<12;i++)parts.push({x:A.you.x,y:A.you.y-30,vx:rand(-50,50),vy:rand(-40,10),s:1,c:'#cfe8ff',life:.6});
  await N('IN CASE OF EMERGENCY, BREAK GLASS. This counts.');hold('you','fireaxe');
  await axLunge('you',id,{pose:'overhead',slash:18,hit:{blood:40,kb:6,gibs:5,shake:1.6,stop:.22}});popW(id,'THUNK','#ff6a6a');
  hold('you',null);await axDie(id,{pool:50,bleed:5});await N('The fire alarm doesn’t go off. It’s an axe, not a fire. The alarm is very literal.')}},
 {t:'Chair. Wrestling rules.',k:1,ok:()=>1,run:async id=>{
  const d=dirTo(id);hold('you','chair');await axLunge('you',id,{pose:'overhead',hit:{blood:16,kb:14,shake:1.4,stop:.18}});popW(id,'BAH GAWD','#ff6a6a');
  await axDown(id,d,{air:10,far:20,blood:10});await walk('you',A[id].x-d*12,90);pose('you','slam');sfx('crunch');shake(1.6);blood(A[id].x,A[id].y-6,24,null,70,A[id].y+2);
  hold('you',null);pose('you',null);kill(id,'crush',{pool:36,bleed:4,spray:20});await N('Somebody in the crowd screams “THAT MAN HAS A FAMILY”. He doesn’t. He’s fourteen.')}},
 {t:'Choke them out.',k:1,ok:()=>1,run:async id=>{
  await walk('you',A[id].x-8,90);pose('you','grab');A[id].pose='choke';A[id].ex='hurt';
  const ok=await mash('SQUEEZE',{need:16,time:4});
  if(!ok){pose('you',null);A[id].pose=null;await N('They elbow you in the ribs and get loose, gasping, purple.');await walk(id,A[id].x<160?-24:344,130);remove(id);return 'escaped'}
  for(let i=0;i<4;i++){sfx('blip');A[id].shake=.6;await wait(250)}pose('you',null);await axDie(id,{pool:2,bleed:0});popW(id,'...','#c8c8d8');
  await N('Their sneakers squeak on the floor for a while. Then they don’t.')}},
 {t:'Pen. In the eye.',k:1,ok:()=>1,run:async id=>{
  hold('you','pen');await axKnifeTo('you',id,{slash:8,hit:{blood:18,kb:3,stop:.2}});popW(id,'SHLUK','#ff6a6a');
  await say(id,'AAAAGH MY EYE. MY EYE.','hurt');hold('you',null);await axDie(id,{pool:24});await N('A four-colour pen. It’s on blue. It’ll be on blue forever.')}},
 {t:'Throw them down the stairs.',k:1,ok:()=>!!(WORLD[D.room]&&WORLD[D.room].doors.some(d=>d.stairs)),run:async id=>{
  const sx=WORLD[D.room].doors.find(d=>d.stairs).x,d=sx>A[id].x?1:-1;
  await walk('you',A[id].x-d*10,90);pose('you','grab');await Promise.all([walk(id,sx,70),walk('you',sx-d*14,70)]);
  await say(id,'wait wait wait not the STAIRS—','scared');pose('you','reach');sfx('whoosh');A[id].vis=false;await wait(200);
  for(let i=0;i<6;i++){sfx('thud');shake(.5);await wait(180+i*20)}popW('you','THUD THUD THUD');pose('you',null);
  D.dead[id]=1;remove(id);await N('Forty-one steps. You count every one. So does the kid, out loud, until about twenty.')}},
 {t:'Padlock in a sock.',k:1,ok:()=>1,run:async id=>{
  hold('you','padlock');for(let i=0;i<3&&A[id];i++){await axLunge('you',id,{pose:'overhead',hold:40,ms:90,hit:{blood:14+i*8,kb:4,shake:1+i*.2,stop:.1,teeth:i}});popW(id,['CLONK','CLONK','CLONK.'][i],'#ff8a6a')}
  hold('you',null);if(A[id])await axDie(id,{pool:34});await N('It’s a combination lock. The combination is 4-12-36. That’s not important. It’s just in your head now.')}},
 {t:'Medicine ball. Full power.',k:1,ok:()=>['gym','wing_sports','field'].includes(D.room),run:async id=>{
  const d=dirTo(id);hold('you','medball');pose('you','throw');await wait(250);hold('you',null);pose('you',null);sfx('whoosh');await wait(150);
  await axImpact(id,d,{blood:24,kb:18,shake:1.6,stop:.2,teeth:2});popW(id,'BOOM','#ff6a6a');await axDown(id,d,{air:12,far:22,blood:16});kill(id,'lie',{pool:36,bleed:3,spray:10});
  await N('Twelve pounds. Coach always said “use your legs”. You used your legs.')}},
];

function punishMenu(id){
 const pool=OPTS.filter(o=>o.ok());const soft=pool.filter(o=>!o.k),hard=pool.filter(o=>o.k);
 const sh=a=>a.slice().sort(()=>Math.random()-.5);
 const pickRoomFirst=a=>a.sort((x,y)=>(y.ok.toString().includes('D.room')?1:0)-(x.ok.toString().includes('D.room')?1:0));
 return pickRoomFirst(sh(soft)).slice(0,4).concat(pickRoomFirst(sh(hard)).slice(0,4));
}

/* punish anyone: background kids and quest targets share this.
   o: {title, line, ex, fight (chance they pull a knife), noLeave, lethalOnly, softOnly}
   returns {move, lethal, killed, escaped, left} */
const ON_PUNISH=window.ON_PUNISH=window.ON_PUNISH||[];
async function punishTarget(id,o){o=o||{};
 const a=A[id];if(!a)return{left:1};a.tx=null;a.talking=0;face(id,'you');face('you',id);
 await say(id,o.line||pick(['what','…can I help you?','bro why are you standing so close','(taking out one earbud) huh?','I didn’t do anything']),o.ex||'shock');
 let menu=punishMenu(id);
 if(o.lethalOnly)menu=menu.filter(m=>m.k);if(o.softOnly)menu=menu.filter(m=>!m.k);
 const opts=menu.map(m=>({t:m.t,tag:m.k?'🩸':''}));if(!o.noLeave)opts.push({t:o.leave||'“Nice shoes.” Leave them alone.'});
 const c=await choose(opts,o.title||'Some kid.');
 if(c===menu.length){if(!o.noLeave&&!o.title){A[id].ex='blush';await say(id,'…thanks?','blush')}return{left:1}}
 const m=menu[c];if(!A[id]||!A.you)return{left:1};
 if(m.k&&await fightsBack(id,o.fight)){}
 const r=await m.run(id);
 D.f.bgHits=(D.f.bgHits||0)+1;
 const res={move:m.t,lethal:!!m.k,escaped:r==='escaped',killed:!!(m.k&&r!=='escaped')};
 if(res.killed){D.dead[id]=1;D.f.bgKills=(D.f.bgKills||0)+1;crowd(id,true);await wait(700);if(typeof repAdd==='function')repAdd('feared',1,o.title||'Some kid');await teacherReacts(true,id);pa()}
 else if(!m.k){crowd(id,false);if(D.f.bgHits%3===0&&typeof repAdd==='function')repAdd('feared',1);await wait(500);if(!o.title&&A[id]&&!A[id].dead&&A[id].vis!==false)await victimReacts(id);await teacherReacts(false,id)}
 for(const f of ON_PUNISH){try{await f(id,res)}catch(e){if(TEST)throw e}}
 return res}
window.punishTarget=punishTarget;
async function messWith(id){
 const res=await punishTarget(id);
 if(A[id]&&!A[id].dead&&!res.killed){A[id].extra=1;A[id].talking=0}
 return 'stay'}

/* the menu as an interactable: any background kid in roam */
{const _it=interactables;interactables=function(){const l=_it();
 if(!D||D.weekend||busy||(typeof atHome==='function'&&atHome())||window.NOEXTRAS)return l;
 for(const id in A){const a=A[id];if(!a||!a.extra||a.dead||!a.vis||a.x<8||a.x>312)continue;
  l.push({x:a.x,spot:{label:'Mess with this kid',short:'SOME KID',free:1,run:async()=>{const nid=A[id]?claim(id):null;if(!nid)return 'stay';return messWith(nid)}},label:'Mess with this kid'})}
 return l}}

/* everybody talks about it */
{const _mg=window.MOREGOSSIP;window.MOREGOSSIP=function(){const g=_mg?_mg():[];
 if(D&&D.f&&D.f.bgKills){g.push('someone killed a kid by the lockers. a RANDOM kid','i’m not walking that hall alone anymore','they still haven’t mopped it up');
  if(D.f.bgKills>=3)g.push('there’s a serial killer at this school and it’s not even a teacher','don’t make eye contact. just don’t')}
 return g}}

DEATHS.somekid={name:'Some Kid',desc:'You picked a random kid to kill. He had a knife in his sock. Random kids always have something in their sock.',hint:'Mash to get the knife off him.'};
}
