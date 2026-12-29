import React from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import { getTeam } from '../data/teams.js';
import { openTradeBuilder } from '../data/trades.js';

// Your picks: who you've taken tonight and the picks you still have, with how long until each one.
export default function DraftMine({ slots, picks, teamId, current }) {
  const mine = slots.filter((s) => s.team_id === teamId), by = Object.fromEntries(picks.map((p) => [p.pick_no, p])), team = getTeam(teamId);
  return (
    <div className="dmine">
      {!mine.length ? <p className="mt-none">You don't have a pick in this draft. You can still trade for one.</p> : (
        <ul>{mine.map((s) => {
          const p = by[s.pick_no]?.player, away = current ? s.pick_no - current : null, via = s.original_team_id !== teamId ? getTeam(s.original_team_id) : null;
          return (
            <li key={s.pick_no}>
              <b className="dres-no">{s.pick_no}</b>
              {p ? <><Headshot player={p} team={team} size={64} /><span className="dres-who"><b>{p.name}</b><small>{p.position}, {p.college}</small></span><StarRating value={p.stars} /></>
                : <><span className="dres-who"><b>Round {s.round}, pick {s.slot}</b>{via && <small>From the {via.name}</small>}</span><span className="dmine-when">{away == null ? '' : away === 0 ? 'On the clock' : away === 1 ? 'Next' : away > 0 ? `${away} picks away` : ''}</span></>}
            </li>
          );
        })}</ul>
      )}
      <button type="button" className="mt-link" onClick={() => openTradeBuilder({})}>Make a trade</button>
    </div>
  );
}
