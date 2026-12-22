import React, { useEffect, useState } from 'react';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import StarRating from './StarRating.jsx';
import { awardLabel } from './AwardTags.jsx';
import { usePlayerAwards } from '../data/awardWinners.js';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';

// A number that counts up from 0 once its tile is on screen.
function Count({ to, dp = 0, end = '', wait = 0 }) {
  const [k, setK] = useState(0);
  useEffect(() => { let raf; const t0 = performance.now() + wait; const tick = (now) => { const u = Math.min(1, Math.max(0, (now - t0) / 1100)); setK(1 - (1 - u) ** 3); if (u < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [to, wait]);
  return <>{(to * k).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}{end}</>;
}

// One tribute in the farewell show, filling in a piece at a time: who he was, his career numbers counting up, his best season,
// where he ranks in the class and any awards he won. rank: 1 is the best career in the class.
export default function BirthdayTribute({ player: p, rank }) {
  const t = getTeam(p.lastTeamId), c = p.career, years = c && c.to - c.from + 1, won = usePlayerAwards(p.id);
  return (
    <article className="bsh-trib" style={{ '--tc': t?.color || '#6b4a66' }}>
      <div className="bsh-pic"><Headshot player={p} team={t} size={280} />{t && <TeamBadge team={t} size="md" />}</div>
      <div className="bsh-info">
        <small className="bsh-eye">{rank === 1 ? 'No. 1 · The best career in the class' : `No. ${rank}`}</small>
        <h1>{p.name}</h1>
        <p className="bsh-role">{POSITION_NAMES[p.position] || p.position}{t ? ` · ${t.name}` : ''}<StarRating value={p.stars} peak={p.peakStars} /></p>
        {c?.tiles?.length > 0 && <div className="bsh-tiles">{c.tiles.map((x, i) => <span key={x.label} style={{ '--i': i }}><b><Count to={x.value} dp={x.dp} end={x.end} wait={1100 + i * 280} /></b><small>{x.label}</small></span>)}</div>}
        <ul className="bsh-facts">
          {c && <li><b>{years > 1 ? `Seasons ${c.from} to ${c.to}` : `Season ${c.to}`}</b>{c.games} game{c.games === 1 ? '' : 's'}, retired at {p.retiredAge}</li>}
          {!c && <li><b>Retired at {p.retiredAge}</b>{p.college || ''}</li>}
          {c?.best && <li><b>Best season: Season {c.best.season}</b>{c.best.line}</li>}
          {c?.ranks?.length > 0 && <li><b>{c.ranks[0]}</b>{c.ranks[1] ? `and ${c.ranks[1][0].toLowerCase()}${c.ranks[1].slice(1)}` : ''}</li>}
          {won.length > 0 && <li><b>🏆 {won.map(awardLabel).join(', ')}</b></li>}
        </ul>
      </div>
    </article>
  );
}
