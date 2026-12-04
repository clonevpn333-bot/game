'use strict';
/* =====================================================================
   HIGHSCHOOL — VISUAL 2: one layer that lifts every room at once.
   • Polished floors reflect whoever's standing on them (halls, gym,
     cafeteria, library, the mall...), fading out under their feet.
   • Soft contact shadows under everyone (no more pasted-on sprites).
   • Bloom: bright things (windows, lamps, signs, fire, screens) glow.
   • Light shafts pour out of whatever windows the room's art has, with
     dust drifting through them; a soft vignette pulls the eye in.
   • A colour grade: richer colour, a little contrast, warm light and
     cool shadows.
   All of it sits behind Settings → ✨ Remaster effects (P.set.rmOff) and
   its own Settings row (P.set.v2Off). Off in TEST runs.
   ===================================================================== */
(function(){
const ON=()=>!TEST&&P&&P.set&&!P.set.rmOff&&!P.set.v2Off;
const HAS_FILTER=(()=>{try{const c=document.createElement('canvas').getContext('2d');return typeof c.filter==='string'}catch(e){return false}})();

/* ---------- which floors shine, and how much ---------- */
const SHINE={corridor:.26,hallb:.26,upper:.26,wing_sci:.26,wing_arts:.24,wing_sports:.24,stairwell:.16,
 gym:.3,gymfin:.28,canteen:.26,library:.12,hall:.24,hallfin:.22,office:.1,checkpoint:.26,nurse:.16,
 foodcourt:.3,arcade:.22,lockers:.2,pool:.18,ict:.12,chem:.14,science:.14,maths:.1,english:.1,history:.1,
 music:.12,drama:.2,stage:.2,frontHall:.24,front:.24,underhall:.14,labfin:.16,heart:.12};
const shineOf=r=>SHINE[r]||0;

/* ---------- reflections + contact shadows (under the actors) ---------- */
const RC=document.createElement('canvas');RC.width=72;RC.height=56;const rc=RC.getContext('2d');rc.imageSmoothingEnabled=false;
const SH=document.createElement('canvas');SH.width=32;SH.height=8;{const s=SH.getContext('2d'),gr=s.createRadialGradient(16,4,0,16,4,16);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.6,'rgba(0,0,0,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');s.fillStyle=gr;s.save();s.scale(1,.5);s.fillRect(0,0,32,16);s.restore();s.fillStyle=gr;s.setTransform(1,0,0,.5,0,0);s.fillRect(0,0,32,16)}
const FADE=(()=>{const c=document.createElement('canvas');c.width=72;c.height=56;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,56);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.35,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,72,56);return c})();
function reflectable(a){return a&&a.vis&&a.k&&!a.dead&&a.pose!=='lie'&&a.pose!=='swim'&&!(a.alpha!=null&&a.alpha<.3)&&a.x>-30&&a.x<350&&!a.ghost}
let inRefl=false;
function drawReflections(){
 const sh=shineOf(ROOM);
 const list=Object.values(A).filter(reflectable).sort((p,q)=>p.y-q.y);
 const G=g,np=parts.length;
 for(const a of list){
  /* contact shadow: soft ellipse, wider for big adults, smaller when they're in the air */
  const z=a.z||0,w=(a.k.adult?26:20)*(1-Math.min(.5,z/40));
  G.globalAlpha=Math.max(.15,.6-z/60);G.drawImage(SH,Math.round(a.x-w/2),Math.round(a.y-2),Math.round(w),5);G.globalAlpha=1;
  if(!sh)continue;
  /* mirror the actor about its feet into a small canvas, fade it, lay it on the floor */
  rc.setTransform(1,0,0,1,0,0);rc.clearRect(0,0,72,56);
  rc.setTransform(1,0,0,-1,36-a.x,a.y);
  g=rc;inRefl=true;
  try{drawActor(a)}catch(e){}finally{g=G;inRefl=false}
  rc.setTransform(1,0,0,1,0,0);rc.globalCompositeOperation='destination-in';rc.drawImage(FADE,0,0);rc.globalCompositeOperation='source-over';
  G.globalAlpha=sh;G.drawImage(RC,Math.round(a.x-36),Math.round(a.y+1));G.globalAlpha=1;
 }
 parts.length=np;   /* anything drawActor spawned (run dust) while mirrored is dropped */
}
{const _du=HOOK.drawUnder;HOOK.drawUnder=(...x)=>{_du&&_du(...x);if(!ON())return;try{scanRoom()}catch(e){}try{depth()}catch(e){}try{drawReflections()}catch(e){}}}
/* sounds and one-shot effects shouldn't fire twice for the mirror copy */
if(typeof SFX==='object'){for(const k of Object.keys(SFX)){const f=SFX[k];if(typeof f==='function')SFX[k]=function(){if(inRefl)return;return f.apply(this,arguments)}}}

