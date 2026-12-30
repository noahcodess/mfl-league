// The Rulebook's list of every penalty: its name, who it's on, what it costs and how it works, in columns.
import React from 'react';
import { Marked } from './RuleSections.jsx';

const cost = (y) => (y === 'Spot' ? 'Spot foul' : y === 'Down' ? 'Loss of down' : `${y} yards`);

export default function PenaltyTable({ list, words }) {
  return (
    <div className="rb-pens" role="table">
      <div className="rb-pen head" role="row">{['Penalty', 'Cost', 'What happens'].map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
      {list.map((p) => (
        <div key={p.name} className="rb-pen" role="row">
          <span role="cell"><b><Marked text={p.name} words={words} /></b><small className={p.on === 'Defense' ? 'def' : ''}>{p.on}</small></span>
          <span role="cell" className="rb-cost">{cost(p.yards)}</span>
          <span role="cell"><Marked text={p.rule} words={words} /></span>
        </div>
      ))}
    </div>
  );
}
