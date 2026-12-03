// Holdouts: players who asked for a trade and weren't traded within 2 weeks while trading was open (game weeks and
// offseason steps both count). They refuse to play (not even for an injury), sit below the backups and won't re-sign. Lineups leave them out like the injured; screens show a badge.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';

// { playerId: { requestId, teamId, since } } for every open holdout whose player is still on that team.
export async function activeHoldouts() {
  if (DEMO) return {};
  const { data } = await db.from('trade_requests').select('id, player_id, team_id, holdout_at, players!inner(team_id)').eq('status', 'open').eq('holdout', true);
  const out = {};
  (data || []).forEach((r) => { if (r.players?.team_id === r.team_id) out[r.player_id] = { requestId: r.id, teamId: r.team_id, since: r.holdout_at }; });
  return out;
}

// For a screen: the holdouts (refreshes when asked to with version).
export function useHoldouts(version = 0) {
  const [map, setMap] = useState({});
  useEffect(() => { let on = true; activeHoldouts().then((m) => on && setMap(m)).catch(() => {}); return () => { on = false; }; }, [version]);
  return map;
}
