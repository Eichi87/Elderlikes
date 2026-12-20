"""SVG-Bausteine für „Funken & Fabelwesen“.

Stil: Nachtblau und Pflaumenviolett, warmes Kerzengold für Menschen und Fenster, Herbstlaub in
Rost und Ocker, Mondsilber für Magie. Die Tierwesen sind rundlich und freundlich-schräg gezeichnet,
die Urgewalten groß und dunkel. Baut auf den Bibliotheken der anderen Pakete auf."""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'nebelpass'))
from fantlib import Svg as _Svg, f, MIST, SNOW  # noqa: F401

NIGHT = '#120e1c'
PLUM = '#2a1d3a'
INDIGO = '#1c2348'
DUSK = '#5a3a5e'
STONE = '#5a5266'
STONE2 = '#7a7088'
SLATE = '#2e3a5c'
GOLD = '#e6b955'
CANDLE = '#ffcf6b'
EMBER = '#e2622b'
MOON = '#f1ecd8'
SILVER = '#d8e4f4'
MAGIC = '#9fd8ff'
FAE = '#c79bff'
RUST = '#b5532a'
OCHRE = '#d08a2c'
LEAF = '#7a8a3a'
MOSS = '#4f6a3a'
BARK = '#3a2a22'
INK = '#08060c'
CREAM = '#f3ead8'
WATER = '#1b3550'
BLOOD = '#9a2a2a'


