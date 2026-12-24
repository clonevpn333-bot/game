// Surfaces for car parts, woven, cast, brushed and moulded at load. Each layer is relief (normal.xy, height) plus tone.
import * as THREE from 'three'; import { rng, sat, smooth } from '../../../core/math.js'; import { lattice as lat } from './photo.js';
const N = 512; let shared = null;
export const carTex = () => shared ||= build();
function build() {
  const D = new Uint8Array(N * N * 4 * 8), H = new Float32Array(N * N), A = new Float32Array(N * N), each = f => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f(y * N + x, x / N, y / N); };
  const pack = (l, k) => { const o = l * N * N * 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, nx = (H[y * N + (x + N - 1) % N] - H[y * N + (x + 1) % N]) * k, ny = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * k, q = 1 / Math.sqrt(nx * nx + ny * ny + 1); D[o + i * 4] = 127.5 + 127.5 * nx * q; D[o + i * 4 + 1] = 127.5 + 127.5 * ny * q; D[o + i * 4 + 2] = 255 * sat(H[i]); D[o + i * 4 + 3] = 255 * sat(A[i]); } };
  // 0 carbon, two-by-two twill with fibres inside each tow
  { const n = 8, r = rng(3), fib = Float32Array.from({ length: N }, () => r()); each((i, u, v) => { const x = u * n, y = v * n, cx = x | 0, cy = y | 0, warp = ((cx + cy) & 3) < 2, fx = x % 1 - .5, fy = y % 1 - .5, across = warp ? fx : fy, c = Math.sqrt(Math.max(0, 1 - 3.4 * across * across)), f = fib[(warp ? u : v) * N | 0]; let e = 0; const nb = d => (((cx + (warp ? 0 : d) + cy + (warp ? d : 0)) % 8 + 8) & 3) < 2; const al = warp ? fy : fx; if (nb(-1) !== warp) e = Math.max(e, smooth(-.2, -.5, al)); if (nb(1) !== warp) e = Math.max(e, smooth(.2, .5, al)); H[i] = .25 + .55 * c * (1 - e * .75) + f * .06; A[i] = (warp ? .86 : .34) * (.55 + .45 * c) * (1 - .55 * e) * (.82 + .3 * f); }); pack(0, 5); }
  // 1 moulded plastic grain
  { const n = 46, r = rng(5), Q = Array.from({ length: n * n }, () => [r(), r(), r()]); each((i, u, v) => { const x = u * n, y = v * n, a = x | 0, b = y | 0; let d1 = 9, d2 = 9, t = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const p = Q[((b + j + n) % n) * n + (a + k + n) % n], d = (a + k + p[0] - x) ** 2 + (b + j + p[1] - y) ** 2; if (d < d1) { d2 = d1; d1 = d; t = p[2]; } else if (d < d2) d2 = d; } const g = Math.sqrt(d2) - Math.sqrt(d1); H[i] = .3 + .5 * smooth(0, .4, g); A[i] = .35 + .35 * smooth(0, .3, g) + .25 * t; }); pack(1, 3.2); }
  // 2 sand-cast alloy
  { const a = lat(90, 7), b = lat(37, 8), c = lat(7, 9); each((i, u, v) => { const p = smooth(.62, .8, a(u, v)); H[i] = .6 + .25 * (b(u, v) - .5) - .45 * p; A[i] = .5 + .4 * (c(u, v) - .5) + .3 * (b(u, v) - .5) - .3 * p; }); pack(2, 3); }
  // 3 brushed metal, grain along u
  { const r = rng(11); H.fill(.5); A.fill(.5); for (let k = 0; k < 5200; k++) { const y = r() * N | 0, x0 = r() * N | 0, L = r.range(40, 260) | 0, s = r.range(-.22, .22); for (let j = 0; j < L; j++) { const i = y * N + (x0 + j) % N, w = Math.sin(j / L * Math.PI) * s; H[i] += w; A[i] += w; } } pack(3, 1.5); }
  // 4 stitched cloth
  { const n = 40, r = rng(13), T = Float32Array.from({ length: n * n }, () => r()); each((i, u, v) => { const x = u * n, y = v * n, a = x | 0, b = y | 0, w = (a + b) & 1, fx = x % 1 - .5, fy = y % 1 - .5, h = Math.cos((w ? fx : fy) * 3) * (.65 + .35 * Math.cos((w ? fy : fx) * 3.14)); H[i] = .2 + .6 * h; A[i] = .30 + .40 * h + .22 * T[b * n + a]; }); pack(4, 4); }
  // 5 hairline scratches in height, soft smudges in tone
  { const r = rng(17), a = lat(5, 18), b = lat(19, 19), c = lat(71, 20); H.fill(0); each((i, u, v) => { A[i] = .5 * a(u, v) + .32 * b(u, v) + .18 * c(u, v); }); for (let k = 0; k < 210; k++) { let x = r() * N, y = r() * N, t = r() * 6.28; const L = r.range(20, 150), s = r.range(.2, 1); for (let j = 0; j < L; j++) { t += r.range(-.02, .02); x += Math.cos(t); y += Math.sin(t); const i = ((y % N + N) % N | 0) * N + ((x % N + N) % N | 0); H[i] = Math.max(H[i], s * Math.sin(j / L * 3.14)); } } pack(5, .5); }
  // 6 hexagonal mesh grille, tone = open hole
  { const nx = 12, ny = 14; each((i, u, v) => { let best = 9; const x = u * nx, y = v * ny; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const b = (y | 0) + j, a = (x | 0) + k, cx = a + (b & 1 ? 1 : .5), cy = b + .5, dx = Math.abs(x - cx), dy = Math.abs(y - cy) * .99; best = Math.min(best, Math.max(dx, dx * .5 + dy * .866)); } const h = smooth(.40, .30, best); H[i] = 1 - h; A[i] = h; }); pack(6, 3); }
  // 7 tyre wall lettering, once round per half turn
  { const c = document.createElement('canvas'); c.width = 1024; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, N); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '900 italic 250px "Barlow Condensed", Impact, sans-serif'; g.fillText('BELLWETHER', 300, 262, 500); g.font = '700 130px "Barlow Condensed", Impact, sans-serif'; g.fillText('R1 SPORT', 800, 200, 280); g.font = '600 80px "Barlow Condensed", Impact, sans-serif'; g.fillText('225/45 ZR17', 800, 330, 280); const d = g.getImageData(0, 0, 1024, N).data; each((i, u, v) => { const k = d[((N - 1 - (v * N | 0)) * 1024 + (u * 1024 | 0)) * 4] / 255; H[i] = k; A[i] = k; }); pack(7, 1.2); }
  const t = new THREE.DataArrayTexture(D, N, N, 8); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// Vertex data sf = (surface id, contact shade, height over the seat of the part, 1 on the shell / 0 on a wheel)
