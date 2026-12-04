'use strict';
/* =====================================================================
   HIGHSCHOOL — REPAINT (remaster art, not filters)
   The rooms you spend the most time in are painted again, by hand, with
   more care: real ceilings and light fittings, light pooling down the
   walls, panelled wainscot, floors drawn in perspective and polished so
   the doors and lamps reflect in them, and more life on the walls.
   Smooth light, clean pixels: no noise, no grain.
   ===================================================================== */
(function(){
/* colour helpers */
const hx=c=>{c=c.replace('#','');if(c.length===3)c=c.split('').map(x=>x+x).join('');return[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]};
const toHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const shade=(c,k)=>{const a=hx(c);return toHex(a.map(v=>k>=0?v+(255-v)*k:v*(1+k)))};
const mix=(c1,c2,k)=>{const a=hx(c1),b=hx(c2);return toHex(a.map((v,i)=>v+(b[i]-v)*k))};
window.RP={shade,mix};

/* light from above: soft pools down a wall, one per lamp */
function wallLight(xs,y0,y1,strength){
 for(const lx of xs){const gr=g.createRadialGradient(lx,y0,2,lx,y0,(y1-y0)*1.1);gr.addColorStop(0,'rgba(255,250,232,'+strength+')');gr.addColorStop(.55,'rgba(255,248,228,'+strength*.35+')');gr.addColorStop(1,'rgba(255,248,228,0)');
  g.fillStyle=gr;g.fillRect(lx-(y1-y0)*1.1,y0,(y1-y0)*2.2,y1-y0)}
}
/* a floor in perspective, checker tiles, vanishing toward the middle of the room */
function perspFloor(y0,y1,cA,cB,opt){
 opt=opt||{};const vx=opt.vx||W/2,vy=opt.vy||y0-70,rows=opt.rows||7,cw=opt.cw||44;
 const Y=i=>y0+(y1-y0)*Math.pow(i/rows,1.45);
 const X=(x0,y)=>vx+(x0-vx)*((y-vy)/(y1-vy));
 for(let r=0;r<rows;r++){const ya=Y(r),yb=Y(r+1);
  for(let c=-12;c<20;c++){const xa=c*cw,xb=xa+cw;
   g.fillStyle=((r+c)&1)?cA:cB;g.beginPath();g.moveTo(Math.round(X(xa,ya)),Math.round(ya));g.lineTo(Math.round(X(xb,ya)),Math.round(ya));g.lineTo(Math.round(X(xb,yb)),Math.round(yb));g.lineTo(Math.round(X(xa,yb)),Math.round(yb));g.closePath();g.fill()}
  /* grout */
  R(0,Math.round(ya),W,1,'rgba(0,0,0,.07)')}
 /* depth: darker at the wall, lit nearer the viewer */
 let gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'rgba(20,16,30,.32)');gr.addColorStop(.25,'rgba(20,16,30,.08)');gr.addColorStop(1,'rgba(255,255,255,.06)');g.fillStyle=gr;g.fillRect(0,y0,W,y1-y0);
}
/* polish: a soft vertical streak on the floor under something bright or coloured */
function floorStreak(x,w,y0,len,col,a){
 const gr=g.createLinearGradient(0,y0,0,y0+len);gr.addColorStop(0,col.replace('A',a));gr.addColorStop(1,col.replace('A',0));
 g.fillStyle=gr;g.fillRect(Math.round(x-w/2),y0,Math.round(w),len);
 g.fillStyle=(()=>{const g2=g.createLinearGradient(0,y0,0,y0+len*.6);g2.addColorStop(0,col.replace('A',a*.8));g2.addColorStop(1,col.replace('A',0));return g2})();g.fillRect(Math.round(x-w/4),y0,Math.round(w/2),Math.round(len*.6));
}
function clock(cx,cy,r){
 g.fillStyle='#2a2a32';g.beginPath();g.arc(cx,cy,r+1,0,7);g.fill();g.fillStyle='#f6f2e6';g.beginPath();g.arc(cx,cy,r,0,7);g.fill();
 for(let i=0;i<12;i++){const a=i/12*6.283;R(cx+Math.cos(a)*(r-1.5),cy+Math.sin(a)*(r-1.5),1,1,'#5a5a66')}
 R(cx,cy-r+2,1,r-2,'#1a1a22');R(cx,cy,r-3,1,'#1a1a22');R(cx,cy,1,1,'#c02020');
 g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(cx-r*.35,cy-r*.35,r*.35,0,7);g.fill();
}
function fireAlarm(x,y){R(x,y,6,8,'#c8202a');R(x,y,6,1,'#f05a5a');R(x+1,y+2,4,3,'#f4f0e6');R(x+2,y+3,2,1,'#c8202a');R(x+5,y+1,1,7,'rgba(0,0,0,.3)')}
function exitSign(cx,y){R(cx-9,y,18,7,'#1a1a1a');R(cx-8,y+1,16,5,'#2ab05a');px('EXIT',cx-7,y+1,'#eaffea');g.fillStyle='rgba(60,255,140,.12)';g.fillRect(cx-14,y-3,28,13)}

/* ---------- the six hallways ---------- */
if(typeof paintHall==='function'&&typeof HTHEME!=='undefined'){
 const _hpDoor=hpDoor;
 /* doors get panels, grain, a kick plate that catches light, glass with a glint */
 hpDoor=function(d,T_){_hpDoor(d,T_);const x=d.x,dc=T_.door;
  for(let i=0;i<7;i++)R(x+3+((i*5)%12),40+i*9,1,6+(i%3)*3,shade(dc,-.12));
  R(x+2,64,12,26,shade(dc,.05));R(x+2,64,12,1,shade(dc,.25));R(x+2,64,1,26,shade(dc,.15));R(x+13,64,1,26,shade(dc,-.25));R(x+2,89,12,1,shade(dc,-.25));
  R(x-14,64,12,26,shade(dc,.05));R(x-14,64,12,1,shade(dc,.25));R(x-14,64,1,26,shade(dc,.15));R(x-3,64,1,26,shade(dc,-.25));R(x-14,89,12,1,shade(dc,-.25));
  g.globalAlpha=.55;R(x-9,43,2,1,'#fff');R(x-10,44,2,1,'#fff');R(x-11,45,2,1,'#fff');R(x-6,43,1,1,'#fff');g.globalAlpha=1;
  R(x-15,95,30,1,'#f4f4fa');R(x-6,97,8,1,'rgba(255,255,255,.5)');
  R(x+7,69,6,1,'#f0e0a0');R(x+7,70,1,3,'#b09040')};
 paintHall=function(room){
  const T_=HTHEME[room],w=WORLD[room];
  const lamps=[42,122,202,282];
  /* ceiling: tiles, a crown moulding, recessed light panels */
  R(0,0,W,10,shade(T_.wall,-.5));for(let x=0;x<W;x+=20)R(x,0,1,10,'rgba(0,0,0,.18)');R(0,5,W,1,'rgba(0,0,0,.12)');
  R(0,10,W,2,T_.trim);R(0,10,W,1,shade(T_.trim,.3));R(0,12,W,1,'rgba(0,0,0,.25)');
  /* wall */
  R(0,13,W,99,T_.wall);
  for(let y=13,row=0;y<52;y+=4,row++)for(let x=(row&1)?-6:0;x<W;x+=12){const v=hsh(x*13+y*7+room.length);const bc=v<.2?shade(T_.brick,-.04):v>.85?shade(T_.brick,.05):T_.brick;R(x,y,11,3,bc);R(x,y,11,1,'rgba(255,255,255,.12)')}
  wallLight(lamps,10,112,.34);
  /* chair rail + wainscot in raised panels */
  R(0,52,W,3,T_.band);R(0,52,W,1,shade(T_.band,.3));R(0,55,W,1,'rgba(0,0,0,.25)');
  R(0,56,W,48,T_.wain);
  for(let x=4;x<W;x+=40){R(x,60,34,40,shade(T_.wain,.04));R(x,60,34,1,shade(T_.wain,.25));R(x,60,1,40,shade(T_.wain,.15));R(x+33,60,1,40,shade(T_.wain,-.15));R(x,99,34,1,shade(T_.wain,-.18))}
  {const gr=g.createLinearGradient(0,56,0,104);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,8,20,.14)');g.fillStyle=gr;g.fillRect(0,56,W,48)}
  /* baseboard */
  R(0,104,W,5,T_.trim);R(0,104,W,1,shade(T_.trim,.35));R(0,108,W,1,shade(T_.trim,-.35));
  /* polished floor in perspective */
  perspFloor(109,H,T_.floorA,T_.floorB,{rows:7,cw:40});
  R(0,109,W,3,'rgba(10,8,20,.28)');
  /* features between the doors, then the doors */
  const gx=hpGaps(w.doors.filter(d=>!d.front));
  HPFEAT[T_.feat](gx,T_,room);
  for(const d of w.doors){if(d.front)continue;if(d.stairs){hpStairs(d,T_)}else hpDoor(d,T_)}
  /* little things on the wall: a clock, fire alarms */
  const wide=gx.filter(([a,b])=>b-a>=30);if(wide[0]){const [a,b]=wide[0];clock((a+b)/2|0,20,6)}
  for(const [a,b] of gx)if(b-a>=10&&b-a<20)fireAlarm(((a+b)/2|0)-3,40);
  /* lamps, glowing */
  for(const lx of lamps){R(lx-22,2,44,6,'#c8ccd0');R(lx-21,3,42,4,'#f8fbff');R(lx-21,3,42,1,'#ffffff');g.fillStyle='rgba(255,252,236,.25)';g.fillRect(lx-26,8,52,4)}
  /* reflections in the polish: lamps (warm white), doors (their wood) */
  for(const lx of lamps)floorStreak(lx,30,112,46,'rgba(255,252,240,A)',.16);
  for(const d of w.doors){if(d.front)continue;floorStreak(d.x,30,110,34,'rgba('+hx(d.stairs?'#6a7a6a':T_.door).join(',')+',A)',.22)}
 };
}

/* ---------- other rooms: paint over the old art in the same spirit ---------- */
const MORE={};window.RP_ROOMS=new Set(['gym',...(typeof HTHEME!=='undefined'?Object.keys(HTHEME):[])]);
/* cafeteria: lit tile wall, pendant lamps, a perspective floor */
MORE.canteen=function(){
 for(const lx of[60,160,260]){R(lx,0,1,8,'#3a3a44');R(lx-8,8,17,4,'#2a3a4a');R(lx-6,12,13,1,'#fff6d8');floorStreak(lx,34,115,46,'rgba(255,248,226,A)',.16)}
 wallLight([60,160,260],10,110,.22);
};
/* gym: warm boards in perspective, a centre circle, the light from the high windows on the floor */
MORE.gym=function(){
 const y0=112;g.save();g.beginPath();g.rect(0,y0,W,H-y0);g.clip();
 const vx=W/2,vy=y0-80,X=(x0,y)=>vx+(x0-vx)*((y-vy)/(H-vy));
 R(0,y0,W,H-y0,'#c8945a');
 for(let c=-30;c<40;c++){const x0=c*12;g.fillStyle=(c&1)?'#c08a52':'#cc985e';g.beginPath();g.moveTo(X(x0,y0),y0);g.lineTo(X(x0+12,y0),y0);g.lineTo(X(x0+12,H),H);g.lineTo(X(x0,H),H);g.closePath();g.fill();
  g.strokeStyle='rgba(90,50,20,.25)';g.lineWidth=1;g.beginPath();g.moveTo(X(x0,y0),y0);g.lineTo(X(x0,H),H);g.stroke()}
 for(let i=0;i<40;i++){const x0=(hsh(i*3)*W*2-W/2),y=y0+4+hsh(i*7)*(H-y0-6);R(X(x0,y),y,2,1,'rgba(90,50,20,.22)')}
 /* court lines */
 g.strokeStyle='rgba(200,40,40,.85)';g.lineWidth=1.2;g.beginPath();g.ellipse(W/2,146,34,10,0,0,7);g.stroke();
 g.strokeStyle='rgba(30,70,170,.8)';g.beginPath();g.moveTo(0,128);g.lineTo(W,128);g.stroke();
 g.strokeStyle='rgba(200,40,40,.8)';g.beginPath();g.moveTo(W/2,y0);g.lineTo(W/2,H);g.stroke();
 /* varnish shine + depth */
 const gr=g.createLinearGradient(0,y0,0,H);gr.addColorStop(0,'rgba(40,20,10,.3)');gr.addColorStop(.3,'rgba(255,230,190,.05)');gr.addColorStop(1,'rgba(255,240,210,.12)');g.fillStyle=gr;g.fillRect(0,y0,W,H-y0);
 for(const lx of[40,110,210,280])floorStreak(lx,26,y0+2,50,'rgba(255,246,220,A)',.2);
 g.restore();R(0,y0,W,2,'rgba(30,16,8,.4)');
};
/* library: a warm reading lamp glow, a patterned rug, polished boards near the wall */
MORE.library=function(){
 wallLight([70,250],6,110,.16);
 for(const lx of[120,200]){g.fillStyle='rgba(255,210,140,.18)';g.beginPath();g.ellipse(lx,150,46,14,0,0,7);g.fill()}
};

/* run the extra paint as part of each room's background, cached once per room */
for(const r of Object.keys(MORE)){if(!ROOMS[r])continue;const old=ROOMS[r],_bg=old.bg;
 old.bg=function(){_bg.apply(this,arguments);if(typeof P!=='undefined'&&P.set&&P.set.v2Off)return;
  if(typeof guCache==='function')guCache('rp_'+r,'',()=>{MORE[r]()});else MORE[r]();
  if(r==='gym'){const b=(T*.1)%6;if(b<1){const x=-10+b*340;R(x,170,6,6,'#d8662a');R(x+2,170,1,6,'#3a1a10');R(x,172,6,1,'#3a1a10')}}}}
})();
