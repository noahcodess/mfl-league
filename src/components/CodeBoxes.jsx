// The passcode, one box per letter in three groups of four with the dashes already there. Typing moves to the next box, Backspace goes back, and pasting (anywhere in it, or with the
// button) fills them all. value: up to 12 letters and numbers. onFull(code) runs when the last box is filled.
import React, { useRef, useState } from 'react';
import { canPaste, pasteText } from '../lib/copyText.js';

export const LETTERS = 12;
const tidy = (s) => (/[A-Z0-9]{4}\s*-\s*[A-Z0-9]{4}\s*-\s*[A-Z0-9]{4}/i.exec(s)?.[0] || s).toUpperCase().replace(/[^A-Z0-9]/g, '');   // finds the code inside a whole pasted message too

export default function CodeBoxes({ value, onChange, onFull, bad, busy }) {
  const box = useRef([]), len = useRef(0), [note, setNote] = useState(''), chars = Array.from({ length: LETTERS }, (_, i) => value[i] || '');
  len.current = value.length;   // how many are filled in right now: focus moves on before the next draw, so put() keeps it up to date itself
  const put = (text, at = 0) => {
    const add = tidy(text); if (!add) return; const next = (value.slice(0, at) + add + value.slice(at + add.length)).slice(0, LETTERS); setNote('');
    len.current = next.length; onChange(next); box.current[Math.min(LETTERS - 1, at + add.length)]?.focus(); if (next.length === LETTERS) onFull?.(next);
  };
  const key = (e, i) => {
    if (e.key === 'Backspace') { e.preventDefault(); const at = chars[i] ? i : i - 1; if (at < 0) return; onChange(value.slice(0, at) + value.slice(at + 1)); box.current[at]?.focus(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); box.current[i - 1]?.focus(); } else if (e.key === 'ArrowRight') { e.preventDefault(); box.current[Math.min(i + 1, value.length)]?.focus(); }
  };
  const paste = async () => { const t = await pasteText(); if (t && tidy(t).length >= LETTERS) put(t); else setNote(t == null ? 'Your browser didn\'t allow that. Tap a box and paste it yourself.' : 'There\'s no passcode on your clipboard. Copy it from the message first.'); };
  return (
    <div className={`code${bad ? ' bad' : ''}`}>
      <div className="code-row" role="group" aria-label="Passcode" onPaste={(e) => { e.preventDefault(); put(e.clipboardData.getData('text')); }}>
        {[0, 1, 2].map((g) => (
          <React.Fragment key={g}>
            {g > 0 && <i aria-hidden="true" />}
            <span>{[0, 1, 2, 3].map((k) => { const i = g * 4 + k; return (
              <input key={i} ref={(el) => { box.current[i] = el; }} value={chars[i]} disabled={busy} autoFocus={i === 0} inputMode="text" autoCapitalize="characters" autoCorrect="off" spellCheck="false" autoComplete={i ? 'off' : 'one-time-code'} enterKeyHint="next"
                aria-label={`Letter ${i + 1} of ${LETTERS}`} className={chars[i] ? 'full' : ''} onFocus={(e) => { if (i > len.current) box.current[len.current]?.focus(); else e.target.select(); }} onKeyDown={(e) => key(e, i)}
                onChange={(e) => { const t = tidy(e.target.value); if (!t) onChange(value.slice(0, i) + value.slice(i + 1)); else if (t.length > 1 && t.length < 3) put(chars[i] && t[0] === chars[i] ? t.slice(1) : t.slice(0, 1), i); else put(t, t.length > 2 ? 0 : i); }} />); })}</span>
          </React.Fragment>
        ))}
      </div>
      {canPaste() && <button type="button" className="code-paste" disabled={busy} onClick={paste}>Paste it</button>}
      {note && <p className="auth-err soft">{note}</p>}
    </div>
  );
}
