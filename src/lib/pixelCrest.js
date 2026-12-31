// The pixel art behind a logo in the inbox: every team gets its own pattern (rays, checks, stripes, a diamond or a skyline) in its own color. The league's is dark with its brick red.
import { seeded } from './seed.js';

export const CREST = 16, saved = new Map();
const rgb = (hex) => { const n = parseInt(String(hex || '#7a2a12').slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const tone = (c, k) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, k < 1 ? v * k : v + (255 - v) * (k - 1)))).toString(16).padStart(2, '0')).join('')}`;
const KINDS = [
  (x, y) => (Math.floor(((Math.atan2(y - 7.5, x - 7.5) + Math.PI) / Math.PI) * 6 + 0.25) % 2),                                   // rays
  (x, y) => ((x >> 1) + (y >> 1)) % 2,                                                                                        // checks
  (x, y) => (((x + y) >> 2) % 2),                                                                                              // stripes on an angle
  (x, y) => ((Math.abs(x - 7.5) + Math.abs(y - 7.5)) / 3.4 | 0) % 2,                                                            // a diamond
  (x, y) => (y > 15 - [5, 5, 8, 8, 6, 10, 10, 7, 7, 11, 11, 6, 9, 9, 5, 5][x] ? 1 : 0),                                          // a skyline
];

// color: the team's (null: the league). id: picks the pattern. Returns [width, height, runs] for PixelArt.
export function crest(color, id = '') {
  const key = `${color}|${id}`; if (saved.has(key)) return saved.get(key);
  const base = rgb(color), roll = seeded(`crest-${id}`), kind = color ? KINDS[roll(KINDS.length)] : KINDS[0], [dark, light] = color ? [0.42, 0.62] : [0.3, 0.62], runs = [];
  for (let y = 0; y < CREST; y++) for (let x = 0; x < CREST; x++) {
    const edge = Math.hypot(x - 7.5, y - 7.5) / 10.6, spark = !color ? 0 : ((x * 7 + y * 13 + id.length * 5) % 47 === 0 ? 0.35 : 0), k = (kind(x, y) ? light : dark) * (1.18 - edge * 0.5) + spark;
    const c = tone(base, Math.round(k * 12) / 12), last = runs[runs.length - 1]; if (last && last[1] === y && last[3] === c) last[2]++; else runs.push([x, y, 1, c]);
  }
  const art = [CREST, CREST, runs]; saved.set(key, art); return art;
}
