import React, { useState } from 'react';
import Modal from './Modal.jsx';
import StarRating from './StarRating.jsx';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';
import { drafteeUrl } from '../lib/drafteeSprite.js';

// "Draft him?" with the player already in your team's cap. The pick goes to the commissioner to accept.
export default function DraftConfirm({ player, slot, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const team = getTeam(slot.team_id);
  const go = async () => {
    setBusy(true); setErr('');
    try { await onConfirm(player); onClose(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Modal onClose={() => !busy && onClose()} className="dconf" style={{ '--tc': team?.color, '--ta': team?.accent }}>
      <span className="dconf-art"><img src={drafteeUrl(player, team, 'stand', { cap: true })} alt="" width="128" height="224" /></span>
      <div>
        <p>Round {slot.round}, pick {slot.slot}</p>
        <h2>Draft {player.name}?</h2>
        <p>{POSITION_NAMES[player.position] || player.position}, {player.college}</p>
        <StarRating value={player.stars} />
        <p className="dconf-note">It goes to the commissioner. Once he accepts it, you can't take it back.</p>
        {err && <p className="notice bad">{err}</p>}
        <span className="dconf-btns"><button type="button" className="doff-btn" disabled={busy} onClick={onClose}>Not yet</button><button type="button" className="mt-go" disabled={busy} onClick={go}>{busy ? 'Sending...' : 'Draft him'}</button></span>
      </div>
    </Modal>
  );
}
