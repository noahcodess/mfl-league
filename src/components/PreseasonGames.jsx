import React, { useState } from 'react';
import LiveWeekGames from './LiveWeekGames.jsx';
import PreseasonAdd from './PreseasonAdd.jsx';
import Menu from './Menu.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import { useSeasonGames, deletePreseason, setGameTime, setGameWindow } from '../data/games.js';
import { preseasonWeek } from '../data/liveSeason.js';
import { WINDOW_OPTIONS, PRESEASON_MAX } from '../data/preseason.js';
import { toInput } from '../data/schedule.js';
import { currentSeason } from '../data/teams.js';

// The preseason games, on the Live tab and in the Commissioner's Desk (Schedule, Preseason): the same tiles a week of the season gets, up to 10, and none of them
// count. The commissioner adds games here, and each one that hasn't been played gets its show, its kickoff time and Remove right on the tile. Tap a tile to play or sim it.
export default function PreseasonGames({ canControl, teamId }) {
  const [version, setVersion] = useState(0), [error, setError] = useState('');
  const all = useSeasonGames(currentSeason(), version);
  if (!all) return <p className="mt-none">Loading the games...</p>;
  const week = preseasonWeek(all), n = week.games.length;
  const act = async (fn) => { setError(''); try { await fn(); setVersion((v) => v + 1); } catch (e) { setError(e.message); } };
  const tools = (g) => canControl && g.status !== 'final' && (
    <div className="pre-tools" onClick={(e) => e.stopPropagation()}>
      <Menu label="Broadcast" value={g.window || ''} options={WINDOW_OPTIONS} onPick={(v) => act(() => setGameWindow(g.id, v))} />
      <input type="datetime-local" aria-label="Kickoff" value={g.startsAt ? toInput(g.startsAt) : ''} onChange={(e) => act(() => setGameTime(g.id, e.target.value ? new Date(e.target.value).toISOString() : null))} />
      <ConfirmButton className="mt-link" label="Remove" title="Remove this game?" tone="bad" yes="Remove it" text="It disappears from the Live tab." onConfirm={() => act(() => deletePreseason(g.id))} />
    </div>
  );
  return (
    <section className="mt-sec pre">
      <header><h2>Preseason games</h2><p>{n > 0 && <><b>{n}</b> of {PRESEASON_MAX}. </>}Nothing in them counts</p></header>
      {n ? <LiveWeekGames week={week} rec={{}} teamId={teamId} canControl={canControl} tools={tools} />
        : <p className="mt-none">{canControl ? 'No games yet. Add up to 10 below, or skip them: they\'re optional.' : 'The commissioner hasn\'t set any preseason games.'}</p>}
      {canControl && (n < PRESEASON_MAX ? <PreseasonAdd act={act} /> : <p className="mt-none">That's all {PRESEASON_MAX}. Remove one to add another.</p>)}
      {error && <p className="form-error">{error}</p>}
    </section>
  );
}
