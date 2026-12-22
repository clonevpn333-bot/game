// Surfaces, skies and light. Photographed materials wrapped at true scale, weathered per place in the shader so nothing repeats; windows look into rooms; the sky lights everything.
import { THREE } from './core.js';
import { TEX } from '../tools/assets.mjs';
const tl = new THREE.TextureLoader();
const urls = {}; export const src = f => window.PACK ? urls[f] ||= URL.createObjectURL(new Blob([window.PACK(f)], { type: 'image/' + (f.endsWith('webp') ? 'webp' : 'avif') })) : '/assets/' + f;
const T = {}; const load = f => tl.loadAsync(src(f));
export const U = { wet: { value: 0 }, lit: { value: .25 }, room: { value: .5 }, time: { value: 0 }, ground: { value: 0 }, dust: { value: new THREE.Color('#8d8378') }, dusty: { value: .25 }, wind: { value: 1 }, caus: { value: 0 }, gl: { value: 1 }, glz: { value: -1e5 }, sink: { value: new THREE.Vector4() } };
export async function loadTex(names) { await Promise.all(names.filter(n => TEX[n] && !T[n]).map(async n => { const [d, r, a] = await Promise.all(['d', 'n', 'a'].map(k => load(`t/${n}_${k}.avif`))); d.colorSpace = THREE.SRGBColorSpace; for (const t of [d, r, a]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.setScalar(1 / TEX[n][1]); } T[n] = { d, n: r, a }; })); }
// name: [photo, options]. n = keep only the photo's light and dark and take colour from the model; g = ground (breaks tiling, takes puddles); dirt = streaks and splash-back
const D = {
  asphalt: ['asphalt', { g: 1, wet: 1 }], roadbad: ['roadbad', { g: 1 }], pavement: ['pavement', { wet: .6, dirt: .4, sat: .6 }], kerb: ['concrete', { n: 1, dirt: .5, wet: .5 }], debris: ['debris', { g: 1 }], grass: ['grass', { g: 1, sat: .8 }], turf: ['grass', { g: 1, n: 1 }], dirt: ['dirt', { g: 1 }], mud: ['mud', { g: 1 }], burnt: ['burnt', { g: 1 }], sand: ['sand', { g: 1, wet: .5 }], shore: ['shore', { g: 1 }], cobble: ['cobble', { wet: .7 }],
  brick: ['brick', { dirt: 1 }], brick2: ['brick2', { dirt: 1 }], brickT: ['brick2', { n: 1, dirt: 1 }], plaster: ['plaster', { dirt: 1 }], cracked: ['cracked', { dirt: .8 }], blocks: ['blocks', { dirt: .8 }], stone: ['concrete', { n: 1, dirt: .9 }], concrete: ['concrete', { dirt: 1 }], castle: ['castle2', { dirt: .7 }], ashlar: ['blocks', { n: 1, dirt: .8 }], arena: ['arena', { dirt: .4 }], marble: ['marble', { n: 1, rough: .35 }], tiles: ['tiles', { rough: .7 }], terrazzo: ['terrazzo', { rough: .6 }], slate: ['slate', { n: 1 }], siding: ['siding', { n: 1, dirt: .6 }], rock: ['rock', { n: 1 }],
  trim: ['paint', { n: 1, rough: .8, dirt: .5 }], render: ['paint', { n: 1, dirt: 1 }], iron: ['painted', { n: 1, rough: 1.1, dirt: .5, metal: .2 }], steel: ['painted', { n: 1, rough: .75, metal: 1 }], rust: ['rust', { sat: .8, dirt: .5 }], plate: ['metal', { n: 1, metal: .8 }], hull: ['hull', { n: 1, dirt: .5 }], wood: ['planks', { n: 1 }], darkwood: ['darkwood', { n: 1, rough: .8 }], parquet: ['parquet', { rough: 1.2 }], carpet: ['carpet', { n: 1 }], cloth: ['velvet', { n: 1 }], bark: ['bark', { sat: .55 }],
  galv: ['concrete', { n: 1, rough: .5, metal: .9 }], chrome: ['paint', { n: 1, rough: .14, metal: 1, flat: 1 }], rubber: ['asphalt', { n: 1, rough: .9 }], black: ['paint', { n: 1, rough: .7, flat: 1 }], paint: ['paint', { n: 1, rough: .32, flat: 1, coat: 1, dirt: .35 }], plastic: ['paint', { n: 1, rough: .5, flat: 1 }], bulb: ['paint', { n: 1, glow: 4, flat: 1 }], glowlo: ['paint', { n: 1, glow: 1.2, flat: 1 }], lens: ['paint', { n: 1, rough: .08, flat: 1, coat: 1 }]
};
export const needs = keys => [...new Set(keys.map(k => D[k]?.[0]).filter(Boolean))];
export const allMats = Object.keys(D);
const NOISE = `float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){return vn3(p)*.55+vn3(p*2.7+7.)*.3+vn3(p*6.1+3.)*.15;}`;
// the ground going: everything standing within reach of the point below it leans, stretches and pours in. sink: the point, and how far out it has got
export const SINK = `vec3 sinkW(vec3 w){float r=length(w.xz-uSink.xz),k=clamp((uSink.w-r-max(w.y,0.)*.55)/34.,0.,1.);if(k<=0.)return w;k*=k;float a=k*1.5,c=cos(a),s=sin(a);vec2 q=w.xz-uSink.xz;q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*(1.-k*.93);return vec3(uSink.x+q.x,mix(w.y,uSink.y,k*k*.55+k*.45),uSink.z+q.y);}`;
const sink = s => { s.uniforms.uSink = U.sink; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uSink;' + SINK).replace('#include <project_vertex>', `#include <project_vertex>
 if(uSink.w>0.){vec4 sq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 sq=instanceMatrix*sq;
 #endif
 sq=modelMatrix*sq;sq.xyz=sinkW(sq.xyz);mvPosition=viewMatrix*sq;gl_Position=projectionMatrix*mvPosition;}`); };
const world = (s, wind) => { sink(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN;' + (wind ? 'uniform float time,windK;attribute float aW;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>' + (wind || '')).replace('#include <project_vertex>', `#include <project_vertex>
 vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
 #endif
 vW=(modelMatrix*wq).xyz;vWN=mat3(modelMatrix)*wn;`); };
const cache = {};
export function M(k) {
  if (cache[k]) return cache[k]; if (SPECIAL[k]) return cache[k] = SPECIAL[k](); const [ph, o] = D[k] || D.stone, t = T[ph]; if (!t) console.warn('material not loaded', k, ph);
  const m = new (o.coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ map: t?.d, normalMap: o.flat ? null : t?.n, roughnessMap: t?.a, aoMap: o.flat ? null : t?.a, metalnessMap: null, vertexColors: true, roughness: o.rough ?? 1, metalness: o.metal ?? 0 }); if (o.coat) { m.clearcoat = 1; m.clearcoatRoughness = .06; }
  m.name = k; const f = v => Number(v || 0).toFixed(3);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uWet: U.wet, uGr: U.ground, uDust: U.dust, uDusty: U.dusty, uCaus: U.caus, uGl: U.gl, uGlz: U.glz, uT: U.time }); world(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vWN;uniform float uWet,uGr,uDusty,uCaus,uT,uGl,uGlz;uniform vec3 uDust;float gPud=0.,gDirt=0.;${NOISE}`)
      .replace('#include <map_fragment>', `vec2 q0=vMapUv;vec3 tc=texture2D(map,q0).rgb;const vec3 LU=vec3(.3,.59,.11);
 ${o.g ? 'vec2 q1=mat2(.8,.6,-.6,.8)*q0*.43+.37;float mk=smoothstep(.35,.65,vn3(vW*.55));tc=mix(tc,texture2D(map,q1).rgb,mk);' : ''}
 ${o.n ? 'vec3 mn=textureLod(map,q0,9.).rgb;float lm=dot(tc,LU)/max(.02,dot(mn,LU));tc=vec3(mix(lm,1.,' + f(o.flat ? .85 : .15) + '));' : ''} ${o.sat ? `tc=mix(vec3(dot(tc,LU)),tc,${f(o.sat)});` : ''}
 diffuseColor.rgb*=tc;vec3 gn=normalize(vWN);float big=fb3(vW*.22),mid=fb3(vW*1.1+11.);
 diffuseColor.rgb*=mix(.78,1.16,big)*mix(.92,1.06,mid);
 ${o.dirt ? `{float vert=1.-abs(gn.y);float st=fb3(vec3(vW.x*2.6,vW.y*.16,vW.z*2.6));float low=1.-smoothstep(.0,1.5,vW.y-uGr+mid*.9-.4);gDirt=clamp(smoothstep(.5,.78,st)*vert*.6+low*.55*vert,0.,1.)*${f(o.dirt)};diffuseColor.rgb*=1.-gDirt*.62;}` : ''}
 {float up=smoothstep(.55,.95,gn.y);float du=up*uDusty*smoothstep(.25,.7,mid*.6+big*.5)*${f(o.g ? .5 : o.coat ? .1 : 1)};diffuseColor.rgb=mix(diffuseColor.rgb,uDust*.55,du);gDirt=max(gDirt,du);}
 ${o.wet ? `{float up=smoothstep(.9,.99,gn.y),pn=fb3(vec3(vW.x*.33,0.,vW.z*.33)+5.);float damp=smoothstep(.3,.6,pn)*uWet*${f(o.wet)};gPud=smoothstep(.56,.62,pn+tc.g*.12-.05)*up*uWet*${f(o.wet)};diffuseColor.rgb*=1.-.45*damp;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45,gPud);}` : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;{float rt=texture2D(roughnessMap,vRoughnessMapUv).g;roughnessFactor*=${o.flat ? `mix(.75,1.4,mid)` : 'rt'};roughnessFactor=mix(roughnessFactor,.95,gDirt*.7);${o.wet ? 'roughnessFactor=mix(roughnessFactor,.035,gPud);' : ''}roughnessFactor=clamp(roughnessFactor,.03,1.);}`)
      .replace('#include <normal_fragment_maps>', o.g || o.wet ? `#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,gPud));` : '#include <normal_fragment_maps>')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-gDirt*.8);')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n').replace('#include <emissivemap_fragment>', o.glow ? `totalEmissiveRadiance+=vColor.rgb*${f(o.glow)}*(vW.z<uGlz?1.:uGl);` : `if(uCaus>0.){vec2 p=vW.xz*.55+vW.y*.2;float c=1.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.7+uT*.7+float(i)),cos(p.x*1.6-uT*.6));c=min(c,abs(sin(p.x*1.1+p.y)*cos(p.y*1.2)));}totalEmissiveRadiance+=diffuseColor.rgb*vec3(.55,.95,1.)*pow(1.-c,9.)*uCaus*smoothstep(-.1,.8,normalize(vWN).y);}`); };
  m.customProgramCacheKey = () => 'w' + k; return cache[k] = m;
}
const ROOM = `uniform float uLit,uRoom,uGr;varying vec4 vRm;
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 roomCol(vec3 vd,vec3 N,out float miss){vec3 T=normalize(cross(vec3(0.,1.,0.),N));vec3 d=vec3(dot(vd,T),vd.y,-dot(vd,N));d.z=max(d.z,.02);
 float shop=step(1.5,vRm.w),off=step(.5,vRm.w)*(1.-shop);vec3 S=mix(vec3(3.4,3.,4.6),vec3(6.,3.2,7.5),shop);vec2 cell=floor(vRm.xy);vec2 uv=fract(vRm.xy);float sd=floor(vRm.z+.1)+dot(cell,vec2(17.,41.));vec3 h=h31(sd+3.),h2=h31(sd+91.);
 vec3 o=vec3(uv*S.xy,0.);vec3 t3=vec3((d.x>0.?S.x-o.x:-o.x)/(abs(d.x)<1e-4?1e-4:d.x),(d.y>0.?S.y-o.y:-o.y)/(abs(d.y)<1e-4?1e-4:d.y),S.z/d.z);float t=min(t3.x,min(t3.y,t3.z));vec3 p=o+d*t;
 float on=step(1.-uLit,h.x);if(shop>.5)on=step(1.-uLit*2.2,h.x);vec3 warm=mix(vec3(1.,.72,.42),vec3(.85,.93,1.),step(.7,h2.x)),wall=mix(vec3(.55,.5,.42),mix(vec3(.38,.44,.42),vec3(.52,.36,.28),h.y),h.z);vec3 c;
 if(t==t3.y){c=d.y>0.?vec3(.62):mix(vec3(.2,.12,.07),vec3(.16,.16,.17),h2.y)*(.8+.4*step(.5,fract(p.x*4.)));if(d.y>0.){float l=length(p.xz-vec2(S.x*.5,S.z*.5));c+=warm*on*smoothstep(.34,.3,l)*9.;}}
 else if(t==t3.z){c=wall;vec2 q=p.xy;if(shop>.5){float sh=fract(q.y*1.9);float g=h13(vec3(floor(q.x*7.),floor(q.y*1.9),sd));vec3 it=h31(g*97.+sd);c=mix(c*.6,mix(vec3(.4),it,.65)*step(.25,sh)*step(.12,g),step(q.y,2.3)*step(.1,sh));}else{float dr=step(abs(q.x-S.x*mix(.25,.75,h2.z)),.45)*step(q.y,2.1);c=mix(c,vec3(.3,.22,.15)*(1.-.3*step(abs(q.x-S.x*mix(.25,.75,h2.z)),.38)*step(q.y,2.)),dr);vec2 fq=abs(q-vec2(S.x*mix(.7,.3,h2.z),1.6));float fr=step(fq.x,.34)*step(fq.y,.26);c=mix(c,mix(vec3(.08),h31(sd+7.)*.6,step(fq.x,.29)*step(fq.y,.21)),fr);}}
 else{c=wall*.85;c*=1.-.35*step(p.y,.12);}
 float bt=(S.z*mix(.35,.6,h2.x))/d.z;vec3 b=o+d*bt;if(bt<t&&shop<.5){float bh=.75+.35*h.y,cx=S.x*mix(.3,.7,h.z);float so=step(abs(b.x-cx),.8)*step(b.y,bh*(1.-.12*step(.5,fract(b.x*1.25))));c=mix(c,mix(vec3(.18,.13,.1),vec3(.24,.27,.3),h2.y),so);float lp=smoothstep(.17,.14,abs(b.x-cx-1.05)+max(0.,(b.y-1.35))*.35)*step(1.2,b.y)*step(b.y,1.55);c=mix(c,warm*(on*7.+.4),lp);}
 c*=mix(1.,.42,off);h2.z=mix(h2.z,h2.z*1.6+.3*step(.2,h2.z),off);if(off>.5&&h2.z>.42)h2.z=.95;float dp=p.z/S.z;vec3 li=vec3(.75,.85,1.)*uRoom*exp(-dp*2.4)+warm*on*mix(.75,1.5,shop);c*=li;
 float kd=floor(vRm.w+.5);if(shop<.5){vec2 q=o.xy+d.xy/d.z*.1;float cr=0.;vec3 cc=vec3(.5);if(h2.z<.42){float dn=S.y-h.y*1.7-.25;float sl=fract(q.y*22.);cr=step(dn,q.y)*step(.16,sl);cc=vec3(.62,.6,.55)*(.55+.45*sl);}else if(h2.z<.86){float op=mix(.25,.95,h.y);float e=abs(fract(q.x/S.x)-.5)*S.x;float wv=sin(q.x*46.+sin(q.x*9.)*2.)*.5+.5;cr=smoothstep(op-.02,op+.02,e+wv*.04);cc=mix(vec3(.58,.54,.47),mix(vec3(.42),h31(sd+5.),.45)*.9,step(.62,h2.y))*(.45+.55*wv);}c=mix(c,cc*(vec3(.8,.88,1.)*uRoom*.9+warm*on*.55),cr);}
 miss=0.;float br=fract(vRm.z+.1);if(br>.35){vec2 g=vRm.xy*vec2(9.,8.)+sd;vec2 i=floor(g),f=fract(g);float md=9.;float idd=0.;for(int a=-1;a<2;a++)for(int e=-1;e<2;e++){vec2 r=vec2(a,e)+vec2(h13(vec3(i+vec2(a,e),1.)),h13(vec3(i+vec2(a,e),2.)))-f;float l=dot(r,r);if(l<md){md=l;idd=h13(vec3(i+vec2(a,e),3.));}}miss=step(idd,.8);}
 return c;}`;
