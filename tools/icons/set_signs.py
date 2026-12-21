"""Icons: signs and symbols, faces, hands, nature and small extras."""
from draw import K
from set_things import scroll, memo


def tick(g): g.R(1, 1, 16, 16, 'green').L(4, 8, 7, 11, 'white', 2, f=True).L(7, 11, 12, 5, 'white', 2, f=True)
def cross(g): g.L(3, 3, 13, 13, 'red', 3).L(13, 3, 3, 13, 'red', 3, o=False).L(3, 3, 13, 13, 'red', 3, o=False, f=True)
def plus(g): g.R(6, 1, 11, 16, 'green').R(1, 6, 16, 11, 'green').R(6, 5, 11, 12, 'green', o=False, f=True)
def ask(g): g.P([(3, 1), (13, 1), (15, 4), (14, 8), (10, 10), (10, 12), (7, 12), (7, 8), (11, 6), (10, 4), (6, 4), (6, 6), (3, 6)], 'red').R(7, 14, 10, 16, 'red')
def warn(g): g.P([(8.5, 1), (16, 15), (1, 15)], 'yellow').R(8, 6, 9, 10, K, o=False).R(8, 12, 9, 13, K, o=False)
def noentry(g): g.E(8.5, 8.5, 7.9, 7.9, 'red').R(4, 7, 13, 10, 'white', o=False, f=True)
def ban(g): g.E(8.5, 8.5, 7.9, 7.9, 'red').E(8.5, 8.5, 5.7, 5.7, 'white', f=True).L(4, 4, 12, 12, 'red', 2, o=False, f=True)
def stop(g): g.P([(5, 1), (12, 1), (16, 5), (16, 12), (12, 16), (5, 16), (1, 12), (1, 5)], 'red').R(4, 7, 13, 10, 'white', o=False, f=True)


def swap(g):   # a trade: two arrows passing
    g.R(1, 5, 11, 7, 'green').P([(10, 2), (16, 6), (10, 10)], 'green').R(10, 5, 11, 7, 'green', o=False, f=True)
    g.R(6, 12, 16, 14, 'red').P([(7, 9), (1, 13), (7, 17)], 'red').R(6, 12, 7, 14, 'red', o=False, f=True)


def redo(g):
    g.E(8.5, 9, 7.2, 7.2, 'blue').E(8.5, 9, 3.9, 3.9, K, o=False)
    for x in range(18):
        for y in range(18):
            if (x - 8.5) ** 2 + (y - 9) ** 2 < 11 or (x > 9 and y < 7 and x - 9 > 7 - y - 3):
                g.g[y][x] = None
    g.P([(9, 1), (16, 4), (9, 8)], 'blue')


def dot(c): return lambda g: g.E(8.5, 8.5, 7, 7, c)
def palm(g): [g.R(x, y, x + 1, 10, 'skin') for x, y in ((4, 3), (7, 1), (10, 1), (13, 4))]; g.P([(1, 8), (4, 10), (14, 9), (14, 13), (11, 16), (6, 16), (3, 12)], 'skin').R(4, 9, 13, 11, 'skin', o=False, f=True)
def thumb(g): g.R(1, 8, 4, 16, 'blue').P([(5, 8), (8, 1), (10, 2), (10, 7), (15, 7), (16, 9), (14, 16), (5, 16)], 'skin'); [g.L(11, y, 14, y, '#b07a50', o=False) for y in (10, 13)]
def eyes(g): [(g.E(x, 8.5, 3.6, 5.6, 'white'), g.E(x + 1, 9.5, 1.6, 2.6, K, o=False), g.X('#ffffff', (int(x), 8))) for x in (4.5, 12.5)]
def eye(g): g.P([(1, 9), (5, 4), (12, 4), (16, 9), (12, 13), (5, 13)], 'white').E(8.5, 8.5, 3.6, 3.6, 'blue').E(8.5, 8.5, 1.5, 1.5, K, o=False).X('#ffffff', (7, 7))


