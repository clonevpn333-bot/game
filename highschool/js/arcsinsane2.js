'use strict';
/* =====================================================================
   MORE INSANE CHAPTERS (wrapping the originals, payoffs kept)
     TOBY (full)       before "the plan": Toby takes over the school PA and
                       starts confessing to Sean to the whole building.
                       Get to the office and kill the mic on the mixing desk.
     LONG DISTANCE     Sean's plan, step zero: he tries to mail himself to
       (full)          Portland in a cardboard box. Tape him in, then the
                       delivery guy shows up.
     MR. KIM (both)    the magic box locks with you inside it. Swords come
                       through the slots. Move between the gaps, then pick
                       the lock from inside.
     DARREN (full)     the question comes by drone: a banner, a remote, and
                       it goes rogue straight at Coach. Knock it down.
   ===================================================================== */
{
const alive=k=>K[k]&&!(D.dead||{})[k];
const hk=f=>HOOKS.concat(SPOTS).find(f);
const wrap=(h,pre)=>{if(!h)return;const o=h.run;h.__o=o;h.run=async function(){if(TEST)return o.apply(this,arguments);const r=await pre();if(r==='stay'&&h.__stop)return r;return o.apply(this,arguments)}};

/* ---------- props ---------- */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x),y=Math.round(p.y);
 if(p.t==='mailbox'){R(x-14,y-26,28,26,'#b88a5a');R(x-14,y-26,28,3,'#9a6a3a');R(x-2,y-26,4,26,'rgba(200,190,150,.6)');px('PORTLAND OR',x-13,y-18,'#3a2a1a');px('FRAGILE',x-10,y-10,'#c02020');if(p.peek){R(x-3,y-30,6,5,(K.sean||{}).skin||'#e8c0a0');R(x-2,y-28,1,1,'#1a1a1a');R(x+1,y-28,1,1,'#1a1a1a')}return}
 if(p.t==='drone'){const b=Math.sin(T*10)*1.5;R(x-8,y+b,16,4,'#3a3a44');R(x-12,y-1+b,6,1,'#aaa');R(x+6,y-1+b,6,1,'#aaa');if(p.banner){R(x-20,y+6+b,40,10,'#f4f0e6');px('STEP ONE?',x-18,y+8+b,'#c02060')}return}
 if(p.t==='mic'){R(x-1,y-20,2,20,'#3a3a3a');R(x-3,y-24,6,5,'#1a1a1a');R(x-12,y,24,6,'#4a4a52');for(let i=0;i<6;i++)R(x-10+i*4,y+1,2,4,Math.sin(T*8+i)>0?'#3ac8f0':'#1a3a4a');return}
 return _dp(p)}}

/* ---------- TOBY: the PA ---------- */
wrap(hk(h=>String(h.run).includes("complete('toby','honest')")),async()=>{if(!alive('toby')||!alive('sean'))return;
 scene('corridor',{you:[60,1,{y:156}],sean:[160,-1,{y:150,ex:'shock'}]},true);cue('fight',true);
 SFX.beep&&SFX.beep();
 await say('toby','(over the PA, every speaker in the building) Good morning, Highgate. This is a personal announcement. For Sean. Sean, if you’re listening, and you are, because I can see you on the hallway camera—','happy');
 A.sean.ex='scared';pose('sean','cover');
 await say('toby','(over the PA) —I have memorized your schedule. I know your locker combination. Not in a creepy way. In a romantic way. They’re the same way if you love someone.','love');
 await say('sean','(through his hands) MAKE IT STOP. MAKE IT STOP.','cry');
 scene('office',{toby:[230,-1,{y:160,ex:'love',hold:'paper'}],you:[30,1,{y:160}]},true);prop({t:'mic',x:248,y:160,layer:5});
 await N('The VP office. Toby is at the PA desk in a bow tie with a printed speech. Page two of eleven.');
 await walk('you',170,150);
 const ok=await vgSimon(5,'KILL THE MIC ON THE MIXING DESK');
 if(ok){SFX.crunch&&SFX.crunch();await N('Every slider down. The speakers in the hall give one long squeal and die. Toby is still reading page three into a dead microphone.');
  await say('toby','(still reading, not noticing) —and that’s why our children will have your eyebrows—','love')}
 else{await N('Wrong slider. You turn it UP. The whole school hears “OUR CHILDREN WILL HAVE YOUR EYEBROWS” at a volume that sets off a car alarm in the parking lot.');if(typeof repAdd==='function')repAdd('legend',1)}
 await N('Somewhere in the building, three hundred kids are chanting “EYEBROWS”. Sean will never recover. The plan still has to happen.');pose('sean',null)});

