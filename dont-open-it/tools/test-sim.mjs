// Plays whole games without a screen, with careful, careless and random players. node tools/test-sim.mjs [games]
import {Sim} from '../src/sim.js';import {POI} from '../src/house.js';
const N=+process.argv[2]||300,OFF=+process.argv[3]||0,ends={},err=[];let kn=0,stuck=0,good=0,wrong=0;
for(let i=0;i<N;i++){const style=['careful','open','random','shut'][i%4];const np=1+(i%3==0?1:0);const s=new Sim((i+OFF)*7919+3,()=>{},{fast:1});for(let p=0;p<np;p++)s.join('p'+p,'P'+p,'p'+(p+1));let r=i+1;const R=n=>{r=(r*1103515245+12345)&0x7fffffff;return (r>>>12)%n};let t=0;
 try{while(!s.S.over&&t<9000){s.tick(.5);t++;const S=s.S;if(t%25==0)JSON.stringify(s.view());
  for(let p=0;p<np;p++){const id='p'+p;if(S.players[id].hp<=0)continue;const ks=Object.keys(S.conv).filter(k=>S.conv[k].ps.includes(id));
   if(ks.length){const k=ks[0],c=S.conv[k];const f=q=>c.opts.findIndex(o=>o.k.startsWith(q));let j=R(c.opts.length);
     if(style!='random'){j=-1;if(k=='front'&&S.door.front){const kd=S.door.front.kind;if(kd=='soldier'){j=f('s_ph');if(j<0)j=s.sec.front.real?f('s_open'):f('s_no');}else if(kd=='landlord'){j=f('l_ask');if(j<0)j=f('l_no')}else if(kd=='player')j=f('p_in');else{j=f('e_');if(j<0){const g=s.sec.front.g;const bad=style=='careful'?g._s.breath>1:style=='shut'?R(3)>0:false;j=bad||s.freeSpot()<0?f('turn'):f('in')}}}
      else if(S.guests[k]&&style=='careful'){j=f('gift');if(j<0)j=f('e_');if(j<0&&!S.guests[k].dn){S.guests[k].dn=1;j=f('exam')}if(j<0){const g=S.guests[k];const rv=Object.values(g.res),hits=rv.length>2&&rv.reduce((a,b)=>a+b,0)/rv.length>1.15?2:0;j=hits>=2?f('evict2'):-1;if(j<0&&hits>=2)j=f('evict');if(j<0)j=f('ev1');if(j<0)j=f('x');if(j<0)j=f('back')}}
      if(j<0)j=f('dusk');if(j<0)j=f('x');if(j<0)j=0}
     else if(c.opts[j].k=='pry2'&&R(4))j=1;
     s.act(id,'opt',{k,i:j,n:c.n});}
   else if(S.phase=='late'){if(!S.players[id].bed)s.act(id,'sleep')}
   else if(S.phase=='day'){if(!S.tv)s.act(id,'talk','tv');else{const g=s.inside().find(g=>!g.vis);if(g&&style!='shut'){g.vis=1;g.dn=0;s.act(id,'talk',g.k)}else{for(const g of s.inside())g.vis=0;s.act(id,'talk','switch')}}}
   else if(S.door.front&&!Object.values(S.players).slice(0,p).some(q=>q.hp>0))s.act(id,'talk','front');else if(!S.power)s.act(id,'fuse');else if(style=='random'&&t%9==0)s.act(id,'talk',['inner','phone','tv','mirror','photo','back','bed','letter',...Object.keys(S.guests)][R(8+Object.keys(S.guests).length)]);
   s.input(id,{p:[5.7,0,5],y:0,t:0})}
 }}catch(e){err.push(style+' '+i+' '+e.stack.split('\n').slice(0,3).join(' '))}
 if(!s.S.over){stuck++;if(stuck<4)console.log('stuck',i,style,s.S.night,s.S.phase,JSON.stringify(s.S.door),Object.keys(s.S.conv),s.q?.length)}
 if(style=='careful')for(const g of Object.values(s.S.guests))if(g.fate=='sent out')g._l?good++:wrong++;const e=style+':'+(s.S.over?.id||'-');ends[e]=(ends[e]||0)+1;}
console.log('right to throw out',good,'wrong',wrong);console.log(ends,'stuck',stuck,'errors',err.length,err.slice(0,3));process.exit(err.length||stuck?1:0);
