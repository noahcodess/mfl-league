"""Builds the site's pixel icons: draws every icon and packs them into one color font (public/icons/MFL Icons.woff2), so an
emoji anywhere on the site shows our pixel art. Also writes src/styles/icons.css and a contact sheet to look at.
Run: python3 tools/icons/build.py [contact sheet path]"""
import sys
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from draw import Grid, N
import set_league, set_things, set_signs, set_drawn

ROOT = Path(__file__).parents[2]
UPM, PX = 1800, 122   # an icon is about 1.22em tall, like a normal emoji
ICONS = {**set_league.ICONS, **set_things.ICONS, **set_signs.ICONS, **set_drawn.ICONS}


def outline(cells, dx=0, dy=0):
    """The outer edges of a set of pixels as closed loops (font units), moved by dx, dy pixels."""
    edges = {}
    for x, y in cells:
        for side, a, b in (((x, y - 1), (x, y), (x + 1, y)), ((x + 1, y), (x + 1, y), (x + 1, y + 1)), ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x - 1, y), (x, y + 1), (x, y))):
            if side not in cells:
                edges.setdefault(a, []).append(b)
    pen = TTGlyphPen(None)
    at = lambda p: (round((p[0] + dx) * PX), round((N - p[1] - dy) * PX) - 400)
    while edges:
        start = next(iter(edges))
        loop, p = [], start
        while True:
            q = edges[p].pop()
            if not edges[p]:
                del edges[p]
            loop.append(p)
            p = q
            if p == start:
                break
        flat = [v for i, v in enumerate(loop) if not (loop[i - 1][0] == v[0] == loop[(i + 1) % len(loop)][0] or loop[i - 1][1] == v[1] == loop[(i + 1) % len(loop)][1])]
        pen.moveTo(at(flat[0]))
        [pen.lineTo(at(v)) for v in flat[1:]]
        pen.closePath()
    return pen.glyph()


def main():
    empty = TTGlyphPen(None).glyph()
    glyphs, order, cmap, layers, colors, art = {'.notdef': empty, 'vs16': empty}, ['.notdef', 'vs16'], {0xFE0F: 'vs16'}, {}, [], {}
    for ch, fn in ICONS.items():
        g = Grid()
        fn(g)
        cp, name = ord(ch), f'u{ord(ch):X}'
        art[ch] = g.g
        px = {(x, y): g.g[y][x] for x in range(N) for y in range(N) if g.g[y][x]}
        xs, ys = [x for x, _ in px], [y for _, y in px]
        mv = ((N - 1 - min(xs) - max(xs)) / 2, (N - 1 - min(ys) - max(ys)) / 2)   # every icon sits dead center in its box
        used = sorted(set(px.values()), key=lambda c: -sum(v == c for v in px.values()))
        order.append(name)
        glyphs[name], cmap[cp], layers[name] = outline(set(px), *mv), name, []
        for i, c in enumerate(used):   # each layer also fills what's painted later on top of it, so no hairline gaps show
            if c not in colors:
                colors.append(c)
            ln = f'{name}.{i}'
            order.append(ln)
            glyphs[ln] = outline({p for p, v in px.items() if used.index(v) >= i}, *mv)
            layers[name].append((ln, colors.index(c)))
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap, uvs=[(cp, 0xFE0F, None) for cp in cmap if cp != 0xFE0F])
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (0 if n == 'vs16' else N * PX, 0) for n in order})
    fb.setupHorizontalHeader(ascent=1700, descent=-400)
    fb.setupOS2(sTypoAscender=1700, sTypoDescender=-400, usWinAscent=1800, usWinDescent=400)
    fb.setupNameTable({'familyName': 'MFL Icons', 'styleName': 'Regular'})
    fb.setupPost()
    fb.setupCOLR(layers)
    fb.setupCPAL([[tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1.0,) for c in colors]])
    fb.font.flavor = 'woff2'
    out = ROOT / 'public' / 'icons'
    out.mkdir(parents=True, exist_ok=True)
    fb.save(out / 'MFL Icons.woff2')
    rng = ', '.join(f'U+{cp:X}' for cp in sorted(cmap))
    (ROOT / 'src/styles/icons.css').write_text(
        "/* The site's own pixel icons (made by tools/icons/build.py, don't edit): any of these emojis shows our pixel art. */\n"
        f"@font-face {{ font-family: 'MFL Icons'; src: url('/icons/MFL Icons.woff2') format('woff2'); font-weight: 100 900; font-display: block;\n  unicode-range: {rng}; }}\n:where(button, select, option, input, textarea) {{ font-family: 'MFL Icons', Arial, sans-serif; }}\n", encoding='utf-8')
    if len(sys.argv) > 1:
        from PIL import Image
        s, cols = 5, 14
        im = Image.new('RGB', (cols * (N * s + 14), -(-len(art) // cols) * (N * s + 14)), '#24170f')
        for i, g in enumerate(art.values()):
            ox, oy = i % cols * (N * s + 14) + 7, i // cols * (N * s + 14) + 7
            for y in range(N):
                for x in range(N):
                    if g[y][x]:
                        im.paste(g[y][x], (ox + x * s, oy + y * s, ox + x * s + s, oy + y * s + s))
        im.save(sys.argv[1])
    print(len(art), 'icons,', (out / 'MFL Icons.woff2').stat().st_size // 1024, 'KB')


main()
