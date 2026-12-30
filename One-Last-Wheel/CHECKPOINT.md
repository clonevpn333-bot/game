# One Last Wheel: where it stands (29 December 2026)

Playable: sewer, park, car, pier, diner, flood, under the street, rooftops, factory. Only The Ride Home (the ending) is missing.

## Gold Dome Cheese (29 December 2026)
- Fourth of the new chapters: flood, under, roofs, factory (`src/levels/factory.js`, `src/factory-story.js`, the girl in `src/girl.js`, the box in `src/takeout.js`). It has no `L.next` yet: The Ride Home follows and ends the game.
- Food, card and wax textures are painted by `tools/paint.py`; planks and plaster are Poly Haven (CC0).
- The cheese wheel (`MAKE.cheese` in `src/ride.js`) copies the player's picture: smooth wax, brown band, ROLLY. Keep it smooth.
- `L.hall` keeps big far pieces drawn on Low, `L.lowX` holds the exposure down there.
- Robot: `test/simfac.mjs 0` finishes in 150.5 s with 5 falls.

## The rooftops, second pass (29 December 2026)
- The vulture: `src/roofs-story.js` (swoop), `src/hunted.js` (landing scene, chase, being carried off, the vent). A hit is contact with the talons or the beak; it is always `snatched()`, never a knock-over.
- The swoop goes on aiming until 0.30 before the strike. In the robot test, not steering is always caught, a reaction of 0.3 to 0.5 s always gets clear, 0.8 s never does.
- The chapter ends in the vent (`ventIn`), after a slow-motion slide. The slot cannot be passed without the slide (`rider.stiff`). The jump off the roof is gone. The factory follows.
- The chase gives way when the beak is close: one mistake is a fright, two are the end.
- Scenes move him with `Player` (`src/players.js`) on the real wheel. The food scenes (`src/snack.js`) do too now.

## The Mac crash
The player reports the crash-safety build works on their M4 Mac. If the game stops suddenly, the next start shows a line about what happened; ask for a photo of it. The exact cause was never proven, so keep the guard (`src/guard.js`), the 60 fps limit and the pixel limits.

## The diner, rebuilt around climbing (25 December 2026)
- Route: vents, storeroom wall and hanging trays, kitchen shelves, hood and pot rack, through the wall, high shelves and the big ceiling fan of the dining room, toy train with crossing arms, nine lamps down, tables, the sleeping cat, the chase, the sink. New climbs are in `src/levels/diner-climb.js`.
- The robot in `test/simcar.mjs bakery` finishes in about 500 s with 4 falls. That is a robot, not a promise about a person. The player loves the difficulty and length: leave the parkour alone.
- The cat is never seen whole before the sink: only eyes, a tail or two paws (`C.show`). `Stalker.part()` picks the hint for each area, `night()` and `it()` in `scenes-diner.js` dim the room for the scenes.
- The meat locker off the storeroom (`cold()` in `diner-climb.js`, scene `snatch`) is where the little brother is taken. Until then he rolls one corner ahead (`Stalker.guide`). The hoist waits until it has happened (`L.met`).
- The cat is sculpted by `tools/cat.mjs`; its coat is grown at load time by `src/cat/pelt.js`.
- Hidden rooms are not drawn: `node tools/pvs.mjs <level>` then `node tools/pack.mjs ...`. It has to be run again whenever a level's shapes change (order: bake, pack, pvs, pack, build). Diner, sewer, car and park have it. The pier is too open to gain anything (2%), so it does not.
- Fewer places to restart from: `src/stops.js` lists the ones that are only story markers. Diner 11 of 26, car 11 of 18, sewer 9 of 16, park 6 of 9, pier 4 of 5.
- Goals are said once for six seconds (again on pause). The arrow and the trail are off unless switched on in Settings; the arrow alone comes after 80 s without progress.
- Placeholder sounds: train, ceiling fan, wood creak and crack, thunder, all cat sounds.
- The car's fuse box is where the test robot still falls most (15 falls in one run). It also fell there with the old controls. Worth watching a person play it.

## Changed after the first crash report
- Every chapter change on Medium, High and Ultra threw an error in `src/render/post.js` (`size`), and the game then reloaded the whole page as a fallback. Resizing the window hit the same error.
- The old page now gives back its graphics memory and sound before a reload.
- If the graphics driver gives up, the game stops, says so, and restarts lighter only when asked. It no longer reloads itself.
- If a start never gets as far as playing, the next one uses a lighter picture setting.
- Pixel limit per picture setting, 60 fps limit (Settings, Frame limit, can be turned off).
- Less drawn: fewer fur layers, mirror and reflections every other frame, nearest things first, skyline in bigger pieces, unused textures and shaders of the last chapter let go.

This was never run on a real Mac or any real graphics chip. The crash itself was not reproduced.

## Next, in this order
1. Light (Chromebook) version: buffers grow from 33 to 63 MB over a full tour of the chapters. Find what is not let go.
2. Pier is still the heaviest: about 520 draw calls in the main picture, 320 MB with High at a tiny window.
3. Park: 280 MB of textures.
4. Try it on a real computer, Light first.
5. Then the story: Flood, Forgotten District, Rooftops, Other Colony, Night Market, Grand Restaurant, Ride Home, and the short bits between them.
6. Real sounds for the storm, cat and small mouse (placeholders now).

