# Test report, 23 December 2026

The game has 50 playable entries: 42 main chapters numbered 0 to 45 (31, 34, 35 and 38 exist only as optional passages), plus 8 optional passages (11x, 19x, 23x, 27z, 31x, 34x, 35x, 38x). The brief lists 48 with six optional passages; this build has two more optional passages.

**How it was tested.** An automatic player ran the real game code from the start of each entry to its hand-off. Still frames were rendered and looked at.
**No person has played this version start to finish, no real graphics card was used, and nobody has listened to the game's sound.** Difficulty, frame rate, audio balance and whether a newcomer follows the story still need a human.

## Newest pass: the ending's music

- **43, building the world:** a new lament for strings, one cello at first and more players with every piece. It stops for one viola when he picks up the house. The sunrise used to play a major-key fanfare; it now plays the end of the lament.
- **44, the speech:** used to be Arden's lullaby in a major key. Now the lament grows under Soren's words and is loudest after he stops, while everybody bows. It cuts to silence on the raised hand.
- **45:** the finished lullaby is now in a minor key, for piano and cello. The last shot of the survivor keeps its warm tune on purpose.
- **Checked:** key, loudness and the order of cues were measured from rendered audio. **Nobody has listened to it.**

## The pass before that: the two tunnels

- **24, through the rock:** measured with a test player that reacts 0.35 s late and steers with keys: 5 deaths in 150 s and never through. The rocks to dodge were the same stone as the walls, lit from behind, and about a second apart. Now they are pale stone columns that leave more than half the tunnel open, only walls with glowing cracks need a punch, the ride is roughly a third slower, a clean stretch restores health and there are three checkpoints. Test players reacting 0.35, 0.5 and 0.7 s late all get through without dying; one who does nothing still dies.
- **23, inside the gun:** holding the pull button never counted, and tapping kept resetting the charge, so the leads could not be pulled. Both now work.
- **16 and 23:** the wave has one clear gap along the walkway, more warning, and no longer throws Ellis back down the tunnel.
- **26:** tapping instead of holding could never burn the rock in time. The beam now carries across taps.
- **No person has played these versions yet.**

## Before that: how Rurik, Ellis and Tallis die

| Chapter | What happens now |
| --- | --- |
| 27z (new, optional passage) | Rurik kneels in the woods and asks his dead father for all of it. The lightning he is given is yellow, and it stays yellow for the rest of his story (28, 40) |
| 40 | Silas's shots go straight through Rurik. Rurik walks him backwards, then the player beats him the length of the hall with the axe and into his own throne. The mask will not break, so he pulls it off with his hands. He knows the face. Silas fires through his chest and through the roof, and it rains in. Rurik gets to his axe, promises his daughter he is coming home, and lets go on the steps while the gold leaves him |
| 23 | After Ellis pulls the leads the tunnel goes dark from the far end, and then the whole charge comes back up the barrel at him |
| 26 | Tallis cannot see. She hears three Colossi close in, takes two of them down, and turns everything left in the visor straight up. The jet sees it as a red line on the lawn, and then sees it stop |
| 40, 41, 43 | Silas without the mask has a burned, stitched face. The survivor in the opening has the same face, unhurt, with hair and a beard |

Blood is on the axe, on Silas, on the floor and running down the steps. Old saves in the middle of chapters 23 and 40 still load, at the start of the matching part.

New lines with no recording yet show as captions only: 27z.a to 27z.h, 40.s1, 40.s2, 40.s3, 40.w, 40.p1, 26.x1.

Also fixed: arms bending wrongly on radio calls, Rurik's axe going into his face when his arms are crossed, and the doors between worlds have been redrawn.

## Before that: bigger set pieces, and holes in the story

**Set pieces, all made in code (no new picture files).**

| Chapter | What is there now |
| --- | --- |
| 37 | The whole sky is a storm turning round a lit eye, with a giant funnel under it carrying floors of buildings, and torn streets circling her. The ground splits and glows. Her aura shows her state: full when she is about to fire, nearly out when she can be hurt. Her beam breaks round the shield. Each piece of power torn out of her dims the storm |
| 38x | The Heart is a burning core under twenty stone and gold lids that open on each beat, with three rings turning round it. Behind it is a galaxy that ripples on the beat. The two worlds he means to join are pulled closer as he walks |
| 16 | Reactor cores with coils, cages and moving light, and a surge down the barrel when one goes home |
| 20, 21 | The metal thrown is lamp posts, benches, railings, girders, bins and cars, not plain slabs |
| Everywhere | Flying debris is textured broken stone, not flat triangles |

