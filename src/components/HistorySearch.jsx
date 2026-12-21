import React, { useEffect, useMemo, useRef, useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam, getTeams } from '../data/teams.js';
import { historyIndex, searchHistory } from '../lib/historySearch.js';

// League History's search box (press / to jump to it): type a stat, player, team, coach or season and pick a result; onGo
// opens it. While something is typed the results take the page's place (children = the page).
const KINDS = ['Players', 'Teams', 'Seasons', 'Coaches', 'On the board', 'Team record books'];

export default function HistorySearch({ board, tc, onGo, children }) {
  const [text, setText] = useState(''), box = useRef(null);
  const index = useMemo(() => historyIndex(board, tc, getTeams()), [board, tc]);
  const found = useMemo(() => searchHistory(index, text), [index, text]);
  useEffect(() => {
    const key = (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); box.current?.focus(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const open = (r) => { setText(''); onGo(r.go); };
  const best = found[0] && Math.max(...found.map((r) => r.score));
  const groups = KINDS.map((k) => [k, found.filter((r) => r.kind === k)]).filter(([, l]) => l.length)
    .sort((a, b) => (b[1][0].score >= best - 2 ? 1 : 0) - (a[1][0].score >= best - 2 ? 1 : 0) || KINDS.indexOf(a[0]) - KINDS.indexOf(b[0]));
  return (
    <>
      <label className="hs-box">
        <span aria-hidden="true">🔍</span>
        <input ref={box} type="text" value={text} placeholder="Search passing yards, sacks, a player, a team, Season 7..." aria-label="Search League History" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') setText(''); if (e.key === 'Enter' && groups[0]) open(groups[0][1][0]); }} />
        {text && <button type="button" onClick={() => setText('')} aria-label="Clear">✕</button>}
      </label>
      {!text.trim() ? children : (
        <div className="hs-results">
          {!groups.length && <p className="dim">Nothing matches "{text}".</p>}
          {groups.map(([k, list]) => (
            <section key={k}>
              <h2 className="hist-h">{k}</h2>
              <div className="hs-list">{list.map((r, i) => {
                const t = getTeam(r.team);
                return (
                  <button key={i} type="button" className="hs-row" style={{ '--team': t?.color || 'var(--gold)' }} onClick={() => open(r)}>
                    {t ? <TeamBadge team={t} size="sm" /> : <span className="hs-ic" aria-hidden="true">{r.icon}</span>}
                    <span><b>{r.title}</b><small>{r.note}</small></span><em>{r.tag}</em>
                  </button>
                );
              })}</div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
