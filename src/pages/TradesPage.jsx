import React, { useEffect, useState } from 'react';
import Switch from '../components/Switch.jsx';
import TradeCard from '../components/TradeCard.jsx';
import TradeAsset from '../components/TradeAsset.jsx';
import TeamBadge from '../components/TeamBadge.jsx';
import CommishTrades from '../components/CommishTrades.jsx';
import { useTrades, useTradeMarks, openTradeBuilder, toggleUntouchable, toggleTradeBlock } from '../data/trades.js';
import { useCoachedTeams } from '../data/coached.js';
import { store } from '../data/store.js';
import { getTeam } from '../data/teams.js';

// Trade center: offers to you, your offers, the league's trade block, done deals, and your untouchables and block.
export default function TradesPage({ viewer, canControl }) {
  const myTeam = viewer?.role === 'coach' ? viewer.team_id : null;
  const [version, setVersion] = useState(0), [view, setView] = useState(null);
  const trades = useTrades(`${viewer?.user_id}-${myTeam}`, version);
  const marks = useTradeMarks(version);
  const coached = useCoachedTeams();
  useEffect(() => {
    const on = () => setVersion((v) => v + 1);
    window.addEventListener('mfl-trade-sent', on);
    return () => window.removeEventListener('mfl-trade-sent', on);
  }, []);
  const bump = () => setVersion((v) => v + 1);
  const all = trades || [];
  const byId = Object.fromEntries(store.league.players.map((p) => [p.id, p]));
  const blockPlayers = [...marks.block.keys()].map((id) => byId[id]).filter(Boolean).sort((a, b) => b.stars - a.stars);
  const mine = (set) => [...set.keys()].map((id) => byId[id]).filter((p) => p && p.teamId === myTeam);
  const list = (rows, empty) => (rows.length ? rows.map((t) => <TradeCard key={t.id} trade={t} myTeamId={myTeam} coached={coached} onChange={bump} />) : <p className="mt-none">{empty}</p>);

  const views = [...(myTeam ? [['in', 'For you', all.filter((t) => t.to === myTeam && t.status === 'pending').length], ['out', 'Sent', all.filter((t) => t.from === myTeam && t.status === 'pending').length]] : []), ['block', 'Trade block', blockPlayers.length], ['done', 'Done', all.filter((t) => t.status === 'accepted').length], ...(canControl ? [['commish', 'Commissioner', null]] : [])];
  const on = views.some(([k]) => k === view) ? view : views[0][0], marked = (list, undo) => <ul className="mt-list flat">{list.map((p) => <li key={p.id}><TradeAsset item={p} /><button type="button" className="mt-link" onClick={async () => { await undo(p.id); bump(); }}>Remove</button></li>)}</ul>;
  return (
    <div className="mt trades-page">
      <section className="mt-sec">
        <header><h2>Trades</h2><p>{marks.open ? 'Trading is open' : 'Trading is closed right now'}</p>{myTeam && marks.open && <button type="button" className="mt-go" onClick={() => openTradeBuilder({})}>Start a trade</button>}</header>
        <Switch label="Trades" value={on} onChange={setView} options={views} />
        {on === 'in' && list(all.filter((t) => t.to === myTeam), 'Nobody has offered you a trade yet.')}
        {on === 'out' && list(all.filter((t) => t.from === myTeam), 'You haven\'t offered a trade yet.')}
        {on === 'done' && list(all.filter((t) => t.status === 'accepted'), 'No trades have gone through yet.')}
        {on === 'commish' && <CommishTrades canControl={canControl} />}
        {on === 'block' && (blockPlayers.length ? (
          <ul className="mt-list flat">{blockPlayers.map((p) => <li key={p.id}><TeamBadge team={getTeam(p.teamId)} size="sm" /><TradeAsset item={p} />{myTeam && p.teamId !== myTeam && <button type="button" className="mt-link" onClick={() => openTradeBuilder({ teamId: p.teamId, player: p })}>Make an offer</button>}</li>)}</ul>
        ) : <p className="mt-none">Nobody is on the block right now.</p>)}
      </section>
      {myTeam && (
        <section className="mt-sec">
          <header><h2>Untouchable</h2><p title="Other teams can't ask for these players. Set them from a player's card.">{mine(marks.untouchables).length} of 2 used</p></header>
          {mine(marks.untouchables).length ? marked(mine(marks.untouchables), toggleUntouchable) : <p className="mt-none">Open a player's card to protect him from trade offers.</p>}
          {mine(marks.block).length > 0 && <><header><h2>On your block</h2></header>{marked(mine(marks.block), toggleTradeBlock)}</>}
        </section>
      )}
    </div>
  );
}
