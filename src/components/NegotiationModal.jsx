import React, { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import SignHead from './SignHead.jsx';
import SignReasons from './SignReasons.jsx';
import SignTalk from './SignTalk.jsx';
import OfferForm, { snapMoney as snap } from './OfferForm.jsx';
import { TeamMeter, OfferMeter } from './SignMeters.jsx';
import { getQuote, sendOffer } from '../data/negotiations.js';
import { ANGLES } from '../lib/personalities.js';
import { money, plural } from '../lib/format.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Re-signing talks with one player: how he feels about the team (the reasons are one tap away), what he says, and your offer. Once talks start the screen tightens up around the conversation.
export default function NegotiationModal({ player, team, negotiation, windowOpen, onClose, onChanged }) {
  const [quote, setQuote] = useState(null), [years, setYears] = useState(1), [perYear, setPerYear] = useState(50000), [chat, setChat] = useState(negotiation?.history || []);
  const [status, setStatus] = useState(negotiation?.status || 'open'), [counter, setCounter] = useState(negotiation?.status === 'open' ? negotiation?.counter : null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { getQuote(player.id).then((q) => { setQuote(q); setYears(q.years); setPerYear(snap(q.ask * 0.85)); }).catch((e) => setError(e.message)); }, [player.id]);

  const offer = async (y = years, amount = perYear) => {
    setBusy(true); setError('');
    try {
      const [res] = await Promise.all([sendOffer(player.id, y, amount), wait(900)]);   // long enough to see him think
      setChat((c) => [...c, { years: y, per_year: amount, result: res.result, line: res.line }]); setCounter(res.counter || null);
      setQuote((q) => ({ ...q, team: res.team ?? q.team, patience: res.patience }));
      setStatus(res.result === 'accepted' ? 'agreed' : res.result === 'walked' ? 'walked' : 'open');
      getQuote(player.id).then(setQuote).catch(() => {});   // every miss raises his price
      onChanged?.();
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const done = status !== 'open', his = quote?.asks?.[years - 1] ?? quote?.ask, ask = counter?.years === years ? Math.min(his, counter.per_year) : his;   // he always honors his own number
  return (
    <Modal onClose={onClose} className={`sn${chat.length || busy ? ' tight' : ''}`} style={{ '--tc': team.color, '--ta': team.accent }}>
      <SignHead player={player} team={team} onClose={onClose} />
      {quote && <TeamMeter value={status === 'walked' ? 0 : quote.team} left={done ? null : quote.patience} max={quote.patience_max} />}
      {quote && !done && <SignReasons why={quote.patience < (quote.patience_max ?? 0) ? [{ text: 'Tired of low offers', good: false }, ...(quote.why || [])] : quote.why} value={quote.team} want={ANGLES[quote.angle]} prices={quote.prices} ask={quote.ask} fair={quote.market} rule={quote.patience === 1 ? null : quote.patience > 2 && quote.patience === quote.patience_max ? `He walks away after ${quote.patience} bad offers. A really low one counts as two.` : 'A really low offer counts as two bad ones.'} />}
      {quote && <SignTalk chat={chat} opening={quote.open_line} busy={busy} />}
      {status === 'agreed' && <p className="sn-note good">You have a deal. The commissioner has to approve it.</p>}
      {status === 'walked' && <p className="sn-note bad">He's done talking. He'll be a free agent when the market opens.</p>}
      {!windowOpen && !done && <p className="sn-note">You can only talk while the re-signing window is open.</p>}
      {error && <p className="sn-note bad">{error}</p>}
      {counter && !done && !busy && <button type="button" className="sn-counter" disabled={!windowOpen} onClick={() => { setYears(counter.years); setPerYear(counter.per_year); offer(counter.years, counter.per_year); }}><span>Take his number</span><b>{money(counter.per_year)} a year, {plural(counter.years, 'year')}</b></button>}
      {!done && quote && (
        <OfferForm quote={{ ...quote, ask }} years={years} setYears={setYears} perYear={perYear} setPerYear={setPerYear} canSend={windowOpen && !busy} busy={busy} onSend={() => offer()} busyLabel="He's thinking...">
          <OfferMeter perYear={perYear} ask={ask} />
        </OfferForm>
      )}
    </Modal>
  );
}
