import React, { useEffect, useState } from 'react';
import { getPlayers, isRetiring } from '../data/players.js';
import { isExpiring } from '../data/contracts.js';
import { currentSeason, offseasonStep, currentPhase } from '../data/teams.js';
import { faOpen, faRound, faRounds } from '../data/freeAgency.js';
import { useTrades } from '../data/trades.js';
import { useTradeRequests } from '../data/morale.js';
import { useSchedule, untilText } from '../data/schedule.js';
import { useDraftStatus } from '../data/draftRoom.js';
import { OFFENSE_SLOTS, DEFENSE_SLOTS } from '../lib/simLineup.js';
import { links } from '../lib/router.js';

const SPOTS = [...OFFENSE_SLOTS, ...DEFENSE_SLOTS, ['K', 1]];

// My Team → Home: only what needs a decision from this coach right now, each one a link to where he does it, then the league's next date.
export default function TeamTodo({ team, win, viewerKey }) {
  const [now, setNow] = useState(Date.now()), players = getPlayers(team.id);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const offers = (useTrades(viewerKey) || []).filter((t) => t.to === team.id && t.status === 'pending').length, asks = (useTradeRequests() || []).filter((r) => r.teamId === team.id), draft = useDraftStatus(currentSeason());
  const next = (useSchedule(currentSeason()) || []).filter((r) => Date.parse(r.at) > now).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  const deals = players.filter((p) => isExpiring(p) && !isRetiring(p)).length, late = currentPhase() !== 'offseason' || offseasonStep() >= 4;
  const holes = late ? [...new Set(SPOTS.map(([p]) => p))].filter((pos) => players.filter((p) => p.position === pos).length < SPOTS.filter(([p]) => p === pos).length) : [];
  const list = [
    draft?.status === 'live' && { n: null, text: 'The draft is on right now', go: links.draft },
    win?.open && deals && { n: deals, text: `player${deals === 1 ? '' : 's'} to re-sign`, note: win.closes ? `${untilText(Date.parse(win.closes) - now)} left` : '', go: links.contracts },
    faOpen() && faRound() < faRounds() && { n: null, text: 'Free agency is open', note: `Round ${faRound() + 1} of ${faRounds()} is next`, go: links.myTab('fa') },
    offers && { n: offers, text: `trade offer${offers === 1 ? '' : 's'} waiting on you`, go: links.myTab('trades') },
    asks.length && { n: asks.length, text: `player${asks.length === 1 ? ' wants' : 's want'} out`, go: '#my-locker' },
    holes.length && { n: holes.length, text: `empty starting spot${holes.length === 1 ? '' : 's'}`, note: holes.join(', '), go: links.myTab('fa') },
  ].filter(Boolean);
  return (
    <section className="needs">
      <ul>
        {list.map((x) => <li key={x.text}><a href={x.go}>{x.n != null && <b>{x.n}</b>}<span>{x.text}</span>{x.note && <small>{x.note}</small>}</a></li>)}
        {!list.length && <li className="clear">Nothing needs you right now.</li>}
      </ul>
      {next && <p>Next up: <b>{next.label}</b> in {untilText(Date.parse(next.at) - now)}</p>}
    </section>
  );
}
