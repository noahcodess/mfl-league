import React from 'react';
import Modal from './Modal.jsx';
import AwardTags from './AwardTags.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import MoodTag from './MoodTag.jsx';
import PlayerMoney from './PlayerMoney.jsx';
import PlayerSkills from './PlayerSkills.jsx';
import Tabs from './Tabs.jsx';
import PastTeams from './PastTeams.jsx';
import TradeActions from './TradeActions.jsx';
import PlayerFlags from './PlayerFlags.jsx';
import MoraleBox from './MoraleBox.jsx';
import PlayerStats from './PlayerStats.jsx';
import DripTab from './DripTab.jsx';
import WatchButton from './WatchButton.jsx';
import PlayerStatusTags from './PlayerStatusTags.jsx';
import { contractOf, yearsLeft, contractLabel } from '../data/contracts.js';
import { POSITION_NAMES } from '../data/positions.js';
import { money, heightLabel } from '../lib/format.js';
import { flagFor } from '../lib/flags.js';
import { viewerTeam, viewerIsBoss } from '../data/viewer.js';
import { potentialLeft } from '../lib/potentialLeft.js';

// Full player card: who he is up top with his facts in one bar, then tabs for skills (what he is, every rating), stats & mood, drip (uniform and gear), contract & money,
// and past teams. Anyone can open anyone's card. Potential only shows to his own team, the commissioner and scouts; the Drip tab
// only to his own team and the commissioner. extra: buttons for this screen (free agency: scout, make an offer).
export default function PlayerModal({ player, team, canSeePotential, potential, traits, onClose, myTeamId, extra }) {
  if (!player) return null;
  const c = contractOf(player), gone = player.status === 'retired', drip = viewerIsBoss() || (player.teamId && viewerTeam() === player.teamId);
  return (
    <Modal onClose={onClose} className="pcard" style={{ '--team': team.color, '--team-accent': team.accent }}>
        <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
        <div className="pcard-head">
          <Headshot player={player} team={team} size={128} />
          <div>
            <div className="pcard-num">#{player.number ?? '-'} · {POSITION_NAMES[player.position] || player.position}</div>
            <h2>{player.name}</h2>
            <div className="pcard-team">{team.name} · {gone ? 'Retired' : player.depth === 'starter' ? 'Starter' : 'Backup'}</div>
            <PlayerStatusTags player={player} />
            <AwardTags player={player} />
            <StarRating value={player.stars} elite={player.elite} peak={player.peakStars} showNumber />
          </div>
        </div>
        <div className="pcard-grid bio">
          <div><span>Age</span><b>{player.age ?? '-'}</b></div>
          <div><span>Height</span><b>{heightLabel(player.height)}</b></div>
          <div><span>Weight</span><b>{player.weight ? `${player.weight} lbs` : '-'}</b></div>
          <div><span>Country</span><b>{flagFor(player.nationality || 'USA')} {player.nationality || 'USA'}</b></div>
          <div><span>Mood</span><b><MoodTag mood={player.mood} /></b></div>
          <div className={`pot${canSeePotential ? '' : ' locked'}`} title={canSeePotential ? '' : 'Scout him to unlock'}><span>Potential</span><b>{!canSeePotential ? '🔒 Hidden' : potential === undefined ? <span className="dim">Loading...</span> : potential === null ? <span className="dim">Not rated</span>
            : <><StarRating value={potential} elite={potential === 5} />{!potentialLeft(player, potential) && <small className="dim pot-reached"> ✓ Reached</small>}</>}</b></div>
        </div>
        {!gone && <div className="pcard-acts"><TradeActions player={player} myTeamId={myTeamId} onDone={onClose} /><WatchButton player={player} myTeamId={myTeamId} /></div>}
        {extra}
        <PlayerFlags player={player} />
        <Tabs look="line" tabs={[
          { key: 'skills', label: 'Skills', render: () => <PlayerSkills player={player} potential={canSeePotential ? potential : null} /> },
          ...(player.teamId ? [{ key: 'morale', label: 'Stats & mood', render: () => <><PlayerStats player={player} /><MoraleBox player={player} /></> }, ...(drip ? [{ key: 'drip', label: 'Drip', render: () => <DripTab player={player} /> }] : [])] : []),
          ...(gone ? [] : [{ key: 'contract', label: 'Contract', render: () => (
            <>
        <PlayerFlags player={player} contract />
        {c ? (
          <div className="pcard-grid">
            <div><span>Status</span><b className={yearsLeft(player) === 0 ? 'warn' : ''}>{contractLabel(player)}</b></div>
            <div><span>Runs</span><b>S{c.firstSeason}–S{c.lastSeason}</b></div>
            <div><span>Total</span><b>{money(c.total)}</b></div>
            <div className="hl"><span>Salary / year</span><b>{money(c.perYear)}</b></div>
          </div>
        ) : <p className="dim">No contract. {player.teamId ? 'He can be re-signed during the re-signing period.' : 'Free agent.'}</p>}
        <PlayerMoney player={player} potential={canSeePotential ? potential : null} insider={canSeePotential} traits={traits} />
        {!canSeePotential && <p className="pcard-note">Potential is only visible to this player's team. Scouting will reveal it.</p>}
        {player.notes.length > 0 && <ul className="pcard-flags">{player.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
            </>
          ) }]),
          { key: 'past', label: 'History', render: () => <PastTeams player={player} /> },
        ]} />
    </Modal>
  );
}
