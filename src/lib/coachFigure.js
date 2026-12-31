// A coach on the sideline: the same man as on his card (his skin, hair, beard, glasses, shirt and pants), built like the officials are (refArt) so he bends at every joint and stands next
// to the players at the right size. Three views: from the side when he's walking, facing us, and from behind (the visitors' coach is on our side of the field, watching the other way).
import { shade } from './pixels.js';
import { rigFrame } from './fieldRig.js';
import { frontFrame } from './refSprite.js';
import { piece } from './pixelPiece.js';

const EYE = '#1a1410', SET = '#1d1f25', PAD = '#3a3e47', BIG = new Set(['afro', 'curly', 'curtains', 'messy', 'hightop', 'twists', 'manbun']), LONG = new Set(['long', 'locs', 'mullet', 'braids']), LOW = new Set(['buzz', 'fade', 'waves', 'crew']);
const short = (L) => L.shirt === 'tee' || L.shirt === 'polo', shoeOf = (L) => (L.shirt === 'suit' || L.pants === 'slacks' ? '#141414' : '#eef0f2'), pant = (L) => (L.shirt === 'suit' ? L.pantsColor || L.shirtColor : L.pantsColor);

function hairTop(B, L, a, b) {   // the hair over his head, from column a to b
  if (L.style === 'bald') { B.row(6, a + 1, b - 1, L.skin); B.row(7, a, b, L.skin); B.row(8, a, b, L.skin); B.row(9, a, b, L.skin); B.set(a + 2, 6, shade(L.skin, 1.2)); return; }
  const h = L.hair, hi = shade(h, 1.3), dk = shade(h, 0.72), big = BIG.has(L.style), low = LOW.has(L.style);
  if (big) { B.row(4, a + 1, b - 1, h); B.row(5, a, b, hi); B.set(a - 1, 7, h); B.set(a - 1, 8, dk); B.set(b + 1, 7, dk); }
  if (!low) B.row(5, a + 1, b - 1, hi); B.row(6, a + (low ? 1 : 0), b - (low ? 1 : 0), h); B.row(7, a, b, low ? shade(h, 1.1) : hi); B.row(8, a, b, h); if (!low) B.row(9, a, b, h);
  if (L.style === 'manbun') { B.row(3, a + 3, a + 5, h); B.row(2, a + 3, a + 5, dk); }
}
// His shirt from the collar down, columns a to b per row. open: we can see the front of it.
function shirt(B, L, cols, front) {
  const c = L.shirtColor, hi = shade(c, 1.22), lo = shade(c, 0.74), mid = 15;
  for (let y = 23; y <= 38; y++) { const [a, b] = cols(y); B.row(y, a, b, c); B.set(a, y, hi); B.set(b, y, lo); B.set(b - 1, y, shade(c, 0.88)); }
  const [ca, cb] = cols(26); if (L.shirt === 'hoodie') { B.row(37, ca, cb, lo); B.row(38, ca, cb, lo); if (front) { B.row(33, 12, 19, lo); B.set(14, 25, '#e9e9e9'); B.set(17, 25, '#e9e9e9'); B.set(14, 26, '#e9e9e9'); B.set(17, 26, '#e9e9e9'); } else { B.row(23, 12, 19, lo); B.row(24, 12, 19, shade(c, 0.85)); B.row(25, 13, 18, lo); } }
  if (L.shirt === 'jacket') { B.row(27, ca, cb, shade(c, 1.4)); B.row(28, ca, cb, shade(c, 1.4)); if (front) for (let y = 23; y <= 38; y++) B.set(mid, y, '#cfd3d8'); }
  if (front && L.shirt === 'quarterzip') for (let y = 22; y <= 28; y++) B.set(mid, y, '#cfd3d8'); if (front && L.shirt === 'polo') { B.set(mid, 24, '#f2f2f2'); B.set(mid, 26, '#f2f2f2'); }
  if (front && L.shirt === 'suit') { for (let y = 23; y <= 31; y++) { const w = Math.max(0, 2 - ((y - 23) >> 2)); B.row(y, mid - w, 16 + w, '#f2f2f2'); } for (let y = 24; y <= 32; y++) { B.set(15, y, '#b3261e'); B.set(16, y, '#8e1d17'); } }
  const [wa, wb] = cols(39); B.row(39, wa, wb, L.pants === 'sweats' ? shade(pant(L), 0.75) : '#3a2a1c'); B.row(40, wa, wb, pant(L)); if (front && L.pants !== 'sweats') B.set(15, 39, '#d9c27a');
}
const neck = (B, L, a, b) => { B.row(20, a, b, shade(L.skin, 0.8)); B.row(21, a, b, shade(L.skin, 0.74)); B.row(22, a - 1, b + 1, L.shirt === 'suit' ? '#f2f2f2' : short(L) && L.shirt === 'tee' ? shade(L.skin, 0.76) : shade(L.shirtColor, 0.8)); };