export const SF_V = s => s.replace('#include <common>', '#include <common>\nattribute vec4 sf; varying vec4 vSf; varying vec3 vCP; varying vec3 vCN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSf = sf; vCP = position; vCN = normal;');
// The studio travels with the car: two long tubes overhead, a panel behind and one on each side, dark floor. uRig = colour, uRig2 = side colour, uHd = heading
export const RIG_P = `
uniform vec3 uRig, uRig2; uniform vec2 uHd;
float rbx(vec2 p, vec2 c, vec2 h, float s){ vec2 d = abs(p-c)-h; return smoothstep(s, -s, max(d.x, d.y)); }
vec3 rig(vec3 w, float s){ vec3 r = vec3(w.x*uHd.y - w.z*uHd.x, w.y, w.x*uHd.x + w.z*uHd.y); vec3 o = vec3(0.); if(r.y > .03){ vec2 p = r.xz/r.y; o += uRig*rbx(vec2(abs(p.x), p.y), vec2(.86,-.3), vec2(.20,3.4), .05+s); }
 float e = r.y/max(length(r.xz), .001), a = r.x/max(abs(r.z), .001); o += uRig*.62*smoothstep(.10-s,.13+s,e)*smoothstep(.40+s,.34-s,e)*(r.z < 0. ? smoothstep(1.05,.90,abs(a)) : 0.); o += uRig2*.55*smoothstep(.06-s,.09+s,e)*smoothstep(.30+s,.25-s,e)*smoothstep(1.1,1.35,abs(a)); return o; }`;
