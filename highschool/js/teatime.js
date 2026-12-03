'use strict';
/* =====================================================================
   @HIGHGATE.TEA, REBUILT (both versions; replaces the old whodunit,
   which the user found boring and confusing).
   ONE CLEAR IDEA: an anonymous account posts everyone's secrets. It just
   DM'd you: "ur next. 3:15 tomorrow." Find out who runs it before then.
   THE DROP   cafeteria, break/lunch, day 2+: every phone buzzes at once,
              the post goes up on a giant phone, Arjun flips a table,
              then the DM to you. The deadline is home time TOMORROW.
   THE PLAN   pick one (explained in plain words):
     trap  — tell four people four different FAKE secrets; whichever one
             gets posted, that's who
     trace — Mrs. Byte traces the posts to a room; catch them mid-post
     phone — the account runs on a burner charging in the locker room;
             grab it, the lock screen gives them away
   THE REVEAL cafeteria at lunch (or where you caught them): who it is was
              rolled at the start: Kaylee 55 / Pat 20 / Nivaan 15 /
              Brayden 9 / Ms. Shermian 1 (the Other Miss)
     delete it (tug of war; lose = the phone lands in Pat's fryer:
                FRYER FIRE, death 'fryer') · take it over (your one post:
                Coach's bin bags = evidence, or roast the whole school) ·
                read it out on a table (RIOT: hold them back, death 'piled')
   Too slow: home time tomorrow the account posts YOU ('exposedyou', bad).
   ===================================================================== */
{
const day=()=>typeof cal==='function'?cal():1;
const roll=p=>Math.random()<p;
const alive=k=>K[k]&&!(D.dead||{})[k];
const TE=()=>{D.f.te=D.f.te||{s:0,f:{}};return D.f.te};
const ready=()=>D&&!D.weekend&&!D.done.tea;

/* out with the old whodunit */
if(typeof dropHooks==='function')dropHooks('tea');for(let i=SPOTS.length-1;i>=0;i--)if(SPOTS[i].mis==='tea')SPOTS.splice(i,1);
if(typeof JOBS!=='undefined')delete JOBS.tea;delete MIS.tea;
mission('tea',{name:'@highgate.tea',icon:'☕',who:['nivaan','kaylee','pat'],
 goal:'Someone anonymous is posting everyone’s secrets. You’re next, at 3:15 tomorrow. Find out who runs it first.',
 blurb:'@highgate.tea posts everyone’s worst secrets. It just DM’d you: “ur next. 3:15 tomorrow.”',
 parts:['The drop','The plan','The reveal'],
 tips:['Break or lunch, the Cafeteria. Every phone is about to go off.','Wherever the plan sends you. Check the tracker.','Lunch, the Cafeteria. Face them.'],
 variants:{deleted:'Deleted',fried:'Deep fried',takeover:'You are the tea',roast:'Roast of Highgate',riot:'The riot',mob:'Let them have it',shermian:'Miss sees everything (1%)',exposedyou:'Too slow'}});
if(typeof OUTCOME_FIX!=='undefined'){for(const v of['deleted','takeover','roast','fried'])OUTCOME_FIX['tea:'+v]='good';OUTCOME_FIX['tea:riot']='messy';OUTCOME_FIX['tea:mob']='messy';OUTCOME_FIX['tea:shermian']='bad';OUTCOME_FIX['tea:exposedyou']='bad'}
try{if(typeof FEATURED!=='undefined')FEATURED.add('tea')}catch(e){}
DEATHS.fryer={name:'Extra Crispy',desc:'The phone went in the fryer. The fryer went up. You were standing next to the fryer.',hint:'Win the tug of war, or get away from Pat’s fryer.'};
DEATHS.piled={name:'Dog Pile',desc:'Everyone @highgate.tea ever posted about landed on the same table. You were under it.',hint:'Hold the crowd back, or don’t read it out on a table.'};

const WHO={kaylee:'Kaylee',pat:'Pat',nivaan:'Nivaan',brayden:'Brayden',shermian:'Ms. Shermian'};
const FAKE={kaylee:'MR ADAM IS SECRETLY SEVEN FEET TALL',nivaan:'A RACCOON NAMED GREG LIVES IN THE VENDING MACHINE',pat:'COACH CRIES AT CARTOON MOVIES',brayden:'AIDAN HAS A DRIVING LICENSE'};
const MOTIVE={kaylee:'(not even sorry) Information is money, babe. I run a market. Did you think the market sells SNACKS?',
 pat:'(wiping the counter) Twenty-two years of you lot talking about me like I can’t hear. I can hear. I can hear EVERYTHING. I just started writing it down.',
 nivaan:'(not looking up from his phone) Content, bro. Chat needed content. I was gonna tell you. I was gonna tell you at a hundred thousand followers.',
 brayden:'(shrugging) I was bored. I’m in eighth grade. Everything is boring. You lot are NOT boring.',
 shermian:'(smiling, not blinking) Miss sees everything, sweetie. Miss has always seen everything. Miss just never had an APP before.'};
function rollWho(){const r=Math.random();if(r<.01)return'shermian';if(r<.56)return'kaylee';if(r<.76)return'pat';if(r<.91)return'nivaan';return'brayden'}
const culprit=()=>{const c=TE();if(!c.who||!alive(c.who))c.who=['kaylee','pat','nivaan','brayden'].find(alive)||'kaylee';return c.who};

/* the account's period posts (missions-f TEA): no more David hint */
try{TEA[6]='coach has been carrying bin bags to his shed since 7am. normal guy behavior 🗑️';TEA[7]='who’s next? 👀 (it’s one of u. it’s always one of u)'}catch(e){}

/* the giant phone that shows a post */
{const _dp=drawProp;drawProp=function(p){if(p.t!=='teapost')return _dp(p);const x=Math.round(p.x),y=Math.round(p.y),w=150,h=70;
 R(x-2,y-2,w+4,h+4,'#1a1a1a');R(x,y,w,h,'#fafafa');R(x,y,w,12,'#c0408a');px('@HIGHGATE.TEA',x+4,y+3,'#ffffff');
 const L=String(p.txt||'').toUpperCase().match(/.{1,34}(\s|$)/g)||[];L.slice(0,5).forEach((l,i)=>px(l.trim(),x+4,y+16+i*8,'#1a1a1a'));
 R(x+4,y+h-10,6,5,'#e04060');px(String(p.likes||'4.1K'),x+12,y+h-10,'#6a6a6a');return}}
{const _dp=drawProp;drawProp=function(p){if(p.t!=='teaphone')return _dp(p);const x=Math.round(p.x),y=Math.round(p.y);
 if(p.cable){R(x+1,y+6,1,p.cable,'#e8e8e8');R(x-1,y+5,5,1,'#888')}R(x-1,y-1,5,8,'#1a1a1a');R(x,y,3,6,(Math.floor(T*3)%2)?'#c0408a':'#7ac0ff');return}}

/* ---------- THE DROP ---------- */
async function theDrop(){
 const c=TE();c.who=c.who||rollWho();
 const cast={you:[90,1,{y:156}]};for(const [k,x] of[['arjun',170],['kid1',210],['kid2',240],['kid3',130],['nivaan',60]])if(alive(k))cast[k]=[x,x<100?1:-1,{y:148}];
 scene('canteen',cast,true);cue('tension',true);
 SFX.beep&&SFX.beep();for(const k of Object.keys(cast))if(A[k]&&k!=='you')pose(k,'phone');shake(.4);
 await N('Every phone in the cafeteria buzzes at the same time. Every single one.');
 const pst=prop({t:'teapost',x:160,y:38,layer:90,txt:'ARJUN STILL SLEEPS WITH A NIGHTLIGHT SHAPED LIKE A DOLPHIN',likes:'812'});
 await wait(TEST?0:1400);
 if(A.arjun){pose('arjun',null);await say('arjun','(standing up so fast the bench scrapes) WHO. WHO SENT THAT. IT’S A WHALE. IT’S A WHALE NIGHTLIGHT.','angry');pose('arjun','slam');SFX.crash&&SFX.crash();shake(1);await wait(TEST?0:500);pose('arjun',null)}
 pst.hide=1;SFX.beep&&SFX.beep();
 await dms('@highgate.tea','anonymous',[['them','hey','now'],['them','ur next','now'],['them','3:15 tomorrow. i know what u did','now']],{});
 await N('You have until home time tomorrow to find out who runs it.');
 c.s=1;c.due=day()+1;part('tea',1);
 const opts=[['THE TRAP: tell four people four different fake secrets. Whichever one gets posted, that’s who.','trap'],['TRACE IT: Mrs. Byte in ICT can see where the posts come from.','trace'],['THE PHONE: it has to charge somewhere. Find the burner phone.','phone']];
 c.path=opts[await choose(opts.map(o=>o[0]),'HOW DO YOU CATCH THEM')][1];
 toast('@highgate.tea: '+({trap:'tell the fake secrets in the Cafeteria (break or lunch)',trace:'Mrs. Byte, the ICT room (any free time)',phone:'the locker room by the gym (any free time)'}[c.path]));return 'stay'}
hook({mis:'tea',period:[2,4],room:'canteen',who:'auto',cond:()=>ready()&&TE().s===0&&day()>=2&&!(typeof atHome==='function'&&atHome()),run:theDrop});

/* ---------- THE PLANS ---------- */
spot({mis:'tea',room:'canteen',period:[2,4],x:170,y:150,label:'Tell four people four fake secrets',short:'TRAP',cond:()=>ready()&&TE().s===1&&TE().path==='trap'&&!TE().f.told,run:async()=>{
 const c=TE();const sus=['kaylee','nivaan','pat','brayden'].filter(alive);
 const cast={you:[60,1,{y:156}]};sus.forEach((k,i)=>cast[k]=[110+i*52,-1,{y:k==='pat'?140:148}]);scene('canteen',cast,true);
 for(const k of sus){await walk('you',A[k].x-16,90);face('you',1);await say('you','(whispering) Don’t tell anyone. '+FAKE[k].toLowerCase().replace(/^./,m=>m.toUpperCase())+'.');
  const ok=await meter('SELL IT',{speed:1.1,zone:.3,hot:.1,info:'Keep a straight face.'});await say(k,ok?'(eyes wide) …No WAY.':'(squinting) …Sure. Okay. Sure.',ok?'shock':'smirk')}
 c.f.told=day()*10+D.period;toast('Now wait. Next free period, see what gets posted.');return 'stay'}});
spot({mis:'tea',room:'ict',period:[0,2,4,6],x:170,y:150,label:'Ask Mrs. Byte to trace @highgate.tea',short:'TRACE',cond:()=>ready()&&TE().s===1&&TE().path==='trace'&&!TE().f.traced,run:async()=>{
 const c=TE();scene('ict',{byte:[200,-1,{y:146}],you:[150,1,{y:156}]},true);
 await say('byte','(cracking her knuckles) Anonymous? Nothing on MY network is anonymous, sweetheart. Hold this cable. Don’t breathe on it.','smirk');
 const ok=await vgSimon(5,'TRACE THE SIGNAL');
 const room={kaylee:'the art room',pat:'the cafeteria kitchen',nivaan:'the library',brayden:'the boys’ bathroom',shermian:'every room at once'}[culprit()];
 await say('byte',ok?'(pointing at a blinking dot) There. Right now. It’s posting from '+room+'.':'(frowning) Something’s bouncing it. Best guess: '+room+'. Go. GO.','shock');
 c.f.traced=1;c.f.caught=ok?1:0;toast('Get to the Cafeteria at lunch. They post at lunch.');return 'stay'}});
spot({mis:'tea',room:'lockers',period:[0,2,4,6],x:200,y:150,label:'A phone charging behind the lockers',short:'PHONE',cond:()=>ready()&&TE().s===1&&TE().path==='phone'&&!TE().f.burner,run:async()=>{
 const c=TE();scene('lockers',{you:[150,1,{y:156}]},true);
 const ph=prop({t:'teaphone',x:214,y:96,cable:30,layer:5});await walk('you',205,80);face('you',1);
 await N('Taped to the side of the last locker: a cheap phone on a long charger. It buzzes. It’s logged in to @highgate.tea.');
 put('coach',-14,1,{y:146});await walk('coach',60,50);await say('coach','(from the door) WHO’S IN MY LOCKER ROOM.','yell');
 pose('you','reach');const ok=await mash('RIP IT OFF THE WALL',{need:14,time:2.5,info:'Coach is coming. MASH!'});pose('you',null);
 if(!ok){A.you.hurt=Math.min(3,(A.you.hurt||0)+1);await N('Coach throws a dodgeball at you without looking. It hits. You get the phone anyway.')}
 await N('The lock screen photo: '+{kaylee:'Kaylee, flipping off a mirror.',pat:'a ladle. Just a ladle. In soft light.',nivaan:'Nivaan’s own face. Of course.',brayden:'Brayden’s dog, in sunglasses.',shermian:'you. Asleep. In your own bed. Last night.'}[culprit()]);
 pose('you',null);give&&give('burner');c.f.burner=1;toast('You know who it is. The Cafeteria at lunch.');return 'stay'}});
if(typeof ITEMS!=='undefined')ITEMS.burner='A burner phone, logged in to @highgate.tea';

/* ---------- THE REVEAL ---------- */
spot({mis:'tea',room:'canteen',period:[4],x:150,y:150,label:'Face whoever runs @highgate.tea',short:'TEA',cond:()=>{const c=TE();if(!ready()||c.s!==1)return false;
 if(c.path==='trap')return !!c.f.told&&c.f.told!==day()*10+D.period;if(c.path==='trace')return !!c.f.traced;return !!c.f.burner},run:async()=>{window.NOEXTRAS=1;for(const k of Object.keys(A))if(A[k]&&A[k].extra)delete A[k];try{await teaReveal()}finally{window.NOEXTRAS=0}}});
async function teaReveal(){
 const c=TE(),w=culprit();
 const cast={you:[80,1,{y:156}]};if(w!=='shermian')cast[w]=[200,-1,{y:w==='pat'?140:148,pose:'phone'}];else cast.shermian=[200,-1,{y:146}];
 for(const [k,x] of[['arjun',250],['kid1',280],['kid2',120],['kid3',40]])if(alive(k)&&k!==w)cast[k]=[x,x<150?1:-1,{y:150}];
 scene('canteen',cast,true);cue('tension',true);
 if(c.path==='trap'){SFX.beep&&SFX.beep();const pst=prop({t:'teapost',x:160,y:38,layer:90,txt:w==='shermian'?'I KNOW YOU ARE READING THIS':FAKE[w],likes:'2.3K'});
  await N(w==='shermian'?'The new post isn’t any of the secrets you told. Nobody else has seen it. It’s only on your phone.':'The new post. You only told that one to one person.');await wait(TEST?0:900);pst.hide=1}
 await walk('you',A[w].x-20,80);face('you',1);
 if(w==='shermian'){await say('shermian',MOTIVE.shermian,'happy');await N('Her phone screen is the account. Every post since 1987, scrolling, scrolling.');
  const ch=await choose(['Grab the phone.','Walk away. Don’t look back.']);
  if(ch===0){pose('you','grab');await mash('GRAB IT',{need:16,time:3,info:'MASH!'});pose('you',null);await N('You get it. The screen says “ok :)”. Then it posts a photo of your bedroom, from inside your closet, tonight’s date.')}
  else await N('You walk away. Your phone buzzes the whole way down the corridor. You don’t look.');
  c.s=2;part('tea',2);await complete('tea','shermian');return}
 await say(w,MOTIVE[w],w==='pat'?'cold':'smirk');
 const ch=await choose(['Delete the account. Right now.','Take it over. One post. Yours.','Stand on the table and read out who it is.'],'@HIGHGATE.TEA IS '+WHO[w].toUpperCase());
 c.s=2;part('tea',2);
 if(ch===0){pose('you','grab');pose(w,'grab');const ok=await mash('TUG OF WAR',{need:20,time:3,info:'Get the phone. MASH!'});pose('you',null);pose(w,null);
  if(ok){SFX.ding&&SFX.ding();await N('Settings. Delete account. Are you sure? Yes. Are you REALLY sure? YES.');await say(w,'(watching it go) …That was two years of work.','sad');
   await say(w,'(picking a fork up off the nearest tray) TWO. YEARS.','angry');pose(w,'stab');
   const dodge=await meter('DODGE THE FORK',{speed:1.6,zone:.24,info:'Move when it comes down.'});pose(w,null);
   if(dodge){await tw(A[w],{x:A.you.x-4},180);await N(WHO[w]+' misses, goes straight past you, and puts both hands flat into the hot-food counter. The tray of stew is at a rolling boil.');
    SFX.squelch&&SFX.squelch();shake(1.4);pose(w,'hurt');blood(A[w].x,A[w].y-12,14,null,60,A[w].y+2);
    await N('The sound '+WHO[w]+' makes clears the whole cafeteria. The skin on both hands stays on the counter when the hands come off it.')}
   else{SFX.squelch&&SFX.squelch();shake(1.6);flash('#a00010',.4);pose('you','hurt');blood(A.you.x+4,A.you.y-14,20,-1,70,A.you.y+2);
    await N('The fork goes through the back of your hand and into the table. All four prongs. '+WHO[w]+' leaves it there.');pose('you',null)}
   await complete('tea','deleted');return}
  const fp=prop({t:'teaphone',x:A.you.x+10,y:120,layer:30});tw(fp,{x:70,y:100},TEST?1:700);
  await N('The phone flies out of both your hands. Over the counter. Into Pat’s fryer.');fp.hide=1;SFX.fire&&SFX.fire();const fl=prop({t:'fire',x:70,y:112,n:12,big:1,layer:20});shake(1.4);
  const run=await mash('GET AWAY FROM THE FRYER',{need:16,time:2.4,info:'MASH!'});if(!run)await die('fryer');
  await say(w,'MY PHONE—','scream');await walk(w,74,140);pose(w,'reach');await tw(A[w],{y:118},200);SFX.fire&&SFX.fire();flash('#ffb050',.6);shake(2);
  await N(WHO[w]+' goes over the counter after it, arms first, into four gallons of oil at three hundred and fifty degrees.');
  kill(w,'lie',{pool:16,bleed:1,spray:12});A[w].y=140;
  for(let i=0;i<4;i++){flash('#ff8030',.3);await wait(TEST?0:150)}
  await N('By the time the fire blanket is on, '+WHO[w]+' has stopped screaming. The fryer is still holding the phone. The phone posts one last photo: the inside of the fryer, from very close.');
  fl.hide=1;await complete('tea','fried');return}
 if(ch===1){const p=await choose(['Post Coach’s shed: forty years of bin bags.','Roast the entire school. Everyone. Even you.']);
  pose('you','phone');SFX.beep&&SFX.beep();
  if(p===0){const pst=prop({t:'teapost',x:160,y:38,layer:90,txt:'WHAT IS IN COACHS SHED. FORTY YEARS OF BIN BAGS. ASK HIM.',likes:'31K'});await N('Thirty-one thousand likes by the end of lunch. The local news shares it.');await wait(TEST?0:900);pst.hide=1;
   try{const cr=crew();cr.ev=cr.ev||{};cr.ev.teapost=1;if(typeof EVL!=='undefined')EVL.teapost='The @highgate.tea post about Coach’s shed'}catch(e){}
   pose('you',null);await complete('tea','takeover');return}
  const pst=prop({t:'teapost',x:160,y:38,layer:90,txt:'THE DRAFTS FOLDER. ALL OF IT. EVERY SECRET THIS ACCOUNT NEVER POSTED. ENJOY LUNCH',likes:'9K'});
  await N('Two hundred unposted secrets go up at once. The cafeteria reads them. Then the cafeteria looks at itself.');await wait(TEST?0:900);pst.hide=1;pose('you',null);
  const a1=A.kid1?'kid1':null,a2=A.kid2?'kid2':null;
  if(a1&&a2){await say(a1,'(reading) …“who she REALLY texts at night.” …YOU?','angry');await walk(a1,A[a2].x+10,140);pose(a1,'stab');SFX.squelch&&SFX.squelch();
   kill(a2,'lie',{pool:40,bleed:6,spray:44});await N('A lunch tray is not sharp. It turns out the edge of one is sharp enough, if you mean it.');pose(a1,null)}
  if(A.arjun){pose('arjun','punch');SFX.punch&&SFX.punch();shake(1);await N('Somewhere behind you Arjun is hitting somebody with a chair. The chair is winning.');pose('arjun',null)}
  await N('It takes nine teachers to empty the cafeteria. One of them leaves in an ambulance. One of the kids leaves under a sheet.');
  if(typeof repAdd==='function')repAdd('legend',1);await complete('tea','roast');return}
 /* the riot */
 await tw(A.you,{y:134},TEST?1:300);pose('you','point');await say('you','(standing on the table) HEY. EVERYBODY. @HIGHGATE.TEA IS '+WHO[w].toUpperCase()+'.','yell');pose('you',null);
 await N('Silence. Then every kid it ever posted about stands up at the same time.');
 const crowd=Object.keys(cast).filter(k=>k!=='you'&&k!==w&&A[k]);for(const k of crowd)walk(k,A[w].x+(Math.random()*30-15),140);
 A.you.y=156;const side=await choose(['Get between them and '+WHO[w]+'.','Step off the table. Let them.'],'They’re coming.');
 if(side===1){await walk('you',40,120);await wait(TEST?0:500);SFX.punch&&SFX.punch();shake(1.6);
  for(let i=0;i<5;i++){SFX.crunch&&SFX.crunch();blood(A[w].x,A[w].y-10,14,null,70,A[w].y+2);shake(1);await wait(TEST?0:200)}
  kill(w,'lie',{pool:56,bleed:7,spray:40});for(const k of crowd)if(A[k])walk(k,A[k].x+(Math.random()<.5?-30:30),90);
  await N('When they step back, '+WHO[w]+' is not a person you could identify from a photo. Which is funny, for an account that was all photos.');
  await complete('tea','mob');return}
 await walk('you',A[w].x-10,120);pose('you','grab');
 const ok=await mash('HOLD THEM BACK',{need:22,time:3,info:'MASH!'});pose('you',null);
 if(!ok){shake(2);await die('piled')}
 await N('You hold the line long enough for '+WHO[w]+' to get out the side door. Somebody throws a pudding. Then everybody throws everything.');
 if(typeof spew==='function')try{spew(A[w]?A[w].x:200,120,'milk')}catch(e){}
 await complete('tea','riot')}

/* ---------- TOO SLOW ---------- */
hook({mis:'tea',period:7,room:'bus',who:'auto',cond:()=>ready()&&TE().s===1&&TE().due&&day()>=TE().due,run:async()=>{
 scene('bus',{you:[100,1,{y:156}],kid1:[160,-1,{y:150,pose:'phone'}],kid2:[190,-1,{y:150,pose:'phone'}],arjun:[220,-1,{y:150,pose:'phone'}]},true);
 SFX.beep&&SFX.beep();const pst=prop({t:'teapost',x:160,y:38,layer:90,txt:'3:15. AS PROMISED. GUESS WHO STILL WATCHES KIDS SHOWS WITH THE SOUND OFF SO NOBODY KNOWS',likes:'5.6K'});
 await N('3:15. The whole bus loop looks at their phones. Then at you.');await wait(TEST?0:1200);pst.hide=1;
 if(A.arjun)await say('arjun','(very gently, for Arjun) …Whale nightlight. Kids’ shows. We’re the same, bro.','sad');
 TE().s=2;part('tea',2);await complete('tea','exposedyou')}});

if(typeof tipsFrom==='function')tipsFrom('tea',()=>{const c=TE();if(c.s===0)return'Break or lunch, the Cafeteria (from day 2). Every phone is about to go off.';if(c.s!==1)return null;
 const due=c.due&&day()>=c.due?' TODAY at 3:15.':' Deadline: tomorrow, 3:15.';
 if(c.path==='trap')return(c.f.told?'Lunch, the Cafeteria: see which fake secret got posted.':'Break or lunch, the Cafeteria: tell the four fake secrets.')+due;
 if(c.path==='trace')return(c.f.traced?'Lunch, the Cafeteria: catch them posting.':'Any free time, ICT: Mrs. Byte traces it.')+due;
 return(c.f.burner?'Lunch, the Cafeteria: face them.':'Any free time, the locker room: the burner phone.')+due});
}
