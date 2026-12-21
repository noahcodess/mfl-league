"""Icons: objects (papers, tools, money, TV, weather)."""
from draw import K


def calendar(g, mark='red'):
    g.R(2, 3, 15, 15, 'white').R(2, 3, 15, 6, 'red').R(4, 1, 5, 4, 'silver', f=True).R(12, 1, 13, 4, 'silver', f=True)
    g.X('gray', *[(x, y) for x in (4, 7, 10, 13) for y in (9, 11, 13)]).R(9, 10, 11, 12, mark, o=False, f=True)


def lock(g, up=False):
    y = 0 if up else 2
    g.R(5, 1 + y, 12, 9, 'silver').R(7, 3 + y, 10, 9, K, o=False)
    if up:
        g.R(11, 6, 13, 7, K, o=False)
    g.R(3, 8, 14, 16, 'gold').X(K, (8, 11), (9, 11), (8, 12), (9, 12), (8, 13), (9, 13))


def key(g): g.E(5, 6, 4.2, 4.2, 'gold').E(5, 6, 1.5, 1.5, K, o=False).L(8, 8, 14, 14, 'gold', 2).R(11, 14, 12, 15, 'gold', f=True).R(14, 12, 15, 12, 'gold', f=True)


def bag(g):
    g.E(8.5, 11, 6.6, 5.5, 'wood').P([(6, 1), (11, 1), (10, 5), (7, 5)], 'wood').R(6, 5, 11, 6, 'gold')
    g.A(7, 8, ['.ww.', 'w...', '.ww.', '...w', 'www.'], w='#ffe79a')


def letter(g):
    g.R(1, 4, 16, 14, 'white').L(2, 5, 8, 10, 'gray', o=False).L(15, 5, 9, 10, 'gray', o=False).E(8.5, 10, 1.6, 1.6, 'red', o=False)


def tray(g, d):
    g.P([(1, 10), (4, 10), (6, 12), (11, 12), (13, 10), (16, 10), (16, 16), (1, 16)], 'blue')
    g.P([(8.5, 1), (12, 5), (5, 5)] if d < 0 else [(8.5, 9), (12, 5), (5, 5)], 'yellow').R(7, 5, 10, 9, 'yellow') if d < 0 else g.R(7, 1, 10, 5, 'yellow').P([(5, 5), (12, 5), (8.5, 9)], 'yellow')


def scroll(g):
    g.R(4, 2, 13, 15, 'cream').R(2, 1, 15, 3, 'cream').R(2, 14, 15, 16, 'cream')
    g.L(6, 6, 11, 6, 'wood', o=False).L(6, 8, 11, 8, 'wood', o=False).L(6, 10, 9, 10, 'wood', o=False).E(11, 11, 1.2, 1.2, 'red', o=False)


def robot(g):
    g.L(8, 1, 8, 4, 'silver').E(8.5, 1.4, 1.2, 1.2, 'red').R(1, 7, 3, 11, 'gray').R(14, 7, 16, 11, 'gray').R(3, 4, 14, 14, 'silver')
    g.R(5, 7, 7, 9, 'sky').R(10, 7, 12, 9, 'sky').R(6, 12, 11, 12, 'dark', f=True, o=False)


def bars(g): g.R(1, 15, 16, 16, 'wood', f=True).R(2, 9, 5, 14, 'red').R(7, 6, 10, 14, 'yellow').R(12, 2, 15, 14, 'green')


def trend(g, up=True):
    g.R(1, 1, 16, 16, 'white')
    pts = [(3, 12), (6, 9), (9, 11), (14, 4)] if up else [(3, 4), (6, 8), (9, 6), (14, 13)]
    c = 'green' if up else 'red'
    [g.L(*pts[i], *pts[i + 1], c, 2, o=False, f=True) for i in range(3)]
    g.R(11, 4, 14, 4, c, o=False, f=True) if up else g.R(11, 14, 14, 14, c, o=False, f=True)


