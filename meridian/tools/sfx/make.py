#!/usr/bin/env python3
"""Sound effects with MOSS-SoundEffect 2.0 (Apache 2.0), on a graphics card if there is one, else the CPU. Nothing here touches the sounds in the game.

  python make.py <name...>  [--takes 2] [--steps 100]      make those sounds
  python make.py --list

Takes are numbered and never written over: $SFX_OUT/<name>/001.flac. Run it again and only what is missing is made."""
import argparse, ctypes, gc, json, os, sys, time
os.environ.setdefault('TORCHDYNAMO_DISABLE', '1')
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('SFX_OUT', '/tmp/sfx'); MOSS = os.environ.get('MOSS', '/tmp/moss')
SOUNDS = json.load(open(HERE + '/sounds.json'))
p = argparse.ArgumentParser(); p.add_argument('names', nargs='*'); p.add_argument('--takes', type=int, default=2); p.add_argument('--steps', type=int, default=100); p.add_argument('--window', type=int, default=0); p.add_argument('--list', action='store_true'); o = p.parse_args()
if o.list or not o.names: [print(f"{k:14} {v['sec']:>4}s  {v['say']}") for k, v in SOUNDS.items()]; sys.exit()
import numpy as np, soundfile as sf, torch
sys.path.insert(0, MOSS + '/src'); from moss_soundeffect_v2 import MossSoundEffectPipeline
t = time.time(); pipe = MossSoundEffectPipeline.from_pretrained(MOSS + '/w', torch_dtype=torch.bfloat16, device='cuda' if torch.cuda.is_available() else 'cpu'); print('loaded in', round(time.time() - t), 's', flush=True)
for k in o.names:
    s = SOUNDS[k]; d = f'{OUT}/{k}'; os.makedirs(d, exist_ok=True)
    for n in range(1, o.takes + 1):
        f = f'{d}/{n:03d}.flac'
        if os.path.exists(f): continue
        t = time.time(); a = pipe(prompt=s['say'], seconds=s['sec'], num_inference_steps=o.steps, seed=100 * n + len(k), max_inference_seconds=o.window or max(10, int(s['sec'] + .99)))[0, 0].float().cpu().numpy(); took = time.time() - t
        with open(f, 'xb') as h: sf.write(h, a, 48000, format='FLAC')
        r = dict(name=k, take=n, sec=round(len(a) / 48000, 1), peak=round(float(np.abs(a).max()), 3), rms=round(float(20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9)), 1), took=round(took)); print(json.dumps(r), flush=True); open(OUT + '/log.jsonl', 'a').write(json.dumps(r) + '\n'); gc.collect(); os.name == 'nt' or ctypes.CDLL('libc.so.6').malloc_trim(0)   # it keeps what it used otherwise, and the third or fourth sound runs out
