// The Commissioner's Desk → Coaches → Add a coach: type a name, tap a team, get the passcode to send. Teams that already have a coach (or a passcode waiting) can't be tapped.
import React, { useState } from 'react';
import { OfficePanel } from './OfficeKit.jsx';
import InviteModal from './InviteModal.jsx';
import { byNick } from './TeamPicker.jsx';
import { createInvite } from '../data/accounts.js';
import { getTeam } from '../data/teams.js';

export default function AddCoach({ taken, team, setTeam, onAdded }) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [invite, setInvite] = useState(null), clean = name.replace(/^\s*coach\s+/i, ''), ready = clean.trim().length >= 2 && team && !taken.has(team);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { setInvite(await createInvite(clean.trim(), team)); setName(''); setTeam(''); await onAdded(); } catch (x) { setError(x.message); }
    setBusy(false);
  };
  return (
    <OfficePanel title="Add a coach">
      <form className="dk-add" onSubmit={go}>
        <label><b>1. Name</b><span className="dk-name"><i>Coach</i><input id="dk-new-name" value={clean} maxLength={20} autoComplete="off" placeholder="First name or Discord name" onChange={(e) => setName(e.target.value)} /></span></label>
        <div><b>2. Team{team && <em>{getTeam(team)?.name}</em>}</b>
          <div className="dk-pick" role="group" aria-label="Team">{byNick().map((t) => <button key={t.id} type="button" title={taken.has(t.id) ? `${t.name} already has a coach` : t.name} aria-label={t.name} aria-pressed={team === t.id} className={team === t.id ? 'on' : ''} disabled={taken.has(t.id)} style={{ '--c': t.color }} onClick={() => setTeam(t.id)}><img src={t.logo} alt="" /></button>)}</div></div>
        <button className="ofc-main" disabled={busy || !ready}>{busy ? 'Making it...' : 'Get the passcode'}</button>
        <p className="dk-tip">3. Send them the passcode. They put it in once and make a password. You never see the password.</p>
        {error && <p className="ofc-err">{error}</p>}
      </form>
      <InviteModal key={invite?.code} invite={invite} onClose={() => setInvite(null)} onRenamed={onAdded} />
    </OfficePanel>
  );
}
