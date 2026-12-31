// How a coach's own key play calls have worked out (keyPlayGrade): commissioner only, the server gives it to nobody else.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';

const demo = () => ({ seasons: [{ season: 9, n: 24, ok: 15, grade: 61 }, { season: 8, n: 41, ok: 22, grade: 54 }], types: { run: { n: 19, ok: 12 }, pass: { n: 38, ok: 20 }, kick: { n: 8, ok: 5 } },
  recent: [['Shotgun Corner-Flat', 'pass', 4, 41, 4, 3, 58, 91, true], ['QB Sneak', 'run', 4, 118, 4, 1, 72, 84, true], ['Gun Bunch Sail', 'pass', 3, 95, 4, 7, 61, 18, false], ['Field goal', 'kick', 2, 6, 4, 9, 70, 88, true], ['Delay of game', 'delay', 4, 203, 3, 8, 44, 0, false]].map(([play, type, quarter, clock, down, togo, spot, grade, ok], i) => ({ season: 9, week: 7 - Math.floor(i / 2), n: 90 - i, play, type, quarter, clock, down, togo, spot, grade, ok, foe: i < 2 ? 'wsl' : 'void' })) });

// { seasons: [{ season, n, ok, grade }], types: { run|pass|kick|delay: { n, ok } }, recent: [...] }, null while it loads, or { error }.
export function useKeyPlayLog(coachId) {
  const [v, setV] = useState(null);
  useEffect(() => {
    if (DEMO) { setV(demo()); return undefined; }
    let live = true; db.rpc('key_plays_of', { p_coach: coachId }).then(({ data, error }) => { if (live) setV(error ? { error: true } : data); }); return () => { live = false; };
  }, [coachId]);
  return v;
}
