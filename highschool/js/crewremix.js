'use strict';
/* =====================================================================
   THE CREW CHAPTERS ARE NOT ALL THE SAME SNEAK ANYMORE
   Only chapter 1 (Ms. Shermian's desk) is still a stealth set piece.
     ch2 THE BACK FRIDGE  photograph the jars, then the fridge door swings
                          and you HIDE INSIDE IT with the jars while Voss
                          talks to it. Hold your breath (meter). The marker
                          is on the fridge now (it pointed at the acid bath).
     ch4 THE LANYARD      fire drill. The whole school pours into the Front
                          Hall. Lift her office keys off her lanyard in the
                          crowd (two timing meters); fumble = her hand
                          closes on your wrist, twist free.
     ch8 THE BOX          she carries the 14 phones down the hall in a box.
                          Kayden swaps it with two decoys and shuffles: a
                          shell game you track with your eyes.
     ch10 THE DESCENT     the old hatch is a ladder into the dark. Climb
                          down (mash DOWN), hands come up out of the dark
                          for your ankles: kick them off.
   Each calls the chapter's original payoff afterwards (s._orig).
   ===================================================================== */
{
const alive=k=>K[k]&&!(D.dead||{})[k];
const spotBy=re=>SPOTS.find(s=>re.test(s.label||''));
const orig=(s,self,args)=>s&&s._orig?s._orig.apply(self,args):'stay';
DEATHS.jarred={name:'Volunteer',desc:'Mr. Voss opened the fridge. There was room for one more jar.',hint:'Breathe in the back fridge.'};
DEATHS.ladder={name:'Down the Hatch',desc:'They had your ankles. They had them for a long time.',hint:'Don’t let go on the ladder.'};

/* ---------- ch2: THE BACK FRIDGE ---------- */
{const s=spotBy(/^Photograph the back fridge/);if(s){s.x=44;s.run=async function(){if(TEST)return orig(s,this,arguments);
 scene('chem',{voss:[210,1,{y:146,ex:'happy',hold:'mug'}],you:[300,-1,{y:156}]},true);cue('evil',true);
 await say('voss','(humming, labelling a jar with his back to you) There we are. There we are. Nobody will ever know you were left-handed.','happy');
 await walk('you',62,70);face('you',-1);
 await N('The back fridge. The padlock is hanging open. It isn’t supposed to be open. It’s never open.');
 pose('you','reach');SFX.door&&SFX.door();await wait(300);pose('you','phone');
 const shot=await meter('PHOTO · HOLD STEADY',{speed:1.3,zone:.3,hot:.1,info:'Stop the needle in the green. Your hands are shaking.'});
 flash('#fff',shot?.3:.7);SFX.shutter&&SFX.shutter();pose('you',null);
 await N('Fourteen jars. AIDAN. AIDAN. AIDAN. On the shelf below, a newer one: TYLER M.');
 face('voss',-1);A.voss.ex='cold';await say('voss',shot?'(stopping mid-hum) …Is someone in my lab?':'(turning round at the flash) Who is that. WHO IS THAT.','cold');
 await walk('voss',150,40);
 await N('Nowhere to go but in.');
 pose('you','crouch');await tw(A.you,{x:40,alpha:.0},350);SFX.door&&SFX.door();A.you.vis=false;
 FRIDGE.on=true;
 await wait(TEST?0:500);
 await say('voss','(through the fridge door, very close, very gentle) Hello, my darlings. Did somebody come and look at you? Did they think you were beautiful?','happy');
 const held=await meter('HOLD YOUR BREATH',{speed:1.6,zone:.24,hot:.08,info:'It’s so cold your lungs hurt. Don’t breathe.'});
 if(!held){
  SFX.knock&&SFX.knock();await say('voss','(very quietly) …Jars don’t breathe.','evil');
  FRIDGE.open=1;await wait(TEST?0:400);
  const run=await mash('SHOVE THE DOOR INTO HIM',{need:16,time:2.5,info:'He’s opening it. MASH!'});
  if(!run){FRIDGE.on=false;FRIDGE.open=0;A.you.vis=true;A.you.alpha=1;await say('voss','(delighted) Oh. A volunteer. How thoughtful.','happy');await die('jarred')}
  SFX.thud&&SFX.thud();shake(1.2);FRIDGE.on=false;FRIDGE.open=0;A.you.vis=true;A.you.alpha=1;A.voss.pose='lie';A.voss.ex='hurt';
  await N('The door catches him full in the face. He goes over backwards into a rack of beakers. You don’t stop running until the stairwell.');
  await walk('you',340,170);
 }else{
  await say('voss','(a long pause) …Wednesday, then.','happy');await walk('voss',340,60);remove('voss');
  FRIDGE.on=false;A.you.vis=true;A.you.alpha=1;pose('you',null);SFX.door&&SFX.door();
  await N('You fall out of the fridge onto the floor. There’s frost in your eyebrows. Your phone has eleven photos on it.');
 }
 evidence('jars','Mr. Voss’s fridge');intel('aidanJars');return 'stay'}}}
const FRIDGE={on:false,open:0};
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);if(!FRIDGE.on)return;
 R(0,0,W,H,'#0a1418');g.globalAlpha=.55;R(W/2-60,0,120,H,'#3a6a8a');g.globalAlpha=1;
 for(let r=0;r<3;r++)for(let c=0;c<5;c++){const x=W/2-52+c*22,y=24+r*48;R(x,y,16,26,'rgba(180,230,210,.35)');R(x+2,y+8,12,14,['#6a8a5a','#8a6a5a','#5a6a8a'][(r+c)%3]);R(x,y,16,3,'#c8c8c8');px(r===2&&c===2?'TYLER':'AIDAN',x-2,y+28,'#e0f0e8')}
 for(let i=0;i<12;i++){const q=(T*.3+i/12)%1;g.globalAlpha=(1-q)*.4;R(W/2-50+(i*9)%100,H-q*H,2,2,'#e8f8ff');g.globalAlpha=1}
 if(FRIDGE.open){g.globalAlpha=.6;R(W/2+40,0,30,H,'#fff8e0');g.globalAlpha=1;R(W/2+46,60,8,8,(K.voss||{}).skin||'#e8c8a8');R(W/2+48,62,1,1,'#1a1a1a')}
 pxc('YOU ARE IN THE FRIDGE',W/2,H-12,'rgba(255,255,255,.5)')}}

