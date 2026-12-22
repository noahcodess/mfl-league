import React, { useLayoutEffect, useRef, useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import StarRating from './StarRating.jsx';
import Headshot from './Headshot.jsx';
import { getTeam } from '../data/teams.js';
import { leagueLogo } from '../data/logos.js';

const SPEED = 78, FACES = 24;   // pixels a second; the top star group always gets portraits, and the next ones do while there's room for this many

// The end credits, rolling up into the night sky like a movie's: everyone who retired, grouped by stars, the best first and
// biggest (with portraits), everybody with his position and his last team's logo. It times itself by how long the list is and tells the
// show: onTimed(seconds).
export default function BirthdayCredits({ retired, season, onTimed }) {
  const roll = useRef(null), [secs, setSecs] = useState(null);
  useLayoutEffect(() => { const s = Math.max(12, (roll.current.offsetHeight + window.innerHeight) / SPEED); setSecs(s); onTimed(s); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const list = [...retired].sort((a, b) => (b.stars || 0) - (a.stars || 0) || a.name.localeCompare(b.name)), tiers = [];
  list.forEach((p, i) => { const last = tiers[tiers.length - 1]; if (last && last.stars === (p.stars || 0)) last.people.push(p); else tiers.push({ stars: p.stars || 0, from: i, people: [p] }); });
  const logo = (p) => { const t = getTeam(p.lastTeamId); return t ? <TeamBadge team={t} size="sm" /> : <img className="logo logo-sm fa" src={leagueLogo.light} alt="Free agent" title="Free agent" />; };
  return (
    <div className="bsh-credits">
      <div className="bsh-roll" ref={roll} style={secs ? { animationDuration: `${secs}s` } : { visibility: 'hidden', animation: 'none' }}>
        <h2>Farewell</h2><p>The Season {season} retirement class</p>
        {tiers.map((g, k) => { const big = !k || g.from + g.people.length <= FACES; return (
          <section key={g.stars} className={big ? 'big' : ''}>
            <StarRating value={g.stars} />
            <div>{g.people.map((p) => (big
              ? <span key={p.id} className="bsh-star" style={{ '--tc': getTeam(p.lastTeamId)?.color || '#6b4a66' }}><i><Headshot player={p} team={getTeam(p.lastTeamId)} size={96} />{logo(p)}</i><b>{p.name}</b><small>{p.position}</small></span>
              : <span key={p.id} className="bsh-name">{logo(p)}<b>{p.name}</b><small>{p.position}</small></span>))}</div>
          </section>
        ); })}
        {!list.length && <p>Nobody retired this year.</p>}
      </div>
    </div>
  );
}
