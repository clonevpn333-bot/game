# Test report, 22 December 2026

The game has 49 playable entries: 42 main chapters numbered 0 to 45 (31, 34, 35 and 38 exist only as optional passages), plus 7 optional passages (11x, 19x, 23x, 31x, 34x, 35x, 38x). The brief lists 48 with six optional passages; this build has one more optional passage.

**How it was tested.** An automatic player ran the real game code, with real inputs, from the start of each entry to its hand-off. Still frames were rendered and looked at.
**No person has played this version start to finish, no real graphics card was used, and nobody has listened to the sound.** Difficulty, frame rate and audio balance still need a human.

## Results

| Check | Result |
|---|---|
| All 49 entries finish | Pass. 37 crashed and 15 sometimes stalled; both fixed and re-run |
| 22 to 25, 32 to 36, 36 to 41, 41 to the ending, in normal order | Pass |
| Reload from every checkpoint in 22 to 25, 28 to 30, 32 to 37, 39 to 45 | Pass |
| Optional passages switched off; every captive still ends in the right bay | Pass |
| Skip each optional passage except 11x and 19x | Pass |
| Skip the vault montage in 37 at eight different moments | Pass |
| Fail and retry 37 and 40, each phase | Pass |
| Replay one capture in 38x without disturbing the record | Pass |
| Older saves at 22, 23 and 38x | Pass |
| Built file opens and starts with the network off | Pass |
| All 53 cast models render | Pass |
| Reduced flashes | Entry 45 only |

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

Game logic takes under 1 ms a frame. The school lawn now draws 2.9 million triangles instead of 6.9 million. Resolution drops by itself on a slow machine. Actual frame rate is unmeasured.

## Still missing

- Recorded voices. Dialogue is subtitles only.
- The reference stills named in the brief (Peggy, Ensemble, Wakanda, Gambit-ShangChi, Scott-Cassie, Cyclops) were never supplied, so nothing was matched to them.
- A full human playthrough on a real graphics card, with sound, on keyboard, gamepad and touch.
- No entry exists only on paper: all 49 are playable.
- Many costumes closely resemble existing comic-book characters. That matters if this is ever published or sold.
