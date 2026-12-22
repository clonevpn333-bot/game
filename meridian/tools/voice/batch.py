#!/usr/bin/env python3
"""Voice generation with Breeze TTS 2 (CPU). Nothing here touches the audio in the game.

  python batch.py voices  [ids...]            invent the cast: one plain reference each, and raw/hard ones for the leads
  python batch.py lines   [ids...] [--minutes 110] [--sync 20]
  python batch.py status

Everything lives in $VOICE_OUT. A finished line is written, then logged in done.jsonl, before the next one starts; run it again and it carries on.
A line is made again only if its words, speaker, direction or voice have changed. Refusals and retries go to failures.jsonl."""
import argparse, difflib, hashlib, json, os, re, subprocess, sys, time, urllib.request, urllib.parse, signal
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *
OUT = os.environ.get('VOICE_OUT', '/tmp/voice'); BZ = os.environ.get('BREEZE', '/tmp/breeze'); PORT = int(os.environ.get('VOICE_PORT', 8137)); SR = 24000
MODEL = os.environ.get('BREEZE_MODEL', BZ + '/breeze-tts-2-f16.gguf'); BIN = BZ + '/src/build-cpu/breeze-server'; PUSH = os.environ.get('VOICE_PUSH', '')
for d in ('ref', 'takes', 'line', 'voices'): os.makedirs(f'{OUT}/{d}', exist_ok=True)
LINES = json.load(open(os.environ.get('VOICE_LINES', OUT + '/lines.json')))
who = lambda l: ALIAS.get(l['who'].lstrip('@'), l['who'].lstrip('@'))
log = lambda f, o: (lambda h: (h.write(json.dumps(o, ensure_ascii=False) + '\n'), h.flush(), os.fsync(h.fileno()), h.close()))(open(f'{OUT}/{f}', 'a'))
def rows(f):
    try: return [json.loads(x) for x in open(f'{OUT}/{f}') if x.strip().endswith('}')]
    except FileNotFoundError: return []
def clean(t):
    t = re.sub('<[^>]*>', '', t)
    for a, b in SAY.items(): t = re.sub(r'\b' + a + r'\b', b, t)
    return t.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"').replace('…', '...')
# ---- the server
def alive():
    try: return urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health', timeout=4).status == 200
    except Exception: return False
srv = None
def serve():
    global srv
    if alive(): return
    if srv and srv.poll() is None: srv.kill()
    srv = subprocess.Popen([BIN, MODEL, '--cpu', '--port', str(PORT), '--ws-port', '-1', '--voices-dir', OUT + '/voices', '--no-warmup'], stdout=open(OUT + '/server.log', 'a'), stderr=subprocess.STDOUT)
    for _ in range(90):
        time.sleep(1)
        if alive(): return
    raise RuntimeError('server did not start: see server.log')
