#!/usr/bin/env python3
"""Erzeugt Musik und Klänge für „Funken & Fabelwesen“ (python3 tools/art/funken-fabelwesen/audio.py [namen…]).

Klangbild: Spieluhr/Celesta, gezupfte Harfe, Holzflöte, Pizzicato, im Endkampf Pauken und Hörner.
Nutzt die Synthesebausteine von ../sterne-sirenen/audio.py und ../nebelpass/audio.py.
Schleifen sind nahtlos. Rauschen (Wind) liegt immer deutlich unter der Melodie. Braucht ffmpeg (libvorbis)."""
import os, sys
import numpy as np
HERE = os.path.dirname(__file__)
sys.path.insert(0, os.path.join(HERE, '..', 'sterne-sirenen'))
import audio as A
from audio import SR, t_, hz, lp, place, osc, noise, pad, norm
sys.path.insert(0, os.path.join(HERE, '..', 'nebelpass'))
import importlib.util
_spec = importlib.util.spec_from_file_location('np_audio', os.path.join(HERE, '..', 'nebelpass', 'audio.py'))
NP = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(NP)
lute, flute, drum, horn, bell, wind = NP.lute, NP.flute, NP.drum, NP.horn, NP.bell, NP.wind

A.OUT = os.path.join(HERE, '..', '..', '..', 'packs', 'funken-fabelwesen')
A.TMP = '/tmp/ff-audio'
rng = np.random.default_rng(2412)

def celesta(m, dur=1.4, amp=.4):
    """Spieluhr/Celesta: reiner Ton mit hellem Anschlag, schnell abklingend."""
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    x = (np.sin(2 * np.pi * f0 * t) * np.exp(-t * 2.4) + .35 * np.sin(2 * np.pi * f0 * 4 * t) * np.exp(-t * 9)
         + .12 * np.sin(2 * np.pi * f0 * 2.01 * t) * np.exp(-t * 5))
    return amp * x * np.minimum(1, t / .002)

def harp(m, dur=2.2, amp=.4):
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    x = sum(np.sin(2 * np.pi * f0 * k * t + rng.random()) / k ** 1.8 * np.exp(-t * (1.2 + k * .8)) for k in range(1, 7))
    return amp * x * np.minimum(1, t / .004)

def pizz(m, amp=.4):
    n = int(.5 * SR); t = t_(n); f0 = hz(m)
    x = sum(np.sin(2 * np.pi * f0 * k * t) / k ** 1.2 * np.exp(-t * (9 + k * 3)) for k in range(1, 6))
    return amp * x * np.minimum(1, t / .003)

def woodtick(f=1800, amp=.6):
    n = int(.12 * SR); t = t_(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 90) + .5 * lp(noise(n), hi=5000, lo=1200) * np.exp(-t * 120)
    return amp * x

F_DUR = [65, 67, 69, 70, 72, 74, 76, 77]

def m_setup():
    """Akademiehof: Spieluhr-Walzer in F-Dur über Harfenbässen, leiser Wind."""
    bpm = 84; beat = 60 / bpm; bar = beat * 3; L = bar * 16; n = int(L * SR)
    x = wind(n, .05)
    prog = [41, 46, 48, 41, 38, 46, 48, 41]          # F B C F d B C F
    chords = {41: (0, 4, 7), 46: (0, 4, 7), 48: (0, 4, 7), 38: (0, 3, 7)}
    for b in range(16):
        r = prog[b % 8]
        place(x, harp(r, 2.4, .28), b * bar * SR)
        for i in (1, 2):
            for iv in chords[r][1:]:
                place(x, harp(r + 12 + iv, 1.0, .1), (b * bar + i * beat) * SR)
    x += pad(n, [[53, 57, 60], [58, 62, 65], [60, 64, 67], [53, 57, 60], [50, 53, 57], [58, 62, 65], [60, 64, 67], [53, 57, 60]] * 2, .06, 900, 1.5, 2, 'tri')
    mel = [(0, 77, 1), (1, 76, 1), (2, 77, 1), (3, 81, 2), (5, 79, 1), (6, 77, 2), (8, 74, 1), (9, 76, 3),
           (12, 72, 1), (13, 74, 1), (14, 76, 1), (15, 77, 2), (17, 74, 1), (18, 72, 3), (21, 69, 3)]
    for rep in (0, 24):
        for tt, m, d in mel:
            place(x, celesta(m, max(1.2, d * beat * 1.4), .22), (rep + tt) * beat * SR)
    return norm(x, .78)

