// The player on the field, drawn the arcade way: a big helmet, wide shoulder pads, short quick legs, and his chest always
// turned to the camera so you can read his number whichever way he runs. Cut into pieces that bend at the joints (fieldRig
// poses them). All of his drip shows: helmet model and design, undershirt, sleeves, gloves, the QB play sheet, short or
// classic pants, compression shorts, leg sleeves, socks and cleats. Faces right; fieldRig mirrors him, never his number.
// Each piece: { px: Map 'x,y' -> color, pivot: the joint it turns around, end: where the next piece attaches }.
import { shade } from './pixels.js';

const piece = (pivot, end) => { const px = new Map(); return { px, pivot, end, set(x, y, c) { if (c) px.set(`${x},${y}`, c); }, row(y, a, b, c) { for (let x = a; x <= b; x++) this.set(x, y, c); } }; };
const on = (setting, which) => setting === 'both' || setting === which;
const tok = (t, C, fb) => (!t || t === 'none' ? fb : { jersey: C.jersey, trim: C.trim, numbers: C.numbers, white: '#f1f3f5', black: '#1c1d21' }[t] || t);

// The helmet, turned a little toward us. [y, first x, last x] of the shell for each model.
const ROUND = [[1, 11, 18], [2, 9, 20], [3, 8, 21], [4, 7, 22], [5, 6, 22], [6, 6, 23], [7, 6, 23], [8, 6, 23], [9, 6, 23], [10, 6, 23], [11, 6, 23], [12, 6, 23], [13, 6, 22], [14, 7, 22], [15, 7, 21], [16, 8, 19]];
const SHELLS = { speedflex: ROUND, f7: ROUND.map(([y, a, b]) => [y, a + (y < 4 ? 1 : 0), b]), axiom: ROUND.map(([y, a, b]) => [y, a - (y > 5 && y < 12 ? 1 : 0), b - (y < 4 ? 1 : 0)]) };
function helmet(B, look, hw) {
  const C = look.colors, skin = look.face.skin || '#c48a5f', model = look.drip?.helmet || 'speedflex', shell = SHELLS[model] || ROUND, h = C.helmet, lo = shade(h, 0.66), mid = shade(h, 0.84), hi = shade(h, 1.34), H = (x, y, c) => B.set(x + hw, y, c);
  shell.forEach(([y, a, b]) => { for (let x = a; x <= b; x++) H(x, y, x <= a + 1 || y >= 15 ? lo : x <= a + 3 || y >= 13 ? mid : h); });
  [[2, 12, 16], [3, 10, 13], [4, 9, 11], [5, 9, 10]].forEach(([y, a, b]) => { for (let x = a; x <= b; x++) H(x, y, hi); });   // the light on the shell
  const s = C.stripe === h ? C.numbers : C.stripe, ds = look.design || 'stripe';
  if (ds !== 'plain' && ds !== 'logo') [[1, 15, 17], [2, 16, 19], [3, 18, 20], [4, 19, 21], [5, 20, 22]].forEach(([y, a, b]) => { for (let x = a; x <= b; x++) H(x, y, s); });
  if (ds === 'double') [[2, 14, 14], [3, 15, 16], [4, 17, 17], [5, 18, 18]].forEach(([y, a, b]) => { for (let x = a; x <= b; x++) H(x, y, s); });
  if (ds === 'logo' || ds === 'logo_stripe') [[7, 10, 12], [8, 9, 13], [9, 9, 13], [10, 10, 12]].forEach(([y, a, b]) => { for (let x = a; x <= b; x++) H(x, y, C.numbers); });
  if (model === 'axiom') for (let x = 9; x <= 14; x++) H(x, 5, '#141518');
  H(11, 12, '#141518'); H(12, 12, '#141518'); H(11, 13, '#141518'); H(12, 13, '#141518');   // ear hole
  for (let y = 7; y <= 14; y++) for (let x = 16; x <= 22; x++) H(x, y, y === 7 ? shade(skin, 0.62) : x === 16 ? shade(skin, 0.72) : y >= 13 ? shade(skin, 0.86) : skin);   // his face
  H(18, 9, '#1d1712'); H(18, 10, '#1d1712'); H(21, 9, '#1d1712'); H(21, 10, '#1d1712');
  const m = C.mask, ms = shade(m, 0.72), bars = model === 'f7' ? [11, 13, 15] : model === 'axiom' ? [11, 14] : [11, 14, 16];
  for (let y = 8; y <= 16; y++) { H(24, y, m); H(25, y, y > 9 && y < 16 ? ms : null); } bars.forEach((y) => { for (let x = 17; x <= 25; x++) H(x, y, m); }); if (model !== 'axiom') for (let y = 11; y <= 16; y++) H(20, y, ms);
}

