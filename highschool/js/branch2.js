'use strict';
/* =====================================================================
   BRANCHED MAIN QUESTS, part 2 (both versions)
   HEAD CASE: after Mr. Adam's breakdown, pick how to stop "the arrangements"
     receipts  — Mia, then the bomb at the bus loop (the old route)
     rehearsal — fake an inspection for him in the Front Hall so he gets
                 told he did alright; fail = he bolts for the boiler
     boiler    — the box is strapped to the boiler: wires + pressure valve,
                 DISASTER death 'boilerbomb'
     1% THE COPIER: the photocopier with the restraining order catches fire
        and cancels the inspection by itself ('copier').
   THE BACK FRIDGE: after the key, pick how to open it
     class   — Period 7 chem (the old route)
     cream   — test Corey's curl cream with Nurse Pam: it's not collagen;
               Corey dumps the tub in the vat, the FOAM eats the lab
               (death 'foam'), the fridge door melts open ('foam')
     1% the fridge is open, empty but one jar with YOUR name, dated next
        Friday ('yourjar').
   ===================================================================== */
{
const day=()=>typeof cal==='function'?cal():1;
const roll=p=>Math.random()<p;
const alive=k=>K[k]&&!(D.dead||{})[k];
const hookBy=f=>HOOKS.find(f);

/* ---------------- props ---------------- */
{const _dp=drawProp;drawProp=function(p){const x=Math.round(p.x),y=Math.round(p.y),t=(typeof T!=='undefined'?T:0);
 if(p.t==='foam'){const h=p.h||0;if(h<=0)return;R(0,y-h,320,h,'#e8f0e0');for(let i=0;i<40;i++){const bx=(i*29+Math.sin(t*2+i)*4)%320,by=y-h+((i*7)%Math.max(1,h));R(bx,by,3,3,'#c8e0b0')}R(0,y-h,320,1,'#ffffff');return}
 if(p.t==='copier'){R(x-14,y-22,28,22,'#c8c8c0');R(x-14,y-22,28,3,'#9a9a90');R(x-10,y-16,20,2,'#3a3a3a');R(x+6,y-12,6,4,'#40c040');if(p.burn){for(let i=0;i<5;i++){const fh=6+Math.sin(t*12+i)*3;R(x-12+i*5,y-22-fh,3,fh,'#f08020')}}return}
 if(p.t==='valve'){R(x-2,y-20,4,20,'#7a5a3a');const a=(p.ang||0);R(x-8+Math.round(Math.cos(a)*3),y-24,16,3,'#c03030');R(x-1,y-26,2,6,'#c03030');return}
 if(p.t==='gauge'){R(x-6,y-6,12,12,'#e8e0c8');R(x-6,y-6,12,1,'#3a3a3a');const a=-2.4+(p.v||0)*4.8;for(let i=0;i<5;i++)R(x+Math.round(Math.cos(a)*i),y+Math.round(Math.sin(a)*i),1,1,'#c02020');return}
 if(p.t==='lanyards'){const a=A[p.follow];if(!a)return;const ax=Math.round(a.x),ay=Math.round(a.y);R(ax-3,ay-22,1,6,'#2a6ad8');R(ax+2,ay-22,1,6,'#2a6ad8');R(ax-2,ay-16,5,4,'#ffffff');R(ax-1,ay-15,3,1,'#2a6ad8');return}
 if(p.t==='curltub'){R(x-4,y-6,8,6,'#e8a0c0');R(x-4,y-7,8,2,'#c07090');px('CURL',x-8,y-14,'#c07090');return}
 return _dp(p)}}

/* lost-and-found lanyards, hung from the neck (body top from drawKid) */
{const _dk=drawKid;drawKid=function(k,x,y,o){const r=_dk(k,x,y,o);if(k&&k.lanyard&&r&&r.by!=null&&!(o&&o.pose==='lie')){const cx=Math.round(x),by=r.by;R(cx-2,by,1,4,'#2a6ad8');R(cx+2,by,1,4,'#2a6ad8');R(cx-2,by+4,5,4,'#ffffff');R(cx-1,by+5,3,1,'#2a6ad8')}return r}}
/* =================== HEAD CASE =================== */
if(MIS.headcase){Object.assign(MIS.headcase,{
 parts:['Break: find out what’s wrong with Mr. Adam','Stop the arrangements','The box'],
 tips:['Break, main corridor. He’s talking to the trophies.','Wherever the plan sends you. Check the tracker.','Home time, bus loop. Know which wire. (Or bring something cold.)'],
 variants:Object.assign({},MIS.headcase.variants,{rehearsal:'You did alright',boiler:'The valve',furnace:'The firebox',copier:'The copier (1%)'})});
 if(typeof OUTCOME_FIX!=='undefined')OUTCOME_FIX['headcase:furnace']='messy';for(const v of['rehearsal','boiler','copier'])OUTCOME_FIX['headcase:'+v]='good'}
DEATHS.boilerbomb={name:'Pressure',desc:'The box was strapped to the boiler. The boiler had opinions about it.',hint:'Turn the valve before you cut.'};

{const h=hookBy(h=>h.mis==='headcase'&&/Ask Mr\. Adam if he’s okay/.test(h.label||''));
 if(h){const o=h.run;h.run=async function(){
  const r=await o.apply(this,arguments);if(TEST){D.f.hcPath='receipts';return r}
  if(roll(.01)){scene('corridor',{adam:[164,-1,{y:138,ex:'shock'}],you:[196,-1,{y:154}]},true);const cp=prop({t:'copier',x:110,y:146,layer:2});
   await N('Behind him the photocopier makes a sound like a cough. Then it catches fire. On its own.');cp.burn=1;SFX.fire&&SFX.fire();
   await say('adam','(watching it burn, very softly) …She finally did it. She took the whole building with her.','cry');
   put('kid5',334,-1,{y:150});await walk('kid5',230,90);await say('kid5','(reading his phone) Inspection’s cancelled. Fire damage. They’re saying next YEAR.','shock');
   await say('adam','(sitting down on the floor next to the burning copier, warming his hands) Next year. I can do next year.','happy');
   D.f.adam1=1;D.f.adam2=1;part('headcase',1);part('headcase',2);await complete('headcase','copier');return r}
  const opts=[['“Mia knows stuff. Let me ask her.”','receipts'],['“Let’s give him an inspection he can pass. A fake one.”','rehearsal']];
  if(D.f.adamBoiler)opts.push(['“The boiler room. He said the boiler room. Go now.”','boiler']);
  const c=await choose(opts.map(o=>o[0]),'HOW DO WE STOP HIM');D.f.hcPath=opts[c][1];
  toast('Head Case: '+({receipts:'Mia in the library at lunch',rehearsal:'the Front Hall at lunch: fake inspectors',boiler:'the boiler room, break or lunch'}[D.f.hcPath]));
  return r}}}
{const h=hookBy(h=>h.mis==='headcase'&&/Ask Mia what she knows/.test(h.label||''));if(h){const oc=h.cond;h.cond=()=>oc()&&(!D.f.hcPath||D.f.hcPath==='receipts')}}
{const h=hookBy(h=>h.mis==='headcase'&&/What’s in the box/.test(h.label||''));if(h){const oc=h.cond;h.cond=()=>oc()&&D.f.adam1&&(!D.f.hcPath||D.f.hcPath==='receipts')}}

/* REHEARSAL */
spot({mis:'headcase',room:'hallb',period:[4],x:170,y:150,label:'Fake inspectors (Nivaan and David in lanyards)',short:'INSPECT',cond:()=>D&&!D.weekend&&D.f.adam1&&D.f.hcPath==='rehearsal'&&!D.done.headcase&&alive('adam'),run:async()=>{
 const cast={you:[120,1,{y:156,hold:'paper'}],adam:[230,-1,{y:148,ex:'scared'}]};if(alive('nivaan'))cast.nivaan=[90,1,{y:150,hold:'paper'}];if(alive('david'))cast.david=[150,1,{y:150,hold:'paper'}];
 scene('hallb',cast,true);cue('tension',true);for(const [id] of Object.entries(cast))if(id!=='adam'&&A[id])A[id].k=Object.assign({},A[id].k||K[id],{lanyard:1});
 await N('Three lanyards from the lost and found. A clipboard each. Nivaan has written INSPECTOR on his in pen, twice, in case.');
 await say('adam','(straightening his tie with both hands) The inspectors. You’re early. You’re— you’re very short.','scared');
 const lines=['“We’ve heard great things about the trophy cabinet.”','“Your hallways are the cleanest in the county.”','“Twenty-two years. That’s a career, sir.”'];
 let good=0;for(let i=0;i<3;i++){await say('you','(clipboard up) '+lines[i]);const ok=await meter('DON’T LAUGH',{speed:1.2+i*.25,zone:.26,hot:.08,info:'Nivaan is about to lose it.'});if(ok)good++;else if(A.nivaan)await say('nivaan','(snorting into his clipboard) Sorry. Sorry. Allergies.','laugh')}
 if(good>=2){await say('adam','(very quietly) …So I did alright?','cry');await say('you','You did alright, sir.');
  await say('adam','(pulling a little key on a ribbon out of his shirt) There IS an off bit. I lied. They always show you the off bit. I just didn’t want to use it.','cry');
  await N('He takes the key to the bus loop himself. Three minutes later the bins by the buses stop ticking.');
  D.f.adam2=1;part('headcase',2);await complete('headcase','rehearsal');return}
 await say('adam','(reading Nivaan’s clipboard, his face falling) …You’re children. You’re CHILDREN. Even the inspectors are a JOKE.','evil');
 await walk('adam',-20,120);remove('adam');D.f.hcPath='boiler';D.f.adamBoiler=1;
 toast('He ran for the boiler room. Break or lunch.');return 'stay'}});

/* BOILER */
spot({mis:'headcase',room:'boiler',period:[2,4,6],x:180,y:150,label:'Mr. Adam’s box is strapped to the boiler',short:'BOX',cond:()=>D&&!D.weekend&&D.f.adam1&&D.f.hcPath==='boiler'&&!D.done.headcase,run:async()=>{
 scene('boiler',{you:[100,1,{y:154}],adam:[250,-1,{y:150,pose:'sit',ex:'cry'}]},true);cue('madness',true);fxState.red=.4;
 const bomb=prop({t:'bomb',x:190,y:150,secs:90});const gg=prop({t:'gauge',x:206,y:120,layer:-1,v:.5});const vv=prop({t:'valve',x:160,y:150,layer:1});
 await say('adam','(sitting against the coal pile) If the boiler goes, the building goes. If the building goes, there’s nothing to inspect. It’s very simple. I drew a diagram.','sad');
 await N('The gauge on the boiler is climbing. The box is cable-tied to the pipe. Four wires.');
 const timer=setInterval(()=>{bomb.secs=Math.max(0,bomb.secs-1);gg.v=Math.min(1,gg.v+.006)},TEST?5:1000);
 try{
  await walk('you',160,80);pose('you','reach');
  for(let i=0;i<3;i++){vv.ang=(vv.ang||0)+1.2;const ok=await mash('TURN THE VALVE',{need:12+i*3,time:2.4,info:'The pressure’s going up. MASH!'});if(ok)gg.v=Math.max(0,gg.v-.25);else gg.v=Math.min(1,gg.v+.15);
   if(gg.v>=1){clearInterval(timer);SFX.rumble&&SFX.rumble();flash('#ffb050',1);shake(2);await die('boilerbomb')}}
  pose('you','kneel');await walk('you',184,60);
  const ok=await vgSimon(5,'TRACE THE WIRES');clearInterval(timer);pose('you',null);
  if(!ok){bomb.secs=0;SFX.rumble&&SFX.rumble();flash('#ffffff',1);shake(2);await die('boilerbomb')}
  SFX.ding&&SFX.ding();await N('The timer stops. The gauge drops back into the green. The boiler sighs like an old dog.');
  await walk('adam',214,40);await say('adam','(looking at the dead timer) …You did that? I couldn’t do that. I watched the video nine times.','cry');
  await say('adam','(standing up, eyes on the valve) …No. No, they’ll come anyway. They ALWAYS come.','evil');
  await walk('adam',168,120);pose('adam','grab');vv.ang=(vv.ang||0)-2;gg.v=.8;SFX.rumble&&SFX.rumble();shake(1.4);
  await N('He’s opening the valve back up with both hands. The needle swings into the red. Behind you the firebox door is open, and it is white inside.');
  const f=await choose(['Pull him off the valve.','Put him in the firebox.'],'THE NEEDLE IS IN THE RED');
  if(f===1){await walk('you',A.adam.x-10,140);pose('you','grab');const sh=await mash('SHOVE',{need:16,time:2.4,info:'He’s twice your size. MASH!'});
   if(!sh){gg.v=1;SFX.rumble&&SFX.rumble();flash('#ffffff',1);shake(2);await die('boilerbomb')}
   pose('you',null);pose('adam','reach');await tw(A.adam,{x:150,y:104},320);SFX.fire&&SFX.fire();flash('#ffb050',.8);shake(1.8);
   const fb=prop({t:'fire',x:150,y:76,w:34,n:18,big:1,layer:-1});kill('adam','lie',{pool:0,bleed:0,spray:16});A.adam.vis=false;
   for(let i=0;i<5;i++){flash('#ff8030',.3);await wait(TEST?0:160)}
   await N('He goes in head and shoulders first. The firebox was built in 1961 for coal. It doesn’t care what you feed it.');
   vv.ang=(vv.ang||0)+3;gg.v=.3;await N('You close the valve. The boiler sighs like an old dog. It smells like Sunday dinner down here for the rest of the year.');
   fb.hide=1;D.f.adam2=1;part('headcase',2);await complete('headcase','furnace');return}
  pose('you','grab');await mash('PULL HIM OFF',{need:14,time:2.4,info:'MASH!'});pose('you',null);pose('adam',null);vv.ang=(vv.ang||0)+2;gg.v=.3;
  await tw(A.adam,{x:200},200);pose('adam','sit');await say('adam','(on the coal, crying) Don’t tell anyone. Tell everyone. I don’t know.','cry');
  D.f.adam2=1;part('headcase',2);await complete('headcase','boiler')}
 finally{clearInterval(timer);fxState.red=0}}});

if(typeof tipsFrom==='function')tipsFrom('headcase',()=>{if(!D.f.adam1||D.done.headcase)return null;const p=D.f.hcPath;
 return{receipts:D.f.adam2?'Home time, the bus loop. The box.':'Lunch, the library. Mia knows things.',rehearsal:'Lunch, the Front Hall: play the inspectors.',boiler:'Break or lunch, the boiler room: the box on the boiler.'}[p]||null});

/* =================== THE BACK FRIDGE =================== */
if(MIS.voss){Object.assign(MIS.voss,{
 parts:['Lunch: get the key off Mr. Voss','Open the back fridge'],
 tips:['Lunch, chem lab. Corey’s buying something.','Period 7 chem, or test the curl cream with Nurse Pam. Check the tracker.'],
 variants:Object.assign({},MIS.voss.variants||{},{foam:'The foam',yourjar:'Your jar (1%)'})});
 if(typeof OUTCOME_FIX!=='undefined'){OUTCOME_FIX['voss:foam']='good';OUTCOME_FIX['voss:yourjar']='messy'}}
DEATHS.foam={name:'Foam Party',desc:'Curl cream plus acid makes a foam that eats anything it touches. It touched you.',hint:'Get up on the bench before the foam reaches you.'};

{const h=hookBy(h=>h.mis==='voss'&&/Ask Corey what he’s doing in here/.test(h.label||''));
 if(h){const o=h.run;h.run=async function(){const r=await o.apply(this,arguments);if(TEST||!has('key')){D.f.vossPath='class';return r}
  const c=await choose(['Open it in Period 7 chem, while he’s teaching.','Test the curl cream first. Nurse Pam has a kit.'],'THE BACK FRIDGE');
  D.f.vossPath=c===0?'class':'cream';
  if(c===1){await say('corey','(handing you the tub, not letting go of it) If it’s bad, don’t tell me. If it’s REALLY bad, tell me.','scared');toast('The Back Fridge: Nurse Pam, any free time. Then the chem lab.')}
  return r}}}
for(const h of HOOKS.filter(h=>h.mis==='voss'&&h.period===6)){const oc=h.cond;h.cond=()=>oc()&&(!D.f.vossPath||D.f.vossPath==='class')}

spot({mis:'voss',room:'nurse',period:[0,2,4,6],x:170,y:150,label:'Ask Nurse Pam to test the curl cream',short:'TEST',cond:()=>D&&!D.weekend&&has('key')&&D.f.vossPath==='cream'&&!D.f.creamTested&&!D.done.voss,run:async()=>{
 scene('nurse',{nurse:[200,-1,{y:150,ex:'n'}],you:[120,1,{y:156}]},true);const tub=prop({t:'curltub',x:170,y:140,layer:5});
 await say('nurse','(squinting at the tub) Curl cream? I don’t do hair, sweetie. I do bandaids and lying to parents.','smirk');
 await N('She puts a dab on a test strip anyway. The strip goes red. Then black. Then it curls up on its own.');
 await say('nurse','(very calm, putting her coffee down) That’s not collagen. That’s not anything from a cow. Where did you get this.','scared');
 D.f.creamTested=1;toast('Take it back to the chem lab. Lunch, when Voss is out.');return 'stay'}});

spot({mis:'voss',room:'chem',period:[4],x:200,y:150,label:'Corey, the curl cream and the acid vat',short:'VAT',cond:()=>D&&!D.weekend&&has('key')&&D.f.vossPath==='cream'&&D.f.creamTested&&!D.done.voss,run:async()=>{
 const cast={you:[150,1,{y:152}]};if(alive('corey'))cast.corey=[200,1,{y:150,hold:'powder',ex:'cry'}];
 scene('chem',cast,true);cue('tension',true);const foam=prop({t:'foam',x:0,y:160,h:0,layer:30});
 if(roll(.01)){await walk('you',50,80);SFX.door&&SFX.door();await N('The fridge is already open. It’s empty. Every shelf. Except one jar on the top shelf, with a fresh label.');
  await N('It has your name on it. The date says next Friday. The jar is empty. For now.');take('key');await complete('voss','yourjar');return}
 if(A.corey){await say('corey','(staring into the tub) I put this on my HEAD. Every DAY. For a YEAR.','cry');await walk('corey',250,90);pose('corey','throw');SFX.squelch&&SFX.squelch()}
 await N('The whole tub goes into the acid vat. The vat goes quiet. Then it starts to foam.');
 for(let i=0;i<3;i++){foam.h=8+i*10;shake(.5+i*.3);const ok=await mash(['UP ON THE BENCH','PULL COREY UP','KICK THE FRIDGE'][i],{need:12+i*3,time:2.5,info:'The foam is coming across the floor. MASH!'});
  if(!ok&&i<2){await die('foam')}}
 await N('The foam reaches the back fridge. The door melts off its hinges like a cheese slice. The jars roll out onto the foam and float.');
 await N('GARY P. (LEFT FOOT). TYLER × 31. Fourteen that say AIDAN. The oldest one is dated 13/3/87.');intel('aidanJars');if(typeof lore==='function')lore('jars');
 if(A.corey)await say('corey','(standing on the bench, soaked, hair perfect) …I’m switching to a drugstore brand.','cry');
 put('voss',334,-1,{y:146,ex:'shock'});await walk('voss',290,60);await say('voss','(in the doorway, looking at his floating jars) My… volunteers.','cry');
 foam.h=0;take('key');D.f.fridgeOpen=1;await complete('voss','foam')}});

if(typeof tipsFrom==='function')tipsFrom('voss',()=>{if(!has('key')||D.done.voss)return null;if(D.f.vossPath==='cream')return D.f.creamTested?'Lunch, the chem lab: Corey and the vat.':'Any free time, Nurse Pam’s office: test the curl cream.';return'Period 7, chem lab. Bring texture powder or a compass shiv if you can. If not, bite, and don’t let go.'});
}
