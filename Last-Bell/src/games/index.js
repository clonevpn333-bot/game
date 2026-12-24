// The cartridge shelf. A new game is one manifest here; the hub never needs to know how it works inside.
import breakline from './breakline/manifest.js'; import lastwheel from './lastwheel/manifest.js';
export const GAMES = [breakline, lastwheel,
  { id: 'deadair', title: 'Dead Air', art: 'deadAirArt', playable: false, line: 'One empty seat.<br>Two people waving.', font: 'da' },
  { id: 'badalibi', title: 'Bad Alibi', art: 'badAlibiArt', playable: false, line: 'I thought you<br>had the door.', font: 'ba' },
  { id: 'deepend', title: 'Deep End', art: 'deepEndArt', playable: false, line: 'Something just<br>pulled back.', font: 'de' }];
