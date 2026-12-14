// MISSION ONE · ODYSSEY-9: the chapter list (see LORE_ODYSSEY.md)
import { prologue, ch1, ch2 } from './ody1.js';
import { ch3, ch4, ch5 } from './ody2.js';
import { ch6, ch7, ch8, ch9 } from './ody3.js';

export const ODY_CHAPTERS = [
  { title: 'THE LAST DAY ON EARTH', label: 'PROLOGUE', sub: 'Virginia · Aug 25, 2011 · coffee, the messages, three things', run: prologue },
  { title: 'FIVE MEN, FOUR SEATS', label: 'CHAPTER 01', sub: 'The pad · a fifth astronaut · launch', run: ch1 },
  { title: 'AN ORDINARY TUESDAY', label: 'CHAPTER 02', sub: 'Day 112 · the coffee machine · the photo', run: ch2 },
  { title: 'THE THINGS WE MISS', label: 'CHAPTER 03', sub: 'Day 301 · the interviews · a message', run: ch3 },
  { title: 'THE GREAT RED SPOT', label: 'CHAPTER 04', sub: 'Day 424 · Jupiter · the transmission', run: ch4 },
  { title: 'SOMETHING IN THE GLASS', label: 'CHAPTER 05', sub: 'Day 431 · Darren · night watch', run: ch5 },
  { title: 'THE FIFTH ASTRONAUT', label: 'CHAPTER 06', sub: 'Day 433 · Forrest · the files · the window', run: ch6 },
  { title: 'EVERYBODY IS STILL HERE', label: 'CHAPTER 07', sub: 'Day 440 · Joe · medical · the first one inside', run: ch7 },
  { title: '07:30:00', label: 'CHAPTER 08', sub: 'Day 441 · five cameras', run: ch8 },
  { title: 'TEN MINUTES', label: 'CHAPTER 09', sub: 'Day 441 · the pod', run: ch9 },
];
