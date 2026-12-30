import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import Menu from './Menu.jsx';
import { byNick } from './TeamPicker.jsx';
import { useRivalries, addRivalry, removeRivalry } from '../data/games.js';
import { getTeam } from '../data/teams.js';

// Commissioner's Desk → Teams → Rivalries: who the big rivals are. Rivalries are never forced into the schedule;
// when rivals do meet, the game gets a ⚔️ tag and count as better matchups for prime time.
export default function RivalryList({ canControl }) {
  const [version, setVersion] = useState(0);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const rows = useRivalries(version);
  const act = async (fn) => { setError(''); try { await fn(); setVersion((v) => v + 1); } catch (e) { setError(e.message); } };
  const list = (first, other) => [{ value: '', label: first }, ...byNick().map((t) => ({ value: t.id, label: t.name, color: t.color, off: t.id === other }))];
  return (
    <section className="ofc-panel rivals">
      <header><h2>Rivalries</h2><span>{rows?.length || ''}</span></header>
      <div className="ofc-body">
      <p className="dk-tip">When rivals meet, the game gets a Rivalry badge and a better shot at prime time. It never changes who plays who.</p>
      <ul className="rival-list">
        {(rows || []).map((r) => {
          const x = getTeam(r.team_a); const y = getTeam(r.team_b);
          return (
            <li key={r.id}>
              {x && <TeamBadge team={x} size="sm" />}<b>{x?.name}</b><span className="vs">vs</span>{y && <TeamBadge team={y} size="sm" />}<b>{y?.name}</b>
              {r.name && <em>"{r.name}"</em>}
              {canControl && <ConfirmButton className="ofc-btn" label="Remove" title="Remove this rivalry?" tone="bad" yes="Remove" text="Their games won't get the Rivalry badge anymore." onConfirm={() => act(() => removeRivalry(r.id))} />}
            </li>
          );
        })}
      </ul>
      {canControl && (
        <div className="rival-add">
          <Menu label="Team" value={a} options={list('First team', b)} onPick={setA} />
          <span className="vs">vs</span>
          <Menu label="Rival" value={b} options={list('Second team', a)} onPick={setB} />
          <input placeholder="Nickname (optional)" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          <button type="button" className="ofc-main" disabled={!a || !b} onClick={() => act(async () => { await addRivalry(a, b, name); setA(''); setB(''); setName(''); })}>Add rivalry</button>
        </div>
      )}
      {error && <p className="ofc-err">{error}</p>}
      </div>
    </section>
  );
}
