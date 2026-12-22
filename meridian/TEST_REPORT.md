# Test report, 22 December 2026

The game has 49 playable entries: 42 main chapters numbered 0 to 45 (31, 34, 35 and 38 exist only as optional passages), plus 7 optional passages (11x, 19x, 23x, 31x, 34x, 35x, 38x). The brief lists 48 with six optional passages; this build has one more optional passage.

**How it was tested.** An automatic player ran the real game code from the start of each entry to its hand-off. Still frames were rendered and looked at.
**No person has played this version start to finish, no real graphics card was used, and nobody has listened to the game's sound.** Difficulty, frame rate, audio balance and whether a newcomer follows the story still need a human.

## Newest pass: the first 314 of the new voices

- 314 lines recorded with Breeze TTS 2 are in: all of Iris, Oren and Cato, and part of Soren, Arden, Joss, Ilan, Lio, Silas, Mira and a few others. 551 lines still use the first computer voices, so some people have two voices for now. Nine lines in chapter 11 have no recording at all.
- Every one of the 865 recordings and 179 instrument samples was decoded by a browser: right length, none silent. **Nobody has listened to them in the game.**
- New lines and the instruments are stored as Opus. The file went from 24.6 MB to 23.0 MB. Safari older than 18.4 may not play them.
- **Speech now takes turns.** Two conversations could run at once and cut each other off, which dropped whole lines (four of them in chapter 2). A new line now waits for the one being said, and a conversation that is interrupted ends. An automatic player that never skips speech played all 49 entries to check this. All 49 finished with no failure. A few short lines are still trimmed or skipped when the player moves fast, in chapters 2, 3, 25, 31x, 32, 33, 35x and 36.
- In chapter 8 the bomb now takes as long to arm as Bram takes to say why he is doing it.
- Speech recognition misheard one line, 2.o2 ("Three hundred people asleep"), as "300". Probably a false alarm; needs an ear.

## The pass before: the sky, High Veyr, the throne hall, the arena and the making of the world

- **Checked again on this build:** all 49 entries played to their hand-off by the automatic player, no failure. Chapter 45 was played again after the crowd was rebuilt. The built file decodes all 318 assets and asks the network for nothing.
- **Not repeated on this build:** the campaign run with real hand-overs, the mouse-and-keyboard run, reloads at each checkpoint, retries, and the timing table further down. That table describes the build before this pass.
- **Looked at as pictures:** the throne hall and its new opening, the arena, the making of the world and the finished world.
- **Not heard by anyone:** the new score for chapters 42 and 43. It was only measured: it grows about 9 dB from start to end, peaks at 0.82 and does not clip.
- **Silent until their recordings arrive:** the new effects written for 40, 43 and 45.

| Place | Draw calls | Triangles, thousands |
|---|---|---|
| Throne hall, four fixed views | 112 to 123 | 701 to 705 |
| Arena, six fixed views | 226 to 402 | 766 to 1340 |
| Arena, same views, before the far crowd became pictures | 262 to 723 | 900 to 2600 |
| Finished world | about 60 | 290 |

Some places cost more than in the table below because of the worlds now in the sky: the school lawn is at 498 calls and 1,510 thousand triangles.

## Results for the build before that

| Check | Result |
|---|---|
| All 49 entries finish, plus chapter 9 started from each of its three inner checkpoints | Pass, 50 runs with no failure; 0 and 2 were covered by the campaign run below, and the automatic player failed once in 2 on an earlier run of this build |
| Chapter 10 reloaded in the yard and after the visitors are met; chapter 11 reloaded after the crossing | Pass, played to the end |
| One continuous campaign with real hand-overs: 0 to 3, 3 to 6, 5 to 12, and 43 to the ending | Pass |
| Extended passages off: 11 goes to 12, 18 to 19 to 20 | Pass |
| Real mouse and keyboard on the real page: new game, pause, story so far, resume, hold E to skip, reload, Continue, chapter list, walking in 9, reload in 9 | Pass. Drawing was switched off for this one |
| Built file: every asset decodes, no network requests | Pass, 318 assets, 24.6 MB |
| Title menu fits at 960x540, 1366x640 and 900x700 | Pass (Controls used to be cut off at 960x540) |
| Viewed as pictures in this pass | 0, 7, 8, 9 (one shot), 10, 11 (opening), 27, 44, 45 (arena), Canto's street, Copper Lane with its residents |