function body(look, w) {
  const C = look.colors, d = look.drip || {}, hw = Math.round(w / 2), B = piece([15.5 + hw, 40.5], null), j = C.jersey, js = shade(j, 0.7), jm = shade(j, 0.86), jh = shade(j, 1.2);
  const row = (y, a, b, c = j) => { for (let x = a; x <= b + w; x++) B.set(x, y, c); B.set(a, y, js); B.set(a + 1, y, jm); B.set(b + w, y, jm); };
  [[18, 9, 22], [19, 6, 25], [20, 4, 27], [21, 4, 27], [22, 4, 27], [23, 4, 27], [24, 5, 26]].forEach(([y, a, b]) => row(y, a, b));   // the pads
  for (let x = 7; x <= 24 + w; x++) B.set(x, 19, jh); for (let x = 6; x <= 9; x++) { B.set(x, 20, jh); B.set(x + 16 + w, 20, jh); }
  for (let y = 25; y <= 38; y++) row(y, y < 33 ? 7 : 8, y < 33 ? 24 : 23);
  for (let x = 12; x <= 19; x++) B.set(x + hw, 18, d.undershirt && d.undershirt !== 'none' ? tok(d.undershirtColor, C, '#1c1d21') : C.trim);   // the collar
  for (let x = 8; x <= 23 + w; x++) { B.set(x, 39, shade(C.pants, 0.55)); B.set(x, 40, shade(C.pants, 0.9)); } B.set(16 + hw, 39, '#c9ced6');   // belt
  helmet(B, look, hw);
  return B;
}

// An arm: sleeve and upper arm, then forearm and glove. which: 'right' (nearer the camera's left when he faces right) or 'left'.
function arm(look, which, tone, x) {
  const C = look.colors, d = look.drip || {}, skin = shade(look.face.skin || '#c48a5f', tone), j = shade(C.jersey, tone), U = piece([x + 0.5, 21.5], [x + 0.5, 28.5]), F = piece([x + 0.5, 29], [x + 0.5, 35.5]);
  const under = d.undershirt && d.undershirt !== 'none' ? shade(tok(d.undershirtColor, C, '#1c1d21'), tone) : null, sl = on(d.sleeves, which) ? [shade(tok(d.sleeveColor, C, '#1c1d21'), tone), shade(tok(d.sleeveColor2, C, '#f1f3f5'), tone)] : null;
  const at = (y) => (sl ? (d.sleeveStyle === 'two_tone' && y >= 32 ? sl[1] : d.sleeveStyle === 'stripe' && y === 31 ? sl[1] : sl[0]) : under && (d.undershirt === 'long' || y <= 27) ? under : skin);
  for (let y = 20; y <= 25; y++) { U.row(y, x - 2, x + 3, y === 24 ? shade(C.trim, tone) : j); U.set(x - 2, y, shade(j, 0.74)); } U.row(19, x - 1, x + 2, shade(j, 1.12));
  for (let y = 26; y <= 28; y++) { U.row(y, x - 1, x + 2, at(y)); U.set(x - 1, y, shade(at(y), 0.82)); }
  for (let y = 29; y <= 33; y++) { F.row(y, x - 1, x + 2, at(y)); F.set(x - 1, y, shade(at(y), 0.82)); }
  const gl = on(d.gloves ?? 'both', which) ? shade(tok(d.gloveColor || 'trim', C, C.trim), tone) : skin; F.row(34, x - 1, x + 2, gl); F.row(35, x - 1, x + 2, gl); F.row(36, x, x + 2, shade(gl, 0.86));
  if (d.playsheet && which === 'left') { F.row(30, x - 1, x + 2, shade('#f4f4f0', tone)); F.row(31, x - 1, x + 2, shade('#5a6270', tone)); F.row(32, x - 1, x + 2, shade('#f4f4f0', tone)); }
  return [U, F];
}

