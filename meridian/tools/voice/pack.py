#!/usr/bin/env python3
"""Puts the finished lines into the game:  python pack.py [--rate 24]     needs $VOICE_OUT, ffmpeg, numpy, soundfile

assets/v/voices.bin is every line as a small Opus file, one after another (lines not yet recorded again are still mp3); index.json says where each begins, how long it is in bytes and in seconds. A line with no finished take keeps the recording it has now."""
import argparse, concurrent.futures as cf, io, json, os, subprocess
import numpy as np, soundfile as sf
p = argparse.ArgumentParser(); p.add_argument('--rate', type=int, default=24); o = p.parse_args(); V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/v'); OUT = os.environ['VOICE_OUT']
old = json.load(open(V + '/index.json')); blob = open(V + '/voices.bin', 'rb').read(); done = {}
path = lambda f: f if os.path.exists(f) else OUT + '/takes/' + f.replace('\\', '/').split('takes/')[1]
for l in open(OUT + '/done.jsonl'):
    if l.strip().endswith('}'): r = json.loads(l); done[r['id']] = r
LINES = json.load(open(OUT + '/lines.json'))
def make(k):
    if k not in done: return k, None
    a, sr = sf.read(path(done[k]['file']), dtype='float32'); w = int(.05 * sr); e = np.array([np.sqrt((a[i:i + w] ** 2).mean()) for i in range(0, max(1, len(a) - w), w)]) if len(a) > w else np.array([1e-3])
    lv = 20 * np.log10(np.sqrt((e[e > e.max() * .1] ** 2).mean()) + 1e-6); a = a * 10 ** (np.clip((-19 - lv) * .8, -14, 24) / 20)   # evened out, but a whisper stays below a shout
    n = np.abs(a) > .7; a[n] = np.sign(a[n]) * (.7 + .27 * np.tanh((np.abs(a[n]) - .7) / .27)); b = io.BytesIO(); sf.write(b, a, sr, format='WAV', subtype='PCM_16')
    m = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', f'{o.rate}k', '-vbr', 'on', '-application', 'audio', '-frame_duration', '40', '-page_duration', '1000000', '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', '-'], input=b.getvalue(), capture_output=True, check=True).stdout
    return k, (m, round(len(a) / sr, 2))
idx, parts, at, new, kept = {}, [], 0, 0, 0
with cf.ThreadPoolExecutor(3) as ex:
    for k, m in ex.map(make, [k for k, l in LINES.items() if not l.get('audition')]):
        if m: new += 1
        elif k in old: m = (blob[old[k][0]:old[k][0] + old[k][1]], old[k][2]); kept += 1
        else: continue
        idx[k] = [at, len(m[0]), m[1]]; parts.append(m[0]); at += len(m[0])
open(V + '/voices.bin.new', 'wb').write(b''.join(parts)); json.dump(idx, open(V + '/index.json.new', 'w'), separators=(',', ':'))
for f in ('voices.bin', 'index.json'): os.replace(f'{V}/{f}.new', f'{V}/{f}')
print(f'{new} new, {kept} kept, {at / 1e6:.2f} MB, {sum(v[2] for v in idx.values()) / 60:.1f} min')
