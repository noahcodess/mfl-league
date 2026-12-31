// The Live tab after Week 12: the award ceremony is its own moment (no weeks, games or standings). Its heading with the commissioner's show button, the stage with its
// countdown on the screen, and below it the nominees (each award's 3 finalists, in a random order
// so nobody can tell who won), which turn into the winners after the show.
import React, { useMemo, useState } from 'react';
import CeremonyStage from './CeremonyStage.jsx';
import Headshot from './Headshot.jsx';
import LiveHeader from './LiveHeader.jsx';
import ShowStart from './ShowStart.jsx';
import { AWARDS } from '../lib/awardRank.js';
import { SHOW_ORDER, useCeremony } from '../data/ceremony.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';

const ORDER = SHOW_ORDER.map((k) => AWARDS.find((a) => a.key === k));
const day = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function Person({ r, player, won, lost }) {
  const t = r.team && getTeam(r.team);
  return (
    <li className={won ? 'won' : lost ? 'lost' : ''} style={{ '--tc': t?.color }}>
      {player ? <Headshot player={player} team={t} size={won ? 64 : 44} /> : t ? <img className="cer-logo" src={t.logo} alt="" /> : null}
      <span><b>{r.name}</b><small>{[r.pos, r.line].filter(Boolean).join(', ')}</small></span>
      {player && t && <img className="cer-team" src={t.logo} alt={t.name} title={t.name} />}
    </li>
  );
}

export default function CeremonyLive({ season, canControl }) {
  const [v, setV] = useState(0), state = useCeremony(season, v), reload = async () => setV((n) => n + 1);
  const byId = useMemo(() => Object.fromEntries(getAllPlayers().map((p) => [p.id, p])), []);
  const lists = state?.revealed ? state.winners : state?.finalists, on = state?.started && !state.finished;
  const sub = on ? <><i className="live-pulse" />Happening now. Join the Discord call.</> : `Season ${season}${state?.show_at && !state.finished ? `, ${day(state.show_at)}` : ''}`;
  return (
    <div className="cer-live">
      <LiveHeader stage="awards" title="MFL Award Ceremony" sub={sub} right={null}>{canControl && state?.locked && <ShowStart season={season} state={state} reload={reload} />}</LiveHeader>
      <CeremonyStage season={season} state={state} />
      <section className="cer-noms">
        <h2>{state?.revealed ? 'The winners' : 'The nominees'}</h2>
        {!lists ? <p className="dim">{state?.finished ? 'The winners show up here in a moment.' : 'The finalists are announced soon.'}</p> : (
          <div className="cer-grid">
            {ORDER.map((a) => (
              <article key={a.key}>
                <h3><span>{a.icon}</span>{a.name}</h3>
                {(lists[a.key] || []).length ? <ol>{lists[a.key].map((r, n) => <Person key={r.id} r={r} player={a.key === 'coy' || a.key === 'goty' ? null : byId[r.id]} won={state.revealed && n === 0} lost={state.revealed && n > 0} />)}</ol>
                  : <p className="dim">No finalists, so nobody wins it this season.</p>}
              </article>
            ))}
          </div>
        )}
        {lists && !state.revealed && <p className="dim cer-foot">They're in a random order. The winners come out at the ceremony.</p>}
      </section>
    </div>
  );
}