/* ---------- ch4: THE LANYARD ---------- */
{const s=spotBy(/^Pick the lock on Ms\. Sherman’s office/);if(s){s.run=async function(){if(TEST)return orig(s,this,arguments);
 SFX.alarm?SFX.alarm():SFX.scream&&SFX.scream();fxState.red=.6;
 const crowd=['hasan','arjun','dheva','marcus','omer','kenneth','alex','priya'].filter(k=>alive(k)&&!A[k]).slice(0,7);
 scene('hallb',{you:[40,1,{y:156}],shermian:[200,-1,{y:146,ex:'cold'}]},true);cue('fight',true);
 crowd.forEach((k,i)=>{put(k,-20-i*16,1,{y:140+(i%3)*8});walk(k,320+i*10,90+i*6).then(()=>{if(A[k])remove(k)})});
 await N('Fire drill. Real or not, nobody knows. The whole school floods into the Front Hall. Ms. Shermian is at the doors counting heads, keys on a lanyard round her neck.');
 await say('shermian','Single file, sweeties. SINGLE. FILE. Miss is counting. Miss is ALWAYS counting.','evil');
 await walk('you',186,60);face('you',1);
 let got=0;
 for(let i=0;i<2;i++){const r=await meter(i?'SLIDE THE KEY OFF':'UNCLIP THE LANYARD',{speed:1.5+i*.4,zone:.22,hot:.07,info:'In the crowd. Don’t touch her. Don’t breathe on her.'});if(r)got++;else break}
 if(got<2){A.shermian.ex='evil';face('shermian','you');pose('shermian','grab');SFX.smack&&SFX.smack();
  await say('shermian','(her hand closing on your wrist, cold as a fridge) …Sweetie.','evil');
  const free=await mash('TWIST FREE',{need:18,time:3,info:'Her grip is unreal. MASH!'});pose('shermian',null);
  if(!free){fxState.red=0;D.apples=Math.max(0,(D.apples||0)-1);updateLoc();await N('She lets go when she wants to, not when you want her to. She smiles. "Miss will remember your face." No keys.');return 'stay'}
  await N('You rip free. Her nails leave four white lines on your wrist. The keys come with you.')}
 else await N('The keys slide off into your sleeve without a sound. She keeps counting. She counts you twice.');
 fxState.red=0;await walk('you',300,120);give&&give('lockpick');
 return orig(s,this,arguments)}}}

