import React from 'react';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';

const show = (t) => `${t.value.toLocaleString('en-US', { minimumFractionDigits: t.dp, maximumFractionDigits: t.dp })}${t.end}`;

// The five best careers in the retirement class, side by side (they swipe on a phone): who he is and his two biggest numbers.
export default function BirthdayFive({ top, onOpen }) {
  if (!top?.length) return null;
  return (
    <section className="bfw-sec">
      <h2>The five best careers</h2>
      <div className="bfw-five">{top.map((p) => {
        const t = getTeam(p.lastTeamId);
        return (
          <button key={p.id} className="bfw-card" style={{ '--tc': t?.color || '#6b4a66' }} onClick={() => onOpen(p)}>
            <span className="bfw-pic"><Headshot player={p} team={t} size={96} />{t && <TeamBadge team={t} size="sm" />}</span>
            <b>{p.name}</b><small>{p.position}{t ? ` · ${t.name}` : ''}</small>
            {p.career?.tiles?.length > 0 && <span className="bfw-nums">{p.career.tiles.slice(0, 2).map((x) => <span key={x.label}><b>{show(x)}</b><small>{x.label}</small></span>)}</span>}
          </button>
        );
      })}</div>
    </section>
  );
}
