// First time here: put in the commissioner's one-time passcode (it checks itself once the last box is filled), then make a password. The username comes with the passcode.
import React, { useState } from 'react';
import CodeBoxes, { LETTERS } from './CodeBoxes.jsx';
import NewPassword from './NewPassword.jsx';
import { checkPasscode, joinLeague } from '../data/joinLeague.js';
import { signIn } from '../data/session.js';

export default function JoinLeagueForm({ invite, setInvite }) {
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const check = async (c = code) => { setBusy(true); setErr(''); try { setInvite(await checkPasscode(c)); } catch (x) { setErr(x.message); } setBusy(false); };
  if (!invite) {
    return (
      <form className="auth-form" onSubmit={(e) => { e.preventDefault(); if (code.length === LETTERS) check(); }}>
        <p className="auth-sub">Type in the passcode the commissioner sent you.</p>
        <CodeBoxes value={code} onChange={(c) => { setCode(c); setErr(''); }} onFull={check} bad={!!err} busy={busy} />
        {err && <p className="auth-err" role="alert">{err}</p>}
        <button className="auth-go" disabled={busy || code.length < LETTERS}>{busy ? 'Checking...' : 'Continue'}</button>
      </form>
    );
  }
  return (
    <>
      <div className="auth-user"><small>Your username</small><b>{invite.username}</b><p>Don't like it? The commissioner can change it for you.</p></div>
      <NewPassword username={invite.username} yes="Take over the team" busyText="Setting up your team..." onSave={async (pass) => { const r = await joinLeague(code, pass); await signIn(r.username, pass); }}>
        <p className="auth-keep"><b>Remember this password.</b> From now on, you log in with it on any device. The passcode won't work again.</p>
      </NewPassword>
    </>
  );
}
