// The commissioner's first login only: the browser makes his key, shows it once, and he proves he saved it by putting it back in.
import React, { useState } from 'react';
import AuthCard from '../components/AuthCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import CheckLine from '../components/CheckLine.jsx';
import { makeKey, groupKey, cleanKey } from '../lib/makeKey.js';
import { setKey } from '../data/commish.js';
import { signOut } from '../data/session.js';

export default function KeySetupPage({ session }) {
  const [key] = useState(makeKey), [saved, setSaved] = useState(false), [typed, setTyped] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async (e) => {
    e.preventDefault(); if (cleanKey(typed) !== key) { setErr('That doesn\'t match. Check the copy you saved.'); return; }
    setBusy(true); setErr(''); try { await setKey(key); await session.refresh(); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <AuthCard wide title="Save your key" sub="This is the second lock on the commissioner's account. You put it in every time you log in, after your password.">
      <div className="inv-code auth-key"><output>{groupKey(key)}</output><CopyButton text={groupKey(key)} label="Copy key" /></div>
      <p className="auth-keep"><b>It's only shown right now.</b> Save it somewhere private, like a password manager or a locked note. Nobody else can see it or look it up for you.</p>
      <form className="auth-form" onSubmit={go}>
        <CheckLine checked={saved} onChange={setSaved}>I saved it somewhere private</CheckLine>
        {saved && <div className="af"><label htmlFor="key-confirm">Put it back in to make sure</label><span><input id="key-confirm" value={typed} autoFocus autoComplete="off" spellCheck="false" onChange={(e) => setTyped(e.target.value)} /></span></div>}
        {err && <p className="auth-err" role="alert">{err}</p>}
        <button className="auth-go" disabled={!saved || !typed || busy}>{busy ? 'Locking it in...' : 'Finish'}</button>
      </form>
      <button type="button" className="auth-out" onClick={() => signOut(false)}>Log out</button>
    </AuthCard>
  );
}
