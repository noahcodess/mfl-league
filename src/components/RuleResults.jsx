// What a Rulebook search finds: the rules that are really about it first, then the ones that only have the word in them. Pressing a section's name opens it in the book.
import React, { useState } from 'react';
import PenaltyTable from './PenaltyTable.jsx';
import { Rule } from './RuleSections.jsx';

const FEW = 6;
function Group({ hits, words, onOpen }) {   // best section first, and inside it the rules in the book's own order
  const secs = []; hits.forEach((h) => { const s = secs.find((x) => x.title === h.title); if (s) s.hits.push(h); else secs.push({ ...h, hits: [h] }); });
  return secs.map((s) => (
    <section key={s.title} className="rb-hit">
      <button type="button" onClick={() => onOpen(s.tab, s.sec)}><i aria-hidden="true">{s.icon}</i><b>{s.title}</b><small>{s.label}</small></button>
      {s.penalty ? <PenaltyTable list={s.hits.map((h) => h.penalty)} words={words} />
        : <ol>{s.hits.sort((a, b) => Number(a.n.split('.')[1]) - Number(b.n.split('.')[1])).map((h) => <li key={h.n}><em>{h.n}</em><Rule text={h.text} words={words} /></li>)}</ol>}
    </section>
  ));
}

export default function RuleResults({ found, query, onOpen }) {
  const [all, setAll] = useState(false), { about, also, words, fixed } = found, name = fixed || query.trim();
  if (!about.length && !also.length) return <p className="mt-none rb-none">Nothing in the Rulebook about "{query.trim()}". Try another word for it.</p>;
  return (
    <div className="rb-found">
      {fixed && <p className="rb-fixed">Showing "{fixed}"</p>}
      {about.length > 0 && <Group hits={about} words={words} onOpen={onOpen} />}
      {also.length > 0 && <div className="rb-also"><h2>{about.length ? `Also mentions "${name}"` : `Mentions "${name}"`}</h2><Group hits={all ? also : also.slice(0, FEW)} words={words} onOpen={onOpen} />
        {!all && also.length > FEW && <button type="button" className="mt-link" onClick={() => setAll(true)}>Show {also.length - FEW} more</button>}</div>}
    </div>
  );
}
