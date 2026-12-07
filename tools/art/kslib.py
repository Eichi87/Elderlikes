"""Kleine SVG-Bausteine für die Bilder des Pakets „Die Flut von Kingsport“.

Stil: Holzschnitt-artige Silhouetten vor nebligem Nachthimmel, Seeglas-Grün für
Unheimliches, warmes Lampenlicht für Menschliches. Alles selbst gezeichnet.
"""
import math, random

INK = '#03080a'
INK2 = '#0a171b'
BONE = '#e8e2cf'
MOON = '#efe9cf'
GLOW = '#63c7a6'
LAMP = '#f2b45a'
SEA_DEEP = '#061217'

def f(x):
    return f'{x:.1f}'.rstrip('0').rstrip('.') if isinstance(x, float) else str(x)

def P(*pts):
    return ' '.join(f(p) for p in pts)

class Svg:
    def __init__(self, w, h, seed=1):
        self.w, self.h = w, h
        self.defs = []
        self.body = []
        self.rnd = random.Random(seed)
        self._id = 0
        self.defs.append(
            '<filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>'
            '<filter id="blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>'
            '<filter id="blur12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>'
            '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/>'
            '<feColorMatrix values="0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.8  0 0 0 0.09 0"/></filter>'
            '<radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".6"/></radialGradient>'
        )

    def uid(self, p='g'):
        self._id += 1
        return f'{p}{self._id}'

    def add(self, s):
        self.body.append(s)
        return self

    def lin(self, stops, x1=0, y1=0, x2=0, y2=1):
        i = self.uid('l')
        st = ''.join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else '') + '/>' for o, c, *rest in stops for a in [rest[0] if rest else None])
        self.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f'url(#{i})'

    def rad(self, stops, cx=.5, cy=.5, r=.5):
        i = self.uid('r')
        st = ''.join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else '') + '/>' for o, c, *rest in stops for a in [rest[0] if rest else None])
        self.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>')
        return f'url(#{i})'

    def render(self, grain=True, vignette=True):
        extra = ''
        if vignette:
            extra += f'<rect width="{self.w}" height="{self.h}" fill="url(#vig)"/>'
        if grain:
            extra += f'<rect width="{self.w}" height="{self.h}" filter="url(#grain)"/>'
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w * 2}" height="{self.h * 2}">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}{extra}</svg>\n')

    # ---------- Himmel, Mond, Nebel, Meer ----------
    def sky(self, top='#081a20', mid='#123138', bottom='#2a4a48', horizon=None):
        g = self.lin([(0, top), (.6, mid), (1, bottom)])
        self.add(f'<rect width="{self.w}" height="{self.h}" fill="{g}"/>')

    def stars(self, n=30, ymax=None):
        ymax = ymax or self.h * .5
        r = self.rnd
        s = ''.join(f'<circle cx="{f(r.uniform(0, self.w))}" cy="{f(r.uniform(0, ymax))}" r="{f(r.uniform(.3, 1.1))}" fill="{BONE}" opacity="{f(r.uniform(.25, .8))}"/>' for _ in range(n))
        self.add(s)

    def moon(self, x, y, r, color=MOON, halo=2.8, crescent=False):
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r * halo)}" fill="{self.rad([(0, color, .35), (.5, color, .08), (1, color, 0)])}"/>')
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{color}"/>')
        rr = self.rnd
        for _ in range(4):
            a, d = rr.uniform(0, 6.28), rr.uniform(0, r * .6)
            self.add(f'<circle cx="{f(x + math.cos(a) * d)}" cy="{f(y + math.sin(a) * d)}" r="{f(r * rr.uniform(.12, .25))}" fill="#c9c3a6" opacity=".45"/>')
        if crescent:
            self.add(f'<circle cx="{f(x + r * .45)}" cy="{f(y - r * .2)}" r="{f(r * .95)}" fill="#0d2329" opacity=".92"/>')

    def fog(self, y, opacity=.18, color='#a9bdb5', n=5, h=14):
        r = self.rnd
        s = ''.join(f'<ellipse cx="{f(r.uniform(-20, self.w + 20))}" cy="{f(y + r.uniform(-h / 2, h / 2))}" rx="{f(r.uniform(self.w * .2, self.w * .45))}" ry="{f(h * r.uniform(.5, 1))}" fill="{color}" opacity="{opacity}"/>' for _ in range(n))
        self.add(f'<g filter="url(#blur6)">{s}</g>')

    def glow(self, x, y, r, color=GLOW, a=.55):
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{self.rad([(0, color, a), (.4, color, a * .35), (1, color, 0)])}"/>')

    def sea(self, y, moon_x=None, color_top='#0e2a30', color_bottom=SEA_DEEP, glint=MOON):
        g = self.lin([(0, color_top), (1, color_bottom)])
        self.add(f'<rect x="0" y="{f(y)}" width="{self.w}" height="{f(self.h - y)}" fill="{g}"/>')
        r = self.rnd
        lines = []
        for i in range(int((self.h - y) / 4)):
            yy = y + 3 + i * 4 + r.uniform(-1, 1)
            for _ in range(3):
                x0 = r.uniform(-10, self.w)
                ln = r.uniform(10, 40)
                lines.append(f'<path d="M{f(x0)} {f(yy)} q{f(ln / 2)} -2 {f(ln)} 0" stroke="#4f7d7a" stroke-width=".7" fill="none" opacity="{f(r.uniform(.2, .5))}"/>')
        self.add(''.join(lines))
        if moon_x is not None:
            refl = []
            for i in range(int((self.h - y) / 3)):
                yy = y + 2 + i * 3
                wd = 6 + i * 1.6 * r.uniform(.6, 1.3)
                refl.append(f'<rect x="{f(moon_x - wd / 2 + r.uniform(-4, 4))}" y="{f(yy)}" width="{f(wd)}" height="1.1" fill="{glint}" opacity="{f(max(.08, .55 - i * .03))}"/>')
            self.add(''.join(refl))

    def ground(self, y, color=INK, bumps=6, amp=4):
        r = self.rnd
        pts = [f'M0 {f(self.h)} L0 {f(y)}']
        step = self.w / bumps
        for i in range(bumps):
            pts.append(f'Q{f(step * i + step / 2)} {f(y - r.uniform(-amp, amp))} {f(step * (i + 1))} {f(y + r.uniform(-amp / 2, amp / 2))}')
        pts.append(f'L{self.w} {self.h}Z')
        self.add(f'<path d="{" ".join(pts)}" fill="{color}"/>')

    # ---------- Gebäude und Dinge ----------
    def house(self, x, base, w, h, roof=.5, color=INK, lit=.4, chimney=True, lamp=LAMP):
        r = self.rnd
        rh = w * roof
        s = f'<path d="M{f(x)} {f(base)} V{f(base - h)} L{f(x + w / 2)} {f(base - h - rh)} L{f(x + w)} {f(base - h)} V{f(base)}Z" fill="{color}"/>'
        if chimney:
            cx = x + w * r.uniform(.6, .8)
            s += f'<rect x="{f(cx)}" y="{f(base - h - rh * .9)}" width="{f(w * .12)}" height="{f(rh * .7)}" fill="{color}"/>'
        cols, rows = max(1, int(w / 14)), max(1, int(h / 16))
        for i in range(cols):
            for j in range(rows):
                if r.random() < lit:
                    wx = x + (i + .5) * w / cols - 2.5
                    wy = base - h + 5 + j * (h - 8) / rows
                    s += f'<rect x="{f(wx)}" y="{f(wy)}" width="5" height="6.5" fill="{lamp}" opacity="{f(r.uniform(.6, 1))}"/>'
        self.add(s)

    def town(self, base, x0=0, x1=None, hmin=18, hmax=40, color=INK, lit=.35):
        x1 = self.w if x1 is None else x1
        x = x0 - 5
        r = self.rnd
        while x < x1:
            w = r.uniform(18, 34)
            self.house(x, base, w, r.uniform(hmin, hmax), roof=r.uniform(.35, .8), color=color, lit=lit, chimney=r.random() < .6)
            x += w - r.uniform(0, 4)

    def church(self, x, base, s=1, color=INK, lit=True):
        w, h = 34 * s, 34 * s
        d = (f'M{f(x)} {f(base)} V{f(base - h)} L{f(x + w / 2)} {f(base - h - 14 * s)} L{f(x + w)} {f(base - h)} V{f(base)}Z'
             f'M{f(x + w * .62)} {f(base - h)} V{f(base - h - 40 * s)} H{f(x + w * .62 + 12 * s)} V{f(base - h)}Z'
             f'M{f(x + w * .62 - 1 * s)} {f(base - h - 40 * s)} L{f(x + w * .62 + 6 * s)} {f(base - h - 70 * s)} L{f(x + w * .62 + 13 * s)} {f(base - h - 40 * s)}Z')
        self.add(f'<path d="{d}" fill="{color}"/>')
        self.add(f'<path d="M{f(x + w * .62 + 6 * s)} {f(base - h - 70 * s)} v-8" stroke="{color}" stroke-width="{f(1.2 * s)}"/>')
        if lit:
            self.add(f'<path d="M{f(x + w * .62 + 3 * s)} {f(base - h - 22 * s)} h{f(6 * s)} v{f(8 * s)} h-{f(6 * s)}z" fill="{LAMP}" opacity=".8"/>')
            self.add(f'<path d="M{f(x + w * .25)} {f(base - 8 * s)} v-{f(14 * s)} a{f(4 * s)} {f(4 * s)} 0 0 1 {f(8 * s)} 0 v{f(14 * s)}z" fill="{LAMP}" opacity=".55"/>')

    def lighthouse(self, x, base, s=1, color=INK, beam=True, beam_dir=-1, beam_color=MOON):
        bw, tw, h = 16 * s, 10 * s, 70 * s
        if beam:
            ty = base - h - 6 * s
            ex = x + beam_dir * 260
            self.add(f'<path d="M{f(x)} {f(ty)} L{f(ex)} {f(ty - 40)} L{f(ex)} {f(ty + 30)}Z" fill="{self.lin([(0, beam_color, .55), (1, beam_color, 0)], x1=0 if beam_dir > 0 else 1, x2=1 if beam_dir > 0 else 0, y2=0)}"/>')
        d = (f'M{f(x - bw / 2)} {f(base)} L{f(x - tw / 2)} {f(base - h)} H{f(x + tw / 2)} L{f(x + bw / 2)} {f(base)}Z'
             f'M{f(x - tw / 2 - 2 * s)} {f(base - h)} h{f(tw + 4 * s)} v{f(-3 * s)} h{f(-tw - 4 * s)}z'
             f'M{f(x - tw / 2 + 1 * s)} {f(base - h - 3 * s)} h{f(tw - 2 * s)} v{f(-9 * s)} h{f(-tw + 2 * s)}z'
             f'M{f(x - tw / 2)} {f(base - h - 12 * s)} L{f(x)} {f(base - h - 18 * s)} L{f(x + tw / 2)} {f(base - h - 12 * s)}z')
        self.add(f'<path d="{d}" fill="{color}"/>')
        self.add(f'<rect x="{f(x - tw / 2 + 2 * s)}" y="{f(base - h - 11 * s)}" width="{f(tw - 4 * s)}" height="{f(6 * s)}" fill="{beam_color}" opacity=".95"/>')
        self.glow(x, base - h - 8 * s, 18 * s, beam_color, .5)

    def pier(self, x0, x1, y, color=INK, posts=8):
        self.add(f'<rect x="{f(x0)}" y="{f(y)}" width="{f(x1 - x0)}" height="3" fill="{color}"/>')
        for i in range(posts):
            px = x0 + (i + .5) * (x1 - x0) / posts
            self.add(f'<rect x="{f(px - 1.5)}" y="{f(y)}" width="3" height="{f(self.h - y)}" fill="{color}"/>')

    def boat(self, x, y, s=1, color=INK, mast=True, tilt=0):
        d = f'M{f(x - 22 * s)} {f(y - 6 * s)} Q{f(x)} {f(y + 6 * s)} {f(x + 24 * s)} {f(y - 8 * s)} L{f(x + 18 * s)} {f(y - 4 * s)} H{f(x - 18 * s)}Z'
        m = ''
        if mast:
            m = (f'<path d="M{f(x)} {f(y - 6 * s)} V{f(y - 46 * s)}" stroke="{color}" stroke-width="{f(1.6 * s)}"/>'
                 f'<path d="M{f(x)} {f(y - 44 * s)} L{f(x + 16 * s)} {f(y - 10 * s)} H{f(x)}Z" fill="{color}" opacity=".85"/>')
        self.add(f'<g transform="rotate({tilt} {f(x)} {f(y)})"><path d="{d}" fill="{color}"/>{m}</g>')

    def wreck(self, x, y, s=1, color=INK):
        d = (f'M{f(x - 50 * s)} {f(y)} Q{f(x - 40 * s)} {f(y - 30 * s)} {f(x + 40 * s)} {f(y - 36 * s)} L{f(x + 58 * s)} {f(y - 30 * s)} Q{f(x + 30 * s)} {f(y - 12 * s)} {f(x + 20 * s)} {f(y)}Z')
        ribs = ''.join(f'<path d="M{f(x - 30 * s + i * 11 * s)} {f(y - 20 * s - i * 1.3 * s)} q{f(4 * s)} -{f(16 * s)} {f(-2 * s)} -{f(28 * s)}" stroke="{color}" stroke-width="{f(2.2 * s)}" fill="none"/>' for i in range(6))
        mast = f'<path d="M{f(x + 10 * s)} {f(y - 30 * s)} L{f(x - 14 * s)} {f(y - 92 * s)}" stroke="{color}" stroke-width="{f(3 * s)}"/><path d="M{f(x - 5 * s)} {f(y - 68 * s)} l{f(22 * s)} {f(6 * s)}" stroke="{color}" stroke-width="{f(1.6 * s)}"/>'
        self.add(f'<path d="{d}" fill="{color}"/>{ribs}{mast}')

    def cliff(self, x0, x1, top, side='right', color=INK):
        r = self.rnd
        if side == 'right':
            d = f'M{f(x0)} {self.h} L{f(x0 + 10)} {f(top + 40)} L{f(x0 + 22)} {f(top + 12)} L{f(x0 + 40)} {f(top)} H{f(x1)} V{self.h}Z'
        else:
            d = f'M{f(x1)} {self.h} L{f(x1 - 10)} {f(top + 40)} L{f(x1 - 22)} {f(top + 12)} L{f(x1 - 40)} {f(top)} H{f(x0)} V{self.h}Z'
        self.add(f'<path d="{d}" fill="{color}"/>')

    def tentacle_down(self, x, top, h, curl=1, w=9, color=INK, suckers=True):
        """Hängender Tentakel (gespiegelt)."""
        n0 = len(self.body)
        self.tentacle(x, top, h, curl, w, color, suckers)
        parts = self.body[n0:]
        del self.body[n0:]
        self.add(f'<g transform="translate(0 {f(2 * top)}) scale(1 -1)">{"".join(parts)}</g>')

    def tentacle(self, x, base, h, curl=1, w=9, color=INK, suckers=True, n=60):
        """Tentakel: wächst von (x, base) nach oben und rollt sich zur Spitze hin ein (curl < 0: andere Richtung)."""
        px, py = x, base
        ds = h * 1.25 / n
        L, R, C = [], [], []
        for i in range(n + 1):
            t = i / n
            th = math.pi / 2 + math.sin(t * 3.2) * .25 * curl + curl * (t ** 3.4) * 4.6
            ww = w * (1 - t) ** .85 + .4
            nx, ny = math.sin(th), math.cos(th)
            L.append((px - nx * ww / 2, py - ny * ww / 2))
            R.append((px + nx * ww / 2, py + ny * ww / 2))
            C.append((px, py, ww, nx, ny))
            px += math.cos(th) * ds
            py -= math.sin(th) * ds
        d = 'M' + ' L'.join(f'{f(a)} {f(b)}' for a, b in L) + ' L' + ' L'.join(f'{f(a)} {f(b)}' for a, b in reversed(R)) + 'Z'
        out = f'<path d="{d}" fill="{color}"/>'
        if suckers:
            side = 1 if curl > 0 else -1
            for (cx, cy, ww, nx, ny) in C[3:-12:3]:
                out += f'<circle cx="{f(cx + nx * ww * .32 * side)}" cy="{f(cy + ny * ww * .32 * side)}" r="{f(max(.5, ww * .13))}" fill="#3d6462" opacity=".7"/>'
        self.add(out)

    def cthulhu(self, cx, top, k=1.0, wing='#020806', body='#0b1c18', rim=GLOW):
        """Der Träumer: Flügel, Kopf mit hängenden Tentakeln, glühende Augen. top = Scheitel."""
        X = lambda v: f(cx + v * k)
        Y = lambda v: f(top + v * k)
        self.add(f'<path d="M{X(0)} {Y(60)} Q{X(-60)} {Y(-10)} {X(-150)} {Y(0)} Q{X(-110)} {Y(20)} {X(-118)} {Y(44)} Q{X(-86)} {Y(38)} {X(-80)} {Y(62)} Q{X(-50)} {Y(54)} {X(-30)} {Y(80)}Z" fill="{wing}"/>')
        self.add(f'<path d="M{X(0)} {Y(60)} Q{X(60)} {Y(-10)} {X(150)} {Y(0)} Q{X(110)} {Y(20)} {X(118)} {Y(44)} Q{X(86)} {Y(38)} {X(80)} {Y(62)} Q{X(50)} {Y(54)} {X(30)} {Y(80)}Z" fill="{wing}"/>')
        self.add(f'<path d="M{X(-60)} {Y(200)} Q{X(-62)} {Y(110)} {X(-36)} {Y(80)} H{X(36)} Q{X(62)} {Y(110)} {X(60)} {Y(200)}Z" fill="{INK}"/>')
        self.add(f'<path d="M{X(-32)} {Y(64)} Q{X(-36)} {Y(0)} {X(0)} {Y(0)} Q{X(36)} {Y(0)} {X(32)} {Y(64)} Q{X(0)} {Y(76)} {X(-32)} {Y(64)}Z" fill="{body}" stroke="{rim}" stroke-opacity=".35" stroke-width="{f(1.2 * k)}"/>')
        for i, (dx, c, ln) in enumerate(((-24, -.8, 54), (-13, -.5, 70), (0, .4, 78), (13, .6, 68), (24, .9, 52))):
            self.tentacle_down(cx + dx * k, top + 56 * k, ln * k, c, 9 * k, body, suckers=False)
        self.eyes(cx, top + 34 * k, 22 * k, 3.4 * k, '#c6f27a')

    def eyes(self, x, y, gap=6, r=1.8, color=GLOW, n=2):
        s = ''
        for i in range(n):
            cx = x + (i - (n - 1) / 2) * gap
            s += f'<circle cx="{f(cx)}" cy="{f(y)}" r="{f(r * 3)}" fill="{color}" opacity=".25" filter="url(#blur3)"/><circle cx="{f(cx)}" cy="{f(y)}" r="{f(r)}" fill="{color}"/>'
        self.add(s)

    def person(self, x, base, s=1, color=INK, hat='fedora', coat=True, lantern=False, facing=1):
        h = 46 * s
        body = (f'M{f(x - 8 * s)} {f(base)} L{f(x - 9 * s)} {f(base - h * .55)} Q{f(x - 9 * s)} {f(base - h * .78)} {f(x)} {f(base - h * .8)}'
                f' Q{f(x + 9 * s)} {f(base - h * .78)} {f(x + 9 * s)} {f(base - h * .55)} L{f(x + (10 if coat else 8) * s)} {f(base)}Z')
        head = f'<circle cx="{f(x)}" cy="{f(base - h * .88)}" r="{f(5 * s)}" fill="{color}"/>'
        hats = {
            'fedora': f'<path d="M{f(x - 9 * s)} {f(base - h * .92)} h{f(18 * s)} l-{f(4 * s)} -{f(2 * s)} v-{f(5 * s)} q-{f(5 * s)} -{f(3 * s)} -{f(10 * s)} 0 v{f(5 * s)}z" fill="{color}"/>',
            'cap': f'<path d="M{f(x - 6 * s)} {f(base - h * .93)} q{f(6 * s)} -{f(8 * s)} {f(12 * s)} 0 l{f(4 * s)} {f(1 * s)}z" fill="{color}"/>',
            'hood': f'<path d="M{f(x - 8 * s)} {f(base - h * .72)} Q{f(x - 9 * s)} {f(base - h * 1.08)} {f(x + 2 * s)} {f(base - h * 1.04)} Q{f(x + 9 * s)} {f(base - h * .95)} {f(x + 8 * s)} {f(base - h * .72)}z" fill="{color}"/>',
            None: '',
        }
        lam = ''
        if lantern:
            lx = x + 13 * s * facing
            ly = base - h * .42
            lam = (f'<path d="M{f(x + 8 * s * facing)} {f(base - h * .6)} L{f(lx)} {f(ly - 4 * s)}" stroke="{color}" stroke-width="{f(2 * s)}"/>'
                   f'<rect x="{f(lx - 2.5 * s)}" y="{f(ly - 4 * s)}" width="{f(5 * s)}" height="{f(7 * s)}" fill="{LAMP}"/>')
            self.glow(lx, ly, 26 * s, LAMP, .45)
        self.add(f'<path d="{body}" fill="{color}"/>{head}{hats[hat]}{lam}')

    def gravestone(self, x, base, s=1, color=INK, kind=0, tilt=0):
        if kind == 0:
            d = f'M{f(x - 6 * s)} {f(base)} V{f(base - 12 * s)} a{f(6 * s)} {f(6 * s)} 0 0 1 {f(12 * s)} 0 V{f(base)}Z'
        elif kind == 1:
            d = f'M{f(x - 1.5 * s)} {f(base)} V{f(base - 14 * s)} H{f(x - 6 * s)} V{f(base - 17 * s)} H{f(x - 1.5 * s)} V{f(base - 22 * s)} H{f(x + 1.5 * s)} V{f(base - 17 * s)} H{f(x + 6 * s)} V{f(base - 14 * s)} H{f(x + 1.5 * s)} V{f(base)}Z'
        else:
            d = f'M{f(x - 5 * s)} {f(base)} V{f(base - 16 * s)} H{f(x + 5 * s)} V{f(base)}Z'
        self.add(f'<path d="{d}" fill="{color}" transform="rotate({tilt} {f(x)} {f(base)})"/>')

    def tree(self, x, base, h, color=INK):
        r = self.rnd
        s = f'<path d="M{f(x - 2)} {f(base)} L{f(x - 1)} {f(base - h)} L{f(x + 1)} {f(base - h)} L{f(x + 2.5)} {f(base)}Z" fill="{color}"/>'
        def br(x0, y0, ang, ln, wd, depth):
            nonlocal s
            if depth == 0 or ln < 3:
                return
            x1, y1 = x0 + math.cos(ang) * ln, y0 - math.sin(ang) * ln
            s += f'<path d="M{f(x0)} {f(y0)} L{f(x1)} {f(y1)}" stroke="{color}" stroke-width="{f(wd)}" stroke-linecap="round"/>'
            for da in (-.5, .45):
                br(x1, y1, ang + da + r.uniform(-.2, .2), ln * r.uniform(.6, .75), wd * .65, depth - 1)
        br(x, base - h * .6, math.pi / 2 + .5, h * .35, 2, 5)
        br(x, base - h * .75, math.pi / 2 - .5, h * .33, 2, 5)
        br(x, base - h, math.pi / 2, h * .25, 1.6, 4)
        self.add(s)

    # ---------- Innenräume ----------
    def room(self, wall_top='#132a2e', wall_bottom='#0a1719', floor_y=None, floor='#060d0f', planks=True):
        floor_y = floor_y or self.h * .78
        self.add(f'<rect width="{self.w}" height="{self.h}" fill="{self.lin([(0, wall_top), (1, wall_bottom)])}"/>')
        if planks:
            for i in range(0, self.w, 22):
                self.add(f'<path d="M{i} 0 V{f(floor_y)}" stroke="#000" stroke-opacity=".25" stroke-width="1"/>')
        self.add(f'<rect y="{f(floor_y)}" width="{self.w}" height="{f(self.h - floor_y)}" fill="{floor}"/>')
        return floor_y

    def window(self, x, y, w, h, moon=True, sky=('#173c40', '#2b5552'), frame=INK, panes=2):
        g = self.lin([(0, sky[0]), (1, sky[1])])
        self.add(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="{g}"/>')
        if moon:
            self.add(f'<circle cx="{f(x + w * .66)}" cy="{f(y + h * .32)}" r="{f(min(w, h) * .14)}" fill="{MOON}"/>')
            self.glow(x + w * .66, y + h * .32, min(w, h) * .4, MOON, .35)
        s = f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="none" stroke="{frame}" stroke-width="4"/>'
        s += f'<path d="M{f(x + w / 2)} {f(y)} V{f(y + h)}" stroke="{frame}" stroke-width="3"/>'
        for j in range(1, panes):
            s += f'<path d="M{f(x)} {f(y + j * h / panes)} H{f(x + w)}" stroke="{frame}" stroke-width="3"/>'
        self.add(s)
        # Lichtfall auf den Boden
        self.add(f'<path d="M{f(x)} {f(y + h)} L{f(x + w)} {f(y + h)} L{f(x + w * 1.9)} {f(self.h)} L{f(x + w * .4)} {f(self.h)}Z" fill="{MOON}" opacity=".06"/>')

    def lamp(self, x, y, s=1, color=LAMP, hang=True):
        if hang:
            self.add(f'<path d="M{f(x)} 0 V{f(y - 6 * s)}" stroke="{INK}" stroke-width="1.2"/>')
        self.glow(x, y, 60 * s, color, .5)
        self.add(f'<path d="M{f(x - 5 * s)} {f(y - 6 * s)} h{f(10 * s)} l{f(2 * s)} {f(4 * s)} v{f(8 * s)} h-{f(14 * s)} v-{f(8 * s)}z" fill="{INK}"/><rect x="{f(x - 4 * s)}" y="{f(y - 1 * s)}" width="{f(8 * s)}" height="{f(6 * s)}" fill="{color}"/>')

    def candle(self, x, y, s=1, color=LAMP):
        self.glow(x, y - 8 * s, 34 * s, color, .55)
        self.add(f'<rect x="{f(x - 2 * s)}" y="{f(y - 7 * s)}" width="{f(4 * s)}" height="{f(9 * s)}" fill="{BONE}" opacity=".85"/><path d="M{f(x)} {f(y - 13 * s)} q{f(2.2 * s)} {f(3 * s)} 0 {f(5.5 * s)} q-{f(2.2 * s)} -{f(2.5 * s)} 0 -{f(5.5 * s)}z" fill="{color}"/>')

    def shelf(self, x, y, w, h, color=INK, rows=4):
        r = self.rnd
        s = f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="{color}"/>'
        rh = h / rows
        for j in range(rows):
            bx = x + 3
            while bx < x + w - 5:
                bw = r.uniform(2.5, 5.5)
                bh = rh * r.uniform(.55, .85)
                c = r.choice(['#2a3f3a', '#3a2c25', '#283445', '#4a3b26', '#1f2f2e'])
                s += f'<rect x="{f(bx)}" y="{f(y + (j + 1) * rh - bh - 2)}" width="{f(bw)}" height="{f(bh)}" fill="{c}"/>'
                bx += bw + .6
        self.add(s)

    def crates(self, x, base, n=3, s=1, color=INK):
        r = self.rnd
        cx = x
        out = ''
        for i in range(n):
            w = r.uniform(16, 26) * s
            h = w * r.uniform(.7, 1)
            yy = base - h - (0 if i % 2 == 0 or n < 3 else 0)
            out += f'<rect x="{f(cx)}" y="{f(yy)}" width="{f(w)}" height="{f(h)}" fill="{color}" stroke="#1d3335" stroke-width=".8"/><path d="M{f(cx)} {f(yy)} L{f(cx + w)} {f(yy + h)}" stroke="#1d3335" stroke-width=".8"/>'
            cx += w + 1
        self.add(out)

    def text_glyphs(self, x, y, n=6, color=GLOW, size=6):
        """Unlesbare Zeichen (eigene Kringel, keine Schrift)."""
        r = self.rnd
        s = ''
        for i in range(n):
            gx = x + i * size * 1.4
            s += f'<path d="M{f(gx)} {f(y)} q{f(size * r.uniform(-.6, .6))} -{f(size)} {f(size * .8)} -{f(size * r.uniform(.3, 1))} m-{f(size * .4)} {f(size * .2)} v{f(size * .8)}" stroke="{color}" stroke-width="1" fill="none"/>'
        self.add(f'<g opacity=".9">{s}</g>')