Carried over from earlier builds today and **not repeated on this one**: the other optional passages off, other skips, retries of each phase in 37 and 40, older saves, reduced flashes (45 only).

### The three asked about by name

- **23 (Ellis):** finishes in about 2 minutes; both checkpoints reload. Viewed.
- **25 (Pax):** finishes in about 80 seconds; seven checkpoints reload. Viewed. The automatic player failed once in one earlier run.
- **40 (Rurik):** finishes in about 100 seconds; every phase retries; five checkpoints reload. No score.

**20 (Silas at the school)** beat the automatic player once in each full run before it got through. It may be too hard and needs a person to judge.

## What changed in this correction pass

**New or rebuilt scenes, played and viewed:** 1, 4, 5, 7, 9, 10, 11, 13, 15, 16, 18, 20, 21, 22, 23, 25, 26, 28, 31x, 32, 33, 34x, 35x, 36, 39, 40, 44.

**New lines or acting, played but the final version not viewed closely:** 11x, 17, 29, 41, 42. In 4, Oren's reach itself was not caught on a frame, only the moments round it.

**Carried wounds, soot, fatigue or mood only:** 2, 3, 6, 8, 19x. These have no new scene.

**No new emotional scene in this pass:** 0, 12, 14, 19, 23x, 24, 27, 30, 37 (repair only), 38x, 43, 45. They use the shared face, wound, fatigue and hit-reaction systems. 27 was left quiet on purpose.

## The vault

| Bay | Who | Shown as |
|---|---|---|
| 0, 1 | empty | |
| 2, 3 | Goran Marr, Grant Moss | capture shown (35x) |
| 4 | Zola Ekene | capture shown (34x) |
| 5, 10 | Ash Calder, Soren Fenn | capture shown (35x) |
| 6, 7, 8, 9, 11 | Kellan Frost, Nico Finch, Hollis Crag, Noor Bell, Dax Harlow | capture shown (33) |
| 12 | Iris Fenn | capture shown (39) |
| 13, 14, 15 | The Heir, Joss Flint, Oren Vale | present day only; the game never says how |
| 16 | The Tempest | capture shown (37) |

## No score for a death

17, 20, 23, 25, 26, 40, 42 and 43 give no mark.

## Performance

Each cell is before → after. "Before" is commit 6990679. Measured in Chromium on a server **without a graphics card**: everything is drawn by the processor (SwiftShader), at 640×360. The drawing times are therefore useful only for comparing one column with the other. They say nothing about frames per second on a real computer, and nobody has measured this build on one.

| Scene | Game step, median ms | 95% | 99% | Worst step | Drawn frame, median ms (software) | First drawn frame, s (software) | Draw calls | Triangles, thousands | Texture memory, MB | Sounds at once |
|---|---|---|---|---|---|---|---|---|---|---|
| Street, ch 2 | 0.3 → 0.3 | 0.6 → 1.1 | 1.3 → 4.8 | 20.8 → 42.7 | 1652 → 1303 | 18.1 → 17.6 | 523 → 532 | 2871 → 2862 | 345 → 297 | 5 → 8 |
| Collision, ch 0 | 0.1 → 0 | 0.2 → 0.1 | 0.5 → 0.3 | 20.1 → 18.5 | 274 → 392 | 4.7 → 3.8 | 69 → 51 | 175 → 164 | 142 → 94 | 7 → 20 |
| Launch, ch 7 | 0.1 → 0.3 | 0.5 → 0.6 | 1.7 → 1.5 | 5 → 3 | 1365 → 920 | 15.8 → 18.6 | 338 → 348 | 2199 → 1482 | 345 → 303 | 4 → 5 |
| Explosion, ch 8 * | 0.1 → 0.2 | 0.3 → 0.6 | 1.5 → 1.3 | 7.9 → 3.3 | 185 → 1311 | 6.3 → 18.3 | 124 → 286 | 62 → 1161 | 135 → 303 | 0 → 7 |
| Observatory, ch 9 | 0.1 → 0.1 | 0.5 → 0.3 | 1.1 → 1.3 | 13.7 → 3.7 | 486 → 409 | 9.4 → 8.6 | 97 → 53 | 384 → 192 | 183 → 130 | 0 → 3 |
| School lawn, ch 14 | 0.6 → 0.5 | 1.1 → 1.6 | 2.5 → 3.8 | 8.2 → 5.7 | 2581 → 1489 | 9.5 → 11.6 | 342 → 373 | 2982 → 1794 | 258 → 210 | 0 → 16 |
| Evacuation, ch 25 * | 1 → 0.8 | 1.4 → 1.6 | 2.9 → 3.1 | 4.3 → 5.2 | 4221 → 2483 | 8.5 → 7.9 | 315 → 280 | 2677 → 1813 | 258 → 210 | 4 → 4 |
| Fortress smoke, ch 33 | 0.4 → 0.4 | 1 → 1.1 | 2.4 → 2.2 | 164.3 → 135.9 | 778 → 740 | 14 → 13.8 | 238 → 117 | 401 → 193 | 231 → 183 | 3 → 4 |
| Full vault, ch 37 | 0.3 → 0.2 | 2.1 → 1.2 | 6.7 → 4.1 | 18.3 → 15.1 | 766 → 691 | 10.6 → 8.6 | 114 → 114 | 763 → 758 | 238 → 190 | 5 → 5 |
| Arena, ch 45 | 0.2 → 0.3 | 0.4 → 0.9 | 1.4 → 1.5 | 3.4 → 2.7 | 768 → 823 | 8.7 → 10.9 | 139 → 204 | 864 → 893 | 243 → 195 | 3 → 5 |

