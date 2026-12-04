'use strict';
/* =====================================================================
   HIGHSCHOOL — A REAL MAP + a HUD you can hide
   M opens a drawn map of the school: two floors seen from above, every
   room a painted block with its door on the hallway, the outdoor areas
   as grass / asphalt / trees, the stairwell between the floors.
   On it: YOU (pulsing), your class (gold), numbered quest markers that
   match the "Happening right now" list, Ms. Shermian, and a dotted route
   from you to your class or tracked quest.
   H (or the ▾ button) hides the info box in the top-left corner.
   ===================================================================== */
{
const MW=940,MH=300;
const GROUND=['bus','corridor','hallb','wing_sci','wing_sports','field','walkway','forest'];
const UPPER=['upper','wing_arts'];
const MALL=['foodcourt','arcade','carpark'];
const OUT=new Set(['bus','field','walkway','forest','carpark']);
const HW=112,X0=14;
/* where each hall sits */
function hallBox(h){
 if(MALL.includes(h)){const i=MALL.indexOf(h);return {x:X0+120+i*230,w:226,yr:70,yc:150,floor:'mall'}}
 let i=GROUND.indexOf(h);if(i>=0)return {x:X0+i*HW,w:HW-4,yr:172,yc:250,floor:'g'};
 i=UPPER.indexOf(h);if(i>=0)return {x:X0+(i+2)*HW+8,w:HW-4,yr:30,yc:108,floor:'u'};
 return null}
const RC={english:'#b9824e',maths:'#b9824e',history:'#b9824e',science:'#5f9a7a',chem:'#4f8a6a',toilets:'#6a8ab0',canteen:'#d08a3a',library:'#8a5a3a',
 hall:'#7a4a6a',office:'#7a2a2a',psych:'#6a4a8a',pool:'#3a8ac0',gym:'#c09a5a',art:'#c86a8a',music:'#8a6ab0',ict:'#3a6a8a',drama:'#4a3a5a',
 woodwork:'#9a6a3a',foodtech:'#c8a050',trailer:'#9a9a7a'};
const AB={english:'ENGLISH',maths:'MATH',history:'HISTORY',toilets:'BOYS',canteen:'CAFE',library:'LIBRARY',hall:'MAIN HALL',office:'VP',psych:'PSYCH',courtyard:'YARD',chem:'CHEM',science:'SCIENCE',nurse:'NURSE',pool:'POOL',gym:'GYM',weights:'WEIGHTS',trailer:'TRAILER',art:'ART',music:'MUSIC',ict:'ICT',drama:'DRAMA',woodwork:'WOOD',foodtech:'FOOD'};
const HAB={bus:'BUS LOOP',corridor:'MAIN CORRIDOR',hallb:'FRONT HALL',wing_sci:'SCIENCE WING',wing_sports:'SPORTS WING',field:'FIELD',walkway:'WALKWAY',forest:'WOODS',upper:'UPSTAIRS',wing_arts:'ARTS WING',foodcourt:'FOOD COURT',arcade:'ARCADE',carpark:'ROOF PARKING'};
const ICON={canteen:'tray',library:'book',toilets:'drop',gym:'ball',pool:'wave',chem:'flask',science:'flask',office:'star',music:'note',ict:'screen',art:'brush',drama:'mask',hall:'stage'};
function shade(c,f){const n=parseInt(c.slice(1),16);let r=n>>16,g_=n>>8&255,b=n&255;const t=f<0?0:255,p=Math.abs(f);r=Math.round((t-r)*p+r);g_=Math.round((t-g_)*p+g_);b=Math.round((t-b)*p+b);return'#'+((1<<24)+(r<<16)+(g_<<8)+b).toString(16).slice(1)}
/* rooms drawn above their hall, centred on their door */
function roomRects(h){
 const hb=hallBox(h);if(!hb||!WORLD[h])return[];
 const ds=WORLD[h].doors.filter(d=>!d.front).slice().sort((a,b)=>a.x-b.x);
 const out=[];
 for(let i=0;i<ds.length;i++){const d=ds[i];const cx=hb.x+d.x/320*hb.w;
  const l=i?(ds[i-1].x+d.x)/2:0,r=i<ds.length-1?(d.x+ds[i+1].x)/2:320;
  const x0=hb.x+Math.max(l/320*hb.w,d.x/320*hb.w-26)+1,x1=hb.x+Math.min(r/320*hb.w,d.x/320*hb.w+26)-1;
  out.push({to:d.to,stairs:d.stairs,x:x0,w:Math.max(8,x1-x0),y:hb.yr,h:hb.yc-hb.yr-2,dx:cx})}
 return out}
function spotOf(r){
 const hb=hallBox(r);if(hb)return {x:hb.x+hb.w/2,y:hb.yc+10,hall:1};
 for(const h of GROUND.concat(UPPER,MALL)){const rr=roomRects(h).find(o=>o.to===r);if(rr)return {x:rr.x+rr.w/2,y:rr.y+rr.h/2}}
 if(r==='stairwell')return {x:X0+2*HW-2,y:170};
 const ex=typeof exitOf==='function'&&exitOf(r);if(ex&&ex[0]&&hallBox(ex[0])){const b=hallBox(ex[0]);return {x:b.x+ex[1]/320*b.w,y:b.yc+10}}
 return null}
function youSpot(){
 const r=D.room,hb=hallBox(r);
 if(hb&&A.you)return {x:hb.x+A.you.x/320*hb.w,y:hb.yc+11};
 return spotOf(r)}

function icon(c,k,x,y,col){c.fillStyle=col;const f=(a,b,w,h)=>c.fillRect(x+a,y+b,w,h);
 switch(k){case'tray':f(-5,0,10,3);f(-3,-2,2,2);f(1,-2,2,2);break;case'book':f(-4,-3,8,6);c.fillStyle='#fff';f(-1,-3,1,6);break;
 case'drop':f(-1,-3,2,2);f(-2,-1,4,4);break;case'ball':f(-3,-3,6,6);c.fillStyle='#2a1a0a';f(-3,0,6,1);f(0,-3,1,6);break;
 case'wave':for(let i=0;i<3;i++)f(-5+i*4,(i%2)*2-1,3,2);break;case'flask':f(-1,-4,2,3);f(-3,-1,6,4);break;
 case'star':f(-1,-4,2,8);f(-4,-1,8,2);break;case'note':f(0,-4,1,6);f(-3,1,4,3);f(1,-4,3,1);break;case'screen':f(-4,-3,8,5);c.fillStyle='#9ad0f0';f(-3,-2,6,3);break;
 case'brush':f(-3,2,3,2);f(-1,-3,1,5);break;case'mask':f(-4,-3,8,5);c.fillStyle='#1a1a1a';f(-2,-2,1,1);f(1,-2,1,1);f(-1,0,2,1);break;case'stage':f(-5,0,10,3);c.fillStyle='#c03040';f(-5,-4,2,4);f(3,-4,2,4);break}}

function drawMap(c,t,marks){
 c.imageSmoothingEnabled=false;
 /* paper */
 c.fillStyle='#1b2430';c.fillRect(0,0,MW,MH);
 c.strokeStyle='rgba(120,160,200,.08)';c.lineWidth=1;c.beginPath();for(let x=0;x<MW;x+=10){c.moveTo(x+.5,0);c.lineTo(x+.5,MH)}for(let y=0;y<MH;y+=10){c.moveTo(0,y+.5);c.lineTo(MW,y+.5)}c.stroke();
 c.font='10px KenPixel, monospace';c.textBaseline='middle';
 const mall=D.period===8;
 const halls=mall?MALL:GROUND.concat(UPPER);
 if(!mall){
  c.fillStyle='#8aa8c8';c.textAlign='left';c.fillText('SECOND FLOOR',X0+2*HW+8,20);c.fillText('GROUND FLOOR',X0,160);
  /* the building outline */
  const bx0=X0+HW-6,bx1=X0+5*HW+2;c.fillStyle='#2a3444';c.fillRect(bx0,166,bx1-bx0,100);c.fillRect(X0+2*HW+2,24,2*HW+8,96);
  /* the stairwell, between the floors */
  const sx=X0+2*HW-26;c.fillStyle='#34404e';c.fillRect(sx,96,30,170);
  for(let i=0;i<14;i++){c.fillStyle=i%2?'#4a5868':'#56667a';c.fillRect(sx+3,104+i*11,24,6)}
  c.fillStyle='#cfe0f0';c.save();c.translate(sx+15,180);c.rotate(-Math.PI/2);c.textAlign='center';c.fillText('STAIRS',0,0);c.restore();
 }else{c.fillStyle='#8aa8c8';c.textAlign='left';c.fillText('FAIR CITY MALL',X0+120,52)}
 for(const h of halls){const hb=hallBox(h);if(!hb)continue;
  if(OUT.has(h)){
   const top=hb.yr,bot=hb.yc+22;
   if(h==='bus'||h==='carpark'){c.fillStyle='#3a3e46';c.fillRect(hb.x,top,hb.w,bot-top);c.fillStyle='#e8d070';for(let y=top+8;y<bot;y+=12)c.fillRect(hb.x+hb.w/2-1,y,2,6);
    c.fillStyle='#d8a030';c.fillRect(hb.x+14,top+14,34,14);c.fillStyle='#9ad0f0';for(let i=0;i<4;i++)c.fillRect(hb.x+17+i*8,top+17,6,4);c.fillStyle='#1a1a1a';c.fillRect(hb.x+18,top+28,5,3);c.fillRect(hb.x+38,top+28,5,3)}
   else{c.fillStyle=h==='forest'?'#24402a':'#3f6a3a';c.fillRect(hb.x,top,hb.w,bot-top);
    for(let i=0;i<40;i++){const px_=hb.x+hsh(i*7+h.length)*hb.w,py=top+hsh(i*13+h.length)*(bot-top);c.fillStyle=h==='forest'?'#1a2e1e':'#4a7a44';c.fillRect(px_,py,2,1)}
    if(h==='forest')for(let i=0;i<7;i++){const tx=hb.x+10+i*14,ty=top+12+(i%3)*18;c.fillStyle='#163a1e';c.fillRect(tx-5,ty-4,10,9);c.fillStyle='#2e5a34';c.fillRect(tx-4,ty-5,7,6);c.fillStyle='#4a3020';c.fillRect(tx-1,ty+5,2,4)}
    if(h==='field'){c.strokeStyle='rgba(255,255,255,.55)';c.strokeRect(hb.x+10.5,top+8.5,hb.w-21,bot-top-17);c.beginPath();c.moveTo(hb.x+hb.w/2,top+8);c.lineTo(hb.x+hb.w/2,bot-8);c.stroke();c.beginPath();c.arc(hb.x+hb.w/2,(top+bot)/2,9,0,7);c.stroke()}
    if(h==='walkway'){c.fillStyle='#8a8478';c.fillRect(hb.x,hb.yc-2,hb.w,14)}}
  }else{
   /* the hallway: tiled */
   const th=typeof HTHEME!=='undefined'&&HTHEME[h]||{floorA:'#c8c4bc',floorB:'#b4b0a8',wall:'#e0d8cc',band:'#5a5a7a'};
   for(let x=hb.x;x<hb.x+hb.w;x+=6)for(let y=hb.yc;y<hb.yc+22;y+=6){c.fillStyle=((x-hb.x)/6+(y-hb.yc)/6)%2?th.floorA:th.floorB;c.fillRect(x,y,6,6)}
   c.fillStyle=th.band;c.fillRect(hb.x,hb.yc-2,hb.w,2);
  }
  /* rooms */
  for(const rr of roomRects(h)){if(rr.stairs)continue;
   const col=RC[rr.to]||'#8a7a6a',cls=rr.to===marks.cls,here=rr.to===D.room;
   c.fillStyle=shade(col,-.45);c.fillRect(rr.x,rr.y,rr.w,rr.h);c.fillStyle=col;c.fillRect(rr.x+2,rr.y+2,rr.w-4,rr.h-6);
   c.fillStyle=shade(col,.18);c.fillRect(rr.x+2,rr.y+2,rr.w-4,2);
   /* the door onto the hall */
   c.fillStyle='#2a1a10';c.fillRect(rr.dx-3,rr.y+rr.h-4,6,6);
   if(cls){const a=.55+.45*Math.sin(t*5);c.strokeStyle='rgba(255,210,122,'+a+')';c.lineWidth=2;c.strokeRect(rr.x-1,rr.y-1,rr.w+2,rr.h+2);c.lineWidth=1}
   if(here){c.strokeStyle='#ffffff';c.strokeRect(rr.x+.5,rr.y+.5,rr.w-1,rr.h-1)}
   /* name, sideways so it fits */
   const nm=AB[rr.to]||shortName(rr.to).replace(/^The /,'').split(' ')[0].toUpperCase();
   c.save();c.translate(rr.x+rr.w/2,rr.y+4);c.rotate(Math.PI/2);c.textAlign='left';c.fillStyle='rgba(0,0,0,.6)';c.fillText(nm,1,1);c.fillStyle=cls?'#ffe2a0':'#fff4e0';c.fillText(nm,0,0);c.restore();
   if(ICON[rr.to]&&rr.h>60)icon(c,ICON[rr.to],Math.round(rr.x+rr.w/2),Math.round(rr.y+rr.h-12),'rgba(255,255,255,.5)')}
  /* hall name under the hall */
  c.textAlign='center';c.fillStyle=h===D.room?'#ffffff':'#9ab0c8';c.fillText(HAB[h]||shortName(h).toUpperCase(),hb.x+hb.w/2,hb.yc+31);
 }
 /* route */
 if(marks.you&&marks.goal){const a=marks.you,b=marks.goal;c.strokeStyle='rgba(255,210,122,.8)';c.lineWidth=2;c.setLineDash([4,4]);c.lineDashOffset=-t*20;c.beginPath();c.moveTo(a.x,a.y);
  if(Math.abs(a.y-b.y)>60){const sx=X0+2*HW-11;c.lineTo(sx,a.y);c.lineTo(sx,b.y)}c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);c.lineWidth=1}
 /* quest markers */
 marks.q.forEach((m,i)=>{const bob=Math.sin(t*4+i)*2;c.fillStyle='#ffd27a';c.beginPath();c.arc(m.x,m.y-8+bob,6,0,7);c.fill();c.fillStyle='#2a1a0a';c.textAlign='center';c.fillText(String(i+1),m.x,m.y-8+bob);c.fillStyle='#ffd27a';c.fillRect(m.x-1,m.y-3+bob,2,3)});
 /* Ms. Shermian */
 if(marks.sher){const s=marks.sher;c.fillStyle='#ff5a6a';c.fillRect(s.x+6,s.y-5,26,10);c.fillRect(s.x+3,s.y-1,3,2);c.fillStyle='#fff';c.textAlign='center';c.fillText('MS.S',s.x+19,s.y)}
 /* you */
 if(marks.you){const y=marks.you,p=(t*1.6)%1;c.strokeStyle='rgba(120,220,255,'+(1-p)+')';c.lineWidth=2;c.beginPath();c.arc(y.x,y.y,4+p*12,0,7);c.stroke();c.lineWidth=1;
  c.fillStyle='#78dcff';c.beginPath();c.arc(y.x,y.y,4,0,7);c.fill();c.fillStyle='#0a2030';c.fillRect(y.x-2,y.y+8,4,0);c.fillStyle='#e8f8ff';c.textAlign='center';c.fillText('YOU',y.x,y.y-11)}
 /* key */
 c.textAlign='left';const ky=MH-10;let kx=X0;
 const key=(col,txt,shape)=>{c.fillStyle=col;if(shape==='o'){c.beginPath();c.arc(kx+4,ky,4,0,7);c.fill()}else c.fillRect(kx,ky-4,8,8);c.fillStyle='#c8d4e0';c.fillText(txt,kx+12,ky);kx+=c.measureText(txt).width+30};
 key('#78dcff','YOU','o');key('#ffd27a','YOUR CLASS / ROUTE');key('#ffd27a','QUEST HERE, SEE LIST','o');key('#ff5a6a','MS. SHERMIAN');
}

