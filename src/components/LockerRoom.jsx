import React from 'react';
import Headshot from './Headshot.jsx';
import MoodTag from './MoodTag.jsx';
import useJumpHere from './useJumpHere.js';
import { useTeamMorale, useTradeRequests, MOODS, MOOD_NAMES, moodRank } from '../data/morale.js';

// My Team → Home → Locker room: the whole team's mood as one bar, anyone who asked for a trade (with his 2-week clock), and who to
// keep an eye on (upset now or heading that way) with the main reason.
export default function LockerRoom({ team, players, onOpen }) {
  const morale = useTeamMorale(players.map((p) => p.id)), here = useJumpHere('#my-locker');
  const requests = (useTradeRequests() || []).filter((r) => r.teamId === team.id), asked = new Set(requests.map((r) => r.playerId)), byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const counts = MOODS.map((m) => [m, players.filter((p) => (p.mood || 'normal') === m).length]).filter(([, n]) => n);
  const watch = players.map((p) => ({ p, m: morale?.get(p.id) }))
    .filter(({ p, m }) => !asked.has(p.id) && (moodRank(p.mood) <= 1 || (m && moodRank(m.target) < moodRank(p.mood) && moodRank(m.target) <= 1)))
    .sort((a, b) => moodRank(a.p.mood) - moodRank(b.p.mood) || b.p.stars - a.p.stars).slice(0, 4);
  const row = (p, note, right) => <li key={p.id}><button type="button" onClick={() => onOpen(p)}><Headshot player={p} team={team} size={64} /><span><b>{p.name}</b><small>{note}</small></span>{right}</button></li>;
  return (
    <section className="mt-sec" ref={here}>
      <header><h2>Locker room</h2></header>
      <div className="moods" role="img" aria-label={counts.map(([m, n]) => `${n} ${m}`).join(', ')}>{counts.map(([m, n]) => <span key={m} className={`m-${m}`} style={{ flexGrow: n }}><MoodTag mood={m} size={26} iconOnly /><b>{n}</b><small>{MOOD_NAMES[m]}</small></span>)}</div>
      {(requests.length > 0 || watch.length > 0) && (
        <ul className="mt-list">
          {requests.filter((r) => byId[r.playerId]).map((r) => row(byId[r.playerId], r.holdout ? 'Holding out. He won\'t play or re-sign until you trade him.' : 'Wants a trade. If you don\'t move him, he stops playing.', <em className="bad">{r.holdout ? 'Out' : `Week ${Math.min(2, r.weeks)} of 2`}</em>))}
          {watch.map(({ p, m }) => row(p, (m?.reasons || []).find((r) => r.v < 0)?.text || 'Not happy right now', <MoodTag mood={moodRank(p.mood) <= 1 ? p.mood : m.target} size={26} iconOnly />))}
        </ul>
      )}
    </section>
  );
}
