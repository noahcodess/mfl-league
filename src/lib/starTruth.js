// Makes the stars tell the truth. A star rating comes from all ten of a player's ratings counted the same, but the game doesn't
// use them the same: a quarterback's short accuracy matters far more than his speed. So two 4-star quarterbacks could play a
// star apart. Here every rating counts for what it's worth at his position, and a player whose stars undersell or oversell him
// is moved most of the way to where his stars say he plays (a point or two for most, never more than five). His strengths and
// weaknesses stay exactly his: a fast 4-star is still faster and an accurate 4-star is still more accurate.
const WEIGH = {
  QB: { short_acc: 5, deep_acc: 3, vision: 4, throw_pressure: 2, throw_power: 1.5, throw_on_run: 1, break_sack: 1, speed: 0.7, play_action: 0.6, toughness: 0.2 },
  RB: { vision: 3, elusiveness: 3, speed: 2.5, break_tackle: 2.5, acceleration: 2, carrying: 1, catching: 1, route_running: 0.7, pass_block: 0.7, toughness: 0.3 },
  WR: { route_running: 3.5, speed: 3, catching: 3, release: 1.7, catch_traffic: 1.5, run_after_catch: 1.3, agility: 1, jumping: 0.8, spectacular_catch: 0.8, toughness: 0.2 },
  TE: { catching: 2.5, route_running: 2.2, run_block: 2.2, catch_traffic: 1.5, speed: 1.4, pass_block: 1.2, run_after_catch: 1, strength: 1, release: 0.8, toughness: 0.2 },
  OL: { pass_block: 4, run_block: 3.5, strength: 2, anchor: 2, footwork: 1.5, awareness: 1, agility: 1, snapping: 0.4, discipline: 0.7, speed: 0.2, toughness: 0.2 },
  DE: { speed_rush: 3, power_moves: 2.5, finesse_moves: 2, block_shed: 2.2, run_stop: 2, strength: 1.5, speed: 1.2, tackling: 1.3, pursuit: 1, toughness: 0.2 },
  DT: { power_moves: 2.7, block_shed: 2.6, run_stop: 2.6, strength: 2.2, finesse_moves: 1.6, double_team: 1.5, tackling: 1.3, pursuit: 0.8, speed: 0.6, toughness: 0.2 },
  LB: { tackling: 3, play_rec: 2.5, pursuit: 2.2, block_shed: 1.8, zone_cover: 1.8, speed: 1.7, man_cover: 1.3, blitzing: 1, hit_power: 0.8, toughness: 0.2 },
  CB: { man_cover: 3.5, zone_cover: 2.8, speed: 2.8, ball_skills: 2, play_rec: 1.5, press: 1.3, agility: 1.2, tackling: 1, jumping: 0.8, toughness: 0.2 },
  SS: { zone_cover: 2.6, tackling: 2.5, speed: 2, play_rec: 2, man_cover: 1.8, pursuit: 1.8, ball_skills: 1.6, hit_power: 0.8, blitzing: 0.4, toughness: 0.2 },
};
Object.assign(WEIGH, { OT: WEIGH.OL, OG: WEIGH.OL, C: WEIGH.OL, DL: WEIGH.DT });
// Where a normal player at each position lands, so the league as a whole plays exactly as well as it did.
const NORMAL = { QB: 0.4, RB: 0.6, WR: 0.3, TE: -0.5, OT: 0.7, OG: 0.4, C: -0.1, DE: -0.2, DT: 0.2, DL: 0.2, LB: 0.9, CB: 0.9, SS: 0.2 };

// How far his ratings, counted the way the game uses them, sit from what his stars promise.
export function starGap(p) {
  const w = WEIGH[p.pos || p.position], r = p.r; if (!w || !r || p.stars == null) return 0;
  let sum = 0, n = 0; for (const k in w) if (r[k] != null) { sum += r[k] * w[k]; n += w[k]; }
  return n ? sum / n - (28 + 13 * p.stars + (p.elite ? 2 : 0)) - (NORMAL[p.pos || p.position] || 0) : 0;
}
// Rating points added to everything he does (minus for a player whose stars undersell him).
export const starTruth = (p) => Math.max(-5, Math.min(5, -0.75 * starGap(p)));
