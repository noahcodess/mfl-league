// The commissioner changes what a coach logs in with. now: his username today. onSave(username) saves it.
import React, { useState } from 'react';
import Ask from './Ask.jsx';

export default function UsernameAsk({ who, now, used, onSave, onClose }) {
  const [name, setName] = useState(now || ''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), ok = /^[a-z0-9_]{3,30}$/.test(name);
  const go = async (e) => { e?.preventDefault(); if (!ok || name === now) return; setBusy(true); setErr(''); try { await onSave(name); onClose(); } catch (x) { setErr(x.message); setBusy(false); } };
  return (
    <Ask title={`Change ${who}'s username`} yes="Save" busyText="Saving..." off={!ok || name === now} {...{ busy, err }} onYes={go} onClose={onClose}>
      <p>{used ? 'Their password stays the same. Tell them the new username, because the old one stops working.' : 'They\'ll see it when they put in their passcode.'}</p>
      <form onSubmit={go}><input className="ask-in" autoFocus aria-label="Username" value={name} maxLength={30} autoCapitalize="none" autoComplete="off" spellCheck="false" onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} /></form>
      <p className="ask-hint">3 to 30 letters, numbers or _</p>
    </Ask>
  );
}
