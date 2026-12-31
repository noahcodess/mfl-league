// Every seat you can see from the field and who's sitting in it tonight. How full it is comes from the game's attendance (attendance.js), and so does the share of visiting fans: some of them
// sit together in their own section and the rest are spread around. The same game always gets the same crowd.
import { WORLD_W, ROW, FAR_ROWS, NEAR_ROWS, SIDE_COLS, rng } from './fieldLayout.js';

const SECTION = 24;                                                       // seats between two flights of stairs
export const aisle = (n) => n % SECTION === SECTION - 1;
export const portal = (n, row) => (row === 4 || row === 5) && Math.floor(n / SECTION) % 3 === 1 && n % SECTION >= 9 && n % SECTION <= 13;   // a tunnel instead of seats

function seats(L) {
  const out = [], add = (x, y, row, sec, back) => out.push({ x, y, row, sec, back });
  for (let i = FAR_ROWS - 1; i >= 0; i--) for (let n = 0; n * 9 + 2 < WORLD_W - 6; n++) if (!aisle(n) && !portal(n, i)) add(n * 9 + 2, L.wallTop - ROW * (i + 1), i, Math.floor(n / SECTION), false);   // the back row first, so the ones in front cover them
  for (let y = L.wallTop + 10, n = 0; y < L.floorBottom - 8; y += 13, n++) if (n % 14 !== 13) for (let c = 0; c < SIDE_COLS; c++) { const x = c * 12 + 3; add(x, y, SIDE_COLS - 1 - c, 40 + Math.floor(n / 14), false); add(WORLD_W - x - 8, y, SIDE_COLS - 1 - c, 50 + Math.floor(n / 14), false); }
  for (let i = 0; i < NEAR_ROWS; i++) for (let n = 0; n * 9 + 2 < WORLD_W - 6; n++) if (!aisle(n)) add(n * 9 + 2, L.floorBottom + 10 + ROW * i, i, 20 + Math.floor(n / SECTION), true);
  return out;
}

// crowd: { fill (0 to 1), visitors (0 to 0.45: the share of the people here who came for the other team), seed }. people: { home, away }: how many different fans there are to pick from.
// Returns the taken seats: { x, y, back, who, away, ph (0 to 1: his own timing), loud (0 to 1: how into it he is) }.
export function fillSeats(L, crowd, people) {
  const rand = rng(((crowd.seed || 1) * 2654435761 >>> 0) || 7), fill = crowd.fill ?? 0.8, share = Math.min(0.45, crowd.visitors ?? 0.06), full = fill >= 0.985, mood = new Map();
  const sec = (m, k, make) => { if (!m.has(k)) m.set(k, make()); return m.get(k); }, home = 8 + Math.floor(rand() * 4), taken = [];   // home: the section the visitors bought up
  for (const s of seats(L)) {
    const m = sec(mood, s.sec, () => rand() - 0.5), up = Math.floor(s.x / 36) * 7 + s.row * 13 + s.sec, clump = (Math.imul(up + 11, 0x5bd1e995) >>> 0) / 4294967296 - 0.5;   // people leave gaps in bunches, not one at a time
    const p = full ? 0.985 : fill + (m * 0.24 + clump * 0.5 - (s.row - 4) * 0.016) * Math.min(1, (1 - fill) * 3.2) * (fill < 0.3 ? fill / 0.3 : 1);
    if (rand() < p) taken.push(s); else rand();
  }
  // How many of them are visitors, section by section: the one they bought up has the most, but no part of the stadium is ever more than 45% visitors.
  const bySec = new Map(); taken.forEach((s, i) => sec(bySec, s.sec, () => []).push(i)); const parts = [...bySec].map(([k, list]) => ({ list, w: k === home || k === home + 20 ? 2.6 : 0.6 + rand() * 0.8 })), want = Math.round(taken.length * share), visiting = new Set();
  const sum = (m) => parts.reduce((n, q) => n + q.list.length * Math.min(0.45, share * q.w * m), 0); let m = 1; for (let k = 0; k < 24 && Math.abs(sum(m) - want) > 1; k++) m *= Math.min(3, want / Math.max(1, sum(m)));
  for (const q of parts) q.list.map((i) => [i, rand()]).sort((a, b) => a[1] - b[1]).slice(0, Math.round(q.list.length * Math.min(0.45, share * q.w * m))).forEach(([i]) => visiting.add(i));
  return taken.map((s, i) => { const away = visiting.has(i); return { x: s.x, y: s.y, back: s.back, away, who: Math.floor(rand() * (away ? people.away : people.home)), ph: rand(), loud: rand() }; });
}
