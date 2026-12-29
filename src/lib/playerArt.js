// The player on the field, drawn the arcade way: a big helmet (playerHelmet), wide shoulder pads, and his chest always turned to
// the camera so you can read his number whichever way he runs. His body is built from his own height and weight: a 170-pound
// corner is lean, a 340-pound tackle has a gut and thick legs, and a tall man really is taller. Cut into pieces that bend at
// the joints (fieldRig poses them). All of his gear shows: undershirt, sleeves, gloves, play sheet, pants, compression, leg
// sleeves. Faces right; fieldRig mirrors him, never his number. Drawn at 1.5 times the old size (RES) for the extra detail.
import { piece, tone } from './pixelPiece.js';
import { drawHelmet } from './playerHelmet.js';
import { dripColor } from './uniformGear.js';

export const RES = 2 / 3;   // one of these pixels next to an official's
const on = (setting, which) => setting === 'both' || setting === which, R = Math.round, lerp = (a, b, k) => a + (b - a) * k, cl = (v) => Math.max(0, Math.min(1, v));
const sm = (k) => k * k * (3 - 2 * k);

// His frame from the scale and the tape measure. fat 0 to 1 (about a 25 to a 42 body mass index), tall 0 to 1 (5'7" to 6'9").
export function frameOf(p) {
  const h = p.height || 73, w = p.weight || 215, bmi = (w / (h * h)) * 703; return { fat: R(cl((bmi - 24.5) / 17) * 12) / 12, tall: R(cl((h - 67) / 14) * 7) / 7 };
}
const sizes = ({ fat = 0.2, tall = 0.4 } = {}) => {
  const torso = R(27 + 4 * tall + 2 * fat), hip = 21 + torso;
  return { fat, tall, torso, hip, SH: 14.5 + 5 * fat, CH: 11 + 5.5 * fat, BE: 9.4 + 10.6 * fat, WA: 9 + 8.5 * fat, arm: R(6 + 3.4 * fat), armLen: 9 + 2 * tall, thigh: R(8 + 5.5 * fat), shin: R(6 + 2.4 * fat), tLen: R(9 + 3.5 * tall), sLen: R(8 + 4 * tall), gap: 4.2 + 2.4 * fat };
};
const TOP = 0;   // the crown of the helmet

