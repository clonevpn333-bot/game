// Surfaces of the machine room, worked out while drawing: cast metal, turned steel, rubber, running belts, the road rushing past.
export const MACHINE = {
  // sand cast: grainy, dark oil settled low and in the corners, bright where it was machined
  cast: { PLAINN: 1, FURN: '{ float a = vn(vW*6.), b = vn(vW*17.), g = vn(vW*vec3(.55,.18,.55)); N = normalize(N+(vec3(a, b, vn(vW*6.+9.))-.5)*.20); float oil = smoothstep(.48, .80, g+.18*b); base = mix(base, vec3(.030,.022,.014), oil*.80); ro = mix(ro+.18*(a-.5), .24, oil*.7); me *= 1.-oil*.8; }' },
  // turned on a lathe: fine rings in the light
  steel: { PLAINN: 1, NOSSR: 1, FURN: '{ float r = sin(vUv.x*46.)*.5+sin(vUv.x*19.+1.)*.5, g = vn(vL*2.3); N = normalize(N+G.yzx*r*.035); ro += .10*(g-.5); base *= .86+.28*g; }' },
  rubb: { NOSSR: 1, PLAINN: 1 },
  // a belt: five ribs along it, cross marks that show how fast it goes. vA.y is its speed
  belt: { NOSSR: 1, FURN: '{ float y = vUv.y-vA.y*uTime, x = abs(fract(vUv.x*1.2)-.5)*2., k = smoothstep(.10, .02, abs(fract(y/3.2)-.5)); float s = step(.5, fract(y/9.6)); base = mix(vec3(.030,.029,.028)*(.55+.9*x), mix(vec3(.60,.56,.50), vec3(.70,.40,.06), s), k*(.55+.4*vn(vec3(vUv.x*6., y*5., 1.)))); ro = .62; me = 0.; }' },
  // asphalt at speed is only streaks
  road: { NOSSR: 1, FURN: '{ float v = 150.*uTime, z = vW.z+v; float a = vn(vec3(vW.x*2.6, z*.045, 3.)), b = vn(vec3(vW.x*9., z*.11, 7.)), c = vn(vec3(vW.x*.12, z*.012, 1.)); base = vec3(.085,.084,.088)*(.45+.65*a+.45*b)*(.7+.6*c); float d = step(.42, fract(z/190.)), w = smoothstep(3.2, 2.6, abs(vW.x-52.)), e = smoothstep(2.4, 1.8, abs(vW.x+64.)); base = mix(base, vec3(.62,.60,.54)*(.75+.35*b), max(w*d, e)); float o = smoothstep(84., 96., abs(vW.x)); base = mix(base, vec3(.11,.13,.045)*(.5+a), o); ro = .85; me = 0.; }' },
  carpet: { NOSSR: 1, FURN: '{ float a = vn(vW*14.), b = vn(vW*5.), c = vn(vW*vec3(.35,.35,.35)); base *= (.45+.75*a)*(.75+.5*b)*(.8+.4*c); N = normalize(N+(vec3(a, b, vn(vW*14.+9.))-.5)*1.1); ro = .96; }' },
};
