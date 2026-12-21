import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import StarRating from './StarRating.jsx';
import PixelCake from './PixelCake.jsx';
import BirthdayCredits from './BirthdayCredits.jsx';
import BirthdayFinale from './BirthdayFinale.jsx';
import { useTributes } from '../data/farewell.js';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';
import { links } from '../lib/router.js';

const CAKE_MS = 4800, TITLE_MS = 2400, TRIBUTE_MS = 4200, OVERLAP = 5;   // OVERLAP: the cake starts rising while the last names are still rolling (seconds)
const own = () => /^#(draft-desk|draft-stage|game-booth)/.test(window.location.hash);   // the commissioner's own windows stay where they are

// The Birthday & Farewell show, full screen: the cake (everyone is a year older), a tribute to each of the five best careers in
// the class (by their stats), end credits with every player who retired, then the finale. When it's over the cake flies back to
// its place on the Live tab as the lights come up. Skippable; onClose when it's done.
export default function BirthdayShow({ retired, season, onClose }) {
  const top = useTributes(retired, season), [phase, setPhase] = useState('cake'), [i, setI] = useState(0);   // cake → title → tribute → credits → finale
  const [rolling, setRolling] = useState(false), [leaving, setLeaving] = useState(null), root = useRef(null), secs = Math.max(14, 6 + retired.length * 0.55);
  useEffect(() => {
    let t;
    if (leaving) return undefined;
    if (phase === 'cake') t = setTimeout(() => setPhase(retired.length ? 'title' : 'finale'), CAKE_MS);
    else if (phase === 'title' && top) t = setTimeout(() => setPhase(top.length ? 'tribute' : 'credits'), TITLE_MS);
    else if (phase === 'tribute') t = setTimeout(() => (i + 1 < top.length ? setI(i + 1) : setPhase('credits')), TRIBUTE_MS);
    else if (phase === 'credits') { setRolling(true); t = setTimeout(() => setPhase('finale'), (secs - OVERLAP) * 1000); }
    else if (phase === 'finale') { if (!/^#live/.test(window.location.hash) && !own()) window.location.hash = links.live; t = setTimeout(() => setRolling(false), OVERLAP * 1000 + 300); }   // the Live tab waits behind the show
    return () => clearTimeout(t);
  }, [phase, i, !!top, leaving]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const p = top?.[i], team = p ? getTeam(p.lastTeamId) : null;
  return createPortal(
    <div ref={root} className={`bshow phase-${phase}${leaving ? ` leaving ${leaving}` : ''}`}>
      {!leaving && <button className="bshow-skip btn small ghost" onClick={skip}>{phase === 'finale' ? 'Close ✕' : 'Skip ⏭'}</button>}
      {phase === 'cake' && (
        <div className="bshow-cake">
          <div className="confetti" aria-hidden>{Array.from({ length: 28 }, (_, k) => <i key={k} style={{ '--k': k }} />)}</div>
          <PixelCake className="big" />
          <h1 className="bshow-pop">Happy Birthday, MFL!</h1>
          <p className="bshow-sub">Every player just turned a year older. Season {season} is on the way.</p>
        </div>
      )}
      {phase === 'title' && (
        <div className="bshow-title">
          <small>Birthday & Farewell</small>
          <h1>Farewell, legends</h1>
          <p>{retired.length} player{retired.length === 1 ? '' : 's'} hung up the cleats.</p>
        </div>
      )}
      {phase === 'tribute' && p && (
        <div className="bshow-tribute" key={p.id} style={{ '--team': team?.color || '#666', animationDuration: `${TRIBUTE_MS}ms` }}>
          <div className="bshow-portrait"><Headshot player={p} team={team} size={200} /></div>
          <div className="bshow-info">
            <small>Tribute {i + 1} of {top.length}</small>
            <h1>{p.name}</h1>
            <div className="bshow-team">{team && <TeamBadge team={team} size="md" />}<span>{team?.name || 'Free agent'}</span></div>
            <StarRating value={p.stars} peak={p.peakStars} showNumber />
            {p.career?.line && <p className="bshow-stats"><small>{p.career.from === p.career.to ? `Season ${p.career.to}` : `Seasons ${p.career.from}-${p.career.to}`}</small><b>{p.career.line}</b></p>}
            <p>{POSITION_NAMES[p.position] || p.position} · Retired at {p.retiredAge}{p.college ? ` · ${p.college}` : ''}</p>
          </div>
        </div>
      )}
      {rolling && <BirthdayCredits retired={retired} season={season} secs={secs} />}
      {phase === 'finale' && <BirthdayFinale top={top || []} count={retired.length} season={season} leaving={!!leaving} onDone={home} />}
    </div>,
    document.body,
  );
}