def word(rows, c): return lambda g: g.R(1, 2, 16, 15, c).A(2, 6, rows, w='#ffffff')
def digits(g): g.R(1, 2, 16, 15, 'blue').A(3, 6, ['.w..ww..ww..', 'ww....w...w.', '.w...w...w..', '.w..w.....w.', '.w..www.ww..'], w='#ffffff')
def inf(g): g.E(5, 8.5, 4.2, 4, 'purple').E(12, 8.5, 4.2, 4, 'purple').R(7, 7, 10, 10, 'purple', o=False, f=True).E(5, 8.5, 1.6, 1.5, K, o=False).E(12, 8.5, 1.6, 1.5, K, o=False)
def clock(g): g.E(8.5, 8.5, 7.9, 7.9, 'gold').E(8.5, 8.5, 6, 6, 'white', f=True).L(8, 4, 8, 8, K, o=False).L(8, 9, 12, 9, K, o=False)
def light(g): g.R(5, 1, 12, 16, 'dark').E(8.5, 4, 1.9, 1.9, 'red', o=False).E(8.5, 8.5, 1.9, 1.9, 'yellow', o=False).E(8.5, 13, 1.9, 1.9, 'green', o=False)


def face(mouth, c='yellow', brow=None, extra=()):
    def f(g):
        g.E(8.5, 8.5, 7.9, 7.9, c).R(5, 6, 6, 8, K, o=False).R(11, 6, 12, 8, K, o=False).X(K, *mouth)
        if brow:
            g.X(K, *brow)
        [g.X(*e) for e in extra]
    return f


SMILE = [(5, 11), (6, 12), (7, 13), (8, 13), (9, 13), (10, 13), (11, 12), (12, 11)]
FROWN = [(5, 13), (6, 12), (7, 11), (8, 11), (9, 11), (10, 11), (11, 12), (12, 13)]
ANGRY = [(4, 4), (5, 5), (6, 5), (13, 4), (12, 5), (11, 5)]


def sleep(g): g.E(7.5, 9.5, 6.9, 6.9, 'yellow').L(3, 9, 5, 9, K, o=False).L(9, 9, 11, 9, K, o=False).R(6, 12, 8, 13, K, o=False).A(12, 1, ['wwww', '..w.', '.w..', 'wwww'], w='#8ec6ff')
def sun(g): [g.R(*r, 'orange', f=True) for r in ((8, 1, 9, 16), (1, 8, 16, 9), (3, 3, 4, 4), (13, 3, 14, 4), (3, 13, 4, 14), (13, 13, 14, 14))]; g.E(8.5, 8.5, 4.8, 4.8, 'yellow')
def moon(g):
    g.E(8.5, 8.5, 7.4, 7.4, 'yellow')
    for x in range(18):
        for y in range(18):
            if (x - 12) ** 2 + (y - 6.5) ** 2 < 36:
                g.g[y][x] = None
    g.X('white', (13, 5), (12, 9), (15, 8))
def snow(g): [g.L(*l, 'sky', f=True) for l in ((8, 1, 8, 16), (1, 8, 16, 8), (3, 3, 13, 13), (13, 3, 3, 13))]; g.R(7, 7, 9, 9, 'white', o=False, f=True)
def cloud(g, y=0): g.E(5, 8 + y, 3.8, 3.4, 'white').E(12, 8 + y, 4.2, 3.6, 'white').E(8.5, 5.5 + y, 4.2, 4.4, 'white').R(3, 7 + y, 14, 10 + y, 'white', o=False, f=True)
def rain(g): cloud(g, -1); [g.L(x, 13, x - 1, 16, 'blue') for x in (5, 9, 13)]
def fog(g): cloud(g, -2); [g.L(a, y, b, y, 'silver') for a, b, y in ((1, 13, 12), (4, 16, 15))]
def sprout(g): g.L(8, 8, 8, 16, 'green', 2, f=True).E(4.5, 6, 3.9, 2.6, 'green', 25).E(12.5, 5, 4, 2.8, 'green', -30).R(4, 15, 13, 16, 'wood')
def leaf(g): g.L(8, 3, 8, 16, 'wood'); [(g.E(5, y, 3, 1.8, 'green', 25), g.E(12, y, 3, 1.8, 'green', -25)) for y in (12, 8, 4)]
def boom(g):
    import math
    for r, c in ((8.3, 'red'), (6, 'orange'), (3.6, 'yellow')):
        g.P([(8.5 + (r if i % 2 == 0 else r * .62) * math.sin(math.pi * i / 8), 8.5 - (r if i % 2 == 0 else r * .62) * math.cos(math.pi * i / 8)) for i in range(16)], c, o=r > 8)
