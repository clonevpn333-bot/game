#!/usr/bin/env python3
"""Voice generation with Breeze TTS 2, on the CPU or a graphics card ($BREEZE_BIN, $BREEZE_ARGS). Nothing here touches the audio in the game.

  python batch.py voices  [ids...]            design the cast: candidates for each, and one clean reference kept
  python batch.py keep    <id> <candidate>    choose a different candidate as that character's reference
  python batch.py lines   <ids...>            make particular lines (auditions)
  python batch.py lines   --all [--minutes 110] [--sync 20]     everything; refuses until $VOICE_OUT/APPROVED exists
  python batch.py status

A character has ONE reference, whatever they are wearing and whatever they are speaking through; the acting is a separate direction for every line.
Nothing is ever written over. Takes are numbered takes/<line>/001.flac and up, references ref/<id>.v1.wav and up; done.jsonl says which one is chosen.
A finished take is written and logged before the next one starts, so it can be stopped at any point and run again. Refusals and retries go to failures.jsonl."""
import argparse, difflib, hashlib, json, os, re, subprocess, sys, time, urllib.request, urllib.parse, signal
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *
OUT = os.environ.get('VOICE_OUT', '/tmp/voice'); BZ = os.environ.get('BREEZE', '/tmp/breeze'); PORT = int(os.environ.get('VOICE_PORT', 8137)); SR = 24000
MODEL = os.environ.get('BREEZE_MODEL', BZ + '/breeze-tts-2-f16.gguf'); BIN = os.environ.get('BREEZE_BIN', BZ + '/src/build-cpu/breeze-server'); ARGS = os.environ.get('BREEZE_ARGS', '--cpu --no-warmup').split(); MORE = int(os.environ.get('VOICE_MORE', 0)); PUSH = os.environ.get('VOICE_PUSH', '')   # MORE: extra takes of every line
for d in ('ref', 'takes', 'voices'): os.makedirs(f'{OUT}/{d}', exist_ok=True)
LINES = json.load(open(os.environ.get('VOICE_LINES', OUT + '/lines.json')))
for k in ('44.c', '44.d', '44.e'): LINES.setdefault(k, dict(who=QUOTE[k][0], text=QUOTE[k][1], tag='', emo='', audition=1))   # on the sheet, no longer in the scene
who = lambda l: ALIAS.get(l['who'].lstrip('@'), l['who'].lstrip('@'))
log = lambda f, o: (lambda h: (h.write(json.dumps(o, ensure_ascii=False) + '\n'), h.flush(), os.fsync(h.fileno()), h.close()))(open(f'{OUT}/{f}', 'a'))
if os.name == 'nt' and not sys.flags.utf8_mode: sys.exit('set PYTHONUTF8=1 first')
at = lambda p: p if os.path.isabs(p) and os.path.exists(p) else OUT + '/' + re.sub(r'^.*?/((ref|takes)/)', r'\1', p)   # a path in a log, wherever the log came from
def rows(f):
    try: return [{**r, 'file': at(r['file'])} if 'file' in r else r for r in (json.loads(x) for x in open(f'{OUT}/{f}') if x.strip().endswith('}'))]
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
    srv = subprocess.Popen([BIN, MODEL, '--port', str(PORT), '--ws-port', '-1', '--voices-dir', OUT + '/voices', *ARGS], stdout=open(OUT + '/server.log', 'a'), stderr=subprocess.STDOUT)
    for _ in range(400):
        time.sleep(1)
        if alive(): return
    raise RuntimeError('server did not start: see server.log')
