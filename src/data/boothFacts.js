// What the booth's tips know from outside this game: every earlier game this season (scores and player lines), who coaches each team, and each coach's career record. Preseason never counts.
import { useEffect, useMemo, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { coachNames } from './coaches.js';
import { useSeasonLines } from './seasonLines.js';
import { currentSeason, getTeam } from './teams.js';
import { nick } from '../lib/boothTips.js';

// Wins and losses from before this season, and whether the same coach has been there for all of them: { teamId: { w, l, his } }.
async function allTime(season) {
  if (DEMO) return { snm: { w: 71, l: 19, his: true }, wsl: { w: 34, l: 51, his: true } };
  const [base, seasons, tenures] = (await Promise.all([db.from('team_history_base').select('team_id, wins, losses, thru_season'), db.from('team_seasons').select('team_id, season, wins, losses'), db.from('coach_tenures').select('team_id, season, week').is('ended_at', null)])).map((r) => r.data || []);
  return Object.fromEntries(base.map((b) => { const late = seasons.filter((s) => s.team_id === b.team_id && s.season > b.thru_season && s.season < season), t = tenures.find((x) => x.team_id === b.team_id); return [b.team_id, { w: late.reduce((n, s) => n + s.wins, b.wins), l: late.reduce((n, s) => n + s.losses, b.losses), his: !!t && t.season === 1 && !t.week }]; }));
}

// game: the one being played. Returns { log: { teamId: [{ opp, f, a, won, home, week }] }, lines: { playerId: [line] } (oldest first), games (how many teams' logs count), coach: { teamId: name }, past }.
export function useBoothFacts(game, season) {
  const saved = useSeasonLines(currentSeason()), [coach, setCoach] = useState({}), [past, setPast] = useState({});
  useEffect(() => { let on = true; coachNames().then((x) => on && setCoach(x)).catch(() => null); allTime(currentSeason()).then((x) => on && setPast(x)).catch(() => null); return () => { on = false; }; }, []);
  return useMemo(() => {
    const log = {}, lines = {};
    if (game.kind !== 'preseason') for (const w of [...(season?.weeks || []), ...(season?.playoffs || [])]) for (const g of w.games) {
      if (g.status !== 'final' || String(g.id) === String(game.id)) continue;
      for (const [me, opp, f, a, home] of [[g.home, g.away, g.homeScore, g.awayScore, true], [g.away, g.home, g.awayScore, g.homeScore, false]]) (log[me] ||= []).push({ opp, f, a, won: f > a, home, week: g.week });
      (saved[g.id] || g.lines || []).forEach((x) => (lines[x.id] ||= []).push(x));
    }
    return { log, lines, coach, past, nick: (id) => nick(getTeam(id)) };
  }, [season, saved, coach, past, game.id, game.kind]);
}