## Rooftops shipped (2026-12-29)
Chapter `roofs` follows `under`. Hunter and scenes: `src/roofs-story.js`; bird: `src/vulture.js`; test: `node test/simroofs.mjs [--cp name]`.
Live preview without rebuilding: `node tools/hot.mjs`.
Next: the factory (golden dome). The girl in the yellow raincoat is first seen THERE, through the vents and ceiling tiles, holding the takeout box; `src/child.js` needs new shoulders, a smaller hood and looser animation first. No `L.next` on `roofs` yet. Keep the Italian flavor in the music.

## Mechanics pass shipped
- Jump is a wind-up: hold to charge, let go to jump (`rider.winding`, RIDES `jump:[none, full]`, `wind`). Scripted riders and test robots use `bot = 1` (press and go, speed `hop`).
- Tipping by wheel size: RIDES `tippy` (cap 1.5, cog .9, yoyo .7, donut .2). The big wheel never trips sideways on landing.
- `src/squash.js`: squash, stretch and smear, picture only; bends wheel, mouse and scarf together.
- Flat slide (`I.slide`, Shift / circle): only in levels with `L.flat` (under, roofs). A fresh kick (1.3 s) ducks the vulture.
- Next: the factory. Girl first seen there through vents and ceiling tiles (fix `src/child.js` first), and the cheese wheel (big jumps, lovely radius).

## Rooftops rework, one-shot scenes, car fix
- Vulture is now slow-motion swoops you dodge on big roofs (`src/roofs-story.js`). First hit knocks him over, a second soon after kills.
- Camera glides between shots by itself (`Scene.flow` in `src/scenes.js`): only if nobody teleports and the way is clear. One-shot scenes use `take` / `film` / `still`.
- Feet and wheel poses melt into each other (`Rig.melt`); do not call `rig.snap()` unless there is a real cut.
- Car chapter: `L.air` (hose curves) was read as fog, so every light there was not a number. Fog override is now `L.murk`. Check: `node test/nan.mjs game.html <chapter>`.
- Guard waits 30 s for the first pictures after a load (was 5 s, slow machines were switched off).

## Weight pass and motion blur (2026-12-29)
- `src/weight.js`: `Dangle` (a held body as a simulated two-part pendulum) and `Hopper` (a heavy body that can only rise by pushing with planted feet). Use these for every grab, jump and landing.
- `Vulture.plant(feet, w, heelLift)`: leg IK, feet stay put, joints bend backwards.
- `tools/weight.mjs PORT SECONDS "<js>"`: flags take-offs without a crouch, stiff landings, skating feet, hanging without swing, and jolts. Run it on every new scene.
- Motion blur: `Post.mb` (per pixel, from depth and the last camera), `Soft.rush` (light version, one pass). `Game.shutter()` sets the strength; reduced motion turns it off.
- Next: the factory (golden dome). `src/child.js` must be redone first.

## The ending: Downstream and The Ride Home (2026-12-29)
- Chain is now complete: factory -> `gutter` -> `home` (both in `src/levels/home.js`, scenes in `src/home-story.js`). `gutter` reuses the baked map `flood`, `home` reuses `sewer`.
- Story: NO reunion. The little one stayed for the food. The box is found open at the roadside, sauce paw prints go back up the hill. Never said out loud. One quiet cause: teal grains by the yellow box in `under` (`src/snack.js`).
- `src/nest.js`: the nest's furniture, plants along the way, glow-worms. `src/frail.js`: he gets weaker on the way home without getting harder to steer.
- `L.more` = extra materials for a chapter, `l.pri` = a light that wins one of the three live slots, `G.endCam` = camera behind the end menu.
- `Rig.melt`: swapping between riding and standing no longer hops (the reference point changes, the body does not).
- Tests: `node test/simhome.mjs`; `tools/weight.mjs` on every scene.
- Left: real sounds for the placeholders, keepsakes for car/pier/diner, licences list, README, a run on a real Chromebook and Mac.

## Polish pass on the older chapters
- `src/nook.js`: runtime dressing (not baked). Sewer start gets the same nest as the last chapter; the car gets a hood lining, cabin roof, front seats, rear window, inner wings, firewall and the wire mat that carries the seat springs.
- Nest lights live in `src/levels/sewer.js` now; `home.js` inherits them.
- The last crumb (`tools/crumb.mjs`) is smooth waxy cheese with round eyes, like the wheel in the factory.
- `factory(..., day = 1)` is the version seen from the pier: brighter gold and a cheese with a slice out.
- Task line sits lower so it never runs into the place name.

## The last act, rebuilt (in progress, see PLAN-LAST-ACT.md)
Done: feeding and leaving scenes, falling wheel and the climb, the trip mission in the packing hall (`Hunter`, `Walker` in src/walker.js; string round PA and PB), the fall and the getting up, the chase under the closing gate, the mom scene (`curb`).
The works hall between the canteen and the dome (src/levels/works.js, src/works-story.js): swings, three vats with turning arms, four presses on a two-way belt, floating cheeses she can grab at, two tray lifts, cheese wires over a girder, swings and swaying boards, then the bad cheese (snack which 3) and the pipe back. `L.noduck` boxes switch off ducking. Robot: `node test/simworks.mjs [way] [to N] [@seconds] [-v]`; `simfac.mjs` skips the works.
Next: the new way home through the city with the big cheese, then the ending.
