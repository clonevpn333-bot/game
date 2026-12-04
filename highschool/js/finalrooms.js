'use strict';
/* =====================================================================
   HIGHSCHOOL — THE LAST ACT: ROOMS
   Painted for the endings only. Nothing here is reused from the school.
   A small painting kit (dithered ramps, light cones, heat shimmer,
   reflections, foreground layers) and ten rooms:
     hallfin    Main Hall, Inspection Day, doors chained, strobe sweeping
     underhall  Under the stage: Mr. Kim's workshop, footsteps overhead
     gymfin     The gym after dark: floods, ropes, the cupboard
     labfin     Mr. Voss's cold room: the jars, UV, fog on the floor
     libfort    The library, barricaded: the plan on the whiteboard
     boilerfin  The boiler room, torn open: the stair down
     heart      Below the boiler: the Mouth, forty years of school in the walls
     aftermath  The field at dawn, the school burning
     corr87     The main corridor, 13 March 1987, 3:02 PM
     boiler87   The boiler room, 1987: five chairs, a coffee going cold
   Every room keeps its floor at y 118-180. room.over() draws the
   foreground layer in front of the actors (depth), before lighting.
   ===================================================================== */
const FRC={};
{
/* ---------------- the painting kit ---------------- */
const BY=(x,y)=>BAYER[((y|0)&3)*4+((x|0)&3)];
const hex=(r,gg,b)=>'#'+[r,gg,b].map(v=>Math.max(0,Math.min(255,v|0)).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const p=guRGB(a),q=guRGB(b);return hex(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t)};
const ramp=(a,b,n)=>Array.from({length:n},(_,i)=>mix(a,b,n<2?0:i/(n-1)));
function cache(id,draw){let c=FRC[id];if(!c){c=document.createElement('canvas');c.width=W;c.height=H;const og=g;g=c.getContext('2d');g.imageSmoothingEnabled=false;try{draw()}finally{g=og}FRC[id]=c}g.drawImage(c,0,0);return c}
/* a dithered ramp between two colours, vertical or horizontal */
function dgrad(x,y,w,h,c0,c1,horiz,steps){steps=steps||6;const rp=ramp(c0,c1,steps+1),L=horiz?w:h;
 for(let j=0;j<L;j++){const t=j/Math.max(1,L-1)*steps,i0=Math.min(steps-1,Math.floor(t)),f=t-i0;
  if(horiz){R(x+j,y,1,h,rp[i0]);if(f>.02)for(let k=0;k<h;k++)if(BY(x+j,y+k)<f)R(x+j,y+k,1,1,rp[i0+1])}
  else{R(x,y+j,w,1,rp[i0]);if(f>.02)for(let k=0;k<w;k++)if(BY(x+k,y+j)<f)R(x+k,y+j,1,1,rp[i0+1])}}}
function dgradN(x,y,w,h,stops){const n=stops.length-1;for(let i=0;i<n;i++){const y0=y+Math.round(h*i/n),y1=y+Math.round(h*(i+1)/n);dgrad(x,y0,w,y1-y0,stops[i],stops[i+1])}}
/* dithered overlay: shade a box from alpha a0 (top) to a1 (bottom) */
function dshade(x,y,w,h,c,a0,a1,horiz){const L=horiz?w:h;for(let j=0;j<L;j++){const a=a0+(a1-a0)*j/Math.max(1,L-1);if(a<=.01)continue;g.globalAlpha=Math.min(1,a);
 if(horiz)R(x+j,y,1,h,c);else R(x,y+j,w,1,c)}g.globalAlpha=1}
function dfill(x,y,w,h,c,a){dshade(x,y,w,h,c,a,a)}
/* a soft radial glow (live, alpha-blended) */
function glow(x,y,r,c,a,sq){const C=guRGB(c);g.fillStyle=`rgb(${C[0]},${C[1]},${C[2]})`;for(let i=r;i>0;i-=2){g.globalAlpha=a*(1-i/r)*.35;g.fillRect(x-i,y-i*(sq||.6),i*2,i*2*(sq||.6))}g.globalAlpha=1}
/* a cone of light from (x,y) widening to w1 over h, fading out */
function cone(x,y,w0,w1,h,c,a,skew){g.fillStyle=c;for(let i=0;i<h;i+=2){const t=i/h,w=w0+(w1-w0)*t;g.globalAlpha=a*(1-t)*(1-t*.3);g.fillRect(Math.round(x-w/2+(skew||0)*i),y+i,Math.round(w),2)}g.globalAlpha=1}
/* drifting dust in a box */
function motes(seed,n,x,y,w,h,c,spd,a){for(let i=0;i<n;i++){const q=(T*(spd||.04)*(.6+hsh(seed+i)*.8)+hsh(seed+i+.3))%1;const px_=x+((hsh(seed+i+.7)*w+Math.sin(T*.7+i)*4)%w),py=y+q*h;g.globalAlpha=(a||.6)*Math.sin(q*Math.PI);R(px_,py,1,1,c)}g.globalAlpha=1}
/* rising embers */
function embers(seed,n,x,y,w,h,spd){for(let i=0;i<n;i++){const q=(T*(spd||.2)*(.5+hsh(seed+i))+hsh(seed+i+.1))%1;const ex=x+hsh(seed+i+.2)*w+Math.sin(T*2+i)*3*q,ey=y-q*h;g.globalAlpha=1-q;R(ex,ey,1,1,q<.3?'#fff0a0':q<.6?'#ffa030':'#e04010')}g.globalAlpha=1}
/* a flame tongue, layered: dark red, orange, yellow, white core */
function flame(x,y,h,w,seed){const L=[['#8a1408',1],['#e8501a',.78],['#ffb030',.52],['#fff4b0',.26]];
 for(const [c,s] of L){const hh=h*s*(0.85+.15*Math.sin(T*9+seed));for(let i=0;i<hh;i++){const t=i/hh,ww=Math.max(1,w*s*(1-t)*(1-t*.2)*(1+.2*Math.sin(T*13+seed+i*.6)));R(Math.round(x-ww/2+Math.sin(T*7+seed+i*.35)*t*3),Math.round(y-i),Math.round(ww),1,c)}}}
/* heat shimmer: redraw rows of a cached layer, offset */
function shimmer(cv,x,y,w,h,amp){for(let r=0;r<h;r+=2){const o=Math.round(Math.sin(T*5+r*.45)*amp*(1-r/h*.3));if(o)g.drawImage(cv,x,y+r,w,2,x+o,y+r,w,2)}}
/* mirror a band of a cached layer onto the floor below, faded */
function reflect(cv,sx,sy,w,h,dy,a){g.save();g.globalAlpha=a;for(let r=0;r<h;r+=1){const o=Math.round(Math.sin(T*2+r*.5)*1.2);g.drawImage(cv,sx,sy+h-1-r,w,1,sx+o,dy+r,w,1)}g.restore()}
/* bricks with per-brick shading, chips and soot */
function bricks(x0,y0,w,h,c1,c2,mortar,seed,soot){R(x0,y0,w,h,mortar);for(let y=y0;y<y0+h;y+=6)for(let x=x0-((((y-y0)/6)|0)%2)*7;x<x0+w;x+=14){const v=hsh(seed+x*3.1+y*7.7),c=mix(c1,c2,v*.7);const bx=Math.max(x0,x+1),bw=Math.min(x+13,x0+w)-bx;if(bw<=0)continue;R(bx,y+1,bw,4,c);R(bx,y+1,bw,1,mix(c,'#ffffff',.12));R(bx,y+4,bw,1,mix(c,'#000000',.25));if(v>.86)R(bx+3,y+2,2,2,mix(c,'#000000',.4))}
 if(soot)dshade(x0,y0,w,h*.6,'#000000',soot,0)}
/* a plank floor in perspective (darker far, wider near) */
function planks(y0,c0,c1,seed,lines){dgrad(0,y0,W,H-y0,c0,c1);for(let y=y0+2,s=3;y<H;y+=s,s=Math.min(9,s+.7)){R(0,Math.round(y),W,1,mix(c0,'#000000',.35));for(let x=hsh(seed+y)*40;x<W;x+=40+hsh(seed+x+y)*30)R(Math.round(x),Math.round(y)-Math.round(s)+1,1,Math.round(s),mix(c0,'#000000',.3))}
 if(lines)for(let i=0;i<500;i++){const x=hsh(seed+i)*W,y=y0+hsh(seed+i+.5)*(H-y0);R(x,y,2+hsh(i)*4,1,mix(c1,'#ffffff',.08))}}
const tagText=(t,x,y,c)=>pxc(t,x,y,c);
FRC.kit={BY,mix,ramp,dgrad,dshade,glow,cone,motes,embers,flame,shimmer,reflect,cache};
window.FRKIT=FRC.kit;

/* =====================================================================
   MAIN HALL — INSPECTION DAY
   ===================================================================== */
ROOMS.hallfin={name:'Main Hall — Inspection Day',music:'tension',bg(){
 cache('hallfin',()=>{
  /* walls: dark panelled oak */
  dgrad(0,0,W,112,'#2e2126','#1a1216');
  for(let x=0;x<W;x+=20){R(x,0,1,112,'#3e2e30');R(x+19,0,1,112,'#120c0e');dshade(x+1,0,18,112,'#000000',.0,.18,true)}
  R(0,84,W,2,'#4a3a30');R(0,86,W,26,'#1e1418');for(let x=4;x<W;x+=20){R(x,90,12,18,'#241a1c');R(x,90,12,1,'#3a2c2a');R(x,107,12,1,'#0e0a0a')}
  /* high windows, blinds down, daylight in the cracks */
  for(const wx of[8,282]){R(wx-2,12,34,62,'#120c0e');for(let y=14;y<72;y+=4){R(wx,y,30,3,'#7a6e58');R(wx,y,30,1,'#9a8e72');R(wx,y+3,30,1,'#f4e2b0')}R(wx+14,12,2,62,'#4a4034')}
  /* rigging: a batten and six cans */
  R(40,6,240,2,'#0e0a0c');for(let i=0;i<6;i++){const x=64+i*38;R(x,8,1,4,'#2a2224');R(x-4,12,8,6,'#1a1416');R(x-3,17,6,1,'#5a4a3a')}
  /* the proscenium: gold frame */
  const gold=ramp('#f2d484','#5a3c12',6);
  for(let i=0;i<6;i++){R(62+i,14+i,196-i*2,1,gold[i]);R(62+i,14+i,1,94-i,gold[Math.min(5,i+1)]);R(257-i,14+i,1,94-i,gold[Math.min(5,i+1)])}
  for(let x=70;x<252;x+=10)R(x,16,2,2,'#fff0b0');
  R(68,20,184,86,'#0c070a');
  /* backdrop banner, hand-painted, dripping */
  dgrad(106,34,108,30,'#efe4c8','#c8b890');R(106,34,108,1,'#fff6dc');R(106,63,108,1,'#8a7a5a');
  for(let x=108;x<214;x+=7)R(x,63,3,2,'#c8b890');
  pxc('WELCOME',160,38,'#a01020');pxc('INSPECTORS',160,48,'#a01020');
  for(let i=0;i<9;i++){const x=128+i*8+hsh(i)*3,l=3+hsh(i+9)*10;R(x,56,1,l,'#8a0c18');R(x,56+l,1,1,'#c01828')}
  /* the crest */
  /* curtains: deep velvet folds */
  const vel=ramp('#2a040a','#c0202c',7);
  for(const [x0,x1,side] of[[68,106,-1],[214,252,1]])for(let x=x0;x<x1;x++){const s=.5+.5*Math.sin((x-x0)*.75+(side>0?1:0)),gather=side<0?(x-x0)/(x1-x0):(x1-x)/(x1-x0);const ci=Math.round(s*5*(.55+.45*gather));R(x,20,1,86,vel[ci]);if(s>.92)R(x,24,1,78,vel[6]);for(let y=96;y<106;y++)if(BY(x,y)<(y-96)/10)R(x,y,1,1,vel[0])}
  /* valance: scallops and fringe */
  R(68,20,184,10,'#7a0c18');for(let x=68;x<252;x+=12){R(x,30,12,2,'#7a0c18');R(x+2,32,8,1,'#7a0c18');R(x+1,30,1,2,'#4a0610')}for(let x=68;x<252;x+=2)R(x,33+(x%4?0:1),1,2,'#e8c060');R(68,20,184,1,'#c0202c');
  /* stage floor and lip with footlight housings */
  dgrad(68,92,184,14,'#6a4628','#3a2414');for(let y=94;y<106;y+=3)R(68,y,184,1,'#2a180c');
  R(60,106,200,6,'#140c0a');R(60,106,200,1,'#5a4030');for(let x=66;x<256;x+=16){R(x,104,8,3,'#2a2024');R(x+1,104,6,1,'#5a5050')}
  /* lectern */
  R(152,80,16,24,'#3a2416');R(151,79,18,2,'#5a3a22');R(155,86,10,8,'#2a1a40');pxc('H',160,87,'#f2d484');R(159,70,1,10,'#1a1a1a');R(157,69,4,2,'#2a2a2a');
  /* the doors, right: chained */
  R(292,38,28,74,'#140c0c');R(294,40,12,72,'#5a3a2a');R(307,40,12,72,'#5a3a2a');R(296,46,8,18,'#2a3440');R(309,46,8,18,'#2a3440');
  for(let i=0;i<9;i++)R(296+i*2.6,74+Math.abs(i-4)*1.2,3,2,'#a8a8b0');R(304,80,6,6,'#d0a030');R(305,78,4,2,'#8a8a92');
  R(294,30,24,7,'#0a2a14');
  /* parquet: herringbone, darker at the back */
  planks(112,'#2a180e','#6a4022',77,1);
  dshade(0,112,W,14,'#000000',.6,0);
  /* chairs in rows at the back, aisle in the middle */
  for(let r=0;r<3;r++){const y=114+r*5,sw=5+r;for(let x=6+r*2;x<W-6;x+=sw+3){if(x>132-r*3&&x<182+r*3)continue;R(x,y,sw,3,'#1e2a4a');R(x,y,sw,1,'#3a4a7a');R(x,y+3,1,3,'#7a7a84');R(x+sw-1,y+3,1,3,'#7a7a84')}}
 });
 /* footlights breathe, the cans throw warm cones on the stage */
 const f=.85+.15*Math.sin(T*3.1)*Math.sin(T*1.7);
 for(let x=66;x<256;x+=16){g.globalAlpha=.8*f;R(x+1,104,6,1,'#fff0c0');g.globalAlpha=1}
 for(let i=0;i<6;i++)cone(64+i*38,18,4,34,76,'#ffe0a0',.07+.02*Math.sin(T*2+i),(i-2.5)*.18);
 motes(41,40,70,20,180,86,'#fff0c8',.03,.7);
 /* curtains move, slightly */
 for(const x of[105,214]){const o=Math.round(Math.sin(T*.9+x)*1.2);R(x+o,22,1,82,'#8a1420')}
 /* the strobe over the chained doors sweeps the hall */
 const sx=160+150*Math.sin(T*2.2),on=Math.sin(T*4.4)>-.2;
 if(on){g.fillStyle='#ff2a2a';for(let i=0;i<150;i+=3){const t=i/150,x=306+(sx-306)*t,w=6+t*70;g.globalAlpha=.12*(1-t*.5);g.fillRect(Math.round(x-w/2),30+i,Math.round(w),3)}g.globalAlpha=1;R(302,26,8,4,'#ff4040')}else R(302,26,8,4,'#5a1010');
 pxc('EXIT',306,31,'#6aff8a');
 /* the varnish holds the stage light, and the strobe slides across it */
 g.globalAlpha=.1*f;for(let i=0;i<10;i++)R(100+i*12,114,6,40-i%3*8,'#ffd8a0');g.globalAlpha=1;
 if(on){g.globalAlpha=.14;R(Math.round(sx-34),132,68,48,'#ff3030');g.globalAlpha=.22;R(Math.round(sx-18),140,36,30,'#ff5050');g.globalAlpha=1}},
 over(){/* the front row: chair backs in silhouette, rimmed by the strobe */
  const sx=160+150*Math.sin(T*2.2);for(let x=-6;x<W;x+=26){if(x>128&&x<180)continue;const rim=Math.abs(x+7-sx)<40?'#a02a2a':'#2e2434';R(x+1,166,13,6,'#08050a');R(x+1,166,13,1,rim);R(x,166,1,6,rim);R(x,172,15,2,'#08050a');R(x+1,174,2,6,'#08050a');R(x+12,174,2,6,'#08050a')}}};
if(typeof LIGHT!=='undefined')LIGHT.hallfin=()=>({amb:.56,tint:[40,14,22],src:[[160,62,150,.6,[255,214,160]],[Math.round((160+150*Math.sin(T*2.2))/24)*24,150,80,Math.sin(T*4.4)>-.2?.4:0,[255,70,70]]]});

/* =====================================================================
   UNDER THE STAGE — Mr. Kim's workshop
   ===================================================================== */
const UG=[];for(let x=6;x<W;x+=18)UG.push(x);
ROOMS.underhall={name:'Under the Stage',music:'creep',bg(){
 cache('underhall',()=>{
  /* foundation wall: rubble stone, damp */
  R(0,0,W,120,'#141014');
  for(let y=18;y<120;y+=7)for(let x=-8+((y/7)%2)*9;x<W;x+=16+hsh(x+y)*6){const w=12+hsh(x*2+y)*6,c=mix('#4a4038','#2a2420',hsh(x+y*3));R(x+1,y+1,w-1,6,c);R(x+2,y+1,w-3,1,mix(c,'#ffffff',.14));R(x+1,y+6,w-1,1,mix(c,'#000000',.4))}
  for(let i=0;i<9;i++){const x=hsh(i+70)*W;dshade(x,20,8+hsh(i)*8,100,'#0a0806',.5,0)}
  dshade(0,18,W,40,'#000000',.7,0);
  /* old stage flats leaning: a moon and a castle, faded */
  R(26,36,64,84,'#2a3a5a');dgrad(28,38,60,80,'#3a5a82','#1e2a44');for(let yy=-7;yy<=7;yy++)for(let xx=-7;xx<=7;xx++){if(xx*xx+yy*yy<=49&&(xx-3)*(xx-3)+(yy+2)*(yy+2)>30)R(58+xx,54+yy,1,1,'#e8d890')}for(let i=0;i<14;i++)R(30+hsh(i+3)*56,40+hsh(i+4)*30,1,1,'#c8d0e0');
  R(34,84,50,34,'#2a2a3a');for(let x=34;x<84;x+=8)R(x,80,5,4,'#2a2a3a');R(54,94,8,14,'#141418');R(26,36,64,1,'#6a6a7a');R(70,60,10,30,'#141014');R(71,60,1,30,'#3a3020');
  /* Mr. Kim's wall: chalk list, polaroids on red string */
  R(108,28,116,70,'#16121a');R(108,28,116,1,'#3a3240');R(108,97,116,1,'#08060a');
  pxc('VOLUNTEERS',166,31,'#d8d0c0');R(132,38,68,1,'#8a8278');
  const nm=['T.REED','M.OKONJO','L.CHEN','D.SHAW','A.PRICE','J.KOWAL','S.BELL','R.DIAZ','K.FROST'];
  nm.forEach((n,i)=>{const x=114+(i%3)*38,y=42+((i/3)|0)*9;px(n,x,y,'rgba(216,208,192,.75)');if(hsh(i+40)>.35)R(x-1,y+2,n.length*4+1,1,'#c02030')});
  const pol=[[118,72],[142,76],[166,70],[190,75],[210,71]];
  for(let i=0;i<pol.length-1;i++){const [a,b]=pol[i],[c,d]=pol[i+1];for(let t=0;t<=1;t+=.04)R(a+5+(c-a)*t,b+1+(d-b)*t+Math.sin(t*3.14)*4,1,1,'#c01020')}
  for(const [x,y] of pol){R(x,y,11,13,'#e8e4dc');R(x+1,y+1,9,8,'#3a3028');R(x+4,y+3,3,3,'#c8a890');R(x+3,y+6,5,3,'#5a4a7a');R(x+5,y-1,1,2,'#c02020')}
  /* a rack of swords and a magic cabinet */
  R(228,52,20,4,'#3a2a1a');for(let i=0;i<5;i++){R(231+i*3,30,1,22,'#c8ccd4');R(231+i*3,30,1,1,'#ffffff');R(230+i*3,52,3,3,'#8a6a2a')}
  /* costume rail: clown suits, ruffs, a mask */
  R(256,30,58,2,'#7a7a84');R(258,32,1,88,'#4a4a52');R(312,32,1,88,'#4a4a52');
  const suit=[['#e8e0d0','#d02030'],['#f0d040','#2050c0'],['#e8e0d0','#30a050'],['#d02030','#f0d040']];
  suit.forEach(([b,d],i)=>{const x=262+i*12;R(x+4,32,2,3,'#8a8a92');R(x,35,10,4,'#f4f0e8');for(let k=0;k<5;k++)R(x+k*2,38+(k%2),2,2,'#f4f0e8');R(x+1,40,9,40,b);for(let k=0;k<6;k++)R(x+2+(k%2)*4,44+k*6,2,2,d);dshade(x+1,40,9,40,'#000000',0,.35,true)});
  R(282,20,10,9,'#f4f0e8');R(284,22,2,2,'#1a1a1a');R(288,22,2,2,'#1a1a1a');R(285,26,4,1,'#d02030');R(286,25,2,2,'#e02020');
  /* the cage, its door open */
  for(let i=0;i<9;i++)R(252+i*6,96,1,24,'#5a5a62');R(252,96,49,1,'#7a7a84');R(252,119,49,1,'#3a3a42');R(244,98,1,20,'#5a5a62');
  /* dirt floor: drag marks to the cage, shoes, a nose */
  dgrad(0,118,W,62,'#2a2018','#120c08');guSpeck(0,118,W,62,700,['#3a2e22','#1a140e','#463626'],931);
  for(let t=0;t<1;t+=.006){const x=40+t*230,y=170-t*44+Math.sin(t*6)*4;R(x,y,2,1,'#100a06');R(x,y+5,2,1,'#100a06')}
  R(70,160,6,3,'#2a2a3a');R(70,160,6,1,'#4a4a5a');R(82,163,6,3,'#5a2a2a');R(196,150,3,3,'#e02020');R(196,150,1,1,'#ff9090');
  R(150,156,8,2,'#3a1010');R(152,157,12,2,'#2a0808');
  /* a coil of rope, paint tins, a headless mannequin, a top hat */
  for(let a=0;a<6.28;a+=.3){R(226+Math.cos(a)*8,140+Math.sin(a)*3,2,2,'#a8885a');R(226+Math.cos(a)*5,139+Math.sin(a)*2,2,1,'#c8a868')}
  for(const [x,c] of[[44,'#c02030'],[52,'#2050c0'],[48,'#e8e0d0']]){R(x,128,7,8,'#6a6a72');R(x,128,7,1,'#a8a8b0');R(x+1,131,5,3,c)}
  R(286,122,10,16,'#d8c8b0');R(288,120,6,2,'#c8b8a0');R(284,126,2,8,'#c8b8a0');R(296,126,2,8,'#c8b8a0');R(288,138,2,10,'#c8b8a0');R(292,138,2,10,'#c8b8a0');R(287,124,8,1,'#8a2020');
  R(130,170,10,4,'#141014');R(128,174,14,1,'#141014');R(131,171,8,1,'#c02030');
  for(let i=0;i<5;i++){R(110+i*5,166+(i%2),3,4,'#e8e4dc');R(110+i*5,167+(i%2),1,1,'#c02020')}
  /* underside of the stage: boards and joists */
  R(0,0,W,12,'#241a12');for(let x=0;x<W;x+=18){R(x,0,17,12,'#2e2216');R(x,0,17,1,'#3e2e1e');R(x+17,0,1,12,'#0a0604')}
  R(0,12,W,6,'#1a120c');R(0,12,W,1,'#3a2a1a');R(0,17,W,1,'#0a0604');
 });
 /* footsteps overhead: a pair of shoes crossing the gaps, blocking the light */
 const fx=(T*22)%420-50,fx2=fx-9-Math.abs(Math.sin(T*3))*4;
 for(const x of UG){const blocked=Math.abs(x-fx)<7||Math.abs(x-fx2)<7;if(blocked){R(x-1,0,3,12,'#0a0604');continue}
  R(x,0,1,12,'#ffe0a0');cone(x,12,2,10,108,'#ffd890',.1,0);g.globalAlpha=.08;R(x-6,140+(x%3)*6,14,3,'#ffd890');g.globalAlpha=1}
 for(const x of[fx,fx2])if(x>0&&x<W){const q=(T*1.6)%1;g.globalAlpha=.6*(1-q);R(x+Math.sin(q*9)*2,14+q*40,1,1,'#c8b898');R(x+3,18+q*60,1,1,'#c8b898');g.globalAlpha=1}
 /* Kim's bulb swings over the wall */
 const ang=Math.sin(T*1.1)*.35,bx=166+Math.sin(ang)*22,by=18+Math.cos(ang)*14;
 for(let i=0;i<10;i++)R(166+Math.sin(ang)*i*2.2,18+Math.cos(ang)*i*1.4,1,1,'#2a2a2a');R(bx-1,by,3,3,'#fff4c0');glow(bx,by+2,40,'#ffd890',.35);cone(bx,by+3,8,90,100,'#fff0c0',.06,Math.sin(ang)*-.3);
 motes(77,46,0,14,W,104,'#e8d8b0',.03,.6);
 /* chains on the posts creak */
 for(const x of[100,240]){const sw=Math.sin(T*.8+x)*1.5;for(let i=0;i<12;i++)R(x+Math.round(sw*i/12),20+i*6,2,4,i%2?'#5a5a62':'#7a7a84')}},
 over(){/* the posts in front of you, the web in the corner */
  for(const [x,w] of[[0,10],[310,10]]){R(x,0,w,H,'#060404');R(x+(x?0:w-1),0,1,H,'#2a1e16')}
  R(100,0,6,H,'#0a0705');R(100,0,1,H,'#2e2216');
  for(let i=0;i<14;i++){R(10+i*2,18+i,1,1,'rgba(220,220,230,.25)');R(38-i,18+i*2,1,1,'rgba(220,220,230,.2)')}}};
if(typeof LIGHT!=='undefined')LIGHT.underhall=()=>({amb:.42,tint:[22,14,10],src:[[Math.round((166+Math.sin(Math.sin(T*1.1)*.35)*22)/6)*6,40,120,.55,[255,220,160]],[30,60,60,.2,[255,230,190]]]});

/* =====================================================================
   THE GYM AFTER DARK — Coach's arena
   ===================================================================== */
ROOMS.gymfin={name:'The Gym, After Dark',music:'fight',bg(){
 cache('gymfin',()=>{
  /* painted block walls: grey-blue over maroon */
  R(0,0,W,112,'#3a4250');for(let y=0;y<112;y+=8)for(let x=-((y/8)%2)*8;x<W;x+=16){const c=y<70?mix('#4a5464','#3a4252',hsh(x+y)):mix('#5a1a24','#3e1018',hsh(x+y));R(x+1,y+1,15,7,c);R(x+1,y+1,15,1,mix(c,'#ffffff',.08))}
  R(0,68,W,3,'#d0a030');R(0,71,W,1,'#6a5018');
  dshade(0,0,W,60,'#05060a',.75,0);
  /* high windows: night, wire glass, the moon in one */
  for(let i=0;i<6;i++){const x=14+i*52;R(x-1,8,32,22,'#1a1e28');dgrad(x,9,30,20,'#0a1430','#24305a');for(let k=0;k<30;k+=5)R(x+k,9,1,20,'#3a4466');for(let k=0;k<20;k+=5)R(x,9+k,30,1,'#3a4466')}
  glow(126,17,10,'#e8f0ff',.6);R(124,15,4,4,'#e8f0ff');
  /* banner */
  R(40,38,240,13,'#5a0e18');R(40,38,240,1,'#8a2030');R(40,50,240,1,'#2a0408');pxc('PAIN IS WEAKNESS LEAVING THE BODY',160,41,'#f2c040');
  /* scoreboard */
  R(196,54,56,32,'#0a0a0c');R(196,54,56,1,'#3a3a40');px('HOME',200,57,'#8a8a90');px('GUEST',226,57,'#8a8a90');px('00',202,65,'#ff3020');px('14',230,65,'#ff3020');
  /* a hoop */
  R(92,52,26,18,'#e8e8ec');R(93,53,24,16,'#f8f8fc');R(100,60,10,7,'#e8e8ec');R(101,61,8,5,'#f8f8fc');R(98,70,14,2,'#e04010');for(let i=0;i<6;i++)R(99+i*2,72,1,6-(i%2),'#e8e8ec');R(104,46,2,6,'#4a4a52');
  /* wall bars, left */
  for(let i=0;i<5;i++)R(10+i*8,40,2,72,'#9a6a3a');for(let y=44;y<112;y+=6)R(10,y,34,1,'#c89050');
  /* the equipment cupboard: padlocked, red light under the door */
  R(52,62,30,50,'#1e1414');R(54,64,26,48,'#6a5040');R(54,64,26,1,'#8a6a50');R(66,64,1,48,'#3a2a20');R(60,84,12,8,'#c8a030');R(62,82,8,3,'#8a8a92');R(50,54,34,7,'#2a2a30');pxc('EQUIPMENT',67,55,'#e8e8e8');
  /* bleachers pulled out, right */
  for(let r=0;r<6;r++){const y=70+r*8,x=230+r*4;R(x,y,W-x,3,'#a8743a');R(x,y,W-x,1,'#d09a58');R(x,y+3,W-x,5,'#3a2614')}
  /* floor: varnished planks, court lines */
  planks(112,'#7a4e24','#c8904a',51,1);
  g.save();g.globalAlpha=.85;for(let a=0;a<6.29;a+=.006){R(160+Math.cos(a)*56,150+Math.sin(a)*13,1,1,'#f4f0e8')}R(0,128,W,1,'#f4f0e8');R(160,128,1,52,'#f4f0e8');g.restore();
  for(let i=0;i<7;i++){const x=36+i*42;R(x,140,2,2,'#e8e8e8')}
  /* blood: a smear from the middle to the cupboard */
  for(let t=0;t<1;t+=.01){const x=150-t*82,y=158-t*44;R(x,y,3+Math.sin(t*20)*1.5,2,t<.5?'#6a0a10':'#4a0608')}
 });
 /* the floods: one flickers, the cones fall to the floor and bounce off the varnish */
 const fl=[1,1,Math.sin(T*23)>.6||Math.sin(T*3.1)>.9?.2:1];
 [80,160,240].forEach((x,i)=>{R(x-6,4,12,4,'#1a1a20');R(x-5,8,10,2,fl[i]>.5?'#fffbe0':'#4a4a40');if(fl[i]>.5){cone(x,10,10,80,104,'#fff6d8',.12,0);g.globalAlpha=.16;R(x-14,140,28,30,'#fff6d8');R(x-6,150,12,22,'#ffffff');g.globalAlpha=1}});
 motes(18,50,40,10,240,110,'#fff4d0',.025,.6);
 /* the ropes swing */
 for(const [x,ph] of[[130,0],[190,1.7]]){const sw=Math.sin(T*.9+ph)*5;for(let i=0;i<100;i+=2){const xx=x+sw*(i/100)*(i/100);R(Math.round(xx),i,2,2,i%6?'#c8a868':'#a8885a')}R(Math.round(x+sw)-1,98,4,4,'#a8885a')}
 /* the cupboard leaks red light; the clock counts down */
 g.globalAlpha=.6+.3*Math.sin(T*2);R(54,111,26,1,'#ff2020');glow(67,114,14,'#ff2020',.5,.25);g.globalAlpha=1;
 const s=59-Math.floor(T)%60;R(212,76,26,8,'#0a0a0c');px('0:'+String(s).padStart(2,'0'),214,77,'#ff3020')},
 over(){/* the ball cage, front left */
  R(0,150,34,30,'#08080a');for(let i=0;i<6;i++)R(i*6,150,1,30,'#3a3a44');R(0,150,34,1,'#5a5a64');for(let i=0;i<4;i++)R(4+i*7,160+(i%2)*4,6,6,'#5a2a10')}};
if(typeof LIGHT!=='undefined')LIGHT.gymfin=()=>{const f=Math.sin(T*23)>.6||Math.sin(T*3.1)>.9;return{amb:.42,tint:[16,20,40],src:[[80,110,110,.6,[255,246,220]],[160,110,110,.6,[255,246,220]],[240,110,110,f?.1:.6,[255,246,220]],[67,112,40,.3,[255,60,60]]]}};

/* =====================================================================
   MR. VOSS'S COLD ROOM
   ===================================================================== */
const JARS=[];{let i=0;for(const sy of[40,64,88])for(let x=40;x<232;x+=11+((i++)%3)){JARS.push({x,y:sy,h:9+((x*7+sy)%5),k:i})}}
ROOMS.labfin={name:'The Cold Room',music:'creep',bg(){
 const cv=cache('labfin',()=>{
  /* brushed steel walls with rivets and seams */
  for(let x=0;x<W;x+=40){dgrad(x,0,40,112,'#7e8a94','#3e464e',true,5);R(x,0,1,112,'#2a3036');R(x+1,0,1,112,'#a8b4bc');for(let y=6;y<112;y+=14){R(x+4,y,1,1,'#c8d0d8');R(x+35,y,1,1,'#c8d0d8')}}
  dshade(0,0,W,30,'#e8f4ff',.45,0);for(let x=0;x<W;x+=2)if(hsh(x)>.4)R(x,0,1,2+hsh(x+1)*6,'#e8f4ff');
  /* the shelves */
  for(const sy of[40,64,88]){R(30,sy,206,3,'#9aa4ac');R(30,sy,206,1,'#d0d8e0');R(30,sy+3,206,1,'#1e2428');R(32,sy+3,2,6,'#5a646c');R(232,sy+3,2,6,'#5a646c')}
  for(const j of JARS){const x=j.x,y=j.y,h=j.h;R(x,y-h,8,h,'#1e3a2e');R(x+1,y-h+1,6,h-1,'#3a7a5a');R(x,y-h-1,8,1,'#8a8a92');R(x+2,y-h+3,3,3,'#e8d0c0');R(x+3,y-h+5,2,2,'#c8a8a0');R(x+1,y-h+1,1,h-1,'rgba(255,255,255,.3)');R(x+1,y-2,6,2,'#f0ece0');R(x+2,y-2,4,1,'#3a3a3a')}
  /* the fume cupboard, right */
  R(246,30,58,80,'#2a3036');R(248,32,54,52,'#0e1a14');R(248,32,54,1,'#5a8a6a');for(let i=0;i<4;i++){R(256+i*12,62,6,20,'rgba(140,220,160,.35)');R(258+i*12,58,2,4,'rgba(140,220,160,.5)')}R(246,84,58,4,'#5a646c');R(250,88,50,22,'#3a4248');
  /* the emergency shower, left */
  R(14,0,3,30,'#a8b0b8');R(8,30,15,4,'#c8d0d8');R(9,34,13,1,'#5a646c');R(20,40,1,20,'#6a6a6a');R(18,60,5,5,'#2a9a4a');R(19,61,3,3,'#0e1a14');R(6,68,20,9,'#1e7a3a');px('SHOWER',8,70,'#f4f4f4');
  /* the table: steel, straps, a drain */
  R(112,106,96,5,'#a8b4bc');R(112,106,96,1,'#e0e8f0');R(112,111,96,2,'#4a545c');R(118,113,3,16,'#5a646c');R(199,113,3,16,'#5a646c');R(116,128,7,2,'#3a4248');R(197,128,7,2,'#3a4248');
  for(const x of[126,170,194])R(x,104,4,9,'#3a2a1e');R(156,108,8,2,'#2a2a2a');for(let i=0;i<7;i++)R(132+i*8,107,5,1,'#6a1010');
  /* bench, gas taps */
  R(30,96,74,4,'#4a545c');R(30,96,74,1,'#8a949c');R(30,100,74,12,'#2a3036');for(let i=0;i<4;i++){R(40+i*16,90,2,6,'#8a8a92');R(38+i*16,89,6,2,'#e8c020')}
  /* the door, frost on it */
  R(306,24,14,88,'#5a646c');R(307,25,12,86,'#7e8a94');R(308,60,8,4,'#c8d0d8');dshade(306,24,14,88,'#e8f4ff',.5,.1);
  /* floor: white tile, a drain, a stain spreading out of it */
  dgrad(0,112,W,68,'#161c20','#34404a');
  for(let y=112,s=3;y<H;y+=s,s=Math.min(11,s*1.25))R(0,Math.round(y),W,1,'#0e1214');
  for(let i=-12;i<=12;i++){const xt=160+i*14,xb=160+i*30;for(let y=112;y<H;y++){const t=(y-112)/68;R(Math.round(xt+(xb-xt)*t),y,1,1,'#0e1214')}}
  for(let i=0;i<6;i++)dshade(30+i*48,116,10,60,'#8ab0c0',.0,.12);
  dshade(0,112,W,14,'#05080a',.7,0);
  R(156,146,10,4,'#1a1e22');for(let i=0;i<3;i++)R(158,147+i,6,1,'#3a4248');
  for(let i=0;i<200;i++){const a=hsh(i)*6.28,r=hsh(i+.5)*28;R(161+Math.cos(a)*r*1.6,148+Math.sin(a)*r*.45,1,1,r<14?'#5a0a10':'#7a2a24')}
 });
 /* UV tube flickers; jars glow; fog crawls along the floor */
 const fl=Math.sin(T*31)>.85?.4:1;R(60,4,200,2,fl>.5?'#c8b8ff':'#5a5070');cone(160,6,180,300,60,'#b0a0ff',.06*fl,0);
 for(const j of JARS){const p=.25+.2*Math.sin(T*1.3+j.k*.7);g.globalAlpha=p;R(j.x+1,j.y-j.h+1,6,j.h-1,'#7affb0');g.globalAlpha=1}
 g.globalAlpha=.5+.3*Math.sin(T*2);R(250,40,50,30,'#3aff7a');g.globalAlpha=1;
 for(let i=0;i<6;i++){const q=(T*.5+i/6)%1;R(258+i*7,80-q*30,1,1,'#aaffcc')}
 for(let i=0;i<9;i++){const x=((T*6+i*44)%380)-30,y=160+Math.sin(T*.5+i)*6+(i%3)*6;g.globalAlpha=.16;R(x,y,40,6,'#e8f4ff');R(x+6,y-3,26,3,'#e8f4ff');g.globalAlpha=1}
 const q=(T*.8)%1;R(162,113+q*34,1,2,'#8a1010');
 /* the jars show up in the wet floor */
 g.globalAlpha=.12;for(const j of JARS)if(j.y===88)R(j.x+1,150+(j.k%3),6,6+(j.k%4),'#7affb0');g.globalAlpha=1},
 over(){/* plastic strip curtain at the edges, swaying */
  for(let i=0;i<5;i++){const x=i*5+Math.round(Math.sin(T*1.1+i)*1);g.globalAlpha=.28;R(x,0,4,H,'#d8eef8');g.globalAlpha=.5;R(x,0,1,H,'#ffffff');g.globalAlpha=1}
  for(let i=0;i<5;i++){const x=296+i*5+Math.round(Math.sin(T*1.3+i)*1);g.globalAlpha=.28;R(x,0,4,H,'#d8eef8');g.globalAlpha=.5;R(x,0,1,H,'#ffffff');g.globalAlpha=1}}};
if(typeof LIGHT!=='undefined')LIGHT.labfin=()=>({amb:.5,tint:[12,28,30],src:[[160,20,190,Math.sin(T*31)>.85?.2:.45,[210,200,255]],[274,70,70,.35,[120,255,150]],[160,148,40,.15,[255,120,120]]]});

/* =====================================================================
   THE LIBRARY, BARRICADED
   ===================================================================== */
ROOMS.libfort={name:'The Library, Barricaded',music:'tension',bg(){
 cache('libfort',()=>{
  R(0,0,W,112,'#2a1c16');
  /* bookshelves floor to ceiling */
  const spines=['#7a2a2a','#2a4a7a','#3a6a3a','#8a6a2a','#5a2a5a','#2a2a2a','#9a4a2a','#d8c8a0','#3a5a6a'];
  for(const [x0,x1] of[[0,112],[208,250]])for(let sy=10;sy<108;sy+=20){R(x0,sy+16,x1-x0,3,'#5a3a22');R(x0,sy+16,x1-x0,1,'#7a5432');let x=x0+2;while(x<x1-3){const w=2+((hsh(x+sy)*3)|0),h=10+((hsh(x*3+sy)*6)|0),c=spines[(hsh(x+sy*7)*9)|0];if(hsh(x*5+sy)>.93){x+=4;continue}R(x,sy+16-h,w,h,c);R(x,sy+16-h,1,h,mix(c,'#ffffff',.2));R(x,sy+16-h+3,w,1,mix(c,'#f0d070',.4));x+=w}}
  for(const x of[0,112,208,250])R(x,0,3,112,'#3a2416');
  /* the window with the blinds down */
  R(116,10,88,66,'#1a120c');for(let y=12;y<74;y+=4){R(118,y,84,3,'#c8b890');R(118,y,84,1,'#e8dcb4');R(118,y+3,84,1,'#fff4c8')}R(159,10,2,66,'#5a4a3a');
  /* the plan on the whiteboard */
  R(122,80,76,30,'#e8ecf0');R(120,78,80,2,'#8a8a92');R(122,80,76,1,'#ffffff');
  pxc('THE PLAN',160,82,'#c01020');px('1 GET DOWN THERE',126,90,'#1a3a8a');px('2 FIND THE MOUTH',126,97,'#1a3a8a');px('3 BURN IT',126,104,'#c01020');
  R(186,100,10,1,'#c01020');R(194,98,2,5,'#c01020');
  /* the barricade, right: a shelf tipped over the doors, desks, chairs legs-up */
  R(256,34,64,80,'#1a1210');R(282,40,30,72,'#4a3020');R(286,44,22,30,'#2a3440');
  g.save();g.translate(266,112);g.rotate(-.32);R(0,-78,22,78,'#5a3a22');R(1,-77,20,76,'#3a2416');for(let y=-70;y<0;y+=14){R(1,y,20,2,'#6a4a2a');for(let i=0;i<6;i++)R(2+i*3,y-8,2,8,spines[(i+y)&7])}g.restore();
  R(268,96,48,8,'#7a5030');R(270,104,2,10,'#3a2416');R(310,104,2,10,'#3a2416');R(276,84,30,12,'#6a4a2a');R(278,72,2,12,'#9aa0aa');R(300,72,2,12,'#9aa0aa');R(276,70,28,2,'#3a4a8a');
  /* carpet */
  dgrad(0,112,W,68,'#3a1a24','#5a2a34');for(let y=116;y<H;y+=8)for(let x=((y/8)%2)*8;x<W;x+=16)R(x,y,2,2,'#6a3a44');dshade(0,112,W,12,'#000000',.6,0);
  /* books spilled, a table with the blueprints */
  for(let i=0;i<16;i++){const x=250+hsh(i)*60,y=120+hsh(i+.5)*20;R(x,y,6,3,spines[i%9]);R(x,y,6,1,mix(spines[i%9],'#ffffff',.3))}
  R(18,122,84,6,'#6a4428');R(18,122,84,1,'#8a6038');R(22,128,3,16,'#3a2416');R(95,128,3,16,'#3a2416');
  R(28,118,40,6,'#2a4a8a');for(let i=0;i<5;i++)R(30+i*8,119,6,4,'#5a7aba');R(32,120,30,1,'#e8f0ff');R(48,118,1,6,'#e8f0ff');R(74,119,10,3,'#1a1a1a');R(84,120,4,2,'#fff4c0');
 });
 /* sun through the blind slats, slanting down; clouds pass */
 const cl=.75+.25*Math.sin(T*.3);
 for(let y=13;y<74;y+=4){g.globalAlpha=.07*cl;g.fillStyle='#fff0c8';for(let i=0;i<60;i+=2)g.fillRect(118-i*.9,y+i*.9+4,84,1);g.globalAlpha=1}
 motes(91,50,60,14,160,110,'#fff4d0',.02,.7);
 /* torchlight on the plan */
 glow(84,120,16,'#fff4c0',.5);
 /* the PA speaker's light */
 R(230,6,10,6,'#2a2a30');R(234,8,2,2,Math.sin(T*3)>0?'#ff3030':'#4a1010')},
 over(){R(0,170,W,10,'#0a0608');for(let i=0;i<9;i++)R(20+i*34,168,14,4,'#1a0e10');g.save();g.translate(300,178);g.rotate(.5);R(0,-14,14,3,'#0a0608');R(0,-11,2,12,'#0a0608');R(12,-11,2,12,'#0a0608');g.restore()}};
if(typeof LIGHT!=='undefined')LIGHT.libfort={amb:.6,tint:[36,26,34],src:[[130,90,170,.45,[255,232,190]],[84,120,40,.3,[255,240,190]]]};

/* =====================================================================
   THE BOILER ROOM, TORN OPEN
   ===================================================================== */
ROOMS.boilerfin={name:'The Boiler Room',music:'creep',bg(){
 cache('boilerfin',()=>{
  bricks(0,0,W,118,'#6a3020','#3a1810','#140806',612,.75);
  /* pipes with flanges and a gauge */
  for(const y of[14,26]){R(0,y,W,5,'#5a5048');R(0,y,W,1,'#8a8070');R(0,y+4,W,1,'#1a1410');for(let x=20;x<W;x+=48){R(x,y-1,4,7,'#7a6a5a');R(x,y-1,4,1,'#a89880')}}
  R(250,34,12,12,'#2a2420');R(251,35,10,10,'#e8e0d0');R(256,40,4,1,'#c02020');
  /* scratched tallies, WE WAITED */
  for(let i=0;i<46;i++){const x=196+(i%23)*4+((i/5)|0)%2,y=50+((i/23)|0)*12;R(x,y,1,7,'#c8b8a0');if(i%5===4)R(x-4,y+3,5,1,'#c8b8a0')}
  px('WE WAITED',204,80,'#d8c8b0');
  /* the old boiler, burst open, the door hanging */
  R(26,26,86,90,'#1a1412');dgrad(28,28,82,86,'#4a4038','#1e1814',true);for(let i=0;i<8;i++)R(32+i*10,32,2,2,'#7a6a5a');
  R(108,28,2,86,'#c8602a');R(106,30,2,82,'#8a3a1a');R(48,52,42,34,'#050302');R(46,50,46,2,'#5a4a3a');g.save();g.translate(90,86);g.rotate(.6);R(0,-34,6,34,'#3a302a');R(1,-33,1,32,'#6a5a4a');g.restore();
  for(let i=0;i<6;i++)R(44+i*8,46-((i*3)%5),3,6,'#2a2018');
  /* the hole in the floor and the stair going down */
  dgrad(0,118,W,62,'#2a201c','#100a08');guSpeck(0,118,W,62,500,['#3a2e26','#0a0604','#1a1410'],612);
  for(let a=0;a<6.28;a+=.02){const r=1+hsh(a*30)*.12;R(200+Math.cos(a)*48*r,140+Math.sin(a)*14*r,2,2,'#0a0604')}
  g.save();g.beginPath();g.ellipse(200,140,46,13,0,0,6.29);g.clip();dgrad(150,126,100,28,'#2a0804','#8a2008');for(let i=0;i<6;i++){R(186+i*6,128+i*4,14,2,'#1a0a06');R(186+i*6,128+i*4,14,1,'#5a2a1a')}g.restore();
  for(let i=0;i<8;i++){let x=200+Math.cos(i*.8)*50,y=140+Math.sin(i*.8)*15;for(let k=0;k<14;k++){R(x,y,1,1,'#0a0604');x+=Math.cos(i*.8)*2+(hsh(i*9+k)-.5)*2;y+=Math.sin(i*.8)*1+(hsh(i*7+k)-.5)}}
  /* the chute: daylight, far up */
  R(276,0,40,8,'#0a0604');R(280,0,32,5,'#a8c8e0');
  /* the four chairs, pushed to the wall; DETENTION on the floor */
  for(const x of[124,138,152,166]){R(x,106,2,14,'#8a5a34');R(x,106,1,14,'#c88a50');R(x,113,9,2,'#a86a3a');R(x,115,2,6,'#5a3a20');R(x+7,115,2,6,'#5a3a20')}
 });
 /* the hole breathes red light up the walls; embers; steam; the bulb swings */
 const b=.6+.3*Math.sin(T*1.5)+.1*Math.sin(T*4.7);
 g.globalAlpha=b*.5;R(160,128,80,18,'#ff5018');g.globalAlpha=1;glow(200,140,70,'#ff4010',.18*b,.5);
 g.fillStyle='#ff4010';for(let i=0;i<90;i+=2){g.globalAlpha=.05*b*(1-i/90);g.fillRect(150-i*.4,130-i,100+i*.8,2)}g.globalAlpha=1;
 embers(612,24,160,140,80,120,.25);
 if(Math.sin(T*.7)>.4){for(let i=0;i<14;i++){const q=(T*1.5+i/14)%1;g.globalAlpha=.4*(1-q);R(116+q*30,22-q*10+Math.sin(q*8)*2,4+q*8,3,'#d8d0c8')}g.globalAlpha=1}
 const ang=Math.sin(T*1.3)*.4,bx=140+Math.sin(ang)*30,by=6+Math.cos(ang)*30;for(let i=0;i<14;i++)R(140+Math.sin(ang)*i*2.1,6+Math.cos(ang)*i*2.1,1,1,'#1a1a1a');R(bx-1,by,3,4,'#fff6c8');cone(bx,by+4,6,90,110,'#fff0c8',.07,Math.sin(ang)*-.5)},
 over(){R(0,0,8,H,'#0a0604');R(7,0,1,H,'#3a2a20');for(let y=20;y<H;y+=30)R(0,y,10,4,'#2a201a');R(300,160,20,20,'#0a0604');R(300,160,20,1,'#3a1a10')}};
if(typeof LIGHT!=='undefined')LIGHT.boilerfin=()=>{const ang=Math.sin(T*1.3)*.4;return{amb:.44,tint:[30,10,8],src:[[200,128,130,.65,[255,100,50]],[Math.round((140+Math.sin(ang)*30)/8)*8,40,110,.45,[255,226,170]]]}};

/* =====================================================================
   THE HEART — below the boiler
   ===================================================================== */
ROOMS.heart={name:'Below the Boiler',music:'madness',bg(){
 const cv=cache('heart',()=>{
  /* the walls are the school, compressed: forty years of it */
  dgrad(0,0,W,120,'#0e0606','#2a0e0a');
  const junk=['locker','chair','desk','bag','book','wheel','tray','sign'];
  for(let i=0;i<120;i++){const x=hsh(i+1)*W,y=hsh(i+2)*110,t=junk[i%8],r=(hsh(i+3)-.5)*1.6,dk=.25+(y/110)*.5,f=c=>mix(c,'#1a0806',1-dk);
   g.save();g.translate(x,y);g.rotate(r);
   if(t==='locker'){R(-5,-12,10,24,f('#2a4a7a'));for(let k=0;k<3;k++)R(-3,-9+k*2,6,1,f('#0a1a2a'))}
   else if(t==='chair'){R(-4,-4,8,2,f('#3a4a8a'));R(-4,-2,1,7,f('#9aa0aa'));R(3,-2,1,7,f('#9aa0aa'))}
   else if(t==='desk'){R(-9,-2,18,3,f('#8a6a4a'));R(-8,1,1,8,f('#5a5a62'));R(7,1,1,8,f('#5a5a62'))}
   else if(t==='bag'){R(-4,-4,8,9,f(['#7a2a2a','#2a5a3a','#5a3a7a'][i%3]));R(-2,-6,4,2,f('#2a2a2a'))}
   else if(t==='book'){R(-3,-2,6,4,f(['#c8b890','#7a2a2a','#2a4a7a'][i%3]))}
   else if(t==='wheel'){for(let a=0;a<6.28;a+=.4)R(Math.cos(a)*6,Math.sin(a)*6,1,1,f('#8a8a92'))}
   else if(t==='tray'){R(-6,-1,12,2,f('#a89a7a'))}
   else{R(-6,-3,12,6,f('#c8c0a0'));R(-5,-1,10,1,f('#7a1010'))}
   g.restore()}
  /* roots and pipes through it all */
  for(let i=0;i<8;i++){let x=hsh(i+50)*W,y=0;for(let k=0;k<60;k++){R(x,y,2,2,'#2a1410');R(x,y,1,1,'#4a2418');x+=Math.sin(k*.3+i)*1.2;y+=2}}
  dshade(0,0,W,120,'#000000',.55,.05);
  /* the Mouth: a brick arch, radiator teeth, a throat that goes down forever */
  g.save();g.beginPath();g.ellipse(160,118,72,96,0,Math.PI,0);g.lineTo(232,118);g.lineTo(88,118);g.closePath();g.clip();
  bricks(80,20,160,100,'#5a2418','#2a0e08','#0a0302',771,0);g.restore();
  for(let k=0;k<6;k++){const rx=62-k*9,ry=86-k*13;g.save();g.beginPath();g.ellipse(160,118,rx,ry,0,Math.PI,0);g.closePath();g.fillStyle=mix('#140504','#ff6018',k/6*.9);g.fill();g.restore()}
  for(let i=0;i<13;i++){const a=Math.PI+.15+i*(Math.PI-.3)/12,x=160+Math.cos(a)*62,y=118+Math.sin(a)*86;g.save();g.translate(x,y);g.rotate(a+Math.PI/2);R(-2,0,4,12+(i%3)*4,'#6a5a50');R(-2,0,1,12+(i%3)*4,'#a89a8a');R(-1,10+(i%3)*4,2,3,'#c8b8a8');g.restore()}
  /* the nest: bin bags piled at both sides, glossy */
  for(let i=0;i<46;i++){const side=i%2,x=side?232+hsh(i+5)*86:hsh(i+6)*86,y=90+hsh(i+7)*34,w=16+hsh(i+8)*12;R(x,y,w,12,'#0e0e12');R(x+1,y+1,w-2,10,'#24222c');R(x+3,y+2,w*.4,2,'#5a5468');R(x+1,y+10,w-2,1,side?'#5a1a10':'#3a120c');R(x+w/2-1,y-2,2,3,'#0a0a0e')}
  /* jars, the old ones, on a pipe */
  R(14,62,70,3,'#4a3a32');R(236,58,74,3,'#4a3a32');
  for(let i=0;i<6;i++){for(const [bx,by] of[[18,62],[240,58]]){const x=bx+i*11;R(x,by-12,8,12,'#1a2a22');R(x+1,by-11,6,11,'#3a6a4a');R(x+2,by-9,3,4,'#e8d0c0');R(x,by-13,8,1,'#8a8a92')}}
  /* the chairs, 1987: four in a row and a fifth one on its side */
  const ch=(x,y)=>{R(x,y,2,16,'#6a4428');R(x,y,1,16,'#9a6a40');R(x,y+8,11,2,'#7a5030');R(x,y+10,2,8,'#4a2e1a');R(x+9,y+10,2,8,'#4a2e1a')};
  for(const x of[116,134,170,188])ch(x,132);
  g.save();g.translate(222,150);g.rotate(1.3);R(0,0,2,16,'#5a3a22');R(0,8,11,2,'#6a4428');g.restore();
  /* the floor: wet black stone */
  dgrad(0,118,W,62,'#1a0806','#060202');guSpeck(0,118,W,62,500,['#2a100c','#0a0404','#3a1a12'],777);
 });
 /* the throat breathes */
 const b=.55+.35*Math.sin(T*1.4)+.1*Math.sin(T*5.1);
 g.save();g.beginPath();g.ellipse(160,118,44,62,0,Math.PI,0);g.closePath();g.clip();g.globalAlpha=b*.6;R(110,50,100,70,'#ff3a10');g.globalAlpha=b*.5;R(140,80,40,40,'#ffd060');g.globalAlpha=1;g.restore();
 shimmer(cv,96,24,128,94,1.2);
 glow(160,100,100,'#ff4010',.12*b,.7);
 /* the floor shows the mouth back, in the wet */
 reflect(cv,96,62,128,54,122,.12+.06*b);
 embers(778,30,110,116,100,110,.18);
 /* the cracks pulse */
 g.globalAlpha=.3+.4*b;for(let i=0;i<6;i++){let x=30+i*52,y=124;for(let k=0;k<16;k++){R(x,y,2,1,'#ff4a12');x+=hsh(i*20+k)>.5?2:-1;y+=3}}g.globalAlpha=1;
 /* drips */
 for(let i=0;i<5;i++){const q=(T*.6+i*.21)%1;R(40+i*60,q*118,1,2,'#8a1a10')}},
 over(){/* roots and chains hang in front of you */
  for(const [x,len,ph] of[[18,70,0],[64,40,1],[262,56,2],[304,90,3]]){const sw=Math.sin(T*.7+ph)*2;for(let i=0;i<len;i+=2)R(Math.round(x+sw*i/len),i,2,2,'#0a0404');R(Math.round(x+sw)-1,len,4,3,'#0a0404')}
  R(0,168,50,12,'#050202');R(276,164,44,16,'#050202');R(2,167,20,1,'#3a1008');R(280,163,24,1,'#3a1008')}};
if(typeof LIGHT!=='undefined')LIGHT.heart=()=>({amb:.38,tint:[36,6,4],src:[[160,86,180,Math.round((.55+.35*Math.sin(T*1.4))*8)/8+.2,[255,110,50]]]});

/* =====================================================================
   THE FIELD AT DAWN — the school burning
   ===================================================================== */
const CLOUDS=[[20,24,90],[140,14,120],[230,34,80],[60,48,70],[190,56,110]];
ROOMS.aftermath={name:'The Field, 5:52 AM',music:'dawn',bg(){
 cache('aftermath_sky',()=>{
  dgradN(0,0,W,100,['#140c2a','#3a1a4a','#8a3050','#e0603a','#ffb860','#ffe0a0']);
  for(let i=0;i<30;i++)R(hsh(i)*W,hsh(i+.5)*30,1,1,'#c8c0e0');
  /* the sun coming up, a disc behind the hills */
  for(let r=14;r>0;r--){g.globalAlpha=.08;g.fillStyle='#fff4c0';g.beginPath();g.arc(258,96,r*2.4,0,6.29);g.fill()}g.globalAlpha=1;
  g.fillStyle='#fff8d8';g.beginPath();g.arc(258,96,9,0,6.29);g.fill();
  /* hills, a tree line */
  for(let x=0;x<W;x++){const h=8+Math.sin(x*.03)*4+Math.sin(x*.11)*2;R(x,96-h,1,h+4,'#2a1630');const t=4+hsh(x)*5;if(hsh(x*3)>.5)R(x,96-h-t,1,t,'#1e1024')}
 });
 /* clouds drift, lit from underneath */
 for(const [cx,cy,w] of CLOUDS){const x=((cx+T*1.5)%(W+w))-w;R(x,cy,w,3,'#5a2a5a');R(x+6,cy-2,w-16,2,'#4a2050');R(x+4,cy+3,w-10,1,'#f09060');R(x+10,cy+4,w-24,1,'#ffc080')}
 cache('aftermath',()=>{
  /* the school: a silhouette with a clock tower */
  R(50,48,220,52,'#120a10');R(126,30,68,20,'#120a10');R(150,10,20,22,'#120a10');R(156,4,8,7,'#120a10');R(146,52,28,48,'#0a060a');
  R(155,14,10,10,'#3a2a20');R(159,16,1,4,'#100810');R(159,19,3,1,'#100810');
  for(let r=0;r<3;r++)for(let c=0;c<18;c++){if(c>7&&c<10)continue;R(58+c*12,56+r*13,6,8,'#2a1008')}
  /* the roof caved in over the hall */
  R(200,44,40,6,'#1a0a08');for(let i=0;i<8;i++)R(202+i*5,42-((i*7)%5),2,6,'#120a10');
  /* the fence, the field, the goal */
  for(let x=0;x<W;x+=4)R(x,98,1,6,'#2a1e20');R(0,100,W,1,'#3a2a2a');
  dgrad(0,104,W,76,'#5a6a3a','#1e2a14');for(let y=106;y<H;y+=10)dfill(0,y,W,4,'#6a7a44',.25);
  for(let i=0;i<900;i++){const x=hsh(i+600)*W,y=104+hsh(i+601)*76;R(x,y,1,1+((y-104)/30|0),hsh(i)>.5?'#7a8a4a':'#2a3a1e')}
  R(20,112,46,2,'#f4f0e8');R(20,112,2,26,'#f4f0e8');R(64,112,2,26,'#f4f0e8');for(let i=0;i<10;i++)R(22+i*4,114,1,22,'rgba(240,240,240,.25)');
  dshade(66,136,90,4,'#101808',.5,.0,true);
  /* a puddle with the sky in it */
 });
 /* the fire: every window, tongues on the roof, the hall burning hardest */
 for(let r=0;r<3;r++)for(let c=0;c<18;c++){if(c>7&&c<10)continue;const f=.55+.45*Math.sin(T*6+c*1.7+r*2.3);g.globalAlpha=f;R(58+c*12,56+r*13,6,8,f>.8?'#ffd060':'#ff6a20');g.globalAlpha=1}
 for(let i=0;i<9;i++)flame(204+i*4.5,46,10+((i*5)%9),6,i*1.7);
 for(let i=0;i<5;i++)flame(70+i*40,49,5+(i%3)*3,5,i*3.1);
 glow(220,44,50,'#ff6020',.2);
 /* the smoke: one huge column bending east */
 for(let k=0;k<40;k++){const q=(T*.045+k/40)%1,x=220+q*q*90+Math.sin(T*.4+k)*4,y=40-q*70,s=8+q*40;g.globalAlpha=.75*(1-q)*(q<.05?q*20:1);g.fillStyle=k%3?'#2a1e24':'#3a2a30';g.fillRect(Math.round(x-s/2),Math.round(y),Math.round(s),Math.round(s*.6));g.fillStyle='#8a4a3a';g.globalAlpha*=.4;g.fillRect(Math.round(x-s/2),Math.round(y+s*.5),Math.round(s),1)}g.globalAlpha=1;
 embers(55,30,190,44,60,60,.25);
 /* the puddle holds the sky and the fire, rippling */
 {const sky=FRC.aftermath_sky;if(sky){g.save();g.beginPath();g.ellipse(236,152,38,6,0,0,6.29);g.clip();for(let r=0;r<12;r++){const o=Math.round(Math.sin(T*2.5+r)*1.5);g.drawImage(sky,198,88-r*3,76,3,198+o,146+r,76,1)}g.globalAlpha=.6;for(let i=0;i<4;i++)R(222+i*8,148+i*2,6,1,'#ff8030');g.globalAlpha=1;g.restore();R(198,152,76,1,'rgba(20,30,10,.4)')}}
 /* ash falling on the field, dew catching the sun, the engines' lights far off */
 for(let i=0;i<24;i++){const q=(T*.05+hsh(i+3))%1;R(hsh(i+4)*W+Math.sin(T+i)*6,q*180,1,1,'#c8c0b8')}
 for(let i=0;i<30;i++){if(Math.sin(T*3+i*7)>.9)R(hsh(i+800)*W,110+hsh(i+801)*60,1,1,'#fff8e0')}
 R(300,97,2,2,Math.sin(T*8)>0?'#4060ff':'#ff3030');R(306,97,2,2,Math.sin(T*8)>0?'#ff3030':'#4060ff');
 /* birds */
 for(let i=0;i<4;i++){const x=((T*14+i*30)%380)-30,y=26+i*5+Math.sin(T*2+i)*3,f=Math.sin(T*10+i)>0;R(x,y,1,1,'#1a1020');R(x-2,y-(f?1:0),2,1,'#1a1020');R(x+1,y-(f?1:0),2,1,'#1a1020')}},
 over(){for(let i=0;i<34;i++){const x=i*10+hsh(i)*6,sw=Math.round(Math.sin(T*1.5+i*.7)*1.5);R(x,174,1,6,'#141e0c');R(x+sw,170,1,4,'#1a2810');R(x+2+sw,172,1,8,'#101808')}}};
if(typeof LIGHT!=='undefined')LIGHT.aftermath=()=>({amb:.86,tint:[70,36,44],src:[[220,50,140,.3+.05*Math.round(Math.sin(T*3)*2)/2,[255,130,60]],[258,96,140,.35,[255,214,150]]]});

/* =====================================================================
   1987 — THE MAIN CORRIDOR, 3:02 PM
   ===================================================================== */
ROOMS.corr87={name:'Corridor, 1987',music:'history',bg(){
 cache('corr87',()=>{
  /* mustard paint above, oak panelling below */
  dgrad(0,0,W,70,'#d8b468','#b89448');for(let x=0;x<W;x+=3)R(x,0,1,70,'rgba(0,0,0,.035)');
  R(0,0,W,8,'#7a6038');R(0,8,W,2,'#5a4428');
  for(let x=0;x<W;x+=24){dgrad(x,70,24,40,'#7a5030','#5a3820',true,4);R(x,70,1,40,'#3a2414');R(x+3,74,18,32,'#6a4428');R(x+3,74,18,1,'#8a6038');R(x+3,105,18,1,'#3a2414')}R(0,68,W,3,'#8a6040');R(0,68,W,1,'#a87a50');
  /* sun through the far windows */
  /* doors with wired glass */
  for(const [x,l] of[[24,'MATHS'],[114,'GEOGRAPHY'],[204,'TYPING']]){R(x-2,26,40,86,'#3a2414');dgrad(x,28,36,84,'#8a5a32','#5a3a20',true,4);R(x+8,36,20,26,'#a8c8c0');for(let i=0;i<5;i++){R(x+8,38+i*5,20,1,'#7a9a90');R(x+11+i*4,36,1,26,'#7a9a90')}R(x+8,36,20,1,'#e8fff8');R(x+30,76,4,3,'#d8b040');R(x,16,36,9,'#1e1e1e');pxc(l,x+18,18,'#f4ecd0')}
  /* the lockers: brown, dented, 217 among them */
  for(const x0 of[70,248])for(let i=0;i<5;i++){const x=x0+i*9;dgrad(x,42,8,68,'#8a6a42','#5a4228',true,3);R(x,42,1,68,'#a8885a');R(x+2,48,4,1,'#3a2a1a');R(x+2,50,4,1,'#3a2a1a');R(x+6,72,1,3,'#c8b890');if(hsh(x)>.6)R(x+3,84,3,2,'#4a3420')}
  px('217',258,58,'#f4e8c0');
  /* trophy cabinet, noticeboard, posters */
  R(160,28,34,36,'#3a2414');R(162,30,30,32,'#2a3a40');for(let i=0;i<4;i++){R(165+i*7,46,4,8,'#d8b040');R(166+i*7,44,2,2,'#f0d060')}R(162,40,30,1,'#8a9aa0');R(162,54,30,1,'#8a9aa0');R(163,30,1,32,'rgba(255,255,255,.3)');
  guPoster(162,72,28,16,'#5a2a7a',['DISCO','FRI 13'],'#ffd040');
  guPoster(198,30,4,4,'#c02020',[],'#fff');
  R(112,6,44,1,'#5a4428');
  /* clock */
  R(62,14,14,14,'#2a2420');R(63,15,12,12,'#f8f0dc');R(68,16,1,5,'#1a1a1a');R(69,20,3,1,'#1a1a1a');
  /* payphone */
  R(4,44,14,24,'#3a3a3a');R(6,46,10,6,'#6a6a6a');R(8,54,6,8,'#1a1a1a');R(16,48,2,12,'#1a1a1a');
  /* lino: checked, buffed, the light on it */
  for(let y=112,s=4,r=0;y<H;y+=s,s=Math.min(14,s+1.3),r++)for(let x=-16+(r%2)*s;x<W;x+=s*2){const t=(y-112)/68;R(Math.round(x),Math.round(y),Math.ceil(s),Math.ceil(s),mix('#b06a2c','#8a4a1a',t));R(Math.round(x+s),Math.round(y),Math.ceil(s),Math.ceil(s),mix('#9a5a26','#7a3e14',t))}
  dshade(0,112,W,10,'#000000',.5,0);
  for(let i=0;i<40;i++)R(hsh(i+8)*W,112+hsh(i+9)*68,3,1,'rgba(0,0,0,.2)');
 });
 /* sun from the left windows moves across the floor; the tube buzzes */
 const fl=Math.sin(T*17)>.93?.4:1;R(120,6,80,2,fl<1?'#8a8a70':'#fffce8');g.globalAlpha=.1*fl;R(0,10,W,60,'#fff8d0');g.globalAlpha=1;
 g.fillStyle='#fff4c0';for(let k=0;k<3;k++){const x0=30+k*96+Math.sin(T*.1)*3;for(let i=0;i<60;i+=2){g.globalAlpha=.08*(1-i/60);g.fillRect(x0+i*.8,112+i,22,2)}}g.globalAlpha=1;
 motes(870,30,0,10,W,100,'#fff8e0',.02,.5);
 /* the second hand */
 g.save();g.translate(69,21);g.rotate((T%60)/60*6.283-1.57);R(0,0,5,1,'#c02020');g.restore()}};
if(typeof LIGHT!=='undefined')LIGHT.corr87={amb:.84,tint:[70,50,24],src:[[160,10,170,.25,[255,240,200]],[60,140,90,.2,[255,230,170]]]};

/* =====================================================================
   1987 — THE BOILER ROOM: five chairs, a coffee going cold
   ===================================================================== */
ROOMS.boiler87={name:'Boiler Room, 1987',music:'creep',bg(){
 const cv=cache('boiler87',()=>{
  bricks(0,0,W,112,'#9a5236','#5a2a18','#2a120a',331,.35);
  for(const y of[14,28]){R(0,y,W,5,'#8a7a6a');R(0,y,W,1,'#c8b8a0');R(0,y+4,W,1,'#3a2a20')}
  /* the boiler: new green paint, brass, rivets */
  R(102,24,96,88,'#0e1e16');dgrad(104,26,92,86,'#4a8a5a','#1a3a26',true,6);R(104,26,92,1,'#8ac89a');for(let i=0;i<9;i++)R(108+i*10,30,2,2,'#e8c060');
  R(122,44,56,30,'#0a0604');R(120,42,60,2,'#d8b050');R(120,74,60,2,'#a88030');
  R(178,20,18,18,'#c8a040');R(179,21,16,16,'#f8f0dc');R(186,28,1,1,'#1a1a1a');
  R(144,0,14,26,'#2a4a3a');R(145,0,1,26,'#5a8a6a');
  /* DETENTION on the board */
  R(12,38,76,44,'#1a2a1e');R(10,36,80,2,'#6a4a2a');R(10,82,80,2,'#6a4a2a');px('DETENTION',24,44,'#f4f4ec');px('FRI 13 MAR',20,54,'#f4f4ec');px('WAIT HERE',22,64,'#f4f4ec');px('- MISS S',40,74,'#f4f4ec');
  /* the chute, open, daylight */
  R(236,0,52,8,'#0a0706');R(240,0,44,5,'#c8e0f4');
  /* coal pile under it */
  for(let i=0;i<80;i++){const x=240+hsh(i+1)*44,y=104+hsh(i+2)*14-Math.max(0,20-Math.abs(x-262))*.5;R(x,y,2,2,hsh(i)>.7?'#3a3836':'#141210')}
  /* floor, swept */
  dgrad(0,112,W,68,'#5a4636','#2a2018');guSpeck(0,112,W,68,300,['#64503c','#3a2c22'],919);
  /* five chairs: four in a row, one a little apart */
  const ch=x=>{R(x,126,2,14,'#7a5030');R(x,126,1,14,'#a87a48');R(x,133,11,2,'#8a5a34');R(x,135,2,8,'#5a3a20');R(x+9,135,2,8,'#5a3a20')};
  for(const x of[106,124,142,160])ch(x);ch(200);
  /* a stool, a coffee in a mug that says WORLD'S BEST TEACHER */
  R(60,130,12,2,'#6a4428');R(61,132,2,12,'#4a2e1a');R(69,132,2,12,'#4a2e1a');R(63,124,6,6,'#f4f0e8');R(69,125,2,3,'#f4f0e8');R(64,125,4,1,'#5a3018');
 });
 const f=.55+.2*Math.sin(T*3);g.globalAlpha=f;R(124,46,52,26,'#ff6a1a');g.globalAlpha=1;for(let i=0;i<6;i++)R(126+i*9,46,3,26,'#1a0e08');
 shimmer(cv,120,12,60,32,1);
 cone(262,4,40,70,110,'#eaf4ff',.12,0);motes(331,30,230,6,64,110,'#ffffff',.03,.7);
 /* steam off the coffee */
 for(let i=0;i<5;i++){const q=(T*.6+i/5)%1;g.globalAlpha=.4*(1-q);R(65+Math.sin(q*6+i)*2,122-q*14,1,2,'#f4f4f4')}g.globalAlpha=1;
 /* gauge and clock run on the 1987 timer */
 const v=(typeof S87!=='undefined'&&S87.press)||.2;g.save();g.translate(187,29);g.rotate(-2.2+v*3.6);R(0,-.5,6,1,'#c02020');g.restore();
 const m=(typeof S87!=='undefined'&&S87.min)||2;R(58,6,16,16,'#2a221c');R(59,7,14,14,'#f8f0dc');g.save();g.translate(66,14);g.rotate((m)/60*6.283-1.57);R(0,0,5,1,'#1a1a1a');g.restore();g.save();g.translate(66,14);g.rotate(3.25/12*6.283-1.57);R(0,0,3,1,'#1a1a1a');g.restore();
 if(v>.7){g.globalAlpha=(v-.7)*1.5*(.5+.5*Math.sin(T*12));R(0,0,W,H,'#ff2000');g.globalAlpha=1}},
 over(){R(0,166,W,14,'#140c08');R(0,166,W,1,'#4a3020');for(let x=0;x<W;x+=40)R(x+10,160,6,8,'#3a2a1a')}};
if(typeof LIGHT!=='undefined')LIGHT.boiler87={amb:.66,tint:[40,24,12],src:[[150,64,110,.45,[255,160,90]],[262,40,110,.45,[220,235,255]]]};
}
