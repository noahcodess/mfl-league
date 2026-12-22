// The biggest names in the league who still need a new deal: ratings first, then how good their last season was. At most 2 a team.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { getAllPlayers } from './players.js';
import { isExpiring } from './contracts.js';
import { currentSeason } from './teams.js';
import { careerGrades } from '../lib/farewellRank.js';
import { tidyLine } from '../lib/farewellStory.js';

export function useNotable(n = 6) {
  const [rows, setRows] = useState([]), season = currentSeason();
  useEffect(() => {
    let live = true;
    if (!DEMO) db.rpc('farewell_stats', { p_season: season }).then(({ data }) => { if (live) setRows((data || []).filter((r) => r.season === season - 1)); });   // every player's totals from last season
    return () => { live = false; };
  }, [season]);
  const list = getAllPlayers().filter((p) => p.teamId && p.stars >= 3.5 && isExpiring(p)), grade = rows.length ? careerGrades(rows, list) : {}, stats = Object.fromEntries(rows.map((r) => [r.id, r.s])), per = {};
  const score = (p) => p.stars + (p.elite ? 0.3 : 0) + Math.min(1.3, grade[p.id]?.score || 0);
  return list.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name)).filter((p) => (per[p.teamId] = (per[p.teamId] || 0) + 1) <= 2).slice(0, n)
    .map((p) => ({ ...p, line: stats[p.id] ? tidyLine(stats[p.id], p.position).split(' · ').slice(0, 2).join(' · ') : '' }));
}
