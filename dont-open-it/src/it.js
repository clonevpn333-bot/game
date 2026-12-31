// What's out there that isn't anybody: the arms in the hole, the ones the sun got, and the thing that comes to collect them.
import * as THREE from 'three';import IT from '../art/painted/it/it.json';import {holeAt} from './street.js';
export class Out{
 constructor(V){this.V=V;this.c=[];this.key='';this.t=0;this.n=0}
 card(f,u,x,y,z,flip){const V=this.V,M=IT[f],m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),V.paperMat(V.load('it_'+f)));const o={m,u,x,y,z,flip:flip?-1:1,f:0,b:1};this.c.push(o);V.scene.add(m);this.set(o,f);return o}
 set(o,f){const M=IT[f],u=o.u;o.f=f;o.m.material.uniforms.map.value=this.V.load('it_'+f);o.m.scale.set(M.sp*M.asp*u,M.sp*u,1);o.h=M.lo*u;this.put(o)}
 put(o,dx=0,rz=0){const p=this.V.cam.position;o.m.position.set(o.x+dx,o.y+o.h,o.z);o.m.rotation.set(0,Math.atan2(p.x-o.x,p.z-o.z),rz);if(o.flip<0)o.m.scale.x=-Math.abs(o.m.scale.x);const L=this.V.street.at(o.x,o.z,[0,0,0]);o.m.material.uniforms.uL.value.set(L[0]*o.b,L[1]*o.b,L[2]*o.b)}
 clear(){for(const o of this.c){this.V.scene.remove(o.m);o.m.geometry.dispose();o.m.material.dispose()}this.c=[];this.it=null;this.arms=[]}
 // at: somebody's stood at the window. hit: tell them it's got to the glass
 step(n,d,at,dt,cam,hit){const k=n+(d?'d':'n');if(k!=this.key){this.key=k;this.clear();this.view=0;this.done=false;const[hx,hz]=holeAt;if(n>=3&&!d||n>3){const a=this.card(6,.17,hx+.1,-1.0,hz-.2);this.arms.push(a);if(!d&&n==3){this.arms.push(this.card(7,.13,hx-1.0,-1.0,hz+.75,1),this.card(6,.12,hx+1.0,-1.0,hz+.9,1))}else a.u=.09,this.set(a,7);if(d)for(const q of this.arms)q.b=.5}
   if(d)[[4.0,11.5,9],[7.2,15.3,8],[7.6,18.6,9],[-1.6,15.1,8],[2.4,10.4,8]].slice(0,Math.max(0,n-2)).forEach(([x,z,f],i)=>{this.card(f,.108,x,z>16.2?-.30:-.17,z,i%2).b=.75});
   if(!d&&n==6){[[-1.5,18.0,9],[9.4,17.2,8]].forEach(([x,z,f])=>this.card(f,.108,x,-.30,z));this.it=this.card(1,.212,13,-.30,18.4);this.it.b=1.25;for(const f of[2,3,4,5])this.V.load('it_'+f)}}
  this.t+=dt;for(let i=0;i<this.arms.length;i++){const a=this.arms[i],q=this.t*(.55+i*.13)+i*3;if((a.w=(a.w||1)-dt)<0){a.w=.35+Math.random()*1.5;this.set(a,a.f==6?7:6)}this.put(a,Math.sin(q)*.07,Math.sin(q*1.7)*.05)}
  this.view=at?(this.view||0)+dt:0;const it=this.it;if(!it)return;const t=this.view;
  if(!at||this.done){it.m.visible=!this.done;it.z=18.4;it.y=-.30;it.u=.212;it.x=12;if(it.f!=2)this.set(it,2);this.put(it);if(!at&&!this.reset&&this.done){}return}
  // it walks. it stops. it hasn't got anything to see you with, and it looks at you
  if(t<3.9){const s=Math.floor(t/.62);it.x=12-6.6*(s+Math.min(1,(t/.62-s)*2.2))/6.4;if(it.f!=2+s%2)this.set(it,2+s%2);it.y=-.30+(t/.62-s<.3?.10:0);this.put(it,0,(s%2?1:-1)*.012)}
  else if(t<5.7){if(it.f!=1)this.set(it,1);it.y=-.30;this.put(it,0,Math.sin(t*2)*.006)}
  else if(t<7.0){if(it.f!=4){this.set(it,4);hit(0)}this.put(it,(Math.random()-.5)*.05)}
  else if(t<7.4)it.m.visible=false;
  else if(t<8.6){if(it.f!=5){it.u=.30;this.set(it,5);hit(1)}it.m.visible=true;const a=cam.rotation.y,k=Math.min(1,(t-7.4)*7);const D=1.25-.45*k;it.m.position.set(cam.position.x-Math.sin(a)*D+(Math.random()-.5)*.02,cam.position.y-.02+(Math.random()-.5)*.02,cam.position.z-Math.cos(a)*D);it.m.rotation.set(0,a+Math.PI*0,0);it.m.material.uniforms.uL.value.set(.75,.62,.50)}
  else{this.done=true;it.m.visible=false}}
}