**The story, read from the start as somebody who has never seen it.** No recorded line was changed or removed. These were the gaps, and what fills them:

| Gap | Now |
| --- | --- |
| Why shoot Oris, if he needs two worlds to hit? (20) | The map plays it out while they argue: Oris falls in, and the push throws the other two together |
| Who took Arden's family? (27) | A burned ring lies on their path. The same ring is beside Vesper's body (17) and where the cantor falls (19) |
| "I held it once" about the hammer (41) had never been seen | In 17 Arden picks it up to hand it back, without thinking, and Rurik notices |
| Arden and Rurik vanished from the yard during the smoke (32 to 40) | They are seen leaving for the side stairs |
| The garden, "the night before the gates", came after the gates, in daylight | It now comes before them (between 27 and 28), at night. It also introduces the people who are taken later |
| 23x is at three in the morning, and was in daylight | Night |
| Did Silas get his family back? (44) | Two empty chairs beside the throne, his son's boat on the small one |

**How people get from place to place.** Three ways, each belonging to somebody, and all of them now shown:

| Way | Who | Where it is seen |
| --- | --- | --- |
| A ship | Everybody else | Silas's ship from Canto to Pelagos (11) and on to Oris (14), where it is parked on the lawn behind them. After 26, the school's jet |
| Lightning | Rurik, and whoever holds on to him | Landing at the Crown Tree (17) and the Bureau (18), leaving it (19), landing on the lawn on Oris (20) |
| A door that leaves a burned ring | Silas and his cantors | He walks into one at the end of 19x and is on Oris in 20. The rings in 17, 19 and 27 are the same thing, and so are the ones left in the courtyard by everyone he takes (33 to 35x) |

Fourteen chapters also open with one line saying where this is and how they got there (`src/ways.js`).

**Lines that hinted instead of saying.** 53 of them have a plain version, and 5 are new (`src/plain.js`). They are **not in the game yet**: each one needs recording. When a recording is packed, its words and its sound change over together, so no subtitle ever disagrees with a voice.

The text between chapters and "Story so far" say these things in plain words as well.

**Left alone on purpose:** whose face is under the mask (the brief says not to explain it), and who is in the craft at the end.

**A bug found on the way:** the line saying where a scene is was hidden whenever a conversation was waiting for a key, which is how most scenes open. It now sits at the top left during scenes and stays up long enough to read.

**Checked.** All 49 chapters played to their end by the test player after the visual and story work; the 30 that the travel, caption and chair work touches were then played again. None got stuck, no limb or walking faults, no line cut off. One fight in 20 was lost once and won on the retry in the first run, and was won first time in the second. A player who does nothing in 37 loses in 13 seconds. Photographs were looked at for the new scenes. The switch to the new recordings was tested with stand-in entries (58 of 58 change over; with none, nothing changes).

**Speed, on this machine, which has no graphics card, so only the comparison means anything:**

| Scene | Time per frame before | After | Draw calls before | After |
| --- | --- | --- | --- | --- |
| 37, the storm | 868 ms | 1104 ms | 130 | 176 |
| 38x, the Heart | 354 ms | 633 ms | 40 | 81 |

Both are heavier than they were. The game lowers its own resolution when frames run long, and "Run cooler" in Settings halves the frame rate. No other chapter was measured in this pass.

**Not checked:** no person has played it, it has not run on a real graphics card, and nobody has listened to how the scenes sound.

## The pass before that: no more filling bars from chapter 16 on

Every part from chapter 16 on that asked the player to line something up or hold a button to fill a bar was replaced. Each new version uses the movement keys and one button, and none needs careful aiming.

| Chapter | What you do now |
| --- | --- |
| 16 | Go small, get under the core, grow, and knock it home with an uppercut |
| 19x | Walk down the middle of the crowd. They kneel as Silas passes, except one man |
| 20 | Heave the three guns round; strike the Colossi awake while they sweep the lawn; get dragged in by the mask, dodge the scrap, hit Bram |
| 21 | In the fist, bring down bigger and bigger pieces of metal |
| 22 | The charge gauge only shows when the gun is about to fire |
| 23x | Get in front of burning wreckage coming down the street, left, middle or right |
| 24 | Fly the shot through the middle of the planet: steer, punch through rock, and get past Rurik |
| 26 | Rocks that are blasted fly back into the Colossus that threw them |
| 29 | Much wider aim help |
| 30 | Shove one world, then the other |
| 33 | The way opens ahead of people by itself. Only the timing is yours |
| 37 | Tear pieces of her power out when she opens, then throw them back into her beams |
| 38x | Walk up to the Heart between its beats. Moving on a beat throws you back |
| 39 | Silas comes back through one of three doors. Slam glass over the right one, four times, then close it round him |
| 42 | A few big blows, each weaker than the last |
| 43 | Haul the two worlds together, then turn the new world and throw each piece in wherever you like |

