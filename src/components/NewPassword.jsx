// Making a password: type it twice, with both rules checking themselves off as you go. onSave(password) saves it and may throw what went wrong.
import React, { useState } from 'react';
import PasswordField from './PasswordField.jsx';
import { PASSWORD_MIN } from '../data/session.js';

export default function NewPassword({ username, yes, busyText, onSave, children }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), long = a.length >= PASSWORD_MIN, same = !!b && a === b;
  const go = async (e) => { e.preventDefault(); if (!long || !same) return; setBusy(true); setErr(''); try { await onSave(a); } catch (x) { setErr(x.message); setBusy(false); } };
  return (
    <form className="auth-form" onSubmit={go}>
      <input type="text" name="username" autoComplete="username" value={username || ''} readOnly hidden />
      <PasswordField id="new-pass" label="Password" value={a} autoFocus autoComplete="new-password" onChange={(e) => setA(e.target.value)} />
      <PasswordField id="new-pass-2" label="Type it again" value={b} autoComplete="new-password" onChange={(e) => setB(e.target.value)} />
      <ul className="auth-rules"><li className={long ? 'ok' : ''}>{PASSWORD_MIN} or more characters</li><li className={same ? 'ok' : ''}>Both match</li></ul>
      {children}
      {err && <p className="auth-err" role="alert">{err}</p>}
      <button className="auth-go" disabled={busy || !long || !same}>{busy ? busyText : yes}</button>
    </form>
  );
}
