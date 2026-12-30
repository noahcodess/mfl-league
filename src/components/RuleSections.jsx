// The Rulebook's sections: an index down the left side that follows along as you read, and the numbered rules on the right (2.3 = section 2, rule 3).
// groups: [{ label (the tab's name, shown while searching), sections: [{ icon, title, rules: [text] or table: [penalties] }] }]. query narrows everything to the rules with those words in them.
import React, { useEffect, useRef, useState } from 'react';
import PenaltyTable from './PenaltyTable.jsx';

export const says = (q, ...text) => text.join(' ').toLowerCase().includes(q);
export function Marked({ text, q }) {   // the searched words, highlighted
  if (!q) return text; const parts = [], low = text.toLowerCase(); let i = 0;
  for (let at = low.indexOf(q); at >= 0; at = low.indexOf(q, i)) { parts.push(text.slice(i, at), <mark key={at}>{text.slice(at, at + q.length)}</mark>); i = at + q.length; }
  return [...parts, text.slice(i)];
}
// "Field goal: 3 points." reads quicker with the first part bold.
function Rule({ text, q }) { const m = q ? null : /^([^:.]{3,42}): (.+)$/s.exec(text); return m ? <span><b>{m[1]}</b> {m[2]}</span> : <span><Marked text={text} q={q} /></span>; }

export default function RuleSections({ groups, query = '' }) {
  const q = query.trim().toLowerCase(), box = useRef(null), bar = useRef(null), [on, setOn] = useState(null);
  const shown = groups.flatMap((g, gi) => g.sections.map((s, i) => {
    const whole = !q || says(q, s.title);
    return { ...s, id: `r${gi}-${i + 1}`, n: i + 1, label: g.label, table: s.table?.filter((p) => whole || says(q, p.name, p.on, p.rule)), list: (s.rules || []).map((text, j) => ({ text, id: `${i + 1}.${j + 1}` })).filter((r) => whole || says(q, r.text)) };
  })).filter((s) => s.list.length || s.table?.length), ids = shown.map((s) => s.id).join();
  useEffect(() => {   // which section you're in
    const look = () => { const all = [...(box.current?.querySelectorAll('.rb-sec') || [])], low = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4; setOn((low ? all[all.length - 1] : all.filter((e) => e.getBoundingClientRect().top < 215).pop() || all[0])?.id || null); };
    look(); window.addEventListener('scroll', look, { passive: true }); return () => window.removeEventListener('scroll', look);
  }, [ids]);
  useEffect(() => { const b = bar.current, a = b?.querySelector('.on'); if (a && (b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight)) b.scrollTo({ left: a.offsetLeft - (b.clientWidth - a.offsetWidth) / 2, top: a.offsetTop - (b.clientHeight - a.offsetHeight) / 2, behavior: 'smooth' }); }, [on]);
  const go = (id) => { const e = document.getElementById(id); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 860 ? 96 : 196), behavior: 'smooth' }); };
  if (!shown.length) return <p className="mt-none rb-none">No rule mentions "{query.trim()}". Try a shorter word.</p>;
  return (
    <div className="rb-cols">
      <nav className="rb-index" ref={bar} aria-label="Sections">{shown.map((s) => <button key={s.id} type="button" className={s.id === on ? 'on' : ''} aria-current={s.id === on || undefined} onClick={() => go(s.id)}><i aria-hidden="true">{s.icon}</i>{s.title}</button>)}</nav>
      <div className="rb-secs" ref={box}>
        {shown.map((s) => (
          <section key={s.id} id={s.id} className="rb-sec">
            <h2><i aria-hidden="true">{s.icon}</i>{s.title}{q && <small>{s.label}</small>}</h2>
            {s.table ? <PenaltyTable list={s.table} q={q} /> : <ol>{s.list.map((r) => <li key={r.id}><em>{r.id}</em><Rule text={r.text} q={q} /></li>)}</ol>}
          </section>
        ))}
      </div>
    </div>
  );
}
