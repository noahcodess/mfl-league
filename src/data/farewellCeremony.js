// The Birthday & Farewell ceremony: its date, whether it's happened, and whether everyone knows who retired yet. The
// commissioner's show finishing is what reveals it (the server keeps it quiet for everybody else until then).
// Dev demo: ?step=0 (&bdayin=minutes until it, or none) counts down, ?step=1 is after it ran (&bdaylive=1: still going on).
import { useEffect } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { store } from './store.js';
import { viewerIsBoss } from './viewer.js';

const q = new URLSearchParams(window.location.search);
let demo = DEMO ? { at: q.get('bdayin') === 'none' ? null : new Date(Date.now() + Number(q.get('bdayin') || 1631) * 60e3).toISOString(), ran_at: q.get('step') === '1' ? new Date().toISOString() : null, finished: !q.get('bdaylive'), secret: !!q.get('bdaylive'), boss: DEMO !== 'coach' } : null;

export async function readFarewell(full = false) {
  if (DEMO) return demo;
  const { data, error } = await db.rpc('farewell_state', { p_full: full });
  if (error) throw error;
  return data;
}
// { at, ran_at, finished, secret, boss } as of the last time the league loaded.
export const farewellNow = () => demo || store.farewell || {};

// Until the reveal, everyone but the commissioner sees the league as it was right before the birthday: the same ages, stars
// and rosters, with the players who just retired still on their teams. rows: players rows from the database. Changes them in place.
export function undoBirthday(rows, contracts, before) {
  if (!before?.players) return;
  rows.push(...(before.gone || []).filter((g) => !rows.some((p) => p.id === g.id))); contracts.push(...(before.contracts || []).filter((c) => !contracts.some((x) => x.player_id === c.player_id)));
  const was = Object.fromEntries(before.players.map((p) => [p.id, p]));
  rows.forEach((p) => { const w = was[p.id]; if (!w) return; if (Number(p.stars) > Number(w.stars)) p.peak_stars = w.stars; Object.assign(p, w); });   // someone who grew hasn't "dropped" from his new high
}

// Around the ceremony, checks every few seconds whether it was scheduled, started or finished, and reloads the league when it was.
export function useFarewellWatch(on, reload) {
  useEffect(() => {
    if (!on || DEMO) return undefined;
    const sig = (s) => [s.season, s.step, s.at, s.ran_at, s.finished, s.secret, s.boss].join('|'); let busy = false;
    const look = async () => { if (busy || document.hidden) return; busy = true; try { const s = await readFarewell(); if (store.farewell && sig(s) !== sig(store.farewell)) await reload(); } catch { /* next time */ } finally { busy = false; } };
    const t = setInterval(look, 8000); document.addEventListener('visibilitychange', look);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
}

// The commissioner's show reached its last slide: tell the league (tries a few times; he can always play it again).
export async function finishFarewell() {
  if (DEMO) { demo = { ...demo, finished: true, secret: false }; return; }
  if (!viewerIsBoss()) return;
  for (let k = 0; ; k++) {
    const { error } = await db.rpc('farewell_finish');
    if (!error) return;
    if (k >= 3) throw new Error(error.message);
    await new Promise((r) => { setTimeout(r, 1500 * (k + 1)); });
  }
}

export const OPENS_EARLY = 5 * 60e3;   // the commissioner can start it from 5 minutes before the time