let RAF=0;
{const _op=openPlan;openPlan=function(){
 _op();
 try{
  const o=$('map'),box=o.querySelector('.box');if(!box||!D)return;
  box.querySelectorAll('.plan-row,.plan-key').forEach(e=>e.remove());
  const cv_=document.createElement('canvas');cv_.width=MW*2;cv_.height=MH*2;cv_.className='mapart';
  const sl=box.querySelector('.sherline');if(sl&&sl.nextSibling)box.insertBefore(cv_,sl.nextSibling);else box.insertBefore(cv_,box.firstChild);
  const c=cv_.getContext('2d');c.scale(2,2);
  const cls=typeof myClassToday==='function'?myClassToday():null;
  const things=typeof thingsAt==='function'?thingsAt(D.period).slice(0,8):[];
  const q=[];const per={};
  for(const t of things){const s=spotOf(t.room);if(!s)continue;const k=t.room;per[k]=(per[k]||0)+1;q.push({x:s.x+(per[k]-1)*13,y:s.y})}
  let goal=null;const tr=D.f&&D.f.track&&typeof questTarget==='function'?questTarget(D.f.track):null;
  if(tr&&tr.room)goal=spotOf(tr.room);else if(cls)goal=spotOf(cls);
  let sher=null;try{if(!D.dead.shermian&&typeof sherLoc==='function'){const s=spotOf(sherLoc());if(s)sher={x:s.x+6,y:s.y+2}}}catch(e){}
  const you=youSpot();
  /* number the list to match */
  const ps=[...box.querySelectorAll('p')].filter(p=>p.querySelector('b')&&p.style.fontSize==='12px');
  ps.slice(0,q.length).forEach((p,i)=>{const n=document.createElement('span');n.className='qn';n.textContent=String(i+1);p.insertBefore(n,p.firstChild)});
  cancelAnimationFrame(RAF);const t0=performance.now();
  const loop=()=>{if(o.hidden||!cv_.isConnected)return;drawMap(c,(performance.now()-t0)/1000,{cls,q,goal:goal&&you&&(goal.x!==you.x||goal.y!==you.y)?goal:null,sher,you});RAF=requestAnimationFrame(loop)};
  loop();
 }catch(e){console.error(e)}}}
