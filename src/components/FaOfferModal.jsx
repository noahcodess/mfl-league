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
import { getTeam } from '../data/teams.js';
import { PERSONALITIES } from '../lib/personalities.js';
import { bidFeel } from '../lib/bidFeel.js';

export const FA_JERSEY = { color: '#3a3f47', accent: '#9aa4b2' };

// Bid on one free agent: how much he likes your team and why, your money, and the board, where your row moves as you change the bid. Other
// teams can answer the moment you send it. He decides when the round ends, and some players wait for the next one. waits: he sat out the last round.
export default function FaOfferModal({ player, myTeam, canOffer, potential, scouts, scouted, waits, onClose, onChanged }) {
  const [quote, setQuote] = useState(null), [years, setYears] = useState(1), [perYear, setPerYear] = useState(50000), [why, setWhy] = useState(true);
  const [board, setBoard] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [up, setUp] = useState([]);   // up: teams that raised after the last bid
  const look = () => getFaBoard(player.id).then(setBoard).catch(() => setBoard((b) => b || []));
  useEffect(() => {
    getFaQuote(player.id).then((q) => {
      setQuote(q); setYears(q.mine?.years ?? q.years); setPerYear(q.mine?.per_year ?? snapMoney(q.need?.[q.years - 1] ?? q.ask)); setWhy(!q.mine);
    }).catch((e) => setError(e.message));
    look(); const t = setInterval(() => { if (!document.hidden) look(); }, 10000); return () => clearInterval(t);
  }, [player.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn, mine) => {
    setBusy(true); setError(''); setUp([]);
    try { const r = await fn(); setQuote((q) => ({ ...q, mine })); setWhy(!mine); setUp(r?.raised || []); getFaQuote(player.id).then((q) => setQuote({ ...q, mine: q.mine || mine })).catch(() => {}); look(); onChanged?.(); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const need = quote?.need?.[years - 1], round = faRound() + 1, over = round > faRounds(), open = faOpen() && !over, team = myTeam || FA_JERSEY, ready = open && canOffer && quote && quote.grudge !== 0, sent = quote?.mine;
  const same = sent && sent.years === years && sent.per_year === perYear, less = sent && !same && !(sent.years === years && perYear > sent.per_year), feel = need ? Math.round(bidFeel(perYear / need)) : 0, names = up.map((id) => getTeam(id)?.nickname || getTeam(id)?.name).filter(Boolean);
  const me = ready && need ? { team: myTeam.id, years, per_year: perYear, interest: feel, sent: !!same } : null;
  const offer = () => (
    <>
      {quote?.team != null && <TeamMeter value={quote.team} joining />}
      {quote && <SignReasons why={quote.why || []} want={PERSONALITIES[quote.type]} prices={ready ? quote.prices || [] : []} open={why} onToggle={() => setWhy(!why)} />}
      {quote?.grudge === 0 && <p className="sn-note bad">“{quote.grudge_line}” He won't sign with you this offseason.</p>}
      {!open && <p className="sn-note">{over ? 'All the rounds are done.' : 'Bidding starts when free agency opens.'}</p>}
      {open && !canOffer && <p className="sn-note">Only a team's coach can bid.</p>}
      {error && <p className="sn-note bad">{error}</p>}
      {names.length > 0 && <p className="sn-note up">The {names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]} raised.</p>}
      {ready && (
        <OfferForm quote={{ ...quote, ask: need ?? quote.ask }} years={years} setYears={setYears} perYear={perYear} setPerYear={setPerYear} canSend={!busy && !same} busy={busy}
          onSend={() => act(() => makeFaOffer(player.id, years, perYear), { years, per_year: perYear })} sendLabel={same ? 'Bid is in' : sent ? (less ? 'Change bid' : 'Raise bid') : 'Place bid'}>
          {need != null && <OfferMeter label="Interest in your bid" perYear={perYear} ask={need} />}
        </OfferForm>
      )}
      {ready && sent && <button type="button" className="sn-pull" disabled={busy} onClick={() => act(() => withdrawFaOffer(player.id), null)}>Pull my bid</button>}
      <BiddingBoard board={board} mine={me} hot={up} />
      {ready && <p className="sn-dim">{round < faRounds() ? (waits ? 'He waited out the last round for more money. ' : (quote.wait ?? 0) >= 0.3 ? 'He might wait for the next round unless somebody blows him away. ' : '') : 'This is the last round, so he picks today. '}He decides when round {round} ends. Raising is always fine. Lowering it or switching the years more than once annoys him.</p>}
    </>
  );
  return (
    <Modal onClose={onClose} className={`sn${sent ? ' tight' : ''}`} style={{ '--tc': team.color, '--ta': team.accent }}>
      <SignHead player={player} team={FA_JERSEY} potential={potential} onClose={onClose} />
      <Tabs look="line" tabs={[
        { key: 'offer', label: 'Bid', render: offer },
        { key: 'player', label: 'Skills', render: () => <>{myTeam?.id && <WatchButton player={player} myTeamId={myTeam.id} />}{scouts && <ScoutButton player={player} left={scouts.fa} scouted={scouted} known={potential != null} onScouted={() => onChanged?.()} />}<PlayerSkills player={player} potential={potential} /></> },
        { key: 'past', label: 'Past teams', render: () => <PastTeams player={player} /> },
      ]} />
    </Modal>
  );
}
