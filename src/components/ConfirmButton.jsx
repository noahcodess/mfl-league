// A button that asks first (Ask). Used for every move that matters. text: one line or a list of them. art, tone: see Ask.
import React, { useState } from 'react';
import Ask from './Ask.jsx';

export default function ConfirmButton({ label, title, text, yes = 'Yes, do it', no, onConfirm, className = 'btn', disabled, art, tone, tc }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async () => { setBusy(true); setErr(''); try { await onConfirm(); setOpen(false); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => { setErr(''); setOpen(true); }}>{label}</button>
      {open && <Ask title={title} {...{ yes, no, art, tone, tc, busy, err }} onYes={go} onClose={() => setOpen(false)}>{[text].flat().filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</Ask>}
    </>
  );
}