const st=document.createElement('style');st.textContent=`
#map canvas.mapart{display:block;width:100%;height:auto;image-rendering:pixelated;border:1px solid #3a4a5e;border-radius:4px;margin:4px 0 8px;background:#1b2430}
#map .qn{display:inline-block;min-width:14px;height:14px;line-height:14px;text-align:center;border-radius:7px;background:#ffd27a;color:#2a1a0a;font-size:10px;margin-right:6px}
body.hudmin #clock>*:not(:first-child){display:none!important}
#bHud{min-width:28px}`;
document.head.appendChild(st);

/* ---------- hide / show the top-left box ---------- */
function setHudMin(on){document.body.classList.toggle('hudmin',!!on);try{P.set.hudMin=on?1:0;save()}catch(e){}const b=$('bHud');if(b){b.textContent=on?'INFO ▸':'HIDE ▾';b.title=on?'Show the info box (H)':'Hide the info box (H)'}}
{const tb=$('topbtns');if(tb){const b=document.createElement('button');b.className='tb';b.id='bHud';b.onclick=e=>{e.stopPropagation();setHudMin(!document.body.classList.contains('hudmin'))};tb.insertBefore(b,tb.firstChild)}}
addEventListener('keydown',e=>{if((e.key==='h'||e.key==='H')&&!e.repeat&&!(typeof anyOverlay==='function'&&anyOverlay())&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))){setHudMin(!document.body.classList.contains('hudmin'))}});
setTimeout(()=>{try{setHudMin(P&&P.set&&P.set.hudMin)}catch(e){setHudMin(0)}},0);
}
