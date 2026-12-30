// A copy button that says so when it worked, and what to do instead when the browser won't let it.
import React, { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/copyText.js';

export default function CopyButton({ text, label = 'Copy', className = 'cp-btn' }) {
  const [state, setState] = useState(''), t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  const go = async () => { const ok = await copyText(text); setState(ok ? 'ok' : 'no'); clearTimeout(t.current); t.current = setTimeout(() => setState(''), ok ? 3500 : 7000); };
  return <button type="button" className={`${className}${state ? ` ${state}` : ''}`} onClick={go} aria-live="polite">{state === 'ok' ? <><i className="cp-tick" aria-hidden="true" />Copied</> : state === 'no' ? 'Select it and copy it by hand' : label}</button>;
}
