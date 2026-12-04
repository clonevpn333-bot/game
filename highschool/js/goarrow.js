'use strict';
/* =====================================================================
   HIGHSCHOOL — WHERE DO I GO
   New players got lost. Now the one thing to do next is spelled out in
   a big pill at the top of the screen, and a bouncing yellow arrow sits
   on the exact person, door or hall exit to walk to. Main story first,
   then anything you’ve started, then Angelo’s contracts.
   ===================================================================== */
{
const pill=document.createElement('div');pill.id='gopill';document.body.appendChild(pill);
const st=document.createElement('style');st.textContent=`#gopill{position:fixed;left:50%;transform:translateX(-50%);z-index:40;pointer-events:none;max-width:min(92vw,720px);padding:6px 14px 7px;border-radius:10px;background:rgba(16,12,24,.86);border:1px solid #ffd27a;box-shadow:0 0 0 1px #000,0 4px 14px rgba(0,0,0,.5);color:#fff4e0;font:12px/1.35 inherit;font-family:inherit;text-align:center;display:none}
#gopill b{color:#ffd27a;letter-spacing:.06em;margin-right:6px}#gopill .gd{display:block;color:#9ad09a;font-size:11px;margin-top:1px}#gopill .gc{color:#ff8a8a}
body.hudmin #gopill .gd{display:none}
@media (max-width:700px){#gopill{font-size:10px;padding:4px 9px}#gopill .gd{font-size:9px}}`;document.head.appendChild(st);

let GO=null;
function pickGoal(){
 if(!D||D.weekend||!A||!A.you)return null;
 const list=thingsAt(D.period);if(!list.length)return null;
 return list.find(t=>t.contract)||list.find(t=>t.main)||list.find(t=>t.started)||list[0];
}
/* where on this screen the goal is */
function aim(t){
 const here=D.room;
 if(t.room===here){
  if(t.contract){let best=null;for(const id in A){const a=A[id];if(a&&a.extra&&!a.dead&&a.vis!==false&&a.x>8&&a.x<312&&(!best||Math.abs(a.x-A.you.x)<Math.abs(best.x-A.you.x)))best=a}
   return best?{x:best.x,y:best.y-40,how:'walk up to a kid, press E'}:{how:'wait for kids to come through'}}
  if(t.who&&A[t.who]&&!A[t.who].dead)return{x:A[t.who].x,y:A[t.who].y-42,how:'walk up to '+(K[t.who]?K[t.who].n:'them')+', press E'};
  const s=SPOTS.find(s=>s.room===here&&s.label===t.label&&s.x!=null);
  if(s)return{x:s.x,y:(s.y||150)-26,how:'walk to the arrow, press E'};
  return{how:'it’s in this room. Press E near it'};
 }
 if(typeof HALLS!=='undefined'&&HALLS.has(here)&&WORLD[here]){
  const th=HALLS.has(t.room)?t.room:((typeof exitOf==='function'&&exitOf(t.room))||[])[0];if(!th)return null;
  if(th===here){const d=WORLD[here].doors.find(d=>d.to===t.room);return d?{x:d.x,y:92,how:'walk up into this door'}:null}
  const path=hallPath(here,th);if(!path||path.length<2)return null;const b=path[1];
  const d=WORLD[here].doors.find(d=>d.to===b);
  if(d)return{x:d.x,y:92,how:d.stairs?'take the stairs':d.front?'go through the doors':'walk up into this door'};
  if(WORLD[here].L===b)return{edge:-1,how:'go left ←'};
  if(WORLD[here].R===b)return{edge:1,how:'go right →'};
  return null;
 }
 return{how:'leave this room first'};
}
function tick(){
 const show=D&&!D.weekend&&!busy&&!TEST&&A&&A.you&&!(typeof atHome==='function'&&atHome())&&panelMode!=='talk'&&!DL&&!CH&&!(typeof anyOverlay==='function'&&anyOverlay());
 const t=show&&!window.NOGO&&!(typeof RT!=='undefined'&&RT.ev)?pickGoal():null;
 if(!t){GO=null;pill.style.display='none';return}
 const d=describe(t),a=aim(t)||{};GO={t,a};
 const name=t.contract?'🩸 CONTRACT':(t.main?'★ MAIN STORY':d.name.toUpperCase());
 const what=(t.label||'').replace(/^“|”$/g,'');
 pill.innerHTML='<b></b><span></span><span class="gd"></span>';
 pill.querySelector('b').textContent=name;
 pill.querySelector('span').textContent=what+(t.room!==D.room?' — '+d.where:'');
 pill.querySelector('.gd').textContent=(t.room===D.room?'▶ ':'▶ ')+(a.how||d.route);
 if(t.contract)pill.querySelector('b').className='gc';
 const r=cv.getBoundingClientRect();pill.style.top=Math.round(r.top+r.height*.13)+'px';pill.style.display='block';
}
setInterval(()=>{try{tick()}catch(e){pill.style.display='none'}},250);

{const _dr=draw;draw=function(){_dr();if(!GO||busy||TEST||(typeof RT!=='undefined'&&RT.ev))return;const a=GO.a;if(!a)return;
 g.setTransform(1,0,0,1,0,0);
 const bob=Math.round(Math.sin(T*6)*2),col=GO.t.contract?'#ff6a6a':'#ffd23a';
 if(a.x!=null){const x=Math.round(a.x),y=Math.round(a.y)+bob;
  for(let i=0;i<6;i++){R(x-6+i,y+i-1,12-2*i+2,1,'#000')}
  for(let i=0;i<5;i++)R(x-5+i,y+i,10-2*i,1,col);
  R(x-2,y-6,4,6,'#000');R(x-1,y-5,2,5,col)}
 else if(a.edge){const tip=a.edge<0?4-bob:316+bob,y=112;
  for(let i=0;i<7;i++){const cx=a.edge<0?tip+i:tip-i-1;R(cx,y-i-1,1,2*i+3,'#000')}
  for(let i=0;i<6;i++){const cx=a.edge<0?tip+i+1:tip-i-2;R(cx,y-i,1,2*i+1,col)}
  R(a.edge<0?tip+7:tip-14,y-2,7,5,'#000');R(a.edge<0?tip+7:tip-13,y-1,6,3,col)}
}}
}