/* ---------- ch8: THE BOX (shell game) ---------- */
const SH={on:false,pos:[0,1,2],t:0,swaps:[],cur:null,pick:1,res:null,reveal:-1};
function shellGame(n){if(TEST)return Promise.resolve(true);
 SH.on=true;SH.pos=[0,1,2];SH.pick=1;SH.reveal=-1;SH.swaps=[];SH.phase='show';SH.t=0;
 for(let i=0;i<n;i++){const a=Math.floor(Math.random()*3);let b=Math.floor(Math.random()*3);if(b===a)b=(a+1)%3;SH.swaps.push([a,b])}
 return new Promise(r=>{SH.res=r})}
{const _hu=HOOK.update;HOOK.update=(dt,rdt)=>{_hu&&_hu(dt,rdt);if(!SH.on)return;const s=rdt||dt||.016;SH.t+=s;
 if(SH.phase==='show'&&SH.t>1.4){SH.phase='mix';SH.t=0;SH.k=0}
 if(SH.phase==='mix'){const dur=Math.max(.22,.5-SH.k*.02);if(SH.t>=dur){const [a,b]=SH.swaps[SH.k];const ia=SH.pos.indexOf(a),ib=SH.pos.indexOf(b);[SH.pos[ia],SH.pos[ib]]=[SH.pos[ib],SH.pos[ia]];SH.k++;SH.t=0;SFX.blip&&SFX.blip(300+SH.k*20);if(SH.k>=SH.swaps.length){SH.phase='pick'}}}}}
addEventListener('keydown',e=>{if(!SH.on||SH.phase!=='pick')return;const k=e.key;let u=1;
 if(k==='a'||k==='A'||k==='ArrowLeft')SH.pick=Math.max(0,SH.pick-1);else if(k==='d'||k==='D'||k==='ArrowRight')SH.pick=Math.min(2,SH.pick+1);
 else if(k==='e'||k==='E'||k===' '||k==='Enter'){SH.phase='done';const ok=SH.pos[SH.pick]===0;SH.reveal=SH.pick;SFX[ok?'good':'bad']&&SFX[ok?'good':'bad']();setTimeout(()=>{SH.on=false;const r=SH.res;SH.res=null;r&&r(ok)},900)}else u=0;
 if(u){e.preventDefault();e.stopImmediatePropagation()}},true);
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);if(!SH.on)return;
 R(W/2-90,40,180,90,'rgba(14,10,20,.85)');pxc(SH.phase==='pick'?'WHICH BOX HAS THE PHONES?  A D  THEN E':SH.phase==='show'?'WATCH THE PHONES':'WATCH IT',W/2,46,'#ffd27a');
 const slot=i=>W/2-50+i*50;
 for(let box=0;box<3;box++){const i=SH.pos.indexOf(box);let x=slot(i);
  if(SH.phase==='mix'&&SH.k<SH.swaps.length){const [a,b]=SH.swaps[SH.k];if(box===a||box===b){const other=box===a?b:a,j=SH.pos.indexOf(other),p=Math.min(1,SH.t/Math.max(.22,.5-SH.k*.02));x=slot(i)+(slot(j)-slot(i))*p;var lift=Math.sin(p*Math.PI)*(box===a?-10:10)}}
  const y=90+(typeof lift==='number'&&(SH.phase==='mix')&&SH.k<SH.swaps.length&&(box===SH.swaps[SH.k][0]||box===SH.swaps[SH.k][1])?lift:0);lift=0;
  R(Math.round(x)-16,y,32,22,'#a8804a');R(Math.round(x)-16,y,32,4,'#8a6a3a');px('PHONES',Math.round(x)-14,y+9,'#3a2a1a');
  if((SH.phase==='show'||SH.reveal===i)&&box===0){for(let q=0;q<4;q++)R(Math.round(x)-12+q*7,y-6,5,8,'#2a2a3a')}
  if(SH.phase==='pick'&&SH.pick===i){R(Math.round(x)-3,y+26,7,3,'#ffd27a')}}}}
{const s=spotBy(/^Wipe the phones in Ms\. Sherman’s drawer/);if(s){s.run=async function(){if(TEST)return orig(s,this,arguments);
 scene('corridor',{you:[60,1,{y:156}],shermian:[240,-1,{y:146,ex:'cold'}]},true);cue('tension',true);
 await N('Ms. Shermian is carrying a cardboard box down the hall. Fourteen phones in it. Fourteen phones full of what everyone saw.');
 if(alive('kayden')){put('kayden',-14,1,{y:152});await walk('kayden',120,130);await say('kayden','(two identical boxes under his arms, grinning) Miss! MISS! You dropped your BOXES!','laugh');
  face('shermian',-1);await say('shermian','I did not drop any b—','cold');
  await N('Kayden is already juggling three boxes on the floor in front of her like a street magician. She is staring at him like she’s going to eat him.')}
 else await N('Two decoy boxes, a cart, and a sixth grader who owes you money. The boxes are moving.');
 const ok=await shellGame(alive('kayden')?9:7);
 if(!ok){await N('You grab a box and run. Inside: forty-one confiscated fidget spinners and a note that says “nice try, sweetie.”');if(alive('kayden'))await say('kayden','(from the floor, being held by the hood) WORTH IT. GO AGAIN TOMORROW.','laugh');return 'stay'}
 await N('Right box. Heavy. Buzzing. You’re round the corner before she finishes telling Kayden what she’s going to do to his parents.');
 return orig(s,this,arguments)}}}

