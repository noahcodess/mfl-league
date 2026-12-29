// The live draft room: reads the room every 2 seconds (and nudges the clock along) so every screen stays in step.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { toPlayer } from './loadLeague.js';
import { runDemoRoom, demoLive } from './draftDemo.js';

// Returns { loaded, room, slots, picks (announced, in order), pending (a pick that's in but not announced yet: 'pending' = waiting on the commissioner, 'ready' = accepted), coached (team ids with a coach), offset, refresh }.
export function useDraftRoom(season) {
  const [state, setState] = useState(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (DEMO) return runDemoRoom(season, setState);
    let live = true; let timer; let slots = null; let coached = null; let n = 0;
    const load = async () => {
      try {
        const tick = await db.rpc('draft_tick');
        const offset = tick.data?.now ? Date.parse(tick.data.now) - Date.now() : 0;
        if (!slots?.length || n++ % 5 === 0) slots = (await db.rpc('draft_slots', { p_season: season })).data || slots || []; // re-read now and then: trades move picks
        if (!coached) coached = (await db.rpc('coached_teams')).data || [];
        const [{ data: room }, { data: rows }] = await Promise.all([
          db.from('draft_room').select('*').eq('season', season).maybeSingle(),
          db.from('draft_selections').select('*, player:players(*)').eq('season', season).neq('status', 'denied').order('pick_no'),
        ]);
        if (!live) return;
        const all = (rows || []).map((s) => ({ ...s, player: s.player ? toPlayer(s.player) : null }));
        setState({ room: room || null, slots, picks: all.filter((s) => s.status === 'approved'), pending: all.find((s) => s.status === 'pending' || s.status === 'ready') || null, coached, offset });
        timer = setTimeout(load, room?.status === 'live' ? 2000 : 5000);
      } catch {
        if (live) timer = setTimeout(load, 5000);
      }
    };
    load();
    return () => { live = false; clearTimeout(timer); };
  }, [season, version]);
  return { ...(state || {}), loaded: state !== null, refresh: () => setVersion((v) => v + 1) };
}

// Is the draft on the Live tab, and how far along is it: { open, opened (the commissioner put it there), status: null | 'live' | 'paused' | 'done', pickNo }, or
// undefined while loading. every: look again this often (ms), so a coach sitting on the Live tab sees it switch by itself.
export function useDraftLive(version = 0, every = 0) {
  const [live, setLive] = useState(undefined);
  useEffect(() => {
    let on = true, timer;
    if (DEMO) { setLive(demoLive()); const f = () => setLive(demoLive()); window.addEventListener('demo-draft', f); return () => window.removeEventListener('demo-draft', f); }
    const load = () => db.rpc('draft_live').then(({ data, error }) => {
      if (!on) return;
      if (error) setLive((old) => old || { open: false, opened: false, status: null }); else setLive({ open: data.open, opened: data.opened, status: data.status, pickNo: data.pick_no });
      if (every) timer = setTimeout(load, every);
    });
    load();
    return () => { on = false; clearTimeout(timer); };
  }, [version, every]);
  return live;
}
