// The house. Built from code, shared by the game and the light baker (tools/light.mjs).
// Units are metres. x east, z south (the front door faces south), y up. Upper floor sits at UP.
export const UP = 2.9, CEIL = 2.65;
export const MATS = ['hallpaper','livpaper','kitwall','roomApaper','roomBpaper','ourpaper','bath','floorwood','parquet','kitfloor','bathfloor','ceil','walnut','oak','sofa','curtain','rug','dark','white','metal','paint','planks','bed','screen','picture','glass','outside','brass','red','leather'];
// rooms: id, name, floor, bounds, lamp
export const ROOMS = [
 {id:0,k:'hall',n:'the hall',f:0,x0:4,x1:6.4,z0:0,z1:8,lamp:[5.7,2.35,5.9],wall:'hallpaper',floor:'floorwood'},
 {id:1,k:'living',n:'the living room',f:0,x0:-1,x1:4,z0:2,z1:8,lamp:[1.4,2.25,5.1],wall:'livpaper',floor:'parquet'},
 {id:2,k:'kitchen',n:'the kitchen',f:0,x0:6.4,x1:11,z0:2.5,z1:8,lamp:[8.7,2.15,5.3],wall:'kitwall',floor:'kitfloor'},
 {id:3,k:'landing',n:'the landing',f:1,x0:4,x1:6.4,z0:0,z1:8,lamp:[5.7,UP+2.35,4.4],wall:'hallpaper',floor:'floorwood'},
 {id:4,k:'roomA',n:'the back bedroom',f:1,x0:-1,x1:4,z0:3.2,z1:8,lamp:[1.4,UP+2.25,5.5],wall:'roomApaper',floor:'floorwood'},
 {id:5,k:'roomB',n:'the sewing room',f:1,x0:6.4,x1:11,z0:4.2,z1:8,lamp:[8.7,UP+2.25,6.1],wall:'roomBpaper',floor:'floorwood'},
 {id:6,k:'ours',n:'your bedroom',f:1,x0:6.4,x1:11,z0:0,z1:4,lamp:[8.7,UP+2.25,2.0],wall:'ourpaper',floor:'floorwood'},
 {id:7,k:'bath',n:'the bathroom',f:1,x0:1,x1:4,z0:0,z1:3,lamp:[2.5,UP+2.3,1.5],wall:'bath',floor:'bathfloor'},
];
const T=.1; // half wall thickness is visual only: rooms own their wall faces
// doorways: axis 'x' = in a wall at constant x
export const DOORS = [
 {a:'x',at:4,c:6.7,w:.95,f:0,r:[0,1]},{a:'x',at:6.4,c:4.6,w:.95,f:0,r:[0,2]},
 {a:'x',at:4,c:6.7,w:.95,f:1,r:[3,4]},{a:'x',at:6.4,c:6.7,w:.95,f:1,r:[3,5]},{a:'x',at:6.4,c:1.1,w:.95,f:1,r:[3,6]},{a:'x',at:4,c:.75,w:.95,f:1,r:[3,7]},
];
export const FRONT={x:5.6,z:8}, BACK={x:9.9,z:2.5}, INNER={x:5.7,z:8,f:1};
export const WINDOWS=[ // a wall, position, centre, sill, w, h
 {r:1,a:'z',at:8,c:1.3,y:.85,w:2.0,h:1.35},{r:1,a:'x',at:-1,c:4.6,y:.85,w:1.6,h:1.35},
 {r:2,a:'x',at:11,c:5.6,y:1.05,w:1.5,h:1.1},{r:4,a:'z',at:8,c:1.2,y:.85,w:1.5,h:1.25},{r:5,a:'z',at:8,c:8.9,y:.85,w:1.5,h:1.25},{r:6,a:'x',at:11,c:2.0,y:.85,w:1.4,h:1.25},{r:7,a:'z',at:0,c:2.6,y:1.3,w:.8,h:.7},
];
export const STAIR={x0:4,x1:5,z0:1.5,z1:5.5}; // goes up from z1 to z0
// where guests stand, and how they lie down at night
export const SPOTS=[
 {r:1,p:[.2,0,6.2],bag:[-.45,0,6.7],lie:[-.25,.50,4.95,0]},{r:1,p:[2.6,0,3.1],bag:[3.3,0,2.5],lie:[2.4,.06,3.0,1.57]},
 {r:2,p:[7.5,0,6.7],bag:[6.9,0,7.4],lie:[7.6,.06,7.2,1.57]},{r:2,p:[10.1,0,6.9],bag:[10.6,0,7.5],lie:[9.9,.06,7.2,1.57]},
 {r:4,p:[2.2,UP,4.4],bag:[3.4,UP,3.6],lie:[.0,UP+.56,4.25,1.57]},{r:4,p:[1.7,UP,6.9],bag:[2.6,UP,7.5],lie:[.0,UP+.56,6.9,1.57]},
 {r:5,p:[8.2,UP,5.3],bag:[7.0,UP,4.6],lie:[10.1,UP+.56,4.8,1.57]},{r:5,p:[8.0,UP,7.2],bag:[7.0,UP,7.6],lie:[9.0,UP+.06,6.9,1.57]},
];
// what they sit on. p: them, sitting. f: which way. at: where they stand before they sit down and after they get up. via: the way round the furniture. bed: they sleep on it, too
export const SEAT={
 0:{p:[-.18,0,4.42],f:Math.PI/2,at:[.36,0,4.42],via:[[2.1,0,6.3],[.34,0,6.0]],bed:1},1:{p:[3.12,0,5.65],f:-Math.PI/2,h:.05,at:[2.6,0,5.65],via:[]},
  4:{p:[.30,UP,4.52],f:0,h:.09,at:[.30,UP,5.12],via:[],bed:1},5:{p:[.30,UP,6.62],f:Math.PI,h:.09,at:[.30,UP,6.08],via:[],bed:1},6:{p:[9.9,UP,5.08],f:0,h:.09,at:[9.9,UP,5.68],via:[],bed:1},
};
export const POI={
 front:[5.6,0,8],back:[9.9,0,2.5],inner:[5.7,UP,8],tv:[3.62,.95,4.4],radio:[10.55,1.12,3.3],phone:[6.25,.95,6.6],gun:[6.3,1.45,2.3],mirror:[6.3,1.5,1.0],
 photo:[4.08,1.55,7.62],fuse:[6.5,1.45,3.2],bed:[9.7,UP+.5,1.6],tub:[1.75,UP+.4,1.95],sink:[3.3,UP+1.0,2.7],stove:[7.9,.95,2.85],porch:[5.6,0,9.0],yard:[8.4,0,13],faceA:[3.2,UP+1.55,3.24],fridge:[7.0,.9,2.9],
 stairTop:[4.5,UP,1.0],bedFoot:[8.1,UP,2.3],tubStand:[1.75,UP+.22,1.95],kitEat:[8.0,0,3.6],wallA:[3.2,UP,3.75],hallEnd:[5.7,UP,6.6],porchL:[4.6,1.9,8]};
