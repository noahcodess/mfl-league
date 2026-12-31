// The Commissioner's Desk → Coaches: one team's line. Who coaches it, whether he's online, and (when tapped) everything the commissioner can do about it.
import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import Menu from './Menu.jsx';
import { byNick } from './TeamPicker.jsx';
import { ago } from '../data/deskData.js';
import UsernameAsk from './UsernameAsk.jsx';
import { AskTeam } from './AskArt.jsx';
import { resetCoach, moveCoach, removeCoach, cancelInvite, renameCoach, renameInvite } from '../data/accounts.js';
import { letCoachGo } from '../data/coachMarket.js';
import { getTeam } from '../data/teams.js';
import { shortDate } from '../lib/format.js';

export default function CoachRow({ team, coach, account, invite, presence, taken, readOnly, canControl, onEdit, onInvite, onHire, onSecret, reload }) {
  const [open, setOpen] = useState(false), [to, setTo] = useState(''), [rename, setRename] = useState(false), a = account, done = (fn) => async () => { await fn(); await reload(); };
  const state = invite ? ['wait', 'Passcode not used yet'] : !a ? ['', team?.reserved ? 'Saved for a coach' : 'Bot'] : a.must_change_password ? ['wait', 'Hasn\'t logged in yet'] : presence?.online ? ['on', 'Online now'] : ['off', ago(presence?.lastSeen) ? `On ${ago(presence.lastSeen)}` : a.last_sign_in_at ? `Last login ${shortDate(a.last_sign_in_at)}` : 'Not on'];
  return (
    <li className={open ? 'open' : ''}>
      <button type="button" className="dk-coach" aria-expanded={open} onClick={() => setOpen(!open)}>
        {team ? <TeamBadge team={team} size="sm" /> : <i className="dk-noteam">?</i>}
        <span><b>{invite ? `Coach ${invite.coach_name}` : a ? `Coach ${a.display_name || coach?.name || a.username}` : team?.reserved ? 'No coach yet' : coach?.name ? `Coach ${coach.name}` : 'Bot coach'}</b><small>{team?.name || 'No team'}{a || invite?.username ? `, username ${(a || invite).username}` : ''}</small></span>
        <em className={state[0]}>{state[1]}</em>
      </button>
      {open && (
        <div className="dk-acts">
          {team && coach && <button type="button" className="ofc-btn" disabled={!canControl} onClick={onEdit}>Edit look and ratings</button>}
          {readOnly ? null : invite ? <><button type="button" className="ofc-btn" onClick={() => setRename(true)}>Change username</button><ConfirmButton className="ofc-btn" label="Cancel the passcode" title={`Cancel Coach ${invite.coach_name}'s passcode?`} yes="Cancel it" text="The passcode stops working right away. You can make a new one." tone="bad" no="Keep it" onConfirm={done(() => cancelInvite(invite.id))} /></>
            : !a ? <>
              <button type="button" className="ofc-main" onClick={onInvite}>Add a real coach here</button>
              {!team?.reserved && <button type="button" className="ofc-btn" onClick={onHire}>Hire a bot coach</button>}
              {!team?.reserved && <ConfirmButton className="ofc-btn dk-bad" label="Fire him" title={`Fire Coach ${coach?.name}?`} yes="Fire him" tone="bad" no="Keep him" text="He goes to coach free agency, and the team hires the best coach it can find." onConfirm={done(() => letCoachGo(team.id))} />}
            </> : (
              <>
                <ConfirmButton className="ofc-btn" label="Reset password" title={`Reset ${a.username}'s password?`} yes="Reset it" text="The old one stops working right away. You get a temporary one to send them." onConfirm={async () => { onSecret(await resetCoach(a.user_id)); await reload(); }} />
                <button type="button" className="ofc-btn" onClick={() => setRename(true)}>Change username</button>
                <Menu label="Move to another team" value={to} options={[{ value: '', label: 'Move to another team' }, ...byNick().filter((t) => t.id !== a.team_id).map((t) => ({ value: t.id, label: t.name, color: t.color, off: taken.has(t.id) }))]} onPick={setTo} />
                {to && <ConfirmButton className="ofc-main" label="Move coach" title={`Move ${a.username} to the ${getTeam(to)?.name}?`} yes="Move coach" art={<AskTeam team={getTeam(to)} />} text="They run that team from now on. The old team goes back to a bot." onConfirm={done(() => moveCoach(a.user_id, to))} />}
                <ConfirmButton className="ofc-btn dk-bad" label="Remove account" title={`Remove ${a.username}'s account for good?`} yes="Remove it" tone="bad" text="They can't log in anymore. The team stays, without a coach." onConfirm={done(() => removeCoach(a.user_id))} />
              </>
            )}
        </div>
      )}
      {rename && <UsernameAsk who={invite ? `Coach ${invite.coach_name}` : a.username} now={(a || invite).username} used={!!a} onClose={() => setRename(false)} onSave={async (u) => { await (a ? renameCoach(a.user_id, u) : renameInvite(invite.id, u)); await reload(); }} />}
    </li>
  );
}
