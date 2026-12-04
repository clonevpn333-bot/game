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
  if(opt.hd){r2(0,ya,W,.5,'rgba(0,0,0,.14)');r2(0,ya+.5,W,.5,'rgba(255,255,255,.1)')}else R(0,Math.round(ya),W,1,'rgba(0,0,0,.07)')}
 if(opt.hd){g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=.5;g.beginPath();for(let c=-12;c<20;c++){const xa=c*cw;g.moveTo(X(xa,y0),y0);g.lineTo(X(xa,y1),y1)}g.stroke();
  g.strokeStyle='rgba(255,255,255,.07)';g.beginPath();for(let c=-12;c<20;c++){const xa=c*cw;g.moveTo(X(xa,y0)+.5,y0);g.lineTo(X(xa,y1)+.5,y1)}g.stroke()}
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
  /* casing bevel */
  r2(x-19,31,.5,77,shade(T_.trim,.35));r2(x-18.5,31,.5,77,shade(T_.trim,.15));r2(x+18.5,31,.5,77,shade(T_.trim,-.35));r2(x-19,31,38,.5,shade(T_.trim,.4));
  /* wood grain, fine */
  for(let i=0;i<14;i++){const gx_=x-16+i*2.4+(hsh(i+x)*1.2);r2(gx_,34,.5,73,'rgba(60,30,10,'+(.08+hsh(i*3+x)*.08)+')')}
  for(let i=0;i<5;i++)r2(x-14+hsh(i*7+x)*26,40+hsh(i*5+x)*50,2.5,.5,'rgba(60,30,10,.18)');
  /* two raised panels, half-pixel bevels */
  for(const px_ of[x-14,x+2]){r2(px_,64,12,26,shade(dc,.04));r2(px_,64,12,.5,shade(dc,.35));r2(px_,64,.5,26,shade(dc,.22));r2(px_+11.5,64,.5,26,shade(dc,-.3));r2(px_,89.5,12,.5,shade(dc,-.32));
   r2(px_+1.5,65.5,9,23,shade(dc,.08));r2(px_+1.5,65.5,9,.5,shade(dc,-.12));r2(px_+1.5,88,9,.5,shade(dc,.2))}
  /* wired safety glass with a glint */
  g.save();g.beginPath();g.rect(x-11,42,11,17);g.clip();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=.5;g.beginPath();for(let k=-20;k<20;k+=3){g.moveTo(x-11+k,42);g.lineTo(x-11+k+17,59);g.moveTo(x-11+k+17,42);g.lineTo(x-11+k,59)}g.stroke();
  const gg=g.createLinearGradient(x-11,42,x,59);gg.addColorStop(0,'rgba(255,255,255,.35)');gg.addColorStop(.3,'rgba(255,255,255,0)');gg.addColorStop(.6,'rgba(255,255,255,.12)');gg.addColorStop(.7,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(x-11,42,11,17);g.restore();
  /* brass lever handle */
  r2(x+8,68.5,2.5,6,'#7a6030');r2(x+8.5,69,1.5,5,'#c8a850');r2(x+7,70.5,7,1.5,'#d8b860');r2(x+7,70.5,7,.5,'#fff0b0');r2(x+8.5,73,1,.5,'#3a2a10');
  /* hinges */
  for(const hy of[40,70,98]){r2(x-17.5,hy,1.5,4,'#8a8a92');r2(x-17.5,hy,1.5,.5,'#d8d8e0')}
  /* brushed kick plate */
  for(let k=0;k<10;k++)r2(x-15,94.5+k,30,.5,k%2?'rgba(255,255,255,.12)':'rgba(0,0,0,.05)');r2(x-15,94,30,.5,'#ffffff');
 };
 /* lockers, in HD: vents, a handle that lifts, a number plate, a top cap, the odd dent */
 hpLockers=function(x0,x1,T_,seed){const w=11,c=T_.locker;
  r2(x0,54,x1-x0,2,T_.trim);r2(x0,54,x1-x0,.5,shade(T_.trim,.4));
  for(let x=x0;x+w<=x1;x+=w){const n=200+((x+seed)%97);
   r2(x,56,w-.5,50,c);r2(x+w-.5,56,.5,50,shade(c,-.55));
   r2(x,56,w-.5,.5,shade(c,.4));r2(x,56,.5,50,shade(c,.25));r2(x+w-1,56,.5,50,shade(c,-.25));
   for(let v=0;v<5;v++){r2(x+2,59+v*1.5,w-4.5,.5,shade(c,-.45));r2(x+2,59.5+v*1.5,w-4.5,.5,shade(c,.3))}
   r2(x+2,67,w-4.5,4,'#d8d8de');r2(x+2,67,w-4.5,.5,'#ffffff');px(String(n%100).padStart(2,'0'),x+2.5,67,'#3a3a48');
   r2(x+w-4,76,2,7,shade(c,-.4));r2(x+w-3.5,77,1,5,'#c8c8d0');r2(x+w-3.5,77,1,.5,'#ffffff');
   r2(x+1,100,w-2.5,.5,shade(c,-.3));r2(x+1,103,w-2.5,.5,shade(c,-.3));
   if(hsh(x*5+seed)>.7){g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.ellipse(x+4,88,2,1.2,0,0,7);g.fill();r2(x+3,87,2,.5,'rgba(255,255,255,.2)')}
   if(hsh(x*3+seed)>.75){const sc=['#e05a7a','#f0d050','#5ad0a0'][(x>>3)%3];r2(x+2,86,4,4,sc);r2(x+2,86,4,.5,'rgba(255,255,255,.4)')}
   if(hsh(x*7+seed)>.85){r2(x+1,90,w-3,8,'#f4f0e6');r2(x+2,92,w-5,.5,'#8a8a9a');r2(x+2,93.5,w-6,.5,'#8a8a9a');r2(x+1,90,1,.5,'rgba(240,235,200,.9)')}}
  r2(x0,105.5,x1-x0,.5,'rgba(0,0,0,.4)');
 };
 paintHall=function(room){
  const T_=HTHEME[room],w=WORLD[room];
  const lamps=[42,122,202,282];
  /* ===== HD: everything below uses half-pixels (r2) on the 640x360 canvas ===== */
  /* ceiling: acoustic tiles with fine seams, a crown moulding */
  R(0,0,W,10,shade(T_.wall,-.52));
  for(let x=0;x<W;x+=16)r2(x,0,.5,10,'rgba(0,0,0,.2)');r2(0,4.5,W,.5,'rgba(0,0,0,.16)');
  for(let x=0;x<W;x+=16)r2(x+.5,0,.5,10,'rgba(255,255,255,.05)');
  r2(0,9.5,W,.5,shade(T_.trim,.45));r2(0,10,W,1,T_.trim);r2(0,11,W,.5,shade(T_.trim,-.2));r2(0,11.5,W,.5,shade(T_.trim,.15));r2(0,12,W,.5,'rgba(0,0,0,.3)');
  /* wall: brick with crisp half-pixel mortar, each brick lit from above */
  R(0,12,W,100,shade(T_.brick,-.16));
  for(let y=12.5,row=0;y<52;y+=4,row++)for(let x=(row&1)?-6:0;x<W;x+=12){const v=hsh(x*13+y*7+room.length);
   const bc=v<.2?shade(T_.brick,-.05):v>.8?shade(T_.brick,.05):T_.brick;
   r2(x+.5,y,11,3.5,bc);r2(x+.5,y,11,.5,shade(bc,.22));r2(x+.5,y+3,11,.5,shade(bc,-.1));r2(x+.5,y,.5,3.5,shade(bc,.1))}
  wallLight(lamps,10,112,.34);
  /* chair rail: a rounded moulding */
  r2(0,51.5,W,.5,'rgba(0,0,0,.25)');r2(0,52,W,3,T_.band);r2(0,52,W,.5,shade(T_.band,.5));r2(0,52.5,W,.5,shade(T_.band,.25));r2(0,54,W,.5,shade(T_.band,-.25));r2(0,54.5,W,.5,shade(T_.band,-.45));r2(0,55,W,1,'rgba(0,0,0,.22)');
  /* wainscot: raised panels with a double bevel */
  R(0,56,W,48,T_.wain);
  for(let x=4;x<W;x+=40){
   r2(x,59,34,42,shade(T_.wain,-.06));r2(x,59,34,.5,shade(T_.wain,-.2));r2(x,59,.5,42,shade(T_.wain,-.15));r2(x,100.5,34,.5,shade(T_.wain,.25));r2(x+33.5,59,.5,42,shade(T_.wain,.2));
   r2(x+2,61,30,38,shade(T_.wain,.05));r2(x+2,61,30,.5,shade(T_.wain,.32));r2(x+2,61,.5,38,shade(T_.wain,.2));r2(x+2,98.5,30,.5,shade(T_.wain,-.22));r2(x+31.5,61,.5,38,shade(T_.wain,-.18));
   const gr=g.createLinearGradient(0,61,0,99);gr.addColorStop(0,'rgba(255,255,255,.06)');gr.addColorStop(1,'rgba(0,0,0,.06)');g.fillStyle=gr;g.fillRect(x+2.5,61.5,29,37)}
  {const gr=g.createLinearGradient(0,56,0,104);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,8,20,.14)');g.fillStyle=gr;g.fillRect(0,56,W,48)}
  /* baseboard: profiled */
  r2(0,103.5,W,5.5,T_.trim);r2(0,103.5,W,.5,shade(T_.trim,.5));r2(0,104,W,.5,shade(T_.trim,.25));r2(0,105.5,W,.5,shade(T_.trim,-.15));r2(0,106,W,.5,shade(T_.trim,.18));r2(0,108.5,W,.5,shade(T_.trim,-.45));
  /* polished floor in perspective, fine grout, a sheen on each tile */
  perspFloor(109,H,T_.floorA,T_.floorB,{rows:7,cw:40,hd:1});
  r2(0,109,W,2.5,'rgba(10,8,20,.3)');r2(0,111.5,W,1,'rgba(10,8,20,.12)');
  /* features between the doors, then the doors */
  const gx=hpGaps(w.doors.filter(d=>!d.front));
  HPFEAT[T_.feat](gx,T_,room);
  for(const d of w.doors){if(d.front)continue;if(d.stairs){hpStairs(d,T_)}else hpDoor(d,T_)}
  const wide=gx.filter(([a,b])=>b-a>=30);if(wide[0]){const [a,b]=wide[0];clock((a+b)/2|0,20,6)}
  for(const [a,b] of gx)if(b-a>=10&&b-a<20)fireAlarm(((a+b)/2|0)-3,40);
  /* lamps: recessed troffers with a prismatic diffuser */
  for(const lx of lamps){r2(lx-22.5,1.5,45,7,'#9aa0a8');r2(lx-22,2,44,6,'#d8dde2');r2(lx-21,3,42,4,'#f6faff');
   for(let k=-20;k<21;k+=2)r2(lx+k,3,.5,4,'rgba(170,190,210,.35)');r2(lx-21,4.5,42,.5,'rgba(170,190,210,.3)');r2(lx-21,3,42,.5,'#ffffff');
   const gl=g.createLinearGradient(0,8,0,16);gl.addColorStop(0,'rgba(255,252,236,.35)');gl.addColorStop(1,'rgba(255,252,236,0)');g.fillStyle=gl;g.fillRect(lx-30,8,60,8)}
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
