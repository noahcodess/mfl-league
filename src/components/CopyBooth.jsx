import React, { useState } from 'react';

// Copies the booth's address, for opening it in a different browser from the game. It's the same address for every game, so he can keep it as a bookmark.
export default function CopyBooth() {
  const [done, setDone] = useState(''), url = `${window.location.href.split(/[?#]/)[0]}#booth`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setDone('Copied. Open it in the other browser'); } catch { setDone(url); } setTimeout(() => setDone(''), 6000); };
  return <button type="button" className="btn ghost gp-booth" onClick={copy} title="For opening the booth in a different browser. Log in there once and it links up by itself">🔗 {done || 'Copy the booth link'}</button>;
}
