#!/usr/bin/env python3
"""Erzeugt Musik und Klänge für packs/sterne-sirenen (python3 tools/art/sterne-sirenen/audio.py [namen…]).

Alles synthetisch mit numpy: Synth-Flächen, Arpeggien, Stationssummen, Sirenen.
Schleifen sind nahtlos, weil jedes Element zyklisch (modulo Stücklänge) in den Puffer
geschrieben wird und Dauertöne auf ganzzahlige Perioden pro Schleife gerundet sind.
Braucht ffmpeg (libvorbis).
"""
import os, subprocess, sys, wave
import numpy as np

SR = 32000
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sterne-sirenen')
TMP = '/tmp/ss-audio'
rng = np.random.default_rng(2187)

def t_(n): return np.arange(n) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

def lp(x, hi=None, lo=None, slope=2):
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(fr)
    if hi: g *= 1 / (1 + (fr / hi) ** (2 * slope))
    if lo: g *= 1 / (1 + (lo / np.maximum(fr, 1e-3)) ** (2 * slope))
    return np.fft.irfft(X * g, len(x))

def place(buf, sig, start, loop=True):
    n = len(buf)
    idx = np.arange(len(sig)) + int(start)
    if loop:
        np.add.at(buf, idx % n, sig)
    else:
        m = idx < n
        buf[idx[m]] += sig[m]

def osc(f, n, kind='saw', det=0.0):
    t = t_(n)
    out = np.zeros(n)
    voices = (-det, 0, det) if det else (0,)
    for d in voices:
        ph = (t * f * (1 + d) + rng.random()) % 1
        if kind == 'saw': out += 2 * ph - 1
        elif kind == 'sq': out += np.where(ph < .5, 1, -1)
        elif kind == 'tri': out += 4 * np.abs(ph - .5) - 1
        else: out += np.sin(2 * np.pi * ph)
    return out / len(voices)

def adsr(n, a=.005, d=.1, s=.6, r=.2):
    t = t_(n); L = n / SR
    e = np.where(t < a, t / a, np.where(t < a + d, 1 - (1 - s) * (t - a) / d, s))
    return e * np.clip((L - t) / r, 0, 1)

def note(m, dur, kind='saw', hi=2500, a=.005, d=.15, s=.5, r=.15, det=.003, amp=1.0):
    n = int(dur * SR)
    x = osc(hz(m), n, kind, det) * adsr(n, a, d, s, r)
    return amp * lp(x, hi)

def blip(f, dur=.12, kind='sin', amp=1.0):
    n = int(dur * SR)
    t = t_(n)
    return amp * osc(f, n, kind) * np.exp(-t * 18) * np.minimum(1, t / .002)

def noise(n): return rng.standard_normal(n)

def hum(n, base=50, amp=.12):
    """Stationssummen: Netzbrummen mit Obertönen und leiser Lüftung, nahtlos."""
    L = n / SR
    f = round(base * L) / L
    x = sum(np.sin(2 * np.pi * f * k * t_(n) + rng.random() * 6) / k ** 1.3 for k in range(1, 7))
    air = lp(noise(n), hi=700, lo=120, slope=1)
    x = x / np.max(np.abs(x)) + .5 * air / np.std(air) * .25
    return amp * x

def pad(n, chords, amp=.2, hi=1400, att=2.0, rel=2.5, kind='saw'):
    out = np.zeros(n)
    seg = n // len(chords)
    for i, ch in enumerate(chords):
        m = seg + int(rel * SR)
        tt = t_(m)
        e = np.minimum(1, tt / att) * np.clip((m / SR - tt) / rel, 0, 1)
        x = sum(osc(hz(k), m, kind, .005) + .4 * osc(hz(k) / 2, m, 'sin') for k in ch)
        place(out, x * e, i * seg)
    out = lp(out, hi)
    return amp * out / (np.max(np.abs(out)) + 1e-9)

def hat(dur=.05, amp=.3):
    n = int(dur * SR)
    return amp * lp(noise(n), lo=6000, slope=1) * np.exp(-t_(n) * 70)