/* ---------- LONG DISTANCE: Sean mails himself ---------- */
wrap(hk(h=>String(h.run).includes("part('farewell',2)")),async()=>{if(!alive('sean'))return;
 scene('bus',{you:[100,1,{y:156}]},true);const box=prop({t:'mailbox',x:170,y:152,layer:2,peek:1});cue('fight',true);
 await say('sean','(from inside a cardboard box) Don’t say anything. Just tape it.','cold');
 await N('Sean is sitting inside a refrigerator box with a juice box, a phone charger, and a sign that says PORTLAND OR. He has done the research. He has not done the math.');
 await say('sean','(inside the box) Twenty-two hours by truck. I have three granola bars. I’ll ration.','scared');
 const c=await choose(['Tape him in.','“Sean. Get out of the box.”']);
 if(c===0){pose('you','reach');await mash('TAPE THE BOX',{need:16,time:4,info:'Round and round. MASH!'});pose('you',null);box.peek=0;
  put('kid5',340,-1,{y:150,ex:'cold'});await walk('kid5',196,60);
  await say('kid5','(the delivery guy, reading the label) Portland? This is a hundred and forty pounds of “fragile”.','cold');
  await say('sean','(from inside, small) …moo.','scared');
  await say('kid5','(a very long pause) …I’m not getting paid enough for whatever this is.','cold');
  await walk('kid5',340,70);remove('kid5');box.peek=1;await N('The box tips over. Sean rolls out holding a granola bar. He’s been crying in there.')}
 else{box.peek=1;await say('sean','(climbing out, a granola bar in each hand) It was a good plan. It was a GOOD PLAN.','cry')}
 await say('sean','Okay. Plan B. Plan B is real. Plan B is forty-one.','sad');box.hide=1});

/* ---------- MR. KIM: inside the box ---------- */
const BX={on:false,row:1,blades:[],hits:0,res:null,t:0};
function swords(n){if(TEST)return Promise.resolve(true);Object.assign(BX,{on:true,row:1,blades:[],hits:0,t:0,left:n,next:.8});return new Promise(r=>{BX.res=r})}
{const _hu=HOOK.update;HOOK.update=(dt,rdt)=>{_hu&&_hu(dt,rdt);if(!BX.on)return;const s=rdt||dt||.016;BX.next-=s;
 if(BX.next<=0&&BX.left>0){BX.left--;BX.next=1.1;const r=Math.floor(Math.random()*3);BX.blades.push({row:r,warn:.55,x:0})}
 for(const b of BX.blades){if(b.warn>0){b.warn-=s;continue}b.x+=s*420;if(!b.hit&&b.x>140&&b.x<190&&b.row===BX.row){b.hit=1;BX.hits++;shake(.8);SFX.crunch&&SFX.crunch()}}
 BX.blades=BX.blades.filter(b=>b.x<330);
 if(BX.left<=0&&!BX.blades.length){BX.on=false;const r=BX.res;BX.res=null;r&&r(BX.hits<3)}
 if(BX.hits>=3){BX.on=false;const r=BX.res;BX.res=null;r&&r(false)}}}
