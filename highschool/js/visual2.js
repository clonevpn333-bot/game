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

/* ---------- reflections + contact shadows (under the actors) ----------
   The reflection reuses the sprite each character was drawn with last frame
   (captured as it's blitted), flipped about their feet and pre-faded, so
   nobody gets drawn twice. */
const SH=document.createElement('canvas');SH.width=32;SH.height=8;{const s=SH.getContext('2d'),gr=s.createRadialGradient(16,4,0,16,4,16);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.6,'rgba(0,0,0,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');s.fillStyle=gr;s.setTransform(1,0,0,.5,0,0);s.fillRect(0,0,32,16)}
const HAS_AB=typeof AB!=='undefined'&&typeof OY!=='undefined';
const FADE=(()=>{const c=document.createElement('canvas');if(!HAS_AB)return c;c.width=AB.width;c.height=AB.height;const x=c.getContext('2d'),gr=x.createLinearGradient(0,OY-44,0,OY);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.65,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,1)');x.fillStyle=gr;x.fillRect(0,OY-44,c.width,44);x.fillStyle='#000';x.fillRect(0,OY,c.width,c.height-OY);return c})();
const RFL=new WeakMap();let CUR=null;
function reflectable(a){return a&&a.vis&&a.k&&!a.dead&&a.pose!=='lie'&&a.pose!=='swim'&&!(a.alpha!=null&&a.alpha<.3)&&a.x>-30&&a.x<350&&!a.ghost}
if(HAS_AB){
 {const _da=drawActor;drawActor=function(a){const p=CUR;CUR=a;try{return _da(a)}finally{CUR=p}}}
 {const _bl=blitKid;blitKid=function(dx,dy,al){_bl(dx,dy,al);
  const a=CUR;if(!a||!shineOf(ROOM)||!ON()||!reflectable(a))return;
  let r=RFL.get(a);if(!r){const c=document.createElement('canvas');c.width=AB.width;c.height=AB.height;r={c,x:c.getContext('2d')};RFL.set(a,r)}
  const x=r.x;x.globalCompositeOperation='copy';x.drawImage(AB,0,0);x.globalCompositeOperation='destination-in';x.drawImage(FADE,0,0);x.globalCompositeOperation='source-over';
  r.dx=dx;r.dy=dy;r.ax=Math.round(a.x);r.fy=Math.round(a.y);r.T=T}}
}
function drawReflections(){
 const sh=shineOf(ROOM);
 for(const id in A){const a=A[id];if(!reflectable(a))continue;
  const z=a.z||0,w=(a.k.adult?26:20)*(1-Math.min(.5,z/40));
  g.globalAlpha=Math.max(.15,.6-z/60);g.drawImage(SH,Math.round(a.x-w/2),Math.round(a.y-2),Math.round(w),5);g.globalAlpha=1;
  if(!sh)continue;const r=RFL.get(a);if(!r||T-r.T>.2)continue;
  const mx=Math.round(a.x)-r.ax,fy=Math.round(a.y);   /* follow where they are this frame */
  g.save();g.translate(0,2*fy+1);g.scale(1,-1);g.globalAlpha=sh;g.drawImage(r.c,r.dx+mx,r.dy+(fy-r.fy));g.restore();
 }
}
{const _du=HOOK.drawUnder;HOOK.drawUnder=(...x)=>{_du&&_du(...x);if(!ON())return;try{scanRoom()}catch(e){}try{detail()}catch(e){}try{drawReflections()}catch(e){}}}

/* ---------- bloom + grade (after the room's lightmap, before the story overlays) ---------- */
const BL=document.createElement('canvas');BL.width=80;BL.height=45;const bl=BL.getContext('2d');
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
   if(on&&x0<0)x0=x;else if(!on&&x0>=0){if(x-x0>=10&&x-x0<=90){let t=999,b=0;for(let k=x0;k<x;k++){t=Math.min(t,top[k]);b=Math.max(b,bot[k])}if(b-t<=66&&b-t>=8)out.push({x0,x1:x,t,b})}x0=-1}}
 }catch(e){}