def kick(amp=.8):
    n = int(.3 * SR); t = t_(n)
    return amp * np.sin(2 * np.pi * (55 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 9)

def siren(dur, f0=520, f1=820, rate=.8, amp=.5):
    n = int(dur * SR); t = t_(n)
    fr = f0 + (f1 - f0) * (.5 - .5 * np.cos(2 * np.pi * rate * t))
    ph = np.cumsum(fr) / SR
    x = sum(np.sin(2 * np.pi * k * ph) / k for k in (1, 2, 3, 5))
    return amp * lp(x, hi=2500) * np.minimum(1, t / .1) * np.clip((dur - t) / .3, 0, 1)

def norm(x, peak=.85): return x / (np.max(np.abs(x)) + 1e-9) * peak

def write(name, x, loop=False, q=3):
    os.makedirs(TMP, exist_ok=True)
    wav = os.path.join(TMP, os.path.basename(name).replace('.ogg', '.wav'))
    y = np.clip(x, -1, 1)
    if not loop:
        fade = int(.02 * SR)
        y[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype('<i2').tobytes())
    dst = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libvorbis', '-q:a', str(q), dst], check=True)

def seq(buf, bpm, steps, fn, start=0.0):
    """Setzt pro Schritt (Sechzehntel) ein Ereignis; steps = Liste von Werten oder None."""
    st = 60 / bpm / 4
    for i, v in enumerate(steps):
        if v is not None:
            place(buf, fn(v), (start + i * st) * SR)

# ---------------- Musik ----------------
def m_setup():
    """Kommandodeck: ruhige Fläche, Stationssummen, langsames Glitzer-Arpeggio."""
    bpm = 80; bar = 60 / bpm * 4; L = bar * 16; n = int(L * SR)
    x = hum(n, 50, .1)
    x += pad(n, [[57, 64, 71, 76], [53, 60, 67, 72], [55, 62, 69, 74], [52, 59, 64, 71]], .22, 1200, 3, 3)
    arp = [69, 76, 81, 83, 81, 76, 72, 76]
    for b in range(16):
        root = [0, -4, -2, -5][(b // 4) % 4]
        seq(x, bpm, [arp[i % 8] + root if i % 2 == 0 else None for i in range(16)], lambda m: note(m, .9, 'tri', 3000, .003, .3, .0, .5, 0, .07), b * bar)
    return norm(x, .78)

def m_game():
    """Bordzeit: pulsierender Bass, Sequenzer-Arpeggio, leise Hi-Hats, a-Moll."""
    bpm = 100; bar = 60 / bpm * 4; L = bar * 24; n = int(L * SR)
    x = hum(n, 50, .06)
    prog = [45, 45, 41, 41, 43, 43, 40, 40]
    for b in range(24):
        r = prog[b % 8]
        seq(x, bpm, [r if i % 2 == 0 else r + 12 if i % 4 == 3 else None for i in range(16)],
            lambda m: note(m, .2, 'saw', 700, .003, .08, .3, .05, .004, .22), b * bar)
        seq(x, bpm, [r + 24 + [0, 7, 12, 15, 12, 7, 3, 7][i % 8] if (b % 8) >= 2 else None for i in range(16)],
            lambda m: note(m, .16, 'sq', 1800, .002, .06, .2, .05, 0, .045), b * bar)
        seq(x, bpm, [1 if i % 4 == 2 else (.4 if i % 2 else None) for i in range(16)], lambda a: hat(.05, .05 * a), b * bar)
    x += pad(n, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]] * 3, .12, 1000, 1.5, 2)
    return norm(x, .78)

def m_boss():
    """Rotalarm: schneller, treibender Bass, Kick, Sirenen-Schwellen alle 8 Takte."""
    bpm = 132; bar = 60 / bpm * 4; L = bar * 16; n = int(L * SR)
    x = np.zeros(n)
    prog = [40, 40, 43, 41]
    for b in range(16):
        r = prog[(b // 2) % 4]
        seq(x, bpm, [r if i % 2 == 0 else r + 12 for i in range(16)], lambda m: note(m, .12, 'saw', 900, .002, .05, .4, .03, .006, .3), b * bar)
        seq(x, bpm, [1 if i % 4 == 0 else None for i in range(16)], lambda a: kick(.7), b * bar)
        seq(x, bpm, [1 if i % 2 else None for i in range(16)], lambda a: hat(.04, .07), b * bar)
        seq(x, bpm, [r + 36 + [0, 3, 7, 10][(i // 2) % 4] if i % 2 == 0 else None for i in range(16)],
            lambda m: note(m, .1, 'sq', 2200, .001, .04, .2, .03, 0, .05), b * bar)
    for b in (0, 8):
        place(x, siren(bar * 2, 440, 700, .5, .16), b * bar * SR)
    x += pad(n, [[52, 55, 59], [55, 58, 62], [53, 56, 60], [52, 55, 59]], .1, 800, .5, 1)
    return norm(np.tanh(x * 1.6), .82)

def m_victory():
    """Entwarnung: aufsteigendes Dur-Arpeggio, warme Fläche."""
    L = 11.0; n = int(L * SR)
    x = np.zeros(n)
    for i, m in enumerate([60, 64, 67, 72, 76, 79, 84]):
        place(x, note(m, 1.8, 'tri', 3500, .004, .4, .3, 1.0, 0, .35), i * .16 * SR, loop=False)
    p = pad(int(9 * SR), [[48, 55, 60, 64, 67]], .5, 1600, 1.2, 4)
    place(x, p, 1.0 * SR, loop=False)
    for i, m in enumerate([72, 74, 76, 79]):
        place(x, note(m, 1.6, 'sin', 4000, .01, .3, .5, .8, 0, .25), (3.0 + i * .5) * SR, loop=False)
    return norm(x, .8)

def m_defeat():
    """Funkstille: absteigende, verstimmte Töne, Rauschen, das alles verschluckt."""
    L = 11.0; n = int(L * SR)
    x = np.zeros(n)
    for i, m in enumerate([69, 65, 62, 57, 53]):
        place(x, note(m - .3 * i, 2.4, 'saw', 1200, .05, .5, .4, 1.2, .012, .35), i * .9 * SR, loop=False)
    t = t_(n)
    x += .25 * lp(noise(n), hi=3000, lo=300, slope=1) / 3 * np.clip((t - 3) / 6, 0, 1)
    x *= np.clip((L - t) / 2.5, 0, 1)
    return norm(x, .78)

# ---------------- Klänge ----------------
def c_success():
    x = np.zeros(int(.9 * SR))
    for i, m in enumerate([72, 76, 79, 84]):
        place(x, note(m, .45, 'sq', 3500, .002, .08, .3, .2, 0, .5), i * .07 * SR, loop=False)
    return norm(x, .75)

def c_failure():
    x = np.zeros(int(.9 * SR))
    for i, m in enumerate([55, 51]):
        place(x, note(m, .4, 'saw', 1200, .002, .1, .6, .15, .01, .6), i * .22 * SR, loop=False)
    return norm(x, .75)

def c_key():
    x = np.zeros(int(1.0 * SR))
    place(x, blip(1320, .08, 'sq', .3), 0, loop=False)
    for i, m in enumerate([88, 95]):
        place(x, note(m, .6, 'sin', 6000, .002, .2, .3, .35, 0, .6), (.1 + i * .12) * SR, loop=False)
    return norm(x, .7)

def c_monster():
    n = int(1.1 * SR); t = t_(n)
    fr = 90 * (1 + .3 * np.sin(2 * np.pi * 7 * t)) * np.exp(-t * .6)
    ph = np.cumsum(fr) / SR
    x = (2 * (ph % 1) - 1) * np.minimum(1, t / .02) * np.exp(-t * 2.2)
    g = lp(noise(n), hi=2500, lo=400) * np.exp(-t * 4) * (np.sin(2 * np.pi * 23 * t) > 0)
    return norm(lp(x, hi=1400) + .5 * g / np.std(g) * .3, .85)

def c_midnight():
    """Schichtwechsel: ein einzelner Zwei-Ton-Gong der Bordanlage (die App schlägt ihn dreimal)."""
    x = np.zeros(int(1.4 * SR))
    place(x, note(76, 1.2, 'sin', 5000, .003, .5, .2, .8, 0, .6) + note(88, 1.2, 'sin', 5000, .003, .3, .1, .8, 0, .15), 0, loop=False)
    place(x, note(72, 1.1, 'sin', 5000, .003, .5, .2, .8, 0, .5), .28 * SR, loop=False)
    return norm(x, .72)

def c_event():
    n = int(.9 * SR); t = t_(n)
    st = lp(noise(n), hi=4000, lo=500) * np.clip((.25 - t) / .25, 0, 1)
    x = .25 * st / np.std(st)
    for i in range(3):
        place(x, blip(1000, .07, 'sq', .35), (.3 + i * .12) * SR, loop=False)
    return norm(x, .65)

def c_doom():
    return norm(siren(.9, 600, 900, 1.1, .8), .65)

def c_boss():
    x = siren(3.2, 380, 760, .6, .8)
    n = len(x); t = t_(n)
    x += .6 * lp(osc(hz(28), n, 'saw', .01), hi=300) * np.minimum(1, t / .5) * np.clip((3.2 - t) / .6, 0, 1)
    return norm(x, .85)

def c_tick():
    return norm(blip(2400, .03, 'sq', 1) + .3 * hat(.03, 1), .45)

def c_tock():
    return norm(blip(1600, .03, 'sq', 1) + .3 * hat(.03, 1), .45)

MUSIC = {'music/kommandodeck.ogg': m_setup, 'music/bordzeit.ogg': m_game, 'music/rotalarm.ogg': m_boss,
         'music/entwarnung.ogg': m_victory, 'music/funkstille.ogg': m_defeat}
CUES = {'sounds/erfolg.ogg': c_success, 'sounds/fehlschlag.ogg': c_failure, 'sounds/sperrcode.ogg': c_key,
        'sounds/eindringling.ogg': c_monster, 'sounds/schichtgong.ogg': c_midnight, 'sounds/funkspruch.ogg': c_event,
        'sounds/alarm.ogg': c_doom, 'sounds/rotalarm.ogg': c_boss, 'sounds/relais-tick.ogg': c_tick, 'sounds/relais-tock.ogg': c_tock}

if __name__ == '__main__':
    only = sys.argv[1:]
    for name, fn in {**MUSIC, **CUES}.items():
        if only and not any(o in name for o in only): continue
        loop = name.startswith('music/') and fn not in (m_victory, m_defeat)
        write(name, fn(), loop=loop)
        print(name, os.path.getsize(os.path.join(OUT, name)))
