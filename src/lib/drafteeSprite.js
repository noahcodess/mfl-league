// A draft pick in full: his portrait's face on a whole body in a suit, 32x56 pixels, in the poses the draft stage needs: standing, walking toward us
// (4 frames), putting his new team's cap on, and holding up his jersey. Cached canvases, or an image URL for a page.
import { shade, brightness, drawNumber } from './pixels.js';
import { drawHair } from './portraitHair.js';
import { HEADS, drawFace, drawMouthAndBeard } from './portraitFace.js';
import { looksFor } from './portraitLooks.js';
import { suitColor, tieColor } from './portraitSuit.js';

export const DW = 32, DH = 56;
const INK = '#120c0c', SHIRT = '#f3f0e8', SHOE = '#1a1411';

function grid() {
  const px = new Array(DW * DH).fill(null);
  const g = { px, set(x, y, c) { if (c && x >= 0 && y >= 0 && x < DW && y < DH) px[y * DW + x] = c; }, get(x, y) { return px[y * DW + x]; },
    row(y, a, b, c) { for (let x = a; x <= b; x++) g.set(x, y, c); }, rect(x, y, w, h, c) { for (let j = 0; j < h; j++) g.row(y + j, x, x + w - 1, c); }, clear(y0, y1) { px.fill(null, y0 * DW, (y1 + 1) * DW); } };
  return g;
}

function arm(g, side, pose, lift, C) {   // side: 0 = our left, 1 = our right
  const x = side ? 25 : 3, hi = side ? C.lo : C.hi;
  if (pose === 'cap' && side) { for (let y = 8; y <= 27; y++) { g.row(y, 25, 28, C.suit); g.set(28, y, C.lo); } g.rect(23, 6, 5, 3, C.skin); g.row(9, 25, 28, SHIRT); return; }   // up at the brim
  const end = pose === 'hold' ? 32 : 39 - lift;
  for (let y = 26; y <= end; y++) { g.row(y, x, x + 3, C.suit); g.set(side ? x + 3 : x, y, hi); }
  if (pose === 'hold') return;   // his hands are on the jersey
  g.row(end + 1, x, x + 3, SHIRT); g.rect(x, end + 2, 4, 3, C.skin); g.set(side ? x : x + 3, end + 4, null);
}

// pose 'bare': no arms (formalSprite draws its own).
export function suitBody(g, pose, step, C) {
  const up = pose === 'walk' ? [[3, 0], [0, 0], [0, 3], [0, 0]][step] : [0, 0];
  [[9, up[0]], [17, up[1]]].forEach(([x, u], i) => {   // trousers and shoes: the lifted foot comes up shorter
    for (let y = 40; y <= 52 - u; y++) { g.row(y, x, x + 5, C.pants); g.set(x, y, shade(C.pants, 1.18)); g.set(x + 5, y, shade(C.pants, 0.7)); }
    g.rect(x - (i ? 0 : 1), 52 - u, 7, 2, SHOE); g.row(52 - u, x, x + 3, '#4a3b33');
  });
  const P = { 24: [9, 22], 25: [6, 25], 26: [4, 27], 27: [3, 28] };
  for (let y = 24; y <= 41; y++) { const [a, b] = P[y] || [7, 24]; g.row(y, a, b, C.suit); g.set(a, y, C.hi); g.set(b, y, C.lo); }
  g.row(23, 13, 18, shade(C.skin, 0.75));
  for (let y = 24; y <= 34; y++) { const w = Math.max(0, 4 - Math.floor((y - 24) * 0.42)); g.row(y, 16 - w, 15 + w, SHIRT); g.set(15 - w, y, C.hi); g.set(16 + w, y, C.lo); g.set(14 - w, y, C.lo); }
  g.row(23, 12, 13, SHIRT); g.row(23, 18, 19, SHIRT);
  if (C.open) { g.row(24, 14, 17, C.skin); g.row(25, 15, 16, C.skin); [[13, 23], [13, 24], [14, 25], [15, 26], [16, 26], [17, 25], [18, 24], [18, 23]].forEach(([x, y], i) => g.set(x, y, i % 2 ? '#7f8897' : '#b9c1cd')); }   // no tie: open collar, silver chain
  else { g.row(24, 15, 16, C.tie); for (let y = 25; y <= 34; y++) { g.set(15, y, C.tie); g.set(16, y, shade(C.tie, 0.8)); } }
  for (let y = 35; y <= 41; y++) g.set(16, y, C.lo); g.set(15, 37, '#d8c9a0'); g.row(29, 19, 21, SHIRT);   // buttons, pocket square
  if (pose === 'bare') return;
  const sw = pose === 'walk' ? [[0, 3], [1, 1], [3, 0], [1, 1]][step] : [0, 0];
  arm(g, 0, pose, sw[0], C); arm(g, 1, pose, sw[1], C);
}

