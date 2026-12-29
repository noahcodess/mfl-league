// Live: the 12 weeks as one joined bar. Finished weeks get a check, the league's current week a dot, and the one you're looking at is filled in.
import React from 'react';

export default function WeekBar({ weeks, week, current, onGo }) {
  return (
    <ol className="wkb" aria-label="Weeks">
      {weeks.map((w) => {
        const done = w.games.length > 0 && w.games.every((g) => g.status === 'final'), live = w.games.some((g) => g.status === 'live'), on = w.week === week;
        return (
          <li key={w.week}>
            <button className={`${on ? 'on' : ''}${done ? ' done' : ''}${w.week === current ? ' now' : ''}${live ? ' live' : ''}`} aria-current={on ? 'true' : undefined} title={`Week ${w.week}${done ? ', final' : w.week === current ? ', this week' : ''}`} onClick={() => onGo(w.week)}>{w.week}</button>
          </li>
        );
      })}
    </ol>
  );
}