export const SF_P = `uniform highp sampler2DArray uCT; uniform mat3 normalMatrix; varying vec4 vSf; varying vec3 vCP; varying vec3 vCN; vec3 cD = vec3(0.); float cR = 0.; float cRm = 0.;
 vec4 ct(int l, vec2 uv){ return texture(uCT, vec3(uv, float(l))); }
 void cAxis(out vec2 uv, out vec3 T, out vec3 B){ vec3 a = abs(vCN); if(a.x > a.y && a.x > a.z){ uv = vCP.zy; T = vec3(0.,0.,1.); B = vec3(0.,1.,0.); } else if(a.y > a.z){ uv = vCP.xz; T = vec3(1.,0.,0.); B = vec3(0.,0.,1.); } else { uv = vCP.xy; T = vec3(1.,0.,0.); B = vec3(0.,1.,0.); } }
 float cCurv(){ return length(fwidth(vCN))/max(length(fwidth(vCP)), 1e-5); }`;
export const SF_N = '#include <normal_fragment_maps>\n if(!(dot(normal, normal) > .5)) normal = normalize(vViewPosition); normal = normalize(normal + normalMatrix*cD*(gl_FrontFacing ? 1. : -1.));';
export const SF_AO = `#include <aomap_fragment>
 if(uRig.g > 0.){ vec3 Rw = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); float nv = saturate(dot(geometryNormal, geometryViewDir)), fl = mix(.30, 1., smoothstep(-.22,.06,Rw.y)), fr = .045+.55*pow(1.-nv, 5.); vec3 nW = inverseTransformDirection(geometryNormal, viewMatrix);
#ifdef WRLD
 { float hz = smoothstep(.55,.0,abs(Rw.y)); vec2 q = (vWP.xz + Rw.xz*11.)*.055; float st = texture2D(uDetail, vec2(q.x+q.y*.3, .13)).b*.6 + texture2D(uDetail, vec2(q.y-q.x*.3, .61)).b*.6; fl *= mix(1., clamp(.25+smoothstep(.42,.72,st)*1.15,0.,1.4), hz*.75); }
#endif
 reflectedLight.indirectSpecular *= fl; reflectedLight.indirectDiffuse *= mix(.38, .95, nW.y*.5+.5); reflectedLight.indirectSpecular += rig(Rw, .10+material.roughness*.8)*material.specularColor*(1.-material.roughness)*.55;
#ifdef USE_CLEARCOAT
 clearcoatSpecularIndirect *= fl; clearcoatSpecularIndirect += rig(Rw, .02)*fr;
#endif
 }
 { float q = clamp(vSf.y, 0., 1.); reflectedLight.indirectDiffuse *= q; reflectedLight.indirectSpecular *= q; reflectedLight.directDiffuse *= mix(1., q, .55);\n#ifdef USE_CLEARCOAT
 clearcoatSpecularIndirect *= q;
#endif
 }`;
