"""Erzeugt alle Bilder für packs/kingsport (python3 tools/art/kingsport_art.py)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kslib import *

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'packs', 'kingsport', 'images')
AW, AH = 360, 140   # Orte (Kopfbild)
EW, EH = 360, 160   # Nachrichten der Nacht
BW, BH = 360, 200   # Große Alte
SQ = 200            # Ermittler, Kreaturen

def harbor(s, horizon=92, moon=(280, 34, 13), town=True, lh=None):
    s.sky()
    s.stars(25, horizon - 20)
    if moon: s.moon(*moon)
    s.fog(horizon - 6, .14)
    s.sea(horizon, moon_x=moon[0] if moon else None)
    if town: s.town(horizon + 2, 0, s.w * .45, 14, 30, lit=.3)
    if lh: s.lighthouse(*lh)

ADV = {}
def adv(fn):
    ADV[fn.__name__.replace('_', '-')] = fn
    return fn

@adv
def bootsschuppen(s):
    fy = s.room('#1a2a2a', '#0b1415', 112)
    s.window(250, 20, 50, 56)
    s.lamp(90, 40, .9)
    for i in range(6):
        x = 20 + i * 52
        tilt = -8 if i != 3 else 14
        s.add(f'<g transform="rotate({tilt} {x} 112)"><path d="M{x-8} 112 q-4 -30 2 -52 q2 -10 8 -12 q8 2 8 12 q4 20 0 52z" fill="{INK}"/><circle cx="{x+2}" cy="{50}" r="7" fill="{INK}"/></g>')
    s.eyes(3 * 52 + 22, 49, 4, 1.2)

@adv
def raeucherei(s):
    s.room('#2b2016', '#100c09', 118)
    s.glow(180, 130, 140, '#d27a3a', .35)
    for i in range(9):
        x = 20 + i * 38
        s.add(f'<path d="M{x} 14 H{x+30}" stroke="{INK}" stroke-width="2"/>')
        for j in range(3):
            fx = x + 4 + j * 9
            ln = 30 if not (i == 5 and j == 1) else 62
            s.add(f'<path d="M{fx} 14 q3 {ln*.5} 0 {ln} q-3 -{ln*.5} 0 -{ln}z" fill="{INK}"/>')
    s.add(f'<path d="M204 76 q6 6 2 16 q-2 6 3 12" stroke="{INK}" stroke-width="2.4" fill="none"/>')
    s.eyes(209, 60, 4, 1.1)
    s.fog(120, .12, '#c9a37a')

@adv
def seefahrerbibliothek(s):
    s.room('#1c2622', '#0b1110', 118)
    s.shelf(10, 10, 90, 108, rows=5)
    s.shelf(270, 10, 80, 108, rows=5)
    s.window(140, 18, 70, 70, panes=3)
    s.add(f'<path d="M120 118 h120 v-8 h-120z" fill="{INK}"/><path d="M150 110 v-18 h60 v18" fill="{INK}"/>')
    s.add(f'<path d="M160 96 q15 -6 20 0 q5 -6 20 0 v4 h-40z" fill="{BONE}" opacity=".9"/>')
    s.text_glyphs(163, 98, 5, GLOW, 3.5)
    s.glow(180, 96, 40, GLOW, .4)
    s.candle(132, 110, .8)

@adv
def hafenkirche(s):
    s.sky('#0a1a22', '#183338', '#2c4a4a')
    s.stars(30, 70)
    s.moon(70, 34, 12)
    s.fog(100, .16)
    s.town(118, 190, 360, 14, 30)
    s.church(140, 118, 1.15)
    s.ground(118, INK, 6, 2)
    s.add(f'<path d="M163 42 q2 6 -1 12" stroke="{GLOW}" stroke-width="1" fill="none" opacity=".7"/>')
    s.glow(165, 52, 18, GLOW, .45)

@adv
def wrack(s):
    s.sky('#0b1a20', '#1a3236', '#355250')
    s.moon(300, 30, 14)
    s.fog(90, .15)
    s.sea(96, 300)
    s.ground(112, INK, 5, 4)
    s.wreck(150, 116, 1.1)
    s.crates(70, 118, 3, .7)
    s.glow(170, 100, 30, GLOW, .5)
    s.eyes(168, 98, 5, 1.1)

@adv
def apotheke(s):
    s.room('#1d2a24', '#0b1310', 116)
    s.shelf(20, 14, 320, 70, rows=3, color='#08100e')
    r = s.rnd
    for i in range(22):
        x = 28 + i * 14
        y = 14 + (i % 3) * 23 + 20
        c = r.choice([GLOW, '#c9874a', '#8fb7c9', '#b48ad6', LAMP])
        s.add(f'<path d="M{x} {y} h6 v-9 h-1 v-4 h-4 v4 h-1z" fill="{c}" opacity=".75"/>')
    s.add(f'<rect x="0" y="92" width="360" height="24" fill="{INK}"/>')
    s.add(f'<path d="M170 92 l6 -16 h8 l6 16z" fill="#a9c96a" opacity=".6"/>')
    s.glow(180, 86, 40, GLOW, .3)
    s.candle(110, 92, .9)

@adv
def hohes_haus(s):
    s.sky('#0a1820', '#1a3138', '#3b5652')
    s.stars(40, 60)
    s.moon(80, 28, 11, crescent=True)
    s.fog(80, .2, n=7, h=20)
    s.sea(110, None)
    s.cliff(170, 360, 44)
    s.house(268, 46, 36, 26, .7, lit=.0)
    s.add(f'<rect x="279" y="30" width="6" height="7" fill="{LAMP}"/><rect x="290" y="30" width="6" height="7" fill="{GLOW}"/>')
    s.glow(288, 34, 30, LAMP, .4)
    s.fog(60, .22, n=6, h=10)

@adv
def fischmarkt(s):
    s.sky('#0b1a20', '#132a30', '#1f3a3a')
    s.moon(60, 26, 10)
    s.fog(70, .12)
    s.town(80, 0, 360, 22, 46, lit=.15)
    s.add(f'<rect y="80" width="360" height="60" fill="#071012"/>')
    for i in range(5):
        x = 20 + i * 70
        s.add(f'<path d="M{x} 80 l8 -18 h40 l8 18z" fill="{INK2}"/><rect x="{x+4}" y="80" width="48" height="22" fill="{INK}"/>')
    s.crates(150, 132, 3, 1.0)
    s.glow(190, 118, 40, GLOW, .45)
    s.add(f'<path d="M176 112 q14 -10 30 0" stroke="{GLOW}" stroke-width="1.5" fill="none"/>')
    s.lamp(320, 54, .7, hang=False)

@adv
def atelier(s):
    s.room('#262230', '#100e14', 116)
    s.window(250, 16, 70, 66)
    s.add(f'<path d="M110 116 l20 -90 m-10 90 l-10 -90 m10 0 l25 90" stroke="{INK}" stroke-width="3"/>')
    g = s.lin([(0, '#2f5552'), (1, '#0d2226')])
    s.add(f'<rect x="88" y="30" width="66" height="50" fill="{g}" stroke="{INK}" stroke-width="3"/>')
    s.add(f'<path d="M92 66 q30 -4 58 2 v10 h-58z" fill="#0b1a1c"/><path d="M118 70 q3 -26 8 -28 q5 2 8 28z" fill="{INK}"/>')
    s.eyes(126, 50, 4, 1)
    s.add(f'<rect x="30" y="70" width="40" height="46" fill="{INK}"/>')
    s.candle(50, 70, .8)

@adv
def pension(s):
    s.room('#1c1f20', '#0a0c0c', 122, planks=False)
    s.add(f'<path d="M0 0 L180 -30 L360 0 V20 L180 -6 L0 20z" fill="{INK}"/>')
    for i in range(7):
        x = 10 + i * 55
        s.add(f'<path d="M{x} 0 L{x+20} 122" stroke="{INK}" stroke-width="5"/>')
    for i in range(5):
        x = 40 + i * 64
        s.add(f'<path d="M{x} 18 q20 40 0 70 m0 -70 q-20 40 0 70 m-14 -50 h28 m-30 20 h32" stroke="#3a4d4a" stroke-width="1" fill="none"/>')
        s.add(f'<rect x="{x-5}" y="{50 + (i%2)*12}" width="10" height="7" fill="{BONE}" opacity=".7" transform="rotate({(-1)**i*12} {x} 55)"/>')
    s.window(165, 30, 30, 30, panes=2)

@adv
def gemeindehaus(s):
    s.room('#2a2219', '#100c08', 118)
    s.lamp(180, 30, 1.1)
    for row in range(2):
        for i in range(9):
            x = 22 + i * 38 + row * 12
            base = 118 - row * 2
            s.person(x, base + 6, .7 + row * .12, color=INK if row else INK2, hat=None)
            if (i + row) % 3 == 0:
                s.glow(x + 6, base - 14, 5, LAMP, .9)

@adv
def zollschuppen(s):
    s.room('#1a2328', '#0b1012', 118)
    for i in range(5):
        x = 30 + i * 14
        s.add(f'<path d="M{x} 18 V100" stroke="{INK}" stroke-width="2"/><path d="M{x-3} 22 l3 -8 l3 8z" fill="{INK}"/>')
    s.crates(150, 118, 4, 1.2)
    s.add(f'<rect x="220" y="60" width="44" height="30" fill="{INK}" stroke="#3d6a6a" stroke-width="1"/><path d="M220 60 l22 -10 l22 10" fill="{INK}"/>')
    s.add(f'<path d="M232 72 h20 M242 64 v18" stroke="{GLOW}" stroke-width="1.2" opacity=".7"/>')
    s.glow(242, 74, 30, GLOW, .35)
    s.lamp(320, 40, .8)

@adv
def fischzucht(s):
    s.sky('#081719', '#0f2629', '#1c3a3a')
    s.moon(300, 24, 9)
    s.add(f'<rect y="60" width="360" height="80" fill="#071113"/>')
    for i in range(3):
        x = 20 + i * 115
        s.add(f'<rect x="{x}" y="74" width="100" height="44" fill="{s.lin([(0,"#173d3d"),(1,"#041012")])}" stroke="{INK}" stroke-width="4"/>')
    s.add(f'<path d="M150 78 l6 30 l10 -24 l8 28 l10 -30" stroke="#3a5b58" stroke-width="1" fill="none"/>')
    s.glow(180, 98, 40, GLOW, .5)
    s.eyes(176, 98, 6, 1.3)
    s.add(f'<path d="M140 118 q20 -16 40 0" stroke="{INK}" stroke-width="6" fill="none"/>')

@adv
def hafenregister(s):
    s.room('#22251f', '#0d0e0b', 118)
    for i in range(4):
        s.shelf(10 + i * 88, 8, 70, 80, rows=4, color='#0a0c09')
    s.add(f'<rect x="100" y="96" width="160" height="22" fill="{INK}"/>')
    s.add(f'<path d="M140 96 q20 -6 40 0 q20 -6 40 0 v-2 q-20 -6 -40 0 q-20 -6 -40 0z" fill="{BONE}" opacity=".85"/>')
    for j in range(3):
        s.add(f'<path d="M146 {88+j*2.5} h28 M186 {88+j*2.5} h28" stroke="#4b4232" stroke-width=".7"/>')
    s.lamp(180, 44, .9)

@adv
def friedhof(s):
    s.sky('#0a1820', '#173036', '#2d4a48')
    s.stars(30, 50)
    s.moon(290, 28, 13)
    s.sea(70, 290)
    s.fog(84, .2, n=6)
    s.ground(96, INK, 4, 10)
    s.tree(40, 100, 70)
    r = s.rnd
    for i in range(10):
        s.gravestone(80 + i * 27 + r.uniform(-4, 4), 110 + r.uniform(-6, 6), r.uniform(.8, 1.3), INK, i % 3, r.uniform(-10, 10))
    s.fog(118, .18, n=5)

@adv
def faehre(s):
    s.room('#1e1a14', '#0b0907', 120)
    for i in range(6):
        s.add(f'<path d="M{20 + i*60} 0 V120" stroke="#000" stroke-opacity=".4" stroke-width="5"/>')
    for x in (90, 230):
        s.add(f'<rect x="{x}" y="40" width="80" height="80" rx="30" fill="{INK}"/>')
        s.add(f'<rect x="{x+26}" y="80" width="28" height="20" rx="4" fill="{GLOW}"/>')
        s.glow(x + 40, 90, 60, GLOW, .45)
    s.add(f'<path d="M0 30 H360 M0 34 H360" stroke="{INK}" stroke-width="3"/>')

@adv
def leuchtturm(s):
    s.sky('#0a1a21', '#173238', '#2e4c4a')
    s.stars(30, 50)
    s.fog(96, .15)
    s.sea(100, None)
    s.cliff(200, 360, 96)
    s.add(f'<path d="M262 46 L200 140 L330 140Z" fill="{s.lin([(0, GLOW, .5), (1, GLOW, 0)])}"/>')
    s.lighthouse(262, 104, 1, beam=False, beam_color=GLOW)
    s.tentacle(120, 146, 95, .9, 13, '#050d0f')
    s.tentacle(70, 146, 70, -.8, 10, '#050d0f')
    s.tentacle(170, 146, 50, .6, 8, '#050d0f')

@adv
def jahrmarkt(s):
    s.sky('#0b1820', '#192f34', '#2f4846')
    s.moon(60, 28, 11)
    s.fog(100, .14)
    s.add(f'<path d="M130 60 L180 30 L230 60Z" fill="{INK}"/><path d="M180 30 v-8" stroke="{INK}" stroke-width="2"/>')
    s.add(f'<rect x="135" y="60" width="90" height="4" fill="{INK}"/>')
    for i in range(7):
        x = 140 + i * 13
        s.add(f'<path d="M{x} 64 V{100 + (i%2)*4}" stroke="{INK}" stroke-width="1.5"/><path d="M{x-5} {98 + (i%2)*4} q5 -10 10 0 l-2 6 h-6z" fill="{INK}"/>')
    s.add(f'<rect x="125" y="110" width="110" height="6" fill="{INK}"/>')
    for i in range(6):
        s.add(f'<circle cx="{138 + i*17}" cy="62" r="1.6" fill="{LAMP}"/>')
    s.ground(118, INK, 5, 2)
    s.add(f'<path d="M280 118 l10 -60 l10 60z M260 118 h60" stroke="{INK}" stroke-width="2" fill="{INK}"/>')
    s.text_glyphs(40, 90, 4, GLOW, 5)

@adv
def professorenhaus(s):
    s.room('#232019', '#0c0b08', 118)
    s.shelf(250, 10, 100, 108, rows=5)
    s.add(f'<rect x="40" y="88" width="170" height="30" fill="{INK}"/>')
    s.add(f'<rect x="80" y="60" width="50" height="28" rx="2" fill="#5a4f3e"/>')
    for i in range(3):
        s.add(f'<path d="M88 {66+i*7} q8 -5 16 0 t16 0" stroke="#2c261d" stroke-width="1.2" fill="none"/>')
    s.add(f'<path d="M100 72 q4 -10 10 0 q-2 8 -10 0" stroke="#2c261d" stroke-width="1" fill="none"/>')
    s.add(f'<path d="M140 88 h40 v-4 h-40z" fill="{BONE}" opacity=".8"/>')
    s.candle(190, 88, .9)
    s.glow(104, 72, 26, GLOW, .3)

@adv
def schmugglerhoehle(s):
    s.add(f'<rect width="360" height="140" fill="#050c0e"/>')
    s.glow(180, 150, 160, GLOW, .45)
    for i in range(9):
        y = 30 + i * 13
        x0 = 120 + i * 5
        s.add(f'<path d="M{x0} {y} h{120 - i*10} v4 h-{120 - i*10}z" fill="#18302f" opacity="{1 - i*.08}"/>')
    s.add(f'<path d="M0 0 H360 V140 H300 Q280 60 250 20 Q200 0 160 18 Q100 50 80 140 H0Z" fill="{INK}"/>')
    s.person(150, 50, .6, hat='cap', lantern=True)

@adv
def teestube(s):
    s.room('#2c2117', '#120d09', 116)
    s.window(30, 18, 70, 60)
    s.lamp(220, 30, 1.2)
    s.add(f'<rect x="160" y="92" width="120" height="24" fill="{INK}"/><ellipse cx="220" cy="92" rx="66" ry="6" fill="{INK}"/>')
    s.add(f'<path d="M196 86 h16 q2 6 -2 8 h-12 q-4 -2 -2 -8z M234 86 h16 q2 6 -2 8 h-12 q-4 -2 -2 -8z" fill="{BONE}" opacity=".85"/>')
    s.add(f'<path d="M200 82 q2 -6 0 -10 M240 82 q-2 -6 0 -10" stroke="{BONE}" stroke-width=".8" fill="none" opacity=".5"/>')
    s.person(150, 120, 1, hat=None)
    s.person(296, 120, 1, hat='fedora')

@adv
def suedseefracht(s):
    s.room('#1a2220', '#0a0f0e', 118)
    s.crates(20, 118, 3, 1.2)
    s.crates(260, 118, 3, 1.1)
    for i, x in enumerate((130, 180, 230)):
        h = 70 if i == 1 else 52
        s.add(f'<path d="M{x-12} 118 v-{h-20} q0 -20 12 -20 q12 0 12 20 v{h-20}z" fill="{INK}"/>')
        s.eyes(x, 118 - h + 10, 7, 1.4, GLOW)
        s.add(f'<path d="M{x-10} {118 - h + 26} q10 8 20 0 M{x-12} {118-h+40} h24" stroke="#284745" stroke-width="1.2" fill="none"/>')
    s.glow(180, 70, 80, GLOW, .3)

@adv
def wachstube(s):
    s.room('#1b2224', '#0a0d0e', 118)
    s.window(240, 20, 70, 54)
    s.add(f'<rect x="60" y="70" width="40" height="48" fill="{INK}"/><rect x="74" y="20" width="10" height="50" fill="{INK}"/>')
    s.glow(80, 100, 40, '#d27a3a', .5)
    s.add(f'<path d="M66 64 h14 v-6 l4 -3 v9 h4 v6 h-22z" fill="#2c3a3a"/>')
    s.add(f'<path d="M72 56 q-2 -6 2 -10 M78 56 q2 -6 -2 -12" stroke="{BONE}" stroke-width=".8" fill="none" opacity=".5"/>')
    s.add(f'<rect x="140" y="90" width="80" height="28" fill="{INK}"/><path d="M160 88 h40 v2 h-40z" fill="{BONE}" opacity=".7"/>')
    s.add(f'<path d="M150 90 l-6 -20 h-10" stroke="{INK}" stroke-width="3" fill="none"/>')

@adv
def gruft(s):
    s.add(f'<rect width="360" height="140" fill="#081011"/>')
    for i in range(4):
        x = 20 + i * 90
        s.add(f'<path d="M{x} 140 V40 Q{x+35} 0 {x+70} 40 V140" fill="#10201f" stroke="{INK}" stroke-width="6"/>')
    s.add(f'<rect x="120" y="98" width="120" height="30" fill="{INK}"/><path d="M116 98 h128 l-8 -8 h-112z" fill="#1a2a29"/>')
    s.candle(110, 100, .9)
    s.candle(250, 100, .9)
    s.add(f'<path d="M0 132 q40 -6 80 0 t80 0 t80 0 t80 0 t80 0 V140 H0z" fill="#1d3e3c" opacity=".7"/>')
    s.glow(180, 130, 80, GLOW, .3)

@adv
def traumlande(s):
    s.sky('#2d1f3a', '#8a5a5a', '#e0a56a')
    s.moon(180, 98, 26, '#f6d08a', 2.2)
    s.add(f'<rect y="98" width="360" height="42" fill="#3a2440"/>')
    for i in range(14):
        x = 10 + i * 25
        h = 20 + (i * 37 % 40)
        s.add(f'<path d="M{x} 100 V{100-h} q8 -14 16 0 V100z" fill="#4a2f52"/>')
        s.add(f'<rect x="{x+7}" y="{100-h+6}" width="2" height="4" fill="#f6d08a"/>')
    s.fog(104, .25, '#f6d08a', 6)

@adv
def yuggoth(s):
    s.sky('#05050a', '#0b0d18', '#141a26')
    s.stars(60, 140)
    s.moon(300, 30, 6, '#b9c8d6', 4)
    for i in range(9):
        x = 20 + i * 38
        h = 50 + (i * 53 % 70)
        s.add(f'<path d="M{x} 140 V{140-h} l6 -10 l6 10 V140z" fill="#000"/>')
        s.add(f'<rect x="{x+4}" y="{140-h+10}" width="4" height="2" fill="{GLOW}" opacity=".8"/>')
    s.add(f'<path d="M150 40 q6 -8 14 -2 q8 -6 12 4 l-6 6 q-8 -4 -14 2z" fill="#3a1f2a"/>')
    s.add(f'<path d="M210 30 q6 -8 14 -2 q8 -6 12 4 l-6 6 q-8 -4 -14 2z" fill="#3a1f2a"/>')

@adv
def rlyeh(s):
    s.sky('#061a17', '#0f3a2e', '#2a5a45')
    s.moon(70, 26, 10, '#d6f2c8')
    s.sea(110, 70, '#0e3a2e', '#03120d')
    pts = [(120, 110), (130, 40), (190, 20), (186, 110), (200, 110), (214, 50), (262, 62), (250, 110), (270, 110), (288, 30), (330, 46), (320, 110)]
    for i in range(0, len(pts), 4):
        a, b, c, d = pts[i:i + 4]
        s.add(f'<path d="M{a[0]} {a[1]} L{b[0]} {b[1]} L{c[0]} {c[1]} L{d[0]} {d[1]}Z" fill="#071712" stroke="#1d4a3a" stroke-width="1.2"/>')
    s.add(f'<path d="M150 110 l6 -40 h20 l2 40z" fill="#000"/>')
    s.glow(166, 92, 40, GLOW, .55)
    s.text_glyphs(136, 60, 5, '#3d8a6a', 5)

@adv
def leng(s):
    s.sky('#101318', '#1c2530', '#3a4450')
    s.stars(40, 60)
    s.moon(280, 30, 12, '#cfd8e0')
    s.add(f'<path d="M0 140 V92 L40 70 L70 86 L120 50 L160 82 L210 60 L260 88 L300 66 L360 84 V140Z" fill="#0b0f14"/>')
    s.add(f'<path d="M0 140 V110 L60 104 L130 112 L200 100 L280 110 L360 104 V140Z" fill="{INK}"/>')
    s.add(f'<path d="M180 100 v-22 h12 v22" fill="{INK}"/><path d="M178 78 l8 -10 l8 10z" fill="{INK}"/>')
    s.glow(186, 90, 20, LAMP, .5)
    s.fog(100, .14, '#cfd8e0')


@adv
def seemannsheim(s):
    """Basis: warmes Licht im Seemannsheim am Kai, Hafenarzt-Laterne, Trödlerkarren, Treibgut am Ufer."""
    s.sky('#071419', '#10282d', '#22403f')
    s.stars(22, 50)
    s.moon(60, 26, 9)
    s.fog(84, .12)
    s.sea(104, 60)
    s.town(104, 250, 360, 10, 22, lit=.25)
    s.lighthouse(338, 104, .45, beam=True, beam_dir=-1)
    # Haus mit Giebel, Fachwerk und vielen warmen Fenstern
    s.add(f'<path d="M96 110 V54 L150 22 L204 54 V110Z" fill="#0b1416"/>')
    s.add(f'<path d="M90 56 L150 18 L210 56" stroke="{INK}" stroke-width="6" fill="none" stroke-linejoin="round"/>')
    s.add(f'<rect x="176" y="22" width="10" height="22" fill="{INK}"/>')
    s.add(f'<path d="M181 20 q-6 -8 2 -14 q8 -6 2 -14" stroke="#a9bdb5" stroke-width="2" fill="none" opacity=".25"/>')
    for (x, y) in [(110, 62), (138, 62), (166, 62), (110, 86), (166, 86), (144, 34)]:
        s.glow(x + 7, y + 8, 16, LAMP, .28)
        s.add(f'<rect x="{x}" y="{y}" width="14" height="16" fill="{LAMP}" opacity=".85"/>')
        s.add(f'<path d="M{x+7} {y} v16 M{x} {y+8} h14" stroke="{INK}" stroke-width="1.6"/>')
    # Tür mit Laterne des Hafenarztes (rotes Kreuz)
    s.add(f'<path d="M138 110 V90 q8 -8 16 0 V110Z" fill="#2a1a10"/>')
    s.glow(146, 100, 14, LAMP, .35)
    s.lamp(128, 84, .55, hang=False)
    # Wirtshausschild mit Anker
    s.add(f'<path d="M204 66 h22" stroke="{INK}" stroke-width="2.5"/><rect x="208" y="68" width="16" height="16" rx="2" fill="#3a2c1c" stroke="#c9a45c" stroke-width="1"/>')
    s.add(f'<path d="M216 71 v10 m-4 -2 q4 4 8 0 m-6 -8 h4" stroke="#c9a45c" stroke-width="1.3" fill="none"/>')
    # Kai, Poller, Trödlerkarren und Treibgut
    s.add(f'<rect y="110" width="360" height="30" fill="{INK}"/>')
    s.add(f'<path d="M0 110 h360" stroke="#1d3133" stroke-width="1.5"/>')
    s.add(f'<path d="M232 110 h46 v-14 h-46z" fill="#1a1410"/><circle cx="242" cy="114" r="6" fill="{INK}" stroke="#3a2c1c" stroke-width="2"/><circle cx="268" cy="114" r="6" fill="{INK}" stroke="#3a2c1c" stroke-width="2"/>')
    s.add(f'<path d="M236 96 l6 -8 h8 l-2 8z M254 96 l2 -10 h8 l2 10z" fill="#3a2c1c"/>')
    s.lamp(272, 90, .45, hang=False)
    s.crates(40, 110, n=3, s=.7)
    s.add(f'<path d="M14 118 q20 -6 40 0" stroke="#3a2c1c" stroke-width="3" fill="none"/>')
    s.add(f'<rect x="82" y="104" width="5" height="8" fill="#1d2a2c"/>')
    s.person(120, 110, .55, lantern=True, facing=1)


# ---------------- Ermittler ----------------
def bust(s, bg, rim, hair=None, hat=None, collar=None, glasses=False, props=None, beard=False, scarf=None):
    S = SQ
    s.add(f'<rect width="{S}" height="{S}" fill="{s.rad([(0, bg), (1, "#050b0d")], cx=.6, cy=.35, r=.75)}"/>')
    s.fog(170, .12, n=4, h=20)
    if props and props.get('back'): props['back'](s)
    body = 'M28 200 Q30 150 70 138 Q86 132 90 120 H110 Q114 132 130 138 Q170 150 172 200Z'
    head = '<ellipse cx="100" cy="88" rx="27" ry="33"/>'
    s.add(f'<g fill="{rim}" transform="translate(3 -2)" opacity=".9"><path d="{body}"/>{head}</g>')
    s.add(f'<g fill="{INK}"><path d="{body}"/>{head}</g>')
    if hair == 'bun':
        s.add(f'<g fill="{INK}"><circle cx="100" cy="52" r="13"/><path d="M72 84 Q72 52 100 52 Q128 52 128 84 Q118 66 100 66 Q82 66 72 84Z"/></g>')
        s.add(f'<path d="M110 42 a13 13 0 0 1 12 14" stroke="{rim}" stroke-width="2" fill="none"/>')
    if hair == 'bob':
        s.add(f'<path d="M70 100 Q64 56 100 52 Q136 56 130 100 Q124 80 116 72 Q100 80 80 74 Q74 84 70 100Z" fill="{INK}"/><path d="M128 70 Q134 84 130 100" stroke="{rim}" stroke-width="2" fill="none"/>')
    if hat == 'cap':
        s.add(f'<path d="M70 76 Q72 50 100 50 Q130 50 132 74 L150 80 Q140 84 128 78 Q100 70 72 80Z" fill="{INK}" stroke="{rim}" stroke-width="1.5"/>')
    if hat == 'fedora':
        s.add(f'<path d="M58 72 Q100 60 142 72 Q130 78 124 74 L122 50 Q100 38 78 50 L76 74 Q70 78 58 72Z" fill="{INK}" stroke="{rim}" stroke-width="1.5"/><path d="M77 66 H123" stroke="{rim}" stroke-width="3" opacity=".6"/>')
    if hat == 'bowler':
        s.add(f'<path d="M64 70 Q100 62 136 70 Q130 74 124 72 Q126 40 100 40 Q74 40 76 72 Q70 74 64 70Z" fill="{INK}" stroke="{rim}" stroke-width="1.5"/>')
    if hat == 'cloche':
        s.add(f'<path d="M68 88 Q66 50 100 48 Q134 50 132 88 Q126 76 100 72 Q74 76 68 88Z" fill="{INK}" stroke="{rim}" stroke-width="1.5"/><path d="M72 76 Q100 66 128 76" stroke="#8a3a3a" stroke-width="3" fill="none"/>')
    if hat == 'aviator':
        s.add(f'<path d="M70 96 Q66 52 100 50 Q134 52 130 96 L126 108 Q122 80 100 76 Q78 80 74 108Z" fill="{INK}" stroke="{rim}" stroke-width="1.5"/>')
        s.add(f'<g fill="#2a4a4a" stroke="{rim}" stroke-width="2"><circle cx="88" cy="66" r="8"/><circle cx="112" cy="66" r="8"/></g><path d="M96 66 h8" stroke="{rim}" stroke-width="2"/>')
        s.add(f'<circle cx="114" cy="63" r="2" fill="{MOON}" opacity=".8"/>')
    if hat == 'clergy':
        s.add(f'<path d="M60 70 Q100 62 140 70 Q130 76 122 72 Q122 48 100 46 Q78 48 78 72 Q70 76 60 70Z" fill="{INK}" stroke="{rim}" stroke-width="1.5"/>')
    if glasses:
        s.add(f'<g fill="none" stroke="{rim}" stroke-width="1.8"><circle cx="89" cy="90" r="7"/><circle cx="111" cy="90" r="7"/><path d="M96 90 h8"/></g><circle cx="113" cy="87" r="1.6" fill="{MOON}"/>')
    if beard:
        s.add(f'<path d="M76 100 Q80 128 100 130 Q120 128 124 100 Q112 112 100 112 Q88 112 76 100Z" fill="{INK}" stroke="{rim}" stroke-width="1"/>')
    if collar == 'clergy':
        s.add(f'<rect x="92" y="122" width="16" height="6" fill="{BONE}"/>')
    if collar == 'shirt':
        s.add(f'<path d="M88 124 L100 140 L112 124" stroke="{BONE}" stroke-width="3" fill="none" opacity=".8"/>')
    if scarf:
        s.add(f'<path d="M80 128 Q100 140 122 128 L126 138 Q100 150 76 138Z" fill="{scarf}"/><path d="M118 136 l10 40 l8 -4z" fill="{scarf}"/>')
    if props and props.get('front'): props['front'](s)

CH = {}
def ch(fn):
    CH[fn.__name__] = fn
    return fn

@ch
def clara(s):
    def book(s):
        s.add(f'<g transform="rotate(-12 60 170)"><rect x="38" y="150" width="46" height="36" fill="#4a3424" stroke="{BONE}" stroke-width="1"/></g>')
        s.text_glyphs(48, 168, 3, GLOW, 5)
        s.glow(60, 166, 30, GLOW, .35)
    bust(s, '#2c4a48', '#8fc9b4', hair='bun', glasses=True, collar='shirt', props={'front': book})

@ch
def desmond(s):
    def rope(s):
        s.add(f'<path d="M140 200 q-6 -30 10 -42 q14 -10 22 6" stroke="#8a6a3a" stroke-width="5" fill="none"/><path d="M168 168 q8 -10 2 -22" stroke="#8a8a8a" stroke-width="4" fill="none"/>')
    bust(s, '#2a3a44', '#9fb7c9', hat='cap', props={'front': rope}, scarf='#5a2f2a')

@ch
def greta(s):
    def cam(s):
        s.add(f'<rect x="120" y="150" width="46" height="34" rx="3" fill="#0d1a1e" stroke="{BONE}" stroke-width="1.2"/><circle cx="143" cy="167" r="10" fill="#1d3a3e" stroke="{BONE}" stroke-width="1.2"/><circle cx="146" cy="164" r="3" fill="{MOON}" opacity=".7"/>')
        s.add(f'<path d="M164 150 l8 -16 h-14z" fill="{BONE}" opacity=".85"/>')
        s.glow(165, 140, 30, MOON, .5)
    bust(s, '#3b3550', '#c3b6e0', hair='bob', props={'front': cam}, collar='shirt')

@ch
def tobias(s):
    def cross(s):
        s.add(f'<path d="M100 150 v26 M92 158 h16" stroke="{LAMP}" stroke-width="3"/>')
        s.glow(100, 160, 20, LAMP, .4)
    bust(s, '#3a3222', '#e0c08a', hat='clergy', collar='clergy', props={'front': cross})

@ch
def vivian(s):
    def plane(s):
        s.add(f'<path d="M140 40 l30 -6 l-6 4 l14 0 l-2 4 l-14 0 l4 4z" fill="{BONE}" opacity=".7"/>')
        s.moon(40, 36, 8)
    bust(s, '#24405a', '#a6c8e8', hat='aviator', scarf='#b8442f', props={'back': plane})

@ch
def ezra(s):
    def idol(s):
        s.add(f'<path d="M140 200 v-24 q0 -14 12 -14 q12 0 12 14 v24z" fill="#173230" stroke="{GLOW}" stroke-width="1.2"/>')
        s.eyes(152, 176, 6, 1.2)
    bust(s, '#3a2e24', '#d6b88a', hat='bowler', collar='shirt', props={'front': idol})
    s.add(f'<circle cx="112" cy="90" r="7" fill="none" stroke="#d6b88a" stroke-width="1.8"/><path d="M118 94 q6 12 2 30" stroke="#d6b88a" stroke-width="1" fill="none"/>')

@ch
def bell(s):
    def pend(s):
        s.add(f'<path d="M150 110 l14 46" stroke="#c9a45c" stroke-width="1.2"/><circle cx="164" cy="158" r="6" fill="#c9a45c"/>')
        s.glow(164, 158, 16, LAMP, .4)
    bust(s, '#2e3a36', '#b8d0c4', glasses=True, beard=True, collar='shirt', props={'front': pend})

@ch
def june(s):
    def pad(s):
        s.add(f'<g transform="rotate(10 140 170)"><rect x="120" y="150" width="36" height="46" fill="{BONE}"/><path d="M126 160 h24 M126 166 h20 M126 172 h24 M126 178 h14" stroke="#555" stroke-width="1"/></g><path d="M162 146 l-18 34" stroke="#c9a45c" stroke-width="3"/>')
    bust(s, '#3a2a30', '#e0aab4', hat='cloche', collar='shirt', props={'front': pad})

# ---------------- Kreaturen ----------------
MO = {}
def mo(fn):
    MO[fn.__name__.replace('_', '-')] = fn
    return fn

def creature_bg(s, c1='#16343a', c2='#04090b', fog=True):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="{s.rad([(0, c1), (1, c2)], cy=.4, r=.7)}"/>')
    if fog: s.fog(170, .16, n=4, h=18)

@mo
def tiefes_wesen(s):
    creature_bg(s, '#16383a')
    s.add(f'<path d="M60 200 Q56 140 74 118 Q66 92 82 70 Q100 50 124 64 Q140 76 134 100 Q150 120 144 200Z" fill="{INK}"/>')
    s.add(f'<path d="M100 58 l8 -14 l6 12 l8 -10 l4 14 l8 -6 l-2 14z" fill="{INK}"/>')
    s.add(f'<path d="M74 122 Q40 130 30 160 l6 -2 l2 8 l6 -6 l6 6 l2 -10 Q60 146 80 140z" fill="{INK}"/>')
    s.add(f'<path d="M86 96 q20 10 44 0" stroke="#2a5a58" stroke-width="2" fill="none"/>')
    for i in range(3): s.add(f'<path d="M{118 + i*5} 106 q3 6 0 12" stroke="#2a5a58" stroke-width="1.4" fill="none"/>')
    s.eyes(103, 82, 20, 3.2, '#c6f27a')

@mo
def ghul(s):
    creature_bg(s, '#2a2c22')
    s.add(f'<path d="M50 200 Q60 150 80 130 Q70 110 90 90 Q96 70 120 74 Q146 80 140 104 L156 112 L140 116 Q150 140 140 200Z" fill="{INK}"/>')
    s.add(f'<path d="M80 130 Q50 150 40 190 l-6 6 m6 -6 l2 8 m-2 -8 l8 4" stroke="{INK}" stroke-width="6" fill="none" stroke-linecap="round"/>')
    s.add(f'<path d="M98 78 l-6 -16 l14 10z M126 76 l6 -16 l4 18z" fill="{INK}"/>')
    s.add(f'<path d="M138 112 l4 6 l4 -5 l3 5" stroke="{BONE}" stroke-width="1.2" fill="none"/>')
    s.eyes(118, 94, 14, 2.6, '#e0b04a')

@mo
def nachtgaunt(s):
    creature_bg(s, '#1d2a3a')
    s.moon(150, 44, 12)
    s.add(f'<path d="M100 70 Q40 40 6 70 Q30 76 22 92 Q44 88 46 104 Q64 96 76 110 Q86 100 100 104 Q114 100 124 110 Q136 96 154 104 Q156 88 178 92 Q170 76 194 70 Q160 40 100 70Z" fill="{INK}"/>')
    s.add(f'<path d="M100 60 Q88 64 88 100 Q88 150 96 196 H104 Q112 150 112 100 Q112 64 100 60Z" fill="{INK}"/>')
    s.add(f'<path d="M92 66 q-10 -14 -4 -26 M108 66 q10 -14 4 -26" stroke="{INK}" stroke-width="4" fill="none"/>')
    s.add(f'<path d="M104 196 q14 4 18 -8" stroke="{INK}" stroke-width="3" fill="none"/>')

@mo
def mi_go(s):
    creature_bg(s, '#2c2238')
    s.stars(30, 120)
    s.add(f'<path d="M100 100 Q40 60 20 90 Q50 100 60 130 Q80 110 100 120 Q120 110 140 130 Q150 100 180 90 Q160 60 100 100Z" fill="#2a1f30" stroke="#c48ad6" stroke-width="1"/>')
    s.add(f'<ellipse cx="100" cy="130" rx="22" ry="34" fill="{INK}"/>')
    for i in range(4):
        y = 120 + i * 10
        s.add(f'<path d="M80 {y} q-26 6 -40 {20+i*4} M120 {y} q26 6 40 {20+i*4}" stroke="{INK}" stroke-width="4" fill="none"/>')
    s.add(f'<path d="M100 100 Q84 90 88 70 Q100 52 112 70 Q116 90 100 100Z" fill="#b48ad6" opacity=".9"/>')
    for i in range(5): s.add(f'<circle cx="{92 + i*4}" cy="{72 + (i%2)*8}" r="2" fill="#f0d0ff"/>')
    s.glow(100, 80, 30, '#b48ad6', .5)

@mo
def ertrunkener(s):
    creature_bg(s, '#183a38')
    s.add(f'<path d="M56 200 Q60 140 82 126 Q74 100 82 82 Q100 62 120 82 Q128 100 120 126 Q142 140 146 200Z" fill="{INK}"/>')
    s.add(f'<path d="M78 82 Q80 60 102 60 Q124 60 124 80 L132 84 Q120 88 104 84 Q90 84 78 82Z" fill="{INK}" stroke="#3d6a6a" stroke-width="1.3"/>')
    for x in (84, 96, 110, 120):
        s.add(f'<path d="M{x} 84 q-4 30 4 60 q4 20 -2 40" stroke="#2d5a3a" stroke-width="2.4" fill="none" opacity=".9"/>')
    s.eyes(101, 98, 14, 2.2, '#cfe8e0')
    for i in range(6): s.add(f'<circle cx="{70 + i*12}" cy="{150 + (i%3)*14}" r="1.6" fill="#9fd0c8" opacity=".6"/>')

@mo
def shoggoth(s):
    creature_bg(s, '#14302a')
    s.add(f'<path d="M10 200 Q20 120 60 110 Q70 60 110 66 Q150 60 160 110 Q196 120 194 200Z" fill="{INK}"/>')
    r = s.rnd
    for i in range(22):
        x, y, rr = r.uniform(30, 170), r.uniform(80, 190), r.uniform(2.5, 8)
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rr)}" fill="#c6f27a" opacity="{f(r.uniform(.5, 1))}"/><circle cx="{f(x)}" cy="{f(y)}" r="{f(rr*.45)}" fill="{INK}"/>')
    for i in range(8):
        x, y = r.uniform(30, 170), r.uniform(80, 190)
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r.uniform(4, 9))}" fill="none" stroke="#3a6a5a" stroke-width="1.2"/>')
    s.glow(100, 140, 90, GLOW, .25)

@mo
def kultist(s):
    creature_bg(s, '#2a2418')
    s.add(f'<path d="M50 200 Q60 120 80 90 Q84 52 100 46 Q116 52 120 90 Q140 120 150 200Z" fill="#0d1612" stroke="#c9a45c" stroke-width="1.2"/>')
    s.add(f'<path d="M84 96 Q88 62 100 58 Q112 62 116 96 Q100 104 84 96Z" fill="#000"/>')
    s.eyes(100, 82, 10, 1.6, LAMP)
    s.add(f'<path d="M128 130 L146 150" stroke="{INK}" stroke-width="4"/><rect x="140" y="148" width="14" height="18" fill="{LAMP}" stroke="{INK}" stroke-width="2"/>')
    s.glow(147, 157, 50, LAMP, .5)
    s.add(f'<circle cx="100" cy="150" r="9" stroke="#c9a45c" stroke-width="1.5" fill="none" opacity=".6"/><path d="M100 141 v18 M93 146 l14 8 M107 146 l-14 8" stroke="#c9a45c" stroke-width="1" opacity=".6"/>')

@mo
def farbe(s):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="#07090a"/>')
    for i, (c, rr) in enumerate([('#d95ae6', 90), ('#7af2c6', 66), ('#f2e66a', 44), ('#ffffff', 18)]):
        s.add(f'<circle cx="{100 + (i%2)*6}" cy="{96 - i*3}" r="{rr}" fill="{s.rad([(0, c, .9), (1, c, 0)])}"/>')
    s.add(f'<g filter="url(#blur3)" opacity=".8"><path d="M100 96 q60 -40 80 20 q-40 40 -80 -20 q-60 40 -80 -20 q40 -40 80 20" stroke="#e8a0ff" stroke-width="3" fill="none"/></g>')
    s.add(f'<path d="M0 200 Q40 170 80 186 Q130 170 200 190 V200Z" fill="#3a3a38"/>')
    for i in range(12): s.add(f'<path d="M{10 + i*16} 200 l2 -{12 + (i%3)*6}" stroke="#6a6a66" stroke-width="1.5"/>')

@mo
def hafenratten(s):
    creature_bg(s, '#24221c')
    r = s.rnd
    for i in range(9):
        x, y, sc = r.uniform(20, 170), r.uniform(110, 186), r.uniform(.7, 1.3)
        s.add(f'<g transform="translate({f(x)} {f(y)}) scale({f(sc)})"><ellipse cx="0" cy="0" rx="16" ry="9" fill="{INK}"/><path d="M14 -2 l12 4 l-12 4z" fill="{INK}"/><path d="M-16 2 q-14 6 -20 -6" stroke="{INK}" stroke-width="1.6" fill="none"/></g>')
        s.eyes(x + 20 * sc, y, 0, 1.1, '#e04a3a', 1)
    s.add(f'<path d="M100 120 q-6 -16 4 -26 l4 4 l2 -6 l4 6 l2 -6 l2 8 q4 10 -4 20" fill="{INK}"/>')
    s.add(f'<path d="M96 122 q10 -4 16 0" stroke="{BONE}" stroke-width="1" fill="none" opacity=".5"/>')

@mo
def galionsfigur(s):
    creature_bg(s, '#243634')
    s.add(f'<path d="M100 40 Q118 42 118 64 Q118 80 110 86 L150 110 L140 118 L112 104 Q120 140 112 200 H88 Q80 140 88 104 L60 118 L50 110 L90 86 Q82 80 82 64 Q82 42 100 40Z" fill="#3a2a1c" stroke="#d6b88a" stroke-width="1.2"/>')
    for i in range(8): s.add(f'<path d="M{86 + i*3} 110 q2 40 0 90" stroke="#24180f" stroke-width="1" fill="none"/>')
    s.add(f'<path d="M82 60 Q76 30 100 34 Q124 30 118 60 Q130 90 120 110" stroke="#24180f" stroke-width="4" fill="none"/>')
    s.eyes(100, 64, 10, 2, GLOW)

@mo
def brut_dagons(s):
    creature_bg(s, '#103032')
    s.sea(120, None)
    for x, h, rot in ((50, 60, -12), (100, 80, 4), (150, 54, 16)):
        s.add(f'<g transform="rotate({rot} {x} 200)"><path d="M{x-8} 200 V{200-h} q-10 -4 -12 -18 l6 2 l-2 -14 l7 10 l1 -16 l6 14 l4 -14 l3 16 l6 -10 l-1 16 q-2 10 -10 14 V200z" fill="{INK}"/></g>')
    s.glow(100, 130, 60, GLOW, .3)

@mo
def diener_des_tors(s):
    s.add(f'<rect width="{SQ}" height="{SQ}" fill="#0a0812"/>')
    s.stars(40, 200)
    r = s.rnd
    for i in range(16):
        x, y, rr = 100 + r.gauss(0, 30), 100 + r.gauss(0, 30), r.uniform(8, 22)
        c = r.choice(['#c6a2ff', '#7af2c6', '#f2e66a', '#ff9ad0'])
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rr)}" fill="{s.rad([(0, "#ffffff", .9), (.4, c, .7), (1, c, .05)], cx=.35, cy=.35, r=.7)}"/>')

# ---------------- Große Alte ----------------
BO = {}
def bo(fn):
    BO[fn.__name__.replace('_', '-')] = fn
    return fn

@bo
def cthulhu(s):
    s.sky('#04140f', '#0d2f26', '#25503f')
    s.stars(30, 60)
    s.moon(300, 34, 14, '#d6f2c8')
    W = s.w
    s.glow(180, 70, 80, GLOW, .3)
    s.cthulhu(180, 30, .95)

    s.fog(150, .16, n=6, h=16)
    s.sea(160, 300)
    s.town(168, 0, 140, 10, 22, lit=.5)
    s.lighthouse(330, 170, .5, beam=True, beam_dir=-1)

@bo
def dagon(s):
    s.sky('#081a1e', '#143438', '#2b4c4a')
    s.moon(70, 40, 16)
    s.sea(150, 70)
    s.add(f'<path d="M240 160 L252 60 L272 52 L284 160Z" fill="#06100f" stroke="#2a4a48" stroke-width="1"/>')
    s.text_glyphs(256, 80, 2, '#3d8a6a', 6)
    s.add(f'<path d="M140 160 Q130 100 160 80 Q150 50 180 36 Q212 30 220 60 Q230 80 214 96 Q240 110 236 160Z" fill="{INK}"/>')
    s.add(f'<path d="M180 36 l6 -12 l6 10 l8 -10 l4 14 l8 -4" stroke="{INK}" stroke-width="5" fill="none"/>')
    s.add(f'<path d="M226 104 Q248 90 252 70 l6 -6 l2 8 l6 -4 l-2 10 Q252 110 232 124z" fill="{INK}"/>')
    s.eyes(196, 60, 18, 3, '#c6f27a')
    s.fog(152, .2, n=6)
    s.boat(80, 168, .7, tilt=-6)

@bo
def yog_sothoth(s):
    s.sky('#07060f', '#16122a', '#2a2540')
    s.stars(70, 200)
    r = s.rnd
    for i in range(26):
        x, y, rr = 200 + r.gauss(0, 60), 70 + r.gauss(0, 30), r.uniform(6, 26)
        c = r.choice(['#c6a2ff', '#7af2c6', '#f2e66a', '#ff9ad0', '#9ad0ff'])
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rr)}" fill="{s.rad([(0, "#ffffff", .85), (.4, c, .6), (1, c, .03)], cx=.35, cy=.35, r=.7)}"/>')
    s.fog(150, .15, '#c6a2ff', 5)
    s.cliff(0, 150, 140, 'left')
    s.house(60, 142, 34, 24, .7, lit=0)
    s.add(f'<rect x="72" y="124" width="8" height="10" fill="#f2e66a"/>')
    s.glow(76, 129, 30, '#f2e66a', .5)

# ---------------- Nachrichten der Nacht ----------------
EV = {}
def ev(fn):
    EV[fn.__name__.replace('_', '-')] = fn
    return fn

def night(s, moon=(300, 34, 13), horizon=110):
    s.sky()
    s.stars(30, horizon - 30)
    if moon: s.moon(*moon)
    s.fog(horizon - 4, .15)
    s.sea(horizon, moon[0] if moon else None)

@ev
def windstille(s):
    night(s, (180, 40, 16), 100)
    s.pier(0, 140, 104, posts=6)
    s.boat(250, 112, .8)

@ev
def laternen(s):
    s.sky('#05090b', '#0a1316', '#101c20')
    s.town(140, 0, 360, 40, 80, lit=.06)
    for i, x in enumerate((60, 150, 240, 330)):
        s.add(f'<path d="M{x} 160 V90 h10" stroke="{INK}" stroke-width="3" fill="none"/><rect x="{x+6}" y="90" width="8" height="10" fill="{"#2a2a2a" if i else LAMP}"/>')
    s.glow(70, 95, 40, LAMP, .4)
    s.eyes(200, 120, 8, 1.6)

@ev
def funkspruch(s):
    s.room('#141c1e', '#070b0c', 130)
    s.add(f'<rect x="110" y="60" width="140" height="70" rx="6" fill="{INK}" stroke="#3d6a6a"/>')
    for i in range(3): s.add(f'<circle cx="{140 + i*40}" cy="84" r="10" fill="#0d1a1c" stroke="#c9a45c" stroke-width="1.5"/>')
    s.add(f'<rect x="130" y="104" width="100" height="14" fill="#0a2420"/><path d="M132 111 h8 m4 0 h3 m4 0 h8 m4 0 h3 m4 0 h3 m4 0 h8 m4 0 h8 m4 0 h3" stroke="{GLOW}" stroke-width="2"/>')
    s.glow(180, 111, 50, GLOW, .45)
    s.lamp(60, 50, .8)

@ev
def nebel(s):
    night(s, (90, 40, 10), 120)
    s.town(130, 0, 360, 24, 50, lit=.25)
    for y in (90, 110, 130, 150): s.fog(y, .3, n=8, h=18)

@ev
def erntedankball(s):
    s.room('#3a2616', '#140c06', 136)
    for i in range(5): s.lamp(40 + i * 70, 30, .7)
    for i in range(6):
        s.person(40 + i * 56, 150, 1.1, hat=None if i % 2 else 'fedora')
    s.add(f'<path d="M0 20 Q90 40 180 20 Q270 40 360 20" stroke="#c9a45c" stroke-width="1.5" fill="none"/>')

@ev
def waerter_vermisst(s):
    night(s, (70, 36, 12), 104)
    s.lighthouse(300, 108, .9, beam=False)
    s.add(f'<path d="M150 120 Q170 112 190 120 Q170 126 150 120Z" fill="{INK}"/>')

@ev
def fussspuren(s):
    s.room('#1e2426', '#0b0e0f', 90, planks=False)
    for i in range(8):
        y = 150 - i * 10
        s.add(f'<ellipse cx="{150 + (i%2)*18 + i*3}" cy="{y}" rx="5" ry="8" fill="#173a3a" opacity=".85"/>')
    s.add(f'<path d="M100 90 h160 v-80 h-160z" fill="{INK}"/>')
    for i in range(6): s.add(f'<rect x="{110 + i*24}" y="{80 - i*12}" width="40" height="10" fill="#122022"/>')

@ev
def sterne(s):
    s.sky('#050c12', '#0b1a22', '#18303a')
    s.stars(120, 160)
    for i, (x, y) in enumerate([(80, 40), (120, 30), (160, 44), (200, 30), (240, 46)]):
        s.add(f'<circle cx="{x}" cy="{y}" r="2.4" fill="{MOON}"/>')
    s.add(f'<path d="M80 40 L120 30 L160 44 L200 30 L240 46" stroke="{MOON}" stroke-width=".6" opacity=".4" fill="none"/>')
    s.ground(140, INK, 4, 4)
    s.person(270, 148, 1.2, hat='cap')

@ev
def konstabler(s):
    s.sky('#0a1418', '#122228', '#1c3034')
    s.town(140, 0, 360, 30, 60, lit=.3)
    s.add(f'<rect y="140" width="360" height="20" fill="#071012"/>')
    s.person(180, 150, 1.4, hat='cap', lantern=True)

@ev
def elmsfeuer(s):
    night(s, None, 120)
    for x in (80, 180, 280):
        s.boat(x, 130, 1)
        s.glow(x, 86, 16, '#7ab8ff', .9)
        s.add(f'<path d="M{x-3} 86 q3 -10 3 -14 q3 6 3 14z" fill="#bfe0ff"/>')

@ev
def traum(s):
    s.sky('#04130f', '#0c2e24', '#1a4a38')
    for i in range(7):
        x = 20 + i * 50
        s.add(f'<path d="M{x} 160 L{x+6} {60 + (i*29)%40} L{x+40} {50 + (i*17)%30} L{x+36} 160Z" fill="#06150f" stroke="#2a6a50" stroke-width="1"/>')
    s.eyes(180, 70, 30, 4, '#c6f27a')
    s.fog(140, .2, '#7af2c6', 6)

@ev
def gesang(s):
    night(s, (300, 30, 10), 100)
    s.add(f'<path d="M120 104 q30 -10 60 0 q20 -6 40 0" fill="{INK}"/>')
    for i in range(6):
        s.person(130 + i * 14, 104, .5, hat='hood')
    for i in range(4):
        s.add(f'<path d="M{150 + i*12} {60 - i*6} q4 -6 8 0" stroke="{GLOW}" stroke-width="1" fill="none" opacity=".7"/>')

@ev
def strandgut(s):
    night(s, (80, 36, 12), 100)
    s.ground(130, '#0b1416', 5, 3)
    s.crates(160, 140, 1, 1.6)
    s.add(f'<path d="M140 140 q40 -6 80 0" stroke="#2d5a3a" stroke-width="3" fill="none"/>')

@ev
def brecher(s):
    s.sky('#05090b', '#0b1416', '#18282c')
    s.add(f'<path d="M0 160 V110 Q60 40 140 70 Q100 80 110 100 Q160 60 220 90 Q260 50 360 80 V160Z" fill="#0e2a30"/>')
    s.add(f'<path d="M0 110 Q60 40 140 70 M110 100 Q160 60 220 90 M220 90 Q260 50 360 80" stroke="{BONE}" stroke-width="2" fill="none" opacity=".6"/>')
    s.add(f'<rect y="140" width="360" height="20" fill="{INK}"/>')
    s.tentacle(300, 150, 60, -.8, 8)

@ev
def fenster(s):
    s.sky('#0a1820', '#1a3138', '#3b5652')
    s.fog(100, .2, n=6, h=18)
    s.cliff(120, 360, 60)
    s.house(230, 62, 50, 34, .7, lit=0)
    s.add(f'<rect x="246" y="38" width="16" height="16" fill="#000"/>')
    s.stars(30, 120)
    s.glow(254, 46, 30, '#c6a2ff', .6)

@ev
def post_arkham(s):
    s.room('#2a2519', '#100e09', 130)
    s.add(f'<rect x="80" y="110" width="200" height="40" fill="{INK}"/>')
    s.add(f'<rect x="130" y="80" width="100" height="56" fill="{BONE}" transform="rotate(-4 180 108)"/><path d="M130 80 l50 30 l50 -30" stroke="#7a6a4a" stroke-width="1.2" fill="none" transform="rotate(-4 180 108)"/>')
    s.add(f'<circle cx="206" cy="120" r="8" fill="#8a2a24"/>')
    s.candle(100, 110, 1)

@ev
def schwarzes_wasser(s):
    s.sky('#020405', '#05090a', '#0b1112')
    s.add(f'<rect y="90" width="360" height="70" fill="#000"/>')
    s.pier(200, 360, 88, posts=6)
    s.eyes(120, 124, 40, 4, '#c6f27a')

@ev
def glocke_setzt_aus(s):
    s.sky('#0a1418', '#14262a', '#24383a')
    s.add(f'<path d="M140 160 V60 h80 v100" fill="{INK}"/><path d="M150 70 h60 q0 50 -30 50 q-30 0 -30 -50z" fill="#3a3020" stroke="#c9a45c" stroke-width="1.5"/>')
    s.add(f'<path d="M180 30 v30" stroke="{INK}" stroke-width="4"/>')
    s.glow(180, 100, 50, LAMP, .2)

@ev
def springflut(s):
    s.sky('#0a1418', '#14262a', '#24383a')
    s.town(120, 0, 360, 30, 70, lit=.35)
    s.sea(110, None, '#14363a', '#061014')
    s.add(f'<path d="M40 130 h30 v-8 h-30z M80 132 h30 v-8 h-30z M60 124 h30 v-8 h-30z" fill="#5a4a32"/>')

@ev
def spiegel(s):
    s.room('#1c2224', '#0a0d0e', 140)
    s.add(f'<ellipse cx="180" cy="80" rx="54" ry="70" fill="#7f9a96" stroke="#c9a45c" stroke-width="5"/>')
    s.add(f'<ellipse cx="180" cy="80" rx="48" ry="64" fill="{s.lin([(0, "#c8d8d4"), (1, "#5a7470")])}" opacity=".8"/>')
    s.add(f'<path d="M156 70 q4 10 0 20 M170 66 l6 20 m4 -20 v20 M192 68 q8 6 0 16 q-8 4 0 8 M206 66 v24" stroke="#24302e" stroke-width="2" fill="none"/>')
    s.add(f'<path d="M150 100 q30 6 60 0" stroke="#fff" stroke-width="1" opacity=".4" fill="none"/>')

# ---------------- Titelbild und Hintergrund ----------------
def cover():
    s = Svg(400, 220, 99)
    s.sky('#03100c', '#0d2a24', '#2a5446')
    s.stars(50, 90)
    s.moon(330, 40, 18, '#dff2cf')
    s.glow(200, 100, 90, GLOW, .35)
    s.cthulhu(200, 52, .82)

    s.fog(160, .22, n=7, h=18)
    s.sea(172, 330)
    s.town(178, 0, 150, 12, 26, lit=.55)
    s.church(40, 178, .7)
    s.lighthouse(360, 186, .7, beam=True, beam_dir=-1)
    s.boat(270, 190, .8, tilt=4)
    s.fog(196, .2, n=5)
    return s.render()

def background():
    s = Svg(240, 240, 5)
    s.add('<rect width="240" height="240" fill="#081215"/>')
    for i in range(16):
        y = 8 + i * 15
        s.add(f'<path d="M0 {y} q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" stroke="#1d3a3c" stroke-width="1.2" fill="none" opacity=".8"/>')
    return s.render(grain=False, vignette=False)

def main():
    only = sys.argv[1:]
    groups = [('orte', ADV, AW, AH), ('ermittler', CH, SQ, SQ), ('kreaturen', MO, SQ, SQ), ('grosse-alte', BO, BW, BH), ('nacht', EV, EW, EH)]
    cards = {}
    for folder, table, w, h in groups:
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
        for i, (k, fn) in enumerate(table.items()):
            cards[k] = f'images/{folder}/{k}.svg'
            if only and k not in only and folder not in only: continue
            s = Svg(w, h, seed=i + 7)
            fn(s)
            open(os.path.join(OUT, folder, f'{k}.svg'), 'w').write(s.render())
    open(os.path.join(OUT, 'titelbild.svg'), 'w').write(cover())
    open(os.path.join(OUT, 'hintergrund.svg'), 'w').write(background())
    json.dump(cards, open('/tmp/ks/cards.json', 'w'), indent=1)

if __name__ == '__main__':
    main()
