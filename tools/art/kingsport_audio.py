"""Erzeugt Musik und Klänge für packs/kingsport (python3 tools/art/kingsport_audio.py).

Alles synthetisch mit numpy; Schleifen sind nahtlos, weil jedes Element zyklisch
(modulo Stücklänge) in den Puffer geschrieben und im Frequenzraum gefiltert wird.
Braucht ffmpeg (libvorbis).
"""
import os, subprocess, sys
import numpy as np

SR = 32000
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'packs', 'kingsport')
TMP = '/tmp/ks-audio'
rng = np.random.default_rng(1926)

def t_(n):
    return np.arange(n) / SR

def hz(note):
    """MIDI-Nummer -> Hz"""
    return 440.0 * 2 ** ((note - 69) / 12)

def fft_filter(x, lo=None, hi=None, slope=2):
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(fr)
    if hi: g *= 1 / (1 + (fr / hi) ** (2 * slope))
    if lo: g *= 1 / (1 + (lo / np.maximum(fr, 1e-3)) ** (2 * slope))
    return np.fft.irfft(X * g, len(x))

def place(buf, sig, start, loop=True):
    n = len(buf)
    idx = (np.arange(len(sig)) + int(start))
    if loop:
        np.add.at(buf, idx % n, sig)
    else:
        m = idx < n
        buf[idx[m]] += sig[m]

def env(n, a=.01, r=.5, curve=3):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    rel = np.exp(-t / max(r, 1e-4) * 1.0) if curve else 1
    return e * rel

def saw(f, n, detune=0.0, phase=0):
    t = t_(n)
    out = np.zeros(n)
    for d in (-detune, 0, detune):
        ph = (t * f * (1 + d) + phase + rng.random()) % 1
        out += 2 * ph - 1
    return out / 3

def sine(f, n, phase=0):
    return np.sin(2 * np.pi * f * t_(n) + phase)

def bell(f, dur=4.0, amp=1.0, bright=1.0):
    """Glocke mit unharmonischen Teiltönen."""
    n = int(dur * SR)
    partials = [(0.5, .6, 1.4), (1, 1, 1), (1.19, .5, .7), (1.56, .45, .55), (2.0, .35, .5), (2.51, .25 * bright, .35), (3.01, .15 * bright, .25), (4.07, .1 * bright, .18)]
    out = np.zeros(n)
    for ratio, a, decay in partials:
        out += a * sine(f * ratio, n, rng.random() * 6) * np.exp(-t_(n) / (dur * decay * .45))
    out *= np.minimum(1, t_(n) / .003)
    return amp * out / 2.5

def horn(f, dur, amp=1.0, bend=0.0):
    """Nebelhorn: tiefer, rauer Ton mit weichem Einsatz."""
    n = int(dur * SR)
    t = t_(n)
    fr = f * (1 + bend * np.minimum(1, t / dur))
    ph = np.cumsum(fr) / SR
    x = np.zeros(n)
    for k in range(1, 14):
        x += np.sin(2 * np.pi * k * ph) / k ** 1.25
    x += .4 * np.sign(np.sin(2 * np.pi * ph)) * .3
    e = np.minimum(1, t / .5) * np.minimum(1, (dur - t) / .9)
    return amp * fft_filter(x, hi=700, slope=1) * e * .5

def noise(n):
    return rng.standard_normal(n)

def waves(n, period=7.0, amp=.25, hi=900):
    """Brandung: gefiltertes Rauschen mit Wellen-Hüllkurve (zyklisch).

    Rauschen ist breitbandig und wirkt viel lauter als sein Pegel: in der Musik
    nur als leiser, dunkler Hintergrund (amp ≤ .11, hi ≤ 650; Daniel 0.35.1:
    „Meeresrauschen viel zu laut, Musik hört man nicht“)."""
    x = fft_filter(noise(n), lo=80, hi=hi, slope=1)
    t = t_(n)
    cycles = max(1, round(n / SR / period))
    ph = (t / (n / SR) * cycles) % 1
    e = (np.sin(np.pi * ph) ** 3) * .8 + .2
    e2 = (np.sin(np.pi * ((ph + .37) % 1)) ** 4) * .5
    return amp * x / np.std(x) * (e + e2) * .5

