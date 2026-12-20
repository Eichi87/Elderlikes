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

def reverb(x, secs=3.2, wet=.38, loop=True, hi=5000, seed=7):
    """Raumhall per Faltung mit abklingendem Rauschen. Bei Schleifen zirkulär, damit der Übergang nahtlos bleibt."""
    r = np.random.default_rng(seed)
    m = int(secs * SR); t = t_(m)
    ir = r.standard_normal(m) * np.exp(-t * 6.9 / secs) * np.minimum(1, t / .02)
    ir = lp(ir, hi=hi, lo=120)
    ir /= np.sqrt(np.sum(ir ** 2))
    if loop:
        n = len(x); h = np.zeros(n); h[:min(m, n)] = ir[:n]
        y = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), n)
    else:
        n = len(x) + m
        y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]
    y = y / (np.std(y) + 1e-9) * np.std(x)
    return (1 - wet) * x + wet * y * 1.4

def strings(n, chords, amp=.2, hi=1100, att=3.0, rel=3.5):
    """Weiche Streicherfläche: leicht verstimmte Sägezähne, stark gefiltert, langsamer Einsatz."""
    return pad(n, chords, amp, hi, att, rel, 'saw')

def glass(m, dur=3.0, amp=.2):
    """Glasharfe: reiner Ton mit sanftem Einschwingen und Schweben."""
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    x = np.sin(2 * np.pi * f0 * t) + .25 * np.sin(2 * np.pi * f0 * 2.003 * t) + .08 * np.sin(2 * np.pi * f0 * 3 * t)
    x *= 1 + .15 * np.sin(2 * np.pi * 4.5 * t)
    e = np.minimum(1, t / .25) * np.exp(-t * 1.1)
    return amp * x * e

def arp(x, start, notes, step, fn):
    for i, m in enumerate(notes):
        place(x, fn(m), (start + i * step) * SR)

# F-lydisch (mit H statt B) klingt schwebend und „magisch“.
SETUP_CH = [[41, 53, 57, 60, 64], [43, 55, 59, 62, 65], [40, 52, 55, 59, 62], [45, 52, 57, 60, 64],
            [41, 53, 57, 60, 64], [43, 55, 59, 62, 67], [38, 50, 57, 60, 64], [43, 55, 59, 62, 65]]

def m_setup():
    """Akademiehof: ruhiger Dreiertakt in F-lydisch, Streicherfläche, Harfenwellen, Spieluhr und Glas."""
    bpm = 60; beat = 60 / bpm; bar = beat * 3; L = bar * 16; n = int(L * SR)
    x = wind(n, .025)
    x += strings(n, [[c[0] + 12] + c[2:] for c in SETUP_CH] * 2, .16, 1000, 3.5, 4)
    for b in range(16):
        c = SETUP_CH[b % 8]
        place(x, harp(c[0], 3.5, .2), b * bar * SR)
        arp(x, b * bar + beat * .5, [c[1] + 12, c[2] + 12, c[3] + 12, c[4] + 12, c[3] + 24], beat * .5, lambda m: harp(m, 2.6, .07))
    mel = [(0, 81, 2), (2, 79, 1), (3, 76, 3), (6, 83, 2), (8, 81, 1), (9, 79, 3), (12, 76, 2), (14, 77, 1), (15, 79, 3),
           (18, 81, 2), (20, 83, 1), (21, 84, 3)]
    for rep in (0, 24):
        for tt, m, d in mel:
            place(x, celesta(m, 2.2, .13), (rep + tt) * beat * SR)
            if d >= 3: place(x, glass(m + 12, 3.0, .05), (rep + tt + .02) * beat * SR)
    return norm(reverb(x, 3.5, .42), .78)

GAME_CH = [[38, 50, 57, 60, 64], [46, 53, 57, 62, 65], [43, 55, 58, 62, 65], [45, 52, 57, 61, 64],
           [38, 50, 57, 60, 65], [46, 53, 58, 62, 69], [41, 53, 57, 60, 64], [45, 52, 55, 61, 64]]