function body(look, z) {
  const C = look.colors, d = look.drip || {}, B = piece([0, z.hip]), j = C.jersey, y0 = 21, T = z.torso;
  const wide = (k) => { const b = 0.66; return k < b ? lerp(z.CH, z.BE, sm(k / b)) : lerp(z.BE, z.WA, sm((k - b) / (1 - b))); };
  for (let i = 0; i <= T; i++) {   // the jersey, tucked in, hanging over a big belly
    const k = i / T, w = wide(k), out = z.fat * 3.4 * Math.sin(Math.min(1, k / 0.95) * Math.PI) ** 1.5, a = R(-w), b = R(w + out) - 1, y = y0 + i;
    for (let x = a; x <= b; x++) {
      const u = (x - a) / Math.max(1, b - a), belly = z.fat > 0.45 && k > 0.8, fold = (x * 2 + i * 3) % 17 === 0 && k > 0.55 && u > 0.15 && u < 0.85;
      B.set(x, y, tone(j, u < 0.06 ? 0.55 : u < 0.17 ? 0.72 : belly ? 0.8 : fold ? 0.82 : u > 0.93 ? 0.74 : u > 0.56 && u < 0.76 && k < 0.7 ? 1.12 : u > 0.86 ? 0.88 : 1));
    }
    if (i > 9) { B.set(a + 2, y, tone(C.trim, 0.9)); if (i % 2) B.set(a + 3, y, tone(C.trim, 0.72)); }   // the side panel
  }
  [[-1, 0.5], [0, 0.72], [1, 0.88], [2, 0.96], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 0.98], [9, 0.93]].forEach(([dy, k]) => {   // shoulder pads
    const w = R(z.SH * k); for (let x = -w; x < w; x++) { const u = (x + w) / (2 * w); B.set(x, y0 + dy, tone(j, dy < 1 ? 1.32 : dy < 3 ? 1.16 : u < 0.07 ? 0.6 : u < 0.16 ? 0.8 : dy > 8 ? 0.8 : u > 0.94 ? 0.76 : 1)); }
  });
  for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) { const x = sd * R(z.SH * 0.68) + (sd > 0 ? k - 4 : k); B.set(x, y0 + 1, C.trim); B.set(x, y0 + 2, tone(C.numbers, 0.95)); B.set(x, y0 + 3, C.trim); }   // stripes over the shoulders
  const under = d.undershirt && d.undershirt !== 'none' ? dripColor(d.undershirtColor, C, '#1c1d21') : null;
  for (let x = -5; x <= 5; x++) { B.set(x, y0 - 1, under || tone(C.trim, 0.85)); B.set(x, y0, Math.abs(x) < 4 ? under || C.trim : C.trim); } for (let x = -2; x <= 3; x++) B.set(x, y0 + 1, C.trim); B.set(0, y0 + 2, C.trim); B.set(1, y0 + 2, C.trim); B.set(0, y0 + 1, '#f1f3f5'); B.set(1, y0 + 1, tone('#f1f3f5', 0.8));   // V collar and the league shield
  for (let i = 0; i < 3; i++) { const w = R(z.WA) + (i > 1 ? 0 : 0); for (let x = -w; x < w + R(z.fat * 1.4); x++) B.set(x, z.hip - 1 + i, i === 0 ? '#26272c' : tone(C.pants, i === 1 ? 0.8 : 0.95)); } B.set(1, z.hip - 1, '#cfd3da'); B.set(2, z.hip - 1, '#9aa0a8');   // belt
  drawHelmet(B, look, TOP);
  return B;
}

// An arm: the jersey sleeve and upper arm, then the forearm and glove. which: 'right' or 'left'.
function arm(look, which, t, x, z) {
  const C = look.colors, d = look.drip || {}, skin = tone(look.face?.skin || '#c48a5f', t), j = tone(C.jersey, t), w = z.arm, L = R(z.armLen), y0 = 23, a = x - (w >> 1), b = a + w - 1, U = piece([x + 0.5, y0 + 2], [x + 0.5, y0 + 2 + L]), F = piece([x + 0.5, y0 + 2 + L], [x + 0.5, y0 + 1 + 2 * L]);
  const under = d.undershirt && d.undershirt !== 'none' ? tone(dripColor(d.undershirtColor, C, '#1c1d21'), t) : null, sl = on(d.sleeves, which) ? [tone(dripColor(d.sleeveColor, C, '#1c1d21'), t), tone(dripColor(d.sleeveColor2, C, '#f1f3f5'), t)] : null, elbow = y0 + 2 + L;
  const half = d.sleeveLength === 'half', cloth = (y) => (sl && !(half && y < elbow - 1) ? (d.sleeveStyle === 'two_tone' && y >= elbow + (half ? 3 : 1) ? sl[1] : d.sleeveStyle === 'stripe' && (y === elbow - 1 + (half ? 2 : 0) || y === elbow + (half ? 2 : 0)) ? sl[1] : sl[0]) : under && (d.undershirt === 'long' || y <= y0 + 9) ? under : null);
  const paint = (P, y, k0, k1) => { const c = cloth(y) || skin; for (let q = a + k0; q <= b - k1; q++) P.set(q, y, tone(c, q <= a + k0 ? 0.68 : q <= a + k0 + 1 ? 0.86 : q === b - k1 - 1 ? 1.12 : 1)); };
  for (let y = y0 - 2; y <= y0 + 6; y++) for (let q = a - 1; q <= b + 1; q++) { if (y === y0 - 2 && (q < a + 1 || q > b - 1)) continue; U.set(q, y, y === y0 + 4 ? tone(C.trim, t) : y === y0 + 5 ? tone(C.numbers, t) : y === y0 + 6 ? tone(j, 0.7) : tone(j, y < y0 ? 1.2 : q <= a ? 0.7 : q === b ? 1.08 : 1)); }
  for (let y = y0 + 7; y <= elbow; y++) paint(U, y, 0, 0);
  for (let y = elbow - 1; y <= elbow + L - 4; y++) paint(F, y, y > elbow + 3 ? 1 : 0, 0);
  if (sl && d.sleeveStyle !== 'two_tone') for (let q = a + 1; q <= b; q++) F.set(q, elbow + L - 4, tone(sl[0], 0.75));   // the end of the sleeve
  const g = on(d.gloves ?? 'both', which) ? tone(dripColor(d.gloveColor || 'trim', C, C.trim), t) : null, gy = elbow + L - 3;
  for (let y = gy; y <= gy + 4; y++) for (let q = a + (y > gy + 3 ? 2 : 1); q <= b + (y > gy && y < gy + 4 ? 1 : 0); q++) F.set(q, y, tone(g || skin, y === gy && g ? 0.7 : q === a + 1 ? 0.8 : y === gy + 4 ? 0.82 : 1));
  if (g) F.set(b - 1, gy + 1, tone(g, 1.35));
  if (on(d.wristbands, which)) { const w = tone(dripColor(d.wristColor, C, '#f1f3f5'), t); for (let y = gy - 3; y < gy; y++) for (let q = a + 1; q <= b; q++) F.set(q, y, tone(w, y === gy - 1 ? 0.78 : q === a + 1 ? 0.8 : 1)); }
  if (d.playsheet && which === 'left') for (let y = elbow + 1; y <= elbow + 5; y++) for (let q = a; q <= b; q++) F.set(q, y, tone(y % 2 ? '#f4f4f0' : q % 3 ? '#5a6270' : '#d23b3b', t));
  return [U, F];
}

