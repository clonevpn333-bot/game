'use strict';
/* =====================================================================
   HIGHSCHOOL — THE FIFTH CHAIR (the secret ending, rebuilt)
   Unlocked the same way as before: every page of the Highgate Archive,
   then Aidan at home time ("I know what happened in 1987").
   It is longer than the main finale and it is built out of your whole
   game: who you brought, what you did with them, who you lost, who you
   love, what you already changed through locker 217.

   I    THE 43         bus        Aidan: there were five chairs. One is his.
                                  Bring your people (finStage). Give them jobs.
   II   LOCKER 217     corridor   Everyone through the frost.
   III  3:02 PM        corr87     A clock. Jobs, in parallel: Miss Sherman,
                                  the chute, Ollie's book, young Gerald Adam,
                                  and Inspector Hale, who hasn't aged a day.
   IV   3:10 PM        boiler87   Five chairs. The thing in the furnace.
                                  Hold Aidan. Fill the fifth chair with Hale.
                                  Pull. Coffee. Shut the door. Race the chute.
   V    MONDAY         bus, hall  The present, changed: everyone you lost is
                                  back, the teachers are just teachers, Tyler
                                  is in his seat, and everyone knows Aidan.
   ===================================================================== */
var S87={min:2,press:.2};
const FC={on:false,team:[],jobs:{},did:{},paid:[]};
const okF=id=>!!(K[id]&&!(window.EDITION_CUT||[]).includes(id)&&!(D&&D.dead&&D.dead[id]));
const wF=ms=>wait(TEST?0:ms);
const FCPAY=t=>{if(!FC.paid.includes(t))FC.paid.push(t)};
async function stF(room,items,o){const v=await finStage(room,items.filter(Boolean),o||{});busy=true;setPanel('talk');return v}
async function dieF(id){FC.on=false;fxState.tint=null;fxState.tintA=0;document.body.classList.remove('y87');window.NOEXTRAS=0;await die(id)}

/* 1987 people */
K.raj87=Object.assign({},K.ghost1||K.kid1,{id:'raj87',ghost:0,n:'Raj Patel',skin:'#b07850',hair:'#1a1412',hs:'side',top:'#4a5a7a',seed:71});
K.danny87=Object.assign({},K.ghost3||K.kid2,{id:'danny87',ghost:0,n:'Danny Mason',hair:'#a86a3a',hs:'messy',top:'#4a5a7a',seed:72});
K.louise87=Object.assign({},K.ghost2||K.kid3,{id:'louise87',ghost:0,n:'Louise',skin:'#6a4428',hair:'#1a1412',hs:'braids',top:'#4a5a7a',girl:1,skirt:1,seed:73});
if(K.ollie87)Object.assign(K.ollie87,{skin:'#ecc8a8',top:'#4a5a7a',ghost:0});
K.gerald87=Object.assign({},K.kid1,{id:'gerald87',n:'Gerald (11)',hair:'#6a5040',hs:'side',top:'#6a5a3a',pants:'#3a3228',glasses:1,tie:1,seed:74,v:300});

ENDINGS.saturday={name:'The Fifth Chair',desc:'There were five chairs in the boiler room. You went back to 1987 with everyone you had, and you filled the fifth one with the right person.',hint:'Find every page of the Highgate Archive. Then talk to Aidan at home time.'};
Object.assign(DEATHS,{
 chair5:{name:'The Fifth Chair',desc:'You sat down. Just for a second. It was so warm. The chair had been waiting for somebody for thirty-nine years and it didn’t mind who.',hint:'Don’t sit. Never sit. Fill it with someone who deserves it.'},
 hale87:{name:'Inspected',desc:'Inspector Hale has been at Highgate since before the boiler. He closed his folder on your fingers and then he closed it on the rest of you.',hint:'Don’t take Hale on alone. Bring someone.'},
 grip87:{name:'Fifteen',desc:'Fourteen jars said AIDAN. The fifteenth said your name. It took you instead of him. It didn’t notice the difference.',hint:'Pull together. Everyone you brought counts.'},
 chute87:{name:'3:15',desc:'You were on the chute steps when the boiler went. The 1987 photo has one more face in it now.',hint:'Run. Up the chute. Don’t look back.'},
 coach87b:{name:'County Champion, 1986',desc:'Young Mr. Dunmore folded you like a deckchair and padlocked the chute with you inside it.',hint:'Send somebody strong to the chute, or win the fight.'}});

/* the clock, top left, while you're in 1987 */
{const _dr=draw;draw=function(){_dr();if(!FC.on||TEST)return;g.setTransform(1,0,0,1,0,0);const m=Math.min(15,Math.floor(S87.min)),red=m>=12;
 R(230,10,84,20,'#000000c8');R(230,10,84,1,red?'#ff6a5a':'#e8c890');pxc('13 MARCH 1987',272,13,'#e8c890');pxc('3:'+String(m).padStart(2,'0')+' PM',272,21,red?(Math.sin(T*8)>0?'#ff6a5a':'#ffd0c8'):'#ffffff');
 if(S87.press>.55){const w=Math.round(78*Math.min(1,S87.press));R(233,32,78,3,'#2a0a0a');R(233,32,w,3,S87.press>.8?'#ff3a2a':'#e8a040')}}}
/* folder prop + the empty chair highlight */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x||0),y=Math.round(p.y||0);
 if(p.t==='folder87'){R(x-6,y-4,12,8,'#2a2a33');R(x-5,y-3,10,6,'#e8e0c8');R(x-5,y-3,10,1,'#c02020');return}
 if(p.t==='fcslide'){R(110,34,100,44,'#f4f0e4');pxc('GOOD MORNING',160,40,'#2a2a5a');pxc('HIGHGATE',160,50,'#2456c8');pxc('IT IS MONDAY',160,64,'#c86a20');return}
 if(p.t==='chairglow'){g.globalAlpha=.25+Math.sin(T*3)*.15;R(x-7,y-20,14,22,'#ff8a40');g.globalAlpha=1;return}
 if(p.t==='photo87'){R(x-14,y-11,28,22,'#d8c8a0');R(x-12,y-9,24,16,'#5a6a5a');for(let i=0;i<5;i++)R(x-10+i*5,y-6,3,8,i===4?'#2456c8':'#e8e0d0');R(x+10,y-8,3,2,'#4a2f1a');return}
 return _dp(p)}}

