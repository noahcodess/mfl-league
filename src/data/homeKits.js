// Teams' home uniforms, for drawing players in full gear outside a game (free agency's lineup, the star tiles, a game's players to watch): { teamId: colors }.
import { useEffect, useState } from 'react';
import { homeKit } from './jerseys.js';
import { getTeam } from './teams.js';

export function useHomeKits(teamIds) {
  const [kits, setKits] = useState({}), need = [...new Set(teamIds.filter(Boolean))].sort().join();
  useEffect(() => {
    let live = true; if (!need) return undefined;
    Promise.all(need.split(',').map(async (id) => [id, await homeKit(getTeam(id)).catch(() => null)])).then((list) => { if (live) setKits(Object.fromEntries(list)); });
    return () => { live = false; };
  }, [need]);
  return kits;
}
