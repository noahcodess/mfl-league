import React, { useState } from 'react';
import ResignTile from './ResignTile.jsx';
import PlayerModal from './PlayerModal.jsx';
import TeamBadge from './TeamBadge.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import { getTeam } from '../data/teams.js';
import { viewerTeam } from '../data/viewer.js';
import { useNotable } from '../data/notable.js';
import { useResignWindow } from '../data/resignWindow.js';
import { links } from '../lib/router.js';

// Re-signing on the Live tab: the window and your own players who need a deal, the commissioner's reminder to approve deals
// (only he sees it), and the biggest names around the league who aren't signed yet.
export default function ResignLive({ canControl, reload }) {
  const [open, setOpen] = useState(null), win = useResignWindow(reload), team = getTeam(viewerTeam()), notable = useNotable(), wait = win?.waiting || 0;
  return (
    <div className="rs">
      <ResignTile team={team} win={win} />
      {canControl && (
        <a className={`rs-office${wait ? ' hot' : ''}`} href={links.deals}>
          <i>{wait || '✓'}</i>
          <span><b>{wait ? `Deal${wait === 1 ? '' : 's'} to approve` : 'No deals waiting'}</b><small>Always approve or deny every deal. Free agency can't open until you do.</small></span>
          <em>View deals</em>
        </a>
      )}
      {notable.length > 0 && (
        <section className="rs-sec">
          <h2>Notable players to re-sign</h2>
          <ul className="rs-list">{notable.map((p, i) => {
            const t = getTeam(p.teamId);
            return <li key={p.id} style={{ '--i': i, '--tc': t.color }}><button onClick={() => setOpen(p)}><Headshot player={p} team={t} size={64} /><span><b>{p.name}</b><small>{p.position} · {p.line || `Age ${p.age}`}</small></span><TeamBadge team={t} size="sm" /><StarRating value={p.stars} elite={p.elite} peak={p.peakStars} /></button></li>;
          })}</ul>
        </section>
      )}
      {open && <PlayerModal player={open} team={getTeam(open.teamId)} onClose={() => setOpen(null)} />}
    </div>
  );
}
