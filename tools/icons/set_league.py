"""Icons: trophies, medals, football and the league."""
from draw import K


def star(g, cx=8.5, cy=8.5, r=8, c='yellow', **k):
    import math
    pts = [(cx + (r if i % 2 == 0 else r * .45) * math.sin(math.pi * i / 5), cy - (r if i % 2 == 0 else r * .45) * math.cos(math.pi * i / 5)) for i in range(10)]
    return g.P(pts, c, **k)


def craft_bowl(g):   # the MFL Craft Bowl trophy: a tilted football on a tapered tower, in soft gold
    rows = ['.........hhhhh....', '.......hhwgwgd....', '.....hhwgwgggd....', '....hhwgwggggd....', '....hwgwggggd.....', '....hggggggdd.....', '....dgggdddk......',
            '....kkkkkkk.......', '......khggdk......', '......khggdk......', '.....khgggddk.....', '.....khgggddk.....', '....khgggggddk....', '....kkkkkkkkkk....', '...hhhhhhhhhhhd...', '...gdddddddddddd..'[:15] + '...']
    pen = dict(h='#f0d78c', w='#fffbe6', g='#d0a33f', d='#8e6420', k=K)
    solid = {(x, y + 1) for y, r in enumerate(rows) for x, ch in enumerate(r) if ch in 'hwgd'}
    g.cells(solid, 'gold').A(0, 1, rows, **pen)


def cup(g):   # the Commissioner's Cup: a two-handled cup on a wood base with a plaque
    g.R(1, 3, 3, 8, 'gold', f=True).R(14, 3, 16, 8, 'gold', f=True)
    g.X(K, (2, 4), (2, 5), (2, 6), (3, 4), (3, 5), (3, 6), (15, 4), (15, 5), (15, 6), (14, 4), (14, 5), (14, 6))
    g.P([(4, 1), (13, 1), (13, 6), (11, 10), (6, 10), (4, 6)], 'gold')
    g.R(4, 1, 13, 1, 'gold', o=False).R(8, 11, 9, 12, 'gold').R(4, 13, 13, 16, 'wood').R(7, 14, 10, 15, 'gold', o=False, f=True)
    star(g, 8.5, 5.6, 2.8, '#fff3c4', o=False)


def medal(g, c='gold', r1='red', r2='blue', mark='star'):
    g.P([(3, 1), (7, 1), (10, 7), (7, 8)], r1).P([(14, 1), (10, 1), (7, 7), (10, 8)], r2)
    g.E(8.5, 11.5, 5.3, 5.3, c)
    if mark == 'star':
        star(g, 8.5, 11.6, 3.2, '#fff3c4', o=False)
    else:
        g.A(7, 9, mark, w='#ffffff')


def second(g): medal(g, 'silver', 'blue', 'blue', ['www.', '..w.', '.w..', 'w...', 'www.'])


def rosette(g):   # a Craft Bowl trip: a ribbon rosette with a football
    g.P([(4, 10), (8, 10), (6, 16), (3, 15)], 'blue').P([(13, 10), (9, 10), (11, 16), (14, 15)], 'blue')
    g.E(8.5, 7, 6.6, 6.6, 'blue').E(8.5, 7, 4.6, 4.6, 'cream').ball(8.5, 7, 3.6, 2.2, -30, 'leather', o=False)


def crown(g):
    g.P([(1, 5), (5, 9), (8.5, 2), (12, 9), (16, 5), (15, 14), (2, 14)], 'gold').R(2, 13, 15, 15, 'gold')
    g.X('red', (8, 14), (9, 14)).X('sky', (4, 14), (13, 14)).X('#fff3c4', (1, 4), (8, 1), (9, 1), (16, 4)).X('red', (8, 9), (9, 9), (8, 10), (9, 10))


def football(g):
    g.ball(8.5, 8.5, 9.6, 5.3, -40, 'leather')
    g.L(3, 11, 5, 14, 'white', o=False).L(12, 3, 14, 6, 'white', o=False)
    g.L(6, 10, 11, 6, 'white', o=False).X('white', (6, 8), (8, 7), (10, 5), (7, 11), (9, 10), (11, 8))


def stadium(g):
    g.E(8.5, 9.5, 8, 6.3, 'gray').E(8.5, 8.6, 6.2, 4, 'red').E(8.5, 9.3, 4.6, 2.7, 'green')
    g.X('white', (8, 8), (8, 9), (8, 10), (6, 9), (10, 9))
    g.R(1, 1, 3, 3, 'yellow').R(14, 1, 16, 3, 'yellow').L(2, 4, 2, 7, 'gray', o=False).L(15, 4, 15, 7, 'gray', o=False)


def goalpost(g):
    g.L(3, 1, 3, 9, 'yellow', 2, f=True).L(13, 1, 13, 9, 'yellow', 2, f=True).R(3, 9, 14, 10, 'yellow').R(8, 11, 9, 16, 'yellow')


def helmet(g):
    g.E(7.6, 7.8, 6.8, 6.6, 'red').R(9, 9, 15, 13, K, o=False).P([(9, 8), (12, 8), (11, 14), (8, 14)], 'red', o=False)
    g.L(11, 9, 16, 9, 'silver', o=False).L(11, 12, 16, 12, 'silver', o=False).L(16, 9, 16, 14, 'silver', o=False).L(11, 14, 16, 14, 'silver', o=False)
    g.L(4, 2, 9, 1, 'white', o=False).X('white', (3, 3), (10, 2)).X(K, (7, 9), (8, 9), (7, 10), (8, 10))


