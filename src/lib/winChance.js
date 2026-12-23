// What every coach's brain runs on: the chance a team wins from any spot in the game. It's worked out once, backward from the
// final whistle, by asking the same question over and over: with this lead, this field position and this many seconds, what is a
// normal set of downs worth, and what's the best 4th down call after it? The first half is worked out the same way and flows
// into the second, so a coach knows who gets the ball after halftime. Rates come from thousands of this league's own games.
// It knows nothing about the teams playing or what's about to happen: only what a smart coach could know.
export const STEP = 5, HALF = 720, MAX_LEAD = 24, KICK_SPOT = 26;   // seconds per row, a half, the biggest lead tracked, where a kickoff leaves them
const XS = 21, DS = MAX_LEAD * 2 + 1, at = (t, d, x) => (t * DS + d) * XS + x;
// The chance to pick up this many yards on one do-or-die snap (3rd and 4th downs, all depths).
const CONVERT = [0.8, 0.72, 0.63, 0.58, 0.53, 0.5, 0.45, 0.41, 0.36, 0.34, 0.31, 0.25, 0.21, 0.2, 0.18, 0.15, 0.13, 0.1, 0.09, 0.07, 0.06, 0.05, 0.04, 0.04, 0.03, 0.03];
export const convertChance = (toGo, goal = false) => (toGo > 25 ? 0.02 : CONVERT[Math.max(0, Math.round(toGo))]) * (goal ? 0.88 : 1);   // goal: it has to reach the end zone, where there's no room to throw
export const TWO_POINT = 0.48, EXTRA_POINT = 0.95, ONSIDE = 0.085;
const normalKick = (dist) => (dist > 60 ? 0 : Math.min(0.96, 1.02 - Math.max(0, dist - 24) * 0.0065 - Math.max(0, dist - 46) ** 1.6 * 0.011));
// A set of downs in each gear: seconds per snap, the chance it moves the chains, and the chance it's a turnover.
const GEARS = [{ s: 8, c: 0.655, to: 0.055 }, { s: 15, c: 0.695, to: 0.042 }, { s: 24, c: 0.63, to: 0.032 }];
const GAINS = [[11, 0.42], [15, 0.28], [21, 0.19], [34, 0.11]], SNAPS = [0.3, 0.36, 0.34], TOGO = [[1, 0.13], [3, 0.2], [6, 0.25], [10, 0.26], [16, 0.16]];
const I = new Uint8Array(140), U = new Float64Array(140); for (let y = 0; y < 140; y++) { const q = Math.min(20, y / 5); I[y] = Math.min(19, Math.floor(q)); U[y] = q - I[y]; }   // a yard line to its place in the table
const lead = (d) => Math.max(0, Math.min(DS - 1, Math.round(d) + MAX_LEAD));