/* ---------- bloom + grade (after the room's lightmap, before the story overlays) ---------- */
const BL=document.createElement('canvas');BL.width=160;BL.height=90;const bl=BL.getContext('2d');
const B2=document.createElement('canvas');B2.width=160;B2.height=90;const b2=B2.getContext('2d');
const CP=document.createElement('canvas');CP.width=W;CP.height=H;const cp=CP.getContext('2d');
/* ---------- light shafts: find the windows in the room's own art, pour light out of them ---------- */
const DARKROOMS=new Set(['boiler','boiler87','boilerfin','closet','basement','underhall','heart']);
const BEAMS={},SEAM={};
let scanKey='',scanF=0;
function scanRoom(){
 /* re-read the room's art a few times after entering (fades, door cuts), then keep it */
 const key=ROOM+':'+(D&&D.period);if(key!==scanKey){scanKey=key;scanF=0}
 scanF++;if(scanF>130||scanF%20!==5||fxState.shake||(fxState.dark||0)>.05)return;
 const out=[];try{
  const d=cv.getContext('2d').getImageData(0,0,W,110).data,cnt=new Array(W).fill(0),top=new Array(W).fill(999),bot=new Array(W).fill(0);
  for(let y=0;y<110;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,r=d[i],gg=d[i+1],b=d[i+2];
   if((r+gg+b)/3>150&&b>r+35){cnt[x]++;if(y<top[x])top[x]=y;if(y>bot[x])bot[x]=y}}
  let x0=-1;for(let x=0;x<=W;x++){const on=x<W&&cnt[x]>=5;
   if(on&&x0<0)x0=x;else if(!on&&x0>=0){if(x-x0>=6&&x-x0<=90){let t=999,b=0;for(let k=x0;k<x;k++){t=Math.min(t,top[k]);b=Math.max(b,bot[k])}if(b-t<=66)out.push({x0,x1:x,t,b})}x0=-1}}
 }catch(e){}
/* the wall/floor seam: the row in 84..132 where the picture changes most, top to bottom */
 try{const d2=cv.getContext('2d').getImageData(0,80,W,56).data,lum=[];for(let y=0;y<56;y++){let t=0;for(let x=0;x<W;x+=2){const i=(y*W+x)*4;t+=d2[i]+d2[i+1]+d2[i+2]}lum.push(t/(W/2)/3)}
  let best=0,by=-1;for(let y=4;y<52;y++){const df=Math.abs(lum[y+2]-lum[y-2]);if(df>best){best=df;by=y}}SEAM[key]=best>14?80+by:null}catch(e){}
 out.sort((a,b)=>(b.x1-b.x0)*(b.b-b.t)-(a.x1-a.x0)*(a.b-a.t));
 BEAMS[key]=ROOM==='bus'?[]:out.slice(0,6);
}
const SLANT=.42;
function inBeam(bm,x,y){if(y<bm.t)return false;const o=(y-bm.t)*SLANT;return x>=bm.x0+o&&x<=bm.x1+o+(y-bm.t)*.12}
const MOTES=[];for(let i=0;i<70;i++)MOTES.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*3,vy:(Math.random()-.3)*2,ph:Math.random()*6.28});
let lastT=0;
function shafts(){
 if(DARKROOMS.has(ROOM))return;
 const bs=BEAMS[ROOM+':'+(D&&D.period)]||[],t=performance.now()/1000,dt=Math.min(.1,t-(lastT||t));lastT=t;
 g.globalCompositeOperation='lighter';
 for(const bm of bs){
  const len=H-bm.t,o=len*SLANT,a=.075+Math.sin(t*.6+bm.x0)*.02;
  const gr=g.createLinearGradient(0,bm.t,0,H);gr.addColorStop(0,'rgba(255,236,196,'+a*1.6+')');gr.addColorStop(.5,'rgba(255,226,180,'+a+')');gr.addColorStop(1,'rgba(255,220,170,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(bm.x0,bm.t);g.lineTo(bm.x1,bm.t);g.lineTo(bm.x1+o+len*.12,H);g.lineTo(bm.x0+o,H);g.closePath();g.fill();
 }
 for(const m of MOTES){
  m.x+=(m.vx+Math.sin(t*.5+m.ph)*1.5)*dt;m.y+=(m.vy+Math.cos(t*.4+m.ph)*.8)*dt;
  if(m.x<0)m.x+=W;if(m.x>W)m.x-=W;if(m.y<0)m.y+=H;if(m.y>H)m.y-=H;
  const lit=bs.some(b=>inBeam(b,m.x,m.y));
  g.globalAlpha=lit?.55+Math.sin(t*2+m.ph)*.25:.1;g.fillStyle=lit?'#fff2d0':'#cfd8ff';g.fillRect(Math.round(m.x),Math.round(m.y),1,1);
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
/* soft vignette, baked once */
const VG=(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),gr=x.createRadialGradient(W/2,H*.48,H*.42,W/2,H*.5,W*.62);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(6,4,14,.42)');x.fillStyle=gr;x.fillRect(0,0,W,H);return c})();
function post(){
 if(!HAS_FILTER)return;
 g.save();g.setTransform(1,0,0,1,0,0);
 shafts();
 /* bloom: keep only the brights at half size, blur them, add them back */
 bl.clearRect(0,0,160,90);bl.filter='brightness(.62) contrast(2.6) saturate(1.3)';bl.drawImage(cv,0,0,160,90);bl.filter='none';
 b2.clearRect(0,0,160,90);b2.filter='blur(3px)';b2.drawImage(BL,0,0);b2.filter='none';
 g.globalCompositeOperation='lighter';g.globalAlpha=DARKROOMS.has(ROOM)?.5:.34;g.imageSmoothingEnabled=true;g.drawImage(B2,0,0,W,H);g.imageSmoothingEnabled=false;
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 /* grade: richer, a touch of contrast */
 cp.clearRect(0,0,W,H);cp.filter='saturate(1.14) contrast(1.07)';cp.drawImage(cv,0,0);cp.filter='none';g.drawImage(CP,0,0);
 /* split tone: warm from above, cool in the low shadows */
 const gt=g.createLinearGradient(0,0,0,H);gt.addColorStop(0,'rgba(255,196,130,.07)');gt.addColorStop(.55,'rgba(255,255,255,0)');gt.addColorStop(1,'rgba(40,60,120,.09)');
 g.globalCompositeOperation='soft-light';g.fillStyle=gt;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
 g.drawImage(VG,0,0);grain();
 g.restore();
}
{const _dl=typeof drawLighting==='function'?drawLighting:null;window.drawLighting=drawLighting=function(){_dl&&_dl();if(!ON())return;try{post()}catch(e){g.restore&&g.restore()}}}

/* ---------- depth: shadow where wall meets floor, a sheen across shiny floors ---------- */
function depth(){
 const sy=SEAM[ROOM+':'+(D&&D.period)];if(sy==null||DARKROOMS.has(ROOM))return;
 let gr=g.createLinearGradient(0,sy-14,0,sy);gr.addColorStop(0,'rgba(10,8,20,0)');gr.addColorStop(1,'rgba(10,8,20,.22)');g.fillStyle=gr;g.fillRect(0,sy-14,W,14);
 gr=g.createLinearGradient(0,sy,0,sy+10);gr.addColorStop(0,'rgba(10,8,20,.28)');gr.addColorStop(1,'rgba(10,8,20,0)');g.fillStyle=gr;g.fillRect(0,sy,W,10);
 const sh=shineOf(ROOM);if(sh){const t=performance.now()/1000;g.globalCompositeOperation='lighter';
  const cx=W*.5+Math.sin(t*.07)*30,rg=g.createRadialGradient(cx,sy+18,4,cx,sy+18,150);rg.addColorStop(0,'rgba(255,248,230,'+sh*.22+')');rg.addColorStop(1,'rgba(255,248,230,0)');
  g.save();g.translate(0,sy+18);g.scale(1,.22);g.translate(0,-(sy+18));g.fillStyle=rg;g.fillRect(0,sy-200,W,400);g.restore();g.globalCompositeOperation='source-over'}
}
/* ---------- film grain: a whisper of moving noise so flat colour breathes ---------- */
const GR=(()=>{const c=document.createElement('canvas');c.width=W+32;c.height=H+32;const x=c.getContext('2d'),im=x.createImageData(c.width,c.height);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}x.putImageData(im,0,0);return c})();
function grain(){g.globalAlpha=.045;g.globalCompositeOperation='overlay';g.drawImage(GR,-(Math.random()*32|0),-(Math.random()*32|0));g.globalCompositeOperation='source-over';g.globalAlpha=1}
/* ---------- settings row ---------- */
if(typeof openSettings==='function'){const _os=openSettings;openSettings=function(){_os.apply(this,arguments);try{const s=$('settings').querySelector('.set');if(!s)return;
 s.appendChild(Object.assign(document.createElement('div'),{textContent:'🌟 Reflections, glow & colour'}));const w=document.createElement('div');w.className='opts';
 [[0,'On'],[1,'Off']].forEach(([v,n])=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',String(+(!!P.set.v2Off)===v));b.onclick=()=>{P.set.v2Off=v;save&&save();openSettings()};w.appendChild(b)});s.appendChild(w)}catch(e){}}}
window.V2={SHINE,on:ON,B:BEAMS};
})();
