'use strict';
/* =====================================================================
   HIGHSCHOOL — ACTION RIG (the last act's animation)
   Every actor can carry a.fx = {rot, sx, sy, ox, oy, white, trail}.
   drawActor is wrapped so bodies can lean, squash, stretch, tumble about
   their feet, flash white on impact and leave a smear behind them.
   Moves (all awaitable, all safe in TEST):
     axLunge(att,def,o)   wind-up, dash with a smear, strike, impact
     axImpact(id,dir,o)   hit-stop, white frame, knockback, blood arc
     axDown(id,dir,o)     airborne tumble, land, bounce, dust, lie
     axUp(id,o)           push up off the floor, kneel, stand, spit
     axStagger(id,dir)    reel back, catch balance
     axDie(id,o)          knees, choke, topple forward, the pool grows
     axShoot(id,tx,ty,o)  flare gun: kick, muzzle flash, burning trail
     axSlash(x,y,dir,r)   a white crescent where the blade went
     axGibs(x,y,n,dir)    meat, bone, teeth
   And one model drawn by hand: the Other Miss's true shape ('othermiss'
   prop), tall, unhinged jaw, arms that reach, breathing, burning.
   ===================================================================== */
const AXP={slashes:[],gibs:[],flares:[]};
function ax(id){const a=A[id];if(!a)return null;if(!a.fx)a.fx={rot:0,sx:1,sy:1,ox:0,oy:0,white:0,trail:null};return a.fx}
function axTw(id,o,ms,e){const f=ax(id);if(!f)return Promise.resolve();if(TEST){Object.assign(f,o);return Promise.resolve()}return tw(f,o,ms,e)}
function axReset(id){const a=A[id];if(a&&a.fx)Object.assign(a.fx,{rot:0,sx:1,sy:1,ox:0,oy:0,white:0,trail:null})}
window.ax=ax;window.axReset=axReset;

/* ---- drawing: transform about the feet, white frames, smears ---- */
{const _da=drawActor;drawActor=function(a){
 const f=a&&a.fx;
 if(!f||TEST)return _da(a);
 if(f.trail&&f.trail.length){const sx=a.x,sy=a.y,sp=a.pose;
  f.trail.forEach((p,i)=>{g.save();g.globalAlpha=.1+.22*(i/f.trail.length);g.filter='brightness(.4) sepia(1) saturate(4) hue-rotate(-30deg)';a.x=p.x;a.y=p.y;a.pose=p.pose;
   g.translate(p.x,p.y);g.rotate(p.rot||0);g.translate(-p.x,-p.y);try{_da(a)}finally{g.restore()}});a.x=sx;a.y=sy;a.pose=sp}
 const noT=!f.rot&&f.sx===1&&f.sy===1&&!f.ox&&!f.oy&&!(f.white>0);
 if(noT)return _da(a);
 g.save();g.translate(a.x+f.ox,a.y+f.oy);g.rotate(f.rot||0);g.scale(f.sx||1,f.sy||1);g.translate(-a.x,-a.y);
 if(f.white>0)g.filter='brightness('+(1+f.white*3)+') saturate('+(1-f.white)+')';
 try{_da(a)}finally{g.restore()}}}
{const _hu=HOOK.update;HOOK.update=(dt,rdt)=>{_hu&&_hu(dt,rdt);if(TEST)return;
 if(AXP.room!==ROOM){AXP.room=ROOM;AXP.gibs=[]}
 for(const id in A){const f=A[id].fx;if(f&&f.trailOn){f.trail=f.trail||[];f.trail.push({x:A[id].x,y:A[id].y,pose:A[id].pose,rot:f.rot});if(f.trail.length>5)f.trail.shift()}else if(f&&f.trail){f.trail.shift();if(!f.trail.length)f.trail=null}}
 for(const s of AXP.gibs){if(s.rest)continue;s.vy+=260*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.vr*dt;if(s.y>=s.fy){s.y=s.fy;if(Math.abs(s.vy)>40){s.vy*=-.35;s.vx*=.5;if(P.set.gore)decals.push({x:Math.round(s.x),y:Math.round(s.fy),w:2,h:1,c:BLOOD[1]})}else{s.rest=1;s.vy=0}}}
 AXP.slashes=AXP.slashes.filter(s=>T-s.t0<.18);AXP.flares=AXP.flares.filter(f=>!f.dead)}}
{const _dp=drawProp;drawProp=function(p){if(p.t==='othermiss')return drawOtherMiss(p);if(p.t==='axgibs')return;return _dp(p)}}
{const _do=HOOK.drawOver;HOOK.drawOver=(...x)=>{
 /* gibs and slashes sit in the world, under the HUD */
 if(!TEST){for(const s of AXP.gibs){if(s.room!==ROOM)continue;g.save();g.translate(Math.round(s.x),Math.round(s.y));g.rotate(s.rot);
   if(s.k==='meat'){R(-2,-1,4,3,'#7a0a14');R(-1,-1,2,1,'#c03040')}else if(s.k==='bone'){R(-3,0,6,1,'#f0e8d8');R(-3,-1,1,3,'#f0e8d8');R(2,-1,1,3,'#f0e8d8')}else if(s.k==='tooth'){R(0,0,1,2,'#fff8e8')}else{R(-1,-1,3,2,'#5a0810')}g.restore()}
  for(const s of AXP.slashes){const k=(T-s.t0)/.18;g.globalAlpha=1-k;for(let i=0;i<14;i++){const a=-1.2+i*.17,r=s.r*(1+k*.15);R(Math.round(s.x+Math.cos(a)*r*s.dir),Math.round(s.y+Math.sin(a)*r),2,2,i>3&&i<11?'#ffffff':'#c8d8ff')}g.globalAlpha=1}}
 _do&&_do(...x)}}