- **Played by the automatic player:** all 49 entries finished, with no line cut short, nobody running on the spot and no missing limbs. It failed only in chapter 20, twice, at waking the first Colossus. It never blocks or dodges there. After that the robots were made to need about a third fewer hits, a robot waking gives Silas some health back, and the automatic player was taught to walk up to them. Four more runs of the chapter gave no failures.
- **Losing:** a player who does nothing loses chapters 20, 21, 23x, 24 and 39, and the retry works. The first version of 39 could not be lost, because Silas's shots were broken; that is fixed.
- **Drawing cost of the tunnel in 24:** 48 draw calls and 152,000 triangles. **Not measured on a real graphics card.**
- **No person has played these on a trackpad yet.** Difficulty is a guess tuned with the automatic player.
- No recorded line was removed.

## Before that: chapter 22 is a fight now

- **The glass and water puzzle is gone.** You are Aru. The gun on the sea floor is charging through three glowing power lines. Break them with the normal attack while the gun strikes back and Silas's guards come through. Closing the glass and filling it with water is now a short scene at the end that plays by itself.
- Played by the automatic player from the start and from both checkpoints: finished each time, no failures. Losing on purpose was also tried.
- Two old lines (22.x, 22.y) are no longer heard.

## Before that: directed cutscenes, and the big fights at full size

- **Cutscene cameras.** Lines spoken in front of a camera in 20 chapters now have their own shot, chosen for what is being said: from below when somebody has the power, over a shoulder when one person has to hear it, whipped onto whoever interrupts, slow and close when it matters, far away when they are alone with it. Scenes that already had their own specially made shots kept them. Frames of the new shots were looked at, and the poor ones (backs of heads, shields and hammers across faces) were redone; one of those, the hammer shot of Rurik in chapter 11, was not photographed again.
- **The place takes part in the fight.** In chapters 4 to 8, 20, 21, 25, 26, 28, 34x and 35x the ground outside the fight tears loose in pieces with trees, lamps and walls still standing on them, and rises further as the fight goes on. Over the school and the castle another world comes lower. The pieces were first made as simple cones, looked bad, and were rebuilt as broken plates of the real street, lawn and paving.
- **Wide moments.** When a giant wakes, when the gates crack, and on the run for the jet, the camera steps back for about two and a half seconds. The player cannot be hurt during them and gets their view back where it was.
- **Retrying.** Failing and restarting puts the land and the worlds back exactly, checked by comparing the scene before and after.
- **Every entry was played to its end by the automatic player:** 49 of 49 finished with no failures, no line cut short, nobody running on the spot and no missing limbs. The chapters changed after that run were run again.
- **Cost:** about 20 to 25 extra draw calls in those fights. **This was not measured on a real graphics card.**

## The pass before that: legs, running on the spot, the Colossi, the mask, the glass ball

- **Missing legs.** Anyone who began walking without standing still first could lose a leg for good. 1,999 of 2,040 test first steps lost one before the fix, 0 of 2,040 after, across every character.
- **Running on the spot.** Legs now move only as fast as the ground really passes, and people walk round what blocks them.
- **The archivist** has both legs, and her six lines were reshaped from the recorded takes to a woman's voice. The words were checked by transcription. **Nobody has listened to them.**
- **Chapters 20 and 21:** the team now attacks Silas, blocks his way and breaks the Colossi while he wakes them. The camera no longer sits inside a Colossus.
- **The mask:** one key against the pull, no clicking. Real key presses: reacting in about half a second or 0.8 seconds wins in 12 seconds; doing nothing loses it in 6. It gets gentler after each loss.
- **Chapter 22 rebuilt (since replaced, see the top).** Swapping between two people, a water bar and rings on the screen are gone. Iris closes tears by looking at them; Aru brings the sea in front of the barrel. The scene changes hands by itself. The button is only shown to somebody who has done nothing for 13 seconds.
- **Fights are harder** everywhere except on the Easier setting: enemies attack faster, sometimes hold a blow back, and come one more at a time.

