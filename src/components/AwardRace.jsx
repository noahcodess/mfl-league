// The award race. In season (through the week picked in Desk → Awards): the top 3 of every award in order. After that week it hides the names until the
// ceremony is over, then shows the winners with the other finalists. In the offseason: last season's. short: just the big four (Overview).
import React from 'react';
import Headshot from './Headshot.jsx';
import { AWARDS } from '../lib/awardRank.js';
import { useAwardRace } from '../data/awards.js';
import { useCeremony } from '../data/ceremony.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { openPlayerCard } from '../lib/playerCard.js';
import { links } from '../lib/router.js';

const BIG = ['mvp', 'opoy', 'dpoy', 'oroy'];

function Award({ a, list, race }) {
  const [top, ...rest] = list.slice(0, 3), p = a.kind === 'player' && getAllPlayers().find((x) => x.id === top.id), t = getTeam(top.team);
  return (
    <li className="awr" style={{ '--c': t?.color || '#4a3a1c' }}>
      <header><i>{a.icon}</i><b>{a.name}</b></header>
      <button disabled={!p} onClick={() => openPlayerCard(p)}>{p ? <Headshot player={p} team={t} size={64} /> : t ? <img className="awr-logo" src={t.logo} alt="" /> : null}<span><small>{race ? 'Leading the race' : 'Winner'}</small><b>{top.name}</b><span>{(top.line || top.pos || '').split(' · ').join(', ')}</span></span></button>
      {rest.length > 0 && <ol start={2}>{rest.map((r) => <li key={r.id}>{r.team && <img src={getTeam(r.team)?.logo} alt="" />}<span>{r.name}</span><small>{a.kind === 'player' ? r.pos : ''}</small></li>)}</ol>}
    </li>
  );
}

export default function AwardRace({ short = false }) {
  const cer = useCeremony(currentSeason()), v = useAwardRace(cer); if (!v) return null;
  const race = v.mode === 'race', shown = AWARDS.filter((a) => v.lists[a.key]?.length && (!short || BIG.includes(a.key)));
  if (v.mode !== 'hidden' && !shown.length) return null;
  return (
    <section className="mt-sec">
      <header><h2>🏅 {v.mode === 'winners' ? `Season ${v.season} awards` : 'Award race'}</h2>{short && v.mode !== 'hidden' ? <a className="mt-link see" href={links.leagueTab('stats')}>Every award</a> : <p>{race ? 'If the season ended today' : v.mode === 'winners' ? 'Winners and finalists' : ''}</p>}</header>
      {v.mode === 'hidden' ? <p className="awr-shut">🔒 The finalists are locked in. The winners come out at the award ceremony.</p>
        : <ul className="awrs">{shown.map((a) => <Award key={a.key} a={a} list={v.lists[a.key]} race={race} />)}</ul>}
    </section>
  );
}