function sideBody(L) {
  const B = piece([15.5, 40.5], null), sk = L.skin, s2 = shade(sk, 0.84), beard = L.beard && !['none', 'stubble', 'mustache'].includes(L.beard);
  for (let y = 9; y <= 19; y++) B.row(y, 13, 20, sk); B.set(21, 14, sk); B.set(21, 15, s2); B.row(19, 15, 19, s2); hairTop(B, L, 12, 19);
  if (L.style !== 'bald') for (let y = 10; y <= (LONG.has(L.style) ? 21 : LOW.has(L.style) ? 12 : 14); y++) B.row(y, 12, y < 13 ? 14 : 13, shade(L.hair, 0.85));
  B.set(19, 13, EYE); B.row(11, 18, 20, shade(L.hair, L.style === 'bald' ? 0.7 : 0.9)); if (L.glasses === 'sun') { B.row(12, 16, 20, '#0d0d10'); B.row(13, 18, 20, '#0d0d10'); B.set(19, 12, '#6f7a86'); } else if (L.glasses === 'clear') { B.row(12, 16, 20, '#101010'); B.set(18, 13, '#101010'); B.row(14, 18, 20, '#101010'); }
  B.row(17, 19, 20, shade(sk, 0.66)); if (beard) { for (let y = 16; y <= 19; y++) B.row(y, 14, 20, y === 16 ? null : L.hair); B.row(17, 19, 20, shade(sk, 0.6)); } if (L.beard === 'mustache') B.row(16, 19, 21, L.hair); if (L.beard === 'stubble') B.row(18, 15, 20, shade(sk, 0.8));
  neck(B, L, 15, 18); shirt(B, L, (y) => [y < 25 ? 13 : 12, y >= 26 && y <= 34 ? 21 : 20], false);
  if (L.bare) return B; B.row(5, 14, 16, SET); for (let y = 6; y <= 11; y++) B.set(15, y, SET); for (let y = 12; y <= 15; y++) B.row(y, 14, 16, PAD); B.row(16, 16, 18, SET); B.set(19, 17, SET); B.set(20, 17, '#c9ced6');   // the headset, over his ear with the mic in front of his mouth
  return B;
}
function limbs(L, m, tone, side) {   // one arm and one leg. m: turns a column around for the other side. side: seen from the side
  const c = shade(L.shirtColor, tone), sk = shade(L.skin, tone), bare = short(L), pc = shade(pant(L), tone), cuff = L.pants === 'shorts', at = side ? 14 : 7, w = side ? 4 : 3, px = side ? [16, 24.5] : [m(9) + 0.5, 24.5];
  const U = piece(px, side ? [16.5, 34.5] : [m(9) + 0.5, 34]), F = piece(side ? [16.5, 35] : [m(9) + 0.5, 34], side ? [16.5, 44.5] : [m(9) + 0.5, 44]), fill = (P, y, a, b, col) => { for (let x = a; x <= b; x++) P.set(m(x), y, x === a ? shade(col, 1.12) : col); };
  for (let y = 24; y <= 34; y++) fill(U, y, at + (y > 30 ? 1 : 0), at + w, bare && y > 29 ? sk : c); for (let y = 34; y <= 41; y++) fill(F, y, at + 1, at + w, bare ? sk : y > 39 ? shade(c, 0.75) : c); for (let y = 41; y <= 43; y++) fill(F, y, at + 1, at + w, sk);
  const shoe = shoeOf(L); if (side) { const T = piece([15.5, 41], [15.5, 47.5]), S = piece([15.5, 48], null); for (let y = 41; y <= 47; y++) { T.row(y, 13, 18, pc); T.set(17, y, shade(pc, 1.25)); T.set(13, y, shade(pc, 0.7)); } for (let y = 48; y <= 52; y++) { S.row(y, 14, 17, cuff ? sk : pc); S.set(16, y, cuff ? sk : shade(pc, 1.25)); } S.row(53, 13, 20, shade(shoe, tone)); S.row(54, 13, 21, shade(shoe, tone)); S.row(55, 13, 21, shade(shoe, 0.55)); return [U, F, T, S]; }
  const G = piece([m(13), 41], null); for (let y = 41; y <= 52; y++) for (let x = y >= 47 ? 11 : 10; x <= 15; x++) G.set(m(x), y, cuff && y > 46 ? (x > 14 ? null : sk) : x === 15 ? shade(pc, 0.6) : x === (y >= 47 ? 11 : 10) ? shade(pc, 1.25) : pc); for (let x = 10; x <= 15; x++) { G.set(m(x), 53, shoe); G.set(m(x), 54, shade(shoe, 0.92)); G.set(m(x), 55, shade(shoe, 0.55)); } return [U, F, G];
}
function frontBody(L, back) {
  const B = piece([15.5, 40.5], null), sk = L.skin, s2 = shade(sk, 0.86), beard = L.beard && !['none', 'stubble', 'mustache'].includes(L.beard), wide = (y) => { const a = y === 23 ? 10 : y >= 33 ? 10 : 9; return [a, 31 - a]; };
  for (let y = 9; y <= 19; y++) B.row(y, 12, 19, back && L.style !== 'bald' && y < (LONG.has(L.style) ? 20 : LOW.has(L.style) ? 15 : 17) ? shade(L.hair, 0.82 + ((y * 7) % 3) * 0.05) : sk); hairTop(B, L, 12, 19);
  [[11, s2], [20, shade(sk, 0.78)]].forEach(([x, c]) => { B.set(x, 13, c); B.set(x, 14, c); });
  if (!back) {
    B.row(12, 13, 14, L.style === 'bald' ? shade(sk, 0.7) : shade(L.hair, 0.95)); B.row(12, 17, 18, L.style === 'bald' ? shade(sk, 0.7) : shade(L.hair, 0.95)); B.set(14, 13, EYE); B.set(17, 13, EYE); B.set(13, 13, '#f4efe8'); B.set(18, 13, '#f4efe8'); B.set(15, 15, s2); B.set(16, 15, shade(sk, 0.78)); B.row(17, 14, 17, shade(sk, 0.68)); B.row(19, 13, 18, s2);
    if (L.style !== 'bald') { B.set(12, 10, L.hair); B.set(19, 10, L.hair); B.set(12, 11, L.hair); B.set(19, 11, L.hair); }
    if (L.glasses === 'sun') { for (const [a, b] of [[12, 15], [16, 19]]) { B.row(13, a, b, '#0d0d10'); B.row(14, a, b - 1, '#0d0d10'); } B.set(13, 13, '#6f7a86'); B.set(17, 13, '#6f7a86'); } else if (L.glasses === 'clear') { B.row(12, 12, 19, '#101010'); B.row(14, 13, 14, '#101010'); B.row(14, 17, 18, '#101010'); }
    if (beard) { B.row(16, 12, 19, L.hair); for (let y = 17; y <= 19; y++) B.row(y, 12, 19, L.hair); B.row(17, 14, 17, shade(sk, 0.6)); } if (L.beard === 'mustache') B.row(16, 13, 18, L.hair); if (L.beard === 'stubble') { B.row(18, 13, 18, shade(sk, 0.8)); B.row(19, 13, 18, shade(sk, 0.76)); }
  } else if (LONG.has(L.style)) for (let y = 18; y <= 24; y++) B.row(y, 12, 19, shade(L.hair, 0.8));
  neck(B, L, 14, 17); shirt(B, L, wide, !back); if (back && LONG.has(L.style)) for (let y = 20; y <= 24; y++) B.row(y, 12, 19, shade(L.hair, 0.78));
  B.row(back ? 6 : 5, 13, 18, SET); for (let y = 6; y <= 11; y++) { B.set(11, y, SET); B.set(20, y, SET); } B.row(6, 11, 12, SET); B.row(6, 19, 20, SET); for (let y = 12; y <= 15; y++) { B.set(10, y, PAD); B.set(11, y, PAD); B.set(20, y, SET); B.set(21, y, PAD); } if (!back) { B.set(11, 16, SET); B.set(12, 17, SET); B.set(13, 18, '#c9ced6'); }
  return B;
}
const cache = new Map(), id = (x) => x, flip = (x) => 31 - x;
// L: his looks (coachLooks). key: his id. Returns what coachShot needs.
export function coachFigure(L, key) {
  const k = `${key}|${JSON.stringify(L)}`; if (cache.has(k)) return cache.get(k);
  const [nu, nf, nt, ns] = limbs(L, id, 1, true), [fu, ff, ft, fs] = limbs(L, id, 0.76, true), side = { body: sideBody(L), nu, nf, fu, ff, nt, ns, ft, fs }, [lu, lf, ll] = limbs(L, id, 1, false), [ru, rf, rl] = limbs(L, flip, 0.93, false), front = (back) => ({ body: frontBody(L, back), lu, lf, ru, rf, ll, rl });
  const c = { key: k, shots: new Map(), side: { key: k, armEdge: true, rig: { 1: side, '-1': side } }, front: { key: k, frontArt: front(false) }, back: { key: `${k}b`, frontArt: front(true) } }; cache.set(k, c); return c;
}
// One picture of him. view: 'side' (pose, frame, face) or 'front' / 'back' (arms: four angles, refSprite's armsFor).
export function coachShot(c, view, a, frame = 0, face = 1) {
  const q = view === 'side' ? `${a}|${frame}|${face}` : a.map((v) => Math.round(v / 5) * 5), k = `${view}|${q}`; let s = c.shots.get(k); if (s) return s;
  if (c.shots.size > 260) c.shots.clear(); s = view === 'side' ? rigFrame(c.side, a, frame, face) : frontFrame(c[view], q); c.shots.set(k, s); return s;
}