def drone(n, notes, amp=.2, hi=500, beat=.07):
    out = np.zeros(n)
    L = n / SR
    for note in notes:
        f = hz(note)
        # Frequenz so runden, dass die Schleife nahtlos ist
        f = round(f * L) / L
        out += saw(f, n, detune=0) * .6 + sine(f / 2, n) * .5
    out = fft_filter(out, hi=hi, slope=2)
    t = t_(n)
    lfo = 1 + .25 * np.sin(2 * np.pi * t * round(beat * L) / L)
    return amp * out / (np.max(np.abs(out)) + 1e-9) * lfo

def pad(n, chords, amp=.2, hi=1200, att=2.5, rel=3.0):
    """Akkordfolge, jeder Akkord gleich lang, zyklisch weich überblendet."""
    out = np.zeros(n)
    seg = n // len(chords)
    for i, ch in enumerate(chords):
        m = seg + int(rel * SR)
        tt = t_(m)
        e = np.minimum(1, tt / att) * np.minimum(1, np.maximum(0, (m / SR - tt)) / rel)
        x = np.zeros(m)
        for note in ch:
            x += saw(hz(note), m, detune=.004) + .5 * sine(hz(note), m)
        place(out, x * e, i * seg)
    out = fft_filter(out, hi=hi, slope=2)
    return amp * out / (np.max(np.abs(out)) + 1e-9)

def pluck(f, dur=2.5):
    n = int(dur * SR)
    t = t_(n)
    x = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t * (1.2 + k * .8)) for k in range(1, 8))
    return x * np.minimum(1, t / .004)

def heartbeat(n, bpm, amp=.5, start=0):
    out = np.zeros(n)
    step = 60 / bpm
    L = n / SR
    beats = int(round(L / step))
    step = L / beats
    for i in range(beats):
        for off, a in ((0, 1), (.22, .7)):
            m = int(.35 * SR)
            tt = t_(m)
            th = np.sin(2 * np.pi * (48 * tt - 30 * tt * tt)) * np.exp(-tt * 14) * a
            place(out, th, (i * step + off + start) * SR)
    return amp * fft_filter(out, hi=180)

def norm(x, peak=.85):
    return x / (np.max(np.abs(x)) + 1e-9) * peak

def write(name, x, loop=False, q=3):
    os.makedirs(TMP, exist_ok=True)
    wav = os.path.join(TMP, os.path.basename(name).replace('.ogg', '.wav'))
    import wave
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
    return wav

# ---------------- Musik ----------------
def m_setup():
    L = 48.0; n = int(L * SR)
    x = drone(n, [38, 45], .22, 380, .06)          # D1/A1
    x += waves(n, 8.0, .11, 650)
    for i, tt in enumerate((3.0, 19.0, 35.0)):     # Boje
        place(x, bell(hz(62), 6.0, .22, .6), tt * SR)
    mel = [(6, 62), (8.5, 63), (11, 65), (14, 62), (22, 57), (24.5, 58), (27, 62), (38, 65), (40, 63), (42.5, 62)]
    for tt, note in mel:
        place(x, pluck(hz(note), 3.0) * .16, tt * SR)
    x += pad(n, [[50, 57, 62], [51, 58, 62], [50, 57, 60], [46, 53, 62]], .1, 900, 4, 5)
    return norm(x, .8)

