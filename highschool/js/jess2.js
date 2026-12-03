'use strict';
/* =====================================================================
   JESS FROM FAIR CITY, REBUILT (both versions; replaces missions-f +
   deep.js catfish). Kenneth has texted "Jess, 16, Fair City" every night
   for three months. She's meeting him at the arcade after school.
   WHO JESS IS (rolled at the start): Arjun 72% · a REAL girl 17% ·
   Kayden 10% · nobody alive 1% (the number is a 1987 payphone).
   S0 THE MESSAGES (gym break, cafeteria/field lunch from day 2): pick
     nivaan  — reverse image search, then text her as Kenneth (SLIP vs
               SUSPICION, five rounds) for proof
     call    — make her video call: the big phone screen shows "Jess",
               the filter glitches (library, break/lunch)
     stake   — she always texts at lunch. Kenneth sends "u up?" in the
               cafeteria and you watch whose phone lights up. Arjun runs:
               chase him into the gym, the BLEACHERS fold up on him,
               mash or death 'bleachers'
     ride    — let it ride: the arcade after school
     burner  — secret: if you carry the @highgate.tea burner phone, its
               DMs already have Jess in them
   S1 THE ARCADE (Fair City, after school) depending on who Jess is.
     Arjun: proof = Kenneth runs it ('turned'); you told him = fries
     ('chips'); else Jacob posts Arjun through the claw ('claw') or
     Kenneth calls a DANCE-OFF on the dance machine: it shorts out,
     mash or death 'dancepad' ('dance').
     Real Jess: she's five foot two, beats him 7-0 at air hockey ('real').
     Kayden: ('kayden'). Payphone: the claw drops a 1987 lunchbox ('ollie').
   ===================================================================== */
{
const roll=p=>Math.random()<p;
const alive=k=>K[k]&&!(D.dead||{})[k];
const day=()=>typeof cal==='function'?cal():1;
const JF=()=>{D.f.jf=D.f.jf||{s:0,f:{}};return D.f.jf};
const ok=()=>D&&!D.weekend&&!D.done.catfish&&alive('kenneth');

/* out with the old */
if(typeof dropHooks==='function')dropHooks('catfish');for(let i=SPOTS.length-1;i>=0;i--)if(SPOTS[i].mis==='catfish')SPOTS.splice(i,1);
if(typeof JOBS!=='undefined')delete JOBS.catfish;delete MIS.catfish;
mission('catfish',{name:'Jess from Fair City',icon:'🎣',who:['kenneth','arjun','nivaan'],
 goal:'Kenneth’s online girlfriend “Jess” is meeting him at the arcade after school. Find out who she really is before he gets hurt.',
 blurb:'Kenneth has texted “Jess, 16, Fair City” every night for three months. She has never once sent a voice note.',
 parts:['The messages','Find out who Jess is','The arcade'],
 tips:['Break, the gym (or lunch, the cafeteria / field from day 2). Kenneth has his phone out.','Wherever your plan sends you.','After school, the Fair City arcade.'],
 variants:{turned:'Face into the glass',chips:'Kenneth knew',mercy:'You pulled him off',claw:'The claw machine',dance:'Live wire',fried:'Kenneth, fried',bleachers:'The bleachers',real:'She’s real',kayden:'It was Kayden',ollie:'Nobody (1%)'}});
if(typeof OUTCOME_FIX!=='undefined'){for(const v of['turned','chips','mercy','claw','dance','fried','real','kayden','bleachers'])OUTCOME_FIX['catfish:'+v]='good';OUTCOME_FIX['catfish:ollie']='messy'}
try{if(typeof FEATURED!=='undefined')FEATURED.add('catfish')}catch(e){}
DEATHS.bleachers={name:'Folded',desc:'The gym bleachers close at eleven inches a second. You found out how much of you fits in eleven inches.',hint:'Pull Arjun out faster, or don’t chase him into the gym.'};
DEATHS.dancepad={name:'Live Wire',desc:'The dance machine at the Fair City arcade has not been grounded since 1998. You grabbed its power cable with both hands. Your fillings lit up.',hint:'Mash harder when you go for the cable. Or let Kenneth have it.'};

K.jessfake=Object.assign({},K.arjun,{n:'Jess',hs:'long',hair:'#b82818',girl:1,top:'#c8202c',pimples:0});
K.jessreal={n:'Jess',col:'#c8202c',skin:'#d8a880',hair:'#3a2010',hs:'ponytail',top:'#c8202c',pants:'#2a2a3a',girl:1,glasses:1,h:-3,seed:221,v:520};
function rollWho(){const r=Math.random();if(r<.01)return'ollie';if(r<.86)return'arjun';if(r<.90)return'real';return'kayden'}
const who=()=>{const c=JF();if(!c.who)c.who=rollWho();if(c.who==='arjun'&&!alive('arjun'))c.who='real';if(c.who==='kayden'&&!alive('kayden'))c.who='arjun';return c.who};

/* props: the video-call screen, the dance pad, the payphone, a lunchbox */
{const _dp=drawProp;drawProp=function(p){
 if(p.t==='callbg'){const x=p.x,y=p.y;R(x-34,y-4,68,92,'#1a1a1a');R(x-30,y,60,80,p.ghost?'#2a2a22':'#e8b8c8');if(!p.ghost){R(x-30,y+50,60,30,'#a87858');R(x-24,y+8,14,12,'#f8f0c8');R(x+10,y+10,14,18,'#7a5aa0')}else{R(x-8,y+10,16,16,'#d8d8c8');R(x-1,y+12,1,6,'#1a1a1a');R(x-1,y+17,5,1,'#1a1a1a')}
  if(p.ghost&&Math.random()<.5)for(let i=0;i<20;i++)R(x-30+Math.random()*58|0,y+Math.random()*78|0,2,1,'#9a9a8a');return}
 if(p.t==='callframe'){const x=p.x,y=p.y;R(x-34,y-12,68,8,'#1a1a1a');R(x-34,y+80,68,12,'#1a1a1a');R(x-34,y-4,4,84,'#1a1a1a');R(x+30,y-4,4,84,'#1a1a1a');
  px(p.ghost?'NO CALLER ID':'JESS',x-28,y-10,'#ffffff');R(x-6,y+83,12,6,'#e03030');
  if(p.glitch&&Math.random()<.12){R(x-30,y+20+Math.random()*40|0,60,3,'#40ff80');R(x-30,y+10+Math.random()*60|0,60,2,'#ff40c0')}return}
 if(p.t==='livecable'){const k=A[p.who];if(!k||k.dead){if(!p.drop)return}const hx=p.drop?p.dx:Math.round(k.x+k.dir*6),hy=p.drop?p.dy:Math.round(k.y-14),x0=p.x,y0=p.y;
  for(let i=0;i<=20;i++){const t=i/20,x=Math.round(x0+(hx-x0)*t),y=Math.round(y0+(hy-y0)*t+Math.sin(t*Math.PI)*10);R(x,y,2,2,'#141418')}
  for(let i=0;i<5;i++)R(hx-3+Math.random()*6|0,hy-3+Math.random()*6|0,1,1,Math.random()<.5?'#a0d8ff':'#ffffff');R(hx-1,hy-1,3,3,'#c0c0c8');return}
 if(p.t==='dancepad'){const x=p.x,y=p.y;R(x-20,y-5,40,9,'#2a2a34');
  for(let i=0;i<4;i++)R(x-18+i*10,y-3,8,5,(p.sparks&&Math.random()<.5)||Math.floor(T*4+i)%4===0?'#ffffff':['#ff4060','#40c0ff','#40ff80','#ffe040'][i]);
  if(p.sparks){for(let i=0;i<14;i++)R(x-16+Math.random()*32|0,y-74+Math.random()*34|0,2,2,Math.random()<.5?'#ffffff':'#ffe040');for(let i=0;i<10;i++)R(x-22+Math.random()*44|0,y-14+Math.random()*12|0,2,2,'#fff8a0')}return}
 if(p.t==='bfold'){const k=p.k||0;R(60,70,78,44,'#b1aca5');for(let yy=72;yy<112;yy+=8)R(60,yy,78,1,'rgba(0,0,0,.08)');
  for(let r=0;r<5;r++){const w=Math.max(6,(72-r*4)*(1-k*.75)|0);R(62+r*2,72+r*8,w,3,'#9a6a3a');R(62+r*2,72+r*8,w,1,'#c89058');R(62+r*2,75+r*8,w,5,'#4a3020')}
  R(64,72,2,40,'#3a3a40');R(62+Math.max(6,(72*(1-k*.75))|0),72,2,40,'#3a3a40');return}
 if(p.t==='payphone'){const x=p.x,y=p.y;R(x-7,y-40,14,30,'#6a6a72');R(x-5,y-36,10,8,'#2a2a2a');R(x-8,y-34,2,14,'#1a1a1a');for(let i=0;i<3;i++)for(let j=0;j<3;j++)R(x-3+j*3,y-24+i*3,2,2,'#c8c8c8');
  if(p.ring&&Math.floor(T*8)%2)R(x-10,y-44,20,2,'#ffe040');return}
 if(p.t==='lunchbox87'){const x=p.x,y=p.y;R(x-6,y-6,12,8,'#c83020');R(x-3,y-8,6,2,'#1a1a1a');px('O.F',x-5,y-4,'#ffffff');return}
 return _dp(p)}}

async function phoneCall(id,ghost){
 const bg=prop({t:'callbg',x:160,y:22,ghost:ghost?1:0}),fr=prop({t:'callframe',x:160,y:22,layer:200,ghost:ghost?1:0});
 if(!ghost){put('jcall',160,1,{y:86});A.jcall.k=K[id]}
 return{bg,fr,glitch(on){fr.glitch=on},swap(k){if(A.jcall)A.jcall.k=K[k]},close(){bg.hide=1;fr.hide=1;delete A.jcall}}}

/* ---------- S0: THE MESSAGES ---------- */
async function theMessages(room){
 const c=JF();who();
 const cast={kenneth:[200,-1,{pose:'phone',y:148}],you:[176,1,{y:154}]};if(alive('paul'))cast.paul=[240,-1,{y:148,pose:'hips'}];
 scene(room,cast,true);
 await say('kenneth','Her name’s Jess. Sixteen. Fair City. She likes basketball AND tall men.','happy');
 if(A.paul){await say('paul','You’re five seven.','smirk');await say('kenneth','She doesn’t KNOW that, Paul.','angry')}
 await dms('Jess','Fair City · online 3 min ago',[['them','hey ken cant stop thinking abt ur free throws','11:52'],['me','haha yh im pretty good tbh','11:53'],['them','ur not pretty good ur the best in highgate','11:53'],
  ['them','arcade after school?? by the claw machine. ill wear red','07:02'],['me','100%','07:03'],['note','Three months. No voice notes. Every photo is on a beach in Spain.']]);
 await say('kenneth','Today. Four o’clock. I bought a red hoodie. To MATCH.','love');
 const opts=[['Get Nivaan to run her photos.','nivaan'],['Make her video call. Right now.','call'],['She texts at 11:52 every day. Stake out lunch.','stake'],['Let it ride. See who turns up at four.','ride']];
 if(has('burner'))opts.push(['(The @highgate.tea burner phone) Check its DMs for “Jess”.','burner']);
 const p=opts[await choose(opts.map(o=>o[0]),'HOW DO YOU FIND OUT WHO JESS IS')][1];
 c.path=p;c.s=1;part('catfish',1);
 if(p==='burner')return theBurner();
 if(p==='ride'){c.f.ride=1;toast('After school: the Fair City arcade.')}
 else toast('Jess: '+({nivaan:'Nivaan, the main corridor (any free time)',call:'the library with Kenneth (break or lunch)',stake:'the cafeteria at lunch, with Kenneth'}[p]));
 return 'stay'}
hook({mis:'catfish',period:2,room:'gym',who:'kenneth',label:'Ask Kenneth who he keeps texting',cond:()=>ok()&&JF().s===0,run:()=>theMessages('gym')});
hook({mis:'catfish',period:4,room:'canteen',who:'kenneth',label:'Ask Kenneth who he keeps texting',cond:()=>ok()&&JF().s===0&&day()>=2,run:()=>theMessages('canteen')});
hook({mis:'catfish',period:4,room:'field',who:'kenneth',label:'Ask Kenneth who he keeps texting',cond:()=>ok()&&JF().s===0&&day()>=2,run:()=>theMessages('field')});

/* secret: the burner */
async function theBurner(){
 const c=JF(),w=who();pose('you','phone');
 const T_={arjun:[['them','how much 4 screenshots of kenneth crying abt his height','Tue'],['me','$5','Tue'],['note','The account: jess.fc. Recovery email: arjun.the.great@.']],
  real:[['them','hi sorry is this the gossip page. is kenneth from highgate nice?? asking 4 a friend','Wed'],['them','the friend is me','Wed']],
  kayden:[['them','yo can u post that jess is real. asking for jess','Mon'],['note','Sent from Kayden’s school email. He signed it “Kayden”.']],
  ollie:[['them','is it still friday there','03:15'],['note','The number has no area code. It’s from 1987.']]}[w];
 await dms('jess.fc','DMs on the burner',T_);pose('you',null);
 c.f.proof=1;c.s=2;part('catfish',2);toast('You know who Jess is. After school: the Fair City arcade.');return 'stay'}

/* nivaan: photos, then text her as Kenneth */
spot({mis:'catfish',room:'corridor',period:[0,2,4,6],x:150,y:150,label:'Ask Nivaan to run Jess’s photos',short:'JESS',cond:()=>ok()&&JF().s===1&&JF().path==='nivaan'&&!JF().f.photos&&alive('nivaan'),run:async()=>{
 const c=JF(),w=who();scene('corridor',{nivaan:[150,-1,{pose:'phone',y:146}],you:[124,1,{y:154}]},true);
 await say('nivaan','Reverse image search. Ten seconds and a reason to live.','smirk');await wait(TEST?0:500);SFX.ding&&SFX.ding();
 if(w==='real'){await say('nivaan','…Huh. She’s real. Fair City High yearbook. Jess Okoro, Robotics Club, ten out of ten attendance. The beach photos are from her cousin’s wedding.','shock');c.f.proof=1;c.s=2;part('catfish',2);toast('Jess is REAL. After school: the arcade.');return 'stay'}
 if(w==='ollie'){await say('nivaan','(frowning) The photos are a girl in a Fair City perfume ad. From 1987. The number isn’t a phone. It’s a payphone. It was disconnected in 1987.','scared');c.f.photos=1}
 else await say('nivaan','Jess is a perfume model from Spain. She’s thirty-four. Recovery email starts with “'+(w==='arjun'?'a” and ends “n.the.great”':'k” and ends “ayden.real”')+'.','shock');
 c.f.photos=1;toast('Get Kenneth’s phone and text her yourself: gym or field, break or lunch.');return 'stay'}});

const ROUNDS=[
 {jess:'heyyy ken u up?',opts:[['“yeah. what u doing”',0,0,'nm just thinking abt u'],['“send a pic of what ur doing rn”',2,1,'lol im shy u know that'],['“bro u ever think fries are better than chips”',-1,2,'BRO fries are better thats not even a debate']]},
 {jess:'what u doing after school?',opts:[['“meeting u obviously”',0,0,'cant wait'],['“my boy arjun said hes gonna be at the arcade too”',2,1,'never heard of him. sounds ugly tbh'],['“basketball. gonna dunk on somebody”',-1,1,'lmaooo u cant dunk ur 5’7 bro']]},
 {jess:'wait',opts:[['“i never told u im 5’7”',1,2,'…u did tho. like a month ago'],['“send a voice note saying my name”',2,1,'my mic is broke'],['“haha whatever”',-1,0,'xx']]},
 {jess:'anyway cant wait 4 tmrw',opts:[['“one question. whose email is that”',3,3,'…'],['“me neither. wear red”',-1,0,'always'],['“u type exactly like a guy i know”',1,2,'lots of ppl type like this bro']]},
 {jess:'…',opts:[['“bro.”',0,3,'BRO I MEAN. hello??'],['“say sorry to him”',0,2,'sorry for what lol'],['“i know who u are.”',1,3,'how did u know it was me']]}];
async function textGame(){let sus=0,slip=0;
 for(const R_ of ROUNDS){if(slip>=5||sus>=5)break;
  await dms('Jess','online',[['them',R_.jess]],{});
  const i=await choose(R_.opts.map(o=>o[0]),'SLIP '+slip+'/5 · SUSPICION '+sus+'/5');const o=R_.opts[i];sus=Math.max(0,sus+o[1]);slip+=o[2];
  await dms('Jess','online',[['me',o[0].replace(/^“|”$/g,'')],['them',o[3]]],{})}
 if(TEST)slip=5;return slip>=5}
for(const room of['gym','field'])hook({mis:'catfish',period:[2,4],room,who:'kenneth',label:'Borrow Kenneth’s phone to text “Jess”',cond:()=>ok()&&JF().s===1&&JF().f.photos&&!JF().f.texted,run:async()=>{
 const c=JF();await say('kenneth','You want to text Jess AS me? …Be nice. She’s fragile. She told me.','scared');pose('you','phone');
 const win=await textGame();pose('you',null);c.f.texted=1;c.s=2;part('catfish',2);
 if(win){c.f.proof=1;await N('“how did u know it was me.” Kenneth reads it over your shoulder. His face goes very calm.');await say('kenneth','Okay. I know how this goes now. Arcade. Leave it to me.','cold')}
 else await N('Jess didn’t slip. Kenneth takes his phone back very carefully, like it might break.');
 toast('After school: the Fair City arcade.');return 'stay'}});

/* call: the video call */
spot({mis:'catfish',room:'library',period:[2,4],x:150,y:150,label:'Make Jess video call Kenneth',short:'CALL',cond:()=>ok()&&JF().s===1&&JF().path==='call',run:async()=>{
 const c=JF(),w=who();scene('library',{kenneth:[200,-1,{y:150,pose:'phone'}],you:[120,1,{y:154}]},true);
 await say('kenneth','(typing) “video call or im not coming.” …Oh god. Oh god it’s ringing.','scared');SFX.beep&&SFX.beep();
 if(w==='ollie'){const ph=await phoneCall(null,1);await N('A classroom. A clock on the wall at 3:15. Somebody small breathing very close to the microphone.');
  await say('kenneth','…Jess?','scared');await N('The call ends. Kenneth’s phone shows one missed call, from 13 March 1987.');ph.close();c.f.proof=1;c.s=2;part('catfish',2);toast('After school: the arcade. Kenneth still wants to go.');return 'stay'}
 const ph=await phoneCall(w==='real'?'jessreal':'jessfake');
 if(w==='real'){await say('jcall','(braces, tiny voice) …hi. Sorry. I’m really bad at this. Hi.','scared');await say('kenneth','(at the speed of light) She’s REAL. She has BRACES.','love');ph.close();c.f.proof=1;c.s=2;part('catfish',2);toast('Jess is REAL. After school: the arcade.');return 'stay'}
 await say('jcall','(in a very high voice) hiii ken','happy');
 const sharp=await meter('KEEP HIM TALKING',{speed:1.2,zone:.3,info:'Stop when the filter slips.'});
 ph.glitch(1);if(sharp||TEST){ph.swap(w);await wait(TEST?0:600);await N('The filter slips for one frame. '+(w==='arjun'?'Eyebrows. Arjun’s eyebrows.':'A buzz cut and a gold chain.'));ph.swap('jessfake')}
 await say('jcall','(very fast) bad signal byeeee','scared');ph.close();
 if(sharp||TEST){c.f.proof=1;await say('kenneth','(very calm) I know those eyebrows.','cold')}else await say('kenneth','(dreamy) She has such a strong brow.','love');
 c.s=2;part('catfish',2);toast('After school: the Fair City arcade.');return 'stay'}});

/* stake: the lunch stakeout */
spot({mis:'catfish',room:'canteen',period:[4],x:150,y:150,label:'Watch whose phone lights up at 11:52',short:'11:52',cond:()=>ok()&&JF().s===1&&JF().path==='stake',run:async()=>{
 const c=JF(),w=who();
 const cast={kenneth:[60,1,{y:150,pose:'phone'}],you:[90,1,{y:156}]};for(const [k,x] of[['arjun',200],['kayden',240],['nivaan',150],['kid1',280]])if(alive(k))cast[k]=[x,-1,{y:148}];
 scene('canteen',cast,true);const pp=w==='ollie'?prop({t:'payphone',x:300,y:150}):null;
 await say('kenneth','(whispering) Sending. “u up?” …Sent.','scared');SFX.beep&&SFX.beep();
 if(w==='ollie'){pp.ring=1;await N('Nobody’s phone lights up. The old payphone by the fire door starts ringing. It hasn’t had a cord since before you were born.');
  await walk('you',280,60);await N('You pick up. A boy’s voice: “Is it still Friday there?” Then the bell for 3:15. At lunch.');pp.ring=0;c.s=2;part('catfish',2);await complete('catfish','ollie');return}
 if(w==='real'){await N('Nobody’s phone lights up. Then Kenneth’s does: “lunch at fair city high. the pizza is a crime”, with a photo of a real tray in a real cafeteria.');await say('kenneth','She’s REAL.','love');c.f.proof=1;c.s=2;part('catfish',2);toast('After school: the arcade.');return 'stay'}
 const id=w;pose(id,'phone');await wait(TEST?0:500);await N(K[id].n+'’s phone lights up. He types with both thumbs. He smiles at it. Then he looks up and sees Kenneth looking at him.');
 if(w==='kayden'){await say('kayden','(standing on the bench) I WAS PRACTICING. For when I’m famous and have to talk to FANS.','shock');await say('kenneth','You told me my hairline was unique.','sad');await say('kayden','It IS unique, bro. That part was true.','sad');c.s=2;part('catfish',2);await complete('catfish','kayden');return}
 pose('arjun',null);const caught=await vgChase('arjun','Arjun');
 scene('gym',{arjun:[98,1,{y:96}],you:[180,-1,{y:156}],kenneth:[220,-1,{y:156}]},true);cue('tension',true);
 await N('Arjun runs into the gym and up the bleachers. Somebody hits the switch. The bleachers start folding into the wall.');SFX.crash&&SFX.crash();shake(.6);const bf=prop({t:'bfold',x:98,y:60,k:0});tw(bf,{k:.35},TEST?1:1800);tw(A.arjun,{x:86},TEST?1:1800);
 pose('arjun','reach');await say('arjun','(stuck between two rows) HELP. HELP ME. I’M JESS. I’M JESS, OKAY? HELP.','scared');
 await walk('you',104,90);face('you',-1);pose('you','grab');const pulled=await mash('PULL HIM OUT',{need:caught?16:20,time:3,info:'MASH!'});pose('you',null);pose('arjun',null);
 if(!pulled){tw(bf,{k:1},400);shake(2);await die('bleachers')}
 tw(bf,{k:1},TEST?1:900);
 await tw(A.arjun,{x:120,y:150},300);SFX.thud&&SFX.thud();
 await say('arjun','(on the floor) …The three a.m. messages. About your mom. I meant those. That’s the worst bit.','cry');
 await say('kenneth','…Do you want fries?','sad');await say('arjun','(wiping his face) Yeah. I’ll pay. Obviously I’ll pay.','cry');
 c.s=2;part('catfish',2);await complete('catfish','bleachers')}});

/* ---------- S1: THE ARCADE ---------- */
hook({mis:'catfish',period:8,room:'arcade',who:'kenneth',label:'Wait for Jess with Kenneth',cond:()=>ok()&&(JF().s===2||(JF().s===1&&JF().f.ride)),run:async()=>{window.NOEXTRAS=1;for(const k of Object.keys(A))if(A[k]&&A[k].extra)delete A[k];try{await jfArcade()}finally{window.NOEXTRAS=0}}});
async function jfArcade(){
 const c=JF(),w=who();const cast={kenneth:[200,1,{y:150,topC:'#c8202c'}],you:[176,1,{y:156}]};if(alive('jacob'))cast.jacob=[284,-1,{y:150}];if(alive('nivaan')&&c.f.proof)cast.nivaan=[60,1,{y:150,pose:'film'}];
 scene('arcade',cast,true);cue('tension',true);
 await say('kenneth','(in a brand-new red hoodie by the claw machine) Do I look tall? Be honest. Lie.','scared');
 if(w==='ollie'){await N('Four o’clock. Nobody comes. At 4:15 the claw machine starts by itself.');const lb=prop({t:'lunchbox87',x:246,y:120});await tw(lb,{y:150},TEST?1:600);
  await say('kenneth','(picking it up) “O. Finch.” …It’s still warm.','scared');c.s=3;part('catfish',2);await complete('catfish','ollie');return}
 if(w==='real'){put('jess',330,-1,{y:150});A.jess.k=K.jessreal;await walk('jess',230,50);
  await say('jess','(in red, braces, holding a roll of tickets) …Kenneth? Hi. I’m five foot two. I panicked about it for three months.','scared');
  const hype=await meter('HYPE HIM UP',{speed:1.1,zone:.35,info:'He’s frozen. Nudge him.'});
  await say('kenneth',hype?'Five two is the perfect height. For air hockey. Do you want to—':'I’m five foot seven.','love');
  await say('jess','(smiling with all the braces) I know. You told me. Twice. …Air hockey?','happy');
  await N('She beats him seven–nothing. He has never been happier in his life.');c.s=3;part('catfish',2);await complete('catfish','real');return}
 if(w==='kayden'){put('kayden',330,-1,{y:150,topC:'#c8202c'});await walk('kayden',230,50);await say('kayden','(in a red puffer) Surprise. It’s me. I was practicing for FANS.','happy');
  await say('kenneth','(very quiet) Three months.','cold');pose('kenneth','throw');SFX.punch&&SFX.punch();shake(1.2);SFX.crunch&&SFX.crunch();
  blood(A.kayden.x,A.kayden.y-24,22,-1,90,A.kayden.y+2);for(let i=0;i<4;i++){const t_=prop({t:'tooth',x:A.kayden.x,y:A.kayden.y-24});tw(t_,{x:A.kayden.x+10+i*7,y:A.kayden.y+1},380)}
  pose('kenneth',null);pose('kayden','hurt');await N('Kenneth throws the brass claw-machine token he has been holding for an hour. It goes into Kayden’s mouth at a speed tokens are not meant to go. Four teeth come out to meet it.');
  await say('kayden','(spitting) …Fair. That’s fair.','hurt');c.s=3;part('catfish',2);await complete('catfish','kayden');return}
 /* Arjun */
 if(!c.f.proof&&c.path!=='ride'){const t=await choose(['Tell Kenneth what you know before she “arrives”.','Let it play out.']);if(t===0){
  await say('you','Ken. Jess is a perfume model from Spain. The account’s Arjun’s.');
  put('arjun',330,-1,{y:150,pose:'film'});await walk('arjun',236,60);await say('arjun','(filming) KEN! Jess couldn’t make it, she’s in SPAIN—','laugh');
  await say('kenneth','I know. I’ve known for a month. I wanted you to come in person.','cold');pose('arjun',null);ex('arjun','shock');
  await walk('kenneth',226,110);pose('kenneth','punch');SFX.punch&&SFX.punch();shake(1.4);blood(A.arjun.x,A.arjun.y-24,24,1,90,A.arjun.y+2);
  await tw(A.arjun,{x:252},200);pose('arjun','lie');await N('One punch. Arjun goes down on the carpet and his phone skids under the claw machine, still filming.');
  for(let i=0;i<3;i++){await walk('kenneth',A.arjun.x-6,90);pose('kenneth','stomp');await wait(TEST?0:180);SFX.crunch&&SFX.crunch();shake(1);blood(A.arjun.x,A.arjun.y-4,16,null,60,A.arjun.y+2);pose('kenneth',null);await wait(TEST?0:220)}
  await say('arjun','(on the floor) …the three a.m. ones… I meant those…','cry');
  const m=await choose(['Pull Kenneth off.','Let him finish.'],'He’s not stopping.');
  if(m===0){pose('you','grab');const pulled=await mash('PULL HIM OFF',{need:16,time:2.6,info:'MASH!'});pose('you',null);
   if(pulled){await tw(A.kenneth,{x:A.kenneth.x-18},240);await N('You get Kenneth off him. Arjun crawls out of the arcade on his elbows, leaving a red line on the carpet all the way to the escalator.');
    c.s=3;part('catfish',2);await complete('catfish','mercy');return}
   await N('You can’t. Kenneth weighs ninety pounds and all of it is in his heels right now.')}
  pose('kenneth','stomp');SFX.crunch&&SFX.crunch();shake(1.6);flash('#a00010',.4);kill('arjun','lie',{pool:44,bleed:5,spray:30});pose('kenneth',null);
  await N('Arjun stops saying anything. Kenneth stands there in his brand-new red hoodie, which is now redder.');
  await say('kenneth','(not looking at you) She was going to be five foot two.','cry');
  c.s=3;part('catfish',2);await complete('catfish','chips');return}}
 put('arjun',330,-1,{y:150,pose:'film',topC:'#c8202c'});await walk('arjun',236,60);
 if(c.f.proof){await say('arjun','(filming, in red) HIIII KEN. It’s me! Jess from—','laugh');
  await say('kenneth','(holding up his phone) “how did u know it was me.”','cold');pose('arjun',null);ex('arjun','shock');SFX.cheer&&SFX.cheer();
  if(A.nivaan)await N('Nivaan zooms in on Arjun’s face from behind the PAC machine.');
  await say('kenneth','Come here.','cold');await walk('kenneth',A.arjun.x-8,110);pose('kenneth','grab');
  for(let i=0;i<3;i++){await tw(A.arjun,{x:252,y:140},140);SFX.glass&&SFX.glass();SFX.crunch&&SFX.crunch();shake(1.3);blood(252,116,20,1,90,150);await tw(A.arjun,{x:240,y:150},160)}
  pose('kenneth',null);pose('arjun','hurt');await N('Kenneth puts Arjun’s face into the claw machine glass three times. The third time the glass gives up. So does Arjun’s nose.');
  if(A.nivaan)await say('nivaan','(still filming) That’s going on everything.','smirk');if(A.jacob)await say('jacob','Again.','cold');
  c.s=3;part('catfish',2);await complete('catfish','turned');return}
 await say('arjun','(filming, in red) HIIII KEN. It’s me! JESS! I love your HAIRLINE—','laugh');ex('kenneth','cry');await say('kenneth','…Three months.','cry');
 const opts=['Let Kenneth handle it.'];if(A.jacob)opts.unshift('Look at Jacob.');
 const ch=opts[await choose(opts)];
 if(ch==='Look at Jacob.'){await say('jacob','Stop.','angry');await walk('jacob',248,90);pose('jacob','hold');await hop('arjun',16,400);
  await tw(A.arjun,{x:246,y:150},300);SFX.glass&&SFX.glass();shake(1.4);
  await N('Jacob throws Arjun head-first through the front of the claw machine. The glass breaks in one big sheet, and the sheet comes down.');
  const hd=await gHead('arjun',1);
  if(hd){hd.layer=30;await tw(hd,{x:258,y:84},700);SFX.whir&&SFX.whir();await wait(TEST?0:500);await tw(hd,{x:250,y:104},500,'in');SFX.thud&&SFX.thud();await N('The claw comes down on its own, closes on Arjun’s head, and drops it in the prize chute. The machine plays its winning song.')}
  await say('jacob','(wiping his hands) Prize.','cold');ex('kenneth','shock');c.s=3;part('catfish',2);await complete('catfish','claw');return}
 const pad=prop({t:'dancepad',x:200,y:150});
 await walk('kenneth',196,80);pose('kenneth','grab');await wait(TEST?0:300);pad.sparks=1;SFX.crash&&SFX.crash();shake(1.2);flash('#fff8a0',.6);pose('kenneth','hold');const cab=prop({t:'livecable',who:'kenneth',x:224,y:128,layer:12});
 await N('Kenneth rips the power cable out of the back of the dance machine. The end of it is spitting blue. The floor around the pad is wet from somebody’s slushie.');
 await say('kenneth','(holding it out at Arjun) Three months. Hold him.','angry');ex('arjun','shock');
 const h=await choose(['Hold Arjun.','Go for the cable.'],'The cable is buzzing.');
 if(h===0){await walk('you',A.arjun.x+8,100);face('you',-1);pose('you','grab');const held=await mash('HOLD HIM',{need:14,time:2.4,info:'MASH!'});
  if(!held){await N('Arjun twists out of your hands and runs straight across the wet floor.')}
  await walk('kenneth',A.arjun.x-10,110);pose('you',null);SFX.crash&&SFX.crash();flash('#a0d0ff',.8);shake(2);
  for(let i=0;i<4;i++){flash('#ffffff',.5);blood(A.arjun.x,A.arjun.y-20,8,null,40,A.arjun.y+2);await wait(TEST?0:120)}
  kill('arjun','lie',{pool:20,bleed:1,spray:10});pad.sparks=0;cab.drop=1;cab.dx=A.kenneth.x+A.kenneth.dir*8;cab.dy=A.kenneth.y;
  await N('Arjun lights up from the inside. His hair stands straight up and then catches fire. The arcade smells like burnt pennies for a week.');
  await say('kenneth','(dropping the cable) …Delete your account.','cold');
  c.s=3;part('catfish',2);await complete('catfish','dance');return}
 await walk('you',184,110);pose('you','grab');const got=await mash('GRAB THE CABLE BY THE RUBBER',{need:18,time:2.6,info:'MASH! Not the metal part.'});pose('you',null);
 if(!got){SFX.crash&&SFX.crash();flash('#a0d0ff',.9);shake(2);await die('dancepad');return}
 await N('You get it by the rubber and yank. Kenneth doesn’t let go. Kenneth is standing in the slushie.');
 SFX.crash&&SFX.crash();flash('#a0d0ff',.8);shake(2);for(let i=0;i<4;i++){flash('#ffffff',.5);await wait(TEST?0:120)}
 cab.drop=1;cab.dx=A.kenneth.x+8;cab.dy=A.kenneth.y;kill('kenneth','lie',{pool:18,bleed:1,spray:8});pad.sparks=0;
 await say('arjun','(hair standing straight up, backing away) …I’ll delete it. I’ll delete Jess.','cry');
 pose('arjun',null);await walk('arjun',340,120);delete A.arjun;
 await N('He runs. Kenneth is lying on the dance pad in his brand-new red hoodie. The machine says PERFECT.');
 c.s=3;part('catfish',2);await complete('catfish','fried')}

if(typeof tipsFrom==='function')tipsFrom('catfish',()=>{const c=JF();if(c.s===0)return'Break, the gym (or lunch, cafeteria/field from day 2): Kenneth has his phone out.';
 if(c.s===2||c.f.ride)return'After school, the Fair City arcade.';if(c.s!==1)return null;
 return{nivaan:c.f.photos?'Break or lunch, the gym or field: borrow Kenneth’s phone.':'Any free time, the main corridor: Nivaan.',call:'Break or lunch, the library: make her video call.',stake:'Lunch, the cafeteria: watch the phones at 11:52.'}[c.path]||null});
}
