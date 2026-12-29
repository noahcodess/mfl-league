import React, { useEffect, useState } from 'react';
import { getTeam } from '../data/teams.js';

const SHOW = 6500;   // how long a big play owns the panel

// Broadcast Booth, what to say: a tip he can read out loud (it stays up for a few plays) with two more under it. When something big happens it's taken over for a few seconds by one
// word (SACK, INTERCEPTION, TOUCHDOWN...) and what happened, the moment everybody watching sees it.
export default function BoothSay({ s, ids, send }) {
  const [big, setBig] = useState(null), f = s.flash, t = s.tips?.cur, team = t?.side && getTeam(ids[t.side]);
  useEffect(() => { if (f) setBig({ ...f, until: Date.now() + SHOW }); }, [f?.id, f?.line]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!big) return undefined; const x = setTimeout(() => setBig(null), Math.max(0, big.until - Date.now())); return () => clearTimeout(x); }, [big]);
  if (big) return <section className={`bs big ${big.tone}`} key={big.id} aria-live="assertive"><h2>{big.word}</h2>{big.line && <p>{big.line}</p>}</section>;
  return (
    <section className="bs" style={{ '--tc': team?.color, '--ta': team?.accent }}>
      <header><h2>Say this</h2><button type="button" onClick={() => send('tip')}>Another one</button></header>
      <div className="bs-tip" key={t?.k}>{team && <img src={team.logo} alt="" />}<p>{t?.text || 'Kickoff is next. Tips start with the first play.'}</p></div>
      {s.tips?.extra?.length > 0 && <ul>{s.tips.extra.map((x) => <li key={x.k}>{x.text}</li>)}</ul>}
      <footer>{s.last ? <><b>Last play</b> {s.last}</> : s.snapped ? 'The play is on.' : ' '}</footer>
    </section>
  );
}