addEventListener('keydown',e=>{if(!BX.on)return;const k=e.key;if(k==='w'||k==='W'||k==='ArrowUp'){BX.row=Math.max(0,BX.row-1)}else if(k==='s'||k==='S'||k==='ArrowDown'){BX.row=Math.min(2,BX.row+1)}else return;e.preventDefault();e.stopImmediatePropagation()},true);
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{_do&&_do(...x);if(!BX.on)return;
 R(0,0,W,H,'#0a0612');for(let i=0;i<40;i++)R((i*37)%W,(i*53)%H,1,1,'#c8a8f0');
 for(let r=0;r<3;r++){R(0,50+r*36,W,1,'rgba(200,170,255,.15)')}
 const yr=r=>58+r*36;R(156,yr(BX.row)-8,10,16,(K.you||{}).top||'#3a5a8a');R(157,yr(BX.row)-14,8,6,(K.you||{}).skin||'#e8c0a0');
 for(const b of BX.blades){if(b.warn>0){if(Math.sin(T*30)>0)R(2,yr(b.row)-2,8,4,'#ff4040');continue}R(Math.round(b.x)-40,yr(b.row)-1,40,3,'#e8eef4');R(Math.round(b.x)-46,yr(b.row)-3,6,7,'#c8a030')}
 pxc('INSIDE THE MAGIC BOX  W S: MOVE  HITS '+BX.hits+'/3',W/2,H-10,'#ffd27a')}}
DEATHS.sworded={name:'The Sword Trick',desc:'Mr. Kim pulled the swords out one by one and bowed. Nobody clapped. One kid clapped.',hint:'Move between the swords in the magic box.'};
wrap(hk(h=>/Look inside Mr\. Kim’s magic box/.test(h.label||'')),async()=>{
 scene('stage',{you:[150,1,{y:156}]},true);cue('evil',true);
 await walk('you',272,70);A.you.back=1;pose('you','reach');await wait(TEST?0:300);pose('you',null);A.you.vis=false;A.you.back=0;
 await N('You climb into the magic box to look. The lid drops. A latch clicks. Somewhere outside, very close, Mr. Kim starts humming circus music.');
 if(alive('kim'))await say('kim','(through the box, delighted) Oh! A VOLUNTEER! Nobody ever volunteers! Ladies and gentlemen, the SWORDS!','happy');
 const ok=await swords(8);
 if(!ok)await die('sworded');
 await N('Eight swords. You are in the only eight inches of box they didn’t go through. The latch is right by your face.');
 const lk=await vgLock();A.you.vis=true;
 await N(lk?'The latch pops. You fall out of the side panel onto the stage like a magic trick nobody asked for.':'You kick the side panel until it splinters. Mr. Kim gasps like it’s part of the show.')});

/* ---------- DARREN: the question comes by drone ---------- */
wrap(hk(h=>/complete\('darren',D\.f\.darShake/.test(String(h.run))&&h.room==='field')||hk(h=>String(h.run).includes("complete('darren'")),async()=>{if(!alive('darren')||!alive('hasan'))return;
 scene('field',{you:[90,1,{y:156}],hasan:[150,1,{y:150,ex:'scared'}],darren:[40,1,{y:150,ex:'happy',hold:'phone'}]},true);cue('romance',true);
 const dr=prop({t:'drone',x:-20,y:60,layer:40,banner:1});
 await say('darren','(holding a remote control with both hands) Step one. Ask in a way he’ll never forget. I practiced this for nine days.','happy');
 await tw(dr,{x:150,y:80},900);await say('hasan','(reading the banner) …“STEP ONE?”','blush');
 SFX.whoosh&&SFX.whoosh();shake(.4);await say('darren','(the remote beeping) No. No no no. It’s doing the thing. It’s doing the THING.','shock');
 if(alive('coach')){put('coach',330,-1,{y:150,ex:'angry'});await walk('coach',240,80);await say('coach','WHO IS FLYING A DRONE ON MY FIELD.','yell')}
 await tw(dr,{x:230,y:100},500);
 const ok=await vgThrow('KNOCK THE DRONE DOWN BEFORE IT HITS COACH');
 if(ok){SFX.crunch&&SFX.crunch();await tw(dr,{y:150},350);dr.banner=0;await N('A shoe to the rotor. The drone spirals into the long jump pit. The banner lands at Hasan’s feet, face up.')}
 else{SFX.smack&&SFX.smack();shake(1);if(A.coach){A.coach.pose='lie';A.coach.ex='hurt'}await N('It takes Coach clean in the forehead. He goes down like a tree. The banner drapes over his face: STEP ONE?');await tw(dr,{y:150},300)}
 await say('hasan','(picking up the banner, very red) …I need a second. I need, like, one second.','blush');
 await say('darren','(to you, shaking) He picked it up. He PICKED IT UP. Note it down. Somebody note it down.','happy');dr.hide=1});
}