export const isWallAt=(x,z)=>false;

/* ------ mesh building ------ */
export function build(){
 const B={}; for(const m of MATS)B[m]={p:[],n:[],u:[],r:[]};
 const solids=[]; // {x0,x1,z0,z1,y0,y1}
 let RM=0; const V=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
 function tri(m,a,b,c,na,nb,nc,ua,ub,uc){const g=B[m];g.p.push(...a,...b,...c);g.n.push(...na,...nb,...nc);g.u.push(...ua,...ub,...uc);g.r.push(RM,RM,RM);}
 // quad: origin o, edges e (u) and f (v); normal = e x f ; tessellated for baked light. s = uv metres per tile
 function quad(m,o,e,f,step=.22,s=1,uo=0,vo=0,fit=false){
  const le=Math.hypot(...e),lf=Math.hypot(...f);const nx=Math.max(1,Math.min(60,Math.ceil(le/step))),ny=Math.max(1,Math.min(60,Math.ceil(lf/step)));const n=nrm(cross(e,f));
  const P=(i,j)=>[o[0]+e[0]*i/nx+f[0]*j/ny,o[1]+e[1]*i/nx+f[1]*j/ny,o[2]+e[2]*i/nx+f[2]*j/ny];const U=(i,j)=>fit?[i/nx,j/ny]:[uo+le*i/nx/s,vo+lf*j/ny/s];
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){tri(m,P(i,j),P(i+1,j),P(i+1,j+1),n,n,n,U(i,j),U(i+1,j),U(i+1,j+1));tri(m,P(i,j),P(i+1,j+1),P(i,j+1),n,n,n,U(i,j),U(i+1,j+1),U(i,j+1));}
 }
 function box(m,x,y,z,w,h,d,o={}){ // centre x,z ; bottom y
  const st=o.step||.3,s=o.s||1,b=Math.min(o.b??.012,w/3,h/3,d/3);const ry=o.ry||0,c=Math.cos(ry),sn=Math.sin(ry),rx=o.rx||0,cx=Math.cos(rx),sx=Math.sin(rx);
  const X=w/2,H=h,Z=d/2;const R=v=>{let[a,q,e]=v;const q2=q*cx-e*sx,e2=q*sx+e*cx;q=q2;e=e2;return[x+a*c+e*sn,y+q,z-a*sn+e*c]};const D=(a,b2)=>{const p=R(a),q=R(b2);return V(q,p)};
  const face=(o1,e1,f1)=>quad(m,R(o1),D(o1,e1),D(o1,f1),st,s,x*.37+z*.21,y*.3);
  face([-X+b,b,Z],[X-b,b,Z],[-X+b,H-b,Z]);face([X-b,b,-Z],[-X+b,b,-Z],[X-b,H-b,-Z]);
  face([X,b,Z-b],[X,b,-Z+b],[X,H-b,Z-b]);face([-X,b,-Z+b],[-X,b,Z-b],[-X,H-b,-Z+b]);
  face([-X+b,H,Z-b],[X-b,H,Z-b],[-X+b,H,-Z+b]);if(!o.nobot)face([-X+b,0,-Z+b],[X-b,0,-Z+b],[-X+b,0,Z-b]);
  if(b>.004){ // bevels
   const E=(a1,b1,c1,d1)=>{const A=R(a1),q=D(a1,b1),f=D(a1,c1);quad(m,A,q,f,st*2,s)};
   E([-X+b,H-b,Z],[X-b,H-b,Z],[-X+b,H,Z-b]);E([X-b,H-b,-Z],[-X+b,H-b,-Z],[X-b,H,-Z+b]);E([X,H-b,Z-b],[X,H-b,-Z+b],[X-b,H,Z-b]);E([-X,H-b,-Z+b],[-X,H-b,Z-b],[-X+b,H,-Z+b]);
   E([X-b,b,Z],[X,b,Z-b],[X-b,H-b,Z]);E([X,b,-Z+b],[X-b,b,-Z],[X,H-b,-Z+b]);E([-X+b,b,-Z],[-X,b,-Z+b],[-X+b,H-b,-Z]);E([-X,b,Z-b],[-X+b,b,Z],[-X,H-b,Z-b]);}
  if(o.solid)solids.push({x0:x-Math.abs(X*c)-Math.abs(Z*sn),x1:x+Math.abs(X*c)+Math.abs(Z*sn),z0:z-Math.abs(X*sn)-Math.abs(Z*c),z1:z+Math.abs(X*sn)+Math.abs(Z*c),y0:y,y1:y+h});
 }
 function lathe(m,x,y,z,prof,seg=14,o={}){ // prof [[r,h],...]
  const A=o.axis||'y';const M=(r,h,a)=>{const u=r*Math.cos(a),v=r*Math.sin(a);return A=='y'?[x+u,y+h,z+v]:A=='x'?[x+h,y+u,z+v]:[x+v,y+u,z+h]};
  for(let i=0;i<prof.length-1;i++){const[r0,h0]=prof[i],[r1,h1]=prof[i+1];const L=Math.hypot(r1-r0,h1-h0)||1,nr=(h1-h0)/L,nh=-(r1-r0)/L;
   for(let k=0;k<seg;k++){const a=k/seg*6.28319,b=(k+1)/seg*6.28319;const N=t=>{const u=nr*Math.cos(t),v=nr*Math.sin(t);return A=='y'?[u,nh,v]:A=='x'?[nh,u,v]:[v,u,nh]};
    const p=M(r0,h0,a),q=M(r0,h0,b),r=M(r1,h1,b),s=M(r1,h1,a);const u0=k/seg*(o.su||1),u1=(k+1)/seg*(o.su||1);
    tri(m,p,s,r,N(a),N(a),N(b),[u0,h0],[u0,h1],[u1,h1]);tri(m,p,r,q,N(a),N(b),N(b),[u0,h0],[u1,h1],[u1,h0]);}}
 }
 // soft cushion: superellipsoid
 function cushion(m,x,y,z,w,h,d,o={}){const nx=o.n||12,ny=8;const e=.45;const sg=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);const c=Math.cos(o.ry||0),sn=Math.sin(o.ry||0),cx=Math.cos(o.rx||0),sx=Math.sin(o.rx||0);
  const P=(i,j)=>{const a=i/nx*6.28319,b=(j/ny-.5)*3.14159;let X=sg(Math.cos(b),.6)*sg(Math.cos(a),e)*w/2,Z=sg(Math.cos(b),.6)*sg(Math.sin(a),e)*d/2,Y=sg(Math.sin(b),.7)*h/2;const Y2=Y*cx-Z*sx,Z2=Y*sx+Z*cx;return[x+X*c+Z2*sn,y+Y2,z-X*sn+Z2*c]};
  const N=(i,j)=>{const p=P(i,j);return nrm([p[0]-x,(p[1]-y)*2.2,p[2]-z])};const s=o.s||.6;const U=p=>[(p[0]+p[1]*.5)/s,(p[2]+p[1]*.5)/s];
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=P(i,j),b=P(i+1,j),q=P(i+1,j+1),r=P(i,j+1);tri(m,a,r,q,N(i,j),N(i,j+1),N(i+1,j+1),U(a),U(r),U(q));tri(m,a,q,b,N(i,j),N(i+1,j+1),N(i+1,j),U(a),U(q),U(b));}}
 function drape(m,ax,at,c0,c1,y0,y1,side,o={}){ // curtain hanging in folds; ax 'z' = plane at const z
  const n=Math.ceil((c1-c0)/.035),am=o.am||.045;const P=(i,j)=>{const t=i/n,c=c0+(c1-c0)*t,y=y0+(y1-y0)*j/6,w=Math.sin(t*(c1-c0)*34+Math.sin(j*.7+t*9)*.5)*am*(1-.35*j/6)+Math.sin(t*(c1-c0)*13)*am*.5;const d=at+side*(.09+w);return ax=='z'?[c,y,d]:[d,y,c]};
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=P(i,j),b=P(i+1,j),q=P(i+1,j+1),r=P(i,j+1);let nn=nrm(cross(V(b,a),V(r,a)));const want=ax=='z'?nn[2]*side:nn[0]*side;const U=(ii,jj)=>[ii*.05,jj*.35];
   if(want>0){tri(m,a,b,q,nn,nn,nn,U(i,j),U(i+1,j),U(i+1,j+1));tri(m,a,q,r,nn,nn,nn,U(i,j),U(i+1,j+1),U(i,j+1));}else{nn=nn.map(v=>-v);tri(m,a,q,b,nn,nn,nn,U(i,j),U(i+1,j+1),U(i+1,j));tri(m,a,r,q,nn,nn,nn,U(i,j),U(i,j+1),U(i+1,j+1));}}}
 const fy=f=>f?UP:0;
 /* walls with openings: hole list {c,w,y,h} along the wall */
 function wall(r,ax,at,c0,c1,inward,holes){const y=fy(r.f),H=CEIL;const cuts=[c0,c1];for(const h of holes)cuts.push(h.c-h.w/2,h.c+h.w/2);cuts.sort((a,b)=>a-b);
  const piece=(a,b,y0,y1)=>{if(b-a<.004||y1-y0<.004)return;const dado=r.k!='bath';const seg=(ya,yb,m,s)=>{if(yb<=ya)return;const L=b-a;
     let o,e;if(ax=='z'){if(inward<0){o=[b,y+ya,at];e=[-L,0,0]}else{o=[a,y+ya,at];e=[L,0,0]}}else{if(inward>0){o=[at,y+ya,b];e=[0,0,-L]}else{o=[at,y+ya,a];e=[0,0,L]}}
     quad(m,o,e,[0,yb-ya,0],.2,s,(ax=='z'?o[0]*Math.sign(e[0]):o[2]*Math.sign(e[2]))/s,ya/s)};
     seg(y0,y1,r.wall,r.k=='bath'?.9:r.k=='kitchen'?1.2:1.06)};
  for(let i=0;i<cuts.length-1;i++){const a=cuts[i],b=cuts[i+1];if(b-a<.004)continue;const mid=(a+b)/2;const h=holes.find(h=>mid>h.c-h.w/2&&mid<h.c+h.w/2);
   if(!h)piece(a,b,0,H);else{piece(a,b,0,h.y);piece(a,b,h.y+h.h,H)}
   // skirting and picture rail
   if(!h||h.y>.2){const L=b-a;const m=r.k=='bath'?'white':'walnut';if(ax=='z')box(m,mid,y,at+inward*.012,L,.13,.024,{b:.004,step:.5});else box(m,at+inward*.012,y,mid,.024,.13,L,{b:.004,step:.5});}
   if(r.k!='bath'&&r.k!='kitchen'){const L=b-a;if(ax=='z')box('walnut',mid,y+H-.09,at+inward*.018,L,.05,.036,{b:.004,step:.5});else box('walnut',at+inward*.018,y+H-.09,mid,.036,.05,L,{b:.004,step:.5});}
  }
  // collision strips
  const S=(a,b)=>{if(b-a<.01)return;const y0=y,y1=y+H;if(ax=='z')solids.push({x0:a,x1:b,z0:at-(inward>0?.2:0),z1:at+(inward>0?0:.2),y0,y1});else solids.push({x0:at-(inward>0?.2:0),x1:at+(inward>0?0:.2),z0:a,z1:b,y0,y1})};
  let c=c0;for(const h of [...holes].filter(h=>h.y<.1&&h.walk).sort((a,b)=>a.c-b.c)){S(c,h.c-h.w/2);c=h.c+h.w/2}S(c,c1);
 }
 for(const r of ROOMS){RM=r.id;const y=fy(r.f);
  const hs=(ax,at,side)=>{const o=[];for(const d of DOORS)if(d.f==r.f&&d.a==ax&&Math.abs(d.at-at)<.01&&d.r.includes(r.id))o.push({c:d.c,w:d.w,y:0,h:2.08,walk:1});for(const w of WINDOWS)if(w.r==r.id&&w.a==ax&&Math.abs(w.at-at)<.01)o.push({c:w.c,w:w.w,y:w.y,h:w.h});
   if(r.id==0&&ax=='z'&&at==8)o.push({c:FRONT.x,w:.95,y:0,h:2.08});if(r.id==2&&ax=='z'&&at==2.5)o.push({c:BACK.x,w:.95,y:0,h:2.08});if(r.id==3&&ax=='z'&&at==8)o.push({c:INNER.x,w:.9,y:0,h:2.05});return o};
  wall(r,'z',r.z0,r.x0,r.x1,1,hs('z',r.z0));wall(r,'z',r.z1,r.x0,r.x1,-1,hs('z',r.z1));wall(r,'x',r.x0,r.z0,r.z1,1,hs('x',r.x0));wall(r,'x',r.x1,r.z0,r.z1,-1,hs('x',r.x1));
  // floor and ceiling (with the stairwell cut out)
  const fl=(x0,x1,z0,z1)=>quad(r.floor,[x0,y,z1],[x1-x0,0,0],[0,0,-(z1-z0)],.22,r.floor=='bathfloor'?.8:r.floor=='kitfloor'?1.7:2,x0/2,-z1/2);const cg=(x0,x1,z0,z1)=>quad('ceil',[x0,y+CEIL,z0],[x1-x0,0,0],[0,0,z1-z0],.28,2);
  if(r.id==3){fl(5,6.4,0,8);fl(4,5,0,1.5);fl(4,5,5.5,8);cg(4,6.4,0,8)}else if(r.id==0){fl(4,6.4,0,8);cg(5,6.4,0,8);cg(4,5,0,1.5);cg(4,5,5.5,8);
    quad('hallpaper',[5,CEIL,5.5],[0,0,-4],[0,UP-CEIL,0],.3);quad('hallpaper',[4,CEIL,5.5],[1,0,0],[0,UP-CEIL,0],.3);quad('hallpaper',[5,CEIL,1.5],[-1,0,0],[0,UP-CEIL,0],.3);quad('hallpaper',[4,CEIL,1.5],[0,0,4],[0,UP-CEIL,0],.3);
    // the wall beside the stairwell above the ceiling line
  }else{fl(r.x0,r.x1,r.z0,r.z1);cg(r.x0,r.x1,r.z0,r.z1)}
 }
 /* door linings */
 function lining(ax,at,c,w,h,f,room,depth=.2){RM=room;const y=fy(f);const m='walnut';for(const s of[-1,1]){if(ax=='x')box(m,at,y,c+s*(w/2-.02),depth+.05,h,.04,{b:.006});else box(m,c+s*(w/2-.02),y,at,.04,h,depth+.05,{b:.006});}
  if(ax=='x')box(m,at,y+h-.04,c,depth+.05,.04,w,{b:.006});else box(m,c,y+h-.04,at,w,.04,depth+.05,{b:.006});
  for(const q of[-1,1])for(const s of[-1,1]){const o=q*(depth/2*.0+.015);if(ax=='x')box(m,at+o,y,c+s*(w/2+.045),.03,h+.09,.09,{b:.008});else box(m,c+s*(w/2+.045),y,at+o,.09,h+.09,.03,{b:.008});}
  for(const q of[-1,1]){const o=q*.015;if(ax=='x')box(m,at+o,y+h,c,.03,.09,w+.0,{b:.008});else box(m,c,y+h,at+o,w,.09,.03,{b:.008});}}
 for(const d of DOORS)lining(d.a,d.at,d.c,d.w,2.08,d.f,d.r[0],.02);
 // open door leaves, folded back against the walls inside the rooms
 function leaf(x,z,f,along,room,hinge,mat='walnut'){RM=20;/* hung again every frame, see View.doors */const y=fy(f);const w=.9;const W=along=='x'?[w,.04]:[.04,w];box(mat,x,y+.01,z,W[0],2.03,W[1],{b:.006});
  for(const[py,ph]of[[.2,.7],[1.05,.8]])for(const s of[-1,1])for(const k of[-1,1]){const ox=along=='x'?k*.21:s*.022,oz=along=='x'?s*.022:k*.21;box(mat,x+ox,y+py,z+oz,along=='x'?.3:.012,ph,along=='x'?.012:.3,{b:.005});}
  for(const s of[-1,1])lathe('brass',x+(along=='x'?hinge*.37:s*.06),y+1.0,z+(along=='x'?s*.06:hinge*.37),[[0,-.03],[.026,-.02],[.03,0],[.026,.02],[0,.03]],10);}
 leaf(3.52,7.24,0,'x',1,-1);leaf(6.88,5.13,0,'x',2,1);leaf(3.52,6.17+0,1,'x',4,-1);leaf(6.88,7.24,1,'x',5,1);leaf(6.88,.58,1,'x',6,1);leaf(3.52,1.28,1,'x',7,-1);RM=7;
 /* front, back and inner doors (closed) */
 function shut(cx,z,f,room,s,o={}){RM=room;const y=fy(f),m=o.m||'paint';lining('z',z,cx,.95,2.08,f,room,.1);const zz=z+s*-.02;RM=o.inner?12:room==0?10:11;box(m,cx,y,zz,.88,2.04,.05,{b:.006,step:.2});
  if(!o.inner){for(const k of[-1,1])for(const[py,ph]of[[.18,.62],[1.0,.9]]){box(m,cx+k*.205,y+py,zz+s*.03,.31,ph,.018,{b:.008});box(m,cx+k*.205,y+py+.05,zz+s*.042,.21,ph-.1,.014,{b:.01});}
   lathe('brass',cx,y+1.54,zz+s*.045,[[.026,-.01],[.026,.012],[.014,.016],[.0,.006]].map(([r,h])=>[r,h*s]),12,{axis:'z'});box('brass',cx-.36,y+1.0,zz+s*.03,.05,.16,.01,{b:.003});lathe('brass',cx-.36,y+1.1,zz+s*.075,[[0,-.025],[.026,-.018],[.03,0],[.026,.018],[0,.025]],10);
   for(const yy of[1.3,1.82,.28])box('metal',cx-.33,y+yy,zz+s*.035,.18,.035,.02,{b:.006});box('brass',cx-.2,y+1.42,zz+s*.03,.2,.012,.012,{b:.002});}
  solids.push({x0:cx-.5,x1:cx+.5,z0:z-.1,z1:z+.1,y0:y,y1:y+2.6});}
 shut(FRONT.x,FRONT.z,0,0,-1);shut(BACK.x,BACK.z,0,2,1,{m:'white'});
 shut(INNER.x,INNER.z,1,3,-1,{m:'planks',inner:1});RM=12; // the door that should not be there: raw, older than the house, nailed shut
 for(const[yy,a]of[[.45,.08],[1.0,-.05],[1.62,.10]]){const y=UP+yy;for(let i=-6;i<6;i++)box('oak',INNER.x+i*.1+.05,y+a*(i*.1)*1.2,7.925,.102,.13,.03,{b:.002});for(const s of[-1,1])for(const q of[.03,.09])lathe('metal',INNER.x+s*.52,y+a*s*.6+q,7.905,[[.012,0],[0,-.012]],6,{axis:'z'});}
 lathe('metal',INNER.x+.34,UP+.93,7.93,[[.02,0],[.035,-.05],[.02,-.07],[0,-.07]],10,{axis:'z'});
 /* windows: frame, bars, dark glass, curtains, rail */
 for(const w of WINDOWS){RM=w.r;const r=ROOMS[w.r],y=fy(r.f)+w.y;const inn=w.a=='z'?(w.at==r.z0?1:-1):(w.at==r.x0?1:-1);const P=(m,c,yy,d,cw,ch,cd,o)=>w.a=='z'?box(m,c,yy,w.at+inn*d,cw,ch,cd,o):box(m,w.at+inn*d,yy,c,cd,ch,cw,o);
  const f='white';P(f,w.c-w.w/2+.03,y,-.03,.06,w.h,.12);P(f,w.c+w.w/2-.03,y,-.03,.06,w.h,.12);P(f,w.c,y+w.h-.06,-.03,w.w,.06,.12);P(f,w.c,y,-.03,w.w,.06,.12);P(f,w.c,y+.06,-.05,.04,w.h-.12,.05);P(f,w.c,y+w.h*.62,-.05,w.w-.1,.035,.05);P(f,w.c,y-.05,.05,w.w+.16,.045,.18);
  const g=w.w/2-.05;const at=w.at-inn*.07;if(w.a=='z')quad('glass',inn>0?[w.c-g,y+.05,at]:[w.c+g,y+.05,at],[inn*2*g,0,0],[0,w.h-.1,0],1,1,0,0,true);else quad('glass',inn>0?[at,y+.05,w.c+g]:[at,y+.05,w.c-g],[0,0,-inn*2*g],[0,w.h-.1,0],1,1,0,0,true);
  if(r.id!=7&&r.id!=2){const top=y+w.h+.14,bot=r.id==1?fy(r.f)+.04:y-.3;const gap=.30*w.w;drape('curtain',w.a,w.at,w.c-w.w/2-.28,w.c-gap*.55,bot,top,inn);drape('curtain',w.a,w.at,w.c+gap*.55,w.c+w.w/2+.28,bot,top,inn);
   if(w.a=='z')lathe('brass',w.c-w.w/2-.36,top+.01,w.at+inn*.10,[[0,-.03],[.03,-.02],[.014,.02],[.014,w.w+.7],[.03,w.w+.74],[0,w.w+.77]],8,{axis:'x'});else lathe('brass',w.at+inn*.10,top+.01,w.c-w.w/2-.36,[[0,-.03],[.03,-.02],[.014,.02],[.014,w.w+.7],[.03,w.w+.74],[0,w.w+.77]],8,{axis:'z'});}
  if(r.id==2){for(let i=0;i<9;i++){const yy=y+w.h-.07-i*.052;P('white',w.c,yy,.03,w.w-.04,.006,.045,{b:.001,rx:0});}}}
 /* stairs */
 RM=0;{const n=16,rise=UP/n,run=4/n;for(let i=0;i<n;i++){const z=5.5-run*(i+.5);box('floorwood',4.5,i*rise,z,1.0,rise-.03,run,{b:.002,s:1.4,step:.25});box('walnut',4.5,(i+1)*rise-.03,z+.02,1.0,.03,run+.05,{b:.008,step:.25});
   box('red',4.5,(i+1)*rise,z+.01,.56,.008,run+.03,{b:.001,step:.2});quad('red',[4.22,i*rise+.01,z+run/2+.002],[.56,0,0],[0,rise-.02,0],.2);
   for(const k of[.25,.75]){const zz=5.5-run*(i+k),yy=(i+1)*rise;lathe('walnut',4.97,yy,zz,[[.014,0],[.022,.08],[.014,.2],[.018,.5],[.012,.8]],6);}}
  // stringer + hand rail
  for(let i=0;i<20;i++){const t=(i+.5)/20;box('walnut',4.97,t*UP+.86,5.5-4*t,.06,.05,.30,{b:.012,rx:.627});}
  for(let i=0;i<n;i++){const z=5.5-run*(i+.5);quad('livpaper'==0?'':'hallpaper',[5.0,0,z+run/2],[0,0,-run],[0,(i+1)*rise,0],.25,1.06,-z,0);}
  box('walnut',4.97,0,5.56,.1,1.12,.1,{b:.014});lathe('walnut',4.97,1.12,5.56,[[.03,0],[.06,.05],[.06,.08],[0,.13]],10);
  solids.push({x0:4.94,x1:5.02,z0:1.5,z1:5.6,y0:0,y1:UP-.05});}
 RM=3;{ // landing balustrade
  for(let z=1.6;z<5.5;z+=.13)lathe('walnut',5.02,UP,z,[[.014,0],[.024,.1],[.014,.25],[.018,.55],[.012,.86]],6);box('walnut',5.02,UP+.86,3.5,.07,.05,4.05,{b:.014});for(let x=4.1;x<5;x+=.13)lathe('walnut',x,UP,5.52,[[.014,0],[.024,.1],[.014,.25],[.018,.55],[.012,.86]],6);box('walnut',4.5,UP+.86,5.52,1.05,.05,.07,{b:.014});box('walnut',5.02,UP,5.52,.1,1.05,.1,{b:.014});box('walnut',5.02,UP,1.5,.1,1.05,.1,{b:.014});
  solids.push({x0:4.98,x1:5.07,z0:1.45,z1:5.55,y0:UP-.3,y1:UP+1.1},{x0:4,x1:5.06,z0:5.47,z1:5.56,y0:UP-.3,y1:UP+1.1});}
 /* lamps */
 for(const r of ROOMS){RM=r.id;const[x,y,z]=r.lamp;const top=fy(r.f)+CEIL;lathe('brass',x,top,z,[[0,-.05],[.07,-.03],[.08,0]].map(a=>a),12);lathe('dark',x,y+.12,z,[[.006,0],[.006,top-y-.14]],5);
  if(r.id==1){for(let i=0;i<4;i++){const a=i*1.5708+.4;const X=x+Math.cos(a)*.17,Z=z+Math.sin(a)*.17;lathe('screen',X,y,Z,[[.075,-.07],[.06,-.02],[.03,.03],[.0,.05]],10);lathe('brass',x+Math.cos(a)*.09,y+.06,z+Math.sin(a)*.09,[[0,-.01],[.03,0],[0,.01]],6);}
   for(let i=0;i<4;i++){const a=i*1.5708+.05;box('walnut',x+Math.cos(a)*.42,y+.17,z+Math.sin(a)*.42,.56,.008,.14,{ry:-a,b:.002});}lathe('brass',x,y+.08,z,[[0,-.03],[.07,0],[.09,.08],[.05,.14],[0,.15]],12);}
  else if(r.id==7||r.id==2)lathe('screen',x,y,z,[[0,-.06],[.09,-.04],[.12,.03],[.06,.1],[0,.12]],14);
  else{lathe('curtain',x,y,z,[[.20,-.10],[.11,.12]],16);lathe('curtain',x,y,z,[[.11,.12],[.20,-.10]],16);lathe('screen',x,y,z,[[0,-.06],[.035,-.04],[.04,0],[.02,.05]],8);}}
 /* hall */
 RM=0;box('walnut',6.18,.72,6.6,.36,.03,.9,{solid:1});for(const s of[-1,1])for(const t of[-1,1])box('walnut',6.18+s*.14,0,6.6+t*.4,.04,.72,.04);box('walnut',6.18,.56,6.6,.34,.16,.86);
 // telephone
 box('dark',6.2,.75,6.6,.18,.07,.2,{b:.02});lathe('dark',6.2,.82,6.6,[[.06,0],[.05,.03],[0,.035]],12);for(const s of[-1,1])lathe('dark',6.2,.88,6.6+s*.1,[[0,-.02],[.035,-.015],[.03,.02],[0,.03]],8);box('dark',6.2,.89,6.6,.03,.025,.2,{b:.01});
 // covered mirror
 box('walnut',6.37,1.0,1.0,.05,1.1,.7,{b:.02});drape('bed','x',6.38,.6,1.4,.86,2.16,-1,{am:.028});
 // gun rack
 for(const z of[2.0,2.6]){box('walnut',6.36,1.3,z,.06,.3,.06);box('walnut',6.30,1.36,z,.1,.03,.05);}box('walnut',6.385,1.38,2.3,.02,.14,.9);
 // coats
 box('walnut',6.385,1.75,7.6,.02,.1,.6);for(const[z,m]of[[7.4,'dark'],[7.62,'curtain'],[7.8,'red']])cushion(m,6.27,1.2,z,.2,1.0,.24);
 // family pictures: the faces are scratched out
 for(const[z,y,w,h]of[[7.62,1.4,.34,.44],[2.0,1.5,.3,.38]]){} box('dark',4.02,1.36,7.62,.03,.42,.34);quad('picture',[4.04,1.39,7.62+.14],[0,0,-.28],[0,.36,0],1,1,0,0,true);
 box('rug',5.7,.003,6.9,1.05,.012,1.6,{b:.002,s:1.3});
 /* living */
 RM=1;{const sx=-.42,sz=4.95; // sofa against the west wall
  box('sofa',sx-.02,.12,sz,.86,.26,2.1,{b:.03,s:.7,solid:1});cushion('sofa',sx+.05,.34,sz-.5,.78,.2,1.0,{s:.7});cushion('sofa',sx+.05,.34,sz+.5,.78,.2,1.0,{s:.7});cushion('sofa',sx-.33,.68,sz-.5,.24,.55,1.0,{s:.7});cushion('sofa',sx-.33,.68,sz+.5,.24,.55,1.0,{s:.7});for(const s of[-1,1])cushion('sofa',sx,.44,sz+s*1.1,.88,.5,.24,{s:.7});for(const s of[-1,1])for(const t of[-1,1])box('walnut',sx+s*.36,0,sz+t*.98,.06,.12,.06);cushion('bed',sx-.12,.66,sz+.72,.16,.4,.42,{ry:.3});cushion('red',sx-.1,.64,sz-.7,.15,.36,.4,{ry:-.3});}
  box('walnut',1.0,.36,4.95,.6,.045,1.25,{solid:1,b:.015});for(const s of[-1,1])for(const t of[-1,1])box('walnut',1.0+s*.24,0,4.95+t*.55,.045,.36,.045);box('white',1.05,.405,4.7,.21,.012,.3,{ry:.3,b:.002});lathe('white',.9,.405,5.25,[[.0,0],[.035,.004],[.04,.09],[.034,.09],[.03,.01],[0,.01]],12);
  box('rug',1.1,.002,4.95,2.2,.014,2.9,{b:.003,s:1.7});
  // tv cabinet on the east wall
  box('walnut',3.72,.0,4.4,.46,.56,1.2,{solid:1,b:.012});for(const s of[-1,1]){box('oak',3.48,.06,4.4+s*.29,.015,.44,.52,{b:.004});lathe('brass',3.46,.3,4.4+s*.06,[[0,-.012],[.014,0],[0,.012]],8);}
  box('dark',3.72,.56,4.4,.44,.5,.66,{b:.03});box('walnut',3.50,.585,4.4,.03,.45,.63,{b:.01});quad('screen',[3.484,.63,4.4-.27+.0],[0,0,.40],[0,.35,0],.1,1,0,0,true);for(const q of[.93,.82])lathe('metal',3.482,q,4.63,[[.024,0],[.02,-.02],[0,-.02]],10,{axis:'x'});for(const s of[-1,1])lathe('metal',3.72,1.06,4.4,[[.004,0],[.003,.02]],4);
  // glass cabinet
  box('walnut',1.4+.0,.0,2.24,1.1,.8,.44,{solid:1,b:.012});box('walnut',1.4,.8,2.2,1.1,.05,.36);for(const s of[-1,1])box('walnut',1.4+s*.53,.85,2.2,.04,.75,.36);box('walnut',1.4,1.6,2.2,1.16,.05,.4);box('dark',1.4,.85,2.05,1.04,.75,.03);box('walnut',1.4,1.2,2.2,1.04,.02,.32);for(let i=0;i<7;i++)lathe('white',.98+i*.14,i%2?.85:1.22,2.22,[[0,0],[.03,.004],[.045+.01*(i%3),.08+.03*(i%3)],[.035,.09+.03*(i%3)],[0,.09]],10);for(const s of[-1,1])box('oak',1.4+s*.27,.08,2.47,.5,.62,.012,{b:.004});
  // armchair
  box('sofa',3.35,.12,6.0-.35,.7,.24,.7,{b:.03,ry:.0,s:.7,solid:1});cushion('sofa',3.3,.42,5.65,.62,.18,.6,{s:.7});cushion('sofa',3.62,.66,5.65,.2,.7,.66,{s:.7});for(const s of[-1,1])cushion('sofa',3.36,.46,5.65+s*.36,.7,.36,.17,{s:.7});
  // radio table? standard lamp, frames, plant, fan
  lathe('brass',-.6,0,7.5,[[.0,0],[.14,.01],[.13,.03],[.015,.05],[.012,1.45]],12);lathe('curtain',-.6,1.45,7.5,[[.22,-.1],[.13,.2]],16);lathe('curtain',-.6,1.45,7.5,[[.13,.2],[.22,-.1]],16);solids.push({x0:-.75,x1:-.45,z0:7.35,z1:7.65,y0:0,y1:1.6});
  for(const[z,y,w,h]of[[7.6,1.35,.42,.55],[3.1,1.4,.5,.38],[2.55,1.35,.3,.4]]){box('dark',3.985,y,z,.03,h,w,{b:.008});quad('picture',[3.965,y+.03,z-w/2+.03],[0,0,w-.06],[0,h-.06,0],1,1,0,0,true);}
  for(const[z,y,w,h]of[[3.0,1.35,.5,.62],[6.3,1.45,.36,.46]]){box('dark',-.985,y,z,.03,h,w,{b:.008});quad('picture',[-.965,y+.03,z+w/2-.03],[0,0,-w+.06],[0,h-.06,0],1,1,0,0,true);}
 /* kitchen */
 RM=2;box('oak',7.95,0,2.82,1.9-.9,.86,.6,{solid:1,b:.008});box('white',7.95,.86,2.83,1.02,.035,.64,{b:.008});box('white',7.0-.05,0,2.86,.66,1.72,.66,{solid:1,b:.05});box('metal',7.24,.95,3.2,.02,.35,.03,{b:.006});box('dark',6.95,1.18,3.192,.6,.008,.01,{b:.001});
  box('white',8.75,0,2.82,.58,.88,.6,{solid:1,b:.02});for(const s of[-1,1])for(const t of[-1,1])lathe('dark',8.75+s*.14,.88,2.82+t*.13,[[.0,.0],[.09,.0],[.09,.014],[.0,.014]],12);box('dark',8.75,.2,3.125,.44,.4,.012,{b:.004});box('metal',8.75,.68,3.14,.42,.02,.03,{b:.005});for(let i=0;i<4;i++)lathe('dark',8.55+i*.13,.78,3.125,[[.02,0],[.018,.03],[0,.03]],8,{axis:'z'});
  lathe('metal',8.88,.895,2.95,[[0,0],[.09,.002],[.1,.05],[.085,.13],[.03,.15],[.02,.17],[0,.175]],14);
  for(const s of[0,1])box('oak',7.72+s*.47,.1,3.125,.44,.7,.014,{b:.006});box('oak',7.95,1.5,2.68,1.0,.65,.34,{b:.008});for(const s of[0,1])box('oak',7.72+s*.47,1.53,2.855,.44,.6,.014,{b:.006});lathe('metal',7.8,.9,2.78,[[0,0],[.15,.0],[.16,.008],[0,.009]],14);
  // table + chairs
  box('oak',9.0,.72,5.2,.8,.04,1.3,{b:.01});solids.push({x0:8.6,x1:9.4,z0:4.55,z1:5.85,y0:0,y1:.76});for(const s of[-1,1])for(const t of[-1,1])box('oak',9.0+s*.34,0,5.2+t*.58,.055,.72,.055);lathe('red',9.05,.76,5.0,[[0,0],[.05,.0],[.11,.05],[.1,.05],[.045,.01],[0,.01]],14);lathe('glass'==0?'':'white',8.8,.76,5.5,[[0,0],[.03,0],[.034,.1],[.03,.1],[.026,.01],[0,.01]],10);
  const chair=(x,z,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),P=(a,b)=>[x+a*c+b*s,z-a*s+b*c];const[q,w]=P(0,0);box('oak',q,.44,w,.4,.035,.4,{ry,b:.01});for(const a of[-1,1])for(const b of[-1,1]){const[e,f]=P(a*.17,b*.17);box('oak',e,0,f,.035,b<0?.95:.44,.035,{ry,b:.004})}for(const yy of[.62,.78,.9]){const[e,f]=P(0,-.17);box('oak',e,yy,f,.34,.05,.018,{ry,b:.004})}solids.push({x0:x-.2,x1:x+.2,z0:z-.2,z1:z+.2,y0:0,y1:.9})};
  chair(9.75,5.0,-1.4);chair(9.0,4.2,.2);chair(8.25,5.75,1.9);
  box('oak',10.72,0,3.45,.5,.88,.9,{solid:1,b:.008});box('walnut',10.7,.88,3.3,.2,.24,.42,{b:.02});quad('curtain',[10.595,.92,3.2-.08],[0,0,.22],[0,.16,0],1);lathe('brass',10.6,1.0,3.42,[[.03,0],[.026,-.02],[0,-.02]],12,{axis:'x'});
  box('metal',6.44,1.25,3.2,.07,.42,.32,{b:.01});box('dark',6.485,1.3,3.2,.02,.32,.24,{b:.004});
  // mattresses on the floor
  for(const[x,z]of[[7.6,7.2],[9.9,7.2]]){cushion('bed',x,.05,z,1.9,.12,.8,{s:1});cushion('bed',x-.72,.13,z,.34,.12,.5)}
 /* back bedroom */
 const bed=(x,z,room,ry=0,blanket='bed')=>{RM=room;const y=fy(ROOMS[room].f);const W=ry?.95:2.0,D=ry?2.0:.95;box('walnut',x,y+.16,z,W,.14,D,{solid:1,b:.01});cushion('bed',x,y+.40,z,W-.02,.24,D-.02,{s:1.1,n:16});const hx=ry?0:-1,hz=ry?-1:0;box('walnut',x+hx*1.0,y,z+hz*1.0,ry?.98:.06,1.0,ry?.06:.98,{b:.015});box('walnut',x-hx*1.0,y,z-hz*1.0,ry?.98:.06,.62,ry?.06:.98,{b:.015});cushion('white',x+hx*.74,y+.54,z+hz*.74,ry?.62:.36,.14,ry?.36:.62);cushion(blanket,x-hx*.35,y+.46,z-hz*.35,ry?1.0:1.35,.20,ry?1.35:1.0,{s:.8,n:16});for(const s of[-1,1])for(const t of[-1,1])box('walnut',x+s*(W/2-.05),y,z+t*(D/2-.05),.06,.17,.06)};
 bed(.05,4.25,4,0,'curtain');bed(.05,6.9,4,0,'sofa');RM=4;box('walnut',-.72,UP,5.55,.44,.6,.5,{solid:1});lathe('brass',-.72,UP+.6,5.55,[[0,0],[.06,.01],[.02,.04],[.015,.2]],10);lathe('curtain',-.72,UP+.86,5.55,[[.12,-.06],[.07,.1]],12);
 box('walnut',2.0,UP,3.45,.9,1.85,.46,{solid:1,b:.015});for(const s of[-1,1])box('oak',2.0+s*.21,UP+.1,3.69,.4,1.65,.014,{b:.006});
 box('rug',1.9,UP+.002,5.6,1.5,.012,1.9,{s:1.5,b:.002});
 /* sewing room */
 bed(10.0,4.8,5,0,'red');RM=5;cushion('bed',9.0,UP+.05,6.9,1.9,.12,.8,{s:1});cushion('white',8.25,UP+.13,6.9,.34,.12,.5);box('oak',10.6,UP+.7,7.2,.5,.04,1.0,{solid:1});for(const s of[-1,1])box('metal',10.6,UP,7.2+s*.42,.4,.7,.04);box('dark',10.6,UP+.74,7.2,.14,.05,.4,{b:.015});box('dark',10.6,UP+.79,7.38,.09,.2,.08,{b:.02});box('dark',10.6,UP+.95,7.22,.08,.07,.36,{b:.02});lathe('dark',10.6,UP+.98,7.45,[[.06,0],[.06,.02],[0,.02]],12,{axis:'z'});
 lathe('curtain',7.0,UP,5.6,[[.0,.75],[.15,.78],[.19,1.0],[.14,1.2],[.2,1.42],[.18,1.5],[.05,1.56],[.05,1.66],[0,1.67]],14);lathe('walnut',7.0,UP,5.6,[[.16,0],[.16,.02],[.02,.04],[.02,.76]],10);solids.push({x0:6.85,x1:7.15,z0:5.45,z1:5.75,y0:UP,y1:UP+1.6}); // dressmaker's dummy
 /* our room */
 bed(9.9,1.1,6,0,'sofa');bed(9.9,2.75,6,0,'curtain');RM=6;box('walnut',7.6,UP,3.72,1.0,.85,.44,{solid:1,b:.012});for(let i=0;i<3;i++){box('oak',7.6,UP+.07+i*.26,3.49,.92,.23,.014,{b:.006});for(const s of[-1,1])lathe('brass',7.6+s*.25,UP+.18+i*.26,3.47,[[.015,.01],[.013,-.012],[0,-.014]],8,{axis:'z'});}
 box('rug',8.3,UP+.002,1.9,1.1,.012,1.7,{s:1.5,b:.002});
 /* bathroom */
 RM=7;{const x=1.75,z=1.95,y=UP;box('white',x,y,z,1.44,.12,.72,{b:.02});for(const s of[-1,1]){box('white',x,y+.1,z+s*.33,1.5,.46,.06,{b:.02});box('white',x+s*.72,y+.1,z,.06,.46,.7,{b:.02});}box('white',x,y+.12,z,1.4,.02,.62);solids.push({x0:1.0,x1:2.5,z0:1.59,z1:2.31,y0:y,y1:y+.56});lathe('metal',1.12,y+.56,z,[[.015,0],[.015,.16],[.03,.17],[0,.19]],8);box('metal',1.18,y+.68,z,.14,.025,.025);
  for(let i=0;i<1;i++)drape('bed','z',2.42,1.0,1.7,y+.2,y+2.1,-1,{am:.03});
  box('white',3.3,y,2.8,.16,.75,.2,{b:.03});lathe('white',3.3,y+.72,2.72,[[0,0],[.1,.02],[.24,.14],[.25,.17],[.2,.16],[.0,.08]],16);solids.push({x0:3.05,x1:3.55,z0:2.5,z1:3,y0:y,y1:y+.9});box('metal',3.3,y+1.25,2.985,.5,.65,.02,{b:.006});box('bed',3.3,y+1.2,2.965,.56,.74,.012,{b:.004}); // mirror covered too
  box('white',1.45,y,.36,.36,.36,.5,{b:.06,solid:1});cushion('white',1.45,y+.4,.38,.4,.06,.48);box('white',1.45,y+.42,.12,.42,.36,.18,{b:.03});}
 /* porch + front of house for the peephole and windows */
 return {B,solids};
}
export function pack(){ // flat arrays, materials in order
 const {B,solids}=build();const groups=[];let n=0;for(const m of MATS)n+=B[m].p.length/3;const p=new Float32Array(n*3),nn=new Float32Array(n*3),u=new Float32Array(n*2),r=new Uint8Array(n);let o=0;
 for(let i=0;i<B.picture.u.length;i+=2){const k=Math.floor(i/12);B.picture.u[i]=(B.picture.u[i]+k%3)/3;B.picture.u[i+1]=(B.picture.u[i+1]+(k<3?1:0))/2}
 for(const m of MATS){const g=B[m],c=g.p.length/3;if(!c)continue;p.set(g.p,o*3);nn.set(g.n,o*3);u.set(g.u,o*2);r.set(g.r,o);groups.push({m,start:o,count:c});o+=c;}
 return{n,p,nn,u,r,groups,solids};}
