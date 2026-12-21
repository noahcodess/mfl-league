import React, { useEffect, useRef, useState } from 'react';
import Headshot from './Headshot.jsx';
import PixelSprite from './PixelSprite.jsx';
import { POOP } from '../lib/pixelArt.js';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { openPlayerCard } from '../lib/playerCard.js';
import { histValue, histSub, histPerson } from '../lib/historyFormat.js';

// One category in League History: the holder (headshot, crown badge, team logo, the number); tap the title for #2 to #5
// with their own badges (a poop instead of the crown when the stat is a bad one). Tap a player to open his player card.
// scope: 'season' | 'career' | 'game' | 'leaders'. start: open from the start. lit: a search landed here (scrolled to, glowing).
const MEDAL = ['gold', 'silver', 'bronze'];

// A bad stat (interceptions thrown...) crowns its #1 with a poop instead, on a brown badge.
function Badge({ rank, bad }) {
  if (bad && rank === 1) return <span className="hrb hrb-poop" title="#1, not the good kind"><PixelSprite art={POOP} className="hrb-poo" />#1</span>;
  return <span className={`hrb hrb-${MEDAL[rank - 1] || 'plain'}`} title={`#${rank}`}>{rank === 1 && <i className="hrb-crown" aria-hidden="true" />}#{rank}</span>;
}

function Who({ row, people, size }) {
  const { player, live } = histPerson(row.p, people), team = getTeam(row.t || player.teamId);
  const open = live ? () => openPlayerCard(player) : undefined;
  return (
    <span className={`hc-who${live ? ' live' : ''}`} onClick={open} role={live ? 'button' : undefined} tabIndex={live ? 0 : undefined}>
      <Headshot player={player} team={team} size={size} />
      <span className="hc-name"><b>{player.name}</b><small>{team && <TeamBadge team={team} size="sm" />}{team?.code || 'Free agent'}{player.position ? ` · ${player.position}` : ''}{player.status === 'retired' ? ' · retired' : ''}</small></span>
    </span>
  );
}

export default function HistoryCard({ cat, rows, scope, people, limit = 5, start = false, lit = false }) {
  const list = (rows || []).slice(0, limit), [top, ...rest] = list, [open, setOpen] = useState(start), box = useRef(null);
  const sub = (r) => histSub(r, cat, scope === 'leaders' ? null : scope);
  useEffect(() => { if (lit) box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [lit]);
  const tip = cat.kind === 'line' ? 'The more snaps with the fewer sacks, the better' : cat.bad ? 'Not a record you want' : undefined;
  return (
    <article ref={box} className={`hc${cat.kind === 'line' ? ' hc-line' : ''}${cat.bad ? ' hc-bad' : ''}${lit ? ' hc-lit' : ''}${open ? ' open' : ''}`}>
      <button type="button" className="hc-title" title={tip} disabled={!rest.length} aria-expanded={open} onClick={() => setOpen(!open)}><b>{cat.label}</b>{rest.length > 0 && <i aria-hidden="true" />}</button>
      {!top ? <p className="hc-empty dim">{cat.kind === 'line' ? 'Needs more snaps first' : 'No one yet'}</p> : (
        <>
          <div className="hc-top">
            <Badge rank={1} bad={cat.bad} />
            <Who row={top} people={people} size={52} />
            <span className="hc-val"><b>{histValue(top, cat)}</b><small>{sub(top)}</small></span>
          </div>
          {open && rest.length > 0 && (
            <ol className="hc-rest">
              {rest.map((r, i) => (
                <li key={`${r.p}-${r.s}-${r.g}`}>
                  <Badge rank={i + 2} />
                  <Who row={r} people={people} size={28} />
                  <span className="hc-val"><b>{histValue(r, cat)}</b><small>{sub(r)}</small></span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </article>
  );
}
