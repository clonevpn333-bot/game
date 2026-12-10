// EVIDENCE: photos and documents the player finds. Each one has a story reason to exist.
// Real image files go in src/assets/evidence/<id>.jpg (or .png / .webp); the build embeds whatever is there.
// Without a file, a grainy stand-in "photo" is drawn so the game still works. See IMAGE_PROMPTS.md.
import { G } from './core.js';
import { A } from './audio.js';
import IMG from 'evidence-images';

export const EVIDENCE = [
  // Mission 1 · 2011
  { id: 'm1_cook_plate', m: 1, title: 'COOK OBSERVATORY · PLATE 4', note: 'July 13, 2011. Dr. Cook\'s plate of Jupiter. The gold speck wasn\'t there on plate 3.', ink: '#d8c890' },
  { id: 'm1_manifest', m: 1, title: 'BLACK BOX CREW MANIFEST', note: 'Joseph J. Bartolozzi: crossed out a week before launch. Somebody wrote him back in.', ink: '#e8e0d0' },
  { id: 'm1_airlock_cam', m: 1, title: 'CARGO AIRLOCK 2 · CAM 06', note: 'Day 3, 23:58. Rakai\'s last frame. Something gold on the other side of the glass.', ink: '#9fe0a0' },
  { id: 'm1_trawler_box', m: 1, title: 'THE MARGARET ANN · APRIL 2016', note: 'The flight recorder, hauled up in a fishing net. Sealed by the agency the same week.', ink: '#ffb070' },
  // Mission 2 · 2026–2027
  { id: 'm2_beacon_printout', m: 2, title: 'CASE\'S PRINTOUT · OCT 7 2026', note: 'Pod two\'s beacon, picked up by a hobbyist dish in Arizona. Case circled the same shape eleven times.', ink: '#5df08a' },
  { id: 'm2_hatch_out', m: 2, title: 'STORES HATCH · DAY 98', note: 'Ohne\'s photo. The metal is bent OUT. A rock doesn\'t hit you from the inside.', ink: '#ffd27a' },
  { id: 'm2_crates', m: 2, title: 'CRATES 39–41 · DRILL BAY', note: 'Three crates stamped for the drill bay. No contents on the manifest. None.', ink: '#e8a020' },
  { id: 'm2_freezer', m: 2, title: 'FREEZER DOOR · DAY 188', note: 'Handprints in the frost. On the inside.', ink: '#bfe6ff' },
  { id: 'm2_locksmith', m: 2, title: 'LOCKSMITH · LANDING SITE', note: 'No sun. No sky. Just glass, and gold in the cracks. Warm gold.', ink: '#ffc040' },
  { id: 'm2_mother', m: 2, title: 'EVA CAM · FRAME 4471', note: 'The only frame where she\'s in focus. Pollos took it. Pollos didn\'t come back up.', ink: '#ff8a5a' },
  { id: 'm2_ohne_drive', m: 2, title: 'OHNE\'S DRIVE · "KEYHOLDERS"', note: 'Private channel logs. Charge codes for the stores hatch. One word over and over: the key.', ink: '#e8a020' },
  { id: 'm2_lab_key', m: 2, title: 'EVIDENCE BAG · LOCKSMITH-0001', note: '"Brass key. No anomaly." Logged at 04:22. Missing from the tray by 04:30.', ink: '#d8e4ea' },
];
const BY = Object.fromEntries(EVIDENCE.map((e) => [e.id, e]));
export const hasImage = (id) => !!IMG[id];

