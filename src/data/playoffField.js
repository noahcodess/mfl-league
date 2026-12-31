// After Week 12 the commissioner's Desk tells the league who made the playoffs (the tiebreakers are worked out on the site). That decides the draft picks of every team that didn't.
import { useEffect } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { getTeams, currentSeason, currentPhase, currentWeek, leagueSetting } from './teams.js';
import { loadLeague } from './loadLeague.js';
import { playoffSeeds } from '../lib/playoffSeeds.js';
import { records } from '../lib/seasonStats.js';

// { conference: [team ids, seed 1 to 4] }
export const seedField = (weeks) => Object.fromEntries(Object.entries(playoffSeeds(getTeams(), records(weeks))).map(([c, l]) => [c, l.map((x) => x.id)]));

export function usePlayoffField(weeks, canControl) {
  const cw = currentWeek(), due = !DEMO && canControl && !!weeks?.length && cw === 13 && currentPhase() === 'regular_season' && Number(leagueSetting('playoff_field')?.season) !== currentSeason();
  useEffect(() => { if (due) db.rpc('set_playoff_field', { p_seeds: seedField(weeks) }).then(({ error }) => { if (!error) loadLeague(); }, () => null); }, [due]); // eslint-disable-line react-hooks/exhaustive-deps
}
