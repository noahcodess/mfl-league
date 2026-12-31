import React, { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import SignHead from './SignHead.jsx';
import OfferForm, { snapMoney } from './OfferForm.jsx';
import BiddingBoard from './BiddingBoard.jsx';
import PlayerSkills from './PlayerSkills.jsx';
import ScoutButton from './ScoutButton.jsx';
import WatchButton from './WatchButton.jsx';
import Tabs from './Tabs.jsx';
import PlayerHistory from './PlayerHistory.jsx';
import SignReasons from './SignReasons.jsx';
import { TeamMeter, OfferMeter } from './SignMeters.jsx';
import { getFaQuote, getFaBoard, makeFaOffer, withdrawFaOffer, faOpen, faRound, faRounds } from '../data/freeAgency.js';
import { getTeam } from '../data/teams.js';
import { PERSONALITIES } from '../lib/personalities.js';
import { bidFeel } from '../lib/bidFeel.js';
import { money } from '../lib/format.js';

export const FA_JERSEY = { color: '#3a3f47', accent: '#9aa4b2' };

// Bid on one free agent: how much he likes your team (the reasons are one tap away), your money, and the board, where your row moves as you change the bid. Other
// teams can answer the moment you send it. Late in a round a bid can only go up (quote.late), and in the last 10 minutes it has to take the lead (quote.lead). He decides when the round ends, and some players wait for the next one. waits: he sat out the last round.
export default function FaOfferModal({ player, myTeam, canOffer, potential, scouts, scouted, waits, onClose, onChanged }) {
  const [quote, setQuote] = useState(null), [years, setYears] = useState(1), [perYear, setPerYear] = useState(50000);
  const [board, setBoard] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [up, setUp] = useState([]);   // up: teams that raised after the last bid
  const look = () => { getFaBoard(player.id).then(setBoard).catch(() => setBoard((b) => b || [])); getFaQuote(player.id).then((q) => setQuote((was) => ({ ...q, mine: q.mine || was?.mine }))).catch(() => {}); };   // other teams move the price
  useEffect(() => {
    getFaQuote(player.id).then((q) => {
      setQuote(q); setYears(q.mine?.years ?? q.years); setPerYear(q.mine?.per_year ?? snapMoney(Math.max(q.lead?.[q.years - 1] || 0, q.need?.[q.years - 1] ?? q.ask)));
    }).catch((e) => setError(e.message));
    look(); const t = setInterval(() => { if (!document.hidden) look(); }, 10000); return () => clearInterval(t);
  }, [player.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn, mine) => {
    setBusy(true); setError(''); setUp([]);
    try { const r = await fn(); setQuote((q) => ({ ...q, mine })); setUp(r?.raised || []); getFaQuote(player.id).then((q) => setQuote({ ...q, mine: q.mine || mine })).catch(() => {}); look(); onChanged?.(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const need = quote?.need?.[years - 1], round = faRound() + 1, over = round > faRounds(), open = faOpen() && !over, team = myTeam || FA_JERSEY, ready = open && canOffer && quote && quote.grudge !== 0 && !quote.closed, sent = quote?.mine;
  const same = sent && sent.years === years && sent.per_year === perYear, less = sent && !same && !(sent.years === years && perYear > sent.per_year), feel = need ? Math.round(bidFeel(perYear / need)) : 0, names = up.map((id) => getTeam(id)?.nickname || getTeam(id)?.name).filter(Boolean);
  const ahead = board?.[0]?.mine, lead = ready && !ahead ? quote.lead?.[years - 1] : null, cant = (lead && perYear < lead) || (quote?.late && less);
  const me = ready && need ? { team: myTeam.id, years, per_year: perYear, interest: feel, sent: !!same } : null;
  const offer = () => (
    <>
      {quote?.team != null && <TeamMeter value={quote.team} joining />}
      {quote && quote.grudge !== 0 && <SignReasons why={quote.why || []} value={quote.team ?? 50} want={PERSONALITIES[quote.type]} prices={ready ? quote.prices || [] : []} ask={ready ? quote.need?.[quote.years - 1] : null} fair={quote.market} />}
      {quote?.grudge === 0 && <p className="sn-note bad">“{quote.grudge_line}” He won't sign with you this offseason.</p>}
      {!open && <p className="sn-note">{over ? 'All the rounds are done.' : 'Bidding starts when free agency opens.'}</p>}
      {open && !canOffer && <p className="sn-note">Only a team's coach can bid.</p>}
      {open && quote?.closed && <p className="sn-note">Bidding on him is closed. He's about to pick.</p>}
      {lead > 0 && perYear < lead && <p className="sn-note">The clock is almost out, so a bid has to take the lead. That takes {money(lead)} a year.</p>}
      {error && <p className="sn-note bad">{error}</p>}
      {names.length > 0 && <p className="sn-note up">The {names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]} raised.</p>}
      {ready && (
        <OfferForm quote={{ ...quote, ask: need ?? quote.ask }} beat={ahead ? null : quote.beat?.[years - 1]} years={years} setYears={setYears} perYear={perYear} setPerYear={setPerYear} canSend={!busy && !same && !cant} busy={busy}
          onSend={() => act(() => makeFaOffer(player.id, years, perYear), { years, per_year: perYear })} sendLabel={same ? 'Bid is in' : sent ? (less ? 'Change bid' : 'Raise bid') : 'Place bid'}>
          {need != null && <OfferMeter label="Interest in your bid" perYear={perYear} ask={need} />}
        </OfferForm>
      )}
      {ready && sent && !quote.late && <button type="button" className="sn-pull" disabled={busy} onClick={() => act(() => withdrawFaOffer(player.id), null)}>Pull my bid</button>}
      <BiddingBoard board={board} mine={me} hot={up} />
      {ready && <p className="sn-dim">{less ? (quote.late ? 'It\'s too late in the round to lower your bid.' : 'Lowering a bid or switching years more than once annoys him.') : quote.late ? 'A bid in the last 10 minutes gives everybody 10 more to answer.' : round === faRounds() ? 'Last round. He picks when it ends.' : waits || (quote.wait ?? 0) >= 0.3 ? `He might wait for round ${round + 1}.` : `He picks when round ${round} ends.`}</p>}
    </>
  );
  return (
    <Modal onClose={onClose} className={`sn${sent ? ' tight' : ''}`} style={{ '--tc': team.color, '--ta': team.accent }}>
      <SignHead player={player} team={FA_JERSEY} potential={potential} onClose={onClose} />
      <Tabs look="line" tabs={[
        { key: 'offer', label: 'Bid', render: offer },
        { key: 'player', label: 'Skills', render: () => <>{myTeam?.id && <WatchButton player={player} myTeamId={myTeam.id} />}{scouts && <ScoutButton player={player} left={scouts.fa} scouted={scouted} known={potential != null} onScouted={() => onChanged?.()} />}<PlayerSkills player={player} potential={potential} /></> },
        { key: 'past', label: 'History', render: () => <PlayerHistory player={player} /> },
      ]} />
    </Modal>
  );
}
