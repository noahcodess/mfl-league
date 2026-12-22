// Special teams: how well each of a team's players fits returning kicks, who the coach picked to do it, and saving that pick.
import { useEffect, useMemo, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { ATTRIBUTES } from '../lib/attributeDefs.js';
import { seeded } from '../lib/seed.js';
import { buildLineup } from '../lib/simLineup.js';
import { buildKickTeams, returnerFit, RETURNERS } from '../lib/simKickTeams.js';

const demoRatings = (p) => { const roll = seeded(`attr-${p.id}`), t = 28 + p.stars * 13; return Object.fromEntries((ATTRIBUTES[p.position] || []).map(([k]) => [k, Math.max(25, Math.min(99, Math.round(t + roll(25) - 12)))])); };

// { options: the 10 best fits ([{ player, fit }]), current: { player, fit }, picked: did the coach choose him, save(playerId or null) }, or null while loading.
export function useReturner(team, players) {
  const [data, setData] = useState(null), key = players.map((p) => p.id).join(',');
  useEffect(() => {
    let live = true;
    if (DEMO) { setData({ ratings: Object.fromEntries(players.map((p) => [p.id, { ratings: demoRatings(p) }])), pick: null }); return undefined; }
    Promise.all([db.from('player_attributes').select('player_id, ratings, style').in('player_id', players.map((p) => p.id)), db.from('team_specialists').select('returner').eq('team_id', team.id).maybeSingle()])
      .then(([a, s]) => { if (live) setData({ ratings: Object.fromEntries((a.data || []).map((r) => [r.player_id, r])), pick: s.data?.returner || null }); });
    return () => { live = false; };
  }, [team.id, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (id) => {
    if (!DEMO) { const { error } = await db.rpc('set_returner', { p_player: id }); if (error) throw new Error(error.message.replace(/^.*?ERROR:\s*/, '')); }
    setData((d) => ({ ...d, pick: id }));
  };
  return useMemo(() => {
    if (!data) return null;
    const list = players.filter((p) => RETURNERS.includes(p.position)).map((player) => ({ player, fit: returnerFit(data.ratings[player.id]?.ratings) })).sort((a, b) => b.fit - a.fit || b.player.stars - a.player.stars);
    const lineup = buildLineup(team, players, data.ratings), id = buildKickTeams(lineup, data.pick).puntReturn.returner?.id;   // exactly who the game will use
    return { options: list.slice(0, 10), current: list.find((x) => x.player.id === id) || null, picked: !!data.pick && id === data.pick, save };
  }, [data, key]); // eslint-disable-line react-hooks/exhaustive-deps
}