/* ---- held: the flare gun ---- */
{const _dh=drawHeld;drawHeld=function(it,x,y,d){if(it==='flaregun'){R(x-(d>0?1:6),y-2,7,3,'#e86a10');R(x+(d>0?5:-8),y-2,3,2,'#c84a08');R(x-(d>0?1:-1),y,2,4,'#3a2a2a');R(x+(d>0?1:-3),y-2,2,1,'#ffb060');return}
 if(it==='fireaxe'){R(x,y-14,1,16,'#8a5a2a');R(x+(d>0?1:-5),y-15,5,5,'#c02020');R(x+(d>0?5:-6),y-14,1,4,'#e8e8f0');return}
 if(it==='sword'){R(x,y-16,1,14,'#d8dce4');R(x,y-16,1,1,'#ffffff');R(x-1,y-2,3,1,'#c8a040');R(x,y-1,1,3,'#5a3a1a');return}
 return _dh(it,x,y,d)}}

/* ---- the moves ---- */
const axW=ms=>wait(TEST?0:ms);
/* tell motion.js the rig already animated this, so it doesn't play its own fall */
function axSnap(a){if(!a)return;a._pose=(a.dead||a.pose==='lie')?'lie':(a.pose||null);a._fall=null;a._tr=null;a._trK=null}
async function axImpact(id,dir,o){o=o||{};const a=A[id];if(!a)return;const f=ax(id);
 if(!TEST){HITSTOP=o.stop||.09;f.white=1;tw(f,{white:0},140);
  if(typeof CAM!=='undefined'){CAM.x=a.x;CAM.y=a.y-20;CAM.z=Math.max(CAM.z,1.08);setTimeout(()=>tw(CAM,{z:1},260),120)}}
 (o.sfx||SFX.punch)();shake(o.shake||.8);a.ex=o.ex||'hurt';a.hurt=Math.min(3,(a.hurt||0)+1);
 if(o.blood!==0)blood(a.x+dir*2,a.y-(o.hy||24),o.blood||14,dir,o.spd||90,a.y+2);
 if(o.teeth)axGibs(a.x,a.y-22,o.teeth,dir,'tooth');
 if(o.gibs)axGibs(a.x,a.y-(o.hy||20),o.gibs,dir);
 const kb=o.kb==null?10:o.kb;
 await Promise.all([tw(a,{x:axClamp(a.x+dir*kb,0)},TEST?0:170,'out'),axTw(id,{rot:dir*.28,sx:.92,sy:1.06},90).then(()=>axTw(id,{rot:0,sx:1,sy:1},260,'out'))]);
 for(let i=0;i<5;i++)parts.push({x:a.x+rand(-5,5),y:a.y,vx:rand(-26,26)-dir*10,vy:rand(-22,-6),s:1,c:'#b8b0a0',life:.4})}
