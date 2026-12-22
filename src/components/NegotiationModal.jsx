import React, { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import SignHead from './SignHead.jsx';
import InterestMeter, { SIGN_LINE } from './InterestMeter.jsx';
import OfferForm, { snapMoney as snap } from './OfferForm.jsx';
import { stayWord } from './ContractWatch.jsx';
import { getQuote, sendOffer } from '../data/negotiations.js';
import { ANGLES } from '../lib/personalities.js';
import { money, plural } from '../lib/format.js';

// Re-signing talks with one player: does he want to stay and why, what he wants this year, your offer, and his answers.
export default function NegotiationModal({ player, team, traits, negotiation, windowOpen, onClose, onChanged }) {
  const [quote, setQuote] = useState(null), [years, setYears] = useState(1), [perYear, setPerYear] = useState(50000), [role, setRole] = useState(player.depth === 'backup' ? 'backup' : 'starter');
  const [chat, setChat] = useState(negotiation?.history || []), [patience, setPatience] = useState(negotiation?.patience ?? null), [status, setStatus] = useState(negotiation?.status || 'open');
  const [counter, setCounter] = useState(negotiation?.status === 'open' ? negotiation?.counter : null), [busy, setBusy] = useState(false), [error, setError] = useState(''), end = useRef(null);
  useEffect(() => { getQuote(player.id).then((q) => { setQuote(q); setYears(q.years); setPerYear(snap(q.ask * 0.85)); }).catch((e) => setError(e.message)); }, [player.id]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [chat.length]);

  const offer = async (y = years, amount = perYear, r = role) => {
    setBusy(true); setError('');
    try {
      const res = await sendOffer(player.id, y, amount, r);
      setChat((c) => [...c, { years: y, per_year: amount, role: r, result: res.result, line: res.line }]); setPatience(res.patience); setCounter(res.counter || null);
      setStatus(res.result === 'accepted' ? 'agreed' : res.result === 'walked' ? 'walked' : 'open');
      getQuote(player.id).then(setQuote).catch(() => {});   // a lowball can raise his price
      onChanged?.();
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const done = status !== 'open', angle = ANGLES[quote?.angle], ask = quote?.asks?.[role]?.[years - 1] ?? quote?.ask, max = traits?.patience ?? 3, left = patience ?? max;
  const costs = quote ? [quote.winner > 0 && `your team keeps winning (+${quote.winner}%)`, quote.crowd > 0 && `you already pay a lot of stars (+${quote.crowd}%)`].filter(Boolean) : [];
  return (
    <Modal onClose={onClose} className="sn" style={{ '--tc': team.color, '--ta': team.accent }}>
      <SignHead player={player} team={team} onClose={onClose} />
      {quote && (
        <section className="sn-mind">
          {quote.stay != null && <h3>{stayWord(quote.stay)}</h3>}
          {quote.why?.length > 0 && <ul>{quote.why.map((w) => <li key={w.text} className={w.good ? 'good' : 'bad'}>{w.text}</li>)}</ul>}
          {angle && <p><b>{angle.label}.</b> {angle.note}</p>}
          {costs.length > 0 && <p className="sn-dim">He costs more because {costs.join(' and ')}.</p>}
        </section>
      )}
      {chat.length > 0 && (
        <div className="sn-chat">
          {chat.map((m, i) => <React.Fragment key={i}><p className="me">{plural(m.years, 'year')}, {money(m.per_year)} a year, {m.role}</p><p className={`him ${m.result}`}>{m.line}</p></React.Fragment>)}
          <span ref={end} />
        </div>
      )}
      {status === 'agreed' && <p className="sn-note good">You have a deal. The commissioner has to approve it.</p>}
      {status === 'walked' && <p className="sn-note bad">He's done talking. He'll be a free agent when the market opens.</p>}
      {!windowOpen && !done && <p className="sn-note">You can only talk while the re-signing window is open.</p>}
      {error && <p className="sn-note bad">{error}</p>}
      {counter && !done && <button type="button" className="sn-counter" disabled={busy || !windowOpen} onClick={() => offer(counter.years, counter.per_year, counter.role)}><span>Take his number</span><b>{money(counter.per_year)} a year, {plural(counter.years, 'year')}</b></button>}
      {!done && quote && (
        <OfferForm quote={{ ...quote, ask }} years={years} setYears={setYears} perYear={perYear} setPerYear={setPerYear} role={role} setRole={setRole} canSend={windowOpen && !busy} busy={busy} onSend={() => offer()} busyLabel="He's thinking...">
          <InterestMeter big value={Math.round((SIGN_LINE * perYear) / Math.max(1, ask))} line="His ask" word={perYear >= ask ? 'He\'d sign this' : perYear >= ask * 0.85 ? 'Close enough to talk' : perYear >= ask * 0.7 ? 'Too low' : 'Insulting'} />
          <p className="sn-patience" title="Every offer he turns down costs patience. At zero he walks.">Patience <span>{Array.from({ length: Math.max(max, left) }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}</span></p>
        </OfferForm>
      )}
    </Modal>
  );
}
