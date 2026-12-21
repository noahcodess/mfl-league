import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import StarRating from './StarRating.jsx';
import { getTeam } from '../data/teams.js';
import { leagueLogo } from '../data/logos.js';

// The end credits: everyone who retired, highest stars first, rolling up the screen: position, name, his last team's logo and
// his pixel stars. secs: how long the roll takes.
export default function BirthdayCredits({ retired, season, secs }) {
  const list = [...retired].sort((a, b) => (b.stars || 0) - (a.stars || 0));   // ties stay A to Z
  return (
    <div className="bshow-credits">
      <div className="bshow-roll" style={{ animationDuration: `${secs}s` }}>
        <h2>Thank you</h2>
        <p className="dim">The Season {season} retirement class</p>
        {list.map((r) => {
          const t = getTeam(r.lastTeamId);
          return <div key={r.id} className="bshow-line"><span>{r.position}</span><b>{r.name}</b>{t ? <TeamBadge team={t} size="sm" /> : <img className="logo logo-sm fa" src={leagueLogo.light} alt="Free agent" title="Free agent" />}<StarRating value={r.stars} peak={r.peakStars} /></div>;
        })}
        {!list.length && <p>Nobody retired this year.</p>}
      </div>
    </div>
  );
}