function cap(g, C) {
  g.clear(0, 7);
  [[2, 11, 20], [3, 9, 22], [4, 8, 23], [5, 8, 23], [6, 7, 24], [7, 7, 24], [8, 7, 24]].forEach(([y, a, b]) => { g.row(y, a, b, C.cap); g.set(a, y, shade(C.cap, 1.25)); g.set(a + 1, y, shade(C.cap, 1.15)); g.set(b, y, shade(C.cap, 0.7)); });
  g.row(2, 15, 16, C.brim); g.row(9, 6, 25, C.brim); g.row(10, 7, 24, shade(C.brim, 0.7));                                              // button, brim and its shadow
  g.row(4, 14, 17, C.brim); g.row(5, 13, 18, C.brim); g.row(6, 14, 17, C.brim);                                    // the patch
}

function jersey(g, C, number) {   // held up by the shoulders in front of him
  const j = C.cap, hi = shade(j, 1.18), lo = shade(j, 0.7);
  g.rect(8, 28, 16, 17, j); g.rect(5, 28, 3, 6, j); g.rect(24, 28, 3, 6, j); for (let y = 28; y <= 44; y++) { g.set(8, y, hi); g.set(23, y, lo); }
  g.row(32, 5, 7, C.brim); g.row(32, 24, 26, C.brim); g.row(28, 13, 18, C.brim); g.row(29, 14, 17, shade(j, 0.5)); g.row(44, 8, 23, lo);
  if (number != null) drawNumber(g, number, 34, C.brim, lo);
  g.rect(8, 26, 3, 3, C.skin); g.rect(21, 26, 3, 3, C.skin);
}

// The same body on a skinny man: two columns out of each side of his chest, arms closer in.
function slim(g) { for (let y = 24; y < DH; y++) { const r = g.px.slice(y * DW, (y + 1) * DW); [7, 9].forEach(() => { r.splice(9, 1); r.unshift(null); r.splice(22, 1); r.push(null); }); for (let x = 0; x < DW; x++) g.px[y * DW + x] = r[x]; } }

export function closeEyes(g, L) { for (const x of L.eyeShape === 'close' ? [12, 17] : [11, 18]) { g.row(13, x, x + 2, shade(L.skin, 0.82)); if (L.eyeShape === 'wide') g.row(14, x, x + 2, L.skin); } }

const cache = new Map();
// pose: stand | walk | cap | hold. o: { step, cap (wearing it), number, dark (a shadow in the tunnel), blink, host (the commissioner: skinny, no tie) }
export function draftee(player, team, pose = 'stand', o = {}) {
  const key = `${player.id}|${team?.id || ''}|${pose}|${o.step || 0}|${!!o.cap}|${o.number ?? ''}|${!!o.dark}|${!!o.blink}|${!!o.host}`; if (cache.has(key)) return cache.get(key);
  const L = { ...looksFor(player), eyeBlack: false, headband: false, chain: false }, head = HEADS[L.head] || HEADS.oval, suit = o.host ? '#20242e' : suitColor(player.id), g = grid(), out = grid(), tc = team?.color || '#5b6478', ta = team?.accent || '#ffffff';
  const brim = Math.abs(brightness(tc) - brightness(ta)) > 0.25 ? ta : brightness(tc) > 0.5 ? '#16181d' : '#f1f3f5';
  const C = { suit, hi: shade(suit, 1.18), lo: shade(suit, 0.68), pants: shade(suit, 0.88), skin: L.skin, tie: tieColor(team || {}), cap: tc, brim, open: o.host };
  suitBody(g, pose, o.step || 0, C); if (o.host) slim(g); drawFace(g, L, head); if (o.blink) closeEyes(g, L); drawMouthAndBeard(g, L, head); drawHair(g, L, head);
  if (o.cap) cap(g, C); if (pose === 'cap') arm(g, 1, pose, 0, C); if (pose === 'hold') jersey(g, C, o.number);
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (!g.get(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < DW && g.get(x + a, y + b))) out.set(x, y, INK);
  g.px.forEach((c, i) => { if (c) out.px[i] = c; });
  const cv = document.createElement('canvas'); cv.width = DW; cv.height = DH; const ctx = cv.getContext('2d');
  out.px.forEach((c, i) => { if (c) { ctx.fillStyle = o.dark ? '#07060c' : c; ctx.fillRect(i % DW, Math.floor(i / DW), 1, 1); } });
  cache.set(key, cv); return cv;
}
export const drafteeUrl = (player, team, pose, o) => { const cv = draftee(player, team, pose, o); return (cv.url ||= cv.toDataURL()); };