async function axLunge(att,def,o){o=o||{};const p=A[att],q=A[def];if(!p||!q)return;const d=q.x>p.x?1:-1;face(att,d);const f=ax(att);
 /* wind-up */
 pose(att,o.wind||'crouch');await axTw(att,{rot:-d*.14,sx:1.1,sy:.9},TEST?0:150,'out');await axW(o.hold||60);
 /* the dash: smear, stretch, lean in */
 f.trailOn=1;pose(att,o.pose||'punch');if(o.pose==='stab'||o.pose==='overhead'||o.pose==='slam')A[att].punchT=T+.25;
 await Promise.all([tw(p,{x:q.x-d*(o.reach||11)},TEST?0:(o.ms||110),'in'),axTw(att,{rot:d*.18,sx:.88,sy:1.12},o.ms||110)]);
 f.trailOn=0;if(o.slash)axSlash(q.x-d*2,q.y-22,d,o.slash);
 await axImpact(def,d,o.hit||{});
 await axTw(att,{rot:0,sx:1,sy:1},TEST?0:200,'out');if(!o.keepPose)pose(att,null)}
async function axStagger(id,dir){const a=A[id];if(!a)return;const f=ax(id);a.ex='hurt';
 for(const r of[.3,-.18,.1,0]){await Promise.all([axTw(id,{rot:dir*r},TEST?0:120),tw(a,{x:a.x+dir*3},TEST?0:120)])}}
/* keep bodies on screen: a body lying in direction d needs ~28px of floor that way */
function axClamp(x,d){const W=(typeof ROOMS!=='undefined'&&ROOMS[ROOM]&&ROOMS[ROOM].w)||320;return Math.max(d<0?34:12,Math.min(W-(d>0?34:12),x))}
async function axDown(id,dir,o){o=o||{};const a=A[id];if(!a)return;const f=ax(id);a.ex=o.ex||'hurt';
 a.dir=-dir;pose(id,null);
 if(!TEST){slowmo(o.slow||.45);if(typeof camZoom==='function'&&o.zoom)camZoom(a.x+dir*14,a.y-14,o.zoom,260)}
 /* up and over, rotating about the feet */
 const x0=a.x,air=o.air==null?12:o.air,far=o.far==null?22:o.far;
 await Promise.all([tw(a,{x:axClamp(x0+dir*far,dir)},TEST?0:420,'out'),tw(a,{z:air},TEST?0:200,'out').then(()=>tw(a,{z:0},TEST?0:220,'in')),axTw(id,{rot:dir*Math.PI/2*1.08},420,'in')]);
 /* the floor */
 (SFX.thud||SFX.punch)();shake(o.shake||1.2);if(!TEST)HITSTOP=.08;
 for(let i=0;i<12;i++)parts.push({x:a.x+dir*rand(0,26),y:a.y-1,vx:rand(-30,30),vy:rand(-20,-4),s:1,c:'rgba(200,190,170,.7)',life:.7});
 if(o.blood)blood(a.x+dir*24,a.y-4,o.blood,dir,50,a.y+2);
 await Promise.all([tw(a,{z:3},TEST?0:90,'out').then(()=>tw(a,{z:0},TEST?0:90,'in')),axTw(id,{rot:dir*Math.PI/2*.94},90).then(()=>axTw(id,{rot:dir*Math.PI/2},110))]);
 a.pose='lie';f.rot=0;axSnap(a);slowmo(1);if(!TEST&&o.zoom&&typeof camZoom==='function')camZoom();
 await axW(o.rest||250)}
async function axUp(id,o){o=o||{};const a=A[id];if(!a)return;const f=ax(id);const dir=a.dir>0?-1:1;
 /* back to an upright body tilted flat, then push up through a kneel */
 a.pose=null;f.rot=dir*Math.PI/2;axSnap(a);
 await axTw(id,{rot:dir*1.1},TEST?0:260,'out');pose(id,'crawl');await axW(160);
 pose(id,'kneel');await axTw(id,{rot:dir*.25},TEST?0:240,'out');a.ex='hurt';
 if(o.spit!==0){await axW(200);blood(a.x-a.dir*4,a.y-14,6,-a.dir,30,a.y+2);(SFX.spit||SFX.punch)()}
 await axW(o.beat||220);pose(id,null);
 await Promise.all([axTw(id,{rot:0,sx:1.06,sy:.9},TEST?0:120),tw(a,{z:2},TEST?0:120,'out')]);
 await Promise.all([axTw(id,{sx:1,sy:1},TEST?0:160,'out'),tw(a,{z:0},TEST?0:160,'in')]);
 if(o.wipe!==0){pose(id,'reach');await axW(260);pose(id,null)}
 a.ex=o.ex||'angry'}