// A leg: thigh in the pants (side stripe, knee pad), then the shin: leg sleeve, sock, cleat with its sole.
function leg(look, which, t, x, z) {
  const C = look.colors, d = look.drip || {}, skin = tone(look.face?.skin || '#c48a5f', t), p = tone(C.pants, t), y0 = z.hip + 1, w = z.thigh, a = x - (w >> 1), b = a + w - 1, T = piece([x + 0.5, y0], [x + 0.5, y0 + z.tLen]), S = piece([x + 0.5, y0 + z.tLen], null), knee = y0 + z.tLen, short = d.pants === 'short';
  const s1 = tone([C.trim, C.numbers, C.jersey].find((c) => c && c !== C.pants) || '#1c1d21', t), s2 = tone([C.jersey, C.numbers].find((c) => c && c !== C.pants && tone(c, t) !== s1) || C.jersey, t);
  for (let y = y0 - 2; y <= knee + 1; y++) {
    const taper = R(((y - y0) / z.tLen) * (w - z.shin) * 0.42), bare = short && y >= knee - 3, comp = bare && d.compression && d.compression !== 'none' && y < knee - 1, c = bare ? (comp ? tone(dripColor(d.compression, C, '#1c1d21'), t) : skin) : p;
    for (let q = a + taper; q <= b - (taper >> 1); q++) T.set(q, y, tone(c, q === a + taper ? 0.66 : q === a + taper + 1 ? 0.84 : q === b - (taper >> 1) ? 0.9 : 1));
    if (!bare) { const m = a + taper + 3; T.set(m, y, s1); T.set(m + 1, y, s1); if (w > 10) T.set(m + 2, y, s2); }
    if (short && y === knee - 4) for (let q = a + taper; q <= b - (taper >> 1); q++) T.set(q, y, tone(p, 0.72));   // the hem
  }
  if (!short) for (let y = knee - 2; y <= knee; y++) for (let q = b - 4; q <= b - 1; q++) if (T.get(q, y)) T.set(q, y, tone(p, y === knee ? 0.86 : 1.1));   // knee pad
  const sw = z.shin, sa = x - (sw >> 1), sb = sa + sw - 1, end = knee + z.sLen, sock = tone(C.socks || C.jersey, t), band = tone([C.trim, C.numbers].find((c) => c && c !== C.socks) || '#f1f3f5', t), ls = on(d.legSleeves, which) ? tone(dripColor(d.legColor, C, '#1c1d21'), t) : null;
  for (let y = knee - 1; y <= end; y++) { const i = y - knee, c = ls && i < z.sLen * 0.45 ? ls : i === 2 || i === 4 ? band : i > z.sLen - 2 ? tone('#f1f3f5', t) : sock; for (let q = sa; q <= sb; q++) S.set(q, y, tone(c, q === sa ? 0.68 : q === sa + 1 ? 0.86 : 1)); }
  const shoe = tone('#1b1b20', t), hi = tone(C.trim, t);
  for (let i = 0; i < 4; i++) for (let q = sa - 1; q <= sb + (i === 0 ? 1 : i === 1 ? 3 : 4); q++) S.set(q, end + 1 + i, i === 3 ? '#5b5d66' : tone(shoe, i === 0 ? 1.25 : 1)); for (let q = 0; q < 4; q++) S.set(sa + 1 + q, end + 2 + (q > 2 ? 0 : q > 0 ? 1 : 0), hi); for (let q = sa; q <= sb + 3; q += 2) S.set(q, end + 5, '#2b2c31');   // laces, swoosh, sole, cleats
  return [T, S];
}

