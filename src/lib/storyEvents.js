// Finds the history moments in a game as it plays: records falling (single game, single season, career) and milestones
// (career rungs and one-season marks). It adds each play's stats to the player's numbers coming into the game, so a
// record breaks on the exact play that broke it. Records only count once the league has history worth beating: a few
// weeks of games for single-game records, a full season for season records and two seasons for career records. A career
// record only falls when its holder is done playing (ctx.active: holders still playing this season), so two active stars
// trading the lead every week don't set it off over and over.
import { CAREER, SEASON, catValue, crossed } from './milestones.js';

const MAXED = new Set(['plong', 'reclong', 'rlong', 'fglong']);
export const GATES = { game: 4, season: 12, careers: 2 };   // weeks of history before game/season records count; seasons before careers do

const add = (t, k, n) => { t[k] = MAXED.has(k) ? Math.max(t[k] || 0, n) : (t[k] || 0) + n; };

// ctx: { board, cats, totals, season, kind, weeks, seasons } from gameStory. Returns [{ n, big, type, ... }] in play order:
// type 'record' (scope game|season|career, value, prev: the old mark), 'career' (a career rung) or 'season' (a season mark).
export function storyEvents(plays, ctx) {
  if (!ctx?.cats) return [];
  const cats = ctx.cats.filter((c) => c.notify && !c.bad && (c.kind === 'sum' || c.kind === 'max')), reg = ctx.kind === 'regular';
  const rec = (scope, key) => ctx.board?.[scope]?.[key]?.[0];
  const game = {}, out = [], told = new Set();
  plays.forEach((p, n) => {
    const touched = [...new Set(p.stats.map(([id]) => id))], before = Object.fromEntries(touched.map((id) => [id, { ...(game[id] || {}) }]));
    p.stats.forEach(([id, k, v]) => add((game[id] ||= {}), k, v));
    touched.forEach((id) => {
      const pre = ctx.totals?.[id] || {}, g0 = before[id], g1 = game[id];
      cats.forEach((c) => {
        const v0 = catValue(c, g0), v1 = catValue(c, g1);
        if (v1 <= v0 && c.kind === 'sum') return;
        const once = (key, ev) => { if (told.has(key)) return; told.add(key); out.push({ n, id, cat: c, ...ev }); };
        const r = rec('game', c.key);   // single game (a longest play is the all-time longest)
        if (c.game_ok && r && ctx.weeks >= GATES.game && v1 > r.v && v0 <= r.v) once(`rg${id}${c.key}`, { big: true, type: 'record', scope: 'game', value: v1, prev: r });
        if (!reg || c.kind !== 'sum') return;
        const s = catValue(c, pre.s), cr = catValue(c, pre.c), rs = rec('season', c.key), rc = rec('career', c.key);
        if (rs && ctx.weeks >= GATES.season && !(rs.p === id && rs.s === ctx.season) && s + v1 > rs.v && s + v0 <= rs.v) once(`rs${id}${c.key}`, { big: true, type: 'record', scope: 'season', value: s + v1, prev: rs });
        if (rc && ctx.seasons >= GATES.careers && rc.p !== id && !ctx.active?.includes(rc.p) && cr + v1 > rc.v && cr + v0 <= rc.v) once(`rc${id}${c.key}`, { big: true, type: 'record', scope: 'career', value: cr + v1, prev: rc });
        const L = CAREER[c.key], big = L && crossed(L.big, cr + v0, cr + v1), small = L && crossed(L.small, cr + v0, cr + v1);
        if (big) once(`cb${id}${c.key}${big}`, { big: true, type: 'career', rung: big, noun: L.noun, value: cr + v1 });
        else if (small) once(`cs${id}${c.key}${small}`, { big: false, type: 'career', rung: small, noun: L.noun, value: cr + v1 });
        const S = SEASON[c.key], sm = S && crossed(S.at, s + v0, s + v1);
        if (sm) once(`ss${id}${c.key}${sm}`, { big: false, type: 'season', rung: sm, noun: S.noun, value: s + v1 });
      });
    });
  });
  return out;
}

// Each player's numbers right after play n (for live leaderboards): { id: stats }.
export function gameTotalsThrough(plays, n) {
  const t = {};
  for (let k = 0; k <= n && k < plays.length; k++) plays[k].stats.forEach(([id, key, v]) => add((t[id] ||= {}), key, v));
  return t;
}
