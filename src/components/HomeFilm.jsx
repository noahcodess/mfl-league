// The moving picture on the Home screen: short 8-bit plays, one after another, like a trailer that never ends. Two random teams, four plays, then two more teams. It stops
// while nobody can see it, and holds one picture for anyone who asked their device for less motion.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import GameField from './GameField.jsx';
import { loadLineups } from '../data/gameLineups.js';
import { useGameKits } from '../data/gameKits.js';
import { whenQuiet } from '../data/loading.js';
import { getTeams } from '../data/teams.js';
import { everyone, makeLooks } from '../lib/gameLooks.js';
import { buildScene, seek } from '../lib/sceneBuild.js';
import { drawScene } from '../lib/sceneDraw.js';
import { camTarget } from '../lib/broadcastCam.js';
import { VIEW_W } from '../lib/fieldLayout.js';
import { homeReel, shuffled } from '../lib/homeReel.js';
import { useImage } from '../lib/useImage.js';

const T0 = 1.5, FADE = 0.3, still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Reel({ teams, reel, lineups, onEnd, side }) {
  const kits = useGameKits(teams.home, teams.away, null), lh = useImage(teams.home.logo), la = useImage(teams.away.logo), [n, setN] = useState(0), [dark, setDark] = useState(true);
  const drips = useMemo(() => ({}), []), logos = useMemo(() => ({ home: lh, away: la }), [lh, la]);
  const looks = useMemo(() => (kits ? makeLooks(lineups, kits, teams, drips, logos) : null), [lineups, kits?.home?.name, kits?.away?.name, logos]); // eslint-disable-line react-hooks/exhaustive-deps
  const S = useMemo(() => buildScene(reel[n], lineups, { mode: 'normal', T0, dead: 2 }, 7 + n), [reel, n, lineups]), at = useRef({}), box = useRef(null), seen = useRef(true);
  at.current = at.current.S === S ? at.current : { S, t: 0, last: 0, cur: S, len: S.tEnd + (reel[n].result.td ? 3.4 : 1.5) };
  useEffect(() => { const o = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }); o.observe(box.current); return () => o.disconnect(); }, []);
  useEffect(() => {   // the cut between two plays happens in the dark
    if (!looks) return undefined;
    const t = setInterval(() => {
      const a = at.current; setDark(a.t < 0.12 || a.t > a.len - FADE);
      if (a.t >= a.len && !a.over) { a.over = true; if (n + 1 < reel.length) setN(n + 1); else onEnd(); }
    }, 60);
    return () => clearInterval(t);
  }, [n, reel, looks]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = useMemo(() => ({
    target() { const a = at.current, c = camTarget(a.S, a.cur, { phase: 'live', t: a.t }); return { ...c, x: c.x - (side.current ? (VIEW_W * 0.13) / c.zoom : 0) }; },   // the words are on the left, so the play sits right of the middle
    draw(ctx, cam) {
      const a = at.current, now = performance.now(), dt = a.last && seen.current && !document.hidden ? Math.min(0.05, (now - a.last) / 1000) : 0; a.last = now;
      if (looks && !(still() && a.t >= T0 + 1.2)) a.t = Math.min(a.len, a.t + dt);
      a.cur = seek(a.cur, a.t); if (looks) drawScene(ctx, a.cur, cam, looks);
    },
  }), [looks]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = kits?.special?.look || {};
  return <div ref={box} className={`hf-reel${dark || !looks ? ' dark' : ''}`}><GameField team={teams.home} look={look} live={live} /></div>;
}

export default function HomeFilm() {
  const [show, setShow] = useState(null), order = useRef([]), side = useRef(true), on = useRef(true);
  const next = async () => {
    if (order.current.length < 2) order.current = shuffled(getTeams());
    const home = order.current.pop(), away = order.current.pop();
    try {
      const [h, a] = await loadLineups([home.id, away.id]); if (!on.current) return;
      if (!everyone({ home: h }, 'home').length || !everyone({ away: a }, 'away').length) return;
      const lineups = { home: h, away: a }; let reel = [];
      for (let k = 0; k < 3 && reel.length < 2; k++) reel = homeReel(h, a, 1 + Math.floor(Math.random() * 1e6));
      if (reel.length) setShow({ id: `${home.id}-${away.id}-${Date.now()}`, teams: { home, away }, lineups, reel });
    } catch { /* no film: the hero stands on its own */ }
  };
  useEffect(() => {
    on.current = true; const wide = window.matchMedia('(min-width: 861px)'), fit = () => { side.current = wide.matches; }; fit(); wide.addEventListener('change', fit);
    const stop = whenQuiet(next);   // after the page itself is up
    return () => { on.current = false; stop(); wide.removeEventListener('change', fit); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="hf" aria-hidden="true">{show && <Reel key={show.id} teams={show.teams} lineups={show.lineups} reel={show.reel} side={side} onEnd={next} />}</div>;
}
