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
import InterestMeter, { SIGN_LINE } from './InterestMeter.jsx';
import { getFaQuote, getFaBoard, makeFaOffer, withdrawFaOffer, faOpen, faRound, faRounds } from '../data/freeAgency.js';
import { getTeam } from '../data/teams.js';
import { PERSONALITIES, LEFT_HOW } from '../lib/personalities.js';

export const FA_JERSEY = { color: '#3a3f47', accent: '#9aa4b2' };

// Make (or change, or pull) an offer to one free agent: what he cares about, your offer and how much he likes it, and who else is bidding.
// He answers when the commissioner runs the next round.
export default function FaOfferModal({ player, myTeam, canOffer, potential, scouts, scouted, onClose, onChanged }) {
  const [quote, setQuote] = useState(null), [years, setYears] = useState(1), [perYear, setPerYear] = useState(50000), [role, setRole] = useState('backup');
  const [board, setBoard] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    getFaQuote(player.id).then((q) => {
      setQuote(q);
      if (q.mine) { setYears(q.mine.years); setPerYear(q.mine.per_year); setRole(q.mine.role); } else { setYears(q.years); setPerYear(snapMoney(q.ask)); setRole(player.stars >= 3 ? 'starter' : 'backup'); }
    }).catch((e) => setError(e.message));
    getFaBoard(player.id).then(setBoard).catch(() => setBoard([]));
  }, [player.id]);
  const act = async (fn, mine) => {
    setBusy(true); setError('');
    try { await fn(); setQuote((q) => ({ ...q, mine })); getFaBoard(player.id).then(setBoard).catch(() => {}); onChanged?.(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const need = quote?.need?.[role]?.[years - 1], live = need ? Math.min(100, Math.round((SIGN_LINE * perYear) / need)) : null, open = faOpen(), team = myTeam || FA_JERSEY, type = PERSONALITIES[quote?.type];
  const fan = quote?.type === 'hometown' && quote.favorite_team ? ` He grew up a ${getTeam(quote.favorite_team)?.nickname || quote.favorite_team} fan.` : '', ready = open && canOffer && quote && quote.grudge !== 0;
  const offer = () => (
    <>
      {type && <section className="sn-mind"><p><b>{type.label}.</b> {type.note}{fan}</p>{quote.grudge > 0 && quote.left_how && <p className="sn-dim">{LEFT_HOW[quote.left_how]}</p>}</section>}
      {quote?.grudge === 0 && <p className="sn-note bad">“{quote.grudge_line}” He won't sign with you this offseason.</p>}
      {!open && <p className="sn-note">You can make offers once free agency opens.</p>}
      {open && !canOffer && <p className="sn-note">Only a team's coach can make offers.</p>}
      {error && <p className="sn-note bad">{error}</p>}
      {ready && (
        <OfferForm quote={quote} years={years} setYears={setYears} perYear={perYear} setPerYear={setPerYear} role={role} setRole={setRole} canSend={!busy} busy={busy}
          onSend={() => act(() => makeFaOffer(player.id, years, perYear, role), { years, per_year: perYear, role })} sendLabel={quote.mine ? 'Update offer' : 'Make offer'}>
          {live != null && <InterestMeter big value={live} />}
        </OfferForm>
      )}
      {ready && quote.mine && <button type="button" className="sn-pull" disabled={busy} onClick={() => act(() => withdrawFaOffer(player.id), null)}>Pull my offer</button>}
      <BiddingBoard board={board} />
      {ready && <p className="sn-dim">He decides when round {Math.min(faRound() + 1, faRounds())} runs. You have {quote.offers_out} of {quote.offers_max ?? '?'} offers out.</p>}
    </>
  );
  return (
    <Modal onClose={onClose} className="sn" style={{ '--tc': team.color, '--ta': team.accent }}>
      <SignHead player={player} team={FA_JERSEY} potential={potential} onClose={onClose} />
      <Tabs look="line" tabs={[
        { key: 'offer', label: 'Offer', render: offer },
        { key: 'player', label: 'Skills', render: () => <>{myTeam?.id && <WatchButton player={player} myTeamId={myTeam.id} />}{scouts && <ScoutButton player={player} left={scouts.fa} scouted={scouted} known={potential != null} onScouted={() => onChanged?.()} />}<PlayerSkills player={player} potential={potential} /></> },
        { key: 'past', label: 'Past teams', render: () => <PastTeams player={player} /> },
      ]} />
    </Modal>
  );
}
