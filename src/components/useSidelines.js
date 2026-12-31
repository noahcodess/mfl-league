// What's around the game on the broadcast: the benches and both coaches (sidelineCast), what every fan is reacting to (crowdTake), the stadium's own look and tonight's crowd, and which
// camera angle is on: the wide broadcast view (the default) or the original one, each with its own zoom. The commissioner sets them in the Broadcast Booth, and they stay that way until
// he changes them back.
import { useMemo, useRef, useState } from 'react';
import { useCoaches } from '../data/coaches.js';
import { useStadiums } from '../data/stadiums.js';
import { coachLooks } from '../lib/coachLooks.js';
import { makeSidelines } from '../lib/sidelineCast.js';
import { crowdTake } from '../lib/crowdTake.js';
import { WATCHING } from '../lib/fanLife.js';

const TRY = import.meta.env.DEV ? /demohouse=([\d.]+),([\d.]+)/.exec(window.location.search)?.slice(1).map(Number) : null;   // dev only: how full, and how many of them are visiting fans
const KEY = 'mfl-angle', ZOOM = 'mfl-angle-zoom', saved = (k, or) => { try { return localStorage.getItem(k) || or; } catch { return or; } }, save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* it just won't be remembered */ } };
const levels = () => { try { return { wide: 0, field: 0, ...JSON.parse(saved(ZOOM, '{}')) }; } catch { return { wide: 0, field: 0 }; } };   // -2 (out) to 2 (in) for each view

// at(): { play, prev, S, c (the broadcast's clock), over }. Returns { side, moods(), look, house, cam: { angle, zoom }, setAngle, setZoom, wide (a ref that's always current), close (how much his zoom changes the shot) }.
export default function useSidelines({ teams, lineups, looks, kits, sound, seed, at }) {
  const coaches = useCoaches(), stadium = useStadiums()[teams.home.id], [angle, set] = useState(() => saved(KEY, 'wide')), [zooms, setZooms] = useState(levels), wide = useRef(true), read = useRef(at); read.current = at; wide.current = angle !== 'field';
  const setAngle = (a) => { set(a); save(KEY, a); }, view = angle === 'field' ? 'field' : 'wide', setZoom = (d) => setZooms((z) => { const n = { ...z, [view]: Math.max(-2, Math.min(2, z[view] + d)) }; save(ZOOM, JSON.stringify(n)); return n; });
  const side = useMemo(() => makeSidelines({ lineups, teams, seed, coaches: coaches ? Object.fromEntries(['home', 'away'].map((s) => [s, coaches[teams[s].id] && { looks: coachLooks(coaches[teams[s].id], teams[s]), key: coaches[teams[s].id].coach_id || teams[s].id }])) : {} }), [lineups, teams.home.id, teams.away.id, coaches, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const moods = () => {
    const { play, prev, S, c, over } = read.current(); if (!S || !play) return WATCHING; const now = c.phase === 'replay' ? S.tEnd + 1.5 : c.t + (c.phase === 'live' ? 0 : c.hold || 0);   // during a replay they're still talking about it
    const spot = read.current().scene?.fanSpot; return { spot, ...crowdTake({ play, prev, t: now, T0: S.T0, tEnd: S.tEnd ?? 99, at: c.tdAt, over }) };
  };
  side.set({ looks, take: moods() });
  const look = useMemo(() => ({ ...stadium, ...(kits?.special?.look || {}) }), [stadium, kits?.special?.look]), house = useMemo(() => ({ fill: TRY?.[0] ?? sound?.fill ?? 0.85, visitors: TRY?.[1] ?? sound?.visitors ?? 0.06, seed: sound?.seed ?? seed }), [sound, seed]);
  return { side, moods: () => { const m = moods(); side.set({ take: m }); return m; }, look, house, cam: { angle: view, zoom: zooms[view] }, setAngle, setZoom, wide, close: 1.08 ** zooms[view] };
}
