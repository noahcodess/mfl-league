import React from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { AskPlayer } from './AskArt.jsx';
import { getTeam, leagueSetting } from '../data/teams.js';
import { plural } from '../lib/format.js';
import { dripChanges, requestDrip } from '../data/drip.js';

// The coach's "Send request" button for a drip change: checks it's exactly one change, then warns about the wait before sending.
export default function DripSend({ player, saved, draft, number, status, onSent, onError }) {
  const changes = dripChanges(saved, draft, player.number, number === '' ? null : number);
  const blocked = !status || status.pending || status.left > 0;
  if (changes.length > 1) return <span className="drip-too-many">One change at a time. You changed {changes.join(' and ')}.</span>;
  return (
    <ConfirmButton className="btn" label={changes.length ? `Send request (${changes[0]})` : 'Send request'} disabled={!changes.length || blocked || number === ''}
      title={`Send a ${changes[0]?.toLowerCase()} change for ${player.name}?`} yes="Send it"
      art={<AskPlayer player={player} team={getTeam(player.teamId)} />} text={['The commissioner has to accept it first.', `After that, ${player.name} can't change anything else for ${plural(Number(leagueSetting('drip_cooldown', 2)), 'week')}. In the offseason, each step counts as a week.`]}
      onConfirm={async () => { try { const r = await requestDrip(player.id, draft, Number(number)); onSent(r?.item || changes[0]); } catch (e) { onError(e.message); } }} />
  );
}
