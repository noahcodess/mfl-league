// After the commissioner makes a coach's passcode: the code (shown this once), what he has to do with it, and what the coach does next.
import React, { useState } from 'react';
import Modal from './Modal.jsx';
import CopyButton from './CopyButton.jsx';
import UsernameAsk from './UsernameAsk.jsx';
import { AskTeam } from './AskArt.jsx';
import { renameInvite } from '../data/accounts.js';
import { getTeam } from '../data/teams.js';
import { dayText } from '../lib/format.js';

const SITE = 'https://noahcodess.github.io/mfl-league/#login-join';
const letter = (v, team, till) => `Coach ${v.coach_name}, you're the new coach of the ${team?.name}!\n\n1. Go to ${SITE}\n2. Put in this passcode: ${v.code}\n3. Make a password. Your username is ${v.username}.\n\nThe passcode works once, until ${till} at 11:59 PM.`;

export default function InviteModal({ invite, onClose, onRenamed }) {
  const [name, setName] = useState(null), [edit, setEdit] = useState(false);
  if (!invite) return null;
  const v = { ...invite, username: name || invite.username }, team = getTeam(v.team_id), till = dayText(v.expires_at), done = () => { setName(null); onClose(); };
  return (
    <Modal className="ask inv" labelledBy="inv-title">
      <AskTeam team={team} line={`Coach ${v.coach_name}`} />
      <div className="ask-say">
        <h2 id="inv-title">Passcode for Coach {v.coach_name}</h2>
        <h3>What you have to do</h3>
        <p>Send this to Coach {v.coach_name} in a private message. That's it.</p>
        <div className="inv-code"><output>{v.code}</output><CopyButton text={v.code} label="Copy passcode" /></div>
        <CopyButton className="inv-all" text={letter(v, team, till)} label="Or copy a whole message with the steps in it" />
        <h3>What they have to do</h3>
        <ol>
          <li>Open the site, press <b>Log in</b>, then <b>First time here</b>.</li>
          <li>Put in the passcode. It works once.</li>
          <li>Make a password. Their username is <b>{v.username}</b>. <button type="button" className="inv-edit" onClick={() => setEdit(true)}>Change it</button></li>
        </ol>
        <p className="inv-till">It works until <b>{till} at 11:59 PM</b>. You won't see it again after you close this, but you can always make a new one.</p>
      </div>
      <div className="ask-bar"><button type="button" className="ask-yes" onClick={done}>Done</button></div>
      {edit && <UsernameAsk who={`Coach ${v.coach_name}`} now={v.username} onClose={() => setEdit(false)} onSave={async (u) => { setName(await renameInvite(v.id, u)); onRenamed?.(); }} />}
    </Modal>
  );
}
