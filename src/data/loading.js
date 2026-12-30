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

const PEEK = 60, HOLD = 420, SETTLED = 260, SHOW = 700, LONGEST = 15000;   // ms: how long a screen gets to say it has something to load, how long it gets to finish before the football comes up, how long everything has to be quiet, the least the football shows, and the most it can hold a screen
const seen = new Set();   // the screens already opened since the site was: going back to one never brings up the football
// The loading screen for this screen (key changes with it): 'hold' (a quick load: the page waits a blink out of sight, so nobody sees it half built), 'on' (the football: a lot to
// load, or the very first load), 'out' (it flies apart and the screen clears) or 'off'. Once it has cleared it never comes back for the same screen. boot: the very first load.
export function useScreenLoading(key, boot) {
  const [, redraw] = useState(0), was = useRef({ key, state: 'on', since: now(), start: now() }), booting = useRef(boot), w = was.current; booting.current = boot;
  if (w.key !== key) Object.assign(w, { key, state: w.state === 'on' ? 'on' : 'hold', since: w.state === 'on' ? w.since : now(), start: now(), back: seen.has(key) });   // decided while drawing, so the new screen is never seen first
  useEffect(() => {
    const set = (s) => { w.state = s; w.since = now(); redraw((n) => n + 1); };
    const t = setInterval(() => {
      const still = quietFor(), up = now() - w.since, all = now() - w.start;
      if (w.state === 'hold') { if (all >= PEEK && still >= 50) set('off'); else if (all >= HOLD) set(w.back ? 'off' : 'on'); }
      else if (w.state === 'on') { if (up >= SHOW && all >= SETTLED && !booting.current && (still >= SETTLED || all > LONGEST)) set('out'); }
      else if (w.state === 'out') { if (up > 640) set('off'); }
      else { if (!booting.current) seen.add(key); clearInterval(t); }
    }, 16);
    return () => clearInterval(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return w.state;
}
