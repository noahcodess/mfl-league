import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import GradeStamp from './GradeStamp.jsx';
import { getTeam } from '../data/teams.js';

// Every pick, a round at a time: who went where, and the teams still to pick in order. grades: show them, and tap a pick for the reasons (coaches only see
// them once the draft is over). Also in the Commissioner Window.
export default function DraftResults({ slots, picks, onPickNo, myTeamId, grades = true }) {
  const at = slots.find((s) => s.pick_no === onPickNo)?.round || (picks.length ? picks[picks.length - 1].round : 1), [round, setRound] = useState(null), [open, setOpen] = useState(null);
  const by = Object.fromEntries(picks.map((p) => [p.pick_no, p])), shown = round || at;
  return (
    <div className="dres">
      <header><div className="swt" role="group" aria-label="Round">{[1, 2, 3].map((r) => <button key={r} type="button" className={shown === r ? 'on' : ''} aria-pressed={shown === r} onClick={() => setRound(r)}>Round {r}</button>)}</div><p>{picks.length} of {slots.length} picks made</p></header>
      <ol>
        {slots.filter((s) => s.round === shown).map((s) => {
          const pick = by[s.pick_no], team = getTeam(s.team_id) || { code: s.team_id, name: s.team_id }, via = s.original_team_id !== s.team_id ? getTeam(s.original_team_id) : null, now = s.pick_no === onPickNo, p = pick?.player, why = grades && pick?.grade_notes?.length > 0;
          return (
            <li key={s.pick_no} className={`${pick ? 'made' : 'todo'}${now ? ' now' : ''}${s.team_id === myTeamId ? ' mine' : ''}`} style={{ '--tc': team.color }}>
              <button type="button" disabled={!why} aria-expanded={why ? open === s.pick_no : undefined} onClick={() => setOpen(open === s.pick_no ? null : s.pick_no)}>
                <b className="dres-no">{s.pick_no}</b><TeamBadge team={team} size="sm" />
                {p ? <><Headshot player={p} team={team} size={64} /><span className="dres-who"><b>{p.name}</b><small>{p.position}, {p.college}{pick.how === 'auto' ? ', auto pick' : ''}</small></span><StarRating value={p.stars} />{grades && pick.grade && <GradeStamp grade={pick.grade} size="sm" />}</>
                  : <span className="dres-who"><b>{team.name}</b>{(now || via) && <small>{now ? 'On the clock' : `From the ${via.name}`}</small>}</span>}
              </button>
              {why && open === s.pick_no && <ul>{pick.grade_notes.map((n) => <li key={n}>{n}</li>)}</ul>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