/* what you did with each friend, said back to you */
function fcHist(n){
 const done=Object.keys(D.done||{}).filter(m=>MIS[m]&&(MIS[m].who||[]).includes(n)&&m!=='crew');
 const c=crew(),ev=c.ev||{},lv=typeof lovers==='function'?lovers():[];
 const sig={
  david:ev.retainer?'(holding up the File) I brought the File. Two weeks of it. If we’re going back to where it starts, it should be there.':'(pushing his glasses up) I have no plan. That’s never happened before. I hate it. I’m in.',
  hasan:'(cracking his knuckles) I don’t get it. I don’t need to get it. You were there for me. That’s the whole sentence.',
  arjun:'If this is a bit, it’s the longest bit anyone’s ever done. Respect. Also, I’m coming.',
  nivaan:ev.footage?'(phone up) I’m filming. If we die in 1987, at least the footage is in 4K.':'(phone up) I’m filming. Somebody has to.',
  kenneth:dv5('catfish')?'After the whole Jess thing, honestly, a time-travel boiler is the least weird thing that’s happened to me this month.':'I’m in. I’m scared, but I’m in.',
  omer:'(wrapping his scarf twice round his neck) Boiler rooms are cold, right? No. They’re hot. Okay. (unwrapping it) Okay.',
  jacob:dv5('jacob')==='rage'?'Somebody needs hitting? (already walking) Somebody needs hitting.':'(quietly) You stood up for me. I’ll stand up for him.',
  paul:'(drawing the bus loop as fast as he can) I want to remember this exactly. In case I don’t.',
  corey:'(guitar on his back) If there’s a fight I’ll sing at it. That’s my whole move.',
  sean:'I’ll come if Stella comes. (Stella is already walking) …I’m coming.',
  stella:'(already walking) Strike three, whatever it is. Let’s go.',
  mia:'(doing a warm-up for her face) I’m an actress. I can be brave for exactly as long as I need to.',
  alex:dv5('kim')?'(rubbing the last of the clown makeup off his neck) I’ve been somewhere worse than 1987. I’m good.':'Sure. Why not. It’s Friday.',
  kayden:dv5('bigscore')?'I’ve robbed a school before. A boiler room is just a vault that’s hot.':'(already filming his own intro) Episode one: the past.',
  dheva:'(looking at Aidan for a long time) You’ve always looked like a photo. I get it now.'};
 let l=sig[n]||'(shrugging) Okay. Yeah. Okay.';
 if(n==='corey'&&lv.includes('corey'))l='(Abby already has his hand) We’re both coming. She says if I die in 1987 she’ll never forgive me.';
 if(n==='sean'&&lv.includes('sean'))l='(Stella’s hand in his) Together. Obviously.';
 return {line:l,done:done.slice(0,2).map(m=>MIS[m].name)};
}
const FC_STRONG=['jacob','hasan','omer','kayden','paul','stella','alex'];
const FC_TALK=['david','arjun','nivaan','mia','dheva','sean','kenneth','corey'];

/* =====================================================================
   I. THE 43
   ===================================================================== */
async function fcBus(){
 const pool=['hasan','arjun','david','omer','nivaan','corey','sean','stella','paul','kenneth','jacob','mia','alex','kayden','dheva'].filter(okF);
 const spots=[24,52,80,108,232,260,288,40,272];
 const cast={aidan:[170,-1,{y:146}],you:[140,1,{y:154}]};pool.slice(0,9).forEach((n,i)=>cast[n]=[spots[i],i%2?-1:1,{y:140+(i%3)*6}]);
 sc5('bus',cast,true);cue('sad',true);
 await card('THE FIFTH CHAIR','FRIDAY · 3:01 PM',2600);
 await say('you','I know what happened in 1987.');
 await say('aidan','(not surprised. relieved) …Four kids in the boiler room. Ollie Finch. Raj Patel. Danny Mason. Louise.','sad');
 await say('aidan','That’s what everyone who finds out says. Four.','cold');
 hold('aidan','photo');
 await say('aidan','(holding up a photo from the trophy cabinet. Netball, 1987. Back row, end, half out of the frame) There were five chairs.','cold');
 await N('The boy in the photo has a bowl cut. He is looking at the camera like it owes him something. He is wearing a hoodie that hasn’t been invented yet.');
 await say('aidan','It’s me. It’s always been me. Every Friday at two minutes past three, locker 217 opens, and I go back, and I sit in the fifth chair. And it starts again.','cry');
 await say('aidan','Mr. Voss has fourteen jars with my name on them. That’s fourteen times it finished me. I remember all fourteen.','cry');
 await say('aidan','That’s why nobody remembers me. That’s how it hides me. The bus driver asks my name every single morning.','sad');
 if(P.ollie87||P.sher87||D.f.l217){FCPAY('l217');await say('aidan','(looking at you) You’ve been. Through the locker. You changed a note. Ollie had his book. (almost smiling) I watched you do it. I was the kid with the bowl cut.','shock');
  await say('aidan','One person changes a note. It needs everyone to change the song.','sad')}
 else await say('aidan','It needs more than one person. It always needed more than one person. Nobody has ever brought more than one person.','sad');
 /* gather */
 const line=[];const lineX=i=>192+Math.min(i,6)*15;
 while(true){
  const left=pool.slice(0,9).filter(n=>A[n]&&!line.includes(n));
  const list=line.length<5?left.map(n=>({x:A[n].x,y:A[n].y,label:'Ask '+K[n].n+' to come',short:K[n].n.split(' ')[0].toUpperCase(),v:n,who:n})):[];
  if(line.length>=2)list.push({x:A.aidan.x,y:A.aidan.y,label:'Go to locker 217 ('+(line.length+2)+' of you)',short:'GO',v:'go',who:'aidan'});
  if(!list.length)break;
  const v=await stF('bus',list,{banner:line.length>=3?'FIVE CHAIRS. FIVE OF YOU.':'BRING YOUR PEOPLE',sub:(line.length+2)+' OF YOU'+(line.length<5?' · BRING UP TO 5':''),hint:line.length?'':'Everyone you bring can do a job in 1987. Bring the ones you did things with.'});
  if(v==='go'||v==null)break;
  const h=fcHist(v);
  await say(v,h.line,'happy');
  if(h.done.length)await N(K[v].n+': '+h.done.join(', ')+'. You did those together. That’s why they don’t ask questions.');
  await walk(v,lineX(line.length),80);face(v,-1);line.push(v);
 }
 FC.team=line.slice();
 if(line.length>=4)FCPAY('crowd');
 await say('aidan',line.length>=4?'(looking at all of you, very quietly) Nobody has ever come with me. Not once. Not in fourteen Fridays.':'(looking at the two of you) …That’s more than ever.','cry');
 /* jobs: who does what in 1987 */
 await N('On the 43, on the back seat, you make a plan on the back of a bus ticket. Five jobs. 3:02 to 3:15. Thirteen minutes.');
 const jobs=[['sher','Miss Sherman: keep her from leaving'],['chute','The coal chute: keep it open'],['ollie','Ollie: get the four of them ready to run']];
 for(const [k,lab] of jobs){
  const free=FC.team.filter(n=>!Object.values(FC.jobs).includes(n));
  const opts=free.map(n=>K[n].n+(k==='chute'&&FC_STRONG.includes(n)?' (strong)':k==='sher'&&FC_TALK.includes(n)?' (talker)':''));opts.push('Me. I’ll do it.');
  const c=await choose(opts,lab.toUpperCase());
  FC.jobs[k]=c<free.length?free[c]:'you';
  if(FC.jobs[k]!=='you')b5F(FC.jobs[k],'on it');
 }
 await say('aidan','And me?','sad');
 await say('you','You don’t sit down. Whatever happens. That’s your job.');
 await say('aidan','(holding on to the bus seat so hard his knuckles go white) …That’s the hardest one.','cry');
}
function b5F(id,txt){if(A[id]&&typeof bubbles!=='undefined')bubbles.push({id,txt,t:2})}