## Before that: chapter 15 says what to do

- The only instruction in Elias's chapter was a riddle. It now names the person to go to, marks them, counts to four, and says when to point and when to hold. The right words are large and gold, the stray ones small and grey, and the right ones are easier to point at.
- Tested with real key presses and no mouse: finished in 39 seconds.
- 21 other objectives that hinted instead of telling were rewritten in plain words (chapters 14, 19 to 21, 23x, 24, 26, 30, 31x, 33, 34x, 39, 40 and 43).

## The pass before: incursions and rockets have their own sounds

- 16 new recordings (MOSS-SoundEffect 2.0). Incursions: the sky straining and tearing, air going in, the street lifting, land breaking, two worlds touching, a world swallowed. Rockets: ignition, burn, cabin, flying past, failing, landing, re-entry, and Kellan's boots.
- They play in chapters 0, 8, 25/26, 29, 30, 32, 42, 43 and 45. Each one was seen to start at its moment with real sound decoding on. **Nobody has listened to the mix**; levels were set by measurement.
- Six of them were nearly all deep bass, so the bottom was turned down to let small speakers carry the rest.
- The old `jets` loop is gone; everything that used it has a better one.

## Before that: chapter 13 rebuilt, and the game on a laptop keyboard

- **Chapter 13 is a new scene.** Pushing the gun needed a held click, a second held button and a mouse drag at once, and the camera sat inside a rock. Aru now stands on the seabed and hauls the barrel round by a chain in three pulls, then gets under it and lifts it. One key: hold W (or click) to pull, let go when the current comes. Each finished pull is kept and saved. It cannot be failed; being caught by the current costs a little ground and some of the grade.
- Tested with real key presses and nothing else, no mouse: somebody who lets go when told and somebody who never does both finish, in about 35 seconds.
- **Every control now has a key:** F is left click, C is right click, the arrow keys look and aim. The arrow keys used to move, and F used to be a second E. J and K still work as the two clicks.
- The keys were tested for turning, firing, aiming and walking in chapter 2. **The rest of the game has not been played through on a keyboard alone.**

## Before that: conversations are no longer dropped

- **The cause:** when the player reached the next event early, the person speaking finished their sentence but the rest of the conversation was thrown away. A chapter could also hand over in the middle of a line, and any click or jump in a cutscene skipped the line being said.
- **Now:** a conversation that has begun is said to the end and the next one waits. A short one waiting behind it is said too. A chapter waits up to 14 seconds for the last words. Clicks and jumps only go on once the voice has finished; E still skips. Short remarks in a fight can still be interrupted, and so can everything on a restart, a skip, or the planned cut-off in chapter 0.
- **Tested with a fast player:** the automatic player was made to run 1.6 times faster and hit three times harder, never skipping speech. Before, it lost lines in chapters 9, 33 and 34x. Now all 49 entries finish and no line is cut or dropped.
- At normal pace: all 49 entries finish and no line is cut or dropped.
- With sound running at real speed, subtitles still leave 0.1 s after the voice, and pausing and restarting still stop it.

## The pass before: the terrace at High Veyr, and the rest of the sounds

- **Chapter 9, the walk to Silas's study, is a new set.** It used to be a grey wall with box battlements, street lamps and blank white hills. It is now built from the same parts as High Veyr: a gabled front with a rose window and a stepped doorway, needle towers, pierced railings with pinnacles, two stone watchers, green fires, a gold star in the floor, a gate, and a snowy range with pine woods. The route, the door and the study are where they were.
- It costs more to draw: 147 to 174 draw calls and 0.68 to 0.82 million triangles, against 75 to 99 and 0.15 to 0.27 million before. High Veyr itself is 356 to 442 and 1.3 million. Frame rate was not measured on a real graphics card.
- **The last 63 sound effects are in** (MOSS-SoundEffect 2.0): steps on stone, grass, metal, wood and grit, weapons, blows, claws, doors, tools, machines, weather, crowds. Chapter 9's places now have footsteps of their own. In automatic runs of chapters 2, 9, 11 and 13 the new steps, weapons, blows and bells were seen to start; the other chapters were not logged sound by sound.
- To make room, the surface photos were compressed again, 7.2 MB to 5.8 MB. The street and the school grounds were compared before and after and look the same.
- All 49 entries were played to the end by the automatic player and none failed. Chapters 2, 9, 13 and 28 were played again after the last small changes.
- **Nobody has listened to it in the game.**