/* ---------- ch10: THE DESCENT ---------- */
const DS={on:false,depth:0,grab:0,res:null,hands:0};
function descend(){if(TEST)return Promise.resolve(true);Object.assign(DS,{on:true,depth:0,grab:0,hands:0,kick:0,next:2+Math.random()});return new Promise(r=>{DS.res=r})}
{const _hu=HOOK.update;HOOK.update=(dt,rdt)=>{_hu&&_hu(dt,rdt);if(!DS.on)return;const s=rdt||dt||.016;
 if(DS.grab>0){DS.grab-=s;if(DS.kick>=6){DS.grab=0;DS.kick=0;DS.hands++;SFX.thud&&SFX.thud();shake(.5)}else if(DS.grab<=0){DS.on=false;const r=DS.res;DS.res=null;r&&r(false)}return}
 DS.next-=s;if(DS.next<=0&&DS.depth<.95){DS.grab=1.6;DS.kick=0;DS.next=2+Math.random()*1.5;SFX.scream&&SFX.scream();shake(.4)}
 if(DS.depth>=1){DS.on=false;const r=DS.res;DS.res=null;r&&r(true)}}}
addEventListener('keydown',e=>{if(!DS.on)return;const k=e.key;
 if(DS.grab>0){if(k==='w'||k==='W'||k==='ArrowUp'||k===' '||k==='e'||k==='E'){DS.kick++;e.preventDefault();e.stopImmediatePropagation()}return}
 if(k==='s'||k==='S'||k==='ArrowDown'){DS.depth=Math.min(1,DS.depth+.035);SFX.blip&&SFX.blip(180-DS.depth*80);e.preventDefault();e.stopImmediatePropagation()}},true);
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);if(!DS.on)return;
 R(0,0,W,H,'#050306');const off=(DS.depth*900)%24;
 R(W/2-18,0,3,H,'#4a3a2a');R(W/2+15,0,3,H,'#4a3a2a');for(let y=-24+off;y<H;y+=24)R(W/2-18,Math.round(y),36,3,'#5a4a3a');
 g.globalAlpha=.25;R(W/2-60,0,120,40,'#c8a050');g.globalAlpha=1;
 R(W/2-6,70,12,24,(K.you||{}).top||'#3a5a8a');R(W/2-5,60,10,10,(K.you||{}).skin||'#e8c0a0');R(W/2-6,94,5,14,(K.you||{}).pants||'#2a2a3a');R(W/2+1,94,5,14,(K.you||{}).pants||'#2a2a3a');
 if(DS.grab>0){for(let i=0;i<(2+DS.hands);i++){const hx=W/2-14+i*9,hy=H-20-(1.6-DS.grab)*30;R(hx,hy,4,40,'#d8d0c8');R(hx-1,hy,6,4,'#d8d0c8');for(let f=0;f<4;f++)R(hx-1+f*2,hy-3,1,4,'#e8e0d8')}
  pxc('THEY HAVE YOUR ANKLES  MASH W: KICK',W/2,H-10,Math.sin(T*20)>0?'#ff5a6a':'#fff');R(W/2-30,H-24,60,4,'#2a1a1a');R(W/2-30,H-24,Math.round(60*Math.min(1,DS.kick/6)),4,'#9ad09a')}
 else pxc('S: CLIMB DOWN',W/2,H-10,'#ffd27a');
 R(W-16,10,6,H-20,'#2a2430');R(W-16,10,6,Math.round((H-20)*DS.depth),'#8a6a4a');px('DEPTH',W-34,H-8,'#8a7a6a')}}
{const s=spotBy(/^Go down the old hatch by the pool doors/);if(s){s.run=async function(){if(TEST)return orig(s,this,arguments);
 cue('evil',true);await N('The old hatch by the pool doors. The padlock comes away in your hand like it wanted to. A ladder goes down into the dark. You can’t see the bottom. You can hear water.');
 pose('you','crouch');await wait(300);pose('you',null);
 const ok=await descend();
 if(!ok){await N('They pull. You hold on to the rung with both hands until you can’t.');await die('ladder')}
 await N('Your feet hit concrete. Behind you, up the ladder, something shuts the hatch. Gently. Like it’s tucking you in.');
 return orig(s,this,arguments)}}}
}
