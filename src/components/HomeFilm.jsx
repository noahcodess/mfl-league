// The moving picture on the Home screen: the same 7 highlight plays over and over (homePlays.json), like a trailer that never ends. Each one is acted out live on this device by the
// game's own animation, never a video: two real teams picked at random, in their real uniforms, with made-up players (homeCast). It stops while nobody can see it, and holds one
// picture for anyone who asked their device for less motion.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import GameField from './GameField.jsx';
import { useGameKits } from '../data/gameKits.js';
import { whenQuiet } from '../data/loading.js';
import { getTeams } from '../data/teams.js';
import { makeLooks } from '../lib/gameLooks.js';
import { buildScene, seek } from '../lib/sceneBuild.js';
import { drawSmooth } from '../lib/sceneSmooth.js';
import { castHome } from '../lib/homeCast.js';
import { homeCam } from '../lib/homeCam.js';
import { useImage } from '../lib/useImage.js';

const T0 = 1.3, FADE = 0.3, NONE = {}, still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const shuffled = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

function Clip({ teams, play, lineups, onEnd }) {
  const kits = useGameKits(teams.home, teams.away, null), lh = useImage(teams.home.logo), la = useImage(teams.away.logo), [dark, setDark] = useState(true), box = useRef(null), seen = useRef(true), at = useRef(null);
  const logos = useMemo(() => ({ home: lh, away: la }), [lh, la]), looks = useMemo(() => (kits ? makeLooks(lineups, kits, teams, NONE, logos) : null), [lineups, kits?.home?.name, kits?.away?.name, logos]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!at.current) { const S = buildScene(play, lineups, { mode: 'normal', T0, dead: 2, celeb: play.celeb }, 7); at.current = { t: 0, last: 0, cur: S, len: S.tEnd + (play.result.td ? 3.6 : play.kind === 'sack' ? 2.6 : 1.7), cam: homeCam(), dt: 0 }; }
  useEffect(() => { const o = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }); o.observe(box.current); return () => o.disconnect(); }, []);
  useEffect(() => {   // the cut to the next play happens in the dark
    if (!looks) return undefined;
    const t = setInterval(() => { const a = at.current; setDark(a.t < 0.1 || a.t > a.len - FADE); if (a.t >= a.len && !a.over) { a.over = true; onEnd(); } }, 50);
    return () => clearInterval(t);
  }, [looks]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = useMemo(() => ({
    target() { const a = at.current; return a.cam(a.cur, { w: box.current?.clientWidth, h: box.current?.clientHeight }, a.dt); },
    draw(ctx, cam) {
      const a = at.current, now = performance.now(); a.dt = a.last && seen.current && !document.hidden && !(still() && a.t >= T0 + 1.2) ? Math.min(0.05, (now - a.last) / 1000) : 0; a.last = now;
      if (!looks) return; a.t = Math.min(a.len, a.t + a.dt); a.cur = seek(a.cur, a.t); drawSmooth(ctx, a.cur, cam, looks, a.t);
    },
  }), [looks]);
  return <div ref={box} className={`hf-reel${dark || !looks ? ' dark' : ''}`}><GameField team={teams.home} away={teams.away} look={kits?.special?.look || NONE} live={live} /></div>;
}

export default function HomeFilm() {
  const [show, setShow] = useState(null), saved = useRef(null), count = useRef(-1), order = useRef([]);
  const next = () => {
    if (order.current.length < 2) order.current = shuffled(getTeams());
    const home = order.current.pop(), away = order.current.pop(); if (!home || !away) return;
    count.current += 1; setShow({ n: count.current, teams: { home, away }, ...castHome(saved.current, count.current) });
  };
  useEffect(() => {
    let on = true;
    const stop = whenQuiet(() => import('../data/homePlays.json').then((m) => { if (on) { saved.current = m.default; next(); } }).catch(() => {}));   // after the page itself is up. No film: the hero stands on its own
    return () => { on = false; stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="hm-film" aria-hidden="true">{show && <Clip key={show.n} teams={show.teams} lineups={show.lineups} play={show.play} onEnd={next} />}</div>;
}
