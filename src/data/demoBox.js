// Dev only (?demo=...): a played game's box for the stat sheet, from one real engine run of the two demo rosters.
import { loadLineups } from './gameLineups.js';
import { playOfficial } from './gameResults.js';

export async function demoBox(id, homeId, awayId) {
  const [home, away] = await loadLineups([homeId, awayId]), g = playOfficial({ home, away }, homeId, awayId, { receiving: homeId, seed: Number(id) || 7 }, false), of = {};
  [[home, homeId], [away, awayId]].forEach(([l, t]) => { l.all.forEach((p) => { of[p.id] = t; }); Object.values(l.kickTeams).forEach((u) => u.players.forEach((p) => { of[p.id] ||= t; })); });
  return { result: { home_score: g.score.home, away_score: g.score.away, overtimes: g.overtimes || 0, teams: g.teams, scoring: g.scoring.map((x) => ({ ...x, text: g.plays[x.n - 1]?.text })) }, rows: Object.entries(g.players).filter(([p]) => of[p]).map(([p, stats]) => ({ player_id: p, team_id: of[p], stats })) };
}
