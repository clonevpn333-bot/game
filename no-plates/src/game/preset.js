// One file, four presets. Everything the shaders and pools need to know about the machine is decided here, once per start.
const KEY = 'noplates.v2'; let mem = null; // namespaced for the hub
export const store = { get() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : (mem || {}); } catch { return mem || {}; } }, set(o) { mem = o; try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch { return false; } } };
export const PRESETS = {
  ultra: { label: 'Ultra', px: 2560 * 1440, hq: 1, post: 1, msaa: 4, refl: .6, reflect: 'street', lod: 0, others: 0, rain: 1, chips: 1, probe: 256, tex: 1, aniso: 16, bloom: true, vol: true, traffic: 5, draw: 1, shadow: 2 },
  high: { label: 'High', px: 1920 * 1200, hq: 1, post: 1, msaa: 4, refl: .5, reflect: 'street', lod: 0, others: 1, rain: .75, chips: 1, probe: 256, tex: 1, aniso: 8, bloom: true, vol: true, traffic: 4, draw: 1, shadow: 1 },
  medium: { label: 'Medium', px: 1600 * 900, hq: 0, post: 1, msaa: 2, refl: 0, reflect: 'off', lod: 0, others: 1, rain: .5, chips: .6, probe: 128, tex: 1, aniso: 4, bloom: true, vol: true, traffic: 4, draw: .85, shadow: 1 },
  low: { label: 'Low', px: 960 * 540, hq: 0, post: 0, msaa: 0, refl: 0, reflect: 'off', lod: 1, others: 2, rain: .3, chips: .4, probe: 128, tex: .5, aniso: 2, bloom: false, vol: false, traffic: 3, draw: .7, shadow: 0 } };
// first run only: a rough guess from the adapter name, changeable in settings
export function guess() { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return 'low'; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); const ram = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4; if (/SwiftShader|llvmpipe|Mali-[GT]?[3-6]\d\b|Adreno.*[56]\d\d\b|PowerVR|HD Graphics|Software/i.test(n) || ram <= 4 || cores <= 4) return 'low'; if (/RTX\s*(3080|3090|40[789]0|50[789]0)|RX\s*(6[89]|7[89]|90)\d0|M\d\s*(Max|Ultra)/i.test(n)) return 'ultra'; if (/Intel|UHD|Iris|Radeon(\(TM\))? Graphics|Vega/i.test(n)) return 'medium'; return 'high'; } catch { return 'medium'; } }
const force = globalThis.NP?.preset || (typeof location !== 'undefined' && /[?&]preset=(ultra|high|medium|low)/.exec(location.search)?.[1]);
const saved = store.get(); export const PRESET = force || (PRESETS[saved.preset] ? saved.preset : guess()); export const FIRST = !saved.preset;
export const DEFAULTS = p => { const q = PRESETS[p]; return { scale: 1, dyn: true, cap: 60, shadow: q.shadow, refl: q.refl, texture: q.tex, draw: q.draw, vehicle: q.others, traffic: q.traffic, rain: q.rain, msaa: q.msaa, bloom: q.bloom, vol: q.vol, blur: false, fov: 0 }; };
export const OPT = { ...DEFAULTS(PRESET), mph: false, volume: .8, fps: false, view: 0, keys: {}, ...(saved.opt || {}) }; // saved choices win over the preset
export const Q = { ...PRESETS[PRESET], name: PRESET, tex: OPT.texture, others: OPT.vehicle, chips: PRESETS[PRESET].chips, msaa: OPT.msaa, shadow: OPT.shadow, rain: OPT.rain };
export const HIGH = !!Q.hq;
