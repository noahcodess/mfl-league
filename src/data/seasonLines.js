// Every player's saved line for a season's finished games, in the short form the Live tab counts from (seasonStats, teamRanks): { gameId: [{ id, team, passYds, ... }] }.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';

// short name -> the engine's name for it (simStats)
const KEYS = { passYds: 'pyds', passTD: 'ptd', int: 'int', comp: 'cmp', att: 'att', rushYds: 'ryds', rushTD: 'rtd', rec: 'rec', recYds: 'recyds', recTD: 'rectd', sacks: 'sacks', defInt: 'dint', fumRec: 'fr', tkl: 'tkl', pd: 'pd', fgm: 'fgm' };
const SELECT = `game_id, player_id, team_id, ${Object.entries(KEYS).map(([k, s]) => `${k}:stats->${s}`).join(', ')}`;

async function load(season) {
  const out = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('player_game_stats').select(SELECT).eq('season', season).lte('week', 12).order('game_id').order('player_id').range(from, from + 999);
    if (error) throw error;
    data.forEach(({ game_id: g, player_id: id, team_id: team, ...s }) => { (out[g] ||= []).push({ id, team, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v)) }); });
    if (data.length < 1000) return out;
  }
}

// {} while loading. Loads again whenever a game goes final.
export function useSeasonLines(season) {
  const [lines, setLines] = useState({});
  useEffect(() => {
    if (DEMO) return undefined;
    let live = true;
    const go = () => load(season).then((x) => { if (live) setLines(x); }).catch(() => null);
    go(); window.addEventListener('mfl-games-changed', go);
    return () => { live = false; window.removeEventListener('mfl-games-changed', go); };
  }, [season]);
  return lines;
}
