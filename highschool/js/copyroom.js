'use strict';
/* =====================================================================
   HIGHSCHOOL — THE COPY ROOM (side quest, both versions)
   Mrs. Byte's prototype headset in the ICT room drops you into a perfect
   copy of Highgate. Everyone is there, chilling, friendly, and every copy
   gives you a way out. Only one of them is telling the truth. Each liar
   has a tell (Corey's curls don't move and he never says humid, Aidan is
   TALL, Pat calls you "champ"). Call out a liar and they glitch: the face
   slides, dark brown oil runs, and they keep smiling and insisting.
   Nobody gets hurt. Pick the true exit (the woods, where the trees are
   wrong) or wake up back in the copy with one more thing off.
   ===================================================================== */
{
const ROBO=new Set();
function copyOf(id,o){const cid='cp_'+id;if(!K[id])return null;K[cid]=Object.assign({},K[id],o||{},{robot:1});K[cid].id=cid;ROBO.add(cid);
 if(typeof VOICE!=='undefined'&&VOICE[id])VOICE[cid]=VOICE[id];return cid}
const ids={corey:copyOf('corey'),aidan:copyOf('aidan',{tall:1}),nivaan:copyOf('nivaan'),pat:copyOf('pat'),miss:copyOf('shermian')};
const C={on:false,wrong:0,slide:{}};
const day=()=>typeof cal==='function'?cal():1;
/* the copies: too still, a beat late, and the tall one is tall */
{const _kg=kidGeom;kidGeom=function(k,o){const G=_kg(k,o);if(k&&k.robot&&k.tall)return Object.assign({},G,{legH:G.legH+7,bodyH:G.bodyH+3});return G}}
{const _dk=drawKid;drawKid=function(k,x,y,o){
 if(k&&k.robot&&o){o=Object.assign({},o);if(!o.pose&&!o.moving)o.still=1}
 const r=_dk(k,x,y,o);
 try{if(k&&k.robot){const G=kidGeom(k,o||{}),hy=Math.round(y)-G.legH-G.bodyH-G.hd+2,d=(o&&o.dir)||1,nx=Math.round(x)+d*2;
  /* the tiny sign: a seam line at the hairline that catches the light */
  if(Math.sin(T*3+(k.seed||1))>.85)R(Math.round(x)-3,hy+1,6,1,'rgba(255,255,255,.35)');
  /* a drip of dark brown oil from the nose, now and then */
  if(k.drip||(C.wrong>0&&Math.sin(T*1.3+(k.seed||2))>.92)){const L=3+Math.floor((T*6)%5);R(nx,hy+G.hd-3,1,L,'#2a160a');R(nx,hy+G.hd-3+L,1,1,'#3b1f0e')}
  /* caught lying: the face slides and the oil runs */
  const s=C.slide[k.id];if(s){const p=Math.min(1,(T-s)/1.2),off=Math.round(p*4);
   R(Math.round(x)-G.hw/2+d*off,hy+2,G.hw-2,G.hd-3,k.skin);R(Math.round(x)-G.hw/2+d*off+2,hy+5,1,1,'#1a1a1a');R(Math.round(x)-G.hw/2+d*off+5,hy+5,1,1,'#1a1a1a');
   R(Math.round(x)-G.hw/2+d*off+2,hy+8,4,1,'#6a2a2a');R(Math.round(x)-d*2,hy+2,2,G.hd-2,'#8a8a94');R(Math.round(x)-d*2+1,hy+4,1,1,'#c8c8d0');
   for(let i=0;i<4;i++){const L=Math.floor(p*(10+i*5));R(Math.round(x)-3+i*2,hy+G.hd-2,1,L,'#2a160a')}
   R(Math.round(x)-6,Math.round(y),12,1,'rgba(42,22,10,'+(.4+p*.4)+')')}}}catch(e){}
 return r}}
/* the copy LOOKS slightly wrong: a faint grid and a hum of static */
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);if(!C.on)return;
 g.globalAlpha=.06+C.wrong*.03;for(let y=0;y<H;y+=3)R(0,y,W,1,'#88aaff');g.globalAlpha=1;
 if(Math.random()<.02+C.wrong*.01){g.globalAlpha=.25;R(0,Math.floor(Math.random()*H),W,2,'#ffffff');g.globalAlpha=1}
 pxc('COPY',18,H-10,'rgba(255,255,255,.35)')}}

