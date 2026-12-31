// Friends. One person's computer runs the house; everybody else is let in by code. Voices go straight from friend to friend.
import {Peer} from 'peerjs';
const PRE='dont-open-it-v1-';const AB='ABCDEFGHJKLMNPRSTUVWXYZ';
export const newCode=()=>Array.from({length:4},()=>AB[Math.random()*AB.length|0]).join('');
const opts=()=>{const b=new URLSearchParams(location.search).get('broker');if(b){const[h,p]=b.split(':');return{host:h,port:+p,path:'/',secure:false,config:{iceServers:[]}}}return{}};
export class Net{
 constructor(on){this.on=on;this.conns={};this.calls={};this.mic=null;this.mute=false;this.open=false}
 async getMic(){if(this.mic)return this.mic;try{this.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});this.micErr=null}catch(e){this.micErr=e.name||'blocked';try{this.mic=new AudioContext().createMediaStreamDestination().stream}catch(_){}}return this.mic}
 peer(id){return new Promise((ok,no)=>{const p=id?new Peer(id,opts()):new Peer(opts());const t=setTimeout(()=>no(new Error('timeout')),15000);p.on('open',()=>{clearTimeout(t);ok(p)});p.on('error',e=>{clearTimeout(t);if(!this.open)no(e);else this.on.err&&this.on.err(e)});p.on('call',c=>{c.answer(this.mic||undefined);this.wire(c)});p.on('disconnected',()=>{try{if(!p.destroyed)p.reconnect()}catch(e){}});this.p=p})}
 async host(){for(let i=0;i<4;i++){const code=newCode();try{await this.peer(PRE+code);this.code=code;break}catch(e){if(e.type!='unavailable-id')throw e}}if(!this.code)throw new Error('no code');this.open=true;this.id=this.p.id;this.p.on('connection',c=>{c.on('open',()=>{this.conns[c.peer]=c});c.on('data',m=>this.on.msg(c.peer,m));const bye=()=>{if(this.conns[c.peer]==c){delete this.conns[c.peer];this.drop(c.peer);this.on.left(c.peer)}};c.on('close',bye);c.on('error',bye)});return this.code}
 async join(code){await this.peer();this.id=this.p.id;return new Promise((ok,no)=>{const c=this.p.connect(PRE+code.toUpperCase(),{reliable:true});const t=setTimeout(()=>no(new Error('nobody')),14000);this.p.on('error',e=>{if(e.type=='peer-unavailable'){clearTimeout(t);no(new Error('nobody'))}});c.on('open',()=>{clearTimeout(t);this.open=true;this.h=c;ok()});c.on('data',m=>this.on.msg('host',m));c.on('close',()=>this.on.left('host'))})}
 send(m){if(this.h&&this.h.open)this.h.send(m)}
 all(m){for(const k in this.conns)if(this.conns[k].open)this.conns[k].send(m)}
 to(id,m){const c=this.conns[id];if(c&&c.open)c.send(m)}
 // everybody calls everybody with a name later in the alphabet, once
 roster(ids){if(!this.mic)return;for(const i of ids)if(i!=this.id&&!this.calls[i]&&this.id<i&&i!='me'){const c=this.p.call(i,this.mic);if(c)this.wire(c)}}
 wire(c){this.calls[c.peer]=c;c.on('stream',s=>this.on.voice(c.peer,s));const x=()=>{if(this.calls[c.peer]==c){delete this.calls[c.peer];this.on.quiet(c.peer)}};c.on('close',x);c.on('error',x)}
 drop(i){const c=this.calls[i];if(c){delete this.calls[i];try{c.close()}catch(e){}}this.on.quiet(i)}
 setMute(m){this.mute=m;if(this.mic)for(const t of this.mic.getAudioTracks())t.enabled=!m}
 close(){try{this.p&&this.p.destroy()}catch(e){}if(this.mic){this.mic.getTracks().forEach(t=>t.stop());this.mic=null}this.open=false}
}
