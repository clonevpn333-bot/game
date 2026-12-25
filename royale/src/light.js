// The sun, soft shadows, coloured haze: shared by everything drawn, the people included.
import * as THREE from 'three';
// clear autumn afternoon: near-white sun, deep blue overhead, pale at the horizon. One sky for the dome, the mirrors and the light that fills the shade
export const SKYF = `vec3 skyc(vec3 d) { float h = max(d.y, 0.); vec3 c = mix(vec3(.600, .640, .900), vec3(.170, .390, .820), smoothstep(0., .26, h)); c = mix(c, vec3(.050, .165, .540), smoothstep(.16, .85, h)); float s = max(0., dot(d, SUND)); c = mix(c, vec3(1.15, .74, .52), smoothstep(.36, -.04, h) * (.10 + .75 * pow(s, 3.))); return c + vec3(1., .66, .36) * (pow(s, 24.) * .30 + pow(s, 6.) * .12); }`;
// the light of the whole sky, soft white clouds and the lit ground below, as a map every surface can reflect
export function skyEnv(rd) { const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `${SUNG}${SKYF} varying vec3 vD; void main() { vec3 d = normalize(vD), c = skyc(d); float n = sin(d.x * 7. + sin(d.z * 5.) * 2.) * sin(d.z * 6. + d.y * 4.) * .5 + .5; c = mix(c, vec3(1.05, .92, 1.02), smoothstep(.45, .9, n) * smoothstep(.05, .3, d.y) * .5); c = mix(c, vec3(.230, .150, .075), smoothstep(.02, -.10, d.y)); gl_FragColor = vec4(c, 1.); }` }); s.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), m)); const g = new THREE.PMREMGenerator(rd), t = g.fromScene(s, .02, .1, 20).texture; g.dispose(); return t; }
export const SUN = new THREE.Vector3(-.62, .43, .62).normalize(); const f = v => v.toFixed(4), S = `vec3(${f(SUN.x)}, ${f(SUN.y)}, ${f(SUN.z)})`; export const SUNG = `\n#define SUND ${S}\n`; const C = THREE.ShaderChunk;
// haze thickens with distance and low ground, and turns gold toward the sun
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogW = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying vec3 vFogW; uniform float fogNear; uniform float fogFar;\n#endif';
C.fog_fragment = `#ifdef USE_FOG
{ float d = length(vFogW); vec3 w = vFogW / d; float t = max(0., d - fogNear) / (fogFar - fogNear), y = cameraPosition.y + w.y * d * .5, k = 1. - exp(-1.7 * t * (.55 + .75 * exp(-max(0., y) * .035))); float s = max(0., dot(w, ${S})); vec3 fc = mix(fogColor, vec3(1.10, .74, .48), (pow(s, 5.) * .60 + .04) * step(fogColor.b, .99)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, min(k, .94)); }
#endif`;
// soft sun shadows: look for what blocks the light, then blur by how far away it is
const P = C.shadowmap_pars_fragment, i = P.indexOf('float getShadow('), j = P.indexOf('float cubeToUV'), e = P.lastIndexOf('#if', j < 0 ? P.length : j) , tail = j < 0 ? P.slice(P.lastIndexOf('#endif')) : P.slice(P.indexOf('return mix( 1.0, shadow, shadowIntensity );') + 45).replace(/^[\s\S]*?\}/, ''); void e;
if (i > 0) C.shadowmap_pars_fragment = P.slice(0, i) + `// nine neighbours under a soft hill: an even edge without grain
float hill(sampler2D m, vec2 uv, vec2 size, float z) { vec2 q = uv * size, f = fract(q), b = (floor(q) + .5) / size, t = 1. / size, a = .5 * (1. - f) * (1. - f), d = .75 - (f - .5) * (f - .5), e = .5 * f * f; float s = 0.; for (int j = -1; j < 2; j++) { float w = j < 0 ? a.y : j == 0 ? d.y : e.y; for (int i = -1; i < 2; i++) s += w * (i < 0 ? a.x : i == 0 ? d.x : e.x) * step(z, unpackRGBAToDepth(texture2D(m, b + vec2(i, j) * t))); } return s; }
float getShadow(sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord) {
 vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; float edge = smoothstep(0., .06, min(min(c.x, 1. - c.x), min(c.y, 1. - c.y))); vec2 tx = 1. / shadowMapSize; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sh = 0.;
#if defined( SHADOWMAP_TYPE_PCF_SOFT )
 float bl = 0., bn = 0.; for (int i = 0; i < 9; i++) { float r = sqrt((float(i) + .5) / 9.) * 9., a = float(i) * 2.39996 + n; float z = unpackRGBAToDepth(texture2D(shadowMap, c.xy + vec2(cos(a), sin(a)) * r * tx)); if (z < c.z) { bl += z; bn += 1.; } } if (bn < .5) return 1.; float pen = clamp((c.z - bl / bn) * 189. * .75, .9, 11.); for (int i = 0; i < 8; i++) { float r = sqrt((float(i) * 4. + 2.5) / 32.) * pen, a = float(i * 4 + 2) * 2.39996 + n; sh += step(c.z, unpackRGBAToDepth(texture2D(shadowMap, c.xy + vec2(cos(a), sin(a)) * r * tx))); }
 // only where light and shade meet is it worth a closer look
 if (sh > .5 && sh < 7.5) { for (int i = 0; i < 32; i++) { if ((i & 3) == 2) continue; float r = sqrt((float(i) + .5) / 32.) * pen, a = float(i) * 2.39996 + n; sh += step(c.z, unpackRGBAToDepth(texture2D(shadowMap, c.xy + vec2(cos(a), sin(a)) * r * tx))); } sh /= 32.; sh = mix(hill(shadowMap, c.xy, shadowMapSize, c.z), sh, smoothstep(1., 2.2, pen)); } else sh *= .125;
#else
 sh = hill(shadowMap, c.xy, shadowMapSize, c.z);
#endif
 return mix(1., sh, shadowIntensity * edge); }
` + tail;