// a grainy stand-in photo when the real one isn't there yet
const stand = {};
function standIn(e) {
  if (stand[e.id]) return stand[e.id];
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d');
  let s = 0; for (const ch of e.id) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const g = x.createRadialGradient(320, 230, 40, 320, 240, 420); g.addColorStop(0, '#2a2620'); g.addColorStop(1, '#050505');
  x.fillStyle = g; x.fillRect(0, 0, 640, 480);
  // a blurred shape in the middle: something you can't quite make out
  x.filter = 'blur(14px)'; x.fillStyle = e.ink; x.globalAlpha = 0.35;
  x.beginPath(); x.ellipse(320 + (rnd() - 0.5) * 120, 240 + (rnd() - 0.5) * 80, 70 + rnd() * 90, 40 + rnd() * 70, rnd() * 3, 0, 6.3); x.fill();
  x.filter = 'none'; x.globalAlpha = 1;
  const im = x.getImageData(0, 0, 640, 480), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 46; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(im, 0, 0);
  x.fillStyle = e.ink; x.font = '22px VT323, monospace'; x.fillText(e.title, 22, 452);
  x.fillStyle = '#ff4030'; x.fillText('▮ PHOTO DAMAGED', 22, 36);
  return (stand[e.id] = c.toDataURL('image/jpeg', 0.8));
}
export const evidenceSrc = (e) => IMG[e.id] || standIn(e);

// the photo, full screen, like a print held up to the camera
let el = null;
function overlay() {
  if (el) return el;
  el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(0,0,0,0.82);font-family:VT323,monospace;color:#f3efe6;cursor:pointer';
  el.innerHTML = '<div style="font-size:18px;letter-spacing:3px;color:#ffb347;margin-bottom:8px" data-k="tag"></div>'
    + '<div style="background:#ece6da;padding:12px 12px 46px;box-shadow:0 10px 40px #000;transform:rotate(-1.6deg);max-width:min(78vw,720px);position:relative">'
    + '<img data-k="img" style="display:block;max-width:100%;max-height:58vh;filter:contrast(1.05) saturate(0.85)">'
    + '<div data-k="title" style="position:absolute;left:14px;right:14px;bottom:10px;color:#2a2520;font-size:22px;letter-spacing:1px"></div></div>'
    + '<div data-k="note" style="max-width:min(80vw,640px);text-align:center;font-size:22px;margin-top:14px;line-height:1.15"></div>'
    + '<div style="font-size:16px;opacity:0.6;margin-top:10px">click or press E to put it away</div>';
  document.body.appendChild(el);
  return el;
}
const q = (k) => el.querySelector(`[data-k="${k}"]`);

// show a piece of evidence; resolves when the player puts it away. Saves it to the collection.
export function evidence(id, { save, persist } = {}) {
  const e = BY[id]; if (!e) return Promise.resolve();
  if (save) { save.evidence = save.evidence || []; if (!save.evidence.includes(id)) { save.evidence.push(id); persist && persist(); } }
  if (G.skipping) return Promise.resolve();
  overlay(); A.play('ui', 0.8); A.play('click', 0.5);
  const n = save ? save.evidence.length : 0;
  q('tag').textContent = `EVIDENCE${n ? ` · ${n} / ${EVIDENCE.length}` : ''}`;
  q('img').src = evidenceSrc(e); q('title').textContent = e.title; q('note').textContent = e.note;
  el.style.display = 'flex';
  return new Promise((res) => {
    const t0 = performance.now();
    const done = () => { if (performance.now() - t0 < 350) return; el.style.display = 'none'; window.removeEventListener('keydown', key, true); el.removeEventListener('pointerdown', done); clearInterval(iv); res(); };
    const key = (ev) => { if (ev.code === 'KeyE' || ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'Escape') { ev.stopPropagation(); done(); } };
    window.addEventListener('keydown', key, true); el.addEventListener('pointerdown', done);
    // auto play (tests, auto dialogue) and skipping put it away on their own
    const iv = setInterval(() => { if (G.skipping || (performance.now() - t0 > 5200 && (G.autoChoice || G.settings?.dialogAuto))) { el.style.display = 'none'; window.removeEventListener('keydown', key, true); el.removeEventListener('pointerdown', done); clearInterval(iv); res(); } }, 200);
  });
}
// open one from the menu gallery
export const viewEvidence = (id) => evidence(id);
