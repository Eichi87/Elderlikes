"""SVG-Bausteine für „Die Feste am Nebelpass“.

Stil: Scherenschnitt-Landschaften in kühlem Nebelgrün und Schiefergrau, warmes Fackellicht
für Menschen und Feste, Silber/Mondlicht für Magie. Basis-Klasse aus der Sci-Fi-Bibliothek."""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'sterne-sirenen'))
from artlib import Svg as _Svg, f

NIGHT = '#0b1214'
SLATE = '#26302f'
STONE = '#4a524c'
STONE2 = '#6b726a'
MIST = '#a9bcb2'
MOSS = '#5f7d55'
TORCH = '#ffb347'
EMBER = '#e2622b'
MOON = '#e9eedc'
SILVER = '#cfe3ee'
BLOOD = '#a3322a'
GOLD = '#d9a83a'
INK = '#050807'
SNOW = '#e8eee8'


class Svg(_Svg):
    def sky(self, top='#0c1618', mid='#1c2d2c', bottom='#4a5f58'):
        self.add(f'<rect width="{self.w}" height="{self.h}" fill="{self.lin([(0, top), (.6, mid), (1, bottom)])}"/>')

    def moon_(self, x, y, r, c=MOON):
        self.glow(x, y, r * 4, c, .35)
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{c}"/><circle cx="{f(x + r * .3)}" cy="{f(y - r * .2)}" r="{f(r * .25)}" fill="#000" opacity=".08"/>')

    def mountains(self, base, peaks=5, color='#1d2a29', snow=True, jag=1.0, seed_off=0, hmax=None):
        W = self.w
        r = self.rnd
        hmax = hmax or self.h * .55
        pts = [(0, base)]
        n = peaks * 2
        for i in range(1, n + 1):
            x = W * i / n + r.uniform(-W / n * .3, W / n * .3)
            y = base - (r.uniform(hmax * .45, hmax) if i % 2 else r.uniform(hmax * .1, hmax * .4)) * jag
            pts.append((x, y))
        pts.append((W, base))
        d = 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in pts) + f' L{W} {self.h} L0 {self.h}Z'
        self.add(f'<path d="{d}" fill="{color}"/>')
        ridge = 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in pts)
        self.add(f'<path d="{ridge}" fill="none" stroke="{MIST}" stroke-width="1" opacity=".35"/>')
        if snow:
            for i in range(1, len(pts) - 1):
                x, y = pts[i]
                if y < pts[i - 1][1] and y < pts[i + 1][1]:
                    lx = x + (pts[i - 1][0] - x) * .25; ly = y + (pts[i - 1][1] - y) * .25
                    rx = x + (pts[i + 1][0] - x) * .25; ry = y + (pts[i + 1][1] - y) * .25
                    self.add(f'<path d="M{f(lx)} {f(ly)} L{f(x)} {f(y)} L{f(rx)} {f(ry)} L{f((x + rx) / 2)} {f(ry - 3)} L{f(x)} {f(ly + 4)}Z" fill="{SNOW}" opacity=".75"/>')
        return pts

    def mist(self, y, a=.25, n=5, h=16, c=MIST):
        for i in range(n):
            x = self.rnd.uniform(-40, self.w)
            w = self.rnd.uniform(self.w * .4, self.w * .9)
            self.add(f'<ellipse cx="{f(x + w / 2)}" cy="{f(y + self.rnd.uniform(-h, h))}" rx="{f(w / 2)}" ry="{f(h)}" fill="{c}" opacity="{f(a)}" filter="url(#b12)"/>')

    def pines(self, base, n=10, x0=0, x1=None, hmin=18, hmax=40, c='#0d1816'):
        x1 = self.w if x1 is None else x1
        for _ in range(n):
            x = self.rnd.uniform(x0, x1); h = self.rnd.uniform(hmin, hmax); w = h * .35
            self.add(f'<path d="M{f(x)} {f(base - h)} L{f(x + w)} {f(base)} L{f(x - w)} {f(base)}Z" fill="{c}"/>')

    def tower(self, x, base, w, h, roof=True, c=STONE, lit=True, roofc='#3a2a2a'):
        self.add(f'<rect x="{f(x - w / 2)}" y="{f(base - h)}" width="{f(w)}" height="{f(h)}" fill="{c}"/>')
        self.add(f'<rect x="{f(x - w / 2)}" y="{f(base - h)}" width="{f(w * .3)}" height="{f(h)}" fill="#000" opacity=".2"/>')
        if roof:
            self.add(f'<path d="M{f(x - w / 2 - 3)} {f(base - h)} L{f(x)} {f(base - h - w * 1.1)} L{f(x + w / 2 + 3)} {f(base - h)}Z" fill="{roofc}"/>')
            self.add(f'<path d="M{f(x)} {f(base - h - w * 1.1)} v-8" stroke="{INK}" stroke-width="1"/><path d="M{f(x)} {f(base - h - w * 1.1 - 8)} l6 2 l-6 2z" fill="{BLOOD}"/>')
        else:
            for i in range(int(w / 6) + 1):
                if i % 2 == 0:
                    self.add(f'<rect x="{f(x - w / 2 + i * 6)}" y="{f(base - h - 5)}" width="5" height="5" fill="{c}"/>')
        if lit:
            for j in range(2):
                wy = base - h * (.35 + j * .3)
                self.add(f'<path d="M{f(x - 2)} {f(wy + 5)} v-4 a2 2 0 0 1 4 0 v4z" fill="{TORCH}"/>')
                self.glow(x, wy + 2, 8, TORCH, .4)

    def fortress(self, x, base, k=1.0, c=STONE, lit=True):
        W = 150 * k
        self.add(f'<rect x="{f(x - W / 2)}" y="{f(base - 34 * k)}" width="{f(W)}" height="{f(34 * k)}" fill="{c}"/>')
        for i in range(int(W / (8 * k))):
            if i % 2 == 0:
                self.add(f'<rect x="{f(x - W / 2 + i * 8 * k)}" y="{f(base - 40 * k)}" width="{f(6 * k)}" height="{f(6 * k)}" fill="{c}"/>')
        self.add(f'<path d="M{f(x - 12 * k)} {f(base)} v{f(-16 * k)} a{f(12 * k)} {f(12 * k)} 0 0 1 {f(24 * k)} 0 v{f(16 * k)}z" fill="{INK}"/>')
        self.glow(x, base - 8 * k, 20 * k, TORCH, .35)
        self.tower(x - W / 2, base, 26 * k, 62 * k, True, c, lit)
        self.tower(x + W / 2, base, 26 * k, 56 * k, True, c, lit)
        self.tower(x + 18 * k, base - 34 * k, 30 * k, 50 * k, True, c, lit)

    def stonewall(self, top=None, c1='#2a2f2b', c2='#1a1e1b', floor=None):
        W, H = self.w, self.h
        fy = floor or H * .82
        self.add(f'<rect width="{W}" height="{H}" fill="{self.lin([(0, c1), (1, c2)])}"/>')
        bw, bh = 30, 14
        for row in range(int(fy / bh) + 1):
            off = (row % 2) * bw / 2
            for col in range(-1, int(W / bw) + 1):
                x = col * bw + off
                shade = self.rnd.uniform(-.06, .06)
                self.add(f'<rect x="{f(x + 1)}" y="{f(row * bh + 1)}" width="{bw - 2}" height="{bh - 2}" rx="2" fill="{"#fff" if shade > 0 else "#000"}" opacity="{f(abs(shade))}"/>')
                self.add(f'<path d="M{f(x)} {f(row * bh)} h{bw}" stroke="#000" stroke-width="1" opacity=".35"/>')
        self.add(f'<rect y="{f(fy)}" width="{W}" height="{f(H - fy)}" fill="#14100c"/><path d="M0 {f(fy)}H{W}" stroke="#3a3228" stroke-width="2"/>')
        for i in range(int(W / 24)):
            self.add(f'<path d="M{i * 24 + self.rnd.uniform(0, 10):.0f} {f(fy + 4)} l10 0" stroke="#2a2218" stroke-width="2"/>')
        return fy

    def torch(self, x, y, k=1.0):
        self.glow(x, y - 8 * k, 46 * k, TORCH, .45)
        self.add(f'<path d="M{f(x - 3 * k)} {f(y)} L{f(x + 3 * k)} {f(y)} L{f(x + 1.5 * k)} {f(y + 16 * k)} L{f(x - 1.5 * k)} {f(y + 16 * k)}Z" fill="#3a2a1a"/>'
                 f'<path d="M{f(x)} {f(y - 16 * k)} q{f(7 * k)} {f(8 * k)} {f(4 * k)} {f(14 * k)} q{f(-4 * k)} {f(3 * k)} {f(-8 * k)} 0 q{f(-3 * k)} {f(-6 * k)} {f(4 * k)} {f(-14 * k)}z" fill="{EMBER}"/>'
                 f'<path d="M{f(x)} {f(y - 9 * k)} q{f(3 * k)} {f(4 * k)} {f(2 * k)} {f(7 * k)} q{f(-2 * k)} {f(1.5 * k)} {f(-4 * k)} 0 q{f(-1 * k)} {f(-3 * k)} {f(2 * k)} {f(-7 * k)}z" fill="#ffe2a0"/>')

    def arch(self, x, y, w, h, fill='#0a0d0c', frame=STONE2, inner=None):
        d = f'M{f(x)} {f(y + h)} V{f(y + w / 2)} A{f(w / 2)} {f(w / 2)} 0 0 1 {f(x + w)} {f(y + w / 2)} V{f(y + h)}Z'
        self.add(f'<path d="{d}" fill="{fill}"/>')
        if inner: inner(d)
        self.add(f'<path d="{d}" fill="none" stroke="{frame}" stroke-width="5"/>')
        return d

    def cloaked(self, x, base, k=1.0, c=INK, hood=True, rim=None, staff=False, sword=False):
        g = (f'<path d="M-14 0 Q-12 -30 -8 -40 Q0 -46 8 -40 Q12 -30 14 0Z" fill="{c}"/>'
             + (f'<path d="M-8 -40 Q-9 -56 0 -58 Q9 -56 8 -40 Q0 -44 -8 -40Z" fill="{c}"/>' if hood else f'<circle cx="0" cy="-48" r="7" fill="{c}"/>'))
        if staff: g += f'<path d="M14 0 L18 -62" stroke="{c}" stroke-width="2.5"/><circle cx="18" cy="-64" r="3" fill="{SILVER}"/>'
        if sword: g += f'<path d="M-12 -18 L-24 -50" stroke="{SILVER}" stroke-width="2"/><path d="M-15 -22 l-6 -2" stroke="{c}" stroke-width="3"/>'
        if rim: g += f'<path d="M14 0 Q12 -30 8 -40 Q9 -56 0 -58" stroke="{rim}" stroke-width="1.2" fill="none" opacity=".8"/>'
        self.add(f'<g transform="translate({f(x)} {f(base)}) scale({f(k)})">{g}</g>')

    def banner(self, x, y, h=40, c=BLOOD, sign=GOLD):
        self.add(f'<path d="M{f(x)} {f(y)} v{f(h + 10)}" stroke="#2a2018" stroke-width="2"/><path d="M{f(x)} {f(y)} h18 v{f(h)} l-9 -6 l-9 6z" fill="{c}"/>'
                 f'<path d="M{f(x + 9)} {f(y + 8)} l4 8 l-4 8 l-4 -8z" fill="{sign}"/>')

    def rune(self, x, y, k=1.0, c=SILVER, a=.9):
        self.glow(x, y, 14 * k, c, .5)
        self.add(f'<path d="M{f(x)} {f(y - 8 * k)} v{f(16 * k)} M{f(x)} {f(y - 4 * k)} l{f(5 * k)} {f(-4 * k)} M{f(x)} {f(y + 1 * k)} l{f(-5 * k)} {f(-4 * k)}" stroke="{c}" stroke-width="{f(1.8 * k)}" stroke-linecap="round" opacity="{a}"/>')

    def bones(self, x, y, k=1.0, c='#d8d2bf'):
        self.add(f'<g transform="translate({f(x)} {f(y)}) scale({f(k)})"><ellipse cx="0" cy="-6" rx="7" ry="6" fill="{c}"/><rect x="-4" y="-2" width="8" height="5" fill="{c}"/>'
                 f'<circle cx="-2.5" cy="-6" r="1.8" fill="#000"/><circle cx="2.5" cy="-6" r="1.8" fill="#000"/>'
                 f'<path d="M10 2 l14 -4 M12 -1 l-1 -2 M22 -4 l2 -1" stroke="{c}" stroke-width="2.4" stroke-linecap="round"/></g>')
