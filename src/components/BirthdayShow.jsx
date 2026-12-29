import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PixelCake from './PixelCake.jsx';
import BirthdaySky from './BirthdaySky.jsx';
import BirthdayTribute from './BirthdayTribute.jsx';
import BirthdayHall from './BirthdayHall.jsx';
import BirthdayCredits from './BirthdayCredits.jsx';
import BirthdayFinale from './BirthdayFinale.jsx';
import BirthdayReady from './BirthdayReady.jsx';
import useFullScreen from './useFullScreen.js';
import { useTributes } from '../data/farewell.js';
import { useHallClass } from '../data/hallOfFame.js';
import { getTeam } from '../data/teams.js';
import { getAllPlayers } from '../data/players.js';
import { links } from '../lib/router.js';

const CAKE_MS = 9500, TITLE_MS = 7000, TRIBUTE_MS = 6200, HALL_MS = 11000, FINALE_MS = 21000, OVERLAP = 5;   // OVERLAP: the cake starts rising while the last names are still rolling (seconds)
const own = () => /^#(draft-desk|draft-stage|game-booth)/.test(window.location.hash);   // the commissioner's own windows stay where they are

// The Birthday & Farewell show, on the commissioner's screen only: it waits for him to go full screen and press Start (BirthdayReady), then plays as the sun sets on one season and comes up on the next: the cake (everyone is a
// year older), a tribute to each of the five best careers in the class (counting down to the best one), the new Hall of Fame class, end credits with every player
// who retired, then the finale. The bars along the top show how far in we are, like stories on a phone, and tapping either side
// of a tribute goes back or ahead. onLast: the finale is up, so everyone else can find out now. When it's over the cake flies back to its
// place on the Live tab. Skippable; onClose when it's done.
export default function BirthdayShow({ retired, season, onLast, onClose: closed }) {
  const [full, goFull, leaveFull] = useFullScreen(), onClose = () => { leaveFull(); closed(); };
  const best = useTributes(retired, season), top = useMemo(() => best && [...best].reverse(), [best]), [phase, setPhase] = useState('ready'), [i, setI] = useState(0);   // ready → cake → title → tribute → hall → credits → finale
  const inn = useHallClass(season), hallNext = inn?.length ? 'hall' : 'credits';
  const [rolling, setRolling] = useState(false), [secs, setSecs] = useState(null), [dawn, setDawn] = useState(false), [leaving, setLeaving] = useState(null), root = useRef(null);
  useEffect(() => {
    let t;
    if (leaving) return undefined;
    if (phase === 'cake') t = setTimeout(() => setPhase(retired.length ? 'title' : 'finale'), CAKE_MS);
    else if (phase === 'title' && top) t = setTimeout(() => setPhase(top.length ? 'tribute' : hallNext), TITLE_MS);
    else if (phase === 'tribute') t = setTimeout(() => go(1), TRIBUTE_MS);
    else if (phase === 'hall') t = setTimeout(() => setPhase('credits'), HALL_MS);
    else if (phase === 'credits') { setRolling(true); if (secs) t = setTimeout(() => setPhase('finale'), (secs - OVERLAP) * 1000); }
    else if (phase === 'finale') { onLast?.(); if (!/^#live/.test(window.location.hash) && !own()) window.location.hash = links.live; t = setTimeout(() => setRolling(false), OVERLAP * 1000 + 300); }   // the Live tab waits behind the show
    return () => clearTimeout(t);
  }, [phase, i, secs, !!top, leaving, hallNext]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (d) => (i + d >= top.length ? setPhase(hallNext) : setI(Math.max(0, i + d)));   // the next (or last) tribute

  // Home: the cake shrinks and flies to the cake on the Live tab while the show fades away around it. No cake there: just the fade.
  const home = (cake) => {
    if (leaving) return;
    window.scrollTo(0, 0);
    const spot = document.querySelector('.bday .cake-px'); if (spot && spot.getBoundingClientRect().bottom > window.innerHeight) spot.scrollIntoView({ block: 'center' });
    setLeaving(cake && spot ? 'fly' : 'fade');
    if (!cake || !spot) { setTimeout(onClose, 700); return; }
    const a = cake.getBoundingClientRect(), b = spot.getBoundingClientRect(); spot.style.visibility = 'hidden';
    const fly = cake.animate([{ transform: 'none' }, { transform: `translate(${(b.left + b.width / 2 - a.left - a.width / 2) / 2}px, ${(b.top + b.height / 2 - a.top - a.height / 2) / 2 - 40}px) scale(${(1 + b.width / a.width) / 2})`, offset: 0.5 },
      { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})` }], { duration: 1500, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'forwards' });
    const done = () => { spot.style.visibility = ''; onClose(); }; fly.onfinish = done; fly.oncancel = done;
  };
  const still = () => { const c = root.current?.querySelector('.bfin-cake'); return c && /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(getComputedStyle(c).transform) ? c : null; };   // only a cake that's done rising flies home
  const skip = () => (phase === 'finale' ? home(still()) : phase === 'credits' ? (setRolling(false), setPhase('finale')) : setPhase(retired.length ? 'credits' : 'finale'));

  const p = phase === 'tribute' ? top?.[i] : null, bars = [['cake', CAKE_MS], ['title', TITLE_MS], ...(top || []).map((_, k) => [`tribute${k}`, TRIBUTE_MS]), ...(inn?.length ? [['hall', HALL_MS]] : []), ['credits', ((secs || 20) - OVERLAP) * 1000], ['finale', FINALE_MS]].filter(([k]) => retired.length || k === 'cake' || k === 'finale'), at = bars.findIndex(([k]) => k === (phase === 'tribute' ? `tribute${i}` : phase));
  return createPortal(
    <div ref={root} className={`bshow phase-${phase}${leaving ? ` leaving ${leaving}` : ''}`}>
      <BirthdaySky mood={dawn ? 'dawn' : phase === 'finale' ? 'night candle' : phase === 'credits' ? 'night' : 'dusk'} tint={p ? getTeam(p.lastTeamId)?.color : null} />
      {phase === 'ready' && <BirthdayReady season={season} full={full} onFull={goFull} onGo={() => setPhase('cake')} onLeave={onClose} />}
      {!leaving && phase !== 'ready' && <div className="bsh-bars" aria-hidden="true">{bars.map(([k, ms], n) => <i key={k} className={n < at ? 'full' : n === at ? 'now' : ''} style={{ '--ms': `${ms}ms` }} />)}</div>}
      {!leaving && phase !== 'ready' && <div className="bsh-top">{!full && <button className="bsh-skip" onClick={goFull}>⛶ Full screen</button>}<button className="bsh-skip" onClick={skip}>{phase === 'finale' ? 'Close' : 'Skip'}</button></div>}
      {phase === 'cake' && (
        <div className="bsh-cake">
          <div className="bsh-confetti" aria-hidden="true">{Array.from({ length: 34 }, (_, k) => <i key={k} style={{ '--k': k }} />)}</div>
          <PixelCake className="big" />
          <h1>Happy birthday, MFL</h1>
          <p>All {getAllPlayers().filter((x) => x.teamId).length.toLocaleString('en-US')} players just turned a year older.</p>
        </div>
      )}
      {phase === 'title' && <div className="bsh-title"><small className="bsh-eye">Farewell</small><h1>{retired.length === 1 ? '1 career ends' : `${retired.length} careers end`} here</h1><p>{top?.length === 1 ? 'Starting with the best one.' : `Starting with the ${['', '', 'two', 'three', 'four', 'five'][top?.length] || 'five'} best.`}</p></div>}
      {p && <><BirthdayTribute key={p.id} player={p} rank={top.length - i} /><button className="bsh-tap back" aria-label="Back" onClick={() => go(-1)} /><button className="bsh-tap next" aria-label="Next" onClick={() => go(1)} /></>}
      {phase === 'hall' && <BirthdayHall players={inn} />}
      {rolling && <BirthdayCredits retired={retired} season={season} onTimed={setSecs} />}
      {phase === 'finale' && <BirthdayFinale top={best || []} count={retired.length} season={season} leaving={!!leaving} onDawn={() => setDawn(true)} onDone={home} />}
    </div>,
    document.body,
  );
}
