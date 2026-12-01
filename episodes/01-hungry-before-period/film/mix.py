"""Sound for episode 01 (Why am I so hungry before my period?): voices + a synthesized score + foley, placed from events.json.
Score: 112 bpm, C major, plucky marimba-like lead, round bass, soft hats; quiet under the thermal shot, bouncy in the control room,
a hard stop before the payoff. Writes out/mix.wav (48 kHz stereo). Run with the library's python, LIB set (build.sh does this)."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, pop, thump, step, noise, env_exp, t_, ding, creak
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json'))); EV = D['ev']; DUR = D['dur']
N = int(DUR * SR); rng = np.random.default_rng(3)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); vo = np.zeros((N, 2))

# ---------------- score
BPM = 112; B = 60 / BPM
def note(f, d, kind):
    tt = t_(d)
    if kind == 'mar':   # marimba-ish: fundamental + 4x partial, fast decay
        x = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.35) + 0.35 * np.sin(2 * np.pi * f * 3.99 * tt) * np.exp(-tt / 0.06)
    elif kind == 'bass':
        x = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt) + 0.12 * np.sin(2 * np.pi * 3 * f * tt)) * np.exp(-tt / 0.45)
    elif kind == 'pad':
        x = sum(np.sin(2 * np.pi * f * k * tt + k) / k for k in (1, 2, 3)) * np.minimum(1, tt / 0.3) * np.minimum(1, (d - tt) / 0.4)
    else:  # bell
        x = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.76 * tt)) * np.exp(-tt / 0.8)
    return x.astype(np.float64)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CH = {'C': [60, 64, 67], 'Am': [57, 60, 64], 'F': [53, 57, 60], 'G': [55, 59, 62], 'Dm': [50, 53, 57], 'E': [52, 56, 59]}
def section(t0, t1, prog, lead=True, bass=True, hats=True, gain=1.0):
    bar = 4 * B; t = t0; i = 0
    while t < t1 - 0.01:
        ch = CH[prog[i % len(prog)]]
        if bass:
            for k in (0, 2.5): 
                if t + k * B < t1: add(mus, note(hz(ch[0] - 12), 0.5, 'bass'), t + k * B, 0.32 * gain)
        if lead:
            pat = [ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[2] + 14, ch[1] + 12, ch[0] + 12]
            for k, m in enumerate(pat):
                tk = t + k * B / 2
                if tk < t1 and (k % 4 != 3 or i % 2 == 0): add(mus, note(hz(m), 0.4, 'mar'), tk, 0.11 * gain, 0.25 if k % 2 else -0.25)
        if hats:
            for k in range(8):
                tk = t + k * B / 2
                if tk < t1: add(mus, hp(noise(0.04), 7000) * env_exp(0.04, 0.008), tk, (0.05 if k % 2 else 0.03) * gain, 0.4)
        t += bar; i += 1
section(0.0, 11.1, ['C', 'Am', 'F', 'G'])                       # the office: easy, a little cheeky
for f, d, at in [(52, 5.8, 11.2), (55, 5.8, 11.2), (59, 5.8, 11.2)]: add(mus, note(hz(f), d, 'pad'), at, 0.05)   # the thermal shot: cool pad only
section(18.3, 35.3, ['F', 'C', 'G', 'Am'], gain=1.1)              # the control room: bouncy
section(35.4, 40.2, ['F', 'G', 'C', 'C'], hats=False, gain=1.1)   # sugar: brighter, rising
for k, m in enumerate([72, 76, 79, 84]): add(mus, note(hz(m), 1.2, 'bell'), 40.25 + k * 0.07, 0.10)
# 40.4–43.0 near silence for the payoff; the button
for m in (48, 60, 64, 67, 72): add(mus, note(hz(m), 2.2, 'mar' if m > 50 else 'bass'), 43.95, 0.13)
# ---------------- foley
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'bite':                    # a crunch, then chewing
        add(fx, bp(noise(0.12), 900, 5000) * env_exp(0.12, 0.03), t, 0.5, -0.3)
        for k in range(3): add(fx, lp(noise(0.08), 900) * env_exp(0.08, 0.025), t + 0.35 + k * 0.32, 0.35, -0.3)
    elif ty == 'cut': add(fx, whoosh(0.25, 0.5), t - 0.1, 0.25)
    elif ty == 'scan':
        d = e['d']; tt = t_(d); sw = np.sin(2 * np.pi * np.cumsum(300 + 900 * tt / d) / SR) * 0.3 + bp(noise(d), 2000, 6000) * 0.3
        add(fx, sw * np.minimum(1, tt / 0.1) * np.minimum(1, (d - tt) / 0.2), t, 0.35)
    elif ty == 'beep':
        for k in range(2): add(fx, np.sin(2 * np.pi * 1760 * t_(0.08)) * env_exp(0.08, 0.05), t + k * 0.12, 0.25)
    elif ty == 'lens': add(fx, lp(click(0.25, 1.0), 1800), t, 0.5); add(fx, whoosh(0.9, 0.8), t, 0.3)
    elif ty == 'dial':
        for k in range(int(e['d'] / 0.12)): add(fx, click(1.3, 0.5), t + k * 0.12, 0.18, 0.2)
    elif ty == 'jump': add(fx, pop(1.0), t, 0.4); add(fx, thump(0.8), t, 0.3)
    elif ty == 'steps':
        for k in range(int(e['d'] / 0.22)): add(fx, step(0.7), t + k * 0.22, 0.3, -0.6)
    elif ty == 'count':
        for k in range(17): add(fx, click(1.6, 0.4), t + e['d'] * (k / 17) ** 0.6, 0.15)
    elif ty == 'pop': add(fx, pop(1.0), t, 0.35)
    elif ty == 'sugar':
        for k in range(26):
            tk = t + (k * 0.173) % 3.6 + 0.6
            add(fx, hp(click(1.2 + (k % 5) * 0.1, 0.8), 1500), tk, 0.18, ((k * 389) % 920) / 460 - 1)
    elif ty == 'whip': add(fx, hp(whoosh(0.22, 1.0), 400), t, 0.35, 0.3)
    elif ty == 'brow': add(fx, np.sin(2 * np.pi * np.cumsum(500 + 900 * t_(0.15) / 0.15) / SR) * env_exp(0.15, 0.06), t, 0.18, 0.3)
    elif ty == 'gulp': add(fx, lp(np.sin(2 * np.pi * np.cumsum(220 - 120 * t_(0.2) / 0.2) / SR) * env_exp(0.2, 0.08), 1200), t, 0.4, -0.3)
    elif ty == 'ding': add(fx, ding(1.0), t, 0.22)
    elif ty == 'creak':
        for k in range(int(e['d'] / 0.7)): add(fx, creak(0.8), t + k * 0.7, 0.18, 0.1)
    elif ty == 'strain': add(fx, lp(noise(0.6), 500) * np.sin(np.pi * t_(0.6) / 0.6), t, 0.2, -0.4)
    elif ty == 'boing':
        tt = t_(0.5); add(fx, np.sin(2 * np.pi * np.cumsum(180 + 120 * np.sin(2 * np.pi * 9 * tt)) / SR) * env_exp(0.5, 0.18), t, 0.3)
    elif ty == 'crinkle': add(fx, bp(noise(0.4), 2500, 8000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 23 * t_(0.4)))) * env_exp(0.4, 0.2), t, 0.25, 0.4)
    elif ty == 'slide': add(fx, bp(noise(0.5), 400, 3000) * np.sin(np.pi * t_(0.5) / 0.5), t, 0.3, 0.2)
# ---------------- voices
for e in EV:
    if e['type'] != 'vo': continue
    x, sr = sf.read(os.path.join(HERE, 'out', 'voice', e['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR).astype(np.float64)
    pan = -0.25 if e['id'].startswith('w') else 0.25 if e['id'].startswith('s') else 0.0
    add(vo, compress(hp(x, 90), thr=0.12, ratio=3.0) * 2.2, e['t'], 1.0, pan)
# duck the music under the voice
env = lp(np.abs(vo.mean(1)), 4) ; env = np.clip(env / (env.max() + 1e-9) * 6, 0, 1)
mus *= (1 - 0.55 * env)[:, None]
mix = mus * 0.9 + fx + vo
n = int(0.4 * SR); mix[-n:] *= np.linspace(1, 0, n)[:, None]
mix = np.stack([compress(mix[:, 0], thr=0.3, ratio=2.5), compress(mix[:, 1], thr=0.3, ratio=2.5)], 1)
rms = float(np.sqrt(np.mean(mix ** 2)))
mix = np.stack([limit(mix[:, 0], ceil=min(0.9, rms * 10 ** (11 / 20))), limit(mix[:, 1], ceil=min(0.9, rms * 10 ** (11 / 20)))], 1)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3))
