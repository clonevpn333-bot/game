#!/usr/bin/env python3
"""Cuts the chosen takes into the small files the game loads: python pack.py   ($SFX_OUT = the takes; needs numpy, soundfile, ffmpeg)

assets/x/<name>.mp3 and assets/x/index.json. A loop is written with its beginning repeated after its end, and the index says between which two seconds to go round."""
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
index = {}
for n, (f, a, b, lv, how) in CUT.items():
    x, r = sf.read(f'{SRC}/{f}.flac', dtype='float32'); x = x if x.ndim == 1 else x.mean(1); assert r == SR; x = x[int(a * SR):int(b * SR)].copy(); x -= x.mean(); w = min(len(x), SR // 2)
    loud = max(np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w + 1, w // 4)); x *= 10 ** (lv / 20) / loud; meta = {}
    if how == 'back': x = x[::-1].copy()
    if how == 'loop':
        c = int(1.2 * SR); t = np.linspace(0, 1, c, dtype='float32'); y = x[:-c].copy(); y[:c] = y[:c] * np.sin(t * np.pi / 2) + x[-c:] * np.cos(t * np.pi / 2); T = len(y); p = SR // 5; x = np.concatenate([y, y[:2 * p]]); meta = dict(loop=[p / SR, (p + T) / SR])
    else:
        i, o = int(.004 * SR), int((.03 if how == 'back' else .12) * SR); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o)
    k = np.abs(x) > .7; x[k] = np.sign(x[k]) * (.7 + .28 * np.tanh((np.abs(x[k]) - .7) / .28))
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/x.wav', x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/x.wav', '-ar', '44100', '-ac', '1', '-b:a', '64k', f'{DST}/{n}.mp3'], check=True)
    index[n] = meta; print(f'{n:9} {len(x) / SR:5.2f} s  peak {np.abs(x).max():.2f}  {os.path.getsize(f"{DST}/{n}.mp3") >> 10} K', meta)
json.dump(index, open(DST + '/index.json', 'w'))
