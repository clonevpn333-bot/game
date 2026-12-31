// node tools/light.mjs <light binary> <workdir>  -> art/light.bin (gzip)
import {pack,ROOMS,WINDOWS,UP,MATS} from '../src/house.js';import fs from 'fs';import {execFileSync} from 'child_process';import zlib from 'zlib';
const [,,bin,wd]=process.argv,k=pack();const T=new Uint8Array(k.n/3);
for(const g of k.groups)for(let i=g.start/3;i<(g.start+g.count)/3;i++){let t=g.m=='glass'||g.m=='screen'?1:0;if(g.m=='curtain'||g.m=='brass'||g.m=='walnut'||g.m=='dark'){const x=k.p[i*9],y=k.p[i*9+1],z=k.p[i*9+2];for(const r of ROOMS){const l=r.lamp;if(Math.hypot(x-l[0],z-l[2])<.5&&Math.abs(y-l[1])<.35)t=g.m=='curtain'?2:1;}}if(k.r[i*3]==20)t=1; // a door that moves doesn't leave its shadow behind
T[i]=t;}
const L=new Float32Array(ROOMS.flatMap(r=>[r.lamp[0],r.lamp[1]-.02,r.lamp[2],[1.5,2.7,2.3,1.35,1.7,1.5,1.7,1.9][r.id]]));
const W=new Float32Array(WINDOWS.flatMap(w=>{const r=ROOMS[w.r],y=(r.f?UP:0)+w.y;const inn=w.a=='z'?(w.at==r.z0?1:-1):(w.at==r.x0?1:-1);return w.a=='z'?[w.c-w.w/2,y,w.at,w.w,0,0,w.h,0,0,inn]:[w.at,y,w.c-w.w/2,0,0,w.w,w.h,inn,0,0]}));
fs.writeFileSync(wd+'/l.in',Buffer.concat([new Int32Array([k.n,ROOMS.length,WINDOWS.length]),k.p,k.nn,T,L,W].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
console.time('bake');execFileSync(bin,[wd+'/l.in',wd+'/l.out'],{stdio:'inherit'});console.timeEnd('bake');
const z=zlib.gzipSync(fs.readFileSync(wd+'/l.out'),{level:9});fs.writeFileSync(new URL('../art/light.bin',import.meta.url),z);console.log(k.n,z.length);
