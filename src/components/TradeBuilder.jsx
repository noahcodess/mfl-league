import React, { useState } from 'react';
import Modal from './Modal.jsx';
import TeamBadge from './TeamBadge.jsx';
import TradeColumn from './TradeColumn.jsx';
import CapBar from './CapBar.jsx';
import { getTeams, getTeam, capLimit, leagueSetting } from '../data/teams.js';
import { teamCapUsed } from '../data/players.js';
import { capHitOf } from '../data/contracts.js';
import { teamAssets, proposeTrade, useTradeMarks } from '../data/trades.js';

const pay = (list) => list.reduce((s, x) => s + (x.position ? capHitOf(x) : 0), 0);
const heads = (list) => list.filter((x) => x.position).length;

// Build a trade: pick a team, tap a few things a side, check the cap and roster effect, add a note, send.
export default function TradeBuilder({ myTeamId, partnerId, withPlayer, onClose, onSent }) {
  const [partner, setPartner] = useState(partnerId || null);
  const [give, setGive] = useState([]);
  const [get, setGet] = useState(withPlayer ? [withPlayer] : []);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const marks = useTradeMarks(), MAX = Number(leagueSetting('trade_max_items', 5)), full = Number(leagueSetting('max_roster', 45));
  const me = getTeam(myTeamId);
  const them = partner ? getTeam(partner) : null;
  const toggle = (setter) => (x) => setter((list) => (list.some((c) => c.id === x.id) ? list.filter((c) => c.id !== x.id) : [...list, x]));

  if (!partner) {
    return (
      <Modal onClose={onClose} className="trade-modal">
        <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
        <h2>Who do you want to trade with?</h2>
        <div className="tpick-grid">
          {getTeams().filter((t) => t.id !== myTeamId).map((t) => (
            <button key={t.id} className="tpick" style={{ '--team': t.color }} onClick={() => setPartner(t.id)}><TeamBadge team={t} size="md" /><span>{t.name}</span></button>
          ))}
        </div>
      </Modal>
    );
  }
  const myCap = teamCapUsed(myTeamId) - pay(give) + pay(get);
  const theirCap = teamCapUsed(partner) - pay(get) + pay(give);
  const myRoster = teamAssets(myTeamId).players.length - heads(give) + heads(get);
  const theirRoster = teamAssets(partner).players.length - heads(get) + heads(give);
  const send = async () => {
    setBusy(true); setErr('');
    try { await proposeTrade(partner, give, get, note); onSent?.(); onClose(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Modal onClose={() => !busy && onClose()} className="trade-modal wide">
      <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
      <div className="tbanner" style={{ '--a': me?.color, '--b': them.color }}>
        <div className="tbanner-team"><TeamBadge team={me} size="lg" /><b>{me?.name}</b></div>
        <div className="tbanner-mid"><span>TRADE</span><i>⇄</i>{!partnerId && <button className="btn small ghost" onClick={() => { setPartner(null); setGet([]); }} title="Change team">🔄</button>}</div>
        <div className="tbanner-team"><TeamBadge team={them} size="lg" /><b>{them.name}</b></div>
      </div>
      {!marks.open && <p className="notice bad">Trading is closed right now. You can still build it, but it can't be sent.</p>}
      <div className="tcols">
        <TradeColumn title="You send" team={me} assets={teamAssets(myTeamId)} chosen={give} max={MAX} onToggle={toggle(setGive)} untouchables={marks.untouchables} block={marks.block} requests={marks.requests} />
        <div className="tswap">⇄</div>
        <TradeColumn title="You get" team={them} assets={teamAssets(partner)} chosen={get} max={MAX} onToggle={toggle(setGet)} untouchables={marks.untouchables} block={marks.block} requests={marks.requests} lockUntouchables />
      </div>
      <div className="timpact">
        <CapBar small used={myCap} limit={capLimit()} />
        <span className={myRoster > full ? 'bad' : ''} title="Your roster after">👥 <b>{myRoster}</b>/{full}</span>
        <span className={theirRoster > full ? 'bad' : ''} title="Their roster after">👥 <b>{theirRoster}</b>/{full}</span>
        <CapBar small used={theirCap} limit={capLimit()} />
      </div>
      <textarea className="tnote" maxLength={300} placeholder="Add a note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <p className="notice bad">{err}</p>}
      <div className="confirm-actions">
        <button className="btn ghost" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="btn send-trade" disabled={busy || !give.length || !get.length} onClick={send}>{busy ? 'Sending...' : `Send it to the ${them.name}`}</button>
      </div>
    </Modal>
  );
}