def m_game():
    L = 64.0; n = int(L * SR)
    x = drone(n, [38, 45, 50], .2, 420, .05)
    x += waves(n, 8.0, .07, 600)
    x += pad(n, [[50, 53, 57], [51, 55, 58], [49, 53, 56], [50, 53, 57, 60], [46, 50, 53], [51, 55, 58], [44, 51, 56], [49, 52, 56]], .16, 1100, 3, 4)
    x += heartbeat(n, 56, .22)
    for tt in (14.0, 46.0):
        place(x, horn(hz(33), 4.5, .35, -.03), tt * SR)
    mel = [(2, 74), (3.2, 75), (5, 72), (18, 69), (19.5, 70), (21, 67), (34, 74), (35.2, 75), (36.4, 77), (38, 75), (50, 70), (51.5, 69), (53, 63)]
    for tt, note in mel:
        place(x, pluck(hz(note), 3.5) * .13, tt * SR)
    for tt in (28.0, 60.0):
        place(x, bell(hz(57), 5.0, .14, .5), tt * SR)
    return norm(x, .8)

def m_boss():
    L = 40.0; n = int(L * SR)
    x = drone(n, [26, 33, 39], .26, 300, .5)       # sehr tief, mit Tritonus-Färbung
    x += heartbeat(n, 84, .55)
    x += pad(n, [[50, 51, 57], [49, 50, 56], [51, 52, 58], [48, 49, 55]], .2, 1500, 1.5, 2)
    x += waves(n, 5.0, .07, 800)
    for tt in (0.0, 10.0, 20.0, 30.0):
        place(x, horn(hz(28 + (tt % 20 == 0) * 1), 5.5, .45, -.06), tt * SR)
    # Chor-artige Vokale: gefilterte Sägezähne mit Formantbändern
    chor = np.zeros(n)
    for note in (62, 63, 69):
        s_ = saw(hz(note), n, .006)
        chor += fft_filter(s_, lo=500, hi=900, slope=2) + .6 * fft_filter(s_, lo=1000, hi=1300, slope=2)
    t = t_(n)
    chor *= .5 + .5 * np.sin(2 * np.pi * t * 2 / L) ** 2
    x += .25 * norm(chor)
    return norm(x, .85)

def m_victory():
    L = 16.0; n = int(L * SR)
    x = np.zeros(n)
    t = t_(n)
    ch = [50, 57, 62, 66, 69, 76]
    for i, note in enumerate(ch):
        s_ = (saw(hz(note), n, .003) * .4 + sine(hz(note), n)) * np.minimum(1, t / (2 + i * .4)) * np.exp(-np.maximum(0, t - 9) / 3)
        x += s_
    x = fft_filter(x, hi=2200)
    x = norm(x, .5)
    for i, (tt, note) in enumerate(((1.0, 74), (2.2, 78), (3.4, 81), (5.0, 86))):
        place(x, bell(hz(note), 6.0, .25, .8), tt * SR, loop=False)
    x += waves(n, 8, .05, 800) * np.exp(-t / 10)
    return norm(x, .8)

def m_defeat():
    L = 16.0; n = int(L * SR)
    t = t_(n)
    x = np.zeros(n)
    f = hz(38) * (1 - .25 * np.minimum(1, t / 12))
    ph = np.cumsum(f) / SR
    for k in range(1, 9):
        x += np.sin(2 * np.pi * k * ph * (1 + .003 * k)) / k
    x = fft_filter(x, hi=600) * np.minimum(1, t / 1.5) * np.exp(-np.maximum(0, t - 10) / 2.5)
    x = norm(x, .5)
    place(x, horn(hz(26), 7.0, .7, -.1), 2.0 * SR, loop=False)
    for tt, note in ((.5, 62), (3.5, 61), (6.5, 58), (9.5, 57)):
        place(x, bell(hz(note), 5.0, .2, .5), tt * SR, loop=False)
    x += waves(n, 6, .1, 600) * np.minimum(1, t / 8)
    return norm(x, .8)

