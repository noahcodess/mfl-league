import React, { useState } from 'react';
import { money, plural } from '../lib/format.js';

// The conversation: the newest exchange, with everything before it one tap away. opening: what he says before your first offer. busy: he's thinking it over.
export default function SignTalk({ chat, opening, busy }) {
  const [all, setAll] = useState(false), list = all ? chat : chat.slice(-1);
  if (!chat.length && !opening && !busy) return null;
  return (
    <div className="talk" aria-live="polite">
      {chat.length > 1 && <button type="button" className="talk-more" onClick={() => setAll(!all)}>{all ? 'Hide earlier offers' : `Earlier offers (${chat.length - 1})`}</button>}
      {!chat.length && opening && <p className="him">{opening}</p>}
      {list.map((m, i) => <React.Fragment key={all ? i : chat.length - 1}><p className="me">{plural(m.years, 'year')}, {money(m.per_year)} a year</p>{m.line && <p className={`him ${m.result || ''}`}>{m.line}</p>}</React.Fragment>)}
      {busy && <p className="him think" aria-label="He's thinking"><i /><i /><i /></p>}
    </div>
  );
}
