// Coach free agency: who's out there, the scouts you have left, the potentials you're allowed to see, and scouting, hiring and letting a coach go.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';

const R = (offense, defense, game_day, development, recruiting) => ({ offense, defense, game_day, development, recruiting });
const DEMO_POOL = [['Darius Funches', R(83, 78, 80, 74, 71), 'gunslinger', [['ntw', 5, 7]]], ['Grant Lockett', R(62, 84, 73, 69, 60), 'old_school', [['ocn', 4, 6], ['wrf', 7, 7]]], ['Isaiah Sutton', R(74, 61, 70, 66, 72), 'moneyball', []], ['Miles Pruitt', R(58, 66, 64, 82, 63), 'talent_scout', [['ddc', 6, 7]]],
  ['Cole Whitmer', R(66, 59, 63, 60, 77), 'dealmaker', []], ['Trent Hardy', R(55, 68, 57, 64, 59), 'steady', [['lsc', 3, 4]]], ['Andre Nolan', R(60, 57, 62, 58, 55), 'architect', []], ['Ray Dunmore', R(52, 60, 55, 57, 50), 'former_player', []]]
  .map(([name, ratings, arch, st], i) => ({ coach_id: `c-demo${i}`, name, ratings, arch, looks: {}, since: 8, stints: st.map(([t, from, to]) => ({ t, from, to })) }));
let demo = { scouts: DEMO === 'coach' ? 5 : null, mine: null, pool: DEMO_POOL, pots: { 'c-demo2': 4.5 } };

const changed = () => window.dispatchEvent(new CustomEvent('mfl-coaches-changed'));
async function call(fn, args) {
  if (!DEMO) { const { data, error } = await db.rpc(fn, args); if (error) throw new Error(error.message.includes('not allowed') ? 'Only the commissioner can do this.' : error.message.replace(/^.*?ERROR:\s*/, '') || 'Could not reach the league server.'); changed(); return data; }
  if (fn === 'scout_coach') demo = { ...demo, scouts: demo.scouts - 1, pots: { ...demo.pots, [args.p_coach]: 4 } };
  else if (fn === 'hire_coach') demo = { ...demo, mine: args.p_coach, pool: demo.pool.filter((c) => c.coach_id !== args.p_coach) };
  changed(); return {};
}
export const scoutCoach = (id) => call('scout_coach', { p_coach: id });
export const hireCoach = (id, team = null) => call('hire_coach', { p_coach: id, p_team: team });   // no team: your own assistant. A team: the commissioner picks a bot team's head coach
export const letCoachGo = (team = null) => call('fire_coach', { p_team: team });

// { scouts, mine, pool: [coach], pots: { coach_id: stars } }, or null while it loads.
export function useCoachMarket(viewerKey) {
  const [m, setM] = useState(null);
  useEffect(() => {
    let live = true;
    const load = () => { if (DEMO) { setM(demo); return; } db.rpc('coach_market').then(({ data }) => { if (live && data) setM(data); }); };
    load(); window.addEventListener('mfl-coaches-changed', load);
    return () => { live = false; window.removeEventListener('mfl-coaches-changed', load); };
  }, [viewerKey]);
  return m;
}
