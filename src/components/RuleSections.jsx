// The Rulebook's sections: an index down the left side that follows along as you read, and the numbered rules on the right (2.3 = section 2, rule 3).
// sections: [{ icon, title, rules: [text] or table: [penalties] }]. at: the section to open on (a search result was pressed). Searching is RuleResults.
import React, { useEffect, useRef, useState } from 'react';
import PenaltyTable from './PenaltyTable.jsx';
import { marks } from '../lib/ruleSearch.js';

export function Marked({ text, words }) { return marks(text, words).map(([t, on], i) => (on ? <mark key={i}>{t}</mark> : t)); }   // the searched words, highlighted
// "Field goal: 3 points." reads quicker with the first part bold.
export function Rule({ text, words }) { const m = /^([^:.]{3,42}): (.+)$/s.exec(text); return m ? <span><b><Marked text={m[1]} words={words} /></b> <Marked text={m[2]} words={words} /></span> : <span><Marked text={text} words={words} /></span>; }

export default function RuleSections({ sections, at }) {
  const box = useRef(null), bar = useRef(null), [on, setOn] = useState(null), shown = sections.map((s, i) => ({ ...s, id: `r-${i + 1}`, list: (s.rules || []).map((text, j) => ({ text, id: `${i + 1}.${j + 1}` })) })), ids = shown.map((s) => s.title).join();
  useEffect(() => {   // which section you're in
    const look = () => { const all = [...(box.current?.querySelectorAll('.rb-sec') || [])], low = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4; setOn((low ? all[all.length - 1] : all.filter((e) => e.getBoundingClientRect().top < 215).pop() || all[0])?.id || null); };
    look(); window.addEventListener('scroll', look, { passive: true }); return () => window.removeEventListener('scroll', look);
  }, [ids]);
  useEffect(() => { const b = bar.current, a = b?.querySelector('.on'); if (a && (b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight)) b.scrollTo({ left: a.offsetLeft - (b.clientWidth - a.offsetWidth) / 2, top: a.offsetTop - (b.clientHeight - a.offsetHeight) / 2, behavior: 'smooth' }); }, [on]);
  const go = (id) => { const e = document.getElementById(id); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 860 ? 96 : 196), behavior: 'smooth' }); };
  useEffect(() => { if (at) go(`r-${at}`); }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rb-cols">
      <nav className="rb-index" ref={bar} aria-label="Sections">{shown.map((s) => <button key={s.id} type="button" className={s.id === on ? 'on' : ''} aria-current={s.id === on || undefined} onClick={() => go(s.id)}><i aria-hidden="true">{s.icon}</i>{s.title}</button>)}</nav>
      <div className="rb-secs" ref={box}>
        {shown.map((s) => (
          <section key={s.id} id={s.id} className="rb-sec">
            <h2><i aria-hidden="true">{s.icon}</i>{s.title}</h2>
            {s.table ? <PenaltyTable list={s.table} /> : <ol>{s.list.map((r) => <li key={r.id}><em>{r.id}</em><Rule text={r.text} /></li>)}</ol>}
          </section>
        ))}
      </div>
    </div>
  );
}
