#!/usr/bin/env python3
"""Erzeugt die Bilder für „Die Feste am Nebelpass“ (python3 tools/art/nebelpass/art.py [ids…]).

Schreibt die Kartenzuordnung (cards), Titelbild und Hintergrund in visuals.json; Symbole bleiben."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from fantlib import *

PACK = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sample-fantasy')
OUT = os.path.join(PACK, 'images')
AW, AH, EW, EH, BW, BH, SQ = 360, 140, 360, 160, 360, 200, 200

def reg(t):
    def d(fn):
        t[fn.__name__.replace('_', '-')] = fn
        return fn
    return d
ADV, CH, MO, BO, EV = {}, {}, {}, {}, {}
adv, ch, mo, bo, ev = reg(ADV), reg(CH), reg(MO), reg(BO), reg(EV)

def landscape(s, moon=(300, 30, 11), far='#22312f', near='#142120', mist_y=None, stars=25):
    s.sky()
    s.stars(stars, 0, s.h * .45)
    if moon: s.moon_(*moon)
    s.mountains(s.h * .75, 5, far, True, 1.0, hmax=s.h * .55)
    s.mist(mist_y or s.h * .62, .22)
    s.mountains(s.h * .95, 4, near, False, .6, hmax=s.h * .4)

def interior(s, c1='#2a2f2b', c2='#1a1e1b', torches=(40, 320)):
    fy = s.stonewall(c1=c1, c2=c2)
    for x in torches: s.torch(x, s.h * .35)
    return fy

# ---------------- Aufträge ----------------
@adv
def zisterne(s):
    fy = interior(s, '#1f2a2a', '#111818', (30, 330))
    s.add(f'<rect y="{f(fy - 30)}" width="360" height="{f(s.h - fy + 30)}" fill="{s.lin([(0, "#1d3a3a"), (1, "#061212")])}" opacity=".95"/>')
    for i in range(6):
        s.add(f'<path d="M{20 + i * 60} {f(fy - 20 + i % 2 * 8)} q15 -4 30 0" stroke="{MIST}" stroke-width="1" fill="none" opacity=".4"/>')
    s.glow(190, fy, 22, SILVER, .7)
    s.add(f'<ellipse cx="190" cy="{f(fy)}" rx="8" ry="3" fill="{SILVER}"/>')
    for x in (100, 260): s.add(f'<rect x="{x - 10}" y="0" width="20" height="{f(fy - 20)}" fill="#141a1a"/>')

@adv
def wachturm(s):
    landscape(s, (60, 26, 9))
    s.tower(220, 132, 34, 96, roof=False, c='#353b36', lit=False)
    s.add(f'<path d="M210 60 h20 v12 h-20z" fill="{SILVER}" opacity=".5"/>')
    s.cloaked(220, 46, .45, '#0a0f0e', True, SILVER)
    s.mist(120, .3)

@adv
def schmiede(s):
    fy = interior(s, '#2f2620', '#17110d', (30,))
    s.glow(250, 80, 80, EMBER, .5)
    s.add(f'<path d="M200 {f(fy)} v-40 h100 v40z" fill="#3a2a20"/><path d="M215 {f(fy - 40)} q35 -20 70 0" fill="{EMBER}" opacity=".85"/>')
    s.add(f'<path d="M110 {f(fy)} l10 -20 h40 l10 20z M100 {f(fy - 20)} h80 l-10 -12 h-50 q-16 0 -20 12z" fill="#2a2a2e"/>')
    s.add(f'<path d="M140 {f(fy - 40)} l26 -22" stroke="#6a6a70" stroke-width="5" stroke-linecap="round"/><rect x="160" y="{f(fy - 72)}" width="14" height="10" fill="#6a6a70" transform="rotate(-40 167 {f(fy - 67)})"/>')

@adv
def kapelle(s):
    fy = interior(s, '#2a2a30', '#15151a', ())
    s.arch(150, 8, 60, 90, '#0e1420', STONE2, lambda d: s.add(f'<path d="{d}" fill="{SILVER}" opacity=".15"/>'))
    s.glow(180, 40, 50, SILVER, .3)
    for x in (60, 100, 260, 300):
        s.add(f'<rect x="{x - 2}" y="{f(fy - 26)}" width="4" height="14" fill="#e8e0c8"/>')
        s.glow(x, fy - 30, 12, TORCH, .6)
        s.add(f'<ellipse cx="{x}" cy="{f(fy - 29)}" rx="1.6" ry="3" fill="{TORCH}"/>')
    s.add(f'<rect x="130" y="{f(fy - 18)}" width="100" height="18" fill="#3a3436"/>')

@adv
def pferdestall(s):
    fy = interior(s, '#3a2e22', '#1c150e', (330,))
    for i in range(4):
        x = 20 + i * 76
        s.add(f'<rect x="{x}" y="{f(fy - 50)}" width="66" height="50" fill="#4a3a28" stroke="#2a2016" stroke-width="3"/><path d="M{x} {f(fy - 28)} h66" stroke="#2a2016" stroke-width="2"/>')
        s.add(f'<path d="M{x + 30} {f(fy - 50)} q4 -20 18 -24 q8 -2 10 6 l-8 4 q-4 8 -6 14z" fill="#1a120c"/>')
        s.add(f'<circle cx="{x + 52}" cy="{f(fy - 70)}" r="1.4" fill="{SILVER}"/>')
    s.add(f'<path d="M0 {f(fy)} H360" stroke="#c8a858" stroke-width="3" stroke-dasharray="4 6" opacity=".6"/>')

@adv
def archiv(s):
    fy = interior(s, '#2c2620', '#15110d', (180,))
    for x in (10, 250):
        s.add(f'<rect x="{x}" y="10" width="100" height="{f(fy - 10)}" fill="#2a1e14"/>')
        for r in range(5):
            y = 18 + r * 20
            for b in range(12):
                c = s.rnd.choice(['#6a3a2a', '#4a5a3a', '#3a4a5a', '#7a6a3a', '#5a2a2a'])
                s.add(f'<rect x="{x + 4 + b * 8}" y="{y}" width="6" height="16" fill="{c}"/>')
    s.add(f'<rect x="140" y="{f(fy - 22)}" width="80" height="6" fill="#4a3a28"/><path d="M150 {f(fy - 22)} l10 -6 h40 l10 6z" fill="#e8dcc0"/>')

@adv
def wehrgang(s):
    s.sky('#0a1214', '#1a2a2c', '#3a4a48')
    s.stars(15, 0, 50)
    for i in range(12):
        y = s.rnd.uniform(10, 90)
        s.add(f'<path d="M{f(s.rnd.uniform(0, 300))} {f(y)} l60 10" stroke="{MIST}" stroke-width="1" opacity=".3"/>')
    s.add(f'<rect y="90" width="360" height="50" fill="{STONE}"/>')
    for i in range(0, 360, 24): s.add(f'<rect x="{i}" y="76" width="14" height="16" fill="{STONE}"/>')
    s.add(f'<rect y="90" width="360" height="6" fill="#000" opacity=".25"/>')
    s.cloaked(160, 92, .9, INK, True, MIST, sword=False)
    s.add(f'<path d="M150 60 q-30 6 -50 0 q20 -8 50 -12z" fill="{INK}" opacity=".8"/>')
    s.banner(300, 30, 40)

@adv
def kraeutergarten(s):
    s.sky('#16221e', '#2a3a30', '#4a5a40')
    s.mist(40, .25)
    s.add(f'<rect y="80" width="360" height="60" fill="#2a2216"/>')
    for i in range(14):
        x = 14 + i * 25
        for j in range(3):
            y = 92 + j * 16
            c = s.rnd.choice([MOSS, '#7a9a5a', '#4a6a4a', '#8a7aa0'])
            s.add(f'<path d="M{x} {y} q-6 -10 -2 -16 M{x} {y} q6 -10 4 -18 M{x} {y} q0 -10 0 -14" stroke="{c}" stroke-width="2.4" fill="none"/>')
    s.add(f'<rect x="0" y="20" width="40" height="62" fill="{STONE}"/><rect x="320" y="20" width="40" height="62" fill="{STONE}"/>')
    s.add(f'<path d="M300 92 q20 -40 0 -80 q-14 -10 -6 -22" stroke="#9cd88a" stroke-width="2" fill="none"/><circle cx="294" cy="-10" r="0"/>')
    s.glow(298, 30, 16, '#b0ff90', .4)

@adv
def knochenfeld(s):
    landscape(s, (290, 28, 12), '#2a302a', '#1a201c')
    s.add(f'<rect y="104" width="360" height="36" fill="#b8b8a0" opacity=".25"/>')
    for i in range(9):
        s.bones(20 + i * 38 + s.rnd.uniform(-8, 8), 124 + s.rnd.uniform(-6, 8), s.rnd.uniform(.7, 1.1))
    for x in (80, 200, 300):
        s.add(f'<path d="M{x} 132 l-2 -40 M{x - 10} 102 h20" stroke="#3a2e22" stroke-width="3"/>')

@adv
def turmbibliothek(s):
    fy = interior(s, '#2a2420', '#13100c', ())
    for x in range(0, 360, 60):
        s.add(f'<rect x="{x + 4}" y="4" width="52" height="{f(fy - 4)}" fill="#2a1c12"/>')
        for r in range(5):
            for b in range(6):
                s.add(f'<rect x="{x + 7 + b * 8}" y="{10 + r * 20}" width="6" height="16" fill="{s.rnd.choice(["#6a3a2a", "#4a5a3a", "#3a4a5a", "#7a6a3a"])}"/>')
            s.add(f'<path d="M{x + 6} {26 + r * 20} q24 6 48 0" stroke="#8a8a8a" stroke-width="1" fill="none" stroke-dasharray="2 2"/>')
    s.add(f'<rect x="150" y="{f(fy - 30)}" width="60" height="30" fill="#3a2a1c"/><path d="M158 {f(fy - 30)} l6 -6 h32 l6 6z" fill="#e8dcc0"/>')
    s.torch(180, 40, 1.1)

@adv
def waffenkammer(s):
    fy = interior(s, '#2c2c2e', '#161618', (20, 340))
    for i in range(7):
        x = 60 + i * 38
        s.add(f'<path d="M{x} {f(fy)} V20" stroke="#5a4a38" stroke-width="3"/><path d="M{x - 5} 22 l5 -12 l5 12z" fill="#a8b0b8"/>')
    for x in (90, 180, 270):
        s.add(f'<path d="M{x - 18} 60 h36 v24 q0 18 -18 26 q-18 -8 -18 -26z" fill="#6a2a24" stroke="#a8b0b8" stroke-width="2"/><path d="M{x} 66 v36 M{x - 12} 78 h24" stroke="{GOLD}" stroke-width="2"/>')
    s.add(f'<path d="M300 110 l26 -70" stroke="{SILVER}" stroke-width="3"/>')
    s.glow(316, 70, 16, SILVER, .5)

@adv
def glockenturm(s):
    landscape(s, (60, 24, 8))
    s.tower(200, 140, 50, 100, True, '#3a403a', False)
    s.add(f'<path d="M188 58 h24 v30 h-24z" fill="#0a0e0d"/><path d="M190 64 q10 -10 20 0 v14 h-20z" fill="{GOLD}"/>')
    for r in (18, 30, 42):
        s.add(f'<path d="M{200 + r} 60 a{r} {r} 0 0 1 0 30 M{200 - r} 60 a{r} {r} 0 0 0 0 30" stroke="{GOLD}" stroke-width="1" fill="none" opacity="{f(.6 - r / 100)}"/>')

@adv
def zollhaus(s):
    landscape(s, (300, 26, 9), mist_y=100)
    s.add(f'<path d="M120 130 V84 L170 60 L220 84 V130Z" fill="#3a302a"/><path d="M114 86 L170 56 L226 86" stroke="#2a1e18" stroke-width="6" fill="none"/>')
    s.add(f'<rect x="136" y="96" width="16" height="14" fill="{TORCH}"/>')
    s.glow(144, 103, 20, TORCH, .5)
    s.add(f'<rect x="180" y="104" width="20" height="26" fill="#1a1410"/><path d="M230 120 h80" stroke="#5a4a30" stroke-width="4"/><path d="M230 110 v20" stroke="#5a4a30" stroke-width="4"/><path d="M234 118 l40 -4" stroke="{BLOOD}" stroke-width="3" stroke-dasharray="6 6"/>')

@adv
def eiskeller(s):
    fy = interior(s, '#24303a', '#10161c', ())
    s.add(f'<rect width="360" height="140" fill="#9fd0ff" opacity=".08"/>')
    for i in range(10):
        x = 20 + i * 34
        s.add(f'<path d="M{x} 0 l4 {f(s.rnd.uniform(10, 26))} l4 -{f(s.rnd.uniform(8, 20))}" fill="#cfe6ff" opacity=".7"/>')
    s.add(f'<rect x="90" y="{f(fy - 34)}" width="180" height="34" fill="#a8cce8" opacity=".55"/>')
    s.add(f'<path d="M150 {f(fy - 20)} q16 -10 34 0 q-16 10 -34 0z" fill="#1a2a3a" opacity=".7"/><circle cx="176" cy="{f(fy - 20)}" r="2" fill="{BLOOD}"/>')
    s.glow(180, fy - 18, 40, '#bff0ff', .3)

@adv
def zinnen(s):
    s.sky('#140c0c', '#2a1c1a', '#4a3028')
    s.mist(110, .3, c='#704030')
    for _ in range(14):
        x, y = s.rnd.uniform(40, 340), s.rnd.uniform(96, 130)
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.6" fill="{EMBER}"/>')
        s.glow(x, y, 6, EMBER, .5)
    s.add(f'<rect y="40" width="360" height="30" fill="{STONE}"/>')
    for i in range(0, 360, 30): s.add(f'<rect x="{i}" y="22" width="18" height="20" fill="{STONE}"/>')
    for _ in range(8):
        x = s.rnd.uniform(20, 340)
        s.add(f'<path d="M{f(x)} 50 l{f(s.rnd.uniform(-20, 20))} 60" stroke="#c8b890" stroke-width="1"/>')
    s.cloaked(110, 42, .55, INK, False, TORCH)
    s.cloaked(250, 42, .55, INK, False, TORCH)

@adv
def sternwarte(s):
    s.sky('#05080f', '#0e1626', '#202c3a')
    s.stars(80, 0, 100)
    s.add(f'<path d="M200 100 a60 60 0 0 1 120 0z" fill="{STONE}"/><path d="M252 42 l10 -2 l6 56 l-10 2z" fill="#0a0e14"/>')
    s.add(f'<g transform="rotate(-30 260 80)"><rect x="250" y="20" width="14" height="64" rx="3" fill="#8a7a5a"/></g>')
    s.add(f'<rect y="100" width="360" height="40" fill="{STONE}"/><rect y="100" width="360" height="4" fill="#000" opacity=".3"/>')
    s.add(f'<circle cx="90" cy="40" r="5" fill="{SILVER}"/>')
    s.glow(90, 40, 30, SILVER, .6)
    s.add(f'<path d="M90 40 l40 30" stroke="{SILVER}" stroke-width="1" opacity=".4" stroke-dasharray="3 3"/>')

@adv
def taverne(s):
    fy = interior(s, '#3a2a1c', '#1a120a', ())
    s.glow(180, 70, 140, TORCH, .25)
    s.add(f'<path d="M280 {f(fy)} v-50 h70 v50z" fill="#2a1e14"/><path d="M290 {f(fy - 16)} q25 -20 50 0z" fill="{EMBER}"/>')
    s.glow(315, fy - 22, 30, EMBER, .5)
    s.add(f'<rect x="40" y="{f(fy - 26)}" width="200" height="8" fill="#6a4a2a"/><rect x="60" y="{f(fy - 18)}" width="8" height="18" fill="#4a3018"/><rect x="210" y="{f(fy - 18)}" width="8" height="18" fill="#4a3018"/>')
    for x in (80, 120, 170):
        s.add(f'<path d="M{x} {f(fy - 26)} v-12 h10 v12z" fill="#c8a868"/><path d="M{x + 10} {f(fy - 34)} q5 0 5 5 q0 5 -5 5" stroke="#c8a868" stroke-width="2" fill="none"/>')
    for x, k in ((60, 1), (150, .95), (230, 1.05)):
        s.cloaked(x, fy - 26, .8 * k, '#120c08', False, TORCH)
    s.add(f'<path d="M20 30 h60 v26 h-60z" fill="#4a3018"/><path d="M50 38 q-8 6 0 12 q8 -6 0 -12" fill="{TORCH}"/>')

@adv
def krypta(s):
    fy = interior(s, '#24242a', '#101014', (60,))
    for x in (130, 230):
        s.add(f'<path d="M{x - 40} {f(fy)} v-30 h80 v30z" fill="#4a4a50"/><path d="M{x - 44} {f(fy - 30)} h88 l-6 -8 h-76z" fill="#5a5a62"/>')
        s.add(f'<path d="M{x - 10} {f(fy - 34)} h20 M{x} {f(fy - 38)} v8" stroke="{SILVER}" stroke-width="1.5" opacity=".6"/>')
    s.add(f'<path d="M226 {f(fy - 30)} l20 -6" stroke="#000" stroke-width="3"/>')
    s.mist(fy - 4, .3, c=SILVER)
    s.glow(240, fy - 30, 20, SILVER, .4)

@adv
def silbermine(s):
    s.add(f'<rect width="360" height="140" fill="#0e0c0a"/>')
    s.add(f'<path d="M100 140 V50 Q180 10 260 50 V140Z" fill="#1c1812"/>')
    for x in (100, 260): s.add(f'<rect x="{x - 8}" y="40" width="16" height="100" fill="#5a4020"/>')
    s.add(f'<rect x="90" y="36" width="180" height="14" fill="#5a4020"/>')
    s.add(f'<path d="M120 140 L170 90 H190 L240 140" fill="none" stroke="#6a6a6a" stroke-width="3"/><path d="M140 120 h80 M155 105 h50" stroke="#4a3018" stroke-width="3"/>')
    for x, y in ((130, 70), (230, 64)):
        s.add(f'<path d="M{x} {y - 10} v8" stroke="#444"/><rect x="{x - 4}" y="{y - 2}" width="8" height="10" rx="2" fill="{TORCH}"/>')
        s.glow(x, y + 3, 26, TORCH, .5)
    for _ in range(10):
        s.add(f'<circle cx="{f(s.rnd.uniform(110, 250))}" cy="{f(s.rnd.uniform(60, 130))}" r="1.2" fill="{SILVER}"/>')

@adv
def hexenhuette(s):
    landscape(s, (70, 26, 10), '#1e2a24', '#0f1a14')
    s.add(f'<path d="M150 130 V90 L190 66 L230 90 V130Z" fill="#2a2018"/><path d="M140 94 Q190 50 240 94" fill="#3a3a22"/><path d="M216 74 l6 -24 l8 2 l-4 22z" fill="#2a2018"/>')
    s.add(f'<rect x="168" y="100" width="14" height="12" fill="{MOSS}"/>')
    s.glow(175, 106, 22, '#a0ff80', .5)
    for i in range(4):
        s.add(f'<circle cx="{224 + i * 6}" cy="{40 - i * 10}" r="{3 + i * 2}" fill="#7a9a6a" opacity="{f(.4 - i * .08)}"/>')
    s.add(f'<g transform="translate(250 126)"><ellipse rx="10" ry="6" fill="{INK}"/><circle cx="8" cy="-8" r="5" fill="{INK}"/><circle cx="6" cy="-9" r="1" fill="#c8ff60"/><circle cx="10" cy="-9" r="1" fill="#c8ff60"/><circle cx="8" cy="-6" r="1" fill="#c8ff60"/></g>')

@adv
def haengebruecke(s):
    s.sky('#0c1416', '#1e2c2c', '#40504a')
    s.add(f'<path d="M0 50 L60 60 L80 140 H0Z" fill="#1a2422"/><path d="M360 40 L300 56 L280 140 H360Z" fill="#1a2422"/>')
    s.mist(120, .4)
    s.add(f'<path d="M60 60 Q180 100 300 56" stroke="#6a5a40" stroke-width="2" fill="none"/><path d="M60 46 Q180 86 300 42" stroke="#6a5a40" stroke-width="1.5" fill="none"/>')
    for i in range(1, 24):
        t = i / 24; x = 60 + 240 * t; y = 60 + (1 - (2 * t - 1) ** 2) * 40 - 4 * t
        s.add(f'<path d="M{f(x)} {f(y)} v-14" stroke="#6a5a40" stroke-width=".8"/><rect x="{f(x - 4)}" y="{f(y - 1)}" width="8" height="3" fill="#4a3a28"/>')
    s.cloaked(170, 92, .4, INK, True, MIST)

@adv
def wachtfeuer(s):
    landscape(s, None, '#252a28', '#141a18')
    for x, h in ((140, 40), (170, 60), (210, 34), (230, 50)):
        s.add(f'<rect x="{x}" y="{130 - h}" width="22" height="{h}" fill="{STONE}"/>')
    s.add(f'<path d="M160 130 l30 -14 l30 14z" fill="#2a2018"/>')
    s.glow(190, 118, 30, EMBER, .5)
    for _ in range(12):
        s.add(f'<circle cx="{f(s.rnd.uniform(170, 210))}" cy="{f(s.rnd.uniform(60, 116))}" r="1" fill="{EMBER}" opacity=".8"/>')

@adv
def rabenhorst(s):
    landscape(s, (290, 26, 10))
    s.tower(80, 140, 40, 90, True, '#363c36', True)
    for _ in range(12):
        x, y = s.rnd.uniform(130, 340), s.rnd.uniform(20, 90)
        k = s.rnd.uniform(.6, 1.3)
        s.add(f'<path d="M{f(x - 8 * k)} {f(y)} q{f(4 * k)} {f(-4 * k)} {f(8 * k)} 0 q{f(4 * k)} {f(-4 * k)} {f(8 * k)} 0" stroke="{INK}" stroke-width="{f(2 * k)}" fill="none"/>')

@adv
def thronsaal(s):
    fy = interior(s, '#2a2224', '#120e10', (60, 300))
    s.add(f'<path d="M150 {f(fy)} v-60 l10 -20 h40 l10 20 v60z" fill="#3a2a2c"/><path d="M160 {f(fy - 30)} h40 v30 h-40z" fill="{BLOOD}" opacity=".6"/>')
    s.add(f'<path d="M168 {f(fy - 82)} l4 -10 l4 6 l4 -8 l4 8 l4 -6 l4 10z" fill="{GOLD}"/>')
    s.add(f'<rect x="100" y="{f(fy)}" width="160" height="30" fill="{BLOOD}" opacity=".5"/>')
    s.mist(fy - 40, .15, 3, c=SILVER)

@adv
def riss_im_nebel(s):
    s.sky('#101818', '#1c2a28', '#2a3a36')
    s.mist(70, .5, 8, 26)
    s.add(f'<path d="M180 10 q-14 30 -4 60 q-12 30 4 60 q14 -30 4 -60 q12 -30 -4 -60z" fill="#020404"/>')
    s.glow(180, 70, 40, SILVER, .3)
    s.add(f'<path d="M180 10 q-14 30 -4 60 q-12 30 4 60" stroke="{SILVER}" stroke-width="1.5" fill="none"/>')

@adv
def spiegelsaal(s):
    fy = interior(s, '#2a2a30', '#141418', ())
    for i, x in enumerate((40, 140, 240)):
        s.arch(x, 14, 80, fy - 14, '#8aa0a8', GOLD, lambda d: s.add(f'<path d="{d}" fill="{SILVER}" opacity=".25"/>'))
        s.cloaked(x + 40, fy - 4, .7 if i != 1 else .8, '#2a3438', True)
    s.add(f'<path d="M180 {f(fy - 30)} l20 -40" stroke="#fff" stroke-width="1" opacity=".5"/>')

@adv
def feenhuegel(s):
    s.sky('#0a1420', '#1a2a3a', '#2a4a4a')
    s.stars(40, 0, 70)
    s.add(f'<path d="M0 140 Q180 50 360 140Z" fill="#1a3a2a"/>')
    for i in range(12):
        a = math.pi * i / 11
        x, y = 180 - 110 * math.cos(a), 116 - 22 * math.sin(a)
        s.add(f'<path d="M{f(x - 5)} {f(y)} q5 -9 10 0z" fill="#d8c8f0"/><path d="M{f(x)} {f(y)} v6" stroke="#e8e0d0" stroke-width="2"/>')
    for _ in range(26):
        x, y = s.rnd.uniform(60, 300), s.rnd.uniform(40, 110)
        c = s.rnd.choice(['#c8ff90', '#ffe090', '#b0d8ff'])
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.4" fill="{c}"/>')
        s.glow(x, y, 6, c, .5)

@adv
def unter_dem_nebel(s):
    s.sky('#05080a', '#101818', '#1a2422')
    s.add(f'<g opacity=".6">')
    s.fortress(180, 120, 1.0, '#3a4a4a', False)
    s.add('</g>')
    s.mist(100, .5, 8, 24, c='#8aa0a0')
    s.add(f'<circle cx="180" cy="40" r="16" fill="none" stroke="{SILVER}" stroke-width="1.4"/><circle cx="180" cy="40" r="4" fill="{SILVER}"/>')
    s.glow(180, 40, 30, SILVER, .4)

# ---------------- Helden ----------------
@adv
def base(s):
    """Basis: Burghof bei Nacht mit Wachfeuer, Feldscherzelt, Waffenkammertor und Wagen des Quartiermeisters."""
    s.sky('#0a1214', '#1a2826', '#34463f')
    s.stars(22, 0, 50)
    s.moon_(318, 24, 9)
    s.mountains(70, 5, '#1c2a28', False, 1.0, hmax=50)
    s.add(f'<rect y="40" width="360" height="62" fill="#2a302b"/>')
    for x in range(0, 360, 24):
        s.add(f'<rect x="{x}" y="32" width="14" height="10" fill="#2a302b"/>')
    for y in range(52, 100, 14):
        off = 0 if (y // 14) % 2 else 18
        s.add(f'<path d="M{off} {y} h360" stroke="#1c211d" stroke-width="1" stroke-dasharray="30 6"/>')
    s.tower(30, 102, 40, 92, roof=True, c='#353b36', lit=True)
    s.arch(150, 60, 40, 42, fill='#0a0d0c', frame=STONE)
    s.add(f'<g stroke="#5a4a32" stroke-width="2"><path d="M152 70 h36 M152 82 h36 M152 94 h36"/></g>')
    s.add(f'<path d="M162 78 l16 -12 M162 66 l16 12" stroke="{SILVER}" stroke-width="2" opacity=".6"/>')
    s.banner(196, 46, 30)
    s.torch(126, 62); s.torch(236, 62)
    s.add(f'<rect y="100" width="360" height="40" fill="{s.lin([(0, "#2a2620"), (1, "#141210")])}"/>')
    s.add(f'<path d="M62 120 L92 84 L122 120Z" fill="#d8ccb0"/><path d="M92 84 L92 120" stroke="#8a7a5a"/><path d="M84 120 L92 102 L100 120Z" fill="#2a2018"/>')
    s.add(f'<path d="M82 92 h20 M92 86 v12" stroke="{BLOOD}" stroke-width="3"/>')
    s.add(f'<g transform="translate(262 104)"><rect x="-34" y="0" width="68" height="18" fill="#5a3e24"/>'
          f'<path d="M-34 0 Q0 -30 34 0Z" fill="#7a6a4a"/><circle cx="-22" cy="20" r="8" fill="none" stroke="#3a2818" stroke-width="3"/>'
          f'<circle cx="22" cy="20" r="8" fill="none" stroke="#3a2818" stroke-width="3"/><path d="M34 12 l18 4" stroke="#3a2818" stroke-width="3"/></g>')
    s.add(f'<rect x="234" y="96" width="10" height="8" fill="{GOLD}" opacity=".8"/><rect x="246" y="98" width="8" height="6" fill="#8a6a4a"/>')
    s.glow(180, 120, 46, EMBER, .45)
    s.add(f'<path d="M166 132 l28 -6 M166 126 l28 6" stroke="#3a2818" stroke-width="4"/>')
    s.add(f'<path d="M180 128 q8 -10 2 -22 q-2 8 -8 10 q-6 -6 -2 -14 q-10 10 -4 26z" fill="{EMBER}"/><path d="M180 128 q4 -6 0 -12 q-4 6 -2 12z" fill="{TORCH}"/>')
    s.cloaked(146, 136, .7, '#120c08', True, TORCH)
    s.cloaked(214, 136, .72, '#120c08', False, TORCH, sword=True)
    s.mist(110, .15)

def bust(s, bg, cloak, trim, skin='#d8a882', hair=None, hair_c='#3a2a1a', extra=None, back=None, hood=False, beard=None):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="{s.rad([(0, bg), (1, NIGHT)], cx=.6, cy=.35, r=.8)}"/>')
    if back: back(s)
    s.mist(180, .15, 3)
    body = 'M24 200 Q26 150 68 138 Q86 132 90 120 H110 Q114 132 132 138 Q174 150 176 200Z'
    s.add(f'<path d="{body}" fill="{cloak}"/><path d="M68 138 Q86 132 90 120 H110 Q114 132 132 138 L120 152 H80Z" fill="#0005"/>')
    s.add(f'<path d="M80 150 Q100 162 120 150" stroke="{trim}" stroke-width="4" fill="none"/><circle cx="100" cy="158" r="5" fill="{trim}"/>')
    s.add(f'<rect x="90" y="110" width="20" height="20" fill="{skin}"/><ellipse cx="100" cy="86" rx="26" ry="31" fill="{skin}"/>')
    s.add(f'<ellipse cx="75" cy="90" rx="4" ry="7" fill="{skin}"/><ellipse cx="125" cy="90" rx="4" ry="7" fill="{skin}"/>')
    s.add(f'<g fill="#1a1410"><ellipse cx="90" cy="88" rx="2.8" ry="3.2"/><ellipse cx="110" cy="88" rx="2.8" ry="3.2"/></g>'
          f'<path d="M84 80 q6 -3 12 0 M104 80 q6 -3 12 0" stroke="#3a2a20" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
          f'<path d="M100 92 q-3 8 1 10" stroke="#0004" stroke-width="1.6" fill="none"/><path d="M93 106 q7 3 14 0" stroke="#6a3020" stroke-width="2" fill="none" stroke-linecap="round"/>')
    s.add(f'<ellipse cx="100" cy="86" rx="26" ry="31" fill="{s.rad([(0, "#000", 0), (.7, "#000", 0), (1, "#000", .3)], cx=.35, cy=.35, r=.75)}"/>')
    HAIR = {
        'short': f'<path d="M73 84 Q71 52 100 52 Q130 52 127 84 Q122 66 110 64 Q96 70 82 64 Q76 70 73 84Z" fill="{hair_c}"/>',
        'long': f'<path d="M70 126 Q62 58 100 52 Q138 58 130 126 L123 126 Q126 82 116 68 Q100 76 84 68 Q74 82 77 126Z" fill="{hair_c}"/>',
        'braid': f'<path d="M72 90 Q70 54 100 52 Q130 54 128 90 Q120 68 100 66 Q80 68 72 90Z" fill="{hair_c}"/><path d="M126 86 q8 30 0 60" stroke="{hair_c}" stroke-width="8" stroke-dasharray="7 2"/>',
        'bald': f'<path d="M74 78 Q76 56 100 56 Q124 56 126 78 Q114 66 100 66 Q86 66 74 78Z" fill="{hair_c}" opacity=".4"/>',
    }
    if hair: s.add(HAIR[hair])
    if beard: s.add(f'<path d="M74 96 Q78 {beard} 100 {beard + 6} Q122 {beard} 126 96 Q114 110 100 110 Q86 110 74 96Z" fill="{hair_c}"/><path d="M90 104 q10 4 20 0" stroke="#0005" stroke-width="2" fill="none"/>')
    if hood: s.add(f'<path d="M64 130 Q58 50 100 44 Q142 50 136 130 L126 128 Q130 74 100 64 Q70 74 74 128Z" fill="{cloak}"/><path d="M66 120 Q62 56 100 46" stroke="{trim}" stroke-width="1.5" fill="none" opacity=".7"/>')
    if extra: extra(s)

@ch
def ilsa(s):
    def ex(s):
        s.add(f'<path d="M134 196 l26 -110" stroke="#5a4028" stroke-width="3"/><path d="M152 90 q14 40 6 96" stroke="#c8b890" stroke-width="1" fill="none"/>')
        s.add(f'<path d="M118 60 l14 -18 l2 14z" fill="{INK}"/>')
    bust(s, '#24302a', '#2a3a2a', '#8a7a4a', '#e0b090', 'braid', '#1a1410', ex, lambda s: s.mountains(140, 3, '#1a2622', True, hmax=70), hood=True)

@ch
def odran(s):
    def ex(s):
        s.add(f'<path d="M150 200 V70" stroke="#5a4028" stroke-width="4"/><path d="M144 80 q6 -16 12 0 q-6 8 -12 0" fill="#7aa860"/>')
        s.add(f'<path d="M86 150 v40 M114 150 v40" stroke="#a89878" stroke-width="2"/>')
    bust(s, '#2a2a20', '#5a4a34', '#c8b890', '#d8a882', 'bald', '#6a5a4a', ex, beard=124)

@ch
def hagen(s):
    def ex(s):
        s.add(f'<path d="M70 82 Q70 46 100 46 Q130 46 130 82 L126 84 Q124 60 100 58 Q76 60 74 84Z" fill="#8a9098"/><path d="M98 46 v38 M102 46 v38" stroke="#5a6068" stroke-width="2"/>')
        s.add(f'<path d="M70 82 h60" stroke="#5a6068" stroke-width="3"/><path d="M88 52 l4 -6 M112 52 l-4 -6" stroke="#5a6068"/>')
        s.add(f'<path d="M36 200 V150 Q36 136 50 132 L68 140 Q58 150 58 200Z" fill="#8a9098"/>')
    bust(s, '#2a2424', '#5a2a24', GOLD, '#c8906a', None, '#4a3a2a', ex, beard=118, back=lambda s: s.banner(150, 20, 50))

@ch
def merle(s):
    def ex(s):
        s.glow(150, 160, 30, EMBER, .7)
        s.add(f'<path d="M150 140 q10 12 6 24 q-6 6 -12 0 q-4 -12 6 -24z" fill="{EMBER}"/><path d="M150 150 q4 6 2 12 q-3 3 -6 0 q-1 -6 4 -12z" fill="#ffe0a0"/>')
    bust(s, '#3a1a14', '#6a2a22', TORCH, '#f0c8a0', 'long', '#c84a2a', ex)

@ch
def torvin(s):
    def ex(s):
        s.add(f'<path d="M150 200 l10 -70" stroke="#5a4028" stroke-width="5"/><path d="M146 134 q20 -10 30 6 l-22 6z" fill="#9aa0a8"/>')
        s.add(f'<path d="M84 112 l4 30 l4 -24 l4 30 l4 -30 l4 24 l4 -30" stroke="{GOLD}" stroke-width="1.5" fill="none"/>')
    bust(s, '#2a2018', '#4a3a2a', GOLD, '#d89a72', 'bald', '#a85a2a', ex, beard=146)

@ch
def aelis(s):
    def ex(s):
        s.add(f'<path d="M74 80 l-14 -18 l10 20z M126 80 l14 -18 l-10 20z" fill="#e8c8a8"/>')
        s.add(f'<path d="M150 200 Q170 120 150 40" stroke="#8a6a3a" stroke-width="3" fill="none"/><path d="M150 40 L150 200" stroke="#ddd" stroke-width=".8"/>')
        s.add(f'<path d="M86 60 q14 -6 28 0" stroke="{SILVER}" stroke-width="1.6" fill="none"/>')
    bust(s, '#1a2a24', '#3a5a3a', SILVER, '#f0d0b0', 'long', '#e8d8a8', ex, lambda s: s.pines(170, 8, 0, 200, 40, 90, '#10201a'))

@ch
def ysolde(s):
    def ex(s):
        s.add(f'<g fill="none" stroke="#2a2a2a" stroke-width="1.6"><circle cx="90" cy="88" r="7"/><circle cx="110" cy="88" r="7"/><path d="M97 88 h6"/></g>')
        s.add(f'<g transform="translate(150 166) rotate(-8)"><rect x="-18" y="-14" width="36" height="28" fill="#3a2a4a"/><path d="M-12 -6 l4 4 l6 -6 l6 6" stroke="{SILVER}" stroke-width="1" fill="none"/><circle cx="8" cy="4" r="2" fill="{SILVER}"/></g>')
    bust(s, '#14182a', '#2a2a4a', SILVER, '#e8c8a8', 'short', '#2a2a3a', ex, lambda s: s.stars(30, 0, 100))

@ch
def grimm(s):
    def ex(s):
        s.add(f'<path d="M66 74 Q68 50 100 50 Q132 50 134 74 L150 80 Q130 84 118 76 Q100 70 82 76 Q70 80 50 80Z" fill="#4a3a28"/>')
        s.add(f'<g transform="translate(30 150)"><path d="M0 50 V10 Q0 -10 20 -10 Q30 -10 34 0 L40 -20 L44 0 Q50 10 40 20 V50Z" fill="#6a6058"/><circle cx="28" cy="2" r="2" fill="#111"/></g>')
    bust(s, '#2a241a', '#5a4a32', '#a88a4a', '#c8906a', 'short', '#3a2a1a', ex, beard=112)

# ---------------- Ungeheuer ----------------
def mbg(s, c1='#1c2624', glow=None):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="{s.rad([(0, c1), (1, NIGHT)], cx=.5, cy=.45, r=.75)}"/>')
    if glow: s.glow(100, 100, 90, glow, .3)

@mo
def nebelwolf(s):
    mbg(s, '#1e2a2a', MIST)
    s.mist(160, .4, 4)
    s.add(f'<g transform="translate(100 120)"><path d="M-60 30 Q-50 -10 -10 -16 L10 -40 L18 -20 L30 -36 L32 -14 Q56 -4 60 16 L44 20 Q30 10 20 14 L10 40 H-6 L-10 18 Q-30 22 -40 40 H-54Z" fill="#4a5a5a"/>'
          f'<path d="M-60 30 Q-50 -10 -10 -16" stroke="{MIST}" stroke-width="2" fill="none" opacity=".6"/>'
          f'<circle cx="38" cy="-4" r="3" fill="{SILVER}"/><path d="M50 12 l8 2 l-6 4z" fill="#ddd"/></g>')
    s.glow(138, 116, 10, SILVER, .6)

@mo
def aschekrieger(s):
    mbg(s, '#2a2220', EMBER)
    s.add(f'<g transform="translate(100 196)"><path d="M-40 0 V-80 Q-40 -100 0 -104 Q40 -100 40 -80 V0Z" fill="#3a3634"/>'
          f'<path d="M-26 -104 Q-28 -150 0 -152 Q28 -150 26 -104Z" fill="#4a4644"/><rect x="-18" y="-136" width="36" height="6" fill="#000"/>'
          f'<path d="M40 -60 L70 -150" stroke="#8a8a8a" stroke-width="5"/><path d="M-40 -80 h80" stroke="#2a2624" stroke-width="4"/></g>')
    for _ in range(20):
        s.add(f'<circle cx="{f(s.rnd.uniform(40, 160))}" cy="{f(s.rnd.uniform(20, 180))}" r="1.2" fill="{EMBER}" opacity=".8"/>')
    s.glow(100, 63, 16, EMBER, .7)

@mo
def irrlicht(s):
    mbg(s, '#101a1e')
    s.add(f'<path d="M0 160 Q100 140 200 170 V200 H0Z" fill="#0a1210"/>')
    for x, y, r in ((100, 80, 14), (60, 120, 6), (150, 110, 8)):
        s.glow(x, y, r * 4, '#b0e8ff', .6)
        s.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e8faff"/>')
    s.add(f'<path d="M100 94 q-30 40 -60 60" stroke="#b0e8ff" stroke-width="1" fill="none" stroke-dasharray="3 4" opacity=".6"/>')

@mo
def hoehlentroll(s):
    mbg(s, '#22261e', MOSS)
    s.add(f'<g transform="translate(100 200)"><path d="M-70 0 Q-80 -80 -40 -110 Q0 -130 40 -110 Q80 -80 70 0Z" fill="#5a6a48"/>'
          f'<ellipse cx="0" cy="-120" rx="30" ry="26" fill="#6a7a54"/><circle cx="-10" cy="-124" r="3" fill="#ffd060"/><circle cx="10" cy="-124" r="3" fill="#ffd060"/>'
          f'<path d="M-14 -106 l4 6 l4 -6 M6 -106 l4 6 l4 -6" stroke="#eee" stroke-width="2" fill="none"/><path d="M-6 -116 q6 4 12 0" stroke="#3a4a30" stroke-width="2" fill="none"/>'
          f'<path d="M70 -60 L96 -150" stroke="#4a3a28" stroke-width="10" stroke-linecap="round"/></g>')

@mo
def goblinbande(s):
    mbg(s, '#24221a', TORCH)
    for x, k in ((50, .8), (150, .85), (100, 1.0)):
        s.add(f'<g transform="translate({x} 196) scale({k})"><path d="M-26 0 Q-24 -50 0 -54 Q24 -50 26 0Z" fill="#4a5a2a"/><ellipse cx="0" cy="-70" rx="20" ry="18" fill="#6a7a3a"/>'
              f'<path d="M-18 -74 l-20 -10 l16 16z M18 -74 l20 -10 l-16 16z" fill="#6a7a3a"/><circle cx="-7" cy="-72" r="3" fill="{TORCH}"/><circle cx="7" cy="-72" r="3" fill="{TORCH}"/>'
              f'<path d="M-8 -60 q8 5 16 0" stroke="#222" stroke-width="2" fill="none"/><path d="M22 -30 l20 -30" stroke="#aaa" stroke-width="3"/></g>')

@mo
def harpyie(s):
    mbg(s, '#22202a', '#c8a0ff')
    s.add(f'<g transform="translate(100 110)"><path d="M0 0 Q-60 -60 -96 -20 Q-60 -30 -40 10 Q-70 0 -84 30 Q-40 20 -14 34Z" fill="#3a3040"/>'
          f'<path d="M0 0 Q60 -60 96 -20 Q60 -30 40 10 Q70 0 84 30 Q40 20 14 34Z" fill="#3a3040"/>'
          f'<ellipse cx="0" cy="20" rx="16" ry="30" fill="#4a3a4a"/><circle cx="0" cy="-12" r="12" fill="#8a7a8a"/><path d="M-12 -18 q12 -14 24 0" fill="#2a2030"/>'
          f'<circle cx="-4" cy="-12" r="2" fill="{BLOOD}"/><circle cx="4" cy="-12" r="2" fill="{BLOOD}"/><path d="M-10 50 l-4 14 M10 50 l4 14" stroke="#c8a858" stroke-width="3"/></g>')

@mo
def nebelgeist(s):
    mbg(s, '#18221f')
    s.mist(100, .5, 6, 30)
    s.add(f'<path d="M60 200 Q50 120 70 80 Q100 30 130 80 Q150 120 140 200 Q120 170 100 200 Q80 170 60 200Z" fill="{MIST}" opacity=".5" filter="url(#b2)"/>')
    s.add(f'<ellipse cx="88" cy="88" rx="6" ry="10" fill="{INK}"/><ellipse cx="112" cy="88" rx="6" ry="10" fill="{INK}"/><ellipse cx="100" cy="116" rx="8" ry="12" fill="{INK}"/>')

@mo
def steinwaechter(s):
    mbg(s, '#22241e', SILVER)
    s.add(f'<g transform="translate(100 200)"><rect x="-40" y="-110" width="80" height="110" fill="#6a6a60"/><rect x="-26" y="-150" width="52" height="44" fill="#7a7a70"/>'
          f'<path d="M-40 -110 h80 M-40 -70 h80 M-10 -110 v110" stroke="#4a4a40" stroke-width="2"/><path d="M-40 -100 l-24 60 l14 4 l18 -40 M40 -100 l24 60 l-14 4 l-18 -40" fill="#6a6a60"/>'
          f'<rect x="-16" y="-134" width="10" height="4" fill="{SILVER}"/><rect x="6" y="-134" width="10" height="4" fill="{SILVER}"/><path d="M-20 -90 l40 30 M-14 -40 l20 -18" stroke="#3a3a30" stroke-width="1.5"/></g>')
    s.glow(100, 66, 20, SILVER, .5)

@mo
def sumpfhexe(s):
    mbg(s, '#1a2418', '#a0ff80')
    s.add(f'<path d="M0 170 Q100 150 200 176 V200 H0Z" fill="#1a2a14"/>')
    s.cloaked(110, 196, 2.2, '#2a2a1a', True, '#a0ff80', staff=True)
    s.add(f'<path d="M96 76 q14 6 28 0" stroke="#a0ff80" stroke-width="1" fill="none"/><circle cx="104" cy="72" r="1.6" fill="#a0ff80"/><circle cx="116" cy="72" r="1.6" fill="#a0ff80"/>')
    s.add(f'<path d="M40 196 q4 -30 20 -36 q16 6 20 36z" fill="#2a2a2a"/>')
    s.glow(60, 166, 20, '#a0ff80', .5)

@mo
def riesenspinne(s):
    mbg(s, '#1a1a1e')
    for r in (30, 60, 90):
        s.add(f'<circle cx="100" cy="60" r="{r}" fill="none" stroke="#c8c8d0" stroke-width=".6" opacity=".4"/>')
    for a in range(0, 360, 30):
        s.add(f'<path d="M100 60 L{f(100 + 110 * math.cos(math.radians(a)))} {f(60 + 110 * math.sin(math.radians(a)))}" stroke="#c8c8d0" stroke-width=".6" opacity=".4"/>')
    s.add(f'<g transform="translate(100 120)">' + ''.join(
        f'<path d="M0 0 Q{f(sx * 40)} {f(-30 + i * 14)} {f(sx * 70)} {f(10 + i * 16)}" stroke="#2a2228" stroke-width="5" fill="none"/>' for i in range(4) for sx in (-1, 1))
        + f'<ellipse cx="0" cy="10" rx="30" ry="34" fill="#2a2228"/><ellipse cx="0" cy="-22" rx="18" ry="14" fill="#3a3038"/>'
        + ''.join(f'<circle cx="{x}" cy="-24" r="2.4" fill="{BLOOD}"/>' for x in (-8, -3, 3, 8)) + '</g>')

@mo
def nebelgaenger(s):
    mbg(s, '#18201e', SILVER)
    s.mist(150, .4, 5, 26)
    s.cloaked(100, 196, 2.6, '#1a2422', True, SILVER, sword=True)
    s.add(f'<circle cx="94" cy="62" r="2" fill="{SILVER}"/><circle cx="106" cy="62" r="2" fill="{SILVER}"/>')

@mo
def knochenreiter(s):
    mbg(s, '#1e1c22', '#c8b8ff')
    s.add(f'<g transform="translate(100 190)"><path d="M-70 0 L-60 -40 Q-50 -70 -10 -70 H40 L70 -100 L80 -90 L60 -60 Q60 -40 50 -30 L56 0 H44 L36 -26 H-30 L-46 0Z" fill="#d8d2bf"/>'
          f'<path d="M-40 -60 h70 M-30 -50 v20 M-10 -50 v20 M10 -50 v20" stroke="#8a8478" stroke-width="2"/><circle cx="72" cy="-92" r="2" fill="#c8b8ff"/>'
          f'<path d="M-16 -70 V-120 Q-16 -136 0 -136 Q16 -136 16 -120 V-70" fill="#3a3640"/><ellipse cx="0" cy="-146" rx="10" ry="11" fill="#d8d2bf"/>'
          f'<circle cx="-4" cy="-148" r="2" fill="#c8b8ff"/><circle cx="4" cy="-148" r="2" fill="#c8b8ff"/><path d="M16 -110 L50 -170" stroke="#8a8a90" stroke-width="3"/></g>')

@mo
def glutbrut(s):
    mbg(s, '#2a1610', EMBER)
    for x, y, k in ((70, 140, 1.0), (140, 120, .8)):
        s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-30 20 Q-34 -10 -4 -16 Q20 -20 30 -6 L46 -14 L40 4 Q30 20 20 20Z" fill="#8a2a1a"/>'
              f'<path d="M-20 -10 Q-30 -40 -50 -36 Q-36 -24 -30 -6z M0 -14 Q0 -44 -14 -50 Q-6 -30 -10 -12z" fill="#b83a20"/>'
              f'<circle cx="34" cy="-8" r="2" fill="#ffe060"/><path d="M46 -10 q14 -2 20 4 q-8 4 -18 2" fill="{TORCH}"/><path d="M-30 20 q-20 4 -30 -6" stroke="#8a2a1a" stroke-width="5" fill="none"/></g>')
    s.glow(130, 110, 30, TORCH, .6)

# ---------------- Schattenfürsten ----------------
@bo
def morvhal(s):
    s.sky('#05090a', '#101c1c', '#2a3a38')
    s.mountains(170, 3, '#0c1414', False, 1.2, hmax=150)
    s.mist(120, .6, 9, 30)
    s.add(f'<path d="M120 200 Q110 120 150 80 Q180 40 210 80 Q250 120 240 200Z" fill="#0a1010" opacity=".85"/>')
    s.add(f'<path d="M150 60 l6 -20 l8 14 l8 -18 l8 18 l8 -14 l6 20z" fill="{SILVER}" opacity=".7"/>')
    s.add(f'<ellipse cx="166" cy="86" rx="5" ry="2.4" fill="{SILVER}"/><ellipse cx="194" cy="86" rx="5" ry="2.4" fill="{SILVER}"/>')
    s.glow(180, 86, 40, SILVER, .35)
    s.fortress(300, 196, .45, '#2a3230', True)

@bo
def knochenkoenigin(s):
    s.sky('#0a0810', '#1a1424', '#2a2034')
    s.moon_(70, 40, 14, '#d8c8ff')
    s.add(f'<path d="M0 200 Q90 150 180 170 Q270 150 360 200Z" fill="#141018"/>')
    for x in (40, 90, 270, 320):
        s.add(f'<path d="M{x - 14} 196 q14 -30 28 0z" fill="#2a2430"/>')
        s.cloaked(x, 178, .6, '#2a2630', True, '#c8b8ff')
    s.add(f'<path d="M140 200 Q140 110 180 96 Q220 110 220 200Z" fill="#2a2032"/><ellipse cx="180" cy="80" rx="18" ry="20" fill="#d8d2bf"/>'
          f'<circle cx="173" cy="78" r="4" fill="#000"/><circle cx="187" cy="78" r="4" fill="#000"/><circle cx="173" cy="78" r="1.4" fill="#c8b8ff"/><circle cx="187" cy="78" r="1.4" fill="#c8b8ff"/>'
          f'<path d="M160 62 l4 -16 l6 10 l4 -14 l6 12 l6 -12 l4 14 l6 -10 l4 16z" fill="#e8e2cf"/>')
    s.glow(180, 80, 50, '#c8b8ff', .3)

@bo
def glutwurm(s):
    s.sky('#140806', '#2a1410', '#4a2418')
    s.mountains(200, 3, '#1a0e0c', True, 1.0, hmax=120)
    s.glow(200, 120, 160, EMBER, .35)
    pts = ' '.join(f'{f(40 + i * 14)},{f(150 - math.sin(i * .45) * 40 - i * 2)}' for i in range(22))
    s.add(f'<polyline points="{pts}" fill="none" stroke="#6a1a10" stroke-width="30" stroke-linecap="round"/>')
    s.add(f'<polyline points="{pts}" fill="none" stroke="{EMBER}" stroke-width="4" stroke-dasharray="6 10" opacity=".8"/>')
    s.add(f'<g transform="translate(330 96)"><path d="M-30 -10 Q0 -40 30 -16 L20 4 Q0 0 -26 10Z" fill="#8a2010"/><circle cx="6" cy="-18" r="4" fill="#ffe060"/>'
          f'<path d="M-30 -14 l-14 -24 l20 14z M-14 -26 l-4 -26 l14 20z" fill="#b83a20"/><path d="M20 -4 q30 10 40 40 q-20 -10 -40 -20" fill="{TORCH}" opacity=".9"/></g>')
    s.add(f'<path d="M80 120 Q60 60 20 50 Q50 80 50 120z M120 100 Q120 30 80 10 Q100 60 96 104z" fill="#5a1a10" opacity=".9"/>')

# ---------------- Omen ----------------
def omen(s, moon=(300, 32, 11), fort=True):
    landscape(s, moon)
    if fort: s.fortress(110, 150, .55, '#30382f', True)

@ev
def ruhige_nacht(s):
    omen(s, (280, 34, 13))
    s.stars(30, 0, 60)

@ev
def kraehenschwarm(s):
    omen(s, (300, 30, 10))
    for _ in range(40):
        x, y, k = s.rnd.uniform(140, 360), s.rnd.uniform(10, 100), s.rnd.uniform(.4, 1.0)
        s.add(f'<path d="M{f(x - 6 * k)} {f(y)} q{f(3 * k)} {f(-3 * k)} {f(6 * k)} 0 q{f(3 * k)} {f(-3 * k)} {f(6 * k)} 0" stroke="{INK}" stroke-width="{f(1.6 * k)}" fill="none"/>')

@ev
def nebel_steigt(s):
    omen(s, (300, 32, 10))
    s.mist(110, .6, 9, 30)
    s.mist(80, .4, 6, 20)

@ev
def verschlossene_kammer(s):
    interior(s, '#2a2620', '#14100c', (60,))
    s.add(f'<rect x="150" y="30" width="80" height="110" fill="#3a2a1a" stroke="#2a1a10" stroke-width="4"/><path d="M150 60 h80 M150 100 h80" stroke="#6a6a6a" stroke-width="4"/>')
    s.add(f'<rect x="180" y="74" width="20" height="18" rx="3" fill="#8a8a8a"/><circle cx="190" cy="83" r="3" fill="#111"/>')

@ev
def kalte_schmiede(s):
    fy = interior(s, '#2a2a2e', '#141418', ())
    s.add(f'<path d="M140 {f(fy)} v-50 h100 v50z" fill="#2a2a30"/><path d="M155 {f(fy - 50)} q35 -20 70 0" fill="#3a3a40"/>')
    s.add(f'<rect width="360" height="160" fill="#9fd0ff" opacity=".07"/>')
    for _ in range(8):
        s.add(f'<path d="M{f(s.rnd.uniform(150, 230))} {f(fy - 54)} q4 -14 0 -28" stroke="#ccc" stroke-width="1" fill="none" opacity=".3"/>')

@ev
def ferner_horn(s):
    omen(s, (60, 30, 10))
    s.add(f'<g transform="translate(290 80)"><path d="M-30 10 Q0 0 20 -20 L26 -14 Q10 10 -26 20Z" fill="#c8b890"/><path d="M20 -20 l10 -6 l2 16z" fill="#a89870"/></g>')
    for r in (12, 24, 36):
        s.add(f'<path d="M{330 + r * .3} {60 - r} a{r} {r} 0 0 1 0 {r * 2}" stroke="#c8b890" stroke-width="1" fill="none" opacity="{f(.7 - r / 60)}"/>')

@ev
def verrat_am_tor(s):
    omen(s, None)
    s.add(f'<rect width="360" height="160" fill="#000" opacity=".3"/>')
    s.cloaked(170, 150, 1.1, INK, True, TORCH)
    s.add(f'<circle cx="190" cy="110" r="4" fill="{GOLD}"/><circle cx="196" cy="114" r="4" fill="{GOLD}"/>')
    s.glow(192, 112, 14, GOLD, .5)

@ev
def fluch_der_nebelhexe(s):
    omen(s, (300, 32, 10), fort=False)
    s.mist(100, .5, 6)
    s.add(f'<path d="M180 40 q-40 30 -10 60 q30 30 -20 50" stroke="#a0ff80" stroke-width="2" fill="none" opacity=".7"/>')
    s.glow(180, 40, 20, '#a0ff80', .5)
    s.cloaked(240, 150, 1.0, '#1a2214', True, '#a0ff80', staff=True)

@ev
def pilger(s):
    omen(s, (300, 30, 10))
    for i, x in enumerate((200, 225, 250, 275)):
        s.cloaked(x, 156 - i, .55, '#2a2420', True, TORCH, staff=(i % 2 == 0))
    s.glow(230, 130, 40, TORCH, .3)

@ev
def lawine(s):
    landscape(s, None)
    s.add(f'<path d="M140 0 Q170 80 360 120 V0Z" fill="{SNOW}" opacity=".7" filter="url(#b5)"/>')
    for _ in range(20):
        s.add(f'<circle cx="{f(s.rnd.uniform(180, 360))}" cy="{f(s.rnd.uniform(20, 120))}" r="{f(s.rnd.uniform(4, 12))}" fill="{SNOW}" opacity=".6"/>')

@ev
def blutmond(s):
    s.sky('#120606', '#2a0e0c', '#3a1a16')
    s.moon_(180, 50, 26, '#d0402a')
    s.mountains(140, 5, '#1a0c0a', False, hmax=70)
    s.fortress(180, 158, .6, '#2a1a18', True)

@ev
def markttag(s):
    omen(s, None, fort=False)
    for i, x in enumerate((70, 160, 250)):
        c = [BLOOD, '#3a5a8a', GOLD][i]
        s.add(f'<path d="M{x - 36} 112 L{x} 92 L{x + 36} 112Z" fill="{c}"/><rect x="{x - 32}" y="112" width="64" height="30" fill="#4a3a28"/>')
        s.crates(x - 30, 142, 2, .6) if hasattr(s, 'crates') else None
    s.cloaked(310, 156, .7, '#2a2018', False, TORCH)

@ev
def bote_ohne_pferd(s):
    omen(s, (300, 30, 10))
    s.add(f'<path d="M0 156 Q180 130 360 156" stroke="#3a3228" stroke-width="10" fill="none"/>')
    s.cloaked(240, 148, .9, '#2a1e18', True, BLOOD)
    s.add(f'<path d="M226 120 l-8 12" stroke="{BLOOD}" stroke-width="3"/>')

@ev
def schneesturm(s):
    omen(s, None)
    s.add(f'<rect width="360" height="160" fill="{SNOW}" opacity=".25"/>')
    for _ in range(140):
        x, y = s.rnd.uniform(0, 360), s.rnd.uniform(0, 160)
        s.add(f'<path d="M{f(x)} {f(y)} l8 3" stroke="#fff" stroke-width="{f(s.rnd.uniform(.6, 1.6))}" opacity=".7"/>')

@ev
def wachfeuer_erloeschen(s):
    landscape(s, None)
    s.add(f'<rect y="100" width="360" height="12" fill="{STONE}"/>')
    for i, x in enumerate(range(30, 360, 50)):
        lit = i < 3
        s.add(f'<path d="M{x - 6} 100 l6 -6 l6 6z" fill="#2a2018"/>')
        if lit:
            s.glow(x, 92, 16, EMBER, .7)
            s.add(f'<path d="M{x} 82 q4 6 2 10 q-4 2 -6 0 q-1 -5 4 -10z" fill="{EMBER}"/>')
        else:
            s.add(f'<path d="M{x} 92 q3 -10 0 -20" stroke="#888" stroke-width="1" fill="none" opacity=".5"/>')

@ev
def geisterzug(s):
    omen(s, (300, 30, 10), fort=False)
    for i in range(9):
        x = 40 + i * 34; y = 140 - i * 6
        s.add(f'<g opacity="{f(.8 - i * .07)}">')
        s.cloaked(x, y, .7 - i * .03, MIST, True)
        s.add('</g>')

@ev
def soeldner(s):
    omen(s, None)
    for i, x in enumerate((180, 210, 240, 270, 300)):
        s.cloaked(x, 156, .7, '#2a2a2a', False, SILVER, sword=True)
    s.banner(330, 80, 40, '#2a2a6a', SILVER)

@ev
def segen_der_schwestern(s):
    interior(s, '#2a2a30', '#141418', ())
    s.glow(180, 70, 120, TORCH, .3)
    for i in range(9):
        x = 40 + i * 35; y = 110 - (i % 3) * 6
        s.add(f'<rect x="{x - 2}" y="{y}" width="4" height="18" fill="#e8e0c8"/><ellipse cx="{x}" cy="{y - 3}" rx="1.8" ry="3.4" fill="{TORCH}"/>')
        s.glow(x, y - 3, 10, TORCH, .6)

@ev
def wolfsgeheul(s):
    s.sky('#0a1014', '#1a2428', '#2a3638')
    s.moon_(180, 50, 22)
    s.mountains(150, 4, '#0e1616', False, hmax=60)
    for x in (110, 250):
        s.add(f'<g transform="translate({x} 128)"><path d="M-20 30 Q-18 6 0 0 L8 -24 L14 -20 L12 0 Q20 10 18 30Z" fill="{INK}"/><path d="M8 -24 l4 -8" stroke="{INK}" stroke-width="3"/></g>')

@ev
def sternschnuppe(s):
    omen(s, None)
    s.stars(40, 0, 80)
    s.add(f'<path d="M60 10 L240 70" stroke="{s.lin([(0, "#fff", 0), (1, "#fff")], 0, 0, 1, 0)}" stroke-width="3" stroke-linecap="round"/>')
    s.glow(240, 70, 20, SILVER, .8)
    s.glow(300, 110, 30, SILVER, .4)

# ---------------- Titelbild und Hintergrund ----------------
def cover():
    s = Svg(400, 220, 41)
    s.sky('#081012', '#1a2a2a', '#4a5e56')
    s.stars(50, 0, 90)
    s.moon_(320, 40, 18)
    s.mountains(150, 4, '#1e2c2a', True, 1.0, hmax=140)
    s.mist(140, .45, 7, 18)
    s.fortress(200, 168, 1.15, '#3a423a', True)
    s.banner(260, 70, 30)
    s.mountains(222, 5, '#0e1816', False, .5, hmax=60)
    s.pines(222, 16, 0, 400, 30, 60, '#0a1412')
    s.mist(200, .35, 5, 12)
    return s.render()

def background():
    s = Svg(240, 240, 5)
    s.add('<rect width="240" height="240" fill="#0d1413"/>')
    for i in range(10):
        y = 12 + i * 24
        pts = ' '.join(f'{x},{f(y + math.sin(x / 20 + i) * 4)}' for x in range(0, 241, 10))
        s.add(f'<polyline points="{pts}" fill="none" stroke="#1d2b28" stroke-width="1.2"/>')
    return s.render(grain=False, vignette=False)

def main():
    only = sys.argv[1:]
    groups = [('auftraege', ADV, AW, AH), ('helden', CH, SQ, SQ), ('ungeheuer', MO, SQ, SQ), ('schattenfuersten', BO, BW, BH), ('omen', EV, EW, EH)]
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
    with open(os.path.join(OUT, 'titelbild.svg'), 'w') as fh: fh.write(cover())
    with open(os.path.join(OUT, 'hintergrund.svg'), 'w') as fh: fh.write(background())
    vp = os.path.join(PACK, 'visuals.json')
    vis = json.load(open(vp))
    out = {'cover': 'images/titelbild.svg', 'background': 'images/hintergrund.svg', 'backgroundOpacity': 0.4, 'cards': cards}
    for k, v in vis.items():
        if k not in out: out[k] = v
    with open(vp, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=2); fh.write('\n')
    print(len(cards), 'Kartenbilder')

if __name__ == '__main__':
    main()