def whistle(g):
    g.E(6.5, 11, 4.9, 4.7, 'silver').R(7, 7, 16, 10, 'silver').E(6.5, 11, 2, 2, 'dark').L(12, 2, 9, 6, 'red')


def jersey(g):
    g.P([(5, 2), (12, 2), (16, 5), (14, 9), (12, 8), (12, 15), (5, 15), (5, 8), (3, 9), (1, 5)], 'blue')
    g.R(7, 2, 10, 3, K, o=False).A(7, 7, ['ww.w', '.w.w', '.w.w', '.w.w'], w='#ffffff')


def cap(g):
    g.E(8, 9, 6.3, 6.3, 'red').R(1, 10, 15, 16, K, o=False).P([(8, 10), (15, 10), (16, 12), (8, 12)], 'red')
    g.R(2, 9, 13, 10, 'red', o=False).X('white', (8, 2)).R(6, 5, 8, 7, 'white', o=False, f=True)
    for x in range(18):
        for y in range(13, 18):
            g.g[y][x] = None
    for x in range(0, 8):
        g.g[12][x] = None


def headset(g):
    g.E(8.5, 9, 7.3, 7.6, 'dark').E(8.5, 9.6, 5.2, 5.8, K, o=False)
    for x in range(4, 14):
        for y in range(5, 18):
            if (x - 8.5) ** 2 / 20 + (y - 10) ** 2 / 25 < 1:
                g.g[y][x] = None
    for x in range(18):
        for y in range(15, 18):
            g.g[y][x] = None
    g.R(1, 8, 4, 13, 'red').R(13, 8, 16, 13, 'red').L(4, 15, 9, 15, 'dark').R(9, 14, 10, 16, 'silver')


def fight(g):   # crossed swords: a rivalry
    g.L(2, 2, 11, 11, 'silver', 2).L(14, 2, 5, 11, 'silver', 2)
    g.L(8, 13, 13, 8, 'gold', 1).L(9, 13, 4, 8, 'gold', 1).L(13, 13, 14, 14, 'wood', 2).L(3, 13, 2, 14, 'wood', 2)


def shield(g):
    g.P([(2, 2), (15, 2), (15, 9), (8.5, 16), (2, 9)], 'blue').P([(8.5, 4), (13, 4), (13, 8.5), (8.5, 13)], 'white', o=False, f=True)


def target(g):
    g.E(8.5, 8.5, 7.9, 7.9, 'red').E(8.5, 8.5, 5.7, 5.7, 'white', o=False, f=True).E(8.5, 8.5, 3.7, 3.7, 'red', o=False, f=True).E(8.5, 8.5, 1.6, 1.6, 'white', o=False, f=True)


def runner(g):
    g.E(10.5, 3, 2.3, 2.3, 'red').P([(7, 6), (11, 6), (10, 11), (7, 11)], 'red').L(6, 7, 3, 10, 'skin', 2).L(11, 8, 14, 9, 'skin', 2)
    g.L(8, 11, 11, 13, 'white', 2).L(11, 13, 11, 15, 'white', 2).L(7, 11, 4, 14, 'white', 2).L(4, 14, 2, 14, 'white', 2)


def hands(g):   # hands up: a catch
    g.P([(1, 6), (4, 3), (7, 9), (7, 16), (3, 16), (1, 11)], 'skin').P([(16, 6), (13, 3), (10, 9), (10, 16), (14, 16), (16, 11)], 'skin')
    g.ball(8.5, 3.8, 4.6, 2.8, -20, 'leather').L(7, 4, 10, 3, 'white', o=False)


def cleat(g):
    g.P([(2, 3), (7, 3), (9, 7), (15, 9), (16, 12), (2, 12)], 'dark').R(2, 12, 16, 13, 'white', o=False, f=True)
    g.X('white', (8, 5), (9, 6), (10, 7), (11, 7)).R(3, 14, 4, 15, 'silver', f=True).R(8, 14, 9, 15, 'silver', f=True).R(13, 14, 14, 15, 'silver', f=True)


def flag(g, c='red'): g.L(3, 1, 3, 16, 'wood', 2).P([(5, 2), (15, 3), (12, 6), (15, 9), (5, 10)], c)


def checkered(g):
    g.L(2, 1, 2, 16, 'wood', 2).R(4, 2, 15, 10, 'white', f=True)
    for x in range(4, 16):
        for y in range(2, 11):
            if ((x - 4) // 3 + (y - 2) // 3) % 2:
                g.g[y][x] = '#221d1b'


ICONS = {'🏆': craft_bowl, '🥇': cup, '🏅': medal, '🥈': second, '🎖': rosette, '👑': crown, '🏈': football, '🏟': stadium, '🥅': goalpost,
         '📣': None, '👕': jersey, '🧢': cap, '🎧': headset, '⚔': fight, '🛡': shield, '🎯': target, '🏃': runner, '🙌': hands, '🦶': cleat,
         '🚩': flag, '🏁': checkered, '⭐': star, '🏳': lambda g: flag(g, 'white'), '🚦': None}
ICONS = {k: v for k, v in ICONS.items() if v}
