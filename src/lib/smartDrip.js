// Smart drip: what a player wears until his coach or the commissioner changes it on his Drip tab. The gear fits his position the way it does in the
// NFL (nearly every receiver in gloves, almost no quarterback), some guys pile it on, some just come to play, and his colors go together. Worked out
// from his id, so it never reshuffles. The database has the same recipe (public.starter_drip, migration 154): change both or neither.

// Chances out of 1000 by position: [both gloves, one glove], [both arm sleeves, one, one half sleeve], [two wristbands, one], [both leg sleeves, one], short pants.
const ODDS = {
  QB: [[10, 15], [40, 180, 30], [0, 200], [30, 30], 50], RB: [[900, 25], [170, 150, 110], [230, 130], [250, 90], 550],
  WR: [[980, 5], [190, 170, 110], [180, 140], [230, 100], 650], TE: [[900, 20], [120, 140, 90], [150, 130], [120, 40], 200],
  OT: [[930, 20], [30, 20, 30], [60, 40], [20, 10], 0], OG: [[930, 20], [30, 20, 30], [60, 40], [20, 10], 0], C: [[800, 130], [30, 20, 30], [60, 40], [20, 10], 0],
  DT: [[910, 20], [50, 60, 60], [90, 60], [20, 10], 0], DL: [[910, 20], [50, 60, 60], [90, 60], [20, 10], 0], DE: [[930, 20], [110, 110, 80], [120, 80], [60, 30], 50],
  LB: [[930, 20], [140, 130, 90], [150, 100], [100, 40], 150], CB: [[970, 10], [220, 170, 110], [150, 120], [260, 100], 650], SS: [[950, 15], [190, 150, 110], [150, 120], [200, 80], 500],
  K: [[15, 5], [30, 20, 10], [20, 20], [30, 20], 50],
};
const HELMETS = { RB: ['axiom', 'axiom', 'axiom', 'axiom', 'speedflex'], big: ['f7', 'f7', 'speedflex', 'speedflex', 'axiom'], all: ['speedflex', 'speedflex', 'speedflex', 'f7', 'axiom'] };
const BIG = ['OT', 'OG', 'C', 'DL', 'DT'];

// A steady number from 0 to 999 for this player and this piece of gear (salt).
export function roll(id, salt) {
  let h = salt; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 2147483647;
  for (let k = 0; k < 2; k++) { const m = h % 46337; h = (m * m + Math.floor(h / 46337) * 7919 + salt) % 2147483647; }   // stirred, so neighbors on a roster don't dress alike
  return h % 1000;
}

export function smartDrip(p) {
  const at = p?.position || p?.pos || '', pos = at === 'FS' ? 'SS' : at, id = String(p?.id ?? ''), odds = ODDS[pos] || ODDS.LB, big = BIG.includes(pos);
  const r = (salt) => roll(id, salt), pick = (salt, list) => list[r(salt) % list.length], style = r(101);   // under 220: he just comes to play. 800 and up: the full look.
  const k = style < 220 ? 0 : style >= 800 ? 1.75 : 1.15, side = (salt) => (r(salt) < 500 ? 'left' : 'right');
  const wear = (salt, [both, one], m = k) => { const n = r(salt); return n < both * m ? 'both' : n < (both + one) * m ? side(salt + 50) : 'none'; };
  const main = big ? pick(113, ['black', 'black', 'white', 'trim']) : pick(113, ['trim', 'white', 'black', 'black', 'white', 'jersey']);   // the color he builds his look around
  const also = r(117) < 650 ? main : pick(119, ['black', 'white']), other = main === 'white' ? pick(121, ['trim', 'black']) : 'white', [sb, s1, half] = odds[1], n = r(131);
  const d = {
    helmet: pick(103, HELMETS[pos] || (big ? HELMETS.big : HELMETS.all)), undershirt: style < 220 ? 'none' : r(105) < 60 ? 'long' : r(105) < 330 ? 'short' : 'none', undershirtColor: pick(107, ['black', 'white', 'jersey', 'black']),
    sleeves: n < sb * k ? 'both' : n < (sb + s1 + half) * k ? (pos === 'QB' ? 'right' : side(181)) : 'none', sleeveLength: n >= (sb + s1) * k && n < (sb + s1 + half) * k ? 'half' : 'full',
    sleeveStyle: pick(133, ['solid', 'solid', 'solid', 'solid', 'stripe', 'two_tone']), sleeveColor: also, sleeveColor2: other,
    gloves: pos === 'QB' || (pos === 'C' && r(143) >= odds[0][0]) ? { both: 'both', none: 'none' }[wear(143, odds[0], 1)] || 'left' : wear(143, odds[0], 1), gloveColor: main,   // a lone glove stays off a quarterback's throwing hand and a center's snapping hand
    wristbands: wear(151, odds[2]), wristColor: also, playsheet: pos === 'QB' && r(153) < 750,
    pants: r(155) < odds[4] ? 'short' : 'classic', compression: pick(157, ['none', 'black', 'white', 'trim']), legSleeves: wear(159, odds[3]), legColor: also === 'jersey' ? 'trim' : also,
  };
  if (d.gloves !== 'none') d.wristColor = other;   // so the bands don't blend into his gloves
  if (d.undershirt === 'long' && d.sleeves !== 'none') d.undershirt = 'short';   // never a sleeve on top of a sleeve
  if (d.playsheet && d.wristbands !== 'none') d.wristbands = 'right';   // the play sheet has the left wrist
  if (id === 'snm-01') Object.assign(d, { helmet: 'speedflex', undershirt: 'none', sleeves: 'left', sleeveLength: 'full', sleeveStyle: 'solid', sleeveColor: 'black' });   // the two looks the league already knew
  if (id === 'snm-03') d.helmet = 'f7';
  return d;
}
