import React, { useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import GameOdds from './GameOdds.jsx';
import Menu from './Menu.jsx';
import { OfficePanel } from './OfficeKit.jsx';
import { WINDOW_OPTIONS } from '../data/preseason.js';
import { useSeasonGames, setWeekOrder, setGameTime, setGameWindow, swapWeeks } from '../data/games.js';
import { currentSeason, currentWeek } from '../data/teams.js';
import { generateSeasonSchedule, bestGamesToPrimetime } from '../data/scheduleMaker.js';
const toInput = (iso) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

// Commissioner's Desk → Games → Regular season. Generate the 96 games (12 each: 7 conference, 5 other, 6 home),
// then shape each week: drag games into order, send the best matchups to prime time, pick each game's broadcast window
// (Thursday/Saturday/Sunday/Monday night or day games), set kickoff times, or swap whole weeks. Every game shows its rating and each team's chance to win.
export default function SeasonGames({ canControl }) {
  const season = currentSeason();
  const [version, setVersion] = useState(0);
  const [week, setWeek] = useState(Math.min(12, currentWeek() || 1));
  const [drag, setDrag] = useState(null);
  const [error, setError] = useState('');
  const all = useSeasonGames(season, version);
  const games = all && all.filter((g) => g.kind === 'regular');
  const refresh = () => setVersion((v) => v + 1);
  const act = async (fn) => { setError(''); try { await fn(); refresh(); } catch (e) { setError(e.message); } };
  const played = (games || []).some((g) => g.status !== 'scheduled');

  const generate = () => generateSeasonSchedule(season);
  // Best game of each week → Sunday night, next → Monday night, then Thursday and Saturday night; rivalries count as better.
  const bestFirst = () => act(() => bestGamesToPrimetime(season, games));

  if (!games) return <p className="ofc-none">Loading the schedule...</p>;
  if (!games.length) {
    return (
      <div className="ofc-now hot dk-now"><div>
        <h3>There's no Season {season} schedule yet</h3>
        <p>One click makes all 96 games: 12 for every team, 6 at home and 6 away, 7 of them inside its conference. Better teams play each other a bit more.</p></div>
        <div className="ofc-acts"><ConfirmButton className="ofc-main" label="Make the schedule" disabled={!canControl} title={`Make the Season ${season} schedule?`} yes="Make it"
          text="Every coach gets a notice. You can regenerate any time before a game is played." onConfirm={() => act(generate)} /></div>
        {error && <p className="ofc-err">{error}</p>}
      </div>
    );
  }
  const wk = games.filter((g) => g.week === week);
  const drop = (target) => {
    if (drag == null || drag === target) return;
    const ids = wk.map((g) => g.id);
    ids.splice(ids.indexOf(target), 0, ...ids.splice(ids.indexOf(drag), 1));
    setDrag(null);
    act(() => setWeekOrder(season, week, ids));
  };
  return (
    <OfficePanel title={`Week ${week}`} note={`${wk.filter((g) => g.status === 'final').length} of ${wk.length} played`}>
      <div className="dk-weeks" role="group" aria-label="Week">{Array.from({ length: 12 }, (_, i) => <button key={i} type="button" aria-label={`Week ${i + 1}`} aria-pressed={week === i + 1} className={`${week === i + 1 ? 'on' : ''}${currentWeek() === i + 1 ? ' now' : ''}`} onClick={() => setWeek(i + 1)}>{i + 1}</button>)}</div>
      <div className="dk-tools">
        <ConfirmButton className="ofc-btn" label="Best games to prime time" disabled={!canControl} title="Put the best games in prime time, every week?" yes="Do it" text="Each week's best game goes to Sunday night, the next one to Monday night, then Thursday and Saturday. It replaces the shows you picked by hand." onConfirm={bestFirst} />
        {week > 1 && <button type="button" className="ofc-btn" disabled={!canControl} onClick={() => act(() => swapWeeks(season, week, week - 1)).then(() => setWeek(week - 1))}>Swap with week {week - 1}</button>}
        {week < 12 && <button type="button" className="ofc-btn" disabled={!canControl} onClick={() => act(() => swapWeeks(season, week, week + 1)).then(() => setWeek(week + 1))}>Swap with week {week + 1}</button>}
        {!played && <ConfirmButton className="ofc-btn" label="Make a new schedule" disabled={!canControl} title="Throw this schedule out and make a new one?" tone="bad" yes="Make a new one" text="Every kickoff time and show you picked is lost." onConfirm={() => act(generate)} />}
      </div>
      {error && <p className="ofc-err">{error}</p>}
      <ol className="sg-list">
        {wk.map((g) => (
          <li key={g.id} draggable={canControl} onDragStart={() => setDrag(g.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(g.id)}
            className={`${drag === g.id ? 'dragging' : ''}${g.prime?.endsWith('night') ? ' prime' : ''}`}>
            <span className="sg-grip" title="Drag to reorder">⠿</span>
            <GameOdds game={g} />
            <span className="sg-controls">
              <Menu label="Broadcast" value={g.prime || ''} disabled={!canControl} options={WINDOW_OPTIONS} onPick={(v) => act(() => setGameWindow(g.id, v))} />
              <input type="datetime-local" aria-label="Kickoff" value={toInput(g.starts_at)} disabled={!canControl}
                onChange={(e) => act(() => setGameTime(g.id, e.target.value ? new Date(e.target.value).toISOString() : null))} />
            </span>
          </li>
        ))}
      </ol>
      <p className="dk-tip">Drag a game by its dots to change the order.</p>
    </OfficePanel>
  );
}
