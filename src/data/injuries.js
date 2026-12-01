// Injuries saved from finished games: who's hurt, with what, and when he can play again. He heals on the league clock: every
// game week, the award ceremony, each playoff round and each offseason step (re-signing, the draft...) counts as a week.
// Lineups leave injured players out (their backups start), and screens can show who's out. Only finished games save them.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { currentWeek, currentPhase, leagueClock } from './teams.js';

// Everyone who can't play right now: { playerId: { label, severity, weeks, heal_at, week, season, type } }.
export async function activeInjuries() {
  if (DEMO) return {};
  const { data } = await db.from('player_injuries').select('player_id, type, label, severity, weeks, week, season, heal_at, games!inner(status)')
    .gt('heal_at', leagueClock()).eq('games.status', 'final');
  const out = {};
  (data || []).forEach((r) => { if (!out[r.player_id] || r.heal_at > out[r.player_id].heal_at) out[r.player_id] = r; });
  return out;
}

// After a game is final: save its injuries (a re-finalized game replaces its own).
export async function recordInjuries(gameId, injuries = []) {
  if (DEMO || !injuries.length) return null;
  const list = injuries.map((x) => ({ id: x.id, side: x.side, type: x.type, label: x.label, part: x.part, severity: x.severity, weeks: x.weeks }));
  const { data, error } = await db.rpc('game_record_injuries', { p_game: Number(gameId), p_injuries: list });
  if (error) throw new Error(error.message);
  return data;
}

// For a screen: the active injuries (refreshes when asked to with version).
export function useInjuries(version = 0) {
  const [map, setMap] = useState({});
  useEffect(() => { let on = true; activeInjuries().then((m) => on && setMap(m)).catch(() => {}); return () => { on = false; }; }, [version]);
  return map;
}

// "Back Week 7", "Back Week 14 (Quarterfinals)", "Out for the season", "Back in 5 weeks" (past this season), "Day to day".
const ROUND = { 13: ' (Awards)', 14: ' (Quarterfinals)', 15: ' (Semifinals)', 16: ' (Craft Bowl)' };
export function returnText(r) {
  if (!r) return '';
  if (r.weeks === 0) return 'Day to day';
  const left = Math.max(1, (r.heal_at ?? 0) - leagueClock()), back = currentWeek() + left;
  if (currentPhase() === 'regular_season' && back <= 16) return `Back Week ${back}${ROUND[back] || ''}`;
  if (r.weeks >= 99) return 'Out for the season';
  return `Back in ${left} week${left === 1 ? '' : 's'}`;
}