def m_game():
    """Unterricht im Schatten: verspieltes d-Moll, Pizzicato, Flöte, Harfe."""
    bpm = 104; beat = 60 / bpm; bar = beat * 4; L = bar * 16; n = int(L * SR)
    x = wind(n, .035)
    prog = [38, 38, 46, 46, 43, 43, 45, 45]           # d d B B g g A A
    for b in range(16):
        r = prog[b % 8]
        third = 4 if r in (46, 45) else 3
        for i, iv in enumerate((0, 7, 12, 7, third + 12, 7, 12, 7)):
            place(x, pizz(r + iv, .2 if i % 2 == 0 else .13), (b * bar + i * beat / 2) * SR)
        place(x, drum(.12, 110, .2), b * bar * SR)
    x += pad(n, [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]] * 4, .06, 800, 1.5, 2, 'tri')
    mel = [(0, 74, 1), (1, 76, 1), (2, 77, 1.5), (3.5, 76, .5), (4, 74, 2), (6, 69, 2),
           (8, 70, 1), (9, 72, 1), (10, 74, 1.5), (11.5, 72, .5), (12, 70, 2), (14, 67, 2),
           (16, 69, 1), (17, 70, 1), (18, 72, 2), (20, 74, 1), (21, 73, 1), (22, 69, 4)]
    for rep in (0, 32):
        for tt, m, d in mel:
            place(x, flute(m, d * beat * .95, .16), (rep + tt) * beat * SR)
    for i in range(16):
        if i % 4 == 3:
            place(x, celesta(86 + (i % 3) * 2, 1.0, .1), (i * bar + beat * 3.5) * SR)
    return norm(x, .78)

