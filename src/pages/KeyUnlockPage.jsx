// Every commissioner login after setup: his password got him here, and his key unlocks the Desk for 12 hours.
import React, { useState } from 'react';
import AuthCard from '../components/AuthCard.jsx';
import PasswordField from '../components/PasswordField.jsx';
import { unlock } from '../data/commish.js';
import { signOut } from '../data/session.js';
import { cleanKey } from '../lib/makeKey.js';

export default function KeyUnlockPage({ session }) {
  const [key, setKey] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { if (await unlock(cleanKey(key))) { await session.refresh(); return; } setErr('That\'s not the key. After 5 wrong tries it locks for 15 minutes.'); } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <AuthCard title="One more lock" sub="Your password worked. Now put in your commissioner key to open the Desk. It stays open for 12 hours.">
      <form className="auth-form" onSubmit={go}>
        <PasswordField id="key" label="Commissioner key" value={key} autoFocus autoComplete="off" onChange={(e) => setKey(e.target.value)} />
        {err && <p className="auth-err" role="alert">{err}</p>}
        <button className="auth-go" disabled={busy || !key.trim()}>{busy ? 'Checking...' : 'Open the Desk'}</button>
      </form>
      <button type="button" className="auth-out" onClick={() => signOut(true)}>Log out</button>
    </AuthCard>
  );
}