/* =====================================================================
   II. LOCKER 217
   ===================================================================== */
async function fcLocker(){
 const cast={you:[60,-1,{y:154}],aidan:[40,1,{y:150}]};FC.team.forEach((n,i)=>cast[n]=[84+i*16,-1,{y:146+(i%3)*5}]);
 sc5('corridor',cast,true);for(const id in A)if(id!=='you'&&id!=='aidan'&&!FC.team.includes(id))remove(id);
 prop({t:'frost',x:18,y:132,layer:-70});cue('creep',true);
 await N('The main corridor at 3:01 on a Friday is empty in a way it never is. Every locker is shut. One of them is breathing frost.');
 if(A.nivaan)await say('nivaan','(whispering) Why is it cold? It’s June. Why is it cold.','scared');
 await walk('you',26,70);pose('you','reach');
 await N('13. 3. 87.');
 const ok=await vgLock();pose('you',null);
 if(!ok){await N('The dial sticks. Aidan puts his hand over yours. It turns the rest of the way on its own, like it’s been waiting for him.')}
 SFX.locker&&SFX.locker();await say('aidan','(staring into the locker. It has no back. It has stairs) …I always go in alone.','scared');
 await say('you','Not today.');
 for(const n of[...FC.team].reverse()){await walk(n,24,140);A[n].vis=false}
 await walk('aidan',24,100);A.aidan.vis=false;
 SFX.whoosh&&SFX.whoosh();await walk('you',18,90);await tw(fxState,{dark:1},600);
}

/* =====================================================================
   III. 3:02 PM, 1987
   ===================================================================== */