def m_game():
    """Wispertal bei Nacht: langsame Harfenwellen in d-Moll, weiche Streicher, Holzflöte, Glasglitzern. Kein Schlagwerk."""
    bpm = 66; beat = 60 / bpm; bar = beat * 4; L = bar * 16; n = int(L * SR)
    x = wind(n, .02)
    x += strings(n, [[c[0] + 12] + c[2:] for c in GAME_CH] * 2, .15, 900, 3.5, 4)
    for b in range(16):
        c = GAME_CH[b % 8]
        place(x, harp(c[0], 4.0, .2), b * bar * SR)
        up = [c[1], c[2], c[3], c[4], c[3] + 12, c[4] + 12, c[3] + 12, c[4]]
        arp(x, b * bar, [m + 12 for m in up], beat / 2, lambda m: harp(m, 2.4, .055))
    mel = [(0, 74, 3), (3, 72, 1), (4, 69, 4), (8, 70, 2), (10, 72, 2), (12, 74, 4),
           (16, 77, 3), (19, 76, 1), (20, 74, 4), (24, 73, 2), (26, 76, 2), (28, 69, 4)]
    for tt, m, d in mel:
        place(x, glass(m + 12, max(2.4, d * beat), .045), tt * beat * SR)
        place(x, flute(m, d * beat * .98, .055, 4.5), (32 + tt) * beat * SR)
    for i, (b, m) in enumerate(((1, 86), (3, 88), (6, 84), (9, 89), (11, 86), (14, 81))):
        place(x, glass(m, 3.0, .06), (b * bar + beat * 2.5) * SR)
        place(x, celesta(m + 7, 1.6, .05), (b * bar + beat * 3) * SR)
    return norm(reverb(x, 3.8, .45), .76)

def m_boss():
    """Urgewalt: tiefe Pauken und Hörner über dunkler Streicherfläche, gedämpftes Harfen-Ostinato."""
    bpm = 100; beat = 60 / bpm; bar = beat * 4; L = bar * 16; n = int(L * SR)
    x = strings(n, [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 51, 55], [37, 49, 52, 57]] * 4, .2, 700, 2, 2.5)
    ost = [62, 65, 69, 65, 62, 65, 70, 65]
    for b in range(16):
        for i in range(8):
            place(x, harp(ost[i] - (2 if (b // 4) % 2 else 0), 1.2, .07), (b * bar + i * beat / 2) * SR)
        for i, a in ((0, .6), (2, .45), (2.5, .3), (3, .4)):
            place(x, drum(a, 55), (b * bar + i * beat) * SR)
    for b in (0, 4, 8, 12):
        place(x, horn(50 if b % 8 == 0 else 48, bar * 1.8, .26), b * bar * SR)
        place(x, horn(57, bar * 1.0, .18), (b * bar + bar * 2) * SR)
    return norm(reverb(x, 2.8, .32), .8)

def m_victory():
    L = 12.0; n = int(L * SR); x = np.zeros(n)
    place(x, strings(int(10 * SR), [[53, 60, 65, 69, 72]], .3, 1400, 2, 3), .5 * SR, loop=False)
    for i, m in enumerate([65, 69, 72, 77, 81, 84, 89]):
        place(x, harp(m, 3, .18), (.3 + i * .16) * SR, loop=False)
    for i, m in enumerate([84, 83, 81, 84, 89]):
        place(x, celesta(m, 2.2, .2), (2.4 + i * .5) * SR, loop=False)
    place(x, glass(89, 4, .1), 5.0 * SR, loop=False)
    return norm(reverb(x, 3.5, .4, loop=False) * np.clip((L - t_(n)) / 2.5, 0, 1), .8)

def m_defeat():
    L = 12.0; n = int(L * SR); x = wind(n, .06)
    place(x, strings(int(9 * SR), [[50, 57, 62, 65]], .22, 800, 2, 3), 0, loop=False)
    for i, m in enumerate([77, 76, 74, 72, 69, 70, 69]):
        place(x, celesta(m, 2.4, .2 - i * .012), (.4 + i * 1.0) * SR, loop=False)
    place(x, harp(38, 5, .25), 7.4 * SR, loop=False)
    x = reverb(x, 3.5, .45, loop=False)
    x *= np.clip((L - t_(n)) / 2.5, 0, 1)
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

def towerbell(m, dur=2.4, amp=1.0):
    """Kirchturmglocke: Unterton, Prime, kleine Terz, Quinte, Oktave (Nominal) und hohe Teiltöne,
    die oberen klingen schneller ab. Grundton in einer Lage, die auch Handylautsprecher wiedergeben."""
    n = int(dur * SR); t = t_(n); f0 = hz(m)
    parts = ((.5, .35, .9), (1, 1, .7), (1.2, .45, .45), (1.5, .3, .35), (2, .6, .3), (2.5, .2, .18), (3, .15, .12), (4.2, .08, .08))
    x = sum(a * np.sin(2 * np.pi * f0 * r * t + .3 * r) * np.exp(-t / (dur * d)) for r, a, d in parts)
    strike = lp(noise(n), hi=6000, lo=1500) * np.exp(-t * 60) * .25
    return amp * (x + strike) * np.minimum(1, t / .003)

def c_midnight():
    """Geisterstunde: ein Schlag der Turmuhr (die App spielt ihn dreimal), mit leisem Glasschimmer."""
    x = towerbell(64, 2.4)
    place(x, glass(88, 1.8, .12), .05 * SR, loop=False)
    return norm(reverb(x, 2.2, .3, loop=False), .8)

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
