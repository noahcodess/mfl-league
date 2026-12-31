import React from 'react';
import Modal from './Modal.jsx';
import AwardTags from './AwardTags.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import MoodTag from './MoodTag.jsx';
import ContractTab from './ContractTab.jsx';
import PlayerSkills from './PlayerSkills.jsx';
import Tabs from './Tabs.jsx';
import PlayerHistory from './PlayerHistory.jsx';
import TradeActions from './TradeActions.jsx';
import PlayerFlags from './PlayerFlags.jsx';
import PlayerStats from './PlayerStats.jsx';
import DripTab from './DripTab.jsx';
import WatchButton from './WatchButton.jsx';
import PlayerStatusTags from './PlayerStatusTags.jsx';
import { POSITION_NAMES } from '../data/positions.js';
import { heightLabel } from '../lib/format.js';
import { flagFor } from '../lib/flags.js';
import { viewerTeam, viewerIsBoss } from '../data/viewer.js';
import { potentialLeft } from '../lib/potentialLeft.js';

// Full player card: who he is up top with his facts in one bar, then tabs for skills (what he is, every rating), stats, drip (uniform and gear), contract & mood,
// and past teams. Anyone can open anyone's card. Potential only shows to his own team, the commissioner and scouts; the Drip tab
// only to his own team and the commissioner. extra: buttons for this screen (free agency: scout, make an offer).
export default function PlayerModal({ player, team, canSeePotential, potential, traits, onClose, myTeamId, extra }) {
  if (!player) return null;
  const gone = player.status === 'retired', drip = viewerIsBoss() || (player.teamId && viewerTeam() === player.teamId);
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
          ...(player.teamId ? [{ key: 'stats', label: 'Stats', render: () => <PlayerStats player={player} /> }, ...(drip ? [{ key: 'drip', label: 'Drip', render: () => <DripTab player={player} /> }] : [])] : []),
          ...(gone ? [] : [{ key: 'contract', label: player.teamId ? 'Contract & mood' : 'Contract', render: () => <ContractTab player={player} potential={canSeePotential ? potential : null} insider={canSeePotential} traits={traits} onDone={onClose} /> }]),
          { key: 'past', label: 'History', render: () => <PlayerHistory player={player} /> },
        ]} />
    </Modal>
  );
}
