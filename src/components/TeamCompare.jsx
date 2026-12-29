// Two teams' game totals against each other: each row's numbers on the outside, and bars that meet in the middle so you see who won it.
import React from 'react';

const top = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`, rate = ([a, b]) => (b ? a / b : 0);
// [label, what shows, the number the bar uses, less is better]
const ROWS = [
  ['Total yards', (t) => t.yds], ['Passing yards', (t) => t.pyds], ['Rushing yards', (t) => t.ryds], ['First downs', (t) => t.fd], ['Plays of 20+ yards', (t) => t.big],
  ['3rd downs', (t) => t.third.join(' of '), (t) => rate(t.third)], ['4th downs', (t) => t.fourth.join(' of '), (t) => rate(t.fourth)],
  ['Turnovers', (t) => t.tov, null, true], ['Sacks allowed', (t) => t.sacked, null, true], ['Time with the ball', (t) => top(t.top), (t) => t.top],
];

export default function TeamCompare({ stats, teams }) {
  return (
    <div className="tcmp" style={{ '--ac': teams.away.color, '--hc': teams.home.color }}>
      <div className="tcmp-head"><span><img src={teams.away.logo} alt="" />{teams.away.name}</span><span>{teams.home.name}<img src={teams.home.logo} alt="" /></span></div>
      {ROWS.map(([label, show, num, less]) => {
        const f = num || show, a = f(stats.away), h = f(stats.home), sum = a + h || 1, lead = a === h ? '' : (a > h) !== !!less ? 'a' : 'h';
        return (
          <div key={label} className="tcmp-row">
            <b className={lead === 'a' ? 'up' : ''}>{show(stats.away)}</b><span>{label}</span><b className={lead === 'h' ? 'up' : ''}>{show(stats.home)}</b>
            <i><u style={{ width: `${(100 * a) / sum}%` }} /></i><i><u style={{ width: `${(100 * h) / sum}%` }} /></i>
          </div>
        );
      })}
    </div>
  );
}
