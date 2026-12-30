// What's still loading. Every trip to the database is counted here, so any screen on the site can wait until its data is in before it shows, with no work of its own.
// A screen can also hold the loading animation itself with useHold (something slow that isn't the database).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

let busy = 0, last = 0;
const holds = new Set(), now = () => performance.now();
// The check-ins that run on a timer in the background: they never count as loading.
const QUIET = /presence|heartbeat|key_play|my_key_play|game_state|live_inputs|auth\/v1\/token/;

// The database's fetch, counted.
export async function countedFetch(url, opts) {
  if (QUIET.test(String(url?.url || url))) return fetch(url, opts);
  busy += 1;
  try { return await fetch(url, opts); } finally { setTimeout(() => { busy -= 1; last = now(); }, 0); }
}
const quietFor = () => (busy > 0 || holds.size ? 0 : now() - last);

// Runs fn once the site has been quiet for a bit, for extras that must never hold up a screen. Returns a cancel.
export function whenQuiet(fn, ms = 700) {
  const t = setInterval(() => { if (quietFor() >= ms) { clearInterval(t); fn(); } }, 80);
  return () => clearInterval(t);
}

// Holds the loading screen while on is true.
export function useHold(on) {
  const id = useRef({});
  useLayoutEffect(() => { const me = id.current; if (on) holds.add(me); else if (holds.delete(me)) last = now(); return () => { if (holds.delete(me)) last = now(); }; }, [on]);
}

const WAIT = 280, SETTLED = 110, SHOW = 900, LONGEST = 15000;   // ms: how long a screen gets before the football comes up, how long it has to be quiet, the least the football shows, and the most it can hold a screen
// The loading screen for this screen (key changes with it): 'off', 'on' (the football) or 'out' (it flies apart and the screen clears). boot: the very first load, covered from the start.
export function useScreenLoading(key, boot) {
  const [state, setState] = useState('on'), was = useRef({ key, state: 'on', since: now(), start: now() }), booting = useRef(boot); booting.current = boot;
  useEffect(() => {
    const w = was.current, set = (s) => { w.state = s; w.since = now(); setState(s); };
    if (w.key !== key) { w.key = key; w.start = now(); }
    const t = setInterval(() => {
      const quiet = !booting.current && quietFor() >= SETTLED, up = now() - w.since, all = now() - w.start;
      if (w.state === 'on' && up >= SHOW && (quiet || (all > LONGEST && !booting.current))) set('out');
      else if (w.state === 'out' && up > 640) set('off');
      else if (w.state === 'off') { if (quiet || all > 2500) clearInterval(t); else if (all >= WAIT) set('on'); }
    }, 40);
    return () => clearInterval(t);
  }, [key]);
  return state;
}
