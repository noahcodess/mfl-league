import React, { useState } from 'react';
import Menu from './Menu.jsx';
import { OfficePanel } from './OfficeKit.jsx';
import { byNick } from './TeamPicker.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import TeamBadge from './TeamBadge.jsx';
import PlayerEditor from './PlayerEditor.jsx';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';

// Commissioner's Desk → Players: search every player (name, team, position), tap one to edit anything about him.
export default function PlayerEditList({ canControl, reload }) {
  const [q, setQ] = useState('');
  const [team, setTeam] = useState('');
  const [open, setOpen] = useState(null);
  const words = q.trim().toLowerCase();
  const list = getAllPlayers()
    .filter((p) => (team === 'fa' ? !p.teamId : team ? p.teamId === team : true))
    .filter((p) => !words || p.name.toLowerCase().includes(words) || p.position.toLowerCase() === words)
    .sort((a, b) => (b.stars || 0) - (a.stars || 0) || a.name.localeCompare(b.name));
  return (
    <OfficePanel title="Players" note={`${list.length} players`}>
      <div className="pe-search">
        <input className="ofc-search" placeholder="Search a name, or a position like QB" value={q} onChange={(e) => setQ(e.target.value)} />
        <Menu label="Team" value={team} options={[{ value: '', label: 'Every team' }, { value: 'fa', label: 'Free agents' }, ...byNick().map((t) => ({ value: t.id, label: t.name, color: t.color }))]} onPick={setTeam} />
      </div>
      <ul className="pe-list">
        {list.slice(0, 80).map((p) => {
          const t = getTeam(p.teamId);
          return (
            <li key={p.id}>
              <button onClick={() => setOpen(p)}>
                <Headshot player={p} team={t} size={40} />
                <span className="pe-main"><b>{p.name}</b><small>{p.position} · Age {p.age ?? '-'} · #{p.number ?? '-'}</small></span>
                {t ? <TeamBadge team={t} size="sm" /> : <span className="dim">FA</span>}
                <StarRating value={p.stars} elite={p.elite} peak={p.peakStars} />
              </button>
            </li>
          );
        })}
      </ul>
      {list.length > 80 && <p className="dk-tip">These are the top 80. Search or pick a team to see the rest.</p>}
      {open && <PlayerEditor player={open} canControl={canControl} onClose={() => setOpen(null)} onSaved={reload} />}
    </OfficePanel>
  );
}