async function axDie(id,o){o=o||{};const a=A[id];if(!a)return;const f=ax(id);const d=a.dir||1;
 a.ex='hurt';pose(id,'choke');
 for(let i=0;i<4;i++){await axTw(id,{ox:(i%2?-1:1)},TEST?0:70);blood(a.x+d*2,a.y-22,4,d,30,a.y+2)}
 f.ox=0;pose(id,'kneel');(SFX.thud||SFX.punch)();await axTw(id,{rot:d*.12,sy:.96},TEST?0:200,'out');
 blood(a.x+d*3,a.y-16,10,d,20,a.y+2);await axW(o.beat||500);
 /* face first */
 await axTw(id,{rot:d*Math.PI/2},TEST?0:380,'in');(SFX.thud||SFX.punch)();shake(.9);
 a.dir=-d;f.rot=0;f.sy=1;
 kill(id,o.type||'lie',{pool:0,bleed:o.bleed||4,spray:o.spray||0});axSnap(a);
 if(P.set.gore&&!TEST){a.pool=0;tw(a,{pool:o.pool||40},1800,'out')}else a.pool=o.pool||40}
async function axShoot(id,tx,ty,o){o=o||{};const a=A[id];if(!a)return;const d=tx>a.x?1:-1;face(id,d);hold(id,'flaregun');pose(id,'point');
 await axW(o.aim||300);
 const hx=a.x+d*13,hy=a.y-24;
 SFX.bang?SFX.bang():(SFX.crunch&&SFX.crunch());shake(1.4);if(!TEST){flash('#ffb040',.35);HITSTOP=.05}
 await Promise.all([axTw(id,{rot:-d*.16,ox:-d*2},TEST?0:70).then(()=>axTw(id,{rot:0,ox:0},TEST?0:260,'out'))]);
 for(let i=0;i<8;i++)parts.push({x:hx,y:hy,vx:d*rand(30,90),vy:rand(-30,30),s:1,c:i%2?'#fff0a0':'#ff8030',life:.25});
 const fl=prop({t:'fire',x:hx,y:hy,n:3,w:4,t0:T});
 const dist=Math.abs(tx-hx),ms=TEST?0:Math.max(160,dist*3.2);
 const trail=setInterval(()=>{if(TEST)return;parts.push({x:fl.x,y:fl.y,vx:rand(-6,6),vy:rand(-14,-2),s:1,c:Math.random()<.5?'#ff9030':'#c8c0c0',life:.6})},16);
 await Promise.all([tw(fl,{x:tx},ms),tw(fl,{y:ty},ms)]);clearInterval(trail);
 SFX.crunch&&SFX.crunch();shake(1.6);flash('#ff6020',.4);
 for(let i=0;i<24;i++)parts.push({x:tx,y:ty,vx:rand(-60,60),vy:rand(-70,10),s:1,c:['#fff0a0','#ffb040','#ff5010'][i%3],life:.8});
 if(!o.keepFire)removeProp(fl);else{fl.n=8;fl.w=18;fl.y=o.floorY||fl.y}
 pose(id,null);if(!o.keep)hold(id,null);return fl}
function removeProp(p){const i=props.indexOf(p);if(i>=0)props.splice(i,1)}
function axSlash(x,y,dir,r){AXP.slashes.push({x,y,dir,r:r||12,t0:T});SFX.swish?SFX.swish():SFX.punch&&SFX.punch()}
function axGibs(x,y,n,dir,kind){if(!P.set.gore)n=Math.ceil(n/3);for(let i=0;i<n;i++)AXP.gibs.push({room:ROOM,x:x+rand(-3,3),y:y+rand(-3,3),vx:(dir||rand(-1,1))*rand(20,90),vy:rand(-120,-40),rot:rand(0,6),vr:rand(-12,12),fy:y+rand(18,32),k:kind||['meat','meat','bone','chunk'][i%4]})}
async function axKnifeTo(att,def,o){o=o||{};return axLunge(att,def,Object.assign({pose:'stab',slash:12,hit:{blood:22,kb:6,gibs:2}},o))}
window.axLunge=axLunge;window.axImpact=axImpact;window.axDown=axDown;window.axUp=axUp;window.axDie=axDie;window.axShoot=axShoot;window.axSlash=axSlash;window.axGibs=axGibs;window.axStagger=axStagger;window.axKnifeTo=axKnifeTo;window.removeProp=removeProp;

