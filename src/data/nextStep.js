// What has to happen before the league can move on (the award show, Birthday & Farewell, the draft, a game that's still being played). The server decides, and refuses for the same reason.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { currentPhase, currentWeek, offseasonStep } from './teams.js';
import { ceremonyState } from './ceremony.js';
import { farewellNow } from './farewellCeremony.js';
import { faRound, faRounds } from './freeAgency.js';

async function demoBlock(season) {
  if (currentPhase() === 'regular_season') return currentWeek() === 13 && !(await ceremonyState(season)).finished ? { key: 'awards', why: 'Hold the award ceremony first. The playoffs open when the show ends.' } : null;
  const step = offseasonStep();
  if (step === 1 && !farewellNow().finished) return { key: 'farewell', why: 'Finish the Birthday & Farewell show first. Coaches find out who retired when it ends.' };
  if (step === 3) return faRound() < faRounds() ? { key: 'rounds', why: `Finish free agency first (${faRound()} of ${faRounds()} rounds done).` } : { key: 'draft', why: 'Hold the draft first.' };
  return null;
}

export async function nextStepBlock(season) {
  if (DEMO) return demoBlock(season);
  const { data, error } = await db.rpc('next_step_block');
  if (error) throw new Error('Could not reach the league server.');
  return data;
}

// undefined while it's looking, null when nothing is in the way, or { key, why, game }. Looks again every 8 seconds and whenever `at` changes.
export function useNextStep(season, at) {
  const [block, setBlock] = useState(undefined);
  useEffect(() => {
    let on = true;
    const look = () => nextStepBlock(season).then((b) => { if (on) setBlock(b); }).catch(() => { if (on) setBlock((b) => b ?? null); });   // no answer: the server still says no if it has to
    look(); const t = setInterval(look, 8000);
    return () => { on = false; clearInterval(t); };
  }, [season, at]);
  return block;
}