def sparkle(g): g.P([(7, 1), (9, 7), (14, 9), (9, 11), (7, 16), (5, 11), (1, 9), (5, 7)], 'yellow').P([(14, 1), (15, 3), (16, 4), (15, 5), (14, 7), (13, 5), (12, 4), (13, 3)], 'white').E(14, 14, 1.5, 1.5, 'white')
def gem(g): g.P([(4, 2), (13, 2), (16, 7), (8.5, 16), (1, 7)], 'sky').L(2, 7, 15, 7, '#3f8fbb', o=False).L(6, 7, 8, 14, '#3f8fbb', o=False).L(11, 7, 9, 14, '#3f8fbb', o=False)
def disk(g): g.R(1, 1, 16, 16, 'blue').R(5, 1, 12, 6, 'silver').R(10, 2, 11, 4, 'dark', o=False, f=True).R(4, 9, 13, 16, 'white')
def bill(g): g.P([(1, 1), (5, 4), (1, 6)], 'white').P([(16, 1), (12, 4), (16, 6)], 'white').R(1, 7, 16, 15, 'green').E(8.5, 11, 2.7, 2.7, 'cream', f=True).X('#2a6b2e', (3, 9), (14, 9), (3, 13), (14, 13), (8, 10), (9, 10), (8, 12), (9, 12), (8, 11))
def phone(g): g.P([(2, 1), (6, 1), (7, 6), (5, 8), (9, 12), (11, 10), (16, 11), (16, 15), (12, 16), (5, 12), (1, 5)], 'red')
def tape(g): g.R(1, 4, 16, 14, 'dark').R(3, 6, 14, 10, 'cream', f=True).E(5.5, 8, 1.6, 1.6, 'gray').E(11.5, 8, 1.6, 1.6, 'gray')
def abacus(g): g.R(1, 1, 16, 16, 'wood').R(3, 3, 14, 14, 'dark', f=True); [g.R(x, y, x + 1, y + 1, c, o=False) for y, xs, c in ((4, (4, 6, 12), 'red'), (8, (4, 10, 12), 'yellow'), (12, (4, 6, 8), 'sky')) for x in xs]
def scales(g): g.L(8, 2, 8, 15, 'gold', 2, f=True).L(2, 4, 15, 4, 'gold').R(5, 15, 12, 16, 'gold').P([(1, 10), (6, 10), (5, 12), (2, 12)], 'gold').P([(11, 10), (16, 10), (15, 12), (12, 12)], 'gold').L(3, 5, 3, 9, 'silver', o=False).L(14, 5, 14, 9, 'silver', o=False)
def picture(g): g.R(1, 2, 16, 15, 'wood').R(3, 4, 14, 13, 'sky', f=True).P([(3, 13), (7, 7), (10, 11), (12, 9), (14, 13)], 'green', o=False).X('yellow', (12, 5), (13, 5), (12, 6), (13, 6))
def camera(g): g.R(1, 7, 11, 15, 'dark').P([(12, 10), (16, 7), (16, 15), (12, 12)], 'gray').E(4, 4, 2.8, 2.8, 'silver').E(9.5, 4, 2.8, 2.8, 'silver').X('red', (3, 9), (4, 9))
def pants(g): g.P([(3, 1), (14, 1), (15, 16), (10, 16), (8.5, 6), (7, 16), (2, 16)], 'blue').R(3, 1, 14, 2, 'wood', o=False)
def shades(g): g.L(1, 6, 16, 6, 'dark').R(1, 6, 7, 10, 'dark').R(10, 6, 16, 10, 'dark').X('#ffffff', (3, 7), (2, 8), (12, 7), (11, 8))
def candle(g): g.R(6, 7, 11, 16, 'cream').P([(8.5, 1), (10, 4), (8.5, 6), (7, 4)], 'orange')
def pin(g): g.L(8, 9, 8, 16, 'silver', 2, f=True).E(8.5, 5.8, 4.9, 4.9, 'red').X('#ffffff', (6, 3), (7, 3), (6, 4))
def news(g): g.R(1, 2, 16, 15, 'white').R(3, 4, 14, 5, 'dark', o=False, f=True).R(3, 8, 8, 13, 'blue', o=False); [g.L(10, y, 14, y, 'gray', o=False) for y in (8, 10, 12)]
def temple(g): g.P([(8.5, 1), (16, 6), (1, 6)], 'white'); [g.R(x, 7, x + 1, 13, 'white') for x in (3, 8, 13)]; g.R(1, 14, 16, 16, 'white')
def idcard(g): g.R(1, 3, 16, 14, 'white').R(3, 5, 7, 11, 'sky', f=True).E(5, 7.4, 1.5, 1.5, 'skin', o=False).R(4, 10, 6, 11, 'red', o=False, f=True); [g.L(10, y, 14, y, 'gray', o=False) for y in (6, 8, 10)]
def ring(g): g.E(8.5, 11, 5.6, 5.4, 'gold').E(8.5, 11, 3.3, 3.2, K, o=False).P([(6, 1), (11, 1), (13, 3), (8.5, 7), (4, 3)], 'sky'); [g.g[y].__setitem__(x, None) for x in range(18) for y in range(18) if (x - 8.5) ** 2 + (y - 11) ** 2 < 6]
def scissors(g): g.L(4, 1, 11, 12, 'silver', 2).L(12, 1, 5, 12, 'silver', 2).E(4, 13.5, 2.7, 2.7, 'red').E(13, 13.5, 2.7, 2.7, 'red').X(K, (4, 13), (4, 14), (13, 13), (13, 14))
def ruler(g): g.P([(2, 1), (16, 15), (2, 15)], 'yellow').P([(5, 9), (8, 12), (5, 12)], K, o=False).X('#b8851d', (3, 5), (3, 8), (3, 11))
def wind(g): [g.L(a, y, b, y, 'white', 2, f=True) for a, b, y in ((1, 11, 3), (4, 15, 8), (2, 9, 13))]
def siren(g): g.P([(4, 13), (5, 5), (12, 5), (13, 13)], 'red').R(2, 13, 15, 16, 'gray').R(8, 7, 9, 11, 'yellow', o=False, f=True).X('yellow', (8, 2), (9, 2), (2, 4), (3, 5), (15, 4), (14, 5))
def party(g): g.P([(6, 6), (11, 11), (1, 16)], 'yellow').L(5, 9, 8, 12, 'red', o=False).L(4, 12, 5, 13, 'red', o=False).X('red', (10, 2), (15, 7), (13, 13)).X('sky', (14, 2), (8, 3), (15, 11)).X('green', (12, 5), (5, 2), (16, 4)).X('pink', (13, 8), (10, 5), (9, 6))
def nails(g): g.P([(4, 6), (13, 6), (14, 16), (3, 16)], 'skin'); [g.R(x, 2, x + 1, 6, 'pink') for x in (4, 7, 10, 13)]
def arrow(up): return lambda g: g.R(6, 7 if up else 1, 11, 16 if up else 10, 'blue').P([(8.5, 1), (15, 8), (2, 8)] if up else [(8.5, 16), (15, 9), (2, 9)], 'blue').R(6, 7, 11, 10, 'blue', o=False, f=True)
def wave(g): palm(g); g.L(1, 2, 2, 1, 'yellow', o=False).L(16, 1, 17, 2, 'yellow', o=False)
def writing(g): scroll(g)

