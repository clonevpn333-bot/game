# LAST BELL - build plan

1. **Milestone 1**: hub, Alder 4S, Saltglass Harbor, rivals, countdown, drift, fork, finish, rematch.
2. **Milestone 2**: feel tuning, six cars, eight-car field, Charge / Brace / Route switch, bridge event, two on one keyboard.
3. **Milestone 3**: Relay City, Redline Quarry, Pineglass Pass, Time Trial + ghosts, Cup, garage, audio, accessibility, performance, test report.

Architecture: `src/core` (saves, input, settings) - `src/hub` (selector) - `src/games/<id>` (one folder per cartridge
with a manifest, `mount()` and `unmount()`). BREAKLINE's simulation (`sim/`, `track/`) has no rendering or DOM code, so
every car can be raced on every road from Node.

Known technical limits
- The build machine has no GPU: Chromium renders in software here, so real-GPU frame rates cannot be measured from it.
- Steering feel, sound mix and controllers need a human with hardware; what was and was not checked is in TEST_REPORT.md.

## Added by request: deep car modding
Real geometry mods (front, hood, roof, wing, skirts, rear, arches, exhaust, wheels), stance, paint finishes, liveries, lights,
underglow, smoke, flames, engine voice and tuning. Everything is free. Tuning is side-grades only, so races between friends stay fair.
