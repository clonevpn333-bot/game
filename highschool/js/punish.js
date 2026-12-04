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

async function teacherReacts(lethal){
 const t=Object.keys(A).find(k=>K[k]&&K[k].adult&&A[k].vis&&!A[k].dead);
 if(!t)return;face(t,'you');
 if(!lethal){await say(t,pick(['I SAW that. That’s an apple.','Hands to yourself. Apple. Now.']),'angry');D.apples=Math.max(0,(D.apples||0)-1);updateLoc();return}
 if(KILLERS.includes(t)){
  await say(t,pick({coach:['(nodding slowly) …Good follow-through. Detention anyway. Paperwork.'],voss:['(taking a sample) Thank you. I’ll need the rest of him after school.'],kim:['(clapping softly) A volunteer. And you didn’t even need a box.'],shermian:['(smiling) Mop’s in the closet, dear. Don’t make me ask twice.']}[t]||['…Clean that up.']),'smirk');
  if(typeof repAdd==='function')repAdd('feared',1,K[t].n+' saw')}
 else{await say(t,'(white) Oh my god. OH MY GOD. Office. NOW.','scared');D.apples=Math.max(0,(D.apples||0)-2);updateLoc();
  if(typeof repAdd==='function')repAdd('liked',-1);await N('Two apples gone and a form in triplicate. Nobody calls your parents. Nobody here ever calls anyone’s parents.')}
}
/* sometimes they don't go quietly */
async function fightsBack(id){
 if(Math.random()>.15)return false;
 hold(id,'knife');pose(id,'stab');A[id].ex='angry';
 await say(id,pick(['(pulling a knife from his sock) Not today.','You picked the wrong kid, bro.']),'angry');pose(id,null);
 const ok=await mash('GET THE KNIFE OFF HIM',{need:16,time:3.5});
 if(!ok){await hit(id,'you',{pose:'stab',blood:30,dmg:3});await die('somekid')}
 hold(id,null);await N('You twist it out of his hand. It clatters under a locker. He’s still in front of you.');return true}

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
  A[id].ex='shock';await wait(500);kill(id,'lie',{pool:40,bleed:4,spray:30});await N('Coach, from across the field, holding a stopwatch: “…Personal best.”')}}
];

function punishMenu(id){
 const pool=OPTS.filter(o=>o.ok());const soft=pool.filter(o=>!o.k),hard=pool.filter(o=>o.k);
 const sh=a=>a.slice().sort(()=>Math.random()-.5);
 const pickRoomFirst=a=>a.sort((x,y)=>(y.ok.toString().includes('D.room')?1:0)-(x.ok.toString().includes('D.room')?1:0));
 return sh(soft).slice(0,3).concat(pickRoomFirst(sh(hard)).slice(0,3));
}

async function messWith(id){
 const a=A[id];if(!a)return;a.tx=null;a.talking=0;face(id,'you');face('you',id);
 await say(id,pick(['what','…can I help you?','bro why are you standing so close','(taking out one earbud) huh?','I didn’t do anything']),'shock');
 const menu=punishMenu(id);
 const c=await choose(menu.map(o=>({t:o.t,tag:o.k?'🩸':''})).concat([{t:'“Nice shoes.” Leave them alone.'}]),'Some kid.');
 if(c===menu.length){A[id].ex='blush';await say(id,'…thanks?','blush');A[id].extra=1;A[id].talking=0;return 'stay'}
 const o=menu[c];if(!A[id]||!A.you)return 'stay';
 if(o.k&&await fightsBack(id)){}
 const r=await o.run(id);
 D.f.bgHits=(D.f.bgHits||0)+1;
 if(o.k&&r!=='escaped'){D.f.bgKills=(D.f.bgKills||0)+1;await scatter(id);if(typeof repAdd==='function')repAdd('feared',1,'Some kid');await teacherReacts(true)}
 else if(!o.k){if(D.f.bgHits%3===0&&typeof repAdd==='function')repAdd('feared',1);await teacherReacts(false)}
if(A[id]&&!A[id].dead&&!o.k){A[id].extra=1;A[id].talking=0}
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
