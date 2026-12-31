// The coach card's Front office tab: what he's trying to do with this team, what kind of coach he is, what he needs, and what it's like to trade with him.
import React from 'react';
import { Loading } from './LoadingScreen.jsx';
import { useCoachBrain } from '../data/coachBrain.js';
import { archetype, teamMode, VALUES, situationLines } from '../lib/botBrain.js';

// How tough he is to trade with, from his loyalty, aggression and type (matches the server's trade edge loosely).
function toughness(b = {}) {
  const e = 1.08 + ((b.loyalty ?? 3) - 3) * 0.02 - ((b.aggression ?? 3) - 3) * 0.01 + (b.archetype === 'old_school' ? 0.05 : 0);
  return e >= 1.12 ? 'Tough' : e <= 1.06 ? 'Flexible' : 'Fair';
}

export default function CoachBrain({ teamId }) {
  const s = useCoachBrain(teamId);
  if (!s) return <Loading />;
  const b = s.brain || {}, a = archetype(b.archetype), m = teamMode(s.mode), bot = !s.human && !s.reserved, loves = [...VALUES].sort(([x], [y]) => (b.values?.[y] ?? 50) - (b.values?.[x] ?? 50)).slice(0, 2).map(([, l]) => l.toLowerCase());
  return (
    <div className="cfo">
      <div className="cfo-two">
        <div><small>The plan</small><b>{m.name}</b><p>{m.line}</p></div>
        {!s.human && <div><small>His style</small><b>{a.name}</b><p>{a.line}</p></div>}
      </div>
      <ul>
        {situationLines(s).map((l) => <li key={l}>{l}</li>)}
        {bot && <li>Cares most about {loves.join(' and ')}.</li>}
        {bot && <li><b>{toughness(b)} to trade with.</b> {a.trade}.</li>}
        {s.reserved && !s.human && <li>The commissioner answers this team's trades until a coach joins.</li>}
      </ul>
      {!!s.needs?.length && <p className="cfo-needs"><span>Needs</span>{s.needs.map((p) => <b key={p}>{p}</b>)}</p>}
      {!!s.future_needs?.length && <p className="cfo-needs"><span>Needs soon</span>{s.future_needs.map((p) => <b key={p}>{p}</b>)}</p>}
    </div>
  );
}