def fire(g):
    g.P([(9, 1), (11, 5), (14, 8), (15, 12), (12, 16), (5, 16), (2, 12), (3, 7), (6, 9)], 'orange').P([(9, 7), (12, 12), (11, 15), (6, 15), (5, 12)], 'yellow', o=False)
    g.R(8, 13, 9, 15, 'white', o=False, f=True)


def bolt(g): g.P([(10, 1), (3, 9), (8, 9), (6, 16), (14, 7), (9, 7), (12, 1)], 'yellow')


def clipboard(g):
    g.R(2, 2, 15, 16, 'wood').R(4, 4, 13, 14, 'white', f=True).R(6, 1, 11, 3, 'silver')
    [g.L(6, y, 11, y, 'gray', o=False) for y in (7, 9, 11)]


def bandage(g): g.L(3, 11, 11, 3, 'skin', 4).P([(6, 8), (9, 5), (12, 8), (9, 11)], 'cream', o=False, f=True).X('wood', (8, 7), (10, 8), (8, 9), (9, 8), (4, 13), (13, 4))


def telescope(g): g.L(7, 9, 5, 16, 'wood').L(9, 9, 11, 16, 'wood').P([(1, 8), (13, 1), (16, 6), (3, 11)], 'blue').P([(11, 2), (13, 1), (16, 6), (13, 7)], 'gold')


def door(g): g.R(3, 1, 14, 16, 'wood').R(5, 3, 8, 7, 'dark').R(9, 3, 12, 7, 'dark', o=False).R(5, 9, 12, 14, 'wood').X('yellow', (12, 10), (12, 11), (11, 10), (11, 11))


def die(g):
    g.R(2, 2, 15, 15, 'white')
    [g.R(x, y, x + 1, y + 1, 'red', o=False, f=True) for x, y in ((4, 4), (12, 4), (8, 8), (4, 12), (12, 12))]


def gradcap(g): g.R(4, 8, 13, 13, 'dark').P([(8.5, 2), (16, 6), (8.5, 10), (1, 6)], 'dark').L(8, 6, 14, 7, 'yellow', o=False).L(14, 7, 14, 13, 'yellow').R(13, 13, 15, 14, 'yellow', f=True)


