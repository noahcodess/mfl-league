// The people in the stands: a few dozen different fans a side (skin, hair, hats, jerseys, hoodies, and some with a foam finger, a sign or a painted chest), each drawn once in every pose on
// one sheet, so a full stadium is only copying little pictures. Fans across the field face us; the ones on our side are seen from behind.
import { shade, brightness } from './pixels.js';
import { rng, brush } from './fieldLayout.js';

export const CW = 15, CH = 24, FOOT = 9;       // one fan's box, and how far down it his head starts when he's sitting
export const POSE = { sit: 0, lean: 1, clapA: 2, clapB: 3, up: 4, wide: 5, fist: 6, head: 7, sad: 8, yell: 9, waveA: 10, waveB: 11 }, POSES = 12;
export const PEOPLE = { home: 64, away: 28 };
const SKIN = ['#f3d2b0', '#e2b58e', '#c48a5f', '#9a6a44', '#6f4a2f'], HAIR = ['#1c1410', '#3a2618', '#6b4a2b', '#c9a45c', '#8a8d93', '#16171a', '#a5432a'], EYE = '#1a1410', PAPER = '#f3efe2';

// What everybody wears: mostly the team's colors. dress: a color the whole home crowd wears tonight, or 'bloodbath' (the Dragons in red).
function closet(team, dress) {
  if (dress?.[0] === '#') return [dress, dress, dress, shade(dress, 0.9), shade(dress, brightness(dress) > 0.8 ? 0.94 : 1.14)];
  if (dress === 'bloodbath') return ['#b00b0a', '#d01414', '#8a0909', '#b00b0a', '#e02424', '#c41010'];
  const c = team.color; return [c, c, c, c, shade(c, 0.8), shade(c, 1.2), team.accent, '#e9ecef', '#2b2f38', c];
}
function person(rand, team, dress) {
  const any = (a) => a[Math.floor(rand() * a.length)], shirt = any(closet(team, dress)), trim = dress?.[0] === '#' ? shade(dress, brightness(dress) > 0.5 ? 0.72 : 1.5) : shirt === team.accent ? team.color : team.accent, roll = rand(), skin = any(SKIN);
  const paint = !dress && roll > 0.965; return { shirt: paint ? shade(skin, 0.98) : shirt, paint, chest: paint ? team.color : trim, jersey: rand() < 0.45, hood: rand() < 0.2, skin, hair: any(HAIR), long: rand() < 0.3, hat: rand() < 0.34 ? any([team.color, team.accent, dress?.[0] === '#' ? dress : team.color]) : null, beanie: rand() < 0.3,
    prop: roll < 0.05 ? 'finger' : roll < 0.075 ? 'sign' : roll < 0.13 ? 'towel' : null, trim, sign: any([team.color, '#16171a']) };
}
// One fan in one pose, his box starting at (ox, oy).
function draw(R, ox, oy, f, pose, back) {
  const r = (x, y, w, h, c) => R(ox + x, oy + y, w, h, c), P = POSE, low = pose === P.sad ? 2 : pose === P.lean ? 1 : 0, y = FOOT + low, sk2 = shade(f.skin, 0.82), lo = shade(f.shirt, 0.72), cap = f.hat, hi = shade(f.shirt, 1.15);
  const high = pose === P.up || pose === P.wide || pose === P.waveA || pose === P.waveB;
  r(4, y + 5, 7, 8 - low, f.shirt); r(3, y + 6, 1, 6 - low, f.shirt); r(11, y + 6, 1, 6 - low, lo); r(10, y + 6, 1, 7 - low, lo); r(4, y + 5, 7, 1, hi);               // shoulders and chest
  if (f.hood) r(5, y + 4, 5, 2, lo); if (f.jersey || f.paint) { if (back) { r(5, y + 7, 5, 1, f.trim); r(6, y + 9, 3, 3 - low, f.trim); } else r(6, y + 8, 3, 3 - low, f.chest); }
  if (back) { r(5, y, 5, 5, f.hair); if (f.long) r(5, y + 5, 5, 2, shade(f.hair, 0.85)); else r(6, y + 4, 3, 1, f.skin); if (cap) { r(5, y - (f.beanie ? 1 : 0), 5, f.beanie ? 4 : 2, cap); r(5, y + 1, 5, 1, shade(cap, 0.75)); } }
  else {
    r(5, y, 5, 5, f.skin); r(9, y + 1, 1, 4, sk2); r(5, y, 5, f.beanie || !cap ? 2 : 1, cap || f.hair); if (cap && !f.beanie) r(4, y + 1, 7, 1, shade(cap, 0.7)); if (f.long) { r(4, y + 1, 1, 5, f.hair); r(10, y + 1, 1, 5, f.hair); }
    r(6, y + 2, 1, 1, EYE); r(8, y + 2, 1, 1, EYE); if (pose >= P.up && pose !== P.sad && pose !== P.head) r(6, y + 4, 3, 1, '#5a1a1a'); else if (pose === P.sad) r(6, y + 4, 3, 1, sk2);
  }
  const L = (kind) => { if (kind === 'up') { r(2, y + 2, 2, 4, f.shirt); r(2, y - 4, 1, 6, f.skin); r(2, y - 5, 2, 1, f.skin); } else if (kind === 'out') { r(1, y + 3, 3, 2, f.shirt); r(0, y - 2, 1, 5, f.skin); r(0, y - 3, 2, 1, f.skin); } else if (kind === 'down') { r(3, y + 11 - low, 1, 1, f.skin); } };
  const Rr = (kind) => { if (kind === 'up') { r(11, y + 2, 2, 4, lo); r(12, y - 4, 1, 6, f.skin); r(11, y - 5, 2, 1, f.skin); } else if (kind === 'out') { r(11, y + 3, 3, 2, lo); r(14, y - 2, 1, 5, f.skin); r(13, y - 3, 2, 1, f.skin); } else if (kind === 'down') { r(11, y + 11 - low, 1, 1, sk2); } };
  if (pose === P.up) { L('up'); Rr('up'); } else if (pose === P.wide) { L('out'); Rr('out'); } else if (pose === P.fist) { L('down'); Rr('up'); r(11, y - 6, 2, 2, f.skin); }
  else if (pose === P.waveA) { L('up'); Rr('out'); } else if (pose === P.waveB) { L('out'); Rr('up'); }
  else if (pose === P.head) { r(2, y + 1, 2, 4, f.shirt); r(11, y + 1, 2, 4, lo); r(3, y - 1, 2, 2, f.skin); r(10, y - 1, 2, 2, sk2); }
  else if (pose === P.yell) { if (!back) { r(4, y + 3, 1, 3, f.skin); r(10, y + 3, 1, 3, sk2); } r(3, y + 4, 1, 4, f.shirt); r(11, y + 4, 1, 4, lo); }
  else if (pose === P.clapA) { if (back) { L('down'); Rr('down'); } else { r(6, y + 6, 3, 2, f.skin); r(5, y + 8, 1, 1, f.shirt); r(9, y + 8, 1, 1, lo); } } else if (pose === P.clapB) { r(2, y + 6, 2, 2, f.skin); r(11, y + 6, 2, 2, sk2); }
  else { L('down'); Rr('down'); if (pose === P.lean && !back) r(6, y + 7, 3, 1, f.skin); }
  if (!high && pose !== P.fist) return;   // what he brought only comes out when he's up
  if (f.prop === 'finger') { r(11, y - 9, 3, 5, f.trim); r(12, y - 9 - (y > 9 ? 1 : 0), 1, 1, f.trim); r(11, y - 5, 4, 1, shade(f.trim, 0.8)); } else if (f.prop === 'sign' && pose !== P.fist) { r(1, y - 9, 13, 6, PAPER); r(1, y - 9, 13, 1, f.sign); r(3, y - 7, 9, 1, f.sign); r(4, y - 5, 7, 1, f.trim); }
  else if (f.prop === 'towel') { const s = pose === P.waveA || pose === P.wide; r(s ? 9 : 12, y - 8, s ? 5 : 3, s ? 3 : 5, '#f4f6f8'); r(s ? 9 : 12, y - 5, s ? 5 : 3, 1, '#cfd5db'); }
}

// Every fan in every pose: a row is one fan, a column one pose. home first, then the visitors. Returns { front, back } sheets; row n of the visitors is PEOPLE.home + n.
export function fanSheets(home, away, dress) {
  const H = rng(home.id.charCodeAt(0) * 131 + 17), A = rng((away || home).id.charCodeAt(1) * 977 + 5), crew = [...Array.from({ length: PEOPLE.home }, () => person(H, home, dress === 'normal' ? null : dress)), ...Array.from({ length: PEOPLE.away }, () => person(A, away || home, null))];
  const sheet = (back) => { const c = document.createElement('canvas'); c.width = CW * POSES; c.height = CH * crew.length; const r = brush(c.getContext('2d')); crew.forEach((f, i) => { for (let p = 0; p < POSES; p++) draw(r, p * CW, i * CH, f, p, back); }); return c; };
  return { front: sheet(false), back: sheet(true) };
}
