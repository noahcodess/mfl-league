import React, { useEffect, useState } from 'react';
import TradeCard from './TradeCard.jsx';
import { useTrades } from '../data/trades.js';
import { useCoachedTeams } from '../data/coached.js';
import { tradesForHim } from '../data/deskData.js';

// Commissioner: every open trade in the league (veto, accept, or let a bot answer now) and the latest answers. compact: fewer old ones (the draft screens).
export default function CommishTrades({ canControl, compact }) {
  const [version, setVersion] = useState(0);
  const trades = useTrades('commish', version);
  const coached = useCoachedTeams();
  useEffect(() => {
    const t = setInterval(() => setVersion((v) => v + 1), 20000);
    return () => clearInterval(t);
  }, []);
  const pending = (trades || []).filter((t) => t.status === 'pending');
  const his = tradesForHim(trades, coached), rest = pending.filter((t) => !his.includes(t));
  const recent = (trades || []).filter((t) => t.status !== 'pending').slice(0, compact ? 3 : 10);
  return (
    <div className="ctrades">
      {!pending.length && <p className="ofc-none">No open trades.</p>}
      {[['Waiting on you', his], [his.length ? 'Waiting on the teams' : 'Open', rest]].map(([title, list]) => list.length > 0 && (
        <React.Fragment key={title}>
          <h3>{title} <span className="count">{list.length}</span></h3>
          {list.map((t) => <TradeCard key={t.id} trade={t} commish={canControl} coached={coached} onChange={() => setVersion((v) => v + 1)} />)}
        </React.Fragment>
      ))}
      {!!recent.length && <h3>Recently decided</h3>}
      {recent.map((t) => <TradeCard key={t.id} trade={t} coached={coached} />)}
    </div>
  );
}
