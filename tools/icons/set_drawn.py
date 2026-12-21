"""Icons drawn by hand, pixel by pixel (the ones shapes couldn't make clear): the coach, the Commissioner's Cup, the stadium,
a catch, a door, a map pin, a microphone, a glove and infinity. Each letter is a color; the dark outline is added around it."""
from draw import N, K

PEN = dict(h='#f6e2a0', g='#d0a33f', d='#8e6420', w='#ffffff', c='#e9e4da', s='#b3aa9c', r='#dd3f35', p='#ff8d7d', m='#93211f', k='#38322f', q='#5b5450',
           f='#e8b182', l='#ffdcb5', n='#b07a50', b='#3c82d6', e='#8ec6ff', u='#224d8f', o='#97491f', O='#c9793f', t='#5e2a10', G='#4fae45', L='#a5ec85', D='#2a6b2e',
           y='#f6c93b', Y='#fff3ae', i='#c3cad2', j='#7f8994', x=K, v='#8a5a32', V='#b98452', z='#573519', P='#8f55cf', Q='#d3a6ff', R='#583084')


def art(*rows):
    def fn(g):
        w, h = max(map(len, rows)), len(rows)
        ox, oy = (N - w) // 2, (N - h) // 2
        px = {(x + ox, y + oy): PEN[ch] for y, r in enumerate(rows) for x, ch in enumerate(r) if ch != '.'}
        for x, y in px:
            for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if (a, b) not in px and 0 <= a < N and 0 <= b < N:
                    g.g[b][a] = K
        for (x, y), c in px.items():
            g.g[y][x] = c
    return fn


coach = art(   # a head coach: cap, a silver headset with the mic at his mouth, team shirt
    '....pprrrr......', '...prrwwrrr.....', '..prrrwwrrrm....', '..rrrrrrrrrm....', '..rrrrrrrrrmmmm.', '..xxxxxxxxxxxxx.', '.iiflfffffff....', 'iijflfxffxff....', 'iijflfffffff....',
    'ijjffffffnff....', '.iffffffffff....', '..iiiiixxn......', '.....fffn.......', '..eebbwwwwbbbb..', '.ebbbbbwwbbbbbu.', '.ebbbbbbbbbbbbu.')
cup = art(   # the Commissioner's Cup: a tall loving cup, wide open at the top, big round handles, a thin stem and a base
    '...hhhhhhhhhh...', '...dxxxxxxxxd...', '.hhghhggggggdhh.', 'hg.ghhggggggd.gd', 'hg.ghhggggggd.gd', 'hg.ghhggggggd.gd', '.hgghhgggggddgd.', '..dghhgggggdgd..', '....ghggggd.....', '.....ghggd......', '......hgd.......',
    '......hgd.......', '.....hhggd......', '....hhggggd.....', '...VVVVVVVVVv...', '...vvvvvvvvvz...')
stadium = art(   # from the seats: light towers, the far stand full of fans, the field with its yard lines
    'YYy..........YYy', 'YYy..........YYy', '.j............j.', '.j.iiiiiiiiii.j.', '.jiirbyrwbyriij.', '.iibyrwbyrwbyii.', 'iiyrwbyrwbyrwbii', 'ijjjjjjjjjjjjjji', '.LLLLwLLLwLLLLL.', '.GGGGwGGGwGGGGG.', 'GGGGwGGGGGwGGGGG', 'GGGGwGGGGGwGGGGG',
    'DDDwDDDDDDDwDDDD')
catch = art(   # two hands going up for the ball
    '......OOOo......', '....OOoowoot....', '...OOowowowot...', '...Ooowowooot...', '.l..toowoott..l.', 'llf..tttttt..llf', 'llf..........llf', 'lflf........lfff', 'lfflff....lfflff', '.lffff....lffff.', '.lffff....lffff.', '..lffn....lffn..',
    '..eeb......eeb..', '..ebb......ebb..', '..ebu......ebu..')
door = art(   # a door standing open
    'VVVVVVVVVVVv', 'VxxxxxxxxxxV', 'VxxxxxxxxxxV', 'VxOOxxxxxxxV', 'VxooOOoxxxxV', 'VxotttoxxxxV', 'VxotttoxxxxV', 'VxotttoxxxxV', 'VxoooooxxxxV', 'VxoooyyxxxxV', 'VxotttoxxxxV', 'VxotttoxxxxV', 'VxotttoxxxxV', 'VxooooxxxxxV', 'VxooxxxxxxxV', 'vvvvvvvvvvvz')
pin = art('...pprr...', '..prrrrr..', '.prrrrrrm.', 'prrwwwwrrm', 'prrwwwwrrm', 'prrwwwwrrm', 'rrrwwwwrrm', '.rrrrrrrm.', '.rrrrrrmm.', '..rrrrrm..', '..rrrrmm..', '...rrrm...', '...rrmm...', '....rm....', '....rm....')
mic = art('...iiiij...', '..iwijiij..', '..iijijij..', '..ijijiij..', '..iijijij..', '..ijijijj..', 'k.kkkkkkk.k', 'k.rrrrrrm.k', 'k.rrrrrrm.k', 'kk.rrrrm.kk', '.kk.rrm.kk.', '..kkkkkkk..', '.....k.....', '.....k.....', '..qqkkkkk..')
infinity = art('..QQQ....QQQ..', '.QPPPQ..QPPPP.', 'QPP.PPQQPP.PPP', 'QP...PPPP...PR', 'QP...PPPP...PR', 'QPP.PPRRPP.PPR', '.PPPPR..PPPPR.', '..RRR....RRR..')
glove = art(   # a receiver's glove (drip)
    '....eb.eb.......', '....eb.eb.eb....', '.eb.eb.eb.eb....', '.eb.eb.eb.eb....', '.eb.eb.eb.eb....', '.ebbbbbbbbbb....', '.ebwwbbwwbbb.eb.', '.ebbwwwwbbbb.eb.', '.ebwwbbwwbbbebb.', '.ebbbbbbbbbbbbu.', '..ebbbbbbbbbbu..', '..ebbbbbbbbuu...',
    '...ebbbbbbu.....', '...wwwwwwww.....', '...ccccccss.....')

ICONS = {'🧢': coach, '🥇': cup, '🏟': stadium, '🙌': catch, '🚪': door, '📍': pin, '🎙': mic, '♾': infinity, '🧤': glove}
