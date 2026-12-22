// The farewell show's tributes: the five retiring players with the best careers by their stats. Each season he played is
// graded the way the awards grade it (awardMath: his plays against a normal starter at his position), offense
// and defense each against that side's five best (so neither side crowds the other out), good seasons add up, and a tie
// goes to the higher stars. The season that just ended sets the yardstick for everyone.
import { seasonValues, groupOf } from './awardMath.js';
import { farewellStories, tidyLine } from './farewellStory.js';

// rows: farewell_stats ({ id, season, pos, games, s }). retired: the class. Returns { id: { score, line, from, to, games, tiles, best, ranks } }.
export function careerGrades(rows, retired) {
  const cls = new Set(retired.map((p) => p.id)), key = (r) => `${r.id}@${r.season}`, vals = seasonValues(Object.fromEntries(rows.map((r) => [key(r), r]))), out = {}, last = Math.max(...rows.map((r) => r.season));
  const best = (side) => { const t = rows.filter((r) => r.season === last && r.games >= 3).map((r) => vals[key(r)][side]).filter((v) => v != null).sort((a, b) => b - a).slice(0, 5); return Math.max(1, t.reduce((a, b) => a + b, 0) / Math.max(1, t.length)); }, top = { off: best('off'), def: best('def') };
  rows.filter((r) => cls.has(r.id)).forEach((r) => {
    const v = vals[key(r)], c = (out[r.id] ||= { score: 0, s: {}, pos: r.pos, from: r.season, to: r.season, games: 0, seasons: [] });
    const worth = r.games >= 3 && v.side ? Math.max(0, v[v.side] / top[v.side]) : 0; c.score += worth; c.games += r.games; c.seasons.push({ season: r.season, games: r.games, s: r.s, value: worth });
    c.from = Math.min(c.from, r.season); c.to = Math.max(c.to, r.season);
    for (const [k, n] of Object.entries(r.s)) c.s[k] = /long/.test(k) ? Math.max(c.s[k] || 0, n) : (c.s[k] || 0) + n;
  });
  const story = farewellStories(out);
  return Object.fromEntries(Object.entries(out).map(([id, c]) => [id, { score: c.score, from: c.from, to: c.to, games: c.games, line: tidyLine(c.s, c.pos), ...story[id] }]));
}

// The five to honor, best first. Comparing a receiver's yards to a corner's breakups is never exact, so both sides of the ball
// get at least 2 of the 5 when they have 2 who earned it (at least half of what that side's very best did). With no stats to go
// on (a brand new league) it's the highest rated.
const DEFENSE = ['DL', 'LB', 'DB'], EARNED = 0.5;
export function topCareers(retired, grades = {}, n = 5) {
  const score = (p) => grades[p.id]?.score || 0, def = (p) => DEFENSE.includes(groupOf(p.position)), sort = (l) => [...l].sort((a, b) => score(b) - score(a) || (b.stars || 0) - (a.stars || 0) || a.name.localeCompare(b.name));
  const all = sort(retired), sure = [true, false].flatMap((d) => all.filter((p) => def(p) === d && score(p) >= EARNED).slice(0, 2));
  return sort([...sure, ...all.filter((p) => !sure.includes(p))].slice(0, n)).map((p) => ({ ...p, career: grades[p.id] || null }));
}