// A leg: a thick thigh (pants with the side stripe, or short pants over skin or compression) and a shin with sock and cleat.
function leg(look, which, tone, x, tall) {
  const C = look.colors, d = look.drip || {}, skin = shade(look.face.skin || '#c48a5f', tone), p = shade(C.pants, tone), T = piece([x + 0.5, 40.5], [x + 0.5, 47.5]), S = piece([x + 0.5, 48], null), short = d.pants === 'short';
  const stripe = shade([C.trim, C.numbers, C.jersey].find((c) => c && c !== C.pants) || '#1c1d21', tone);
  for (let y = 40; y <= 47; y++) { const bare = short && y >= 45; T.row(y, x - 3, x + 3, bare ? (y === 45 && d.compression && d.compression !== 'none' ? shade(tok(d.compression, C, '#1c1d21'), tone) : skin) : p); T.set(x - 3, y, shade(bare ? skin : p, 0.78)); if (!bare) { T.set(x - 1, y, stripe); T.set(x, y, stripe); } }
  const sock = shade(C.socks || C.jersey, tone), sk = shade([C.trim, C.numbers].find((c) => c && c !== C.socks) || '#f1f3f5', tone), ls = on(d.legSleeves, which) ? shade(tok(d.legColor, C, '#1c1d21'), tone) : null, end = 52 + tall;
  for (let y = 48; y <= end; y++) { const c = ls && y <= 49 ? ls : y === 49 ? sk : sock; S.row(y, x - 2, x + 2, c); S.set(x - 2, y, shade(c, 0.78)); }
  S.row(end + 1, x - 2, x + 4, '#1a1a1e'); S.row(end + 2, x - 2, x + 5, '#1a1a1e'); S.row(end + 3, x - 2, x + 5, '#4a4b52'); const sw = shade(C.trim, tone); S.set(x + 1, end + 1, sw); S.set(x + 2, end + 1, sw); S.set(x + 2, end + 2, sw);
  return [T, S];
}

// look: { colors, face, drip, design, wide, tall, number }. face: 1 facing right (his right arm on the trailing side), -1 left.
export function playerArt(look, face = 1) {
  const w = look.wide || 0, hw = Math.round(w / 2), t = look.tall || 0, near = face < 0 ? 'left' : 'right', far = face < 0 ? 'right' : 'left';
  const [nu, nf] = arm(look, near, 1, 5), [fu, ff] = arm(look, far, 0.9, 25 + w), [nt, ns] = leg(look, near, 1, 12 + hw, t), [ft, fs] = leg(look, far, 0.82, 19 + hw, t);
  return { body: body(look, w), nu, nf, fu, ff, nt, ns, ft, fs, chest: [15.5 + hw + 0.5, 28.5], number: look.number };
}

// Jersey numbers: thick 5 by 7 block digits, readable from the stands.
const DIGITS = { 0: 'VRRRRRV', 1: 'GOGGGGP', 2: 'VDDVYYV', 3: 'VDDPDDV', 4: 'RRRVDDD', 5: 'VYYVDDV', 6: 'VYYVRRV', 7: 'VDDGGMM', 8: 'VRRVRRV', 9: 'VRRVDDV' }, ROW = { V: '11111', R: '11011', D: '00011', Y: '11000', G: '00110', O: '01110', P: '01111', M: '01100' };
// Every pixel of a number around its middle: [dx, dy, true for the digit, false for its edge].
export function numberPixels(n) {
  const text = String(n ?? ''), cells = [], wide = text.length * 6 - 1; [...text].forEach((ch, k) => [...(DIGITS[ch] || '')].forEach((r, y) => [...ROW[r]].forEach((b, x) => { if (b === '1') cells.push([k * 6 + x - Math.floor(wide / 2), y - 3]); })));
  const has = new Set(cells.map((c) => c.join())), edge = new Set(); cells.forEach(([x, y]) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${y + b}`; if (!has.has(k)) edge.add(k); } });
  return [...[...edge].map((k) => [...k.split(',').map(Number), false]), ...cells.map(([x, y]) => [x, y, true])];
}