// two sun shadows: a sharp one around you, and one of the whole island for everything past it
C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float farShadow(sampler2D m, vec2 size, float bias, vec4 q) { vec3 c = q.xyz / q.w; c.z += bias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; return hill(m, c.xy, size, c.z); }
float sunShadow() { vec3 c = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; float e = c.z > 1. ? 0. : smoothstep(0., .06, min(min(c.x, 1. - c.x), min(c.y, 1. - c.y))), s = 1.; if (e > 0.) s = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, 1., directionalLightShadows[0].shadowBias, 1., vDirectionalShadowCoord[0]); if (e < 1.) s += (1. - e) * (farShadow(directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, directionalLightShadows[1].shadowBias, vDirectionalShadowCoord[1]) - 1.); return s; }
#endif
`;
{ const F = C.lights_fragment_begin, a = F.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = F.indexOf('#if ( NUM_RECT_AREA_LIGHTS'); C.lights_fragment_begin = F.slice(0, a) + `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && defined( RE_Direct )
 { DirectionalLight dl = directionalLights[0]; getDirectionalLightInfo( dl, directLight ); directLight.color *= receiveShadow ? sunShadow() : 1.; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#else
` + F.slice(a, b) + '#endif\n' + F.slice(b); }

// the look of the final picture: warm lights, blue-violet shade, rich colour. GRADE works on the finished 0..1 colour
export const GRADE = `vec3 grade(vec3 c) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.24); float k = smoothstep(.0, .42, l); c *= mix(vec3(.90, .93, 1.24), vec3(1.045, 1.0, .945), k); return max(c, 0.); }`;
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 ACESFilmicToneMapping( vec3 color ) {', GRADE + '\nvec3 ACES0( vec3 color ) {') + '\nvec3 ACESFilmicToneMapping( vec3 color ) { return grade(ACES0(color)); }\n';