def speak(text, instruction, voice=None, cfg=1.0, seed=1, cap=0):
    f = dict(text=text, instruction=instruction, cfg_scale=cfg, seed=seed, max_new_tokens=cap or int(12.5 * (4 + len(text) / 7)))
    if voice: f['voice_id'] = voice
    b = urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PORT}/v1/audio/speech', urllib.parse.urlencode(f).encode()), timeout=420).read()
    return np.frombuffer(b[:len(b) // 2 * 2], '<i2').astype(np.float32) / 32768
def save_voice(name, wav, text):
    subprocess.run(['curl', '-sf', '-X', 'POST', f'http://127.0.0.1:{PORT}/v1/voices', '-F', f'ref_audio=@{wav}', '--form-string', f'ref_text={text}', '--form-string', f'name={name}'], check=True, capture_output=True, timeout=300)
# ---- listening back
_w = _s = None
norm = lambda t: re.sub(r'[^a-z0-9 ]', '', re.sub(r'\([^)]*\)', '', t.lower()).replace('-', ' ')).split()
def heard(a):
    global _w
    if _w is None: from faster_whisper import WhisperModel; _w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)
    from scipy.signal import resample_poly
    return ' '.join(s.text for s in _w.transcribe(resample_poly(a, 2, 3).astype(np.float32), beam_size=3, language='en', condition_on_previous_text=False)[0]).strip()
def voiceprint(a):   # speaker embedding: 80 mel log fbank, mean normalised, into a ResNet34
    global _s
    if _s is None: import onnxruntime as o; so = o.SessionOptions(); so.intra_op_num_threads = 4; _s = o.InferenceSession(BZ + '/spk.onnx', so)
    from scipy.signal import resample_poly
    x = resample_poly(a, 2, 3) * 32768; n, h, N = 400, 160, 512
    if len(x) < n * 3: x = np.pad(x, (0, n * 3 - len(x)))
    F = np.lib.stride_tricks.sliding_window_view(x, n)[::h].copy(); F -= F.mean(1, keepdims=True); F[:, 1:] -= .97 * F[:, :-1]; F[:, 0] *= .03
    P = np.abs(np.fft.rfft(F * np.hamming(n), N)) ** 2; mel = lambda f: 1127 * np.log(1 + f / 700); m = np.linspace(mel(20), mel(8000), 82); fr = mel(np.arange(N // 2 + 1) * 16000 / N)
    W = np.maximum(0, np.minimum((fr[None] - m[:-2, None]) / (m[1:-1] - m[:-2])[:, None], (m[2:, None] - fr[None]) / (m[2:] - m[1:-1])[:, None])); L = np.log(np.maximum(P @ W.T, 1.2e-7)); L -= L.mean(0)
    e = _s.run(None, {_s.get_inputs()[0].name: L[None].astype(np.float32)})[0][0]; return e / np.linalg.norm(e)
def trim(a):
    m = np.abs(a).max() if len(a) else 0
    if m < 1e-3: return a[:0]
    i = np.where(np.abs(a) > m * .015)[0]; return a[max(0, i[0] - int(.04 * SR)):i[-1] + int(.14 * SR)]
def judge(a, text, ref=None):
    if len(a) < .15 * SR: return dict(score=0, why='silent')
    t = heard(a); A, B = ''.join(norm(clean(text))), ''.join(norm(t)); words = difflib.SequenceMatcher(None, A, B, autojunk=False).ratio() if A else 1; d = len(a) / SR; rate = max(1, len(norm(text))) / d; same = float(voiceprint(a) @ ref) if ref is not None else 1
    clip = float((np.abs(a) > .995).mean()); why = [n for n, b in (('words', words < .8), ('voice', ref is not None and d > 1.2 and same < .42), ('pace', rate < .55 or rate > 6.5), ('clipped', clip > .002)) if b]
    return dict(score=round(words * .62 + min(1, max(0, same) / .75) * .38 - .25 * len(why), 3), words=round(words, 3), same=round(same, 3), sec=round(d, 2), heard=t, why=','.join(why))
# ---- the cast
REF = "I told them what I knew. It was late, and nobody else was going to say it. So I said it, and then I sat down, and I listened to the rain on the roof for a while."
SHADES = {'raw': ("I looked for them. I went back, every single night, and I called their names. And nobody ever answered me.", "Grieving, low and close to the microphone, the voice raw and almost gone, breath shaking, slow."), 'hard': ("No! You knew! You stood there and you knew what it would do, and you let them walk in anyway!", "Shouting, furious and heartbroken, the voice tearing at the edges.")}
count = {}
for l in LINES.values(): count[who(l)] = count.get(who(l), 0) + 1
def best(tag, make, text, ref, n, seed0=11):
    R = []
    for i in range(n):
        s = seed0 + i * 101; a = trim(make(s)); j = judge(a, text, ref); f = f'{OUT}/takes/{tag}.{s}.flac'
        if len(a): sf.write(f, a, SR)
        R.append((j['score'], s, a, j))
    return max(R, key=lambda r: r[0])
def voices(ids):
    V = json.load(open(OUT + '/voices.json')) if os.path.exists(OUT + '/voices.json') else {}
    for c in sorted(ids or count, key=lambda c: -count[c]):
        v = VOICE[c]; sig = hashlib.sha1((v[0] + REF).encode()).hexdigest()[:10]
        if V.get(c, {}).get('sig') != sig:
            t0 = time.time(); sc, s, a, j = best('v_' + c, lambda s: speak(REF, v[0] + ' Speaking plainly, ' + v[1] + '.', None, 3.0, s), REF, None, 3 if count[c] >= 10 else 2)
            if j['why']: log('failures.jsonl', dict(voice=c, **j))
            sf.write(f'{OUT}/ref/{c}.wav', a, SR); save_voice(c, f'{OUT}/ref/{c}.wav', REF); V[c] = dict(sig=sig, seed=s, shades=[], **j); json.dump(V, open(OUT + '/voices.json', 'w')); print('voice', c, j['score'], j['sec'], round(time.time() - t0), flush=True)
        if count[c] >= 14:
            p = voiceprint(sf.read(f'{OUT}/ref/{c}.wav', dtype='float32')[0])
            for sh, (txt, ins) in SHADES.items():
                if sh in V[c]['shades']: continue
                sc, s, a, j = best(f'v_{c}_{sh}', lambda s: speak(txt, ins, c, 2.0, s), txt, p, 2); print('  ', sh, j['score'], j['same'], j['why'], flush=True)
                if j['why']: log('failures.jsonl', dict(voice=c, shade=sh, **j)); V[c]['shades'].append(sh + '?')
                else: sf.write(f'{OUT}/ref/{c}_{sh}.wav', a, SR); save_voice(f'{c}_{sh}', f'{OUT}/ref/{c}_{sh}.wav', txt); V[c]['shades'].append(sh)
                json.dump(V, open(OUT + '/voices.json', 'w'))
# ---- the lines
def plan(k):
    l = LINES[k]; c = who(l); f = DIRECT.get(k) or (VOICE[c][1][0].upper() + VOICE[c][1][1:] + '. ' + FEEL.get(l['emo'], '')).strip()
    if l['tag'] in ('radio', 'broken'): f += ' ' + RADIO
    return c, EVENT.get(k, '') + clean(l['text']), f, SHADE.get(l['emo'], ''), 2.0 if k in DIRECT or l['emo'] else 1.5
RANK = {'grief': 1, 'rage': 1, 'pain': 1, 'tender': 1, 'sad': 1, 'shock': 2, 'anger': 2, 'strain': 2, 'held': 2, 'fear': 2, 'cold': 2, 'tired': 2}
def lines(ids, minutes, sync):
    V = json.load(open(OUT + '/voices.json')); done = {r['id']: r['sig'] for r in rows('done.jsonl')}; prints = {}; t0 = last = time.time(); n = 0
    Q = sorted(ids or LINES, key=lambda k: (0 if k in DIRECT else RANK.get(LINES[k]['emo'], 3 if LINES[k]['emo'] else 4)))
    for k in Q:
        c, text, ins, sh, cfg = plan(k)
        if c not in V: continue
        voice = f'{c}_{sh}' if sh and sh in V[c]['shades'] else c; sig = hashlib.sha1('|'.join((text, ins, voice, V[c]['sig'], str(V[c]['seed']))).encode()).hexdigest()[:12]
        if done.get(k) == sig and os.path.exists(f'{OUT}/line/{k}.flac'): continue
        if minutes and (time.time() - t0) / 60 > minutes: print('time is up; run again to carry on'); break
        if c not in prints: prints[c] = voiceprint(sf.read(f'{OUT}/ref/{c}.wav', dtype='float32')[0])
        want = 3 if k in DIRECT else 2 if LINES[k]['emo'] in RANK else 1; R = []; t1 = time.time(); base = int(hashlib.sha1(k.encode()).hexdigest()[:6], 16)
        for i in range(want + 3):
            if i >= want and any(not r[2]['why'] for r in R): break
            try:
                a = trim(speak(text, ins, voice if i < want + 1 else c, cfg if i < want else 1.0, base + i * 977)); j = judge(a, LINES[k]['text'], prints[c])
                if len(a): sf.write(f'{OUT}/takes/{k}.{i}.flac', a, SR); R.append((j['score'], a, j, i))
                if j['why']: log('failures.jsonl', dict(id=k, take=i, **j))
            except Exception as e:
                log('failures.jsonl', dict(id=k, take=i, error=repr(e)[:200])); time.sleep(2); serve()
        if not R: continue
        s, a, j, i = max(R, key=lambda r: r[0]); tmp = f'{OUT}/line/.{k}.flac'; sf.write(tmp, a, SR); os.replace(tmp, f'{OUT}/line/{k}.flac'); log('done.jsonl', dict(id=k, sig=sig, who=c, voice=voice, take=i, takes=len(R), took=round(time.time() - t1), **j)); n += 1
        if sync and time.time() - last > sync * 60: push(n); last = time.time()
    if sync: push(n)
    status()
def push(n):   # keep a copy that outlives this machine: opus at 64k, and the logs. $VOICE_PUSH is a folder in a git checkout
    if not PUSH: return
    os.makedirs(PUSH + '/line', exist_ok=True); os.makedirs(PUSH + '/ref', exist_ok=True)
    for d in ('line', 'ref'):
        for f in os.listdir(f'{OUT}/{d}'):
            if f[0] == '.': continue
            s, t = f'{OUT}/{d}/{f}', f'{PUSH}/{d}/' + f.rsplit('.', 1)[0] + '.opus'
            if not os.path.exists(t) or os.path.getmtime(t) < os.path.getmtime(s): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', s, '-c:a', 'libopus', '-b:a', '64k', t], check=True)
    for f in ('done.jsonl', 'failures.jsonl', 'voices.json'):
        if os.path.exists(f'{OUT}/{f}'): open(f'{PUSH}/{f}', 'w').write(open(f'{OUT}/{f}').read())
    g = lambda *a: subprocess.run(['git', '-C', PUSH, *a], capture_output=True, text=True)
    g('add', '.'); r = g('commit', '-m', f'Voice staging: {len(rows("done.jsonl"))} lines saved\n\n' + os.environ.get('VOICE_TRAILER', ''), '--', '.'); b = g('rev-parse', '--abbrev-ref', 'HEAD').stdout.strip()
    for i in range(4):
        p = g('push', 'origin', b)
        if p.returncode == 0: print('saved to', b, flush=True); return
        time.sleep(4 * 2 ** i)
    log('failures.jsonl', dict(push=p.stderr[-300:]))
def status():
    d = {r['id']: r for r in rows('done.jsonl')}; f = rows('failures.jsonl'); s = sum(r.get('sec', 0) for r in d.values()); print(f'{len(d)}/{len(LINES)} lines, {s / 60:.1f} min of speech, {sum(r["took"] for r in d.values()) / 3600:.2f} h of work; {len(f)} rejected takes; still flagged: {[(k, r["why"]) for k, r in d.items() if r["why"]][:40]}')
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('what'); p.add_argument('ids', nargs='*'); p.add_argument('--minutes', type=float, default=0); p.add_argument('--sync', type=float, default=0); o = p.parse_args()
    if o.what == 'status': status(); sys.exit()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(1))
    try: serve(); voices(o.ids) if o.what == 'voices' else lines(o.ids, o.minutes, o.sync)
    finally:
        if srv and srv.poll() is None: srv.terminate()