async function fcCorr(){
 FC.on=true;S87.min=2;S87.press=.2;document.body.classList.add('y87');
 const cast={you:[30,1,{y:156}],aidan:[16,1,{y:150}],
  ollie87:[150,1,{y:144,ex:'scared'}],raj87:[168,1,{y:146}],danny87:[186,-1,{y:148}],louise87:[204,-1,{y:144}],
  sher87:[252,-1,{y:146,hold:'mug',ex:'cold'}],gerald87:[118,1,{y:148,ex:'scared'}],insp1:[298,-1,{y:144,hold:'paper'}]};
 FC.team.forEach((n,i)=>cast[n]=[40+i*14,1,{y:150+(i%3)*4}]);
 sc5('corr87',cast,true);fxState.dark=1;cue('history',true);await tw(fxState,{dark:0},700);
 await card('13 MARCH 1987','3:02 PM',2200);
 await N('Mustard paint. Oak panels. A disco poster. A clock with a second hand, ticking like it’s angry with you. Everyone you brought is standing in the past in the wrong clothes.');
 if(A.arjun)await say('arjun','(very quietly) Everyone’s so… beige.','shock');
 await say('sher87','(young, tired, a perm, a WORLD’S BEST TEACHER mug) Downstairs, all four of you. Boiler room. My office is being painted and I am NOT giving up my Friday.','cold');
 await say('sher87','(seeing Aidan, and not blinking) Oh. And you. Aidan, isn’t it? You’re always here. Fifth chair. Go on.','cold');
 await N('She knows his name. In 1987. Aidan doesn’t move. It’s the first time he hasn’t moved.');
 await say('insp1','(by the trophy cabinet, a folder under his arm, the same suit, the same face, not one day younger) Inspection, Miss Sherman. Don’t mind me. Just counting chairs.','happy');
 await N('Inspector Hale. Thirty-nine years ago. Exactly the same.');
 if(A.david)await say('david','(through his teeth) He hasn’t aged. Why hasn’t he aged.','scared');
 await say('gerald87','(a small boy with big glasses and a tie his mum did, tugging Aidan’s sleeve) Come on. Come on, please. If you sit down I can go home. The man said.','cry');
 await N('You know that face. It’s older and sweatier and has a lanyard now. It’s Mr. Adam. He’s eleven.');
 FC.did={};const spent=k=>{S87.min+=k};
 const busyF=new Set();
 /* sent jobs run in parallel: they cost one minute to send */
 while(S87.min<10){
  const list=[];
  if(!FC.did.sher)list.push({x:A.sher87?A.sher87.x:244,y:146,label:FC.jobs.sher==='you'?'Miss Sherman (2 min)':'Send '+K[FC.jobs.sher].n+' after Miss Sherman (1 min)',short:'SHERMAN',v:'sher',who:A.sher87?'sher87':null});
  if(!FC.did.chute)list.push({x:14,y:150,label:FC.jobs.chute==='you'?'Round the back to the chute (3 min)':'Send '+K[FC.jobs.chute].n+' to the chute (1 min)',short:'CHUTE',v:'chute'});
  if(!FC.did.ollie)list.push({x:150,y:144,label:FC.jobs.ollie==='you'?'Talk to Ollie (1 min)':'Send '+K[FC.jobs.ollie].n+' to the four (1 min)',short:'OLLIE',v:'ollie',who:'ollie87'});
  if(!FC.did.gerald)list.push({x:118,y:148,label:'Talk to Gerald (1 min)',short:'GERALD',v:'gerald',who:'gerald87'});
  if(!FC.did.hale)list.push({x:298,y:144,label:'Take Inspector Hale’s folder (1 min)',short:'HALE',v:'hale',who:'insp1'});
  list.push({x:222,y:134,label:'Go down to the boiler room',short:'DOWN',v:'down'});
  const v=await stF('corr87',list,{banner:'3:'+String(Math.floor(S87.min)).padStart(2,'0')+' PM',sub:(10-Math.floor(S87.min))+' MINUTES TILL THEY GO DOWN',hint:'Everyone you brought can take a job. Send them. Do the rest yourself.'});
  if(v==null||v==='down')break;
  if(v==='sher'){FC.did.sher=1;const who=FC.jobs.sher;
   if(who==='you'){spent(2);face('you','sher87');await walk('you',220,110);
    const s=await choose(['“Don’t leave them down there. You’ll spend the rest of your life being five minutes.”','“Your coffee’s going to be cold by the time you get back. It always is.”','Take the mug off her.'],'MISS SHERMAN');
    if(s===2){SFX.glass&&SFX.glass();await say('sher87','My MOTHER’S mug— get OUT of my corridor!','yell');FC.sher=0}
    else{await say('sher87','(staring at you for a very long time) …How do you know that.','shock');await say('sher87','I’ve heard the boiler all week. It sounds like someone breathing. (holding the mug tighter) I’ll be five minutes. Then I’ll come straight back. I promise.','scared');FC.sher=s===0?2:1}}
   else{spent(1);await walk(who,220,120);face(who,'sher87');
    const t=FC_TALK.includes(who);
    await say(who,t?{david:'Miss, with respect, I have a forty-page document about what happens if you go and get that coffee.',arjun:'Miss. Bad news. Your coffee kills four kids. I know. I’m also surprised.',nivaan:'(showing her his phone, which she has never seen anything like) Miss. Watch this. It’s the future. You’re in it. You’re crying in it.',mia:'(doing the best acting of her life) Miss… I’m from the future, and I’m scared, and you’re the only adult I trust.',dheva:'(just looking at her) Don’t go. You know you shouldn’t go.',sean:'Miss, my coach says you never leave your team on the field. Don’t leave them.',kenneth:'(very fast) Please-don’t-go-it’s-the-boiler-it’s-the-boiler-please.',corey:'(singing it, which helps nobody, but she laughs) Don’t go get the coffeeeee—'}[who]||'Miss. Please. Don’t go.':'(blurting) You can’t go! The boiler! The— the kids! Don’t go!','scared');
    await say('sher87',t?'(the mug shaking) …Who ARE you people? (quietly) Five minutes. I’ll come back. I’ll come back running.':'(laughing at them, not kindly) Is this a dare? Go home.','shock');
    FC.sher=t?2:0;await walk(who,60,120)}
   if(A.sher87){await walk('sher87',-30,70);remove('sher87')}
   if(FC.sher)FCPAY('sher')}
  if(v==='chute'){FC.did.chute=1;const who=FC.jobs.chute;
   if(who==='you'){spent(3);await fcChuteFight()}
   else{spent(1);await walk(who,-20,150);A[who].vis=false;
    const strong=FC_STRONG.includes(who);FC.chuteBy=who;
    if(strong){FC.chute=1;FCPAY('chute_'+who);await N(K[who].n+' goes round the back. You hear a shout, a thud, a second thud. A padlock sails over the fence.')}
    else{FC.chute=0;await N(K[who].n+' goes round the back. A minute later there’s a yelp, and then nothing.')}}
  }
  if(v==='ollie'){FC.did.ollie=1;const who=FC.jobs.ollie;spent(1);
   if(who!=='you'){await walk(who,136,110);face(who,'ollie87')}else{await walk('you',136,110);face('you','ollie87')}
   const book=P.ollie87||(P.coll&&P.coll.overdue);
   if(book){FC.ollie=2;FCPAY('ollie');hold('ollie87','book');
    await say('ollie87',P.ollie87?'(holding up his book) You. You gave me this. You told me to tell someone. I did. Nobody listened.':'(taking “How to Be Brave” in both hands) Where did you— this is mine. I lost it. (reading) “Rule one: tell someone.”','shock');
    await say('ollie87','(to the other three, suddenly not a little kid) Listen. When I say run, we run. Up the chute. Don’t wait for Miss. Okay? OKAY?','angry')}
   else{FC.ollie=1;await say('ollie87','(scared) Miss Sherman says we have to wait. If we don’t wait she’ll ring our mums.','scared');
    await say(who==='you'?'you':who,'When someone says run, you run. Promise me.','');await say('ollie87','…Okay. Okay. I promise.','scared')}}
  if(v==='gerald'){FC.did.gerald=1;spent(1);await walk('you',132,110);face('you','gerald87');face('gerald87','you');
   await say('gerald87','(whispering, glasses steaming up) The man with the folder said there has to be five. If there’s five, the rest of us can go home. I don’t want to be five. Please don’t make me be five.','cry');
   const c=await choose(['Tell him the truth: “You run. You grow up. You become the head. You sign the papers for forty years. You never stop being sorry.”','“Go home, Gerald. Right now. Run.”','“Then you sit down.”'],'GERALD, 11');
   if(c===0){FC.gerald=2;FCPAY('gerald');await say('gerald87','(very still) …I become HIM? (looking at Hale) I become someone who does what he says?','shock');
    await say('gerald87','(taking his glasses off, wiping them, putting them back on, a whole tiny grown-up decision) No. I’m going to get the caretaker. He has an axe. For the fire.','angry');
    await walk('gerald87',-30,150);remove('gerald87')}
   else if(c===1){FC.gerald=1;await say('gerald87','(already running) Sorry! Sorry! I’m sorry!','cry');await walk('gerald87',-30,170);remove('gerald87');
    await N('He runs. He’ll run up the coal chute at 3:14, the way he always has. He’ll feel bad about it for forty years.')}
   else{FC.gerald=0;await say('gerald87','(going white) …Okay. Okay. If that’s the rule.','cry');await walk('gerald87',300,60);remove('gerald87');
    await say('aidan','(staring at you) That’s HIM. That’s Mr. Adam. You just told an eleven-year-old to go and sit in the chair.','shock');
    await N('You did. You can feel the day noticing.')}}
  if(v==='hale'){FC.did.hale=1;spent(1);await fcHale()}
 }
 /* down */
 if(S87.min<10)S87.min=10;
 for(const id of['ollie87','raj87','danny87','louise87'])if(A[id]){pose(id,null);hold(id,null)}
 await Promise.all(['ollie87','raj87','danny87','louise87'].filter(id=>A[id]).map((id,i)=>wF(i*180).then(()=>walk(id,222,80)).then(()=>remove(id))));
 SFX.door&&SFX.door();
 await N('3:10. The four of them go through the stairs door in a line, the way they were told. It bangs shut behind them. Aidan’s feet are walking towards it on their own.');
 if(A.aidan){await say('aidan','(sleepwalking) …I have to sit down. I have to. It’s so warm.','cold')}
 await tw(fxState,{dark:1},500);
}
async function fcChuteFight(){
 sc5('field',{you:[60,1,{y:156}],coach87:[200,-1,{y:150,hold:'key',pose:'kneel'}]},true);fxState.tint='#8a6030';fxState.tintA=.32;
 await N('Round the back of the school. A young man in a tracksuit is kneeling on the coal chute hatch, threading a padlock through the handles.');
 await say('coach87','(not looking up) Caretaker said lock it, I lock it. Kids keep bunking off down it.','cold');
 await say('you','There are kids DOWN there.');
 pose('coach87',null);await say('coach87','(standing up. Very tall. County champion tall) Then they can use the stairs.','angry');
 await walk('you',176,120);
 let hp=2;
 for(let r=0;r<3&&hp>0;r++){
  const m=await meter(['DUCK HIS GRAB','DUCK THE THROW','DUCK HIS ELBOW'][r],{speed:1.1+r*.2,info:'He’s twice your size. Time it.'});
  if(m){await axLunge('you','coach87',{pose:'punch',hit:{blood:10+r*6,kb:8,teeth:r===2?3:0}});if(r===2){await axDown('coach87',1,{blood:14});}}
  else{hp--;await axLunge('coach87','you',{pose:'grab',hit:{blood:12,kb:10}});await axDown('you',-1,{blood:10});await wF(300);if(hp>0)await axUp('you',{ex:'angry'})}}
 if(hp<=0){SFX.thud&&SFX.thud();A.you.vis=false;await N('He picks you up by the hood like a sack of coal. The hatch opens. You go down head first. The padlock clicks.');await dieF('coach87b')}
 await N('Young Mr. Dunmore is on his back in the grass, holding his mouth. Three of his teeth are by your foot. You throw the padlock over the fence.');
 FC.chute=1;FCPAY('chute_you');
 sc5('corr87',{you:[290,-1,{y:150}],aidan:[200,1,{y:150}]},true);FC.team.forEach((n,i)=>put(n,150-i*14,1,{y:150+(i%3)*4}));
}
async function fcHale(){
 await walk('you',262,110);face('you','insp1');face('insp1','you');
 await say('insp1','(opening the folder for you, friendly) Go on. Have a look. I don’t mind. Nobody ever remembers.','happy');
 await N('A list of names in fountain pen. OLLIE FINCH. RAJ PATEL. DANNY MASON. LOUISE. Under that, fourteen times: AIDAN. Under that, in fresh ink, dated today: your name. Then everyone you brought.');
 await say('insp1','It’s not personal. It’s an inspection. Somebody has to keep the numbers up.','happy');
 const help=FC.team.filter(n=>FC_STRONG.includes(n)&&!Object.values(FC.jobs).includes(n));
 if(help.length)await N(K[help[0]].n+' is right behind you.');
 const ok=await mash('TAKE THE FOLDER',{need:help.length?16:24,time:3,info:help.length?K[help[0]].n+' has his arm. MASH!':'He’s stronger than he looks. MASH!'});
 if(!ok){await axLunge('insp1','you',{pose:'slam',hit:{blood:18,kb:6}});
  if(!help.length){await axDown('you',1,{blood:16});await N('He shuts the folder on your fingers. It doesn’t stop shutting.');await dieF('hale87')}
  await axDown('you',1,{blood:10});await axLunge(help[0],'insp1',{pose:'punch',hit:{blood:14,kb:10}});await axUp('you');}
 FC.hale=1;FCPAY('folder');hold('you','paper');
 await N('You have the folder. Hale smiles at you, bleeding from the nose, like you’ve done exactly what he wanted.');
 await say('insp1','Keep it. You’ll need something to read while you wait.','happy');
 await walk('insp1',268,60);remove('insp1');
 await N('He goes down the stairs door. Not out. Down.');
}

