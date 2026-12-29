// What a broadcast needs to show League History during a game (records falling, milestones, "playing today" leaderboards):
// the record book coming into the game, every player's season and career numbers coming in, and how much history there
// is. One call per game; a replay of a played game gets the book as it stood before that game, so it shows the same
// graphics. It also has both teams' own record books (franchise records) and each player's numbers for his team. Demo mode
// (no database) makes a believable one from the demo league.
import { useEffect, useMemo, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { demoHistory } from './historyDemo.js';
import { seeded } from '../lib/seed.js';
import { getAllPlayers } from './players.js';
import { storyPlan, withStory } from '../lib/storyPlan.js';
import { devStory } from './storyDev.js';

export { withStory };

// gameId: the scheduled game's id (null for test games: no history graphics). ids: everyone dressed for it.
export function useGameStory(gameId, ids) {
  const [ctx, setCtx] = useState(null), key = ids.join(',');
  useEffect(() => {
    let live = true;
    if (!gameId || !ids.length) { setCtx(null); return undefined; }   // test and preseason games: nothing in them is history
    if (DEMO) { setCtx(demoStory(ids, gameId)); return undefined; }
    db.rpc('history_context', { p_game: gameId, p_players: ids }).then(({ data, error }) => { if (live) setCtx(error ? null : data); });
    return () => { live = false; };
  }, [gameId, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return ctx;
}

// The game's history graphics, planned once its story is in: { plan: [{ side, card }] per play, people } (or null).
// people: { id: lineup player }; sideOf: { id: 'home'|'away' }; blockers: [cuts, intros, reports], snaps already taken.
export function useStoryPlan(game, gameId, ids, people, sideOf, blockers) {
  const ctx = useGameStory(gameId, ids);
  return useMemo(() => {
    if (!ctx) return null;
    const posOf = Object.fromEntries(Object.entries(people).map(([id, p]) => [id, p.pos])), blocked = (n) => blockers.some((b) => b?.[n]);
    return { plan: devStory(storyPlan(game.plays, ctx, sideOf, posOf, blocked, game.seed || 1), game.plays, ctx, sideOf, posOf), people: ctx.people };
  }, [ctx, game.plays, sideOf, ...blockers]); // eslint-disable-line react-hooks/exhaustive-deps
}

// A demo player's numbers coming in, from rough per-game rates by position (some of them sit just under a milestone).
const RATE = { QB: { pyds: 210, ptd: 1.8, cmp: 17, att: 27 }, RB: { ryds: 70, rtd: 0.8, car: 16, rec: 2, recyds: 15 }, WR: { rec: 4.5, recyds: 58, rectd: 0.6 }, TE: { rec: 3, recyds: 34, rectd: 0.4 },
  LB: { tkl: 6.5, sacks: 0.4 }, DE: { tkl: 3, sacks: 0.7 }, DT: { tkl: 3, sacks: 0.5 }, DL: { tkl: 3, sacks: 0.6 }, CB: { tkl: 3.5, dint: 0.35 }, SS: { tkl: 5, dint: 0.3 }, K: { fgm: 1.8 } };
function demoStory(ids, gameId) {
  const h = demoHistory(), r = seeded(`story-demo${gameId}`), totals = {}, all = getAllPlayers();
  const pos = Object.fromEntries(all.map((p) => [p.id, p.position])), teamof = Object.fromEntries(all.filter((p) => ids.includes(p.id)).map((p) => [p.id, p.teamId]));
  const franchise = Object.fromEntries([...new Set(Object.values(teamof))].map((t) => { const { game, season, career } = demoHistory(t).players; return [t, { game, season, career }]; }));
  ids.forEach((id) => {
    const rate = RATE[pos[id]], wk = 4 + r(6), yrs = r(5);
    const tot = (g) => Object.fromEntries(Object.entries(rate || {}).map(([k, v]) => [k, Math.round(v * g * (0.85 + r(30) / 100))]));
    const s = tot(wk), c = tot(wk + yrs * 12); totals[id] = { s, c, fs: s, fc: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v * 0.8)])) };
  });
  return { board: h.players, people: h.people, franchise, teamof, factive: [], cats: h.cats.map((c) => ({ ...c, notify: c.kind !== 'line' && !c.bad })), totals, season: 8, kind: 'regular', weeks: 30, seasons: 3, demo: true };
}
