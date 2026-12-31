// Everything flat: the black panel, the notebook, the photographs held up to the light, the words at the end.
import P from './people.js';
import {SIGNS} from './script.js';
import {scratch,scratchW,cv} from './paint.js';
export const $=q=>document.querySelector(q);const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
export class UI{
 constructor(ART,au){this.A=ART;this.au=au;this.im={};this.page=0;this.key='';this.sel=0;this.subs=[]}
 img(n){if(!this.im[n]){const i=new Image;i.src=this.A[n]||this.A.blank;this.im[n]=i}return this.im[n]}
 // coarse ink, like everything else in this house
 ink(g,w,h,lv=9,teal=0){const d=g.getImageData(0,0,w,h),a=d.data,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];for(let i=0,p=0;i<a.length;i+=4,p++){const x=p%w,y=p/w|0;const n=(B[(x&3)+(y&3)*4]/16-.5)*(150/lv);let r=a[i],q=a[i+1],b=a[i+2];const l=r*.3+q*.59+b*.11,s=Math.round((l+n)/255*lv)*255/lv,k=(s*.72+l*.28)/Math.max(l,4);r*=k;q*=k;b*=k;if(teal){r=l*k*.25;q=l*k*.95;b=l*k*.88}a[i]=r;a[i+1]=q;a[i+2]=b}g.putImageData(d,0,0)}
 // ---- talking
 talk(c,k,first){const key=k+':'+c.n;if(this.key==key)return;this.key=key;this.k=k;this.c=c;this.pages=c.text.split('|');this.page=0;this.sel=0;this.type();$('#talk').classList.add('on')}
 type(){this.full=this.pages[this.page].trim();this.n=0;this.done=false;$('#opts').innerHTML='';$('#more').style.display='none';const who=this.c.who,p=P[who];const nm=p?p.n:({landlord:'The Landlord',soldier:'Soldier',tv:'Bulletin',phone:'Telephone',child:'The back door',inner:'The nailed door'}[who]||'');$('#who').textContent=/^\(/.test(this.full)&&!p?'':nm;this.speak()}
 speak(){const w=this.c.who,p=P[w];const t=this.full;let v=p?p.v:{landlord:[58,.62],soldier:[104,1.15],tv:[128,1.05],phone:[118,.8],child:[330,1],inner:[92,.8]}[w];if(!v)return;if(this.voice)this.voice(t,v,w)}
 tick(dt){if(!this.c)return;if(!this.done){this.n+=dt*46;const t=this.full.slice(0,this.n|0);if(this.n>=this.full.length)this.finish();else $('#say').textContent=t}}
 get talking(){return this.c&&!this.done&&!/^\(/.test(this.full)}
 finish(){this.done=true;$('#say').textContent=this.full;if(this.page<this.pages.length-1){$('#more').style.display='block';return}const o=$('#opts');o.innerHTML='';this.c.opts.forEach((q,i)=>{const b=document.createElement('button');b.innerHTML=`<i>${i+1}</i>${esc(q.t)}`;b.onclick=()=>this.choose(i);b.onmouseenter=()=>this.hi(i);o.appendChild(b)});this.hi(0)}
 hi(i){this.sel=i;[...$('#opts').children].forEach((b,j)=>b.classList.toggle('hi',i==j))}
 move(d){if(!this.c||!this.done)return;const n=$('#opts').children.length;if(n)this.hi((this.sel+d+n)%n)}
 go(){if(!this.c)return;if(!this.done){this.n=1e9;this.finish();return}if(this.page<this.pages.length-1){this.page++;this.type();return}this.choose(this.sel)}
 choose(i){if(!this.c||!this.done||this.page<this.pages.length-1)return;const c=this.c;if(!c.opts[i])return;this.onpick(this.k,i,c.n)}
 close(){if(!this.key)return;this.key='';this.c=null;$('#talk').classList.remove('on');this.onclose&&this.onclose()}
 // ---- subtitles
 sub(n,t,sec){const d=document.createElement('p');d.innerHTML=(n?`<b>${esc(n)}</b> `:'')+esc(t.replace(/\|/g,' '));$('#subs').appendChild(d);while($('#subs').children.length>3)$('#subs').firstChild.remove();setTimeout(()=>d.classList.add('out'),1000*(sec||Math.max(3.5,t.length*.075)));setTimeout(()=>d.remove(),1000*(sec||Math.max(3.5,t.length*.075))+700)}
 hint(t){const h=$('#hint');if(this.ht==t)return;this.ht=t;h.innerHTML=t||'';h.style.opacity=t?1:0}
 // ---- what's in the cupboard
 hud(S){const k=[S.batt,S.food,S.med,S.ammo,S.phase,S.night,S.power].join();if(k==this.hk)return;this.hk=k;const px=(m,c)=>{const r=m.trim().split(/\s+/);let s='';r.forEach((l,y)=>[...l].forEach((q,x)=>{if(q=='#')s+=`<rect x="${x}" y="${y}" width="1.05" height="1.05"/>`}));return`<svg viewBox="0 0 ${r[0].length} ${r.length}" fill="${c}">${s}</svg>`};
  const I={b:'...### ..###. ..##.. .##... .##### ...##. ..##.. ..#... .#....',f:'.####. ###### #....# ###### #.##.# #.##.# ###### .####.',m:'..##.. ..##.. ###### ###### ..##.. ..##..',a:'.##. #### #### #### .... #### ####'};
  const row=(i,n,c,t)=>`<div title="${t}">${n>0?Array.from({length:Math.min(n,10)},()=>px(I[i],c)).join(''):px(I[i],'#3a2a24')}${n>10?`<em>+${n-10}</em>`:''}</div>`;$('#hud').innerHTML=row('b',S.batt,'#e8d9a0','batteries')+row('f',S.food,'#b98a5a','food')+row('m',S.med,'#9fc4b4','medicine')+row('a',S.ammo,'#b04a36','shells');
  $('#when').textContent=S.phase=='day'?'Day '+S.night:S.phase=='late'?'Night '+S.night+', late':S.phase=='final'?'Dawn':'Night '+S.night}
 // ---- the notebook
 book(S,on){const b=$('#book');b.classList.toggle('on',on);if(!on)return;const by={},rad=[],oth=[];for(const n of S.notes){const m=n.match(/^(.+?) \/ (.+)$/);if(m){(by[m[1]]=by[m[1]]||[]).push(m[2])}else if(/^(Radio|Rumour|RETR)/.test(n))rad.push(n.replace(/^Radio: /,''));else oth.push(n)}
  const ins=Object.values(S.guests);let h='<div class="pg"><h2>In the house</h2>';if(!ins.length)h+='<p class="dim">Only you.</p>';for(const g of ins){const p=P[g.id];h+=`<div class="ent"><img src="${this.A[g.id+'_h0']}"><div><b>${esc(p.n)}${g.k.includes('#')?' (the second one)':''}</b>${(by[p.n]||['']).map(x=>`<p>${esc(x)}</p>`).join('')}</div></div>`;delete by[p.n]}
  const rest=Object.keys(by);if(rest.length)h+='<h2>Not in the house</h2>'+rest.map(n=>`<p><b>${esc(n)}</b> ${by[n].map(esc).join(' ')}</p>`).join('');
  h+='</div><div class="pg"><h2>Heard on the radio</h2>'+(rad.map(r=>`<p>${esc(r)}</p>`).join('')||'<p class="dim">Nothing you\'d swear to.</p>')+'<h2>Things that happened</h2>'+oth.slice(-14).map(r=>`<p>${esc(r)}</p>`).join('')+'</div>';b.innerHTML=h}
 // ---- black screens with words
 card(lines,o={}){return new Promise(ok=>{const c=$('#card');c.innerHTML='';c.classList.add('on');if(o.head)c.innerHTML=`<div class="chead">${esc(o.head)}</div>`;const b=document.createElement('div');b.className='cl';c.appendChild(b);let i=-1,tm;const nx=()=>{clearTimeout(tm);i++;if(o.each)o.each(i,lines.length);if(i>=lines.length){c.removeEventListener('mousedown',nx);this.cardNext=null;if(!o.keep)c.classList.remove('on');ok();return}const p=document.createElement('p');p.textContent=lines[i];b.appendChild(p);if(b.children.length>(o.max||9))b.firstChild.remove();requestAnimationFrame(()=>p.classList.add('in'));tm=setTimeout(nx,o.hold||Math.max(2600,1300+lines[i].length*52))};this.cardNext=nx;c.addEventListener('mousedown',nx);nx()})}
 title(cvs,text,s,col){const w=scratchW(text,s);cvs.width=w+s*.6;cvs.height=s*1.4;const g=cvs.getContext('2d');scratch(g,text,s*.3,s*.2,s,col,{seed:9})}
 async end(o,again,menu){const c=$('#end');c.innerHTML='';c.classList.add('on');const L=this.au.lament(['vouch','return'].includes(o.id));const cv_=document.createElement('canvas');cv_.width=300;cv_.height=300;c.appendChild(cv_);const g=cv_.getContext('2d',{willReadFrequently:true});const M=window.META[o.a]||window.META.super,aa=window.META[o.a]?o.a:'super';const im=this.img(aa+'_h0'),B=this.img(aa+'_n0');const dr=()=>{g.fillStyle='#04100f';g.fillRect(0,0,300,300);const q=g.createRadialGradient(150,130,20,150,130,170);q.addColorStop(0,'#1c5a55');q.addColorStop(1,'#020807');g.fillStyle=q;g.fillRect(0,0,300,300);const u=66;{const k=44,cy=M.hc[1],y=v=>150+(cy-v)*k;if(B.width)g.drawImage(B,150-M.span*.6837/2*k,y(M.by+M.span/2),M.span*.6837*k,M.span*k);if(im.width){const s=M.hs*k,cl=y(M.cut)-(150-s/2);g.drawImage(im,0,0,im.width,im.height*cl/s,150-s/2,150-s/2,s,cl)}}this.ink(g,300,300,6,1)};dr();const iv=setInterval(dr,400);
  const t=document.createElement('canvas');t.className='et';const b=document.createElement('div');b.className='el';c.append(t,b);const wait=(ms)=>new Promise(r=>{const f=()=>{clearTimeout(z);c.removeEventListener('mousedown',f);this.endNext=null;r()};const z=setTimeout(f,ms);c.addEventListener('mousedown',f);this.endNext=f});
  for(let i=0;i<o.l.length;i++){if(i==o.l.length-1)L.stop();b.innerHTML='';const p=document.createElement('p');p.textContent=o.l[i];b.appendChild(p);await wait(20);p.classList.add('in');await wait(Math.max(3600,1700+o.l[i].length*62))}
  await wait(900);b.innerHTML='';this.title(t,o.t.replace(/[^A-Z' ]/g,''),46,'#e6dcc0');t.classList.add('in');
  for(const[n,l]of o.after||[]){b.innerHTML=`<p class="in"><b>${esc(n)}.</b> ${esc(l)}</p>`;await wait(Math.max(3200,1200+l.length*60))}
  clearInterval(iv);b.innerHTML='<div class="tr">'+(o.truth||[]).map(q=>`<div class="${q.l?'l':'h'}"><img src="${this.A[q.id+'_h0']}"><b>${esc(q.n)}</b><span>${q.l?'wasn\'t':'was a person'}</span><em>${esc(q.f)}</em></div>`).join('')+'</div>';const r=document.createElement('div');r.className='er';if(again){const x=document.createElement('button');x.textContent='Again, with other strangers';x.onclick=again;r.appendChild(x)}const y=document.createElement('button');y.textContent='Leave';y.onclick=menu;r.appendChild(y);b.appendChild(r);this.free&&this.free()}
}
