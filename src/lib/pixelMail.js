// Pixel art for the inbox, as plain grids of letters: the bell in the top bar (it swings by leaning row by row, so every pixel stays on the grid), the envelope that opens, and Poppy the mail pigeon.
// Every drawing is [width, height, [[x, y, w, color], ...]] (runs of the same color), drawn by PixelArt.jsx.
const BELL_INK = { K: '#2b1605', Y: '#f6c53d', W: '#fff0b0', O: '#c98516', R: '#e8a62a' };
const BELL = ['......KKK......', '......KYK......', '.....KKKKK.....', '....KYYYYYK....', '...KYWYYYYOK...', '...KYWYYYYOK...', '...KYWYYYYOK...', '...KYWYYYYOK...', '...KYWYYYYOK...', '..KYYWYYYYYOK..', '.KYYYYYYYYYOOK.', '.KOOOOOOOOOOOK.', '.KKKKKKKKKKKKK.'];
const CLAPPER = ['KRRRK', '.KRK.', '..K..'];

function runs(cells) {   // Map 'x,y' -> color, to runs
  const rows = {}; cells.forEach((c, k) => { const [x, y] = k.split(',').map(Number); (rows[y] ||= []).push([x, c]); });
  return Object.entries(rows).flatMap(([y, list]) => { list.sort((a, b) => a[0] - b[0]); const out = []; list.forEach(([x, c]) => { const last = out[out.length - 1]; if (last && last[3] === c && last[0] + last[2] === x) last[2] += 1; else out.push([x, +y, 1, c]); }); return out; });
}
const stamp = (cells, rows, ink, ox, oy, shift = () => 0) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ink[ch]) cells.set(`${x + ox + shift(y)},${y + oy}`, ink[ch]); }));

// lean: -3 (left) to 3 (right). It hangs from the top, so the rim moves the most and the clapper lags behind the other way.
export function bell(lean = 0) {
  const cells = new Map(), W = 21; stamp(cells, CLAPPER, BELL_INK, 8 - Math.sign(lean), 13, () => Math.round(lean * 0.6)); stamp(cells, BELL, BELL_INK, 3, 0, (y) => Math.round((lean * y) / 12));
  return [W, 16, runs(cells)];
}
export const SWING = [0, 1, 2, 3, 2, 1, 0, -1, -2, -3, -2, -1, 0, 1, 2, 2, 1, 0, -1, -2, -1, 0, 1, 1, 0, -1, 0];

const P = { edge: '#6e4a24', paper: '#f7e7c4', fold: '#e2c994', deep: '#c9a868', sheet: '#ffffff', ink: '#b9ab98', seal: '#c8372d', shine: '#ef7a6b' };
// open: 0 (shut) to 1 (flap up, letter out). 28 wide, 30 tall.
export function envelope(open = 0, sealed = false) {
  const c = new Map(), put = (x, y, col) => c.set(`${x},${y}`, col), rect = (x, y, w, h, col) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, col); };
  const T = 13, H = 17, L = 1, W = 26, flap = Math.min(1, open / 0.45), out = Math.max(0, (open - 0.4) / 0.6), rise = Math.round(out * 11), half = 9;
  rect(L, T, W, H, P.edge); rect(L + 1, T + 1, W - 2, H - 2, P.deep);
  if (flap > 0.5) { const h = Math.round((flap - 0.5) * 2 * half); for (let k = 0; k <= h; k++) { const w = Math.round((W / 2) * (1 - k / (half + 1))); rect(14 - w, T - k, w * 2, 1, P.edge); if (w > 1 && k < h) rect(14 - w + 1, T - k, w * 2 - 2, 1, P.fold); } }   // the flap, up
  if (out > 0) { const y = T + 3 - rise; rect(L + 3, y, W - 6, 13, P.edge); rect(L + 4, y + 1, W - 8, 12, P.sheet); [3, 5, 7, 9].forEach((d, i) => rect(L + 6, y + d, [9, 14, 14, 11][i], 1, P.ink)); }
  for (let y = 0; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const v = Math.min(x, W - 1 - x); if (y >= Math.min(8, v * 0.62) + (flap > 0.5 ? 1 : 0)) put(L + x, T + y, P.paper); }   // the front pocket
  for (let x = 1; x < W - 1; x++) { const v = Math.min(x, W - 1 - x), y = Math.round(Math.max(H - 2 - v * 0.55, 9)); put(L + x, T + y, P.fold); }
  rect(L, T + H - 1, W, 1, P.edge); rect(L, T, 1, H, P.edge); rect(L + W - 1, T, 1, H, P.edge);
  if (flap <= 0.5) { const h = Math.max(1, Math.round((1 - flap * 2) * half)); for (let k = 0; k <= h; k++) { const w = Math.round((W / 2) * (1 - k / (h + 1))); rect(14 - w, T + k, w * 2, 1, P.edge); if (w > 1 && k < h) rect(14 - w + 1, T + k, w * 2 - 2, 1, P.paper); } }   // the flap, down
  if (sealed && open === 0) { rect(12, T + 7, 4, 4, P.seal); rect(11, T + 8, 6, 2, P.seal); put(12, T + 8, P.shine); }
  return [28, 30, runs(c)];
}

const BIRD = { K: '#1d2127', G: '#8e98a5', D: '#5f6975', L: '#c3cbd4', T: '#3fa58a', V: '#7d5fb8', B: '#e8a33a', E: '#ffffff', P: '#d9705f', S: '#8a5a2b', M: '#f7e7c4' };
const AWAKE = ['......KKKK........', '.....KTTTTK.......', '....KTEKTTTK......', '...BBTKKTTTK......', '....KTTTTTTK......', '.....KVVVVTK......', '.....KGVVVGGKK....', '....KGGGGGGGDDKK..', '....KGLLGGGDDDDDK.', '....KGLLLGGGDDDDDK', '.....KGLLLGGGGDKK.', '......KGGGGGGKK...', '.......KKKKKK.....', '........P..P......', '.......PP.PP......'];
const ASLEEP = ['..................', '..................', '......KKKK........', '.....KTTTTK.......', '....KTTTTTTK......', '...BBKKTTTTKKK....', '....KTTTTTVGGGKK..', '....KVVVVVVGGDDDK.', '....KGLLGGGGDDDDDK', '....KGLLLGGGGDDDDK', '....KGGLLLGGGGDKK.', '.....KGGGGGGGKK...', '......KKKKKKK.....', '..................', '..................'];
export function pigeon(asleep) { const c = new Map(); stamp(c, asleep ? ASLEEP : AWAKE, BIRD, 0, 0); return [18, 15, runs(c)]; }

// The back arrow.
export const arrowLeft = [9, 9, [[4, 0, 1, '#fff'], [3, 1, 2, '#fff'], [2, 2, 2, '#fff'], [1, 3, 8, '#fff'], [0, 4, 9, '#fff'], [1, 5, 8, '#fff'], [2, 6, 2, '#fff'], [3, 7, 2, '#fff'], [4, 8, 1, '#fff']]];