def m_boss():
    """Urgewalt: Pauken, tiefe Hörner, drängendes Ostinato in d-Moll."""
    bpm = 126; beat = 60 / bpm; bar = beat * 4; L = bar * 16; n = int(L * SR)
    x = np.zeros(n)
    Lr = n / SR
    for m in (38, 45):
        f = round(hz(m) * Lr) / Lr
        x += .16 * lp(osc(f, n, 'saw', .004), hi=450)
    ost = [62, 65, 69, 65, 62, 65, 70, 65]
    for b in range(16):
        for i in range(8):
            place(x, pizz(ost[i] - (2 if (b // 4) % 2 else 0), .16), (b * bar + i * beat / 2) * SR)
        for i, a in ((0, .8), (1.5, .45), (2, .7), (3, .45), (3.5, .35)):
            place(x, drum(a, 58), (b * bar + i * beat) * SR)
    for b in (0, 4, 8, 12):
        place(x, horn(50 if b % 8 == 0 else 48, bar * 1.6, .32), b * bar * SR)
        place(x, horn(57, bar * .9, .24), (b * bar + bar * 2) * SR)
    return norm(np.tanh(x * 1.3), .82)

def m_victory():
    L = 11.0; n = int(L * SR); x = np.zeros(n)
    for i, m in enumerate([65, 69, 72, 77]):
        place(x, horn(m, 2.4, .3), i * .45 * SR, loop=False)
    place(x, pad(int(8 * SR), [[53, 60, 65, 69, 72]], .4, 1500, 1, 3, 'tri'), 2.0 * SR, loop=False)
    for i, m in enumerate([77, 81, 84, 89, 84, 89, 93]):
        place(x, celesta(m, 1.6, .28), (3.2 + i * .22) * SR, loop=False)
    for i, m in enumerate([53, 57, 60, 65, 69, 72, 77]):
        place(x, harp(m, 2.5, .22), (5 + i * .12) * SR, loop=False)
    place(x, bell(89, 4, .22), 6.4 * SR, loop=False)
    return norm(x, .8)

def m_defeat():
    L = 11.0; n = int(L * SR); x = wind(n, .1)
    for i, m in enumerate([77, 76, 74, 72, 69, 70, 69]):
        place(x, celesta(m, 2.0, .3 - i * .02), (i * 1.05) * SR, loop=False)
    place(x, harp(38, 4, .3), 7.4 * SR, loop=False)
    place(x, bell(50, 5, .25), 7.6 * SR, loop=False)
    x *= np.clip((L - t_(n)) / 2, 0, 1)
    return norm(x, .78)

def c_success():
    x = np.zeros(int(1.2 * SR))
    for i, m in enumerate([77, 81, 84, 89]):
        place(x, celesta(m, .9, .5), i * .06 * SR, loop=False)
    return norm(x, .75)

def c_failure():
    x = np.zeros(int(1.0 * SR))
    for i, m in enumerate([62, 61, 57]):
        place(x, pizz(m, .6), i * .15 * SR, loop=False)
    return norm(x, .7)

def c_key():
    x = np.zeros(int(2.0 * SR))
    place(x, bell(84, 1.8, .5) + bell(91, 1.8, .2), 0, loop=False)
    for i, m in enumerate([96, 100, 103]):
        place(x, celesta(m, .8, .2), (.15 + i * .05) * SR, loop=False)
    return norm(x, .7)

def c_monster():
    """Tierwesen: Fauchen mit tiefem Knurren."""
    n = int(1.1 * SR); t = t_(n)
    fr = 85 * (1 + .3 * np.sin(2 * np.pi * 7 * t))
    ph = np.cumsum(fr) / SR
    x = .6 * lp((2 * (ph % 1) - 1), hi=700) * np.minimum(1, t / .04) * np.exp(-t * 2.2)
    x += lp(noise(n), hi=5000, lo=1500) * np.minimum(1, t / .08) * np.exp(-t * 3.5) * .5
    return norm(x, .82)

def c_midnight():
    x = bell(53, 2.6, 1); place(x, .3 * bell(65, 2.0, 1), 0, loop=False); return norm(x, .75)

def c_event():
    """Aushang: Papier und zwei Harfentöne."""
    x = np.zeros(int(1.4 * SR))
    place(x, .25 * lp(noise(int(.15 * SR)), hi=6000, lo=2000) * np.exp(-t_(int(.15 * SR)) * 30), 0, loop=False)
    place(x, harp(69, 1.2, .5), .08 * SR, loop=False)
    place(x, harp(74, 1.2, .5), .3 * SR, loop=False)
    return norm(x, .65)

def c_doom():
    n = int(1.2 * SR)
    x = drum(1, 48, 1.2) + .25 * lp(noise(n), hi=260) * np.exp(-t_(n) * 3)
    place(x, horn(41, .9, .25), .05 * SR, loop=False)
    return norm(x, .7)

def c_boss():
    x = np.zeros(int(3.5 * SR))
    place(x, horn(38, 3.2, .8), 0, loop=False)
    place(x, horn(45, 3.0, .5), .2 * SR, loop=False)
    for i in range(4): place(x, drum(.8, 52), i * .4 * SR, loop=False)
    return norm(x, .85)

def c_tick(): return norm(woodtick(1900), .5)
def c_tock(): return norm(woodtick(1350), .5)

MUSIC = {'music/akademiehof.ogg': m_setup, 'music/unterricht.ogg': m_game, 'music/urgewalt.ogg': m_boss,
         'music/schneefall.ogg': m_victory, 'music/leere-gehege.ogg': m_defeat}
CUES = {'sounds/gelungen.ogg': c_success, 'sounds/misslungen.ogg': c_failure, 'sounds/mondsiegel.ogg': c_key,
        'sounds/tierwesen.ogg': c_monster, 'sounds/turmuhr.ogg': c_midnight, 'sounds/aushang.ogg': c_event,
        'sounds/unruhe.ogg': c_doom, 'sounds/erwachen.ogg': c_boss, 'sounds/tick.ogg': c_tick, 'sounds/tock.ogg': c_tock}

if __name__ == '__main__':
    only = sys.argv[1:]
    for name, fn in {**MUSIC, **CUES}.items():
        if only and not any(o in name for o in only): continue
        loop = name.startswith('music/') and fn not in (m_victory, m_defeat)
        A.write(name, fn(), loop=loop)
        print(name, os.path.getsize(os.path.join(A.OUT, name)))
