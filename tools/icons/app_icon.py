"""Draws the site's app icon: the MFL logo glowing on a pixel art swirl in shades of brown. Saves the sizes phones, tablets and
browser tabs ask for (public/icons/App Icon *.png and public/favicon.png). Run: python3 tools/icons/app_icon.py"""
import math
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).parents[2]
GRID, PX = 64, 16   # the swirl is 64 x 64 big pixels, drawn at 1024
SHADES = ['#1a0d06', '#22120a', '#2c180c', '#382010', '#472a15', '#58361b', '#6d4523', '#85572d']
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def swirl():
    im, c = Image.new('RGB', (GRID, GRID)), (GRID - 1) / 2
    for y in range(GRID):
        for x in range(GRID):
            dx, dy = (x - c) / c, (y - c) / c
            r, a = math.hypot(dx, dy), math.atan2(dy, dx)
            arm = 0.5 + 0.5 * math.sin(2 * a + 15 * r ** 0.8 + 0.35 * math.sin(3 * a))   # two ribbons winding out from the middle
            v = 0.6 + (arm ** 1.25) * (5.6 - 1.5 * r) + 2.2 * math.exp(-(r / 0.5) ** 2) - 1.0 * max(0, r - 0.95)   # brighter near the logo, darker at the corners
            if 0.72 < arm < 0.84:
                v += 0.9   # a lit edge along each ribbon
            v += (BAYER[y % 4][x % 4] / 16 - 0.47) * 1.0   # dithering: the shades melt into each other in pixels
            im.putpixel((x, y), rgb(SHADES[max(0, min(len(SHADES) - 1, round(v)))]))
    return im


def sparkle(im):   # a few warm glints riding the swirl
    for x, y, big in ((7, 14, 1), (55, 10, 0), (58, 44, 1), (10, 52, 0), (31, 4, 0), (4, 33, 0), (50, 58, 0)):
        im.putpixel((x, y), rgb('#ffd98a'))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if big else ():
            im.putpixel((x + dx, y + dy), rgb('#b9803f'))
    return im


def icon(logo_share=0.7, bg=None):
    size = GRID * PX
    out = (bg or sparkle(swirl())).resize((size, size), Image.NEAREST).convert('RGBA')
    logo = Image.open(ROOT / 'src/data/logos/mfl-light.png').convert('RGBA')
    logo = logo.crop(logo.getbbox())
    k = size * logo_share / max(logo.size)
    logo = logo.resize((round(logo.width * k), round(logo.height * k)), Image.LANCZOS)
    at = ((size - logo.width) // 2, (size - logo.height) // 2)
    solid = logo.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    mask = Image.new('L', (size, size))
    mask.paste(solid, at)
    for grow, color, power in ((46, '#ffb45a', 0.5), (18, '#ffdf9e', 0.55)):   # the glow, in the swirl's own big pixels
        g = mask.filter(ImageFilter.GaussianBlur(grow)).resize((GRID * 2, GRID * 2), Image.BOX).point(lambda v: round(v / 255 * 9) / 9 * 255 * power).resize((size, size), Image.NEAREST)
        out.paste(Image.new('RGBA', out.size, color), (0, 0), g)
    shadow = Image.new('L', (size, size))
    shadow.paste(solid, (at[0] + 10, at[1] + 12))
    edge = mask.filter(ImageFilter.MaxFilter(17))   # a dark outline so the white logo stands off the glow
    for m, c in ((shadow.filter(ImageFilter.MaxFilter(17)), '#0d0603'), (edge, '#0d0603')):
        out.paste(Image.new('RGBA', out.size, c), (0, 0), m)
    out.paste(logo, at, solid)
    return out.convert('RGB')


if __name__ == '__main__':
    out = ROOT / 'public' / 'icons'
    full = icon()
    for s in (180, 192, 512):
        full.resize((s, s), Image.LANCZOS).save(out / f'App Icon {s}.png', optimize=True)
    icon(0.56).resize((512, 512), Image.LANCZOS).save(out / 'App Icon Round 512.png', optimize=True)   # Android crops icons to a circle: more room around the logo
    icon(0.88).resize((96, 96), Image.LANCZOS).save(ROOT / 'public' / 'favicon.png', optimize=True)   # tiny in a browser tab: the logo fills it
    full.save('/tmp/app.png')
    print('App icons saved')
