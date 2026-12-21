"""The pixel pen for the site's icons: an 18x18 grid, shapes with a highlight on the top-left, a shade on the bottom-right
and a near-black outline (the same style as src/lib/pixelArt.js)."""
import math

N = 18
K = '#140c04'
# color ramps: (highlight, base, shade)
C = dict(
    gold=('#f6e2a0', '#d0a33f', '#8e6420'), yellow=('#fff3ae', '#f6c93b', '#b8851d'), leather=('#c9793f', '#97491f', '#5e2a10'),
    wood=('#b98452', '#8a5a32', '#573519'), white=('#ffffff', '#e9e4da', '#b3aa9c'), cream=('#fff8e2', '#f0deb4', '#bfa577'),
    silver=('#ffffff', '#c3cad2', '#7f8994'), gray=('#a9adb3', '#767b83', '#4a4e55'), dark=('#5b5450', '#38322f', '#221d1b'),
    red=('#ff8d7d', '#dd3f35', '#93211f'), green=('#a5ec85', '#4fae45', '#2a6b2e'), blue=('#8ec6ff', '#3c82d6', '#224d8f'),
    sky=('#d8f4ff', '#7fd0f0', '#3f8fbb'), purple=('#d3a6ff', '#8f55cf', '#583084'), orange=('#ffc27a', '#ee8429', '#a4500f'),
    pink=('#ffc2dc', '#ee77ab', '#a8426f'), skin=('#ffdcb5', '#e8b182', '#b07a50'), teal=('#93f0df', '#2fae9b', '#1a6b61'))


class Grid:
    def __init__(self):
        self.g = [[None] * N for _ in range(N)]

    # paint a set of cells. o: draw the outline ring over what's under it. f: flat (no highlight or shade)
    def cells(self, m, c, o=True, f=False):
        m = {(x, y) for x, y in m if 0 <= x < N and 0 <= y < N}
        if o:
            for x, y in m:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = x + dx, y + dy
                    if (a, b) not in m and 0 <= a < N and 0 <= b < N:
                        self.g[b][a] = K
        ramp = C.get(c, (c, c, c))
        for x, y in m:
            lo = (x + 1, y) not in m or (x, y + 1) not in m
            hi = (x - 1, y) not in m or (x, y - 1) not in m
            self.g[y][x] = ramp[1] if f or (lo and hi) else ramp[2] if lo else ramp[0] if hi else ramp[1]
        return self

    def R(self, x0, y0, x1, y1, c, **k):
        return self.cells({(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}, c, **k)

    def E(self, cx, cy, rx, ry, c, a=0, **k):   # ellipse, a = tilt in degrees
        s, t = math.sin(math.radians(a)), math.cos(math.radians(a))
        m = set()
        for x in range(N):
            for y in range(N):
                u, v = (x - cx) * t + (y - cy) * s, -(x - cx) * s + (y - cy) * t
                if (u / rx) ** 2 + (v / ry) ** 2 <= 1:
                    m.add((x, y))
        return self.cells(m, c, **k)

    def ball(self, cx, cy, rx, ry, a, c, **k):   # a football: pointed ends
        s, t = math.sin(math.radians(a)), math.cos(math.radians(a))
        m = set()
        for x in range(N):
            for y in range(N):
                u, v = (x - cx) * t + (y - cy) * s, -(x - cx) * s + (y - cy) * t
                if abs(u) <= rx and abs(v) <= ry * (1 - (abs(u) / rx) ** 1.9) + 0.15:
                    m.add((x, y))
        return self.cells(m, c, **k)

    def P(self, pts, c, **k):   # polygon through pixel centers (edges included)
        m = set()
        for x in range(N):
            for y in range(N):
                inside, n = False, len(pts)
                for i in range(n):
                    (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % n]
                    if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                        inside = not inside
                    d = math.hypot(x2 - x1, y2 - y1) or 1
                    t = max(0, min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / d / d))
                    if math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)) <= 0.36:
                        inside = True
                        break
                if inside:
                    m.add((x, y))
        return self.cells(m, c, **k)

    def L(self, x0, y0, x1, y1, c, w=1, **k):   # line, w pixels thick
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        m = set()
        for i in range(n + 1):
            x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
            m |= {(x + a, y + b) for a in range(w) for b in range(w)}
        k.setdefault('f', w == 1)
        return self.cells(m, c, **k)

    def X(self, c, *pts):   # single pixels, no outline
        col = C[c][1] if c in C else c
        for x, y in pts:
            if 0 <= x < N and 0 <= y < N:
                self.g[y][x] = col
        return self

    def A(self, x, y, rows, **colors):   # a little ascii stamp
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.':
                    self.X(colors.get(ch, K), (x + i, y + j))
        return self
