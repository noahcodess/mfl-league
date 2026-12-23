// The helmet on the field, turned a little toward us, at full detail: each model's own shell (SpeedFlex: tall dome with the flex
// panel; Axiom: long and low with black cutouts; F7: boxy with raised ridges), its facemask, vents, ear hole, jaw flap and
// chin strap, the team's design (stripe, double, logo, both or plain), his face behind the bars and long hair out the back.
import { tone } from './pixelPiece.js';

const MODEL = {
  speedflex: { rx: 12.4, ry: 11.6, p: 2.2, bars: [13, 16, 19], front: 12 },
  axiom: { rx: 13.2, ry: 10.6, p: 2.05, bars: [13, 17], front: 13 },
  f7: { rx: 12.2, ry: 11.4, p: 2.9, bars: [12, 14, 16, 19], front: 12 },
};
const LONG = { long: 7, locs: 8, braids: 7, mullet: 6, manbun: 4, twists: 4, curly: 3, afro: 3, curtains: 3 };

// Paints it onto the body piece B. top: the y of the crown.
export function drawHelmet(B, look, top) {
  const C = look.colors, face = look.face || {}, skin = face.skin || '#c48a5f', model = MODEL[look.drip?.helmet] ? look.drip.helmet : 'speedflex', M = MODEL[model], h = C.helmet, H = (x, y, c) => B.set(x, y + top, c);
  const hair = LONG[face.style]; if (hair) for (let y = 17; y < 19 + hair; y++) for (let x = -11; x <= -5; x++) if (!(y > 16 + hair && (x + y) & 1)) H(x, y, tone(face.hair || '#17110e', (x + y) % 3 ? 1 : 0.7));   // out the back
  const inside = (x, y) => Math.abs((x + 0.5) / M.rx) ** M.p + Math.abs((y - 11 + 0.5) / M.ry) ** M.p <= 1 && !(x > 2 && y > 17) && y < 22;
  for (let y = 0; y < 23; y++) for (let x = -14; x <= 13; x++) {
    if (!inside(x, y)) continue;
    const l = 0.28 * (x / 12) - 0.86 * ((y - 11) / 11), edge = !inside(x - 1, y) || !inside(x, y + 1);
    H(x, y, tone(h, edge ? 0.52 : l > 0.72 ? 1.42 : l > 0.42 ? 1.2 : l > -0.3 ? 1 : l > -0.62 ? 0.82 : 0.66));
  }
  design(H, inside, look, C, h);
  if (model === 'speedflex') { for (const [x, y] of [[5, 3], [6, 3], [7, 3], [8, 4], [4, 4], [4, 5], [4, 6], [9, 5], [9, 6]]) if (inside(x, y)) H(x, y, tone(h, 0.68)); for (let x = -7; x <= -4; x++) H(x, 4, tone(h, 0.5)); }
  if (model === 'axiom') { for (let i = 0; i < 9; i++) { H(-9 + i, 6 - (i >> 2), '#15161a'); H(-9 + i, 7 - (i >> 2), '#15161a'); } for (let y = 13; y <= 18; y++) H(-10 + (y > 15 ? 1 : 0), y, '#15161a'); }
  if (model === 'f7') { for (let x = -8; x <= 6; x++) if (inside(x, 3)) H(x, 3, tone(h, 1.36)); for (let x = -9; x <= 3; x++) { H(x, 7, tone(h, 1.25)); H(x, 8, tone(h, 0.7)); } }
  for (const [x, y] of [[-5, 15], [-4, 15], [-3, 15], [-5, 16], [-4, 16], [-3, 16], [-4, 17]]) H(x, y, '#141518');   // ear hole
  for (let y = 10; y <= 20; y++) for (let x = 2; x <= 11; x++) { if (y > 17 && x > 9 || y === 20 && x < 4) continue; H(x, y, y === 10 ? tone(skin, 0.55) : x <= 3 ? tone(skin, 0.7) : y >= 18 ? tone(skin, 0.8) : x === 11 ? tone(skin, 1.1) : skin); }   // his face
  if (['beard', 'chinstrap', 'goatee', 'stubble'].includes(face.beard)) for (let y = 17; y <= 20; y++) for (let x = face.beard === 'goatee' ? 7 : 4; x <= 10; x++) if (B.get(x, y + top) && !(y === 17 && x > 6 && x < 10)) H(x, y, face.beard === 'stubble' ? tone(skin, 0.72) : face.hair || '#17110e');
  for (const x of [6, 10]) { H(x, 12, '#f4efe6'); H(x, 13, '#1b1410'); H(x, 12, '#1b1410'); H(x - 1, 12, '#efe9df'); H(x - 1, 11, tone(face.hair || '#2a1c14', 0.9)); H(x, 11, tone(face.hair || '#2a1c14', 0.9)); if (face.eyeBlack) { H(x, 14, '#0f0f12'); H(x - 1, 14, '#0f0f12'); } }
  for (let x = 2; x <= 8; x++) H(x, 20, '#e9eaee'); H(2, 19, '#d3d5db'); H(1, 18, '#d3d5db'); H(8, 19, '#e9eaee');   // chin strap
  mask(H, C.mask, M, model);
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// How different a logo's colors are from the helmet's, on average (0: the same).
function far(L, h) { const q = rgb(h), all = L.px.filter(Boolean).map((c) => { const p = rgb(c); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }); return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 999; }

function design(H, inside, look, C, h) {
  const s = C.stripe === h ? C.numbers : C.stripe, d = look.design || 'stripe', band = (x, y, c) => { if (inside(x, y)) H(x, y, tone(c, y < 3 ? 1.15 : 1)); };
  if (d === 'stripe' || d === 'logo_stripe') for (let y = 0; y <= 9; y++) for (let k = 0; k < 4; k++) band(Math.round(2.5 + y * 0.75) + k, y, k === 0 || k === 3 ? tone(s, 0.8) : s);
  if (d === 'double') for (let y = 0; y <= 9; y++) for (const k of [0, 1, 4, 5]) band(Math.round(1.5 + y * 0.72) + k, y, s);
  if (d !== 'logo' && d !== 'logo_stripe') return;
  const L = look.logo;   // the team's real logo, shrunk to fit the shell
  if (L && far(L, h) < 95) for (let y = -1; y <= L.h; y++) for (let x = -1; x <= L.w; x++) {   // a dark logo on a dark helmet gets a thin rim, or nobody could see it
    const at = (a, b) => a >= 0 && b >= 0 && a < L.w && b < L.h && L.px[b * L.w + a], X = -10 + x, Y = 6 + y; if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) && inside(X, Y) && X < 2) H(X, Y, tone(C.numbers, 0.92));
  }
  if (L) { for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const c = L.px[y * L.w + x], X = -10 + x, Y = 6 + y; if (c && inside(X, Y) && X < 2) H(X, Y, c); } return; }
  [[8, -7, -4], [9, -8, -3], [10, -9, -2], [11, -9, -2], [12, -8, -3], [13, -7, -4]].forEach(([y, a, b]) => { for (let x = a; x <= b; x++) H(x, y, x === a || y === 13 ? tone(C.numbers, 0.8) : C.numbers); });
}

function mask(H, m, M, model) {
  const lo = tone(m, 0.62), hi = tone(m, 1.25), f = M.front;
  for (let y = 11; y <= 20; y++) { H(f, y, m); H(f + 1, y, y > 12 && y < 20 ? lo : null); }
  for (const y of M.bars) for (let x = model === 'f7' ? 2 : 3; x <= f + 1; x++) { H(x, y, x % 5 === 0 ? hi : m); if (model === 'axiom') H(x, y + 1, lo); }
  if (model !== 'axiom') for (let y = M.bars[0]; y <= 20; y++) H(8, y, lo);
  for (let x = 6; x <= f; x++) H(x, 20, m); H(2, M.bars[0], '#d8dade'); H(2, M.bars[0] + 1, '#8d9199');   // the clip on the shell
}
