# One Last Wheel: where it stands (25 December 2026)

Playable from start to finish: sewer, park, car, pier, diner. The diner ends in the drain; the flood is not built yet.

## NOT FIXED: it still kills the Mac
After these fixes the player still got the crash on an M4 Mac, in every version including the Chromebook one, with crackling sound and a stuttering trackpad. Do not send another build until the cause is found and shown.
Leads, none proven:
- Sound: `hold()` in `src/audio/audio.js` schedules three `setTargetAtTime` events per looping sound on every frame, with nothing clearing old ones. Fits the crackling, and all versions share it.
- Light version: geometry count climbs from 171 to about 8,100 over a tour of the chapters.
- A watcher for everything the game holds on to was being run (graphics, sound nodes, physics, page memory over time) when work was paused.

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
