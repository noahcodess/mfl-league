// The milestone ladders for the broadcast: round career numbers worth a graphic. Small rungs get a graphic on the scorebug;
// big rungs (hard to reach, years of elite play) get the big side banner. Season rungs are the classic one-season marks
// (a 1,000-yard season). Numbers are set from the league's real per-game output (a 12-game season, about 2,300 passing
// yards, 750 rushing, 620 receiving and 70 tackles for a typical starter), so a big rung takes about six great seasons.
const steps = (from, to, by) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, k) => from + k * by);

export const CAREER = {
  pass_yds: { small: [5000, 10000, 15000], big: steps(20000, 60000, 5000), noun: 'CAREER PASSING YARDS' },
  pass_td: { small: [50, 100], big: steps(150, 400, 50), noun: 'CAREER TOUCHDOWN PASSES' },
  pass_cmp: { small: [500, 1000], big: steps(2000, 6000, 500), noun: 'CAREER COMPLETIONS' },
  rush_yds: { small: [1000, 2500, 5000], big: steps(7500, 20000, 2500), noun: 'CAREER RUSHING YARDS' },
  rush_td: { small: [25, 50], big: steps(75, 200, 25), noun: 'CAREER RUSHING TOUCHDOWNS' },
  rec: { small: [100, 250], big: [600, 800, 1000, 1250, 1500], noun: 'CAREER RECEPTIONS' },
  rec_yds: { small: [1000, 2500, 5000], big: steps(7500, 20000, 2500), noun: 'CAREER RECEIVING YARDS' },
  rec_td: { small: [25, 50], big: steps(75, 150, 25), noun: 'CAREER RECEIVING TOUCHDOWNS' },
  def_tkl: { small: [100, 250, 500], big: steps(750, 1500, 250), noun: 'CAREER TACKLES' },
  def_sacks: { small: [10, 25, 50], big: steps(75, 200, 25), noun: 'CAREER SACKS' },
  def_int: { small: [10, 20, 30], big: steps(40, 100, 10), noun: 'CAREER INTERCEPTIONS' },
  kick_fgm: { small: [50, 100], big: steps(150, 500, 50), noun: 'CAREER FIELD GOALS' },
};
export const SEASON = {
  pass_yds: { at: [3000], noun: 'PASSING YARDS THIS SEASON' }, pass_td: { at: [30], noun: 'TOUCHDOWN PASSES THIS SEASON' },
  rush_yds: { at: [1000], noun: 'RUSHING YARDS THIS SEASON' }, rec_yds: { at: [1000], noun: 'RECEIVING YARDS THIS SEASON' },
  rec: { at: [80], noun: 'CATCHES THIS SEASON' }, def_tkl: { at: [100], noun: 'TACKLES THIS SEASON' },
  def_sacks: { at: [10], noun: 'SACKS THIS SEASON' }, def_int: { at: [8], noun: 'INTERCEPTIONS THIS SEASON' },
};

// A category's number from a stat line ({ pyds: 300, ... }): the sum of its stats, or the best of them for a longest play.
export function catValue(cat, s) {
  if (!s) return 0;
  if (cat.kind === 'max') return Math.max(0, ...cat.num.map((k) => s[k] || 0));
  return cat.num.reduce((a, k) => a + (s[k] || 0), 0);
}

// The highest rung a number went past going from `before` to `after` (or null). rungs: a sorted list.
export function crossed(rungs, before, after) {
  let hit = null;
  for (const r of rungs || []) if (before < r && after >= r) hit = r;
  return hit;
}

// 1000 -> "1,000TH", 22 -> "22ND": for counting single things (the 1,000th career reception).
export const ord = (n) => `${n.toLocaleString()}${n % 100 >= 11 && n % 100 <= 13 ? 'TH' : ({ 1: 'ST', 2: 'ND', 3: 'RD' })[n % 10] || 'TH'}`;