const SPECIAL = {
  glass() { const m = new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .04, metalness: 0, ior: 1.7, envMapIntensity: 1.15 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uLit: U.lit, uRoom: U.room, uGr: U.ground }); world(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRoom;varying vec4 vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm=aRoom;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN;' + NOISE + ROOM).replace('#include <roughnessmap_fragment>', `float sm=fb3(vW*2.3);float roughnessFactor=mix(.05,.2,smoothstep(.5,.8,sm));`).replace('#include <emissivemap_fragment>', `float miss;vec3 vd=normalize(vW-cameraPosition),gN=normalize(vWN);vec3 rmc=clamp(roomCol(vd,gN,miss),0.,12.);float fr=pow(1.-clamp(-dot(vd,gN),0.,1.),5.);totalEmissiveRadiance+=rmc*(1.-fr)*.82+vec3(.012)*smoothstep(.45,.8,sm);`).replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,rmc,miss);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'glass'; return m; },
  leaf() { return foliage('leaf', leafSheet(), .5); }, leaf2() { return foliage('leaf2', leafSheet(1), .5); }, blade() { return foliage('blade', null, .35); }, weed() { return foliage('weed', null, .35, 1); },
  // window glass you look through
  air() { const m = new THREE.MeshPhysicalMaterial({ color: '#10181a', roughness: .03, metalness: 0, ior: 1.5, transparent: true, side: THREE.DoubleSide, depthWrite: false }); m.onBeforeCompile = s => { sink(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fz=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);diffuseColor.a=clamp(.05+fz*.5+dot(outgoingLight,vec3(.12)),0.,.8);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'air'; m.userData.noCast = true; return m; },
  // clear glass for cars and lamps
  clear() { const m = new THREE.MeshPhysicalMaterial({ color: '#0a0d0e', roughness: .03, metalness: 0, ior: 1.6, transparent: true, opacity: 1, envMapIntensity: 1.2, vertexColors: false, side: THREE.DoubleSide, depthWrite: false }); m.onBeforeCompile = s => { sink(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fz=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);diffuseColor.a=clamp(.42+fz*.55+dot(outgoingLight,vec3(.25)),0.,1.);\n#include <opaque_fragment>'); }; m.userData.noCast = true; return m; }
};
// a sprig with real leaves on it: midribs, veins, curled tips, a few eaten edges
function leafSheet(kind = 0) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let q = 77 + kind; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.clearRect(0, 0, 512, 512); g.lineCap = 'round';
  const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); const t = r(), base = [186 + t * 40, 196 + t * 36, 160 + t * 34], G = g.createLinearGradient(-w, 0, w, 0), k = (m) => `rgb(${base.map(v => v * m | 0)})`; G.addColorStop(0, k(.72)); G.addColorStop(.48, k(1.05)); G.addColorStop(.52, k(.82)); G.addColorStop(1, k(1.18)); g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); if (kind) { g.bezierCurveTo(w * .7, -l * .2, w * .7, -l * .7, 0, -l); g.bezierCurveTo(-w * .7, -l * .7, -w * .7, -l * .2, 0, 0); } else { const n = 5; for (let i = 1; i <= n; i++) { const f = i / n, ww = Math.sin(f * 2.7) * w; g.quadraticCurveTo(ww * 1.35, -l * (f - .12), ww * .72, -l * f * .96); } g.lineTo(0, -l * 1.04); for (let i = n; i >= 1; i--) { const f = i / n, ww = -Math.sin(f * 2.7) * w; g.lineTo(ww * .72, -l * f * .96); g.quadraticCurveTo(ww * 1.35, -l * (f - .12), ww * .3, -l * (f - .2) * .96); } } g.fill(); g.strokeStyle = `rgba(250,250,215,.6)`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .95); g.stroke(); g.lineWidth = .9; g.globalAlpha = .6; for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -l * i / 7.5); g.quadraticCurveTo(s * w * .3, -l * (i / 7.5 + .06), s * w * .55, -l * (i / 7.5 + .14)); g.stroke(); } g.restore(); };
  g.strokeStyle = '#5b4a35'; g.lineWidth = 7; g.beginPath(); g.moveTo(256, 510); g.quadraticCurveTo(240, 300, 262, 90); g.stroke(); const n = kind ? 20 : 15; for (let i = 0; i < n; i++) { const f = i / n, y = 470 - f * 380, s = i % 2 ? 1 : -1, L = (kind ? 120 : 150) * (1 - f * .3) * (.8 + r() * .4), a = s * (1.15 - f * .5) + (r() - .5) * .4; g.lineWidth = 3; g.beginPath(); g.moveTo(252, y); g.lineTo(252 + Math.sin(a) * 26, y - Math.cos(a) * 26); g.stroke(); leaf(252 + Math.sin(a) * 24, y - Math.cos(a) * 24, a, L, L * (kind ? .34 : .4)); } leaf(262, 96, 0, 92, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function foliage(k, map, thru, sway) { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .62, side: THREE.DoubleSide, alphaTest: map ? .42 : 0, alphaToCoverage: !!map, envMapIntensity: .8 }); m.onBeforeCompile = s => { sink(s); Object.assign(s.uniforms, { time: U.time, windK: U.wind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time,windK;varying float vAo;').replace('#include <begin_vertex>', `#include <begin_vertex>
 {vec3 wo=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
 #ifdef USE_INSTANCING
 wo=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
 #endif
 float ph=wo.x*.35+wo.z*.27;float g=sin(time*.8+ph)*.6+sin(time*2.1+ph*1.7+position.y)*.25;${map || sway ? 'transformed.xz+=windK*vec2(.9,.4)*(g*.016*max(0.,position.y-1.5)+sin(time*3.7+position.x*3.+position.z*4.)*.022);' : 'transformed.xz+=windK*vec2(.09,.04)*(g+.4)*position.y*position.y*6.;'}}`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
 {vec3 L=directionalLights[0].direction;float th=pow(clamp(dot(-normalize(vViewPosition),-L)*.5+.5,0.,1.),2.)*.7+.3;reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.05,1.12,.55)*${thru.toFixed(2)}*th*clamp(vColor.r*vColor.g*2.2,0.,1.)*.32;}
 #endif`); }; m.customProgramCacheKey = () => k; return m; }
