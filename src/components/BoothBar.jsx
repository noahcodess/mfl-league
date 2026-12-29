import React from 'react';
import { getTeam } from '../data/teams.js';
import { gameClockText, quarterText } from '../data/gameState.js';

const BREAK = { half: 'Halftime', ot: 'Overtime rules', q1: 'End of the 1st', q3: 'End of the 3rd', final: 'Final' }, ORD = ['', '1st', '2nd', '3rd', '4th'];
const spot = (b) => (b === 50 ? 'the 50' : b > 50 ? `opp ${100 - b}` : `own ${b}`);

// Broadcast Booth, the top line: on air or not, both teams (tap one for its roster), the score, timeouts left, the clocks, and down and distance.
export default function BoothBar({ s, ids, link, onRoster }) {
  const p = s?.play, b = p?.before, state = !s ? ['off', 'Not linked'] : link === 'late' ? ['late', 'Catching up'] : s.final ? ['done', 'Final'] : s.brk ? ['live', BREAK[s.brk]] : s.paused ? ['paused', 'Paused'] : ['live', 'Live'];
  const team = (k) => {
    const t = getTeam(ids[k]), left = s?.to?.[k] ?? 3, ball = p && !s.final && p.off === k && p.tryFor !== 'Kickoff';
    return (
      <button type="button" className={`bb-team ${k}`} style={{ '--tc': t.color, '--ta': t.accent }} title={`See the ${t.name}`} onClick={() => onRoster(t.id)}>
        <img src={t.logo} alt="" /><span><b>{t.code}{ball && <i title="Has the ball" />}</b><em aria-label={`${left} timeouts left`}>{[0, 1, 2].map((n) => <i key={n} className={n < left ? 'on' : ''} />)}</em></span><strong key={s?.score?.[k]}>{s?.score ? s.score[k] : '-'}</strong>
      </button>
    );
  };
  return (
    <header className="ofc-bar bb">
      <span className={`ofc-state ${state[0]}`}><i /><b>{state[1]}</b></span>
      {team('away')}
      <span className="bb-clock"><b>{!b ? (s?.final ? '0:00' : '--:--') : gameClockText(b.quarter, Math.max(0, Math.ceil(s.clock ?? b.clock)))}</b><small>{!b ? (s?.final ? 'Final' : 'Kickoff') : s.over || s.final ? quarterText(b.quarter) : `${quarterText(b.quarter)}, ${p.tryFor || `${ORD[b.down]} & ${b.toGo >= 100 - b.ballOn ? 'goal' : b.toGo} at ${spot(b.ballOn)}`}`}</small></span>
      {team('home')}
      <span className={`bb-pc${s?.playClock != null && s.playClock <= 5 ? ' low' : ''}`}><b>{s?.playClock ?? '--'}</b><small>{s?.hold ? 'Held' : 'Play clock'}</small></span>
    </header>
  );
}
