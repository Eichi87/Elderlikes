#!/usr/bin/env python3
"""Erzeugt Musik und Klänge für „Die Feste am Nebelpass“ (python3 tools/art/nebelpass/audio.py [namen…]).

Nutzt die Synthesebausteine aus ../sterne-sirenen/audio.py: Laute (gezupft), Flöte, Trommeln,
Hörner, Glocken. Schleifen sind nahtlos. Braucht ffmpeg (libvorbis)."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'sterne-sirenen'))
import audio as A
from audio import SR, t_, hz, lp, place, osc, note, noise, pad, norm, seq

A.OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sample-fantasy')
A.TMP = '/tmp/np-audio'
rng = np.random.default_rng(1312)

def lute(m, dur=1.6, amp=.5):
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    x = sum(np.sin(2 * np.pi * f0 * k * t + rng.random()) / k ** 1.4 * np.exp(-t * (2.2 + k * 1.1)) for k in range(1, 9))
    return amp * x * np.minimum(1, t / .003)

def flute(m, dur, amp=.3, vib=5.0):
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    ph = np.cumsum(f0 * (1 + .006 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t / .4))) / SR
    x = np.sin(2 * np.pi * ph) + .25 * np.sin(4 * np.pi * ph) + .08 * np.sin(6 * np.pi * ph)
    x += .06 * lp(noise(n), hi=4000, lo=800)
    e = np.minimum(1, t / .08) * np.clip((dur - t) / .2, 0, 1)
    return amp * x * e

def drum(amp=.7, low=70, dur=.5):
    n = int(dur * SR); t = t_(n)
    x = np.sin(2 * np.pi * (low * t + 40 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 7)
    x += .3 * lp(noise(n), hi=900) * np.exp(-t * 25)
    return amp * x

def horn(m, dur, amp=.5):
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    ph = np.cumsum(np.full(n, f0)) / SR
    x = sum(np.sin(2 * np.pi * k * ph) / k ** 1.1 for k in range(1, 10))
    e = np.minimum(1, t / .25) * np.clip((dur - t) / .5, 0, 1)
    return amp * lp(x, hi=1600) * e

def bell(m, dur=3.0, amp=.5):
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    x = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / (dur * d)) for r, a, d in ((1, 1, .5), (2.0, .5, .3), (2.76, .4, .25), (5.4, .2, .12), (.5, .4, .6)))
    return amp * x * np.minimum(1, t / .002)

def wind(n, amp=.15):
    x = lp(noise(n), hi=900, lo=150, slope=1)
    L = n / SR; t = t_(n)
    e = .6 + .4 * np.sin(2 * np.pi * t * round(L / 9) / L) ** 2
    return amp * x / np.std(x) * e * .3

D_MOLL = [62, 64, 65, 67, 69, 70, 72, 74]

def m_setup():
    """Burghof: Wind, ruhige Laute, Flötenmelodie in d-Moll."""
    bpm = 72; bar = 60 / bpm * 3; L = bar * 16; n = int(L * SR)
    x = wind(n, .12)
    x += pad(n, [[50, 57, 62], [46, 53, 58], [48, 55, 60], [45, 52, 57]], .14, 900, 3, 3, 'tri')
    prog = [50, 50, 46, 46, 48, 48, 45, 45]
    for b in range(16):
        r = prog[b % 8]
        for i, iv in enumerate((0, 7, 12, 15, 12, 7)):
            place(x, lute(r + 12 + iv, 1.4, .16), (b * bar + i * bar / 6) * SR)
    mel = [(0, 74, 1.5), (1.5, 72, .75), (2.25, 70, .75), (3, 69, 3), (6, 70, 1.5), (7.5, 69, .75), (8.25, 67, .75), (9, 65, 3),
           (12, 67, 1.5), (13.5, 69, 1.5), (15, 70, 1.5), (16.5, 72, 1.5), (18, 69, 6)]
    beat = 60 / bpm
    for rep in (0, 24):
        for tt, m, d in mel:
            place(x, flute(m, d * beat, .2), (rep + tt) * beat * SR)
    return norm(x, .78)

def m_game():
    """Wachfeuer: Laute im Sechsachteltakt, Rahmentrommel, Flöte zwischendurch."""
    bpm = 96; beat = 60 / bpm; bar = beat * 3; L = bar * 24; n = int(L * SR)
    x = wind(n, .07)
    prog = [50, 50, 48, 48, 46, 46, 45, 45]
    for b in range(24):
        r = prog[b % 8]
        for i, iv in enumerate((0, 12, 7, 15, 12, 7)):
            place(x, lute(r + iv, 1.0, .15), (b * bar + i * beat / 2) * SR)
        place(x, drum(.35, 80), b * bar * SR)
        place(x, drum(.15, 120, .25), (b * bar + beat * 2) * SR)
    x += pad(n, [[50, 57, 62], [48, 55, 60], [46, 53, 58], [45, 52, 57]] * 3, .1, 800, 1.5, 2, 'tri')
    mel = [(0, 69, 2), (2, 70, 1), (3, 72, 2), (5, 70, 1), (6, 69, 3), (9, 65, 3), (12, 67, 2), (14, 69, 1), (15, 70, 3), (18, 69, 6)]
    for rep in (24, 48):
        for tt, m, d in mel:
            place(x, flute(m, d * beat * .95, .17), (rep + tt) * beat * SR)
    return norm(x, .78)

def m_boss():
    """Schattenfürst: schwere Trommeln, Hornrufe, dröhnende Quinte."""
    bpm = 120; beat = 60 / bpm; bar = beat * 4; L = bar * 16; n = int(L * SR)
    x = np.zeros(n)
    Lr = n / SR
    for m in (38, 45):
        f = round(hz(m) * Lr) / Lr
        x += .25 * lp(osc(f, n, 'saw', .004), hi=500)
    for b in range(16):
        for i, a in ((0, .8), (1.5, .5), (2, .7), (3, .5), (3.5, .4)):
            place(x, drum(a, 60), (b * bar + i * beat) * SR)
    for b in (0, 4, 8, 12):
        place(x, horn(50 if b % 8 == 0 else 53, bar * 1.5, .35), b * bar * SR)
        place(x, horn(57, bar * .8, .25), (b * bar + bar * 2) * SR)
    return norm(np.tanh(x * 1.4), .82)

def m_victory():
    L = 11.0; n = int(L * SR); x = np.zeros(n)
    for i, m in enumerate([62, 66, 69, 74]):
        place(x, horn(m, 2.5, .35), i * .5 * SR, loop=False)
    place(x, pad(int(8 * SR), [[50, 57, 62, 66, 69]], .45, 1500, 1, 3, 'tri'), 2.0 * SR, loop=False)
    for i, m in enumerate([74, 76, 78, 81]):
        place(x, lute(m, 2.0, .3), (3.5 + i * .35) * SR, loop=False)
    place(x, bell(86, 4, .3), 5 * SR, loop=False)
    return norm(x, .8)

def m_defeat():
    L = 11.0; n = int(L * SR); x = wind(n, .2)
    for i, m in enumerate([69, 65, 62, 61, 62]):
        place(x, flute(m, 1.8, .25), i * 1.6 * SR, loop=False)
    place(x, bell(50, 6, .4), 7 * SR, loop=False)
    x *= np.clip((L - t_(n)) / 2, 0, 1)
    return norm(x, .78)

def c_success():
    x = np.zeros(int(1.0 * SR))
    for i, m in enumerate([74, 78, 81, 86]):
        place(x, lute(m, .8, .5), i * .07 * SR, loop=False)
    return norm(x, .75)

def c_failure():
    x = np.zeros(int(1.0 * SR))
    for i, m in enumerate([62, 61, 57]):
        place(x, lute(m, .7, .5), i * .16 * SR, loop=False)
    return norm(x, .7)

def c_key():
    x = np.zeros(int(2.0 * SR))
    place(x, bell(81, 1.8, .6) + bell(88, 1.8, .25), 0, loop=False)
    return norm(x, .7)

def c_monster():
    n = int(1.2 * SR); t = t_(n)
    fr = 70 * (1 + .25 * np.sin(2 * np.pi * 5 * t))
    ph = np.cumsum(fr) / SR
    x = lp((2 * (ph % 1) - 1), hi=900) * np.minimum(1, t / .05) * np.exp(-t * 1.8)
    x += .4 * lp(noise(n), hi=1200, lo=200) * np.exp(-t * 3) / 3
    return norm(x, .85)

def c_midnight():
    return norm(bell(55, 2.6, 1), .75)

def c_event():
    x = np.zeros(int(1.6 * SR))
    place(x, horn(62, .5, .5), 0, loop=False)
    place(x, horn(69, .9, .5), .45 * SR, loop=False)
    return norm(x, .65)

def c_doom():
    return norm(drum(1, 50, 1.0) + .3 * lp(noise(int(1.0 * SR)), hi=300) * np.exp(-t_(int(1.0 * SR)) * 3), .7)

def c_boss():
    x = np.zeros(int(3.5 * SR))
    place(x, horn(38, 3.2, .8), 0, loop=False)
    place(x, horn(45, 3.0, .5), .2 * SR, loop=False)
    for i in range(3): place(x, drum(.8, 55), i * .5 * SR, loop=False)
    return norm(x, .85)

MUSIC = {'music/burghof.ogg': m_setup, 'music/wachfeuer.ogg': m_game, 'music/schattenfuerst.ogg': m_boss,
         'music/morgenrot.ogg': m_victory, 'music/verlassene-feste.ogg': m_defeat}
CUES = {'sounds/gelungen.ogg': c_success, 'sounds/misslungen.ogg': c_failure, 'sounds/runenstein.ogg': c_key,
        'sounds/ungeheuer.ogg': c_monster, 'sounds/turmglocke.ogg': c_midnight, 'sounds/omen.ogg': c_event,
        'sounds/finsternis.ogg': c_doom, 'sounds/erwachen.ogg': c_boss}

if __name__ == '__main__':
    only = sys.argv[1:]
    for name, fn in {**MUSIC, **CUES}.items():
        if only and not any(o in name for o in only): continue
        loop = name.startswith('music/') and fn not in (m_victory, m_defeat)
        A.write(name, fn(), loop=loop)
        print(name, os.path.getsize(os.path.join(A.OUT, name)))
