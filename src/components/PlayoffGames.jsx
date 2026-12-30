import React, { useState } from 'react';
import GameOdds from './GameOdds.jsx';
import Menu from './Menu.jsx';
import { OfficePanel } from './OfficeKit.jsx';
import { useSeasonGames, setGameTime, setGameWindow, WINDOWS, PROGRAMS } from '../data/games.js';
import { currentSeason } from '../data/teams.js';
import { ROUNDS } from '../lib/playoffRounds.js';
const toInput = (iso) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

// Commissioner's Desk → Games → Playoffs: each playoff game's broadcast and kickoff time. Games start on a network
// picked at random (its main broadcast, with the network's logo). A Quarterfinal or Semifinal can be moved to another
// network or a show like Saturday Night (never Thursday Night). The Craft Bowl only takes a network, never the same one
// two seasons in a row (it's also set under Craft Bowls).
export default function PlayoffGames({ canControl }) {
  const [version, setVersion] = useState(0), [error, setError] = useState('');
  const all = useSeasonGames(currentSeason(), version);
  const act = async (fn) => { setError(''); try { await fn(); setVersion((v) => v + 1); } catch (e) { setError(e.message); } };
  if (!all) return <p className="ofc-none">Loading the playoffs...</p>;
  const rounds = ROUNDS.map((r) => ({ ...r, games: all.filter((g) => g.kind === r.kind) })).filter((r) => r.games.length);
  if (!rounds.length) return <OfficePanel title="Playoffs"><p className="ofc-none">No playoff games yet. The Quarterfinals are set when you start the playoffs, right after the award ceremony.</p></OfficePanel>;
  return (
    <div className="dk-stack">
      {error && <p className="ofc-err">{error}</p>}
      {rounds.map((r) => (
        <OfficePanel key={r.kind} title={r.name}>
          <ol className="sg-list">
            {r.games.map((g) => {
              const shows = r.kind === 'craft_bowl' ? [] : WINDOWS.filter(([k]) => k !== 'thu_night');
              return (
                <li key={g.id} className="prime">
                  <GameOdds game={g} />
                  <span className="sg-controls">
                    <Menu label="Broadcast" value={g.prime || ''} disabled={!canControl || g.status === 'final'} onPick={(v) => act(() => setGameWindow(g.id, v))}
                      options={[...(g.prime ? [] : [{ value: '', label: 'Pick a broadcast' }]), ...PROGRAMS.map(([k, , net]) => ({ value: k, label: net, note: 'Main game' })), ...shows.map(([k, label, net]) => ({ value: k, label, note: net || 'FOX or CBS' }))]} />
                    <input type="datetime-local" aria-label="Kickoff" value={toInput(g.starts_at)} disabled={!canControl || g.status === 'final'}
                      onChange={(e) => act(() => setGameTime(g.id, e.target.value ? new Date(e.target.value).toISOString() : null))} />
                  </span>
                </li>
              );
            })}
          </ol>
        </OfficePanel>
      ))}
    </div>
  );
}