/* the wall/floor seam: the row in 84..132 where the picture changes most, top to bottom */
 try{const d2=cv.getContext('2d').getImageData(0,80,W,56).data,lum=[];for(let y=0;y<56;y++){let t=0;for(let x=0;x<W;x+=2){const i=(y*W+x)*4;t+=d2[i]+d2[i+1]+d2[i+2]}lum.push(t/(W/2)/3)}
  let best=0,by=-1;for(let y=4;y<52;y++){const df=Math.abs(lum[y+2]-lum[y-2]);if(df>best){best=df;by=y}}SEAM[key]=best>14?80+by:null}catch(e){}
 out.sort((a,b)=>(b.x1-b.x0)*(b.b-b.t)-(a.x1-a.x0)*(a.b-a.t));
 BEAMS[key]=ROOM==='bus'?[]:out.slice(0,6);
 try{buildDetail(key)}catch(e){}
}
const SLANT=.42;
/* sunlight colour by time of day: cool gold morning, white midday, orange late */
const SUN=()=>{const p=(D&&D.period)||0;return p<=1?'255,226,170':p<=4?'255,246,224':p<=6?'255,224,170':'255,170,110'};
function inBeam(bm,x,y){if(y<bm.t)return false;const o=(y-bm.t)*SLANT;return x>=bm.x0+o&&x<=bm.x1+o+(y-bm.t)*.12}
const MOTES=[];for(let i=0;i<70;i++)MOTES.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*3,vy:(Math.random()-.3)*2,ph:Math.random()*6.28});
let lastT=0;const SHC={};
function shaftCanvas(key,bs){
 const c0=SHC[key];const col=SUN();if(c0&&c0.col===col)return c0.c;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 for(const bm of bs){const len=H-bm.t,o=len*SLANT,a=.075;
  const gr=x.createLinearGradient(0,bm.t,0,H);gr.addColorStop(0,'rgba('+col+','+a*1.6+')');gr.addColorStop(.5,'rgba('+col+','+a+')');gr.addColorStop(1,'rgba('+col+',0)');
  x.fillStyle=gr;x.beginPath();x.moveTo(bm.x0,bm.t);x.lineTo(bm.x1,bm.t);x.lineTo(bm.x1+o+len*.12,H);x.lineTo(bm.x0+o,H);x.closePath();x.fill()}
 SHC[key]={c,col};return c}
function shafts(){
 if(DARKROOMS.has(ROOM))return;
 const key=ROOM+':'+(D&&D.period),bs=BEAMS[key]||[],t=performance.now()/1000,dt=Math.min(.1,t-(lastT||t));lastT=t;
 g.globalCompositeOperation='lighter';
 if(bs.length){g.globalAlpha=.75+Math.sin(t*.6)*.25;g.drawImage(shaftCanvas(key,bs),0,0);g.globalAlpha=1}
 for(const m of MOTES){
  m.x+=(m.vx+Math.sin(t*.5+m.ph)*1.5)*dt;m.y+=(m.vy+Math.cos(t*.4+m.ph)*.8)*dt;
  if(m.x<0)m.x+=W;if(m.x>W)m.x-=W;if(m.y<0)m.y+=H;if(m.y>H)m.y-=H;
  let lit=false;for(const b of bs)if(inBeam(b,m.x,m.y)){lit=true;break}
  g.globalAlpha=lit?.55+Math.sin(t*2+m.ph)*.25:.1;g.fillStyle=lit?'#fff2d0':'#cfd8ff';g.fillRect(m.x|0,m.y|0,1,1);
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
/* split tone, baked once: warm from above, cool in the low shadows */
const TONE=(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),gt=x.createLinearGradient(0,0,0,H);gt.addColorStop(0,'rgba(255,196,130,.07)');gt.addColorStop(.55,'rgba(255,255,255,0)');gt.addColorStop(1,'rgba(40,60,120,.09)');x.fillStyle=gt;x.fillRect(0,0,W,H);return c})();
/* soft vignette, baked once */
const VG=(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),gr=x.createRadialGradient(W/2,H*.48,H*.42,W/2,H*.5,W*.62);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(6,4,14,.3)');x.fillStyle=gr;x.fillRect(0,0,W,H);return c})();
/* auto-exposure: measure the lit frame, ease toward a comfortable level (eyes adjusting) */
const AE=document.createElement('canvas');AE.width=16;AE.height=9;const ae=AE.getContext('2d',{willReadFrequently:true});let aeN=0,aeEx=1.05,aeT=1.05;
function autoEx(){
 if(aeN++%30===0){try{ae.drawImage(cv,0,0,16,9);const d=ae.getImageData(0,0,16,9).data;let m=0;for(let i=0;i<d.length;i+=4)m+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;m/=144;
  aeT=DARKROOMS.has(ROOM)?1.05:Math.max(1.0,Math.min(1.3,112/Math.max(40,m)))}catch(e){}}
 aeEx+=(aeT-aeEx)*.06;return aeEx}