// Trim: pick the surface by id
export const SF_TRIM = `{ vec2 uv; vec3 T, B; cAxis(uv, T, B); int id = int(vSf.x+.5); vec3 c0 = diffuseColor.rgb; float cv = cCurv(), eg = smoothstep(18., 70., cv); vec4 sm = ct(5, uv*.9);
 if(id==1){ vec4 t = ct(0, uv*10.); cD = (T*(t.x-.502)+B*(t.y-.502))*.55; diffuseColor.rgb = mix(vec3(.010,.011,.013), vec3(.15,.16,.18), t.a*t.a); cR = -.06+.10*sm.a; }
 else if(id==2){ vec4 t = ct(1, uv*13.); cD = (T*(t.x-.502)+B*(t.y-.502))*.9; diffuseColor.rgb = c0*(.55+1.1*t.a) + .012*t.b + eg*.035; cR = .12; }
 else if(id==3){ float R = length(vCP.yz), an = atan(vCP.z, vCP.y)/6.2832; if(abs(vCN.x) > .45){ float v = clamp((vSf.z-.20)/.60, 0., 1.); vec4 t = ct(7, vec2((vCP.x > 0. ? -an : an)*2., v)); float in1 = step(.21, vSf.z)*step(vSf.z, .79); float rb = .5+.5*sin(vSf.z*70.); float rib = smoothstep(.80,.95,vSf.z)*step(.5, fract(an*150.)); diffuseColor.rgb = c0*(.8+.35*rb*(1.-in1)) + in1*t.a*vec3(.42,.42,.40) + rib*.02; } else { vec4 t = ct(1, vec2(an*30., vCP.x*9.)); float bl = smoothstep(.40,.46,abs(fract(an*46.+abs(vCP.x)*4.)-.5)); diffuseColor.rgb = c0*(.8+.5*t.a)*(1.-.75*bl); cR = .1; } }
 else if(id==4){ vec4 t = ct(3, (abs(vCN.y) > .7 ? uv.yx : uv)*vec2(1.6,5.)); cD = B*(t.y-.502)*1.1; diffuseColor.rgb = c0*(.62+.62*t.a); cR = .10*(t.a-.3)+.10*sm.a; }
 else if(id==5){ vec4 t = ct(2, uv*5.); float wk = vSf.w > .5 ? 1. : .35; cD = (T*(t.x-.502)+B*(t.y-.502))*.55*wk; diffuseColor.rgb = c0*mix(1., .55+.75*t.a, wk)*(1.+.25*eg); cR = .14*(1.-t.a); }
 else if(id==6){ vec4 t = ct(4, uv*5.); cD = (T*(t.x-.502)+B*(t.y-.502))*.9; diffuseColor.rgb = c0*(.45+1.15*t.a); cR = .05; }
 else if(id==7){ vec4 t = ct(1, uv*2.4); cD = (T*(t.x-.502)+B*(t.y-.502))*.16; float ch = eg*smoothstep(.50,.62,sm.a); diffuseColor.rgb = mix(c0*(.86+.28*sm.a), vec3(.30,.29,.28), ch*.7); diffuseColor.rgb += sm.b*.05; cR = .15*sm.a; }
 else if(id==8){ cR = .045*sm.a+.22*sm.b; diffuseColor.rgb = c0*(.95+.06*sm.a); }
 else if(id==9){ vec4 t = ct(6, uv*9.); cD = (T*(t.x-.502)+B*(t.y-.502))*1.2; diffuseColor.rgb = mix(vec3(.13,.135,.145), vec3(.002), t.a); cRm = mix(.7, 0., t.a); cR = mix(-.6, 0., t.a); }
 if(vSf.w > .5){ float d = smoothstep(.50,.10,vCP.y)*smoothstep(.36,.80,sm.a+.22)*(id==1 ? .25 : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17,.145,.115), d*.45); cR += d*.25; }
 diffuseColor.rgb *= mix(.45, 1., vSf.y); }`;
// Paint: metallic grit, road film, chips on hard edges; bolt-on parts get a carbon base below their seat line
export const SF_PAINT = `{ vec2 uv; vec3 T, B; cAxis(uv, T, B); vec4 sm = ct(5, uv*.55), gr = ct(1, uv*9.); float eg = smoothstep(24., 80., cCurv()); cD = (T*(gr.x-.502)+B*(gr.y-.502))*.05; diffuseColor.rgb *= .93+.14*sm.a; cR = .10*sm.a;
 if(vSf.x > .5){ float fw = max(fwidth(vSf.z), 1e-5), k = smoothstep(fw, -fw, vSf.z); vec4 t = ct(0, uv*10.); float gv = smoothstep(.0035+fw, .0035, abs(vSf.z)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.010,.011,.013), vec3(.15,.16,.18), t.a*t.a), k); diffuseColor.rgb *= 1.-.92*gv; cD = mix(cD, (T*(t.x-.502)+B*(t.y-.502))*.5, k); dec.a = max(dec.a, k*.6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.33,.32), (1.-k)*eg*smoothstep(.52,.62,sm.a)*.6); }
 float d = smoothstep(.62,.12,vCP.y)*smoothstep(.36,.80,sm.a+.22); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.16,.125), d*.36*(vSf.x>.5 ? .3 : 1.)); cR += d*.35; diffuseColor.rgb *= mix(.38, 1., vSf.y); }`;
