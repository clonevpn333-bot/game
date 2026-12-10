// Painted photo textures (src/assets/textures, baked into the page at build time).
// They're loaded once at boot. Anything with no file keeps its procedural look.
import { THREE } from './core.js';
import SRC from 'texture-images';

const IMG = {}, TEX = {};
export function loadPhotos() {
  return Promise.all(Object.entries(SRC).map(([k, url]) => new Promise((res) => {
    const i = new Image(); i.onload = () => { IMG[k] = i; res(); }; i.onerror = () => res(); i.src = url;
  })));
}
export const photoImg = (k) => IMG[k] || null;
// a repeating texture; nearest-neighbour up close keeps the crunchy low-res look
export function photoTex(k, { srgb = true, nearest = true } = {}) {
  if (!IMG[k]) return null;
  const key = k + (srgb ? ':s' : ':l');
  if (TEX[key]) return TEX[key];
  const t = new THREE.Texture(IMG[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (nearest) t.magFilter = THREE.NearestFilter;
  t.anisotropy = 4; t.needsUpdate = true;
  return (TEX[key] = t);
}

// World-space grime: multiplies a material's colour by a photo (stored with average brightness 0.5),
// projected onto whichever plane the surface faces, in metres. So it doesn't line up with the modelled
// panels, and a big soft noise mask makes some walls filthy and others nearly clean. Because the photo
// is sampled in world space, two wall modules side by side never show the same stain.
export function grime(mat, k, { scale = 0.38, amt = 0.85 } = {}) {
  const t = photoTex(k, { srgb: false }); if (!t) return mat;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey();   // stack on top of any other shader hook
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    sh.uniforms.grimeMap = { value: t }; sh.uniforms.grimeScale = { value: scale }; sh.uniforms.grimeAmt = { value: amt };
    sh.vertexShader = 'varying vec3 vGW; varying vec3 vGN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 gp = vec4(transformed, 1.0); vec3 gq = objectNormal;
      #ifdef USE_INSTANCING
        gp = instanceMatrix * gp; gq = mat3(instanceMatrix) * gq;
      #endif
      vGW = (modelMatrix * gp).xyz; vGN = normalize(mat3(modelMatrix) * gq);`);
    sh.fragmentShader = `varying vec3 vGW; varying vec3 vGN; uniform sampler2D grimeMap; uniform float grimeScale, grimeAmt;
      float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 an = abs(vGN);
        vec2 guv = an.x > an.z ? vGW.zy : vGW.xy;
        if (an.y > max(an.x, an.z)) guv = vGW.xz;
        vec3 gc = texture2D(grimeMap, guv * grimeScale).rgb * 2.0;
        float gm = smoothstep(0.25, 0.8, gNoise(guv * 0.21 + 7.3) * 0.7 + gNoise(guv * 0.63) * 0.3);
        diffuseColor.rgb *= mix(vec3(1.0), gc, grimeAmt * (0.45 + 0.55 * gm));
      }`);
  };
  mat.customProgramCacheKey = () => 'grime|' + prevKey;
  mat.needsUpdate = true;
  return mat;
}

// Put a photo texture (and its normal map, for real bumps that catch the light) on a material.
// rx, ry = repeats across the surface's own UVs. Returns false (and changes nothing) if there's no file.
export function photoOn(mat, k, rx = 1, ry = rx, { normal = 1, keepColor = false, map = true } = {}) {
  const t = photoTex(k); if (!t) return false;
  if (map) { const m = t.clone(); m.repeat.set(rx, ry); m.needsUpdate = true; mat.map = m; }
  const n = normal ? photoTex(k + '_n', { srgb: false, nearest: false }) : null;
  if (n) { const nn = n.clone(); nn.repeat.set(rx, ry); nn.needsUpdate = true; mat.normalMap = nn; mat.normalScale = new THREE.Vector2(normal, normal); }
  mat.bumpMap = null; mat.roughnessMap = null;
  if (!keepColor && map) mat.color.setHex(0xffffff);
  mat.needsUpdate = true;
  return true;
}
