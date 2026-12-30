import React, { useState } from 'react';
import Headshot from './Headshot.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import { useTradeRequests, useTradeDeadline, cancelTradeRequest } from '../data/morale.js';
import { untilText, whenText } from '../data/schedule.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';
import useJumpHere from './useJumpHere.js';

// Commissioner's Desk → Trades: every open trade request with the deadline, and a button to call one off.
export default function CommishRequests({ canControl }) {
  const [version, setVersion] = useState(0);
  const list = useTradeRequests(version);
  const deadline = useTradeDeadline(), here = useJumpHere(links.desk('requests'));
  const byId = Object.fromEntries(getAllPlayers().map((p) => [p.id, p]));
  return (
    <section className="ofc-panel" ref={here}>
      <header><h2>Players who want a trade</h2><span>{list?.length || ''}</span></header>
      <div className="ofc-body">
      <p className="dk-tip">Deadline: {deadline ? `${whenText(deadline)} (${untilText(new Date(deadline) - Date.now())})` : 'after Week 8 (no date set)'}. A player who isn't traded within 2 weeks stops playing until he is.</p>
      {!list?.length && <p className="ofc-none">Nobody wants out.</p>}
      {(list || []).map((r) => {
        const p = byId[r.playerId]; const t = getTeam(r.teamId);
        if (!p) return null;
        return (
          <div key={r.id} className="creq" style={{ '--team': t?.color }}>
            <Headshot player={p} team={t} size={40} />
            <span><b>{p.position} {p.name}</b><small>{t?.name} · {r.holdout ? '🛑 Holding out' : `${Math.min(2, r.weeks)}/2 weeks`} · {r.madeBy === 'commissioner' ? 'Set by you' : `Asked out when ${r.mood}`} · {new Date(r.at).toLocaleDateString()}</small></span>
            <ConfirmButton className="ofc-btn" label="Call it off" disabled={!canControl} title={`Call off ${p.name}'s trade request?`} yes="Call it off"
              text="He comes off the trade block and plays again if he was holding out. His mood stays the same." onConfirm={async () => { await cancelTradeRequest(r.id); setVersion((v) => v + 1); }} />
          </div>
        );
      })}
      </div>
    </section>
  );
}
