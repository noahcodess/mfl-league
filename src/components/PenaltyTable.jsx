// The Rulebook's Penalties tab: the basics of how flags work, then every penalty in the game with who it's on and the yards.
import React from 'react';
import RuleSections from './RuleSections.jsx';
import { PENALTIES, PENALTY_BASICS } from '../lib/rulesPenalties.js';

export default function PenaltyTable({ query = '' }) {
  const q = query.trim().toLowerCase();
  const list = PENALTIES.filter((p) => !q || `${p.name} ${p.on} ${p.rule}`.toLowerCase().includes(q));
  return (
    <div>
      <RuleSections sections={[{ icon: '🚩', title: 'How Flags Work', rules: PENALTY_BASICS }]} query={query} />
      {list.length > 0 && (
        <section className="rb-sec">
          <h2><span aria-hidden="true">📋</span> 2. Every Penalty</h2>
          <div className="rb-pens">
            {list.map((p) => (
              <article key={p.name} className="rb-pen">
                <header><b>{p.name}</b><span className={`rb-on ${p.on === 'Defense' ? 'def' : 'off'}`}>{p.on}</span><span className="rb-yds">{p.yards === 'Spot' ? 'Spot foul' : p.yards === 'Down' ? 'Loss of down' : `${p.yards} yards`}</span></header>
                <p>{p.rule}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
