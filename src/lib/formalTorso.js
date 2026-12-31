// A man's chest turned to our right, in whatever he's wearing: a suit with a tie, or a coach's hoodie, T-shirt, polo, quarter-zip or windbreaker. For formalSprite. r: how far his body has dipped this step.
import { shade } from './pixels.js';

export function drawTorso(g, m, r) {
  const c = m.top, hi = shade(c, 1.18), lo = shade(c, 0.7), P = { 24: [11, 21], 25: [10, 23] }, put = (x, y, v) => g.set(x, y + r, v), row = (y, a, b, v) => g.row(y + r, a, b, v);
  for (let y = 24; y <= 41; y++) { const [a, b] = P[y] || [9, y > 30 && y < 38 ? 22 : 23]; row(y, a, b, c); put(a, y, hi); put(b, y, lo); }
  row(22, 14, 20, shade(m.skin, 0.72)); row(23, 14, 20, shade(m.skin, 0.75));
  if (m.kind === 'suit') {
    for (let y = 24; y <= 34; y++) { const w = Math.max(0, 4 - Math.floor((y - 24) * 0.42)), a = 19 - w, b = Math.min(22, 19 + Math.ceil(w * 0.7)); row(y, a, b, '#f3f0e8'); put(a - 1, y, hi); put(a - 2, y, lo); put(b + 1, y, lo); }
    row(23, 14, 16, '#f3f0e8'); row(23, 20, 21, '#f3f0e8'); for (let y = 24; y <= 34; y++) { put(19, y, m.tie); put(20, y, shade(m.tie, 0.8)); }
    for (let y = 35; y <= 41; y++) put(20, y, lo); put(19, 37, '#d8c9a0');
  } else if (m.kind === 'hoodie') { row(22, 10, 20, lo); row(23, 9, 21, lo); row(24, 10, 12, lo); for (let y = 25; y <= 29; y++) { put(18, y, '#e9e9e9'); put(21, y, '#e9e9e9'); } row(33, 14, 22, lo); for (let y = 34; y <= 36; y++) put(14, y, lo); row(40, 9, 23, lo); }
  else if (m.kind === 'polo') { row(23, 12, 21, hi); row(24, 14, 21, hi); put(19, 25, '#f2f2f2'); put(19, 27, '#f2f2f2'); }
  else if (m.kind === 'quarterzip') { row(22, 13, 20, c); row(23, 12, 21, hi); for (let y = 22; y <= 30; y++) put(19, y, '#cfd3d8'); }
  else if (m.kind === 'jacket') { row(28, 9, 23, hi); row(29, 9, 23, hi); for (let y = 24; y <= 40; y++) put(19, y, '#cfd3d8'); row(23, 12, 21, lo); }
  row(41, 9, 23, m.kind === 'suit' ? lo : '#2a211b');
}