mission('copyroom',{name:'The Copy Room',icon:'🥽',who:['byte','corey','nivaan'],goal:'Get out of the copy of Highgate. Everyone in it lies about the way out except one.',
 blurb:'Mrs. Byte left a prototype headset on her desk with a sticky note: DO NOT. Somebody is going to. It’s you.',
 parts:['The headset','The lies','The way out'],
 tips:['Break or lunch, the ICT room. The headset is on Mrs. Byte’s desk.','Ask the copies how to get out. Watch for what’s off about each one.','Pick the exit nobody lied about.'],
 variants:{out:'Out through the wrong trees',wrong:'Woke up somewhere'}});

spot({mis:'copyroom',room:'ict',period:[2,4],x:200,y:150,label:'Put on the headset on Mrs. Byte’s desk',short:'HEADSET',
 cond:()=>D&&!D.weekend&&day()>=2&&!D.done.copyroom,run:async()=>{
 scene('ict',{you:[190,1,{y:150}]},true);
 await N('A grey headset with a sticky note on the visor: DO NOT. The cable goes into the wall. Not into a computer. Into the wall.');
 const c0=await choose(['Put it on.','Leave it.']);if(c0===1)return 'stay';
 pose('you','reach');await wait(TEST?0:300);pose('you',null);SFX.whoosh&&SFX.whoosh();
 await tw(fxState,{dark:1},500);if(!D.mp.copyroom)part('copyroom',1);
 await card('THE COPY ROOM','EVERYONE IS FINE',1800);
 return copyLoop()}});

async function copyLoop(){
 C.on=true;
 try{
 for(let tries=0;tries<3;tries++){
  scene('corridor',{you:[40,1,{y:156}],[ids.corey]:[110,-1,{y:150}],[ids.aidan]:[160,-1,{y:150}],[ids.nivaan]:[210,-1,{y:150,pose:'phone'}],[ids.miss]:[270,-1,{y:146}]},true);
  await tw(fxState,{dark:0},500);
  if(tries===0)await N('The Main Corridor. Same posters. Same smell. Nobody is walking anywhere. They’re all just standing, smiling, like they were waiting for you.');
  else await N('The corridor again. '+['The clock has no hands now.','The lockers are all number 217.','Your own name is on the MISSING poster.'][tries-1]);
  const heard=new Set();let out=null;
  while(!out){
   const opts=[],acts=[];
   if(!heard.has('corey')){opts.push('Ask Corey how to get out.');acts.push('corey')}
   if(!heard.has('aidan')){opts.push('Ask Aidan how to get out.');acts.push('aidan')}
   if(!heard.has('nivaan')){opts.push('Ask Nivaan how to get out.');acts.push('nivaan')}
   if(!heard.has('pat')){opts.push('Go ask Pat in the cafeteria.');acts.push('pat')}
   if(!heard.has('miss')){opts.push('Ask Ms. Shermian.');acts.push('miss')}
   opts.push('Pick a way out.');acts.push('go');
   const a=acts[await choose(opts,'THE COPY ROOM')];
   if(a==='go'){out=await pickExit();break}
   heard.add(a);await askCopy(a);
  }
  if(out==='woods'){C.on=false;C.wrong=0;
   scene('forest',{you:[40,1,{y:156}]},true);
   await N('The trees behind the bus loop. They’re rendered wrong: every trunk is the same trunk. You walk through them anyway.');
   await walk('you',320,70);await tw(fxState,{dark:1},500);
   scene('ict',{you:[190,1,{y:150,ex:'shock'}]},true);await tw(fxState,{dark:0},400);
   await N('The ICT room. The headset is smoking on the desk. Your hands smell like engine oil.');
   if(K.byte){put('byte',340,-1,{y:150});await walk('byte',230,70);face('byte','you');
    await say('byte','(looking at the headset, then at you) …Which exit did you take?');
    await say('you','The woods.');
    await say('byte','(very quietly) Good. The last kid took the front doors.');}
   D.apples=(D.apples||0)+1;updateLoc&&updateLoc();
   if(typeof crew==='function'){const cr=crew();cr.ev=cr.ev||{};cr.ev.copyroom=1}
   await complete('copyroom','out');return 'stay'}
  C.wrong++;await tw(fxState,{dark:1},400);
  await N('You open the door. It’s the corridor. You’re still in the copy. Something is a little more wrong.');
 }
 C.on=false;C.wrong=0;scene('ict',{you:[190,1,{y:150,ex:'hurt'}]},true);await tw(fxState,{dark:0},400);
 await N('The headset cuts out on its own. You’re face down on Mrs. Byte’s keyboard. It’s typed a whole page of the letter W.');
 await complete('copyroom','wrong');return 'stay';
 }finally{C.on=false;C.slide={}}}