\* Not like for like. At the same second, chapter 8 used to show empty space and now shows the street being pulled in; chapter 25 now has an attack in view.

- The first drawn frame is the cold cost of a place: building shaders and sending pictures to the card. In the game it happens behind the loading card. Warm times and the hand-over between two places were not measured separately.
- The street breaking apart in chapter 8 used to be moved on the processor: 8.8 ms median, 14.5 ms at 95%. The graphics card does it now: 0.2 and 0.6 ms.
- The arena now has about 1,900 real people instead of simple pegs, for about the same drawing time.
- Entering the same chapter six times (five retries): before the fix each retry left behind 2 to 13 meshes and 3 to 12 MB. Now chapters 2 and 14 stay level (289 meshes and 344 MB; 211 and 270 MB). Chapter 33 rises by 2 MB in the first three entries and then stays level at 136 MB.

## The camera

- Scenes: the camera now moves inside every shot that used to stand still (leaning in, drifting round, rising, pulling back), and conversations are cut: over a shoulder, close, from the side, from below for Silas, and to the listener during long lines. A cut is refused if a wall, a door or a person is in the way, or if it would show the back of the speaker's head. Shots through a character's own eyes are left alone.
- Focus: whoever is being filmed is sharp and the rest falls off, and it is pulled from one to the next. Close scenes only. On this machine's software drawing it adds about 17% to a frame (334 ms against 286). It is off on the lowest quality and with the cooler setting.
- Play: the camera leans into turns, drops back when running, sinks on landing, and swings low round the last blow of a fight. The Shake setting turns the lean, the landing and the swing down as well.
- Measured over 40 seconds each: no jumps other than cuts in 10, 19x and 44, or in what was left of 3. In 30 the camera used to snap 9 m several times a second at full speed; that is fixed, and one jump of 2.9 m is left.
- Looked at as contact sheets, one picture for each camera position: parts of 1, 9, 18, 23, 25, 27, 36, 40 and 44. The other chapters were played through by the automatic player but their new shots were not looked at.

## Still missing

- Final voices. The game still carries the first computer voices. Replacements are arriving in batches; 314 lines are in. The new lines in 9, 10 and 11 have subtitles only.
- An uninterrupted recording of a new game through chapter 11, with sound. Not made.
- A first-time player's answers about who lost a world and what the keys do. Nobody has been asked.
- Interference from the cantors at the cannons (point 15 of the clarifications) was not added.
- The music is real recorded instruments (VSCO 2 Community Edition, CC0) arranged by code; some effects are synthesised.
- Ten effects made with MOSS-SoundEffect 2.0 are in the game: the street breaking, the glass, the collapse, worlds grinding, the hull, the arena crowd, Goran's shield, blows, the garden swing and the bomb arming. An automated run confirmed that each starts at its moment. How they sound against the voices and the music has not been judged by ear.
- The reference stills named in the brief (Peggy, Ensemble, Wakanda, Gambit-ShangChi, Scott-Cassie, Cyclops) were never supplied, so nothing was matched to them.
- A full human playthrough on a real graphics card, with sound, on keyboard, gamepad and touch.
- No entry exists only on paper: all 49 are playable.
- Many costumes closely resemble existing comic-book characters. That matters if this is ever published or sold.
