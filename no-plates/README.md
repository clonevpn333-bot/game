# NO PLATES: Step 2 (in progress)

Five cars, one rainy block, and the police. Steal, drive, crash, repaint, replate, keep, sell or strip.

Open `dist/NO-PLATES.html` (22.5 MB) by double-clicking it. One file for every machine: it picks Ultra, High, Medium or Low on first start, and you can change that in Settings. It works offline with nothing to install.

## Controls

| Key | Does |
|---|---|
| W A S D or arrows | Drive or walk; S brakes, then reverses |
| Space | Handbrake slide in a car, sprint on foot |
| E or Enter | Get in, get out, steal |
| H / L | Horn / lights |
| C | Change view |
| R | Put the car back on its wheels |
| Esc | Settings and pause |

Driving and walking keys can be changed in Settings. A gamepad works in code but has not been tested with a real one on this version.

## Checked on this version

Run in headless Chromium on a **software renderer with no graphics card**. That finds errors, leaks and wrong behaviour. It says nothing about speed: **60 FPS on an RTX 5070 Ti and 30 FPS on a Chromebook have not been measured.** Turn on the frame rate display in Settings to see yours.

| Check | Result |
|---|---|
| Real key presses, offline: drive, slide, get out, walk, get in, pause, resume | Works, 0 errors, 0 network requests |
| The same with browser storage blocked | Works, 0 errors, 0 network requests |
| Six rounds of driving, crashing and swapping cars | Geometries, textures, shader programs and listeners identical every round; JavaScript memory 37.0 to 37.8 MB and levelling off (76 MB before texture copies were freed after upload) |
| Shut down and start again, twice, as a game hub would | Memory returns to 32 MB each time, 0 errors |
| Get in, crash, steal a moving car | Works |
| Pursuit through second unit, road block and helicopter to an arrest | Works |
| Start over from inside the game (it crashed before) | Works |
| Losing the police by driving away | Yes. Several full getaways in the real game, plus hiding in the garage bay with the lights off, swapping cars unseen, and dropping the sign on a patrol car |

The six-round memory check and the start-over check were run on builds from the same day that differ only in the shade of dark cloth; the rest were run on the shipped one.

### On-foot movement, before and after

Same inputs, 15 seconds, sampled 60 times a second.

| | Before | Now |
|---|---|---|
| Hips behind the feet after a sprint stop | 3.9 cm | upright |
| Hips behind the feet after a jog stop | 10.0 cm | upright |
| Hips off to one side while standing | up to 9.1 cm | up to 1.7 cm |
| Largest jolt of the head | about 275 m/s2 | 53 m/s2 |

`evidence/walk-before-after.mp4` shows both side by side. `evidence/standing.jpg` shows standing from several sides in the game.

### Clothes

The garments are from the Microsoft Rocketbox library (MIT licence), refitted to this game's own people. `evidence/clothes-before-after.jpg` compares them with the old hoodie and with a jacket made in code; `evidence/people-walk-run.jpg` shows every outfit moving.

## How finished it is

| Part | State |
|---|---|
| Cars, wet road, near buildings, lamps | Production quality for this step |
| People standing, walking, running, stopping, turning | Production quality at game distance; fingers and hair are simple up close |
| Helicopter, rain, car fires, street furniture | Good; not yet compared by eye on a real screen |
| Skyline, sea from the air, unlit end walls | Provisional |
| Ambient occlusion setting | Not built: contact shadows are baked in and cannot be switched off |
| Police escape balance | Tuned with a scripted driver, not yet with people. In 60 to 80 second simulated chases that driver got away about 60% of the time at levels 1 to 4 and 12% at level 5 (10 to 16 chases a level, so rough). Driving at traffic speed never got away |

## Rebuild

    npm install
    node tools/build.mjs                    # the game file, a few seconds
    node tools/world.mjs                    # block and its light, about 2 minutes
    node tools/props.mjs                    # street furniture and plants
    node tools/heli.mjs                     # helicopter
    node tools/car.mjs vela                 # one car: vela, regent, kestrel, tern or mule

Everything in `assets/` is already baked, so only the first two lines are needed to build the game. `man.mjs`, `faces.mjs` and `tex.mjs` remake the people and surface textures, and `wear.mjs` the clothes, from source downloads that are not in the repository.

## Licences

See `NOTICES.txt`, which is also embedded in the game file.