def stopwatch(g): g.R(7, 1, 10, 3, 'silver').L(14, 3, 15, 4, 'silver', 1).E(8.5, 10, 6.9, 6.6, 'silver').E(8.5, 10, 5, 4.9, 'white', f=True).L(8, 6, 8, 10, 'red', o=False).L(9, 10, 11, 12, K, o=False)
def alarm(g): g.E(4, 4, 3, 3, 'gold').E(13, 4, 3, 3, 'gold').L(4, 14, 3, 16, 'gray').L(13, 14, 14, 16, 'gray').E(8.5, 9.5, 6.3, 6.3, 'red').E(8.5, 9.5, 4.4, 4.4, 'white', f=True).L(8, 6, 8, 9, K, o=False).L(8, 10, 11, 10, K, o=False)
def hourglass(g): g.P([(4, 3), (13, 3), (13, 5), (9, 8.5), (13, 12), (13, 14), (4, 14), (4, 12), (8, 8.5), (4, 5)], 'sky').P([(6, 5), (11, 5), (9, 7), (8, 7)], 'yellow', o=False, f=True).P([(8.5, 10), (12, 13), (5, 13)], 'yellow', o=False, f=True).R(2, 1, 15, 2, 'wood').R(2, 15, 15, 16, 'wood')
def pause(g): g.R(3, 2, 7, 15, 'yellow').R(10, 2, 14, 15, 'yellow')
def skip(g, back=False, bar=False):
    tris = [[(1, 3), (8, 8.5), (1, 14)], [(8, 3), (15 - 2 * bar, 8.5), (8, 14)]]
    [g.P([(17 - x, y) if back else (x, y) for x, y in t], 'yellow') for t in tris]
    if bar:
        g.R(1, 3, 2, 14, 'yellow') if back else g.R(15, 3, 16, 14, 'yellow')
