// A player dressed for the Hall of Fame: the same pixel face as his portrait (portraitDraw), in a suit and a tie in his team's
// color with a gold pin on the lapel, in front of a dark wall lit from above. 32x32, cached. No headband, eye black or chain in here.
import { makeGrid, shade, mix, gridToUrl, outline, brightness } from './pixels.js';
import { drawHair } from './portraitHair.js';
import { HEADS, drawFace, drawMouthAndBeard } from './portraitFace.js';
import { seeded } from './seed.js';

const SUITS = ['#23262e', '#1c2740', '#2f2a28', '#15161a', '#3a3f4a', '#2a1f33'], GOLD = '#e8b93c', SHIRT = '#f3f0e8';
const BODY = { 24: [9, 22], 25: [6, 25], 26: [4, 27], 27: [3, 28], 28: [2, 29], 29: [2, 29], 30: [1, 30], 31: [1, 30] };

function suit(g, color, tie, skin) {
  const hi = shade(color, 1.16), lo = shade(color, 0.72);
  for (const [k, [a, b]] of Object.entries(BODY)) { const y = Number(k); g.row(y, a, b, color); g.row(y, a, a + 1, hi); g.row(y, b - 1, b, lo); }
  for (let y = 27; y <= 31; y++) { g.set(7, y, lo); g.set(24, y, lo); }                                          // sleeve seams
  g.row(23, 13, 18, shade(skin, 0.75));
  for (let y = 24; y <= 31; y++) { const w = Math.max(1, 5 - Math.floor((y - 24) * 0.62)); g.row(y, 16 - w, 15 + w, SHIRT); g.set(15 - w, y, hi); g.set(16 + w, y, lo); g.set(14 - w, y, lo); g.set(17 + w, y, hi); }   // the shirt, and the lapels folded back from it
  g.row(23, 12, 13, SHIRT); g.row(23, 18, 19, SHIRT); g.row(24, 12, 14, '#ffffff'); g.row(24, 17, 19, '#ffffff'); g.set(14, 25, shade(SHIRT, 0.86)); g.set(17, 25, shade(SHIRT, 0.86));   // collar
  g.row(24, 15, 16, tie); g.row(25, 15, 16, shade(tie, 0.8)); for (let y = 26; y <= 31; y++) { g.set(15, y, tie); g.set(16, y, shade(tie, 0.82)); if (y > 28) g.set(14, y, tie); if (y > 28) g.set(17, y, shade(tie, 0.7)); } g.set(15, 28, shade(tie, 1.35)); g.set(16, 29, shade(tie, 1.35));
  g.set(21, 27, GOLD); g.set(22, 27, GOLD); g.set(21, 28, '#a87a1c');                                        // the pin
}

export const suitColor = (id) => SUITS[seeded(`suit-${id}`)(SUITS.length)];
const dim = (c) => !c || brightness(c) < 0.13 || brightness(c) > 0.86;
export const tieColor = (team) => (!dim(team.color) ? team.color : !dim(team.accent) ? team.accent : '#8c1f2b');

const cache = new Map();
export function suitUrl(looks, team, id) {
  const key = JSON.stringify([looks, team.color, team.accent, id]); if (cache.has(key)) return cache.get(key);
  const bg = makeGrid(), fg = makeGrid(), L = { ...looks, eyeBlack: false }, color = suitColor(id), head = HEADS[L.head] || HEADS.oval;
  const tie = tieColor(team);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot((x - 15.5) / 15, (y - 5) / 26); bg.set(x, y, mix('#6d5226', '#1a130c', Math.min(1, Math.floor(d * 7) / 6))); }   // the light over the frame
  suit(fg, color, tie, L.skin); drawFace(fg, L, head); drawMouthAndBeard(fg, L, head); drawHair(fg, L, head);
  outline(fg, bg, '#140d0a'); fg.px.forEach((c, i) => { if (c) bg.px[i] = c; });
  const url = gridToUrl(bg); cache.set(key, url); return url;
}
