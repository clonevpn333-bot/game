# One Last Wheel: where it stands (25 December 2026)

Playable from start to finish: sewer, park, car, pier, diner. The diner ends in the drain; the flood is not built yet.

## The Mac crash
The player reports the crash-safety build works on their M4 Mac. If the game stops suddenly, the next start shows a line about what happened; ask for a photo of it. The exact cause was never proven, so keep the guard (`src/guard.js`), the 60 fps limit and the pixel limits.

## The diner, rebuilt around climbing (25 December 2026)
- Route: vents, storeroom wall and hanging trays, kitchen shelves, hood and pot rack, through the wall, high shelves and the big ceiling fan of the dining room, toy train with crossing arms, nine lamps down, tables, the sleeping cat, the chase, the sink. New climbs are in `src/levels/diner-climb.js`.
- The robot in `test/simcar.mjs bakery` finishes in about 450 s with 3 falls (the old diner took 222 s). That is a robot, not a promise about a person.
- The cat is never seen before the sink. It lives on camera layer 3 (`C.ghost`), so only a light can see it: `E.cast()` throws its shadow, `Stalker.loom()` places it by where the shadow should land and how big. It becomes real in the splash (`scenes-diner.js`, "face first").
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
