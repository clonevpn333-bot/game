// The sun, soft shadows, coloured haze: shared by everything drawn, the people included.
import * as THREE from 'three';
export const SUN = new THREE.Vector3(-.60, .50, .62).normalize(); const f = v => v.toFixed(4), S = `vec3(${f(SUN.x)}, ${f(SUN.y)}, ${f(SUN.z)})`; export const SUNG = `\n#define SUND ${S}\n`; const C = THREE.ShaderChunk;
// haze thickens with distance and low ground, and turns gold toward the sun
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogW = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying vec3 vFogW; uniform float fogNear; uniform float fogFar;\n#endif';
C.fog_fragment = `#ifdef USE_FOG
{ float d = length(vFogW); vec3 w = vFogW / d; float t = max(0., d - fogNear) / (fogFar - fogNear), y = cameraPosition.y + w.y * d * .5, k = 1. - exp(-2.1 * t * (.55 + .75 * exp(-max(0., y) * .035))); float s = max(0., dot(w, ${S})); vec3 fc = mix(fogColor, vec3(1.02, .80, .55), (pow(s, 5.) * .62 + .10) * step(fogColor.b, .99)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, min(k, .94)); }
#endif`;
// soft sun shadows: look for what blocks the light, then blur by how far away it is
const P = C.shadowmap_pars_fragment, i = P.indexOf('float getShadow('), j = P.indexOf('float cubeToUV'), e = P.lastIndexOf('#if', j < 0 ? P.length : j) , tail = j < 0 ? P.slice(P.lastIndexOf('#endif')) : P.slice(P.indexOf('return mix( 1.0, shadow, shadowIntensity );') + 45).replace(/^[\s\S]*?\}/, ''); void e;
if (i > 0) C.shadowmap_pars_fragment = P.slice(0, i) + `float getShadow(sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord) {
 vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; float edge = smoothstep(0., .06, min(min(c.x, 1. - c.x), min(c.y, 1. - c.y))); vec2 tx = 1. / shadowMapSize; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sh = 0.;
#if defined( SHADOWMAP_TYPE_PCF_SOFT )
 float bl = 0., bn = 0.; for (int i = 0; i < 6; i++) { float r = sqrt((float(i) + .5) / 6.) * 9., a = float(i) * 2.39996 + n; float z = unpackRGBAToDepth(texture2D(shadowMap, c.xy + vec2(cos(a), sin(a)) * r * tx)); if (z < c.z) { bl += z; bn += 1.; } } if (bn < .5) return 1.; float pen = clamp((c.z - bl / bn) * 189. * .75, .9, 11.); for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.) * pen, a = float(i) * 2.39996 + n; sh += step(c.z, unpackRGBAToDepth(texture2D(shadowMap, c.xy + vec2(cos(a), sin(a)) * r * tx))); } sh /= 14.;
#else
 for (int i = 0; i < 5; i++) { float r = sqrt((float(i) + .5) / 5.) * 1.9, a = float(i) * 2.39996 + n; sh += step(c.z, unpackRGBAToDepth(texture2D(shadowMap, c.xy + vec2(cos(a), sin(a)) * r * tx))); } sh /= 5.;
#endif
 return mix(1., sh, shadowIntensity * edge); }
` + tail;
