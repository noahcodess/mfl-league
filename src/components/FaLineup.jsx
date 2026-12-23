import React, { useEffect, useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import { uniformUrl } from '../lib/uniformDraw.js';
import { looksFor } from '../lib/portraitLooks.js';
import { helmetDesign } from '../data/drip.js';
import { homeKit } from '../data/jerseys.js';
import { getFreeAgents } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { faPlayer } from '../data/faMarket.js';
import { plural } from '../lib/format.js';

const GRAY = { helmet: '#59606c', mask: '#a3aab5', stripe: '#c4cad3', jersey: '#6c7481', numbers: '#f1f3f6', trim: '#c4cad3', pants: '#3b414b', socks: '#59606c' };

// The five biggest names on the market standing in gray jerseys with no number, with the logo of whoever leads the bidding over each one. Once free agency
// is over it's the five biggest signings in their new uniforms.
export default function FaLineup({ market, onOpen }) {
  const [kits, setKits] = useState({});
  const five = market.over ? market.signed.filter((s) => !s.pending).map((s) => ({ p: faPlayer(s.id), team: getTeam(s.team) })).filter((x) => x.p && x.team).sort((a, b) => b.p.stars - a.p.stars).slice(0, 5)
    : getFreeAgents().sort((a, b) => b.stars - a.stars || (market.bids[b.id]?.length || 0) - (market.bids[a.id]?.length || 0) || a.name.localeCompare(b.name)).slice(0, 5).map((p) => ({ p, bids: market.bids[p.id] || [] }));
  const need = market.over ? five.map((x) => x.team.id).join() : '';
  useEffect(() => {
    let live = true; if (!need) return undefined;
    Promise.all(need.split(',').map(async (id) => [id, await homeKit(getTeam(id)).catch(() => null)])).then((list) => { if (live) setKits(Object.fromEntries(list)); });
    return () => { live = false; };
  }, [need]);
  return (
    <ul className="fline">
      {five.map(({ p, team, bids }, i) => {
        const lead = team || getTeam(bids[0]?.team), kit = (team && kits[team.id]) || GRAY;
        return (
          <li key={p.id} style={{ '--i': i }}>
            <button type="button" onClick={() => onOpen(p)} title={team ? `${p.name} signed with the ${team.name}` : `${p.name}, ${bids.length ? plural(bids.length, 'team') : 'no teams'} bidding`}>
              <span className={`fline-tag${lead ? '' : ' none'}`}>{lead && <TeamBadge team={lead} size="sm" />}{!team && <b>{bids.length || '0'}</b>}</span>
              <img src={uniformUrl(kit, looksFor(p), team ? p.number : null, { design: team ? helmetDesign(team) : 'stripe' })} alt="" width="96" height="168" />
              <span className="fline-name"><b>{p.name.split(' ').slice(1).join(' ') || p.name}</b><small>{p.position}</small></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