def speak(text, instruction, voice=None, cfg=1.0, seed=1, cap=0):
    f = dict(text=text, instruction=instruction, cfg_scale=cfg, seed=seed, max_new_tokens=cap or int(12.5 * (4 + len(text) / 7)))
    if voice: f['voice_id'] = voice
    b = urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PORT}/v1/audio/speech', urllib.parse.urlencode(f).encode()), timeout=900).read()
    return np.frombuffer(b[:len(b) // 2 * 2], '<i2').astype(np.float32) / 32768
def save_voice(name, wav, text):
    subprocess.run(['curl', '-sf', '-X', 'POST', f'http://127.0.0.1:{PORT}/v1/voices', '-F', f'ref_audio=@{wav}', '--form-string', f'ref_text={text}', '--form-string', f'name={name}'], check=True, capture_output=True, timeout=300)
# ---- listening back
_w = _s = None
norm = lambda t: re.sub(r'[^a-z0-9 ]', '', re.sub(r'\([^)]*\)', '', t.lower()).replace('-', ' ')).split()
def heard(a):
    global _w
    if _w is None: from faster_whisper import WhisperModel; _w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('VOICE_THREADS', 4)))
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
def store(d, a, ext='flac', stem=''):   # next free number; 'x' refuses to open a file that is already there
    os.makedirs(d, exist_ok=True); n = 1 + max([int(m.group(1)) for m in (re.match(re.escape(stem) + r'v?(\d+)\.' + ext + '$', f) for f in os.listdir(d)) if m] or [0])
    while True:
        p = f'{d}/{stem}{"v" if stem else ""}{n:0{1 if stem else 3}d}.{ext}'
        try: h = open(p, 'xb')
        except FileExistsError: n += 1; continue
        with h: sf.write(h, a, SR, format=ext.upper()); h.flush(); os.fsync(h.fileno())
        return p
def judge(a, text, ref=None):
    if len(a) < .15 * SR: return dict(score=0, why='silent')
    t = heard(a); A, B = ''.join(norm(clean(text))), ''.join(norm(t)); words = difflib.SequenceMatcher(None, A, B, autojunk=False).ratio() if A else 1; d = len(a) / SR; rate = max(1, len(norm(text))) / d; same = float(voiceprint(a) @ ref) if ref is not None else 1
    clip = float((np.abs(a) > .995).mean()); why = [n for n, b in (('words', words < .8), ('voice', ref is not None and d > 1.2 and same < .42), ('pace', rate < .4 or rate > 6.5), ('clipped', clip > .002)) if b]
    return dict(score=round(words * .62 + min(1, max(0, same) / .75) * .38 - .25 * len(why), 3), words=round(words, 3), same=round(same, 3), sec=round(d, 2), heard=t, why=','.join(why))
# ---- the cast
REF = "The bus comes at ten past eight, so I usually walk. It is about twenty minutes if the weather is good. I stop for bread on the way, and I am home before it gets dark."   # calm, dry, ordinary: nobody is acting in a reference
count = {}
for l in LINES.values(): count[who(l)] = count.get(who(l), 0) + 1
def setref(V, c, r):   # a chosen candidate becomes the next version of the reference
    a = sf.read(r['file'], dtype='float32')[0]; p = store(OUT + '/ref', a, 'wav', c + '.'); name = os.path.basename(p)[:-4].replace('.', '_').replace(' ', '_'); save_voice(name, p, REF)
    V[c] = dict(sig=voicesig(c), ref=p, voice=name, **r); tmp = OUT + '/voices.json.new'; json.dump(V, open(tmp, 'w'), indent=1); os.replace(tmp, OUT + '/voices.json')
voicesig = lambda c: hashlib.sha1((VOICE[c][0] + REF).encode()).hexdigest()[:10]
known = lambda: {c: {**v, 'ref': at(v['ref'])} for c, v in json.load(open(OUT + '/voices.json')).items()} if os.path.exists(OUT + '/voices.json') else {}
def pitch(a):   # median fundamental of the voiced frames
    F = np.lib.stride_tricks.sliding_window_view(a, 1200)[::480] * np.hanning(1200); e = (F ** 2).sum(1); F = F[e > e.max() * .05]; f = np.fft.irfft(np.abs(np.fft.rfft(F, 2400)) ** 2)[:, :1200]; lo, hi = SR // 450, SR // 60; p = f[:, lo:hi].argmax(1) + lo; ok = f[np.arange(len(p)), p] > .45 * f[:, 0]; return float(np.median(SR / p[ok])) if ok.any() else 0
