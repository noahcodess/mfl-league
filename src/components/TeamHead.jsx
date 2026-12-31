import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import TeamTrophies from './TeamTrophies.jsx';
import StarRating from './StarRating.jsx';
import CapBar from './CapBar.jsx';
import CoachSprite from './CoachSprite.jsx';
import CoachModal from './CoachModal.jsx';
import { capLimit } from '../data/teams.js';
import { teamCapUsed } from '../data/players.js';
import { deadCap } from '../data/cuts.js';
import { useFanSupport } from '../data/fanSupport.js';
import { useCoaches } from '../data/coaches.js';
import { useCoachedTeams } from '../data/coached.js';
import { money, ordinal } from '../lib/format.js';

// The top of a team: logo, name, its ranks and star ratings, its fans, the cap, and its coach on a button of his own (his profile). slim: one line, for
// every My Team tab after Home.
export default function TeamHead({ team, mine, slim }) {
  const [version, setVersion] = useState(0), [open, setOpen] = useState(false);
  const fans = useFanSupport().map?.[team.id], coach = useCoaches(version)?.[team.id], human = useCoachedTeams().includes(team.id), empty = team.reserved && !human;
  const ranks = [['Overall', team.overall], ['Offense', team.offense], ['Defense', team.defense]].filter(([, r]) => r), style = { '--tc': team.color, '--ta': team.accent }, gone = deadCap(team.id), cap = <CapBar used={teamCapUsed(team.id)} limit={capLimit()} small={slim} note={gone > 0 ? `${money(gone)} of it for ${mine || slim ? 'players you cut' : 'players they cut'}` : undefined} />;
  if (slim) return <header className="th slim" style={style}><TeamBadge team={team} size="md" /><b>{team.name}</b>{cap}</header>;
  return (
    <header className="th" style={style}>
      <span className="th-logo"><TeamBadge team={team} size="lg" /></span>
      <div className="th-name">
        <h1>{team.name}</h1>
        <TeamTrophies teamId={team.id} />
      </div>
      <dl>
        {ranks.map(([label, r]) => <div key={label}><dt>{label}</dt><dd>{ordinal(r.rank)}</dd><StarRating value={r.stars} /></div>)}
        {fans && <div><dt>Fan support</dt><dd>{fans.value}%</dd><small>{fans.mood}</small></div>}
      </dl>
      {cap}
      {coach && !empty ? (
        <button type="button" className="th-coach" onClick={() => setOpen(true)} aria-label={`Open Coach ${coach.name}'s profile`}>
          <span className="th-stand"><CoachSprite coach={coach} team={team} height={132} /></span>
          <span className="th-who"><b>Coach {coach.name}</b><small>View profile</small></span>
        </button>
      ) : empty && <span className="th-coach none">No coach yet</span>}
      {open && <CoachModal coach={coach} team={team} mine={mine} onClose={() => setOpen(false)} onSaved={() => setVersion((v) => v + 1)} />}
    </header>
  );
}