export const add = (k, m) => cache[k] = m;
export { T as photos, NOISE, world };

/* ---------- skies ---------- */
// where the sun sits in each picture (u from the left, v from the top), its colour and strength, and the haze
export const SKIES = { sunset: { sun: [.602, .477], c: '#ffc79a', i: 3.0, fog: '#b99a86', el: 11 }, day: { sun: [.595, .234], c: '#fff1dc', i: 4.2, fog: '#a9bccb', el: 44 }, overcast: { sun: [.582, .372], c: '#dfe6ee', i: 1.1, fog: '#a7adb2', el: 50 }, dusk: { sun: [.604, .488], c: '#ff9a68', i: 2.2, fog: '#7f7078', el: 8 }, night: { sun: [.601, .423], c: '#9db8e8', i: .7, fog: '#1c2532', el: 30 }, storm: { sun: [.6, .457], c: '#ffc9a0', i: 1.6, fog: '#6e6a6c', el: 16 } };
const DEC = 'vec3 dec(vec3 c){vec3 l=pow(c,vec3(2.2));return min(l/max(vec3(.012),1.-l),vec3(CAP));}';
let pm; const skyT = {};
export async function sky(scene, renderer, name, { dir = null, expo = 1, env = 1, haze = .006, bg = 1, tint = '#ffffff' } = {}) {
  const K = SKIES[name], t = skyT[name] ||= await load(`s/${name}.webp`); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const rt = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;' + DEC.replace('CAP', '9.') + 'void main(){vec3 c=dec(texture2D(t,u).rgb);if(u.y<.49)c=mix(c,vec3(.11,.105,.1)*2.,.85);gl_FragColor=vec4(c,1.);}', depthTest: false }));
  const sc = new THREE.Scene(); sc.add(q); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); rt.texture.mapping = THREE.EquirectangularReflectionMapping;
  pm ||= new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(rt.texture).texture; rt.dispose();
  const a0 = (K.sun[0] - .5) * Math.PI * 2, want = dir ?? a0, rot = a0 - want, el = K.el * Math.PI / 180;   // dir = compass angle the light comes from, measured like atan2(z,x)
  scene.environmentRotation.set(0, rot, 0); scene.environmentIntensity = env;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: t }, r: { value: want - a0 }, k: { value: bg }, c: { value: new THREE.Color(tint) }, f: { value: new THREE.Color(K.fog) }, hz: { value: new THREE.Vector2(.1, .75) } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'varying vec3 d;uniform sampler2D t;uniform float r,k;uniform vec3 c,f;uniform vec2 hz;' + DEC.replace('CAP', '40.') + 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec3 n=normalize(d);float a=atan(n.z,n.x)-r;vec2 u=vec2(a/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.14159265+.5);u.x+=0.;vec3 q=dec(textureLod(t,u,0.).rgb+(h(gl_FragCoord.xy)-.5)/255.)*k*c;q=mix(q,f*(1.+.5*step(.11,hz.x)*max(0.,1.-length(q)*.15)),smoothstep(hz.x,-.02,n.y)*hz.y);gl_FragColor=vec4(q,1.);}' }));
  dome.userData.a0 = a0; dome.frustumCulled = false; dome.renderOrder = -9; dome.onBeforeRender = (r, s, cam) => dome.matrixWorld.setPosition(cam.position); scene.add(dome);
  const L = new THREE.DirectionalLight(K.c, K.i); L.dir = new THREE.Vector3(Math.cos(want) * Math.cos(el), Math.sin(el), Math.sin(want) * Math.cos(el)); L.castShadow = true; L.shadow.mapSize.set(4096, 4096); L.shadow.bias = -.0003; L.shadow.normalBias = .035; L.shadow.radius = 2.5; const e = 42; Object.assign(L.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 260 }); scene.add(L, L.target);
  L.follow = p => { const s = e * 2 / 4096 * 8; L.target.position.set(Math.round(p.x / s) * s, 0, Math.round(p.z / s) * s); L.position.copy(L.target.position).addScaledVector(L.dir, 120); }; L.follow(new THREE.Vector3());
  scene.fog = new THREE.FogExp2(K.fog, haze); scene.userData.expo = expo; return { dome, sun: L };
}