/* grade on the GPU: a CSS filter on the canvas element costs the game nothing */
let gradeCSS='';function setGrade(v){if(v!==gradeCSS){gradeCSS=v;cv.style.filter=v}}
let bloomN=0;
function post(){
 if(!HAS_FILTER)return;
 g.save();g.setTransform(1,0,0,1,0,0);
 shafts();
 /* bloom: brights only, at quarter size, refreshed every other frame */
 if((bloomN++&1)===0){bl.clearRect(0,0,80,45);bl.filter='brightness(.62) contrast(2.6) saturate(1.3) blur(1.5px)';bl.drawImage(cv,0,0,80,45);bl.filter='none'}
 g.globalCompositeOperation='lighter';g.globalAlpha=DARKROOMS.has(ROOM)?.5:.34;g.imageSmoothingEnabled=true;g.drawImage(BL,0,0,W,H);g.imageSmoothingEnabled=false;
 g.globalAlpha=1;
 g.globalCompositeOperation='soft-light';g.drawImage(TONE,0,0);g.globalCompositeOperation='source-over';
 const ex=autoEx(),dim=ex>1.1;
 setGrade('brightness('+ex.toFixed(2)+') saturate(1.16) contrast(1.06)');
 if(dim)g.globalAlpha=.5;g.drawImage(VG,0,0);g.globalAlpha=1;grain();
 g.restore();
}
{const _dl=typeof drawLighting==='function'?drawLighting:null;window.drawLighting=drawLighting=function(){_dl&&_dl();if(!ON())return;try{post()}catch(e){g.restore&&g.restore()}}}
{const _dl2=drawLighting;window.drawLighting=drawLighting=function(){if(!ON())setGrade('');return _dl2()}}

/* ---------- REMASTER DETAIL: every room's art, re-shaded once ----------
   Read the room's own picture; every shape gets a lit top/left edge and a shaded
   bottom/right edge, flat areas get a fine material grain. Anything that moved
   between reads (scrolling windows, screens, water) is left alone. */
const DET={},AMB={},LUM={},DETC=document.createElement('canvas');DETC.width=W;DETC.height=H;const detc=DETC.getContext('2d');
let prevImg=null,prevKey='',unstable=null;
function buildDetail(key){
 const im=cv.getContext('2d').getImageData(0,0,W,H),d=im.data,n=W*H;
 let mean=0;for(let i=0;i<d.length;i+=16)mean+=d[i]+d[i+1]+d[i+2];mean/=(d.length/16);
 if(key!==prevKey){prevKey=key;prevImg=null;unstable=new Uint8Array(n)}
 if(prevImg&&Math.abs(prevImg.mean-mean)<mean*.03){const q=prevImg.d;for(let i=0,j=0;j<n;i+=4,j++)if(Math.abs(q[i]-d[i])+Math.abs(q[i+1]-d[i+1])+Math.abs(q[i+2]-d[i+2])>24)unstable[j]=1}
 prevImg={d:d.slice(),mean};
 {let r=0,g2=0,b=0,c=0;for(let i=0;i<d.length;i+=32){r+=d[i];g2+=d[i+1];b+=d[i+2];c++}r/=c;g2/=c;b/=c;const m=Math.max(r,g2,b,1);AMB[key]=[r/m*255|0,g2/m*255|0,b/m*255|0].join(',')}
 LUM[key]=mean;
 if(mean<60){DET[key]=null;return}
 const out=detc.createImageData(W,H),o=out.data,T_=54;
 const df=(a,b)=>Math.abs(d[a]-d[b])+Math.abs(d[a+1]-d[b+1])+Math.abs(d[a+2]-d[b+2]);
 const seed=[...ROOM].reduce((h,c)=>h*31+c.charCodeAt(0)|0,7);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const j=y*W+x;if(unstable[j]||unstable[j-1]||unstable[j+1]||unstable[j-W]||unstable[j+W])continue;
  const i=j*4,up=df(i,i-W*4)>T_,dn=df(i,i+W*4)>T_,lf=df(i,i-4)>T_,rt=df(i,i+4)>T_,L=(d[i]+d[i+1]+d[i+2])/3;
  let v=0,a=0;
  if(up&&!dn){v=255;a=L>200?14:30}else if(dn&&!up){v=0;a=40}
  else if(lf&&!rt){v=255;a=L>200?10:20}else if(rt&&!lf){v=0;a=26}
  else if(!up&&!dn&&!lf&&!rt){/* flat: material grain in 2x1 flecks */let h=((x>>1)*374761393+y*668265263+seed)|0;h=(h^(h>>>13))*1274126177|0;h=((h^(h>>>16))>>>0)/4294967296;
   if(h<.18){v=255;a=9}else if(h>.8){v=0;a=12}}
  if(a){o[i]=o[i+1]=o[i+2]=v;o[i+3]=a}}
 const c=document.createElement('canvas');c.width=W;c.height=H;const cx_=c.getContext('2d');cx_.putImageData(out,0,0);try{depth(cx_,key)}catch(e){}DET[key]=c;
}
/* characters take the room's light: a wash of its colour, and a rim of light on the top-left edge */
const RIM=document.createElement('canvas');const rim=RIM.getContext('2d');
if(typeof bufferKid==='function'&&typeof abg!=='undefined'){const _bk=bufferKid;bufferKid=function(k,o){_bk(k,o);if(!ON())return;try{
 if(RIM.width!==AB.width){RIM.width=AB.width;RIM.height=AB.height}rim.globalCompositeOperation="source-over";rim.clearRect(0,0,RIM.width,RIM.height);const key=ROOM+':'+(D&&D.period),amb=AMB[key];
 if(amb){abg.globalCompositeOperation='source-atop';abg.fillStyle='rgba('+amb+',.12)';abg.fillRect(0,0,AB.width,AB.height)}
 rim.globalCompositeOperation='source-over';rim.drawImage(AB,0,0);rim.globalCompositeOperation='destination-out';rim.drawImage(AB,1,1);
 rim.globalCompositeOperation='source-in';rim.fillStyle='rgb('+((BEAMS[key]||[]).length?SUN():'255,240,220')+')';rim.fillRect(0,0,RIM.width,RIM.height);
 abg.globalCompositeOperation='source-atop';abg.globalAlpha=DARKROOMS.has(ROOM)?.18:.34;abg.drawImage(RIM,0,0);abg.globalAlpha=1;abg.globalCompositeOperation='source-over'}catch(e){abg.globalAlpha=1;abg.globalCompositeOperation='source-over'}}}