def hide(g): eye(g); g.L(3, 14, 13, 4, 'red', 2, f=True)


ICONS = {'⏱': stopwatch, '⏰': alarm, '⏳': hourglass, '⏸': pause, '⏩': skip, '⏪': lambda g: skip(g, True), '⏭': lambda g: skip(g, False, True), '⏮': lambda g: skip(g, True, True), '🙈': hide,
         '✅': tick, '❌': cross, '➕': plus, '❓': ask, '⚠': warn, '⛔': noentry, '🚫': ban, '🛑': stop, '🔁': swap, '🔄': redo, '🔴': dot('red'), '🟢': dot('green'), '✋': palm, '👋': wave, '👍': thumb,
         '👀': eyes, '👁': eye, '🆕': word(['w..w.ww.w.w.w', 'ww.w.w..w.w.w', 'w.ww.ww.w.w.w', 'w..w.w..www.w', 'w..w.ww..w.w.'], 'blue'), '🆓': word(['ww.ww..ww.ww.', 'w..w.w.w..w..', 'ww.ww..ww.ww.', 'w..w.w.w..w..', 'w..w.w.ww.ww.'], 'green'),
         '🔢': digits, '♾': inf, '🕒': clock, '🚦': light, '🙂': face(SMILE), '😊': face(SMILE, extra=(('#ee8429', (3, 10), (14, 10)),)), '😕': face([(6, 12), (7, 12), (8, 12), (9, 11), (10, 11), (11, 11)]),
         '😠': face(FROWN, 'red', ANGRY), '😤': face([(6, 12), (7, 12), (8, 12), (9, 12), (10, 12), (11, 12)], 'orange', ANGRY, (('white', (2, 13), (1, 14), (15, 13), (16, 14)),)), '😴': sleep,
         '☀': sun, '🌙': moon, '❄': snow, '🌧': rain, '🌫': fog, '🌱': sprout, '🌿': leaf, '💥': boom, '✨': sparkle, '💎': gem, '💾': disk, '💸': bill, '📞': phone, '📼': tape, '🧮': abacus, '⚖': scales,
         '🖼': picture, '🎥': camera, '👖': pants, '🕶': shades, '🕯': candle, '📍': pin, '📰': news, '🏛': temple, '🪪': idcard, '💍': ring, '✂': scissors, '📐': ruler, '💨': wind, '🚨': siren, '🎉': party,
         '💅': nails, '⬆': arrow(True), '⬇': arrow(False)}
