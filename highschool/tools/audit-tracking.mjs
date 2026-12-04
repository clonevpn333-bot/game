// Plays every main quest down many random routes and reports days where a STARTED quest has
// no step the tracker can find (what the HUD shows as "no step open right now").
// Usage: node tools/audit-tracking.mjs [runs=8] [mission] [safe]
import { createRequire } from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const runs=+(process.argv[2]||8),only=process.argv[3]&&process.argv[3]!=='-'?process.argv[3]:null,safe=process.argv[4]==='safe';
const b=await chromium.launch();const p=await b.newPage();
await p.addInitScript(()=>{localStorage.clear();window.HS_TEST={errs:[],logs:[],auto:0,err(e){this.errs.push(String(e&&e.stack||e))},log(){}}});
await p.goto('file://'+process.cwd()+'/'+(safe?'dist/highschool-safe.html':'index.html'));await p.waitForFunction(()=>window.HS&&HS.MIS);
const res=await p.evaluate(async([runs,only])=>{
 const out=[];const ids=[...MAINQ].concat(['opbinbag','abbyarc','seanarc','stepsarc']).filter((m,i,a)=>a.indexOf(m)===i&&MIS[m]&&MIS[m].parts&&!/^crew/.test(m)&&(!only||m===only));
 const R0=Math.random;
 for(const m of ids)for(let run=0;run<runs;run++){
  let s=(run+1)*2654435761>>>0;Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  HS.reset();P.cal=1;P.calStarted=1;let D0=HS.freshD();D0.dayType='odd';HS.D=D0;
  const stalls=[];let steps=0,err=null,started=false,deaths=0;
  for(let day=1;day<=11&&!HS.D.done[m];day++){
   P.cal=day;const D=HS.D;D.dayType=day%2?'odd':'even';D.weekend=false;if(typeof applyDay==='function')applyDay(D.dayType);
   for(const k of DAILY_F)delete D.f[k];D.dead={};
   let any=false;
   for(let per=0;per<=8&&!D.done[m];per++){
    D.period=per;
    for(let tries=0;tries<2&&!D.done[m];tries++){
     const list=thingsAt(per).filter(t=>t.mis===m);if(!list.length)break;any=true;
     const t=list[Math.floor(Math.random()*list.length)];
     const h=t.spot?SPOTS.find(s=>s.mis===m&&s.room===t.room&&(s.period==null||[].concat(s.period).includes(per))&&(!s.cond||s.cond())):HOOKS.find(h=>h.mis===m&&h.room===t.room&&(h.period==null||[].concat(h.period).includes(per))&&(!h.cond||h.cond())&&hookPresent(h,per));
     if(!h)break;D.room=h.room;try{HS.buildRoom(h.room)}catch(e){}
     const before=JSON.stringify([D.mp[m],D.done[m],D.f]);const snap=JSON.stringify(D);
     try{await Promise.race([h.run(),new Promise((_,r)=>setTimeout(()=>r(new Error('TIMEOUT')),8000))])}catch(e){if(e===DEATH||(e&&e.death)){deaths++;const o=JSON.parse(snap);for(const k of Object.keys(D))delete D[k];Object.assign(D,o);break}else{err=String(e).slice(0,160);break}}
     started=started||(D.mp[m]||0)>0||!!D.done[m]||JSON.stringify(D.f)!==JSON.parse(before)[2]&&false;steps++;
     if(JSON.stringify([D.mp[m],D.done[m],D.f])===before)break;
    }
    if(err)break;
   }
   if(err)break;
   const st=(D.mp[m]||0)>0||steps>0;
   if(st&&!D.done[m]&&!any&&day<11){
    /* what's the state? dump the quest's f-state keys that look like its own */
    const fk=Object.keys(D.f).filter(k=>{const v=D.f[k];return v&&typeof v==='object'&&!Array.isArray(v)&&('s' in v||'path' in v)&&JSON.stringify(v)!=='{"s":0,"path":null,"sub":null,"f":{}}'&&JSON.stringify(v)!=='{"s":0,"f":{}}'});
    stalls.push({day,mp:D.mp[m]||0,st:'items='+JSON.stringify(D.items)+' job='+JSON.stringify((D.f.jobs||{})[m]||null)+' '+fk.map(k=>k+'='+JSON.stringify(D.f[k]).slice(0,120)).join(' ')})}
  }
  out.push({m,run,done:!!HS.D.done[m],steps,deaths,err,stalls});
 }
 Math.random=R0;return out},[runs,only]);
const by={};for(const r of res){(by[r.m]=by[r.m]||[]).push(r)}
for(const [m,rs] of Object.entries(by)){const bad=rs.filter(r=>r.stalls.length||r.err||!r.done);
 console.log(m.padEnd(12),'done',rs.filter(r=>r.done).length+'/'+rs.length,'stalled',rs.filter(r=>r.stalls.length).length,'err',rs.filter(r=>r.err).length);
 for(const r of bad.slice(0,4))console.log('   run',r.run,r.done?'done':'NOT DONE',r.err||'',r.stalls.slice(0,3).map(s=>'d'+s.day+' mp'+s.mp+' '+s.st).join(' || '))}
await b.close();