function detail(){const c=DET[ROOM+':'+(D&&D.period)];if(c)g.drawImage(c,0,0)}
/* ---------- depth: shadow where wall meets floor, a sheen across shiny floors ---------- */
function depth(x,key){
 const sy=SEAM[key];if(sy==null||DARKROOMS.has(ROOM))return;
 let gr=x.createLinearGradient(0,sy-14,0,sy);gr.addColorStop(0,'rgba(10,8,20,0)');gr.addColorStop(1,'rgba(10,8,20,.22)');x.fillStyle=gr;x.fillRect(0,sy-14,W,14);
 gr=x.createLinearGradient(0,sy,0,sy+10);gr.addColorStop(0,'rgba(10,8,20,.28)');gr.addColorStop(1,'rgba(10,8,20,0)');x.fillStyle=gr;x.fillRect(0,sy,W,10);
 const sh=shineOf(ROOM);if(sh){x.globalCompositeOperation='lighter';
  const cx=W*.5,rg=x.createRadialGradient(cx,sy+18,4,cx,sy+18,150);rg.addColorStop(0,'rgba(255,248,230,'+sh*.22+')');rg.addColorStop(1,'rgba(255,248,230,0)');
  x.save();x.translate(0,sy+18);x.scale(1,.22);x.translate(0,-(sy+18));x.fillStyle=rg;x.fillRect(0,sy-200,W,400);x.restore();x.globalCompositeOperation='source-over'}
}
/* ---------- film grain: a whisper of moving noise so flat colour breathes ---------- */
const GR=(()=>{const c=document.createElement('canvas');c.width=W+32;c.height=H+32;const x=c.getContext('2d'),im=x.createImageData(c.width,c.height);for(let i=0;i<im.data.length;i+=4){const r=Math.random();if(r<.12){im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=10}else if(r>.88){im.data[i+3]=14}}x.putImageData(im,0,0);return c})();
function grain(){g.drawImage(GR,-(Math.random()*32|0),-(Math.random()*32|0))}
/* ---------- settings row ---------- */
if(typeof openSettings==='function'){const _os=openSettings;openSettings=function(){_os.apply(this,arguments);try{const s=$('settings').querySelector('.set');if(!s)return;
 s.appendChild(Object.assign(document.createElement('div'),{textContent:'🌟 Reflections, glow & colour'}));const w=document.createElement('div');w.className='opts';
 [[0,'On'],[1,'Off']].forEach(([v,n])=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',String(+(!!P.set.v2Off)===v));b.onclick=()=>{P.set.v2Off=v;save&&save();openSettings()};w.appendChild(b)});s.appendChild(w)}catch(e){}}}
window.V2={SHINE,on:ON,B:BEAMS};
})();
/* ---------- REMASTER UI: glassier panels, softer edges, light on hover ---------- */
(function(){
const css=`
body.v2 #panel{background:linear-gradient(180deg,#1d1830e6,#110e1cf0)!important;border:1px solid #6b5a8a99;border-left:3px solid var(--edge2);border-radius:10px;box-shadow:0 14px 44px #000c,inset 0 1px 0 #ffffff14,inset 0 0 0 1px #00000040;-webkit-backdrop-filter:blur(6px) saturate(1.2);backdrop-filter:blur(6px) saturate(1.2)}
body.v2 #panel[data-mode=roam]{background:linear-gradient(180deg,#1a1528c4,#0f0c18d0)!important}
body.v2 #name{border-radius:4px;background:linear-gradient(180deg,#8a5e9c,#5c3d6c);box-shadow:0 2px 0 #00000060,inset 0 1px 0 #ffffff30;text-shadow:0 1px 0 #0008}
body.v2 #text{text-shadow:0 1px 0 #000a}
body.v2 #portraitBox{border:1px solid #8a76a8;border-radius:8px;background:radial-gradient(circle at 50% 35%,#2a2240,#0b0912);box-shadow:inset 0 0 12px #000c,0 4px 12px #0008}
body.v2 #choices button{border-radius:6px;border:1px solid #5a487088;background:linear-gradient(180deg,#2a2140,#1c1630);box-shadow:0 2px 0 #0007,inset 0 1px 0 #ffffff12;transition:transform .08s,background .12s,box-shadow .12s}
body.v2 #choices button:hover,body.v2 #choices button.sel{background:linear-gradient(180deg,#4a3868,#33264c);border-color:var(--edge2);box-shadow:0 0 0 1px #cab38c55,0 0 14px #cab38c33,inset 0 1px 0 #ffffff20;transform:translateX(3px)}
body.v2 #clock{border:1px solid #6b5a8a88;border-radius:8px;background:linear-gradient(180deg,#1d1830dd,#110e1ce8);box-shadow:0 6px 20px #0008,inset 0 1px 0 #ffffff12;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
body.v2 .tb{border:1px solid #6b5a8a88;border-radius:6px;background:linear-gradient(180deg,#221c36e6,#141120ee);box-shadow:0 3px 10px #0007,inset 0 1px 0 #ffffff14;transition:background .12s,box-shadow .12s}
body.v2 .tb:hover{background:linear-gradient(180deg,#3a2f56,#241c38);box-shadow:0 0 12px #cab38c33,inset 0 1px 0 #ffffff20}
body.v2 .mb{border-radius:8px;background:linear-gradient(180deg,#ffa48c,#e0765e);box-shadow:0 4px 0 #3a1622,0 8px 20px #0008,inset 0 1px 0 #ffffff60;transition:transform .08s,filter .12s}
body.v2 .mb:hover{filter:brightness(1.08);transform:translateY(-1px)}
body.v2 .mb.alt{background:linear-gradient(180deg,#2a2240,#1b1528);box-shadow:0 4px 0 #000,0 8px 20px #0008,inset 0 1px 0 #ffffff18}
body.v2 #mini .mbox{border:1px solid #8a76a8;border-radius:12px;background:linear-gradient(180deg,#1f1a32f4,#120f1df6);box-shadow:0 18px 50px #000c,inset 0 1px 0 #ffffff18}
body.v2 #mini .mbtn{border-radius:8px;box-shadow:0 4px 0 #3a1622,inset 0 1px 0 #ffffff60}
body.v2 .ph{border-radius:22px;border:3px solid #4a3e60;box-shadow:0 20px 60px #000d,inset 0 0 0 2px #00000060;overflow:hidden}
body.v2 #card{background:radial-gradient(circle at 50% 45%,#1a1428d9,#06040cf2)}
body.v2 #sub{text-shadow:0 2px 0 #000,0 0 14px #000,0 0 30px #0008}
body.v2 #c{box-shadow:0 0 80px #000}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const tick=()=>{try{document.body.classList.toggle('v2',!!(window.V2&&V2.on()))}catch(e){}};
setInterval(tick,500);tick();
})();