/* =====================================================================
   IV. 3:10 PM, THE BOILER ROOM
   ===================================================================== */
async function fcBoiler(){
 S87.press=.45;
 const cast={you:[40,1,{y:158}],aidan:[70,1,{y:154}],ollie87:[118,1,{y:140,pose:'sit'}],raj87:[140,1,{y:140,pose:'sit'}],danny87:[162,1,{y:140,pose:'sit'}],louise87:[184,1,{y:140,pose:'sit'}],insp1:[214,-1,{y:138}]};
 FC.team.forEach((n,i)=>cast[n]=[14+i*12,1,{y:150+(i%3)*5}]);
 sc5('boiler87',cast,true);fxState.dark=1;cue('madness',true);await tw(fxState,{dark:0},600);
 const glow=prop({t:'chairglow',x:200,y:142,layer:-4});
 await card('THE BOILER ROOM','3:10 PM',1800);
 await N('So hot the air bends. Four kids on four chairs in a row, swinging their legs. One chair on its own, a little apart. It’s glowing. Nobody else can see that it’s glowing.');
 await say('insp1','(standing behind the fifth chair like a waiter) Five chairs, four bottoms. Aidan. Sit DOWN.','happy');
 /* hold Aidan */
 walk('aidan',186,26);
 const n0=FC.team.length;
 const k=await mash('HOLD ON TO AIDAN',{need:Math.max(12,26-n0*3),time:3.4,info:(n0?'Everyone grabs his hoodie. ':'')+'MASH!'});
 if(!k){await walk('aidan',200,60);pose('aidan','sit');await N('He sits down. Just like that. The chair takes the shape of him. The furnace door swings open.');
  await say('aidan','(very calm, very far away) Sorry. It’s warm. It’s so warm.','cold');await N('Then the furnace comes out to collect.');await dieF('grip87')}
 A.aidan.x=110;A.aidan.ex='shock';await N('You get him by the hood. '+(n0?'Everyone gets him. ':'')+'He comes back into his own face like someone surfacing.');
 S87.press=.6;SFX.rumble&&SFX.rumble();shake(1.2);
 /* the thing */
 await N('The furnace door opens on its own. Something comes out of it on all fours, then stands up, and up, and up.');
 const om=prop({t:'othermiss',x:150,y:112,dir:-1,tall:0,jaw:0,arm:0});SFX.door&&SFX.door();flash('#ff8040',.4);
 await tw(om,{tall:.6},TEST?0:700,'out');await tw(om,{x:262,y:150,tall:1},TEST?0:1100,'inout');
 await N('It’s wearing Miss Sherman’s cardigan. Miss Sherman’s pearls. Miss Sherman’s face, a size too small. It’s been wearing her since 3:15. It’s been 3:15 for thirty-nine years, so it was wearing her already.');
 await say('insp1','(to it, like a waiter) Table for five.','happy');
 if(FC.hale)await N('The folder in your hand is warm. Every name in it is warm.');
 /* the fight: puzzle-stage until the chair is filled */
 let hits=0,filled=false,valve=false,shovel=0,tries=0;
 while(!filled&&tries<6){tries++;
  S87.min=Math.min(14,S87.min+1);S87.press=Math.min(.95,S87.press+(valve?.04:.1));
  const v=await stF('boiler87',[
   {x:200,y:142,label:'Put Inspector Hale in the fifth chair',short:'CHAIR',v:'chair',who:'insp1'},
   !valve&&{x:187,y:60,label:'Bleed the pressure valve',short:'VALVE',v:'valve'},
   {x:92,y:146,label:'The coal shovel',short:'SHOVEL',v:'shovel'},
   FC.hale&&{x:240,y:120,label:'Throw the folder in the furnace',short:'FOLDER',v:'folder'}],
   {banner:'IT WANTS THE CHAIR FULL',sub:'3:'+String(Math.floor(S87.min)).padStart(2,'0')+' · FILL IT WITH THE RIGHT PERSON',hint:'Somebody has to sit in the fifth chair. It doesn’t care who.'});
  const pk=v||'chair';
  if(pk==='valve'){valve=true;const ok=await vgLock();S87.press=Math.max(.3,S87.press-(ok?.35:.15));SFX.whoosh&&SFX.whoosh();await N(ok?'The valve screams open. White steam. The needle drops out of the red.':'You get it a quarter turn. It’s something.');continue}
  if(pk==='folder'){FC.hale=2;FCPAY('burnfolder');await walk('you',220,120);pose('you','throw');hold('you',null);await wF(200);pose('you',null);SFX.fire&&SFX.fire();flash('#ff9040',.5);
   await N('The folder goes into the furnace. Thirty-nine years of names curl up and go out. Inspector Hale makes a noise like a kettle.');
   await say('insp1','(not smiling, for the first time) That was the ONLY COPY.','angry');A.insp1.hurt=2;continue}
  if(pk==='shovel'){shovel++;hold('you','shovel');await walk('you',220,140);const m=await meter('SWING THE SHOVEL',{speed:1.2});
   if(m){pose('you','overhead');await wF(160);pose('you','slam');await omHit(om,1,{blood:20,gibs:m===2?4:2,kb:8});hold('you',null);pose('you',null);await N(m===2?'The shovel goes into its face. Its face comes off on the shovel. There’s another face under it. Miss Sherman’s, younger.':'The shovel rings off its head like a bell. It turns round, slowly.')}
   else{hold('you',null);await omLunge(om,A.you.x);hits++;await axImpact('you',-1,{blood:16,kb:12});
    if(hits>=2&&!FC.team.length){await axDown('you',-1,{blood:20});await N('Its arm comes down twice. There isn’t a third time.');await dieF('grip87')}
    if(FC.team.length){const sv=FC.team[hits%FC.team.length];if(A[sv]){await walk(sv,A.you.x-14,160);await N(K[sv].n+' drags you back by the collar. Its fingers close on the air where your head was.')}}}
   continue}
  /* the chair */
  const hands=FC.team.filter(n=>FC_STRONG.includes(n)).length+(FC.hale===2?1:0)+(shovel?1:0)+(FC.gerald===2?1:0);
  await walk('you',236,140);face('you','insp1');
  await say('insp1','(backing towards the chair without knowing it) Now, now. I’m staff. Staff don’t sit.','angry');
  const ok=await mash('PUT HIM IN THE CHAIR',{need:Math.max(12,30-hands*4),time:3.6,info:(hands?hands+' of you shoving. ':'Alone. ')+'MASH!'});
  if(!ok){if(FC.team.length){const h=FC.team[0];await axLunge('insp1',h,{pose:'slam',hit:{blood:16,kb:12}});await axDown(h,-1,{blood:12});await N('Hale throws '+K[h].n+' into the wall like a coat. It costs you a minute.');S87.min++;continue}
   await axLunge('insp1','you',{pose:'grab',hit:{blood:10,kb:4}});pose('you','sit');A.you.x=200;await N('It’s the other way round. He puts you in it. It’s so warm.');await dieF('chair5')}
  filled=true}
 if(!filled){S87.min=14;await axLunge('insp1','you',{pose:'grab',hit:{blood:10,kb:4}});pose('you','sit');A.you.x=200;await N('You took too long. He puts you in it. It’s so warm.');await dieF('chair5')}
 /* Hale in the chair */
 FCPAY('hale');if(A.aidan){A.aidan.x=96;A.aidan.y=156}
 for(const n of FC.team.filter(n=>FC_STRONG.includes(n)).slice(0,2))if(A[n])walk(n,212,150);
 await tw(A.insp1,{x:200},TEST?0:400);pose('insp1','sit');A.insp1.ex='shock';removeProp(glow);
 await say('insp1','(sitting, gripping the arms, smiling with every tooth) It won’t work. It wants a CHILD. It always—','scared');
 await N('The thing turns its head. All the way round. It doesn’t care. It never cared. It only ever wanted the chair full.');
 await omLunge(om,214);om.jaw=1;await wF(200);
 const hd=await gHead('insp1',1);
 om.fed=1;blood(200,118,40,1,120,152);shake(2.2);SFX.squelch&&SFX.squelch();
 await N('It eats Inspector Hale from the top down, the way you’d eat something you’d been promised for a very long time. The folder ash in the furnace goes out all at once.');
 if(A.nivaan)await say('nivaan','(phone shaking) I didn’t— I got it. I got it. I don’t want it.','scared');
 /* it's still hungry */
 S87.min=12;S87.press=.8;
 await N('3:12. It finishes. It looks at the four kids. Then at Aidan. It isn’t finished.');
 await omLunge(om,A.aidan.x+10);om.arm=1;await tw(A.aidan,{x:A.aidan.x+30},TEST?0:300);A.aidan.ex='scream';SFX.scream&&SFX.scream();
 await say('aidan','(its hand round his ankle) IT’S GOT ME— IT’S GOT ME—','scream');
 /* a tug-of-war line, everyone on the end of him */
 FC.team.forEach((n,i)=>{if(A[n]){A[n].y=154;walk(n,Math.max(12,A.aidan.x-24-i*11),170).then(()=>{face(n,1);pose(n,'grab')})}});A.you.y=154;A.aidan.y=154;await walk('you',A.aidan.x-12,170);face('you',1);pose('you','grab');
 const pullers=1+FC.team.length+(FC.sher===2?1:0);
 const pull=await mash('EVERYONE PULL',{need:Math.max(14,34-pullers*3),time:4.4,info:pullers+' of you on the end of him. MASH!'});
 /* Miss Sherman comes back */
 if(FC.sher){FC.team.concat(['you']).forEach(n=>{if(A[n])pose(n,null)});put('sher87',-14,1,{y:164,hold:'mug',ex:'angry'});await walk('sher87',A.aidan.x+18,220);face('sher87',1);
  await say('sher87','(at the bottom of the stairs, five minutes early for the first time in her life) GET. OFF. MY. KIDS.','scream');
  pose('sher87','throw');hold('sher87',null);SFX.splat&&SFX.splat();await omHit(om,-1,{blood:10,kb:0});om.burn=.4;
  await N('A whole mug of boiling coffee, straight into its eye. It screams in her voice. It lets go.');FCPAY('coffee')}
 else if(!pull){await N('It pulls. You pull. It is stronger than all of you put together, and it isn’t even trying.');await dieF('grip87')}
 else await N('You pull so hard you all go over backwards. Aidan comes with you. Its hand comes with him, off at the wrist.');
 A.aidan.x-=30;A.aidan.ex='cry';FC.team.concat(['you']).forEach(n=>{if(A[n])pose(n,null)});
 /* the axe, if Gerald fetched the caretaker */
 if(FC.gerald===2){put('gerald87',-14,1,{y:152,hold:'fireaxe'});await walk('gerald87',A.you.x-14,200);
  await say('gerald87','(an axe twice his size, out of breath) The caretaker’s gone home! I took it! Is that stealing? I don’t care!','angry');
  hold('gerald87',null);hold('you','fireaxe');FCPAY('axe');
  for(let i=0;i<3;i++){pose('you','overhead');await wF(220);pose('you','slam');await omHit(om,1,{blood:30,gibs:4+i,kb:6});await wF(160)}
  pose('you',null);hold('you',null);om.arm=0;om.stumps=1;blood(om.x,om.y-50,40,-1,120,om.y+2);await tw(om,{x:150,y:112,tall:.6},TEST?0:900,'in');
  await N('Three swings. Both its arms. It goes backwards towards the furnace door on its stumps, screaming in a voice that isn’t anybody’s.')}
 /* shut the door: Aidan's job */
 await say('aidan','(getting up. Shaking. Walking towards it) …I know what my job is.','cold');
 await say('you','Aidan—');
 await say('aidan','Fourteen times it put me in that chair. (picking up the coal shovel) I get to put it in one.','angry');
 hold('aidan','shovel');if(om.x>200)await tw(om,{x:200,y:130,tall:.8},TEST?0:500);await walk('aidan',om.x+24,110);face('aidan',-1);pose('aidan','overhead');await wF(220);pose('aidan','slam');
 await omHit(om,-1,{blood:24,gibs:6,kb:0});await tw(om,{x:150,y:110,tall:.35},TEST?0:600,'in');
 const shut=await mash('SHUT THE FURNACE DOOR',{need:Math.max(10,22-FC.team.length*2),time:3,info:'All of you. Shoulders on the door. MASH!'});
 FC.team.concat(['you']).forEach((n,i)=>{if(A[n])walk(n,186+i*8,180)});
 if(!shut)await N('It nearly comes back out. Aidan kicks it in the face. The door slams.');
 SFX.door&&SFX.door();shake(2);removeProp(om);hold('aidan',null);pose('aidan',null);
 await N('The furnace door slams on it. Aidan drops the bar across. Behind the door, something that has been 3:15 for thirty-nine years finds out what fire is.');
 await say('aidan','(to the door, very quietly) Detention.','cold');
 FCPAY('aidanjob');
 /* get out */
 S87.min=14;S87.press=1;SFX.rumble&&SFX.rumble();shake(1.6);
 await N('3:14. The boiler doesn’t care that you won. The needle goes into the pin.');
 if(FC.ollie===2)await say('ollie87','(on his feet, book in his teeth) RUN! UP! LIKE I SAID! RUN!','scream');
 else if(FC.ollie)await say('you','RUN! Up the chute! You promised!');
 else await say('you','UP! UP THE CHUTE! NOW!');
 for(const id of['ollie87','raj87','danny87','louise87'])if(A[id]){pose(id,null);walk(id,300,190)}
 if(!FC.chute){await N('The chute hatch is padlocked from the outside. Somebody locked it at 3:05. Somebody always locks it.');
  if(FC.team.some(n=>FC_STRONG.includes(n))){const s=FC.team.find(n=>FC_STRONG.includes(n));await walk(s,300,160);pose(s,'punch');for(let i=0;i<3;i++){SFX.crunch&&SFX.crunch();shake(1);await wF(200)}pose(s,null);
   await N(K[s].n+' punches the hatch until the hinges give up. Their knuckles don’t come back the same. The hatch does open.')}
  else{const ok=await mash('BREAK THE HATCH',{need:30,time:3.4,info:'It’s padlocked. MASH!'});if(!ok)await dieF('chute87');await N('You break the hatch with your head. You don’t remember doing it.')}}
 const r=await vgRace('sher87');
 if(!r){await N('Everyone else gets out. You are on the third step when it goes.');await dieF('chute87')}
 SFX.bang&&SFX.bang();flash('#ffffff',1);shake(3);
 await tw(fxState,{dark:1},300);FC.on=false;fxState.tint=null;fxState.tintA=0;document.body.classList.remove('y87');
}

