// The narrator. He says very little. Every line has a name, so a recording called vo_<name> plays as soon as there is one.
import { snd } from './audio/audio.js'; import { ui } from './ui.js';
export const LINES = {
  flood_go: ['Rain takes the small ones first.', 3.2], flood_end: ['A wheel holds one. That was always the trouble with wheels.', 4.4],
  under_in: ['Nobody had ever shown him how to be one mouse.', 3.8], under_toy: ['Somebody lost this. Somebody always does.', 3.6], under_up: ['There it was again. Higher up, this time.', 3.6],
  roofs_in: ['Nothing small lives up here any more.', 3.6], roofs_end: ['In the old stories, the cheese had a golden roof.', 4.4],
  fac_in: ['Warm air. It smelled the way the stories did.', 3.8], fac_dome: ['It was true. All of it was true.', 3.8], fac_plan: ['She never once looked where she put her feet.', 4.0], fac_stay: ['He had everything he needed in there. That was the trouble.', 4.6], fac_rain: ['And he left every bit of it behind.', 3.8],
  way_bye: ['He could have climbed out. He looked at the noodles instead.', 4.8], way_home: ['Back home, nobody had eaten since the last crumb.', 5.0],
  home_box: ['The rain had already started on the footprints.', 4.2], home_in: ['The way home is always the same length. It only feels longer.', 4.8],
  bakery_go: ['The cheese could wait.', 3.0]
};
const done = new Set(); let cur = null;
export const narr = (k, again) => { const q = LINES[k]; if (!q || done.has(k) && !again) return; done.add(k); clearTimeout(cur); const s = snd.play('vo_' + k, { vol: .9, vary: 0, wet: .06 }); ui.say(q[0], Math.max(q[1], s?.buffer ? s.buffer.duration + .4 : 0)); };
