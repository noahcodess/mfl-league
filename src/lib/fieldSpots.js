// Where all 20 players line up for a snap, and what every defender's job is: who he covers, which zone he drops to, or
// whether he rushes. The engine plays from these spots and the broadcast draws them, so they always match. Spots are
// [yards past the ball (minus = the offense's side), yards from the middle].
import { FORMATIONS } from './playbookFormations.js';

export const OFF = { OT1: [-1.6, -4], OG1: [-1.45, -2], C: [-1.3, 0], OG2: [-1.45, 2], OT2: [-1.6, 4], TE: [-1.7, 6.2], QB: [-4.5, 0], RB: [-4.5, 1.8], WR1: [-0.8, -14], WR2: [-0.8, 14] };
export const DEF = { DE1: [1.7, -5], DT1: [1.6, -2.1], DL: [1.6, 0], DT2: [1.6, 2.1], DE2: [1.7, 5], LB1: [4.5, -3.2], LB2: [4.5, 3.2], CB1: [5.5, -14], CB2: [5.5, 14], SS: [11, 0.5] };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// Every zone a coverage drops men into. L and R are the corners (left and right side of the field). Both linebackers and the safety always drop.
const ZONES = {
  'Cover 2 Roll': { L: [15, -13], R: [6, 16], SS: [15, 11], LB1: [7, -7], LB2: [12.5, 1] },   // a corner and the safety split the deep field
  'Cover 3': { L: [14, -16], R: [14, 16], SS: [15, 0], LB1: [7, -7.5], LB2: [7, 7.5] },
  'Cover 3 Deep': { L: [18, -16], R: [18, 16], SS: [20, 0], LB1: [8.5, -2], LB2: [8, 9], DE1: [6, -12] },
  'Cover 4': { L: [13, -17], R: [13, 17], SS: [15, -5.5], LB2: [13, 5.5], LB1: [6.5, 6], DE1: [5.5, -9] },
  'Sim Pressure': { L: [14, -16], R: [14, 16], SS: [15, 0], LB1: [7.5, 0], LB2: [6.5, 10], DE1: [5.5, -10] },
  Prevent: { L: [25, -16], R: [25, 16], SS: [29, 0], LB1: [14, -8], LB2: [14, 8], DE1: [9, 0] },
};
// Everybody's job in man coverage besides the two corners on the two receivers. A name: his man. The back uncovered is a hot read.
const rush = { rush: true }, deep = { zone: [15, 0], free: true }, rob = { zone: [7, 0.5], free: true };
const MAN = {
  'Cover 1': { LB1: 'RB', LB2: 'TE', SS: deep }, 'Cover 1 Robber': { DE1: 'RB', LB2: 'TE', LB1: rob, SS: deep }, 'QB Spy': { DE1: 'RB', LB2: 'TE', LB1: { zone: [4, 0], spy: true }, SS: deep },
  'Cover 1 Bracket': { LB1: 'RB', LB2: 'TE', SS: { ...deep, star: true } }, 'Cover 0 Blitz': { LB1: 'RB', LB2: rush, SS: 'TE' }, 'Double Blitz': { LB1: rush, LB2: rush, SS: 'TE' },
  'Cover 1 Blitz': { LB1: 'TE', LB2: rush, SS: deep }, 'Safety Blitz': { LB1: 'RB', LB2: 'TE', SS: rush }, 'Corner Blitz': { LB1: 'RB', LB2: 'TE', CB2: rush, SS: 'WR2' }, 'Goal Line Man': { LB1: 'RB', LB2: rob, SS: 'TE' },
};

// def: the defensive call. at: where the offense's skill players are. Returns { slot: { man } | { zone: [x, y] } | { rush: true } }.
export function jobsFor(def, at) {
  const J = { DT1: rush, DL: rush, DT2: rush, DE1: rush, DE2: rush };
  if (def.cov === 'zone') {
    const Z = ZONES[def.coverage] || ZONES['Cover 3'], left = at.WR1[1] <= at.WR2[1] ? 'CB1' : 'CB2';
    const all = [at.WR1[1], at.WR2[1]], lean = all.every((y) => y > 4) ? 1 : all.every((y) => y < -4) ? -1 : 0, to = ([x, y], by) => [x, y + lean * by];   // both receivers on one side: everybody slides that way
    J[left] = { zone: to(Z.L, lean > 0 ? 8 : 0), wide: -1 }; J[left === 'CB1' ? 'CB2' : 'CB1'] = { zone: to(Z.R, lean < 0 ? 8 : 0), wide: 1 };
    for (const k of ['SS', 'LB1', 'LB2', 'DE1']) if (Z[k]) J[k] = { zone: to(Z[k], k === 'SS' ? 3.5 : 2.5) };
    return J;
  }
  J.CB1 = { man: 'WR1' }; J.CB2 = { man: 'WR2' };
  for (const [k, j] of Object.entries(MAN[def.coverage] || MAN['Cover 1'])) J[k] = typeof j === 'string' ? { man: j } : j;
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
  const ss = jobs.SS, late = def.coverage === 'Corner Blitz';   // he can't give away the corner blitz
  d.SS = ss.rush ? [5, 5.5] : [def.prevent ? 18 : ss.man && !late ? 6.5 : cl(11 - box * 8, 6.5, 14), late ? 5 : ss.man ? off[ss.man][1] * 0.75 : ss.zone[1] > 8 ? 6 : cl(off.TE[1] * 0.15, -3, 3)];
  const lbx = cl(4.5 - box * 2.4, 3.2, 5.6), wide = def.front === 'Spread' ? 1.35 : 1;
  d.LB1 = [lbx, -3.2 * wide]; d.LB2 = [lbx, 3.2 * wide];
  for (const k of ['LB1', 'LB2']) {   // a linebacker with a man split out wide walks out over him
    const m = jobs[k].man && off[jobs[k].man]; if (m && Math.abs(m[1]) > 6.8) d[k] = [4, m[1] * 0.85];
  }
  for (const k of ['LB1', 'LB2']) if (jobs[k].rush || def.coverage === 'Sim Pressure') d[k] = [2.6, k === 'LB1' ? -3.4 : 3.4];   // showing blitz
  if (jobs.CB2.rush) d.CB2 = [3.4, Math.sign(d.CB2[1]) * Math.min(11, Math.abs(d.CB2[1]))];
  for (const k in d) d[k][0] = Math.min(d[k][0], deepest);
  return { off, def: d, jobs };
}
