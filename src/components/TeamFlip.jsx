import React, { useEffect, useRef } from 'react';
import TeamBadge from './TeamBadge.jsx';

// Flip through teams A to Z: big arrows to the team before and after (the arrow keys and a swipe work too), and every logo to
// jump straight to one. It stays at the top while you scroll.
export default function TeamFlip({ teams, team, onTeam }) {
  const i = Math.max(0, teams.findIndex((t) => t.id === team)), at = (d) => teams[(i + d + teams.length) % teams.length], go = (d) => onTeam(at(d).id), touch = useRef(null), move = useRef(go); move.current = go;
  useEffect(() => {
    const k = (e) => { if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowLeft') move.current(-1); else if (e.key === 'ArrowRight') move.current(1); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const end = (e) => { const d = e.changedTouches[0].clientX - (touch.current ?? e.changedTouches[0].clientX); touch.current = null; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); };
  const side = (d) => { const t = at(d); return <button type="button" className={`tf-side ${d < 0 ? 'prev' : 'next'}`} style={{ '--tc': t.color }} onClick={() => go(d)} aria-label={`${d < 0 ? 'Previous' : 'Next'} team: ${t.name}`}><i aria-hidden="true" /><TeamBadge team={t} size="sm" /><span>{t.name}</span></button>; };
  return (
    <div className="tf" onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={end}>
      <div className="tf-bar">{side(-1)}<b key={team} style={{ '--tc': teams[i]?.color }}><TeamBadge team={teams[i]} size="sm" />{teams[i]?.name}</b>{side(1)}</div>
      <div className="tf-all">{teams.map((t) => <button key={t.id} type="button" className={t.id === team ? 'on' : ''} style={{ '--tc': t.color }} title={t.name} aria-label={t.name} onClick={() => onTeam(t.id)}><TeamBadge team={t} size="sm" /></button>)}</div>
    </div>
  );
}
