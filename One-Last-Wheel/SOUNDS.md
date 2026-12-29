# ONE LAST WHEEL: sound list

Third person, a tiny mouse on a wheel in a huge real world. Everything is heard from mouse height: close, heavy, real. No music, no voices, no synth beeps. Hits start instantly.

**Where:** `One-Last-Wheel/src/audio/sfx/`
**Names:** `<id>_<n>.mp3`, counting from 1 (`car_creak_1.mp3`, `car_creak_2.mp3`). Small letters, digits and `_` only.
**Format:** mono, 48 kHz, 96 kbps mp3, peak -1 dB. Hits: no silence at the front. Loops: no fades, nothing that stands out; the game blends the ends itself, over 0.4 s, so make loops 3 s or longer. Only take `_1` of a loop is used.
**Size:** the whole folder should stay under 2 MB (it is 0.5 MB now), because the game is one offline file. The Chromebook build shrinks them by itself.
Drop a file in and build: it replaces the stand-in, no code to change.

## 1. Has only a stand-in, matters most
| id | kind | takes | seconds | what happens |
|---|---|---|---|---|
| vulture | hit | 4 | 1.0-1.8 | huge turkey vulture right above you: harsh hissing rasp and grunt, no eagle scream |
| wing | hit | 3 | 0.7 | one heavy wing beat, big feathers pushing air |
| claws | hit | 4 | 0.6 | big claws dragging over tile, wood or roof |
| roof_hit | hit | 3 | 1.2 | something very heavy lands on or punches through an old roof: boards, gravel, dust |
| tear | loop | 1 | 4 | roof boards and tin being torn open just above |
| buzz | loop | 1 | 5 | dying fluorescent tube, mains hum with a crackle |
| yowl | hit | 2 | 1.9 | starving cat, long rising yowl, close |
| growl | hit | 3 | 1.7 | low cat growl |
| hiss | hit | 2 | 0.9 | cat hiss with spit |
| purr | loop | 1 | 4 | huge slow rattling purr, more threat than comfort |
| purr1 | hit | 2 | 1.5 | one breath of that purr |
| belly | hit | 3 | 1.9 | small empty stomach growling |
| thunder | hit | 3 | 4.2 | near thunder, crack then long roll (often played slowed down, as far thunder) |
| rain | loop | 1 | 5 | steady rain on street and glass |
| surge | loop | 1 | 5 | wall of flood water coming down a street, deep roar |

## 2. Car, trunk and pier
| id | kind | takes | seconds | what happens |
|---|---|---|---|---|
| motor | loop | 1 | 4 | old car engine idling, heard from inside the body |
| car_start | hit | 1 | 1.6 | engine cranks and catches, and the car pulls off |
| tyres | loop | 1 | 3 | tyres screaming in a long slide |
| skid_long | hit | 2 | 2.0 | one long skid |
| car_crash | hit | 3 | 1.4 | car through a wooden railing, metal and timber |
| car_creak | hit | 4 | 2.0 | car see-sawing on a pier edge, metal groaning under load |
| car_door | hit | 2 | 0.8 | car door shut, from outside in the rain |
| lid_creak | hit | 1 | 1.2 | trunk lid moving on its hinge |
| lid_slam | hit | 2 | 0.9 | trunk slams shut, heard from inside |

## 3. The wheel
| id | kind | takes | seconds | what happens |
|---|---|---|---|---|
| roll_cap | loop | 1 | 3 | metal bottle cap rolling on stone, steady (the game changes its speed) |
| skid | loop | 1 | 3 | small metal wheel sliding sideways on stone |
| slide | loop | 1 | 3 | gear lying flat, sliding fast over a wet floor |
| ring | hit | 3 | 1.2 | small metal disc ringing after a knock |
| paw | hit | 4 | 0.06 | one tiny paw step |
| string | hit | 3 | 0.5 | yo-yo string whipping out and catching |
| string_snap | hit | 1 | 0.4 | a line under strain lets go |

## 4. Places
| id | kind | takes | seconds | what happens |
|---|---|---|---|---|
| wood_creak | hit | 4 | 1.2 | shelf board creaking under him |
| wood_crack | hit | 3 | 0.8 | that board breaks |
| tile_crack | hit | 4 | 0.5 | ceiling tile cracks under a wheel |
| tile_break | hit | 3 | 1.0 | ceiling tile smashes on a floor far below |
| box_fall | hit | 2 | 0.6 | full paper takeout box hits the floor and pops open |
| box_down | hit | 2 | 0.4 | the box is set down on wet pavement |
| splash | hit | 3 | 0.6 | mouse and gear drop into water |
| plop | hit | 3 | 0.3 | something small into water |
| drain | hit | 1 | 4.6 | sink emptying, gurgle rising |
| water | loop | 1 | 5 | small stream in a stone channel |
| jet | loop | 1 | 3 | thin hard jet of water from a pipe |
| air | loop | 1 | 6 | quiet air of an old brick sewer |
| bird | hit | 3 | 0.8 | a small bird far off, morning |

## 5. The mouse (keep it a real mouse, never a word)
| id | takes | seconds | feeling |
|---|---|---|---|
| sq_effort | 3 | 0.10 | a push |
| sq_scared | 3 | 0.34 | fright, falling |
| sq_happy | 3 | 0.24 | joy, two notes |
| sq_sad | 2 | 0.55 | falling, soft |
| sq_ask | 2 | 0.20 | calling for someone, rising |
| sq_hm | 2 | 0.16 | thinking |

## 6. Already real, shared with Last Bell. Better ones welcome, same names
cave_drip, crack, crate, glass, gravel, land, part, scrape, spray, wind, wrench

## Narrator, waiting: `vo_<name>_1.mp3`
An old, quiet storyteller. Names and exact words are in `src/voice.js`.

## Recordings that are in, and the ones to do again
In: everything the sound session delivered, except these, which still use the old sound. Measured, not listened to:
- `rain`: 70 % of it is below 400 Hz, a rumble with no drops or hiss.
- `sq_hm`: hum around 60 Hz, no squeak in it. Should sit near 1.5 kHz.
- `sq_effort` (both): mostly below 400 Hz, a thud and not a squeak. Should sit near 2.5 kHz.
- `sq_sad` (both): sits near 10 kHz, too high to hear well. Should sit near 2 kHz, falling.
- `sq_scared_3`: noise near 8 kHz. Takes 1 and 2 are fine.
The game sets each recording to the loudness of the sound it replaces.