class Svg(_Svg):
    # ---------- Himmel und Land ----------
    def nightsky(self, top=NIGHT, mid=PLUM, bottom=DUSK, stars=40, y1=None):
        self.add(f'<rect width="{self.w}" height="{self.h}" fill="{self.lin([(0, top), (.55, mid), (1, bottom)])}"/>')
        self.stars(stars, 0, y1 if y1 is not None else self.h * .55)

    def moon(self, x, y, r, c=MOON, crescent=False):
        self.glow(x, y, r * 4, c, .3)
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{c}"/>')
        if crescent:
            self.add(f'<circle cx="{f(x + r * .45)}" cy="{f(y - r * .2)}" r="{f(r * .9)}" fill="{PLUM}" opacity=".92"/>')
        else:
            self.add(f'<circle cx="{f(x - r * .3)}" cy="{f(y - r * .2)}" r="{f(r * .22)}" fill="#000" opacity=".07"/><circle cx="{f(x + r * .3)}" cy="{f(y + r * .3)}" r="{f(r * .15)}" fill="#000" opacity=".07"/>')

    def hills(self, base, color, amp=14, n=4, off=0):
        W = self.w
        d = f'M0 {f(base)}'
        for i in range(n):
            x0 = W * i / n; x1 = W * (i + 1) / n
            d += f' Q{f((x0 + x1) / 2 + off)} {f(base - amp * self.rnd.uniform(.6, 1.4))} {f(x1)} {f(base + self.rnd.uniform(-3, 3))}'
        self.add(f'<path d="{d} L{W} {self.h} L0 {self.h}Z" fill="{color}"/>')

    def tree(self, x, base, h, c=RUST, trunk=BARK, round_=True):
        w = h * .55
        self.add(f'<path d="M{f(x - 2)} {f(base)} L{f(x - 1)} {f(base - h * .55)} L{f(x + 1)} {f(base - h * .55)} L{f(x + 2)} {f(base)}Z" fill="{trunk}"/>')
        if round_:
            for (dx, dy, r) in ((0, -.72, .34), (-.22, -.55, .26), (.22, -.55, .26), (0, -.48, .26)):
                self.add(f'<circle cx="{f(x + dx * h)}" cy="{f(base + dy * h)}" r="{f(r * h)}" fill="{c}"/>')
            self.add(f'<circle cx="{f(x - .08 * h)}" cy="{f(base - .78 * h)}" r="{f(.14 * h)}" fill="#fff" opacity=".08"/>')
        else:
            self.add(f'<path d="M{f(x)} {f(base - h)} L{f(x + w / 2)} {f(base - h * .25)} L{f(x - w / 2)} {f(base - h * .25)}Z" fill="{c}"/>')

    def forest(self, base, n=12, x0=0, x1=None, hmin=26, hmax=50, colors=(RUST, OCHRE, '#8a3a24', LEAF), dark=0.0):
        x1 = self.w if x1 is None else x1
        for _ in range(n):
            c = self.rnd.choice(colors)
            self.tree(self.rnd.uniform(x0, x1), base + self.rnd.uniform(-2, 4), self.rnd.uniform(hmin, hmax), c)
        if dark:
            self.add(f'<rect y="{f(base - hmax)}" width="{self.w}" height="{f(hmax + 10)}" fill="{NIGHT}" opacity="{dark}"/>')

    def lake(self, y, c1=WATER, c2='#0a1424', moon_x=None):
        self.add(f'<rect y="{f(y)}" width="{self.w}" height="{f(self.h - y)}" fill="{self.lin([(0, c1), (1, c2)])}"/>')
        for i in range(10):
            yy = y + 4 + i * (self.h - y) / 10
            x = self.rnd.uniform(0, self.w - 60)
            self.add(f'<path d="M{f(x)} {f(yy)} h{f(self.rnd.uniform(20, 60))}" stroke="{SILVER}" stroke-width=".8" opacity=".25"/>')
        if moon_x is not None:
            for i in range(6):
                yy = y + 3 + i * 5
                self.add(f'<path d="M{f(moon_x - 14 + i)} {f(yy)} h{f(28 - 2 * i)}" stroke="{MOON}" stroke-width="1.4" opacity="{f(.6 - i * .08)}"/>')

    def sparkles(self, n, x0, y0, x1, y1, c=MAGIC, size=(1.2, 3.2)):
        for _ in range(n):
            x, y = self.rnd.uniform(x0, x1), self.rnd.uniform(y0, y1)
            r = self.rnd.uniform(*size)
            self.add(f'<path d="M{f(x)} {f(y - r)} Q{f(x)} {f(y)} {f(x + r)} {f(y)} Q{f(x)} {f(y)} {f(x)} {f(y + r)} Q{f(x)} {f(y)} {f(x - r)} {f(y)} Q{f(x)} {f(y)} {f(x)} {f(y - r)}Z" fill="{c}" opacity="{f(self.rnd.uniform(.5, 1))}"/>')

    # ---------- Bauten ----------
    def spire(self, x, base, w, h, c=STONE, roof=SLATE, lit=2, flag=None):
        self.add(f'<rect x="{f(x - w / 2)}" y="{f(base - h)}" width="{f(w)}" height="{f(h)}" fill="{c}"/>')
        self.add(f'<rect x="{f(x + w * .15)}" y="{f(base - h)}" width="{f(w * .35)}" height="{f(h)}" fill="#000" opacity=".22"/>')
        rh = w * 1.6
        self.add(f'<path d="M{f(x - w / 2 - 3)} {f(base - h)} Q{f(x - w * .2)} {f(base - h - rh * .5)} {f(x)} {f(base - h - rh)} Q{f(x + w * .2)} {f(base - h - rh * .5)} {f(x + w / 2 + 3)} {f(base - h)}Z" fill="{roof}"/>')
        self.add(f'<path d="M{f(x)} {f(base - h - rh)} Q{f(x + w * .2)} {f(base - h - rh * .5)} {f(x + w / 2 + 3)} {f(base - h)}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="{f(w * .35)}"/>')
        if flag:
            self.add(f'<path d="M{f(x)} {f(base - h - rh)} v-7" stroke="{INK}" stroke-width=".8"/><path d="M{f(x)} {f(base - h - rh - 7)} q4 1 8 0 l-2 2 l2 2 q-4 1 -8 0z" fill="{flag}"/>')
        for j in range(lit):
            wy = base - h * (.3 + j * .32)
            self.add(f'<path d="M{f(x - w * .14)} {f(wy + w * .3)} v{f(-w * .2)} a{f(w * .14)} {f(w * .14)} 0 0 1 {f(w * .28)} 0 v{f(w * .2)}z" fill="{CANDLE}"/>')
            self.glow(x, wy + w * .15, w * .6, CANDLE, .35)

    def academy(self, x, base, k=1.0, c=STONE, roof=SLATE, lit=True):
        """Akademie Hohenquell: Hauptbau mit Saalfenstern, Uhrturm, mehreren Spitztürmen."""
        K = lambda v: v * k
        L = 2 if lit else 0
        self.spire(x - K(78), base, K(16), K(58), c, roof, L, OCHRE)
        self.spire(x + K(86), base, K(14), K(48), c, roof, L)
        self.add(f'<rect x="{f(x - K(70))}" y="{f(base - K(36))}" width="{f(K(150))}" height="{f(K(36))}" fill="{c}"/>')
        self.add(f'<path d="M{f(x - K(74))} {f(base - K(36))} L{f(x - K(40))} {f(base - K(58))} L{f(x + K(40))} {f(base - K(58))} L{f(x + K(84))} {f(base - K(36))}Z" fill="{roof}"/>')
        if lit:
            for i in range(7):
                wx = x - K(58) + i * K(20)
                self.add(f'<path d="M{f(wx)} {f(base - K(10))} v{f(-K(12))} a{f(K(4))} {f(K(4))} 0 0 1 {f(K(8))} 0 v{f(K(12))}z" fill="{CANDLE}" opacity=".9"/>')
            self.glow(x, base - K(18), K(80), CANDLE, .18)
        # Uhrturm
        self.add(f'<rect x="{f(x - K(13))}" y="{f(base - K(92))}" width="{f(K(26))}" height="{f(K(92))}" fill="{c}"/><rect x="{f(x + K(3))}" y="{f(base - K(92))}" width="{f(K(10))}" height="{f(K(92))}" fill="#000" opacity=".2"/>')
        self.add(f'<circle cx="{f(x)}" cy="{f(base - K(74))}" r="{f(K(8))}" fill="{CREAM}"/><path d="M{f(x)} {f(base - K(74))} v{f(-K(6))} M{f(x)} {f(base - K(74))} l{f(K(4))} {f(K(2))}" stroke="{INK}" stroke-width="{f(K(1.2))}"/>')
        self.add(f'<path d="M{f(x - K(16))} {f(base - K(92))} L{f(x)} {f(base - K(128))} L{f(x + K(16))} {f(base - K(92))}Z" fill="{roof}"/>')
        self.spire(x + K(40), base - K(36), K(12), K(36), c, roof, 1 if lit else 0, RUST)
        self.add(f'<path d="M{f(x - K(9))} {f(base)} v{f(-K(14))} a{f(K(9))} {f(K(9))} 0 0 1 {f(K(18))} 0 v{f(K(14))}z" fill="{INK}"/>')

    def bookshelf(self, x, y, w, h, rows=4):
        self.add(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="#3a2418"/>')
        rh = h / rows
        cols = ['#7a2a24', '#2a4a6a', '#5a6a2a', '#8a6a2a', '#4a2a5a', '#2a5a4a', '#a0522d']
        for r in range(rows):
            yy = y + r * rh
            xx = x + 3
            while xx < x + w - 5:
                bw = self.rnd.uniform(3, 6); bh = rh * self.rnd.uniform(.6, .88)
                tilt = self.rnd.random() < .08
                c = self.rnd.choice(cols)
                tr = f' transform="rotate(-12 {f(xx)} {f(yy + rh - 2)})"' if tilt else ''
                self.add(f'<rect x="{f(xx)}" y="{f(yy + rh - 2 - bh)}" width="{f(bw)}" height="{f(bh)}" fill="{c}"{tr}/>')
                if self.rnd.random() < .4:
                    self.add(f'<path d="M{f(xx)} {f(yy + rh - 2 - bh * .7)} h{f(bw)}" stroke="{GOLD}" stroke-width=".6" opacity=".7"/>')
                xx += bw + .6
            self.add(f'<rect x="{f(x)}" y="{f(yy + rh - 2)}" width="{f(w)}" height="3" fill="#24160e"/>')

    def candle(self, x, y, k=1.0):
        self.glow(x, y - 5 * k, 24 * k, CANDLE, .45)
        self.add(f'<rect x="{f(x - 2.4 * k)}" y="{f(y)}" width="{f(4.8 * k)}" height="{f(12 * k)}" fill="{CREAM}"/>'
                 f'<path d="M{f(x)} {f(y - 8 * k)} q{f(3 * k)} {f(4 * k)} {f(1.5 * k)} {f(7 * k)} q{f(-1.5 * k)} {f(1 * k)} {f(-3 * k)} 0 q{f(-1.5 * k)} {f(-3 * k)} {f(1.5 * k)} {f(-7 * k)}z" fill="{CANDLE}"/>')

    def interior(self, c1='#3a2a3a', c2='#1a121c', floor=None, window=True):
        """Gewölbter Steinsaal mit Spitzbogenfenster."""
        W, H = self.w, self.h
        fy = self.stonewall(c1=c1, c2=c2, floor=floor)
        if window:
            wx = W / 2 - 22
            d = self.arch(wx, 10, 44, fy - 30, fill=self.lin([(0, INDIGO), (1, PLUM)]), frame=STONE2)
            self.add(f'<path d="M{f(wx + 22)} 10 V{f(fy - 20)} M{f(wx)} {f(fy * .5)} H{f(wx + 44)}" stroke="{STONE2}" stroke-width="2.5"/>')
            self.add(f'<circle cx="{f(wx + 30)}" cy="30" r="5" fill="{MOON}" opacity=".9"/>')
        return fy

    # ---------- Figuren ----------
    def robed(self, x, base, k=1.0, c='#2a2440', hat=True, trim=GOLD, wand=False, staff=False, glow=MAGIC, skin='#e0b090'):
        g = (f'<path d="M-14 0 Q-12 -28 -8 -38 Q0 -44 8 -38 Q12 -28 14 0Z" fill="{c}"/>'
             f'<path d="M-14 0 Q-12 -28 -8 -38" stroke="{trim}" stroke-width="1.2" fill="none" opacity=".8"/>'
             f'<circle cx="0" cy="-45" r="6.5" fill="{skin}"/>')
        if hat:
            g += f'<path d="M-11 -48 Q0 -52 11 -48 L6 -50 Q2 -62 -2 -72 Q-4 -60 -6 -50Z" fill="{c}"/><path d="M-11 -48 Q0 -52 11 -48" stroke="{trim}" stroke-width="1.5" fill="none"/>'
        if wand:
            g += f'<path d="M10 -26 L24 -40" stroke="#5a3a22" stroke-width="1.6" stroke-linecap="round"/>'
        if staff:
            g += f'<path d="M14 0 L17 -64" stroke="#5a3a22" stroke-width="2.4"/>'
        self.add(f'<g transform="translate({f(x)} {f(base)}) scale({f(k)})">{g}</g>')
        if wand:
            self.glow(x + 24 * k, base - 40 * k, 10 * k, glow, .8)
            self.sparkles(4, x + 18 * k, base - 48 * k, x + 32 * k, base - 34 * k, glow, (1, 2.4))
        if staff:
            self.glow(x + 17 * k, base - 66 * k, 12 * k, glow, .8)

    # ---------- Tierwesen ----------
    def g(self, x, y, k, body, flip=False):
        sx = -k if flip else k
        self.add(f'<g transform="translate({f(x)} {f(y)}) scale({f(sx)} {f(k)})">{body}</g>')

    def wolpertinger(self, x, y, k=1.0, flip=False):
        b = ('<path d="M-22 6 Q-26 -14 -6 -18 Q10 -20 16 -8 Q22 4 14 12 Q0 18 -16 14Z" fill="#9a7a5a"/>'
             '<path d="M-22 6 Q-24 -8 -14 -14" stroke="#c8a880" stroke-width="2" fill="none"/>'
             '<ellipse cx="-24" cy="2" rx="5" ry="4" fill="#f0e6d6"/>'
             # Flügel
             '<path d="M-6 -12 Q-20 -34 -34 -30 Q-26 -24 -30 -18 Q-20 -20 -20 -12 Q-14 -16 -6 -12Z" fill="#5a6a4a"/>'
             '<path d="M-10 -14 Q-20 -28 -30 -26" stroke="#8a9a6a" stroke-width="1" fill="none"/>'
             # Kopf
             '<ellipse cx="18" cy="-14" rx="10" ry="8.5" fill="#a8865e"/>'
             '<path d="M12 -20 Q8 -40 13 -42 Q17 -36 17 -21Z" fill="#a8865e"/><path d="M13 -22 Q11 -34 13 -38" stroke="#e8b0a0" stroke-width="2" fill="none"/>'
             # Geweih
             '<path d="M20 -21 Q22 -32 30 -36 M24 -29 Q30 -30 32 -28 M26 -33 Q24 -40 26 -44" stroke="#d8c6a0" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
             # Schnabel/Gesicht
             '<circle cx="21" cy="-15" r="2.2" fill="#140c08"/><circle cx="21.7" cy="-15.8" r=".7" fill="#fff"/>'
             '<path d="M27 -12 l6 1.5 l-6 2z" fill="#e0a040"/>'
             '<path d="M-10 13 v6 M4 14 v6" stroke="#6a4a32" stroke-width="3" stroke-linecap="round"/>')
        self.g(x, y, k, b, flip)

    def griffin(self, x, y, k=1.0, flip=False, c='#c99a4a', wing='#8a6a3a', head='#f0e6d0'):
        b = (f'<path d="M-40 6 Q-44 -8 -30 -14 Q-10 -20 10 -16 Q22 -14 24 0 Q20 12 4 14 Q-20 18 -40 6Z" fill="{c}"/>'
             f'<path d="M-40 4 Q-58 -6 -62 8 Q-56 4 -52 10" stroke="{c}" stroke-width="3" fill="none"/><path d="M-62 8 l-4 6 l6 -2z" fill="{wing}"/>'
             f'<path d="M-24 12 v18 M-14 12 v18" stroke="{c}" stroke-width="5" stroke-linecap="round"/>'
             f'<path d="M12 10 v16 l4 2 M2 12 v16 l4 2" stroke="#d8a840" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
             # Flügel
             f'<path d="M-14 -14 Q-30 -56 -6 -70 Q-8 -56 4 -60 Q0 -48 12 -50 Q4 -36 14 -34 Q2 -22 -2 -14Z" fill="{wing}"/>'
             f'<path d="M-10 -20 Q-20 -48 -6 -64 M-6 -22 Q-8 -40 4 -54 M-2 -20 Q2 -32 12 -44" stroke="#000" stroke-opacity=".25" stroke-width="1.2" fill="none"/>'
             # Kopf
             f'<path d="M16 -14 Q14 -32 28 -34 Q40 -34 42 -24 L52 -20 Q46 -14 38 -16 Q34 -6 24 -4Z" fill="{head}"/>'
             f'<path d="M42 -24 L54 -19 Q48 -12 40 -16Z" fill="#e0a030"/>'
             f'<circle cx="34" cy="-25" r="2.6" fill="#1a1008"/><circle cx="34.8" cy="-26" r=".8" fill="#fff"/>'
             f'<path d="M22 -32 l-6 -8 l10 4z" fill="{head}"/>')
        self.g(x, y, k, b, flip)

    def tatzelwurm(self, x, y, k=1.0, flip=False, c='#6a7a4a'):
        b = (f'<path d="M-60 10 Q-50 -6 -30 2 Q-14 10 0 0 Q12 -10 22 -4" stroke="{c}" stroke-width="18" fill="none" stroke-linecap="round"/>'
             f'<path d="M-60 10 Q-50 -6 -30 2 Q-14 10 0 0 Q12 -10 22 -4" stroke="#a8b878" stroke-width="5" fill="none" stroke-dasharray="3 5" opacity=".6"/>'
             f'<path d="M-66 14 q-10 4 -14 -4" stroke="{c}" stroke-width="6" fill="none" stroke-linecap="round"/>'
             f'<path d="M14 2 v14 l-3 3 M14 16 l3 3 M24 0 v14 l-3 3 M24 14 l3 3" stroke="{c}" stroke-width="4" fill="none" stroke-linecap="round"/>'
             # Katzenkopf
             f'<circle cx="34" cy="-10" r="14" fill="{c}"/><path d="M24 -20 l-2 -12 l10 6z M42 -22 l6 -10 l0 12z" fill="{c}"/>'
             f'<path d="M25 -21 l-1 -7 l5 4z M42 -22 l4 -6 v7z" fill="#e8a0a0" opacity=".6"/>'
             f'<ellipse cx="29" cy="-12" rx="3" ry="3.6" fill="#f4d040"/><ellipse cx="39" cy="-12" rx="3" ry="3.6" fill="#f4d040"/>'
             f'<path d="M29 -15 v6 M39 -15 v6" stroke="#000" stroke-width="1.4"/>'
             f'<path d="M31 -4 q3 2 6 0 M34 -5 v-2" stroke="#2a2a1a" stroke-width="1.2" fill="none"/>'
             f'<path d="M20 -6 h-10 M20 -3 h-9 M48 -6 h10 M48 -3 h9" stroke="#d8d8c0" stroke-width=".7"/>')
        self.g(x, y, k, b, flip)

    def elwetritsch(self, x, y, k=1.0, flip=False):
        b = ('<ellipse cx="0" cy="0" rx="14" ry="11" fill="#c86a3a"/>'
             '<path d="M-6 -4 q4 3 0 6 q4 3 0 6 M2 -6 q4 3 0 6 q4 3 0 6" stroke="#8a3a1a" stroke-width="1.2" fill="none"/>'
             '<path d="M-14 -2 q-10 -6 -12 4 q6 -2 10 2" fill="#3a6a5a"/>'
             '<circle cx="12" cy="-10" r="7" fill="#d87a4a"/>'
             '<path d="M12 -16 q-2 -8 2 -12 M14 -20 q4 -2 6 0 M10 -18 q-6 -4 -6 -8" stroke="#e8d8b0" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
             '<circle cx="14" cy="-11" r="1.8" fill="#140c08"/><path d="M18 -9 l7 1 l-6 2z" fill="#f0c040"/>'
             '<path d="M-4 10 l-2 8 l-3 1 M4 10 l1 8 l3 1" stroke="#e0a040" stroke-width="1.6" fill="none"/>')
        self.g(x, y, k, b, flip)

    def irrlicht(self, x, y, k=1.0, c='#b8ff9a'):
        self.glow(x, y, 30 * k, c, .6)
        self.add(f'<path d="M{f(x)} {f(y - 12 * k)} q{f(8 * k)} {f(8 * k)} {f(6 * k)} {f(14 * k)} q{f(-6 * k)} {f(6 * k)} {f(-12 * k)} 0 q{f(-2 * k)} {f(-6 * k)} {f(6 * k)} {f(-14 * k)}z" fill="{c}" opacity=".9"/>'
                 f'<circle cx="{f(x - 2.4 * k)}" cy="{f(y)}" r="{f(1.3 * k)}" fill="#1a3a1a"/><circle cx="{f(x + 2.4 * k)}" cy="{f(y)}" r="{f(1.3 * k)}" fill="#1a3a1a"/>')

    def kobold(self, x, y, k=1.0, flip=False, c='#7a8a4a', cap='#a8322a'):
        b = (f'<path d="M-12 22 Q-14 4 -8 -2 H8 Q14 4 12 22Z" fill="#6a4a2a"/>'
             f'<path d="M-12 22 v6 h8 v-6 M4 22 v6 h8 v-6" fill="#3a2a1a"/>'
             f'<circle cx="0" cy="-12" r="12" fill="{c}"/>'
             f'<path d="M-12 -14 l-12 -6 l12 -2z M12 -14 l12 -6 l-12 -2z" fill="{c}"/>'
             f'<path d="M-12 -18 Q0 -24 12 -18 Q6 -36 -6 -40 Q-4 -30 -12 -18Z" fill="{cap}"/>'
             f'<ellipse cx="-4.5" cy="-13" rx="2.6" ry="3" fill="#fffbe0"/><ellipse cx="4.5" cy="-13" rx="2.6" ry="3" fill="#fffbe0"/>'
             f'<circle cx="-4" cy="-12.5" r="1.4" fill="#000"/><circle cx="5" cy="-12.5" r="1.4" fill="#000"/>'
             f'<path d="M0 -9 q2 3 0 4" stroke="#3a4a1a" stroke-width="1.2" fill="none"/><path d="M-6 -4 q6 4 12 0" stroke="#2a1a0a" stroke-width="1.4" fill="none"/>'
             f'<path d="M-12 4 l-8 8 M12 4 l8 -6" stroke="{c}" stroke-width="3.5" stroke-linecap="round"/>')
        self.g(x, y, k, b, flip)

    def raven(self, x, y, k=1.0, flip=False, c='#16121e', eye='#ffcf3a'):
        b = (f'<path d="M-30 10 Q-20 -14 4 -16 Q20 -16 22 -4 Q20 8 6 12 Q-14 18 -30 10Z" fill="{c}"/>'
             f'<path d="M-30 10 L-48 16 L-44 8 L-50 4 L-30 4Z" fill="{c}"/>'
             f'<path d="M-14 -8 Q-34 -40 -10 -50 Q-12 -36 0 -40 Q-4 -28 8 -28 Q0 -18 -4 -10Z" fill="{c}"/>'
             f'<path d="M-12 -14 Q-24 -36 -10 -46 M-6 -14 Q-8 -28 2 -36" stroke="#3a3450" stroke-width="1.2" fill="none"/>'
             f'<circle cx="16" cy="-12" r="11" fill="{c}"/><path d="M24 -14 L40 -8 L24 -4Z" fill="#2a2430"/>'
             f'<circle cx="18" cy="-14" r="3" fill="{eye}"/><circle cx="18.5" cy="-14" r="1.2" fill="#000"/>'
             f'<path d="M-4 14 l-2 10 M4 12 l2 10" stroke="#2a2430" stroke-width="2.4"/>')
        self.g(x, y, k, b, flip)
        self.glow(x + (18 if not flip else -18) * k, y - 14 * k, 8 * k, eye, .6)

    def salamander(self, x, y, k=1.0, flip=False):
        b = ('<path d="M-40 6 Q-28 -6 -10 0 Q8 6 24 -2" stroke="#ff9a4a" stroke-opacity=".5" stroke-width="15" fill="none" stroke-linecap="round"/>'
             '<path d="M-40 6 Q-28 -6 -10 0 Q8 6 24 -2" stroke="#1a1410" stroke-width="12" fill="none" stroke-linecap="round"/>'
             '<ellipse cx="30" cy="-4" rx="11.5" ry="8.5" fill="#ff9a4a" opacity=".5"/>'
             '<path d="M-44 8 q-12 4 -16 -4" stroke="#1a1410" stroke-width="5" fill="none" stroke-linecap="round"/>'
             '<circle cx="-30" cy="0" r="3.2" fill="#f4c020"/><circle cx="-16" cy="2" r="3.6" fill="#f4c020"/><circle cx="-2" cy="4" r="3" fill="#f4c020"/><circle cx="12" cy="1" r="3.4" fill="#f4c020"/>'
             '<ellipse cx="30" cy="-4" rx="10" ry="7" fill="#1a1410"/><circle cx="32" cy="-8" r="2.4" fill="#f4c020"/><circle cx="32.5" cy="-8" r="1" fill="#000"/>'
             '<path d="M-24 4 l-6 10 M-24 4 l6 10 M10 2 l-6 10 M10 2 l6 10" stroke="#1a1410" stroke-width="3" stroke-linecap="round"/>')
        self.g(x, y, k, b, flip)
        self.glow(x, y, 50 * k, EMBER, .35)

    def butterfly(self, x, y, k=1.0, c='#ff8a3a', rot=0):
        self.glow(x, y, 10 * k, c, .5)
        self.add(f'<g transform="translate({f(x)} {f(y)}) rotate({rot}) scale({f(k)})"><path d="M0 0 Q-8 -12 -12 -4 Q-10 2 0 0 Q-8 6 -6 10 Q0 8 0 0 Q8 6 6 10 Q0 8 0 0 Q10 2 12 -4 Q8 -12 0 0Z" fill="{c}"/>'
                 f'<path d="M0 -4 v8" stroke="#3a1a0a" stroke-width="1.2"/><circle cx="-6" cy="-3" r="1.5" fill="#ffe0a0"/><circle cx="6" cy="-3" r="1.5" fill="#ffe0a0"/></g>')

    def hound(self, x, y, k=1.0, flip=False, c='#262438', eye='#bfe8ff', rim='#7a8ac8'):
        b = (f'<path stroke="{rim}" stroke-width="1.6" stroke-opacity=".7" d="M-50 4 Q-44 -14 -20 -14 L16 -16 Q30 -18 36 -28 L42 -40 L44 -26 L50 -36 L50 -20 Q58 -14 64 -10 L60 -4 Q50 -2 44 -6 L30 4 Q28 16 30 28 H24 L18 10 L-24 10 L-32 28 H-38 L-36 8 Q-48 10 -60 0Z" fill="{c}"/>'
                 f'<path d="M-60 0 Q-70 -14 -80 -20" stroke="{c}" stroke-width="4" fill="none" stroke-linecap="round"/>'
                 f'<path d="M-40 -6 Q-10 -12 20 -10 M-30 0 Q0 -4 24 -2" stroke="{rim}" stroke-width="1" fill="none" opacity=".35"/>'
                 f'<path d="M58 -8 l4 3 M54 -6 l2 4" stroke="#e8eef8" stroke-width="1.4"/>'
                 f'<circle cx="48" cy="-18" r="2.6" fill="{eye}"/>')
        self.g(x, y, k, b, flip)
        self.glow(x + (48 if not flip else -48) * k, y - 18 * k, 9 * k, eye, .8)

    def wyrm(self, x, y, k=1.0, flip=False, c='#2e5a4a', belly='#c8b878'):
        """Lindwurm: Schlangenleib, zwei Vorderbeine, Kamm."""
        b = (f'<path d="M-90 30 Q-60 -10 -30 20 Q0 50 20 10 Q34 -18 52 -24" stroke="{c}" stroke-width="22" fill="none" stroke-linecap="round"/>'
             f'<path d="M-90 30 Q-60 -10 -30 20 Q0 50 20 10 Q34 -18 52 -24" stroke="{belly}" stroke-width="6" fill="none" transform="translate(0 6)" opacity=".7"/>'
             f'<path d="M-80 18 l4 -10 l4 8 M-64 6 l4 -10 l4 8 M-44 8 l4 -10 l4 8 M0 30 l6 -8 l2 10 M16 14 l6 -8 l2 10 M30 -6 l6 -8 l2 10" stroke="{c}" stroke-width="3" fill="none"/>'
             f'<path d="M14 18 l-6 18 l-6 2 M14 18 l2 18 l5 2" stroke="{c}" stroke-width="6" fill="none" stroke-linecap="round"/>'
             f'<path d="M44 -30 Q60 -44 78 -34 L90 -28 Q84 -18 70 -18 Q58 -12 50 -16Z" fill="{c}"/>'
             f'<path d="M70 -20 L90 -26 M74 -18 l2 4 M80 -20 l2 4" stroke="#f0e6d0" stroke-width="1.4"/>'
             f'<path d="M56 -38 l-10 -14 l14 6 M64 -40 l-2 -16 l8 12" fill="{c}" stroke="{c}" stroke-width="2"/>'
             f'<circle cx="68" cy="-30" r="3" fill="#f4d040"/><path d="M68 -33 v6" stroke="#000" stroke-width="1.2"/>')
        self.g(x, y, k, b, flip)

    def unicorn_foal(self, x, y, k=1.0, flip=False):
        b = ('<path d="M-24 0 Q-24 -14 -8 -14 H10 Q20 -14 20 -2 Q18 8 6 8 H-14 Q-24 8 -24 0Z" fill="#f4f0ea"/>'
             '<path d="M-18 6 v20 M-10 6 v20 M4 6 v20 M12 6 v20" stroke="#f4f0ea" stroke-width="4" stroke-linecap="round"/>'
             '<path d="M-18 24 v3 M-10 24 v3 M4 24 v3 M12 24 v3" stroke="#c8b8a0" stroke-width="4"/>'
             '<path d="M14 -10 Q18 -28 28 -30 Q36 -28 34 -20 Q30 -16 24 -14 L18 -4Z" fill="#f4f0ea"/>'
             '<path d="M28 -30 L34 -44 L31 -29Z" fill="#e6c870"/>'
             '<path d="M14 -12 Q10 -26 20 -30 Q16 -20 18 -12Z" fill="#c8a8e8"/><path d="M-24 -6 q-10 4 -8 14" stroke="#c8a8e8" stroke-width="4" fill="none" stroke-linecap="round"/>'
             '<circle cx="28" cy="-23" r="1.8" fill="#2a1a3a"/>')
        self.g(x, y, k, b, flip)

    def nixie(self, x, y, k=1.0, flip=False):
        """Nöck: grünhäutiger Wassergeist mit Geige."""
        b = ('<path d="M-16 40 Q-18 0 -10 -10 H10 Q18 0 16 40Z" fill="#2e5a5a"/>'
             '<circle cx="0" cy="-20" r="12" fill="#7ab0a0"/>'
             '<path d="M-14 -22 Q-16 -40 0 -36 Q14 -40 14 -22 Q22 -10 14 6 Q12 -14 6 -28 Q0 -22 -6 -28 Q-12 -14 -14 6 Q-22 -10 -14 -22Z" fill="#2a4a3a"/>'
             '<circle cx="-4" cy="-20" r="2" fill="#e8ffd8"/><circle cx="5" cy="-20" r="2" fill="#e8ffd8"/>'
             '<path d="M-5 -12 q5 3 10 0" stroke="#1a3a2a" stroke-width="1.4" fill="none"/><path d="M-3 -11 v2 M3 -11 v2" stroke="#d8ffc0" stroke-width="1"/>'
             '<g transform="rotate(-30 12 4)"><ellipse cx="14" cy="4" rx="6" ry="9" fill="#a8622a"/><path d="M14 -5 v-14" stroke="#5a3218" stroke-width="2.4"/></g>'
             '<path d="M-14 -2 L26 -14" stroke="#d8c8a0" stroke-width="1"/>')
        self.g(x, y, k, b, flip)

    def wichtel(self, x, y, k=1.0, flip=False):
        b = ('<path d="M-6 22 L-4 0 L4 0 L6 22 M-4 22 l-6 4 M4 22 l6 4" stroke="#5a3a22" stroke-width="3" fill="none"/>'
             '<path d="M-8 4 Q-10 -20 0 -24 Q10 -20 8 4Z" fill="#4a3222"/>'
             '<path d="M-10 -14 q-10 -10 -16 -6 M10 -14 q10 -12 18 -8" stroke="#4a3222" stroke-width="2.4" fill="none"/>'
             '<path d="M-4 -24 q-4 -12 4 -18 q2 8 6 6 q0 8 -4 12z" fill="#3a6a2a"/>'
             '<circle cx="-3" cy="-14" r="1.6" fill="#c8ff6a"/><circle cx="3" cy="-14" r="1.6" fill="#c8ff6a"/>'
             '<circle cx="-14" cy="-22" r="2" fill="#5a1a3a"/><circle cx="20" cy="-22" r="2" fill="#5a1a3a"/>')
        self.g(x, y, k, b, flip)
        self.glow(x, y - 14 * k, 8 * k, '#c8ff6a', .5)
