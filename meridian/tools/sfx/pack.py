#!/usr/bin/env python3
"""Cuts the chosen takes into the small files the game loads: python pack.py   ($SFX_OUT = the takes; needs numpy, soundfile, ffmpeg)

assets/x/<name>.ogg (Opus) and assets/x/index.json. A loop is written with its beginning repeated after its end, and the index says between which two seconds to go round."""
import json, os, subprocess, tempfile
import numpy as np, soundfile as sf
SRC = os.environ['SFX_OUT']; DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/x'); os.makedirs(DST, exist_ok=True); SR = 48000
# name: take, from, to, level (dB, loudest half second), and what to do with it
CUT = {
 'rupture': ('rupture/001', 0, 1.7, -13, ''), 'rupture2': ('rupture/002', 0, 3.7, -13, ''),
 'infold': ('infold/001', 0, 10, -14, ''), 'drawin': ('infold/001', 0, 10, -12, 'back'),   # the same sound the other way round: it grows, and stops dead
 'contact': ('contact/001', 0, 10, -14, 'loop'), 'hull': ('hull/001', 0, 8, -16, 'loop'), 'arena': ('arena/001', 2, 10, -14, 'loop'),
 'glass': ('glass/001', 1.78, 5, -13, ''), 'shield': ('shield/001', 0, .95, -14, ''), 'punch': ('punch/001', 0, .6, -12, ''), 'bomb': ('bomb/001', 0, 6, -16, ''),
 'swing1': ('swing/001', .25, 1.35, -20, ''), 'swing2': ('swing/001', 1.75, 2.95, -20, ''), 'swing3': ('swing/001', 3.2, 4.35, -20, ''), 'swing4': ('swing/001', 4.75, 5.95, -20, '')}
# families: one long take of the same thing done again and again, cut at the silences. name: most pieces to keep, longest piece in seconds, level
MANY = {'steps_stone': (6, .42, -15), 'steps_grass': (6, .42, -15), 'steps_metal': (6, .45, -15), 'steps_wood': (6, .42, -15), 'steps_grit': (6, .42, -15), 'steps_giant': (3, 2.2, -12), 'whooshes': (6, .55, -15), 'heavy_whooshes': (4, 1.1, -14),
 'blows': (6, .5, -12), 'falls': (4, 1.0, -13), 'cloth': (5, .7, -17), 'claws': (4, .6, -15), 'breaths': (6, 1.3, -18), 'heartbeat': (2, 1.1, -14), 'clangs': (5, 1.1, -14), 'latches': (6, .4, -16), 'snaps': (5, .5, -13), 'line': (4, .6, -14),
 'rubble': (3, 2.4, -16), 'groans': (3, 3.2, -14), 'gunshots': (4, 1.3, -11), 'reload': (2, .9, -15), 'zaps': (5, .6, -14), 'puffs': (4, .8, -13), 'tear': (2, 2.6, -14), 'levers': (4, .9, -14), 'typing': (6, .16, -17), 'tinker': (6, .5, -17), 'paper': (4, .8, -18), 'blades': (4, .8, -15), 'gate': (1, 3.5, -16), 'world_grab': (3, 1.6, -13), 'world_throw': (4, 1.8, -13), 'plate_slam': (4, 2.4, -11), 'effort': (3, 1.2, -16)}
# one thing that happens once: longest, level
ONE = {'blast': (4.5, -11), 'farblast': (6, -14), 'thunderclap': (6, -12), 'shieldup': (2.6, -16), 'splash': (3.5, -14), 'ice_ring': (3.5, -18), 'world_shut': (5, -11), 'plates_lock': (4, -12), 'arena_petals': (5, -18), 'throne_shift': (3, -17), 'heart_wake': (6, -12)}
# what goes on and on: level
ON = {k: -16 for k in ('wind_open wind_soft city panic sea deep hall forest storm murmur applause whispers fire static cabin machine grinder rushing scrape chain boiling beam live_wire vent strain_rope valve worlds_near star_burn debris_wheel world_haul world_wind chasm sails brazier candles').split()}
take = lambda n: next((f'{n}/{i:03d}' for i in PICK.get(n, (1,)) if os.path.exists(f'{SRC}/{n}/{i:03d}.flac')), None); # which take was chosen; one take is the first. Above 100: made again more gently
PICK = {'chasm': (1,), 'star_burn': (3,), 'world_haul': (3,), 'world_throw': (3,), 'debris_wheel': (4,), 'plate_slam': (4,), 'heart_wake': (4,), 'world_shut': (103,), 'world_grab': (104,), **{k: (2,) for k in 'worlds_near effort plates_lock sun_birth sea_fill world_wind arena_petals sails brazier candles throne_shift'.split()},
        **{k: (2,) for k in 'steps_metal blades clangs tear thunderclap steps_giant farblast breaths sea latches shieldup splash whispers static murmur chain ice_ring city forest'.split()}, **{k: (3,) for k in 'steps_grass steps_grit heavy_whooshes cloth gunshots zaps line claws fire wind_open hall levers rubble scrape reload wind_soft gate valve'.split()}, **{k: (101,) for k in 'rushing grinder'.split()}, **{k: (103,) for k in 'blast machine'.split()}}