def clapper(g):
    g.R(1, 7, 16, 15, 'dark').P([(1, 4), (15, 1), (16, 3), (2, 6)], 'white')
    [g.L(x, 5 - x // 5, x + 1, 3 - x // 5, '#221d1b', o=False) for x in (3, 7, 11)]
    g.L(3, 10, 14, 10, 'white', o=False).L(3, 13, 9, 13, 'white', o=False)


def cake(g):
    g.R(2, 9, 15, 16, 'pink').R(2, 9, 15, 11, 'white', o=False).X('white', (4, 12), (8, 12), (9, 12), (13, 12))
    for x in (4, 8, 12):
        g.R(x, 5, x + 1, 8, 'sky', f=True).X('yellow', (x, 3), (x + 1, 3)).X('orange', (x, 4), (x + 1, 4))


def shake(g):
    g.P([(1, 4), (4, 4), (4, 11), (1, 11)], 'blue').P([(16, 4), (13, 4), (13, 11), (16, 11)], 'red')
    g.P([(4, 5), (8, 5), (13, 9), (10, 14), (7, 13), (4, 10)], 'skin').P([(13, 5), (9, 4), (6, 8), (8, 9), (10, 8), (13, 11)], 'cream')


def house(g): g.R(3, 8, 14, 16, 'cream').P([(8.5, 1), (16, 8), (1, 8)], 'red').R(7, 11, 10, 16, 'wood').R(12, 10, 13, 12, 'sky', o=False, f=True)


def person(g, x=8.5, c='blue'): g.E(x, 5, 3.6, 3.7, 'skin').R(int(x - 2), 1, int(x + 2.5), 3, 'wood', o=False).P([(x - 6, 16), (x - 5, 11), (x - 2, 10), (x + 2, 10), (x + 5, 11), (x + 6, 16)], c)


def people(g): person(g, 12.5, 'red'); person(g, 6, 'blue')


def palette(g):
    g.E(8.5, 9, 7.8, 6.8, 'wood').E(10.5, 12.6, 1.7, 1.5, K, o=False)
    [g.E(x, y, 1.5, 1.5, c, o=False, f=True) for x, y, c in ((4, 9, 'red'), (6.5, 5, 'yellow'), (11, 5, 'green'), (13.6, 8.4, 'blue'))]


def pen(g): g.L(3, 15, 14, 15, 'gray').P([(12, 1), (16, 4), (7, 13), (3, 14), (4, 10)], 'blue').P([(4, 10), (7, 13), (3, 14)], 'gold').X(K, (3, 14))
def pencil(g): g.P([(12, 1), (16, 5), (7, 14), (3, 10)], 'yellow').P([(3, 10), (7, 14), (1, 16)], 'cream').X(K, (1, 16), (2, 16), (1, 15)).P([(12, 1), (16, 5), (14, 7), (10, 3)], 'pink')
def memo(g): g.R(2, 2, 12, 16, 'white'); [g.L(4, y, 9, y, 'gray', o=False) for y in (5, 8, 11)]; g.P([(14, 5), (16, 7), (10, 14), (7, 15), (8, 12)], 'yellow')
def bell(g): g.R(8, 1, 9, 3, 'gold').E(8.5, 15, 2, 1.8, 'gold').P([(6, 3), (11, 3), (13, 6), (13, 11), (16, 14), (1, 14), (4, 11), (4, 6)], 'gold')
def tv(g): g.L(8, 4, 5, 1, 'silver').L(9, 4, 12, 1, 'silver').R(1, 4, 16, 14, 'dark').R(3, 6, 12, 12, 'sky', f=True).R(3, 10, 12, 12, 'green', o=False, f=True).X('red', (14, 7)).X('yellow', (14, 9)).R(4, 15, 5, 16, 'dark', f=True).R(12, 15, 13, 16, 'dark', f=True).ball(7.5, 8.6, 2.3, 1.4, -20, 'leather', o=False)
def knobs(g): g.R(1, 2, 16, 15, 'gray'); [(g.L(x, 4, x, 13, 'dark', o=False), g.R(x - 1, y, x + 1, y + 1, c)) for x, y, c in ((4, 9, 'red'), (8, 5, 'yellow'), (13, 8, 'green'))]
def chair(g): g.L(3, 14, 3, 16, 'gray').L(14, 14, 14, 16, 'gray').R(2, 2, 15, 6, 'wood').L(3, 7, 3, 10, 'gray').L(14, 7, 14, 10, 'gray').R(1, 10, 16, 13, 'wood')
def potion(g): g.P([(7, 5), (10, 5), (15, 13), (14, 16), (3, 16), (2, 13)], 'white').P([(5, 10), (12, 10), (14, 13), (13, 15), (4, 15), (3, 13)], 'green', o=False).R(6, 1, 11, 3, 'wood').R(7, 4, 10, 5, 'white', f=True).X('white', (7, 12), (10, 13))
def horn(g): g.R(4, 10, 6, 16, 'red').P([(1, 6), (5, 6), (13, 1), (13, 14), (5, 11), (1, 11)], 'red').R(12, 1, 14, 14, 'white').R(1, 6, 2, 11, 'white', o=False)
def speaker(g, on=True):
    g.P([(1, 6), (4, 6), (9, 2), (9, 15), (4, 11), (1, 11)], 'silver')
    g.L(12, 6, 12, 11, 'yellow').L(15, 4, 15, 13, 'yellow') if on else g.L(11, 6, 15, 10, 'red', 2, f=True).L(15, 6, 11, 10, 'red', 2, f=True)
def masks(g): g.P([(7, 4), (16, 4), (16, 11), (12, 16), (8, 13)], 'purple').X(K, (13, 8), (14, 8), (12, 13), (13, 12), (14, 13)).P([(1, 1), (10, 1), (10, 9), (5.5, 14), (1, 9)], 'yellow').X(K, (3, 5), (4, 5), (7, 5), (8, 5), (3, 8), (8, 8), (4, 9), (5, 10), (6, 10), (7, 9))
def mic(g): g.L(8, 12, 8, 15, 'gray', 2, f=True).R(4, 15, 13, 16, 'gray').R(3, 7, 14, 12, 'gray').R(5, 5, 12, 10, K, o=False).R(5, 1, 12, 10, 'silver').X('gray', *[(x, y) for x in range(6, 12) for y in range(3, 8) if (x + y) % 2])
def lens(g): g.L(10, 10, 14, 14, 'wood', 3).E(6.5, 6.5, 5.8, 5.8, 'silver').E(6.5, 6.5, 3.8, 3.8, 'sky', f=True).X('#ffffff', (5, 4), (4, 5), (5, 5))
def bubble(g): g.P([(4, 11), (9, 11), (4, 16)], 'white').R(1, 2, 16, 12, 'white').R(4, 12, 7, 12, 'white', o=False, f=True).R(4, 6, 5, 7, 'blue', o=False, f=True).R(8, 6, 9, 7, 'blue', o=False, f=True).R(12, 6, 13, 7, 'blue', o=False, f=True)
def ticket(g): g.P([(1, 6), (12, 1), (16, 11), (5, 16)], 'gold').L(9, 3, 12, 12, '#8e6420', o=False).ball(7, 9.5, 2.8, 1.7, -30, 'leather', o=False)
def brick(g): g.R(1, 3, 16, 14, 'cream', f=True); [g.R(a, y, b, y + 2, 'orange', o=False) for y, seg in ((3, ((1, 5), (7, 11), (13, 16))), (7, ((1, 3), (5, 9), (11, 16))), (11, ((1, 5), (7, 11), (13, 16)))) for a, b in seg]
def cart(g): g.E(6, 15, 1.7, 1.7, 'dark').E(13, 15, 1.7, 1.7, 'dark').L(1, 2, 3, 2, 'silver').L(3, 2, 5, 12, 'silver').L(5, 12, 14, 12, 'silver').P([(4, 4), (16, 4), (14, 10), (6, 10)], 'red').L(8, 5, 8, 9, 'white', o=False).L(12, 5, 12, 9, 'white', o=False)
def openbook(g): g.R(1, 4, 16, 15, 'red').P([(2, 3), (8, 4), (8, 13), (2, 13)], 'white').P([(15, 3), (9, 4), (9, 13), (15, 13)], 'white'); [g.L(a, y, a + 3, y, 'gray', o=False) for a in (4, 11) for y in (6, 8, 10)]
def book(g): g.R(3, 1, 15, 16, 'red').R(4, 13, 15, 15, 'white', o=False).R(3, 1, 4, 16, 'red', o=False).R(7, 4, 12, 7, 'gold', o=False)


ICONS = {'📅': calendar, '📆': lambda g: calendar(g, 'blue'), '🗓': lambda g: calendar(g, 'green'), '🔒': lock, '🔓': lambda g: lock(g, True), '🔑': key, '💰': bag, '📨': letter,
         '📤': lambda g: tray(g, -1), '📥': lambda g: tray(g, 1), '📜': scroll, '🤖': robot, '📊': bars, '📈': trend, '📉': lambda g: trend(g, False), '🔥': fire, '⚡': bolt, '📋': clipboard,
         '🩹': bandage, '🔭': telescope, '🚪': door, '🎲': die, '🎓': gradcap, '🎬': clapper, '🎂': cake, '🤝': shake, '🏠': house, '👤': person, '👥': people, '🧑': person, '🎨': palette,
         '✍': pen, '✏': pencil, '📝': memo, '🔔': bell, '📺': tv, '🎛': knobs, '🪑': chair, '🧪': potion, '📣': horn, '🔊': speaker, '🔇': lambda g: speaker(g, False), '🎭': masks, '🎙': mic,
         '🔎': lens, '🔍': lens, '💬': bubble, '🎟': ticket, '🧱': brick, '🛒': cart, '📖': openbook, '📕': book}