// look: { colors, face, drip, design, frame (frameOf), number, logo }. face: 1 facing right (his right arm on the trailing side), -1 left.
export function playerArt(look, face = 1) {
  const z = sizes(look.frame), near = face < 0 ? 'left' : 'right', far = face < 0 ? 'right' : 'left', ax = R(z.SH - z.arm / 2 + 0.5), lx = R(z.gap);
  const [nu, nf] = arm(look, near, 1, -ax, z), [fu, ff] = arm(look, far, 0.88, ax - 1, z), [nt, ns] = leg(look, near, 1, -lx, z), [ft, fs] = leg(look, far, 0.8, lx, z);
  return { body: body(look, z), nu, nf, fu, ff, nt, ns, ft, fs, chest: [1.5 + z.fat, 21 + 10 + 5.5], number: look.number, res: RES };
}

// Jersey numbers: thick 7 by 10 block digits, readable from the stands.
const ROW = { V: '1111111', R: '1100011', D: '0000011', Y: '1100000', G: '0011100', O: '0111100', P: '0011111', M: '0000110', N: '0001100', B: '0111110' };
const DIGITS = { 0: 'VVRRRRRRVV', 1: 'GOOGGGGGBB', 2: 'VVDDVVYYVV', 3: 'VVDDPPDDVV', 4: 'RRRRVVDDDD', 5: 'VVYYVVDDVV', 6: 'VVYYVVRRVV', 7: 'VVDDMMNNNN', 8: 'VVRRVVRRVV', 9: 'VVRRVVDDVV' };
const cells = new Map();
// Every pixel of a number around its middle: [dx, dy, true for the digit, false for its edge].
export function numberPixels(n) {
  const text = String(n ?? ''); if (cells.has(text)) return cells.get(text);
  const list = [], wide = text.length * 8 - 1; [...text].forEach((ch, k) => [...(DIGITS[ch] || '')].forEach((r, y) => [...ROW[r]].forEach((b, x) => { if (b === '1') list.push([k * 8 + x - Math.floor(wide / 2), y - 5]); })));
  const has = new Set(list.map((c) => c.join())), edge = new Set(); list.forEach(([x, y]) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${y + b}`; if (!has.has(k)) edge.add(k); } });
  const out = [...[...edge].map((k) => [...k.split(',').map(Number), false]), ...list.map(([x, y]) => [x, y, true])]; cells.set(text, out); return out;
}
