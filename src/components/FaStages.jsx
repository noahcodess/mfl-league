import React from 'react';

// Free agency's three rounds as one joined bar, like the My Team tabs: rounds that are done say how many players signed (tap one to see
// them), the round that's on is wide and lit, and the ones to come say what changes.
const NEXT = ['', '10 bids, 9% off', 'No limit, 18% off'];
export default function FaStages({ market, picked, onPick }) {
  const { round, rounds, signed } = market;
  return (
    <ol className="fst" style={{ gridTemplateColumns: Array.from({ length: rounds }, (_, i) => (i === round ? 'minmax(0, 1.9fr)' : 'minmax(0, 1fr)')).join(' ') }}>
      {Array.from({ length: rounds }, (_, i) => {
        const n = signed.filter((s) => s.round === i + 1).length, name = <b>Round {i + 1}</b>;
        if (i < round) return <li key={i} className="done"><button type="button" aria-pressed={picked === i + 1} disabled={!onPick} onClick={() => onPick(i + 1)}>{name}<span>{n ? `${n} signed` : 'Nobody signed'}</span></button></li>;
        return <li key={i} className={i === round ? 'now' : ''}><div aria-current={i === round ? 'step' : undefined}>{name}<span>{i === round ? 'Bidding is open' : NEXT[i]}</span></div></li>;
      })}
    </ol>
  );
}
