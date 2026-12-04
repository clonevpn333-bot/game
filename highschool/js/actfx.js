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
function drawOMBody(p){
 const x=Math.round(p.x),y=Math.round(p.y),d=p.dir||-1,t=T,b=Math.sin(t*2.2),tall=p.tall==null?1:p.tall,jaw=p.jaw||0,arm=p.arm||0,burn=p.burn||0;
 const H_=Math.round(36+40*tall),sway=Math.round(Math.sin(t*1.3)*2*tall);
 if(p.white>0){g.save();g.filter='brightness('+(1+p.white*3)+')'}
 /* shadow */
 g.globalAlpha=.35;R(x-14,y,28,2,'#000');g.globalAlpha=1;
 /* legs: too long, knees the wrong way */
 const kx=x+d*-4,ky=y-Math.round(H_*.32);
 const leg=(lx,ph)=>{const s=Math.sin(t*2+ph)*1;for(let i=0;i<10;i++){const k=i/10;R(Math.round(lx+(kx-lx)*k*1.4+s),Math.round(y-(y-ky)*k),2,Math.ceil((y-ky)/10)+1,'#2f2f3a')}R(lx-2,y-1,5,2,'#1a1418')};
 leg(x-4,0);leg(x+4,1.5);
 /* skirt and cardigan, torn; the body leans over you */
 const sy=ky-4,top=y-H_;
 R(x-8+sway,sy-6,16,10,'#2f2f3a');for(let i=0;i<5;i++)R(x-8+sway+i*3,sy+3+(i%2),2,2,'#2f2f3a');
 for(let i=0;i<(sy-6-(top+14));i++){const yy=sy-6-i,w=Math.round(12+4*Math.sin(i*.2)+b*.5);const sx_=x+sway+Math.round(d*i*.12*tall);R(sx_-w/2,yy,w,1,i%7===3?'#b07a8e':'#e3a9bd');if(i%5===0)R(sx_-w/2,yy,1,1,'#7a3a4e')}
 const nx=x+sway+Math.round(d*(sy-6-(top+14))*.12*tall);
 /* ribs showing through the tears, the pearls */
 for(let i=0;i<4;i++)R(nx-4,top+24+i*4,8,1,'#efd2bc');
 for(let i=0;i<7;i++)R(nx-5+i*1.6,top+14+Math.abs(i-3)*.6,1,1,'#f8f4ec');
 /* arms: they reach */
 const arml=(side)=>{const sx_=nx+side*7,sy2=top+18,ext=arm*30,ex=sx_+d*ext+side*(4-arm*3),ey=sy2+22-arm*16+Math.sin(t*3+side)*2;
  for(let k=0;k<=12;k++){const q=k/12;R(Math.round(sx_+(ex-sx_)*q),Math.round(sy2+(ey-sy2)*q+Math.sin(q*3.14)*4*(1-arm)),2,2,'#e3a9bd')}
  for(let f=0;f<4;f++){R(Math.round(ex+d*(2+f*0)),Math.round(ey-2+f*2),Math.round(4+arm*3)*1,1,'#efd2bc');R(Math.round(ex+d*(6+arm*3)),Math.round(ey-2+f*2),1,1,'#1a1010')}};
 if(p.stumps){for(const side of[-1,1]){const sx_=nx+side*7,sy2=top+18;R(sx_-1,sy2,3,6,'#e3a9bd');R(sx_-1,sy2+6,3,2,'#8a0a0a');if(Math.sin(t*9+side)>0)R(sx_,sy2+8+((t*20)%6|0),1,2,'#c01010')}}else{arml(-1);arml(1)}
 /* the head: bun, face that is still smiling while the jaw drops */
 const hx=nx+d*3,hy=top;
 R(hx-6,hy,12,14,'#efd2bc');R(hx-6,hy,12,4,'#3a2418');R(hx-4,hy-5,8,6,'#3a2418');R(hx-3,hy-4,6,1,'#5a3a28');
 R(hx-6,hy,3,14,'#d8b8a4');R(hx+3,hy+8,3,2,'#e8b0a8');
 for(let i=0;i<5;i++){const sw=Math.sin(t*1.7+i)*2;for(let k=0;k<8+i*2;k++)R(hx-6+i*3+Math.round(sw*k/12),hy+1+k,1,1,'#3a2418')}
 R(hx-4+d,hy+5,2,2,'#0a0404');R(hx+1+d,hy+5,2,2,'#0a0404');if(Math.sin(t*5)>.7){R(hx-4+d,hy+5,1,1,'#ff3020');R(hx+1+d,hy+5,1,1,'#ff3020')}
 const jh=Math.round(2+jaw*16);R(hx-4,hy+10,8,jh,'#3a0408');R(hx-4,hy+10,8,1,'#f8f4ec');for(let i=0;i<4;i++){R(hx-4+i*2,hy+10,1,2,'#f8f4ec');R(hx-4+i*2,hy+8+jh,1,2,'#f8f4ec')}
 R(hx-6,hy+8+jh+2,12,3,'#efd2bc');R(hx-5,hy+8,1,jh,'#efd2bc');R(hx+4,hy+8,1,jh,'#efd2bc');
 if(jaw>.4){g.globalAlpha=.7;R(hx-1,hy+10+jh,2,4+Math.sin(t*4)*2,'#8a0a14');g.globalAlpha=1}
 /* blood down the cardigan from the mouth */
 if(p.fed){for(let i=0;i<p.fed*10;i++)R(nx-3+(i*3)%7,top+16+i*2,2,2,'#8a0a14')}
 /* burning */
 if(burn>0){for(let i=0;i<Math.round(burn*7);i++){const fx=nx-8+i*3,fy=top+12+((i*13)%(H_-14));for(let k=0;k<8;k++){const q=k/8;R(fx+Math.sin(t*12+i+k)*2,fy-q*10,Math.max(1,3-q*3),2,['#fff0a0','#ffb030','#ff5010','#8a1008'][Math.min(3,(q*4)|0)])}}
  g.globalAlpha=burn*.4;R(nx-10,top,20,H_,'#1a0804');g.globalAlpha=1}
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
