// The narrator. He says very little. Every line has a name, so a recording called vo_<name> plays as soon as there is one.
import { snd } from './audio/audio.js'; import { ui } from './ui.js';
export const LINES = {
  flood_go: ['Rain takes the small ones first.', 3.2], flood_end: ['A wheel holds one. That was always the trouble with wheels.', 4.4],
  under_in: ['Nobody had ever shown him how to be one mouse.', 3.8], under_toy: ['Somebody lost this. Somebody always does.', 3.6], under_up: ['There it was again. Higher up, this time.', 3.6],
  roofs_in: ['Nothing small lives up here any more.', 3.6], roofs_end: ['In the old stories, the cheese had a golden roof.', 4.4],
  bakery_go: ['The cheese could wait.', 3.0]
};
const done = new Set(); let cur = null;
export const narr = (k, again) => { const q = LINES[k]; if (!q || done.has(k) && !again) return; done.add(k); clearTimeout(cur); const s = snd.play('vo_' + k, { vol: .9, vary: 0, wet: .06 }); ui.say(q[0], Math.max(q[1], s?.buffer ? s.buffer.duration + .4 : 0)); };
