// Where all 20 players line up for a snap, and what every defender's job is: who he covers, which zone he drops to, or
// whether he rushes. The engine plays from these spots and the broadcast draws them, so they always match. Spots are
// [yards past the ball (minus = the offense's side), yards from the middle].
import { FORMATIONS } from './playbookFormations.js';

export const OFF = { OT1: [-1.6, -4], OG1: [-1.45, -2], C: [-1.3, 0], OG2: [-1.45, 2], OT2: [-1.6, 4], TE: [-1.7, 6.2], QB: [-4.5, 0], RB: [-4.5, 1.8], WR1: [-0.8, -14], WR2: [-0.8, 14] };
export const DEF = { DE1: [1.7, -5], DT1: [1.6, -2.1], DL: [1.6, 0], DT2: [1.6, 2.1], DE2: [1.7, 5], LB1: [4.5, -3.2], LB2: [4.5, 3.2], CB1: [5.5, -14], CB2: [5.5, 14], SS: [11, 0.5] };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// Every zone a coverage drops men into. L and R are the corners (left and right side of the field).
const ZONES = {
  half: { L: [16, -12], R: [6, 17], SS: [16, 11], LB1: [7, -8], LB2: [8, 5] },            // Cover 2 Roll: a corner and the safety split the deep field
  third: { L: [14, -16], R: [14, 16], SS: [15, 0], LB1: [8, -7], LB2: [8, 7], DE1: [6, -11] },
  deep: { L: [19, -16], R: [19, 16], SS: [21, 0], LB1: [9, -8], LB2: [9, 8], DE1: [7, -13] },
  fire: { L: [14, -16], R: [14, 16], SS: [15, 0], LB1: [8, 3], DE1: [6, -7] },
  prevent: { L: [25, -16], R: [25, 16], SS: [29, 0], LB1: [14, -8], LB2: [14, 8], DE1: [9, 0] },
};
const zoneBook = (c) => (/prevent/i.test(c) ? ZONES.prevent : /cover 2/i.test(c) ? ZONES.half : /deep/i.test(c) ? ZONES.deep : /fire|sim/i.test(c) ? ZONES.fire : ZONES.third);

// def: the defensive call. at: where the offense's skill players are. Returns { slot: { man } | { zone: [x, y] } | { rush: true } }.
export function jobsFor(def, at) {
  const c = def.coverage || '', J = { DT1: { rush: true }, DL: { rush: true }, DT2: { rush: true }, DE1: { rush: true }, DE2: { rush: true } };
  if (def.cov === 'zone') {
    const Z = zoneBook(c), left = at.WR1[1] <= at.WR2[1] ? 'CB1' : 'CB2';
    J[left] = { zone: Z.L, wide: -1 }; J[left === 'CB1' ? 'CB2' : 'CB1'] = { zone: Z.R, wide: 1 }; J.SS = { zone: Z.SS };
    for (const k of ['LB1', 'LB2']) J[k] = Z[k] ? { zone: Z[k] } : { rush: true };
    if (Z.DE1 && (def.front === 'Spread' || def.prevent || /fire|sim/i.test(c))) J.DE1 = { zone: Z.DE1 };   // an end drops into coverage
    return J;
  }
  J.CB1 = { man: 'WR1' }; J.CB2 = { man: 'WR2' };
  if (def.blitz && /cover 0/i.test(c)) Object.assign(J, { LB2: { rush: true }, SS: { man: 'TE' }, LB1: { man: 'RB' } });
  else if (def.blitz) Object.assign(J, { LB2: { rush: true }, SS: { zone: [15, 0], free: true }, LB1: { man: 'TE' } });   // the back is nobody's: a hot read
  else if (def.robber || /goal line/i.test(c)) Object.assign(J, { LB2: { zone: [7, 0.5], free: true }, SS: { man: 'TE' }, LB1: { man: 'RB' } });
  else Object.assign(J, { SS: { zone: [15, 0], free: true }, LB1: { man: 'RB' }, LB2: { man: 'TE' } });
  return J;
}

// opts: { under (the quarterback under center), press: { CB1: true... }, room: yards to the back of the end zone }.
// Returns { off: { slot: [x, y] }, def: { slot: [x, y] }, jobs }.
export function lineUp(call = {}, def = {}, opts = {}) {
  const spots = FORMATIONS[call.form]?.spots || {}, off = {}, d = {}, room = opts.room ?? 99, box = def.box || 0;
  for (const [k, s] of Object.entries(OFF)) off[k] = (opts.under && (k === 'QB' ? [-2.2, 0] : k === 'RB' ? [-6.5, 0] : null)) || spots[k] || s;
  const jobs = jobsFor(def, off), deepest = Math.max(3, room - 1.5);
  for (const [k, s] of Object.entries(DEF)) d[k] = [...s];
  for (const k of ['CB1', 'CB2']) {
    const j = jobs[k], wr = off[j.man || (k === 'CB1' ? 'WR1' : 'WR2')], alone = j.wide && Math.sign(wr[1]) !== j.wide;
    d[k] = [opts.press?.[k] ? 1.3 : def.prevent ? 10 : j.zone && j.zone[0] > 18 ? 7.5 : 5.5, alone ? j.wide * 9 : wr[1] - Math.sign(wr[1]) * (j.man ? 0.4 : 0)];
  }
  const two = /cover 2/i.test(def.coverage || '');
  d.SS = [def.prevent ? 18 : /cover 0/i.test(def.coverage || '') ? 5.5 : jobs.SS.man ? 7.5 : cl(11 - box * 8, 6.5, 14), jobs.SS.man ? off.TE[1] * 0.75 : two ? 6 : cl(off.TE[1] * 0.15, -3, 3)];
  const lbx = cl(4.5 - box * 2.4, 3.2, 5.6), wide = def.front === 'Spread' ? 1.35 : 1;
  d.LB1 = [lbx, -3.2 * wide]; d.LB2 = [lbx, 3.2 * wide];
  for (const k of ['LB1', 'LB2']) {   // a linebacker with a man split out wide walks out over him
    const m = jobs[k].man && off[jobs[k].man]; if (m && Math.abs(m[1]) > 6.8) d[k] = [4, m[1] * 0.85];
  }
  if (jobs.LB2.rush) d.LB2 = [2.6, 3.4];   // showing blitz
  for (const k in d) d[k][0] = Math.min(d[k][0], deepest);
  return { off, def: d, jobs };
}
