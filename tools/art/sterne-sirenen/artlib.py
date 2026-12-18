"""SVG-Bausteine für das Paket „Sterne & Sirenen“.

Stil: flache Sci-Fi-Illustration, tiefes Weltraumblau, Stahlgrau, Lichtakzente in Cyan
(Technik, Sicherheit), Bernstein (Menschen, Wärme, Tessaron) und Rot (Alarm). Alles selbst gezeichnet.
"""
import math, random

SPACE = '#04060d'
DEEP = '#0a1226'
HULL = '#1c2430'
HULL2 = '#2b3544'
HULL3 = '#3d4a5c'
STEEL = '#7f8d9e'
LIGHT = '#c9d6e6'
WHITE = '#eef5ff'
CYAN = '#46e3f2'
AMBER = '#ffb24a'
RED = '#ff4d4d'
VIOLET = '#a571ff'
GREEN = '#7cf59a'
INK = '#02040a'


def f(x):
    if isinstance(x, float):
        s = f'{x:.1f}'
        return s[:-2] if s.endswith('.0') else s
    return str(x)


class Svg:
    def __init__(self, w, h, seed=1):
        self.w, self.h = w, h
        self.defs, self.body = [], []
        self.rnd = random.Random(seed)
        self._id = 0
        self.defs.append(
            '<filter id="b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>'
            '<filter id="b5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>'
            '<filter id="b12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>'
            '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/>'
            '<feColorMatrix values="0 0 0 0 0.8  0 0 0 0 0.85  0 0 0 0 1  0 0 0 0.07 0"/></filter>'
            '<radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient>'
            '<pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#fff" opacity=".06"/></pattern>'
        )

    def uid(self, p='g'):
        self._id += 1
        return f'{p}{self._id}'

    def add(self, s):
        self.body.append(s)
        return self

    def _stops(self, stops):
        out = ''
        for st in stops:
            o, c = st[0], st[1]
            a = st[2] if len(st) > 2 else None
            out += f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else '') + '/>'
        return out

    def lin(self, stops, x1=0, y1=0, x2=0, y2=1):
        i = self.uid('l')
        self.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{self._stops(stops)}</linearGradient>')
        return f'url(#{i})'

    def rad(self, stops, cx=.5, cy=.5, r=.5):
        i = self.uid('r')
        self.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{self._stops(stops)}</radialGradient>')
        return f'url(#{i})'

    def clip(self, shape):
        i = self.uid('c')
        self.defs.append(f'<clipPath id="{i}">{shape}</clipPath>')
        return f'url(#{i})'

    def render(self, grain=True, vignette=True):
        extra = ''
        if vignette:
            extra += f'<rect width="{self.w}" height="{self.h}" fill="url(#vig)"/>'
        if grain:
            extra += f'<rect width="{self.w}" height="{self.h}" filter="url(#grain)"/>'
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w * 2}" height="{self.h * 2}">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}{extra}</svg>\n')

    # ---------- Weltraum ----------
    def space(self, top=SPACE, bottom=DEEP, nebula=None, stars=60):
        self.add(f'<rect width="{self.w}" height="{self.h}" fill="{self.lin([(0, top), (1, bottom)])}"/>')
        if nebula:
            for (x, y, r, c, a) in nebula:
                self.add(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(r * .6)}" fill="{c}" opacity="{a}" filter="url(#b12)"/>')
        self.stars(stars)

    def stars(self, n=60, y0=0, y1=None, x0=0, x1=None):
        r = self.rnd
        y1 = self.h if y1 is None else y1
        x1 = self.w if x1 is None else x1
        out = []
        for _ in range(n):
            x, y = r.uniform(x0, x1), r.uniform(y0, y1)
            rr = r.choice([.4, .5, .6, .7, .9, 1.2])
            c = r.choice([WHITE, WHITE, WHITE, '#bfe0ff', '#ffe2b8'])
            out.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{rr}" fill="{c}" opacity="{f(r.uniform(.35, .95))}"/>')
            if rr >= 1.2:
                out.append(f'<path d="M{f(x - 3)} {f(y)}h6M{f(x)} {f(y - 3)}v6" stroke="{c}" stroke-width=".5" opacity=".6"/>')
        self.add(''.join(out))

    def glow(self, x, y, r, color, a=.5):
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{self.rad([(0, color, a), (.45, color, a * .35), (1, color, 0)])}"/>')

    def planet(self, x, y, r, base='#c98a3c', bands=('#e7b062', '#a8662c', '#f0c98a', '#8a4f24'), ring=True, tilt=-14, storm=True, light=(-.5, -.5)):
        cid = self.clip(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}"/>')
        if ring:
            self.add(f'<g transform="rotate({tilt} {f(x)} {f(y)})"><path d="M{f(x - r * 2)} {f(y)} A{f(r * 2)} {f(r * .5)} 0 0 1 {f(x + r * 2)} {f(y)}" fill="none" stroke="#d9b98a" stroke-width="{f(r * .16)}" opacity=".55"/>'
                     f'<path d="M{f(x - r * 1.75)} {f(y)} A{f(r * 1.75)} {f(r * .42)} 0 0 1 {f(x + r * 1.75)} {f(y)}" fill="none" stroke="#f4dcb0" stroke-width="{f(r * .06)}" opacity=".5"/></g>')
        g = [f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{base}"/>']
        rr = self.rnd
        for i in range(9):
            by = y - r + (i + .5) * 2 * r / 9 + rr.uniform(-r * .05, r * .05)
            g.append(f'<path d="M{f(x - r)} {f(by)} q{f(r * .5)} {f(rr.uniform(-r * .08, r * .08))} {f(r)} 0 t{f(r)} 0" stroke="{bands[i % len(bands)]}" stroke-width="{f(r * rr.uniform(.08, .2))}" fill="none" opacity=".85"/>')
        if storm:
            g.append(f'<ellipse cx="{f(x + r * .3)}" cy="{f(y + r * .25)}" rx="{f(r * .2)}" ry="{f(r * .09)}" fill="#7a3a1c" opacity=".8"/><ellipse cx="{f(x + r * .3)}" cy="{f(y + r * .25)}" rx="{f(r * .11)}" ry="{f(r * .045)}" fill="#e8a060" opacity=".7"/>')
        lx, ly = light
        g.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{self.rad([(0, "#000", 0), (.6, "#000", .15), (1, "#000", .8)], cx=.5 + lx * .3, cy=.5 + ly * .3, r=.7)}"/>')
        self.add(f'<g clip-path="{cid}">{"".join(g)}</g>')
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="none" stroke="#ffd9a0" stroke-width="{f(max(.6, r * .02))}" opacity=".35"/>')
        if ring:
            self.add(f'<g transform="rotate({tilt} {f(x)} {f(y)})"><path d="M{f(x - r * 2)} {f(y)} A{f(r * 2)} {f(r * .5)} 0 0 0 {f(x + r * 2)} {f(y)}" fill="none" stroke="#d9b98a" stroke-width="{f(r * .16)}" opacity=".75"/>'
                     f'<path d="M{f(x - r * 1.75)} {f(y)} A{f(r * 1.75)} {f(r * .42)} 0 0 0 {f(x + r * 1.75)} {f(y)}" fill="none" stroke="#f4dcb0" stroke-width="{f(r * .06)}" opacity=".7"/></g>')

    def moon(self, x, y, r, c='#9aa7b8', shade=True):
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{c}"/>')
        for _ in range(4):
            a = self.rnd.uniform(0, 6.28); d = self.rnd.uniform(0, r * .6); cr = self.rnd.uniform(r * .08, r * .2)
            self.add(f'<circle cx="{f(x + math.cos(a) * d)}" cy="{f(y + math.sin(a) * d)}" r="{f(cr)}" fill="#000" opacity=".15"/>')
        if shade:
            self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{self.rad([(0, "#000", 0), (.7, "#000", .2), (1, "#000", .75)], cx=.3, cy=.3, r=.8)}"/>')

    def station(self, x, y, k=1.0, lit=AMBER):
        """Raumstation Nadir: Ring mit Speichen, Mittelspindel, Sonnensegel."""
        t = f'translate({f(x)} {f(y)}) scale({k})'
        self.add(f'<g transform="{t}">'
                 f'<rect x="-70" y="-6" width="34" height="12" fill="#2c4a7a" stroke="{STEEL}" stroke-width="1"/><rect x="36" y="-6" width="34" height="12" fill="#2c4a7a" stroke="{STEEL}" stroke-width="1"/>'
                 f'<path d="M-70 0h34M-62 -6v12M-54 -6v12M-46 -6v12M36 0h34M44 -6v12M52 -6v12M60 -6v12" stroke="#6f9ad6" stroke-width=".6"/>'
                 f'<ellipse cx="0" cy="0" rx="32" ry="11" fill="none" stroke="{HULL3}" stroke-width="7"/>'
                 f'<ellipse cx="0" cy="0" rx="32" ry="11" fill="none" stroke="{LIGHT}" stroke-width="1" opacity=".6"/>'
                 f'<path d="M-30 0H30M0 -10V10M-22 -8L22 8M-22 8L22 -8" stroke="{STEEL}" stroke-width="1.4"/>'
                 f'<rect x="-5" y="-22" width="10" height="44" rx="3" fill="{HULL3}" stroke="{LIGHT}" stroke-width=".8"/>'
                 f'<circle cx="0" cy="-24" r="2" fill="{RED}"/><circle cx="0" cy="0" r="4" fill="{lit}"/>'
                 + ''.join(f'<circle cx="{f(32 * math.cos(a))}" cy="{f(11 * math.sin(a))}" r=".9" fill="{lit}"/>' for a in [i * .52 for i in range(12)])
                 + '</g>')

    def ship(self, x, y, k=1.0, c=STEEL, flip=False, engine=CYAN, kind='wedge'):
        sx = -k if flip else k
        if kind == 'wedge':
            d = 'M0 0 L-30 -8 L-26 -2 L-36 0 L-26 2 L-30 8Z'
            extra = f'<path d="M-30 -8 L-8 -2M-30 8 L-8 2" stroke="#0006" stroke-width="1"/>'
        elif kind == 'grey':
            d = 'M0 0 L-18 -10 L-40 -10 L-34 -4 L-44 0 L-34 4 L-40 10 L-18 10Z'
            extra = f'<path d="M-18 -10 L-14 0 L-18 10M-30 -6h-6M-30 6h-6" stroke="#0007" stroke-width="1" fill="none"/>'
        else:  # Frachter
            d = 'M0 -4 L-8 -10 H-50 V10 H-8 L0 4Z'
            extra = f'<path d="M-44 -10V10M-36 -10V10M-28 -10V10M-20 -10V10" stroke="#0006" stroke-width="1.2"/>'
        ex = {'wedge': -36, 'grey': -44, 'cargo': -50}[kind]
        self.add(f'<g transform="translate({f(x)} {f(y)}) scale({f(sx)} {f(k)})">'
                 f'<ellipse cx="{ex - 6}" cy="0" rx="10" ry="3" fill="{engine}" opacity=".55" filter="url(#b2)"/>'
                 f'<path d="{d}" fill="{c}"/>{extra}<path d="{d}" fill="none" stroke="{WHITE}" stroke-width=".6" opacity=".35"/></g>')

    # ---------- Innenräume ----------
    def corridor(self, wall=HULL2, light=CYAN, end=None, depth=.5, floor_y=None):
        """Perspektivischer Gang. Gibt die Fluchtrechteck-Koordinaten zurück."""
        W, H = self.w, self.h
        ex0, ex1 = W * (.5 - depth / 3.2), W * (.5 + depth / 3.2)
        ey0, ey1 = H * .28, H * .78
        self.add(f'<rect width="{W}" height="{H}" fill="{HULL}"/>')
        self.add(f'<path d="M0 0 L{f(ex0)} {f(ey0)} L{f(ex0)} {f(ey1)} L0 {H}Z" fill="{self.lin([(0, wall), (1, HULL)], 0, 0, 1, 0)}"/>')
        self.add(f'<path d="M{W} 0 L{f(ex1)} {f(ey0)} L{f(ex1)} {f(ey1)} L{W} {H}Z" fill="{self.lin([(0, HULL), (1, wall)], 0, 0, 1, 0)}"/>')
        self.add(f'<path d="M0 0 L{f(ex0)} {f(ey0)} L{f(ex1)} {f(ey0)} L{W} 0Z" fill="#141a24"/>')
        self.add(f'<path d="M0 {H} L{f(ex0)} {f(ey1)} L{f(ex1)} {f(ey1)} L{W} {H}Z" fill="#11161e"/>')
        # Rippen
        for t in (.0, .35, .6, .78):
            x0 = ex0 * t; x1 = W - (W - ex1) * t; y0 = ey0 * t; y1 = H - (H - ey1) * t
            self.add(f'<path d="M{f(x0)} {f(y1)} V{f(y0)} H{f(x1)} V{f(y1)}" fill="none" stroke="{HULL3}" stroke-width="{f(6 * (1 - t) + 1)}"/>')
            self.add(f'<path d="M{f(x0 + 10 * (1 - t))} {f(y0)} H{f(x1 - 10 * (1 - t))}" stroke="{light}" stroke-width="{f(2.4 * (1 - t) + .6)}" opacity=".9"/>')
        # Bodengitter
        for i in range(1, 9):
            xb = W * i / 9; xe = ex0 + (ex1 - ex0) * i / 9
            self.add(f'<path d="M{f(xb)} {H} L{f(xe)} {f(ey1)}" stroke="#2a3443" stroke-width="1"/>')
        self.add(f'<rect x="{f(ex0)}" y="{f(ey0)}" width="{f(ex1 - ex0)}" height="{f(ey1 - ey0)}" fill="{end or "#0b1018"}"/>')
        self.glow(W / 2, ey0, W * .35, light, .12)
        return ex0, ey0, ex1, ey1

    def wall(self, top='#222b38', bottom='#131922', floor=None, panels=True):
        W, H = self.w, self.h
        fy = floor or H * .8
        self.add(f'<rect width="{W}" height="{H}" fill="{self.lin([(0, top), (1, bottom)])}"/>')
        if panels:
            pw = 46
            for i in range(int(W / pw) + 1):
                x = i * pw
                self.add(f'<rect x="{x + 2}" y="6" width="{pw - 4}" height="{f(fy - 12)}" rx="3" fill="none" stroke="#3a4656" stroke-width="1.2" opacity=".7"/>')
                self.add(f'<circle cx="{x + 7}" cy="11" r="1" fill="#566377"/><circle cx="{x + pw - 7}" cy="11" r="1" fill="#566377"/>')
        self.add(f'<rect y="{f(fy)}" width="{W}" height="{f(H - fy)}" fill="#0d1118"/><path d="M0 {f(fy)}H{W}" stroke="{STEEL}" stroke-width="1.5" opacity=".6"/>')
        self.hazard(0, fy - 5, W, 5, .5)
        return fy

    def hazard(self, x, y, w, h, a=.8):
        cid = self.clip(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}"/>')
        s = ''.join(f'<path d="M{f(x + i * 10)} {f(y + h)} l{f(h)} -{f(h)} h5 l-{f(h)} {f(h)}z" fill="#e8b830"/>' for i in range(int(w / 10) + 2))
        self.add(f'<g clip-path="{cid}" opacity="{a}"><rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="#151515"/>{s}</g>')

    def window(self, x, y, w, h, r=10, planet=None, stars=20, frame=HULL3):
        cid = self.clip(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{r}"/>')
        inner = Svg(self.w, self.h, self.rnd.randint(1, 999))
        inner._id = self._id + 500
        inner.add(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="{inner.lin([(0, SPACE), (1, "#101a38")])}"/>')
        inner.stars(stars, y, y + h, x, x + w)
        if planet:
            inner.planet(*planet)
        self.defs.extend(inner.defs[1:])
        self._id = inner._id
        self.add(f'<g clip-path="{cid}">{"".join(inner.body)}<path d="M{f(x)} {f(y + h * .1)} L{f(x + w * .4)} {f(y)}" stroke="#fff" stroke-width="{f(w * .08)}" opacity=".05"/></g>')
        self.add(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{r}" fill="none" stroke="{frame}" stroke-width="5"/>'
                 f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{r}" fill="none" stroke="{LIGHT}" stroke-width=".8" opacity=".5"/>')

    def console(self, x, y, w, h=26, screen=CYAN, lean=8, wave=True):
        self.add(f'<path d="M{f(x)} {f(y + h)} L{f(x + lean)} {f(y)} H{f(x + w - lean)} L{f(x + w)} {f(y + h)}Z" fill="{HULL3}"/>'
                 f'<path d="M{f(x + lean)} {f(y)} H{f(x + w - lean)}" stroke="{LIGHT}" stroke-width=".8" opacity=".5"/>')
        sw = (w - 2 * lean - 6)
        self.add(f'<rect x="{f(x + lean + 3)}" y="{f(y + 3)}" width="{f(sw)}" height="{f(h * .45)}" rx="2" fill="{screen}" opacity=".25"/>')
        if wave:
            pts = ' '.join(f'{f(x + lean + 5 + i * sw / 12)},{f(y + 3 + h * .22 + self.rnd.uniform(-h * .15, h * .15))}' for i in range(12))
            self.add(f'<polyline points="{pts}" fill="none" stroke="{screen}" stroke-width="1"/>')
        for i in range(int(w / 9)):
            c = self.rnd.choice([AMBER, CYAN, GREEN, RED, '#555'])
            self.add(f'<rect x="{f(x + lean + 2 + i * 8)}" y="{f(y + h * .7)}" width="4" height="3" rx="1" fill="{c}" opacity=".9"/>')
        self.glow(x + w / 2, y + h * .3, w * .5, screen, .15)

    def screen(self, x, y, w, h, c=CYAN, content='wave'):
        self.add(f'<rect x="{f(x - 3)}" y="{f(y - 3)}" width="{f(w + 6)}" height="{f(h + 6)}" rx="4" fill="{HULL3}"/>'
                 f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="2" fill="#06121a"/>')
        if content == 'wave':
            pts = ' '.join(f'{f(x + i * w / 30)},{f(y + h / 2 + math.sin(i * .9) * h * .25 * self.rnd.uniform(.4, 1))}' for i in range(31))
            self.add(f'<polyline points="{pts}" fill="none" stroke="{c}" stroke-width="1.3"/>')
        elif content == 'radar':
            cx, cy, r = x + w / 2, y + h / 2, min(w, h) * .42
            self.add(f'<g stroke="{c}" fill="none" opacity=".8"><circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}"/><circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r * .55)}"/><path d="M{f(cx - r)} {f(cy)}h{f(2 * r)}M{f(cx)} {f(cy - r)}v{f(2 * r)}"/></g>'
                     f'<path d="M{f(cx)} {f(cy)} L{f(cx + r)} {f(cy)} A{f(r)} {f(r)} 0 0 0 {f(cx + r * .7)} {f(cy - r * .7)}Z" fill="{c}" opacity=".35"/>')
        elif content == 'text':
            for i in range(int(h / 6)):
                self.add(f'<rect x="{f(x + 4)}" y="{f(y + 4 + i * 6)}" width="{f(self.rnd.uniform(w * .3, w - 8))}" height="2" fill="{c}" opacity=".7"/>')
        self.add(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="url(#scan)"/>')
        self.glow(x + w / 2, y + h / 2, max(w, h) * .7, c, .18)

    def door(self, x, y, w, h, c=HULL3, light=CYAN, open_=0):
        self.add(f'<path d="M{f(x)} {f(y + h)} V{f(y + 10)} L{f(x + 10)} {f(y)} H{f(x + w - 10)} L{f(x + w)} {f(y + 10)} V{f(y + h)}Z" fill="#0b0f16" stroke="{c}" stroke-width="5"/>')
        if open_ < 1:
            gap = w * open_ / 2
            self.add(f'<rect x="{f(x + 3)}" y="{f(y + 3)}" width="{f(w / 2 - 3 - gap)}" height="{f(h - 3)}" fill="{HULL2}"/>'
                     f'<rect x="{f(x + w / 2 + gap)}" y="{f(y + 3)}" width="{f(w / 2 - 3 - gap)}" height="{f(h - 3)}" fill="{HULL2}"/>')
            self.hazard(x + 3, y + h * .55, w / 2 - 3 - gap, 6, .7)
            self.hazard(x + w / 2 + gap, y + h * .55, w / 2 - 3 - gap, 6, .7)
        self.add(f'<rect x="{f(x + w / 2 - 8)}" y="{f(y - 8)}" width="16" height="4" rx="2" fill="{light}"/>')
        self.glow(x + w / 2, y - 6, 18, light, .4)

    def crates(self, x, y, n=3, k=1.0):
        cols = ['#5b6b3a', '#7a5a2a', '#3f5a6e', '#6e3f3f']
        for i in range(n):
            cx = x + (i % 3) * 26 * k - (i // 3) * 4
            cy = y - (i // 3) * 22 * k
            c = cols[(i * 7 + int(x)) % len(cols)]
            self.add(f'<rect x="{f(cx)}" y="{f(cy - 22 * k)}" width="{f(24 * k)}" height="{f(22 * k)}" fill="{c}" stroke="#0008" stroke-width="1"/>'
                     f'<path d="M{f(cx)} {f(cy - 22 * k)} L{f(cx + 24 * k)} {f(cy)}M{f(cx + 24 * k)} {f(cy - 22 * k)} L{f(cx)} {f(cy)}" stroke="#0005" stroke-width="1.4"/>'
                     f'<rect x="{f(cx + 4 * k)}" y="{f(cy - 18 * k)}" width="{f(8 * k)}" height="{f(4 * k)}" fill="{WHITE}" opacity=".5"/>')

    def pipes(self, y, n=3, c='#4a5668', w=None):
        w = w or self.w
        for i in range(n):
            yy = y + i * 7
            self.add(f'<path d="M0 {f(yy)}H{f(w)}" stroke="{c}" stroke-width="5"/><path d="M0 {f(yy - 1.5)}H{f(w)}" stroke="#fff" stroke-width=".8" opacity=".15"/>')
            for j in range(int(w / 60)):
                self.add(f'<rect x="{f(j * 60 + 20 + i * 13)}" y="{f(yy - 4)}" width="5" height="8" fill="#2a3240"/>')

    def beacon(self, x, y, c=RED, r=4):
        self.glow(x, y, r * 6, c, .45)
        self.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="{c}"/><circle cx="{f(x - r * .3)}" cy="{f(y - r * .3)}" r="{f(r * .35)}" fill="#fff" opacity=".7"/>')

    def astronaut(self, x, y, k=1.0, c='#d8dee8', visor=AMBER, flip=False):
        sx = -k if flip else k
        self.add(f'<g transform="translate({f(x)} {f(y)}) scale({f(sx)} {f(k)})">'
                 f'<rect x="-14" y="-38" width="10" height="20" rx="3" fill="#9aa4b2"/>'
                 f'<path d="M-9 -30 Q-10 -6 -8 0 H-1 L0 -14 L1 0 H8 Q10 -6 9 -30Z" fill="{c}"/>'
                 f'<path d="M-9 -28 L-16 -12 L-12 -10 L-6 -22M9 -28 L15 -14 L11 -12 L6 -22" fill="{c}"/>'
                 f'<circle cx="0" cy="-37" r="8" fill="{c}"/><path d="M-5 -39 Q0 -44 5 -39 Q5 -33 0 -33 Q-5 -33 -5 -39Z" fill="{visor}"/>'
                 f'<path d="M-3 -40 Q0 -42 2 -41" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>'
                 f'<rect x="-4" y="-24" width="8" height="5" rx="1" fill="#3a4658"/><circle cx="-2" cy="-21.5" r="1" fill="{GREEN}"/></g>')

    def person(self, x, y, k=1.0, c=HULL3, rim=CYAN):
        self.add(f'<g transform="translate({f(x)} {f(y)}) scale({f(k)})"><path d="M-9 0 V-24 Q-9 -30 0 -30 Q9 -30 9 -24 V0Z" fill="{c}"/><circle cx="0" cy="-36" r="6" fill="{c}"/>'
                 f'<path d="M9 -24 V0 M6 -40 A6 6 0 0 1 6 -32" stroke="{rim}" stroke-width="1" fill="none" opacity=".7"/></g>')

    def lens_flare(self, x, y, c=CYAN, k=1.0):
        self.glow(x, y, 30 * k, c, .5)
        self.add(f'<path d="M{f(x - 50 * k)} {f(y)}H{f(x + 50 * k)}M{f(x)} {f(y - 22 * k)}V{f(y + 22 * k)}" stroke="{WHITE}" stroke-width="1" opacity=".55"/><circle cx="{f(x)}" cy="{f(y)}" r="{f(3 * k)}" fill="{WHITE}"/>')

    def sparks(self, x, y, n=10, c=AMBER, spread=30):
        for _ in range(n):
            a = self.rnd.uniform(-3.1, 0); l = self.rnd.uniform(spread * .3, spread)
            self.add(f'<path d="M{f(x)} {f(y)} l{f(math.cos(a) * l)} {f(math.sin(a) * l)}" stroke="{c}" stroke-width="{f(self.rnd.uniform(.6, 1.4))}" stroke-linecap="round" opacity=".9"/>')
        self.glow(x, y, spread * .6, c, .6)

    def text_lines(self, x, y, n, c, w=30, gap=4):
        for i in range(n):
            self.add(f'<rect x="{f(x)}" y="{f(y + i * gap)}" width="{f(self.rnd.uniform(w * .4, w))}" height="1.6" fill="{c}" opacity=".8"/>')