/* =====================================================================
   THE OTHER MISS — her real shape. A prop: {t:'othermiss',x,y,dir,
   state:'idle'|'reach'|'lunge'|'hurt'|'burn'|'dead', jaw:0-1, arm:0-1,
   tall:0-1 (unfolding), burn:0-1, hp}
   ===================================================================== */
function drawOtherMiss(p){
 if(!TEST&&!p._ol){p._ol=1;g.save();g.filter='brightness(0)';g.globalAlpha=.85;for(const [ox,oy] of[[-1,0],[1,0],[0,-1],[0,1]]){g.save();g.translate(ox,oy);try{drawOtherMiss(p)}finally{g.restore()}}g.restore();p._ol=0}
 drawOMBody(p)}
/* a thick pixel line */
function omSeg(x1,y1,x2,y2,w,c){const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));for(let i=0;i<=n;i++){const q=i/n;R(Math.round(x1+(x2-x1)*q-w/2),Math.round(y1+(y2-y1)*q-w/2),w,w,c)}}
/* her head on its own (the crawl uses it too) */
function omHead(nkX,nkY,d,jaw,rot){const t=T,SK='#cfc6b4',SKD='#8e8576',SKL='#e6dfd0';
 g.save();g.translate(nkX,nkY);g.rotate(rot);
 const hx=-6,hy=-15;
 /* hair: the bun, strands hanging over the face */
 const HR='#6a6662',HRD='#3a3836';[[4,-7],[8,-6],[10,-5],[10,-4],[8,-3],[12,-2],[12,-1]].forEach(([w,o])=>R(hx+6-w/2,hy+o,w,1,HR));R(hx+3,hy-6,3,1,'#8a8682');R(hx+7,hy-4,3,1,HRD);
 R(hx,hy,12,15,SK);R(hx,hy,12,3,HR);R(d>0?hx:hx+9,hy,3,15,SKD);R(d>0?hx+10:hx,hy+3,2,8,SKL);
 for(let i=0;i<4;i++){const sw=Math.sin(t*1.4+i)*1.5;for(let k=0;k<6+i*3;k++)R(Math.round(hx+1+i*3+sw*k/10),hy+2+k,1,1,HRD)}
 /* eyes: deep sockets, pinprick pupils, one a pixel low */
 R(hx+2,hy+5,3,3,'#0a0606');R(hx+7,hy+6,3,3,'#0a0606');
 const blink=Math.sin(t*5)>.6;R(hx+3+(d>0?1:0),hy+6,1,1,blink?'#ff2a1a':'#f0e8d8');R(hx+8+(d>0?1:0),hy+7,1,1,blink?'#ff2a1a':'#f0e8d8');
 /* the smile: a thin line, far too wide, corners pulled up into the cheeks; it opens down */
 const jh=Math.round(jaw*18);
 R(hx-1,hy+11,14,1,'#2a0608');R(hx-2,hy+9,1,2,'#2a0608');R(hx+13,hy+9,1,2,'#2a0608');
 if(jh>0){R(hx+1,hy+12,10,jh,'#140204');for(let i=0;i<5;i++){R(hx+1+i*2,hy+12,1,2+(i%2),'#efe6d4');R(hx+1+i*2,hy+10+jh,1,2+((i+1)%2),'#efe6d4')}
  R(hx,hy+12+jh,12,3,SK);R(hx,hy+12,1,jh,SKD);R(hx+11,hy+12,1,jh,SK);
  if(jaw>.4){g.globalAlpha=.8;R(hx+5,hy+14+jh,2,3+Math.sin(t*4)*2,'#7a0a12');g.globalAlpha=1}}
 else R(hx+1,hy+12,10,3,SK);
 /* lipstick, the tell */
 R(hx+3,hy+11,6,1,'#a01020');
 g.restore();
}
window.omHead=omHead;
function drawOMBody(p){
 const x=Math.round(p.x),y=Math.round(p.y),d=p.dir||-1,t=T,tall=p.tall==null?1:p.tall,jaw=p.jaw||0,arm=p.arm||0,burn=p.burn||0;
 const H_=Math.round(30+50*tall),br=Math.sin(t*1.6)*1.2;
 /* a twitch every few seconds: the head snaps a few degrees and back */
 const tw_=Math.sin(t*.9)>.96?Math.sin(t*60)*.25:0;
 if(p.white>0){g.save();g.filter='brightness('+(1+p.white*3)+')'}
 const SK='#cfc6b4',SKD='#8e8576',SKL='#e6dfd0',CA='#5e4e5c',CAD='#2e2430',CAL='#7e6a7a',ST='#16121a';
 /* shadow */
 g.globalAlpha=.4;R(x-16,y,32,2,'#000');g.globalAlpha=1;
 /* legs: long, knees bending BACKWARDS, toes too long */
 const hipY=y-Math.round(H_*.44),kneeY=y-Math.round(H_*.22);
 for(const [lx,ph] of[[-3,0],[3,1.7]]){const sh=Math.sin(t*1.4+ph)*.8;
  const hx_=x+lx,kx=x+lx-d*7,ax_=x+lx+d*1+sh;
  omSeg(hx_,hipY,kx,kneeY,3,ST);omSeg(kx,kneeY,ax_,y-3,2,ST);omSeg(hx_+d,hipY,kx+d,kneeY,1,'#2c2634');
  omSeg(ax_,y-2,ax_+d*7,y,2,ST);R(ax_+d*7,y-1,1,1,'#3a3040')}
 /* skirt: a torn wedge */
 const swy=Math.round(Math.sin(t*1.2)*1);
 for(let i=0;i<8;i++){const w=10+i;R(x-w/2+swy,hipY-6+i,w,1,i<2?'#2a2430':'#1e1a24')}
 for(let i=0;i<6;i++)R(x-9+i*3+swy,hipY+2+((i*7)%3),2,2+(i%2),'#1e1a24');
 /* torso: hunched, the spine curves forward over you */
 const top=y-H_,shY=top+14+Math.round(br),lean=Math.round(d*9*tall);
 const sx0=x+swy,sxS=x+lean;
 for(let yy=hipY-6;yy>=shY;yy--){const q=(hipY-6-yy)/Math.max(1,hipY-6-shY),cx=Math.round(sx0+(sxS-sx0)*q*q),w=Math.round(8+q*7);
  R(cx-w/2,yy,w,1,CA);R(d>0?cx-w/2:cx+w/2-2,yy,2,1,CAD);R(d>0?cx+w/2-2:cx-w/2,yy,1,1,CAL)}
 /* tears in the cardigan: dark holes with ribs in them */
 const mid=Math.round((hipY-6+shY)/2),mx=Math.round(sx0+(sxS-sx0)*.3);
 R(mx-3,mid-5,6,9,'#120a0e');for(let i=0;i<4;i++)R(mx-3,mid-4+i*2,5,1,'#b8ab98');R(mx+d*3,mid+2,2,3,'#120a0e');
 /* the hump of the shoulders, pearls */
 R(sxS-8,shY-1,16,3,CA);R(sxS-8,shY-1,16,1,CAL);
 for(let i=0;i<6;i++)R(sxS-4+i*1.5+d,shY+2+Math.abs(i-2.5)*.8,1,1,'#e8e2d4');
 /* neck: too long, forward */
 const nkX=sxS+d*4,nkY=shY-10;omSeg(sxS+d,shY,nkX,nkY,3,SKD);omSeg(sxS+d*1.5,shY,nkX+d*.5,nkY,1,SK);
 /* arms: thin, to the knees; reaching = straight out at you */
 const armL=(side,ph)=>{if(p.stumps){const ax=sxS+side*6;R(ax-1,shY,3,7,CA);R(ax-1,shY+7,3,2,'#7a0a0a');if(Math.sin(t*9+side)>0)R(ax,shY+9+((t*20)%7|0),1,2,'#b00808');return}
  const ax=sxS+side*6,ay=shY+1,sw=Math.sin(t*1.3+ph)*1.5;
  const ex=ax+d*(2+arm*12)+sw*.5,ey=ay+Math.round(14-arm*12);
  const hx2=ax+d*(3+arm*30)+sw,hy2=ay+Math.round(30-arm*28);
  omSeg(ax,ay,ex,ey,3,side*d<0?CAD:CA);omSeg(ex,ey,hx2,hy2,2,side*d<0?SKD:SK);
  /* long fingers, curling */
  for(let f=0;f<4;f++){const fa=(arm>.5?0:1.3)+(f-1.5)*.22+Math.sin(t*2+f)*.06;const L=7+(f===1||f===2?2:0);
   const fx=hx2+d*Math.cos(fa)*L*(arm>.5?1:.35),fy=hy2+Math.sin(fa)*L;omSeg(hx2,hy2,fx,fy,1,SKL);R(Math.round(fx),Math.round(fy),1,1,'#3a1010')}};
 armL(-1,0);armL(1,1.6);
 /* the head: tilted, a face a size too small, smiling */
 omHead(nkX,nkY,d,jaw,d*(.22+tw_)+Math.sin(t*.7)*.05);
 /* blood down the front when she's fed */
 if(p.fed){for(let i=0;i<p.fed*12;i++)R(sxS-3+(i*3)%7+d,shY+2+i*2,2,2,i%3?'#7a0a12':'#a01018')}
 /* burning */
 if(burn>0){for(let i=0;i<Math.round(burn*7);i++){const fx=sxS-8+i*3,fy=top+16+((i*13)%(H_-18));for(let k=0;k<8;k++){const q=k/8;R(fx+Math.sin(t*12+i+k)*2,fy-q*10,Math.max(1,3-q*3),2,['#fff0a0','#ffb030','#ff5010','#8a1008'][Math.min(3,(q*4)|0)])}}
  g.globalAlpha=burn*.4;R(sxS-10,top,20,H_,'#1a0804');g.globalAlpha=1}
 if(p.white>0)g.restore()}