## The pass before: corrected voices and the finale's sounds

- 61 lines replaced: 37 of Rurik's, all 11 of Hollis's, twelve of Ellis's in chapter 23, and 40.a. Ten of Rurik's lines and the rest of Ellis's are still the earlier delivery.
- 20 new sound effects (MOSS-SoundEffect 2.0) in chapters 40, 43 and 45: candles, brazier, cloak and boots; worlds grinding, being seized, hauled, thrown, slammed and locked; the star, the debris, the chasm, the Heart, the sun, the sea, the wind; the roof cloth and the petals. All were seen to start at their moments in an automatic run.
- The star, the debris and the chasm drop to about half or less while somebody is speaking. Everything below 40 Hz was taken out of the deep ones.
- Every line, instrument and effect decodes. All 49 entries played to the end by the automatic player, none failed.
- **Nobody has listened to it in the game.**

## The pass before: when people speak, and Silas's voice

- **Silas is heard as he was recorded.** The game had been adding a boxy boost at 420 Hz and an 11 ms echo to every masked line, and a hall echo to his unmasked and unseen ones. All of it is gone. Only 16.r2, which really is a radio, keeps an effect. His recordings themselves are still darker than most: about 15 dB less above 4 kHz than the middle of the cast.
- **Nobody is stopped in the middle of a sentence** when a scene moves on. They finish, and the next line waits. Short remarks can still be interrupted.
- **Subtitles follow the recording's own clock.** Measured with sound running: the words leave 0.10 s after the voice ends, and 0.35 s after it when the game is in slow motion.
- **Pausing stops the voice** and going on continues it from the same place. Before, it kept talking behind the menu. Restarting from a checkpoint three times in a row leaves no old voice behind.
- Automatic dialogue moves on when a line has been said, not after a guess at reading speed.
- Chapters 33 to 35: the way each person is taken now lasts as long as their last words. Chapter 32: the smoke lets you in once Kellan and Nico have spoken. Chapter 25: Pax's line about Lyra's seat is always said.
- All 49 entries were played to the end by the automatic player, none failed. Chapters 25, 33 and 35 were played again after the last small change. What is still trimmed: 33.w by a moment, and 25.c2 when Pax calls out twice quickly. In 9 and 34 the test player skips lines by holding the button down.
- **Nobody has listened to it.**

## The pass before that: every voice replaced

- All 874 lines are now recorded with Breeze TTS 2 (42 minutes of speech). None of the first computer voices is left, everybody has one voice throughout, and no line is without a recording.
- Every line and all 179 instrument samples were decoded by a browser: right length, none silent. **Nobody has listened to them in the game.**
- Speech recognition misheard four lines on the PC: 2.o2, 16.c and 41.f only because it writes numbers as digits, and 24.r ("Veyr!", heard as "Vah!"), which needs an ear.
- Lines and instruments are stored as Opus. The file is 23.9 MB. Safari older than 18.4 may not play them.
- **Speech takes turns.** Two conversations could run at once and cut each other off, which dropped whole lines. A new line now waits for the one being said, and a conversation that is interrupted ends. An automatic player that never skips speech played all 49 entries and none failed. A few short lines are still trimmed or skipped when the player moves fast, mostly in the fights of 25, 32 and 33.
- Scenes that used to outrun an important line now wait for it: the bomb in chapter 8, the tunnel in 16, the clearing in 17, the lawn in 20 and 21, and Rurik's last words to Silas in 40.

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

- An uninterrupted recording of a new game through chapter 11, with sound. Not made.
- A first-time player's answers about who lost a world and what the keys do. Nobody has been asked.
- Interference from the cantors at the cannons (point 15 of the clarifications) was not added.
- The music is real recorded instruments (VSCO 2 Community Edition, CC0) arranged by code; some effects are synthesised.
- Ten effects made with MOSS-SoundEffect 2.0 are in the game: the street breaking, the glass, the collapse, worlds grinding, the hull, the arena crowd, Goran's shield, blows, the garden swing and the bomb arming. An automated run confirmed that each starts at its moment. How they sound against the voices and the music has not been judged by ear.
- The reference stills named in the brief (Peggy, Ensemble, Wakanda, Gambit-ShangChi, Scott-Cassie, Cyclops) were never supplied, so nothing was matched to them.
- A full human playthrough on a real graphics card, with sound, on keyboard, gamepad and touch.
- No entry exists only on paper: all 49 are playable.
- Many costumes closely resemble existing comic-book characters. That matters if this is ever published or sold.