// ends: what each lead is worth when this half runs out, one list per table. The first half needs two tables (the team with the
// ball gets the second half kickoff, or doesn't), and every change of possession hops from one to the other.
function solve(ends, TS = HALF / STEP + 1) {   // TS: how many rows
  const all = ends.map((E) => ({ E, rows: TS, V: new Float32Array(TS * DS * XS), C: new Float32Array(TS * DS * XS), F: new Float32Array(TS * DS * XS), K: new Float32Array(TS * DS), TD: new Float32Array(TS * DS) }));
  all.forEach((T, i) => { T.foe = all[all.length - 1 - i]; });
  const add = (d, n) => Math.max(0, Math.min(DS - 1, d + n)), yard = (x) => Math.max(1, Math.min(99, x * 5));
  const look = (T, t, d, y) => { if (t <= 0) return T.E[d]; const o = (t * DS + d) * XS + I[y], k = U[y]; return T.V[o] * (1 - k) + T.V[o + 1] * k; };
  const theirs = (T, t, d, y) => 1 - look(T.foe, t, DS - 1 - d, y);          // the other side has it at their own y, and we lead by d
  const kicked = (T, t, d) => (t <= 0 ? T.E[d] : T.K[t * DS + d]);            // we just scored and lead by d
  const six = (T, t, d) => Math.max(EXTRA_POINT * kicked(T, t, add(d, 7)) + (1 - EXTRA_POINT) * kicked(T, t, add(d, 6)), TWO_POINT * kicked(T, t, add(d, 8)) + (1 - TWO_POINT) * kicked(T, t, add(d, 6)));
  const td = (T, t, d) => (t <= 0 ? six(T, 0, d) : T.TD[t * DS + d]);
  const boot = (T, t, d, y) => { const pk = normalKick(117 - y); return pk && pk * kicked(T, t - 1, add(d, 3)) + (1 - pk) * theirs(T, t - 1, d, Math.max(20, 107 - y)); };
  const fourth = (T, t, d, y, need) => {   // the best 4th down call from here
    const c = convertChance(need, y + need >= 100), go = c * (y + need >= 100 ? td(T, t - 1, d) : look(T, t - 1, d, y + need + 3)) + (1 - c) * theirs(T, t - 1, d, 100 - y);
    return Math.max(go, boot(T, t, d, y), theirs(T, t - 1, d, Math.max(14, 62 - y)));
  };
  const drive = (T, t, d, x) => {   // a fresh set of downs, in whichever gear suits the clock
    const y = yard(x), room = 100 - y, end = T.E[d], after = (A, u) => (u <= 0 ? end : A[at(u, d, x)]); let best = 0;
    for (const g of GEARS) {
      const left = (n) => t - Math.max(1, Math.round((g.s * n) / STEP)), c = room <= 10 ? g.c + 0.17 : room <= 20 ? g.c + 0.07 : g.c;
      const v = c * (SNAPS[0] * after(T.C, left(1)) + SNAPS[1] * after(T.C, left(2)) + SNAPS[2] * after(T.C, left(3))) + (1 - c - g.to) * after(T.F, left(3)) + g.to * theirs(T, left(2), d, Math.max(5, 92 - y));
      if (v > best) best = v;
    }
    if (t <= 6) best = Math.max(best, boot(T, t, d, y), T.V[at(t - 1, d, x)]);   // kick it now, or let it tick and kick it later
    return t * STEP <= 75 ? Math.max(best, end) : best;    // or take a knee
  };
  for (const T of all) for (let d = 0; d < DS; d++) { T.K[d] = T.E[d]; for (let x = 0; x < XS; x++) T.V[at(0, d, x)] = T.E[d]; }
  for (let t = 1; t < TS; t++) {
    for (const T of all) for (let d = 0; d < DS; d++) for (let x = 0; x < XS; x++) T.V[at(t, d, x)] = drive(T, t, d, x);
    for (const T of all) for (let d = 0; d < DS; d++) {   // kicking off after a score: deep, or an onside kick when it's worth it
      const onside = d < MAX_LEAD ? ONSIDE * look(T, t - 1, d, 46) + (1 - ONSIDE) * theirs(T, t - 1, d, 54) : 0;
      T.K[t * DS + d] = Math.max(theirs(T, t - 1, d, KICK_SPOT), onside);
    }
    for (const T of all) for (let d = 0; d < DS; d++) {
      T.TD[t * DS + d] = six(T, t, d);
      for (let x = 0; x < XS; x++) {
        const y = yard(x), room = 100 - y, o = at(t, d, x); let c = 0, f = 0;
        for (const [g, w] of GAINS) c += w * (g >= room ? T.TD[t * DS + d] : look(T, t, d, y + g));
        for (const [g, w] of TOGO) { const need = Math.min(g, room); f += w * fourth(T, t, d, Math.max(1, y + Math.min(10, room) - need), need); }
        T.C[o] = c; T.F[o] = f;
      }
    }
  }
  return all;
}

let second, first;
const lateHalf = () => (second ||= solve([Array.from({ length: DS }, (_, i) => (i > MAX_LEAD ? 1 : i < MAX_LEAD ? 0 : 0.5))])[0]);
// Reads a table between its rows. name: V (1st and 10), C (just moved the chains), F (facing 4th down), K (about to kick off), TD (just scored six).
export function read(T, name, secs, d, y) {
  const dd = lead(d), A = T[name]; if (secs <= 0) return name === 'TD' ? A[dd] : T.E[dd];
  const q = Math.min(T.rows - 1, secs / STEP), i = Math.min(T.rows - 2, Math.floor(q)), k = q - i, p = Math.max(0, Math.min(20, y / 5)), j = Math.min(19, Math.floor(p)), m = p - j;
  const row = (t) => { if (name === 'K' || name === 'TD') return A[t * DS + dd]; if (!t) return T.E[dd]; const o = at(t, dd, j); return A[o] * (1 - m) + A[o + 1] * m; };
  return row(i) * (1 - k) + row(i + 1) * k;
}
// The table for this half. mine: the team with the ball also gets the second half kickoff.
export function tableFor(half, mine) {
  if (half === 2) return lateHalf();
  first ||= solve([Array.from({ length: DS }, (_, i) => 1 - read(lateHalf(), 'V', HALF, MAX_LEAD - i, KICK_SPOT)), Array.from({ length: DS }, (_, i) => read(lateHalf(), 'V', HALF, i - MAX_LEAD, KICK_SPOT))], 85);   // 7 minutes back is plenty: the 1st quarter plays by the same numbers
  return first[mine ? 1 : 0];
}
