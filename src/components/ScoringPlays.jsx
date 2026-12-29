// How the points happened: the score by quarter, and every scoring play in order with the score after it.
import React from 'react';

const qName = (q) => (q > 4 ? (q === 5 ? 'OT' : `OT${q - 4}`) : `Q${q}`), clock = (c) => `${Math.floor(c / 60)}:${String(Math.round(c) % 60).padStart(2, '0')}`;

export function LineScore({ result: R, teams }) {
  const plays = R.scoring || [], n = Math.max(4, ...plays.map((x) => x.quarter)), qs = Array.from({ length: n }, (_, k) => k + 1);
  const by = (s, q) => plays.filter((x) => x.side === s && x.quarter === q).reduce((t, x) => t + x.pts, 0), won = R.home_score > R.away_score ? 'home' : 'away';
  return (
    <table className="lsc">
      <thead><tr><th />{qs.map((q) => <th key={q}>{q > 4 ? qName(q) : q}</th>)}<th>Total</th></tr></thead>
      <tbody>{['away', 'home'].map((s) => <tr key={s} className={s === won ? 'won' : ''}><th><img src={teams[s].logo} alt="" /><span>{teams[s].name}</span></th>{qs.map((q) => <td key={q}>{by(s, q)}</td>)}<td>{R[`${s}_score`]}</td></tr>)}</tbody>
    </table>
  );
}

export default function ScoringPlays({ result: R, teams }) {
  const at = { home: 0, away: 0 };
  const list = (R.scoring || []).map((x) => { at[x.side] += x.pts; return { ...x, away: at.away, home: at.home }; });
  if (!list.length) return <p className="mt-none">Nobody scored.</p>;
  return (
    <ol className="scp">
      {list.map((x, i) => (
        <li key={`${x.n}-${x.how}`} className={i && list[i - 1].quarter !== x.quarter ? 'newq' : ''} style={{ '--c': teams[x.side].color }}>
          <small>{qName(x.quarter)}{x.quarter > 4 ? '' : <br />}{x.quarter > 4 ? '' : clock(x.clock)}</small><img src={teams[x.side].logo} alt={teams[x.side].name} />
          <p>{x.text || x.how}</p><b>{x.away}<i>-</i>{x.home}</b>
        </li>
      ))}
    </ol>
  );
}
