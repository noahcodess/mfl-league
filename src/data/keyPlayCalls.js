// Key plays between the broadcast and the coach's site: the broadcast checks in, opens a key play and reads the pick; the
// coach's site (any page) sees the one waiting on him, picks, or turns them off for the game. The server keeps it all private.
import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { KEY_DEMO, demoRpc } from './keyPlayDemo.js';
import { steady } from '../lib/steadyTimer.js';
import { GRACE } from '../lib/keyClock.js';
import { keyPlayKeys, TEST_MOMENTS } from '../lib/keyPlays.js';

const LIVE = !DEMO || KEY_DEMO;
async function rpc(fn, args) {
  if (KEY_DEMO) return demoRpc(fn, args || {});
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(error.message.replace(/^.*?ERROR:\s*/, ''));
  return data;
}
const G = (id) => ({ p_game: KEY_DEMO ? id : Number(id) });
// The commissioner's broadcast and booth.
export const keyPlayState = (id, n = null) => rpc('key_play_state', { ...G(id), p_n: n });   // { pick, teams: { id: { human, seen, switch, off, misses, ask } } }
export const keyPlayOpen = (id, k, seconds) => rpc('key_play_open', { ...G(id), p_n: k.n, p_team: k.team, p_moment: k.moment, p_options: k.options, p_seconds: seconds });
export const keyPlayClose = (id) => rpc('key_play_close', G(id)).catch(() => null);
export const keyPlaySwitch = (id, team, mode) => rpc('key_play_switch', { ...G(id), p_team: team, p_mode: mode });

const demoKey = DEMO && new URLSearchParams(window.location.search).get('demokey');   // dev only: ?demokey=0-7 puts a key play on the coach's screen
const demoState = () => { const moment = TEST_MOMENTS[Number(demoKey) || 0]; return { live: true, game: 1, off: false, misses: 0, key: { n: 1, moment, options: keyPlayKeys(moment), left: 27 } }; };

// The coach's side, wherever he is on the site. Returns { live, game, off, misses, key: { n, moment, options, ends }, pick(play), opt(off) }.
export function useMyKeyPlay(on) {
  const [st, setSt] = useState({ live: false }), done = useRef(new Set()), kick = useRef(null);
  const take = useCallback((d) => {   // ends: the deadline on this device's own clock (the server sends seconds left, plus a moment of grace he never sees)
    const k = d?.key && !done.current.has(`${d.game}-${d.key.n}`) ? d.key : null;
    setSt((was) => (!k && was.key && !done.current.has(`${was.game}-${was.key.n}`) && (was.key.sent || Date.now() > was.key.ends - 1500) ? { ...d, game: was.game, key: was.key }   // just called or just ran out: leave the "play called" note up
      : { ...d, key: k && (was.key?.n === k.n && was.game === d.game ? was.key : { ...k, ends: Date.now() + (k.left - GRACE) * 1000 }) }));
  }, []);
  useEffect(() => {
    if (!on) { setSt({ live: false }); return undefined; }
    if (!LIVE) { if (demoKey != null) take(demoState()); return undefined; }
    let live = true, busy = false, air = false, n = 0;
    const load = async () => { if (busy) return; busy = true; let d = null; try { d = await rpc('my_key_play'); } catch { /* the next tick tries again */ } busy = false; if (!live) return; if (d) { air = !!d.live; take(d); } };
    const stop = steady(() => { n += 1; if (air || n % 4 === 0) load(); }, 1500);   // every second and a half while his game is on, every six when it isn't
    const back = () => { if (document.visibilityState === 'visible') load(); };   // the moment he comes back to the tab
    kick.current = load; load(); document.addEventListener('visibilitychange', back);
    return () => { live = false; stop(); document.removeEventListener('visibilitychange', back); };
  }, [on, take]);
  const clear = () => { if (st.key) done.current.add(`${st.game}-${st.key.n}`); setSt((s) => ({ ...s, key: null })); };
  return { ...st, clear,
    pick: async (play) => { if (LIVE) await rpc('key_play_pick', { ...G(st.game), p_n: st.key.n, p_play: play }); setSt((s) => ({ ...s, key: s.key && { ...s.key, sent: true } })); },
    opt: async (off) => { if (LIVE) await rpc('key_play_opt', { ...G(st.game), p_off: off }); if (off) clear(); setSt((s) => ({ ...s, off })); kick.current?.(); } };
}