def texture(a):   # how rough the voice is, how quiet the room is, and how much air there is above 5 kHz
    F = np.lib.stride_tricks.sliding_window_view(a, 1200)[::480] * np.hanning(1200); e = (F ** 2).sum(1); d = 10 * np.log10(e + 1e-9); V = F[e > e.max() * .05]; f = np.fft.irfft(np.abs(np.fft.rfft(V, 2400)) ** 2)[:, :1200]; w = np.fft.irfft(np.abs(np.fft.rfft(np.hanning(1200), 2400)) ** 2)[:1200]; f = f / f[:, :1] / (w / w[0] + 1e-3)
    S = (np.abs(np.fft.rfft(V, 2400)) ** 2).mean(0); return dict(hnr=round(float(np.median(f[:, SR // 300:SR // 60].max(1))), 3), snr=round(float(np.percentile(d, 95) - np.percentile(d, 3)), 1), air=round(float(10 * np.log10(S[500:1100].sum() / S[30:500].sum())), 1))
def suits(c, hz):   # does the voice belong to the person described
    d = VOICE[c][0].lower(); lo, hi = (180, 420) if re.match(r'(a )?young (boy|girl)', d) else (140, 290) if re.search(r'\b(woman|female)\b', d) else (65, 178); return max(0, lo - hz, hz - hi) / 60
def voices(ids, redo=False):
    V = known()
    for c in sorted(ids or count, key=lambda c: -count.get(c, 0)):
        if c in V and (c in KEEP or V[c]['sig'] == voicesig(c) and not redo): continue
        t0 = time.time(); have = [r for r in rows('candidates.jsonl') if r['voice'] == c and r['sig'] == voicesig(c)]
        others = {o: voiceprint(sf.read(v['ref'], dtype='float32')[0]) for o, v in V.items() if o != c and o in SHEET and (o in KEEP or v['sig'] == voicesig(o))}
        def weigh(r):   # nobody may sound like somebody else, or like somebody of the wrong age
            x = sf.read(r['file'], dtype='float32')[0]; e = voiceprint(x); near = max(((float(e @ q), o) for o, q in others.items()), default=(0, '')); r['hz'] = round(pitch(x)); r['near'] = f'{near[1]} {near[0]:.2f}'; r['fit'] = r['score'] - suits(c, r['hz']) - max(0, near[0] - .5) * 1.5; r.update(texture(x)); r['like'] = round(float(e @ voiceprint(sf.read(f'{OUT}/ref/{LIKE[c]}', dtype='float32')[0])), 3) if c in LIKE else 0; r['fit'] += PICK[c](r) if c in PICK else 0
        for r in have: weigh(r)
        for i in range(9):   # three or four to choose from, and more if none of them is right
            s = 11 + 101 * i
            if any(r['seed'] == s for r in have): continue
            if i >= (7 if c in PICK else 4 if count.get(c, 0) >= 10 else 3) and max(r['fit'] for r in have) > .8: break
            
            for go in range(3):
                try: a = trim(speak(REF, VOICE[c][0], None, 3.0, s)); break
                except Exception as e: log('failures.jsonl', dict(voice=c, seed=s, error=repr(e)[:200])); time.sleep(3); serve()
            else: continue
            j = judge(a, REF)
            if len(a): r = dict(voice=c, sig=voicesig(c), seed=s, file=store(f'{OUT}/takes/voice_{c}', a), **j); log('candidates.jsonl', r); weigh(r); have.append(r)
        b = max(have, key=lambda r: r['fit']); print(c, [(r['seed'], r['hz'], r['near'], round(r['fit'], 2), r['hnr'], r['snr'], r['air'], r['like']) for r in have]); setref(V, c, {k: b[k] for k in ('file', 'seed', 'score', 'words', 'sec', 'why', 'hz', 'near')}); print('voice', c, b['score'], b['sec'], b['why'], round(time.time() - t0), flush=True)
def keep(c, n):
    r = [r for r in rows('candidates.jsonl') if r['voice'] == c and r['file'].endswith(f'/{int(n):03d}.flac')][-1]; setref(known(), c, {k: r[k] for k in ('file', 'seed', 'score', 'words', 'sec', 'why')}); print(c, 'now uses', r['file'])
# ---- the lines
def plan(k):
    l = LINES[k]; c = who(l); m = VOICE[c][1]; f = DIRECT.get(k) or ((m if c in SHEET else m[0].upper() + m[1:] + '.') + ' ' + FEEL.get(l['emo'], '')).strip()   # a radio is not an emotion: the channel is put on by the game
    return c, clean(CUTOFF[k][0] if k in CUTOFF else l['text']), ' '.join(x for x in (f, None if k.split('.')[0] in NOT_YET.get(c, ()) else NOTE.get(c)) if x), 2.0 if k in DIRECT or l['emo'] else 1.5
def move(a):   # how far the pitch travels, in semitones
    if len(a) < 2400: return 0
    F = np.lib.stride_tricks.sliding_window_view(a, 1200)[::240] * np.hanning(1200); e = (F ** 2).sum(1); F = F[e > e.max() * .03]; f = np.fft.irfft(np.abs(np.fft.rfft(F, 2400)) ** 2)[:, :1200]; lo, hi = SR // 450, SR // 55; p = f[:, lo:hi].argmax(1) + lo; ok = f[np.arange(len(p)), p] > .45 * f[:, 0]
    if ok.sum() < 8: return 0
    s = 12 * np.log2(SR / p[ok]); s = s[np.abs(s - np.median(s)) < 10]; return float(np.percentile(s, 90) - np.percentile(s, 10))
def cutoff(k, a):   # the line goes dead inside a word
    from scipy.signal import resample_poly
    heard(a[:SR]); W = [w for s in _w.transcribe(resample_poly(a, 2, 3).astype(np.float32), word_timestamps=True, language='en')[0] for w in s.words]; w = [w for w in W if norm(w.word) == [CUTOFF[k][1]]][-1]; n = int((w.start + (w.end - w.start) * .55) * SR); a = a[:n].copy(); a[-60:] *= np.linspace(1, 0, 60); return a
def lines(ids, minutes, sync):
    V = known(); done = {r['id']: r['sig'] for r in rows('done.jsonl')}; prints = {}; t0 = last = time.time(); n = 0
    num = lambda k: float(re.match(r'\d+', k).group()) + (.5 if 'x' in k.split('.')[0] else 0); Q = ids or sorted(LINES, key=lambda k: ((who(LINES[k]) in o.last.split(','), 0 if k in FROM_SHEET else 1, num(k))))   # the sheet, then the game in the order it is played
    # $VOICE_PAR takes are made at once (the server needs --parallel twice that), and the next line is started while this one is checked. Same seeds and checks either way
    from concurrent.futures import ThreadPoolExecutor
    PAR = int(os.environ.get('VOICE_PAR', 1)); pool = ThreadPoolExecutor(PAR) if PAR > 1 else None; made = {}
    def ready(k):
        c, text, ins, cfg = plan(k); cfg = max(cfg, 2.5) if c in LIVELY else cfg
        return c, text, ins, cfg, hashlib.sha1('|'.join((text, ins, V[c]['voice'])).encode()).hexdigest()[:12] if c in V else None
    def ahead(k):
        if pool and k not in made:
            c, text, ins, cfg, _ = ready(k); w = (3 if k in DIRECT else 2 if LINES[k]['emo'] else 1) + MORE; s = int(hashlib.sha1(k.encode()).hexdigest()[:6], 16); made[k] = [pool.submit(speak, text, ins, V[c]['voice'], cfg, s + i * 977) for i in range(w)]
    if pool: Q = [k for k in Q if ready(k)[4] and done.get(k) != ready(k)[4]]
    for at_, k in enumerate(Q):
        c, text, ins, cfg = plan(k); cfg = max(cfg, 2.5) if c in LIVELY else cfg
        if c not in V: continue
        voice = V[c]['voice']; sig = hashlib.sha1('|'.join((text, ins, voice)).encode()).hexdigest()[:12]
        if done.get(k) == sig: continue
        if minutes and (time.time() - t0) / 60 > minutes: print('time is up; run again to carry on'); break
        if c not in prints: prints[c] = voiceprint(sf.read(V[c]['ref'], dtype='float32')[0])
        want = (3 if k in DIRECT else 2 if LINES[k]['emo'] else 1) + MORE; R = []; t1 = time.time(); [ahead(x) for x in Q[at_:at_ + 2]]; early = made.pop(k, []); base = int(hashlib.sha1(k.encode()).hexdigest()[:6], 16)
        for i in range(want + 3):
            if i >= want and any(not r[2]['why'] for r in R): break
            try:
                soft = i >= want and any('voice' in r[2]['why'] for r in R)   # when the acting starts to change who it is, the acting gives way
                a = trim(early[i].result() if i < len(early) else speak(text, 'Quieter and more natural, underplayed. ' + ins if soft else ins, voice, cfg if i < want else 1.0, base + i * 977)); j = judge(a, text, prints[c])
                if k in CUTOFF and not j['why']: a = cutoff(k, a)
                if len(a): p = store(f'{OUT}/takes/{k}', a); log('takes.jsonl', dict(id=k, sig=sig, file=p, **j)); R.append((j['score'], a, j, p))
                if j['why']: log('failures.jsonl', dict(id=k, take=i, **j))
            except Exception as e:
                log('failures.jsonl', dict(id=k, take=i, error=repr(e)[:200])); time.sleep(2); serve()
        if not R: continue
        s, a, j, p = max(R, key=lambda r: r[0] + (.035 * min(move(r[1]), 14) - bool(r[2]['why']) if c in LIVELY else 0)); log('done.jsonl', dict(id=k, sig=sig, who=c, voice=voice, file=p, takes=len(R), took=round(time.time() - t1), **j)); n += 1
        if sync and time.time() - last > sync * 60: push(n); last = time.time()
    if sync: push(n)
    status()
def push(n):   # keep a copy that outlives this machine: opus at 64k, and the logs. $VOICE_PUSH is a folder in a git checkout
    if not PUSH: return
    for f in [r['file'] for r in rows('done.jsonl')] + [v['ref'] for v in known().values()]:
        s = f'{PUSH}/{os.path.relpath(f, OUT).rsplit(".", 1)[0]}.opus'
        if os.path.exists(f) and not os.path.exists(s): os.makedirs(os.path.dirname(s), exist_ok=True); sf.write(s, sf.read(f, dtype='float32')[0], SR, format='OGG', subtype='OPUS')
    for f in ('done.jsonl', 'failures.jsonl', 'voices.json', 'candidates.jsonl'):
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
    p = argparse.ArgumentParser(); p.add_argument('what'); p.add_argument('ids', nargs='*'); p.add_argument('--all', action='store_true'); p.add_argument('--redo', action='store_true'); p.add_argument('--last', default='', help='characters to leave until everybody else is done, comma separated'); p.add_argument('--minutes', type=float, default=0); p.add_argument('--sync', type=float, default=0); o = p.parse_args()
    if o.what == 'status': status(); sys.exit()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(1))
    if o.what == 'lines' and not o.ids and not (o.all and os.path.exists(OUT + '/APPROVED')): sys.exit('bulk generation is locked: the cast has not been approved')
    try: serve(); voices(o.ids, o.redo) if o.what == 'voices' else keep(*o.ids) if o.what == 'keep' else lines(o.ids, o.minutes, o.sync)
    finally:
        if srv and srv.poll() is None: srv.terminate()
