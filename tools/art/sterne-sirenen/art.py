#!/usr/bin/env python3
"""Erzeugt alle Bilder für packs/sterne-sirenen (python3 tools/art/sterne-sirenen/art.py [ids…]).

Schreibt zusätzlich die Kartenzuordnung nach visuals.json (cards)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from artlib import *

PACK = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'packs', 'sterne-sirenen')
OUT = os.path.join(PACK, 'images')
AW, AH = 360, 140   # Sektoren, Anomalien
EW, EH = 360, 160   # Funksprüche
BW, BH = 360, 200   # Katastrophen
SQ = 200            # Crew, Eindringlinge

def reg(table):
    def deco(fn):
        table[fn.__name__.replace('_', '-')] = fn
        return fn
    return deco

ADV, CH, MO, BO, EV = {}, {}, {}, {}, {}
adv, ch, mo, bo, ev = reg(ADV), reg(CH), reg(MO), reg(BO), reg(EV)

# ---------------- Sektoren ----------------
@adv
def hangar(s):
    fy = s.wall('#1d2633', '#10151d', 118, panels=False)
    s.add(f'<rect x="20" y="8" width="320" height="96" rx="6" fill="#05070d"/>')
    s.stars(30, 10, 100, 22, 338)
    s.planet(300, 120, 50, ring=False)
    s.add(f'<rect x="20" y="8" width="320" height="96" rx="6" fill="none" stroke="{CYAN}" stroke-width="1.5" opacity=".5"/>')
    s.add(f'<rect x="20" y="8" width="320" height="96" rx="6" fill="{CYAN}" opacity=".05"/>')
    for x in (30, 330):
        s.add(f'<rect x="{x - 8}" y="4" width="16" height="114" fill="{HULL3}"/>')
    s.ship(170, 96, 2.2, '#c7ced8', flip=True, kind='wedge', engine=AMBER)
    s.ship(80, 112, 1.3, '#8b95a3', flip=True, kind='cargo', engine='#555')
    s.astronaut(250, 134, .8)
    s.beacon(30, 14, AMBER, 3)
    s.beacon(330, 14, AMBER, 3)

@adv
def hydrokultur(s):
    fy = s.wall('#14261f', '#0a130f', 120)
    for i in range(5):
        x = 20 + i * 68
        s.add(f'<rect x="{x}" y="22" width="56" height="84" rx="4" fill="#0f2a1e" stroke="{HULL3}" stroke-width="3"/>')
        s.glow(x + 28, 30, 40, '#d27bff', .35)
        s.add(f'<rect x="{x + 6}" y="26" width="44" height="3" fill="#ff9be8" opacity=".8"/>')
        for j in range(3):
            yy = 50 + j * 24
            s.add(f'<path d="M{x + 4} {yy} H{x + 52}" stroke="{HULL3}" stroke-width="2"/>')
            for k in range(5):
                xx = x + 8 + k * 10; hh = s.rnd.uniform(6, 14)
                s.add(f'<path d="M{xx} {yy} q-4 -{f(hh * .6)} -1 -{f(hh)} M{xx} {yy} q4 -{f(hh * .5)} 3 -{f(hh * .9)}" stroke="#57c46a" stroke-width="2" fill="none"/>')
                if s.rnd.random() < .3:
                    s.add(f'<circle cx="{xx + 1}" cy="{f(yy - hh * .7)}" r="2" fill="#ff5a4a"/>')
    s.glow(296, 80, 24, GREEN, .5)
    s.add(f'<path d="M296 104 q-8 -20 0 -40 q10 -16 2 -30 M296 80 q14 -6 18 -20 M294 70 q-14 -4 -18 -16" stroke="#9cf7c0" stroke-width="2.6" fill="none"/><circle cx="298" cy="34" r="5" fill="{GREEN}"/>')

@adv
def reaktorkern(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="#070b10"/>')
    s.glow(180, 70, 120, GREEN, .35)
    s.add(f'<rect x="150" y="0" width="60" height="140" fill="{s.lin([(0, "#0b2a1a"), (.5, "#5cf59a"), (1, "#0b2a1a")], 0, 0, 1, 0)}" opacity=".85"/>')
    for i in range(6):
        y = 10 + i * 24
        s.add(f'<rect x="138" y="{y}" width="84" height="7" rx="2" fill="{HULL3}"/><rect x="138" y="{y}" width="84" height="2" fill="{LIGHT}" opacity=".4"/>')
    s.add(f'<ellipse cx="180" cy="70" rx="22" ry="10" fill="#e8fff0" opacity=".9" filter="url(#b5)"/>')
    for x in (40, 300):
        s.add(f'<rect x="{x - 26}" y="20" width="52" height="120" fill="{HULL2}"/>')
        s.screen(x - 18, 34, 36, 24, GREEN, 'wave')
        s.hazard(x - 26, 100, 52, 8)
    s.add(f'<path d="M66 60 Q110 50 138 64 M294 60 Q250 50 222 64" stroke="#4a5668" stroke-width="6" fill="none"/>')
    s.beacon(40, 14, RED, 3); s.beacon(300, 14, RED, 3)
    s.person(108, 138, 1.4, '#0b0f16', GREEN)

@adv
def datenarchiv(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="#060a14"/>')
    for i in range(9):
        x = 6 + i * 40
        h = 120 - abs(i - 4) * 6
        s.add(f'<rect x="{x}" y="{140 - h}" width="32" height="{h}" fill="#101a2c" stroke="#1f3050" stroke-width="1"/>')
        for j in range(int(h / 8)):
            c = s.rnd.choice([CYAN, CYAN, '#3b7cff', AMBER])
            s.add(f'<rect x="{x + 4}" y="{140 - h + 5 + j * 8}" width="{f(s.rnd.uniform(6, 24))}" height="2" fill="{c}" opacity="{f(s.rnd.uniform(.3, .9))}"/>')
    s.glow(180, 70, 80, '#3b7cff', .3)
    s.add(f'<g transform="translate(180 62)"><path d="M-20 -14 h40 v28 h-40z" fill="none" stroke="{CYAN}" stroke-width="1.4"/>'
          f'<path d="M-30 -24 h60 v48 h-60z" fill="none" stroke="{CYAN}" stroke-width=".8" opacity=".5"/><path d="M-14 -6h28M-14 0h20M-14 6h24" stroke="{CYAN}" stroke-width="1.5"/></g>')
    s.add(f'<path d="M150 138 L180 92 L210 138Z" fill="{CYAN}" opacity=".12"/>')
    s.person(180, 140, 1.3, '#05070c', CYAN)

@adv
def werkstatt(s):
    fy = s.wall('#2a2620', '#15120e', 118)
    s.add(f'<rect x="20" y="18" width="110" height="60" fill="#1b1814" stroke="#4d453a" stroke-width="2"/>')
    for i, t in enumerate(['M30 30 l10 30', 'M50 26 v36', 'M70 28 l6 32', 'M95 30 q6 16 0 32', 'M112 28 v34']):
        s.add(f'<path d="{t}" stroke="{STEEL}" stroke-width="4" stroke-linecap="round"/>')
    s.add(f'<rect x="150" y="80" width="160" height="12" fill="{HULL3}"/><rect x="160" y="92" width="10" height="26" fill="{HULL2}"/><rect x="290" y="92" width="10" height="26" fill="{HULL2}"/>')
    s.add(f'<path d="M200 80 l10 -22 h30 l14 22z" fill="#6b7686"/><circle cx="226" cy="66" r="6" fill="{HULL}"/>')
    s.sparks(256, 74, 16, AMBER, 34)
    s.astronaut(276, 118, .9, '#c97b3a', CYAN)
    s.crates(320, 118, 2, .8)

@adv
def funkraum(s):
    fy = s.wall('#1b2230', '#0e121a', 118)
    s.screen(30, 16, 80, 50, AMBER, 'wave')
    s.screen(130, 12, 100, 62, CYAN, 'radar')
    s.screen(250, 16, 80, 50, AMBER, 'text')
    s.console(20, 88, 320, 30, CYAN)
    s.add(f'<g transform="translate(180 118)"><path d="M-14 0 V-18 Q-14 -26 0 -26 Q14 -26 14 -18 V0Z" fill="#0a0e15"/><circle cx="0" cy="-33" r="8" fill="#0a0e15"/>'
          f'<path d="M-9 -38 A10 10 0 0 1 9 -38" stroke="{STEEL}" stroke-width="2.4" fill="none"/><rect x="-11" y="-37" width="4" height="7" rx="1" fill="{STEEL}"/><rect x="7" y="-37" width="4" height="7" rx="1" fill="{STEEL}"/></g>')

@adv
def andockring(s):
    s.space(nebula=[(60, 40, 80, '#3a2a7a', .5)], stars=40)
    s.planet(70, 150, 90, ring=False, storm=False)
    s.add(f'<path d="M150 0 h210 v140 h-210 q-30 -70 0 -140z" fill="{HULL2}"/>')
    s.add(f'<circle cx="250" cy="70" r="52" fill="{HULL3}"/><circle cx="250" cy="70" r="40" fill="#0b0f16"/>')
    for a in range(8):
        r = a * .785
        s.add(f'<path d="M{f(250 + 40 * math.cos(r))} {f(70 + 40 * math.sin(r))} L{f(250 + 52 * math.cos(r))} {f(70 + 52 * math.sin(r))}" stroke="#e8b830" stroke-width="5"/>')
    s.glow(250, 70, 40, AMBER, .3)
    s.add(f'<path d="M226 70 q24 -18 48 0 q-24 18 -48 0z" fill="{AMBER}" opacity=".25"/>')
    s.ship(208, 70, 1.6, '#3a3f48', flip=True, kind='cargo', engine='#222')
    s.beacon(250, 14, RED, 3)

@adv
def kryodeck(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="#08121c"/>')
    for i in range(6):
        x = 14 + i * 58
        s.add(f'<rect x="{x}" y="24" width="44" height="104" rx="20" fill="#11283a" stroke="{HULL3}" stroke-width="4"/>')
        s.add(f'<rect x="{x + 7}" y="34" width="30" height="80" rx="14" fill="{s.lin([(0, "#bfeaff"), (1, "#3f7fa8")])}" opacity=".55"/>')
        s.add(f'<path d="M{x + 22} 48 a6 6 0 1 1 0.1 0 M{x + 14} 64 h16 v40 h-16z" fill="#1d4660" opacity=".7"/>')
        s.add(f'<rect x="{x + 16}" y="118" width="12" height="4" rx="1" fill="{GREEN if i != 4 else RED}"/>')
    s.add(f'<rect x="246" y="34" width="30" height="80" rx="14" fill="#e8f7ff" opacity=".7"/><path d="M252 60 q4 -6 8 0 q4 6 8 0" stroke="#3f7fa8" stroke-width="1.4" fill="none"/>')
    s.glow(261, 70, 40, '#bfeaff', .35)
    for _ in range(14):
        x = s.rnd.uniform(0, 360)
        s.add(f'<path d="M{f(x)} 140 q6 -12 0 -24 q-6 -12 0 -24" stroke="#bfeaff" stroke-width="3" fill="none" opacity=".08"/>')

@adv
def aussenhuelle(s):
    s.space(nebula=[(300, 30, 70, '#5a2a7a', .4)], stars=60)
    s.planet(90, 190, 140, ring=True, tilt=-8)
    s.add(f'<path d="M0 104 L360 84 V140 H0Z" fill="{HULL3}"/><path d="M0 104 L360 84" stroke="{LIGHT}" stroke-width="1.2" opacity=".6"/>')
    for i in range(8):
        x = i * 48
        s.add(f'<path d="M{x} {f(104 - x * 20 / 360)} v40" stroke="{HULL2}" stroke-width="2"/>')
    s.add(f'<path d="M110 96 q40 -40 92 -32" stroke="{AMBER}" stroke-width="1.5" fill="none" stroke-dasharray="4 3"/>')
    s.astronaut(208, 78, 1.1, '#e8ecf2', CYAN)
    s.sparks(228, 66, 8, CYAN, 16)
    s.beacon(340, 80, RED, 2.5)

@adv
def observatorium(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="#05070d"/>')
    s.add(f'<path d="M0 140 V70 Q180 -40 360 70 V140Z" fill="#0b1020"/>')
    cid = s.clip('<path d="M20 140 V74 Q180 -26 340 74 V140Z"/>')
    s.add(f'<g clip-path="{cid}"><rect width="360" height="140" fill="#070b1a"/></g>')
    s.stars(70, 8, 120, 30, 330)
    s.planet(250, 60, 26, tilt=-20)
    s.add(f'<path d="M20 140 V74 Q180 -26 340 74 V140" fill="none" stroke="{HULL3}" stroke-width="8"/>')
    for x in (100, 180, 260):
        s.add(f'<path d="M{x} 140 Q{x} 40 {180 + (x - 180) * .3} 24" stroke="{HULL3}" stroke-width="3" fill="none" opacity=".7"/>')
    s.add(f'<g transform="translate(120 126) rotate(-28)"><rect x="-8" y="-60" width="16" height="64" rx="4" fill="{STEEL}"/><rect x="-11" y="-64" width="22" height="8" rx="2" fill="{LIGHT}"/></g>')
    s.add(f'<rect x="100" y="122" width="40" height="18" fill="{HULL2}"/>')
    s.add(f'<g transform="translate(70 40)"><circle r="7" fill="{RED}" opacity=".9"/><circle r="2.5" fill="#fff"/></g>')
    s.glow(70, 40, 20, RED, .5)

@adv
def messe(s):
    fy = s.wall('#2a221c', '#15100c', 120)
    s.window(210, 14, 130, 70, 12, planet=(300, 70, 34))
    s.add(f'<rect x="30" y="90" width="170" height="8" rx="3" fill="#6b5a48"/><rect x="104" y="98" width="20" height="22" fill="#3a2e24"/>')
    s.add(f'<path d="M60 90 v-10 h12 v10z M60 82 q-6 2 0 6" fill="#ddd" stroke="#888" stroke-width="1"/>'
          f'<path d="M66 78 q3 -6 0 -12 M70 78 q3 -6 0 -12" stroke="#fff" stroke-width="1" fill="none" opacity=".5"/>')
    s.add(f'<g fill="#e8e2cf"><rect x="130" y="84" width="10" height="14" rx="1" transform="rotate(-12 135 90)"/><rect x="146" y="85" width="10" height="14" rx="1" transform="rotate(8 151 92)"/></g>')
    s.glow(110, 40, 70, AMBER, .3)
    s.add(f'<path d="M100 0 v24 M120 0 v24" stroke="{STEEL}" stroke-width="1"/><path d="M94 24 h32 l-6 8 h-20z" fill="{HULL3}"/><ellipse cx="110" cy="33" rx="10" ry="3" fill="{AMBER}"/>')
    s.person(54, 120, 1.2, '#1c1612', AMBER)
    s.person(176, 120, 1.15, '#1c1612', AMBER)

@adv
def quarantaene(s):
    ex0, ey0, ex1, ey1 = s.corridor(wall='#2a3a2a', light=GREEN, end='#0a140c', depth=.6)
    s.door(ex0 + 4, ey0 + 4, ex1 - ex0 - 8, ey1 - ey0 - 4, HULL3, RED)
    for i in range(5):
        s.add(f'<path d="M{f(ex0 + 20 + i * 18)} {f(ey0 + 40)} l8 22" stroke="#dfe6d8" stroke-width="1.6" opacity=".6"/>')
    s.add(f'<g transform="translate(180 40)"><circle r="12" fill="#e8b830"/><g fill="#151515"><circle cx="0" cy="-5" r="3.2"/><circle cx="-4.4" cy="2.6" r="3.2"/><circle cx="4.4" cy="2.6" r="3.2"/></g><circle r="2" fill="#e8b830"/></g>')
    s.add(f'<rect x="0" y="0" width="360" height="140" fill="{GREEN}" opacity=".05"/>')

# ---------------- Anomalien ----------------
@adv
def kristallmond(s):
    s.space(nebula=[(180, 60, 140, '#2a4a9a', .5), (80, 30, 60, '#7a3ac0', .4)], stars=70)
    s.glow(180, 76, 70, '#9fe8ff', .4)
    pts = [(180, 20), (220, 50), (230, 96), (190, 126), (140, 110), (128, 60)]
    s.add(f'<path d="M{" L".join(f"{x} {y}" for x, y in pts)}Z" fill="#7fcfff" opacity=".55"/>')
    for x, y in pts:
        s.add(f'<path d="M180 72 L{x} {y}" stroke="#e8fbff" stroke-width="1" opacity=".7"/>')
    s.add(f'<path d="M180 20 L196 72 L180 72Z" fill="#fff" opacity=".35"/><path d="M128 60 L180 72 L140 110Z" fill="#2a6aa8" opacity=".5"/>')
    for r in (60, 80, 100):
        s.add(f'<circle cx="180" cy="72" r="{r}" fill="none" stroke="#bff0ff" stroke-width=".8" opacity="{f(.5 - r / 300)}" stroke-dasharray="2 6"/>')
    s.ship(310, 110, .9, STEEL, flip=True)

@adv
def zeitfalte(s):
    s.space(nebula=[(180, 70, 120, '#5a2a8a', .5)], stars=50)
    for i in range(7):
        r = 14 + i * 12
        s.add(f'<ellipse cx="180" cy="70" rx="{r * 1.6}" ry="{r * .6}" fill="none" stroke="{VIOLET}" stroke-width="{f(2 - i * .2)}" opacity="{f(.9 - i * .1)}" transform="rotate({i * 9 - 20} 180 70)"/>')
    s.glow(180, 70, 40, '#e0c8ff', .7)
    for k in (1, .75, .55):
        s.astronaut(180 + (1 - k) * 260, 104 - (1 - k) * 40, k, '#e8ecf2', VIOLET)
    s.add(f'<g transform="translate(70 40)" opacity=".8"><circle r="14" fill="none" stroke="{WHITE}" stroke-width="1.5"/><path d="M0 0 V-10 M0 0 L7 4" stroke="{WHITE}" stroke-width="1.5"/></g>')

@adv
def geisterschiff(s):
    s.space(nebula=[(120, 70, 160, '#6a5a3a', .45), (300, 40, 80, '#3a4a5a', .4)], stars=30)
    s.add(f'<rect width="360" height="140" fill="#b89a6a" opacity=".08"/>')
    s.add(f'<g transform="translate(200 74) rotate(-8)"><path d="M-140 -18 H90 L130 0 L90 18 H-140 L-150 0Z" fill="#7a7060" stroke="#d8c8a0" stroke-width="1.2"/>'
          f'<path d="M-120 -18 V18 M-80 -18 V18 M-40 -18 V18 M0 -18 V18 M40 -18 V18" stroke="#4a4438" stroke-width="2"/>'
          f'<path d="M-30 -18 L-10 -34 H30 L40 -18Z" fill="#8a8068" stroke="#d8c8a0"/><path d="M-60 18 L-50 26 H-20 L-10 18" fill="#2a2620"/>'
          f'<path d="M-150 0 L-140 -18 M10 18 L40 4 L60 18" stroke="#000" stroke-width="2" fill="none" opacity=".6"/></g>')
    for x, y in ((150, 64), (170, 62), (190, 60), (232, 52), (110, 70)):
        s.add(f'<rect x="{x}" y="{y}" width="6" height="4" fill="{AMBER}"/>')
        s.glow(x + 3, y + 2, 8, AMBER, .5)
    s.add(f'<rect width="360" height="140" fill="{s.lin([(0, "#000", 0), (.7, "#c8a878", .12), (1, "#c8a878", .2)])}"/>')

@adv
def spiegelwelt(s):
    s.space(nebula=[(180, 70, 100, '#1a5a7a', .5)], stars=40)
    s.add(f'<g transform="translate(180 70)"><path d="M-62 0 a62 62 0 1 0 124 0 a62 62 0 1 0 -124 0" fill="none" stroke="{HULL3}" stroke-width="12"/>'
          + ''.join(f'<rect x="-4" y="-70" width="8" height="12" fill="{CYAN}" transform="rotate({a})"/>' for a in range(0, 360, 30)) + '</g>')
    cid = s.clip('<circle cx="180" cy="70" r="56"/>')
    s.add(f'<g clip-path="{cid}"><rect x="120" y="10" width="120" height="120" fill="{s.rad([(0, "#bff6ff"), (.6, "#2a9ab8"), (1, "#0a2a3a")])}"/></g>')
    s.add(f'<g clip-path="{cid}" transform="translate(360 0) scale(-1 1)" opacity=".85">')
    s.station(180, 74, .9, CYAN)
    s.add('</g>')
    s.station(60, 110, .5, AMBER)

# ---------------- Crew ----------------
@adv
def base(s):
    """Basis: Kommandodeck mit Panoramafenster zum Gasriesen, Konsolen, Krankenstation und Frachtdepot."""
    fy = s.wall('#1e2633', '#10151d', 116)
    s.window(70, 10, 220, 74, 14, planet=(230, 90, 60), stars=30)
    s.add(f'<path d="M180 10 v74" stroke="{HULL3}" stroke-width="4"/>')
    s.station(110, 40, .35, AMBER)
    s.console(60, 96, 80, 22, CYAN)
    s.console(220, 96, 80, 22, AMBER)
    s.add(f'<ellipse cx="180" cy="126" rx="44" ry="8" fill="{HULL3}"/><ellipse cx="180" cy="124" rx="36" ry="5" fill="{CYAN}" opacity=".25"/>')
    s.glow(180, 112, 30, CYAN, .35)
    s.add(f'<g opacity=".8"><circle cx="180" cy="108" r="12" fill="none" stroke="{CYAN}" stroke-width="1"/><ellipse cx="180" cy="108" rx="12" ry="4" fill="none" stroke="{CYAN}" stroke-width="1"/></g>')
    s.door(8, 34, 44, 82, light=GREEN)
    s.add(f'<path d="M24 52 h12 M30 46 v12" stroke="{GREEN}" stroke-width="3"/>')
    s.crates(308, 116, 2, .7)
    s.add(f'<path d="M300 40 h50" stroke="{AMBER}" stroke-width="2" opacity=".6"/>')
    s.beacon(330, 28, AMBER)
    s.person(150, 134, 1.1, HULL2, CYAN)
    s.person(212, 134, 1.05, HULL2, AMBER)

def bust(s, bg, suit, stripe, skin='#c8936a', hair=None, hair_c='#2a1a12', extra=None, back=None, visor=False):
    S = SQ
    s.add(f'<rect width="{S}" height="{S}" fill="{s.rad([(0, bg), (1, SPACE)], cx=.6, cy=.35, r=.8)}"/>')
    s.stars(18, 0, 120)
    if back: back(s)
    s.glow(100, 90, 90, stripe, .18)
    body = 'M26 200 Q28 152 68 140 Q86 134 90 122 H110 Q114 134 132 140 Q172 152 174 200Z'
    s.add(f'<path d="{body}" fill="{suit}"/>')
    s.add(f'<path d="M68 140 Q86 134 90 122 H110 Q114 134 132 140 L118 156 H82Z" fill="#0006"/>')
    s.add(f'<path d="M84 150 L100 170 L116 150" stroke="{stripe}" stroke-width="5" fill="none"/><path d="M34 176 Q40 160 56 152" stroke="{stripe}" stroke-width="6" fill="none"/><path d="M166 176 Q160 160 144 152" stroke="{stripe}" stroke-width="6" fill="none"/>')
    s.add(f'<rect x="120" y="160" width="22" height="12" rx="2" fill="{HULL}"/><rect x="123" y="163" width="7" height="6" fill="{stripe}"/>')
    s.add(f'<rect x="90" y="112" width="20" height="20" fill="{skin}"/><path d="M90 124 h20 v8 h-20z" fill="#0003"/>')
    s.add(f'<ellipse cx="100" cy="86" rx="27" ry="32" fill="{skin}"/>')
    s.add(f'<ellipse cx="74" cy="90" rx="4" ry="7" fill="{skin}"/><ellipse cx="126" cy="90" rx="4" ry="7" fill="{skin}"/>')
    s.add(f'<g fill="#1a1410"><ellipse cx="90" cy="88" rx="3" ry="3.4"/><ellipse cx="110" cy="88" rx="3" ry="3.4"/></g>'
          f'<path d="M84 80 q6 -3 12 0 M104 80 q6 -3 12 0" stroke="#3a2a20" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
          f'<path d="M100 92 q-3 8 1 10" stroke="#0004" stroke-width="1.6" fill="none"/><path d="M92 106 q8 4 16 0" stroke="#5a2a20" stroke-width="2" fill="none" stroke-linecap="round"/>')
    s.add(f'<ellipse cx="100" cy="86" rx="27" ry="32" fill="{s.rad([(0, "#000", 0), (.7, "#000", 0), (1, "#000", .3)], cx=.35, cy=.35, r=.75)}"/>')
    H = {
        'short': f'<path d="M72 84 Q70 50 100 50 Q132 50 128 84 Q124 66 112 64 Q96 70 80 64 Q74 70 72 84Z" fill="{hair_c}"/>',
        'bun': f'<circle cx="100" cy="50" r="12" fill="{hair_c}"/><path d="M72 86 Q70 54 100 54 Q130 54 128 86 Q120 66 100 66 Q80 66 72 86Z" fill="{hair_c}"/>',
        'long': f'<path d="M70 124 Q62 60 100 52 Q138 60 130 124 L124 124 Q126 84 116 70 Q100 76 84 70 Q74 84 76 124Z" fill="{hair_c}"/>',
        'buzz': f'<path d="M74 78 Q76 54 100 54 Q124 54 126 78 Q114 66 100 66 Q86 66 74 78Z" fill="{hair_c}" opacity=".85"/>',
        'curly': ''.join(f'<circle cx="{f(100 + 26 * math.cos(a))}" cy="{f(70 + 20 * math.sin(a))}" r="10" fill="{hair_c}"/>' for a in [math.pi + i * .4 for i in range(9)]),
        'grey': f'<path d="M72 86 Q72 56 100 56 Q128 56 128 86 Q126 72 118 68 L100 70 L82 68 Q74 72 72 86Z" fill="{hair_c}"/>',
    }
    if hair: s.add(H[hair])
    if visor:
        s.add(f'<path d="M78 82 h44 v10 q-22 6 -44 0z" fill="{stripe}" opacity=".65"/><path d="M80 84 h18" stroke="#fff" stroke-width="1.5" opacity=".7"/>')
    if extra: extra(s)

@ch
def varos(s):
    def ex(s):
        s.add(f'<g transform="translate(58 162)"><path d="M0 -8 l2.4 5 5.6 .8 -4 4 1 5.6 -5 -2.6 -5 2.6 1 -5.6 -4 -4 5.6 -.8z" fill="{AMBER}"/></g>')
        s.add(f'<path d="M126 70 q8 -2 10 8" stroke="#e8e8e8" stroke-width="2" fill="none"/>')
    bust(s, '#26324a', '#2a3a5a', AMBER, '#b98260', 'bun', '#3a2c26', ex, back=lambda s: s.planet(160, 40, 22, tilt=-20))

@ch
def reuss(s):
    def ex(s):
        s.add(f'<path d="M72 78 Q100 70 128 78" stroke="#555" stroke-width="5" fill="none"/>')
        s.add(f'<g fill="#3a3f48" stroke="{STEEL}" stroke-width="2"><circle cx="88" cy="74" r="9"/><circle cx="112" cy="74" r="9"/></g><g fill="{AMBER}" opacity=".7"><circle cx="88" cy="74" r="5"/><circle cx="112" cy="74" r="5"/></g>')
        s.add(f'<path d="M80 104 Q100 124 120 104 Q118 118 100 120 Q82 118 80 104Z" fill="#5a3a24"/>')
        s.add(f'<g transform="translate(150 178) rotate(-40)"><rect x="-3" y="-30" width="6" height="40" rx="2" fill="{STEEL}"/><path d="M-9 -30 a9 9 0 1 1 18 0 l-5 0 l0 -6 l-8 0 l0 6z" fill="{STEEL}"/></g>')
    bust(s, '#3a2a1a', '#5a4a3a', '#ff8a3a', '#d8a47a', 'buzz', '#6a4a30', ex,
         back=lambda s: s.sparks(40, 60, 10, AMBER, 30))

@ch
def monteiro(s):
    def ex(s):
        s.add(f'<path d="M60 200 L70 150 L92 140 L100 166 L108 140 L130 150 L140 200Z" fill="#e8eef4" opacity=".92"/>')
        s.add(f'<g transform="translate(150 150)"><rect x="-7" y="-20" width="14" height="30" rx="3" fill="#cfefff" opacity=".7" stroke="{LIGHT}"/><rect x="-7" y="-4" width="14" height="14" rx="3" fill="{GREEN}" opacity=".7"/><circle cx="0" cy="2" r="2" fill="#fff"/></g>')
        s.add(f'<path d="M80 84 h16 M104 84 h16" stroke="#222" stroke-width="1.4"/><g fill="none" stroke="#222" stroke-width="1.6"><rect x="80" y="82" width="16" height="11" rx="4"/><rect x="104" y="82" width="16" height="11" rx="4"/></g>')
    bust(s, '#1a3a32', '#2a4a44', GREEN, '#7a4e34', 'curly', '#1a120c', ex)

@ch
def falk(s):
    def ex(s):
        s.add(f'<path d="M70 70 Q70 46 100 46 Q130 46 130 70 L130 86 L122 86 Q120 60 100 58 Q80 60 78 86 L70 86Z" fill="#4a5262"/>')
        s.add(f'<path d="M72 64 q28 -14 56 0" stroke="{CYAN}" stroke-width="2" fill="none"/><rect x="124" y="84" width="10" height="16" rx="3" fill="#2a3040"/><path d="M128 100 q-6 10 -18 10" stroke="#2a3040" stroke-width="2" fill="none"/><circle cx="108" cy="110" r="2" fill="{CYAN}"/>')
        s.add(f'<path d="M78 120 Q70 100 76 86 M122 120 Q130 100 124 86" stroke="#c96a2a" stroke-width="6" fill="none" stroke-linecap="round"/>')
    bust(s, '#3a1a2a', '#8a4a2a', CYAN, '#e0b090', None, '#c96a2a', ex, back=lambda s: s.ship(60, 50, 1.2, LIGHT, flip=True))

@ch
def lind(s):
    def ex(s):
        s.add(f'<path d="M30 200 Q32 156 70 142 L92 140 L100 160 L108 140 L130 142 Q168 156 170 200Z" fill="#dfe8ee"/>')
        s.add(f'<path d="M80 150 q-10 20 6 34 M120 150 q10 20 -6 34" stroke="#333" stroke-width="2.4" fill="none"/><circle cx="86" cy="186" r="5" fill="{STEEL}"/>')
        s.add(f'<g transform="translate(140 176)"><rect x="-8" y="-3" width="16" height="6" fill="{RED}"/><rect x="-3" y="-8" width="6" height="16" fill="{RED}"/></g>')
        s.add(f'<path d="M78 98 Q100 130 122 98 Q120 112 100 116 Q80 112 78 98Z" fill="#8a8a8a"/>')
    bust(s, '#1a2a3a', '#dfe8ee', RED, '#e8c0a0', 'grey', '#a8a8a8', ex)

@ch
def kettel(s):
    S = SQ
    s.add(f'<rect width="{S}" height="{S}" fill="{s.rad([(0, "#2a3a4a"), (1, SPACE)], cx=.6, cy=.35, r=.8)}"/>')
    s.stars(18, 0, 120)
    s.glow(100, 90, 90, CYAN, .2)
    s.add(f'<path d="M40 200 L50 150 Q100 132 150 150 L160 200Z" fill="#c9a23a"/><path d="M50 150 Q100 132 150 150 L146 164 Q100 150 54 164Z" fill="#0004"/>')
    s.hazard(52, 178, 96, 10, .8)
    s.add(f'<rect x="92" y="118" width="16" height="22" fill="{STEEL}"/><path d="M92 124h16M92 130h16" stroke="#0005" stroke-width="1.5"/>')
    s.add(f'<rect x="62" y="54" width="76" height="66" rx="14" fill="#d8b44a"/><rect x="62" y="54" width="76" height="66" rx="14" fill="{s.rad([(0, "#fff", .25), (1, "#000", .25)], cx=.3, cy=.3, r=.9)}"/>')
    s.add(f'<path d="M70 60 q10 -4 14 4 M126 108 l-8 6" stroke="#8a6a1a" stroke-width="2" fill="none"/><circle cx="130" cy="64" r="3" fill="#8a6a1a"/>')
    s.add(f'<rect x="70" y="72" width="60" height="26" rx="10" fill="#0b1018"/>')
    s.add(f'<circle cx="88" cy="85" r="7" fill="{CYAN}"/><circle cx="112" cy="85" r="5" fill="{CYAN}" opacity=".8"/><circle cx="88" cy="85" r="2.5" fill="#fff"/>')
    s.glow(100, 85, 30, CYAN, .4)
    s.add(f'<path d="M100 54 V36" stroke="{STEEL}" stroke-width="3"/><circle cx="100" cy="34" r="4" fill="{RED}"/>')
    s.glow(100, 34, 10, RED, .6)
    s.add(f'<path d="M84 108 h32" stroke="#0b1018" stroke-width="3" stroke-dasharray="4 2"/>')
    s.add(f'<rect x="40" y="70" width="10" height="34" rx="4" fill="{STEEL}"/><rect x="150" y="70" width="10" height="34" rx="4" fill="{STEEL}"/>')

@ch
def brenn(s):
    def ex(s):
        s.add(f'<g transform="translate(140 170) rotate(10)"><rect x="-16" y="-22" width="32" height="40" rx="3" fill="#2a3440" stroke="{STEEL}"/><rect x="-12" y="-17" width="24" height="18" fill="{AMBER}" opacity=".35"/>'
              f'<path d="M-10 -14h16M-10 -10h12M-10 -6h18" stroke="{AMBER}" stroke-width="1.3"/></g>')
        s.add(f'<rect x="88" y="36" width="24" height="8" rx="2" fill="#3a4a2a"/><path d="M70 64 Q72 38 100 40 Q128 38 130 64 Q100 52 70 64Z" fill="#4a5a34"/><path d="M68 64 Q100 54 132 64 L140 70 Q100 60 64 68Z" fill="#3a4a2a"/>')
        s.add(f'<path d="M126 92 l8 2" stroke="#222" stroke-width="2"/><rect x="132" y="88" width="3" height="10" fill="{AMBER}" transform="rotate(20 133 93)"/>')
    bust(s, '#2a2a1a', '#4a5a34', AMBER, '#f0c8a0', 'long', '#8a2a1a', ex, back=lambda s: s.crates(20, 130, 4, .9))

# ---------------- Eindringlinge ----------------
def mbg(s, c1='#1a2230', c2=SPACE, glow=None):
    S = SQ
    s.add(f'<rect width="{S}" height="{S}" fill="{s.rad([(0, c1), (1, c2)], cx=.5, cy=.45, r=.75)}"/>')
    if glow: s.glow(100, 100, 90, glow, .3)

@mo
def kabelnager(s):
    mbg(s, '#1e2a24', glow=AMBER)
    s.pipes(30, 3)
    s.add(f'<path d="M0 150 Q60 120 100 150 T200 140" stroke="#2a2a2a" stroke-width="9" fill="none"/><path d="M0 150 Q60 120 100 150 T200 140" stroke="#c03a2a" stroke-width="3" fill="none"/>')
    for (x, y, k, fl) in ((70, 140, 1.25, False), (150, 120, .8, True), (40, 100, .6, False)):
        sx = -k if fl else k
        s.add(f'<g transform="translate({x} {y}) scale({f(sx)} {f(k)})"><path d="M-30 4 q-24 6 -34 -10" stroke="#8a6a5a" stroke-width="3" fill="none"/>'
              f'<ellipse cx="0" cy="0" rx="30" ry="18" fill="#5a4a44"/><path d="M-20 -14 l6 -6 l6 4 l6 -6 l6 6 l6 -4" stroke="#7a6a64" stroke-width="2" fill="none"/>'
              f'<ellipse cx="28" cy="-4" rx="14" ry="11" fill="#6a5a54"/><circle cx="22" cy="-16" r="6" fill="#7a5a5a"/><circle cx="22" cy="-16" r="3" fill="#c88a8a"/>'
              f'<circle cx="34" cy="-8" r="3" fill="{AMBER}"/><circle cx="35" cy="-9" r="1" fill="#fff"/><path d="M40 0 l4 4 l-6 0z" fill="#eee"/>'
              f'<path d="M-10 16 v6 M14 16 v6" stroke="#4a3a34" stroke-width="4" stroke-linecap="round"/></g>')
    s.sparks(118, 150, 8, AMBER, 18)

@mo
def geisterbild(s):
    mbg(s, '#0a1a1a')
    s.add(f'<rect x="20" y="30" width="160" height="130" rx="10" fill="{HULL3}"/><rect x="30" y="40" width="140" height="110" rx="4" fill="#06100e"/>')
    cid = s.clip('<rect x="30" y="40" width="140" height="110" rx="4"/>')
    noise = ''.join(f'<rect x="30" y="{40 + i * 3}" width="140" height="1.4" fill="{GREEN}" opacity="{f(s.rnd.uniform(.03, .18))}"/>' for i in range(37))
    face = (f'<ellipse cx="100" cy="92" rx="30" ry="38" fill="{GREEN}" opacity=".22" filter="url(#b2)"/>'
            f'<ellipse cx="88" cy="86" rx="6" ry="9" fill="#000"/><ellipse cx="112" cy="86" rx="6" ry="9" fill="#000"/>'
            f'<path d="M88 112 q12 8 24 0" stroke="#000" stroke-width="3" fill="none"/>'
            f'<circle cx="88" cy="86" r="1.6" fill="{GREEN}"/><circle cx="112" cy="86" r="1.6" fill="{GREEN}"/>')
    s.add(f'<g clip-path="{cid}">{noise}<g transform="translate(14 0)">{face}</g><rect x="30" y="96" width="140" height="6" fill="{GREEN}" opacity=".15"/></g>')
    s.add(f'<rect x="30" y="40" width="140" height="110" fill="url(#scan)"/>')
    s.glow(100, 95, 80, GREEN, .25)
    s.add(f'<text x="38" y="56" font-family="monospace" font-size="10" fill="{GREEN}" opacity=".8">CH 09</text>')

@mo
def putzdrohne(s):
    mbg(s, '#202830', glow=RED)
    s.add(f'<rect y="150" width="200" height="50" fill="#11161e"/><path d="M0 150 H200" stroke="{STEEL}" stroke-width="1"/>')
    s.add(f'<ellipse cx="100" cy="160" rx="60" ry="10" fill="#000" opacity=".5"/>')
    s.add(f'<ellipse cx="100" cy="120" rx="58" ry="26" fill="#e8ecf0"/><ellipse cx="100" cy="112" rx="58" ry="22" fill="#f6f8fa"/><ellipse cx="100" cy="108" rx="40" ry="12" fill="#d0d6de"/>')
    s.add(f'<path d="M42 122 q58 20 116 0" stroke="#9aa4b2" stroke-width="2" fill="none"/>')
    s.add(f'<rect x="84" y="112" width="32" height="10" rx="5" fill="#0b1018"/><rect x="88" y="114" width="24" height="6" rx="3" fill="{RED}"/>')
    s.glow(100, 117, 30, RED, .6)
    for x, a in ((40, -30), (160, 30)):
        s.add(f'<g transform="translate({x} 140) rotate({a})"><circle r="12" fill="#4a90c0"/>' + ''.join(f'<path d="M0 0 L{f(16 * math.cos(t))} {f(16 * math.sin(t))}" stroke="#4a90c0" stroke-width="1.6"/>' for t in [i * .52 for i in range(12)]) + '</g>')
    s.add(f'<path d="M150 104 L176 70 L184 74" stroke="{STEEL}" stroke-width="4" fill="none"/><path d="M180 66 l10 -6 l4 8 l-10 6z" fill="{STEEL}"/>')
    for i in range(6):
        s.add(f'<circle cx="{f(s.rnd.uniform(20, 180))}" cy="{f(s.rnd.uniform(40, 90))}" r="{f(s.rnd.uniform(3, 8))}" fill="#cfe6ff" opacity=".25"/>')

@mo
def sporenwolke(s):
    mbg(s, '#162a1a', glow='#b0ff60')
    for _ in range(10):
        x, y, r = s.rnd.uniform(40, 160), s.rnd.uniform(50, 150), s.rnd.uniform(24, 46)
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#8ac050" opacity=".22" filter="url(#b5)"/>')
    for _ in range(60):
        x, y = s.rnd.gauss(100, 36), s.rnd.gauss(100, 32)
        c = s.rnd.choice(['#d8ff80', '#b0ff60', '#f0ffb0'])
        s.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s.rnd.uniform(.8, 2.6))}" fill="{c}" opacity="{f(s.rnd.uniform(.4, 1))}"/>')
    for x, y in ((86, 90), (118, 96)):
        s.add(f'<ellipse cx="{x}" cy="{y}" rx="6" ry="4" fill="#f0ffb0" opacity=".85"/>')
        s.glow(x, y, 12, '#f0ffb0', .5)
    s.add(f'<path d="M30 200 q10 -40 -4 -60 M170 200 q-8 -30 6 -50" stroke="#4a7a3a" stroke-width="4" fill="none"/><circle cx="26" cy="138" r="8" fill="#6a9a4a"/><circle cx="176" cy="148" r="6" fill="#6a9a4a"/>')

@mo
def kristallwuchs(s):
    mbg(s, '#141c2e', glow='#8fd8ff')
    s.add(f'<rect x="10" y="40" width="180" height="130" fill="#0b0f16" stroke="{HULL3}" stroke-width="8"/>')
    for i in range(8):
        s.add(f'<path d="M{18 + i * 22} 44 V166" stroke="{HULL2}" stroke-width="3"/>')
    for (x, y, h, a, w) in ((60, 168, 90, -18, 16), (88, 168, 120, 4, 20), (116, 168, 80, 22, 14), (140, 168, 60, 38, 12), (40, 168, 50, -40, 10), (100, 44, 50, 180, 12), (150, 44, 40, 160, 10)):
        s.add(f'<g transform="translate({x} {y}) rotate({a})"><path d="M-{w / 2} 0 L-{w / 2} -{h * .8} L0 -{h} L{w / 2} -{h * .8} L{w / 2} 0Z" fill="#7fcfff" opacity=".75"/>'
              f'<path d="M0 0 V-{h} L{w / 2} -{h * .8} V0Z" fill="#2a7ab8" opacity=".6"/><path d="M-{w / 2 - 2} -{h * .2} L-{w / 2 - 2} -{h * .75}" stroke="#fff" stroke-width="1.4" opacity=".7"/></g>')
    s.glow(90, 110, 50, '#bff0ff', .4)
    for r in (20, 34, 48):
        s.add(f'<path d="M150 90 a{r} {r} 0 0 1 0 {r * 1.2}" stroke="#bff0ff" stroke-width="1" fill="none" opacity=".4"/>')

@mo
def leerenpiraten(s):
    mbg(s, '#2a1414', glow=RED)
    def pirate(x, y, k, helm, c):
        s.add(f'<g transform="translate({x} {y}) scale({k})"><path d="M-36 100 Q-34 40 -24 34 L24 34 Q34 40 36 100Z" fill="{c}"/>'
              f'<path d="M-30 40 L-40 30 L-26 30z" fill="#6a6a6a"/><rect x="-24" y="46" width="48" height="10" fill="#4a3a2a"/><rect x="-6" y="48" width="12" height="6" fill="{AMBER}"/>'
              f'<path d="M-22 34 Q-24 -6 0 -6 Q24 -6 22 34Z" fill="{helm}"/><path d="M-16 10 h32 v10 h-32z" fill="{RED}" opacity=".85"/>'
              f'<path d="M-22 0 L-34 -14 M22 0 L30 -20" stroke="{helm}" stroke-width="5" stroke-linecap="round"/></g>')
    pirate(56, 100, .9, '#5a5048', '#3a2a28')
    pirate(146, 104, .85, '#40484a', '#2a2a34')
    pirate(100, 96, 1.05, '#6a5a3a', '#4a2a24')
    s.glow(100, 125, 20, RED, .5)
    s.add(f'<path d="M140 150 l40 -10 l2 6 l-40 10z" fill="{STEEL}"/><circle cx="182" cy="142" r="3" fill="{CYAN}"/>')

@mo
def wachdrohne(s):
    mbg(s, '#0e1a26', glow=CYAN)
    s.add(f'<path d="M100 104 L20 200 H180Z" fill="{CYAN}" opacity=".12"/>')
    s.add(f'<g transform="translate(100 90)"><path d="M-56 0 Q-50 -26 0 -30 Q50 -26 56 0 Q50 22 0 26 Q-50 22 -56 0Z" fill="#dfe6ee"/>'
          f'<path d="M-56 0 Q0 12 56 0" stroke="#9aa4b2" stroke-width="1.5" fill="none"/><path d="M-70 -4 h14 M56 -4 h14" stroke="{STEEL}" stroke-width="4"/>'
          f'<ellipse cx="-74" cy="-4" rx="10" ry="3" fill="{CYAN}" opacity=".5"/><ellipse cx="74" cy="-4" rx="10" ry="3" fill="{CYAN}" opacity=".5"/>'
          f'<circle cx="0" cy="4" r="14" fill="#0b1018"/><circle cx="0" cy="4" r="8" fill="{CYAN}"/><circle cx="-3" cy="1" r="2.5" fill="#fff"/></g>')
    s.glow(100, 94, 40, CYAN, .5)
    s.add(f'<path d="M30 180 h140 M50 190 h100" stroke="{CYAN}" stroke-width="1" opacity=".5"/>')

@mo
def schlund_echo(s):
    mbg(s, '#0a0614', SPACE)
    s.stars(30)
    for i in range(5):
        r = 90 - i * 16
        s.add(f'<circle cx="100" cy="100" r="{r}" fill="none" stroke="{VIOLET}" stroke-width="1" opacity="{f(.15 + i * .1)}"/>')
    for k, (dx, a) in enumerate(((-10, .25), (-5, .45), (0, 1))):
        s.add(f'<g transform="translate({100 + dx} {150 - k * 3})" opacity="{a}"><path d="M-22 50 V-10 Q-22 -26 0 -26 Q22 -26 22 -10 V50Z" fill="#05030a" stroke="{VIOLET}" stroke-width="1.2"/><circle cx="0" cy="-42" r="15" fill="#05030a" stroke="{VIOLET}" stroke-width="1.2"/>'
              f'<circle cx="-5" cy="-44" r="2" fill="{VIOLET}"/><circle cx="5" cy="-44" r="2" fill="{VIOLET}"/></g>')
    s.add(f'<path d="M30 60 q10 -10 20 0 t20 0 M140 40 q10 -10 20 0 t20 0" stroke="{VIOLET}" stroke-width="1.6" fill="none" opacity=".7"/>')

@mo
def flottensonde(s):
    mbg(s, '#141820', SPACE)
    s.stars(40)
    s.planet(40, 190, 70, ring=False, storm=False)
    s.add(f'<g transform="translate(110 90) rotate(-12)"><path d="M50 0 L10 -22 L-40 -22 L-30 -8 L-50 0 L-30 8 L-40 22 L10 22Z" fill="#7a8088"/>'
          f'<path d="M10 -22 L20 0 L10 22 M-20 -22 V22" stroke="#3a3f48" stroke-width="2" fill="none"/><path d="M50 0 L10 -22 L20 0Z" fill="#9aa0a8"/>'
          f'<ellipse cx="-56" cy="0" rx="12" ry="4" fill="{CYAN}" opacity=".6"/><circle cx="34" cy="0" r="4" fill="{RED}"/></g>')
    s.glow(144, 83, 14, RED, .6)
    for i in range(-3, 4):
        s.add(f'<path d="M144 83 L{200} {f(83 + i * 22)}" stroke="{RED}" stroke-width=".8" opacity=".55"/>')
    s.add(f'<path d="M196 10 V190" stroke="{RED}" stroke-width=".6" opacity=".4" stroke-dasharray="3 3"/>')

# ---------------- Katastrophen ----------------
@bo
def meridian(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="#03080c"/>')
    for i in range(12):
        x = i * 32
        s.add(f'<rect x="{x}" y="0" width="28" height="200" fill="#081420" stroke="#0f2a3a" stroke-width="1"/>')
        for j in range(12):
            if s.rnd.random() < .5:
                s.add(f'<rect x="{x + 4}" y="{6 + j * 16}" width="{f(s.rnd.uniform(4, 18))}" height="2" fill="{CYAN}" opacity="{f(s.rnd.uniform(.15, .6))}"/>')
    s.glow(180, 96, 130, CYAN, .35)
    for r, w, a in ((80, 2, .3), (64, 6, .5), (48, 3, .8)):
        s.add(f'<circle cx="180" cy="96" r="{r}" fill="none" stroke="{CYAN}" stroke-width="{w}" opacity="{a}" stroke-dasharray="{r * .4} {r * .12}"/>')
    hexes = []
    for q in range(-2, 3):
        for rr in range(-2, 3):
            if abs(q + rr) > 2: continue
            hx, hy = 180 + q * 13 + rr * 6.5, 96 + rr * 11.3
            hexes.append(f'<path d="M{f(hx - 6)} {f(hy)} l3 -5.2 h6 l3 5.2 l-3 5.2 h-6z" fill="{CYAN}" opacity="{f(.3 + .6 * (1 - (abs(q) + abs(rr)) / 4))}"/>')
    s.add(''.join(hexes))
    s.add(f'<circle cx="180" cy="96" r="8" fill="#fff"/>')
    s.add(f'<path d="M150 150 q30 12 60 0" stroke="{CYAN}" stroke-width="2" fill="none" opacity=".7"/>')
    s.person(70, 200, 1.6, '#02050a', CYAN)
    s.person(296, 200, 1.4, '#02050a', CYAN)

@bo
def schlund(s):
    s.space(top='#020208', bottom='#06040f', nebula=[(80, 40, 120, '#3a1a6a', .5), (300, 160, 100, '#1a2a6a', .4)], stars=0)
    for _ in range(90):
        a = s.rnd.uniform(0, 6.28); d = s.rnd.uniform(70, 220)
        x, y = 180 + math.cos(a) * d, 100 + math.sin(a) * d * .7
        l = 900 / d
        s.add(f'<path d="M{f(x)} {f(y)} l{f(-math.sin(a) * l)} {f(math.cos(a) * l * .7)}" stroke="{WHITE}" stroke-width=".8" opacity="{f(s.rnd.uniform(.3, .9))}" stroke-linecap="round"/>')
    s.add(f'<ellipse cx="180" cy="100" rx="150" ry="34" fill="{s.rad([(0, "#fff8e0"), (.35, AMBER), (.7, "#a03a1a"), (1, "#a03a1a", 0)])}" opacity=".9" transform="rotate(-8 180 100)"/>')
    s.add(f'<ellipse cx="180" cy="100" rx="60" ry="56" fill="{s.rad([(0, "#ffd890", 0), (.8, "#ffb24a", 0), (.9, "#ffd890", .9), (1, "#ffb24a", 0)])}"/>')
    s.add(f'<circle cx="180" cy="100" r="48" fill="#000"/>')
    s.add(f'<path d="M30 112 Q180 132 330 84" stroke="#fff0c8" stroke-width="5" fill="none" opacity=".75" filter="url(#b2)"/><path d="M60 110 Q180 126 300 90" stroke="#fff" stroke-width="1.5" fill="none" opacity=".9"/>')
    s.station(320, 170, .5, AMBER)

@bo
def graue_flotte(s):
    s.space(nebula=[(180, 60, 160, '#3a3a4a', .4)], stars=50)
    s.planet(300, 240, 150, ring=True, tilt=-6)
    rnd = s.rnd
    for row in range(7):
        for col in range(14):
            k = .35 + row * .12
            x = 20 + col * 26 + row * 6 + rnd.uniform(-3, 3)
            y = 22 + row * 20 + rnd.uniform(-2, 2)
            if rnd.random() < .2: continue
            c = ['#5a5f68', '#6a7078', '#7a8088', '#8a9098', '#9aa0a8', '#a8aeb6', '#b8bec6'][row]
            s.ship(x, y, k, c, flip=False, kind='grey', engine=CYAN)
    s.add(f'<g transform="translate(180 150)"><path d="M90 0 L30 -30 L-80 -30 L-64 -12 L-100 0 L-64 12 L-80 30 L30 30Z" fill="#c8ced6"/><path d="M30 -30 L46 0 L30 30M-30 -30V30" stroke="#5a5f68" stroke-width="3" fill="none"/>'
          f'<circle cx="62" cy="0" r="6" fill="{RED}"/></g>')
    s.glow(242, 150, 18, RED, .6)
    s.station(40, 176, .45, AMBER)

# ---------------- Funksprüche ----------------
def radio_frame(s, c=CYAN):
    s.add(f'<rect x="0" y="0" width="{s.w}" height="{s.h}" fill="none" stroke="{c}" stroke-width="2" opacity=".35"/>')
    s.add(f'<path d="M8 8 h20 M8 8 v14 M{s.w - 8} {s.h - 8} h-20 M{s.w - 8} {s.h - 8} v-14" stroke="{c}" stroke-width="2"/>')

@ev
def versorgungsschiff(s):
    s.space(nebula=[(80, 60, 90, '#2a4a8a', .4)])
    s.planet(60, 170, 90, ring=False)
    s.station(250, 90, 1.4, AMBER)
    s.ship(190, 110, 1.5, '#c8b890', flip=False, kind='cargo', engine=AMBER)
    radio_frame(s, AMBER)

@ev
def notsignal(s):
    s.space(top='#100408', bottom='#1a0a10', stars=40)
    s.glow(180, 80, 120, RED, .25)
    for r in (20, 40, 60, 80):
        s.add(f'<circle cx="180" cy="80" r="{r}" fill="none" stroke="{RED}" stroke-width="2" opacity="{f(1 - r / 100)}"/>')
    s.beacon(180, 80, RED, 6)
    s.add(f'<text x="18" y="148" font-family="monospace" font-size="12" fill="{RED}" opacity=".85">SOS · SEKTOR 12 · SOS</text>')
    radio_frame(s, RED)

@ev
def sonnensturm(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="{s.lin([(0, "#2a0a04"), (1, "#05030a")], 0, 0, 1, 0)}"/>')
    s.add(f'<circle cx="-40" cy="80" r="120" fill="{s.rad([(0, "#fff6d0"), (.5, AMBER), (1, "#a02a0a", 0)])}"/>')
    for i in range(14):
        y = 10 + i * 11
        s.add(f'<path d="M40 {y} Q{f(160 + s.rnd.uniform(-20, 20))} {f(y + s.rnd.uniform(-20, 20))} 360 {f(y + s.rnd.uniform(-10, 10))}" stroke="{AMBER}" stroke-width="{f(s.rnd.uniform(.5, 2))}" fill="none" opacity=".5"/>')
    s.station(270, 90, 1.2, CYAN)
    s.add(f'<path d="M222 66 a60 40 0 0 0 0 48" stroke="{CYAN}" stroke-width="3" fill="none" opacity=".7"/>')
    radio_frame(s, AMBER)

@ev
def inventur(s):
    s.wall('#2a2a22', '#14140e', 136)
    for x in (16, 110, 204):
        s.add(f'<rect x="{x}" y="14" width="80" height="122" fill="none" stroke="{HULL3}" stroke-width="3"/><path d="M{x} 54 h80 M{x} 94 h80" stroke="{HULL3}" stroke-width="3"/>')
        for y in (54, 94, 134):
            s.crates(x + 4, y, 3, .9)
    s.add(f'<g transform="translate(320 110)"><rect x="-18" y="-26" width="36" height="46" rx="3" fill="#2a3440" stroke="{STEEL}"/><path d="M-12 -18h24M-12 -12h18M-12 -6h22M-12 0h14" stroke="{AMBER}" stroke-width="1.4"/><path d="M-8 8 l4 4 l8 -8" stroke="{GREEN}" stroke-width="2" fill="none"/></g>')
    radio_frame(s, AMBER)

@ev
def funkstille(s):
    s.add(f'<rect width="{s.w}" height="{s.h}" fill="#05080d"/>')
    s.screen(40, 30, 280, 100, '#5a6a7a', 'text')
    s.add(f'<rect x="40" y="30" width="280" height="100" fill="#000" opacity=".6"/>')
    s.add(f'<path d="M50 80 H310" stroke="{CYAN}" stroke-width="1.6" opacity=".8"/>')
    s.add(f'<g transform="translate(180 80)"><circle r="20" fill="#05080d" stroke="{RED}" stroke-width="3"/><path d="M-14 14 L14 -14" stroke="{RED}" stroke-width="3"/><path d="M-6 -6 a8 8 0 0 1 12 0 M-10 -10 a14 14 0 0 1 20 0" stroke="{STEEL}" stroke-width="2" fill="none"/></g>')
    radio_frame(s, STEEL)

@ev
def stromausfall(s):
    ex0, ey0, ex1, ey1 = s.corridor(wall='#2a1416', light=RED, end='#080304', depth=.5)
    s.add(f'<rect width="360" height="160" fill="{RED}" opacity=".12"/>')
    s.add(f'<path d="M180 160 L150 {f(ey1)} H210Z" fill="#fff" opacity=".08"/>')
    s.astronaut(180, 150, 1.2, '#5a4a4a', RED)
    s.add(f'<path d="M188 110 L260 70 L270 96Z" fill="#fff6d0" opacity=".2"/>')
    radio_frame(s, RED)

@ev
def haendlerin(s):
    s.space(nebula=[(260, 50, 100, '#7a3a8a', .45)])
    s.ship(220, 90, 2.4, '#8a6a4a', flip=True, kind='cargo', engine=VIOLET)
    s.add(f'<g transform="translate(70 80)"><rect x="-40" y="-30" width="80" height="60" rx="4" fill="#3a2a1a" stroke="{AMBER}" stroke-width="1.5"/>'
          f'<path d="M-30 -18 Q0 -30 30 -10 M-28 4 q20 -14 50 4 M-20 16 l10 -6 l10 4 l10 -8" stroke="{AMBER}" stroke-width="1.2" fill="none" opacity=".8"/>'
          f'<circle cx="18" cy="-12" r="4" fill="{VIOLET}"/><circle cx="-14" cy="10" r="3" fill="{CYAN}"/></g>')
    radio_frame(s, VIOLET)

@ev
def alarmuebung(s):
    s.wall('#22161a', '#100a0c', 136)
    for x in (60, 180, 300):
        s.beacon(x, 26, RED, 7)
        s.add(f'<path d="M{x} 26 L{x - 60} 140 H{x + 60}Z" fill="{RED}" opacity=".08"/>')
    for x, k in ((90, 1.1), (150, 1.0), (240, 1.2), (290, .9)):
        s.person(x, 136, k, '#0c0608', RED)
    s.add(f'<text x="180" y="80" text-anchor="middle" font-family="monospace" font-size="14" fill="{RED}" opacity=".9">ÜBUNG</text>')
    radio_frame(s, RED)

@ev
def unbekannte_fracht(s):
    s.wall('#1e242c', '#0e1116', 136)
    s.add(f'<rect x="110" y="40" width="140" height="96" fill="#4a5058" stroke="#2a2e34" stroke-width="3"/>')
    for i in range(6):
        s.add(f'<path d="M{122 + i * 22} 44 V132" stroke="#3a3e44" stroke-width="3"/>')
    s.add(f'<path d="M110 136 L250 136" stroke="#e8b830" stroke-width="4"/>')
    s.add(f'<path d="M150 70 l8 22 M160 66 l6 24 M170 68 l4 22" stroke="#d8d0c0" stroke-width="2" opacity=".75"/>')
    s.glow(180, 132, 40, AMBER, .35)
    s.add(f'<rect x="170" y="132" width="20" height="4" fill="{AMBER}"/>')
    s.person(60, 136, 1.2, '#0a0c10', AMBER)
    s.person(300, 136, 1.1, '#0a0c10', CYAN)
    radio_frame(s, AMBER)

@ev
def mikrometeoriten(s):
    s.space(nebula=[(200, 60, 120, '#4a3a2a', .4)], stars=30)
    for _ in range(26):
        x, y = s.rnd.uniform(0, 300), s.rnd.uniform(-20, 120)
        l = s.rnd.uniform(10, 40)
        s.add(f'<path d="M{f(x)} {f(y)} l{f(l)} {f(l * .6)}" stroke="#ffd9a0" stroke-width="{f(s.rnd.uniform(.6, 1.8))}" stroke-linecap="round" opacity=".8"/>')
    s.add(f'<path d="M0 130 L360 110 V160 H0Z" fill="{HULL3}"/><path d="M0 130 L360 110" stroke="{LIGHT}" opacity=".6"/>')
    for x, y in ((80, 126), (200, 118), (290, 114)):
        s.sparks(x, y, 8, AMBER, 14)
    radio_frame(s, AMBER)

@ev
def lied_aus_der_tiefe(s):
    s.space(top='#05030c', bottom='#120a1c', stars=50)
    s.planet(180, 230, 160, ring=True, tilt=-4)
    for i in range(5):
        y = 30 + i * 14
        pts = ' '.join(f'{f(x)},{f(y + math.sin(x / 18 + i) * (6 + i * 2))}' for x in range(0, 361, 6))
        s.add(f'<polyline points="{pts}" fill="none" stroke="{VIOLET}" stroke-width="1.4" opacity="{f(.9 - i * .15)}"/>')
    radio_frame(s, VIOLET)

@ev
def bolzen_jagt(s):
    s.wall('#22201c', '#100e0c', 136)
    s.door(250, 34, 80, 102, HULL3, GREEN, open_=1)
    s.add(f'<g transform="translate(150 130)"><path d="M-30 0 Q-34 -26 -10 -30 Q10 -34 26 -22 Q34 -10 30 0Z" fill="#c87a3a"/>'
          f'<circle cx="28" cy="-30" r="14" fill="#c87a3a"/><path d="M18 -42 l4 -10 l6 8 M32 -42 l6 -10 l2 10" fill="#c87a3a"/>'
          f'<ellipse cx="24" cy="-31" rx="2" ry="3" fill="#1a1a1a"/><ellipse cx="34" cy="-31" rx="2" ry="3" fill="#1a1a1a"/>'
          f'<path d="M-30 -6 q-20 -6 -22 -26" stroke="#c87a3a" stroke-width="6" fill="none" stroke-linecap="round"/>'
          f'<path d="M-20 -22 l8 6 M-4 -28 l4 8 M10 -28 l0 8" stroke="#8a4a1a" stroke-width="3"/></g>')
    s.add(f'<g transform="translate(206 128) rotate(20)"><rect x="-10" y="-4" width="20" height="8" rx="2" fill="{STEEL}"/><circle cx="-10" cy="0" r="5" fill="{LIGHT}"/><circle cx="-10" cy="0" r="2" fill="{HULL}"/></g>')
    radio_frame(s, GREEN)

# ---------------- Titelbild und Hintergrund ----------------
def cover():
    s = Svg(400, 220, 99)
    s.space(nebula=[(90, 60, 140, '#3a1a6a', .55), (320, 40, 110, '#1a3a7a', .5), (200, 200, 120, '#5a2a1a', .35)], stars=110)
    s.planet(290, 250, 170, ring=True, tilt=-10)
    s.station(150, 96, 2.0, AMBER)
    s.beacon(150, 48, RED, 4)
    for r in (30, 52, 74):
        s.add(f'<circle cx="150" cy="48" r="{r}" fill="none" stroke="{RED}" stroke-width="1.4" opacity="{f(.6 - r / 160)}"/>')
    s.ship(330, 60, 1.3, LIGHT, flip=True)
    s.ship(60, 170, .9, STEEL, flip=False, kind='cargo', engine=AMBER)
    s.lens_flare(40, 30, '#ffe0a0', 1.2)
    return s.render()

def background():
    s = Svg(240, 240, 5)
    s.add(f'<rect width="240" height="240" fill="#060a12"/>')
    for i in range(7):
        for j in range(7):
            x, y = i * 40 + (j % 2) * 20, j * 35
            s.add(f'<path d="M{x - 18} {y} l9 -15.6 h18 l9 15.6 l-9 15.6 h-18z" fill="none" stroke="#16243a" stroke-width="1.2"/>')
    for _ in range(40):
        s.add(f'<circle cx="{f(s.rnd.uniform(0, 240))}" cy="{f(s.rnd.uniform(0, 240))}" r=".7" fill="{WHITE}" opacity="{f(s.rnd.uniform(.2, .6))}"/>')
    return s.render(grain=False, vignette=False)

def main():
    only = sys.argv[1:]
    groups = [('sektoren', ADV, AW, AH), ('crew', CH, SQ, SQ), ('eindringlinge', MO, SQ, SQ), ('katastrophen', BO, BW, BH), ('funk', EV, EW, EH)]
    cards = {}
    for folder, table, w, h in groups:
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
        for i, (k, fn) in enumerate(table.items()):
            cards[k] = f'images/{folder}/{k}.svg'
            if only and k not in only and folder not in only: continue
            s = Svg(w, h, seed=i + 11)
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