def pieces(x, most, longest):   # where it starts being loud after being quiet
    h = SR // 200; e = np.array([np.sqrt((x[i:i + h * 2] ** 2).mean()) for i in range(0, len(x) - h * 2, h)]) + 1e-6; d = 20 * np.log10(e); top = np.percentile(d, 99); on = []; low = True; quiet = 0
    for i, v in enumerate(d):
        if v > top - 14 and low: on.append(i); low = False; quiet = 0
        elif v < top - 22 or (i > 12 and v < d[max(0, i - 40):i].max() - 16): quiet += 1; low = low or quiet > 8
        else: quiet = 0
    out = []
    for j, i in enumerate(on):
        a = max(0, i * h - SR // 60); b = min(len(x), a + int(longest * SR), (on[j + 1] * h - SR // 50) if j + 1 < len(on) else len(x)); s = x[a:b]
        if len(s) > (.15 if longest > .3 else .07) * SR: out.append((float(np.sqrt((s ** 2).max())) * min(1, len(s) / (.6 * longest * SR)), a, b))
    keep = sorted(sorted(out, reverse=True)[:most], key=lambda q: q[1]); return [x[a:b].copy() for _, a, b in keep]
for n, (most, longest, lv) in MANY.items(): CUT[n] = (take(n), 0, 99, lv, ('many', most, longest))
for n, (longest, lv) in ONE.items(): CUT[n] = (take(n), 0, 99, lv, ('many', 1, longest))
for n, lv in ON.items(): CUT[n] = (take(n), .15, 99, lv, 'loop')
# the part of a take that stays level
for n, (a, b) in {'applause': (.05, 4.75), 'murmur': (.05, 3), 'whispers': (5.25, 9.5), 'boiling': (.05, 6.5), 'valve': (.05, 3.5), 'chain': (.05, 3.75), 'strain_rope': (1.75, 5.75), 'live_wire': (.05, 7.5)}.items(): CUT[n] = (take(n), a, b, -16, 'loop')
CUT['world_haul'] = (take('world_haul'), .15, 5, -16, 'loop')   # it nearly stops at five seconds and a half
for n, lv in (('sun_birth', -14), ('sea_fill', -15)): CUT[n] = (take(n), 0, 99, lv, 'swell')   # from the first quiet moment, and let go slowly
DEEP = 'worlds_near star_burn debris_wheel world_grab world_haul world_throw plate_slam plates_lock world_shut heart_wake chasm sun_birth world_wind brazier candles throne_shift'.split()   # below 40 there is only a loudspeaker working for nothing
CUT['tinker_l'] = (take('tinker'), .15, 99, -20, 'loop'); CUT['creaks'] = (take('strain_rope'), 0, 99, -17, ('many', 4, 1.0))
# skies coming apart, and things that burn. 'fade' lets go in just under a second, 'dead' stops at once
CUT |= {'sky_tear': ('sky_tear/004', 0, 7, -12, 'fade'), 'sky_strain': ('sky_strain/002', .15, 99, -16, 'loop'), 'air_pull': ('air_pull/001', .15, 99, -16, 'loop'), 'city_lift': ('city_lift/004', 0, 6, -13, 'fade'), 'land_break': ('land_break/002', 0, 8, -11, 'fade'),
 'worlds_touch': ('worlds_touch/004', 0, 5.6, -11, 'fade'), 'worlds_touch2': ('worlds_touch/102', 0, 3, -13, 'fade'), 'swallow': ('swallow/001', 0, 6.5, -12, 'dead'),
 'rocket_ignite': ('rocket_ignite/001', 0, 6, -13, 'swell'), 'rocket_burn': ('rocket_burn/001', .02, 5.5, -16, 'loop'), 'rocket_cabin': ('rocket_cabin/001', .15, 99, -16, 'loop'), 'rocket_pass': ('rocket_pass/001', 0, 6, -13, 'fade'), 'rocket_pass2': ('rocket_pass/003', 0, 3.3, -13, 'fade'), 'rocket_land': ('rocket_land/001', 0, 6.4, -13, 'fade'), 'rocket_fail': ('rocket_fail/001', 0, 6.3, -13, 'fade'),
 'boot_jets': ('boot_jets/001', .02, 7, -16, 'loop'), 'boot_burst': ('boot_burst/003', 0, 6, -13, ('many', 3, 1.8)), 'reentry': ('reentry/002', .02, 6, -16, 'loop')}
# nearly everything in these is lower than a small speaker can play. The bottom is let down so that the rest of it can come up
LOW = 'worlds_touch worlds_touch2 land_break sky_tear sky_strain reentry'.split()
index = {}; total = 0
def save(n, x, rate='44k'):
    global total
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/x.wav', x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/x.wav', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', rate, '-page_duration', '1000000', '-map_metadata', '-1', '-fflags', '+bitexact', f'{DST}/{n}.ogg'], check=True)
    total += os.path.getsize(f'{DST}/{n}.ogg')
def level(x, lv):
    w = min(len(x), SR // 2); loud = max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w + 1, max(1, w // 4))); x = x * 10 ** (lv / 20) / (loud + 1e-9); k = np.abs(x) > .7; x[k] = np.sign(x[k]) * (.7 + .28 * np.tanh((np.abs(x[k]) - .7) / .28)); return x
def ends(x, i=.003, o=.06): x = x.copy(); i, o = int(i * SR), min(len(x) // 3, int(o * SR)); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o); return x
for f in os.listdir(DST): os.remove(f'{DST}/{f}')
for n, (f, a, b, lv, how) in CUT.items():
    if not f: print('not made yet:', n); continue
    x, r = sf.read(f'{SRC}/{f}.flac', dtype='float32'); x = x if x.ndim == 1 else x.mean(1); assert r == SR; x = x[int(a * SR):int(b * SR)].copy(); x -= x.mean();
    if n in DEEP: F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); x = np.fft.irfft(F * (q ** 2 / (q ** 2 + 40 ** 2)), len(x)).astype('float32')
    if n in LOW: F = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); x = np.fft.irfft(F * (q ** 2 / (q ** 2 + 35 ** 2)) * (.28 + .72 * q ** 2 / (q ** 2 + 160 ** 2)), len(x)).astype('float32')
    if isinstance(how, tuple):
        P = pieces(x, how[1], how[2]); P = [ends(level(p, lv)) for p in P]
        if how[1] == 1: save(n, P[0]); index[n] = {}
        else:
            for i, p in enumerate(P): save(f'{n}{i + 1}', p)
            index[n] = {'n': len(P)}
        print(f'{n:14}', len(P), 'pieces', ' '.join(f'{len(p) / SR:.2f}' for p in P)); continue
    w = min(len(x), SR // 2)
    loud = max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w + 1, w // 4)); x *= 10 ** (lv / 20) / loud; meta = {}
    if how == 'back': x = x[::-1].copy()
    if how == 'loop':
        c = int(1.2 * SR); t = np.linspace(0, 1, c, dtype='float32'); y = x[:-c].copy(); y[:c] = y[:c] * np.sin(t * np.pi / 2) + x[-c:] * np.cos(t * np.pi / 2); T = len(y); p = SR // 5; x = np.concatenate([y, y[:2 * p]]); meta = dict(loop=[p / SR, (p + T) / SR])
    else:
        i, o = int(.004 * SR), int(({'back': .03, 'dead': .03, 'fade': .8}[how] if how in ('back', 'dead', 'fade') else 1.6 if how == 'swell' else .12) * SR); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o)
    k = np.abs(x) > .7; x[k] = np.sign(x[k]) * (.7 + .28 * np.tanh((np.abs(x[k]) - .7) / .28))
    save(n, x, '26k' if how == 'loop' else '44k'); index[n] = meta; print(f'{n:14} {len(x) / SR:5.2f} s  peak {np.abs(x).max():.2f}', meta)
json.dump(index, open(DST + '/index.json', 'w'))
print(f'{len(os.listdir(DST))} files, {total / 1e6:.2f} MB')
