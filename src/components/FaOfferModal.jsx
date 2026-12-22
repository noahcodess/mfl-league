import React, { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import SignHead from './SignHead.jsx';
import OfferForm, { snapMoney } from './OfferForm.jsx';
import BiddingBoard from './BiddingBoard.jsx';
import PlayerSkills from './PlayerSkills.jsx';
import ScoutButton from './ScoutButton.jsx';
import WatchButton from './WatchButton.jsx';
import Tabs from './Tabs.jsx';
import PastTeams from './PastTeams.jsx';
import SignReasons from './SignReasons.jsx';
import { TeamMeter, OfferMeter } from './SignMeters.jsx';
import { getFaQuote, getFaBoard, makeFaOffer, withdrawFaOffer, faOpen, faRound, faRounds } from '../data/freeAgency.js';
import { PERSONALITIES } from '../lib/personalities.js';

export const FA_JERSEY = { color: '#3a3f47', accent: '#9aa4b2' };

// Make (or change, or pull) an offer to one free agent: how much he likes your team and why, your offer and how much he likes it, and who else is bidding.
// He answers when the commissioner runs the next round.
export default function FaOfferModal({ player, myTeam, canOffer, potential, scouts, scouted, onClose, onChanged }) {
  const [quote, setQuote] = useState(null), [years, setYears] = useState(1), [perYear, setPerYear] = useState(50000), [why, setWhy] = useState(true);
  const [board, setBoard] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    getFaQuote(player.id).then((q) => {
      setQuote(q); setYears(q.mine?.years ?? q.years); setPerYear(q.mine?.per_year ?? snapMoney(q.need?.[q.years - 1] ?? q.ask)); setWhy(!q.mine);
    }).catch((e) => setError(e.message));
    getFaBoard(player.id).then(setBoard).catch(() => setBoard([]));
  }, [player.id]);
  const act = async (fn, mine) => {
    setBusy(true); setError('');
    try { await fn(); setQuote((q) => ({ ...q, mine })); setWhy(!mine); getFaQuote(player.id).then(setQuote).catch(() => {}); getFaBoard(player.id).then(setBoard).catch(() => {}); onChanged?.(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const need = quote?.need?.[years - 1], open = faOpen(), team = myTeam || FA_JERSEY, ready = open && canOffer && quote && quote.grudge !== 0;
  const offer = () => (
    <>
      {quote?.team != null && <TeamMeter value={quote.team} joining />}
      {quote && <SignReasons why={quote.why || []} want={PERSONALITIES[quote.type]} prices={ready ? quote.prices || [] : []} open={why} onToggle={() => setWhy(!why)} />}
      {quote?.grudge === 0 && <p className="sn-note bad">“{quote.grudge_line}” He won't sign with you this offseason.</p>}
      {!open && <p className="sn-note">You can make offers once free agency opens.</p>}
      {open && !canOffer && <p className="sn-note">Only a team's coach can make offers.</p>}
      {error && <p className="sn-note bad">{error}</p>}
      {ready && (
        <OfferForm quote={{ ...quote, ask: need ?? quote.ask }} years={years} setYears={setYears} perYear={perYear} setPerYear={setPerYear} canSend={!busy} busy={busy}
          onSend={() => act(() => makeFaOffer(player.id, years, perYear), { years, per_year: perYear })} sendLabel={quote.mine ? 'Update offer' : 'Make offer'}>
          {need != null && <OfferMeter perYear={perYear} ask={need} />}
        </OfferForm>
      )}
      {ready && quote.mine && <button type="button" className="sn-pull" disabled={busy} onClick={() => act(() => withdrawFaOffer(player.id), null)}>Pull my offer</button>}
      <BiddingBoard board={board} />
      {ready && <p className="sn-dim">He decides when round {Math.min(faRound() + 1, faRounds())} runs. You have {quote.offers_out} of {quote.offers_max ?? '?'} offers out. Changing an offer more than once makes him want more.</p>}
    </>
  );
  return (
    <Modal onClose={onClose} className={`sn${quote?.mine ? ' tight' : ''}`} style={{ '--tc': team.color, '--ta': team.accent }}>
      <SignHead player={player} team={FA_JERSEY} potential={potential} onClose={onClose} />
      <Tabs look="line" tabs={[
        { key: 'offer', label: 'Offer', render: offer },
        { key: 'player', label: 'Skills', render: () => <>{myTeam?.id && <WatchButton player={player} myTeamId={myTeam.id} />}{scouts && <ScoutButton player={player} left={scouts.fa} scouted={scouted} known={potential != null} onScouted={() => onChanged?.()} />}<PlayerSkills player={player} potential={potential} /></> },
        { key: 'past', label: 'Past teams', render: () => <PastTeams player={player} /> },
      ]} />
    </Modal>
  );
}
