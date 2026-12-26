# NO PLATES: Step 1

One stolen three-door hatchback, one rainy block. Drive, slide, crash, reset.

Open either file by double-clicking it. Both work offline with nothing to install.

| File | For | Size |
|---|---|---|
| `dist/NO-PLATES-High.html` | Gaming PC or a recent Mac | 8.7 MB |
| `dist/NO-PLATES-Lite.html` | Chromebook or an older laptop | 5.0 MB |

## Controls

| Key | Does |
|---|---|
| W A S D or arrows | Drive and brake; S reverses once stopped |
| Space | Handbrake, to start a slide |
| R | Reset the car, the barriers and the damage |
| C | Change view: chase, far chase, hood, cockpit |
| Esc | Settings: render scale, 60 / 30 / display-rate cap, automatic scaling, reflections, bloom, volume |

A gamepad works too. The full lap and the shortcut through the motel lane keep separate best times.

## Checks on these builds

Everything here ran in headless Chromium 159 on a **software renderer with no graphics card** (SwiftShader, 4 CPU cores). Frame times below say whether something got worse over ten laps. They do not say how fast the game runs on a real graphics card: **60 FPS on an RTX 5070 Ti and 30 FPS on a Chromebook have not been measured.** Turn on "Show frame rate" in Settings to see yours.

Twelve laps each at 480x270, two to warm up and ten sampled. Every lap includes acceleration, a handbrake slide, a wall hit at about 54 km/h and a reset (`node tools/laps.mjs High`). One frame is drawn per 2.5 s of driving.

| | High | Lite |
|---|---|---|
| Script per frame, median / p95 | 1.4 / 3.2 ms | 1.0 / 1.7 ms |
| Whole frame in software, median / p95 | 403 / 514 ms | 223 / 302 ms |
| Whole frame, laps 3-5 against 10-12 | 399 against 405 ms | 223 against 219 ms |
| Script stalls over 50 ms | 0 | 0 |
| Draw calls, all passes, most | 115 | 63 |
| Triangles, all passes, most | 777,341 | 253,123 |
| Geometries / textures / shader programs | 69 / 34 / 47, same every lap | 68 / 27 / 33, same every lap |
| Render targets | 23 (scene, road mirror, 5 bloom, 16 reflection probes) | 16 (reflection probes) |
| Map sections loaded | 1, the whole block | 1, the whole block |
| JavaScript memory, lap 3 to lap 12 | 56.7 to 57.1 MB | 25.6 to 25.8 MB |
| Full reset after each crash | 12 of 12 correct | 12 of 12 correct |

"Script" is the game's own work per frame. "Whole frame" includes software drawing. Memory on the graphics card is not visible to a page, so it is not listed.

Also checked by real key presses, offline, on both files: drive, slide, change view, reset, pause. High: settings survive a reload and a forced graphics context loss. Lite: still plays when the browser blocks storage. No network requests and no errors.

### Effects tried while moving (High)

Each option was scored against a 16-sample reference over seven consecutive frames at 640x360 (`node tools/ab.mjs <folder>`). Lower is better.

| Option | Difference from reference | Extra flicker between frames |
|---|---|---|
| 4x MSAA (kept) | 0.97 | 1.55 |
| 4x MSAA and bloom (shipped) | 1.11 | 1.61 |
| No anti-aliasing | 1.70 | 2.58 |
| FXAA only | 1.71 | 2.50 |
| 4x MSAA and FXAA | 1.39 | 2.09 |
| TAA with motion vectors for camera and car body | 2.77 | 3.31 |
| 4x MSAA and half-resolution ambient occlusion | 1.92 | 1.76 |

Units are brightness levels out of 255. The reference has no bloom or ambient occlusion, so those two rows show how much each one changes the picture, not an error.

- **Kept:** 4x MSAA and bloom. The road stays readable with bloom off.
- **Rejected:** TAA wiped out rain streaks and left a red ghost beside the tail lamp. FXAA softened the picture with no gain. Half-resolution ambient occlusion only darkened contact shadows that are already baked in.

### Compared with the red hatchback photo

The worst mismatch was the glass: ours looked like grey plastic, the photo's is dark with crisp reflections. The reflected canopy ceiling was set about ten times brighter than it really is. Fixing it also removed a grey cast from the Lite road. See `evidence/before-after-glass.jpg`. The five required views on both files are in `evidence/views-high.jpg` and `evidence/views-lite.jpg`, and `evidence/drive-high.mp4` is eight seconds of continuous driving. The clip was rendered frame by frame, so it shows the picture and the car's movement, not the speed.

Still different from the photo: the panel between the tail lamps is black rather than body colour, the wheels are lighter, and there are no large mud flaps.

## Known issues

- Lite has no mirror reflections of buildings in the road, only light reflections.
- First start compiles shaders behind the loading screen. That took about 20 s in software here; time on a real graphics card is unmeasured.
- No traffic, people, police or money yet. Those are later steps.

## Rebuild

    npm install
    node tools/build.mjs both                            # both files, a few seconds
    node tools/car.mjs 1.15 40 assets/car-high.bin       # car, High
    node tools/car.mjs 2.8 40 assets/car-lite.bin        # car, Lite
    node tools/world.mjs 3                               # block and its light, about 2 minutes
    node tools/paint.mjs                                 # road markings only

The two test scripts, `laps.mjs` and `ab.mjs`, also need Playwright with Chromium.

The packed surface textures in `assets/` are enough for all of the above. `tools/tex.mjs` remakes them from the original Poly Haven downloads, which are not in the repository.

## Licences

See `NOTICES.txt`, which is also embedded in both game files. In short: three.js 0.188.0 (MIT), shader pieces by David Hoskins and Benjamin Wrensch (MIT), nine Poly Haven textures (CC0), and lettering drawn with Inter (OFL) and GNU FreeFont. Car, buildings, physics, effects and sound were made in code for this project.