# ---------------- Klänge ----------------
def c_key():
    x = bell(hz(81), 2.6, .7, 1.2) + bell(hz(88), 2.6, .5, 1.2)
    n = len(x); t = t_(n)
    x += .25 * sine(hz(93), n) * np.exp(-t * 3) * np.minimum(1, t / .2)
    return norm(x, .8)

def c_midnight():
    x = np.zeros(int(4.5 * SR))
    for i in range(3):
        place(x, bell(hz(55), 3.2, .8, .7)[: len(x)], i * .9 * SR, loop=False)
    return norm(x, .85)

def c_monster():
    dur = 1.2; n = int(dur * SR); t = t_(n)
    f = 70 + 25 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 2)
    ph = np.cumsum(f) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * .5 + np.sin(2 * np.pi * ph * 1.5)
    x += 1.5 * fft_filter(noise(n), lo=200, hi=900) * (1 + np.sin(2 * np.pi * 23 * t))
    x = fft_filter(x, hi=1200) * np.minimum(1, t / .08) * np.exp(-t * 2.2)
    bub = np.zeros(n)
    for i in range(8):
        m = int(.08 * SR); tt = t_(m)
        fb = rng.uniform(300, 700)
        place(bub, np.sin(2 * np.pi * fb * (1 + 3 * tt) * tt) * np.exp(-tt * 40), rng.uniform(.3, 1.0) * SR, loop=False)
    return norm(x + .4 * bub, .85)

def c_success():
    x = np.zeros(int(1.8 * SR))
    for i, note in enumerate((69, 74, 81)):
        place(x, bell(hz(note), 1.6, .5, 1.0)[: int(1.6 * SR)], i * .11 * SR, loop=False)
    return norm(x, .75)

def c_failure():
    dur = 1.6; n = int(dur * SR); t = t_(n)
    x = sum(saw(hz(nn), n, .01) for nn in (38, 39, 44))
    x = fft_filter(x, hi=500) * np.minimum(1, t / .05) * np.exp(-t * 1.8)
    x += .6 * fft_filter(noise(n), hi=300) * np.exp(-t * 6)
    return norm(x, .8)

def c_doom():
    dur = 2.2; n = int(dur * SR); t = t_(n)
    w = fft_filter(noise(n), lo=60, hi=700) * np.sin(np.pi * np.minimum(1, t / dur)) ** 2
    lo = sine(hz(31), n) * np.minimum(1, t / .3) * np.exp(-t * 1.2)
    return norm(w * .6 + lo, .8)

def c_boss():
    x = horn(hz(26), 4.0, 1.0, -.08)
    n = len(x); t = t_(n)
    x += .5 * fft_filter(noise(n), lo=40, hi=400) * np.minimum(1, t / 1.0) * np.exp(-np.maximum(0, t - 2.5))
    return norm(x, .9)

def c_event():
    x = bell(hz(57), 2.2, .5, .6)
    x += .3 * pluck(hz(63), 2.2)[: len(x)]
    return norm(x, .7)

MUSIC = {'music/hafen.ogg': m_setup, 'music/flut.ogg': m_game, 'music/erwachen.ogg': m_boss, 'music/morgengrauen.ogg': m_victory, 'music/versunken.ogg': m_defeat}
CUES = {'sounds/bannsiegel.ogg': c_key, 'sounds/hafenglocke.ogg': c_midnight, 'sounds/kreatur.ogg': c_monster, 'sounds/geschafft.ogg': c_success,
        'sounds/gescheitert.ogg': c_failure, 'sounds/flut.ogg': c_doom, 'sounds/erwachen.ogg': c_boss, 'sounds/nachricht.ogg': c_event}

if __name__ == '__main__':
    only = sys.argv[1:]
    for name, fn in {**MUSIC, **CUES}.items():
        if only and not any(o in name for o in only): continue
        loop = name.startswith('music/') and fn not in (m_victory, m_defeat)
        write(name, fn(), loop=loop)
        print(name, os.path.getsize(os.path.join(OUT, name)))
