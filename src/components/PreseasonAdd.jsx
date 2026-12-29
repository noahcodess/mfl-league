import React, { useState } from 'react';
import Menu from './Menu.jsx';
import { createPreseason } from '../data/games.js';
import { WINDOW_OPTIONS } from '../data/preseason.js';
import { getTeams } from '../data/teams.js';

// The commissioner's one line for adding a preseason game: who's visiting, who's home, and (both optional) the show and the kickoff.
const EMPTY = { home: '', away: '', win: '', at: '' };
export default function PreseasonAdd({ act }) {
  const [f, setF] = useState(EMPTY), [busy, setBusy] = useState(false), set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const teams = [...getTeams()].sort((a, b) => a.name.localeCompare(b.name)), list = (first, other) => [{ value: '', label: first }, ...teams.map((t) => ({ value: t.id, label: t.name, color: t.color, off: t.id === other }))];
  const add = async () => {
    setBusy(true);
    await act(async () => { await createPreseason(f.home, f.away, f.at ? new Date(f.at).toISOString() : null, f.win); setF((x) => ({ ...EMPTY, at: x.at })); });   // the day stays: most of them are on the same one
    setBusy(false);
  };
  return (
    <div className="pre-add">
      <Menu label="Away team" value={f.away} options={list('Away team', f.home)} onPick={set('away')} />
      <span>at</span>
      <Menu label="Home team" value={f.home} options={list('Home team', f.away)} onPick={set('home')} />
      <Menu label="Broadcast" value={f.win} options={WINDOW_OPTIONS} onPick={set('win')} />
      <input type="datetime-local" aria-label="Kickoff (optional)" value={f.at} onChange={(e) => set('at')(e.target.value)} />
      <button type="button" className="mt-go" disabled={!f.home || !f.away || busy} onClick={add}>{busy ? 'Adding...' : 'Add game'}</button>
    </div>
  );
}