/* who says what. Only the Other Miss tells the truth in here. */
const LINES={
 corey:{say:['(smiling, curls perfectly still) Front doors. Just walk out the front doors. Be honest, it’s easy.','I’m fine. Everything’s fine. The weather’s fine.'],tell:'Corey hasn’t touched his hair once. And he didn’t say humid. Corey ALWAYS says humid.'},
 aidan:{say:['(from about a foot higher than usual) The stairwell. Up. Always up. That’s where the door is.'],tell:'Aidan is tall. Aidan has never been tall. Not in any year.'},
 nivaan:{say:['(not looking up from his phone) Boiler room, bro. Down the hatch. Trust.'],tell:'Nivaan’s phone screen is just his own face, filming itself. It isn’t recording anything.'},
 pat:{say:['Through my kitchen, champ. Out the back by the bins.'],tell:'Pat calls everybody sweetheart. Pat has never called anyone champ.'},
 miss:{say:['(the only one who looks tired, the only one holding a mug) The woods, sweetie. Behind the bus loop. The trees are wrong. That’s how you know it’s the door.','Don’t tell the others I told you. They don’t like that I’m the real one in here.'],tell:null}
};
async function askCopy(a){
 const id=ids[a];
 if(a==='pat'){scene('canteen',{you:[150,1,{y:156}],[id]:[200,-1,{y:150,pose:'cross'}]},true)}
 else if(!A[id])put(id,A.you.x+40,-1,{y:150});
 await walk('you',clamp(A[id].x-(a==='pat'?40:18),20,300),80);face('you',id);face(id,'you');
 for(const l of LINES[a].say)await say(id,l,'happy');
 if(!LINES[a].tell){K[id].drip=0;return}
 await N(LINES[a].tell);
 const c=await choose(['Call it a lie.','Nod and move on.']);
 if(c===0){
  await say('you','That’s a lie.');
  C.slide[id]=T;SFX.crunch&&SFX.crunch();shake(.4);A[id].ex='happy';
  await N('Its face slides an inch to the side, like a mask nobody tied on. Dark brown oil runs out from underneath. It keeps smiling.');
  await say(id,'(still smiling, oil dripping off its chin) No it isn’t. I would never lie to you.','happy');
  K[id].drip=1;if(!D.mp.copyroom||D.mp.copyroom<2)part('copyroom',2)}
 if(a==='pat'){scene('corridor',{you:[40,1,{y:156}],[ids.corey]:[110,-1,{y:150}],[ids.aidan]:[160,-1,{y:150}],[ids.nivaan]:[210,-1,{y:150,pose:'phone'}],[ids.miss]:[270,-1,{y:146}]},true)}
}
async function pickExit(){
 const ex=[['Front doors.','front'],['The stairwell. Up.','stairs'],['The boiler hatch.','boiler'],['Through Pat’s kitchen.','kitchen'],['The woods behind the bus loop.','woods']];
 const c=await choose(ex.map(e=>e[0]),'WHICH WAY OUT?');
 return ex[c][1]}
}