/* =====================================================================
   V. MONDAY
   ===================================================================== */
async function fcMonday(){
 const c=crew();
 P.endings.saturday=(P.endings.saturday||0)+1;P.done.calling=P.done.calling||1;P.cur=null;P.fifthChair=1;
 if(FC.ollie)P.ollie87=1;if(FC.sher)P.sher87=1;P.all87=1;save&&save();
 await card('3:15 PM','1987. NOBODY HURT.',2400);
 await N('Highgate Gazette, 16 March 1987: BOILER FIRE AT HIGHGATE. NO ONE HURT, SAYS HEAD. This time it’s true. There’s a photo of four kids on the field in blankets, laughing at something off camera. A teacher with a perm is laughing too.');
 /* the 43 */
 const bus={you:[150,1,{y:154}],aidan:[176,-1,{y:150}]};
 if(K.tyler)bus.tyler=[120,1,{y:146}];
 FC.team.forEach((n,i)=>bus[n]=[40+i*20+(i>2?150:0),i>2?-1:1,{y:144+(i%2)*6}]);
 sc5('bus',bus,true);fxState.dark=1;cue('dawn',true);await tw(fxState,{dark:0},1600);
 await card('MONDAY','8:14 AM',2400,'love');
 await N('It’s Monday. It has never been Monday before. The 43 pulls into the bus loop and the bus driver leans out of the door.');
 await say('aidan','(bracing himself)','sad');
 await N('“Morning, Aidan.”');
 await say('aidan','(very still) …He said my name.','cry');
 if(A.tyler){FCPAY('tyler');await say('tyler','(getting off the bus, yawning, a retainer in his mouth) Morning. Weird weekend. I dreamed I was in a jar. Is that normal?','happy');
  await N('Tyler Morrison. Nobody put up a poster. Nobody ever had to.')}
 const gone=Object.keys(c.gone||{}).filter(k=>K[k]&&k!=='tyler');
 if(gone.length){FCPAY('gone');await N('Getting off the bus, one after another, like it’s nothing: '+gone.map(k=>K[k].n).join(', ')+'. The MISSING posters on the bus shelter are gone. There’s an advert for a car where they were.')}
 for(const n of FC.team.slice(0,5))if(A[n]){const h={david:'(holding the File, which is now just a folder of homework) I had forty pages on something. I can’t read any of them. The ink’s gone.',hasan:'(punching Aidan on the arm, gently) Morning, bowl. (stopping) …Why do I know you’re called bowl?',arjun:'Aidan. Your bangs is still a crime. (pause) Why does saying that feel like a hug?',nivaan:'(scrolling) My camera roll has four hundred photos of a boiler. I don’t remember taking any. I’m posting them all.',kenneth:'I’ve got a scar on my hand. I don’t know where from. I feel brave about it.',jacob:'(looking at his knuckles) I hit someone this weekend. Somebody who needed it. That’s all I know.',paul:'(showing you a drawing of five chairs in a row, four full, one empty) I drew this in my sleep. I don’t know what it means. It means good.',mia:'(to nobody) I gave the performance of my life and there was no audience. Typical.',dheva:'(to Aidan) You don’t look like a photo any more.',omer:'(scarf) It’s cold. It’s Monday. Monday is cold. That’s normal.',corey:'(humming) I wrote a song about a boiler. It’s a banger.',sean:'(to Stella) Did we go somewhere?',stella:'(to Sean) Somewhere hot.',alex:'(no makeup. no stitches) I feel like I owe Mr. Kim an apology? Why?',kayden:'Episode two: Monday. (staring into the lens) It slaps.'}[n];if(h)await say(n,h,'happy')}
 /* school, changed */
 const hall={you:[60,1,{y:158}],aidan:[80,1,{y:156}]};
 if(okF('adam'))hall.adam=[160,1,{y:118,hold:'cupcake'}];if(K.sherman&&!D.dead.sherman)hall.sherman=[134,1,{y:118,hold:'mug',ex:'happy'}];
 if(okF('coach'))hall.coach=[210,-1,{y:118,ex:'happy'}];if(okF('voss'))hall.voss=[232,-1,{y:118,ex:'happy'}];if(okF('kim'))hall.kim=[112,1,{y:118,ex:'happy'}];if(okF('insp2'))hall.insp2=[186,-1,{y:118,hold:'paper'}];
 FC.team.forEach((n,i)=>hall[n]=[100+i*18,1,{y:150+(i%2)*6}]);
 sc5('hall',hall,true);crowd={n:14,cheer:true,phones:false,front:0,gap:[120,200]};prop({t:'fcslide',x:160,y:20,layer:-200});cue('dawn',true);
 await N('Monday assembly. Fourteen hundred kids. Nobody is crying. Nobody is filming anything they’ll need for evidence.');
 if(A.adam){FCPAY('adam');await say('adam','(at the lectern, a cupcake in one hand, a lanyard that says HEAD on it) Good morning, Highgate! I don’t know why, but I woke up this morning and I felt… eleven! In a GOOD way!','happy');
  await N('He keeps rubbing his glasses. When he looks at Aidan he stops halfway through a word, and smiles, and doesn’t know why.')}
 if(A.sherman){FCPAY('sherman');await say('sherman','(old, perm, glasses, a WORLD’S BEST TEACHER mug with a chip out of it) I’ve taught here thirty-nine years. I’ve never once been late back from my break. Not once. I’m very proud of that.','happy');
  await N('Miss Sherman. Just Miss Sherman. One of her. Nobody has ever called her anything else.')}
 if(A.coach){await say('coach','(missing three front teeth, very gentle) Netball trials Thursday. Everyone gets in. EVERYONE. (whistle, very quietly) Well done.','happy');if(FC.chute&&FC.jobs.chute==='you')await N('He looks at you a beat too long, rubbing his gap with his tongue. He doesn’t know why he likes you.')}
 if(A.voss)await say('voss','(holding a jam jar with a seedling in it) The science department is growing tomatoes this term. Fourteen jars. All tomatoes.','happy');
 if(A.kim)await N('Mr. Kim does magic at lunch now. The swords are cardboard. He saws nobody in half. The kids think he’s the best teacher in the school. He might be.');
 if(A.insp2)await say('insp2','(closing her clipboard) Highgate. Outstanding. (looking round) There was meant to be a second inspector. I can’t find his name anywhere. Never mind.','happy');
 /* the register */
 await N('Form time. The register. The teacher starts at the top, like always.');
 await say(A.sherman?'sherman':'you',A.sherman?'(reading) Aidan?':'(the teacher, reading) Aidan?','happy');
 await say('aidan','(putting his hand up. Everyone turns round to look at him. Everyone knows him) …Here.','cry');
 await N('Here. Present. Every single day after this, here.');
 /* the ledger */
 const L=[];const p=t=>FC.paid.includes(t);
 if(p('l217'))L.push('You’d already been through the locker once, on your own. That was the note. This was the song.');
 if(p('ollie'))L.push('Oliver Finch is fifty-one. He runs the library at Highgate. The first book on the display is “How to Be Brave”. Rule one is written on the whiteboard behind the desk.');
 if(p('sher')||p('coffee'))L.push('There’s a new rule in the staff handbook. Nobody knows who wrote it. “Never leave them. Not for five minutes. Not for anything.”');
 if(p('gerald'))L.push('Mr. Adam takes early retirement in the summer. He says he’d like to do something brave before he’s old. Nobody knows what he means. He does.');
 if(p('burnfolder'))L.push('There is no Inspector Hale in any record. There’s a scorch mark in the shape of a folder on the floor of the old boiler room, under the pool.');
 if(p('axe'))L.push('There’s a fire axe in the trophy cabinet now, next to the netball photo. The plaque says: CARETAKER’S, 1987. RETURNED.');
 if(p('tyler'))L.push('Tyler’s retainer is in his mouth where it belongs. There is no File. There was never a File. David keeps a folder anyway, just in case.');
 if(p('gone'))L.push('Everyone you lost these two weeks is in the front row of the assembly, fidgeting. You don’t say anything. You just count them, twice.');
 for(const k of(typeof lovers==='function'?lovers():[]))L.push({corey:'Corey and Abby are sharing one pair of headphones on the back row. He’s singing along out loud. She lets him.',sean:'Sean and Stella sit together on the bus like it’s the most normal thing in the world. It is.',darren:'Hasan and Darren are arguing about something stupid. Arguing like people who have time.'}[k]);
 if(p('crowd'))L.push('Five chairs, five of you, and nobody sat down. Nobody you brought got left in 1987. You check twice.');
 for(const l of L.filter(Boolean).slice(0,8))await N(l);
 /* the end: home time, the bus loop */
 await tw(fxState,{dark:1},600);crowd=null;
 const eb={you:[150,1,{y:154}],aidan:[176,-1,{y:150}]};FC.team.forEach((n,i)=>eb[n]=[60+i*16,1,{y:146+(i%2)*6}]);
 sc5('bus',eb,true);fxState.dark=1;await tw(fxState,{dark:0},900);
 await card('MONDAY','3:15 PM',1600);
 await N('3:15. The bell goes. It stops. Nothing happens. Nothing happens again, and then the 43 pulls in.');
 await say('aidan','(at the bus stop, home time, for the first time in his life knowing there’ll be a tomorrow) …What’s my job now?','happy');
 await say('you','Saturday. You’re coming to Saturday.');
 await say('aidan','(laughing, properly, for the first time in the whole game) Okay. Okay. I’ve never been.','laugh');
 const n=Object.keys(D.done||{}).length;
 await card('THE FIFTH CHAIR','You finished '+n+' stories. You brought '+FC.team.length+' people back to 1987. Nobody sat down.',5200,'love');
 toast('★ SECRET ENDING: The Fifth Chair');
}

/* the hook */
{const h=HOOKS.find(h=>h.mis==='calling'&&h.period===7&&/1987/.test(h.label||''));if(h)h.run=async()=>{
 FC.team=[];FC.jobs={};FC.did={};FC.paid=[];FC.sher=0;FC.chute=0;FC.ollie=0;FC.gerald=0;FC.hale=0;
 window.NOEXTRAS=1;const room0=D.room;if(typeof SLIDE!=='undefined'){SLIDE.t='';SLIDE.lock=1}
 try{
  await fcBus();
  await fcLocker();
  await fcCorr();
  await fcBoiler();
  await fcMonday();
 }finally{window.NOEXTRAS=0;FC.on=false;D.room=room0;if(typeof SLIDE!=='undefined')SLIDE.lock=0;document.body.classList.remove('y87');if(typeof crowd!=='undefined')crowd=null}
 await curtainCall('saturday');
 return 'ended'}}