window.drawOtherMiss=drawOtherMiss;
/* her movement helpers */
async function omLunge(p,tx){const x0=p.x;p.arm=0;await tw(p,{arm:1,jaw:.7},TEST?0:280,'out');SFX.sting&&SFX.sting();await tw(p,{x:tx},TEST?0:160,'in');shake(1);await wait(TEST?0:200);await tw(p,{x:x0,arm:.2,jaw:.3},TEST?0:420,'out')}
async function omHit(p,dir,o){o=o||{};if(!TEST){p.white=1;tw(p,{white:0},160);HITSTOP=.1}(o.sfx||SFX.crunch||SFX.punch)();shake(o.shake||1.2);blood(p.x,p.y-60,o.blood||24,dir,110,p.y+2);if(o.gibs)axGibs(p.x,p.y-56,o.gibs,dir);await tw(p,{x:p.x+dir*(o.kb||8)},TEST?0:180,'out')}
window.omLunge=omLunge;window.omHit=omHit;

/* ---- fire, redone: layered tongues with a glow and embers instead of flat bars ---- */
{const _dp=drawProp;drawProp=function(p){
 if(p.t!=='fire'||!window.FRKIT)return _dp(p);
 if(p.follow){const f=A[p.follow];if(!f||!f.vis||f.dead)return;p.x=f.x+(p.dx||0)*f.dir;p.y=f.y+(p.layer||0);p.oy=p.dy||0}
 const K=FRKIT,n=p.n||5,bg=p.big?2:1,x=Math.round(p.x),y=Math.round(p.y+(p.oy||0)),w=n*4,sd=(p.t0||0)*7.3+x*.37;
 K.glow(x,y-6*bg,w*1.4+10,'#ff7a20',.55,.7);
 const k=Math.max(2,Math.round(n/2));
 for(let i=0;i<k;i++){const fx=x-w/2+(i+.5)*w/k,h=(10+((i*7)%5)+Math.sin(T*5+sd+i)*2)*bg*(i%2?.8:1.1);K.flame(fx,y,h,w/k*1.9,sd+i*2.3)}
 K.embers(sd,Math.min(8,n),x-w/2,y-6,w,22*bg,.35)}}
