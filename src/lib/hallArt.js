// The Hall of Fame's crest: a little gold pixel building with four columns, steps and a football over the door. 32x32, drawn once.
import { makeGrid, shade, gridToUrl } from './pixels.js';

let url = null;
export function hallCrest() {
  if (url) return url;
  const g = makeGrid(), G = '#e8b93c', H = '#fbe08a', L = '#a87a1c', D = '#3a2a10', INK = '#140d06';
  for (let y = 4; y <= 10; y++) { const w = (y - 3) * 2; g.row(y, 16 - w, 15 + w, y === 10 ? L : G); g.set(16 - w, y, H); g.set(15 + w, y, L); }        // the roof
  g.rect(13, 7, 6, 2, '#7a3b17'); g.row(6, 14, 17, '#7a3b17'); g.row(9, 14, 17, '#5a2a10'); g.row(7, 15, 16, '#f4efe8');                                  // the football
  g.row(11, 1, 30, H); g.row(12, 1, 30, G); g.row(13, 2, 29, L);                                                                                     // the beam
  g.rect(3, 14, 26, 11, D); g.rect(13, 16, 6, 9, INK); g.row(16, 13, 18, L);                                                                          // the wall and the door
  [3, 9, 20, 26].forEach((x) => { for (let y = 14; y <= 24; y++) { g.set(x, y, H); g.set(x + 1, y, G); g.set(x + 2, y, L); } g.row(14, x - 1, x + 3, G); g.row(24, x - 1, x + 3, G); });
  g.row(25, 2, 29, H); g.row(26, 2, 29, G); g.row(27, 1, 30, H); g.row(28, 1, 30, shade(G, 0.85)); g.row(29, 0, 31, H); g.row(30, 0, 31, L);              // the steps
  url = gridToUrl(g); return url;
}
