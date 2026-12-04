// One Rulebook tab: numbered sections (Rule 3.2 = section 3, rule 2), each a caption with an emoji and short rules.
// A search box above (on the page) narrows every tab to the rules that mention the words.
import React from 'react';

export default function RuleSections({ sections, query = '' }) {
  const q = query.trim().toLowerCase();
  const shown = sections.map((s, i) => ({ ...s, n: i + 1, list: s.rules.map((text, j) => ({ text, id: `${i + 1}.${j + 1}` })) }))
    .map((s) => ({ ...s, list: q && !s.title.toLowerCase().includes(q) ? s.list.filter((r) => r.text.toLowerCase().includes(q)) : s.list }))
    .filter((s) => s.list.length);
  if (!shown.length) return <p className="dim rb-none">No rules here match "{query}".</p>;
  return (
    <div className="rb-sections">
      {shown.map((s) => (
        <section key={s.n} className="rb-sec">
          <h2><span aria-hidden="true">{s.icon}</span> {s.n}. {s.title}</h2>
          <ul>{s.list.map((r) => <li key={r.id}><b className="rb-num">Rule {r.id}</b><span>{r.text}</span></li>)}</ul>
        </section>
      ))}
    </div>
  );
}
