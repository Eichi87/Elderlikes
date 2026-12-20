#!/usr/bin/env python3
"""Erzeugt alle Bilder für packs/funken-fabelwesen (python3 tools/art/funken-fabelwesen/art.py [ids…]).

Schreibt zusätzlich die Kartenzuordnung nach visuals.json (cards)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from magilib import *

PACK = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'funken-fabelwesen')
OUT = os.path.join(PACK, 'images')
AW, AH, EW, EH, BW, BH, SQ = 360, 140, 360, 160, 360, 200, 200

def reg(t):
    def d(fn):
        t[fn.__name__.replace('_', '-')] = fn
        return fn
    return d
ADV, CH, MO, BO, EV = {}, {}, {}, {}, {}
adv, ch, mo, bo, ev = reg(ADV), reg(CH), reg(MO), reg(BO), reg(EV)

def valley(s, moon=(300, 28, 10), academy=None, lake_y=None, trees=True, stars=30):
    s.nightsky(stars=stars)
    if moon: s.moon(*moon)
    s.mountains(s.h * .7, 5, '#2a2640', True, 1.0, hmax=s.h * .5)
    s.mist(s.h * .62, .18, c='#b8a8d8')
    s.hills(s.h * .82, '#1e1a2c', 10)
    if academy: s.academy(*academy)
    if lake_y: s.lake(lake_y, moon_x=moon[0] if moon else None)
    if trees: s.forest(s.h * .98, 10, 0, s.w, 22, 40, dark=.35)

# ---------------- Orte ----------------
@adv
def menagerie(s):
    s.nightsky(stars=20, bottom='#3a2a3a')
    s.moon(320, 24, 9)
    s.hills(108, '#2a2a22', 8)
    s.add(f'<rect y="104" width="360" height="36" fill="#2a2418"/>')
    for i, x in enumerate((20, 130, 240)):
        s.add(f'<rect x="{x}" y="46" width="100" height="62" fill="#3a2a1e"/><path d="M{x - 4} 48 L{x + 50} 26 L{x + 104} 48Z" fill="{RUST}"/>')
        s.add(f'<rect x="{x + 8}" y="56" width="84" height="48" fill="#120c10"/>')
        for b in range(9):
            s.add(f'<path d="M{x + 12 + b * 9.5} 56 v48" stroke="#8a8a92" stroke-width="1.6"/>')
    s.glow(70, 84, 20, '#ffd27a', .4)
    s.add('<circle cx="62" cy="80" r="2" fill="#ffd27a"/><circle cx="72" cy="80" r="2" fill="#ffd27a"/>')
    s.add(f'<circle cx="290" cy="78" r="2" fill="{MAGIC}"/><circle cx="298" cy="78" r="2" fill="{MAGIC}"/>')
    s.wolpertinger(170, 118, .8)
    s.add(f'<path d="M150 70 h40 v34 h-40z" fill="#120c10" opacity=".3"/><path d="M148 104 L186 60" stroke="#8a8a92" stroke-width="1.6"/>')
    s.candle(118, 42, .7)
    s.robed(222, 134, .7, '#3a4a2a', hat=False, trim=OCHRE)
    s.add(f'<path d="M232 118 a4 4 0 1 1 0.1 0" stroke="{GOLD}" stroke-width="1.5" fill="none"/>')

@adv
def kraeutergarten(s):
    s.nightsky(stars=18, bottom='#4a3a3a')
    s.moon(40, 24, 8)
    s.add(f'<path d="M190 20 h150 v90 h-150z" fill="#bfe0d8" opacity=".12"/><path d="M190 20 L265 4 L340 20" stroke="#9fb8b0" stroke-width="2" fill="none"/>')
    for i in range(6):
        s.add(f'<path d="M{190 + i * 30} 20 v90" stroke="#9fb8b0" stroke-width="1.4" opacity=".7"/>')
    s.add(f'<rect y="100" width="360" height="40" fill="#2a1e14"/>')
    for r in range(3):
        y = 104 + r * 12
        for i in range(16):
            x = 10 + i * 22 + (r % 2) * 11
            c = s.rnd.choice([LEAF, MOSS, '#8aa04a', '#5a8a5a'])
            s.add(f'<path d="M{x} {y + 6} q-4 -8 -1 -12 M{x} {y + 6} q4 -8 2 -12 M{x} {y + 6} v-10" stroke="{c}" stroke-width="2" fill="none"/>')
            if s.rnd.random() < .25: s.add(f'<circle cx="{x}" cy="{y - 5}" r="2" fill="{s.rnd.choice(["#c86aa0", "#e8d06a", "#9a8aff"])}"/>')
    # wandernder Strauch
    s.add(f'<g transform="translate(120 98)"><circle cx="0" cy="-14" r="14" fill="#4a7a3a"/><circle cx="-10" cy="-8" r="9" fill="#3a6a2a"/><circle cx="10" cy="-8" r="9" fill="#5a8a3a"/>'
          f'<path d="M-6 0 l-6 8 M0 0 v9 M6 0 l6 8" stroke="#3a2a1a" stroke-width="2.4"/></g>')
    s.add(f'<path d="M92 104 q8 2 10 -2 M84 106 q8 2 10 -2" stroke="#5a4a32" stroke-width="1.4" fill="none" opacity=".7"/>')
    s.elwetritsch(300, 102, .9, True)
    s.robed(230, 134, .66, '#2a3a4a', hat=True, trim=GOLD)

@adv
def alchemiekueche(s):
    fy = s.interior('#3a2a2a', '#1a1214', window=False)
    s.bookshelf(10, 14, 60, fy - 20, 4)
    for i, (x, c) in enumerate(((140, '#7aff8a'), (210, '#ff7ad8'), (280, '#7ad8ff'))):
        if i != 1:
            s.glow(x, fy - 10, 30, EMBER, .5)
            s.add(f'<path d="M{x - 14} {f(fy)} l4 -8 h20 l4 8z" fill="#3a2a1a"/>')
        s.add(f'<path d="M{x - 22} {f(fy - 46)} h44 q4 26 -8 36 h-28 q-12 -10 -8 -36z" fill="#2a2a32"/><ellipse cx="{x}" cy="{f(fy - 46)}" rx="22" ry="5" fill="{c}"/>')
        s.glow(x, fy - 56, 26, c, .55)
        for j in range(4):
            s.add(f'<circle cx="{f(x + s.rnd.uniform(-14, 14))}" cy="{f(fy - 54 - j * 10 - s.rnd.uniform(0, 6))}" r="{f(s.rnd.uniform(2, 4.5))}" fill="none" stroke="{c}" stroke-width="1.2" opacity=".75"/>')
    s.add(f'<path d="M84 {f(fy - 40)} h30" stroke="#5a3a22" stroke-width="3"/>' + ''.join(f'<rect x="{86 + i * 9}" y="{f(fy - 54)}" width="6" height="14" rx="2" fill="{c}" opacity=".85"/>' for i, c in enumerate(('#e86a6a', '#6ae8a0', '#e8d86a'))))
    s.add(f'<text x="210" y="{f(fy - 70)}" font-family="serif" font-size="9" fill="#ff9ae8" text-anchor="middle" opacity=".85" font-style="italic">…und rühr im Kreis, sonst wird es Eis…</text>')

@adv
def kartenturm(s):
    fy = s.interior('#2e2a3a', '#16131e')
    for i, (x, y, w, h, r) in enumerate(((22, 18, 80, 58, -4), (250, 22, 90, 64, 3), (110, 64, 66, 44, 2))):
        s.add(f'<g transform="rotate({r} {x + w / 2} {y + h / 2})"><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#d8c8a0"/>'
              f'<path d="M{x + 6} {y + h * .6} q{w * .2} {-h * .3} {w * .4} 0 t{w * .4} {-h * .1}" stroke="#5a4a2a" stroke-width="1.2" fill="none"/>'
              f'<path d="M{x + w * .3} {y + 8} l6 10 l6 -8 l6 12" stroke="#4a6a4a" stroke-width="1.2" fill="none"/>'
              f'<circle cx="{x + w * .7}" cy="{y + h * .3}" r="4" fill="none" stroke="#8a2a2a" stroke-width="1"/></g>')
    # die Karte, die sich selbst ausmalt
    s.add(f'<rect x="250" y="22" width="90" height="64" fill="none" stroke="{GOLD}" stroke-width="1" transform="rotate(3 295 54)" opacity=".7"/>')
    s.sparkles(10, 300, 30, 340, 80, GOLD)
    s.add(f'<path d="M300 70 q10 -8 18 -2 q8 6 16 -4" stroke="{GOLD}" stroke-width="2" fill="none" transform="rotate(3 295 54)"/>')
    s.add(f'<ellipse cx="190" cy="{f(fy + 8)}" rx="70" ry="10" fill="#3a2418"/>')
    s.add(f'<circle cx="190" cy="{f(fy - 20)}" r="24" fill="#2a4a6a"/><path d="M168 {f(fy - 26)} q22 6 44 0 M170 {f(fy - 14)} q20 6 40 0 M190 {f(fy - 44)} q-14 24 0 48" stroke="#8ab0d0" stroke-width="1" fill="none"/><path d="M178 {f(fy - 30)} q6 -6 14 0 q4 8 -4 10z" fill="#6a8a4a"/>')
    s.add(f'<path d="M190 {f(fy + 4)} v-8" stroke="#5a3a22" stroke-width="3"/>')

@adv
def greifenhorst(s):
    s.nightsky(stars=20, bottom='#6a4a5a')
    s.mountains(140, 4, '#2a2640', True, hmax=80)
    s.add(f'<rect x="210" y="40" width="70" height="100" fill="{STONE}"/><rect x="250" y="40" width="30" height="100" fill="#000" opacity=".2"/>')
    for i in range(6):
        if i % 2 == 0: s.add(f'<rect x="{210 + i * 12}" y="32" width="10" height="10" fill="{STONE}"/>')
    s.add(f'<ellipse cx="245" cy="38" rx="40" ry="8" fill="#6a4a2a"/>' + ''.join(f'<path d="M{205 + i * 8} {38 + (i % 2) * 3} l14 -4" stroke="#8a6a3a" stroke-width="1.5"/>' for i in range(10)))
    s.add('<ellipse cx="236" cy="32" rx="5" ry="6" fill="#e8dcc0"/><ellipse cx="248" cy="31" rx="5" ry="6" fill="#d8ccb0"/>')
    s.griffin(110, 76, 1.0)
    s.griffin(300, 28, .45, True, c='#a8824a')
    s.add(f'<path d="M150 98 q6 -4 12 0 l-6 4z" fill="#8ab0c8"/>')

@adv
def glockenturm(s):
    s.nightsky(stars=26)
    s.moon(64, 34, 12)
    s.add(f'<rect x="140" y="30" width="80" height="110" fill="{STONE}"/><rect x="186" y="30" width="34" height="110" fill="#000" opacity=".2"/>')
    s.add(f'<path d="M134 30 L180 -10 L226 30Z" fill="{SLATE}"/>')
    s.arch(156, 40, 48, 50, fill='#100c16', frame=STONE2)
    s.add(f'<path d="M168 82 q0 -26 12 -28 q12 2 12 28 q2 4 -12 4 q-14 0 -12 -4z" fill="#b8862e"/><circle cx="180" cy="88" r="3" fill="#8a6220"/>')
    for r in (20, 34, 48):
        s.add(f'<path d="M{180 - r - 20} {70 - r * .3} q-6 {r * .3} 0 {r * .6} M{180 + r + 20} {70 - r * .3} q6 {r * .3} 0 {r * .6}" stroke="{FAE}" stroke-width="1.4" fill="none" opacity="{f(.7 - r / 80)}"/>')
    s.add(f'<circle cx="180" cy="114" r="14" fill="{CREAM}"/><path d="M180 114 v-10 M180 114 l7 4" stroke="{INK}" stroke-width="2"/>')
    s.raven(300, 110, .5, True)
    s.raven(40, 120, .4)

@adv
def silbersee(s):
    s.nightsky(stars=30, bottom='#3a3a5a')
    s.moon(250, 24, 11)
    s.mountains(84, 5, '#26243a', True, hmax=50)
    s.lake(84, moon_x=250)
    s.add(f'<path d="M0 108 H150" stroke="#4a3222" stroke-width="7"/>' + ''.join(f'<path d="M{10 + i * 34} 108 v32" stroke="#3a2418" stroke-width="5"/>' for i in range(5)))
    s.add(f'<path d="M168 114 q16 8 34 0 l-4 6 h-26z" fill="#5a3a22"/>')
    # etwas unter Wasser
    s.add(f'<ellipse cx="290" cy="116" rx="40" ry="8" fill="#0a1a2a" opacity=".7"/><circle cx="276" cy="116" r="2.4" fill="#c8ff8a"/><circle cx="288" cy="116" r="2.4" fill="#c8ff8a"/>')
    s.glow(282, 116, 20, '#c8ff8a', .25)
    s.robed(120, 106, .6, '#2a2a4a', trim=GOLD)
    s.candle(110, 92, .5)

@adv
def katakomben(s):
    fy = s.interior('#2a2430', '#120e16', window=False)
    for x in (20, 130, 240):
        s.arch(x, 20, 100, fy - 20, fill=s.lin([(0, '#0a080e'), (1, '#16121c')]), frame=STONE2)
    for x in (70, 180, 290):
        s.candle(x - 16, fy - 18, .7)
        s.candle(x + 14, fy - 24, .8)
    s.add(f'<path d="M150 {f(fy - 2)} l40 0" stroke="#d8d2bf" stroke-width="2"/>')
    s.add(f'<g opacity=".45"><path d="M176 {f(fy - 40)} q4 -14 8 0 q4 14 -8 18 q-8 -4 0 -18z" fill="{SILVER}"/></g>')
    s.sparkles(5, 160, 40, 200, 80, SILVER, (1, 2))

@adv
def wisperwald(s):
    s.nightsky(stars=14, top='#0e1220', mid='#1e2a2a', bottom='#2a3a2a')
    s.moon(180, 20, 8)
    for i in range(9):
        x = 10 + i * 42 + s.rnd.uniform(-6, 6)
        s.add(f'<path d="M{f(x - 8)} 140 Q{f(x - 4)} 60 {f(x - 2)} 0 H{f(x + 6)} Q{f(x + 6)} 60 {f(x + 10)} 140Z" fill="#1e1a14"/>')
        # Gesicht in der Rinde
        if i in (2, 6):
            s.add(f'<ellipse cx="{f(x)}" cy="70" rx="1.8" ry="3" fill="#c8ff8a" opacity=".8"/><ellipse cx="{f(x + 6)}" cy="70" rx="1.8" ry="3" fill="#c8ff8a" opacity=".8"/><path d="M{f(x)} 80 q3 2 6 0" stroke="#c8ff8a" stroke-width="1" fill="none" opacity=".6"/>')
    s.forest(30, 14, 0, 360, 40, 70, colors=('#5a3a1e', '#7a4a22', '#4a5a2a'), dark=0)
    s.add(f'<rect width="360" height="40" fill="#0e1220" opacity=".35"/>')
    s.mist(120, .3, c='#b8c8b8')
    for (x, y) in ((90, 60), (240, 50)):
        s.add(f'<text x="{x}" y="{y}" font-family="serif" font-size="7" fill="#c8e8b8" opacity=".55" font-style="italic">psst…</text>')
    s.robed(170, 136, .62, '#3a2a2a', hat=False, staff=True, trim=OCHRE, glow=CANDLE)

@adv
def sternwarte(s):
    s.nightsky(stars=80, top='#06081a', mid='#141a3a', bottom='#2a2a4a', y1=140)
    s.add(f'<path d="M30 40 Q120 10 220 30 T350 20" stroke="{SILVER}" stroke-width="14" fill="none" opacity=".06" filter="url(#b5)"/>')
    s.add(f'<path d="M150 140 v-50 a50 50 0 0 1 100 0 v50z" fill="{STONE}"/><path d="M150 90 a50 50 0 0 1 100 0z" fill="#4a5a7a"/><path d="M196 42 l8 0 l0 48 l-8 0z" fill="#0a0c1a"/>')
    s.add(f'<g transform="rotate(-38 200 72)"><rect x="196" y="20" width="12" height="56" rx="3" fill="#b8862e"/><rect x="194" y="16" width="16" height="8" rx="2" fill="#8a6220"/></g>')
    s.glow(300, 30, 14, '#fff6c8', .8)
    s.add(f'<path d="M300 22 v16 M292 30 h16" stroke="#fff6c8" stroke-width="1.4"/><circle cx="300" cy="30" r="2.4" fill="#fff"/>')
    s.add(f'<path d="M80 30 l40 16" stroke="{MOON}" stroke-width="1.6" opacity=".7"/><circle cx="120" cy="46" r="2.4" fill="{MOON}"/>')
    s.robed(110, 138, .62, '#2a3a5a', trim=SILVER)

@adv
def markt(s):
    s.nightsky(stars=10, top='#1a1430', mid='#5a3a4a', bottom='#c87a4a')
    s.mountains(90, 4, '#3a2a40', True, hmax=50)
    for x in (24, 96, 300):
        s.add(f'<rect x="{x}" y="56" width="50" height="50" fill="#d8c8a8"/><path d="M{x - 4} 58 L{x + 25} 34 L{x + 54} 58Z" fill="{RUST}"/>' + ''.join(f'<path d="M{x + 6 + j * 12} 60 v44" stroke="#5a3a22" stroke-width="1.6"/>' for j in range(4)) + f'<rect x="{x + 16}" y="80" width="12" height="16" fill="{CANDLE}"/>')
    s.add(f'<rect y="104" width="360" height="36" fill="#4a3a2a"/>' + ''.join(f'<path d="M{i * 30} {108 + (i % 2) * 8} h22" stroke="#5a4632" stroke-width="5"/>' for i in range(12)))
    for i, c in enumerate(('#c84a3a', '#3a6aa8', '#d8a83a')):
        x = 150 + i * 46
        s.add(f'<path d="M{x} 70 h40 l-4 10 h-32z" fill="{c}"/><path d="M{x} 70 l5 10 M{x + 10} 70 l2 10 M{x + 20} 70 v10 M{x + 30} 70 l-2 10" stroke="#fff" stroke-width="2" opacity=".5"/><rect x="{x + 4}" y="96" width="32" height="10" fill="#5a3a22"/><path d="M{x + 2} 80 v26 M{x + 38} 80 v26" stroke="#3a2418" stroke-width="2"/>')
    for j in range(3): s.add(f'<ellipse cx="{252 + j * 8}" cy="92" rx="4" ry="5" fill="#f0e6d0"/>')
    s.sparkles(3, 248, 80, 276, 88, CANDLE, (1, 2))
    s.add(f'<circle cx="166" cy="92" r="5" fill="{OCHRE}"/><circle cx="176" cy="93" r="4" fill="#c86a2a"/><path d="M200 90 h20" stroke="#6a8a3a" stroke-width="5" stroke-linecap="round"/>')
    s.robed(130, 134, .6, '#4a2a3a', hat=False, trim=GOLD)
    s.robed(84, 136, .55, '#2a4a3a', trim=OCHRE)

@adv
def irrlichtmoor(s):
    s.nightsky(stars=20, top='#0a0e18', mid='#1a2428', bottom='#2a3a30')
    s.moon(60, 24, 7, crescent=True)
    s.add(f'<rect y="90" width="360" height="50" fill="#14201a"/>')
    for i in range(8):
        s.add(f'<ellipse cx="{f(s.rnd.uniform(0, 360))}" cy="{f(s.rnd.uniform(100, 136))}" rx="{f(s.rnd.uniform(20, 50))}" ry="4" fill="#2a4a4a" opacity=".7"/>')
    for i in range(18):
        x = s.rnd.uniform(0, 360); y = s.rnd.uniform(92, 136)
        s.add(f'<path d="M{f(x)} {f(y)} q-2 -10 -4 -16 M{f(x)} {f(y)} q1 -8 4 -14" stroke="#3a4a2a" stroke-width="1.4" fill="none"/>')
    s.add(f'<path d="M300 140 L304 60 L298 50 M304 72 l10 -12 M302 86 l-10 -8" stroke="#1a1410" stroke-width="3" fill="none"/>')
    s.mist(100, .25, c='#a8c8b8')
    for (x, y, k) in ((90, 76, .7), (160, 64, 1), (230, 84, .6), (270, 58, .5)):
        s.irrlicht(x, y, k)
    s.add(f'<path d="M20 130 Q90 110 160 100" stroke="#c8ff9a" stroke-width="1" stroke-dasharray="2 5" fill="none" opacity=".5"/>')

# Feenreiche
@adv
def elfenhuegel(s):
    s.add(f'<rect width="360" height="140" fill="{s.lin([(0, "#2a1a3a"), (1, "#4a2a4a")])}"/>')
    s.add(f'<path d="M0 140 Q180 -40 360 140Z" fill="#3a2a2a"/>')
    s.glow(180, 110, 150, FAE, .3)
    for i in range(10):
        a = math.pi * (i + .5) / 10
        x = 180 - math.cos(a) * 120; y = 140 - math.sin(a) * 80
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="3.2" fill="{s.rnd.choice([CANDLE, FAE, MAGIC, "#ff9ad8"])}"/>')
        s.glow(x, y, 10, CANDLE, .4)
    for i, x in enumerate((110, 150, 190, 230, 260)):
        y = 132 - (i % 2) * 6
        s.add(f'<g transform="translate({x} {y}) rotate({(-1) ** i * 10})"><path d="M-6 0 Q-6 -22 0 -26 Q6 -22 6 0Z" fill="#e8d8f8" opacity=".85"/><circle cx="0" cy="-30" r="4.5" fill="#f4e8ff"/>'
              f'<path d="M-6 -22 Q-18 -30 -14 -16 M6 -22 Q18 -30 14 -16" fill="{MAGIC}" opacity=".6"/></g>')
    s.add(f'<path d="M60 60 q8 -8 16 0 M290 50 q8 -8 16 0" stroke="{FAE}" stroke-width="1.4" fill="none"/><path d="M76 60 v-14 l8 2 v14 M306 50 v-14 l8 2 v14" stroke="{FAE}" stroke-width="1.4" fill="none"/>')
    s.sparkles(26, 20, 10, 340, 130, FAE)

@adv
def seegrund(s):
    s.add(f'<rect width="360" height="140" fill="{s.lin([(0, "#1a5a7a"), (.5, "#0e2a4a"), (1, "#061428")])}"/>')
    for i in range(6):
        s.add(f'<path d="M{40 + i * 60} 0 L{20 + i * 60} 140" stroke="#bfe8ff" stroke-width="{8 + i % 3 * 4}" opacity=".06"/>')
    s.add(f'<path d="M110 140 V60 Q180 10 250 60 V140Z" fill="#9ad8e8" opacity=".25"/><path d="M110 60 Q180 10 250 60" stroke="#c8f0ff" stroke-width="2" fill="none" opacity=".6"/>')
    for x in (130, 160, 200, 230):
        s.add(f'<rect x="{x - 4}" y="62" width="8" height="78" fill="#bfe8f0" opacity=".35"/>')
    s.add(f'<path d="M168 70 l4 -8 l4 6 l4 -10 l4 10 l4 -6 l4 8z" fill="{GOLD}"/><path d="M174 74 Q180 120 186 74" fill="#2a8a8a" opacity=".8"/><circle cx="180" cy="80" r="5" fill="#c8e8d8"/>')
    for x in (20, 60, 300, 334):
        s.add(f'<path d="M{x} 140 q-8 -20 0 -40 q8 -20 0 -40" stroke="#2a8a5a" stroke-width="4" fill="none" opacity=".8"/>')
    for _ in range(14):
        s.add(f'<circle cx="{f(s.rnd.uniform(0, 360))}" cy="{f(s.rnd.uniform(0, 130))}" r="{f(s.rnd.uniform(1, 3))}" fill="none" stroke="#c8f0ff" stroke-width=".8" opacity=".6"/>')
    for x in (90, 270):
        s.add(f'<path d="M{x - 8} 132 q8 -14 16 0z" fill="#f0c8d8"/>'); s.glow(x, 126, 12, '#ffd8e8', .5)

@adv
def wolkenweide(s):
    s.add(f'<rect width="360" height="140" fill="{s.lin([(0, "#1a2a5a"), (.6, "#6a7ab8"), (1, "#e8c8d8")])}"/>')
    s.stars(30, 0, 50)
    s.moon(60, 30, 10)
    for (x, y, w) in ((60, 120, 140), (200, 130, 180), (320, 112, 120), (140, 96, 80)):
        for j in range(5):
            s.add(f'<circle cx="{f(x - w / 2 + j * w / 4)}" cy="{f(y - (j % 2) * 8)}" r="{f(w / 5)}" fill="#f4f0ff" opacity=".85"/>')
    for (x, y) in ((110, 92), (180, 104), (250, 94), (300, 86)):
        s.add(f'<g transform="translate({x} {y})" opacity=".85"><ellipse cx="0" cy="0" rx="14" ry="9" fill="#fff"/><circle cx="-6" cy="-4" r="7" fill="#fff"/><circle cx="6" cy="-5" r="7" fill="#fff"/><ellipse cx="15" cy="-4" rx="5" ry="4" fill="#d8d0e8"/><path d="M-6 8 v6 M6 8 v6" stroke="#d8d0e8" stroke-width="2"/></g>')
    s.add(f'<g transform="translate(330 70)"><path d="M-6 0 Q-6 -24 0 -28 Q6 -24 6 0Z" fill="#dfeaff"/><circle cx="0" cy="-32" r="4.5" fill="#f4f8ff"/>'
          f'<path d="M-4 -22 Q-30 -40 -24 -6 Q-14 -16 -4 -14Z M4 -22 Q30 -40 24 -6 Q14 -16 4 -14Z" fill="#bfe8ff" opacity=".7"/><path d="M8 -4 L12 -40" stroke="#c8b8a0" stroke-width="1.4"/></g>')

@adv
def traumwald(s):
    s.add(f'<rect width="360" height="140" fill="{s.lin([(0, "#2a1a4a"), (1, "#1a3a4a")])}"/>')
    s.glow(180, 70, 160, '#ff9ad8', .18)
    for i in range(8):
        x = 20 + i * 46
        c = ['#6a4ab8', '#4a8ab8', '#b84a9a', '#4ab89a'][i % 4]
        s.add(f'<path d="M{x} 140 Q{x - 10} 90 {x + 4} 60" stroke="#2a1a3a" stroke-width="6" fill="none"/>')
        s.add(f'<circle cx="{x + 4}" cy="48" r="24" fill="{c}" opacity=".75"/><circle cx="{x - 8}" cy="60" r="14" fill="{c}" opacity=".6"/>')
    for _ in range(12):
        x, y = s.rnd.uniform(0, 360), s.rnd.uniform(70, 130)
        s.add(f'<path d="M{f(x)} {f(y)} h3 M{f(x + 1.5)} {f(y - 1.5)} v3" stroke="#fff" stroke-width=".8" opacity=".7"/>')
    for x in (70, 160, 290):
        s.add(f'<path d="M{x - 6} 140 v-10 q6 -8 12 0 v10z" fill="#f4e0ff" opacity=".7"/><ellipse cx="{x}" cy="128" rx="10" ry="4" fill="#ff9ad8"/>')
    s.add(f'<text x="180" y="30" font-family="serif" font-size="10" fill="#fff" opacity=".35" text-anchor="middle">Z z z</text>')
    s.sparkles(20, 0, 10, 360, 130, '#ffd8f8')

@adv
def base(s):
    valley(s, (310, 26, 9), academy=(180, 124, .92), trees=False, stars=30)
    s.add(f'<rect y="124" width="360" height="16" fill="#2a2420"/>')
    s.add(f'<path d="M168 140 l4 -16 h16 l4 16" fill="#3a3430"/>')
    s.forest(140, 8, 0, 70, 24, 40)
    s.forest(140, 8, 290, 360, 24, 40)
    s.griffin(300, 50, .35, True)
    s.add(f'<ellipse cx="130" cy="128" rx="14" ry="4" fill="#5a5a6a"/><path d="M130 128 v-8" stroke="{MAGIC}" stroke-width="2" opacity=".7"/>')
    s.wolpertinger(232, 132, .35)

# ---------------- Magier ----------------
def bust(s, bg, robe, trim, skin='#e0b090', hair=None, hair_c='#3a2a1a', extra=None, back=None, hat=None, beard=None, glasses=False):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="{s.rad([(0, bg), (1, NIGHT)], cx=.6, cy=.35, r=.8)}"/>')
    if back: back(s)
    body = 'M22 200 Q24 150 66 138 Q86 132 90 120 H110 Q114 132 134 138 Q176 150 178 200Z'
    s.add(f'<path d="{body}" fill="{robe}"/><path d="M66 138 Q86 132 90 120 H110 Q114 132 134 138 L118 156 L100 170 L82 156Z" fill="#0005"/>')
    s.add(f'<path d="M66 138 L100 196 L134 138" stroke="{trim}" stroke-width="3" fill="none"/>')
    s.add(f'<rect x="90" y="110" width="20" height="20" fill="{skin}"/><ellipse cx="100" cy="86" rx="26" ry="31" fill="{skin}"/>')
    s.add(f'<ellipse cx="75" cy="90" rx="4" ry="7" fill="{skin}"/><ellipse cx="125" cy="90" rx="4" ry="7" fill="{skin}"/>')
    s.add(f'<g fill="#1a1410"><ellipse cx="90" cy="88" rx="2.8" ry="3.2"/><ellipse cx="110" cy="88" rx="2.8" ry="3.2"/></g>'
          f'<path d="M84 80 q6 -3 12 0 M104 80 q6 -3 12 0" stroke="#3a2a20" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
          f'<path d="M100 92 q-3 8 1 10" stroke="#0004" stroke-width="1.6" fill="none"/><path d="M93 106 q7 4 14 0" stroke="#7a3424" stroke-width="2" fill="none" stroke-linecap="round"/>'
          f'<circle cx="84" cy="98" r="4" fill="#e86a6a" opacity=".18"/><circle cx="116" cy="98" r="4" fill="#e86a6a" opacity=".18"/>')
    s.add(f'<ellipse cx="100" cy="86" rx="26" ry="31" fill="{s.rad([(0, "#000", 0), (.7, "#000", 0), (1, "#000", .3)], cx=.35, cy=.35, r=.75)}"/>')
    HAIR = {
        'short': f'<path d="M73 84 Q71 52 100 52 Q130 52 127 84 Q122 66 110 64 Q96 70 82 64 Q76 70 73 84Z" fill="{hair_c}"/>',
        'long': f'<path d="M70 126 Q62 58 100 52 Q138 58 130 126 L123 126 Q126 82 116 68 Q100 76 84 68 Q74 82 77 126Z" fill="{hair_c}"/>',
        'bun': f'<circle cx="100" cy="50" r="13" fill="{hair_c}"/><path d="M72 88 Q70 56 100 54 Q130 56 128 88 Q120 66 100 66 Q80 66 72 88Z" fill="{hair_c}"/>',
        'curly': ''.join(f'<circle cx="{f(100 + 28 * math.cos(a))}" cy="{f(74 + 22 * math.sin(a))}" r="10" fill="{hair_c}"/>' for a in [math.pi + i * .4 for i in range(9)]),
        'braids': f'<path d="M72 88 Q70 54 100 52 Q130 54 128 88 Q120 66 100 66 Q80 66 72 88Z" fill="{hair_c}"/><path d="M74 90 q-6 24 0 48 M126 90 q6 24 0 48" stroke="{hair_c}" stroke-width="8" stroke-dasharray="7 2"/>',
        'wild': f'<path d="M70 92 Q60 70 68 58 Q66 44 84 44 Q92 34 106 40 Q124 36 130 52 Q142 62 132 92 Q126 70 116 66 Q100 72 84 66 Q74 72 70 92Z" fill="{hair_c}"/>',
    }
    if hair: s.add(HAIR[hair])
    if beard: s.add(f'<path d="M74 96 Q78 {beard} 100 {beard + 8} Q122 {beard} 126 96 Q114 110 100 110 Q86 110 74 96Z" fill="{hair_c}"/><path d="M90 104 q10 4 20 0" stroke="#0005" stroke-width="2" fill="none"/>')
    if glasses: s.add('<g fill="none" stroke="#c8a040" stroke-width="1.6"><circle cx="90" cy="88" r="7"/><circle cx="110" cy="88" r="7"/><path d="M97 88 h6"/></g>')
    if hat:
        c, band = hat
        s.add(f'<path d="M56 64 Q100 50 144 64 Q130 70 100 68 Q70 70 56 64Z" fill="{c}"/><path d="M74 62 Q86 40 96 20 Q102 8 116 6 Q106 16 110 30 Q118 46 126 62Z" fill="{c}"/>'
              f'<path d="M74 62 Q100 54 126 62 L124 56 Q100 48 76 56Z" fill="{band}"/>')
    if extra: extra(s)

@ch
def wildermuth(s):
    def ex(s):
        s.wolpertinger(150, 168, .9, True)
    bust(s, '#2a3a2a', '#3a4a2a', OCHRE, '#e8c0a0', 'bun', '#8a8a8a', ex, lambda s: s.forest(150, 6, 0, 200, 40, 70, dark=.4), glasses=True)

@ch
def tannenbrecht(s):
    def ex(s):
        s.add(f'<path d="M150 200 V60" stroke="#5a3a22" stroke-width="5"/><path d="M144 66 q6 -14 12 0" fill="{OCHRE}"/>')
        s.add(f'<path d="M30 200 Q30 160 60 146" stroke="#5a4a32" stroke-width="10" fill="none"/>')
        s.tatzelwurm(46, 186, .45)
    bust(s, '#2a2418', '#5a4a32', '#8a6a3a', '#c8906a', 'wild', '#4a2a1a', ex, beard=132)

@ch
def sternwerfer(s):
    def ex(s):
        s.add(f'<g transform="translate(150 168) rotate(-10)"><rect x="-18" y="-14" width="36" height="28" fill="#6a2a3a"/><rect x="-16" y="-12" width="32" height="24" fill="#f0e6d0"/><path d="M-12 -6 h24 M-12 0 h20 M-12 6 h22" stroke="#5a4a3a" stroke-width="1"/></g>')
        s.add(f'<path d="M168 150 L186 128" stroke="#3a3a6a" stroke-width="2"/><path d="M186 128 l3 -3" stroke="{GOLD}" stroke-width="2"/>')
        s.sparkles(10, 10, 10, 190, 60, '#fff6c8')
    bust(s, '#1c2048', '#2a2a5a', SILVER, '#f0d0b0', 'braids', '#c86a2a', ex, lambda s: s.stars(40, 0, 120), hat=('#2a2a5a', SILVER))

@ch
def quast(s):
    def ex(s):
        s.add(f'<g transform="translate(46 170) rotate(8)"><rect x="-22" y="-16" width="44" height="32" fill="#4a2a1a"/><path d="M0 -16 v32" stroke="#2a1a0a" stroke-width="2"/><path d="M-18 -10 h14 M4 -10 h14" stroke="{GOLD}" stroke-width="1.4"/>'
              f'<path d="M-22 16 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" fill="#f0e6d0"/></g>')
    bust(s, '#2a1e1a', '#4a2a3a', GOLD, '#e8c8a8', 'short', '#d8d8d8', ex, lambda s: s.bookshelf(0, 0, 200, 140, 4) or s.add('<rect width="200" height="140" fill="#000" opacity=".55"/>'), beard=114, glasses=True)

@ch
def holler(s):
    def ex(s):
        s.add(f'<path d="M62 64 Q100 40 138 64 Q130 52 100 50 Q70 52 62 64Z" fill="#f4f0ea"/><path d="M96 54 h8 M100 50 v8" stroke="#c84a4a" stroke-width="2"/>')
        s.add(f'<g transform="translate(150 166)"><path d="M-10 -14 h20 l4 10 v18 h-28 v-18z" fill="#6a8aa8" opacity=".8"/><rect x="-6" y="-20" width="12" height="6" fill="#8a6a4a"/><path d="M-6 0 q6 -6 12 0" stroke="#e8f4d8" stroke-width="1.4" fill="none"/></g>')
        s.add(f'<path d="M30 140 q6 -10 12 0 q-6 6 -12 0 M40 150 q6 -10 12 0 q-6 6 -12 0" fill="{LEAF}"/>')
    bust(s, '#2a2a30', '#4a5a6a', '#f4f0ea', '#e8b898', 'short', '#6a3a2a', ex)

@ch
def muckel(s):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="{s.rad([(0, "#4a2a1a"), (1, NIGHT)], cx=.5, cy=.5, r=.8)}"/>')
    s.add(f'<path d="M0 200 V120 Q100 90 200 120 V200Z" fill="#2a1a14"/><path d="M50 200 V140 a50 40 0 0 1 100 0 V200Z" fill="#120a08"/>')
    s.glow(100, 180, 60, EMBER, .7)
    s.add(f'<path d="M80 200 q10 -30 20 -10 q8 -26 20 10z" fill="{EMBER}"/><path d="M90 200 q8 -16 12 -4 q6 -14 10 4z" fill="{CANDLE}"/>')
    s.kobold(100, 120, 3.0, c='#8a9a5a', cap='#3a5a8a')
    s.add(f'<path d="M150 112 l20 -30" stroke="#c8c8d0" stroke-width="3" stroke-linecap="round"/><ellipse cx="172" cy="78" rx="5" ry="7" fill="#c8c8d0"/>')

@ch
def krautwasser(s):
    def ex(s):
        for i, c in enumerate(('#e86a8a', '#6ae8a0', '#8a9aff')):
            x = 28 + i * 18
            s.add(f'<path d="M{x - 6} 196 v-16 q0 -6 4 -8 v-8 h4 v8 q4 2 4 8 v16z" fill="{c}" opacity=".85"/><rect x="{x - 3}" y="162" width="6" height="4" fill="#8a6a4a"/>')
            s.glow(x, 186, 10, c, .4)
        s.add(f'<path d="M150 200 l14 -60" stroke="#5a3a22" stroke-width="4"/><path d="M162 150 q10 -6 14 4" stroke="{LEAF}" stroke-width="3" fill="none"/>')
    bust(s, '#3a2a2a', '#7a3a2a', OCHRE, '#d8a880', 'curly', '#2a1a12', ex)

@ch
def federkiel(s):
    def ex(s):
        s.add(f'<path d="M70 70 Q70 46 100 46 Q130 46 130 70 Q116 60 100 60 Q84 60 70 70Z" fill="#6a4a2a"/><path d="M74 74 h52" stroke="#3a2a1a" stroke-width="3"/>')
        s.add(f'<g fill="none" stroke="#3a2a1a" stroke-width="3"><circle cx="89" cy="66" r="7" fill="#9ad0e8" fill-opacity=".6"/><circle cx="111" cy="66" r="7" fill="#9ad0e8" fill-opacity=".6"/></g>')
        s.add(f'<path d="M150 190 Q160 150 186 132" stroke="#d8c8a0" stroke-width="2" fill="none"/><path d="M186 132 q-14 2 -24 18 q8 -2 10 6 q4 -14 14 -24z" fill="#c8a870"/>')
    bust(s, '#2a3a5a', '#3a5a7a', '#c8a870', '#e8c0a0', 'long', '#d8b060', ex,
         lambda s: (s.add(f'<rect width="200" height="140" fill="{s.lin([(0, "#3a5a8a"), (1, "#b8a0c0")])}"/>'), s.griffin(150, 70, .7, True))[0])

# ---------------- Tierwesen ----------------
def mbg(s, c1='#2a2238', glow=None, ground='#1a1424'):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="{s.rad([(0, c1), (1, NIGHT)], cx=.5, cy=.45, r=.75)}"/>')
    if glow: s.glow(100, 100, 90, glow, .25)
    s.add(f'<ellipse cx="100" cy="178" rx="90" ry="14" fill="{ground}"/>')

@mo
def wolpertinger(s):
    mbg(s, '#3a2a2a', OCHRE)
    s.forest(170, 6, 0, 200, 40, 70, dark=.5)
    s.wolpertinger(70, 160, 1.3, True)
    s.wolpertinger(140, 150, 2.0)
    s.add(f'<path d="M168 128 q8 -4 14 2 q-4 6 -12 4z" fill="#d8a060"/><path d="M170 130 l8 0" stroke="#8a5a2a"/>')

@mo
def irrlicht(s):
    mbg(s, '#1a2a2a', '#b8ff9a', '#14201a')
    s.mist(160, .3, c='#a8c8b8')
    s.irrlicht(100, 90, 3.2)
    s.irrlicht(40, 130, 1)
    s.irrlicht(160, 140, .8)
    s.add('<path d="M70 196 L80 140 M76 160 l-10 -8" stroke="#1a1410" stroke-width="3" fill="none"/>')

@mo
def elwetritsch(s):
    mbg(s, '#2a2a1a', OCHRE, '#2a2014')
    for i in range(10):
        x = 10 + i * 20
        s.add(f'<path d="M{x} 182 q-4 -14 -1 -20 M{x} 182 q4 -14 2 -20" stroke="{LEAF}" stroke-width="2" fill="none"/>')
    s.elwetritsch(60, 150, 2.2, False)
    s.elwetritsch(150, 120, 2.8, True)
    s.elwetritsch(170, 176, 1.2, True)

@mo
def kobold(s):
    mbg(s, '#2a1e14', CANDLE, '#1e140e')
    s.add('<rect x="0" y="30" width="200" height="8" fill="#3a2418"/><rect x="0" y="90" width="200" height="8" fill="#3a2418"/>')
    for x in (20, 50, 140, 170):
        s.add(f'<path d="M{x} 30 q-10 -14 0 -22 q10 8 0 22z M{x + 6} 90 q-12 -2 -12 -14 h24 q0 12 -12 14z" fill="{s.rnd.choice(["#8a5a2a", "#c8a060", "#a8322a"])}"/>')
    s.kobold(100, 140, 2.6)
    s.add(f'<ellipse cx="148" cy="130" rx="10" ry="6" fill="#d89a3a"/><path d="M140 130 h16" stroke="#8a5a1a"/>')

@mo
def nachtkrapp(s):
    mbg(s, '#1a1630', '#4a3a8a', '#0e0c18')
    s.moon(150, 50, 24)
    s.add('<rect x="10" y="40" width="60" height="90" fill="#2a2240"/><path d="M40 40 v90 M10 85 h60" stroke="#4a3a5a" stroke-width="3"/><rect x="14" y="44" width="52" height="82" fill="#ffcf6b" opacity=".25"/>')
    s.raven(110, 130, 2.0, False)

@mo
def tatzelwurm(s):
    mbg(s, '#2a2a2a', '#8a9a5a', '#1a1a14')
    s.add('<path d="M0 200 L40 120 L80 170 L120 110 L170 160 L200 130 V200Z" fill="#3a3640"/><path d="M40 120 l8 10 l-14 0z M120 110 l8 12 l-16 0z" fill="#e8eef0" opacity=".7"/>')
    s.tatzelwurm(96, 140, 1.25, c='#6a7a4a')

@mo
def funkenfalter(s):
    mbg(s, '#2a1a20', EMBER, '#1a0e10')
    s.bookshelf(0, 20, 200, 160, 5)
    s.add('<rect y="20" width="200" height="160" fill="#000" opacity=".45"/>')
    for (x, y, k, r) in ((100, 90, 2.4, -10), (50, 60, 1.2, 20), (150, 50, 1.4, -30), (160, 130, 1.1, 10), (40, 130, 1.3, -20), (120, 150, .9, 30), (80, 40, .8, 0)):
        s.butterfly(x, y, k, s.rnd.choice(['#ff8a3a', '#ffb24a', '#ff5a2a']), r)
    s.sparkles(16, 10, 20, 190, 180, CANDLE)

@mo
def noeck(s):
    mbg(s, '#14283a', '#4a8aa8', '#0a1420')
    s.lake(150)
    s.nixie(100, 120, 2.0)
    for i in range(4):
        s.add(f'<path d="M{150 + i * 8} {60 - i * 6} q4 -4 8 0" stroke="#bfe8ff" stroke-width="1.4" fill="none" opacity=".7"/>')
    s.add('<text x="166" y="42" font-family="serif" font-size="14" fill="#bfe8ff" opacity=".7">♪</text><text x="30" y="60" font-family="serif" font-size="12" fill="#bfe8ff" opacity=".6">♫</text>')

@mo
def salamander(s):
    mbg(s, '#4a2a18', EMBER, '#2a160e')
    s.add('<rect x="20" y="40" width="160" height="16" fill="#4a2a1a"/><rect x="20" y="40" width="160" height="16" fill="none" stroke="#2a1608" stroke-width="2"/>')
    s.add(''.join(f'<rect x="{24 + i * 12}" y="{14 + (i % 3) * 2}" width="9" height="{26 - (i % 3) * 2}" fill="{["#7a2a24", "#2a4a6a", "#5a6a2a", "#8a6a2a"][i % 4]}"/>' for i in range(13)))
    s.salamander(100, 120, 2.0)
    s.add('<path d="M40 60 q4 -10 0 -18 M150 58 q-6 -8 0 -16" stroke="#8a8a8a" stroke-width="1.4" fill="none" opacity=".5"/>')

@mo
def jagdhund(s):
    mbg(s, '#1a1a30', '#5a7ab8', '#0e0e1a')
    s.add('<path d="M0 60 q40 -20 80 0 q40 20 120 -10 V0 H0Z" fill="#2a2a4a"/><path d="M60 0 l-8 30 l10 -6 l-6 24" stroke="#bfe8ff" stroke-width="2" fill="none"/>')
    s.glow(100, 120, 80, '#7a8ac8', .25)
    s.hound(110, 136, 1.25)

@mo
def lindwurmbrut(s):
    mbg(s, '#14262a', '#4a8a6a', '#0a1614')
    s.add('<path d="M40 180 q20 -30 40 0z M110 186 q24 -34 48 0z" fill="#e8dcc0"/><path d="M40 180 l6 -8 l6 6 l8 -10 l6 8 l6 -4 l8 8" stroke="#c8b898" fill="none"/>')
    for (x, y, k, fl) in ((70, 120, .9, False), (130, 140, .75, True), (100, 80, .6, False)):
        s.wyrm(x, y, k * .8, fl, c='#3a7a5a')

@mo
def dornwichtel(s):
    mbg(s, '#1e2a1a', '#7aa84a', '#10180e')
    for i in range(6):
        s.add(f'<path d="M{i * 40} 200 q20 -60 -10 -120 q-10 -30 20 -60" stroke="#3a2a1a" stroke-width="5" fill="none"/>')
        s.add(f'<path d="M{i * 40 + 6} 160 l8 -4 M{i * 40 - 4} 110 l-8 -2" stroke="#3a2a1a" stroke-width="2"/>')
    for (x, y, k) in ((60, 150, 2.0), (130, 140, 2.4), (170, 170, 1.2), (30, 176, 1.0)):
        s.wichtel(x, y, k)

# ---------------- Urgewalten ----------------
@bo
def wilde_jagd(s):
    s.add(f'<rect width="{BW}" height="{BH}" fill="{s.lin([(0, "#0a0c18"), (.6, "#2a2a4a"), (1, "#4a3a5a")])}"/>')
    for i in range(8):
        s.add(f'<ellipse cx="{f(s.rnd.uniform(0, 360))}" cy="{f(s.rnd.uniform(20, 110))}" rx="{f(s.rnd.uniform(60, 120))}" ry="{f(s.rnd.uniform(12, 24))}" fill="#4a4a6a" opacity=".5" filter="url(#b5)"/>')
    s.add('<path d="M240 0 l-14 50 l16 -8 l-14 50" stroke="#dff4ff" stroke-width="3" fill="none"/>')
    s.glow(232, 60, 40, '#bfe8ff', .4)
    s.mountains(200, 5, '#14121e', True, hmax=60)
    s.academy(300, 196, .5)
    for (x, y, k) in ((70, 120, .8), (140, 100, 1.0), (210, 86, .7), (260, 70, .55)):
        s.hound(x, y, k * .8, False)
    # Reiter
    s.add('<g transform="translate(110 56)" opacity=".92"><path d="M-40 10 Q-30 -10 0 -10 Q24 -10 30 -24 L40 -16 Q32 4 16 8 L20 30 L14 30 L8 12 L-20 12 L-28 30 L-34 30 L-30 10Z" fill="#1a1828"/>'
          '<path d="M-6 -10 Q-8 -36 2 -44 Q10 -36 8 -10Z" fill="#14121e"/><path d="M2 -44 l-8 -10 M2 -44 l8 -12" stroke="#d8d2bf" stroke-width="2"/>'
          '<path d="M-4 -40 Q-40 -50 -70 -30 Q-50 -36 -40 -26 Q-30 -36 -4 -30Z" fill="#14121e" opacity=".8"/>'
          '<circle cx="0" cy="-36" r="1.6" fill="#bfe8ff"/><circle cx="5" cy="-36" r="1.6" fill="#bfe8ff"/>'
          '<path d="M10 -28 q10 -8 18 -2" stroke="#d8b060" stroke-width="3" fill="none"/></g>')
    s.sparkles(10, 0, 0, 360, 120, '#bfe8ff', (1, 2))

@bo
def lindwurm(s):
    s.add(f'<rect width="{BW}" height="{BH}" fill="{s.lin([(0, "#0e1426"), (.55, "#1e2a40"), (1, "#0a1a2a")])}"/>')
    s.stars(30, 0, 80)
    s.moon(60, 34, 14)
    s.mountains(110, 5, '#1e2236', True, hmax=60)
    s.lake(110)
    s.add('<path d="M0 140 q90 -30 180 0 t180 0" stroke="#bfe8ff" stroke-width="2" fill="none" opacity=".4"/>')
    s.wyrm(200, 120, 1.7, False, c='#2e5a4a')
    s.glow(316, 68, 20, '#f4d040', .4)
    for x in (40, 110, 280, 330):
        s.add(f'<path d="M{x} 160 q8 -6 16 0" stroke="#dff4ff" stroke-width="1.6" fill="none" opacity=".6"/>')
    s.academy(70, 112, .3)

@bo
def schrat(s):
    s.add(f'<rect width="{BW}" height="{BH}" fill="{s.lin([(0, "#0e140e"), (1, "#24301e")])}"/>')
    s.stars(14, 0, 60)
    s.glow(180, 100, 140, '#7aa84a', .2)
    s.add('<path d="M120 200 Q130 120 110 70 Q100 40 120 20 Q150 0 180 10 Q220 0 250 30 Q270 60 250 90 Q236 130 250 200Z" fill="#3a2a1c"/>')
    s.add('<path d="M120 200 Q130 120 110 70" stroke="#5a4a32" stroke-width="3" fill="none"/>')
    for (x1, y1, x2, y2) in ((120, 40, 40, 10), (110, 70, 20, 70), (250, 30, 330, 0), (255, 80, 350, 60), (130, 30, 90, -10), (240, 20, 280, -10)):
        s.add(f'<path d="M{x1} {y1} Q{(x1 + x2) / 2} {min(y1, y2) - 20} {x2} {y2}" stroke="#3a2a1c" stroke-width="9" fill="none" stroke-linecap="round"/>')
    s.add('<ellipse cx="160" cy="90" rx="10" ry="7" fill="#0a0806"/><ellipse cx="214" cy="90" rx="10" ry="7" fill="#0a0806"/>'
          '<circle cx="160" cy="90" r="3.5" fill="#c8ff6a"/><circle cx="214" cy="90" r="3.5" fill="#c8ff6a"/>'
          '<path d="M160 130 Q187 116 214 130 Q187 150 160 130Z" fill="#0a0806"/><path d="M150 76 q10 -6 20 0 M204 76 q10 -6 20 0" stroke="#1a1208" stroke-width="3" fill="none"/>')
    s.glow(160, 90, 14, '#c8ff6a', .5)
    s.glow(214, 90, 14, '#c8ff6a', .5)
    for x in (40, 70, 290, 320):
        s.add(f'<path d="M{x} 200 q10 -40 -4 -70" stroke="#3a2a1c" stroke-width="6" fill="none"/>')
    s.forest(200, 10, 0, 360, 30, 50, colors=(RUST, OCHRE, LEAF), dark=.5)
    for (x, y) in ((60, 190), (300, 186), (100, 196)):
        s.wichtel(x, y, 1.0)

# ---------------- Aushänge ----------------
def notice(s, c=CREAM):
    """Pergamentrahmen mit Reißzwecke."""
    s.add(f'<rect x="4" y="4" width="{EW - 8}" height="{EH - 8}" fill="none" stroke="{c}" stroke-width="2" opacity=".45"/>')
    s.add(f'<circle cx="{EW / 2}" cy="8" r="4" fill="#a8322a"/><circle cx="{EW / 2 - 1}" cy="7" r="1.4" fill="#fff" opacity=".6"/>')

@ev
def erntefest(s):
    s.nightsky(stars=10, top='#1a1430', mid='#4a2a3a', bottom='#a85a3a')
    s.hills(120, '#3a2a1e', 10)
    for x in (30, 280):
        s.add(f'<rect x="{x}" y="70" width="50" height="50" fill="#d8c8a8"/><path d="M{x - 4} 72 L{x + 25} 46 L{x + 54} 72Z" fill="{RUST}"/><rect x="{x + 18}" y="96" width="12" height="16" fill="{CANDLE}"/>')
    s.add('<path d="M0 50 Q90 70 180 50 T360 50" stroke="#5a3a22" stroke-width="1" fill="none"/>')
    for i in range(12):
        x = 15 + i * 30
        s.add(f'<circle cx="{x}" cy="{f(56 + 8 * math.sin(i / 12 * math.pi * 2))}" r="4" fill="{s.rnd.choice([CANDLE, "#ff8a5a", "#ffd86a"])}"/>')
        s.glow(x, 56, 10, CANDLE, .4)
    for (x, c) in ((120, '#4a2a3a'), (160, '#2a4a3a'), (200, '#3a3a5a'), (240, '#5a3a2a')):
        s.robed(x, 140, .6, c, hat=False, trim=GOLD)
    for x in (140, 220):
        s.add(f'<circle cx="{x}" cy="132" r="8" fill="{OCHRE}"/><path d="M{x} 124 v-3" stroke="{LEAF}" stroke-width="2"/>')
    notice(s)

@ev
def gehege_offen(s):
    s.nightsky(stars=20, bottom='#2a2a3a')
    s.moon(300, 26, 10)
    s.add('<rect y="120" width="360" height="40" fill="#2a2418"/>')
    s.add('<rect x="110" y="50" width="140" height="74" fill="#3a2a1e"/><path d="M104 52 L180 24 L256 52Z" fill="#8a3a24"/><rect x="120" y="60" width="120" height="62" fill="#100a0c"/>')
    s.add('<g transform="rotate(-40 120 60)">' + ''.join(f'<path d="M{124 + b * 10} 60 v62" stroke="#8a8a92" stroke-width="1.6"/>' for b in range(6)) + '<rect x="120" y="60" width="60" height="62" fill="none" stroke="#5a5a62" stroke-width="3"/></g>')
    s.add(f'<circle cx="214" cy="100" r="4" fill="{GOLD}"/><path d="M214 104 v10 h4" stroke="{GOLD}" stroke-width="1.6" fill="none"/>')
    for i in range(7):
        x = 250 + i * 14
        s.add(f'<ellipse cx="{x}" cy="{138 + (i % 2) * 6}" rx="2.4" ry="3.4" fill="#5a4a32"/><circle cx="{x - 2}" cy="{133 + (i % 2) * 6}" r="1" fill="#5a4a32"/><circle cx="{x + 2}" cy="{133 + (i % 2) * 6}" r="1" fill="#5a4a32"/>')
    notice(s)

@ev
def gewitter(s):
    s.add(f'<rect width="{EW}" height="{EH}" fill="{s.lin([(0, "#0a0c18"), (1, "#3a3a5a")])}"/>')
    for i in range(6):
        s.add(f'<ellipse cx="{f(s.rnd.uniform(0, 360))}" cy="{f(s.rnd.uniform(10, 60))}" rx="90" ry="20" fill="#2a2a40" filter="url(#b5)"/>')
    s.academy(180, 150, .9)
    s.add('<path d="M188 0 l-12 40 l14 -6 l-12 30" stroke="#f4f8ff" stroke-width="3" fill="none"/>')
    s.glow(182, 50, 50, '#dff4ff', .5)
    s.griffin(60, 70, .5)
    s.griffin(300, 60, .4, True)
    for i in range(40):
        x = s.rnd.uniform(0, 360); y = s.rnd.uniform(0, 160)
        s.add(f'<path d="M{f(x)} {f(y)} l-3 9" stroke="#9ab0d0" stroke-width=".8" opacity=".5"/>')
    notice(s)

@ev
def pruefungswoche(s):
    fy = s.interior('#3a2e2a', '#1a1412', floor=124)
    s.bookshelf(10, 14, 70, 108, 4)
    s.bookshelf(280, 14, 70, 108, 4)
    s.add(f'<rect x="90" y="110" width="180" height="10" fill="#5a3a22"/><path d="M100 120 v30 M260 120 v30" stroke="#3a2418" stroke-width="5"/>')
    for i, x in enumerate((110, 150, 200, 240)):
        s.add(f'<rect x="{x - 12}" y="102" width="24" height="8" fill="#f0e6d0" transform="rotate({(-1) ** i * 6} {x} 106)"/>')
        s.robed(x, 112, .5, ['#2a2a5a', '#4a2a3a', '#2a4a3a', '#5a3a2a'][i], hat=i % 2 == 0, trim=GOLD)
    s.candle(180, 92, .7)
    s.add('<path d="M160 70 q4 -6 8 0 q4 6 8 0" stroke="#fff" stroke-width="1" fill="none" opacity=".4"/><text x="190" y="66" font-family="serif" font-size="9" fill="#fff" opacity=".4">pssst!</text>')
    notice(s)

@ev
def nebelbank(s):
    valley(s, None, academy=(180, 130, .7), trees=True, stars=6)
    for y in (60, 90, 120, 145):
        s.mist(y, .45, 6, 22, '#d8d0e8')
    s.add(f'<rect width="{EW}" height="{EH}" fill="#c8c0d8" opacity=".25"/>')
    s.add(f'<circle cx="120" cy="116" r="4" fill="{CANDLE}" opacity=".6"/>'); s.glow(120, 116, 18, CANDLE, .3)
    s.add(f'<circle cx="250" cy="124" r="4" fill="{CANDLE}" opacity=".5"/>'); s.glow(250, 124, 16, CANDLE, .25)
    notice(s)

@ev
def mondfinsternis(s):
    s.nightsky(stars=70, top='#060410', mid='#140c1e', bottom='#2a1424')
    s.glow(180, 60, 80, '#c84a2a', .3)
    s.add('<circle cx="180" cy="60" r="34" fill="#8a2a1a"/><circle cx="168" cy="52" r="34" fill="#2a0a0a" opacity=".55"/>')
    s.add('<circle cx="180" cy="60" r="34" fill="none" stroke="#ff8a5a" stroke-width="1.5" opacity=".6"/>')
    s.mountains(150, 5, '#14101c', True, hmax=50)
    s.forest(160, 14, 0, 360, 20, 36, colors=('#1a1420',), dark=0)
    for x in (60, 300):
        s.add(f'<path d="M{x - 6} 140 l4 -14 l4 4 l4 -4 l4 14z" fill="#aac4e8" opacity=".3"/>')
    notice(s)

@ev
def feenmarkt(s):
    s.nightsky(stars=30, top='#14102a', mid='#2a1a3a', bottom='#3a2a3a')
    s.forest(160, 10, 0, 360, 50, 90, colors=('#1e1a2a', '#2a1e2a'), dark=0)
    s.add('<rect y="130" width="360" height="30" fill="#1a1420"/>')
    for i, x in enumerate((70, 150, 230, 300)):
        c = [FAE, MAGIC, '#ff9ad8', '#c8ff9a'][i]
        s.add(f'<path d="M{x - 26} 130 v-34 M{x + 26} 130 v-34" stroke="#d8c8f0" stroke-width="1.6" opacity=".7"/><path d="M{x - 30} 96 Q{x} 80 {x + 30} 96Z" fill="{c}" opacity=".55"/>')
        s.glow(x, 112, 26, c, .4)
        for j in range(3): s.add(f'<circle cx="{x - 12 + j * 12}" cy="124" r="3" fill="{c}"/>')
    s.add('<g transform="translate(190 130)"><path d="M-6 0 Q-6 -26 0 -30 Q6 -26 6 0Z" fill="#e8d8f8" opacity=".8"/><circle cx="0" cy="-34" r="5" fill="#f4e8ff"/><path d="M-4 -26 Q-22 -38 -18 -16 M4 -26 Q22 -38 18 -16" fill="#bfe8ff" opacity=".6"/></g>')
    s.sparkles(24, 0, 20, 360, 140, FAE)
    notice(s)

@ev
def inspektion(s):
    fy = s.interior('#3a3036', '#1a1418', floor=128)
    s.add('<path d="M150 160 Q148 100 160 90 H200 Q212 100 210 160Z" fill="#1a1a1e"/><circle cx="180" cy="72" r="16" fill="#d8b898"/>')
    s.add('<path d="M160 64 Q164 50 180 50 Q196 50 200 64Z" fill="#1a1a1e"/><rect x="156" y="62" width="48" height="4" fill="#1a1a1e"/><rect x="170" y="44" width="20" height="20" fill="#1a1a1e"/>')
    s.add('<path d="M172 82 h16" stroke="#5a2a2a" stroke-width="1.6"/><g fill="none" stroke="#c8c8c8" stroke-width="1.2"><circle cx="174" cy="72" r="4"/><circle cx="186" cy="72" r="4"/></g>')
    s.add('<g transform="translate(222 112) rotate(10)"><rect x="-14" y="-18" width="28" height="36" fill="#6a4a2a"/><rect x="-12" y="-14" width="24" height="30" fill="#f0e6d0"/><path d="M-8 -8 h16 M-8 -3 h16 M-8 2 h12 M-8 7 h14" stroke="#5a4a3a" stroke-width="1"/><path d="M-6 -12 l3 3 l5 -6" stroke="#2a8a2a" stroke-width="1.6" fill="none"/></g>')
    s.wolpertinger(80, 150, .9)
    s.add('<path d="M64 116 q4 -10 12 -6" stroke="#fff" stroke-width="1" fill="none" opacity=".5"/>')
    notice(s)

@ev
def raetselei(s):
    s.add(f'<rect width="{EW}" height="{EH}" fill="{s.rad([(0, "#4a3a2a"), (1, NIGHT)], cx=.5, cy=.6, r=.7)}"/>')
    s.add('<ellipse cx="180" cy="146" rx="90" ry="12" fill="#3a2a1a"/>' + ''.join(f'<path d="M{100 + i * 16} {144 + (i % 2) * 4} l20 -6" stroke="#c8a860" stroke-width="2"/>' for i in range(10)))
    s.glow(180, 90, 70, CANDLE, .35)
    s.add('<ellipse cx="180" cy="92" rx="36" ry="48" fill="#e8dcc0"/><ellipse cx="170" cy="76" rx="10" ry="16" fill="#fff" opacity=".35"/>')
    s.add('<circle cx="194" cy="110" r="5" fill="#a8624a" opacity=".6"/><circle cx="164" cy="116" r="4" fill="#a8624a" opacity=".5"/><circle cx="200" cy="80" r="3" fill="#a8624a" opacity=".5"/>')
    s.add('<path d="M196 60 l6 8 l-6 4 l8 6" stroke="#5a4a32" stroke-width="1.6" fill="none"/>')
    s.add('<text x="232" y="60" font-family="serif" font-size="11" fill="#e8dcc0" opacity=".7" font-style="italic">klopf … klopf</text>')
    notice(s)

@ev
def hagel(s):
    s.add(f'<rect width="{EW}" height="{EH}" fill="{s.lin([(0, "#1a2030"), (1, "#3a4050")])}"/>')
    s.add('<path d="M40 150 h140 v-90 h-140z" fill="#bfe0d8" opacity=".15"/><path d="M40 60 L110 40 L180 60" stroke="#9fb8b0" stroke-width="2" fill="none"/>')
    for i in range(6): s.add(f'<path d="M{40 + i * 28} 60 v90" stroke="#9fb8b0" stroke-width="1.4" opacity=".7"/>')
    s.add('<path d="M96 80 l10 12 l-8 6 l12 10" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/>')
    for _ in range(60):
        x, y = s.rnd.uniform(0, 360), s.rnd.uniform(0, 150)
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s.rnd.uniform(1.4, 3))}" fill="#eef4ff" opacity=".85"/>')
    s.add('<rect y="150" width="360" height="10" fill="#2a2418"/>')
    s.add('<path d="M250 150 v-26 l-4 -6 h20 l-2 6 v26z" fill="#5a3a22"/><path d="M262 150 v-26 l-2 -6 h14 l-2 6 v26z" fill="#4a2a1a"/>')
    s.elwetritsch(258, 120, .6)
    notice(s)

@ev
def horn_im_wind(s):
    valley(s, (60, 30, 9), trees=True, stars=30)
    s.add('<g transform="translate(250 40) rotate(-14)"><path d="M-30 6 Q0 10 24 -6 L30 -14 L34 4 L26 4 Q0 18 -30 10Z" fill="#d8c8a0"/><path d="M-30 6 v4" stroke="#8a6a3a" stroke-width="3"/></g>')
    for r in (20, 36, 52, 68):
        s.add(f'<path d="M{288 + r * .3} {30 - r * .5} q{r * .5} {r * .5} 0 {r}" stroke="#bfe8ff" stroke-width="1.6" fill="none" opacity="{f(.7 - r / 110)}"/>')
    for (x, y) in ((60, 150), (140, 152), (220, 148)):
        s.add(f'<g transform="translate({x} {y})"><path d="M-12 0 q-2 -10 4 -14 l6 -10 l4 10 q6 2 8 14z" fill="#14121e"/></g>')
    notice(s)

@ev
def greifenpost(s):
    s.add(f'<rect width="{EW}" height="{EH}" fill="{s.lin([(0, "#3a5a8a"), (1, "#e8b8a0")])}"/>')
    for (x, y, w) in ((60, 130, 120), (290, 120, 140)):
        for j in range(4): s.add(f'<circle cx="{f(x - w / 2 + j * w / 3)}" cy="{f(y - (j % 2) * 6)}" r="{f(w / 5)}" fill="#fff" opacity=".7"/>')
    s.mountains(160, 5, '#5a5070', True, hmax=50)
    s.griffin(170, 80, 1.1, True)
    s.add('<g transform="translate(150 112)"><rect x="-12" y="0" width="24" height="18" fill="#a87a4a"/><path d="M-12 9 h24 M0 0 v18" stroke="#5a3a1a" stroke-width="2"/><path d="M0 0 v-14" stroke="#5a3a1a"/></g>')
    s.add('<g transform="translate(80 40) rotate(-10)"><rect x="-14" y="-9" width="28" height="18" fill="#f0e6d0"/><path d="M-14 -9 l14 10 l14 -10" stroke="#a8322a" fill="none"/><circle cx="0" cy="2" r="3" fill="#a8322a"/></g>')
    notice(s, '#3a2a1a')

@ev
def zugvoegel(s):
    s.nightsky(stars=6, top='#2a3050', mid='#7a6a7a', bottom='#d8a07a')
    s.mountains(130, 5, '#3a3448', True, hmax=60)
    s.hills(150, '#2a2a2a', 6)
    s.forest(160, 12, 0, 360, 24, 40)
    for i in range(16):
        x = 60 + (i % 8) * 32 + s.rnd.uniform(-6, 6); y = 40 + (i // 8) * 22 + s.rnd.uniform(-6, 6)
        s.add(f'<path d="M{f(x - 7)} {f(y)} q4 -4 7 0 q3 -4 7 0" stroke="#1a1420" stroke-width="1.8" fill="none"/>')
    s.add('<path d="M70 150 v-30 M70 120 l-4 -4 M70 120 h20 l4 -4" stroke="#2a1a1a" stroke-width="2" fill="none"/>')
    notice(s)

@ev
def erster_schnee(s):
    s.nightsky(stars=20, top='#1a2040', mid='#3a4a6a', bottom='#8a9ab8')
    s.moon(300, 28, 10)
    s.add('<path d="M0 120 Q90 104 180 116 T360 112 V160 H0Z" fill="#e8eef8"/>')
    s.academy(150, 120, .6)
    s.add('<path d="M100 122 Q180 102 260 122" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>')
    for i in range(9):
        x = 40 + i * 32; y = 140 + (i % 2) * 6
        s.add(f'<g transform="translate({x} {y})" fill="#8a9ab8"><ellipse cx="0" cy="0" rx="3" ry="4"/>' + ''.join(f'<circle cx="{f(-4 + j * 1.6)}" cy="-6" r=".9"/>' for j in range(6)) + '</g>')
    for _ in range(50):
        s.add(f'<circle cx="{f(s.rnd.uniform(0, 360))}" cy="{f(s.rnd.uniform(0, 160))}" r="{f(s.rnd.uniform(.6, 1.8))}" fill="#fff" opacity=".85"/>')
    notice(s)

# ---------------- Titelbild und Hintergrund ----------------
def cover():
    s = Svg(400, 220, 77)
    s.nightsky(stars=80, top='#0a0818', mid='#2a1a40', bottom='#7a4a5a')
    s.moon(320, 44, 22)
    s.mountains(160, 6, '#2a2440', True, hmax=90)
    s.mist(150, .22, c='#c8b8e8')
    s.lake(178, moon_x=320)
    s.academy(170, 178, 1.15)
    s.forest(220, 9, 0, 90, 34, 56)
    s.forest(220, 9, 300, 400, 34, 56)
    s.griffin(300, 92, .55, True)
    s.wyrm(360, 200, .4, True, c='#2e5a4a')
    s.wolpertinger(70, 204, .7)
    s.sparkles(30, 0, 0, 400, 140, '#fff6c8', (1, 2.6))
    return s.render()

def background():
    s = Svg(240, 240, 5)
    s.add('<rect width="240" height="240" fill="#130f18"/>')
    for i in range(6):
        for j in range(6):
            x, y = 20 + i * 40, 20 + j * 40
            if (i + j) % 2 == 0:
                s.add(f'<path d="M{x} {y - 6} Q{x} {y} {x + 6} {y} Q{x} {y} {x} {y + 6} Q{x} {y} {x - 6} {y} Q{x} {y} {x} {y - 6}Z" fill="#2a2234"/>')
            else:
                s.add(f'<circle cx="{x}" cy="{y}" r="2" fill="#241e2e"/>')
    s.add('<path d="M0 120 Q60 100 120 120 T240 120" stroke="#1e1828" stroke-width="1.2" fill="none"/>')
    return s.render(grain=False, vignette=False)

def main():
    only = sys.argv[1:]
    groups = [('orte', ADV, AW, AH), ('magier', CH, SQ, SQ), ('tierwesen', MO, SQ, SQ), ('urgewalten', BO, BW, BH), ('aushaenge', EV, EW, EH)]
    cards = {}
    for folder, table, w, h in groups:
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
        for i, (k, fn) in enumerate(table.items()):
            cards[k] = f'images/{folder}/{k}.svg'
            if only and k not in only and folder not in only: continue
            s = Svg(w, h, seed=i + 23)
            fn(s)
            with open(os.path.join(OUT, folder, f'{k}.svg'), 'w') as fh:
                fh.write(s.render())
    with open(os.path.join(OUT, 'titelbild.svg'), 'w') as fh:
        fh.write(cover())
    with open(os.path.join(OUT, 'hintergrund.svg'), 'w') as fh:
        fh.write(background())
    vp = os.path.join(PACK, 'visuals.json')
    vis = json.load(open(vp)) if os.path.exists(vp) else {}
    vis['cards'] = cards
    with open(vp, 'w', encoding='utf-8') as fh:
        json.dump(vis, fh, ensure_ascii=False, indent=2)
        fh.write('\n')
    print(len(cards), 'Kartenbilder')

if __name__ == '__main__':
    main()
